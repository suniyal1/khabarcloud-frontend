"use client";

import Link from "next/link";
import { ArrowRight, ExternalLink, LayoutDashboard, Newspaper, PenLine } from "lucide-react";
import { SimulatedNote, buttonVariants, cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { Reveal, Tilt } from "@/components/marketing/motion";
import { BrowserFrame, NewsHomeMock } from "@/components/marketing/mocks";
import { CtaBand, PageHero } from "@/components/marketing/sections";

const SITE = "http://localhost:4100";

export default function DemoPage() {
  const L = useL();
  const tenants = [
    { slug: "suryodaytimes", name: "सूर्योदय टाइम्स", lang: "hi" as const, tag: L("Hindi · Indore", "हिन्दी · इंदौर"), desc: L("Hindi daily from Indore · Pro plan · Akhbaar Classic theme", "इंदौर का हिन्दी दैनिक · प्रो प्लान · अख़बार क्लासिक थीम"), color: "#E11D48" },
    { slug: "dainiknews", name: "दैनिक न्यूज़", lang: "hi" as const, tag: L("Hindi · Lucknow", "हिन्दी · लखनऊ"), desc: L("Lucknow city portal · Starter trial · Bold Headlines theme", "लखनऊ सिटी पोर्टल · स्टार्टर ट्रायल · बोल्ड हेडलाइन थीम"), color: "#B91C1C" },
    { slug: "puneledger", name: "The Pune Ledger", lang: "en" as const, tag: L("English · Pune", "अंग्रेज़ी · पुणे"), desc: L("English daily · Business plan · Weekend Magazine theme", "अंग्रेज़ी दैनिक · बिज़नेस प्लान · वीकेंड मैगज़ीन थीम"), color: "#0F766E" },
  ];
  const newTab = <span className="sr-only"> {L("(opens in new tab)", "(नए टैब में)")}</span>;
  return (
    <>
      <PageHero eyebrow={L("Public demo", "सार्वजनिक डेमो")} title={L("See KhabarCloud working before you sign up", "साइन अप से पहले KhabarCloud को चलते हुए देखें")}
        intro={L("These three demo newspapers run on the same platform you will get. Open the reader website and e-paper, or step into the studio as the owner.", "ये तीन डेमो अख़बार उसी प्लेटफ़ॉर्म पर चलते हैं जो आपको मिलेगा। रीडर वेबसाइट और ई-पेपर खोलें, या मालिक के रूप में स्टूडियो में जाएँ।")}>
        <SimulatedNote className="mx-auto w-fit">{L("Demo data only — changes you make in the studio stay in your browser.", "केवल डेमो डेटा — स्टूडियो में किए बदलाव आपके ब्राउज़र में ही रहते हैं।")}</SimulatedNote>
      </PageHero>

      <section aria-label={L("Demo newspapers", "डेमो अख़बार")} className="mx-auto max-w-7xl px-4 sm:px-6">
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tenants.map((t, i) => (
            <Reveal as="li" key={t.slug} variant="up" delay={i * 110}>
              <Tilt max={5} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--shadow-card)] transition-shadow hover:shadow-[0_30px_60px_-30px_rgb(15_23_42/0.4)]">
                <a href={`${SITE}/?tenant=${t.slug}`} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden className="relative block overflow-hidden p-4 pb-0" style={{ background: `linear-gradient(160deg, ${t.color}22, transparent 70%)` }}>
                  <div className="h-56 overflow-hidden rounded-t-xl">
                    <BrowserFrame url={`${t.slug}.khabarcloud.site`} className="origin-top shadow-lg transition-transform duration-700 kc-ease group-hover:scale-[1.06]">
                      <NewsHomeMock name={t.name} accent={t.color} seed={`demo-${t.slug}`} lang={t.lang} />
                    </BrowserFrame>
                  </div>
                </a>
                <div className="flex flex-1 flex-col border-t border-line p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold">{t.name}</h2>
                    <span className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white" style={{ background: t.color }}>{t.tag}</span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted">{t.slug}.khabarcloud.site</p>
                  <p className="mt-3 flex-1 text-sm text-muted">{t.desc}</p>
                  <div className="mt-5 grid gap-2 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                    <a href={`${SITE}/?tenant=${t.slug}`} target="_blank" rel="noreferrer" className={cn(buttonVariants(), "h-11")}><ExternalLink aria-hidden />{L("Open website", "वेबसाइट खोलें")}{newTab}</a>
                    <a href={`${SITE}/epaper?tenant=${t.slug}`} target="_blank" rel="noreferrer" className={cn(buttonVariants({ variant: "outline" }), "h-11")}><Newspaper aria-hidden />{L("Today's e-paper", "आज का ई-पेपर")}{newTab}</a>
                  </div>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </ul>
      </section>

      <section aria-label={L("Try the studio", "स्टूडियो आज़माएँ")} className="mx-auto mt-16 grid max-w-7xl grid-cols-1 gap-6 px-4 sm:px-6 md:grid-cols-[1.4fr_1fr]">
        <Reveal variant="left" className="relative overflow-hidden rounded-3xl bg-navy-900 p-8 text-white sm:p-10">
          <div aria-hidden className="kc-blob kc-blob-a -right-20 -top-20 size-72 bg-[radial-gradient(closest-side,rgb(225_29_72/0.45),transparent)]" />
          <div className="relative">
            <LayoutDashboard className="size-8 text-rose-300" aria-hidden />
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">{L("Try the studio as a demo user", "डेमो यूज़र के रूप में स्टूडियो आज़माएँ")}</h2>
            <p className="mt-3 max-w-lg text-slate-300">{L("Sign in with one click as the owner, a reporter or the platform admin and explore the dashboard, newsroom and e-paper editor.", "एक क्लिक में मालिक, संवाददाता या प्लेटफ़ॉर्म एडमिन के रूप में साइन इन करें और डैशबोर्ड, न्यूज़रूम व ई-पेपर एडिटर देखें।")}</p>
            <Link href="/login" className="group mt-6 inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 font-semibold text-navy-900 transition-transform hover:-translate-y-0.5">{L("Choose a demo account", "डेमो खाता चुनें")}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
          </div>
        </Reveal>
        <Reveal variant="right" delay={100} className="rounded-3xl border border-line bg-surface p-8 sm:p-10">
          <PenLine className="size-8 text-brand" aria-hidden />
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight">{L("Write in the editor sandbox", "एडिटर सैंडबॉक्स में लिखें")}</h2>
          <p className="mt-3 text-muted">{L("Try the article editor without an account. Nothing you type is saved.", "बिना खाते के आर्टिकल एडिटर आज़माएँ। आपका लिखा कुछ भी सेव नहीं होता।")}</p>
          <Link href="/sandbox" className={cn(buttonVariants({ variant: "outline" }), "mt-6 h-11")}>{L("Open sandbox", "सैंडबॉक्स खोलें")}</Link>
        </Reveal>
      </section>
      <CtaBand />
    </>
  );
}
