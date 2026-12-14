import { articles, articleUrl } from "@khabarcloud/mock-data";
import { getSite, siteOrigin, NOW_ISO } from "@/lib/tenant";
import { xml, xmlEsc } from "@/lib/feeds";

// Google News sitemap: last 2 days, max 1,000 URLs, publication name + language (PDF §15).
export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const { db, tenant, seo } = getSite(slug);
  const origin = siteOrigin(tenant);
  const since = Date.parse(NOW_ISO) - 2 * 86_400_000;
  const lang = tenant.language.slice(0, 2);
  const items = articles(db, tenant.id).filter((a) => a.publishedAt && Date.parse(a.publishedAt) >= since).slice(0, 1000).map((a) =>
    `<url><loc>${origin}${xmlEsc(articleUrl(db, a))}</loc><news:news><news:publication><news:name>${xmlEsc(seo?.googleNewsName ?? tenant.name)}</news:name><news:language>${lang}</news:language></news:publication><news:publication_date>${a.publishedAt}</news:publication_date><news:title>${xmlEsc(a.title)}</news:title></news:news></url>`);
  return xml(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${items.join("\n")}\n</urlset>`, 60);
}
