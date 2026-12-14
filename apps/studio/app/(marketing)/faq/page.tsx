"use client";

import * as React from "react";
import { MessageCircle, Search, X } from "lucide-react";
import { cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { Reveal } from "@/components/marketing/motion";
import { Accordion, LinkArrow, PageHero, useFaqs } from "@/components/marketing/sections";

export default function FaqPage() {
  const L = useL();
  const faqs = useFaqs();
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("all");
  const cats = [
    ["all", L("All", "सभी")], ["start", L("Getting started", "शुरुआत")], ["website", L("Website", "वेबसाइट")], ["epaper", L("E-paper", "ई-पेपर")],
    ["ads", L("Ads", "विज्ञापन")], ["billing", L("Billing & GST", "बिलिंग व GST")], ["security", L("Data & security", "डेटा व सुरक्षा")],
  ] as const;
  const term = q.trim().toLowerCase();
  const shown = faqs.filter((f) => (cat === "all" || f.cat === cat) && (!term || `${f.q} ${f.a}`.toLowerCase().includes(term)));

  return (
    <>
      <PageHero eyebrow={L("Help centre", "सहायता केंद्र")} title={L("Frequently asked questions", "अक्सर पूछे जाने वाले सवाल")}
        intro={L("Quick answers about setup, the e-paper, ads, GST billing and your data.", "सेटअप, ई-पेपर, विज्ञापन, GST बिलिंग और आपके डेटा के बारे में झटपट जवाब।")}>
        <div className="mx-auto max-w-xl text-left">
          <label htmlFor="faq-search" className="mb-2 block text-center text-sm font-semibold text-muted">{L("Search questions", "सवाल खोजें")}</label>
          <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <input id="faq-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Search: domain, GST, WhatsApp…", "खोजें: डोमेन, GST, WhatsApp…")}
            className="h-14 w-full rounded-2xl border border-line bg-surface pl-12 pr-12 text-base shadow-[0_20px_50px_-30px_rgb(15_23_42/0.5)] focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15" />
          {q && <button type="button" onClick={() => setQ("")} className="absolute right-1.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:bg-surface-2" aria-label={L("Clear search", "खोज साफ़ करें")}><X className="size-4" aria-hidden /></button>}
          </div>
        </div>
      </PageHero>

      <div className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <div role="group" aria-label={L("Filter by topic", "विषय से छाँटें")} className="flex flex-wrap justify-center gap-2">
          {cats.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={cat === id} onClick={() => setCat(id)}
              className={cn("min-h-11 rounded-full border px-4 text-sm font-semibold transition-all", cat === id ? "border-transparent bg-navy text-white shadow-md dark:bg-slate-100 dark:text-slate-900" : "border-line bg-surface text-muted hover:-translate-y-0.5 hover:text-fg")}>{label}</button>
          ))}
        </div>
        <p className="mt-6 text-center text-sm text-muted" aria-live="polite">{L(`${shown.length} of ${faqs.length} questions`, `${faqs.length} में से ${shown.length} सवाल`)}</p>
        {shown.length ? (
          <Accordion key={`${cat}-${term}`} items={shown} level={2} defaultOpen={shown[0]?.id ?? null} className="kc-rise mt-4" />
        ) : (
          <div className="kc-rise mt-4 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
            <p className="font-semibold">{L("No question matches your search", "आपकी खोज से कोई सवाल नहीं मिला")}</p>
            <p className="mt-1 text-sm text-muted">{L("Try another word, or ask us directly.", "कोई दूसरा शब्द आज़माएँ, या सीधे हमसे पूछें।")}</p>
          </div>
        )}
        <Reveal variant="up" className="mt-10 flex flex-col items-center gap-4 rounded-3xl bg-navy-900 p-8 text-center text-white sm:flex-row sm:text-left">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-green-700"><MessageCircle className="size-6" aria-hidden /></span>
          <div className="flex-1">
            <p className="text-lg font-bold">{L("Still have a question?", "कोई और सवाल?")}</p>
            <p className="text-sm text-slate-300">{L("Our Indore team replies within one working day on email or WhatsApp.", "इंदौर की हमारी टीम एक कार्यदिवस में ईमेल या WhatsApp पर जवाब देती है।")}</p>
          </div>
          <LinkArrow href="/contact" className="text-rose-300">{L("Contact us", "हमसे संपर्क करें")}</LinkArrow>
        </Reveal>
      </div>
    </>
  );
}
