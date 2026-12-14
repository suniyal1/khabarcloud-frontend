import { request } from "@khabarcloud/api-client";
import { newId, type Advertiser, type Campaign, type CampaignInput, type Creative } from "@khabarcloud/mock-data";

// Ads module service (PDF §14). All writes are simulated against the local demo DB.

export type AdvertiserInput = Omit<Advertiser, "id" | "tenantId">;

export const saveAdvertiser = (tenantId: string, input: AdvertiserInput, id?: string) =>
  request("ads.advertiser.save", (db) => {
    const existing = id ? db.advertisers.find((a) => a.id === id && a.tenantId === tenantId) : null;
    if (existing) Object.assign(existing, input);
    else db.advertisers.unshift({ id: newId("adv"), tenantId, ...input });
  });

export const deleteAdvertiser = (tenantId: string, id: string) =>
  request("ads.advertiser.delete", (db) => {
    if (db.campaigns.some((c) => c.advertiserId === id && (c.status === "running" || c.status === "scheduled"))) throw new Error("Advertiser has running or scheduled campaigns");
    db.advertisers = db.advertisers.filter((a) => !(a.id === id && a.tenantId === tenantId));
  });

/** Status a campaign gets from its dates when it is not paused or a draft. */
export function dateStatus(startAt: string, endAt: string, today: string): Campaign["status"] {
  if (endAt < today) return "ended";
  if (startAt > today) return "scheduled";
  return "running";
}

export const saveCampaign = (tenantId: string, input: CampaignInput, today: string, opts: { id?: string; draft?: boolean } = {}) =>
  request("ads.campaign.save", (db) => {
    const existing = opts.id ? db.campaigns.find((c) => c.id === opts.id && c.tenantId === tenantId) : null;
    const status = opts.draft ? "draft" : existing?.status === "paused" ? "paused" : dateStatus(input.startAt, input.endAt, today);
    if (existing) {
      Object.assign(existing, input, { status });
      return existing.id;
    }
    const id = newId("camp");
    db.campaigns.unshift({ id, tenantId, ...input, status, impressions: 0, clicks: 0, revenue: 0, creativeIds: [] });
    return id;
  });

export const setCampaignStatus = (tenantId: string, id: string, action: "pause" | "resume", today: string) =>
  request("ads.campaign.status", (db) => {
    const c = db.campaigns.find((x) => x.id === id && x.tenantId === tenantId);
    if (!c) throw new Error("Campaign not found");
    c.status = action === "pause" ? "paused" : dateStatus(c.startAt, c.endAt, today);
  }, 300);

export const deleteCampaign = (tenantId: string, id: string) =>
  request("ads.campaign.delete", (db) => {
    db.campaigns = db.campaigns.filter((c) => !(c.id === id && c.tenantId === tenantId));
    db.creatives = db.creatives.filter((c) => c.campaignId !== id);
    db.bookings = db.bookings.filter((b) => b.campaignId !== id);
  });

export const addCreative = (tenantId: string, campaignId: string, input: Omit<Creative, "id" | "tenantId" | "campaignId">) =>
  request("ads.creative.upload", (db) => {
    const id = newId("cr");
    db.creatives.push({ id, tenantId, campaignId, ...input });
    db.campaigns.find((c) => c.id === campaignId)?.creativeIds.push(id);
  }, 900);

export const updateCreative = (id: string, patch: Partial<Pick<Creative, "clickUrl" | "altText" | "name">>) =>
  request("ads.creative.update", (db) => { Object.assign(db.creatives.find((c) => c.id === id) ?? {}, patch); }, 250);

export const removeCreative = (campaignId: string, id: string) =>
  request("ads.creative.delete", (db) => {
    db.creatives = db.creatives.filter((c) => c.id !== id);
    const camp = db.campaigns.find((c) => c.id === campaignId);
    if (camp) camp.creativeIds = camp.creativeIds.filter((x) => x !== id);
  }, 250);

export const setRateCard = (tenantId: string, slotId: string, rateCard: number) =>
  request("ads.slot.rate", (db) => {
    const s = db.adSlots.find((x) => x.id === slotId && x.tenantId === tenantId);
    if (s) s.rateCard = rateCard;
  }, 250);

export const bookSlot = (tenantId: string, input: { campaignId: string; slotCode: string; date: string; editionZone: string }) =>
  request("ads.booking.create", (db) => {
    if (db.bookings.some((b) => b.tenantId === tenantId && b.slotCode === input.slotCode && b.date === input.date && b.editionZone === input.editionZone)) throw new Error("Slot already booked for this date");
    db.bookings.push({ id: newId("bk"), tenantId, ...input });
  }, 350);

export const cancelBooking = (id: string) => request("ads.booking.cancel", (db) => { db.bookings = db.bookings.filter((b) => b.id !== id); }, 300);

/** Deterministic per-day split of a campaign's totals for charts and reports (stats are not stored per day). */
export function campaignDaily(c: Campaign, days: { date: string }[]) {
  const live = days.filter((d) => d.date >= c.startAt && d.date <= c.endAt);
  const n = Math.max(1, live.length);
  return days.map((d, i) => {
    const on = d.date >= c.startAt && d.date <= c.endAt;
    const wobble = 0.8 + ((i * 37) % 40) / 100;
    const imp = on ? Math.round((c.impressions / n) * wobble) : 0;
    return { date: d.date.slice(5), impressions: imp, clicks: on ? Math.round((c.clicks / n) * wobble) : 0 };
  });
}
