import type { Db } from "./fixtures/build";
import type { Article, ArticleStatus, Tenant } from "./types";

// Pure read helpers shared by the site (server) and the studio (client).

export const tenantBySlug = (db: Db, slug: string) => db.tenants.find((t) => t.slug === slug) ?? null;
export const tenantById = (db: Db, id: string) => db.tenants.find((t) => t.id === id) ?? null;

/** Mock of GET /public/resolve?host= — maps a hostname to a tenant (PDF §6.1). */
export function resolveHost(db: Db, host: string): Tenant | null {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  const domain = db.domains.find((d) => d.hostname === h && d.verifyStatus === "verified");
  if (domain) return tenantById(db, domain.tenantId);
  const sub = h.split(".")[0] ?? "";
  if (h.endsWith(".khabarcloud.site") || h.endsWith(".localhost")) return tenantBySlug(db, sub === "demo" ? "suryodaytimes" : sub);
  return null;
}

export interface ArticleFilter { status?: ArticleStatus | "all"; categoryId?: string; tagId?: string; authorId?: string; q?: string; kind?: Article["kind"]; breaking?: boolean; limit?: number }

export function articles(db: Db, tenantId: string, f: ArticleFilter = {}): Article[] {
  const status = f.status ?? "published";
  const q = f.q?.trim().toLowerCase();
  let list = db.articles.filter((a) =>
    a.tenantId === tenantId &&
    (status === "all" || a.status === status) &&
    (!f.categoryId || a.categoryId === f.categoryId) &&
    (!f.tagId || a.tagIds.includes(f.tagId)) &&
    (!f.authorId || a.authorId === f.authorId) &&
    (!f.kind || a.kind === f.kind) &&
    (f.breaking === undefined || a.isBreaking === f.breaking) &&
    (!q || `${a.title} ${a.subtitle} ${a.excerpt}`.toLowerCase().includes(q)),
  );
  list = list.sort((a, b) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt));
  return f.limit ? list.slice(0, f.limit) : list;
}

export const popular = (db: Db, tenantId: string, n = 5) => articles(db, tenantId).sort((a, b) => b.views - a.views).slice(0, n);

export const articleBySlug = (db: Db, tenantId: string, slug: string) => db.articles.find((a) => a.tenantId === tenantId && a.slug === slug) ?? null;
export const articleById = (db: Db, id: string) => db.articles.find((a) => a.id === id) ?? null;

export function related(db: Db, a: Article, n = 4) {
  return articles(db, a.tenantId).filter((x) => x.id !== a.id && (x.categoryId === a.categoryId || x.tagIds.some((t) => a.tagIds.includes(t)))).slice(0, n);
}

export const categories = (db: Db, tenantId: string) => db.categories.filter((c) => c.tenantId === tenantId).sort((a, b) => a.sortOrder - b.sortOrder);
export const categoryBySlug = (db: Db, tenantId: string, slug: string) => db.categories.find((c) => c.tenantId === tenantId && c.slug === slug) ?? null;
export const categoryById = (db: Db, id: string) => db.categories.find((c) => c.id === id) ?? null;
export const authorById = (db: Db, id: string) => db.authors.find((a) => a.id === id) ?? null;
export const authorBySlug = (db: Db, tenantId: string, slug: string) => db.authors.find((a) => a.tenantId === tenantId && a.slug === slug) ?? null;
export const tagById = (db: Db, id: string) => db.tags.find((t) => t.id === id) ?? null;
export const tagBySlug = (db: Db, tenantId: string, slug: string) => db.tags.find((t) => t.tenantId === tenantId && t.slug === slug) ?? null;

export const editions = (db: Db, tenantId: string) => db.editions.filter((e) => e.tenantId === tenantId).sort((a, b) => b.date.localeCompare(a.date));
export const editionById = (db: Db, id: string) => db.editions.find((e) => e.id === id) ?? null;

export function readingMinutes(html: string) {
  const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export const articleUrl = (db: Db, a: Article) => `/${categoryById(db, a.categoryId)?.slug ?? "news"}/${a.slug}`;

export function storageLimitMb(plan: Tenant["plan"]) {
  return { free: 1, starter: 20, pro: 100, business: 500 }[plan] * 1024;
}

export function sumStats(db: Db, key: string, days: number) {
  const rows = (db.stats[key] ?? []).slice(-days);
  return rows.reduce((acc, r) => ({ views: acc.views + r.views, readers: acc.readers + r.readers, epaperReads: acc.epaperReads + r.epaperReads, adImpressions: acc.adImpressions + r.adImpressions, adClicks: acc.adClicks + r.adClicks, revenue: acc.revenue + r.revenue }), { views: 0, readers: 0, epaperReads: 0, adImpressions: 0, adClicks: 0, revenue: 0 });
}

/** Very small HTML sanitiser for the prototype: keeps a safe tag subset, drops scripts, event handlers and javascript: URLs. */
export function sanitizeHtml(html: string) {
  return html
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*\/?>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"');
}

export function csv(rows: Record<string, string | number | null>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]!);
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}
