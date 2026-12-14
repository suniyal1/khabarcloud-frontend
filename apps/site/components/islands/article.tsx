"use client";

import * as React from "react";
import Link from "next/link";
import { Link2, Share2, Download, Bookmark, BookmarkCheck, Play, ChevronLeft, ChevronRight, X, Pin, ArrowUp, Check } from "lucide-react";
import { shareUrl, networks, withUtm } from "@/lib/share";
import { useReader, updateReader } from "@/lib/reader";

type Locale = "hi" | "en";
const pick = (l: Locale) => (hi: string, en: string) => (l === "hi" ? hi : en);
const btn = "inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium";

// ---------------- Share bar (PDF §15) ----------------

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Instagram has no web share URL: draw a 1080×1920 story card on a canvas and download it as PNG. */
async function storyCard(o: { title: string; kicker: string; site: string; url: string; image: string; color: string }) {
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1920;
  const g = c.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily;
  g.fillStyle = "#0F172A"; g.fillRect(0, 0, 1080, 1920);
  try {
    const im = new Image();
    im.src = o.image;
    await im.decode();
    g.drawImage(im, 0, 0, 1080, Math.min(1000, 1080 * ((im.naturalHeight || 9) / (im.naturalWidth || 16))));
  } catch { /* image failed: keep the plain background */ }
  const grad = g.createLinearGradient(0, 500, 0, 1000);
  grad.addColorStop(0, "rgba(15,23,42,0)"); grad.addColorStop(1, "rgba(15,23,42,1)");
  g.fillStyle = grad; g.fillRect(0, 500, 1080, 500);
  g.fillStyle = o.color; g.fillRect(80, 1000, 16, 90);
  g.fillStyle = o.color; g.font = `700 44px ${font}`; g.fillText(o.kicker, 120, 1060);
  g.fillStyle = "#FFFFFF"; g.font = `700 74px ${font}`;
  wrap(g, o.title, 920).slice(0, 7).forEach((l, i) => g.fillText(l, 80, 1200 + i * 104));
  g.fillStyle = o.color; g.fillRect(0, 1780, 1080, 140);
  g.fillStyle = "#FFFFFF"; g.font = `700 52px ${font}`; g.fillText(o.site, 80, 1862);
  g.font = `400 30px ${font}`; g.textAlign = "right"; g.fillText(o.url.replace(/^https?:\/\//, "").slice(0, 40), 1000, 1860);
  return new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
}

export function ShareBar({ url, title, locale, kicker, site, image, color }: { url: string; title: string; locale: Locale; kicker: string; site: string; image: string; color: string }) {
  const L = pick(locale);
  const [msg, setMsg] = React.useState("");
  const [canShare, setCanShare] = React.useState(false);
  // Browser-only storage is read after hydration so server and client HTML match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => { setCanShare(typeof navigator.share === "function"); }, []);
  const flash = (m: string) => { setMsg(m); window.setTimeout(() => setMsg(""), 3000); };

  async function copy() {
    try { await navigator.clipboard.writeText(withUtm(url, "copy")); flash(L("लिंक कॉपी हो गया", "Link copied")); }
    catch { flash(L("कॉपी नहीं हो सका — लिंक ख़ुद चुनें", "Could not copy — select the link manually")); }
  }
  async function native() {
    try { await navigator.share({ title, text: title, url: withUtm(url, "native") }); } catch { /* reader closed the sheet */ }
  }
  async function instagram() {
    flash(L("स्टोरी कार्ड बन रहा है…", "Creating story card…"));
    const blob = await storyCard({ title, kicker, site, url, image, color });
    if (!blob) { flash(L("कार्ड नहीं बन सका", "Could not create the card")); return; }
    const file = new File([blob], "story-card.png", { type: "image/png" });
    // PDF §15: phones get the share sheet (which includes Instagram); desktops download the card.
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title }); flash(""); return; } catch { /* fall back to download */ }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "story-card-1080x1920.png";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    flash(L("1080×1920 स्टोरी कार्ड डाउनलोड हुआ — Instagram स्टोरी में जोड़ें", "1080×1920 story card downloaded — add it to your Instagram story"));
  }

  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{L("शेयर करें", "Share")}</p>
      <ul className="flex flex-wrap gap-2">
        {networks.map((n) => (
          <li key={n.id}>
            <a href={shareUrl(n.id, url, title)} target="_blank" rel="noopener noreferrer" className={btn} style={{ background: n.bg, color: n.fg }} aria-label={`${L("शेयर करें", "Share on")} ${n.label}`}>{n.label}</a>
          </li>
        ))}
        <li><button type="button" onClick={copy} className={`${btn} border border-line bg-surface hover:bg-surface-2`}><Link2 className="size-4" aria-hidden />{L("लिंक कॉपी", "Copy link")}</button></li>
        {canShare && <li><button type="button" onClick={native} className={`${btn} border border-line bg-surface hover:bg-surface-2`}><Share2 className="size-4" aria-hidden />{L("और विकल्प", "More…")}</button></li>}
        <li><button type="button" onClick={instagram} className={`${btn} text-white`} style={{ background: "linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)" }}><Download className="size-4" aria-hidden />{L("इंस्टा स्टोरी कार्ड", "Instagram story card")}</button></li>
      </ul>
      <p role="status" aria-live="polite" className="mt-1 min-h-5 text-xs text-muted">{msg}</p>
    </div>
  );
}

// ---------------- Bookmark ----------------

export function BookmarkButton({ tenant, articleId, locale }: { tenant: string; articleId: string; locale: Locale }) {
  const L = pick(locale);
  const reader = useReader(tenant);
  const saved = !!reader?.bookmarks.includes(articleId);
  if (reader === null) {
    return <Link href="/login" className={`${btn} border border-line hover:bg-surface-2`}><Bookmark className="size-4" aria-hidden />{L("सहेजने के लिए साइन इन करें", "Sign in to save")}</Link>;
  }
  return (
    <button type="button" disabled={reader === undefined} aria-pressed={saved}
      onClick={() => updateReader(tenant, (r) => ({ ...r, bookmarks: saved ? r.bookmarks.filter((b) => b !== articleId) : [articleId, ...r.bookmarks] }))}
      className={`${btn} border ${saved ? "border-[var(--kc-primary)] text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" : "border-line"} hover:bg-surface-2`}>
      {saved ? <BookmarkCheck className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}{saved ? L("सहेजी गई", "Saved") : L("सहेजें", "Save")}
    </button>
  );
}

// ---------------- Comments ----------------

interface LocalComment { id: string; name: string; text: string; at: string }

export function CommentForm({ articleId, locale }: { articleId: string; locale: Locale }) {
  const L = pick(locale);
  const key = `kc-comments-${articleId}`;
  const [mine, setMine] = React.useState<LocalComment[]>([]);
  const [name, setName] = React.useState("");
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState("");
  // Browser-only storage is read after hydration so server and client HTML match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => { try { setMine(JSON.parse(localStorage.getItem(key) ?? "[]") as LocalComment[]); } catch { setMine([]); } }, [key]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError(L("अपना नाम लिखें (कम से कम 2 अक्षर)।", "Enter your name (at least 2 characters)."));
    if (text.trim().length < 5) return setError(L("टिप्पणी कम से कम 5 अक्षर की हो।", "Comments need at least 5 characters."));
    if (text.length > 1000) return setError(L("टिप्पणी 1000 अक्षरों से छोटी रखें।", "Keep comments under 1,000 characters."));
    setError("");
    const next = [...mine, { id: `local-${mine.length}-${name.length}-${text.length}`, name: name.trim(), text: text.trim(), at: new Date().toISOString() }];
    setMine(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage blocked */ }
    setText("");
  }

  return (
    <div>
      {mine.length > 0 && (
        <ul className="mb-4 space-y-3">
          {mine.map((c) => (
            <li key={c.id} className="rounded-md border border-dashed border-amber-400 bg-amber-50/60 p-3 text-sm">
              <p className="flex flex-wrap items-center gap-2 font-semibold">{c.name}<span className="rounded bg-amber-200 px-1.5 text-[11px] font-semibold text-amber-900">{L("मॉडरेशन की प्रतीक्षा में", "Awaiting moderation")}</span></p>
              <p className="mt-1 whitespace-pre-line">{c.text}</p>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={submit} noValidate className="space-y-3 rounded-[var(--kc-radius)] border border-line bg-surface p-4">
        <p className="font-semibold">{L("अपनी टिप्पणी लिखें", "Write a comment")}</p>
        <div>
          <label htmlFor="c-name" className="mb-1 block text-sm font-medium">{L("नाम", "Name")}</label>
          <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={60} className="h-11 w-full rounded-md border border-line bg-surface px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="c-text" className="mb-1 block text-sm font-medium">{L("टिप्पणी", "Comment")}</label>
          <textarea id="c-text" value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm" />
        </div>
        {error && <p role="alert" className="text-xs text-danger">{error}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="inline-flex min-h-11 items-center rounded-md bg-[var(--kc-primary)] px-4 text-sm font-semibold text-white">{L("भेजें", "Post")}</button>
          <span className="text-xs text-muted">{L("टिप्पणियाँ संपादक की स्वीकृति के बाद दिखेंगी। (स्थानीय सिमुलेशन)", "Comments appear after an editor approves them. (Simulated locally)")}</span>
        </div>
      </form>
    </div>
  );
}

// ---------------- Video facade ----------------

/** Poster + play button; the iframe only loads after a tap (keeps article JS and network small). */
export function VideoFacade({ url, poster, title, locale }: { url: string; poster: string; title: string; locale: Locale }) {
  const [on, setOn] = React.useState(false);
  const isEmbed = /youtube\.com\/embed|player\.vimeo\.com/.test(url);
  if (on && isEmbed) {
    return <iframe src={`${url}${url.includes("?") ? "&" : "?"}autoplay=1`} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" className="aspect-video w-full rounded-[var(--kc-radius)] bg-black" />;
  }
  if (on) return <video src={url} poster={poster} controls autoPlay className="aspect-video w-full rounded-[var(--kc-radius)] bg-black" />;
  return (
    <button type="button" onClick={() => setOn(true)} className="group relative block w-full overflow-hidden rounded-[var(--kc-radius)] bg-black" aria-label={`${locale === "hi" ? "वीडियो चलाएँ" : "Play video"}: ${title}`}>
      <img src={poster} alt="" width={1200} height={675} className="aspect-video w-full object-cover opacity-85 group-hover:opacity-100" />
      <span className="absolute inset-0 flex items-center justify-center"><span className="flex size-16 items-center justify-center rounded-full bg-[var(--kc-primary)] shadow-lg"><Play className="size-7 fill-white text-white" aria-hidden /></span></span>
      <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">{locale === "hi" ? "डेमो वीडियो लिंक" : "Demo video link"}</span>
    </button>
  );
}

// ---------------- Gallery lightbox ----------------

export function Gallery({ items, locale }: { items: { src: string; full: string; caption: string }[]; locale: Locale }) {
  const L = pick(locale);
  const ref = React.useRef<HTMLDialogElement>(null);
  const [i, setI] = React.useState(0);
  const open = (n: number) => { setI(n); ref.current?.showModal(); };
  const go = (d: number) => setI((x) => (x + d + items.length) % items.length);
  const cur = items[i];
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {items.map((it, n) => (
          <li key={it.src}>
            <button type="button" onClick={() => open(n)} className="group block w-full overflow-hidden rounded-md" aria-label={`${L("फ़ोटो खोलें", "Open photo")} ${n + 1}: ${it.caption}`}>
              <img src={it.src} alt={it.caption} loading="lazy" width={480} height={270} className="aspect-video w-full object-cover transition-transform group-hover:scale-105" />
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={ref} aria-label={L("फ़ोटो गैलरी", "Photo gallery")} onKeyDown={(e) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); }}
        className="m-auto w-[min(1100px,96vw)] max-w-none bg-transparent p-0 backdrop:bg-black/90">
        {cur && (
          <figure className="relative">
            <img src={cur.full} alt={cur.caption} width={1200} height={675} className="aspect-video w-full rounded-md object-contain" />
            <figcaption className="mt-2 flex items-center justify-between gap-3 text-sm text-white"><span>{cur.caption}</span><span className="tabular-nums text-white/70">{i + 1} / {items.length}</span></figcaption>
            <button type="button" onClick={() => go(-1)} aria-label={L("पिछली फ़ोटो", "Previous photo")} className="absolute left-2 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white"><ChevronLeft className="size-6" aria-hidden /></button>
            <button type="button" onClick={() => go(1)} aria-label={L("अगली फ़ोटो", "Next photo")} className="absolute right-2 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white"><ChevronRight className="size-6" aria-hidden /></button>
            <button type="button" onClick={() => ref.current?.close()} aria-label={L("बंद करें", "Close")} className="absolute right-2 top-2 inline-flex size-11 items-center justify-center rounded-full bg-black/60 text-white"><X className="size-5" aria-hidden /></button>
          </figure>
        )}
      </dialog>
    </>
  );
}

// ---------------- Live blog ----------------

const simulatedUpdates: Record<Locale, string[]> = {
  hi: ["मौसम विभाग ने अगले 24 घंटे के लिए येलो अलर्ट जारी किया।", "स्कूलों का समय सुबह 10 बजे से करने का आदेश, कलेक्टर ने जारी किया।", "रैन बसेरों में अलाव और कंबल की व्यवस्था बढ़ाई गई।"],
  en: ["Civic body adds 12 more mist sprinklers along Nagar Road.", "PMPML to run extra buses on Hinjewadi routes this evening.", "IMD: light winds by Saturday should bring AQI below 150."],
};

/** Live-blog timeline with a pinned post. New updates are simulated on a timer and announced with a "new updates" pill. */
export function LiveTimeline({ updates, locale }: { updates: { at: string; text: string; pinned?: boolean }[]; locale: Locale }) {
  const L = pick(locale);
  const [shown, setShown] = React.useState(updates);
  const [queue, setQueue] = React.useState<{ at: string; text: string }[]>([]);
  const fmt = (iso: string) => new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));
  React.useEffect(() => {
    let n = 0;
    const id = window.setInterval(() => {
      const text = simulatedUpdates[locale][n++];
      if (!text) return window.clearInterval(id);
      setQueue((q) => [{ at: new Date(Date.parse("2026-12-10T05:30:00.000Z") + n * 60_000).toISOString(), text }, ...q]);
    }, 20_000);
    return () => window.clearInterval(id);
  }, [locale]);
  const pinned = shown.filter((u) => u.pinned);
  const rest = shown.filter((u) => !u.pinned);
  return (
    <section aria-label={L("लाइव अपडेट", "Live updates")} className="relative">
      <p className="mb-3 flex items-center gap-2 text-sm font-bold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]"><span className="kc-live-dot size-2.5 rounded-full bg-[var(--kc-primary)]" aria-hidden />{L("लाइव", "LIVE")} · {shown.length} {L("अपडेट", "updates")}</p>
      {queue.length > 0 && (
        <button type="button" onClick={() => { setShown((s) => [...queue, ...s]); setQueue([]); }}
          className="sticky top-14 z-10 mx-auto mb-3 flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--kc-primary)] px-4 text-sm font-semibold text-white shadow-lg">
          <ArrowUp className="size-4" aria-hidden />{queue.length} {L("नए अपडेट", queue.length === 1 ? "new update" : "new updates")}
        </button>
      )}
      <span className="sr-only" role="status">{queue.length ? `${queue.length} ${L("नए अपडेट उपलब्ध", "new updates available")}` : ""}</span>
      {pinned.map((u) => (
        <article key={u.at + u.text} className="mb-4 rounded-[var(--kc-radius)] border-2 border-[var(--kc-primary)] bg-[var(--kc-primary)]/5 p-4">
          <p className="mb-1 flex items-center gap-1 text-xs font-bold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]"><Pin className="size-3.5" aria-hidden />{L("पिन किया गया", "Pinned")} · <time dateTime={u.at}>{fmt(u.at)}</time></p>
          <p className="font-semibold">{u.text}</p>
        </article>
      ))}
      <ol className="relative border-l-2 border-line pl-5">
        {rest.map((u) => (
          <li key={u.at + u.text} className="relative mb-5">
            <span className="absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-surface bg-[var(--kc-primary)]" aria-hidden />
            <time dateTime={u.at} className="text-xs font-bold text-muted">{fmt(u.at)}</time>
            <p className="mt-0.5">{u.text}</p>
          </li>
        ))}
      </ol>
      <p className="text-[11px] text-muted"><Check className="mr-1 inline size-3" aria-hidden />{L("नए अपडेट हर 20 सेकंड में सिम्युलेट किए जाते हैं (डेमो)।", "New updates are simulated every 20 seconds (demo).")}</p>
    </section>
  );
}
