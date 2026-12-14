import { request } from "@khabarcloud/api-client";
import { newId, type Db, type SiteLayout, type Theme } from "@khabarcloud/mock-data";
import type { PuckLikeData } from "@khabarcloud/theme-blocks";

// Website builder + themes service (PDF §9). Layout versions are rows in db.layouts; theme extras live on the theme record.

export type PageType = SiteLayout["pageType"];
export const pageTypes: PageType[] = ["home", "category", "article", "header", "footer"];

export interface CustomLink { id: string; label: string; url: string; visible: boolean }
export interface ThemeVersion { version: string; at: string; note: string; tokens: Theme["tokens"]; layoutStyle: Theme["layoutStyle"]; css: string }
/** Fields the shared Theme type does not carry yet, stored on the same record (same pattern as admin.ts). */
export type ThemeX = Theme & { css?: string; logoDataUrl?: string; history?: ThemeVersion[]; basedOn?: string };

export const layoutsOf = (db: Db, tenantId: string, pageType: PageType) =>
  db.layouts.filter((l) => l.tenantId === tenantId && l.pageType === pageType).sort((a, b) => b.version - a.version);
export const latestLayout = (db: Db, tenantId: string, pageType: PageType) => layoutsOf(db, tenantId, pageType)[0] ?? null;
export const publishedLayout = (db: Db, tenantId: string, pageType: PageType) => layoutsOf(db, tenantId, pageType).find((l) => l.status === "published") ?? null;

const bumpPatch = (v: string) => {
  const [a = 1, b = 0, c = 0] = v.split(".").map((n) => Number(n) || 0);
  return `${a}.${b}.${c + 1}`;
};

function pushLayout(db: Db, tenantId: string, pageType: PageType, data: unknown, status: SiteLayout["status"], note: string) {
  const version = (latestLayout(db, tenantId, pageType)?.version ?? 0) + 1;
  const row: SiteLayout = { tenantId, pageType, version, status, data: structuredClone(data), savedAt: new Date().toISOString(), note };
  db.layouts.push(row);
  return row;
}

const theme = (db: Db, id: string) => {
  const t = db.themes.find((x) => x.id === id) as ThemeX | undefined;
  if (!t) throw new Error("Theme not found");
  return t;
};

function snapshot(t: ThemeX, note: string) {
  t.history ??= [];
  t.history.unshift({ version: t.version, at: new Date().toISOString(), note, tokens: structuredClone(t.tokens), layoutStyle: t.layoutStyle, css: t.css ?? "" });
  t.history = t.history.slice(0, 30);
}

export const siteService = {
  saveDraft: (tenantId: string, pageType: PageType, data: PuckLikeData, note: string) =>
    request("site.layout.saveDraft", (db) => pushLayout(db, tenantId, pageType, data, "draft", note || "Draft saved")),
  publish: (tenantId: string, pageType: PageType, data: PuckLikeData, note: string) =>
    request("site.layout.publish", (db) => pushLayout(db, tenantId, pageType, data, "published", note || "Published")),
  /** Rollback never rewrites history: it publishes a copy of the old version as the newest version. */
  rollback: (tenantId: string, pageType: PageType, version: number) =>
    request("site.layout.rollback", (db) => {
      const old = layoutsOf(db, tenantId, pageType).find((l) => l.version === version);
      if (!old) throw new Error("Version not found");
      return pushLayout(db, tenantId, pageType, old.data, "published", `Rolled back to v${version}`);
    }),

  saveNavigation: (tenantId: string, order: { id: string; showInMenu: boolean }[], customLinks: CustomLink[], headerData: PuckLikeData) =>
    request("site.navigation.save", (db) => {
      order.forEach((o, i) => {
        const c = db.categories.find((x) => x.id === o.id && x.tenantId === tenantId);
        if (c) { c.sortOrder = i; c.showInMenu = o.showInMenu; }
      });
      const data = { ...headerData, root: { props: { ...headerData.root.props, customLinks } } };
      pushLayout(db, tenantId, "header", data, "published", "Navigation updated");
    }),

  applyTheme: (tenantId: string, themeId: string) =>
    request("themes.apply", (db) => {
      const t = theme(db, themeId);
      const tenant = db.tenants.find((x) => x.id === tenantId);
      if (!tenant) throw new Error("Tenant not found");
      tenant.themeId = t.id;
      tenant.primaryColor = t.tokens.primary;
    }),

  /** Catalogue themes are read-only: customising one creates a tenant-owned copy first. */
  customise: (tenantId: string, themeId: string) =>
    request("themes.customise", (db) => {
      const src = theme(db, themeId);
      if (src.tenantId === tenantId) return src.id;
      const copy: ThemeX = { ...structuredClone(src), id: newId("theme"), tenantId, name: `${src.name} (custom)`, version: "1.0.0", status: "draft", isPremium: false, basedOn: src.id, history: [] };
      db.themes.push(copy);
      return copy.id;
    }),

  saveSettings: (tenantId: string, themeId: string, patch: { tokens: Theme["tokens"]; layoutStyle: Theme["layoutStyle"]; logoDataUrl?: string; css?: string }, note: string) =>
    request("themes.saveSettings", (db) => {
      const t = theme(db, themeId);
      if (t.tenantId !== tenantId) throw new Error("Only your own themes can be edited");
      snapshot(t, note || "Settings saved");
      t.tokens = structuredClone(patch.tokens);
      t.layoutStyle = patch.layoutStyle;
      if (patch.logoDataUrl !== undefined) t.logoDataUrl = patch.logoDataUrl;
      if (patch.css !== undefined) t.css = patch.css;
      t.version = bumpPatch(t.version);
      const tenant = db.tenants.find((x) => x.id === tenantId);
      if (tenant?.themeId === t.id) tenant.primaryColor = t.tokens.primary;
    }),

  rollbackTheme: (tenantId: string, themeId: string, version: string) =>
    request("themes.rollback", (db) => {
      const t = theme(db, themeId);
      if (t.tenantId !== tenantId) throw new Error("Only your own themes can be rolled back");
      const v = t.history?.find((h) => h.version === version);
      if (!v) throw new Error("Version not found");
      snapshot(t, `Before rollback to v${version}`);
      t.tokens = structuredClone(v.tokens);
      t.layoutStyle = v.layoutStyle;
      t.css = v.css;
      t.version = bumpPatch(t.version);
    }),

  importTheme: (tenantId: string, manifest: { name: string; version: string; description?: string; layoutStyle: Theme["layoutStyle"]; tokens: Theme["tokens"]; css?: string; layouts?: Partial<Record<PageType, PuckLikeData>> }) =>
    request("themes.import", (db) => {
      const t: ThemeX = {
        id: newId("theme"), tenantId, name: manifest.name, version: manifest.version, description: manifest.description ?? "Imported theme package", isPremium: false,
        tokens: structuredClone(manifest.tokens), status: "draft", previewHue: 200, layoutStyle: manifest.layoutStyle, css: manifest.css ?? "", history: [],
      };
      db.themes.push(t);
      for (const [pageType, data] of Object.entries(manifest.layouts ?? {})) {
        if (data) pushLayout(db, tenantId, pageType as PageType, data, "draft", `Imported with theme ${manifest.name}`);
      }
      return t.id;
    }, 900),
};
