import { describe, expect, it } from "vitest";
import { buildDb, translateDb, storyTranslations } from "./index";
import { suryodayStories, dainikStories } from "./fixtures/content-hi";
import { ledgerStories } from "./fixtures/content-en";

describe("translations", () => {
  const db = buildDb();

  it("covers every demo story with matching paragraph and tag counts", () => {
    for (const s of [...suryodayStories, ...dainikStories, ...ledgerStories]) {
      const t = storyTranslations[s.slug];
      expect(t, s.slug).toBeDefined();
      expect(t!.paras.length, s.slug).toBe(s.paras.length);
      expect(t!.tags.length, s.slug).toBe(s.tags.length);
      expect(!!t!.quote, s.slug).toBe(!!s.quote);
    }
  });

  it("returns the same reference when the language already matches", () => {
    expect(translateDb(db, "t-suryoday", "hi")).toBe(db);
    expect(translateDb(db, "t-ledger", "en")).toBe(db);
  });

  it("does not mutate the input", () => {
    const before = JSON.stringify(db);
    translateDb(db, "t-suryoday", "en");
    translateDb(db, "t-ledger", "hi");
    expect(JSON.stringify(db)).toBe(before);
  });

  it("translates a Suryoday story, its category, tags, poll and tagline to English", () => {
    const out = translateDb(db, "t-suryoday", "en");
    const a = out.articles.find((x) => x.id === "t-suryoday-a-1")!;
    expect(a.slug).toBe("ranji-4821");
    expect(a.title).toBe("Ranji Trophy: Madhya Pradesh beat Bengal by six wickets at Holkar Stadium");
    expect(a.language).toBe("en-IN");
    expect(a.bodyHtml).toContain("<h2>Ranji Trophy</h2>");
    expect(a.excerpt).toBe(storyTranslations["ranji-4821"]!.paras[0]!.slice(0, 180));
    expect(out.categories.find((c) => c.id === "t-suryoday-cat-khel")!.name).toBe("Sports");
    expect(a.tagIds.map((id) => out.tags.find((t) => t.id === id)!.name)).toEqual(["Cricket", "Ranji Trophy"]);
    expect(out.tenants.find((t) => t.id === "t-suryoday")!.tagline).toBe("The true voice of Malwa");
    expect(out.tenants.find((t) => t.id === "t-suryoday")!.name).toBe("सूर्योदय टाइम्स");
    expect(out.polls.find((p) => p.id === "t-suryoday-poll-2")!.options.map((o) => o.label)).toEqual(["Yes", "No"]);
    const gallery = out.articles.find((x) => x.slug === "chappan-dukan-food-festival-photos")!.gallery;
    expect(gallery[0]!.caption).toBe("Festival snapshot 1");
    const live = out.articles.find((x) => x.slug === "sheetlahar-alert-live")!.liveUpdates;
    expect(live.every((u) => /^[\x00-\x7F]+$/.test(u.text))).toBe(true);
  });

  it("translates a Pune Ledger story to Hindi", () => {
    const out = translateDb(db, "t-ledger", "hi");
    const a = out.articles.find((x) => x.slug === "pune-metro-line-3-hinjewadi-trial")!;
    expect(a.title).toBe(storyTranslations["pune-metro-line-3-hinjewadi-trial"]!.title);
    expect(a.language).toBe("hi-IN");
    expect(out.tenants.find((t) => t.id === "t-ledger")!.tagline).toBe("पुणे, हर सुबह");
    expect(out.categories.find((c) => c.id === "t-ledger-cat-city")!.name).toBe("शहर");
  });

  it("leaves other tenants untouched", () => {
    const out = translateDb(db, "t-suryoday", "en");
    const pick = (d: typeof db) => [d.articles, d.categories, d.tags, d.polls, d.tenants].map((list) => list.filter((x) => (("tenantId" in x ? x.tenantId : x.id) !== "t-suryoday")));
    const [a, b] = [pick(db), pick(out)];
    a.forEach((list, i) => list.forEach((x, j) => expect(b[i]![j]).toBe(x)));
    expect(out.comments).toBe(db.comments);
  });

  it("leaves an article alone once an editor has changed its headline", () => {
    const edited = { ...db, articles: db.articles.map((a) => (a.slug === "ranji-4821" ? { ...a, title: "नया शीर्षक" } : a)) };
    expect(translateDb(edited, "t-suryoday", "en").articles.find((a) => a.slug === "ranji-4821")!.title).toBe("नया शीर्षक");
  });
});
