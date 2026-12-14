import * as React from "react";
import { articles, popular, categories as cats, editions, type Db, type Tenant } from "@khabarcloud/mock-data";
import { localeFromLanguage } from "@khabarcloud/i18n";
import type { PuckLikeData, SiteCtx } from "./context";
import * as B from "./blocks";

export type { SiteCtx, PuckLikeData } from "./context";
export * from "./blocks";

type BlockProps = Record<string, unknown>;

/** Block registry: type → renderer + editable fields (consumed by the Puck config in the studio). */
export interface BlockDef {
  label: string;
  group: "Header" | "News" | "Widgets" | "Ads" | "Footer" | "Custom";
  defaults: BlockProps;
  fields: Record<string, { type: "text" | "number" | "select" | "radio" | "textarea"; label: string; options?: { label: string; value: string | number | boolean }[] }>;
  render: (props: BlockProps, ctx: SiteCtx) => React.ReactNode;
}

const s = (v: unknown, d: string) => (typeof v === "string" && v ? v : d);
const n = (v: unknown, d: number) => (typeof v === "number" ? v : d);

export const blockRegistry: Record<string, BlockDef> = {
  Masthead: { label: "Masthead with ear ads", group: "Header", defaults: { showEars: "yes", showDate: "yes" },
    fields: { showEars: { type: "radio", label: "Ear panel ads", options: [{ label: "Show", value: "yes" }, { label: "Hide", value: "no" }] }, showDate: { type: "radio", label: "Date line", options: [{ label: "Show", value: "yes" }, { label: "Hide", value: "no" }] } },
    render: (p, ctx) => <B.MastheadBlock ctx={ctx} showEars={p.showEars !== "no"} showDate={p.showDate !== "no"} /> },
  BreakingTicker: { label: "Breaking news ticker", group: "Header", defaults: { label: "" }, fields: { label: { type: "text", label: "Label (optional)" } }, render: (p, ctx) => <B.BreakingTickerBlock ctx={ctx} label={s(p.label, "")} /> },
  LeadStories: { label: "Lead + featured stories", group: "News", defaults: { count: 7 }, fields: { count: { type: "number", label: "Stories" } }, render: (p, ctx) => <B.LeadStoriesBlock ctx={ctx} count={n(p.count, 7)} /> },
  NewsWithSidebar: { label: "Latest news + sidebar", group: "News", defaults: { title: "" }, fields: { title: { type: "text", label: "Title" } }, render: (p, ctx) => <B.NewsWithSidebarBlock ctx={ctx} title={s(p.title, "")} /> },
  LatestList: { label: "Latest news grid", group: "News", defaults: { title: "", count: 6 }, fields: { title: { type: "text", label: "Title" }, count: { type: "number", label: "Stories" } }, render: (p, ctx) => <B.LatestListBlock ctx={ctx} title={s(p.title, "")} count={n(p.count, 6)} /> },
  CategoryRow: { label: "Category row", group: "News", defaults: { categorySlug: "", count: 4, layout: "grid" },
    fields: { categorySlug: { type: "text", label: "Category slug" }, count: { type: "number", label: "Stories" }, layout: { type: "radio", label: "Layout", options: [{ label: "Grid", value: "grid" }, { label: "List", value: "list" }] } },
    render: (p, ctx) => <B.CategoryRowBlock ctx={ctx} categorySlug={s(p.categorySlug, "")} count={n(p.count, 4)} layout={p.layout === "list" ? "list" : "grid"} /> },
  CategorySections: { label: "Category-wise sections", group: "News", defaults: { count: 4 }, fields: { count: { type: "number", label: "Stories per section" } }, render: (p, ctx) => <B.CategorySectionsBlock ctx={ctx} count={n(p.count, 4)} /> },
  VideoRow: { label: "Video news row", group: "News", defaults: { title: "" }, fields: { title: { type: "text", label: "Title" } }, render: (p, ctx) => <B.VideoRowBlock ctx={ctx} title={s(p.title, "")} /> },
  PhotoGallery: { label: "Photo gallery", group: "News", defaults: { title: "" }, fields: { title: { type: "text", label: "Title" } }, render: (p, ctx) => <B.PhotoGalleryBlock ctx={ctx} title={s(p.title, "")} /> },
  WidgetStrip: { label: "Live TV · Radio · Rashifal · Poll", group: "Widgets", defaults: {}, fields: {}, render: (_p, ctx) => <B.WidgetStripBlock ctx={ctx} /> },
  Newsletter: { label: "Newsletter sign-up", group: "Widgets", defaults: {}, fields: {}, render: (_p, ctx) => <B.NewsletterBlock ctx={ctx} /> },
  AdSlot: { label: "Ad slot", group: "Ads", defaults: { size: "leaderboard" },
    fields: { size: { type: "select", label: "Size", options: ["leaderboard", "mrec", "half-page", "in-article", "sticky-mobile"].map((v) => ({ label: v, value: v })) } },
    render: (p, ctx) => <div className="px-4 py-4"><B.AdSlotBlock ctx={ctx} size={s(p.size, "leaderboard")} /></div> },
  CustomBlock: { label: "Custom block ({{fields}})", group: "Custom", defaults: { html: "{{name}} — {{tagline}}" }, fields: { html: { type: "textarea", label: "Template text" } }, render: (p, ctx) => <B.CustomBlock ctx={ctx} html={s(p.html, "")} /> },
  PluginSlot: { label: "Plugin slot (sandboxed)", group: "Custom", defaults: { plugin: "mandi-bhav", height: 160 }, fields: { plugin: { type: "text", label: "Plugin code" }, height: { type: "number", label: "Height (px)" } }, render: (p, ctx) => <B.PluginSlotBlock ctx={ctx} plugin={s(p.plugin, "mandi-bhav")} height={n(p.height, 160)} /> },
  Footer: { label: "Footer with grievance link", group: "Footer", defaults: { showGrievance: "yes" }, fields: { showGrievance: { type: "radio", label: "Grievance officer link", options: [{ label: "Show", value: "yes" }, { label: "Hide", value: "no" }] } }, render: (p, ctx) => <B.FooterBlock ctx={ctx} showGrievance={p.showGrievance !== "no"} /> },
};

const item = (type: string, i: number, props: BlockProps = {}) => ({ type, props: { id: `${type}-${i}`, ...blockRegistry[type]!.defaults, ...props } });

/** Default home layouts per catalogue theme. Header (masthead, nav) and footer are rendered by the site chrome. */
export function defaultHomeLayout(layoutStyle: "classic" | "magazine" | "compact" | "bold", firstCats: string[]): PuckLikeData {
  const [c1 = "", c2 = "", c3 = ""] = firstCats;
  const presets: Record<string, PuckLikeData["content"]> = {
    classic: [item("LeadStories", 1), item("AdSlot", 2), item("NewsWithSidebar", 3), item("CategoryRow", 4, { categorySlug: c1 }), item("VideoRow", 5), item("CategorySections", 6), item("PhotoGallery", 7), item("WidgetStrip", 8), item("Newsletter", 9)],
    magazine: [item("LeadStories", 1, { count: 5 }), item("PhotoGallery", 2), item("CategoryRow", 3, { categorySlug: c2, layout: "list" }), item("NewsWithSidebar", 4), item("VideoRow", 5), item("Newsletter", 6)],
    compact: [item("NewsWithSidebar", 1), item("AdSlot", 2, { size: "mrec" }), item("CategoryRow", 3, { categorySlug: c1, layout: "list" }), item("CategoryRow", 4, { categorySlug: c3, layout: "list" }), item("WidgetStrip", 5)],
    bold: [item("LeadStories", 1, { count: 3 }), item("LatestList", 2, { count: 9 }), item("AdSlot", 3), item("VideoRow", 4), item("CategorySections", 5), item("Newsletter", 6)],
  };
  return { root: { props: {} }, content: presets[layoutStyle] ?? presets.classic! };
}

export function RenderLayout({ data, ctx }: { data: PuckLikeData; ctx: SiteCtx }) {
  return <>{data.content.map((it) => <React.Fragment key={it.props.id}>{blockRegistry[it.type]?.render(it.props, ctx) ?? null}</React.Fragment>)}</>;
}

/** Builds the block context from the (mock) database for one tenant. */
export function buildSiteCtx(db: Db, tenant: Tenant, opts: { href?: (p: string) => string; img: (seed: string, w?: number) => string; preview?: boolean }): SiteCtx {
  const href = opts.href ?? ((p: string) => p);
  const categoryList = cats(db, tenant.id);
  const latest = articles(db, tenant.id);
  const byCategory: SiteCtx["byCategory"] = {};
  for (const a of latest) (byCategory[a.categoryId] ??= []).push(a);
  const theme = db.themes.find((t) => t.id === tenant.themeId) ?? db.themes[0]!;
  return {
    tenant, theme, locale: localeFromLanguage(tenant.language), categories: categoryList, latest, popular: popular(db, tenant.id),
    breaking: latest.filter((a) => a.isBreaking), videos: latest.filter((a) => a.kind === "video"), galleries: latest.filter((a) => a.kind === "gallery"), byCategory,
    authors: Object.fromEntries(db.authors.filter((a) => a.tenantId === tenant.id).map((a) => [a.id, a])),
    polls: db.polls.filter((p) => p.tenantId === tenant.id), editions: editions(db, tenant.id), widgets: db.widgets.filter((w) => w.tenantId === tenant.id),
    href, img: opts.img, preview: opts.preview,
    articleHref: (a) => href(`/${categoryList.find((c) => c.id === a.categoryId)?.slug ?? "news"}/${a.slug}`),
  };
}

/** CSS custom properties for a theme, applied on the site root (themes are tokens + CSS, never JS). */
export function themeVars(ctx: Pick<SiteCtx, "theme" | "tenant">): React.CSSProperties {
  return { ["--kc-primary" as string]: ctx.tenant.primaryColor || ctx.theme.tokens.primary, ["--kc-radius" as string]: `${ctx.theme.tokens.radius}px` };
}
