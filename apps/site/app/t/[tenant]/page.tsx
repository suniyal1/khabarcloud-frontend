import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { t } from "@khabarcloud/i18n";
import { RenderLayout, defaultHomeLayout, PopularListBlock, StoryCard, SidebarWidgetsBlock, LiveTvWidgetBlock, RadioWidgetBlock, RashifalWidgetBlock, type PuckLikeData, type SiteCtx } from "@khabarcloud/theme-blocks";
import { getSite, bi, widgetOn, featureOn, relTime, type TenantParams } from "@/lib/tenant";
import { PollIsland, NewsletterIsland } from "@/components/islands/engage";
import { SiteAd } from "@/components/site/ad-slot";

type Item = PuckLikeData["content"][number];

// Every home section from the brief (§6.C) must be present whatever the theme preset leaves out.
const REQUIRED: Item[] = [
  { type: "LeadStories", props: { id: "req-lead", count: 7 } },
  { type: "AdSlot", props: { id: "req-ad", size: "leaderboard" } },
  { type: "NewsWithSidebar", props: { id: "req-news", title: "" } },
  { type: "VideoRow", props: { id: "req-video", title: "" } },
  { type: "CategorySections", props: { id: "req-cats", count: 4 } },
  { type: "PhotoGallery", props: { id: "req-photos", title: "" } },
  { type: "WidgetStrip", props: { id: "req-widgets" } },
  { type: "Newsletter", props: { id: "req-newsletter" } },
];

function TrendingSection({ ctx }: { ctx: SiteCtx }) {
  const L = bi(ctx);
  const live = ctx.latest.filter((a) => a.kind === "live");
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-6 lg:grid-cols-3">
      <div className="lg:col-span-2"><PopularListBlock ctx={ctx} kind="trending" /></div>
      <div className="space-y-4">
        <div className="rounded-[var(--kc-radius)] border border-line bg-surface p-4">
          <p className="mb-2 flex items-center gap-2 text-sm font-bold"><span className="kc-live-dot size-2 rounded-full bg-[var(--kc-primary)]" aria-hidden />{L("लाइव अपडेट", "Live updates")}</p>
          {live.length === 0 ? <p className="text-sm text-muted">{L("अभी कोई लाइव कवरेज नहीं चल रहा।", "No live coverage right now.")}</p> : live.map((a) => (
            <Link key={a.id} href={ctx.articleHref(a)} className="block border-t border-line py-2 first:border-0 hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">
              <span className="font-semibold">{a.title}</span>
              <span className="mt-0.5 block text-xs text-muted">{a.liveUpdates.length} {L("अपडेट", "updates")} · {relTime(a.liveUpdates[0]?.at ?? a.publishedAt, ctx.locale)}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Site-local copy of NewsWithSidebarBlock so its sidebar ad is a live slot (the shared block renders a static placeholder). */
function NewsWithSidebar({ ctx, title }: { ctx: SiteCtx; title?: string }) {
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-6 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div className="mb-4 flex items-center justify-between gap-3 border-b-2 border-fg/90 pb-2">
          <h2 className="flex items-center gap-2 font-serif text-xl font-bold"><span className="inline-block h-5 w-1.5 rounded-sm bg-[var(--kc-primary)]" aria-hidden />{title || t(ctx.locale, "latest")}</h2>
          <Link href="/latest" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline">{bi(ctx)("और देखें", "More")} <ChevronRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="divide-y divide-line">{ctx.latest.slice(3, 11).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} variant="horizontal" />)}</div>
      </div>
      <aside className="space-y-6 lg:col-span-4">
        <PopularListBlock ctx={ctx} />
        <SiteAd ctx={ctx} slot="mrec" />
        <SidebarWidgetsBlock ctx={ctx} widgets="epaper,weather,aqi,cricket" />
      </aside>
    </section>
  );
}

function WidgetStrip({ ctx, showLiveTv, showRadio }: { ctx: SiteCtx; showLiveTv: boolean; showRadio: boolean }) {
  const poll = ctx.polls.find((p) => p.status === "open") ?? ctx.polls[0];
  return (
    <section className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-2 lg:grid-cols-4">
      {showLiveTv && <LiveTvWidgetBlock ctx={ctx} />}
      {showRadio && <RadioWidgetBlock ctx={ctx} />}
      {widgetOn(ctx, "rashifal") && <RashifalWidgetBlock ctx={ctx} />}
      {poll && <PollIsland poll={poll} locale={ctx.locale} />}
    </section>
  );
}

export default async function Home({ params }: TenantParams) {
  const { tenant } = await params;
  const { db, ctx } = getSite(tenant);
  const data = defaultHomeLayout(ctx.theme.layoutStyle, ctx.categories.map((c) => c.slug));
  const present = new Set(data.content.map((i) => i.type));
  const missing = REQUIRED.filter((r) => !present.has(r.type));
  const nlIdx = data.content.findIndex((i) => i.type === "Newsletter");
  const content = nlIdx >= 0 ? [...data.content.slice(0, nlIdx), ...missing, ...data.content.slice(nlIdx)] : [...data.content, ...missing];
  const showLiveTv = featureOn(db, ctx.tenant.id, "live-tv") && widgetOn(ctx, "live-tv");
  const showRadio = featureOn(db, ctx.tenant.id, "radio") && widgetOn(ctx, "radio");

  // Interactive blocks (poll, newsletter) are swapped for small client islands; everything else stays server-rendered.
  const render = (it: Item) => {
    if (it.type === "AdSlot") return <div className="px-4 py-4"><SiteAd ctx={ctx} slot={it.props.size === "mrec" ? "mrec" : "leaderboard"} /></div>;
    if (it.type === "NewsWithSidebar") return <NewsWithSidebar ctx={ctx} title={typeof it.props.title === "string" ? it.props.title : ""} />;
    if (it.type === "WidgetStrip") return <WidgetStrip ctx={ctx} showLiveTv={showLiveTv} showRadio={showRadio} />;
    if (it.type === "Newsletter") return <section className="mx-auto max-w-7xl px-4 py-6"><NewsletterIsland locale={ctx.locale} title={t(ctx.locale, "newsletter")} text={t(ctx.locale, "newsletterText")} /></section>;
    return <RenderLayout data={{ root: data.root, content: [it] }} ctx={ctx} />;
  };

  return (
    <>
      <h1 className="sr-only">{ctx.tenant.name} — {ctx.tenant.tagline}</h1>
      {content.map((it) => (
        <div key={it.props.id}>
          {render(it)}
          {it.type === "NewsWithSidebar" && <TrendingSection ctx={ctx} />}
        </div>
      ))}
    </>
  );
}
