import { request } from "@khabarcloud/api-client";
import { newId, type ApiKey, type Db, type PluginDef, type Webhook } from "@khabarcloud/mock-data";
import { writeAudit } from "./admin";

// Plugins, webhooks, API keys and custom blocks (PDF §5 Partner API, §13 plugin platform). All simulated locally.

export interface Delivery { id: string; webhookId: string; at: string; event: string; status: number; ms: number; test?: boolean }
export interface CustomBlock { id: string; tenantId: string; name: string; template: string; sample: Record<string, string>; slot: string; enabled: boolean; updatedAt: string }
export type StoredKey = ApiKey & { hash?: string };
type PrivateDef = PluginDef & { ownerTenantId?: string };
/** Extra collections this module keeps on the demo DB (persisted with it). */
export type PluginDb = Db & { kcDeliveries?: Delivery[]; kcBlocks?: CustomBlock[] };
const ext = (db: Db) => db as PluginDb;

export const webhookEvents = ["article.published", "article.updated", "edition.published", "campaign.updated", "comment.created", "subscription.updated"] as const;
export const keyScopes = ["articles:read", "editions:read", "categories:read", "articles:write", "media:write", "ads:read"] as const;
export const readScopes = keyScopes.filter((s) => s.endsWith(":read"));

// ---------- crypto helpers (browser Web Crypto; nothing leaves the browser) ----------
const B62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export function randomToken(bytes = 32) {
  const buf = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(buf, (b) => B62[b % 62]).join("");
}
export async function sha256Hex(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
/** Full key is returned once to the caller; only the 12-char prefix and the SHA-256 hash are stored. */
export async function generateApiKey(type: ApiKey["type"]) {
  const full = `${type === "secret" ? "sk" : "pk"}_live_${randomToken(32)}`;
  return { full, prefix: full.slice(0, 12), hash: await sha256Hex(full) };
}

// ---------- versions (mock release history per plugin) ----------
const bump = (v: string, d: number) => { const p = v.split(".").map(Number); p[2] = Math.max(0, (p[2] ?? 0) + d); return p.join("."); };
export function releases(def: PluginDef) {
  return [
    { version: bump(def.version, 1), date: "2026-12-08", notes: "Faster first paint; fixes Devanagari line-height in narrow slots.", latest: true },
    { version: def.version, date: "2026-11-20", notes: "Settings for colour theme; accessibility labels on all controls.", latest: false },
    { version: bump(def.version, -1) === def.version ? "0.9.0" : bump(def.version, -1), date: "2026-10-30", notes: "Initial release on the marketplace.", latest: false },
  ];
}

export function errorLogs(code: string, count: number) {
  const msgs = ["Host did not answer within 3 s", "Permission denied: editions.latest", "Feed returned HTTP 502 (upstream)", "Bundle exceeded 250 KB budget, frame unloaded"];
  return Array.from({ length: Math.min(count, 8) }, (_, i) => ({ id: `${code}-e${i}`, at: new Date(Date.parse("2026-12-10T05:30:00.000Z") - (i * 2.7 + 0.3) * 3_600_000).toISOString(), level: i % 3 === 0 ? "error" : "warn", message: msgs[i % msgs.length]! }));
}

const actor = (db: Db, userId: string | null | undefined) => db.users.find((u) => u.id === userId)?.name ?? "Studio user";

// ---------- plugin lifecycle ----------
export const installPlugin = (tenantId: string, code: string, userId?: string | null) => request("plugins.install", (db) => {
  const def = db.plugins.find((p) => p.code === code);
  if (!def || db.pluginInstalls.some((i) => i.tenantId === tenantId && i.code === code)) return;
  db.pluginInstalls.push({ tenantId, code, enabled: true, version: def.version, settings: Object.fromEntries(def.settingsSchema.map((s) => [s.key, s.default])), installedAt: new Date().toISOString(), errors24h: 0, p95ms: 0, calls24h: 0 });
  writeAudit(db, { actor: actor(db, userId), action: "plugin.install", target: `${tenantId}: ${code}@${def.version} (${def.permissions.join(", ")})` });
});

export const setPluginEnabled = (tenantId: string, code: string, enabled: boolean, userId?: string | null, kill = false) => request(kill ? "plugins.kill" : "plugins.toggle", (db) => {
  const i = db.pluginInstalls.find((x) => x.tenantId === tenantId && x.code === code);
  if (i) i.enabled = enabled;
  writeAudit(db, { actor: actor(db, userId), action: kill ? "plugin.kill_switch" : enabled ? "plugin.activate" : "plugin.deactivate", target: `${tenantId}: ${code}` });
}, kill ? 150 : 400);

export const uninstallPlugin = (tenantId: string, code: string, userId?: string | null) => request("plugins.uninstall", (db) => {
  db.pluginInstalls = db.pluginInstalls.filter((x) => !(x.tenantId === tenantId && x.code === code));
  writeAudit(db, { actor: actor(db, userId), action: "plugin.uninstall", target: `${tenantId}: ${code}` });
});

export const savePluginSettings = (tenantId: string, code: string, settings: Record<string, string | number | boolean>) => request("plugins.settings", (db) => {
  const i = db.pluginInstalls.find((x) => x.tenantId === tenantId && x.code === code);
  if (i) i.settings = settings;
});

export const setPluginVersion = (tenantId: string, code: string, version: string, userId?: string | null) => request("plugins.version", (db) => {
  const i = db.pluginInstalls.find((x) => x.tenantId === tenantId && x.code === code);
  if (i) { writeAudit(db, { actor: actor(db, userId), action: "plugin.version", target: `${tenantId}: ${code} ${i.version} → ${version}` }); i.version = version; }
}, 700);

/** Level-2 private plugin: register a validated manifest for this tenant only (code review is simulated). */
export const registerPrivatePlugin = (tenantId: string, publisher: string, m: { id: string; version: string; slots: string[]; permissions: string[]; name: string; description: string }) => request("plugins.private", (db) => {
  if (db.plugins.some((p) => p.code === m.id)) throw new Error("A plugin with this id already exists");
  const def: PrivateDef = { code: m.id, name: m.name, description: m.description, minPlan: "pro", level: "private", version: m.version, publisher, permissions: m.permissions, slots: m.slots, rating: 0, installs: 0, settingsSchema: [], ownerTenantId: tenantId };
  db.plugins.push(def);
}, 800);

export const pluginOwner = (p: PluginDef) => (p as PrivateDef).ownerTenantId;

// ---------- webhooks ----------
export const deliveries = (db: Db, webhookId: string) => (ext(db).kcDeliveries ?? []).filter((d) => d.webhookId === webhookId);
export function seedDeliveries(w: Webhook): Delivery[] {
  return Array.from({ length: 5 }, (_, i) => ({ id: `${w.id}-d${i}`, webhookId: w.id, at: new Date(Date.parse(w.lastDeliveryAt ?? "2026-12-10T05:30:00.000Z") - i * 47 * 60_000).toISOString(), event: w.events[i % w.events.length]!, status: w.status === "failing" ? 502 : 200, ms: 120 + i * 37 }));
}

export const createWebhook = (tenantId: string, url: string, events: string[], userId?: string | null) => request("webhooks.create", (db) => {
  const secret = `whsec_${randomToken(32)}`;
  db.webhooks.push({ id: newId("wh"), tenantId, url, events, status: "active", lastDeliveryAt: null, secretPrefix: secret.slice(0, 10) });
  writeAudit(db, { actor: actor(db, userId), action: "webhook.create", target: url });
  return secret;
});

export const updateWebhook = (id: string, patch: Partial<Pick<Webhook, "url" | "events" | "status">>) => request("webhooks.update", (db) => {
  const w = db.webhooks.find((x) => x.id === id);
  if (w) Object.assign(w, patch);
});

export const rotateWebhookSecret = (id: string) => request("webhooks.rotate", (db) => {
  const secret = `whsec_${randomToken(32)}`;
  const w = db.webhooks.find((x) => x.id === id);
  if (w) w.secretPrefix = secret.slice(0, 10);
  return secret;
});

export const deleteWebhook = (id: string, userId?: string | null) => request("webhooks.delete", (db) => {
  const w = db.webhooks.find((x) => x.id === id);
  db.webhooks = db.webhooks.filter((x) => x.id !== id);
  if (w) writeAudit(db, { actor: actor(db, userId), action: "webhook.delete", target: w.url });
});

/** Simulated signed test delivery: hosts named like "example-agency" (or failing hooks) answer 502. */
export const testWebhook = (id: string) => request("webhooks.test", (db) => {
  const w = db.webhooks.find((x) => x.id === id);
  if (!w) return null;
  const fail = w.status === "disabled" ? false : /example-agency|fail/.test(w.url);
  const d: Delivery = { id: newId("dl"), webhookId: id, at: new Date().toISOString(), event: "ping", status: w.status === "disabled" ? 0 : fail ? 502 : 200, ms: 90 + Math.round(Math.random() * 300), test: true };
  const e = ext(db);
  e.kcDeliveries = [d, ...(e.kcDeliveries ?? [])].slice(0, 200);
  if (w.status !== "disabled") { w.lastDeliveryAt = d.at; w.status = fail ? "failing" : "active"; }
  return d;
}, 900);

// ---------- API keys ----------
export const createApiKey = async (tenantId: string, input: { name: string; type: ApiKey["type"]; scopes: string[]; origins: string[] }, userId?: string | null) => {
  const k = await generateApiKey(input.type);
  await request("apikeys.create", (db) => {
    const key: StoredKey = { id: newId("key"), tenantId, name: input.name, type: input.type, prefix: k.prefix, hash: k.hash, scopes: input.scopes, origins: input.origins, createdAt: new Date().toISOString(), lastUsedAt: null, calls30d: 0 };
    db.apiKeys.push(key);
    writeAudit(db, { actor: actor(db, userId), action: "apikey.create", target: `${k.prefix} (${input.name})` });
  });
  return k.full;
};

export const revokeApiKey = (id: string, userId?: string | null) => request("apikeys.revoke", (db) => {
  const k = db.apiKeys.find((x) => x.id === id);
  db.apiKeys = db.apiKeys.filter((x) => x.id !== id);
  if (k) writeAudit(db, { actor: actor(db, userId), action: "apikey.revoke", target: `${k.prefix} (${k.name})` });
});

// ---------- custom blocks (Level 1) ----------
export const blocks = (db: Db, tenantId: string) => (ext(db).kcBlocks ?? []).filter((b) => b.tenantId === tenantId);

export const saveBlock = (b: Omit<CustomBlock, "id" | "updatedAt"> & { id?: string }) => request("blocks.save", (db) => {
  const e = ext(db);
  const list = e.kcBlocks ?? [];
  const row: CustomBlock = { ...b, id: b.id ?? newId("blk"), updatedAt: new Date().toISOString() };
  e.kcBlocks = b.id ? list.map((x) => (x.id === b.id ? row : x)) : [...list, row];
  return row;
});

export const deleteBlock = (id: string) => request("blocks.delete", (db) => {
  const e = ext(db);
  e.kcBlocks = (e.kcBlocks ?? []).filter((x) => x.id !== id);
});

/** Field names used in a {{template}}, in order of first use. */
export const templateFields = (t: string) => [...new Set(Array.from(t.matchAll(/\{\{\s*(\w+)\s*\}\}/g), (m) => m[1]!))];
