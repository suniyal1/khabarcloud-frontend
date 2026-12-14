"use client";

import * as React from "react";
import { ActiveSelection, Canvas, FabricImage, Textbox, cache, util, type FabricObject } from "fabric";
import type { PageDesign, PageObject } from "@khabarcloud/print-schema";
import { cssFamily } from "../fonts";
import { objectImage, PAD } from "./render";
import { colGeom, r1, type InsertKind } from "./model";

// Fabric.js 6 view of one page. The page JSON (mm) is the source of truth: Fabric works in mm through its viewport
// zoom, and every user gesture is read back into a patch for the editor's command stack. Browser-only module.

export type Tool = "select" | "hand" | InsertKind;
export type Patch = { id: string; changes: Record<string, unknown> };

export interface PageCanvasProps {
  page: PageDesign;
  hidden: ReadonlySet<string>;
  scale: number; // CSS px per mm
  tool: Tool;
  selected: string[];
  showGrid: boolean;
  showMargins: boolean;
  snap: boolean;
  label: { continued: (n: number) => string };
  onSelect: (ids: string[]) => void;
  onPatch: (patches: Patch[]) => void;
  onCreateAt: (tool: Tool, x: number, y: number) => void;
  onDropArticle: (articleId: string, x: number, y: number) => void;
  onEditText: (id: string) => void;
}

const imgCache = new Map<string, HTMLImageElement>();
async function loadImg(uri: string) {
  const hit = imgCache.get(uri);
  if (hit) return hit;
  if (imgCache.size > 500) imgCache.clear();
  const img = new Image();
  img.src = uri;
  await img.decode().catch(() => undefined); // a broken asset still gets a frame rather than blocking the page
  imgCache.set(uri, img);
  return img;
}

const usesTextbox = (o: PageObject): o is Extract<PageObject, { type: "text" }> => o.type === "text" && o.columns === 1;
const common = (o: PageObject) => ({
  originX: "center" as const, originY: "center" as const, angle: o.rotation, selectable: !o.locked, evented: !o.locked,
  transparentCorners: false, cornerColor: "#E11D48", cornerStrokeColor: "#ffffff", borderColor: "#E11D48", cornerSize: 9, lockScalingFlip: true,
});

async function toFabric(o: PageObject, page: PageDesign): Promise<FabricObject> {
  if (usesTextbox(o)) {
    const tb = new Textbox(o.text, {
      ...common(o), left: o.x + o.w / 2, top: o.y, width: o.w, fontSize: o.fontSize, fontFamily: cssFamily(o.fontFamily), fontWeight: o.fontWeight,
      fill: o.color, textAlign: o.align, lineHeight: o.lineHeight, splitByGrapheme: false,
    });
    tb.set({ top: o.y + tb.height / 2 });
    return tb;
  }
  const { uri, pxW, pxH } = objectImage(page, o);
  const img = await loadImg(uri);
  return new FabricImage(img, { ...common(o), left: o.x + o.w / 2, top: o.y + o.h / 2, scaleX: (o.w + 2 * PAD) / pxW, scaleY: (o.h + 2 * PAD) / pxH });
}

export default function PageCanvas(props: PageCanvasProps) {
  const { page, hidden, scale, tool, selected } = props;
  const host = React.useRef<HTMLDivElement>(null);
  const fc = React.useRef<Canvas | null>(null);
  const ids = React.useRef(new WeakMap<FabricObject, string>());
  const byId = React.useRef(new Map<string, FabricObject>());
  const building = React.useRef(0);
  const live = React.useRef(props);
  const snapLines = React.useRef<{ x: number[]; y: number[] }>({ x: [], y: [] });
  const [fontsReady, setFontsReady] = React.useState(0);
  React.useLayoutEffect(() => { live.current = props; });

  // Canvas text needs the Devanagari faces loaded before measuring; rebuild once they are.
  React.useEffect(() => {
    const fams = ["Noto Sans Devanagari", "Noto Serif Devanagari"].map(cssFamily);
    Promise.all(fams.flatMap((f) => [document.fonts.load(`400 16px ${f}`, "क्ष"), document.fonts.load(`700 16px ${f}`, "क्ष")]))
      .catch(() => undefined)
      .then(() => { cache.clearFontCache(); setFontsReady((n) => n + 1); });
  }, []);

  const idOf = (o: FabricObject) => ids.current.get(o);

  const restoreSelection = React.useCallback((want: string[]) => {
    const c = fc.current;
    if (!c) return;
    const current = c.getActiveObjects().map(idOf).filter(Boolean) as string[];
    if (current.length === want.length && current.every((id) => want.includes(id))) return;
    building.current++;
    c.discardActiveObject();
    const objs = want.map((id) => byId.current.get(id)).filter((o): o is FabricObject => !!o && o.selectable);
    if (objs.length === 1) c.setActiveObject(objs[0]!);
    else if (objs.length > 1) c.setActiveObject(new ActiveSelection(objs, { canvas: c }));
    building.current--;
    c.requestRenderAll();
  }, []);

  // Create the canvas once.
  React.useEffect(() => {
    // Fabric re-parents its <canvas>, so it gets one React doesn't own (also safe under StrictMode double effects).
    const canvasEl = document.createElement("canvas");
    canvasEl.setAttribute("aria-label", "Page canvas");
    host.current!.appendChild(canvasEl);
    const c = new Canvas(canvasEl, { preserveObjectStacking: true, selectionColor: "rgba(225,29,72,.08)", selectionBorderColor: "#E11D48", uniformScaling: false, enableRetinaScaling: true });
    fc.current = c;
    const emitSelection = () => { if (!building.current) live.current.onSelect(c.getActiveObjects().map(idOf).filter(Boolean) as string[]); };
    c.on("selection:created", emitSelection);
    c.on("selection:updated", emitSelection);
    c.on("selection:cleared", emitSelection);

    c.on("object:modified", () => {
      const patches: Patch[] = [];
      for (const obj of c.getActiveObjects()) {
        const id = idOf(obj);
        if (!id) continue;
        const d = util.qrDecompose(obj.calcTransformMatrix());
        const angle = r1(((d.angle % 360) + 360) % 360);
        if (obj instanceof Textbox) {
          const w = r1(obj.width * Math.abs(d.scaleX)), h = r1(obj.height * Math.abs(d.scaleY));
          const sy = Math.abs(d.scaleY);
          patches.push({ id, changes: { x: r1(d.translateX - w / 2), y: r1(d.translateY - h / 2), w, h, rotation: angle, ...(Math.abs(sy - 1) > 0.01 ? { fontSize: r1(obj.fontSize * sy * 10) / 10 } : {}) } });
        } else {
          const src = live.current.page.objects.find((o) => o.id === id);
          if (!src) continue;
          // Image box includes PAD on each side; scale the content box by the same factor.
          const bw = obj.width * Math.abs(d.scaleX), bh = obj.height * Math.abs(d.scaleY);
          const w = r1(Math.max(0.2, (bw * src.w) / (src.w + 2 * PAD))), h = r1(Math.max(0.2, (bh * src.h) / (src.h + 2 * PAD)));
          patches.push({ id, changes: { x: r1(d.translateX - w / 2), y: r1(d.translateY - h / 2), w, h, rotation: angle } });
        }
      }
      snapLines.current = { x: [], y: [] };
      if (patches.length) live.current.onPatch(patches);
    });

    c.on("text:editing:exited", ({ target }) => {
      const id = idOf(target);
      if (id) live.current.onPatch([{ id, changes: { text: target.text, h: r1(target.height * target.scaleY) } }]);
    });

    c.on("mouse:dblclick", ({ target }) => {
      const id = target && idOf(target);
      if (id && !(target instanceof Textbox)) live.current.onEditText(id);
    });

    c.on("mouse:down", (opt) => {
      const t = live.current.tool;
      if (t !== "select" && t !== "hand") live.current.onCreateAt(t, r1(opt.scenePoint.x), r1(opt.scenePoint.y));
    });
    c.on("mouse:up", () => { if (snapLines.current.x.length || snapLines.current.y.length) { snapLines.current = { x: [], y: [] }; c.requestRenderAll(); } });

    // Snapping to margins, column edges, page centre and other objects' edges.
    c.on("object:moving", ({ target }) => {
      const p = live.current;
      if (!p.snap) return;
      const pg = p.page;
      const { colX, colW } = colGeom(pg);
      const moving = new Set(c.getActiveObjects().map(idOf));
      const others = pg.objects.filter((o) => !moving.has(o.id) && !p.hidden.has(o.id));
      const gx = [pg.marginMm, pg.widthMm - pg.marginMm, pg.widthMm / 2, ...Array.from({ length: pg.columns }, (_, i) => [colX(i), colX(i) + colW]).flat(), ...others.flatMap((o) => [o.x, o.x + o.w, o.x + o.w / 2])];
      const gy = [pg.marginMm, pg.heightMm - pg.marginMm, pg.heightMm / 2, ...others.flatMap((o) => [o.y, o.y + o.h, o.y + o.h / 2])];
      const b = target.getBoundingRect();
      const thr = 6 / p.scale;
      const best = (cands: number[], guides: number[]) => {
        let hit: { d: number; g: number } | null = null;
        for (const cnd of cands) for (const g of guides) { const d = g - cnd; if (Math.abs(d) < thr && (!hit || Math.abs(d) < Math.abs(hit.d))) hit = { d, g }; }
        return hit;
      };
      const sx = best([b.left, b.left + b.width / 2, b.left + b.width], gx);
      const sy = best([b.top, b.top + b.height / 2, b.top + b.height], gy);
      if (sx) target.set({ left: target.left + sx.d });
      if (sy) target.set({ top: target.top + sy.d });
      target.setCoords();
      snapLines.current = { x: sx ? [sx.g] : [], y: sy ? [sy.g] : [] };
    });

    // Guides are drawn over the page after Fabric renders (never part of the page JSON).
    c.on("after:render", ({ ctx }) => {
      const p = live.current;
      const pg = p.page;
      const vt = c.viewportTransform;
      ctx.save();
      ctx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
      ctx.lineWidth = 1 / p.scale;
      const { colX, colW } = colGeom(pg);
      if (p.showGrid) {
        ctx.fillStyle = "rgba(56,189,248,0.07)";
        for (let i = 0; i < pg.columns; i++) ctx.fillRect(colX(i), pg.marginMm, colW, pg.heightMm - 2 * pg.marginMm);
      }
      if (p.showMargins) {
        ctx.strokeStyle = "rgba(217,70,239,0.7)";
        ctx.strokeRect(pg.marginMm, pg.marginMm, pg.widthMm - 2 * pg.marginMm, pg.heightMm - 2 * pg.marginMm);
      }
      for (const o of pg.objects) {
        if (o.type !== "text" || p.hidden.has(o.id)) continue;
        if (o.columns > 1 && p.showGrid) {
          ctx.setLineDash([2 / p.scale, 2 / p.scale]);
          ctx.strokeStyle = "rgba(14,116,144,0.6)";
          const cw = o.w / o.columns;
          for (let i = 1; i < o.columns; i++) { ctx.beginPath(); ctx.moveTo(o.x + cw * i, o.y); ctx.lineTo(o.x + cw * i, o.y + o.h); ctx.stroke(); }
          ctx.setLineDash([]);
        }
        if (o.continuedOn) {
          ctx.fillStyle = "#B45309";
          ctx.font = `700 ${Math.max(2.4, o.fontSize * 0.7)}px ${cssFamily("Noto Sans Devanagari")}`;
          ctx.textAlign = "right";
          ctx.fillText(p.label.continued(o.continuedOn), o.x + o.w, o.y + o.h + 3);
        }
      }
      ctx.strokeStyle = "#E11D48";
      for (const x of snapLines.current.x) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, pg.heightMm); ctx.stroke(); }
      for (const y of snapLines.current.y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(pg.widthMm, y); ctx.stroke(); }
      ctx.restore();
    });

    return () => { const wrap = c.wrapperEl; void c.dispose(); wrap.remove(); fc.current = null; };
  }, []);

  // Size + zoom.
  React.useEffect(() => {
    const c = fc.current;
    if (!c) return;
    c.setDimensions({ width: Math.round(page.widthMm * scale), height: Math.round(page.heightMm * scale) });
    c.setZoom(scale);
    c.requestRenderAll();
  }, [scale, page.widthMm, page.heightMm]);

  // Rebuild objects whenever the page JSON or hidden set changes (cheap: images are cached by content).
  React.useEffect(() => {
    const c = fc.current;
    if (!c) return;
    let cancelled = false;
    const visible = page.objects.filter((o) => !hidden.has(o.id));
    Promise.all(visible.map((o) => toFabric(o, page))).then((objs) => {
      if (cancelled || !fc.current) return;
      building.current++;
      c.discardActiveObject();
      c.remove(...c.getObjects());
      byId.current.clear();
      objs.forEach((f, i) => { ids.current.set(f, visible[i]!.id); byId.current.set(visible[i]!.id, f); c.add(f); });
      c.backgroundColor = page.background;
      building.current--;
      restoreSelection(live.current.selected);
      c.requestRenderAll();
    });
    return () => { cancelled = true; };
  }, [page, hidden, restoreSelection, fontsReady]);

  // Selection driven from outside (layers panel, paste, insert).
  React.useEffect(() => { restoreSelection(selected); }, [selected, restoreSelection]);

  // Tool mode: creation tools show a crosshair and don't pick objects.
  React.useEffect(() => {
    const c = fc.current;
    if (!c) return;
    c.skipTargetFind = tool !== "select";
    c.selection = tool === "select";
    c.defaultCursor = tool === "select" ? "default" : tool === "hand" ? "grab" : "crosshair";
    c.requestRenderAll();
  }, [tool]);

  React.useEffect(() => { fc.current?.requestRenderAll(); }, [props.showGrid, props.showMargins]);

  const onDrop = (e: React.DragEvent) => {
    const id = e.dataTransfer.getData("text/x-kc-article");
    if (!id || !host.current) return;
    e.preventDefault();
    const r = host.current.getBoundingClientRect();
    props.onDropArticle(id, r1((e.clientX - r.left) / scale), r1((e.clientY - r.top) / scale));
  };

  return (
    <div ref={host} onDragOver={(e) => { if (e.dataTransfer.types.includes("text/x-kc-article")) e.preventDefault(); }} onDrop={onDrop} className="shadow-[0_2px_12px_rgba(15,23,42,.25)]" style={{ width: Math.round(page.widthMm * scale), height: Math.round(page.heightMm * scale) }} />
  );
}
