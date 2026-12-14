import type { Metadata } from "next";
import { Radio } from "lucide-react";
import { t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta, featureOn } from "@/lib/tenant";
import { Container, PageTitle, Empty } from "@/components/site/bits";
import { RadioMiniPlayer } from "@/components/islands/chrome";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/radio", t(ctx.locale, "radio"), bi(ctx)("समाचार बुलेटिन और लाइव रेडियो", "News bulletins and live radio"));
}

export default async function RadioPage({ params }: P) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const w = ctx.widgets.find((x) => x.key === "radio");
  const on = !!w?.enabled && featureOn(db, tenant.id, "radio");
  const bulletins = [["06:00", L("सुबह का समाचार बुलेटिन", "Morning news bulletin"), "4:22"], ["09:00", L("मंडी भाव और मौसम", "Markets and weather"), "3:10"], ["13:00", L("दोपहर की बड़ी ख़बरें", "Afternoon headlines"), "5:05"], ["18:00", L("शाम का राउंड-अप", "Evening round-up"), "6:40"]];
  return (
    <Container className="max-w-4xl">
      <PageTitle title={t(ctx.locale, "radio")} description={w?.settings.title} />
      {!on || !w ? <Empty title={L("रेडियो अभी उपलब्ध नहीं है", "Radio is not available right now")} /> : (
        <>
          <div className="flex flex-col gap-4 rounded-[var(--kc-radius)] bg-navy p-6 text-white sm:flex-row sm:items-center">
            <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-violet-600"><Radio className="size-8" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xl font-bold">{w.settings.title}</p>
              <p className="text-sm text-white/75">{L(`लाइव · ${w.provider}`, `Live · ${w.provider}`)}</p>
              <div className="mt-3 rounded-md bg-white p-2 text-fg"><RadioMiniPlayer url={w.settings.url ?? ""} title={w.settings.title ?? ""} locale={ctx.locale} /></div>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">{L("सबसे ऊपर की पट्टी वाला मिनी-प्लेयर पेज बदलने पर भी चलता रहता है। डेमो स्ट्रीम का पता असली नहीं है, इसलिए प्लेयर “डेमो स्ट्रीम” दिखाएगा।", "The mini-player in the top bar keeps playing while you browse. The demo stream URL is not real, so the player shows a “demo stream” state.")}</p>
          <h2 className="mb-3 mt-8 font-serif text-xl font-bold">{L("आज के बुलेटिन", "Today's bulletins")}</h2>
          <ul className="divide-y divide-line rounded-[var(--kc-radius)] border border-line bg-surface">
            {bulletins.map(([time, name, dur]) => <li key={time} className="flex items-center gap-3 px-4 py-3 text-sm"><span className="w-14 font-semibold tabular-nums">{time}</span><span className="flex-1">{name}</span><span className="text-muted tabular-nums">{dur}</span></li>)}
          </ul>
        </>
      )}
    </Container>
  );
}
