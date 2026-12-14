"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, ChevronLeft, ChevronRight, Circle, Copy, Download, Eye, Grid3x3, Hand, Heading, Image as ImageIcon, Layers, Magnet, Minus, MousePointer2,
  PanelLeft, PanelRight, Plus, QrCode, Redo2, Ruler, Send, Square, Trash2, Type, Undo2, AlertTriangle, CheckCircle2, Smartphone,
} from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import { articles as articlesOf } from "@khabarcloud/mock-data";
import { Badge, Button, Dialog, EmptyState, Kbd, Progress, Select, Sheet, SimulatedNote, buttonVariants, cn, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, downloadText } from "@/lib/i18n";
import { dateLine, type EditionX } from "@/lib/services/epaper";
import PageCanvas, { type Tool } from "./canvas";
import { createObject, storyFromArticle, type MasterCtx } from "./model";
import { InsertPanel, LayersPanel, PagesPanel, PropertiesPanel, VersionsPanel, type Env } from "./panels";
import { renderPage } from "./render";
import { useEditor, type EditorApi } from "./use-editor";
import { runRenderJob, type JobProgress } from "./render-job";

const PX_PER_MM = 96 / 25.4;
const ZOOMS = [25, 50, 75, 100, 150, 200, 300, 400];

export default function EpaperEditorRoute({ editionId }: { editionId: string }) {
  const L = useL();
  const db = useDb();
  const { tenant } = useCurrent();
  const edition = db.editions.find((e) => e.id === editionId && e.tenantId === tenant?.id) as EditionX | undefined;
  if (!tenant) return null;
  if (!edition) return <EmptyState title={L("Edition not found", "संस्करण नहीं मिला")} description={L("It may belong to another publication or was deleted.", "यह किसी और प्रकाशन का हो सकता है या हटाया गया।")} action={<Link href="/epaper" className={buttonVariants({ variant: "outline" })}>{L("Back to editions", "संस्करणों पर वापस")}</Link>} />;
  return <Editor key={edition.id} edition={edition} />;
}

function Editor({ edition }: { edition: EditionX }) {
  const L = useL();
  const router = useRouter();
  const { db, tenant, can } = useCurrent();
  const hindi = tenant!.language !== "en-IN";
  const masters: MasterCtx = React.useMemo(() => ({ masthead: tenant!.name, dateLine: dateLine(edition.date, hindi), hindi, siteUrl: `https://${tenant!.slug}.khabarcloud.site/epaper` }), [tenant, edition.date, hindi]);
  const api = useEditor(db, edition, masters);
  const env: Env = React.useMemo(() => ({
    L, db, masters, editionDate: edition.date,
    sections: db.sections.filter((s) => s.publicationId === edition.publicationId).sort((a, b) => a.sortOrder - b.sortOrder),
    articles: articlesOf(db, tenant!.id, { status: "all" }).filter((a) => a.status !== "archived" && a.kind !== "live"),
    media: db.media.filter((m) => m.tenantId === tenant!.id && m.kind === "image"),
    campaigns: db.campaigns.filter((c) => c.tenantId === tenant!.id && c.channel === "epaper"),
    bookings: db.bookings.filter((b) => b.tenantId === tenant!.id && b.date === edition.date && b.editionZone !== "web"),
  }), [L, db, masters, edition, tenant]);

  const [zoom, setZoom] = React.useState<"fit" | number>("fit");
  const [grid, setGrid] = React.useState(true);
  const [margins, setMargins] = React.useState(true);
  const [snap, setSnap] = React.useState(true);
  const [spaceHand, setSpaceHand] = React.useState(false);
  const [leftTab, setLeftTab] = React.useState<"pages" | "layers" | "insert" | "versions">("pages");
  const [leftOpen, setLeftOpen] = React.useState(false);
  const [rightOpen, setRightOpen] = React.useState(false);
  const [publishOpen, setPublishOpen] = React.useState(false);
  const [box, setBox] = React.useState({ w: 800, h: 600 });
  const scroller = React.useRef<HTMLDivElement>(null);
  const textRef = React.useRef<HTMLTextAreaElement | null>(null);
  const p = api.page;

  React.useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e!.contentRect.width, h: e!.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = Math.max(0.3, Math.min((box.w - 48) / p.widthMm, (box.h - 48) / p.heightMm));
  const scale = zoom === "fit" ? fit : (zoom / 100) * PX_PER_MM;
  const pct = Math.round((scale / PX_PER_MM) * 100);
  const zoomBy = React.useCallback((dir: 1 | -1) => setZoom((z) => {
    const cur = z === "fit" ? Math.round((fit / PX_PER_MM) * 100) : z;
    const next = dir > 0 ? ZOOMS.find((v) => v > cur) ?? 400 : [...ZOOMS].reverse().find((v) => v < cur) ?? 25;
    return next;
  }), [fit]);

  // Ctrl + wheel zooms (needs a non-passive listener to stop the browser zoom).
  React.useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomBy(e.deltaY < 0 ? 1 : -1); } };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  // Keyboard shortcuts (ignored while typing in a field or editing text on the canvas — Fabric uses a hidden textarea).
  const apiRef = React.useRef<EditorApi>(api);
  React.useLayoutEffect(() => { apiRef.current = api; });
  React.useEffect(() => {
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (typing(e.target)) return;
      const a = apiRef.current;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z" && !e.shiftKey) { e.preventDefault(); a.undo(); return; }
      if (mod && (k === "y" || (k === "z" && e.shiftKey))) { e.preventDefault(); a.redo(); return; }
      if (mod && k === "c") { if (a.copy()) { e.preventDefault(); toast(L("Copied", "कॉपी हुआ"), { tone: "info" }); } return; }
      if (mod && k === "x") { if (a.copy()) { e.preventDefault(); a.remove(); } return; }
      if (mod && k === "v") { e.preventDefault(); a.paste(); return; }
      if (mod && k === "d") { e.preventDefault(); a.duplicate(); return; }
      if (mod && k === "a") { e.preventDefault(); a.selectAll(); return; }
      if (mod && k === "s") { e.preventDefault(); if (a.saveNow()) toast(L("Saved", "सेव हुआ")); return; }
      if (mod && (k === "=" || k === "+")) { e.preventDefault(); zoomBy(1); return; }
      if (mod && k === "-") { e.preventDefault(); zoomBy(-1); return; }
      if (mod && k === "0") { e.preventDefault(); setZoom("fit"); return; }
      if (mod) return;
      if (k === "delete" || k === "backspace") { e.preventDefault(); a.remove(); return; }
      if (k.startsWith("arrow")) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        a.nudge(k === "arrowleft" ? -step : k === "arrowright" ? step : 0, k === "arrowup" ? -step : k === "arrowdown" ? step : 0);
        return;
      }
      // Space pans only when focus isn't on a control, so Space still activates buttons for keyboard users.
      if (k === " ") { if (!(e.target instanceof HTMLElement) || !e.target.closest("button, a, [role=tab]")) { e.preventDefault(); setSpaceHand(true); } return; }
      if (k === "escape") { a.setSelected([]); a.setTool("select"); return; }
      const tools: Record<string, Tool> = { v: "select", h: "hand", t: "text", r: "rect", e: "ellipse", l: "line", q: "qr" };
      if (tools[k]) a.setTool(tools[k]!);
      if (k === "pagedown") a.goTo(a.pageIdx + 1);
      if (k === "pageup") a.goTo(a.pageIdx - 1);
    };
    const up = (e: KeyboardEvent) => { if (e.key === " ") setSpaceHand(false); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); };
  }, [L, zoomBy]);

  const tool: Tool = spaceHand ? "hand" : api.tool;
  const pan = React.useRef<{ x: number; y: number; sl: number; st: number } | null>(null);

  const onCreateAt = (t: Tool, x: number, y: number) => {
    if (t === "select" || t === "hand") return;
    api.add(createObject(t, p, x, y, masters));
  };
  const onEditText = (id: string) => {
    api.setSelected([id]);
    if (window.innerWidth < 1024) setRightOpen(true);
    window.setTimeout(() => textRef.current?.focus(), 120);
  };
  const toolBtn = (t: Tool, icon: React.ReactNode, label: string, key?: string) => (
    <Button key={t} variant={api.tool === t ? "secondary" : "ghost"} size="iconSm" aria-pressed={api.tool === t} aria-label={`${label}${key ? ` (${key})` : ""}`} title={`${label}${key ? ` (${key})` : ""}`}
      // Keyboard activation (detail === 0) inserts at the page centre; a mouse click arms the tool for placing on the canvas.
      onClick={(e) => { if (e.detail === 0 && t !== "select" && t !== "hand") onCreateAt(t, p.marginMm + 10, p.heightMm / 3); else api.setTool(t); }}>{icon}</Button>
  );

  const ago = api.savedAt ? Math.max(0, Math.round((api.now - api.savedAt) / 1000)) : null;
  const leftPanel = (
    <div className="flex h-full flex-col">
      <div role="tablist" aria-label={L("Editor panels", "एडिटर पैनल")} className="grid grid-cols-4 border-b border-line text-xs">
        {([["pages", L("Pages", "पेज")], ["layers", L("Layers", "लेयर")], ["insert", L("Insert", "इन्सर्ट")], ["versions", L("Versions", "वर्ज़न")]] as const).map(([k, label]) => (
          <button key={k} role="tab" type="button" aria-selected={leftTab === k} onClick={() => setLeftTab(k)} className={cn("min-h-11 border-b-2 font-medium", leftTab === k ? "border-brand text-fg" : "border-transparent text-muted hover:text-fg")}>{label}</button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto" role="tabpanel">
        {leftTab === "pages" && <PagesPanel api={api} env={env} />}
        {leftTab === "layers" && <LayersPanel api={api} env={env} />}
        {leftTab === "insert" && <InsertPanel api={api} env={env} />}
        {leftTab === "versions" && <VersionsPanel api={api} env={env} />}
      </div>
    </div>
  );
  const rightPanel = <PropertiesPanel api={api} env={env} textRef={textRef} />;

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100dvh-4rem)] flex-col sm:-mx-6 lg:-mx-8">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-line bg-surface px-2 py-1.5">
        <Link href="/epaper" className={buttonVariants({ variant: "ghost", size: "iconSm" })} aria-label={L("Back to editions", "संस्करणों पर वापस")}><ArrowLeft /></Link>
        <div className="mr-2 min-w-0">
          <p className="max-w-48 truncate text-sm font-semibold">{edition.title}</p>
          <p className="text-[11px] text-muted">{edition.date} · {p.widthMm}×{p.heightMm} mm</p>
        </div>
        <Button variant="outline" size="iconSm" className="lg:hidden" onClick={() => setLeftOpen(true)} aria-label={L("Pages, layers and insert", "पेज, लेयर व इन्सर्ट")}><PanelLeft /></Button>
        <div className="flex items-center" aria-label={L("Page navigation", "पेज नेविगेशन")}>
          <Button variant="ghost" size="iconSm" disabled={api.pageIdx === 0} onClick={() => api.goTo(api.pageIdx - 1)} aria-label={L("Previous page", "पिछला पेज")}><ChevronLeft /></Button>
          <span className="min-w-14 text-center text-xs tabular-nums">{p.pageNo} / {api.design.pages.length}</span>
          <Button variant="ghost" size="iconSm" disabled={api.pageIdx >= api.design.pages.length - 1} onClick={() => api.goTo(api.pageIdx + 1)} aria-label={L("Next page", "अगला पेज")}><ChevronRight /></Button>
        </div>
        <span className="mx-1 hidden h-6 w-px bg-line md:block" aria-hidden />
        <div className="hidden items-center gap-0.5 md:flex" role="toolbar" aria-label={L("Tools", "टूल")}>
          {toolBtn("select", <MousePointer2 />, L("Select", "चुनें"), "V")}
          {toolBtn("hand", <Hand />, L("Pan", "खिसकाएँ"), "H / Space")}
          {toolBtn("text", <Type />, L("Text frame", "टेक्स्ट फ़्रेम"), "T")}
          {toolBtn("headline", <Heading />, L("Headline", "शीर्षक"))}
          {toolBtn("image", <ImageIcon />, L("Image frame", "इमेज फ़्रेम"))}
          {toolBtn("rect", <Square />, L("Rectangle", "आयत"), "R")}
          {toolBtn("ellipse", <Circle />, L("Ellipse", "दीर्घवृत्त"), "E")}
          {toolBtn("line", <Minus />, L("Rule", "रेखा"), "L")}
          {toolBtn("qr", <QrCode />, L("QR code", "QR कोड"), "Q")}
        </div>
        <span className="mx-1 hidden h-6 w-px bg-line md:block" aria-hidden />
        <Button variant="ghost" size="iconSm" disabled={!api.canUndo} onClick={api.undo} aria-label={L("Undo (Ctrl+Z)", "पूर्ववत (Ctrl+Z)")} title="Ctrl+Z"><Undo2 /></Button>
        <Button variant="ghost" size="iconSm" disabled={!api.canRedo} onClick={api.redo} aria-label={L("Redo (Ctrl+Y)", "फिर करें (Ctrl+Y)")} title="Ctrl+Y"><Redo2 /></Button>
        <Button variant="ghost" size="iconSm" disabled={!api.selected.length} onClick={api.duplicate} aria-label={L("Duplicate (Ctrl+D)", "कॉपी (Ctrl+D)")}><Copy /></Button>
        <Button variant="ghost" size="iconSm" disabled={!api.selected.length} onClick={api.remove} aria-label={L("Delete (Del)", "हटाएँ (Del)")}><Trash2 /></Button>
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden />
        <div className="flex items-center gap-0.5">
          <Button variant="ghost" size="iconSm" onClick={() => zoomBy(-1)} aria-label={L("Zoom out", "ज़ूम आउट")}><Minus /></Button>
          <label className="sr-only" htmlFor="ep-zoom">{L("Zoom", "ज़ूम")}</label>
          <Select id="ep-zoom" value={zoom === "fit" ? "fit" : String(zoom)} onChange={(e) => setZoom(e.target.value === "fit" ? "fit" : Number(e.target.value))} className="h-8 w-[5.5rem] px-2 text-xs">
            <option value="fit">{L(`Fit (${pct}%)`, `फ़िट (${pct}%)`)}</option>
            {ZOOMS.map((z) => <option key={z} value={z}>{z}%</option>)}
          </Select>
          <Button variant="ghost" size="iconSm" onClick={() => zoomBy(1)} aria-label={L("Zoom in", "ज़ूम इन")}><Plus /></Button>
        </div>
        <div className="hidden items-center gap-0.5 sm:flex">
          <Button variant={grid ? "secondary" : "ghost"} size="iconSm" aria-pressed={grid} onClick={() => setGrid(!grid)} aria-label={L("Column grid", "कॉलम ग्रिड")} title={L("Column grid", "कॉलम ग्रिड")}><Grid3x3 /></Button>
          <Button variant={margins ? "secondary" : "ghost"} size="iconSm" aria-pressed={margins} onClick={() => setMargins(!margins)} aria-label={L("Margin guides", "मार्जिन गाइड")} title={L("Margin guides", "मार्जिन गाइड")}><Ruler /></Button>
          <Button variant={snap ? "secondary" : "ghost"} size="iconSm" aria-pressed={snap} onClick={() => setSnap(!snap)} aria-label={L("Snap to grid and guides", "ग्रिड व गाइड पर स्नैप")} title={L("Snap", "स्नैप")}><Magnet /></Button>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className={cn("hidden text-xs xl:inline", api.saveError ? "text-danger" : "text-muted")} role="status" aria-live="polite">
            {api.saveError ? L("Not saved — browser storage is full", "सेव नहीं — ब्राउज़र स्टोरेज भरा") : ago === null ? L("Autosave on", "ऑटोसेव चालू") : L(`Saved • ${ago} s ago`, `सेव • ${ago} सेकंड पहले`)}
          </span>
          <Button variant="outline" size="sm" onClick={() => { api.saveNow(); router.push(`/epaper/${edition.id}/preview`); }}><Eye /><span className="hidden sm:inline">{L("Preview", "प्रीव्यू")}</span></Button>
          <Button size="sm" onClick={() => setPublishOpen(true)}><Send /><span className="hidden sm:inline">{L("Export", "एक्सपोर्ट")}</span></Button>
          <Button variant="outline" size="iconSm" className="lg:hidden" onClick={() => setRightOpen(true)} aria-label={L("Properties", "गुण")}><PanelRight /></Button>
        </div>
      </div>
      <p className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900 sm:hidden dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"><Smartphone className="size-4 shrink-0" aria-hidden />{L("Full layout work is best on a larger screen. Here you can view pages, select objects and edit text and properties.", "पूरा लेआउट काम बड़ी स्क्रीन पर बेहतर है। यहाँ पेज देखें, वस्तु चुनें और टेक्स्ट व गुण बदलें।")}</p>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-72 shrink-0 border-r border-line bg-surface lg:block" aria-label={L("Pages and layers", "पेज व लेयर")}>{leftPanel}</aside>
        <div ref={scroller} className="relative min-w-0 flex-1 overflow-auto bg-slate-200 dark:bg-slate-800">
          <div className="flex min-h-full min-w-full items-start justify-center p-6" style={{ width: "max-content" }}>
            <div className="relative">
              <PageCanvas page={p} hidden={api.hidden} scale={scale} tool={tool} selected={api.selected} showGrid={grid} showMargins={margins} snap={snap}
                label={{ continued: (n) => (hindi ? `शेष पृष्ठ ${n} पर` : `Continued on page ${n}`) }}
                onSelect={api.setSelected} onPatch={(ps) => api.patch(ps)} onCreateAt={onCreateAt} onEditText={onEditText}
                onDropArticle={(id, x, y) => { const a = env.articles.find((x2) => x2.id === id); if (a) { api.add(storyFromArticle(a, p, x, y)); toast(L("Linked story block placed", "लिंक्ड स्टोरी ब्लॉक रखा")); } }} />
              {tool === "hand" && (
                <div className="absolute inset-0 cursor-grab active:cursor-grabbing" aria-hidden
                  onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); pan.current = { x: e.clientX, y: e.clientY, sl: scroller.current!.scrollLeft, st: scroller.current!.scrollTop }; }}
                  onPointerMove={(e) => { if (pan.current) { scroller.current!.scrollLeft = pan.current.sl - (e.clientX - pan.current.x); scroller.current!.scrollTop = pan.current.st - (e.clientY - pan.current.y); } }}
                  onPointerUp={() => { pan.current = null; }} />
              )}
            </div>
          </div>
        </div>
        <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-line bg-surface lg:block" aria-label={L("Properties", "गुण")}>{rightPanel}</aside>
      </div>
      <div className="hidden border-t border-line bg-surface px-3 py-1 text-[11px] text-muted xl:flex xl:flex-wrap xl:gap-3">
        <span><Kbd>Del</Kbd> {L("delete", "हटाएँ")}</span><span><Kbd>Ctrl</Kbd>+<Kbd>C</Kbd>/<Kbd>V</Kbd>/<Kbd>D</Kbd> {L("copy/paste/duplicate", "कॉपी/पेस्ट/डुप्लिकेट")}</span>
        <span><Kbd>Ctrl</Kbd>+<Kbd>Z</Kbd>/<Kbd>Y</Kbd> {L("undo/redo", "पूर्ववत/फिर")}</span><span><Kbd>←↑→↓</Kbd> {L("nudge 1 mm (Shift 10 mm)", "1 mm खिसकाएँ (Shift 10 mm)")}</span>
        <span><Kbd>Space</Kbd> {L("pan", "पैन")}</span><span><Kbd>Ctrl</Kbd>+{L("wheel", "व्हील")} {L("zoom", "ज़ूम")}</span><span>{L("Double-click text to edit", "संपादन के लिए टेक्स्ट पर डबल-क्लिक")}</span>
      </div>

      <Sheet open={leftOpen} onOpenChange={setLeftOpen} title={L("Pages & layers", "पेज व लेयर")} className="w-[min(340px,92vw)]">{leftPanel}</Sheet>
      <Sheet open={rightOpen} onOpenChange={setRightOpen} title={L("Properties", "गुण")} side="right" className="w-[min(360px,92vw)]">{rightPanel}</Sheet>
      <PublishDialog open={publishOpen} onOpenChange={setPublishOpen} api={api} edition={edition} canPublish={can("epaper.publish")} />
    </div>
  );
}

function PublishDialog({ open, onOpenChange, api, edition, canPublish }: { open: boolean; onOpenChange: (o: boolean) => void; api: EditorApi; edition: EditionX; canPublish: boolean }) {
  const L = useL();
  const db = useDb();
  const [job, setJob] = React.useState<JobProgress | null>(null);
  const live = db.editions.find((e) => e.id === edition.id) ?? edition;
  const pages = api.design.pages;
  const unsold = pages.flatMap((p) => p.objects).filter((o) => o.type === "ad" && !o.campaignId).length;
  const slug = edition.title.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase();

  const publish = async () => {
    api.saveNow();
    const v = api.saveVersion(L(`Published ${new Date().toLocaleTimeString("en-IN")}`, `प्रकाशित ${new Date().toLocaleTimeString("hi-IN")}`));
    api.saveNow();
    await runRenderJob(edition.id, v.design.version, pages.length, setJob);
    toast(L("Edition published", "संस्करण प्रकाशित"), { description: L(`${pages.length} pages rendered to PDF and page images.`, `${pages.length} पेज PDF व इमेज में रेंडर।`) });
  };
  const downloadAll = () => {
    // Browsers may ask once to allow multiple downloads; files are staggered so none are dropped.
    pages.forEach((p, i) => window.setTimeout(() => downloadText(`${slug}-p${p.pageNo}.svg`, renderPage(p, api.hidden), "image/svg+xml"), i * 350));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title={L("Export & publish", "एक्सपोर्ट व प्रकाशन")} description={L("Publishing renders the print PDF, page images and the hotspot map from the same page JSON.", "प्रकाशन एक ही पेज JSON से प्रिंट PDF, पेज इमेज और हॉटस्पॉट मैप बनाता है।")}>
      <div className="space-y-5">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{L("Publish edition", "संस्करण प्रकाशित करें")}</h3>
            <Badge tone={live.status === "published" ? "success" : live.status === "failed" ? "danger" : live.status === "rendering" ? "info" : "neutral"}>{live.status}</Badge>
          </div>
          {unsold > 0 && <p className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300"><AlertTriangle className="size-4" aria-hidden />{L(`${unsold} ad box(es) have no campaign — booked campaigns fill them at publish, the rest show house ads.`, `${unsold} विज्ञापन बॉक्स में कैंपेन नहीं — बुक कैंपेन प्रकाशन पर भरेंगे, बाकी में हाउस विज्ञापन।`)}</p>}
          {job && (
            <div className="space-y-2">
              <Progress value={(job.done / job.total) * 100} tone={job.status === "published" ? "success" : "brand"} label={L("Render progress", "रेंडर प्रगति")} />
              <p className="flex items-center gap-2 text-sm">{job.status === "published" ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : null}{job.status === "published" ? L("Published", "प्रकाशित") : L(`Rendering page ${job.done} of ${job.total}…`, `पेज ${job.done}/${job.total} रेंडर हो रहा…`)} · <code className="text-xs">{job.jobId}</code></p>
              <pre className="max-h-40 overflow-auto rounded-lg bg-surface-2 p-2 text-[11px] leading-relaxed">{job.log.join("\n")}</pre>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={!canPublish || job?.status === "rendering"} loading={job?.status === "rendering"} onClick={publish}><Send />{L("Publish → render PDF + page images", "प्रकाशित → PDF + पेज इमेज")}</Button>
            {job?.status === "published" && <Link href={`/epaper/${edition.id}/preview`} className={buttonVariants({ variant: "outline" })}><Eye />{L("Open flipbook preview", "फ़्लिपबुक प्रीव्यू खोलें")}</Link>}
          </div>
          {!canPublish && <p className="text-xs text-muted">{L("Your role can design but not publish. An editor or owner publishes.", "आपकी भूमिका डिज़ाइन कर सकती है, प्रकाशित नहीं।")}</p>}
          <SimulatedNote>{L("Render worker simulated in the browser.", "रेंडर वर्कर ब्राउज़र में सिम्युलेटेड।")}</SimulatedNote>
        </section>
        <section className="space-y-2 border-t border-line pt-4">
          <h3 className="font-semibold">{L("Download", "डाउनलोड")}</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => downloadText(`${slug}-p${api.page.pageNo}.svg`, renderPage(api.page, api.hidden), "image/svg+xml")}><Download />{L(`Page ${api.page.pageNo} (SVG)`, `पेज ${api.page.pageNo} (SVG)`)}</Button>
            <Button variant="outline" onClick={downloadAll}><Layers />{L(`All ${pages.length} pages (SVG files)`, `सभी ${pages.length} पेज (SVG फ़ाइलें)`)}</Button>
            <Button variant="outline" onClick={() => downloadText(`${slug}-edition.json`, JSON.stringify(api.design, null, 2), "application/json")}><Download />{L("Edition JSON", "संस्करण JSON")}</Button>
          </div>
          <p className="text-xs text-muted">{L("SVG pages open in any browser and print at true size (mm). The print PDF comes from the render worker.", "SVG पेज किसी भी ब्राउज़र में खुलते हैं और असली आकार (mm) में प्रिंट होते हैं।")}</p>
        </section>
      </div>
    </Dialog>
  );
}
