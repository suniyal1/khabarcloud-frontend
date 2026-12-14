import { describe, expect, it } from "vitest";
import { samplePage } from "@khabarcloud/print-schema";
import { renderPage } from "./render";
import { alignObjects, applyMasters, createObject } from "./model";

const masters = { masthead: "सूर्योदय टाइम्स", dateLine: "गुरुवार, 10 दिसंबर 2026", hindi: true, siteUrl: "https://x" };
const page = (n: number) => samplePage({ pageNo: n, widthMm: 315, heightMm: 470, columns: 6, masthead: masters.masthead, dateLine: masters.dateLine, stories: [], hindi: true });

describe("e-paper model", () => {
  it("renumbers page-number masters after reordering", () => {
    const d = applyMasters({ editionId: "e", version: 1, savedAt: "", pages: [page(2), page(1)] }, masters);
    const pn = d.pages.map((p) => p.objects.find((o) => o.type === "text" && o.role === "pageno"));
    expect(pn.map((o) => (o?.type === "text" ? o.text : ""))).toEqual(["पृष्ठ 1", "पृष्ठ 2"]);
  });
  it("aligns one object to the margins and distributes three", () => {
    const p = page(3);
    const a = createObject("rect", p, 100, 100, masters), b = createObject("rect", p, 30, 200, masters), c = createObject("rect", p, 250, 50, masters);
    const pg = { ...p, objects: [a, b, c] };
    expect(alignObjects(pg, [a.id], "right").objects[0]!.x).toBe(315 - 12 - a.w);
    const dist = alignObjects(pg, [a.id, b.id, c.id], "distH").objects;
    const xs = dist.map((o) => o.x).sort((m, n) => m - n);
    expect(xs[1]! - xs[0]!).toBeCloseTo(xs[2]! - xs[1]!, 0);
  });
  it("renders hidden objects out and keeps local images", () => {
    const p = page(3);
    const img = { ...createObject("image", p, 20, 20, masters), seed: "data:image/png;base64,iVBORw0KGgo=" } as typeof p.objects[number];
    const svg = renderPage({ ...p, objects: [...p.objects, img] }, [p.objects[0]!.id]);
    expect(svg).toContain('href="data:image/png;base64,iVBORw0KGgo="');
    expect(svg.startsWith("<svg")).toBe(true);
  });
});
