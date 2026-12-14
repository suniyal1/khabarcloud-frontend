"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, FileText, Hash, MessageCircle, RotateCcw, Search, Type } from "lucide-react";
import { Button, Field, Input, SimulatedNote, cn } from "@khabarcloud/ui";
import { RichEditor } from "@/components/content/rich-editor";
import { art, useL } from "@/lib/i18n";
import { Reveal } from "@/components/marketing/motion";
import { PageHero, ctaPrimary } from "@/components/marketing/sections";

const START_HTML =
  "<h2>इंदौर में मेट्रो का ट्रायल रन सफल</h2><p>रेडिसन चौराहे से गांधी नगर के बीच <strong>मेट्रो का ट्रायल रन</strong> सोमवार सुबह पूरा हुआ। अधिकारियों के अनुसार यात्री सेवा अगले वर्ष मार्च से शुरू हो सकती है।</p><blockquote>“यह शहर के लिए ऐतिहासिक दिन है।” — महापौर</blockquote><p>Try bold, lists, links and images from the toolbar above.</p>";
const START_TITLE = "इंदौर मेट्रो ट्रायल रन";

export default function SandboxPage() {
  const L = useL();
  const [html, setHtml] = React.useState(START_HTML);
  const [title, setTitle] = React.useState(START_TITLE);
  const [version, setVersion] = React.useState(0);
  const n = React.useRef(0);
  const reset = () => { setHtml(START_HTML); setTitle(START_TITLE); setVersion((v) => v + 1); };

  const text = html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  const minutes = Math.max(1, Math.round(words / 200));
  const slug = title.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "story";
  const desc = text.length > 150 ? `${text.slice(0, 150)}…` : text;
  const titleOk = title.length >= 20 && title.length <= 70;
  const stats = [
    { icon: Type, k: L("Words", "शब्द"), v: words },
    { icon: Hash, k: L("Characters", "अक्षर"), v: text.length },
    { icon: Clock, k: L("Read time", "पढ़ने का समय"), v: L(`${minutes} min`, `${minutes} मिनट`) },
  ];

  return (
    <>
      <PageHero eyebrow={L("Sandbox — never saves", "सैंडबॉक्स — कभी सेव नहीं होता")} title={L("Editor sandbox", "एडिटर सैंडबॉक्स")}
        intro={L("This is the same article editor reporters use in the studio. Everything here disappears when you leave or reset.", "यह वही आर्टिकल एडिटर है जो संवाददाता स्टूडियो में इस्तेमाल करते हैं। पेज छोड़ने या रीसेट करने पर सब मिट जाता है।")} className="pb-8" />

      <section aria-label={L("Editor", "एडिटर")} className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="kc-zoom-in overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_40px_100px_-40px_rgb(15_23_42/0.45)]">
          <div className="flex items-center gap-3 border-b border-line bg-surface-2 px-4 py-2.5">
            <span className="flex shrink-0 gap-1.5" aria-hidden><span className="size-3 rounded-full bg-[#ff5f57]" /><span className="size-3 rounded-full bg-[#febc2e]" /><span className="size-3 rounded-full bg-[#28c840]" /></span>
            <p className="min-w-0 flex-1 truncate text-sm font-medium text-muted"><FileText className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />KhabarCloud Studio · {L("New story", "नई ख़बर")}</p>
            <span className="hidden items-center gap-1.5 rounded-full bg-amber px-2.5 py-0.5 text-xs font-bold text-slate-900 sm:inline-flex">{L("Sandbox", "सैंडबॉक्स")}</span>
            <Button variant="outline" size="sm" onClick={reset} className="h-9 shrink-0"><RotateCcw aria-hidden />{L("Reset", "रीसेट")}</Button>
          </div>
          <div className="grid lg:grid-cols-[1fr_340px]">
            <div className="min-w-0 space-y-4 p-4 sm:p-6">
              <Field label={L("Headline", "शीर्षक")} htmlFor="sb-title"><Input id="sb-title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 font-serif text-lg font-semibold" /></Field>
              <div>
                <p className="mb-1.5 text-sm font-medium">{L("Story body", "ख़बर का मुख्य भाग")}</p>
                <RichEditor key={version} label={L("Story body", "ख़बर का मुख्य भाग")} value={html} onChange={setHtml} minHeight={380}
                  onImageRequest={(insert) => insert(art(`sandbox-${n.current++}`, 960), L("Sample newsroom illustration", "न्यूज़रूम का नमूना चित्र"))} />
              </div>
              <SimulatedNote>{L("Nothing is stored or sent — not even to your browser storage.", "कुछ भी स्टोर या भेजा नहीं जाता — ब्राउज़र स्टोरेज में भी नहीं।")}</SimulatedNote>
            </div>
            <aside aria-label={L("Story insights", "ख़बर की जानकारी")} className="space-y-5 border-t border-line bg-surface-2/50 p-4 sm:p-6 lg:border-l lg:border-t-0">
              <dl className="grid grid-cols-3 gap-2" aria-live="polite">
                {stats.map((s) => (
                  <div key={s.k} className="rounded-xl border border-line bg-surface p-3">
                    <dt className="flex items-center gap-1 text-xs text-muted"><s.icon className="size-3.5" aria-hidden />{s.k}</dt>
                    <dd className="mt-1 text-xl font-extrabold tabular-nums">{s.v}</dd>
                  </div>
                ))}
              </dl>
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-semibold"><Search className="size-4 text-brand" aria-hidden />{L("Google preview", "Google प्रीव्यू")}</h2>
                <div className="mt-2 rounded-xl border border-line bg-surface p-3">
                  <p className="truncate text-xs text-muted">suryodaytimes.in › indore › {slug}</p>
                  <p className="mt-0.5 line-clamp-2 text-base font-semibold text-[#1a0dab] dark:text-sky-300">{title || L("Add a headline", "शीर्षक जोड़ें")}</p>
                  <p className="mt-0.5 line-clamp-3 text-xs text-muted">{desc}</p>
                </div>
                <p className={cn("mt-2 text-xs", titleOk ? "text-success" : "text-muted")}>{L(`Headline: ${title.length} characters`, `शीर्षक: ${title.length} अक्षर`)} — {titleOk ? L("good length for search", "सर्च के लिए सही लंबाई") : L("aim for 20–70", "20–70 रखें")}</p>
              </div>
              <div>
                <h2 className="flex items-center gap-1.5 text-sm font-semibold"><MessageCircle className="size-4 text-brand" aria-hidden />{L("WhatsApp preview", "WhatsApp प्रीव्यू")}</h2>
                <div className="mt-2 ml-auto max-w-[95%] overflow-hidden rounded-xl rounded-br-sm bg-green-100 p-1.5 text-slate-900 dark:bg-green-900 dark:text-green-50">
                  <img src={art(`share-${slug}`, 480)} alt="" width={480} height={270} loading="lazy" className="aspect-[1.91/1] w-full rounded-lg object-cover" />
                  <p className="mt-1.5 line-clamp-2 px-1 text-sm font-semibold">{title}</p>
                  <p className="px-1 pb-1 text-xs">suryodaytimes.in</p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <Reveal variant="scale" className="mx-auto my-16 max-w-3xl px-4 text-center sm:px-6">
        <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{L("Like it? Publish for real in your own newsroom.", "पसंद आया? अपने न्यूज़रूम में सच में प्रकाशित करें।")}</h2>
        <Link href="/signup" className={cn(ctaPrimary, "mt-6")}>{L("Start free trial", "मुफ़्त ट्रायल शुरू करें")}<ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden /></Link>
      </Reveal>
    </>
  );
}
