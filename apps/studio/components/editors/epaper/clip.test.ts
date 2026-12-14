import { describe, expect, it } from "vitest";
import { linkedSpot, withUtm } from "./clip";

describe("clip & share", () => {
  const spots = [
    { headline: "A", url: "http://localhost:4100/city/a?tenant=t", x: 0, y: 0, w: 0.5, h: 0.5 },
    { headline: "B", url: "http://localhost:4100/city/b?tenant=t", x: 0.5, y: 0, w: 0.5, h: 0.5 },
    { headline: "Draft", url: null, x: 0, y: 0.5, w: 1, h: 0.5 },
  ];
  it("links the published story the clip overlaps most", () => {
    expect(linkedSpot({ x: 0.4, y: 0.1, w: 0.4, h: 0.2 }, spots)?.headline).toBe("B");
    expect(linkedSpot({ x: 0, y: 0.6, w: 1, h: 0.3 }, spots)).toBeNull();
  });
  it("appends utm_source to URLs with or without a query", () => {
    expect(withUtm(spots[0]!.url!, "x")).toBe("http://localhost:4100/city/a?tenant=t&utm_source=x&utm_medium=social");
    expect(withUtm("http://localhost:4100/epaper", "copy")).toBe("http://localhost:4100/epaper?utm_source=copy&utm_medium=social");
  });
});
