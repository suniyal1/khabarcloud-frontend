"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowRight, BadgeIndianRupee, Check, Clock3, Globe, Languages, Megaphone, MessageCircle, Newspaper, Search, ShieldCheck, Smartphone, TrendingUp, Zap, Palette, Rocket,
} from "lucide-react";
import { plans } from "@khabarcloud/config";
import { cn } from "@khabarcloud/ui";
import { inr, useL, useLang } from "@/lib/i18n";
import { CountUp, Marquee, Reveal, Tilt, WordRotator, useScrollProgress } from "@/components/marketing/motion";
import { BrowserFrame, EpaperPageMock, NewsHomeMock, StatChip } from "@/components/marketing/mocks";
import { Accordion, CtaBand, LinkArrow, SectionHeader, Testimonials, ctaPrimary, ctaSecondary, useFaqs } from "@/components/marketing/sections";

export default function HomePage() {
  return (
    <>
      <Hero />
      <TrustStrip />
      <Stats />
      <Bento />
      <HowItWorks />
      <EpaperShowcase />
      <AdsRevenue />
      <Stories />
      <PricingTeaser />
      <FaqTeaser />
      <CtaBand />
    </>
  );
}

function Hero() {
  const L = useL();
  const lang = useLang();
  const words = lang === "hi" ? ["वेबसाइट", "ई-पेपर", "विज्ञापन"] : ["website", "e-paper", "ad desk"];
  const points = [
    { icon: Zap, text: L("14-day Pro trial, no card", "14 दिन प्रो ट्रायल, कार्ड नहीं") },
    { icon: Languages, text: L("Hindi, English + all Indic scripts", "हिन्दी, अंग्रेज़ी + सभी भारतीय लिपियाँ") },
    { icon: ShieldCheck, text: L("DPDP-ready, data in India", "DPDP के अनुरूप, डेटा भारत में") },
  ];
  return (
    <section className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
      <div>
        <Link href="/product#epaper" className="kc-rise group inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-line bg-surface/80 py-1 pl-1 pr-3 text-sm shadow-sm backdrop-blur transition-colors hover:border-brand">
          <span className="shrink-0 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">{L("New", "नया")}</span>
          <span className="truncate text-fg">{L("E-paper clip & share to WhatsApp", "ई-पेपर कतरन सीधे WhatsApp पर")}</span>
          <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <h1 className="kc-rise mt-6 text-[clamp(2rem,9.5vw,2.6rem)] font-extrabold leading-[1.08] tracking-tight sm:text-6xl lg:text-[4.25rem]" style={{ ["--d" as string]: "80ms" }}>
          <span className="block">{L("Your newspaper's", "आपका अख़बार —")}</span>
          <span className="relative inline-block font-serif text-brand">
            <WordRotator key={lang} words={words} />
            <svg aria-hidden viewBox="0 0 300 16" preserveAspectRatio="none" className="absolute bottom-1 left-0 h-3 w-full text-amber">
              <path d="M3 11 C 70 3, 150 3, 297 9" pathLength={1} className="kc-scribble" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="block">{L("live in minutes.", "मिनटों में लाइव।")}</span>
        </h1>
        <p className="kc-rise mt-6 max-w-xl text-lg text-muted sm:text-xl" style={{ ["--d" as string]: "160ms" }}>
          {L("KhabarCloud gives Indian publishers a fast Hindi/English news site, a Canva-style daily e-paper and a local ad desk — one login, no developers.", "KhabarCloud भारतीय प्रकाशकों को तेज़ हिन्दी/अंग्रेज़ी न्यूज़ साइट, कैनवा जैसा रोज़ का ई-पेपर और स्थानीय विज्ञापन डेस्क देता है — एक लॉग-इन, बिना डेवलपर।")}
        </p>
        <div className="kc-rise mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: "240ms" }}>
          <Link href="/signup" className={ctaPrimary}>{L("Start your free trial", "मुफ़्त ट्रायल शुरू करें")}<ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden /></Link>
          <Link href="/demo" className={ctaSecondary}>{L("See live demo", "लाइव डेमो देखें")}</Link>
        </div>
        <ul className="kc-rise mt-8 grid gap-2 text-sm text-muted sm:flex sm:flex-wrap sm:gap-x-5" style={{ ["--d" as string]: "320ms" }}>
          {points.map((p) => <li key={p.text} className="flex items-center gap-1.5"><p.icon className="size-4 shrink-0 text-brand" aria-hidden />{p.text}</li>)}
        </ul>
      </div>

      <div className="relative mx-auto w-full max-w-xl lg:max-w-none" aria-hidden>
        <div className="kc-zoom-in">
          <BrowserFrame url="suryodaytimes.khabarcloud.site">
            <NewsHomeMock name="सूर्योदय टाइम्स" seed="hero-sury" eager />
          </BrowserFrame>
        </div>
        <div className="absolute -bottom-14 -left-2 w-[30%] max-w-[170px] sm:-left-10">
          <div className="kc-enter" style={{ ["--d" as string]: "450ms" }}><EpaperPageMock className="kc-sway" seed="hero-ep" eager /></div>
        </div>
        <div className="absolute -right-1 -top-6 sm:-right-3"><div className="kc-enter" style={{ ["--d" as string]: "550ms" }}><StatChip icon={TrendingUp} value="+42%" label="readers · पाठक" tone="success" /></div></div>
        <div className="absolute -bottom-6 right-2 hidden sm:block lg:-right-2"><div className="kc-enter" style={{ ["--d" as string]: "650ms" }}><StatChip icon={BadgeIndianRupee} value="₹38,400" label="ad revenue this week" tone="amber" delay={1.2} /></div></div>
        <div className="absolute -bottom-12 left-[36%] hidden xl:block"><div className="kc-enter" style={{ ["--d" as string]: "700ms" }}><StatChip icon={Clock3} value="5:48 AM" label="ई-पेपर लाइव" tone="navy" delay={2.1} /></div></div>
      </div>
    </section>
  );
}

const marks: { name: string; cls: string }[] = [
  { name: "नर्मदा समाचार", cls: "font-serif font-black" },
  { name: "MALWA MIRROR", cls: "font-sans font-extrabold tracking-[0.2em] text-sm" },
  { name: "अवध प्रहरी", cls: "font-serif font-bold italic" },
  { name: "Deccan Daybreak", cls: "font-serif font-semibold italic" },
  { name: "चंबल वाणी", cls: "font-sans font-black" },
  { name: "The Konkan Courier", cls: "font-serif font-bold" },
  { name: "विदर्भ दर्पण", cls: "font-serif font-extrabold" },
  { name: "GANGA TIMES", cls: "font-sans font-black tracking-widest text-sm" },
  { name: "राजपथ संदेश", cls: "font-sans font-bold" },
  { name: "Bhopal Bulletin", cls: "font-serif font-black" },
];

function TrustStrip() {
  const L = useL();
  return (
    <section aria-labelledby="trust" className="border-y border-line bg-surface/60 py-8 backdrop-blur">
      <h2 id="trust" className="px-4 text-center text-sm font-semibold text-muted">{L("Newsrooms from Indore to Imphal publish with KhabarCloud", "इंदौर से इम्फाल तक के न्यूज़रूम KhabarCloud पर प्रकाशित करते हैं")}</h2>
      <Marquee className="mt-6" speed={42}>
        {marks.map((m) => <span key={m.name} className={cn("mx-8 whitespace-nowrap text-xl text-slate-600 transition-colors hover:text-fg dark:text-slate-300 sm:mx-12", m.cls)}>{m.name}</span>)}
      </Marquee>
    </section>
  );
}

function Stats() {
  const L = useL();
  const stats = [
    { v: <CountUp value={1240} suffix="+" />, k: L("newsrooms publishing daily", "न्यूज़रूम रोज़ प्रकाशित करते हैं") },
    { v: <CountUp value={5.8} decimals={1} suffix="M" />, k: L("reader page views a month", "मासिक पेज व्यू") },
    { v: <CountUp value={10} prefix="< " suffix=" s" duration={900} />, k: L("from Publish to live site", "प्रकाशन से लाइव साइट तक") },
    { v: <CountUp value={99.9} decimals={1} suffix="%" />, k: L("reader-site uptime", "रीडर साइट अपटाइम") },
  ];
  return (
    <section aria-label={L("KhabarCloud in numbers", "आँकड़ों में KhabarCloud")} className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line lg:grid-cols-4">
        {stats.map((s, i) => (
          <Reveal key={s.k} variant="up" delay={i * 90} className="flex flex-col-reverse bg-surface p-6 sm:p-8">
            <dt className="mt-1 text-sm text-muted">{s.k}</dt>
            <dd className="text-3xl font-extrabold tracking-tight text-fg sm:text-5xl">{s.v}</dd>
          </Reveal>
        ))}
      </dl>
    </section>
  );
}

function Tile({ className, delay, variant, children }: { className?: string; delay: number; variant: "up" | "left" | "right" | "scale" | "tilt"; children: React.ReactNode }) {
  return (
    <Reveal variant={variant} delay={delay} className={className}>
      <Tilt className="h-full overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[0_30px_60px_-30px_rgb(15_23_42/0.35)] sm:p-7">{children}</Tilt>
    </Reveal>
  );
}

function TileHead({ icon: Icon, title, body }: { icon: typeof Globe; title: string; body: string }) {
  return (
    <div className="relative">
      <span className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand dark:bg-rose-950"><Icon className="size-5" aria-hidden /></span>
      <h3 className="mt-4 text-xl font-bold tracking-tight">{title}</h3>
      <p className="mt-2 text-muted">{body}</p>
    </div>
  );
}

function Bento() {
  const L = useL();
  return (
    <section aria-labelledby="bento" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeader id="bento" center eyebrow={L("One newsroom, three products", "एक न्यूज़रूम, तीन प्रोडक्ट")}
        title={L("Write once. Publish to web, print and WhatsApp.", "एक बार लिखें। वेब, प्रिंट और WhatsApp पर छापें।")}
        intro={L("Everything a district daily or a city portal needs, already wired together.", "ज़िला दैनिक या सिटी पोर्टल की हर ज़रूरत, पहले से जुड़ी हुई।")} />
      <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6">
        <Tile className="md:col-span-2 lg:col-span-4" delay={0} variant="up">
          <div className="grid gap-6 sm:grid-cols-[1fr_1.2fr] sm:items-center">
            <TileHead icon={Globe} title={L("A news website in 10 seconds", "10 सेकंड में न्यूज़ वेबसाइट")} body={L("Pick a theme and a sub-domain. Breaking ticker, categories, authors and Google News SEO are ready before your first story.", "थीम और सब-डोमेन चुनें। ब्रेकिंग टिकर, कैटेगरी, लेखक और Google News SEO पहली ख़बर से पहले तैयार।")} />
            <div className="overflow-hidden rounded-xl border border-line shadow-lg" aria-hidden><NewsHomeMock name="दैनिक न्यूज़" accent="#B91C1C" seed="bento-dn" /></div>
          </div>
        </Tile>
        <Tile className="lg:col-span-2" delay={100} variant="left">
          <TileHead icon={Newspaper} title={L("Canva-style e-paper", "कैनवा जैसा ई-पेपर")} body={L("Columns, Indic fonts, ad boxes — in the browser.", "कॉलम, भारतीय फ़ॉन्ट, विज्ञापन बॉक्स — ब्राउज़र में।")} />
          <div className="relative mt-6 h-48" aria-hidden>
            {[0, 2, 1].map((i) => (
              <div key={i} className="kc-fan absolute left-1/2 top-0 w-[7.5rem] -translate-x-1/2" style={{ ["--i" as string]: i, ["--kc-fan" as string]: i === 1 ? "translateY(-6px)" : `rotate(${(i - 1) * 9}deg) translateX(${(i - 1) * 48}%)` }}>
                <EpaperPageMock seed={`bento-ep-${i}`} headline={["मंडी में सोयाबीन के भाव बढ़े", "नर्मदा परियोजना को मंज़ूरी", "शहर में मेट्रो की पहली सवारी"][i]} />
              </div>
            ))}
          </div>
        </Tile>
        <Tile className="lg:col-span-2" delay={0} variant="up">
          <TileHead icon={Megaphone} title={L("Sell local ads", "स्थानीय विज्ञापन बेचें")} body={L("Web slots + e-paper front strips, booked by date and city edition.", "वेब स्लॉट + ई-पेपर फ़्रंट स्ट्रिप, तारीख़ और सिटी संस्करण से बुक।")} />
          <svg viewBox="0 0 200 60" className="mt-6 h-16 w-full" aria-hidden>
            {[22, 30, 26, 38, 34, 46, 52].map((v, i) => <rect key={i} className="kc-bar" style={{ ["--i" as string]: i }} x={i * 29} y={60 - v} width="20" height={v} rx="3" fill={i === 6 ? "#e11d48" : "var(--kc-line)"} />)}
          </svg>
        </Tile>
        <Tile className="lg:col-span-2" delay={100} variant="scale">
          <TileHead icon={MessageCircle} title={L("Built for WhatsApp", "WhatsApp के लिए बना")} body={L("Clip a story from the e-paper and share it — every forward links back.", "ई-पेपर से ख़बर काटें और शेयर करें — हर फ़ॉरवर्ड वापस लिंक लाता है।")} />
          <div className="mt-5 space-y-2 text-sm" aria-hidden>
            <p className="kc-pop ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-green-100 px-3 py-2 text-slate-900 dark:bg-green-900 dark:text-green-50">इंदौर मेट्रो का ट्रायल रन सफल</p>
            <p className="kc-pop w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-surface-2 px-3 py-2 text-fg" style={{ ["--i" as string]: 2 }}>{L("Forwarded 1,284 times", "1,284 बार फ़ॉरवर्ड")}</p>
          </div>
        </Tile>
        <Tile className="lg:col-span-2" delay={200} variant="right">
          <TileHead icon={Languages} title={L("Hindi-first typography", "हिन्दी-प्रथम टाइपोग्राफ़ी")} body={L("Noto fonts for Devanagari and every Indic script, on web and print.", "देवनागरी और हर भारतीय लिपि के लिए Noto फ़ॉन्ट, वेब और प्रिंट दोनों पर।")} />
          <p className="mt-4 flex items-baseline gap-3 font-serif text-fg" aria-hidden><span className="text-6xl font-black text-brand">अ</span><span className="text-3xl">क ख ग</span><span className="text-2xl text-muted">A ਅ অ</span></p>
        </Tile>
        <Tile className="lg:col-span-3" delay={0} variant="tilt">
          <TileHead icon={Search} title={L("SEO that Google News understands", "SEO जो Google News समझे")} body={L("News sitemaps, NewsArticle schema, AMP-fast pages and share cards — generated automatically.", "न्यूज़ साइटमैप, NewsArticle स्कीमा, तेज़ पेज और शेयर कार्ड — अपने-आप।")} />
          <ul className="mt-5 flex flex-wrap gap-2 text-xs font-semibold" aria-hidden>{["sitemap.xml", "news-sitemap", "JSON-LD", "OpenGraph", "RSS"].map((t, i) => <li key={t} className="kc-pop rounded-full border border-line bg-surface-2 px-3 py-1 text-fg" style={{ ["--i" as string]: i }}>{t}</li>)}</ul>
        </Tile>
        <Tile className="md:col-span-2 lg:col-span-3" delay={120} variant="tilt">
          <TileHead icon={ShieldCheck} title={L("Secure by default, DPDP-ready", "डिफ़ॉल्ट रूप से सुरक्षित, DPDP के अनुरूप")} body={L("2FA for owners, tenant isolation on every query, sandboxed plugins and daily backups in India.", "मालिकों के लिए 2FA, हर क्वेरी पर टेनेंट अलगाव, सैंडबॉक्स प्लगइन और भारत में रोज़ बैकअप।")} />
          <ul className="mt-5 grid grid-cols-2 gap-2 text-sm" aria-hidden>{["2FA", "Audit log", "Data in India", "Daily backups"].map((t, i) => <li key={t} className="kc-pop flex items-center gap-1.5 text-fg" style={{ ["--i" as string]: i }}><Check className="size-4 text-success" />{t}</li>)}</ul>
        </Tile>
      </div>
    </section>
  );
}

function HowItWorks() {
  const L = useL();
  const ref = React.useRef<HTMLDivElement>(null);
  useScrollProgress(ref);
  const steps = [
    { icon: Smartphone, t: L("Sign up with your mobile", "मोबाइल से साइन अप करें"), b: L("Enter your number, verify the OTP and name your publication — सूर्योदय टाइम्स, The Pune Ledger, anything.", "नंबर डालें, OTP से सत्यापित करें और अपने प्रकाशन का नाम रखें — सूर्योदय टाइम्स, द पुणे लेजर, कुछ भी।"), tag: "00:00" },
    { icon: Palette, t: L("Choose a theme and sections", "थीम और सेक्शन चुनें"), b: L("Akhbaar Classic, Bold Headlines or Weekend Magazine. We add 8 sections and 12 sample stories you can replace.", "अख़बार क्लासिक, बोल्ड हेडलाइन या वीकेंड मैगज़ीन। हम 8 सेक्शन और 12 नमूना ख़बरें जोड़ते हैं जिन्हें आप बदल सकते हैं।"), tag: "00:06" },
    { icon: Rocket, t: L("Publish everywhere", "हर जगह प्रकाशित करें"), b: L("Your site is live on its sub-domain. Tonight, design tomorrow's e-paper and book the first front-strip ad.", "आपकी साइट सब-डोमेन पर लाइव है। आज रात कल का ई-पेपर डिज़ाइन करें और पहला फ़्रंट-स्ट्रिप विज्ञापन बुक करें।"), tag: "00:10" },
  ];
  return (
    <section aria-labelledby="how" className="relative border-y border-line bg-surface">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.3fr] lg:py-28">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeader id="how" eyebrow={L("How it works", "कैसे काम करता है")} title={L("From sign-up to front page in ten seconds.", "साइन-अप से पहले पन्ने तक, दस सेकंड में।")}
            intro={L("No servers, no plugins to update, no DTP vendor. Just your newsroom.", "न सर्वर, न प्लगइन अपडेट, न DTP वेंडर। बस आपका न्यूज़रूम।")} />
          <Reveal delay={150}><LinkArrow href="/signup" className="mt-6">{L("Try it now — it's free", "अभी आज़माएँ — मुफ़्त है")}</LinkArrow></Reveal>
        </div>
        <div ref={ref} className="relative">
          <span aria-hidden className="absolute bottom-6 left-[1.35rem] top-6 w-0.5 rounded bg-line" />
          <span aria-hidden className="absolute bottom-6 left-[1.35rem] top-6 w-0.5 origin-top rounded bg-gradient-to-b from-brand to-amber" style={{ transform: "scaleY(var(--p, 1))" }} />
          <ol className="relative space-y-12 pl-16">
          {steps.map((s, i) => (
            <Reveal as="li" key={s.t} variant="right" delay={i * 60} className="relative">
              <span className="absolute -left-16 top-0 flex size-11 items-center justify-center rounded-full border-4 border-surface bg-brand text-white shadow-lg" aria-hidden><s.icon className="size-5" /></span>
              <p className="font-mono text-xs font-semibold text-muted"><span className="sr-only">{L("Step", "चरण")} {i + 1} · </span>{s.tag}</p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight">{s.t}</h3>
              <p className="mt-2 max-w-lg text-muted">{s.b}</p>
            </Reveal>
          ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function EpaperShowcase() {
  const L = useL();
  const pts = [
    L("Broadsheet, Berliner and tabloid presets in millimetres", "ब्रॉडशीट, बर्लिनर और टैब्लॉइड प्रीसेट, मिलीमीटर में"),
    L("3D page-flip reader with zoom and thumbnails", "ज़ूम और थंबनेल वाला 3D पेज-फ़्लिप रीडर"),
    L("Clip any story and share it on WhatsApp", "कोई भी ख़बर काटें और WhatsApp पर शेयर करें"),
    L("Print-ready PDF for your press, same night", "उसी रात प्रेस के लिए प्रिंट-रेडी PDF"),
  ];
  return (
    <section aria-labelledby="epaper" className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
      <div>
        <SectionHeader id="epaper" eyebrow={L("Daily e-paper", "दैनिक ई-पेपर")} title={L("Your print edition, turning pages online by 6 am.", "आपका छपा अंक, सुबह 6 बजे तक ऑनलाइन पन्ने पलटता हुआ।")}
          intro={L("Design pages in the browser or upload the press PDF. Readers get a page-flip edition that feels like the real paper.", "ब्राउज़र में पेज बनाएँ या प्रेस PDF अपलोड करें। पाठकों को असली अख़बार जैसा पेज-फ़्लिप संस्करण मिलता है।")} />
        <ul className="mt-8 space-y-3">
          {pts.map((p, i) => (
            <Reveal as="li" key={p} variant="left" delay={i * 80} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-white"><Check className="size-3.5" aria-hidden /></span>{p}
            </Reveal>
          ))}
        </ul>
        <Reveal delay={300}><LinkArrow href="/product#epaper" className="mt-6">{L("Explore the e-paper editor", "ई-पेपर एडिटर देखें")}</LinkArrow></Reveal>
      </div>
      <Reveal variant="scale" aria-hidden className="relative">
        <div className="kc-dots-bg absolute -inset-4 rounded-[2rem] opacity-80" />
        <div className="relative mx-auto flex max-w-lg justify-center rounded-2xl bg-gradient-to-br from-navy to-navy-900 p-5 shadow-2xl sm:p-8">
          <div className="relative grid w-full grid-cols-2">
            <EpaperPageMock seed="spread-l" headline="नगर निगम बजट: सड़कों पर ₹412 करोड़" className="rounded-r-none" />
            <EpaperPageMock seed="spread-r2" headline="रणजी में मध्य प्रदेश की जीत" className="rounded-l-none" />
            <div className="kc-turn absolute inset-y-0 left-1/2 w-1/2">
              <EpaperPageMock seed="spread-r" headline="शहर में मेट्रो की पहली सवारी" className="kc-face absolute inset-0 rounded-l-none" />
              <EpaperPageMock seed="spread-b" headline="मंडी में सोयाबीन के भाव बढ़े" className="kc-face kc-face-back absolute inset-0 rounded-r-none" />
            </div>
            <span className="absolute inset-y-0 left-1/2 w-6 -translate-x-1/2 bg-gradient-to-r from-transparent via-slate-900/15 to-transparent" />
          </div>
        </div>
        <div className="relative mt-6 flex justify-center gap-3">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="kc-fan block w-12 sm:w-14" style={{ ["--i" as string]: i, ["--kc-fan" as string]: `rotate(${(i - 2) * 6}deg) translateY(${Math.abs(i - 2) * 4}px)` }}>
              <span className="block aspect-[3/4] rounded-sm bg-white p-1 shadow-lg">
                <span className="block h-1.5 w-3/4 rounded-full bg-slate-800" />
                <span className="mt-1 block h-4 rounded-sm" style={{ background: ["#fecdd3", "#fde68a", "#cbd5e1", "#bbf7d0", "#fecdd3"][i] }} />
                {[0, 1, 2].map((r) => <span key={r} className="mt-1 block h-1 rounded-full bg-slate-300" />)}
              </span>
            </span>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

function AdsRevenue() {
  const L = useL();
  const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const rev = [1.4, 1.9, 2.2, 2.9, 3.4, 3.8];
  const fill = [58, 64, 70, 78, 86, 92];
  const line = fill.map((f, i) => `${i ? "L" : "M"}${40 + i * 52},${170 - f * 1.5}`).join(" ");
  const slots = [
    { s: L("Front strip · Indore edition", "फ़्रंट स्ट्रिप · इंदौर संस्करण"), a: "Malwa Motors", p: "₹18,000" },
    { s: L("Ear panel · page 1", "ईयर पैनल · पेज 1"), a: "Shree Jewellers", p: "₹6,500" },
    { s: L("Web leaderboard 728×90", "वेब लीडरबोर्ड 728×90"), a: "City Hospital", p: "₹4,200" },
  ];
  return (
    <section aria-labelledby="ads" className="relative overflow-hidden bg-navy-900 text-white">
      <div aria-hidden className="kc-grid-bg absolute inset-0 opacity-30 [--kc-line:rgb(255_255_255/0.12)]" />
      <div aria-hidden className="kc-blob kc-blob-b -left-40 bottom-0 size-[520px] bg-[radial-gradient(closest-side,rgb(225_29_72/0.3),transparent)]" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.15fr] lg:py-28">
        <div>
          <SectionHeader id="ads" onDark eyebrow={L("Ads & revenue", "विज्ञापन व कमाई")} title={L("Turn local businesses into steady revenue.", "स्थानीय कारोबार को नियमित कमाई में बदलें।")}
            intro={L("Book campaigns across web slots and e-paper positions, show advertisers real impressions and clicks, and let AdSense fill the gaps.", "वेब स्लॉट और ई-पेपर की जगहों पर अभियान बुक करें, विज्ञापनदाताओं को असली इम्प्रेशन व क्लिक दिखाएँ और ख़ाली जगह AdSense से भरें।")} />
          <ul className="mt-8 space-y-3">
            {slots.map((s, i) => (
              <Reveal as="li" key={s.a} variant="up" delay={i * 90} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3">
                <span className="shrink-0 rounded bg-amber px-1.5 py-0.5 text-[10px] font-bold text-slate-900">AD / विज्ञापन</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{s.a}</span><span className="block truncate text-xs text-slate-300">{s.s}</span></span>
                <span className="shrink-0 font-semibold tabular-nums">{s.p}</span>
              </Reveal>
            ))}
          </ul>
        </div>
        <Reveal variant="tilt" className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur sm:p-7">
          <div className="grid grid-cols-3 gap-3">
            {[["₹3.8L", L("ad revenue, Dec", "विज्ञापन आय, दिसंबर")], ["+64%", L("vs last year", "पिछले साल से")], ["92%", L("slot fill rate", "स्लॉट भराव")]].map(([v, k]) => (
              <div key={k}><p className="text-xl font-extrabold tracking-tight sm:text-3xl">{v}</p><p className="text-xs text-slate-300">{k}</p></div>
            ))}
          </div>
          <svg viewBox="0 0 340 200" className="mt-6 h-auto w-full" role="img" aria-label={L("Chart: monthly ad revenue grew from ₹1.4 lakh in July to ₹3.8 lakh in December; fill rate rose from 58% to 92%.", "चार्ट: मासिक विज्ञापन आय जुलाई में ₹1.4 लाख से दिसंबर में ₹3.8 लाख हुई; भराव 58% से 92% हुआ।")}>
            {[0, 1, 2, 3].map((g) => <line key={g} x1="20" x2="330" y1={30 + g * 40} y2={30 + g * 40} stroke="rgb(255 255 255 / 0.08)" />)}
            {rev.map((r, i) => <rect key={i} className="kc-bar" style={{ ["--i" as string]: i }} x={24 + i * 52} y={170 - r * 36} width="32" height={r * 36} rx="5" fill={i === rev.length - 1 ? "#e11d48" : "rgb(255 255 255 / 0.18)"} />)}
            <path d={line} pathLength={1} className="kc-draw" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            {fill.map((f, i) => <circle key={i} className="kc-pop" style={{ ["--i" as string]: i + 4 }} cx={40 + i * 52} cy={170 - f * 1.5} r="4" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />)}
            {months.map((m, i) => <text key={m} x={40 + i * 52} y="192" textAnchor="middle" fontSize="11" fill="#cbd5e1">{m}</text>)}
          </svg>
          <p className="mt-3 flex flex-wrap gap-4 text-xs text-slate-300"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand" />{L("Revenue (₹ lakh)", "आय (₹ लाख)")}</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber" />{L("Fill rate", "भराव दर")}</span></p>
        </Reveal>
      </div>
    </section>
  );
}

function Stories() {
  const L = useL();
  return (
    <section aria-labelledby="stories" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:py-28">
      <SectionHeader id="stories" center eyebrow={L("Customer stories", "ग्राहकों की कहानियाँ")} title={L("Trusted by newsrooms from Indore to Pune", "इंदौर से पुणे तक के न्यूज़रूम का भरोसा")} />
      <Reveal variant="up" className="mt-12">
        <Testimonials items={[
          { name: "सूर्योदय टाइम्स", city: L("Indore", "इंदौर"), by: "Ramesh Agrawal", role: L("Owner & editor", "मालिक व संपादक"), color: "#E11D48", metric: L("5:48am e-paper live daily", "5:48am रोज़ ई-पेपर लाइव"), quote: L("We moved from WordPress and a print DTP vendor to one dashboard. The e-paper goes live before 6 am now, and readers share clippings on WhatsApp all morning.", "वर्डप्रेस और DTP वेंडर छोड़कर एक डैशबोर्ड पर आए। अब ई-पेपर सुबह 6 बजे से पहले लाइव होता है और पाठक पूरी सुबह WhatsApp पर कतरनें शेयर करते हैं।") },
          { name: "दैनिक न्यूज़", city: L("Lucknow", "लखनऊ"), by: "Imran Qureshi", role: L("Managing editor", "प्रबंध संपादक"), color: "#B91C1C", metric: L("3× more stories per day", "3× ज़्यादा ख़बरें रोज़"), quote: L("Our reporters file from phones in the field; I approve and publish from the same screen. We went from 15 to 45 stories a day without adding staff.", "हमारे संवाददाता फ़ील्ड से फ़ोन पर ख़बर भेजते हैं; मैं उसी स्क्रीन से मंज़ूर कर प्रकाशित करता हूँ। बिना स्टाफ़ बढ़ाए रोज़ 15 से 45 ख़बरें हो गईं।") },
          { name: "The Pune Ledger", city: L("Pune", "पुणे"), by: "Meera Joshi", role: L("Publisher", "प्रकाशक"), color: "#0F766E", metric: L("+64% ad revenue", "+64% विज्ञापन आय"), quote: L("Front-strip bookings used to live in a notebook. Now sales sees inventory per edition and advertisers get a proper report with impressions and clicks.", "फ़्रंट स्ट्रिप की बुकिंग पहले रजिस्टर में होती थी। अब सेल्स हर संस्करण की इन्वेंटरी देखती है और विज्ञापनदाताओं को इम्प्रेशन व क्लिक की सही रिपोर्ट मिलती है।") },
          { name: "नर्मदा समाचार", city: L("Jabalpur", "जबलपुर"), by: "Sunita Patel", role: L("Digital head", "डिजिटल प्रमुख"), color: "#1E293B", metric: L("2.1s page load on 4G", "4G पर 2.1s पेज लोड"), quote: L("Our readers are on budget phones and patchy 4G. The site loads fast, Google News picks up our stories in minutes and the Hindi fonts look right.", "हमारे पाठक सस्ते फ़ोन और कमज़ोर 4G पर हैं। साइट तेज़ खुलती है, Google News मिनटों में ख़बरें उठाता है और हिन्दी फ़ॉन्ट सही दिखते हैं।") },
        ]} />
      </Reveal>
    </section>
  );
}

function PricingTeaser() {
  const L = useL();
  return (
    <section aria-labelledby="plans" className="border-y border-line bg-surface">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeader id="plans" eyebrow={L("Pricing", "क़ीमतें")} title={L("Plans that grow with your readership", "पाठकों के साथ बढ़ने वाले प्लान")} intro={L("Start free. Upgrade when your newsroom does. Prices exclude 18% GST.", "मुफ़्त शुरू करें। न्यूज़रूम बढ़े तो अपग्रेड करें। क़ीमतों में 18% GST शामिल नहीं।")} />
          <LinkArrow href="/pricing">{L("Compare all plans", "सभी प्लान की तुलना")}</LinkArrow>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans.map((p, i) => {
            const pop = p.code === "pro";
            return (
              <Reveal key={p.code} variant="up" delay={i * 80}>
                <Link href={`/signup?plan=${p.code}`} className={cn("group flex h-full flex-col rounded-2xl border p-6 transition-all hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgb(15_23_42/0.4)]", pop ? "border-transparent bg-navy text-white" : "border-line bg-bg hover:border-brand")}>
                  <span className="flex items-center justify-between font-semibold">{p.name}{pop && <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">{L("Popular", "लोकप्रिय")}</span>}</span>
                  <span className="mt-3 text-3xl font-extrabold tracking-tight">{p.priceMonthly ? inr(p.priceMonthly) : L("Free", "मुफ़्त")}<span className={cn("text-sm font-normal", pop ? "text-slate-300" : "text-muted")}>{p.priceMonthly ? L("/mo", "/माह") : ""}</span></span>
                  <span className={cn("mt-2 flex-1 text-sm", pop ? "text-slate-300" : "text-muted")}>{p.editions}</span>
                  <span className={cn("mt-5 inline-flex items-center gap-1 text-sm font-semibold", pop ? "text-white" : "text-brand")}>{p.code === "free" ? L("Start free", "मुफ़्त शुरू करें") : L(`Try ${p.name}`, `${p.name} आज़माएँ`)}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function FaqTeaser() {
  const L = useL();
  const faqs = useFaqs().slice(0, 5);
  return (
    <section aria-labelledby="faq" className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:py-28">
      <div>
        <SectionHeader id="faq" eyebrow={L("Questions", "सवाल")} title={L("Publishers usually ask…", "प्रकाशक अक्सर पूछते हैं…")} />
        <Reveal delay={120}>
          <p className="mt-4 text-muted">{L("Can't find your answer? Our team in Indore replies within one working day — on email or WhatsApp.", "जवाब नहीं मिला? इंदौर की हमारी टीम एक कार्यदिवस में जवाब देती है — ईमेल या WhatsApp पर।")}</p>
          <div className="mt-4 flex flex-wrap gap-x-6"><LinkArrow href="/faq">{L("All questions", "सभी सवाल")}</LinkArrow><LinkArrow href="/contact">{L("Contact us", "संपर्क करें")}</LinkArrow></div>
        </Reveal>
      </div>
      <Reveal variant="right"><Accordion items={faqs} defaultOpen="live" /></Reveal>
    </section>
  );
}
