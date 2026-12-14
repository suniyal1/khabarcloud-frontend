import { z } from "zod";
import { blockRegistry } from "@khabarcloud/theme-blocks";
import type { Db, Tenant } from "@khabarcloud/mock-data";
import { pageTypes, type ThemeX } from "@/lib/services/site";
import { blocksFor } from "./site-blocks";
import { layoutData } from "./site-ctx";
import { MAX_CSS_BYTES } from "./css";

// theme.json manifest (PDF §9): tokens + ordered sections per page type + optional CSS. Data only, never code.

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour like #E11D48");
const knownTypes = new Set([...Object.keys(blockRegistry), ...pageTypes.flatMap((p) => Object.keys(blocksFor(p)))]);
const section = z.object({ type: z.string().refine((t) => knownTypes.has(t), "Unknown block type"), props: z.record(z.string(), z.unknown()).and(z.object({ id: z.string() })) });
const layout = z.object({ root: z.object({ props: z.record(z.string(), z.unknown()) }).default({ props: {} }), content: z.array(section).max(60) });

export const themeManifest = z.object({
  schemaVersion: z.literal(1),
  name: z.string().trim().min(3).max(60),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, "Use semantic versioning, e.g. 1.0.0"),
  description: z.string().max(240).optional(),
  layoutStyle: z.enum(["classic", "magazine", "compact", "bold"]),
  tokens: z.object({ primary: hex, accent: hex, background: hex, text: hex, headingFont: z.string().min(2).max(60), bodyFont: z.string().min(2).max(60), radius: z.number().min(0).max(24) }),
  css: z.string().refine((c) => new Blob([c]).size <= MAX_CSS_BYTES, "CSS is larger than 100 KB").optional(),
  layouts: z.object({ home: layout, category: layout, article: layout, header: layout, footer: layout }).partial().optional(),
}).strict();
export type ThemeManifest = z.infer<typeof themeManifest>;

export function exportManifest(db: Db, tenant: Tenant, theme: ThemeX): ThemeManifest {
  return {
    schemaVersion: 1, name: theme.name, version: theme.version, description: theme.description, layoutStyle: theme.layoutStyle, tokens: theme.tokens,
    ...(theme.css ? { css: theme.css } : {}),
    layouts: Object.fromEntries(pageTypes.map((p) => [p, layoutData(db, tenant, p)])) as ThemeManifest["layouts"],
  };
}
