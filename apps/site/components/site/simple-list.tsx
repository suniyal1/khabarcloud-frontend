import type { Metadata } from "next";
import { articles, type ArticleFilter } from "@khabarcloud/mock-data";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle, pageParam } from "./bits";
import { StoryListPage } from "./lists";

type Copy = { title: [string, string]; description: [string, string]; empty: [string, string] };
type P = { params: Promise<{ tenant: string }>; searchParams: Promise<{ page?: string }> };

/** Builds metadata + page for a filtered story list (latest, videos, photos, breaking, live). */
export function simpleList(path: string, filter: ArticleFilter, copy: Copy) {
  async function generateMetadata({ params }: P): Promise<Metadata> {
    const { tenant: slug } = await params;
    const { tenant, ctx } = getSite(slug);
    const L = bi(ctx);
    return pageMeta(tenant, path, L(...copy.title), L(...copy.description));
  }
  async function Page({ params, searchParams }: P) {
    const [{ tenant: slug }, sp] = await Promise.all([params, searchParams]);
    const { db, tenant, ctx } = getSite(slug);
    const L = bi(ctx);
    return (
      <Container>
        <PageTitle title={L(...copy.title)} description={L(...copy.description)} />
        <StoryListPage ctx={ctx} list={articles(db, tenant.id, filter)} page={pageParam(sp.page)} base={path} empty={{ title: L(...copy.empty) }} />
      </Container>
    );
  }
  return { generateMetadata, Page };
}
