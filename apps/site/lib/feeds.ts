import { articleUrl, type Article, type Db, type Tenant } from "@khabarcloud/mock-data";
import { img, siteOrigin } from "./tenant";

export const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export const xml = (body: string, maxAge = 300) =>
  new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": `public, max-age=${maxAge}, stale-while-revalidate=600` } });

export function rss(db: Db, tenant: Tenant, list: Article[], opts: { title: string; path: string; description: string }) {
  const origin = siteOrigin(tenant);
  const items = list.slice(0, 50).map((a) => {
    const url = `${origin}${articleUrl(db, a)}`;
    return `<item><title>${xmlEsc(a.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${xmlEsc(a.subtitle || a.excerpt)}</description>${a.publishedAt ? `<pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate>` : ""}<enclosure url="${origin}${xmlEsc(img(a.imageSeed, 1200))}" type="image/svg+xml" length="0"/></item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xmlEsc(opts.title)}</title><link>${origin}${opts.path}</link><description>${xmlEsc(opts.description)}</description><language>${tenant.language.toLowerCase()}</language><atom:link href="${origin}${opts.path === "/" ? "" : opts.path}/rss.xml" rel="self" type="application/rss+xml"/>
${items.join("\n")}
</channel></rss>`;
}

export const monthOf = (iso: string) => iso.slice(0, 7);
