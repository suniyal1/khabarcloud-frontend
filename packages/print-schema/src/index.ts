import { z } from "zod";

// One JSON page format shared by the Fabric.js editor, the preview renderer and the flipbook (PDF §10, Figure 4).
// Units are millimetres so the same page renders at print size or screen size.

const base = {
  id: z.string(),
  x: z.number(), y: z.number(), w: z.number().positive(), h: z.number().positive(),
  rotation: z.number().default(0),
  locked: z.boolean().default(false),
  name: z.string().default(""),
};

export const textFrame = z.object({
  ...base, type: z.literal("text"),
  text: z.string(), fontFamily: z.string().default("Noto Serif Devanagari"), fontSize: z.number().default(4.2),
  fontWeight: z.union([z.literal(400), z.literal(700)]).default(400), color: z.string().default("#111111"),
  align: z.enum(["left", "center", "right", "justify"]).default("left"), columns: z.number().int().min(1).max(8).default(1),
  lineHeight: z.number().default(1.35), role: z.enum(["body", "headline", "kicker", "caption", "masthead", "dateline", "pageno"]).default("body"),
  continuedOn: z.number().int().nullable().default(null),
});
export const imageFrame = z.object({ ...base, type: z.literal("image"), seed: z.string(), caption: z.string().default("") });
export const shapeFrame = z.object({ ...base, type: z.literal("shape"), shape: z.enum(["rect", "line", "ellipse"]), fill: z.string().default("#E11D48"), stroke: z.string().default("transparent"), strokeWidth: z.number().default(0.4) });
export const adFrame = z.object({ ...base, type: z.literal("ad"), slotCode: z.string(), campaignId: z.string().nullable().default(null), label: z.string().default("AD / विज्ञापन") });
export const storyFrame = z.object({ ...base, type: z.literal("story"), articleId: z.string(), headline: z.string(), excerpt: z.string(), seed: z.string(), videoUrl: z.string().default("") });
export const qrFrame = z.object({ ...base, type: z.literal("qr"), url: z.string() });

export const pageObject = z.discriminatedUnion("type", [textFrame, imageFrame, shapeFrame, adFrame, storyFrame, qrFrame]);
export type PageObject = z.infer<typeof pageObject>;
export type StoryObject = z.infer<typeof storyFrame>;

export const pageDesign = z.object({
  id: z.string(),
  pageNo: z.number().int().positive(),
  sectionId: z.string().nullable().default(null),
  widthMm: z.number().positive(), heightMm: z.number().positive(),
  columns: z.number().int().min(1).max(10), gutterMm: z.number().min(0), marginMm: z.number().min(0),
  background: z.string().default("#FFFFFF"),
  isLocal: z.boolean().default(false),
  objects: z.array(pageObject),
});
export type PageDesign = z.infer<typeof pageDesign>;

export const editionDesign = z.object({
  editionId: z.string(),
  version: z.number().int(),
  savedAt: z.string(),
  pages: z.array(pageDesign),
});
export type EditionDesign = z.infer<typeof editionDesign>;

export interface DemoStory { id: string; headline: string; excerpt: string; seed: string }


/** Builds a realistic front/inside page from stories so every edition has content before anyone edits it. */
export function samplePage(opts: { pageNo: number; widthMm: number; heightMm: number; columns: number; masthead: string; dateLine: string; stories: DemoStory[]; sectionId?: string | null; hindi: boolean }): PageDesign {
  const { pageNo, widthMm: W, heightMm: H, columns, stories } = opts;
  let n = 0;
  const oid = (p: string) => `${p}-${pageNo}-${n++}`;
  const m = 12, g = 4, colW = (W - 2 * m - (columns - 1) * g) / columns;
  const cx = (c: number) => m + c * (colW + g);
  const span = (c: number) => c * colW + (c - 1) * g;
  const objs: PageObject[] = [];
  const top = pageNo === 1 ? 62 : 30;
  if (pageNo === 1) {
    objs.push({ id: oid("ad"), type: "ad", name: "Ear panel left", x: m, y: 10, w: 48, h: 30, rotation: 0, locked: false, slotCode: "ep-ear", campaignId: null, label: "AD / विज्ञापन" });
    objs.push({ id: oid("ad"), type: "ad", name: "Ear panel right", x: W - m - 48, y: 10, w: 48, h: 30, rotation: 0, locked: false, slotCode: "ep-ear", campaignId: null, label: "AD / विज्ञापन" });
    objs.push({ id: oid("t"), type: "text", name: "Masthead", x: m + 52, y: 8, w: W - 2 * m - 104, h: 30, rotation: 0, locked: true, text: opts.masthead, fontFamily: "Noto Serif Devanagari", fontSize: 22, fontWeight: 700, color: "#E11D48", align: "center", columns: 1, lineHeight: 1.1, role: "masthead", continuedOn: null });
    objs.push({ id: oid("s"), type: "shape", name: "Rule", x: m, y: 44, w: W - 2 * m, h: 0.8, rotation: 0, locked: true, shape: "rect", fill: "#111111", stroke: "transparent", strokeWidth: 0 });
    objs.push({ id: oid("t"), type: "text", name: "Date line", x: m, y: 46, w: W - 2 * m, h: 8, rotation: 0, locked: true, text: opts.dateLine, fontFamily: "Noto Sans Devanagari", fontSize: 3.4, fontWeight: 400, color: "#334155", align: "center", columns: 1, lineHeight: 1.2, role: "dateline", continuedOn: null });
    objs.push({ id: oid("s"), type: "shape", name: "Rule", x: m, y: 56, w: W - 2 * m, h: 0.4, rotation: 0, locked: true, shape: "rect", fill: "#111111", stroke: "transparent", strokeWidth: 0 });
  } else {
    objs.push({ id: oid("t"), type: "text", name: "Running head", x: m, y: 8, w: W - 2 * m, h: 10, rotation: 0, locked: true, text: `${opts.masthead} · ${opts.dateLine}`, fontFamily: "Noto Sans Devanagari", fontSize: 3.4, fontWeight: 700, color: "#E11D48", align: "left", columns: 1, lineHeight: 1.2, role: "dateline", continuedOn: null });
    objs.push({ id: oid("s"), type: "shape", name: "Rule", x: m, y: 20, w: W - 2 * m, h: 0.6, rotation: 0, locked: true, shape: "rect", fill: "#E11D48", stroke: "transparent", strokeWidth: 0 });
  }
  const lead = stories[0];
  if (lead) {
    const leadCols = Math.max(2, Math.round(columns * 0.66));
    objs.push({ id: oid("st"), type: "story", name: "Lead story", x: cx(0), y: top, w: span(leadCols), h: H * 0.42, rotation: 0, locked: false, articleId: lead.id, headline: lead.headline, excerpt: lead.excerpt, seed: lead.seed, videoUrl: "" });
  }
  let y = top;
  const sideX = cx(Math.max(2, Math.round(columns * 0.66)));
  const sideW = W - m - sideX;
  stories.slice(1, 4).forEach((s) => {
    objs.push({ id: oid("st"), type: "story", name: "Brief", x: sideX, y, w: sideW, h: H * 0.14, rotation: 0, locked: false, articleId: s.id, headline: s.headline, excerpt: s.excerpt, seed: s.seed, videoUrl: "" });
    y += H * 0.14 + g;
  });
  const lowerY = top + H * 0.42 + g * 2;
  stories.slice(4, 4 + columns / 2).forEach((s, i) => {
    objs.push({ id: oid("st"), type: "story", name: "Story", x: cx(i * 2), y: lowerY, w: span(2), h: H * 0.2, rotation: 0, locked: false, articleId: s.id, headline: s.headline, excerpt: s.excerpt, seed: s.seed, videoUrl: "" });
  });
  objs.push({ id: oid("ad"), type: "ad", name: pageNo === 1 ? "Front strip" : "Quarter page", x: m, y: H - m - 46, w: pageNo === 1 ? W - 2 * m - 30 : span(Math.ceil(columns / 2)), h: 40, rotation: 0, locked: false, slotCode: pageNo === 1 ? "ep-front-strip" : "ep-quarter", campaignId: null, label: "AD / विज्ञापन" });
  if (pageNo === 1) objs.push({ id: oid("qr"), type: "qr", name: "QR to video", x: W - m - 26, y: H - m - 40, w: 26, h: 26, rotation: 0, locked: false, url: "https://demo.khabarcloud.site/video" });
  objs.push({ id: oid("t"), type: "text", name: "Page number", x: W / 2 - 10, y: H - 9, w: 20, h: 6, rotation: 0, locked: true, text: opts.hindi ? `पृष्ठ ${pageNo}` : `Page ${pageNo}`, fontFamily: "Noto Sans Devanagari", fontSize: 3, fontWeight: 400, color: "#475569", align: "center", columns: 1, lineHeight: 1.2, role: "pageno", continuedOn: null });
  return { id: `page-${pageNo}`, pageNo, sectionId: opts.sectionId ?? null, widthMm: W, heightMm: H, columns, gutterMm: g, marginMm: m, background: "#FFFFFF", isLocal: pageNo > 2, objects: objs };
}

/** A full demo edition: page 1 is the front page, later pages rotate through the stories. */
export function sampleEdition(opts: { editionId: string; pageCount: number; widthMm: number; heightMm: number; columns: number; masthead: string; dateLine: string; stories: DemoStory[]; sectionIds: string[]; hindi: boolean }): EditionDesign {
  const pages = Array.from({ length: opts.pageCount }, (_, i) => {
    const rot = opts.stories.length ? (i * 3) % opts.stories.length : 0;
    const stories = [...opts.stories.slice(rot), ...opts.stories.slice(0, rot)];
    return samplePage({ ...opts, pageNo: i + 1, stories, sectionId: opts.sectionIds[Math.min(i, opts.sectionIds.length - 1)] ?? null });
  });
  return { editionId: opts.editionId, version: 1, savedAt: new Date(0).toISOString(), pages };
}
