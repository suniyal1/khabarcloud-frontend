import { sampleEdition, type EditionDesign } from "@khabarcloud/print-schema";
import { articles, articleUrl, type Db, type Edition, type Tenant } from "@khabarcloud/mock-data";
import { formatDate } from "@khabarcloud/i18n";

/**
 * Page JSON for one published edition (PDF §10, "E-paper 2.0"). In production the render worker stores WebP pages and a hotspot
 * map in R2; here the same page JSON is generated from the tenant's published stories and rendered to SVG on request.
 * City editions reuse the shared pages (1–2) and swap only the local pages (3+).
 */
export function buildEdition(db: Db, tenant: Tenant, edition: Edition, zoneId?: string): EditionDesign {
  const pub = db.publications.find((p) => p.id === edition.publicationId)!;
  const hindi = tenant.language === "hi-IN";
  const list = articles(db, tenant.id).filter((a) => a.kind !== "live");
  const dayOffset = Math.max(0, Math.round((Date.parse("2026-12-10") - Date.parse(edition.date)) / 86_400_000));
  const rotate = <T,>(arr: T[], n: number) => (arr.length ? [...arr.slice(n % arr.length), ...arr.slice(0, n % arr.length)] : arr);
  const stories = rotate(list, dayOffset * 2).map((a) => ({ id: a.id, headline: a.title, excerpt: a.excerpt, seed: a.imageSeed }));
  const sections = db.sections.filter((s) => s.publicationId === pub.id).sort((a, b) => a.sortOrder - b.sortOrder);
  const sectionIds = pub.kind === "magazine" ? [] : sections.flatMap((s, i) => (i === 0 ? [s.id] : [s.id, s.id]));
  const zones = db.zones.filter((z) => z.publicationId === pub.id);
  const home = zones.find((z) => z.id === edition.zoneId) ?? zones[0];
  const zone = zones.find((z) => z.id === zoneId) ?? home;
  const line = (name?: string) => `${formatDate(`${edition.date}T06:00:00.000Z`, hindi ? "hi" : "en")} · ${name ?? tenant.city}`;
  const base = { pageCount: edition.pageCount, widthMm: pub.widthMm, heightMm: pub.heightMm, columns: pub.columns, masthead: pub.name, sectionIds, hindi };
  const shared = sampleEdition({ ...base, editionId: edition.id, stories, dateLine: line(home?.name) });
  const zoneIdx = zone && zone.id !== home?.id ? zones.indexOf(zone) + 1 : 0;
  if (!zoneIdx) return shared;
  const local = sampleEdition({ ...base, editionId: edition.id, stories: rotate(stories, zoneIdx * 5), dateLine: line(zone?.name) });
  return { ...shared, pages: shared.pages.map((p, i) => (p.isLocal ? local.pages[i]! : p)) };
}

export const storyHref = (db: Db, articleId: string) => {
  const a = db.articles.find((x) => x.id === articleId);
  return a ? articleUrl(db, a) : null;
};
