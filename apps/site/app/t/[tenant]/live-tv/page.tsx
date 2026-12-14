import type { Metadata } from "next";
import { Tv, CalendarClock } from "lucide-react";
import { t } from "@khabarcloud/i18n";
import { StoryCard } from "@khabarcloud/theme-blocks";
import { getSite, bi, pageMeta, featureOn, img } from "@/lib/tenant";
import { Container, PageTitle, Empty } from "@/components/site/bits";
import { VideoFacade } from "@/components/islands/article";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/live-tv", t(ctx.locale, "liveTv"), bi(ctx)(`${tenant.name} का लाइव टीवी प्रसारण`, `${tenant.name} live TV`));
}

export default async function LiveTvPage({ params }: P) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const w = ctx.widgets.find((x) => x.key === "live-tv");
  const on = !!w?.enabled && featureOn(db, tenant.id, "live-tv");
  const schedule = [["07:00", L("सुबह की सुर्ख़ियाँ", "Morning headlines")], ["13:00", L("दोपहर बुलेटिन", "Afternoon bulletin")], ["19:00", L("प्राइम टाइम लाइव (शाम 7–9)", "Prime time live (7–9 pm)")], ["21:30", L("शहर की बात — चर्चा", "City talk — debate")]];
  return (
    <Container>
      <PageTitle title={t(ctx.locale, "liveTv")} description={w ? `${w.settings.title} · ${w.schedule}` : undefined} />
      {!on || !w ? (
        <Empty title={L("लाइव टीवी अभी उपलब्ध नहीं है", "Live TV is not available right now")} description={L("प्रकाशक ने इस सुविधा को बंद रखा है।", "The publisher has switched this feature off.")} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <VideoFacade url={w.settings.url ?? ""} poster={img("desh-livetv", 1200)} title={w.settings.title ?? t(ctx.locale, "liveTv")} locale={ctx.locale} />
            <p className="mt-3 flex items-start gap-2 text-sm text-muted"><Tv className="mt-0.5 size-4 shrink-0" aria-hidden />{L(`स्रोत: ${w.provider}. प्रसारण प्रदाता से सीधे चलता है — हम वीडियो ट्रांसकोड नहीं करते। डेमो लिंक पर असली प्रसारण नहीं है।`, `Source: ${w.provider}. The stream plays straight from the provider — we never transcode video. The demo link is not a real broadcast.`)}</p>
          </div>
          <aside className="lg:col-span-4">
            <div className="rounded-[var(--kc-radius)] border border-line bg-surface p-4">
              <p className="mb-3 flex items-center gap-2 font-bold"><CalendarClock className="size-4 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />{L("आज का कार्यक्रम", "Today's schedule")}</p>
              <ul className="divide-y divide-line text-sm">{schedule.map(([time, name]) => <li key={time} className="flex gap-3 py-2"><span className="w-14 shrink-0 font-semibold tabular-nums">{time}</span>{name}</li>)}</ul>
            </div>
          </aside>
        </div>
      )}
      {ctx.videos.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 border-b-2 border-fg/90 pb-2 font-serif text-xl font-bold">{t(ctx.locale, "video")}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{ctx.videos.slice(0, 4).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} />)}</div>
        </section>
      )}
    </Container>
  );
}
