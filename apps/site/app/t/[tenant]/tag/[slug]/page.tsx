import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articles, tagBySlug } from "@khabarcloud/mock-data";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle, Breadcrumbs, pageParam } from "@/components/site/bits";
import { StoryListPage } from "@/components/site/lists";

type P = { params: Promise<{ tenant: string; slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug, slug: s } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const tag = tagBySlug(db, tenant.id, decodeURIComponent(s));
  return tag ? pageMeta(tenant, `/tag/${tag.slug}`, `#${tag.name}`, bi(ctx)(`${tag.name} से जुड़ी सभी ख़बरें`, `All stories tagged ${tag.name}`)) : {};
}

export default async function TagPage({ params, searchParams }: P) {
  const [{ tenant: slug, slug: s }, sp] = await Promise.all([params, searchParams]);
  const { db, tenant, ctx } = getSite(slug);
  const tag = tagBySlug(db, tenant.id, decodeURIComponent(s));
  if (!tag) notFound();
  const L = bi(ctx);
  const list = articles(db, tenant.id, { tagId: tag.id });
  return (
    <Container>
      <Breadcrumbs items={[{ href: "/", label: L("होम", "Home") }, { label: L("टैग", "Tag") }, { label: tag.name }]} />
      <PageTitle kicker={L("टैग", "Tag")} title={`#${tag.name}`} description={L(`${list.length} ख़बरें`, `${list.length} stories`)} />
      <StoryListPage ctx={ctx} list={list} page={pageParam(sp.page)} base={`/tag/${tag.slug}`} empty={{ title: L("इस टैग से कोई ख़बर नहीं", "No stories with this tag yet") }} />
    </Container>
  );
}
