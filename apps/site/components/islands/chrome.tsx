"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X, UserRound, Radio, Play, Pause, Loader2 } from "lucide-react";
import { useReader } from "@/lib/reader";

type Locale = "hi" | "en";
const pick = (l: Locale) => (hi: string, en: string) => (l === "hi" ? hi : en);

/** Mobile navigation drawer. Native <dialog> gives focus trapping and Esc-to-close without a UI library. */
export function MobileMenu({ locale, categories, links }: { locale: Locale; categories: { slug: string; name: string; color: string }[]; links: { href: string; label: string }[] }) {
  const L = pick(locale);
  const ref = React.useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} aria-label={L("मेन्यू खोलें", "Open menu")} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-surface-2 lg:hidden">
        <Menu className="size-5" aria-hidden />
      </button>
      <dialog ref={ref} aria-label={L("मेन्यू", "Menu")} onClick={(e) => { if (e.target === ref.current) close(); }}
        className="m-0 h-dvh max-h-dvh w-[min(320px,88vw)] max-w-none bg-surface p-0 text-fg backdrop:bg-slate-950/50">
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <p className="font-semibold">{L("सेक्शन", "Sections")}</p>
          <button type="button" onClick={close} aria-label={L("बंद करें", "Close")} className="inline-flex size-11 items-center justify-center rounded-md hover:bg-surface-2"><X className="size-5" aria-hidden /></button>
        </div>
        <nav aria-label={L("सभी सेक्शन", "All sections")} className="px-2 py-2">
          <ul>
            <li><Link onClick={close} href="/" className="flex min-h-11 items-center rounded-md px-3 font-medium hover:bg-surface-2">{L("होम", "Home")}</Link></li>
            {categories.map((c) => (
              <li key={c.slug}><Link onClick={close} href={`/${c.slug}`} className="flex min-h-11 items-center gap-3 rounded-md px-3 hover:bg-surface-2"><span className="size-2.5 rounded-full" style={{ background: c.color }} aria-hidden />{c.name}</Link></li>
            ))}
          </ul>
          <ul className="mt-2 border-t border-line pt-2">
            {links.map((l) => <li key={l.href}><Link onClick={close} href={l.href} className="flex min-h-11 items-center rounded-md px-3 text-sm hover:bg-surface-2">{l.label}</Link></li>)}
          </ul>
        </nav>
      </dialog>
    </>
  );
}

/** Reader-level state (signed in or not) is decided in the browser so the page HTML stays cacheable (PDF §12). */
export function AccountLink({ tenant, locale, compact }: { tenant: string; locale: Locale; compact?: boolean }) {
  const L = pick(locale);
  const reader = useReader(tenant);
  const label = reader ? reader.name.split(" ")[0] : L("साइन इन", "Sign in");
  return (
    <Link href={reader ? "/account" : "/login"} className={compact ? "flex flex-col items-center gap-0.5 text-[11px]" : "inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium hover:bg-surface-2"} aria-label={reader ? L("मेरा खाता", "My account") : undefined}>
      <UserRound className="size-5" aria-hidden />
      <span className={compact ? "" : "hidden sm:inline"}>{compact ? (reader ? L("खाता", "Account") : L("साइन इन", "Sign in")) : label}</span>
    </Link>
  );
}

/** Sticky 320×50 mobile ad (PDF §14) around the live slot passed as children. Dismissal is remembered for the browser session. */
export function StickyAd({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  // Browser-only storage is read after hydration so server and client HTML match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => { setOpen(sessionStorage.getItem("kc-sticky-ad") !== "closed"); }, []);
  if (!open) return null;
  return (
    <div className="fixed inset-x-0 bottom-14 z-30 flex justify-center bg-surface/95 px-2 pb-1 pt-0.5 shadow-[0_-2px_8px_rgb(0_0_0/0.08)] lg:hidden">
      <div className="relative w-full max-w-[320px] pr-10">
        {children}
        <button type="button" aria-label="Close ad / विज्ञापन बंद करें" onClick={() => { sessionStorage.setItem("kc-sticky-ad", "closed"); setOpen(false); }}
          className="absolute right-0 top-0 inline-flex size-11 items-center justify-center text-muted hover:text-fg"><X className="size-4" aria-hidden /></button>
      </div>
    </div>
  );
}

/**
 * Radio mini-player in the tenant layout (PDF §11): it survives client-side navigation between pages.
 * hls.js is loaded only when the stream is .m3u8 and the reader presses play. The demo URL does not exist,
 * so the player falls back to a clearly labelled "demo stream" state instead of failing silently.
 */
export function RadioMiniPlayer({ url, title, locale }: { url: string; title: string; locale: Locale }) {
  const L = pick(locale);
  const audio = React.useRef<HTMLAudioElement>(null);
  const hls = React.useRef<{ destroy(): void } | null>(null);
  const [state, setState] = React.useState<"idle" | "loading" | "playing" | "demo">("idle");

  React.useEffect(() => () => hls.current?.destroy(), []);
  React.useEffect(() => {
    if (state !== "playing" || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: locale === "hi" ? "लाइव रेडियो" : "Live radio" });
  }, [state, title, locale]);

  async function toggle() {
    const el = audio.current;
    if (!el) return;
    if (state === "playing") { el.pause(); setState("idle"); return; }
    if (state === "demo") { setState("idle"); return; }
    setState("loading");
    const fail = () => setState("demo");
    el.onerror = fail;
    try {
      if (/\.m3u8(\?|$)/.test(url) && !el.canPlayType("application/vnd.apple.mpegurl")) {
        const { default: Hls } = await import("hls.js");
        if (!Hls.isSupported()) return fail();
        hls.current?.destroy();
        const h = new Hls();
        hls.current = h;
        h.on(Hls.Events.ERROR, (_e, data) => { if (data.fatal) { h.destroy(); hls.current = null; fail(); } });
        h.loadSource(url);
        h.attachMedia(el);
      } else {
        el.src = url;
      }
      await el.play();
      setState("playing");
    } catch {
      fail();
    }
  }

  return (
    <div className="flex min-w-0 items-center gap-2" role="group" aria-label={L("रेडियो प्लेयर", "Radio player")}>
      <button type="button" onClick={toggle} aria-pressed={state === "playing"} aria-label={state === "playing" ? L("रेडियो रोकें", "Pause radio") : L(`${title} सुनें`, `Listen to ${title}`)}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white hover:bg-violet-700">
        {state === "loading" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : state === "playing" ? <Pause className="size-4" aria-hidden /> : <Play className="size-4 fill-white" aria-hidden />}
      </button>
      <span className="hidden min-w-0 truncate text-xs sm:inline">
        <Radio className="mr-1 inline size-3.5 text-violet-600" aria-hidden />{title}
        <span role="status" className="ml-1 text-muted">{state === "demo" ? L("· डेमो स्ट्रीम (लाइव प्रसारण नहीं)", "· demo stream (not a live broadcast)") : state === "playing" ? L("· चल रहा है", "· playing") : ""}</span>
      </span>
      {state === "demo" && <span role="status" className="text-[11px] text-muted sm:hidden">{L("डेमो", "Demo")}</span>}
      <audio ref={audio} preload="none" />
    </div>
  );
}
