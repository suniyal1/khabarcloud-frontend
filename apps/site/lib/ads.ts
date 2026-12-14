import { webAdSlots, type PlanCode } from "@khabarcloud/config";
import type { Campaign, Creative } from "@khabarcloud/mock-data";

// Ad rotation + event log for public web slots (PDF §14). Pure functions; the island in components/islands/ads.tsx uses them.

export type WebSlotCode = (typeof webAdSlots)[number]["code"];
export interface Eligible { campaign: Campaign; creative: Creative }
export interface AdEvent { campaignId: string; creativeId: string; slot: string; type: "impression" | "viewable" | "click"; ts: number }

export const slotDims = (code: WebSlotCode) => webAdSlots.find((s) => s.code === code)!;

/** Free plan sells 2 web slots ("2 slots" in config plans); every paid plan gets all slots. */
const FREE_PLAN_SLOTS: WebSlotCode[] = ["leaderboard", "mrec"];
export const slotAllowed = (plan: PlanCode, slot: WebSlotCode) => plan !== "free" || FREE_PLAN_SLOTS.includes(slot);

/** Running web campaigns of the tenant that target the slot and whose (inclusive, date-only) window covers `now`, highest priority first. */
export function eligibleCreatives(data: { campaigns: Campaign[]; creatives: Creative[] }, tenantId: string, slot: string, now: Date): Eligible[] {
  const day = now.toISOString().slice(0, 10);
  return data.campaigns
    .filter((c) => c.tenantId === tenantId && c.channel === "web" && c.status === "running" && c.slotCodes.includes(slot) && c.startAt.slice(0, 10) <= day && day <= c.endAt.slice(0, 10) && c.weight > 0)
    .sort((a, b) => b.priority - a.priority)
    .flatMap((campaign) => data.creatives.filter((cr) => cr.campaignId === campaign.id && cr.tenantId === tenantId && campaign.creativeIds.includes(cr.id)).map((creative) => ({ campaign, creative })));
}

/** Only the highest-priority tier competes; weight rotates within it. */
export const topTier = (list: Eligible[]) => list.filter((e) => e.campaign.priority === list[0]?.campaign.priority);

/** Deterministic 32-bit FNV-1a hash → [0, 1). */
export function unitHash(seed: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193);
  // murmur3 fmix32: FNV alone skews the high bits for near-identical seeds
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 2 ** 32;
}

/** Weighted pick from the top-priority tier. `r` in [0, 1) — pass unitHash(seed) on the server, Math.random() in the browser. */
export function pickCreative(list: Eligible[], r: number): Eligible | null {
  const tier = topTier(list);
  const total = tier.reduce((s, e) => s + e.campaign.weight, 0);
  let x = r * total;
  for (const e of tier) if ((x -= e.campaign.weight) < 0) return e;
  return tier.at(-1) ?? null;
}

/** Adds utm_medium/campaign/content without overwriting what the advertiser already set. */
export function withUtm(url: string, campaignId: string, slot: string, origin = "https://example.invalid") {
  const u = new URL(url, origin);
  const set = (k: string, v: string) => { if (!u.searchParams.has(k)) u.searchParams.set(k, v); };
  set("utm_source", "khabarcloud"); set("utm_medium", "display"); set("utm_campaign", campaignId); set("utm_content", slot);
  return u.origin === origin ? `${u.pathname}${u.search}` : u.toString();
}

export const AD_EVENTS_KEY = "kc-ad-events";
const CAP = 500;

/** Appends one event (FIFO, capped at 500). Never stores reader identity — only ids, slot, type and time. */
export function recordAdEvent(store: Pick<Storage, "getItem" | "setItem">, e: AdEvent) {
  let list: AdEvent[] = [];
  try { list = JSON.parse(store.getItem(AD_EVENTS_KEY) ?? "[]") as AdEvent[]; if (!Array.isArray(list)) list = []; } catch { list = []; }
  list.push({ campaignId: e.campaignId, creativeId: e.creativeId, slot: e.slot, type: e.type, ts: e.ts });
  try { store.setItem(AD_EVENTS_KEY, JSON.stringify(list.slice(-CAP))); } catch { /* storage full or blocked: drop the event */ }
}
