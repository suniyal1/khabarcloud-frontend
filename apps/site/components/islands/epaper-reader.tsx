"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, LayoutGrid, Volume2, VolumeX, Scissors, Download, Lock, X, ExternalLink } from "lucide-react";
import { Flipbook, usePaperSound, type FlipbookHandle, type FlipPage } from "@khabarcloud/flipbook";
import { Dialog } from "@khabarcloud/ui";
import { useReader } from "@/lib/reader";
import { shareUrl, networks, type Network } from "@/lib/share";
import { VideoFacade } from "./article";
import { SaveOffline } from "./offline";

type Locale = "hi" | "en";

export interface ReaderHotspot { id: string; headline: string; excerpt: string; href: string | null; image: string | null; videoUrl: string | null; x: number; y: number; w: number; h: number }
export interface ReaderPage { no: number; src: string; sectionId: string | null; hotspots: ReaderHotspot[] }

interface Props {
  tenant: string; locale: Locale; basePath: string; kind: "newspaper" | "magazine"; title: string; pages: ReaderPage[]; ratio: number;
  zoneId: string; zones: { id: string; name: string; kind: string }[]; sections: { id: string; name: string; color: string }[];
  paywall: boolean; plan: string; origin: string; pdfPath: string;
  editionId: string; dateLabel: string;
}

const tool = "inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-line bg-surface hover:bg-surface-2 disabled:opacity-40 aria-pressed:border-[var(--kc-primary)] aria-pressed:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]";

function ShareRow({ url, title, label, only }: { url: string; title: string; label: string; only?: Network[] }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <ul className="flex flex-wrap gap-2">
        {networks.filter((n) => !only || only.includes(n.id)).map((n) => (
          <li key={n.id}><a href={shareUrl(n.id, url, title)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium" style={{ background: n.bg, color: n.fg }}>{n.label}</a></li>
        ))}
      </ul>
    </div>
  );
}

export function EpaperReader(p: Props) {
  const L = (hi: string, en: string) => (p.locale === "hi" ? hi : en);
  const router = useRouter();
  const book = React.useRef<FlipbookHandle>(null);
  const reader = useReader(p.tenant);
  const [sound, setSound] = usePaperSound();
  const [index, setIndex] = React.useState(0);
  const [zoom, setZoom] = React.useState(1);
  const [thumbs, setThumbs] = React.useState(true);
  const [story, setStory] = React.useState<ReaderHotspot | null>(null);
  const [clip, setClip] = React.useState(false);
  const [pdf, setPdf] = React.useState(false);

  const locked = p.paywall && reader?.plan !== "subscriber";
  const isLocked = (i: number) => locked && i > 0;
  const total = p.pages.length;

  const flipPages: FlipPage[] = React.useMemo(() => p.pages.map((pg, i) => ({
    src: isLocked(i) ? `${pg.src}${pg.src.includes("?") ? "&" : "?"}locked=1` : pg.src,
    label: `${L("पृष्ठ", "Page")} ${pg.no}`,
    hotspots: isLocked(i) ? [] : pg.hotspots.map((h) => ({ id: h.id, label: h.headline, x: h.x, y: h.y, w: h.w, h: h.h })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  })), [p.pages, locked]);

  const byId = React.useMemo(() => new Map(p.pages.flatMap((pg) => pg.hotspots.map((h) => [h.id, h] as const))), [p.pages]);
  const firstPageOf = (sectionId: string) => p.pages.findIndex((pg) => pg.sectionId === sectionId);
  const curSection = p.pages[index]?.sectionId;

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,select,textarea,dialog,[role=dialog]")) return;
      if (e.key === "ArrowRight") book.current?.next();
      if (e.key === "ArrowLeft") book.current?.prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (i: number) => { book.current?.go(i); setIndex(i); };
  React.useEffect(() => { const id = requestAnimationFrame(() => window.dispatchEvent(new Event("resize"))); return () => cancelAnimationFrame(id); }, [zoom]);
  const editionUrl = `${p.origin}${p.basePath}`;

  return (
    <div className="mt-3">
      {/* Toolbar */}
      <div role="toolbar" aria-label={L("ई-पेपर टूलबार", "E-paper toolbar")} className="sticky top-12 z-30 flex flex-wrap items-center gap-2 rounded-[var(--kc-radius)] border border-line bg-surface/95 p-2 shadow-sm backdrop-blur">
        <button type="button" className={tool} onClick={() => book.current?.prev()} disabled={index === 0} aria-label={L("पिछला पृष्ठ", "Previous page")}><ChevronLeft className="size-5" aria-hidden /></button>
        <p className="min-w-16 text-center text-sm font-semibold tabular-nums" aria-live="polite">{index + 1} / {total}</p>
        <button type="button" className={tool} onClick={() => book.current?.next()} disabled={index >= total - 1} aria-label={L("अगला पृष्ठ", "Next page")}><ChevronRight className="size-5" aria-hidden /></button>
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden />
        <button type="button" className={tool} onClick={() => setZoom((z) => Math.max(1, z - 0.25))} disabled={zoom <= 1} aria-label={L("छोटा करें", "Zoom out")}><ZoomOut className="size-5" aria-hidden /></button>
        <span className="w-12 text-center text-xs tabular-nums text-muted">{Math.round(zoom * 100)}%</span>
        <button type="button" className={tool} onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))} disabled={zoom >= 2.5} aria-label={L("बड़ा करें", "Zoom in")}><ZoomIn className="size-5" aria-hidden /></button>
        <button type="button" className={tool} onClick={() => setThumbs((v) => !v)} aria-pressed={thumbs} aria-label={L("थंबनेल", "Thumbnails")}><LayoutGrid className="size-5" aria-hidden /></button>
        <button type="button" className={tool} onClick={() => setSound(!sound)} aria-pressed={sound} aria-label={sound ? L("पन्ने की आवाज़ बंद करें", "Mute page sound") : L("पन्ने की आवाज़ चालू करें", "Turn on page sound")}>{sound ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}</button>
        <button type="button" className={tool} onClick={() => setClip(true)} disabled={isLocked(index)} aria-label={L("क्लिप करके शेयर करें", "Clip & share")}><Scissors className="size-5" aria-hidden /></button>
        <button type="button" className={tool} onClick={() => setPdf(true)} aria-label={L("PDF डाउनलोड", "Download PDF")}><Download className="size-5" aria-hidden /></button>
        <SaveOffline editionId={p.editionId} tenant={p.tenant} title={p.title} date={p.dateLabel} pageUrls={flipPages.map((f) => f.src)} locale={p.locale} />
        {p.zones.length > 1 && (
          <div className="ml-auto flex items-center gap-2">
            <label htmlFor="ep-zone" className="text-xs font-medium text-muted">{L("संस्करण", "Edition")}</label>
            <select id="ep-zone" value={p.zoneId} onChange={(e) => router.push(`${p.basePath}?zone=${encodeURIComponent(e.target.value)}`)} className="h-11 max-w-44 rounded-md border border-line bg-surface px-2 text-sm">
              {p.zones.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Section navigation */}
      {p.sections.length > 0 && (
        <nav aria-label={L("सेक्शन", "Sections")} className="kc-scrollbar-none mt-2 flex gap-2 overflow-x-auto pb-1">
          {p.sections.map((s) => {
            const at = firstPageOf(s.id);
            if (at < 0) return null;
            return (
              <button key={s.id} type="button" onClick={() => go(at)} aria-current={curSection === s.id ? "true" : undefined}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 text-sm aria-[current]:font-bold aria-[current]:text-white" style={curSection === s.id ? { background: s.color, borderColor: s.color } : undefined}>
                <span className="size-2 rounded-full" style={{ background: s.color }} aria-hidden />{s.name} <span className="text-xs font-normal">{L("पृ.", "p.")}{at + 1}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Flipbook */}
      <div className="relative mt-3 overflow-auto rounded-[var(--kc-radius)] bg-slate-200 p-2 sm:p-6" style={{ maxHeight: zoom > 1 ? "85dvh" : undefined }} tabIndex={zoom > 1 ? 0 : undefined} aria-label={zoom > 1 ? "Zoomed page — scroll to pan" : undefined}>
        {reader === undefined ? (
          <div className="mx-auto aspect-[2/3] w-full max-w-md animate-pulse rounded bg-slate-300" aria-label={L("लोड हो रहा है", "Loading")} />
        ) : (
          // Zoom widens the book's container (StPageFlip re-lays out on resize), so zoomed pages stay sharp and scrollable.
          <div className="mx-auto" style={{ width: `${zoom * 100}%`, maxWidth: zoom > 1 ? undefined : 1400 }}>
            <Flipbook key={`${p.zoneId}-${locked}`} ref={book} pages={flipPages} ratio={p.ratio} hardCover={p.kind === "magazine"} sound={sound}
              onFlip={setIndex} onHotspot={(id) => setStory(byId.get(id) ?? null)} />
          </div>
        )}
        {isLocked(index) && (
          <div className="absolute inset-x-2 bottom-4 z-10 mx-auto max-w-md rounded-[var(--kc-radius)] bg-navy-900 p-4 text-center text-white shadow-xl sm:inset-x-6">
            <p className="flex items-center justify-center gap-2 font-bold"><Lock className="size-4" aria-hidden />{L("आगे के पृष्ठ सब्सक्राइबर के लिए हैं", "The remaining pages are for subscribers")}</p>
            <p className="mt-1 text-sm text-white/80">{L("पहला पृष्ठ सभी के लिए मुफ़्त है। पूरा ई-पेपर पढ़ने के लिए सदस्यता लें।", "The front page is free for everyone. Subscribe to read the full e-paper.")}</p>
            <Link href="/subscribe" className="mt-3 inline-flex min-h-11 items-center rounded-md bg-amber px-4 text-sm font-bold text-navy-900">{L("सदस्यता लें — ₹99/माह से", "Subscribe — from ₹99/month")}</Link>
          </div>
        )}
      </div>
      <p className="mt-2 text-center text-xs text-muted">{L("किसी ख़बर पर टैप करें · स्वाइप या ← → से पन्ने पलटें", "Tap a story to open it · swipe or use ← → to turn pages")}</p>

      {/* Thumbnails */}
      {thumbs && (
        <nav aria-label={L("पृष्ठ थंबनेल", "Page thumbnails")} className="kc-scrollbar-none mt-3 flex gap-2 overflow-x-auto pb-2">
          {p.pages.map((pg, i) => (
            <button key={pg.no} type="button" onClick={() => go(i)} aria-current={i === index ? "page" : undefined} aria-label={`${L("पृष्ठ", "Page")} ${pg.no}`}
              className="relative w-16 shrink-0 overflow-hidden rounded border-2 border-transparent bg-white aria-[current]:border-[var(--kc-primary)] sm:w-20">
              <img src={flipPages[i]!.src} alt="" loading="lazy" width={80} height={Math.round(80 / p.ratio)} className="w-full" style={{ aspectRatio: String(p.ratio) }} />
              <span className="absolute inset-x-0 bottom-0 bg-black/60 text-center text-[10px] text-white">{isLocked(i) ? <Lock className="mx-auto size-3" aria-hidden /> : pg.no}</span>
            </button>
          ))}
        </nav>
      )}

      <StoryDialog story={story} onClose={() => setStory(null)} origin={p.origin} locale={p.locale} />
      {clip && <ClipDialog page={p.pages[index]!} src={flipPages[index]!.src} onClose={() => setClip(false)} origin={p.origin} editionUrl={editionUrl} title={p.title} locale={p.locale} />}
      <Dialog open={pdf} onOpenChange={setPdf} title={L("PDF डाउनलोड", "Download PDF")}
        footer={<button type="button" onClick={() => setPdf(false)} className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm">{L("ठीक है", "OK")}</button>}>
        <div className="space-y-3 text-sm">
          {locked ? (
            <p className="flex items-start gap-2"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden />{L("पूरा PDF सब्सक्राइबर के लिए है।", "The full PDF is for subscribers.")} <Link href="/subscribe" className="font-semibold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] underline">{L("सदस्यता लें", "Subscribe")}</Link></p>
          ) : (
            <p>{L("असली सिस्टम में यह बटन प्रिंट-गुणवत्ता PDF डाउनलोड करता है, जिसे रेंडर वर्कर (Playwright Chromium) प्रकाशन के समय बनाता है:", "In production this button downloads the print-quality PDF that the render worker (Playwright Chromium) creates at publish time:")}</p>
          )}
          <p className="break-all rounded bg-surface-2 px-2 py-1 font-mono text-xs">media.khabarcloud.site/{p.pdfPath}</p>
          {p.plan === "free" && <p className="rounded-md bg-amber-50 px-3 py-2 text-amber-900">{L("फ़्री प्लान: PDF पर “KhabarCloud Free” वॉटरमार्क रहता है।", "Free plan: the PDF carries a “KhabarCloud Free” watermark.")}</p>}
          <p className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800"><span aria-hidden>●</span>{L("प्रोटोटाइप — कोई फ़ाइल डाउनलोड नहीं होती।", "Prototype — no file is downloaded.")}</p>
        </div>
      </Dialog>
    </div>
  );
}

function StoryDialog({ story, onClose, origin, locale }: { story: ReaderHotspot | null; onClose: () => void; origin: string; locale: Locale }) {
  const L = (hi: string, en: string) => (locale === "hi" ? hi : en);
  return (
    <Dialog open={!!story} onOpenChange={(o) => { if (!o) onClose(); }} title={story?.headline ?? ""} size="lg">
      {story && (
        <div className="space-y-4">
          {story.videoUrl ? <VideoFacade key={story.id} url={story.videoUrl} poster={story.image ?? ""} title={story.headline} locale={locale} />
            : story.image && <img src={story.image} alt="" className="aspect-video w-full rounded-md object-cover" />}
          <p>{story.excerpt}</p>
          {story.href && <Link href={story.href} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--kc-primary)] px-4 text-sm font-semibold text-white">{L("पूरी ख़बर वेबसाइट पर पढ़ें", "Read the full story online")}<ExternalLink className="size-4" aria-hidden /></Link>}
          {story.href && <ShareRow url={`${origin}${story.href}`} title={story.headline} label={L("इस ख़बर को शेयर करें", "Share this story")} />}
        </div>
      )}
    </Dialog>
  );
}

/** Clip & share (PDF §10): drag a rectangle over the page, crop it in the browser, share the linked story. */
function ClipDialog({ page, src, onClose, origin, editionUrl, title, locale }: { page: ReaderPage; src: string; onClose: () => void; origin: string; editionUrl: string; title: string; locale: Locale }) {
  const L = (hi: string, en: string) => (locale === "hi" ? hi : en);
  const box = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const start = React.useRef<{ x: number; y: number } | null>(null);
  const [rect, setRect] = React.useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [done, setDone] = React.useState(false);
  const [canExport, setCanExport] = React.useState(false);

  const pos = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  const onDown = (e: React.PointerEvent) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); start.current = pos(e); setRect(null); setDone(false); };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const q = pos(e), s = start.current;
    setRect({ x: Math.min(s.x, q.x), y: Math.min(s.y, q.y), w: Math.abs(q.x - s.x), h: Math.abs(q.y - s.y) });
  };
  const onUp = () => { start.current = null; };

  // The story the clip overlaps most gives the share link; otherwise the edition link.
  const linked = React.useMemo(() => {
    if (!rect) return null;
    let best: ReaderHotspot | null = null, area = 0;
    for (const h of page.hotspots) {
      const ov = Math.max(0, Math.min(rect.x + rect.w, h.x + h.w) - Math.max(rect.x, h.x)) * Math.max(0, Math.min(rect.y + rect.h, h.y + h.h) - Math.max(rect.y, h.y));
      if (ov > area && h.href) { area = ov; best = h; }
    }
    return best;
  }, [rect, page.hotspots]);

  async function crop() {
    if (!rect || rect.w < 0.03 || rect.h < 0.02) return;
    const im = new Image();
    im.src = src;
    try { await im.decode(); } catch { /* still try to draw */ }
    const c = canvas.current!;
    const sw = rect.w * im.naturalWidth, sh = rect.h * im.naturalHeight;
    const scale = Math.min(2, 1080 / sw);
    c.width = Math.round(sw * scale); c.height = Math.round(sh * scale);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, rect.x * im.naturalWidth, rect.y * im.naturalHeight, sw, sh, 0, 0, c.width, c.height);
    // Some browsers taint canvases that draw SVG with <foreignObject>; then the preview still shows but cannot be exported.
    try { c.toDataURL(); setCanExport(true); } catch { setCanExport(false); }
    setDone(true);
  }

  function download() {
    canvas.current?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = `epaper-clip-p${page.no}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  }

  const shareTarget = linked?.href ? `${origin}${linked.href}` : editionUrl;
  const shareTitle = linked?.headline ?? title;
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }} size="xl" title={L("क्लिप करें और शेयर करें", "Clip & share")} description={L("पेज पर उँगली या माउस से आयत खींचें।", "Drag a rectangle over the page with your finger or mouse.")}>
      <div className="grid gap-4 md:grid-cols-2">
        <div ref={box} className="relative touch-none select-none overflow-hidden rounded border border-line bg-white" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <img src={src} alt={`${L("पृष्ठ", "Page")} ${page.no}`} draggable={false} className="pointer-events-none w-full" />
          {rect && <div className="absolute border-2 border-dashed border-[var(--kc-primary)] bg-[var(--kc-primary)]/10" style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }} aria-hidden />}
        </div>
        <div className="space-y-3">
          <button type="button" onClick={crop} disabled={!rect || rect.w < 0.03 || rect.h < 0.02} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--kc-primary)] px-4 text-sm font-semibold text-white disabled:opacity-40"><Scissors className="size-4" aria-hidden />{L("क्लिप बनाएँ", "Create clip")}</button>
          {!rect && <p className="text-sm text-muted">{L("पहले पेज पर हिस्सा चुनें।", "Select an area of the page first.")}</p>}
          <canvas ref={canvas} className={done ? "max-h-72 w-full rounded border border-line object-contain" : "hidden"} aria-label={L("क्लिप का पूर्वावलोकन", "Clip preview")} />
          {done && (
            <>
              <p className="text-sm">{linked ? <>{L("जुड़ी ख़बर", "Linked story")}: <strong>{linked.headline}</strong></> : L("कोई ख़बर नहीं चुनी गई — ई-पेपर का लिंक शेयर होगा।", "No story selected — the e-paper link will be shared.")}</p>
              <ShareRow url={shareTarget} title={shareTitle} label={L("क्लिप शेयर करें", "Share clip")} only={["whatsapp", "facebook", "x"]} />
              {canExport && <button type="button" onClick={download} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-3 text-sm"><Download className="size-4" aria-hidden />{L("क्लिप PNG डाउनलोड करें", "Download clip as PNG")}</button>}
              <p className="inline-flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800"><span aria-hidden>●</span>{L("सिमुलेशन: असली सिस्टम में एज वर्कर पेज-इमेज काटकर शेयर कार्ड बनाता है; यहाँ क्लिप आपके ब्राउज़र में बनी है और केवल लिंक शेयर होता है।", "Simulated: in production an edge worker crops the page image into a share card; here the clip is made in your browser and only the link is shared.")}</p>
            </>
          )}
          <button type="button" onClick={onClose} className="inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-sm text-muted hover:bg-surface-2"><X className="size-4" aria-hidden />{L("बंद करें", "Close")}</button>
        </div>
      </div>
    </Dialog>
  );
}
