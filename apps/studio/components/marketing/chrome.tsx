"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Mail, MapPin, Menu as MenuIcon, MessageCircle, Rss, Send, Tv } from "lucide-react";
import { Button, Sheet, buttonVariants, cn, toast } from "@khabarcloud/ui";
import { ThemeLangToggles } from "@/components/shell";
import { useL } from "@/lib/i18n";
import { useScrolled } from "./motion";

export const marketingNav = [
  { href: "/product", en: "Features", hi: "फ़ीचर" },
  { href: "/pricing", en: "Pricing", hi: "क़ीमतें" },
  { href: "/demo", en: "Live demo", hi: "लाइव डेमो" },
  { href: "/sandbox", en: "Editor sandbox", hi: "एडिटर सैंडबॉक्स" },
  { href: "/about", en: "About", hi: "हमारे बारे में" },
  { href: "/faq", en: "FAQ", hi: "सवाल-जवाब" },
  { href: "/contact", en: "Contact", hi: "संपर्क" },
];

export function Logo({ onDark }: { onDark?: boolean }) {
  return (
    <Link href="/" className="group flex min-h-11 shrink-0 items-center gap-2">
      <span className="relative flex size-9 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand to-brand-600 font-serif text-lg font-black text-white shadow-[0_6px_16px_-6px_rgb(225_29_72/0.8)] transition-transform group-hover:-rotate-6" aria-hidden>
        ख<span className="absolute -right-1 -top-1 size-3 rounded-full bg-amber" />
      </span>
      <span className={cn("text-lg font-extrabold tracking-tight", onDark ? "text-white" : "text-fg")}>Khabar<span className={onDark ? "text-rose-300" : "text-brand"}>Cloud</span></span>
    </Link>
  );
}

export function MarketingHeader() {
  const L = useL();
  const pathname = usePathname();
  const scrolled = useScrolled(12);
  const [open, setOpen] = React.useState(false);
  const active = (href: string) => (pathname === href ? "page" : undefined);
  return (
    <header className="sticky top-0 z-40">
      <div aria-hidden className={cn("absolute inset-0 border-b border-line/80 bg-surface/80 shadow-[0_10px_30px_-18px_rgb(15_23_42/0.35)] backdrop-blur-xl transition-opacity duration-300", scrolled ? "opacity-100" : "opacity-0")} />
      <div className={cn("relative mx-auto flex max-w-7xl items-center gap-2 px-4 transition-[height] duration-300 sm:px-6", scrolled ? "h-16" : "h-[4.5rem]")}>
        <Logo />
        <nav aria-label={L("Main", "मुख्य")} className="ml-4 hidden xl:block">
          <ul className="flex items-center">
            {marketingNav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} aria-current={active(n.href)}
                  className={cn("kc-underline flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-medium transition-colors hover:text-fg", active(n.href) ? "text-fg" : "text-muted")}>{L(n.en, n.hi)}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeLangToggles />
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "hidden h-11 sm:inline-flex")}>{L("Sign in", "साइन इन")}</Link>
          <Link href="/signup" className={cn(buttonVariants(), "group hidden h-11 rounded-full px-5 shadow-[0_8px_20px_-8px_rgb(225_29_72/0.7)] sm:inline-flex")}>
            {L("Start free trial", "14 दिन मुफ़्त")}<ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Button variant="ghost" size="icon" className="size-11 xl:hidden" onClick={() => setOpen(true)} aria-label={L("Open menu", "मेनू खोलें")} aria-expanded={open}><MenuIcon /></Button>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen} title="KhabarCloud" side="right" className="kc-sheet-in">
        <nav aria-label={L("Main", "मुख्य")} className="flex min-h-full flex-col p-3">
          <ul className="space-y-0.5">
            {marketingNav.map((n, i) => (
              <li key={n.href} className="kc-stagger" style={{ ["--i" as string]: i }}>
                <Link href={n.href} onClick={() => setOpen(false)} aria-current={active(n.href)}
                  className={cn("flex min-h-12 items-center justify-between rounded-xl px-3 text-base font-semibold hover:bg-surface-2", active(n.href) ? "bg-surface-2 text-brand" : "text-fg")}>
                  {L(n.en, n.hi)}<ArrowRight className="size-4 text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <div className="kc-stagger mt-auto grid gap-2 border-t border-line pt-4" style={{ ["--i" as string]: marketingNav.length }}>
            <Link href="/login" onClick={() => setOpen(false)} className={cn(buttonVariants({ variant: "outline" }), "h-12")}>{L("Sign in", "साइन इन")}</Link>
            <Link href="/signup" onClick={() => setOpen(false)} className={cn(buttonVariants(), "h-12")}>{L("Start free trial", "14 दिन मुफ़्त")}</Link>
          </div>
        </nav>
      </Sheet>
    </header>
  );
}

function Newsletter() {
  const L = useL();
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState("");
  const [done, setDone] = React.useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(L("Enter a valid email", "सही ईमेल लिखें"));
    setError("");
    setDone(true);
    setEmail("");
    toast(L("Subscribed", "सदस्यता हो गई"), { description: L("Demo only — nothing was sent.", "केवल डेमो — कुछ भेजा नहीं गया।") });
  };
  return (
    <form onSubmit={submit} noValidate className="max-w-sm">
      <label htmlFor="nl-email" className="text-sm font-semibold text-white">{L("Newsroom notes, once a month", "न्यूज़रूम नोट्स, महीने में एक बार")}</label>
      <div className="mt-2 flex gap-2">
        <input id="nl-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="editor@akhbaar.in" aria-invalid={!!error || undefined} aria-describedby={error ? "nl-err" : undefined}
          className="h-11 min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-3 text-sm text-white placeholder:text-slate-400 focus:border-rose-300 focus:outline-none" />
        <button type="submit" className="flex h-11 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-600"><Send className="size-4" aria-hidden />{L("Join", "जुड़ें")}</button>
      </div>
      {error && <p id="nl-err" role="alert" className="mt-1.5 text-xs text-rose-300">{error}</p>}
      {done && !error && <p role="status" className="mt-1.5 text-xs text-green-300">{L("Thanks! You are on the list (demo).", "धन्यवाद! आप सूची में हैं (डेमो)।")}</p>}
    </form>
  );
}

export function MarketingFooter() {
  const L = useL();
  const cols = [
    { title: L("Product", "प्रोडक्ट"), links: [["/product", L("Features", "फ़ीचर")], ["/pricing", L("Pricing", "क़ीमतें")], ["/pricing#compare", L("Compare plans", "प्लान तुलना")], ["/demo", L("Live demo", "लाइव डेमो")], ["/sandbox", L("Editor sandbox", "एडिटर सैंडबॉक्स")]] },
    { title: L("Company", "कंपनी"), links: [["/about", L("About", "हमारे बारे में")], ["/contact", L("Contact", "संपर्क")], ["/faq", L("FAQ", "सवाल-जवाब")]] },
    { title: L("Account", "खाता"), links: [["/login", L("Sign in", "साइन इन")], ["/signup", L("Create account", "खाता बनाएँ")]] },
    { title: L("Legal", "क़ानूनी"), links: [["/terms", L("Terms of service", "सेवा की शर्तें")], ["/privacy", L("Privacy policy", "गोपनीयता नीति")]] },
  ];
  const social: [typeof Rss, string, string][] = [
    [MessageCircle, "https://wa.me/917314002026", L("WhatsApp", "WhatsApp")],
    [Tv, "https://www.youtube.com/", L("Video channel", "वीडियो चैनल")],
    [Rss, "/faq", L("Product updates feed", "प्रोडक्ट अपडेट फ़ीड")],
    [Mail, "mailto:hello@khabarcloud.in", L("Email us", "हमें ईमेल करें")],
  ];
  return (
    <footer className="relative overflow-hidden bg-navy-900 text-slate-300">
      <div aria-hidden className="kc-blob kc-blob-a -right-40 -top-40 size-[480px] bg-[radial-gradient(closest-side,rgb(225_29_72/0.25),transparent)]" />
      <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Logo onDark />
            <p className="mt-4 max-w-sm text-sm leading-relaxed">{L("News website, Canva-style e-paper and a local ad desk for Indian publishers — in Hindi, English and every Indic script.", "भारतीय प्रकाशकों के लिए न्यूज़ वेबसाइट, कैनवा जैसा ई-पेपर और स्थानीय विज्ञापन डेस्क — हिन्दी, अंग्रेज़ी और हर भारतीय लिपि में।")}</p>
            <p className="mt-3 flex items-start gap-2 text-sm"><MapPin className="mt-0.5 size-4 shrink-0 text-rose-300" aria-hidden />{L("Vijay Nagar, Indore, Madhya Pradesh", "विजय नगर, इंदौर, मध्य प्रदेश")}</p>
            <div className="mt-6"><Newsletter /></div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {cols.map((c) => (
              <nav key={c.title} aria-label={c.title}>
                <p className="text-sm font-semibold text-white">{c.title}</p>
                <ul className="mt-3 space-y-0.5">
                  {c.links.map(([href, label]) => <li key={href}><Link href={href!} className="inline-flex min-h-10 items-center text-sm transition-colors hover:text-white">{label}</Link></li>)}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <ul className="flex gap-2" aria-label={L("Social links", "सोशल लिंक")}>
            {social.map(([I, href, label]) => (
              <li key={label}><a href={href} aria-label={label} className="flex size-11 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-rose-300 hover:text-white" {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}><I className="size-4" aria-hidden /></a></li>
            ))}
          </ul>
          <p className="text-sm">{L("Made in India", "भारत में निर्मित")} <span aria-hidden>·</span> {L("with care in Indore", "इंदौर से, पूरे मन से")} <span aria-hidden>·</span> © 2026 KhabarCloud</p>
        </div>
        <p className="mt-4 text-xs text-slate-400">{L("Prices in INR, excluding 18% GST. Data stored in India, handled as per the DPDP Act 2023.", "क़ीमतें INR में, 18% GST अतिरिक्त। डेटा भारत में, DPDP अधिनियम 2023 के अनुसार।")}</p>
      </div>
    </footer>
  );
}

/** Narrow text page used by Terms and Privacy. */
export function ProseSection({ eyebrow, title, intro, children }: { eyebrow?: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
      {eyebrow && <p className="kc-rise text-xs font-bold uppercase tracking-[0.18em] text-brand">{eyebrow}</p>}
      <h1 className="kc-rise mt-2 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl" style={{ ["--d" as string]: "80ms" }}>{title}</h1>
      {intro && <p className="kc-rise mt-4 text-lg text-muted" style={{ ["--d" as string]: "160ms" }}>{intro}</p>}
      <div className="kc-prose mt-10 rounded-2xl border border-line bg-surface p-6 sm:p-10">{children}</div>
    </div>
  );
}
