import { cache } from "react";
import type { SiteCtx } from "@khabarcloud/theme-blocks";
import { getSite, bi, img, NOW_ISO } from "@/lib/tenant";
import { eligibleCreatives, pickCreative, slotAllowed, slotDims, topTier, unitHash, withUtm, type WebSlotCode } from "@/lib/ads";
import { AdIsland } from "@/components/islands/ads";

/** One random seed per server request: every slot on the page picks deterministically from it, and hydration reuses the pick. */
const requestSeed = cache(() => Math.random().toString(36).slice(2));

/** Site-local replacement for the shared AdSlotBlock: real campaign creatives, rotation and viewability (PDF §14). */
export function SiteAd({ ctx, slot, className }: { ctx: SiteCtx; slot: WebSlotCode; className?: string }) {
  const { db, tenant } = getSite(ctx.tenant.slug);
  if (!slotAllowed(tenant.plan, slot)) return null;
  const L = bi(ctx);
  const { w, h } = slotDims(slot);
  const tier = topTier(eligibleCreatives(db, tenant.id, slot, new Date(NOW_ISO)));
  const first = pickCreative(tier, unitHash(`${requestSeed()}:${slot}`));
  const items = tier.map(({ campaign, creative }) => ({
    campaignId: campaign.id, creativeId: creative.id, weight: campaign.weight, src: img(creative.seed, w > 400 ? 1200 : 640),
    alt: creative.altText, title: campaign.name, href: withUtm(creative.clickUrl, campaign.id, slot),
  }));
  return (
    <AdIsland slot={slot} w={w} h={h} locale={ctx.locale} className={className} items={items} initial={first ? tier.indexOf(first) : -1}
      house={{ href: withUtm("/contact", "house", slot), title: L("हमारे साथ विज्ञापन करें", "Advertise with us"), text: L(`${tenant.name} के पाठकों तक पहुँचें`, `Reach ${tenant.name} readers`) }} />
  );
}
