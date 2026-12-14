import { articles, articleUrl } from "@khabarcloud/mock-data";
import { getSite, siteOrigin, img } from "@/lib/tenant";
import { xml, xmlEsc, monthOf } from "@/lib/feeds";

// /sitemaps/2026-12.xml → that month's articles with image tags; /sitemaps/pages.xml → sections and fixed pages.
export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string; month: string }> }) {
  const { tenant: slug, month } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const origin = siteOrigin(tenant);
  const key = month.replace(/\.xml$/, "");
  let urls: string[];
  if (key === "pages") {
    const paths = ["/", "/latest", "/epaper", "/videos", "/photos", "/live", "/live-tv", "/radio", "/rashifal", "/about", "/contact", "/grievance", ...ctx.categories.map((c) => `/${c.slug}`)];
    urls = paths.map((p) => `<url><loc>${origin}${p}</loc><changefreq>hourly</changefreq></url>`);
  } else {
    if (!/^\d{4}-\d{2}$/.test(key)) return new Response("Not found", { status: 404 });
    urls = articles(db, tenant.id).filter((a) => monthOf(a.publishedAt ?? a.updatedAt) === key).slice(0, 50_000).map((a) =>
      `<url><loc>${origin}${xmlEsc(articleUrl(db, a))}</loc><lastmod>${a.updatedAt}</lastmod><image:image><image:loc>${origin}${xmlEsc(img(a.imageSeed, 1200))}</image:loc><image:caption>${xmlEsc(a.imageAlt)}</image:caption></image:image></url>`);
    if (!urls.length) return new Response("Not found", { status: 404 });
  }
  return xml(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join("\n")}\n</urlset>`);
}
