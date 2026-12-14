import { describe, expect, it } from "vitest";
import { sampleEdition, pageDesign } from "@khabarcloud/print-schema";
import { renderPageSvg, hotspots } from "./index";

const ed = sampleEdition({ editionId: "e1", pageCount: 3, widthMm: 315, heightMm: 470, columns: 6, masthead: "सूर्योदय टाइम्स", dateLine: "गुरुवार, 10 दिसंबर 2026", hindi: true, sectionIds: ["s1", "s2"],
  stories: Array.from({ length: 8 }, (_, i) => ({ id: `a${i}`, headline: `ख़बर <${i}> & क्षेत्र`, excerpt: "त्रिवेणी ज्ञान", seed: `khel-${i}` })) });

describe("print pipeline", () => {
  it("produces schema-valid pages", () => {
    for (const p of ed.pages) expect(pageDesign.safeParse(p).success).toBe(true);
  });
  it("renders escaped SVG with Devanagari text", () => {
    const svg = renderPageSvg(ed.pages[0]!);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain("सूर्योदय टाइम्स");
    expect(svg).toContain("&lt;0&gt;");
    expect(svg).toContain("AD / विज्ञापन");
  });
  it("exposes story hotspots as page fractions", () => {
    const hs = hotspots(ed.pages[0]!);
    expect(hs.length).toBeGreaterThan(0);
    for (const h of hs) { expect(h.x).toBeGreaterThanOrEqual(0); expect(h.x + h.w).toBeLessThanOrEqual(1.0001); }
  });
  it("is deterministic", () => {
    expect(JSON.stringify(sampleEdition({ ...ed, editionId: "e1", pageCount: 3, widthMm: 315, heightMm: 470, columns: 6, masthead: "सूर्योदय टाइम्स", dateLine: "गुरुवार, 10 दिसंबर 2026", hindi: true, sectionIds: ["s1", "s2"], stories: Array.from({ length: 8 }, (_, i) => ({ id: `a${i}`, headline: `ख़बर <${i}> & क्षेत्र`, excerpt: "त्रिवेणी ज्ञान", seed: `khel-${i}` })) }))).toBe(JSON.stringify(ed));
  });
});
