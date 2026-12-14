"use client";

import * as React from "react";
import Link from "next/link";
import { Check, TrendingUp } from "lucide-react";
import { Card, Progress, cn } from "@khabarcloud/ui";
import { ThemeLangToggles } from "@/components/shell";
import { useL } from "@/lib/i18n";
import { Logo } from "./chrome";
import { BrowserFrame, EpaperPageMock, NewsHomeMock, StatChip } from "./mocks";
import "./marketing.css";

/** Split layout shared by login, sign-up and the other account pages: animated brand panel (lg+) beside the form. */
export function AuthShell({ title, description, children, footer, wide }: { title: React.ReactNode; description?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const L = useL();
  return (
    <div className={cn("relative isolate flex min-h-dvh overflow-x-clip bg-bg", !wide && "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]")}>
      {!wide && <BrandPanel />}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="kc-grid-bg absolute inset-0 opacity-60" />
          <div className="kc-blob kc-blob-a -right-32 -top-32 size-[420px] bg-[radial-gradient(closest-side,rgb(225_29_72/0.14),transparent)]" />
        </div>
        <header className="flex h-16 items-center justify-between px-4 sm:px-6">
          <span className={cn(!wide && "lg:invisible")}><Logo /></span>
          <div className="flex items-center gap-1"><ThemeLangToggles /></div>
        </header>
        <main id="main" className="flex flex-1 items-start justify-center px-4 pb-12 pt-4 sm:items-center">
          <div className={cn("kc-rise w-full", wide ? "max-w-3xl" : "max-w-md")}>
            <Card className="rounded-2xl p-5 shadow-[0_30px_80px_-40px_rgb(15_23_42/0.45)] sm:p-8">
              <h1 className="text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">{title}</h1>
              {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
              <div className="mt-6">{children}</div>
            </Card>
            {footer && <div className="mt-4 text-center text-sm text-muted">{footer}</div>}
            <p className="mt-6 text-center text-xs text-muted">
              <Link href="/terms" className="underline hover:text-fg">{L("Terms", "नियम")}</Link> · <Link href="/privacy" className="underline hover:text-fg">{L("Privacy", "गोपनीयता")}</Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

function BrandPanel() {
  const L = useL();
  return (
    <aside aria-label={L("Why KhabarCloud", "KhabarCloud क्यों")} className="relative hidden overflow-hidden bg-navy-900 text-white lg:flex lg:flex-col">
      <div aria-hidden className="kc-grid-bg absolute inset-0 opacity-40 [--kc-line:rgb(255_255_255/0.1)]" />
      <div aria-hidden className="kc-blob kc-blob-a -left-24 -top-24 size-[460px] bg-[radial-gradient(closest-side,rgb(225_29_72/0.45),transparent)]" />
      <div aria-hidden className="kc-blob kc-blob-b -bottom-32 -right-24 size-[420px] bg-[radial-gradient(closest-side,rgb(245_158_11/0.3),transparent)]" />
      <div className="relative flex h-16 items-center px-8"><Logo onDark /></div>
      <div className="relative flex flex-1 flex-col justify-center px-8 xl:px-14">
        <p className="kc-rise text-xs font-bold uppercase tracking-[0.18em] text-rose-300">{L("Website · E-paper · Ads", "वेबसाइट · ई-पेपर · विज्ञापन")}</p>
        <p className="kc-rise mt-3 max-w-md text-3xl font-extrabold leading-tight tracking-tight xl:text-4xl" style={{ ["--d" as string]: "80ms" }}>{L("Your newsroom, e-paper and ads — one login.", "आपका न्यूज़रूम, ई-पेपर और विज्ञापन — एक लॉग-इन।")}</p>
        <div aria-hidden className="relative mt-10 h-[350px] max-w-md">
          <div className="kc-zoom-in absolute left-0 top-0 w-[78%]" style={{ ["--d" as string]: "200ms" }}>
            <BrowserFrame url="suryodaytimes.khabarcloud.site" className="border-white/10"><NewsHomeMock name="सूर्योदय टाइम्स" seed="auth-sury" eager /></BrowserFrame>
          </div>
          <div className="absolute -bottom-6 right-0 w-[38%]"><div className="kc-enter" style={{ ["--d" as string]: "450ms" }}><EpaperPageMock className="kc-sway" seed="auth-ep" eager /></div></div>
          <div className="absolute -top-5 right-2"><div className="kc-enter" style={{ ["--d" as string]: "600ms" }}><StatChip icon={TrendingUp} value="+42%" label="readers · पाठक" tone="success" /></div></div>
        </div>
        <figure className="kc-rise mt-6 max-w-md border-l-2 border-rose-300 pl-4" style={{ ["--d" as string]: "500ms" }}>
          <blockquote className="font-serif text-lg leading-relaxed text-slate-100">“{L("The e-paper goes live before 6 am now — from the same dashboard as the website.", "अब ई-पेपर सुबह 6 बजे से पहले लाइव होता है — वेबसाइट वाले उसी डैशबोर्ड से।")}”</blockquote>
          <figcaption className="mt-2 text-sm text-slate-300">Ramesh Agrawal · {L("Suryoday Times, Indore", "सूर्योदय टाइम्स, इंदौर")}</figcaption>
        </figure>
      </div>
      <ul className="relative flex flex-wrap gap-x-6 gap-y-2 px-8 pb-8 text-sm text-slate-300 xl:px-14">
        {[L("14-day Pro trial", "14 दिन प्रो ट्रायल"), L("No charge during trial", "ट्रायल में कोई शुल्क नहीं"), L("Data stored in India", "डेटा भारत में")].map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="size-4 text-green-300" aria-hidden />{t}</li>)}
      </ul>
    </aside>
  );
}

/** 0–4 score: length 8+, length 12+, mixed case, digit, symbol. */
export function passwordScore(pw: string) {
  if (pw.length < 8) return 0;
  return Math.min(4, [pw.length >= 12, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length);
}

export function PasswordStrength({ password }: { password: string }) {
  const L = useL();
  if (!password) return null;
  const s = passwordScore(password);
  const labels = [L("Too short", "बहुत छोटा"), L("Weak", "कमज़ोर"), L("Fair", "ठीक-ठाक"), L("Good", "अच्छा"), L("Strong", "मज़बूत")];
  const tone = s <= 1 ? "danger" : s === 2 ? "warning" : "success";
  return (
    <div className="space-y-1" aria-live="polite">
      <Progress value={(s / 4) * 100 || 6} tone={tone} label={L("Password strength", "पासवर्ड की मज़बूती")} />
      <p className="text-xs text-muted">{L("Strength", "मज़बूती")}: <span className="font-medium text-fg">{labels[s]}</span> — {L("use 12+ characters with a number and a symbol.", "12+ अक्षर, एक अंक और एक चिह्न इस्तेमाल करें।")}</p>
    </div>
  );
}
