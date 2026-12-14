import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articles, categoryBySlug } from "@khabarcloud/mock-data";
import { getSite, pageMeta, bi } from "@/lib/tenant";
import { Container, PageTitle, Breadcrumbs, JsonLd, pageParam } from "@/components/site/bits";
import { StoryListPage } from "@/components/site/lists";
import { siteOrigin } from "@/lib/tenant";

type P = { params: Promise<{ tenant: string; category: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const [{ tenant: slug, category }, sp] = await Promise.all([params, searchParams]);
  const { db, tenant, ctx } = getSite(slug);
  const cat = categoryBySlug(db, tenant.id, decodeURIComponent(category));
  if (!cat) return {};
  const page = pageParam(sp.page);
  const L = bi(ctx);
  return pageMeta(tenant, page > 1 ? `/${cat.slug}?page=${page}` : `/${cat.slug}`, page > 1 ? `${cat.name} — ${L("पेज", "page")} ${page}` : cat.name,
    L(`${cat.name} की ताज़ा ख़बरें — ${tenant.name}`, `Latest ${cat.name} news from ${tenant.name}`),
    { alternates: { types: { "application/rss+xml": `/${cat.slug}/rss.xml` } } });
}

export default async function CategoryPage({ params, searchParams }: P) {
  const [{ tenant: slug, category }, sp] = await Promise.all([params, searchParams]);
  const { db, tenant, ctx } = getSite(slug);
  const cat = categoryBySlug(db, tenant.id, decodeURIComponent(category));
  if (!cat) notFound();
  const L = bi(ctx);
  const list = articles(db, tenant.id, { categoryId: cat.id });
  const origin = siteOrigin(tenant);
  return (
    <Container>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: L("होम", "Home"), item: origin }, { "@type": "ListItem", position: 2, name: cat.name, item: `${origin}/${cat.slug}` }] }} />
      <Breadcrumbs items={[{ href: "/", label: L("होम", "Home") }, { label: cat.name }]} />
      <PageTitle title={cat.name} color={cat.color} description={L(`${cat.name} से जुड़ी ${list.length} ख़बरें`, `${list.length} stories in ${cat.name}`)} />
      <StoryListPage ctx={ctx} list={list} page={pageParam(sp.page)} base={`/${cat.slug}`} rss={`/${cat.slug}/rss.xml`}
        empty={{ title: L("इस सेक्शन में अभी कोई ख़बर नहीं है", "No stories in this section yet"), description: L("जल्द ही यहाँ नई ख़बरें प्रकाशित होंगी।", "New stories will appear here as soon as they are published.") }} />
    </Container>
  );
}
