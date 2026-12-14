"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Pause, Play, Quote } from "lucide-react";
import { buttonVariants, cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { Reveal, useReducedMotion } from "./motion";

/** Soft animated gradient mesh + grid that sits behind the header and the top of every marketing page. */
export function Backdrop({ className, strong }: { className?: string; strong?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-0 -z-10 h-[760px] overflow-hidden", className)}>
      <div className="kc-grid-bg absolute inset-0 opacity-70" />
      <div className={cn("kc-blob kc-blob-a -right-[10%] -top-[20%] size-[620px]", strong ? "opacity-70" : "opacity-45")} style={{ background: "radial-gradient(closest-side, rgb(225 29 72 / 0.32), transparent)" }} />
      <div className={cn("kc-blob kc-blob-b -left-[12%] top-[10%] size-[520px]", strong ? "opacity-60" : "opacity-40")} style={{ background: "radial-gradient(closest-side, rgb(245 158 11 / 0.28), transparent)" }} />
      <div className="kc-blob kc-blob-a left-[35%] top-[45%] size-[460px] opacity-40" style={{ background: "radial-gradient(closest-side, rgb(30 41 59 / 0.16), transparent)", animationDelay: "-6s" }} />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-bg" />
    </div>
  );
}

/** Newspaper-style section label: "§ 02 — E-PAPER". */
export function Eyebrow({ children, className, onDark }: { children: React.ReactNode; className?: string; onDark?: boolean }) {
  return (
    <p className={cn("inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]", onDark ? "text-rose-300" : "text-brand", className)}>
      <span className={cn("h-px w-6", onDark ? "bg-rose-300" : "bg-brand")} aria-hidden />{children}
    </p>
  );
}

export function SectionHeader({ eyebrow, title, intro, center, id, onDark, className }: { eyebrow?: string; title: React.ReactNode; intro?: React.ReactNode; center?: boolean; id?: string; onDark?: boolean; className?: string }) {
  return (
    <Reveal className={cn(center && "mx-auto text-center", "max-w-3xl", className)}>
      {eyebrow && <Eyebrow onDark={onDark}>{eyebrow}</Eyebrow>}
      <h2 id={id} className="mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">{title}</h2>
      {intro && <p className={cn("mt-4 text-lg", onDark ? "text-slate-300" : "text-muted", center && "mx-auto max-w-2xl")}>{intro}</p>}
    </Reveal>
  );
}

/** Hero for the inner marketing pages. */
export function PageHero({ eyebrow, title, intro, children, className }: { eyebrow: string; title: React.ReactNode; intro?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <section className={cn("mx-auto max-w-7xl px-4 pb-10 pt-12 text-center sm:px-6 sm:pt-20", className)}>
      <div className="kc-rise"><Eyebrow>{eyebrow}</Eyebrow></div>
      <h1 className="kc-rise mx-auto mt-4 max-w-4xl text-4xl font-extrabold tracking-tight text-balance sm:text-5xl lg:text-6xl lg:leading-[1.05]" style={{ ["--d" as string]: "80ms" }}>{title}</h1>
      {intro && <p className="kc-rise mx-auto mt-5 max-w-2xl text-lg text-muted sm:text-xl" style={{ ["--d" as string]: "160ms" }}>{intro}</p>}
      {children && <div className="kc-rise mt-8" style={{ ["--d" as string]: "240ms" }}>{children}</div>}
    </section>
  );
}

/** Big closing call-to-action band. */
export function CtaBand({ title, body }: { title?: string; body?: string }) {
  const L = useL();
  return (
    <section className="px-4 py-16 sm:px-6 sm:py-24" aria-labelledby="cta-band">
      <Reveal variant="scale" className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand to-navy px-6 py-14 text-center text-white shadow-[0_40px_100px_-40px_rgb(225_29_72/0.7)] sm:px-12 sm:py-20">
        <div aria-hidden className="kc-dots-bg absolute inset-0 opacity-20 [--kc-line:rgb(255_255_255/0.6)]" />
        <div aria-hidden className="kc-blob kc-blob-b -right-24 -top-24 size-80 bg-[radial-gradient(closest-side,rgb(245_158_11/0.45),transparent)]" />
        <div className="relative">
          <h2 id="cta-band" className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">{title ?? L("Tomorrow's edition can be online tonight.", "कल का अंक आज रात ऑनलाइन हो सकता है।")}</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-white">{body ?? L("Sign up with your mobile number, pick a name and your site goes live with sample stories you can replace.", "मोबाइल नंबर से साइन अप करें, नाम चुनें — नमूना ख़बरों के साथ आपकी साइट लाइव, जिन्हें आप बदल सकते हैं।")}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className="relative inline-flex h-12 items-center gap-2 overflow-hidden rounded-lg bg-white px-6 text-base font-semibold text-brand-600 shadow-lg transition-transform hover:-translate-y-0.5">
              <span className="kc-sheen" aria-hidden />{L("Start 14-day free trial", "14 दिन का मुफ़्त ट्रायल")}<ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/contact" className="inline-flex h-12 items-center rounded-lg border border-white/50 px-6 text-base font-semibold text-white transition-colors hover:bg-white/10">{L("Talk to our team", "हमारी टीम से बात करें")}</Link>
          </div>
          <p className="mt-6 text-sm text-white">{L("No charge during trial · Cancel anytime · GST invoice", "ट्रायल में कोई शुल्क नहीं · कभी भी रद्द करें · GST बिल")}</p>
        </div>
      </Reveal>
    </section>
  );
}

export type QA = { id: string; q: string; a: string; cat?: string };

/** Accessible accordion with animated height. */
export function Accordion({ items, defaultOpen = null, className, level = 3 }: { items: QA[]; defaultOpen?: string | null; className?: string; level?: 2 | 3 }) {
  const H = level === 2 ? "h2" : "h3";
  const [open, setOpen] = React.useState<string | null>(defaultOpen);
  return (
    <ul className={cn("divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface", className)}>
      {items.map((f) => {
        const isOpen = open === f.id;
        return (
          <li key={f.id}>
            <H className="text-base">
              <button id={`q-${f.id}`} aria-expanded={isOpen} aria-controls={`a-${f.id}`} onClick={() => setOpen(isOpen ? null : f.id)}
                className="group flex min-h-14 w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold transition-colors hover:bg-surface-2">
                {f.q}
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full border border-line transition-transform duration-300", isOpen && "rotate-180 border-brand bg-brand text-white")}><ChevronDown className="size-4" aria-hidden /></span>
              </button>
            </H>
            <div id={`a-${f.id}`} role="region" aria-labelledby={`q-${f.id}`} data-open={isOpen} className="kc-acc">
              <div><p className="px-5 pb-5 text-muted">{f.a}</p></div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function useFaqs(): QA[] {
  const L = useL();
  return [
    { id: "live", cat: "start", q: L("How fast is my site live after sign-up?", "साइन-अप के बाद साइट कितनी जल्दी लाइव होती है?"), a: L("About ten seconds. We create your publication, 8 sections and 12 sample stories in one step, and the sub-domain starts working immediately.", "लगभग दस सेकंड। हम प्रकाशन, 8 सेक्शन और 12 नमूना ख़बरें एक साथ बनाते हैं और सब-डोमेन तुरंत चालू हो जाता है।") },
    { id: "card", cat: "billing", q: L("Do I need a credit card for the trial?", "क्या ट्रायल के लिए क्रेडिट कार्ड चाहिए?"), a: L("No. You get 14 days of Pro features without a card. Afterwards choose a plan or continue on Free.", "नहीं। बिना कार्ड 14 दिन प्रो फ़ीचर मिलते हैं। फिर प्लान चुनें या फ़्री पर जारी रखें।") },
    { id: "domain", cat: "website", q: L("Can I use my own domain?", "क्या मैं अपना डोमेन इस्तेमाल कर सकता हूँ?"), a: L("Yes, from Starter. Add a CNAME or A record, we verify ownership and issue SSL automatically. The sub-domain redirects to your domain with a 301.", "हाँ, स्टार्टर से। CNAME या A रिकॉर्ड जोड़ें, हम स्वामित्व जाँचकर अपने-आप SSL देते हैं। सब-डोमेन 301 से आपके डोमेन पर जाता है।") },
    { id: "scripts", cat: "website", q: L("Can I write in Hindi, Marathi or Urdu?", "क्या मैं हिन्दी, मराठी या उर्दू में लिख सकता हूँ?"), a: L("Yes. The editor, website and e-paper use Noto fonts for all major Indic scripts, and URLs can stay in Unicode or be transliterated.", "हाँ। एडिटर, वेबसाइट और ई-पेपर सभी प्रमुख भारतीय लिपियों के लिए Noto फ़ॉन्ट इस्तेमाल करते हैं; URL यूनिकोड या लिप्यंतरित रख सकते हैं।") },
    { id: "epaper", cat: "epaper", q: L("How is the e-paper made?", "ई-पेपर कैसे बनता है?"), a: L("Design pages in the browser editor or upload your print PDF. We render page images and a print PDF, and readers get a page-flip viewer with clip-and-share.", "ब्राउज़र एडिटर में पेज डिज़ाइन करें या प्रिंट PDF अपलोड करें। हम पेज इमेज और प्रिंट PDF बनाते हैं; पाठकों को कतरन-शेयर वाला पेज-फ़्लिप व्यूअर मिलता है।") },
    { id: "whatsapp", cat: "epaper", q: L("Can readers share e-paper clippings on WhatsApp?", "क्या पाठक ई-पेपर की कतरन WhatsApp पर शेयर कर सकते हैं?"), a: L("Yes. Readers crop any story from the page and share it as an image with a link back to your site, so every forward brings new readers.", "हाँ। पाठक पेज से कोई भी ख़बर काटकर आपकी साइट के लिंक के साथ इमेज के रूप में शेयर करते हैं, इसलिए हर फ़ॉरवर्ड नए पाठक लाता है।") },
    { id: "storage", cat: "billing", q: L("What happens if I exceed my storage?", "स्टोरेज ख़त्म होने पर क्या होगा?"), a: L("We warn you at 80% and 100%. At 100% new uploads stop, but nothing is deleted. Add 50 GB for ₹299/month or upgrade.", "80% और 100% पर चेतावनी मिलती है। 100% पर नए अपलोड रुकते हैं, कुछ हटाया नहीं जाता। ₹299/माह में 50 GB जोड़ें या अपग्रेड करें।") },
    { id: "pay", cat: "billing", q: L("How do I pay? Is GST included?", "भुगतान कैसे करें? क्या GST शामिल है?"), a: L("UPI Autopay and cards through Razorpay. Prices are shown without 18% GST; your GST invoice carries your GSTIN so you can claim input credit.", "Razorpay से UPI ऑटोपे और कार्ड। क़ीमतें 18% GST के बिना दिखाई जाती हैं; GST बिल पर आपका GSTIN होता है ताकि आप इनपुट क्रेडिट ले सकें।") },
    { id: "ads", cat: "ads", q: L("Can I sell ads in the e-paper and on the website together?", "क्या मैं ई-पेपर और वेबसाइट पर एक साथ विज्ञापन बेच सकता हूँ?"), a: L("Yes, from Pro. Book a campaign once and place it in web slots and e-paper positions like the front strip or ear panels, per city edition.", "हाँ, प्रो से। एक बार अभियान बुक करें और उसे वेब स्लॉट व ई-पेपर की फ़्रंट स्ट्रिप या ईयर पैनल जैसी जगहों पर, हर सिटी संस्करण के लिए लगाएँ।") },
    { id: "adsense", cat: "ads", q: L("What about unsold ad slots?", "न बिके विज्ञापन स्लॉट का क्या?"), a: L("Empty web slots can be filled automatically with Google AdSense so no impression goes to waste.", "ख़ाली वेब स्लॉट अपने-आप Google AdSense से भर सकते हैं, ताकि कोई इम्प्रेशन बेकार न जाए।") },
    { id: "own", cat: "security", q: L("Who owns my content?", "मेरी सामग्री का मालिक कौन है?"), a: L("You do. Export stories, media and subscribers at any time. If you cancel we keep your data for 30 days before deletion.", "आप। ख़बरें, मीडिया और ग्राहक कभी भी एक्सपोर्ट करें। रद्द करने पर डेटा हटाने से पहले 30 दिन रखा जाता है।") },
    { id: "dpdp", cat: "security", q: L("Is KhabarCloud DPDP compliant? Where is data stored?", "क्या KhabarCloud DPDP के अनुरूप है? डेटा कहाँ रहता है?"), a: L("Reader and subscriber data is stored in India and handled as required by the DPDP Act 2023, with consent records, export and deletion on request.", "पाठक और ग्राहक डेटा भारत में रखा जाता है और DPDP अधिनियम 2023 के अनुसार संभाला जाता है — सहमति रिकॉर्ड, माँगने पर एक्सपोर्ट और डिलीट के साथ।") },
    { id: "migrate", cat: "start", q: L("Can you move my old WordPress site?", "क्या आप मेरी पुरानी वर्डप्रेस साइट ला सकते हैं?"), a: L("Yes. We import stories, images, authors and categories, and set up 301 redirects so your Google ranking stays intact.", "हाँ। हम ख़बरें, चित्र, लेखक और कैटेगरी इम्पोर्ट करते हैं और 301 रीडायरेक्ट सेट करते हैं ताकि Google रैंकिंग बनी रहे।") },
    { id: "team", cat: "start", q: L("Can reporters file from their phones?", "क्या संवाददाता फ़ोन से ख़बर भेज सकते हैं?"), a: L("Yes. The studio works on any phone browser. Reporters submit, editors review and publish, and every change is in the audit log.", "हाँ। स्टूडियो किसी भी फ़ोन ब्राउज़र पर चलता है। संवाददाता ख़बर भेजते हैं, संपादक जाँचकर प्रकाशित करते हैं और हर बदलाव ऑडिट लॉग में रहता है।") },
  ];
}

export type Testimonial = { name: string; city: string; quote: string; by: string; role: string; color: string; metric: string };

/** Auto-advancing testimonial carousel: pausable, keyboard operable, still for reduced motion. */
export function Testimonials({ items }: { items: Testimonial[] }) {
  const L = useL();
  const still = useReducedMotion();
  const [i, setI] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [hover, setHover] = React.useState(false);
  const go = React.useCallback((d: number) => setI((n) => (n + d + items.length) % items.length), [items.length]);
  React.useEffect(() => {
    if (still || paused || hover) return;
    const t = setInterval(() => go(1), 6500);
    return () => clearInterval(t);
  }, [still, paused, hover, go]);
  const playing = !still && !paused;
  return (
    <div role="region" aria-roledescription="carousel" aria-label={L("Customer stories", "ग्राहकों की कहानियाँ")}
      onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}>
      <div className="overflow-hidden rounded-3xl">
        <div className="flex transition-transform duration-700 kc-ease" style={{ transform: `translateX(-${i * 100}%)` }} aria-live={playing ? "off" : "polite"}>
          {items.map((t, n) => (
            <figure key={t.name} role="group" aria-roledescription="slide" aria-label={`${n + 1} / ${items.length}`} aria-hidden={n !== i} inert={n !== i}
              className="grid w-full shrink-0 gap-6 rounded-3xl border border-line bg-surface p-6 sm:p-10 md:grid-cols-[1fr_220px] md:items-center">
              <div>
                <Quote className="size-10 text-brand" aria-hidden />
                <blockquote className="mt-4 font-serif text-xl leading-relaxed text-fg text-pretty sm:text-2xl">“{t.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="flex size-12 items-center justify-center rounded-full text-lg font-bold text-white" style={{ background: t.color }} aria-hidden>{t.by.split(" ").map((w) => w[0]).join("")}</span>
                  <span><span className="block font-semibold">{t.by}</span><span className="block text-sm text-muted">{t.role}, {t.name} · {t.city}</span></span>
                </figcaption>
              </div>
              <div className="rounded-2xl bg-surface-2 p-5 text-center">
                <p className="text-4xl font-extrabold tracking-tight text-brand">{t.metric.split(" ")[0]}</p>
                <p className="mt-1 text-sm text-muted">{t.metric.split(" ").slice(1).join(" ")}</p>
              </div>
            </figure>
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-center justify-center gap-2">
        <button type="button" onClick={() => go(-1)} className="flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2" aria-label={L("Previous story", "पिछली कहानी")}><ChevronLeft className="size-5" aria-hidden /></button>
        <div className="flex items-center">
          {items.map((t, n) => (
            <button key={t.name} type="button" onClick={() => setI(n)} aria-label={L(`Show story ${n + 1}`, `कहानी ${n + 1} दिखाएँ`)} aria-current={n === i ? "true" : undefined} className="flex size-11 items-center justify-center">
              <span className={cn("h-2 rounded-full transition-all duration-300", n === i ? "w-7 bg-brand" : "w-2 bg-slate-400 dark:bg-slate-500")} />
            </button>
          ))}
        </div>
        <button type="button" onClick={() => go(1)} className="flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2" aria-label={L("Next story", "अगली कहानी")}><ChevronRight className="size-5" aria-hidden /></button>
        {!still && (
          <button type="button" onClick={() => setPaused((p) => !p)} className="ml-2 flex size-11 items-center justify-center rounded-full border border-line bg-surface hover:bg-surface-2"
            aria-label={paused ? L("Play slideshow", "स्लाइडशो चलाएँ") : L("Pause slideshow", "स्लाइडशो रोकें")}>
            {paused ? <Play className="size-4" aria-hidden /> : <Pause className="size-4" aria-hidden />}
          </button>
        )}
      </div>
    </div>
  );
}

export function LinkArrow({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand", className)}>
      {children}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}

export const ctaPrimary = cn(buttonVariants({ size: "lg" }), "group shadow-[0_12px_30px_-10px_rgb(225_29_72/0.6)] transition-transform hover:-translate-y-0.5");
export const ctaSecondary = cn(buttonVariants({ size: "lg", variant: "outline" }), "bg-surface/70 backdrop-blur");
