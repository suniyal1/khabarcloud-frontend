"use client";

// Tiny motion kit for the marketing + auth pages (no dependencies). CSS half lives in marketing.css.
// Everything renders visible on the server; effects are layered on after mount and switched off for reduced motion.

import * as React from "react";
import { cn } from "@khabarcloud/ui";

const REDUCE = "(prefers-reduced-motion: reduce)";
const reduced = () => typeof window !== "undefined" && window.matchMedia(REDUCE).matches;

export function useReducedMotion() {
  return React.useSyncExternalStore(
    (cb) => { const m = window.matchMedia(REDUCE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    reduced,
    () => false,
  );
}

export function useScrolled(threshold = 8) {
  return React.useSyncExternalStore(
    (cb) => { window.addEventListener("scroll", cb, { passive: true }); return () => window.removeEventListener("scroll", cb); },
    () => window.scrollY > threshold,
    () => false,
  );
}

/** Calls `onEnter` once when the element scrolls into view. */
function useOnEnter(ref: React.RefObject<Element | null>, onEnter: () => void, rootMargin = "0px 0px -8% 0px") {
  const cb = React.useRef(onEnter);
  React.useEffect(() => { cb.current = onEnter; });
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { cb.current(); return; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); cb.current(); } }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
}

type RevealVariant = "up" | "down" | "left" | "right" | "scale" | "tilt" | "fade";

/**
 * Fades/slides content in when it scrolls into view. Elements already on screen at mount (and everything without JS,
 * or with reduced motion) are never hidden. Children may use .kc-draw / .kc-bar / .kc-fan / .kc-pop to animate with it.
 */
export function Reveal({ as, variant = "up", delay = 0, className, style, children, ...rest }: { as?: React.ElementType; variant?: RevealVariant; delay?: number } & React.HTMLAttributes<HTMLElement>) {
  const Tag = as ?? "div";
  const ref = React.useRef<HTMLElement>(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced() || typeof IntersectionObserver === "undefined") return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92 && r.bottom > 0) return; // on screen already: leave it alone
    el.dataset.reveal = "hidden";
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); requestAnimationFrame(() => { el.dataset.reveal = "in"; }); }
    }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => { io.disconnect(); el.dataset.reveal = "in"; };
  }, []);
  return <Tag ref={ref} className={cn(`kc-r-${variant}`, className)} style={{ ...style, ["--kc-delay" as string]: `${delay}ms` }} {...rest}>{children}</Tag>;
}

/** Number that counts up from 0 when it enters the viewport. Server HTML holds the final value. */
export function CountUp({ value, decimals = 0, prefix = "", suffix = "", duration = 1400 }: { value: number; decimals?: number; prefix?: string; suffix?: string; duration?: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [shown, setShown] = React.useState(value);
  useOnEnter(ref, () => {
    if (reduced()) return;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setShown(value * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const fmt = new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return <span ref={ref} className="tabular-nums">{prefix}{fmt.format(shown)}{suffix}</span>;
}

/** Infinite horizontal marquee; pauses on hover/focus; wraps statically for reduced motion. */
export function Marquee({ children, speed = 38, className }: { children: React.ReactNode; speed?: number; className?: string }) {
  const still = useReducedMotion();
  return (
    <div className={cn("kc-marquee kc-marquee-mask relative overflow-hidden", className)}>
      <div className="kc-marquee-track" style={{ ["--kc-speed" as string]: `${speed}s` }}>
        <div className="flex shrink-0 items-center">{children}</div>
        {!still && <div className="flex shrink-0 items-center" aria-hidden>{children}</div>}
      </div>
    </div>
  );
}

/** Words swap vertically in place; width is the widest word so nothing shifts. Screen readers get all words once. */
export function WordRotator({ words, interval = 2400, className }: { words: string[]; interval?: number; className?: string }) {
  const [i, setI] = React.useState(0);
  const still = useReducedMotion();
  React.useEffect(() => {
    if (still || words.length < 2) return;
    const t = setInterval(() => setI((n) => (n + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [still, words.length, interval]);
  return (
    <span className={cn("relative inline-grid overflow-hidden py-[0.12em] align-bottom", className)}>
      <span className="sr-only">{words.join(" / ")}</span>
      {words.map((w, n) => {
        const prev = n === (i - 1 + words.length) % words.length;
        return (
          <span key={w} aria-hidden className="col-start-1 row-start-1 whitespace-nowrap transition-transform duration-700 kc-ease"
            style={{ transform: n === i ? "translateY(0)" : prev ? "translateY(-140%)" : "translateY(140%)", transition: n === i || prev ? undefined : "none" }}>{w}</span>
        );
      })}
    </span>
  );
}

/** Pointer-driven 3D tilt + cursor glow. Inert on touch / coarse pointers and with reduced motion. */
export function Tilt({ children, className, max = 7, ...rest }: { max?: number } & React.HTMLAttributes<HTMLDivElement>) {
  const ref = React.useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse" || reduced()) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${(0.5 - y) * max}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * max}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const leave = () => { ref.current?.style.setProperty("--rx", "0deg"); ref.current?.style.setProperty("--ry", "0deg"); };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={cn("kc-tilt relative", className)} {...rest}>
      <span className="kc-glow" aria-hidden />
      {children}
    </div>
  );
}

/** Writes scroll progress (0→1) of an element through the viewport middle into the CSS var --p. */
export function useScrollProgress(ref: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced()) { el.style.setProperty("--p", "1"); return; }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const mid = window.innerHeight * 0.6;
      el.style.setProperty("--p", String(Math.max(0, Math.min(1, (mid - r.top) / r.height))));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, [ref]);
}

/** Id of the section currently nearest the top (product page table of contents). */
export function useScrollSpy(ids: string[]) {
  const [active, setActive] = React.useState(ids[0] ?? "");
  const key = ids.join(",");
  React.useEffect(() => {
    const els = key.split(",").map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => {
      const hit = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (hit) setActive(hit.target.id);
    }, { rootMargin: "-30% 0px -60% 0px" });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [key]);
  return active;
}
