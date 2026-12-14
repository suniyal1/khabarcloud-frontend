import { request } from "@khabarcloud/api-client";
import { newId, type AbuseReport, type Db, type PluginDef, type SupportTicket, type Tenant } from "@khabarcloud/mock-data";

/** Append-only audit entry (the audit log is never edited or deleted). */
export function writeAudit(db: Db, e: { actor: string; action: string; target: string; reason?: string }) {
  db.audit.unshift({ id: newId("au"), at: new Date().toISOString(), ip: "127.0.0.1 (demo)", ...e });
}

// Platform-only fields that the shared types do not carry yet; stored on the same records.
export interface PlanOverride { seats: number | null; storageGb: number | null; until: string; reason: string }
export type TenantX = Tenant & { override?: PlanOverride; suspendReason?: string };
export type PluginX = PluginDef & { reviewStatus?: "pending" | "approved" | "rejected"; reviewNote?: string };
export const reviewStatusOf = (p: PluginDef) => (p as PluginX).reviewStatus ?? (p.level === "marketplace" && p.installs < 200 ? "pending" : "approved");

const tenantOf = (db: Db, id: string) => {
  const t = db.tenants.find((x) => x.id === id);
  if (!t) throw new Error("Tenant not found");
  return t as TenantX;
};

export const adminService = {
  setTenantStatus: (actor: string, tenantId: string, status: "active" | "suspended", reason: string) =>
    request("admin.tenant.status", (db) => {
      const t = tenantOf(db, tenantId);
      t.status = status;
      t.suspendReason = status === "suspended" ? reason : undefined;
      const sub = db.subscriptions.find((s) => s.tenantId === tenantId);
      if (sub) sub.status = status === "suspended" ? "canceled" : "active";
      writeAudit(db, { actor, action: status === "suspended" ? "tenant.suspend" : "tenant.activate", target: `${t.id} (${t.name})`, reason });
    }),

  overridePlan: (actor: string, tenantId: string, o: PlanOverride) =>
    request("admin.tenant.override", (db) => {
      const t = tenantOf(db, tenantId);
      t.override = o;
      const parts = [o.seats ? `+${o.seats} seats` : "", o.storageGb ? `+${o.storageGb} GB` : ""].filter(Boolean).join(", ");
      writeAudit(db, { actor, action: "plan.override", target: `${t.id} → ${parts} until ${o.until}`, reason: o.reason });
    }),

  clearOverride: (actor: string, tenantId: string) =>
    request("admin.tenant.override.clear", (db) => {
      const t = tenantOf(db, tenantId);
      delete t.override;
      writeAudit(db, { actor, action: "plan.override.remove", target: t.id });
    }),

  impersonate: (actor: string, tenantId: string, reason: string, minutes: number, end = false) =>
    request("admin.impersonation", (db) => {
      const t = tenantOf(db, tenantId);
      writeAudit(db, end
        ? { actor, action: "impersonation.end", target: t.id }
        : { actor, action: "impersonation.start", target: `${t.id} (${t.name}) for ${minutes} min`, reason });
    }, 250),

  setAbuseStatus: (actor: string, id: string, status: AbuseReport["status"], note: string) =>
    request("admin.abuse.status", (db) => {
      const r = db.abuse.find((x) => x.id === id);
      if (!r) throw new Error("Report not found");
      r.status = status;
      writeAudit(db, { actor, action: `abuse.${status}`, target: `${r.id} (${r.tenantId})`, reason: note || undefined });
    }),

  updateTheme: (actor: string, id: string, patch: { status?: "published" | "draft"; isPremium?: boolean }) =>
    request("admin.theme.update", (db) => {
      const th = db.themes.find((x) => x.id === id);
      if (!th) throw new Error("Theme not found");
      Object.assign(th, patch);
      writeAudit(db, { actor, action: patch.status ? `theme.${patch.status === "published" ? "publish" : "unpublish"}` : "theme.premium", target: `${th.name} ${th.version}` });
    }, 300),

  updateTemplate: (actor: string, id: string, isPremium: boolean) =>
    request("admin.template.update", (db) => {
      const tp = db.templates.find((x) => x.id === id);
      if (!tp) throw new Error("Template not found");
      tp.isPremium = isPremium;
      writeAudit(db, { actor, action: "template.premium", target: `${tp.name} → ${isPremium ? "premium" : "free"}` });
    }, 300),

  reviewPlugin: (actor: string, code: string, status: "approved" | "rejected", note: string) =>
    request("admin.plugin.review", (db) => {
      const p = db.plugins.find((x) => x.code === code) as PluginX | undefined;
      if (!p) throw new Error("Plugin not found");
      p.reviewStatus = status;
      p.reviewNote = note;
      writeAudit(db, { actor, action: `plugin.${status === "approved" ? "approve" : "reject"}`, target: `${p.code}@${p.version}`, reason: note || undefined });
    }),

  /** System banner: one notification per tenant, ids prefixed "sys-" so the sent list can be rebuilt. */
  broadcast: (actor: string, n: { title: string; body: string; kind: "info" | "warning" | "error" | "success" }) =>
    request("admin.notify.broadcast", (db) => {
      const batch = newId("sys");
      const at = new Date().toISOString();
      db.tenants.filter((t) => t.status !== "deleted").forEach((t) =>
        db.notifications.unshift({ id: `${batch}-${t.id}`, tenantId: t.id, at, title: n.title, body: n.body, kind: n.kind, read: false }));
      writeAudit(db, { actor, action: "notification.broadcast", target: `${db.tenants.length} tenants: ${n.title}` });
    }),

  replyTicket: (actor: string, id: string, text: string, status: SupportTicket["status"]) =>
    request("admin.ticket.reply", (db) => {
      const t = db.tickets.find((x) => x.id === id);
      if (!t) throw new Error("Ticket not found");
      if (text.trim()) t.messages.push({ from: actor, at: new Date().toISOString(), text: text.trim() });
      t.status = status;
    }),

  setTicket: (id: string, patch: Partial<Pick<SupportTicket, "status" | "assignee" | "priority">>) =>
    request("admin.ticket.update", (db) => {
      const t = db.tickets.find((x) => x.id === id);
      if (t) Object.assign(t, patch);
    }, 200),
};
