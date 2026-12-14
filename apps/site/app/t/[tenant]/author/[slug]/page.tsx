import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { articles, authorBySlug } from "@khabarcloud/mock-data";
import { getSite, bi, pageMeta, siteOrigin } from "@/lib/tenant";
import { Container, Breadcrumbs, JsonLd, pageParam } from "@/components/site/bits";
import { StoryListPage } from "@/components/site/lists";

type P = { params: Promise<{ tenant: string; slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug, slug: a } = await params;
  const { db, tenant } = getSite(slug);
  const au = authorBySlug(db, tenant.id, decodeURIComponent(a));
  return au ? pageMeta(tenant, `/author/${au.slug}`, au.name, `${au.beat} — ${au.bio}`, { openGraph: { type: "profile" } }) : {};
}

export default async function AuthorPage({ params, searchParams }: P) {
  const [{ tenant: slug, slug: a }, sp] = await Promise.all([params, searchParams]);
  const { db, tenant, ctx } = getSite(slug);
  const au = authorBySlug(db, tenant.id, decodeURIComponent(a));
  if (!au) notFound();
  const L = bi(ctx);
  const list = articles(db, tenant.id, { authorId: au.id });
  return (
    <Container>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Person", name: au.name, jobTitle: au.beat, description: au.bio, url: `${siteOrigin(tenant)}/author/${au.slug}`, worksFor: { "@type": "NewsMediaOrganization", name: tenant.name } }} />
      <Breadcrumbs items={[{ href: "/", label: L("होम", "Home") }, { label: L("लेखक", "Authors") }, { label: au.name }]} />
      <header className="mb-8 flex flex-col gap-4 rounded-[var(--kc-radius)] border border-line bg-surface p-5 sm:flex-row sm:items-center">
        <span className="flex size-20 shrink-0 items-center justify-center rounded-full text-3xl font-bold text-white" style={{ background: `hsl(${au.hue} 55% 42%)` }} aria-hidden>{au.name.replace(/^डॉ\.\s*/, "").charAt(0)}</span>
        <div>
          <h1 className="font-serif text-2xl font-bold sm:text-3xl">{au.name}</h1>
          <p className="font-semibold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{au.beat}</p>
          <p className="mt-1 text-muted">{au.bio}</p>
          <p className="mt-2 text-sm text-muted">{L(`${list.length} प्रकाशित ख़बरें`, `${list.length} published stories`)}</p>
        </div>
      </header>
      <StoryListPage ctx={ctx} list={list} page={pageParam(sp.page)} base={`/author/${au.slug}`} heroFirst={false} empty={{ title: L("इस लेखक की अभी कोई ख़बर प्रकाशित नहीं हुई", "No published stories by this author yet") }} />
    </Container>
  );
}
