import Link from "next/link";
import { Rss } from "lucide-react";
import { StoryCard, PopularListBlock, type SiteCtx } from "@khabarcloud/theme-blocks";
import { SiteAd } from "./ad-slot";
import type { Article } from "@khabarcloud/mock-data";
import { bi } from "@/lib/tenant";
import { Empty, Pagination } from "./bits";

/** Paged story grid with a sidebar (popular + ad). Shared by category, tag, author, latest, search, videos and photos. */
export function StoryListPage({ ctx, list, page, perPage = 9, base, empty, rss, heroFirst = true }: {
  ctx: SiteCtx; list: Article[]; page: number; perPage?: number; base: string; empty: { title: string; description?: string }; rss?: string; heroFirst?: boolean;
}) {
  const L = bi(ctx);
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const cur = Math.min(page, pages);
  const slice = list.slice((cur - 1) * perPage, cur * perPage);
  const [hero, ...rest] = heroFirst && cur === 1 ? slice : [undefined, ...slice];
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        {slice.length === 0 ? (
          <Empty title={empty.title} description={empty.description} action={<Link href="/" className="inline-flex min-h-11 items-center rounded-md bg-[var(--kc-primary)] px-4 text-sm font-semibold text-white">{L("होम पेज पर जाएँ", "Go to the home page")}</Link>} />
        ) : (
          <>
            {hero && <div className="mb-8"><StoryCard a={hero} ctx={ctx} variant="hero" priority /></div>}
            <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">{rest.map((a) => a && <StoryCard key={a.id} a={a} ctx={ctx} />)}</div>
            <Pagination page={cur} pages={pages} base={base} locale={ctx.locale} />
          </>
        )}
      </div>
      <aside className="space-y-6 lg:col-span-4">
        <PopularListBlock ctx={ctx} />
        <SiteAd ctx={ctx} slot="mrec" />
        {rss && <a href={rss} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline"><Rss className="size-4" aria-hidden />RSS {L("फ़ीड", "feed")}</a>}
      </aside>
    </div>
  );
}
