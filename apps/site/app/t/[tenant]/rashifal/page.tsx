import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { formatDate, t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta, NOW_ISO } from "@/lib/tenant";
import { rashifal } from "@/lib/rashifal";
import { Container, PageTitle } from "@/components/site/bits";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/rashifal", bi(ctx)(`आज का राशिफल — ${formatDate(NOW_ISO, "hi")}`, `Daily horoscope — ${formatDate(NOW_ISO, "en")}`), bi(ctx)("मेष से मीन तक सभी 12 राशियों का दैनिक राशिफल।", "Daily horoscope for all 12 signs."));
}

export default async function RashifalPage({ params }: P) {
  const { tenant: slug } = await params;
  const { ctx } = getSite(slug);
  const L = bi(ctx);
  return (
    <Container>
      <PageTitle title={`${t(ctx.locale, "rashifal")} · ${formatDate(NOW_ISO, ctx.locale)}`} description={L("ज्योतिष डेस्क द्वारा लिखा गया दैनिक राशिफल। मनोरंजन हेतु।", "Written daily by our astrology desk. For entertainment only.")} />
      <nav aria-label={L("राशि चुनें", "Pick a sign")} className="kc-scrollbar-none -mx-4 mb-6 flex gap-2 overflow-x-auto px-4">
        {rashifal.map((r) => <a key={r.id} href={`#${r.id}`} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-surface-2 px-4 text-sm font-medium hover:bg-amber-100">{L(r.hi, r.en)}</a>)}
      </nav>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rashifal.map((r) => (
          <article key={r.id} id={r.id} className="scroll-mt-16 rounded-[var(--kc-radius)] border border-line bg-surface p-5 target:ring-2 target:ring-amber">
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold"><Sparkles className="size-5 text-amber" aria-hidden />{L(r.hi, r.en)} <span className="text-sm font-normal text-muted">{L(r.en, r.hi)}</span></h2>
            <p className="text-xs text-muted">{r.dates}</p>
            <p className="mt-3">{L(r.textHi, r.textEn)}</p>
            <p className="mt-3 text-sm"><span className="font-semibold">{L("शुभ अंक · रंग", "Lucky number · colour")}:</span> {r.lucky}</p>
          </article>
        ))}
      </div>
    </Container>
  );
}
