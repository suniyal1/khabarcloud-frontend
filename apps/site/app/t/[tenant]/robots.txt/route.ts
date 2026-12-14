import { getSite, siteOrigin } from "@/lib/tenant";

// Per-tenant robots.txt from the SEO settings (PDF §15). A noindex tenant blocks everything.
export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const { tenant, seo } = getSite(slug);
  const origin = siteOrigin(tenant);
  const body = tenant.noindex
    ? "User-agent: *\nDisallow: /\n"
    : `${(seo?.robots ?? "User-agent: *\nAllow: /").replace(/^Sitemap:.*$/gm, "").trim()}\nDisallow: /account\nDisallow: /login\n\nSitemap: ${origin}/sitemap.xml\nSitemap: ${origin}/news-sitemap.xml\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
