import { request } from "@khabarcloud/api-client";
import { newId, type Db, type Tenant, type User } from "@khabarcloud/mock-data";
import { can as builtinCan, roles as builtinRoles, type Permission, type Role } from "@khabarcloud/config";
import { writeAudit } from "./admin";

// Settings module service (Studio → Settings). Extra per-tenant / per-user settings that have no column in the
// fixtures live under db.kcSettings, which persists with the rest of the demo database.

export interface TenantExtras {
  timezone: string;
  logoName: string | null;
  faviconName: string | null;
  showPoweredBy: boolean;
  integrations: Record<string, { connected: boolean; account: string; at: string }>;
  deletionRequestedAt: string | null;
  deletionReason: string;
  customRoles: CustomRole[];
}

/** Tenant-defined role (Business plan). Members store its id in `role`; ids come from newId("cr"). */
export interface CustomRole { id: string; name: string; nameHi: string; description: string; perms: Permission[]; basedOn: Role; createdAt: string }
/** A member's role: a built-in code or a custom role id. */
export type RoleId = Role | (string & {});
export interface UserExtras {
  notifications: Record<string, { email: boolean; sms: boolean; push: boolean }>;
  quietHours: string;
  revokedSessions: string[];
  dateFormat: "dd-mm-yyyy" | "d-mmm-yyyy";
  landing: string;
  passwordChangedAt: string | null;
}

type Bag = Record<string, Partial<TenantExtras> | Partial<UserExtras>>;
const bag = (db: Db) => ((db as Db & { kcSettings?: Bag }).kcSettings ??= {});
const readBag = (db: Db): Bag => (db as Db & { kcSettings?: Bag }).kcSettings ?? {};

export const tenantDefaults: TenantExtras = {
  timezone: "Asia/Kolkata", logoName: null, faviconName: null, showPoweredBy: true,
  integrations: { razorpay: { connected: true, account: "acc_SuryodayMedia (test mode)", at: "2026-09-02T06:00:00.000Z" }, "search-console": { connected: true, account: "Domain property verified", at: "2026-08-11T06:00:00.000Z" } },
  deletionRequestedAt: null, deletionReason: "", customRoles: [],
};
export const notificationEvents = [
  { key: "review", en: "Story submitted for review", hi: "समीक्षा के लिए ख़बर भेजी गई" },
  { key: "epaper", en: "E-paper published or failed", hi: "ई-पेपर प्रकाशित या विफल" },
  { key: "comments", en: "Comments waiting for moderation", hi: "मॉडरेशन के लिए टिप्पणियाँ" },
  { key: "billing", en: "Payment failed / invoice issued", hi: "भुगतान विफल / इनवॉइस जारी" },
  { key: "storage", en: "Storage at 80% and 100%", hi: "स्टोरेज 80% व 100%" },
  { key: "security", en: "New sign-in from an unknown device", hi: "अनजान डिवाइस से साइन-इन" },
  { key: "team", en: "Invite accepted / role changed", hi: "आमंत्रण स्वीकार / भूमिका बदली" },
] as const;
export const userDefaults: UserExtras = {
  notifications: Object.fromEntries(notificationEvents.map((e) => [e.key, { email: true, sms: e.key === "billing" || e.key === "security", push: e.key !== "comments" }])),
  quietHours: "23:00-06:00", revokedSessions: [], dateFormat: "d-mmm-yyyy", landing: "/dashboard", passwordChangedAt: null,
};

export function tenantExtras(db: Db, tenantId: string): TenantExtras {
  return { ...tenantDefaults, ...(readBag(db)[tenantId] as Partial<TenantExtras> | undefined) };
}
export function userExtras(db: Db, userId: string): UserExtras {
  return { ...userDefaults, ...(readBag(db)[`user:${userId}`] as Partial<UserExtras> | undefined) };
}

export const saveTenantExtras = (tenantId: string, patch: Partial<TenantExtras>) =>
  request("settings.tenantExtras", (db) => { bag(db)[tenantId] = { ...tenantExtras(db, tenantId), ...patch }; });
export const saveUserExtras = (userId: string, patch: Partial<UserExtras>) =>
  request("settings.userExtras", (db) => { bag(db)[`user:${userId}`] = { ...userExtras(db, userId), ...patch }; });

export const updateProfile = (userId: string, patch: Partial<Pick<User, "name" | "email" | "phone" | "avatarHue">>) =>
  request("settings.profile", (db) => { const u = db.users.find((x) => x.id === userId); if (u) Object.assign(u, patch); });

export const updateTenant = (tenantId: string, patch: Partial<Pick<Tenant, "name" | "nameLatin" | "tagline" | "language" | "city" | "primaryColor">>) =>
  request("settings.tenant", (db) => { const t = db.tenants.find((x) => x.id === tenantId); if (t) Object.assign(t, patch); });

export const setTwoFactor = (userId: string, on: boolean, actor: string) =>
  request("settings.2fa", (db) => {
    const u = db.users.find((x) => x.id === userId);
    if (u) u.twoFactor = on;
    writeAudit(db, { actor, action: on ? "2fa.enable" : "2fa.disable", target: u?.email ?? userId });
  });

export const changePassword = (userId: string, actor: string) =>
  request("settings.password", (db) => {
    bag(db)[`user:${userId}`] = { ...userExtras(db, userId), passwordChangedAt: new Date().toISOString() };
    writeAudit(db, { actor, action: "password.change", target: userId });
  }, 700);

// ---------- Custom roles (brief §7.Q) ----------
export const isBuiltinRole = (r: string): r is Role => builtinRoles.some((x) => x.code === r);
export const customRoles = (db: Db, tenantId: string) => tenantExtras(db, tenantId).customRoles;

/** Permission check that honours custom roles. Unknown ids (e.g. a deleted custom role) get no permissions. */
export function roleCan(db: Db, tenantId: string | null, role: string, perm: Permission) {
  if (isBuiltinRole(role)) return builtinCan(role, perm);
  return !!tenantId && !!customRoles(db, tenantId).find((r) => r.id === role)?.perms.includes(perm);
}

export function roleLabel(db: Db, tenantId: string | null, role: string): [string, string] {
  const b = builtinRoles.find((x) => x.code === role);
  if (b) return [b.label, b.labelHi];
  const c = tenantId ? customRoles(db, tenantId).find((r) => r.id === role) : undefined;
  return c ? [c.name, c.nameHi || c.name] : ["Removed role", "हटाई गई भूमिका"];
}

export type CustomRoleInput = Pick<CustomRole, "name" | "nameHi" | "description" | "perms" | "basedOn">;
const saveRoles = (db: Db, tenantId: string, list: CustomRole[]) => { bag(db)[tenantId] = { ...tenantExtras(db, tenantId), customRoles: list }; };

export const saveCustomRole = (tenantId: string, id: string | null, input: CustomRoleInput, actor: string) =>
  request("roles.save", (db) => {
    const list = customRoles(db, tenantId);
    const name = input.name.trim();
    if (list.some((r) => r.id !== id && r.name.toLowerCase() === name.toLowerCase()) || builtinRoles.some((r) => r.label.toLowerCase() === name.toLowerCase())) throw new Error("name-taken");
    const clean = { ...input, name, nameHi: input.nameHi.trim(), description: input.description.trim(), perms: [...new Set(input.perms)] };
    const existing = id ? list.find((r) => r.id === id) : undefined;
    const role: CustomRole = existing ? { ...existing, ...clean } : { id: newId("cr"), createdAt: new Date().toISOString(), ...clean };
    saveRoles(db, tenantId, existing ? list.map((r) => (r.id === id ? role : r)) : [...list, role]);
    writeAudit(db, { actor, action: existing ? "role.custom.update" : "role.custom.create", target: `${role.name} (${role.perms.length} permissions)` });
    return role;
  });

/** Deletes a custom role. Members still on it must be moved to `reassignTo` first (same request), else it is refused. */
export const deleteCustomRole = (tenantId: string, id: string, actor: string, reassignTo?: RoleId) =>
  request("roles.delete", (db) => {
    const role = customRoles(db, tenantId).find((r) => r.id === id);
    if (!role) return;
    const users = db.members.filter((m) => m.tenantId === tenantId && m.role === id);
    if (users.length && (!reassignTo || reassignTo === id || reassignTo === "owner")) throw new Error("in-use");
    users.forEach((m) => { m.role = reassignTo as Role; });
    saveRoles(db, tenantId, customRoles(db, tenantId).filter((r) => r.id !== id));
    writeAudit(db, { actor, action: "role.custom.delete", target: users.length ? `${role.name} (${users.length} moved to ${reassignTo})` : role.name });
  });

// ---------- Team ----------
export function inviteMember(tenantId: string, contact: string, role: RoleId, actor: string) {
  return request("team.invite", (db) => {
    const isEmail = contact.includes("@");
    let user = db.users.find((u) => (isEmail ? u.email === contact : u.phone === contact));
    if (!user) {
      user = { id: newId("u"), name: isEmail ? contact.split("@")[0]! : `+91 ${contact}`, email: isEmail ? contact : "", phone: isEmail ? "" : contact, avatarHue: (contact.length * 47) % 360, platformRole: null, twoFactor: false, lastLoginAt: "" };
      db.users.push(user);
    }
    if (db.members.some((m) => m.tenantId === tenantId && m.userId === user!.id)) throw new Error("already-member");
    db.members.push({ tenantId, userId: user.id, role: role as Role, status: "invited", joinedAt: new Date().toISOString() });
    writeAudit(db, { actor, action: "member.invite", target: `${contact} as ${role}` });
  });
}

export const resendInvite = (tenantId: string, userId: string) =>
  request("team.resend", (db) => { const m = db.members.find((x) => x.tenantId === tenantId && x.userId === userId); if (m) m.joinedAt = new Date().toISOString(); });

export const changeRole = (tenantId: string, userId: string, role: RoleId, actor: string) =>
  request("team.role", (db) => {
    const m = db.members.find((x) => x.tenantId === tenantId && x.userId === userId);
    if (!m) return;
    const u = db.users.find((x) => x.id === userId);
    writeAudit(db, { actor, action: "role.change", target: `${u?.email || u?.phone || userId}: ${m.role} → ${role}` });
    m.role = role as Role; // custom role ids are stored in the same field (shortcut: Member.role is typed as built-in Role in mock-data)
  });

export const removeMember = (tenantId: string, userId: string, actor: string, invited: boolean) =>
  request("team.remove", (db) => {
    const u = db.users.find((x) => x.id === userId);
    db.members = db.members.filter((x) => !(x.tenantId === tenantId && x.userId === userId));
    writeAudit(db, { actor, action: invited ? "member.invite.revoke" : "member.remove", target: u?.email || u?.phone || userId });
  });

// ---------- Domains (PDF §6.2) ----------
export const hostnamePattern = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

export const addDomain = (tenantId: string, hostname: string, actor: string) =>
  request("domains.add", (db) => {
    if (db.domains.some((d) => d.hostname === hostname)) throw new Error("taken");
    db.domains.push({ id: newId("dom"), tenantId, hostname, isPrimary: false, verifyStatus: "pending", sslStatus: "pending", addedAt: new Date().toISOString(), kind: "custom" });
    writeAudit(db, { actor, action: "domain.add", target: hostname });
  });

/** One poll of the simulated hostname worker: DNS verifies first, then the certificate is issued. */
export const checkDomain = (id: string) =>
  request("domains.check", (db) => {
    const d = db.domains.find((x) => x.id === id);
    if (!d) return null;
    if (d.verifyStatus !== "verified") d.verifyStatus = "verified";
    else if (d.sslStatus !== "active") d.sslStatus = "active";
    return { verify: d.verifyStatus, ssl: d.sslStatus };
  }, 900);

export const setPrimaryDomain = (tenantId: string, id: string, actor: string) =>
  request("domains.primary", (db) => {
    const target = db.domains.find((x) => x.id === id);
    if (!target || target.verifyStatus !== "verified" || target.sslStatus !== "active") throw new Error("not-ready");
    db.domains.forEach((d) => { if (d.tenantId === tenantId) d.isPrimary = d.id === id; });
    const t = db.tenants.find((x) => x.id === tenantId);
    if (t) t.customDomain = target.kind === "custom" ? target.hostname : null;
    writeAudit(db, { actor, action: "domain.primary", target: target.hostname });
  });

export const removeDomain = (tenantId: string, id: string, actor: string) =>
  request("domains.remove", (db) => {
    const d = db.domains.find((x) => x.id === id);
    if (!d || d.kind === "subdomain" || d.isPrimary) throw new Error("protected");
    db.domains = db.domains.filter((x) => x.id !== id);
    writeAudit(db, { actor, action: "domain.remove", target: d.hostname });
  });

// ---------- Account ----------
/** Everything this tenant owns, for the JSON export (media files are exported separately as a zip in production). */
export function exportTenantData(db: Db, tenantId: string) {
  const out: Record<string, unknown> = { exportedAt: new Date().toISOString(), tenant: db.tenants.find((t) => t.id === tenantId) };
  for (const [key, value] of Object.entries(db)) {
    if (Array.isArray(value)) {
      const rows = value.filter((r) => (r as { tenantId?: string }).tenantId === tenantId);
      if (rows.length) out[key] = rows;
    }
  }
  const memberIds = new Set(db.members.filter((m) => m.tenantId === tenantId).map((m) => m.userId));
  out.people = db.users.filter((u) => memberIds.has(u.id)).map((u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone }));
  out.stats = db.stats[tenantId] ?? [];
  out.settings = tenantExtras(db, tenantId);
  return out;
}

export const requestDeletion = (tenantId: string, reason: string, actor: string) =>
  request("account.delete", (db) => {
    bag(db)[tenantId] = { ...tenantExtras(db, tenantId), deletionRequestedAt: new Date().toISOString(), deletionReason: reason };
    writeAudit(db, { actor, action: "tenant.delete.request", target: tenantId, reason });
  }, 800);

export const cancelDeletion = (tenantId: string, actor: string) =>
  request("account.delete.cancel", (db) => {
    bag(db)[tenantId] = { ...tenantExtras(db, tenantId), deletionRequestedAt: null, deletionReason: "" };
    writeAudit(db, { actor, action: "tenant.delete.cancel", target: tenantId });
  });

/** Feature edit rights: built-in roles use the feature's role list; custom roles need "features.manage". */
export const editableBy = (editRoles: Role[], role: RoleId, can: (p: Permission) => boolean) =>
  isBuiltinRole(role) ? editRoles.includes(role) : can("features.manage");
