"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@khabarcloud/api-client";
import { campaignInput, type Campaign, type CampaignInput } from "@khabarcloud/mock-data";
import { Button, Checkbox, Field, Input, Select, toast } from "@khabarcloud/ui";
import { saveCampaign } from "@/lib/services/ads";
import { slotAllowed } from "@/components/business/ads/ad-bits";
import { todayIso } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";

const formSchema = campaignInput.refine((v) => v.endAt >= v.startAt, { path: ["endAt"], message: "End date must be on or after the start date" });

export function CampaignForm({ initial, onSaved, onCancel }: { initial?: Campaign; onSaved: (id: string) => void; onCancel?: () => void }) {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const { advertisers, slots } = useQuery((db) => ({ advertisers: db.advertisers.filter((a) => a.tenantId === tid), slots: db.adSlots.filter((s) => s.tenantId === tid) }), [tid]);
  const today = todayIso();
  const [v, setV] = React.useState<CampaignInput>(initial
    ? { name: initial.name, advertiserId: initial.advertiserId, channel: initial.channel, slotCodes: initial.slotCodes, startAt: initial.startAt, endAt: initial.endAt, priority: initial.priority, weight: initial.weight, budget: initial.budget }
    : { name: "", advertiserId: advertisers[0]?.id ?? "", channel: "web", slotCodes: [], startAt: today, endAt: today, priority: 5, weight: 50, budget: 10000 });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState<"save" | "draft" | null>(null);
  const set = <K extends keyof CampaignInput>(k: K, val: CampaignInput[K]) => setV((p) => ({ ...p, [k]: val }));

  const submit = async (draft: boolean) => {
    const r = formSchema.safeParse(v);
    const blocked = v.slotCodes.find((c) => !slotAllowed(tenant!.plan, c, v.channel).ok);
    const errs: Record<string, string> = r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]));
    if (blocked) errs.slotCodes = L(`"${blocked}" is not available on your plan`, `"${blocked}" आपके प्लान में उपलब्ध नहीं`);
    setErrors(errs);
    if (!r.success || blocked) return;
    setBusy(draft ? "draft" : "save");
    const id = await saveCampaign(tid, r.data, today, { id: initial?.id, draft });
    setBusy(null);
    toast(draft ? L("Saved as draft", "ड्राफ़्ट सहेजा गया") : L("Campaign saved", "अभियान सहेजा गया"));
    onSaved(id);
  };

  const channelSlots = slots.filter((s) => s.channel === v.channel);
  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(false); }} noValidate className="grid gap-4 sm:grid-cols-2">
      <Field label={L("Campaign name", "अभियान का नाम")} htmlFor="c-name" error={errors.name} required className="sm:col-span-2">
        <Input id="c-name" value={v.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} />
      </Field>
      <Field label={L("Advertiser", "विज्ञापनदाता")} htmlFor="c-adv" error={errors.advertiserId} required hint={<Link href="/ads/advertisers" className="underline">{L("Manage advertisers", "विज्ञापनदाता प्रबंधित करें")}</Link>}>
        <Select id="c-adv" value={v.advertiserId} onChange={(e) => set("advertiserId", e.target.value)} aria-invalid={!!errors.advertiserId}>
          <option value="">{L("Pick an advertiser", "विज्ञापनदाता चुनें")}</option>
          {advertisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
      </Field>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">{L("Channel", "चैनल")}</legend>
        <div className="flex gap-4">
          {(["web", "epaper"] as const).map((ch) => (
            <label key={ch} className="inline-flex min-h-10 items-center gap-2 text-sm">
              <input type="radio" name="channel" checked={v.channel === ch} onChange={() => setV((p) => ({ ...p, channel: ch, slotCodes: [] }))} className="size-4 accent-[var(--color-brand)]" />
              {ch === "web" ? L("Website", "वेबसाइट") : L("E-paper", "ई-पेपर")}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-1.5 sm:col-span-2" aria-describedby="slots-err">
        <legend className="text-sm font-medium">{L("Slots", "स्लॉट")} <span className="text-brand" aria-hidden>*</span></legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {channelSlots.map((s) => {
            const gate = slotAllowed(tenant!.plan, s.code, s.channel);
            return (
              <div key={s.code} className="flex flex-wrap items-center gap-2">
                {gate.ok
                  ? <Checkbox id={`slot-${s.code}`} checked={v.slotCodes.includes(s.code)} onChange={(on) => set("slotCodes", on ? [...v.slotCodes, s.code] : v.slotCodes.filter((c) => c !== s.code))} label={<span>{s.name} <span className="text-xs text-muted">({s.size})</span></span>} />
                  : <span className="inline-flex min-h-8 items-center gap-2 text-sm text-muted"><input type="checkbox" disabled className="size-4" aria-label={s.name} />{s.name} <span className="text-xs">— {L(gate.en!, gate.hi!)}</span></span>}
              </div>
            );
          })}
        </div>
        {errors.slotCodes && <p id="slots-err" className="text-xs text-danger" role="alert">{errors.slotCodes}</p>}
      </fieldset>
      <Field label={L("Start date", "आरंभ तिथि")} htmlFor="c-start" error={errors.startAt} required>
        <Input id="c-start" type="date" value={v.startAt} onChange={(e) => set("startAt", e.target.value)} />
      </Field>
      <Field label={L("End date", "समाप्ति तिथि")} htmlFor="c-end" error={errors.endAt} required>
        <Input id="c-end" type="date" value={v.endAt} onChange={(e) => set("endAt", e.target.value)} aria-invalid={!!errors.endAt} />
      </Field>
      <Field label={L("Priority (1–10)", "प्राथमिकता (1–10)")} htmlFor="c-pri" error={errors.priority} hint={L("Higher priority wins a slot first.", "ऊँची प्राथमिकता को स्लॉट पहले मिलता है।")}>
        <Input id="c-pri" type="number" min={1} max={10} value={v.priority} onChange={(e) => set("priority", Number(e.target.value))} aria-invalid={!!errors.priority} />
      </Field>
      <Field label={L("Rotation weight (1–100)", "रोटेशन वज़न (1–100)")} htmlFor="c-wt" error={errors.weight} hint={L("Share among campaigns of equal priority.", "समान प्राथमिकता वाले अभियानों में हिस्सा।")}>
        <Input id="c-wt" type="number" min={1} max={100} value={v.weight} onChange={(e) => set("weight", Number(e.target.value))} aria-invalid={!!errors.weight} />
      </Field>
      <Field label={L("Budget (₹)", "बजट (₹)")} htmlFor="c-budget" error={errors.budget}>
        <Input id="c-budget" type="number" min={0} step={500} value={v.budget} onChange={(e) => set("budget", Number(e.target.value))} aria-invalid={!!errors.budget} />
      </Field>
      <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel}>{L("Cancel", "रद्द करें")}</Button>}
        <Button type="button" variant="outline" loading={busy === "draft"} onClick={() => void submit(true)}>{L("Save draft", "ड्राफ़्ट सहेजें")}</Button>
        <Button type="submit" loading={busy === "save"}>{initial ? L("Save changes", "बदलाव सहेजें") : L("Create campaign", "अभियान बनाएँ")}</Button>
      </div>
    </form>
  );
}
