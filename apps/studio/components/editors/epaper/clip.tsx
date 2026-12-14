"use client";

import * as React from "react";
import { Copy, Download, Scissors } from "lucide-react";
import { Button, Dialog, SimulatedNote, toast } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";

// Clip & share, same behaviour as the public reader (apps/site EpaperReader → ClipDialog), plus keyboard selection and copy link.

export interface ClipSpot { headline: string; url: string | null; x: number; y: number; w: number; h: number }
type Rect = { x: number; y: number; w: number; h: number };

export const withUtm = (url: string, source: string) => `${url}${url.includes("?") ? "&" : "?"}utm_source=${source}&utm_medium=social`;
const networks = [
  { id: "whatsapp", label: "WhatsApp", bg: "#25D366", fg: "#0B141A", href: (u: string, t: string) => `https://wa.me/?text=${t}%20${u}` },
  { id: "facebook", label: "Facebook", bg: "#0866FF", fg: "#FFFFFF", href: (u: string) => `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  { id: "x", label: "X", bg: "#0F1419", fg: "#FFFFFF", href: (u: string, t: string) => `https://x.com/intent/post?url=${u}&text=${t}` },
] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const big = (r: Rect | null): r is Rect => !!r && r.w >= 0.03 && r.h >= 0.02;

/** The story the clip overlaps most (with a link) gives the share URL. */
export function linkedSpot(rect: Rect, spots: ClipSpot[]) {
  let best: ClipSpot | null = null, area = 0;
  for (const h of spots) {
    const ov = Math.max(0, Math.min(rect.x + rect.w, h.x + h.w) - Math.max(rect.x, h.x)) * Math.max(0, Math.min(rect.y + rect.h, h.y + h.h) - Math.max(rect.y, h.y));
    if (ov > area && h.url) { area = ov; best = h; }
  }
  return best;
}

export function ClipDialog({ pageNo, src, spots, editionUrl, title, onClose }: { pageNo: number; src: string; spots: ClipSpot[]; editionUrl: string; title: string; onClose: () => void }) {
  const L = useL();
  const box = React.useRef<HTMLDivElement>(null);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const start = React.useRef<{ x: number; y: number } | null>(null);
  const [rect, setRect] = React.useState<Rect | null>(null);
  const [done, setDone] = React.useState(false);
  const [canExport, setCanExport] = React.useState(false);

  const pos = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - r.left) / r.width, 0, 1), y: clamp((e.clientY - r.top) / r.height, 0, 1) };
  };
  const onDown = (e: React.PointerEvent) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); start.current = pos(e); setRect(null); setDone(false); };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const q = pos(e), s = start.current;
    setRect({ x: Math.min(s.x, q.x), y: Math.min(s.y, q.y), w: Math.abs(q.x - s.x), h: Math.abs(q.y - s.y) });
  };
  const onUp = () => { start.current = null; };

  // Keyboard: the first arrow press places a default box; arrows move it, Shift+arrows resize it, Enter makes the clip.
  const onKey = (e: React.KeyboardEvent) => {
    const step = 0.02;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (d) {
      e.preventDefault();
      setDone(false);
      setRect((r0) => {
        const r = r0 ?? { x: 0.25, y: 0.25, w: 0.5, h: 0.3 };
        if (!r0) return r;
        if (e.shiftKey) {
          const w = clamp(r.w + d[0]!, 0.05, 1 - r.x), h = clamp(r.h + d[1]!, 0.05, 1 - r.y);
          return { ...r, w, h };
        }
        return { ...r, x: clamp(r.x + d[0]!, 0, 1 - r.w), y: clamp(r.y + d[1]!, 0, 1 - r.h) };
      });
    } else if (e.key === "Enter") {
      e.preventDefault();
      void crop();
    }
  };

  const linked = React.useMemo(() => (rect ? linkedSpot(rect, spots) : null), [rect, spots]);

  async function crop() {
    if (!big(rect)) return;
    const im = new Image();
    im.src = src;
    try { await im.decode(); } catch { /* still try to draw */ }
    const c = canvas.current!;
    const sw = rect.w * im.naturalWidth, sh = rect.h * im.naturalHeight;
    const scale = Math.min(2, 1080 / Math.max(1, sw));
    c.width = Math.max(1, Math.round(sw * scale)); c.height = Math.max(1, Math.round(sh * scale));
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(im, rect.x * im.naturalWidth, rect.y * im.naturalHeight, sw, sh, 0, 0, c.width, c.height);
    // Some browsers taint canvases drawn from SVG; the preview still shows but cannot be exported.
    try { c.toDataURL(); setCanExport(true); } catch { setCanExport(false); }
    setDone(true);
  }

  function download() {
    canvas.current?.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = `epaper-clip-p${pageNo}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  }

  const target = linked?.url ?? editionUrl;
  const shareTitle = linked?.headline ?? title;
  const copy = async () => {
    try { await navigator.clipboard.writeText(withUtm(target, "copy")); toast(L("Link copied", "लिंक कॉपी हुआ")); }
    catch { toast(L("Couldn’t copy — select the link below instead", "कॉपी नहीं हुआ — नीचे से लिंक चुनें"), { tone: "error" }); }
  };
  const pct = (v: number) => Math.round(v * 100);

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }} size="xl" title={L("Clip & share", "क्लिप करें और शेयर करें")}
      description={L("Drag a rectangle over the page, or focus the page and use the arrow keys (Shift + arrows to resize, Enter to clip).", "पेज पर आयत खींचें, या पेज पर फ़ोकस कर तीर कुंजियाँ दबाएँ (आकार के लिए Shift + तीर, क्लिप के लिए Enter)।")}>
      <div className="grid gap-4 md:grid-cols-2">
        <div ref={box} tabIndex={0} role="group" aria-roledescription={L("clip selector", "क्लिप चयनकर्ता")} aria-label={L(`Page ${pageNo}: select the area to clip`, `पेज ${pageNo}: क्लिप का हिस्सा चुनें`)}
          onKeyDown={onKey}
          className="relative touch-none select-none overflow-hidden rounded border border-line bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <img src={src} alt={`${L("Page", "पेज")} ${pageNo}`} draggable={false} className="pointer-events-none w-full" />
          {rect && <div className="absolute border-2 border-dashed border-brand bg-brand/10" style={{ left: `${rect.x * 100}%`, top: `${rect.y * 100}%`, width: `${rect.w * 100}%`, height: `${rect.h * 100}%` }} aria-hidden />}
        </div>
        <div className="space-y-3">
          <p className="sr-only" aria-live="polite">{rect ? L(`Selection ${pct(rect.w)}% by ${pct(rect.h)}% at ${pct(rect.x)}%, ${pct(rect.y)}%`, `चयन ${pct(rect.w)}% × ${pct(rect.h)}%, स्थान ${pct(rect.x)}%, ${pct(rect.y)}%`) : ""}</p>
          <Button onClick={crop} disabled={!big(rect)}><Scissors aria-hidden />{L("Create clip", "क्लिप बनाएँ")}</Button>
          {!big(rect) && <p className="text-sm text-muted">{L("Select an area of the page first.", "पहले पेज पर हिस्सा चुनें।")}</p>}
          <canvas ref={canvas} className={done ? "max-h-72 w-full rounded border border-line object-contain" : "hidden"} role="img" aria-label={L("Clip preview", "क्लिप का पूर्वावलोकन")} />
          {done && (
            <>
              <p className="text-sm">{linked ? <>{L("Linked story", "जुड़ी ख़बर")}: <strong>{linked.headline}</strong></> : L("No published story in the clip — the e-paper link will be shared.", "क्लिप में कोई प्रकाशित ख़बर नहीं — ई-पेपर का लिंक शेयर होगा।")}</p>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{L("Share clip", "क्लिप शेयर करें")}</p>
                <ul className="flex flex-wrap gap-2">
                  {networks.map((n) => (
                    <li key={n.id}><a href={n.href(encodeURIComponent(withUtm(target, n.id)), encodeURIComponent(shareTitle))} target="_blank" rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium" style={{ background: n.bg, color: n.fg }}>{n.label}<span className="sr-only"> ({L("opens in a new tab", "नए टैब में खुलेगा")})</span></a></li>
                  ))}
                  <li><Button variant="outline" className="min-h-11" onClick={copy}><Copy aria-hidden />{L("Copy link", "लिंक कॉपी करें")}</Button></li>
                </ul>
                <p className="mt-2 break-all rounded bg-surface-2 px-2 py-1 font-mono text-xs">{target}</p>
              </div>
              {canExport
                ? <Button variant="outline" onClick={download}><Download aria-hidden />{L("Download clip as PNG", "क्लिप PNG डाउनलोड करें")}</Button>
                : <p className="text-xs text-muted">{L("This browser blocks exporting the page image, so PNG download is unavailable. Sharing the link still works.", "यह ब्राउज़र पेज-इमेज निर्यात रोकता है, इसलिए PNG डाउनलोड उपलब्ध नहीं। लिंक शेयर करना काम करता है।")}</p>}
              <SimulatedNote>{L("In production an edge worker crops the page image into a share card; here the clip is made in your browser and only the link is shared.", "असली सिस्टम में एज वर्कर पेज-इमेज काटकर शेयर कार्ड बनाता है; यहाँ क्लिप ब्राउज़र में बनी है और केवल लिंक शेयर होता है।")}</SimulatedNote>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
