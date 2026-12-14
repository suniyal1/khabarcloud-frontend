import { request } from "@khabarcloud/api-client";
import { articles, newId, type Db, type Edition, type EditionSection, type EditionZone } from "@khabarcloud/mock-data";
import { sampleEdition, samplePage, type EditionDesign, type PageDesign } from "@khabarcloud/print-schema";

// E-paper service (PDF §10, "E-paper 2.0"). Edition rows live in the demo db; page designs live per edition in localStorage.

/** Page size chosen at creation; the shared Edition type does not carry it yet. */
export type EditionX = Edition & { widthMm?: number; heightMm?: number; columns?: number; templateId?: string | null; renderError?: string };

export interface EditionVersion { id: string; at: string; note: string; design: EditionDesign }
export interface EditionDoc { design: EditionDesign; hidden: string[]; versions: EditionVersion[] }

const KEY = (id: string) => `kc-edition-${id}`;

export function dateLine(date: string, hindi: boolean) {
  return new Intl.DateTimeFormat(hindi ? "hi-IN" : "en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(`${date}T06:00:00+05:30`));
}

export function editionSize(db: Db, e: EditionX) {
  const pub = db.publications.find((p) => p.id === e.publicationId);
  return { widthMm: e.widthMm ?? pub?.widthMm ?? 315, heightMm: e.heightMm ?? pub?.heightMm ?? 470, columns: e.columns ?? pub?.columns ?? 6, kind: pub?.kind ?? "newspaper" };
}

export function demoStories(db: Db, tenantId: string) {
  return articles(db, tenantId).filter((a) => a.kind !== "live").slice(0, 24).map((a) => ({ id: a.id, headline: a.title, excerpt: a.excerpt || a.subtitle, seed: a.imageSeed }));
}

/** Magazine cover: full-bleed photo with cover lines (not part of samplePage). */
export function coverPage(opts: { pageNo: number; widthMm: number; heightMm: number; masthead: string; dateLine: string; lines: string[]; seed: string }): PageDesign {
  const { widthMm: W, heightMm: H } = opts;
  let n = 0;
  const id = (p: string) => `${p}-c${opts.pageNo}-${n++}`;
  return {
    id: `page-${opts.pageNo}-${Date.now().toString(36)}`, pageNo: opts.pageNo, sectionId: null, widthMm: W, heightMm: H, columns: 3, gutterMm: 5, marginMm: 12, background: "#111111", isLocal: false,
    objects: [
      { id: id("img"), type: "image", name: "Cover photo", x: 0, y: 0, w: W, h: H, rotation: 0, locked: false, seed: opts.seed, caption: "" },
      { id: id("t"), type: "text", name: "Masthead", x: 12, y: 10, w: W - 24, h: 34, rotation: 0, locked: true, text: opts.masthead, fontFamily: "Noto Serif Devanagari", fontSize: 20, fontWeight: 700, color: "#FFFFFF", align: "left", columns: 1, lineHeight: 1.05, role: "masthead", continuedOn: null },
      { id: id("t"), type: "text", name: "Date line", x: 12, y: 44, w: W - 24, h: 7, rotation: 0, locked: true, text: opts.dateLine, fontFamily: "Noto Sans Devanagari", fontSize: 3.4, fontWeight: 700, color: "#FDE68A", align: "left", columns: 1, lineHeight: 1.2, role: "dateline", continuedOn: null },
      ...opts.lines.slice(0, 3).map((l, i) => ({ id: id("t"), type: "text" as const, name: `Cover line ${i + 1}`, x: 12, y: H - 90 + i * 24, w: W * 0.7, h: 20, rotation: 0, locked: false, text: l, fontFamily: "Noto Serif Devanagari", fontSize: i === 0 ? 9 : 5.6, fontWeight: 700 as const, color: "#FFFFFF", align: "left" as const, columns: 1, lineHeight: 1.15, role: "headline" as const, continuedOn: null })),
    ],
  };
}

export type PageTemplate = "front" | "inside" | "sports" | "cover" | "blank";
export const templateKind = (templateId: string | null | undefined): PageTemplate =>
  templateId === "tpl-ep-front" ? "front" : templateId === "tpl-ep-city" ? "inside" : templateId === "tpl-ep-sports" ? "sports" : templateId === "tpl-mag-cover" ? "cover" : "front";

/** Builds one page from a template variant (samplePage front/inside, cover, or blank). */
export function templatePage(db: Db, e: EditionX, tpl: PageTemplate, pageNo: number, sectionId: string | null): PageDesign {
  const tenant = db.tenants.find((t) => t.id === e.tenantId);
  const hindi = tenant?.language !== "en-IN";
  const { widthMm, heightMm, columns } = editionSize(db, e);
  const stories = demoStories(db, e.tenantId);
  const masthead = tenant?.name ?? e.title;
  const dl = dateLine(e.date, hindi);
  const uid = Date.now().toString(36);
  if (tpl === "cover") return { ...coverPage({ pageNo, widthMm, heightMm, masthead, dateLine: dl, lines: stories.slice(0, 3).map((s) => s.headline), seed: stories[0]?.seed ?? "cover" }), sectionId };
  if (tpl === "blank") return { id: `page-${pageNo}-${uid}`, pageNo, sectionId, widthMm, heightMm, columns, gutterMm: 4, marginMm: 12, background: "#FFFFFF", isLocal: true, objects: [] };
  const rot = tpl === "sports" ? 6 : tpl === "inside" ? 3 : 0;
  const p = samplePage({ pageNo: tpl === "front" ? 1 : 2, widthMm, heightMm, columns, masthead, dateLine: dl, stories: [...stories.slice(rot), ...stories.slice(0, rot)], sectionId, hindi });
  // samplePage numbers objects by page; re-key so templates applied twice never collide.
  return { ...p, id: `page-${pageNo}-${uid}`, pageNo, isLocal: tpl !== "front", objects: p.objects.map((o, i) => ({ ...o, id: `${o.id}-p${pageNo}-${uid}-${i}`, ...(o.type === "text" && o.role === "pageno" ? { text: hindi ? `पृष्ठ ${pageNo}` : `Page ${pageNo}` } : {}) })) };
}

export function initialDesign(db: Db, e: EditionX): EditionDesign {
  const tenant = db.tenants.find((t) => t.id === e.tenantId);
  const hindi = tenant?.language !== "en-IN";
  const size = editionSize(db, e);
  const sectionIds = db.sections.filter((s) => s.publicationId === e.publicationId).sort((a, b) => a.sortOrder - b.sortOrder).map((s) => s.id);
  if (e.templateId || size.kind === "magazine") {
    const kind = templateKind(e.templateId ?? (size.kind === "magazine" ? "tpl-mag-cover" : null));
    const first: PageTemplate = kind === "cover" ? "cover" : "front";
    const rest: PageTemplate = kind === "front" || kind === "cover" ? "inside" : kind;
    const pages = Array.from({ length: e.pageCount }, (_, i) => templatePage(db, e, i === 0 ? first : rest, i + 1, sectionIds[Math.min(i, sectionIds.length - 1)] ?? null));
    return { editionId: e.id, version: 1, savedAt: new Date().toISOString(), pages };
  }
  return sampleEdition({ editionId: e.id, pageCount: e.pageCount, ...size, masthead: tenant?.name ?? e.title, dateLine: dateLine(e.date, hindi), stories: demoStories(db, e.tenantId), sectionIds, hindi });
}

export function loadDoc(db: Db, e: EditionX): EditionDoc {
  try {
    const raw = window.localStorage.getItem(KEY(e.id));
    if (raw) {
      const doc = JSON.parse(raw) as EditionDoc;
      if (doc.design?.pages?.length) return { ...doc, hidden: doc.hidden ?? [], versions: doc.versions ?? [] };
    }
  } catch {
    // Corrupt storage: start again from the template below.
  }
  return { design: initialDesign(db, e), hidden: [], versions: [] };
}

/** Returns false when the browser refuses to store (quota) so the UI can warn instead of silently losing work. */
export function saveDoc(doc: EditionDoc) {
  try {
    window.localStorage.setItem(KEY(doc.design.editionId), JSON.stringify(doc));
    return true;
  } catch {
    return false;
  }
}

export const hasSavedDoc = (id: string) => typeof window !== "undefined" && window.localStorage.getItem(KEY(id)) !== null;

export interface CreateEditionInput { publicationId: string; zoneId: string; date: string; title: string; pageCount: number; widthMm: number; heightMm: number; columns: number; templateId: string | null }

const sortSections = (db: Db, publicationId: string) =>
  db.sections.filter((s) => s.publicationId === publicationId).sort((a, b) => a.sortOrder - b.sortOrder).forEach((s, i) => { s.sortOrder = i; });

export const epaperService = {
  createEdition: (tenantId: string, input: CreateEditionInput) =>
    request("editions.create", (db) => {
      const e: EditionX = { id: newId("ed"), tenantId, publicationId: input.publicationId, zoneId: input.zoneId, date: input.date, title: input.title, status: "draft", pageCount: input.pageCount, publishedAt: null, reads: 0, widthMm: input.widthMm, heightMm: input.heightMm, columns: input.columns, templateId: input.templateId };
      db.editions.push(e);
      const t = db.tenants.find((x) => x.id === tenantId);
      if (t) t.editionsThisMonth += 1;
      return e.id;
    }),
  setPageCount: (editionId: string, pageCount: number) =>
    request("editions.pages", (db) => { const e = db.editions.find((x) => x.id === editionId); if (e) e.pageCount = pageCount; }, 0),
  /** Step 1 of the simulated publish job (POST /editions/{id}/publish → 202 rendering). */
  startRender: (editionId: string) =>
    request("editions.publish", (db) => { const e = db.editions.find((x) => x.id === editionId) as EditionX | undefined; if (e) { e.status = "rendering"; delete e.renderError; } }, 300),
  finishRender: (editionId: string, ok: boolean, error = "") =>
    request("jobs.render.done", (db) => {
      const e = db.editions.find((x) => x.id === editionId) as EditionX | undefined;
      if (!e) return;
      e.status = ok ? "published" : "failed";
      if (ok) { e.publishedAt = new Date().toISOString(); delete e.renderError; } else e.renderError = error;
    }, 200),
  deleteEdition: (editionId: string) =>
    request("editions.delete", (db) => { db.editions = db.editions.filter((e) => e.id !== editionId); }),

  addSection: (publicationId: string, name: string, color: string) =>
    request("sections.create", (db) => {
      const order = db.sections.filter((s) => s.publicationId === publicationId).length;
      const slug = name.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || `section-${order + 1}`;
      db.sections.push({ id: newId("sec"), publicationId, name: name.trim(), slug, sortOrder: order, color });
    }),
  updateSection: (id: string, patch: Partial<Pick<EditionSection, "name" | "color">>) =>
    request("sections.update", (db) => { const s = db.sections.find((x) => x.id === id); if (s) Object.assign(s, patch); }, 250),
  moveSection: (id: string, dir: -1 | 1) =>
    request("sections.reorder", (db) => {
      const s = db.sections.find((x) => x.id === id);
      if (!s) return;
      const list = db.sections.filter((x) => x.publicationId === s.publicationId).sort((a, b) => a.sortOrder - b.sortOrder);
      const i = list.indexOf(s), j = i + dir;
      if (j < 0 || j >= list.length) return;
      [list[i]!.sortOrder, list[j]!.sortOrder] = [list[j]!.sortOrder, list[i]!.sortOrder];
      sortSections(db, s.publicationId);
    }, 150),
  deleteSection: (id: string) =>
    request("sections.delete", (db) => {
      const s = db.sections.find((x) => x.id === id);
      db.sections = db.sections.filter((x) => x.id !== id);
      if (s) sortSections(db, s.publicationId);
    }),

  addZone: (publicationId: string, name: string, kind: EditionZone["kind"], parentId: string | null) =>
    request("zones.create", (db) => { db.zones.push({ id: newId("zone"), publicationId, name: name.trim(), kind, parentId }); }),
  deleteZone: (id: string) =>
    request("zones.delete", (db) => {
      if (db.zones.some((z) => z.parentId === id)) throw new Error("Remove or move the child editions first");
      if (db.editions.some((e) => e.zoneId === id)) throw new Error("Editions still use this zone");
      db.zones = db.zones.filter((z) => z.id !== id);
    }),
};
