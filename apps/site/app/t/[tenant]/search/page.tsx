import type { Metadata } from "next";
import { Search } from "lucide-react";
import { articles } from "@khabarcloud/mock-data";
import { t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle, pageParam } from "@/components/site/bits";
import { StoryListPage } from "@/components/site/lists";

type P = { params: Promise<{ tenant: string }>; searchParams: Promise<{ q?: string; page?: string }> };

export async function generateMetadata({ params, searchParams }: P): Promise<Metadata> {
  const [{ tenant: slug }, { q }] = await Promise.all([params, searchParams]);
  const { tenant, ctx } = getSite(slug);
  // Search result pages are not indexed (robots.txt also disallows /search).
  return pageMeta(tenant, "/search", q ? `${bi(ctx)("खोज", "Search")}: ${q}` : t(ctx.locale, "search"), undefined, { robots: { index: false, follow: true } });
}

export default async function SearchPage({ params, searchParams }: P) {
  const [{ tenant: slug }, sp] = await Promise.all([params, searchParams]);
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const q = (sp.q ?? "").trim().slice(0, 100);
  const list = q ? articles(db, tenant.id, { q }) : [];
  return (
    <Container>
      <PageTitle title={q ? `${L("खोज परिणाम", "Search results")}: “${q}”` : t(ctx.locale, "search")} description={q ? L(`${list.length} ख़बरें मिलीं`, `${list.length} ${list.length === 1 ? "story" : "stories"} found`) : undefined} />
      <form action="/search" role="search" className="mb-8 flex max-w-2xl gap-2">
        <label htmlFor="q" className="sr-only">{t(ctx.locale, "search")}</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder={t(ctx.locale, "searchPlaceholder")} autoFocus={!q} className="h-12 min-w-0 flex-1 rounded-md border border-line bg-surface px-4" />
        <button type="submit" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-md bg-[var(--kc-primary)] px-5 font-semibold text-white"><Search className="size-4" aria-hidden />{t(ctx.locale, "search")}</button>
      </form>
      {q ? (
        <StoryListPage ctx={ctx} list={list} page={pageParam(sp.page)} base={`/search?q=${encodeURIComponent(q)}`} heroFirst={false}
          empty={{ title: t(ctx.locale, "noResults"), description: L("दूसरे शब्दों से खोजें, जैसे “मेट्रो”, “क्रिकेट” या शहर का नाम।", "Try other words, such as “metro”, “cricket” or a neighbourhood name.") }} />
      ) : (
        <div>
          <p className="mb-3 text-sm font-semibold">{L("लोकप्रिय खोजें", "Popular searches")}</p>
          <ul className="flex flex-wrap gap-2">
            {db.tags.filter((tg) => tg.tenantId === tenant.id).slice(0, 10).map((tg) => (
              <li key={tg.id}><a href={`/search?q=${encodeURIComponent(tg.name)}`} className="inline-flex min-h-11 items-center rounded-full bg-surface-2 px-4 text-sm hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{tg.name}</a></li>
            ))}
          </ul>
        </div>
      )}
    </Container>
  );
}
