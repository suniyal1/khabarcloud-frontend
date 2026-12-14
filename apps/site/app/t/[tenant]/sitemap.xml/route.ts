import { articles } from "@khabarcloud/mock-data";
import { getSite, siteOrigin } from "@/lib/tenant";
import { xml, monthOf } from "@/lib/feeds";

// Sitemap index → one sitemap per month (each ≤ 50,000 URLs) (PDF §15).
export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const { db, tenant } = getSite(slug);
  const origin = siteOrigin(tenant);
  const months = new Map<string, string>();
  for (const a of articles(db, tenant.id)) {
    const m = monthOf(a.publishedAt ?? a.updatedAt);
    if (!months.has(m) || months.get(m)! < a.updatedAt) months.set(m, a.updatedAt);
  }
  const entries = [`<sitemap><loc>${origin}/sitemaps/pages.xml</loc></sitemap>`, ...[...months].map(([m, last]) => `<sitemap><loc>${origin}/sitemaps/${m}.xml</loc><lastmod>${last}</lastmod></sitemap>`)];
  return xml(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</sitemapindex>`);
}
