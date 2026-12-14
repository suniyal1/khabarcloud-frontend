"use client";

// Decorative product mocks built from HTML/CSS (no screenshots). All are aria-hidden: the surrounding copy carries the meaning.

import * as React from "react";
import {
  Bold, CalendarDays, Check, CloudSun, Heading2, Image as ImageIcon, Italic, KeyRound, Link2, List, Lock, Monitor, MousePointer2, Radio,
  ShieldCheck, Smartphone, Tablet, TrendingUp, Type, Wind, Database, FileLock2, ScrollText, Puzzle, GripVertical, type LucideIcon,
} from "lucide-react";
import { cn } from "@khabarcloud/ui";
import { art } from "@/lib/i18n";

const Bar = ({ w, className }: { w: string; className?: string }) => <span className={cn("block h-1.5 rounded-full bg-slate-200 dark:bg-slate-700", className)} style={{ width: w }} />;

export function BrowserFrame({ url, children, className }: { url: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-line bg-surface shadow-[0_40px_90px_-35px_rgb(15_23_42/0.5)]", className)}>
      <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-3 py-2">
        <span className="flex shrink-0 gap-1.5"><span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" /></span>
        <span className="mx-auto flex min-w-0 items-center gap-1.5 rounded-md bg-surface px-3 py-0.5 text-[11px] text-muted"><Lock className="size-3 shrink-0" /><span className="truncate">{url}</span></span>
        <span className="w-10 shrink-0" />
      </div>
      {children}
    </div>
  );
}

const news = {
  hi: {
    nav: ["देश", "मध्य प्रदेश", "इंदौर", "खेल", "व्यापार", "ई-पेपर"],
    breaking: "ब्रेकिंग",
    ticker: "नगर निगम बजट: सड़कों के लिए ₹412 करोड़ मंज़ूर",
    lead: "इंदौर मेट्रो का ट्रायल रन सफल, मार्च से यात्री सेवा",
    side: ["राजवाड़ा पर हेरिटेज वॉक फिर शुरू", "मंडी भाव: सोयाबीन ₹4,850/क्विंटल", "रणजी: मध्य प्रदेश की 6 विकेट से जीत"],
    date: "गुरुवार, 10 दिसंबर 2026",
    ad: "AD / विज्ञापन",
  },
  en: {
    nav: ["Pune", "Maharashtra", "Business", "Sport", "Opinion", "E-paper"],
    breaking: "Breaking",
    ticker: "PMC approves ₹412 crore for road repairs",
    lead: "Pune Metro Line 3 trial run clears safety check",
    side: ["Hinjewadi traffic plan from Monday", "Onion prices fall 12% at Lasalgaon", "Ranji: Maharashtra post 412 vs Baroda"],
    date: "Thursday, 10 December 2026",
    ad: "AD / विज्ञापन",
  },
};

/** A tenant's news homepage, scaled down. */
export function NewsHomeMock({ name, accent = "#E11D48", seed, lang = "hi", className, eager }: { name: string; accent?: string; seed: string; lang?: "hi" | "en"; className?: string; eager?: boolean }) {
  const t = news[lang];
  return (
    <div className={cn("bg-surface p-3 sm:p-4", className)} aria-hidden>
      <div className="flex items-end justify-between gap-2 border-b-2 pb-2" style={{ borderColor: accent }}>
        <p className="font-serif text-xl font-black leading-none tracking-tight text-fg sm:text-2xl">{name}</p>
        <p className="hidden text-[10px] text-muted sm:block">{t.date}</p>
      </div>
      <div className="mt-2 flex gap-3 overflow-hidden text-[10px] font-semibold text-fg sm:text-[11px]">{t.nav.map((n) => <span key={n} className="shrink-0">{n}</span>)}</div>
      <div className="mt-2 flex items-center gap-2 overflow-hidden rounded bg-surface-2 text-[10px] sm:text-[11px]">
        <span className="shrink-0 rounded-l px-2 py-1 font-bold text-white" style={{ background: accent }}>{t.breaking}</span>
        <span className="truncate pr-2 text-fg">{t.ticker}</span>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-3">
        <div className="col-span-3">
          <img src={art(`${seed}-lead`, 480)} alt="" width={480} height={270} loading={eager ? "eager" : "lazy"} className="aspect-video w-full rounded-md object-cover" />
          <p className="mt-1.5 font-serif text-[13px] font-bold leading-snug text-fg sm:text-[15px]">{t.lead}</p>
          <div className="mt-1.5 space-y-1"><Bar w="95%" /><Bar w="80%" /></div>
        </div>
        <div className="col-span-2 space-y-2.5">
          {t.side.map((s, i) => (
            <div key={s} className="flex gap-2">
              <img src={art(`${seed}-s${i}`, 160)} alt="" width={160} height={90} loading={eager ? "eager" : "lazy"} className="aspect-[4/3] w-10 shrink-0 rounded object-cover sm:w-12" />
              <p className="line-clamp-2 text-[10px] font-semibold leading-snug text-fg sm:text-[11px]">{s}</p>
            </div>
          ))}
          <div className="rounded border border-dashed border-line p-1.5 text-center text-[9px] font-semibold text-muted">{t.ad}<span className="mt-1 block h-5 rounded bg-surface-2" /></div>
        </div>
      </div>
    </div>
  );
}

/** One printed page (always paper-white, also in dark mode). */
export function EpaperPageMock({ title = "सूर्योदय टाइम्स", headline = "शहर में मेट्रो की पहली सवारी", seed = "ep-page", className, cover, eager }: { title?: string; headline?: string; seed?: string; className?: string; cover?: boolean; eager?: boolean }) {
  if (cover) {
    return (
      <div className={cn("relative overflow-hidden rounded-md bg-white shadow-xl", className)} aria-hidden>
        <img src={art(`${seed}-cover`, 480)} alt="" width={480} height={270} loading={eager ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-x-0 top-0 bg-white/90 px-3 py-2"><p className="font-serif text-lg font-black leading-none text-slate-900">{title}</p><p className="text-[9px] font-semibold uppercase tracking-widest text-slate-700">Weekend · दिसंबर 2026</p></div>
        <div className="absolute inset-x-3 bottom-3 rounded bg-slate-900/85 p-2"><p className="font-serif text-sm font-bold leading-tight text-white">{headline}</p></div>
      </div>
    );
  }
  return (
    <div className={cn("overflow-hidden rounded-md bg-white p-3 text-slate-900 shadow-xl", className)} aria-hidden>
      <div className="flex items-end justify-between border-b-2 border-slate-900 pb-1">
        <p className="font-serif text-base font-black leading-none">{title}</p>
        <p className="text-[8px] font-semibold text-slate-700">इंदौर · 12 पेज</p>
      </div>
      <p className="mt-2 font-serif text-[13px] font-extrabold leading-tight">{headline}</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <img src={art(seed, 320)} alt="" width={320} height={180} loading={eager ? "eager" : "lazy"} className="col-span-2 aspect-video w-full rounded-sm object-cover" />
        <div className="space-y-1"><Bar w="100%" className="bg-slate-300 dark:bg-slate-300" /><Bar w="90%" className="bg-slate-300 dark:bg-slate-300" /><Bar w="95%" className="bg-slate-300 dark:bg-slate-300" /><Bar w="70%" className="bg-slate-300 dark:bg-slate-300" /></div>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2 border-t border-slate-300 pt-2">
        {[0, 1, 2].map((c) => <div key={c} className="space-y-1">{["100%", "92%", "97%", "85%", "100%", "60%"].map((w, i) => <Bar key={i} w={w} className="h-1 bg-slate-300 dark:bg-slate-300" />)}</div>)}
      </div>
      <div className="mt-2 rounded-sm border border-dashed border-slate-400 p-1 text-center text-[8px] font-bold text-slate-700">AD / विज्ञापन</div>
    </div>
  );
}

export function StatChip({ icon: Icon, label, value, tone = "brand", className, delay = 0 }: { icon: LucideIcon; label: string; value: string; tone?: "brand" | "success" | "amber" | "navy"; className?: string; delay?: number }) {
  const tones = { brand: "bg-brand text-white", success: "bg-green-700 text-white", amber: "bg-amber text-slate-900", navy: "bg-navy text-white" };
  return (
    <div className={cn("kc-bob flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 shadow-[0_18px_40px_-18px_rgb(15_23_42/0.45)]", className)} style={{ ["--d" as string]: `${delay}s` }} aria-hidden>
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", tones[tone])}><Icon className="size-4" /></span>
      <span className="leading-tight"><span className="block text-sm font-bold text-fg">{value}</span><span className="block text-[11px] text-muted">{label}</span></span>
    </div>
  );
}

function Window({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-line bg-surface shadow-[0_30px_70px_-35px_rgb(15_23_42/0.45)]", className)} aria-hidden>
      <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-3 py-2 text-[11px] font-medium text-muted">
        <span className="flex gap-1"><span className="size-2 rounded-full bg-slate-300 dark:bg-slate-600" /><span className="size-2 rounded-full bg-slate-300 dark:bg-slate-600" /><span className="size-2 rounded-full bg-slate-300 dark:bg-slate-600" /></span>
        <span className="truncate">{title}</span>
      </div>
      {children}
    </div>
  );
}

export function CmsEditorMock() {
  return (
    <Window title="Studio · ख़बरें · ड्राफ़्ट">
      <div className="grid sm:grid-cols-[1fr_150px]">
        <div className="p-4">
          <div className="flex gap-1 border-b border-line pb-2 text-muted">{[Bold, Italic, Heading2, List, Link2, ImageIcon].map((I, i) => <span key={i} className="flex size-7 items-center justify-center rounded-md bg-surface-2"><I className="size-3.5" /></span>)}</div>
          <p className="mt-3 font-serif text-lg font-bold leading-snug text-fg">राजवाड़ा पर हेरिटेज वॉक फिर शुरू, पहले दिन 900 लोग</p>
          <p className="mt-2 text-xs leading-relaxed text-fg">नगर निगम की हेरिटेज वॉक रविवार सुबह फिर शुरू हुई। गाइड ने होलकर काल की इमारतों का इतिहास बताया<span className="kc-caret ml-0.5 inline-block h-3.5 w-0.5 translate-y-0.5 bg-brand" /></p>
          <div className="mt-3 space-y-1.5"><Bar w="92%" /><Bar w="85%" /><Bar w="60%" /></div>
        </div>
        <div className="space-y-2 border-t border-line bg-surface-2/60 p-3 text-[11px] sm:border-l sm:border-t-0">
          <p className="font-semibold text-fg">स्थिति</p>
          <span className="inline-flex rounded-full bg-amber px-2 py-0.5 font-semibold text-slate-900">समीक्षा हेतु</span>
          <p className="text-muted">संवाददाता: पूजा तिवारी</p>
          <p className="text-muted">कैटेगरी: इंदौर</p>
          <span className="mt-1 flex h-7 items-center justify-center rounded-md bg-brand font-semibold text-white">प्रकाशित करें</span>
        </div>
      </div>
    </Window>
  );
}

export function BuilderMock() {
  const blocks = ["Hero", "Breaking ticker", "Top stories", "Ad slot 728×90", "Video", "E-paper"];
  return (
    <Window title="Site builder · Homepage">
      <div className="grid grid-cols-[96px_1fr] sm:grid-cols-[120px_1fr]">
        <div className="space-y-1 border-r border-line p-2">
          {blocks.map((b) => <span key={b} className="flex items-center gap-1 rounded-md border border-line bg-surface px-1.5 py-1 text-[10px] text-fg"><GripVertical className="size-3 shrink-0 text-muted" /><span className="truncate">{b}</span></span>)}
        </div>
        <div className="relative space-y-2 bg-surface-2/60 p-3">
          <div className="flex justify-end gap-1 text-muted">{[Monitor, Tablet, Smartphone].map((I, i) => <span key={i} className={cn("flex size-6 items-center justify-center rounded", i === 0 && "bg-surface text-fg shadow-sm")}><I className="size-3.5" /></span>)}</div>
          <div className="h-12 rounded-md bg-gradient-to-r from-navy to-brand-600" />
          <div className="relative rounded-md border-2 border-brand bg-surface p-2">
            <span className="absolute -top-2.5 left-2 rounded bg-brand px-1.5 text-[9px] font-bold text-white">Top stories</span>
            <div className="grid grid-cols-3 gap-1.5">{[0, 1, 2].map((i) => <div key={i}><img src={art(`builder-${i}`, 160)} alt="" width={160} height={90} loading="lazy" className="aspect-video w-full rounded object-cover" /><Bar w="90%" className="mt-1" /></div>)}</div>
          </div>
          <div className="rounded-md border border-dashed border-line bg-surface p-2 text-center text-[9px] font-semibold text-muted">AD / विज्ञापन · 728×90</div>
          <MousePointer2 className="kc-bob absolute bottom-6 right-8 size-5 fill-fg text-surface" />
        </div>
      </div>
    </Window>
  );
}

export function EpaperEditorMock() {
  return (
    <Window title="E-paper editor · पेज 1 · ब्रॉडशीट">
      <div className="grid grid-cols-[1fr] sm:grid-cols-[1fr_130px]">
        <div className="kc-dots-bg flex justify-center bg-surface-2/60 p-4">
          <div className="relative w-full max-w-[260px]">
            <EpaperPageMock seed="editor-page" headline="नर्मदा जल परियोजना को हरी झंडी" className="rounded-sm" />
            <div className="pointer-events-none absolute left-[8%] right-[8%] top-[17%] h-[13%] border-2 border-brand">
              {["-left-1 -top-1", "-right-1 -top-1", "-left-1 -bottom-1", "-right-1 -bottom-1"].map((p) => <span key={p} className={cn("absolute size-2 border border-brand bg-white", p)} />)}
            </div>
          </div>
        </div>
        <div className="hidden space-y-2 border-l border-line p-3 text-[11px] sm:block">
          <p className="flex items-center gap-1 font-semibold text-fg"><Type className="size-3.5" />Text frame</p>
          <span className="block truncate rounded border border-line px-1.5 py-1 text-fg">Noto Serif Devanagari</span>
          <div className="flex gap-1"><span className="flex-1 rounded border border-line px-1.5 py-1 text-fg">28 pt</span><span className="flex-1 rounded border border-line px-1.5 py-1 text-fg">4 col</span></div>
          <p className="pt-1 font-semibold text-fg">Layers</p>
          {["Headline", "Photo", "Story", "Ad · ear panel"].map((l, i) => <span key={l} className={cn("block rounded px-1.5 py-0.5", i === 0 ? "bg-brand text-white" : "text-muted")}>{l}</span>)}
        </div>
      </div>
    </Window>
  );
}

export function AdsCalendarMock() {
  const bookings = [
    { row: 0, from: 1, span: 4, label: "Malwa Motors", color: "bg-brand text-white" },
    { row: 1, from: 3, span: 3, label: "Shree Jewellers", color: "bg-amber text-slate-900" },
    { row: 2, from: 0, span: 2, label: "City Hospital", color: "bg-navy text-white" },
    { row: 2, from: 4, span: 3, label: "Diwali Sale", color: "bg-green-700 text-white" },
  ];
  return (
    <Window title="Ads · Booking calendar · Dec 2026">
      <div className="p-3">
        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-muted">{["सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "रवि"].map((d) => <span key={d}>{d}</span>)}</div>
        <div className="mt-1 grid grid-cols-7 gap-1 text-[10px] text-fg">{Array.from({ length: 7 }, (_, i) => <span key={i} className={cn("rounded border border-line py-1 text-center", i === 3 && "border-brand font-bold text-brand")}>{7 + i}</span>)}</div>
        <div className="mt-2 grid grid-cols-7 grid-rows-3 gap-1">
          {bookings.map((b) => (
            <span key={b.label} className={cn("kc-pop truncate rounded px-1.5 py-1 text-[10px] font-semibold", b.color)} style={{ gridRow: b.row + 1, gridColumn: `${b.from + 1} / span ${b.span}` }}>{b.label}</span>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted"><span className="flex items-center gap-1"><CalendarDays className="size-3" />Front strip · Indore</span><span>Ear panel · Bhopal</span><span className="font-semibold text-fg">AD / विज्ञापन</span></div>
      </div>
    </Window>
  );
}

/** Line + bar chart; draws itself when its Reveal parent enters. */
export function AnalyticsMock({ dark }: { dark?: boolean }) {
  const pts = [18, 26, 22, 34, 30, 44, 41, 52, 49, 63, 60, 74];
  const d = pts.map((v, i) => `${i ? "L" : "M"}${10 + i * 25},${110 - v}`).join(" ");
  return (
    <div className={cn("rounded-xl border p-4", dark ? "border-white/10 bg-white/5" : "border-line bg-surface")} aria-hidden>
      <div className="flex items-baseline justify-between gap-2">
        <p className={cn("text-xs font-semibold", dark ? "text-slate-300" : "text-muted")}>Page views · 12 weeks</p>
        <p className={cn("flex items-center gap-1 text-xs font-bold", dark ? "text-green-300" : "text-success")}><TrendingUp className="size-3.5" />+42%</p>
      </div>
      <svg viewBox="0 0 300 120" className="mt-2 h-auto w-full">
        {pts.map((v, i) => <rect key={i} className="kc-bar" style={{ ["--i" as string]: i }} x={4 + i * 25} y={110 - v * 0.6} width="12" height={v * 0.6} rx="2" fill={dark ? "rgb(255 255 255 / 0.12)" : "var(--kc-line)"} />)}
        <path d={d} pathLength={1} className="kc-draw" fill="none" stroke="#e11d48" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="0" x2="300" y1="110.5" y2="110.5" stroke={dark ? "rgb(255 255 255 / 0.2)" : "var(--kc-line)"} />
      </svg>
    </div>
  );
}

export function PluginSandboxMock() {
  const plugins: [string, string, boolean][] = [["Cricket live score", "क्रिकेट", true], ["Mandi bhav", "मंडी भाव", true], ["Reader poll", "पोल", false]];
  return (
    <Window title="Plugins · sandbox">
      <div className="grid gap-3 p-3 sm:grid-cols-2">
        <div className="space-y-2">
          {plugins.map(([n, h, on]) => (
            <div key={n} className="flex items-center gap-2 rounded-lg border border-line p-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-surface-2 text-brand"><Puzzle className="size-3.5" /></span>
              <span className="min-w-0 flex-1 text-[11px] leading-tight"><span className="block truncate font-semibold text-fg">{n}</span><span className="text-muted">{h}</span></span>
              <span className={cn("relative h-4 w-7 shrink-0 rounded-full", on ? "bg-green-700" : "bg-slate-300 dark:bg-slate-600")}><span className={cn("absolute top-0.5 size-3 rounded-full bg-white transition-transform", on ? "translate-x-3.5" : "translate-x-0.5")} /></span>
            </div>
          ))}
        </div>
        <div className="rounded-lg bg-navy-900 p-3 font-mono text-[10px] leading-relaxed text-slate-200">
          <p><span className="text-rose-300">&lt;iframe</span></p>
          <p className="pl-3">sandbox=<span className="text-amber">&quot;allow-scripts&quot;</span></p>
          <p className="pl-3">src=<span className="text-amber">&quot;plugins.khabarcloud…&quot;</span></p>
          <p><span className="text-rose-300">/&gt;</span></p>
          <p className="mt-2 text-green-300">✓ no cookies · no parent DOM</p>
        </div>
      </div>
    </Window>
  );
}

export function SecurityMock() {
  const items: [LucideIcon, string][] = [[KeyRound, "2FA for owners"], [Database, "Tenant isolation"], [Puzzle, "Sandboxed plugins"], [FileLock2, "Encrypted backups"], [ScrollText, "Audit log"], [ShieldCheck, "DPDP Act 2023"]];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-hidden>
      {items.map(([I, t], i) => (
        <div key={t} className="kc-pop flex flex-col items-center gap-2 rounded-xl border border-line bg-surface p-3 text-center shadow-sm" style={{ ["--i" as string]: i }}>
          <span className="relative flex size-10 items-center justify-center rounded-full bg-navy text-white"><I className="size-4.5" /><span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-green-700 text-white ring-2 ring-surface"><Check className="size-2.5" /></span></span>
          <span className="text-[11px] font-semibold leading-tight text-fg">{t}</span>
        </div>
      ))}
    </div>
  );
}

export function LiveMock() {
  return (
    <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]" aria-hidden>
      <div className="relative overflow-hidden rounded-xl border border-line bg-navy-900">
        <img src={art("live-tv-studio", 480)} alt="" width={480} height={270} loading="lazy" className="aspect-video w-full object-cover opacity-80" />
        <span className="absolute left-2 top-2 flex items-center gap-1 rounded bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white"><Radio className="kc-live-dot size-3" />LIVE</span>
        <p className="absolute inset-x-0 bottom-0 bg-slate-950/80 px-2 py-1.5 text-[11px] font-semibold text-white">सूर्योदय टीवी · शाम 7 बजे बुलेटिन</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2.5"><CloudSun className="size-6 text-amber" /><span className="text-[11px] leading-tight"><span className="block text-base font-bold text-fg">24°C</span><span className="text-muted">इंदौर · धूप</span></span></div>
        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface p-2.5"><Wind className="size-6 text-success" /><span className="text-[11px] leading-tight"><span className="block text-base font-bold text-fg">AQI 68</span><span className="text-muted">संतोषजनक</span></span></div>
        <div className="col-span-2 rounded-xl border border-line bg-surface p-2.5 text-[11px] sm:col-span-1"><p className="font-semibold text-fg">मंडी भाव · इंदौर</p><p className="flex justify-between text-muted"><span>सोयाबीन</span><span className="font-semibold text-fg">₹4,850</span></p><p className="flex justify-between text-muted"><span>गेहूँ</span><span className="font-semibold text-fg">₹2,610</span></p></div>
      </div>
    </div>
  );
}

export function SeoMock() {
  return (
    <div className="space-y-3" aria-hidden>
      <div className="rounded-xl border border-line bg-surface p-3 shadow-sm">
        <p className="text-[11px] text-muted">suryodaytimes.in › indore › metro</p>
        <p className="mt-0.5 text-sm font-semibold text-[#1a0dab] dark:text-sky-300">इंदौर मेट्रो का ट्रायल रन सफल, मार्च से यात्री सेवा</p>
        <p className="text-[11px] text-muted">रेडिसन चौराहे से गांधी नगर के बीच मेट्रो का ट्रायल रन सोमवार सुबह पूरा हुआ…</p>
      </div>
      <AnalyticsMock />
    </div>
  );
}
