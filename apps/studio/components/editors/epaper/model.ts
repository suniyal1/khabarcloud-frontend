import type { Article } from "@khabarcloud/mock-data";
import type { EditionDesign, PageDesign, PageObject } from "@khabarcloud/print-schema";

// Pure helpers for the e-paper editor: object factories, presets, masters and geometry operations (all in mm).

let n = 0;
export const oid = (p: string) => `${p}-${Date.now().toString(36)}-${(n++).toString(36)}`;
export const r1 = (v: number) => Math.round(v * 10) / 10;
export const MM_PER_PT = 25.4 / 72;

export type InsertKind = "text" | "headline" | "kicker" | "caption" | "image" | "rect" | "ellipse" | "line" | "qr" | "masthead" | "dateline" | "pageno";

export const colGeom = (p: PageDesign) => {
  const colW = (p.widthMm - 2 * p.marginMm - (p.columns - 1) * p.gutterMm) / p.columns;
  return { colW, colX: (c: number) => p.marginMm + c * (colW + p.gutterMm), span: (c: number) => c * colW + (c - 1) * p.gutterMm };
};

export interface MasterCtx { masthead: string; dateLine: string; hindi: boolean; siteUrl: string }

const text = (o: Partial<Extract<PageObject, { type: "text" }>> & { x: number; y: number; w: number; h: number; text: string }): PageObject => ({
  id: oid("t"), type: "text", name: "Text frame", rotation: 0, locked: false, fontFamily: "Noto Serif Devanagari", fontSize: 3.6, fontWeight: 400, color: "#111111",
  align: "left", columns: 1, lineHeight: 1.35, role: "body", continuedOn: null, ...o,
});

/** A new object of the given kind with its top-left at (x, y), snapped into the column grid. */
export function createObject(kind: InsertKind, page: PageDesign, x: number, y: number, m: MasterCtx): PageObject {
  const { colW, span } = colGeom(page);
  const W = page.widthMm;
  const X = r1(Math.max(0, Math.min(x, W - 20))), Y = r1(Math.max(0, y));
  const body = m.hindi
    ? "इंदौर। शहर में सर्दी के मौसम की पहली बारिश के बाद तापमान में गिरावट दर्ज की गई। मौसम विभाग के अनुसार अगले दो दिन तक आसमान में बादल छाए रहेंगे। क्षेत्र के किसानों ने गेहूँ और चने की फ़सल के लिए इसे फ़ायदेमंद बताया है।"
    : "PUNE: The city recorded its first winter rain on Tuesday, pulling the minimum temperature down by four degrees. The weather office expects cloudy skies for two more days; farmers in the district said the showers will help the rabi crop.";
  switch (kind) {
    case "text": return text({ x: X, y: Y, w: r1(span(2)), h: 60, text: body, columns: 2, name: m.hindi ? "समाचार पाठ" : "Body text" });
    case "headline": return text({ x: X, y: Y, w: r1(span(3)), h: 22, text: m.hindi ? "क्षेत्र में ज्ञान-विज्ञान मेले की तैयारी पूरी" : "City readies for science fair", fontSize: 8, fontWeight: 700, lineHeight: 1.15, role: "headline", name: "Headline" });
    case "kicker": return text({ x: X, y: Y, w: r1(span(2)), h: 7, text: m.hindi ? "विशेष रिपोर्ट" : "SPECIAL REPORT", fontFamily: "Noto Sans Devanagari", fontSize: 3.2, fontWeight: 700, color: "#E11D48", role: "kicker", name: "Kicker" });
    case "caption": return text({ x: X, y: Y, w: r1(span(2)), h: 8, text: m.hindi ? "फ़ोटो: संवाददाता" : "Photo: Staff", fontFamily: "Noto Sans Devanagari", fontSize: 2.6, color: "#475569", role: "caption", name: "Caption" });
    case "image": return { id: oid("img"), type: "image", name: "Photo", x: X, y: Y, w: r1(span(2)), h: r1(colW * 1.3), rotation: 0, locked: false, seed: "city-winter", caption: "" };
    case "rect": return { id: oid("s"), type: "shape", name: "Box", x: X, y: Y, w: 50, h: 30, rotation: 0, locked: false, shape: "rect", fill: "#FEF3C7", stroke: "#B45309", strokeWidth: 0.4 };
    case "ellipse": return { id: oid("s"), type: "shape", name: "Ellipse", x: X, y: Y, w: 30, h: 30, rotation: 0, locked: false, shape: "ellipse", fill: "#E11D48", stroke: "transparent", strokeWidth: 0 };
    case "line": return { id: oid("s"), type: "shape", name: "Rule", x: X, y: Y, w: r1(span(2)), h: 0.6, rotation: 0, locked: false, shape: "rect", fill: "#111111", stroke: "transparent", strokeWidth: 0 };
    case "qr": return { id: oid("qr"), type: "qr", name: "QR code", x: X, y: Y, w: 24, h: 24, rotation: 0, locked: false, url: m.siteUrl };
    case "masthead": return text({ x: page.marginMm, y: 8, w: W - 2 * page.marginMm, h: 30, text: m.masthead, fontSize: 22, fontWeight: 700, color: "#E11D48", align: "center", lineHeight: 1.1, role: "masthead", name: "Masthead", locked: true });
    case "dateline": return text({ x: page.marginMm, y: 46, w: W - 2 * page.marginMm, h: 8, text: m.dateLine, fontFamily: "Noto Sans Devanagari", fontSize: 3.4, color: "#334155", align: "center", lineHeight: 1.2, role: "dateline", name: "Date line", locked: true });
    case "pageno": return text({ x: W / 2 - 10, y: page.heightMm - 9, w: 20, h: 6, text: m.hindi ? `पृष्ठ ${page.pageNo}` : `Page ${page.pageNo}`, fontFamily: "Noto Sans Devanagari", fontSize: 3, color: "#475569", align: "center", lineHeight: 1.2, role: "pageno", name: "Page number", locked: true });
  }
}

/** E-paper ad presets (config.epaperAdSlots) in mm for this page size. */
export function adPreset(code: string, p: PageDesign): { x: number; y: number; w: number; h: number } {
  const m = p.marginMm, W = p.widthMm, H = p.heightMm, iw = W - 2 * m, ih = H - 2 * m;
  switch (code) {
    case "ep-ear": return { x: m, y: 10, w: 60, h: 40 };
    case "ep-front-strip": return { x: m, y: H - m - 80, w: iw, h: 80 };
    case "ep-quarter": return { x: m, y: H - m - r1(ih / 2), w: r1(iw / 2 - p.gutterMm / 2), h: r1(ih / 2) };
    case "ep-half": return { x: m, y: H - m - r1(ih / 2), w: iw, h: r1(ih / 2) };
    case "ep-jacket": return { x: 0, y: 0, w: W, h: H };
    default: return { x: m, y: 2, w: iw, h: 25 }; // ep-skybox
  }
}

export function storyFromArticle(a: Article, page: PageDesign, x: number, y: number): PageObject {
  const { span } = colGeom(page);
  const w = r1(span(Math.min(3, page.columns))), h = r1(page.heightMm * 0.24);
  return {
    id: oid("st"), type: "story", name: a.title.slice(0, 40), x: r1(Math.min(Math.max(0, x - w / 2), page.widthMm - w)), y: r1(Math.min(Math.max(0, y - 10), page.heightMm - h)), w, h, rotation: 0, locked: false,
    articleId: a.id, headline: a.title, excerpt: a.excerpt || a.subtitle, seed: a.imageSeed, videoUrl: a.videoUrl,
  };
}

export const storyOutdated = (o: PageObject, a: Article | null | undefined) => o.type === "story" && !!a && (o.headline !== a.title || o.excerpt !== (a.excerpt || a.subtitle) || o.seed !== a.imageSeed);

/** Re-numbers pages and refreshes the auto-filled master elements (page number, date line). */
export function applyMasters(d: EditionDesign, m: MasterCtx): EditionDesign {
  return {
    ...d,
    pages: d.pages.map((p, i) => {
      const pageNo = i + 1;
      let changed = p.pageNo !== pageNo;
      const objects = p.objects.map((o) => {
        if (o.type !== "text") return o;
        const want = o.role === "pageno" ? (m.hindi ? `पृष्ठ ${pageNo}` : `Page ${pageNo}`) : o.role === "dateline" ? (o.text.includes(" · ") ? `${m.masthead} · ${m.dateLine}` : m.dateLine) : o.text;
        if (want === o.text) return o;
        changed = true;
        return { ...o, text: want };
      });
      return changed ? { ...p, pageNo, objects } : p;
    }),
  };
}

export const withNewIds = (objs: PageObject[], dx = 0, dy = 0): PageObject[] => objs.map((o) => ({ ...structuredClone(o), id: oid(o.type), x: r1(o.x + dx), y: r1(o.y + dy) }));
export const clonePage = (p: PageDesign): PageDesign => ({ ...structuredClone(p), id: oid("page"), objects: withNewIds(p.objects) });

export type AlignKind = "left" | "hcenter" | "right" | "top" | "vmiddle" | "bottom" | "distH" | "distV";

/** Aligns to the page margins for one object, to the selection's bounds for several; distribute needs 3+. */
export function alignObjects(p: PageDesign, ids: string[], kind: AlignKind): PageDesign {
  const sel = p.objects.filter((o) => ids.includes(o.id) && !o.locked);
  if (!sel.length) return p;
  const box = sel.length === 1
    ? { l: p.marginMm, t: p.marginMm, r: p.widthMm - p.marginMm, b: p.heightMm - p.marginMm }
    : { l: Math.min(...sel.map((o) => o.x)), t: Math.min(...sel.map((o) => o.y)), r: Math.max(...sel.map((o) => o.x + o.w)), b: Math.max(...sel.map((o) => o.y + o.h)) };
  const pos = new Map<string, { x?: number; y?: number }>();
  if (kind === "distH" || kind === "distV") {
    if (sel.length < 3) return p;
    const h = kind === "distH";
    const sorted = [...sel].sort((a, b) => (h ? a.x - b.x : a.y - b.y));
    const total = sorted.reduce((s, o) => s + (h ? o.w : o.h), 0);
    const gap = ((h ? box.r - box.l : box.b - box.t) - total) / (sorted.length - 1);
    let cur = h ? box.l : box.t;
    for (const o of sorted) { pos.set(o.id, h ? { x: r1(cur) } : { y: r1(cur) }); cur += (h ? o.w : o.h) + gap; }
  } else {
    for (const o of sel) {
      pos.set(o.id, {
        left: { x: box.l }, hcenter: { x: r1((box.l + box.r - o.w) / 2) }, right: { x: r1(box.r - o.w) },
        top: { y: box.t }, vmiddle: { y: r1((box.t + box.b - o.h) / 2) }, bottom: { y: r1(box.b - o.h) },
      }[kind]);
    }
  }
  return { ...p, objects: p.objects.map((o) => (pos.has(o.id) ? { ...o, ...pos.get(o.id) } : o)) };
}
