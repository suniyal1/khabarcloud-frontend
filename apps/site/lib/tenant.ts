import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getServerDb, tenantBySlug, translateDb, type Db, type Tenant } from "@khabarcloud/mock-data";
import { buildSiteCtx, type SiteCtx } from "@khabarcloud/theme-blocks";

export const img = (seed: string, w = 800) => `/art/${encodeURIComponent(seed)}?w=${w}`;

/** Server-side tenant context for every public page. Suspended or deleted tenants 404. Cached per request. */
export const getSite = cache((segment: string) => {
  const [slug = "", uiLang] = decodeURIComponent(segment).split("~");
  const base = getServerDb();
  const found = tenantBySlug(base, slug);
  if (!found || found.status === "suspended" || found.status === "deleted") notFound();
  // Reader-chosen language (हिन्दी / English): interface and the translated edition of stories, categories and polls.
  const db = uiLang === "hi" || uiLang === "en" ? translateDb(base, found.id, uiLang) : base;
  const tenant = db.tenants.find((t) => t.id === found.id) ?? found;
  const built = buildSiteCtx(db, tenant, { img });
  const ctx = uiLang === "hi" || uiLang === "en" ? { ...built, locale: uiLang as SiteCtx["locale"] } : built;
  const seo = db.seo.find((s) => s.tenantId === tenant.id);
  return { db, tenant, ctx, seo };
});

export const siteOrigin = (t: { customDomain: string | null; slug: string }) => `https://${t.customDomain ?? `${t.slug}.khabarcloud.site`}`;

/** Bilingual picker for server components: L("हिंदी", "English"). */
export const bi = (ctx: Pick<SiteCtx, "locale">) => (hi: string, en: string) => (ctx.locale === "hi" ? hi : en);

/** Feature switch from the tenant's published visibility rules (PDF §12). Page-level only; reader-level checks run in islands. */
export const featureOn = (db: Db, tenantId: string, key: string) => db.features.find((f) => f.tenantId === tenantId && f.key === key)?.enabled ?? false;

export const widgetOn = (ctx: SiteCtx, key: string) => ctx.widgets.find((w) => w.key === key)?.enabled !== false;

/** Per-page metadata: title, description, canonical and OpenGraph on every page (PDF §15). */
export function pageMeta(tenant: Tenant, path: string, title: string, description?: string, extra: Metadata = {}): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path, ...extra.alternates },
    openGraph: { title, description, url: path, siteName: tenant.name, locale: tenant.language.replace("-", "_"), type: "website", ...extra.openGraph },
    ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== "alternates" && k !== "openGraph")),
  };
}

export type TenantParams = { params: Promise<{ tenant: string }> };

/** Fixed demo clock (mock-data NOW = 2026-12-10 11:00 IST). */
export const NOW_ISO = "2026-12-10T05:30:00.000Z";

export function relTime(iso: string | null, locale: "hi" | "en") {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.parse(NOW_ISO) - Date.parse(iso)) / 60000));
  if (locale === "hi") return mins < 60 ? `${mins} मिनट पहले` : mins < 1440 ? `${Math.round(mins / 60)} घंटे पहले` : `${Math.round(mins / 1440)} दिन पहले`;
  return mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} d ago`;
}
