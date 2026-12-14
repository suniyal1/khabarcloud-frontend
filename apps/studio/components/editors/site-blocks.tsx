"use client";

import * as React from "react";
import type { Config } from "@puckeditor/core";
import { MessageSquare, Share2, ChevronLeft, ChevronRight } from "lucide-react";
import { blockRegistry, themeVars, StoryCard, AdSlotBlock, PopularListBlock, type BlockDef, type SiteCtx } from "@khabarcloud/theme-blocks";
import type { PageType, CustomLink, ThemeX } from "@/lib/services/site";
import { cssFamily } from "./fonts";
import { sanitizeCss } from "./css";

// Page-type block sets for the Puck builder. Shared blocks come from @khabarcloud/theme-blocks; the category,
// article, header and footer page builders add a few site-only blocks defined here (same shape as BlockDef).

type Def = Omit<BlockDef, "group"> & { group: string };
type P = Record<string, unknown>;
const s = (v: unknown, d: string) => (typeof v === "string" && v ? v : d);
const n = (v: unknown, d: number) => (typeof v === "number" ? v : d);
const hi = (ctx: SiteCtx) => ctx.locale === "hi";

const sampleArticle = (ctx: SiteCtx) => ctx.latest.find((a) => a.kind === "story") ?? ctx.latest[0];
const sampleCategory = (ctx: SiteCtx) => ctx.categories[0];

const localBlocks = (links: CustomLink[]): Record<string, Def> => ({
  NavBar: {
    label: "Navigation bar", group: "Header", defaults: { sticky: "yes" },
    fields: { sticky: { type: "radio", label: "Sticky on scroll", options: [{ label: "Yes", value: "yes" }, { label: "No", value: "no" }] } },
    render: (_p, ctx) => {
      const items = [...ctx.categories.filter((c) => c.showInMenu && !c.parentId).map((c) => ({ id: c.id, label: c.name, href: ctx.href(`/${c.slug}`) })), ...links.filter((l) => l.visible).map((l) => ({ id: l.id, label: l.label, href: "#" }))];
      return (
        <nav aria-label="Main" className="border-y border-line bg-[var(--kc-primary)] text-white">
          <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 text-sm font-semibold">
            <li><a href={ctx.href("/")} className="inline-flex min-h-11 items-center px-3 hover:bg-black/15">{hi(ctx) ? "होम" : "Home"}</a></li>
            {items.map((i) => <li key={i.id}><a href={i.href} className="inline-flex min-h-11 items-center whitespace-nowrap px-3 hover:bg-black/15">{i.label}</a></li>)}
          </ul>
        </nav>
      );
    },
  },
  CategoryHeader: {
    label: "Category title + description", group: "Category", defaults: { description: "" },
    fields: { description: { type: "textarea", label: "Description" } },
    render: (p, ctx) => {
      const c = sampleCategory(ctx);
      return (
        <header className="mx-auto max-w-7xl px-4 pt-6">
          <p className="text-xs text-muted">{hi(ctx) ? "होम" : "Home"} / {c?.name}</p>
          <h1 className="mt-1 flex items-center gap-2 font-serif text-3xl font-black"><span className="inline-block h-7 w-2 rounded-sm" style={{ background: c?.color ?? "var(--kc-primary)" }} aria-hidden />{c?.name}</h1>
          {s(p.description, "") && <p className="mt-2 max-w-2xl text-muted">{s(p.description, "")}</p>}
        </header>
      );
    },
  },
  CategoryGrid: {
    label: "Category stories (lead + grid)", group: "Category", defaults: { count: 9, columns: 3 },
    fields: { count: { type: "number", label: "Stories per page" }, columns: { type: "select", label: "Columns", options: [2, 3, 4].map((v) => ({ label: String(v), value: v })) } },
    render: (p, ctx) => {
      const c = sampleCategory(ctx);
      const list = (c && ctx.byCategory[c.id]?.length ? ctx.byCategory[c.id]! : ctx.latest).slice(0, n(p.count, 9));
      const [lead, ...rest] = list;
      const cols = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[n(p.columns, 3)] ?? "sm:grid-cols-3";
      return (
        <section className="mx-auto max-w-7xl px-4 py-6">
          {lead && <div className="mb-8"><StoryCard a={lead} ctx={ctx} variant="hero" /></div>}
          <div className={`grid gap-6 ${cols}`}>{rest.map((a) => <StoryCard key={a.id} a={a} ctx={ctx} />)}</div>
        </section>
      );
    },
  },
  Pagination: {
    label: "Pagination", group: "Category", defaults: {}, fields: {},
    render: (_p, ctx) => (
      <nav aria-label="Pages" className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-6 text-sm">
        <span className="inline-flex min-h-11 items-center gap-1 rounded border border-line px-3 text-muted"><ChevronLeft className="size-4" aria-hidden />{hi(ctx) ? "पिछला" : "Previous"}</span>
        {[1, 2, 3].map((i) => <span key={i} className={`inline-flex size-11 items-center justify-center rounded border ${i === 1 ? "border-[var(--kc-primary)] bg-[var(--kc-primary)] text-white" : "border-line"}`}>{i}</span>)}
        <span className="inline-flex min-h-11 items-center gap-1 rounded border border-line px-3">{hi(ctx) ? "अगला" : "Next"}<ChevronRight className="size-4" aria-hidden /></span>
      </nav>
    ),
  },
  ArticleHeader: {
    label: "Article headline + byline", group: "Article", defaults: { showImage: "yes" },
    fields: { showImage: { type: "radio", label: "Lead image", options: [{ label: "Show", value: "yes" }, { label: "Hide", value: "no" }] } },
    render: (p, ctx) => {
      const a = sampleArticle(ctx);
      if (!a) return <></>;
      return (
        <header className="mx-auto max-w-3xl px-4 pt-6">
          <p className="text-xs font-bold uppercase tracking-wide text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{ctx.categories.find((c) => c.id === a.categoryId)?.name}</p>
          <h1 className="mt-2 font-serif text-3xl font-black leading-tight text-balance sm:text-4xl">{a.title}</h1>
          <p className="mt-3 text-lg text-muted">{a.subtitle}</p>
          <p className="mt-3 text-sm text-muted">{ctx.authors[a.authorId]?.name}</p>
          {p.showImage !== "no" && <img src={ctx.img(a.imageSeed, 1200)} alt={a.imageAlt} width={1200} height={675} className="mt-5 aspect-video w-full rounded-[var(--kc-radius)] object-cover" />}
        </header>
      );
    },
  },
  ArticleBody: {
    label: "Article body", group: "Article", defaults: {}, fields: {},
    render: (_p, ctx) => {
      const a = sampleArticle(ctx);
      const paras = (a?.bodyHtml ?? "").replace(/<[^>]+>/g, "\n").split(/\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 4);
      return <div className="mx-auto max-w-3xl space-y-4 px-4 py-6 text-lg leading-relaxed">{paras.map((t, i) => <p key={i}>{t}</p>)}</div>;
    },
  },
  InArticleAd: {
    label: "In-article ad", group: "Article", defaults: { afterParagraph: 2 },
    fields: { afterParagraph: { type: "number", label: "After paragraph" } },
    render: (_p, ctx) => <div className="mx-auto max-w-3xl px-4 py-2"><AdSlotBlock size="in-article" ctx={ctx} /></div>,
  },
  ShareBar: {
    label: "Share buttons", group: "Article", defaults: {}, fields: {},
    render: (_p, ctx) => (
      <div className="mx-auto flex max-w-3xl flex-wrap gap-2 px-4 py-3">
        {["WhatsApp", "Facebook", "X", hi(ctx) ? "लिंक कॉपी करें" : "Copy link"].map((l) => <span key={l} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-sm"><Share2 className="size-4" aria-hidden />{l}</span>)}
      </div>
    ),
  },
  RelatedStories: {
    label: "Related stories", group: "Article", defaults: { count: 4 },
    fields: { count: { type: "number", label: "Stories" } },
    render: (p, ctx) => {
      const a = sampleArticle(ctx);
      const list = ctx.latest.filter((x) => x.id !== a?.id && x.categoryId === a?.categoryId).slice(0, n(p.count, 4));
      return (
        <section className="mx-auto max-w-3xl px-4 py-6">
          <h2 className="mb-3 border-b-2 border-fg/90 pb-2 font-serif text-xl font-bold">{hi(ctx) ? "संबंधित ख़बरें" : "Related news"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">{(list.length ? list : ctx.latest.slice(1, 5)).map((x) => <StoryCard key={x.id} a={x} ctx={ctx} variant="horizontal" />)}</div>
        </section>
      );
    },
  },
  CommentsPlaceholder: {
    label: "Comments", group: "Article", defaults: {}, fields: {},
    render: (_p, ctx) => (
      <section className="mx-auto max-w-3xl px-4 py-6">
        <h2 className="mb-3 flex items-center gap-2 font-serif text-xl font-bold"><MessageSquare className="size-5" aria-hidden />{hi(ctx) ? "टिप्पणियाँ" : "Comments"}</h2>
        <div className="rounded-[var(--kc-radius)] border border-dashed border-line p-6 text-center text-sm text-muted">{hi(ctx) ? "पाठकों की टिप्पणियाँ यहाँ दिखेंगी (मॉडरेशन के बाद)।" : "Reader comments appear here after moderation."}</div>
      </section>
    ),
  },
  PopularList: {
    label: "Most read list", group: "Article", defaults: {}, fields: {},
    render: (_p, ctx) => <div className="mx-auto max-w-3xl px-4 py-4"><PopularListBlock ctx={ctx} /></div>,
  },
  FooterLinks: {
    label: "Footer link columns", group: "Footer", defaults: { columns: 3 },
    fields: { columns: { type: "select", label: "Columns", options: [2, 3, 4].map((v) => ({ label: String(v), value: v })) } },
    render: (p, ctx) => {
      const cats = ctx.categories.filter((c) => !c.parentId);
      const per = Math.ceil(cats.length / n(p.columns, 3)) || 1;
      return (
        <div className="bg-navy-900 text-white/80">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm" style={{ gridTemplateColumns: `repeat(${n(p.columns, 3)}, minmax(0, 1fr))` }}>
            {Array.from({ length: n(p.columns, 3) }, (_, i) => <ul key={i} className="space-y-2">{cats.slice(i * per, (i + 1) * per).map((c) => <li key={c.id}>{c.name}</li>)}</ul>)}
          </div>
        </div>
      );
    },
  },
});

const pick = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, blockRegistry[k] as Def]));

/** Which blocks each page builder offers. Website pages are sections only — never freeform. */
export function blocksFor(pageType: PageType, links: CustomLink[] = []): Record<string, Def> {
  const local = localBlocks(links);
  const take = (keys: string[]) => Object.fromEntries(keys.map((k) => [k, local[k]!]));
  switch (pageType) {
    case "home": return pick(Object.keys(blockRegistry).filter((k) => k !== "Footer" && k !== "Masthead"));
    case "category": return { ...take(["CategoryHeader", "CategoryGrid", "Pagination"]), ...pick(["AdSlot", "CategoryRow", "LatestList", "Newsletter", "WidgetStrip", "CustomBlock"]) };
    case "article": return { ...take(["ArticleHeader", "ShareBar", "ArticleBody", "InArticleAd", "RelatedStories", "CommentsPlaceholder", "PopularList"]), ...pick(["AdSlot", "Newsletter", "CustomBlock"]) };
    case "header": return { ...pick(["Masthead", "BreakingTicker", "AdSlot"]), ...take(["NavBar"]) };
    case "footer": return { ...pick(["Footer", "Newsletter", "CustomBlock"]), ...take(["FooterLinks"]) };
  }
}

const item = (type: string, i: number, defs: Record<string, Def>, props: P = {}) => ({ type, props: { id: `${type}-${i}`, ...defs[type]!.defaults, ...props } });

export function defaultLayoutFor(pageType: Exclude<PageType, "home">) {
  const d = blocksFor(pageType);
  const content = {
    category: ["CategoryHeader", "AdSlot", "CategoryGrid", "Pagination", "Newsletter"],
    article: ["ArticleHeader", "ShareBar", "ArticleBody", "InArticleAd", "RelatedStories", "CommentsPlaceholder"],
    header: ["Masthead", "NavBar", "BreakingTicker"],
    footer: ["FooterLinks", "Footer"],
  }[pageType].map((t, i) => item(t, i + 1, d));
  return { root: { props: {} }, content };
}

/** Root wrapper: theme tokens become CSS variables and colours; the tenant scope class matches sanitised custom CSS. */
export function ThemeRoot({ ctx, children }: { ctx: SiteCtx; children: React.ReactNode }) {
  const t = ctx.theme.tokens;
  const css = (ctx.theme as ThemeX).css;
  return (
    <div className={`t-${ctx.tenant.id} min-h-full`} style={{ ...themeVars(ctx), background: t.background, color: t.text, fontFamily: cssFamily(t.bodyFont), ["--font-noto-serif" as string]: cssFamily(t.headingFont), ["--font-noto-sans" as string]: cssFamily("Noto Sans Devanagari") }}>
      {css && <style>{sanitizeCss(css, ctx.tenant.id).css}</style>}
      {children}
    </div>
  );
}

export function puckConfigFor(pageType: PageType, ctx: SiteCtx, links: CustomLink[] = []): Config {
  const defs = blocksFor(pageType, links);
  const groups = new Map<string, string[]>();
  const components: Config["components"] = {};
  for (const [type, d] of Object.entries(defs)) {
    groups.set(d.group, [...(groups.get(d.group) ?? []), type]);
    const fields: Record<string, unknown> = {};
    for (const [key, f] of Object.entries(d.fields)) {
      if (type === "CategoryRow" && key === "categorySlug") {
        fields[key] = { type: "select", label: "Category", options: [{ label: "—", value: "" }, ...ctx.categories.map((c) => ({ label: c.name, value: c.slug }))] };
      } else fields[key] = f.options ? { type: f.type, label: f.label, options: f.options } : { type: f.type, label: f.label, ...(f.type === "number" ? { min: 1 } : {}) };
    }
    components[type] = {
      label: d.label, defaultProps: d.defaults, fields: fields as never,
      render: ({ puck: _puck, ...props }: P) => <>{d.render(props, ctx)}</>,
    };
  }
  return {
    components,
    categories: Object.fromEntries([...groups].map(([title, list]) => [title.toLowerCase(), { title, components: list, defaultExpanded: true }])),
    root: { render: ({ children }: { children?: React.ReactNode }) => <ThemeRoot ctx={ctx}>{children}</ThemeRoot> },
  };
}

/** Plain renderer for previews outside Puck (theme preview, overview cards). */
export function RenderBlocks({ pageType, data, ctx, links }: { pageType: PageType; data: { content: { type: string; props: P }[] }; ctx: SiteCtx; links?: CustomLink[] }) {
  const defs = blocksFor(pageType, links);
  return <ThemeRoot ctx={ctx}>{data.content.map((it, i) => <React.Fragment key={String(it.props.id ?? i)}>{defs[it.type]?.render(it.props, ctx) ?? null}</React.Fragment>)}</ThemeRoot>;
}
