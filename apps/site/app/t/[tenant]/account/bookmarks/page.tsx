import type { Metadata } from "next";
import { articles, articleUrl, categoryById } from "@khabarcloud/mock-data";
import { getSite, bi, pageMeta, img } from "@/lib/tenant";
import { Container, PageTitle } from "@/components/site/bits";
import { Bookmarks } from "@/components/islands/account";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/account/bookmarks", bi(ctx)("सहेजी गई ख़बरें", "Bookmarks"), undefined, { robots: { index: false, follow: true } });
}

export default async function Page({ params }: P) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  return (
    <Container className="max-w-3xl">
      <PageTitle title={L("सहेजी गई ख़बरें", "Bookmarks")} />
      <Bookmarks tenant={tenant.slug} locale={ctx.locale} articles={articles(db, tenant.id).map((a) => ({ id: a.id, title: a.title, href: articleUrl(db, a), image: img(a.imageSeed, 320), category: categoryById(db, a.categoryId)?.name ?? "" }))} />
    </Container>
  );
}
