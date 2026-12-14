"use client";

import * as React from "react";
import { Megaphone } from "lucide-react";
import { recordAdEvent, type AdEvent } from "@/lib/ads";

export interface AdItem { campaignId: string; creativeId: string; weight: number; src: string; alt: string; title: string; href: string }

interface Props {
  slot: string; w: number; h: number; locale: "hi" | "en"; className?: string;
  /** Top-priority creatives for this slot; empty → house ad. */
  items: AdItem[];
  /** Index picked on the server (stable per request) so SSR and hydration render the same creative. */
  initial: number;
  house: { href: string; title: string; text: string };
}

const ROTATE_MS = 30_000;

/** Weighted random pick among the other creatives (browser only, after hydration). */
function nextIndex(items: AdItem[], cur: number) {
  const others = items.map((it, i) => ({ it, i })).filter((o) => o.i !== cur);
  let x = Math.random() * others.reduce((s, o) => s + o.it.weight, 0);
  for (const o of others) if ((x -= o.it.weight) < 0) return o.i;
  return others.at(-1)?.i ?? cur;
}

/**
 * One web ad slot (PDF §14): reserved box (no CLS), "AD / विज्ञापन" label, 30 s weighted rotation (off with reduced motion),
 * impression / IAB viewable (≥50 % for ≥1 continuous s, paused while the tab is hidden) / click events into localStorage.
 */
export function AdIsland({ slot, w, h, locale, className, items, initial, house }: Props) {
  const [idx, setIdx] = React.useState(initial);
  const box = React.useRef<HTMLDivElement>(null);
  const cur = items[idx];

  React.useEffect(() => {
    if (items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => { if (!document.hidden) setIdx((i) => nextIndex(items, i)); }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [items]);

  React.useEffect(() => {
    const el = box.current;
    if (!cur || !el || el.getClientRects().length === 0) return; // house ads and display:none slots are not logged
    const log = (type: AdEvent["type"]) => recordAdEvent(localStorage, { campaignId: cur.campaignId, creativeId: cur.creativeId, slot, type, ts: Date.now() });
    log("impression");
    if (!("IntersectionObserver" in window)) return;
    let visible = false, done = false, timer: number | undefined;
    const arm = () => {
      window.clearTimeout(timer);
      if (visible && !document.hidden && !done) timer = window.setTimeout(() => { done = true; log("viewable"); io.disconnect(); }, 1000);
    };
    const io = new IntersectionObserver(([e]) => { visible = !!e && e.isIntersecting && e.intersectionRatio >= 0.5; arm(); }, { threshold: 0.5 });
    io.observe(el);
    document.addEventListener("visibilitychange", arm);
    return () => { window.clearTimeout(timer); io.disconnect(); document.removeEventListener("visibilitychange", arm); };
  }, [cur, slot]);

  const small = h <= 90;
  return (
    <aside aria-label="AD / विज्ञापन" className={`mx-auto flex w-full flex-col items-center ${className ?? ""}`} style={{ maxWidth: w }}>
      <span className="self-start text-[10px] font-semibold uppercase tracking-wider text-muted">AD / विज्ञापन</span>
      <div ref={box} className="relative w-full overflow-hidden rounded border border-line bg-surface-2" style={{ aspectRatio: `${w} / ${h}`, maxHeight: h }}>
        {cur ? (
          <a key={cur.creativeId} href={cur.href} target="_blank" rel="sponsored noopener" onClick={() => recordAdEvent(localStorage, { campaignId: cur.campaignId, creativeId: cur.creativeId, slot, type: "click", ts: Date.now() })}
            className="absolute inset-0 block focus-visible:outline-2 focus-visible:outline-offset-2">
            <img src={cur.src} alt={cur.alt} width={w} height={h} loading="lazy" className="absolute inset-0 size-full object-cover" />
            <span className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 font-bold text-white ${small ? "py-0.5 text-xs" : "py-2 text-sm"}`}>{cur.title}</span>
          </a>
        ) : (
          <a href={house.href} rel="sponsored noopener" className="absolute inset-0 flex items-center justify-center gap-2 border border-dashed border-amber-400 bg-amber-50 px-2 text-center text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            {!small && <Megaphone className="size-5 shrink-0" aria-hidden />}
            <span><span className="block text-sm font-bold">{house.title}</span>{!small && <span className="block text-xs text-fg">{house.text}</span>}</span>
          </a>
        )}
      </div>
      {items.length > 1 && <span className="sr-only" aria-live="off">{locale === "hi" ? "विज्ञापन हर 30 सेकंड में बदलता है" : "This ad changes every 30 seconds"}</span>}
    </aside>
  );
}
