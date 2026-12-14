"use client";

import { useSession } from "./session";

/** Bilingual label helper for the studio UI: L("Articles", "ख़बरें"). */
export function useL() {
  const lang = useSession((s) => s.lang);
  return (en: string, hi: string) => (lang === "hi" ? hi : en);
}

export function useLang() {
  return useSession((s) => s.lang);
}

export const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
export const num = (n: number) => new Intl.NumberFormat("en-IN").format(n);
export const compact = (n: number) => new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(n);
export const dateFmt = (iso: string, withTime = false) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}), timeZone: "Asia/Kolkata" }).format(new Date(iso));
export const bytes = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.round(n / 1e3)} KB`);

/** Download a text file from the browser (CSV/JSON exports). */
export function downloadText(filename: string, text: string, mime = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const art = (seed: string, w = 640) => `/art/${encodeURIComponent(seed)}?w=${w}`;
