import { articles, categoryBySlug } from "@khabarcloud/mock-data";
import { getSite } from "@/lib/tenant";
import { rss, xml } from "@/lib/feeds";

// RSS per category (PDF §15).
export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string; category: string }> }) {
  const { tenant: slug, category } = await params;
  const { db, tenant } = getSite(slug);
  const cat = categoryBySlug(db, tenant.id, decodeURIComponent(category));
  if (!cat) return new Response("Not found", { status: 404 });
  return xml(rss(db, tenant, articles(db, tenant.id, { categoryId: cat.id }), { title: `${cat.name} — ${tenant.name}`, path: `/${cat.slug}`, description: `${cat.name} · ${tenant.tagline}` }));
}
