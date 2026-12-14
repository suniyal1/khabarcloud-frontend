import { articles } from "@khabarcloud/mock-data";
import { getSite } from "@/lib/tenant";
import { rss, xml } from "@/lib/feeds";

export async function GET(_req: Request, { params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const { db, tenant, seo } = getSite(slug);
  return xml(rss(db, tenant, articles(db, tenant.id), { title: tenant.name, path: "/", description: seo?.description ?? tenant.tagline }));
}
