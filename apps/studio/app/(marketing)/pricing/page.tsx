"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Check, HardDrive, MapPinned, Minus, UserPlus } from "lucide-react";
import { addOns, GST_RATE, plans, TRIAL_DAYS, type Plan } from "@khabarcloud/config";
import { Table, Td, Th, buttonVariants, cn } from "@khabarcloud/ui";
import { inr, useL } from "@/lib/i18n";
import { Reveal } from "@/components/marketing/motion";
import { Accordion, CtaBand, PageHero, SectionHeader, useFaqs } from "@/components/marketing/sections";

export default function PricingPage() {
  const L = useL();
  const [yearly, setYearly] = React.useState(false);
  const price = (p: Plan) => (yearly ? p.priceYearly : p.priceMonthly);
  const faqs = useFaqs().filter((f) => f.cat === "billing" || f.id === "domain" || f.id === "ads");
  const rows: [string, (p: Plan) => React.ReactNode][] = [
    [L("Address", "पता"), (p) => p.address],
    [L("Media storage", "मीडिया स्टोरेज"), (p) => `${p.storageGb} GB`],
    [L("Max file size", "अधिकतम फ़ाइल"), (p) => `${p.maxFileMb} MB${p.maxVideoMb ? `, video ${p.maxVideoMb} MB` : ""}`],
    [L("Team members", "टीम सदस्य"), (p) => p.seats ?? L("Unlimited (fair use)", "असीमित (उचित उपयोग)")],
    [L("Articles", "ख़बरें"), (p) => (p.articlesPerMonth ? L(`${p.articlesPerMonth} / month`, `${p.articlesPerMonth} / माह`) : L("Unlimited", "असीमित"))],
    [L("E-paper", "ई-पेपर"), (p) => p.editions],
    [L("Magazine (3D, hard cover)", "पत्रिका (3D, हार्ड कवर)"), (p) => p.magazine],
    [L("Themes", "थीम"), (p) => p.themes],
    [L("Ads", "विज्ञापन"), (p) => p.ads],
    [L("Analytics history", "एनालिटिक्स इतिहास"), (p) => p.analyticsHistory],
    [L("Branding", "ब्रांडिंग"), (p) => p.branding],
    [L("Database", "डेटाबेस"), (p) => p.database],
    [L("Support", "सहायता"), (p) => p.support],
    [L("Included plugins", "शामिल प्लगइन"), (p) => p.plugins.length],
  ];
  const cell = (v: React.ReactNode) => (v === true ? <><Check className="size-4 text-success" aria-hidden /><span className="sr-only">{L("Included", "शामिल")}</span></> : v === false ? <><Minus className="size-4 text-muted" aria-hidden /><span className="sr-only">{L("Not included", "शामिल नहीं")}</span></> : v);
  const addOnIcons = [HardDrive, UserPlus, MapPinned];
  const options: [boolean, string][] = [[false, L("Monthly", "मासिक")], [true, L("Yearly · 2 months free", "वार्षिक · 2 माह मुफ़्त")]];

  return (
    <>
      <PageHero eyebrow={L("Pricing", "क़ीमतें")} title={L("Simple pricing in rupees", "रुपयों में सीधी क़ीमतें")}
        intro={L(`Every paid plan starts with a ${TRIAL_DAYS}-day Pro trial. Add a card at sign-up; nothing is charged until the trial ends.`, `हर पेड प्लान ${TRIAL_DAYS} दिन के प्रो ट्रायल से शुरू। साइन-अप पर कार्ड जोड़ें; ट्रायल ख़त्म होने तक कोई शुल्क नहीं। UPI ऑटोपे या कार्ड से भुगतान।`)}>
        <div role="radiogroup" aria-label={L("Billing interval", "बिलिंग अवधि")} className="relative mx-auto grid w-full max-w-md grid-cols-2 rounded-full border border-line bg-surface p-1 shadow-sm">
          <span aria-hidden className="absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-brand shadow-[0_6px_16px_-6px_rgb(225_29_72/0.8)] transition-transform duration-300 kc-ease" style={{ transform: yearly ? "translateX(100%)" : "none" }} />
          {options.map(([v, label]) => (
            <button key={String(v)} type="button" role="radio" aria-checked={yearly === v} onClick={() => setYearly(v)}
              className={cn("relative min-h-11 rounded-full px-3 text-sm font-semibold transition-colors", yearly === v ? "text-white" : "text-muted hover:text-fg")}>{label}</button>
          ))}
        </div>
      </PageHero>

      <section aria-label={L("Plans", "प्लान")} className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:items-stretch">
          {plans.map((p, i) => {
            const amt = price(p);
            const pop = p.code === "pro";
            const card = (
              <div className={cn("flex h-full flex-col rounded-[calc(1.5rem-2px)] p-6", pop ? "bg-surface" : "")}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{p.name}</h2>
                  {pop && <span className="rounded-full bg-brand px-2.5 py-0.5 text-xs font-bold text-white">{L("Most popular", "सबसे लोकप्रिय")}</span>}
                </div>
                <p className="mt-4 flex items-baseline gap-1 overflow-hidden text-4xl font-extrabold tracking-tight tabular-nums">
                  <span key={`${p.code}-${yearly}`} className="kc-roll">{p.priceMonthly === 0 ? inr(0) : amt === null ? "—" : inr(amt)}</span>
                  <span className="text-sm font-normal text-muted">{p.priceMonthly === 0 ? L(" forever", " हमेशा") : yearly ? L("/year", "/वर्ष") : L("/month", "/माह")}</span>
                </p>
                {amt ? <p className="mt-1 text-xs text-muted">{`+ ${inr(Math.round(amt * GST_RATE))} GST = ${inr(Math.round(amt * (1 + GST_RATE)))}`}</p> : <p className="mt-1 text-xs text-muted">{L("No GST on free plan", "मुफ़्त प्लान पर GST नहीं")}</p>}
                <ul className="mt-6 flex-1 space-y-2.5 border-t border-line pt-5 text-sm">
                  {[p.address, `${p.storageGb} GB ${L("storage", "स्टोरेज")}`, p.seats ? L(`${p.seats} team members`, `${p.seats} टीम सदस्य`) : L("Unlimited team", "असीमित टीम"), p.editions, p.ads].map((f) => (
                    <li key={f} className="flex gap-2"><span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-green-700 text-white"><Check className="size-3" aria-hidden /></span>{f}</li>
                  ))}
                </ul>
                <Link href={`/signup?plan=${p.code}`} className={cn(buttonVariants({ variant: pop ? "primary" : "outline" }), "group mt-7 h-11")}>
                  {p.code === "free" ? L("Start free", "मुफ़्त शुरू करें") : L(`Try ${p.name}`, `${p.name} आज़माएँ`)}<ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </div>
            );
            return (
              <Reveal key={p.code} variant="up" delay={i * 80} className={cn(pop && "lg:-my-3")}>
                {pop ? (
                  <div className="relative h-full overflow-hidden rounded-3xl p-[2px] shadow-[0_30px_70px_-30px_rgb(225_29_72/0.55)]">
                    <span aria-hidden className="kc-spin-border" />
                    <div className="relative h-full rounded-[calc(1.5rem-2px)] bg-surface">{card}</div>
                  </div>
                ) : (
                  <div className="h-full rounded-3xl border border-line bg-surface transition-transform hover:-translate-y-1">{card}</div>
                )}
              </Reveal>
            );
          })}
        </div>
        <p className="mt-6 text-center text-sm text-muted">{L("Indicative prices in INR, excluding 18% GST. GST invoices carry your GSTIN.", "सांकेतिक क़ीमतें INR में, 18% GST अतिरिक्त। GST बिल पर आपका GSTIN होगा।")}</p>
      </section>

      <section id="compare" aria-labelledby="compare-h" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-24 sm:px-6">
        <SectionHeader id="compare-h" eyebrow={L("Compare", "तुलना")} title={L("Compare plans", "प्लान की तुलना")} />
        <Reveal variant="fade" className="mt-8 hidden overflow-hidden rounded-2xl border border-line bg-surface md:block">
          <Table caption={L("Plan comparison", "प्लान तुलना")}>
            <thead><tr><Th>{L("Feature", "फ़ीचर")}</Th>{plans.map((p) => <Th key={p.code} className={cn(p.code === "pro" && "text-brand")}>{p.name}</Th>)}</tr></thead>
            <tbody>
              {rows.map(([label, get]) => (
                <tr key={label} className="transition-colors hover:bg-surface-2/60"><th scope="row" className="border-b border-line px-4 py-3 text-left font-medium">{label}</th>{plans.map((p) => <Td key={p.code} className={cn(p.code === "pro" && "bg-brand-50/50 dark:bg-rose-950/20")}>{cell(get(p))}</Td>)}</tr>
              ))}
            </tbody>
          </Table>
        </Reveal>
        <div className="mt-8 space-y-4 md:hidden">
          {plans.map((p) => (
            <Reveal key={p.code} className="rounded-2xl border border-line bg-surface p-4">
              <h3 className="font-bold">{p.name}</h3>
              <dl className="mt-2 divide-y divide-line text-sm">
                {rows.map(([label, get]) => <div key={label} className="flex justify-between gap-4 py-2"><dt className="text-muted">{label}</dt><dd className="text-right">{cell(get(p))}</dd></div>)}
              </dl>
            </Reveal>
          ))}
        </div>
        <h3 className="mt-14 text-xl font-bold">{L("Add-ons", "ऐड-ऑन")}</h3>
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          {addOns.map((a, i) => {
            const I = addOnIcons[i] ?? HardDrive;
            return (
              <Reveal as="li" key={a.code} variant="scale" delay={i * 90} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-navy text-white"><I className="size-5" aria-hidden /></span>
                <span><span className="block font-semibold">{a.name}</span><span className="text-sm text-muted">{inr(a.price)}{L("/month + GST", "/माह + GST")}</span></span>
              </Reveal>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="pricing-faq" className="mx-auto grid max-w-7xl gap-10 px-4 pt-24 sm:px-6 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeader id="pricing-faq" eyebrow={L("Billing questions", "बिलिंग सवाल")} title={L("Money matters, answered", "पैसों से जुड़े सवाल")} intro={L("UPI Autopay, GST invoices and no lock-in.", "UPI ऑटोपे, GST बिल और कोई लॉक-इन नहीं।")} />
        <Reveal variant="right"><Accordion items={faqs} defaultOpen="card" /></Reveal>
      </section>
      <CtaBand />
    </>
  );
}
