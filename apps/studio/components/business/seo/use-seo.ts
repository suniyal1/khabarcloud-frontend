"use client";

import type { SeoFull } from "@/lib/services/seo";
import { useCurrent } from "@/lib/session";

/** Current tenant's SEO settings plus the URLs the site app serves for it. */
export function useSeo() {
  const { db, tenant } = useCurrent();
  const seo = db.seo.find((s) => s.tenantId === tenant?.id) as SeoFull | undefined;
  const host = tenant ? (seo?.canonicalHost || tenant.customDomain || `${tenant.slug}.khabarcloud.site`) : "";
  const live = (path: string) => `http://localhost:4100${path}?tenant=${tenant?.slug ?? ""}`;
  return { db, tenant, seo, host, live };
}
