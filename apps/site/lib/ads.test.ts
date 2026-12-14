import { describe, expect, it } from "vitest";
import type { Campaign, Creative } from "@khabarcloud/mock-data";
import { getServerDb } from "@khabarcloud/mock-data";
import { eligibleCreatives, pickCreative, recordAdEvent, slotAllowed, unitHash, withUtm, AD_EVENTS_KEY, type AdEvent } from "./ads";

const NOW = new Date("2026-12-10T05:30:00.000Z");
const camp = (id: string, o: Partial<Campaign> = {}): Campaign => ({
  id, tenantId: "t1", advertiserId: "a", name: id, channel: "web", slotCodes: ["mrec"], startAt: "2026-12-01", endAt: "2026-12-31",
  priority: 5, weight: 50, status: "running", impressions: 0, clicks: 0, revenue: 0, budget: 0, creativeIds: [`${id}-cr`], ...o,
});
const cr = (c: Campaign): Creative => ({ id: `${c.id}-cr`, tenantId: c.tenantId, campaignId: c.id, name: c.id, size: "300×250", seed: c.id, clickUrl: "https://adv.example.in/x", altText: c.id });
const data = (...cs: Campaign[]) => ({ campaigns: cs, creatives: cs.map(cr) });

describe("eligibleCreatives", () => {
  it("excludes paused, ended, scheduled, draft, epaper, other slots, other tenants and out-of-window campaigns", () => {
    const d = data(
      camp("ok"), camp("paused", { status: "paused" }), camp("ended", { status: "ended" }), camp("sched", { status: "scheduled" }),
      camp("ep", { channel: "epaper" }), camp("slot", { slotCodes: ["leaderboard"] }), camp("other", { tenantId: "t2" }),
      camp("future", { startAt: "2026-12-11" }), camp("past", { endAt: "2026-12-09" }),
    );
    expect(eligibleCreatives(d, "t1", "mrec", NOW).map((e) => e.campaign.id)).toEqual(["ok"]);
  });
  it("treats the date window as inclusive on both ends", () => {
    const d = data(camp("start", { startAt: "2026-12-10" }), camp("end", { endAt: "2026-12-10" }));
    expect(eligibleCreatives(d, "t1", "mrec", NOW)).toHaveLength(2);
  });
  it("orders by priority, highest first", () => {
    const d = data(camp("low", { priority: 1 }), camp("high", { priority: 9 }));
    expect(eligibleCreatives(d, "t1", "mrec", NOW).map((e) => e.campaign.id)).toEqual(["high", "low"]);
  });
  it("finds the running leaderboard campaign in the fixtures", () => {
    const list = eligibleCreatives(getServerDb(), "t-suryoday", "leaderboard", NOW);
    expect(list.length).toBeGreaterThan(0);
    expect(eligibleCreatives(getServerDb(), "t-suryoday", "in-article", NOW)).toEqual([]); // only an ended campaign targets it
  });
});

describe("pickCreative", () => {
  it("higher priority always wins over a heavier lower-priority campaign", () => {
    const list = eligibleCreatives(data(camp("hi", { priority: 9, weight: 1 }), camp("lo", { priority: 1, weight: 1000 })), "t1", "mrec", NOW);
    for (const r of [0, 0.3, 0.6, 0.999]) expect(pickCreative(list, r)?.campaign.id).toBe("hi");
  });
  it("rotates by weight within the same priority", () => {
    const list = eligibleCreatives(data(camp("a", { weight: 75 }), camp("b", { weight: 25 })), "t1", "mrec", NOW);
    expect(pickCreative(list, 0.1)?.campaign.id).toBe("a");
    expect(pickCreative(list, 0.74)?.campaign.id).toBe("a");
    expect(pickCreative(list, 0.76)?.campaign.id).toBe("b");
    const n = 4000, counts = { a: 0, b: 0 };
    for (let i = 0; i < n; i++) counts[pickCreative(list, unitHash(`req-${i}`))!.campaign.id as "a" | "b"]++;
    expect(counts.a / n).toBeGreaterThan(0.7);
    expect(counts.a / n).toBeLessThan(0.8);
  });
  it("is deterministic for the same seed and falls back to null when nothing is eligible", () => {
    const list = eligibleCreatives(data(camp("a"), camp("b")), "t1", "mrec", NOW);
    expect(pickCreative(list, unitHash("x:mrec"))).toBe(pickCreative(list, unitHash("x:mrec")));
    expect(pickCreative([], 0.5)).toBeNull();
  });
});

describe("helpers", () => {
  it("free plan only serves its 2 slots", () => {
    expect(slotAllowed("free", "leaderboard")).toBe(true);
    expect(slotAllowed("free", "half-page")).toBe(false);
    expect(slotAllowed("starter", "half-page")).toBe(true);
  });
  it("adds utm params without overwriting the advertiser's", () => {
    const u = new URL(withUtm("https://adv.in/x?utm_source=khabarcloud&utm_campaign=own", "c1", "mrec"));
    expect(u.searchParams.get("utm_campaign")).toBe("own");
    expect(u.searchParams.get("utm_medium")).toBe("display");
    expect(u.searchParams.get("utm_content")).toBe("mrec");
    expect(withUtm("/contact", "house", "mrec")).toBe("/contact?utm_source=khabarcloud&utm_medium=display&utm_campaign=house&utm_content=mrec");
  });
  it("records events FIFO capped at 500 with no reader identity", () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    for (let i = 0; i < 510; i++) recordAdEvent(store, { campaignId: "c", creativeId: "cr", slot: "mrec", type: "impression", ts: i, readerId: "r1" } as AdEvent);
    const list = JSON.parse(mem.get(AD_EVENTS_KEY)!) as AdEvent[];
    expect(list).toHaveLength(500);
    expect(list[0]!.ts).toBe(10);
    expect(Object.keys(list[0]!).sort()).toEqual(["campaignId", "creativeId", "slot", "ts", "type"]);
  });
});
