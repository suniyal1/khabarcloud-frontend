"use client";

import { planAtLeast, type PlanCode } from "@khabarcloud/config";
import { cn } from "@khabarcloud/ui";
import { art } from "@/lib/i18n";

/** Mandatory ad label (CONVENTIONS: every ad carries "AD / विज्ञापन"). */
export function AdLabel({ className }: { className?: string }) {
  return <span className={cn("inline-block rounded-sm bg-navy px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white", className)}>AD / विज्ञापन</span>;
}

export function CreativePreview({ seed, alt, size, className }: { seed: string; alt: string; size: string; className?: string }) {
  return (
    <figure className={cn("relative overflow-hidden rounded-md border border-line bg-surface-2", className)}>
      <img src={art(seed, 640)} alt={alt || "Ad creative"} width={640} height={200} loading="lazy" className="aspect-[16/5] w-full object-cover" />
      <AdLabel className="absolute left-2 top-2" />
      <figcaption className="sr-only">{size}</figcaption>
    </figure>
  );
}

// Free plan: 2 web slots (leaderboard + 300×250), no in-article ads; e-paper booking from Pro (PDF §14, §16.2).
const FREE_WEB = ["leaderboard", "mrec"];

export function slotAllowed(plan: PlanCode, code: string, channel: "web" | "epaper"): { ok: boolean; en?: string; hi?: string } {
  if (channel === "epaper" && !planAtLeast(plan, "pro")) return { ok: false, en: "E-paper ad booking needs Pro", hi: "ई-पेपर बुकिंग के लिए प्रो प्लान चाहिए" };
  if (plan === "free" && code === "in-article") return { ok: false, en: "No in-article ads on Free", hi: "फ़्री प्लान में लेख के भीतर विज्ञापन नहीं" };
  if (plan === "free" && channel === "web" && !FREE_WEB.includes(code)) return { ok: false, en: "Free plan: 2 slots only", hi: "फ़्री प्लान: केवल 2 स्लॉट" };
  return { ok: true };
}
