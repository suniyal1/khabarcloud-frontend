// @vitest-environment jsdom
import { it, expect } from "vitest";
import { render } from "@testing-library/react";

import { buildDb } from "@khabarcloud/mock-data";
import { buildSiteCtx } from "@khabarcloud/theme-blocks";
import { puckConfigFor, defaultLayoutFor } from "./site-blocks";
import { defaultData } from "./site-ctx";
import { pageTypes } from "@/lib/services/site";
import { themeManifest } from "./theme-schema";
import { initialDesign, type EditionX } from "@/lib/services/epaper";

it("renders every page type through Puck Render and builds editions from templates", async () => {
  Object.assign(globalThis, { ResizeObserver: class { observe() {} unobserve() {} disconnect() {} } });
  const { Render } = await import("@puckeditor/core");
  const db = buildDb();
  const t = db.tenants[0]!;
  const ctx = buildSiteCtx(db, t, { img: (s) => `/art/${s}`, preview: true, href: (p) => "#" + p });
  for (const p of pageTypes) {
    const data = defaultData(db, t, p);
    const { container } = render(<Render config={puckConfigFor(p, ctx)} data={data as never} />);
    expect(container.innerHTML.length).toBeGreaterThan(100);
  }
  const ok = themeManifest.safeParse({ schemaVersion: 1, name: "Test theme", version: "1.0.0", layoutStyle: "classic", tokens: { primary: "#E11D48", accent: "#F59E0B", background: "#FFFFFF", text: "#111111", headingFont: "Noto Serif Devanagari", bodyFont: "Noto Sans Devanagari", radius: 4 }, layouts: { article: defaultLayoutFor("article") } });
  expect(ok.success).toBe(true);
  for (const e of db.editions.slice(0, 3).concat(db.editions.filter((x) => x.id.includes("mag")))) {
    const d = initialDesign(db, e as EditionX);
    expect(d.pages.length).toBe(e.pageCount);
  }
  const d2 = initialDesign(db, { ...db.editions[0]!, templateId: "tpl-ep-sports", pageCount: 4 } as EditionX);
  expect(new Set(d2.pages.flatMap((p) => p.objects.map((o) => o.id))).size).toBe(d2.pages.flatMap((p) => p.objects).length);
});
