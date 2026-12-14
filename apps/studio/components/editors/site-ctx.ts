"use client";

import { useMemo } from "react";
import { useDb } from "@khabarcloud/api-client";
import { categories as catsOf, type Db, type Tenant, type Theme } from "@khabarcloud/mock-data";
import { buildSiteCtx, defaultHomeLayout, type PuckLikeData } from "@khabarcloud/theme-blocks";
import { useCurrent } from "@/lib/session";
import { art } from "@/lib/i18n";
import { latestLayout, publishedLayout, type CustomLink, type PageType } from "@/lib/services/site";
import { defaultLayoutFor } from "./site-blocks";

/** Builder/preview context: links are inert ("#/path") and the theme can be overridden for previews. */
export function useSiteCtx(theme?: Theme | null) {
  const db = useDb();
  const { tenant } = useCurrent();
  return useMemo(() => {
    if (!tenant) return null;
    const ctx = buildSiteCtx(db, tenant, { img: art, preview: true, href: (p) => `#${p}` });
    return theme ? { ...ctx, theme, tenant: { ...tenant, primaryColor: theme.tokens.primary } } : ctx;
  }, [db, tenant, theme]);
}

const isData = (d: unknown): d is PuckLikeData => !!d && typeof d === "object" && Array.isArray((d as PuckLikeData).content);

export function defaultData(db: Db, tenant: Tenant, pageType: PageType, layoutStyle?: Theme["layoutStyle"]): PuckLikeData {
  if (pageType === "home") {
    const style = layoutStyle ?? db.themes.find((t) => t.id === tenant.themeId)?.layoutStyle ?? "classic";
    return defaultHomeLayout(style, catsOf(db, tenant.id).map((c) => c.slug));
  }
  return defaultLayoutFor(pageType);
}

/** Data for a page type: the given row, else the latest (draft or published) row, else the template default. */
export function layoutData(db: Db, tenant: Tenant, pageType: PageType, which: "latest" | "published" = "latest"): PuckLikeData {
  const row = which === "latest" ? latestLayout(db, tenant.id, pageType) : publishedLayout(db, tenant.id, pageType);
  return isData(row?.data) ? row.data : defaultData(db, tenant, pageType);
}

export const customLinksOf = (d: PuckLikeData) => (Array.isArray(d.root.props.customLinks) ? (d.root.props.customLinks as CustomLink[]) : []);

export const pageTypeLabel = (L: (en: string, hi: string) => string, p: PageType) =>
  ({ home: L("Home page", "होम पेज"), category: L("Category page", "कैटेगरी पेज"), article: L("Article page", "ख़बर पेज"), header: L("Header & menu", "हेडर व मेन्यू"), footer: L("Footer", "फ़ुटर") })[p];
