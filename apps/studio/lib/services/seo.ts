import { request } from "@khabarcloud/api-client";
import { newId, type Db, type Redirect, type SeoSettings } from "@khabarcloud/mock-data";

/** Extra SEO defaults kept next to SeoSettings (the shared type predates them). */
export type SeoFull = SeoSettings & Partial<{ canonicalHost: string; ogImageSeed: string; twitterHandle: string; twitterCard: "summary_large_image" | "summary"; ogSiteName: string; newsSitemap: boolean; rssEnabled: boolean }>;

const find = (db: Db, tenantId: string) => {
  const s = db.seo.find((x) => x.tenantId === tenantId);
  if (!s) throw new Error("SEO settings not found");
  return s as SeoFull;
};

export const seoService = {
  save: (tenantId: string, patch: Partial<SeoFull>) => request("seo.save", (db) => { Object.assign(find(db, tenantId), patch); }),
  addRedirect: (tenantId: string, r: Pick<Redirect, "from" | "to" | "code">) =>
    request("seo.addRedirect", (db) => {
      if (db.redirects.some((x) => x.tenantId === tenantId && x.from === r.from)) throw new Error("A redirect for this path already exists");
      db.redirects.unshift({ id: newId("rd"), tenantId, hits: 0, ...r });
    }),
  updateRedirect: (id: string, r: Pick<Redirect, "from" | "to" | "code">) => request("seo.updateRedirect", (db) => { const x = db.redirects.find((y) => y.id === id); if (x) Object.assign(x, r); }),
  deleteRedirect: (id: string) => request("seo.deleteRedirect", (db) => { db.redirects = db.redirects.filter((x) => x.id !== id); }),
};

export const setNoindex = (tenantId: string, noindex: boolean) =>
  request("seo.noindex", (db) => { const t = db.tenants.find((x) => x.id === tenantId); if (t) t.noindex = noindex; });
