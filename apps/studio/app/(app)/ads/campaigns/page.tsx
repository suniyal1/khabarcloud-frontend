"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Pause, Play } from "lucide-react";
import { useQuery } from "@khabarcloud/api-client";
import type { Campaign } from "@khabarcloud/mock-data";
import { Button, Card, Dialog, EmptyState, Select, Table, Td, Th, toast } from "@khabarcloud/ui";
import { CampaignForm } from "@/components/business/ads/campaign-form";
import { StatusBadge, todayIso } from "@/components/business/common";
import { setCampaignStatus } from "@/lib/services/ads";
import { useCurrent } from "@/lib/session";
import { useL, inr, num, dateFmt } from "@/lib/i18n";

const statuses: Campaign["status"][] = ["running", "scheduled", "paused", "ended", "draft"];

export default function CampaignsPage() {
  return <React.Suspense fallback={null}><Campaigns /></React.Suspense>;
}

function Campaigns() {
  const L = useL();
  const router = useRouter();
  const params = useSearchParams();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const [status, setStatus] = React.useState("all");
  const [channel, setChannel] = React.useState("all");
  const [creating, setCreating] = React.useState(params.get("new") === "1");
  const { campaigns, advertisers } = useQuery((db) => ({ campaigns: db.campaigns.filter((c) => c.tenantId === tid), advertisers: db.advertisers.filter((a) => a.tenantId === tid) }), [tid]);
  const list = campaigns.filter((c) => (status === "all" || c.status === status) && (channel === "all" || c.channel === channel));
  const toggle = async (c: Campaign) => {
    const action = c.status === "paused" ? "resume" : "pause";
    await setCampaignStatus(tid, c.id, action, todayIso());
    toast(action === "pause" ? L(`Paused "${c.name}"`, `"${c.name}" रोका गया`) : L(`Resumed "${c.name}"`, `"${c.name}" फिर शुरू`));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm"><span className="mb-1 block font-medium">{L("Status", "स्थिति")}</span>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40">
            <option value="all">{L("All statuses", "सभी")}</option>
            {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </label>
        <label className="text-sm"><span className="mb-1 block font-medium">{L("Channel", "चैनल")}</span>
          <Select value={channel} onChange={(e) => setChannel(e.target.value)} className="w-36">
            <option value="all">{L("All", "सभी")}</option><option value="web">{L("Website", "वेबसाइट")}</option><option value="epaper">{L("E-paper", "ई-पेपर")}</option>
          </Select>
        </label>
        <Button className="ml-auto" onClick={() => setCreating(true)} disabled={!advertisers.length}><Plus aria-hidden />{L("New campaign", "नया अभियान")}</Button>
      </div>
      {!advertisers.length && <p className="text-sm text-muted">{L("Add an advertiser first.", "पहले विज्ञापनदाता जोड़ें।")} <Link href="/ads/advertisers" className="text-brand underline">{L("Advertisers", "विज्ञापनदाता")}</Link></p>}
      <Card>
        {list.length ? (
          <Table caption={L("Campaigns", "अभियान")}>
            <thead><tr><Th>{L("Campaign", "अभियान")}</Th><Th>{L("Channel / slots", "चैनल / स्लॉट")}</Th><Th>{L("Dates", "तिथियाँ")}</Th><Th className="text-right">{L("Priority · weight", "प्राथमिकता · वज़न")}</Th><Th>{L("Status", "स्थिति")}</Th><Th className="text-right">{L("Impr. / clicks", "इम्प्रे. / क्लिक")}</Th><Th className="text-right">{L("Budget", "बजट")}</Th><Th><span className="sr-only">{L("Actions", "कार्य")}</span></Th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <Td><Link href={`/ads/campaigns/${c.id}`} className="font-medium hover:text-brand">{c.name}</Link><div className="text-xs text-muted">{advertisers.find((a) => a.id === c.advertiserId)?.name}</div></Td>
                  <Td><div>{c.channel === "web" ? L("Website", "वेबसाइट") : L("E-paper", "ई-पेपर")}</div><div className="text-xs text-muted">{c.slotCodes.join(", ")}</div></Td>
                  <Td className="whitespace-nowrap text-xs">{dateFmt(c.startAt)} → {dateFmt(c.endAt)}</Td>
                  <Td className="text-right tabular-nums">{c.priority} · {c.weight}</Td>
                  <Td><StatusBadge status={c.status} /></Td>
                  <Td className="text-right tabular-nums">{num(c.impressions)} / {num(c.clicks)}</Td>
                  <Td className="text-right tabular-nums">{inr(c.budget)}</Td>
                  <Td className="text-right">
                    {(c.status === "running" || c.status === "scheduled" || c.status === "paused") && (
                      <Button variant="ghost" size="icon" onClick={() => void toggle(c)} aria-label={c.status === "paused" ? L(`Resume ${c.name}`, `${c.name} फिर शुरू करें`) : L(`Pause ${c.name}`, `${c.name} रोकें`)}>
                        {c.status === "paused" ? <Play /> : <Pause />}
                      </Button>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <div className="p-5"><EmptyState title={L("No campaigns match", "कोई अभियान नहीं")} description={L("Change the filters or create a campaign.", "फ़िल्टर बदलें या अभियान बनाएँ।")} /></div>}
      </Card>
      <Dialog open={creating} onOpenChange={setCreating} title={L("New campaign", "नया अभियान")} size="lg">
        <CampaignForm onCancel={() => setCreating(false)} onSaved={(id) => { setCreating(false); router.push(`/ads/campaigns/${id}`); }} />
      </Dialog>
    </div>
  );
}
