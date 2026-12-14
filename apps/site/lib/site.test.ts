import { describe, expect, it } from "vitest";
import { getServerDb, editionById, tenantBySlug } from "@khabarcloud/mock-data";
import { hotspots } from "@khabarcloud/print-render";
import { shareUrl } from "./share";
import { buildEdition } from "./epaper";
import { rss } from "./feeds";

describe("share URLs (PDF §15)", () => {
  it("builds the documented network URLs with utm_source", () => {
    const u = "https://suryodaytimes.in/khel/ranji-4821";
    expect(shareUrl("whatsapp", u, "रणजी")).toBe(`https://wa.me/?text=${encodeURIComponent("रणजी")}%20${encodeURIComponent(`${u}?utm_source=whatsapp&utm_medium=social`)}`);
    expect(shareUrl("facebook", u, "t")).toMatch(/^https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=.*utm_source%3Dfacebook/);
    expect(shareUrl("x", u, "t")).toMatch(/^https:\/\/x\.com\/intent\/post\?url=.*&text=t$/);
    expect(shareUrl("linkedin", u, "t")).toMatch(/^https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?url=/);
    expect(shareUrl("telegram", u, "t")).toMatch(/^https:\/\/t\.me\/share\/url\?url=.*&text=t$/);
  });
});

describe("e-paper editions", () => {
  const db = getServerDb();
  const tenant = tenantBySlug(db, "suryodaytimes")!;
  const ed = editionById(db, "t-suryoday-ed-0")!;
  it("builds every page with story hotspots linked to published articles", () => {
    const design = buildEdition(db, tenant, ed);
    expect(design.pages).toHaveLength(ed.pageCount);
    const hs = hotspots(design.pages[0]!);
    expect(hs.length).toBeGreaterThan(0);
    for (const h of hs) expect(db.articles.find((a) => a.id === h.articleId)?.status).toBe("published");
  });
  it("city editions keep shared pages and swap local pages", () => {
    const base = buildEdition(db, tenant, ed);
    const other = buildEdition(db, tenant, ed, "t-suryoday-pub-1-z2");
    expect(other.pages[0]).toEqual(base.pages[0]);
    expect(other.pages[4]).not.toEqual(base.pages[4]);
  });
});

describe("feeds", () => {
  it("escapes XML in RSS", () => {
    const db = getServerDb();
    const tenant = tenantBySlug(db, "puneledger")!;
    const a = { ...db.articles.find((x) => x.tenantId === tenant.id && x.status === "published")!, title: "A & B <c>" };
    const out = rss(db, tenant, [a], { title: "T", path: "/", description: "D" });
    expect(out).toContain("A &amp; B &lt;c&gt;");
  });
});
