"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { useQuery } from "@khabarcloud/api-client";
import { csv } from "@khabarcloud/mock-data";
import { Button, Card, EmptyState, Field, Input, Select, Table, Td, Th, toast } from "@khabarcloud/ui";
import { StatusBadge, todayIso } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, inr, num, downloadText } from "@/lib/i18n";

const shiftDays = (iso: string, d: number) => new Date(Date.parse(iso) + d * 86_400_000).toISOString().slice(0, 10);

export default function ReportsPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const today = todayIso();
  const [from, setFrom] = React.useState(shiftDays(today, -29));
  const [to, setTo] = React.useState(today);
  const [channel, setChannel] = React.useState("all");
  const { campaigns, advertisers } = useQuery((db) => ({ campaigns: db.campaigns.filter((c) => c.tenantId === tid), advertisers: db.advertisers.filter((a) => a.tenantId === tid) }), [tid]);
  const invalid = from > to;

  // Campaign totals are prorated by the overlap of the campaign's run with the chosen range (no per-day ad stats in the demo DB).
  const rows = invalid ? [] : campaigns.filter((c) => channel === "all" || c.channel === channel).map((c) => {
    const ranEnd = c.endAt < today ? c.endAt : today;
    const runDays = Math.max(1, (Date.parse(ranEnd) - Date.parse(c.startAt)) / 86_400_000 + 1);
    const s = c.startAt > from ? c.startAt : from, e = ranEnd < to ? ranEnd : to;
    const overlap = Math.max(0, (Date.parse(e) - Date.parse(s)) / 86_400_000 + 1);
    const f = Math.min(1, overlap / runDays);
    const impressions = Math.round(c.impressions * f), clicks = Math.round(c.clicks * f), revenue = Math.round(c.revenue * f);
    return { c, adv: advertisers.find((a) => a.id === c.advertiserId)?.name ?? "", impressions, clicks, revenue };
  }).filter((r) => r.impressions || r.revenue || (r.c.startAt <= to && r.c.endAt >= from));
  const tot = rows.reduce((a, r) => ({ impressions: a.impressions + r.impressions, clicks: a.clicks + r.clicks, revenue: a.revenue + r.revenue }), { impressions: 0, clicks: 0, revenue: 0 });
  const ctr = (cl: number, im: number) => (im ? ((cl / im) * 100).toFixed(2) : "0.00");

  const exportCsv = () => {
    downloadText(`ad-report-${tenant!.slug}-${from}-to-${to}.csv`, csv(rows.map((r) => ({
      campaign: r.c.name, advertiser: r.adv, channel: r.c.channel, slots: r.c.slotCodes.join(" "), status: r.c.status, start: r.c.startAt, end: r.c.endAt,
      impressions: r.impressions, clicks: r.clicks, ctr_percent: ctr(r.clicks, r.impressions), revenue_inr: r.revenue,
    }))));
    toast(L("CSV downloaded", "CSV डाउनलोड हुई"));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field label={L("From", "से")} htmlFor="r-from"><Input id="r-from" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label={L("To", "तक")} htmlFor="r-to" error={invalid ? L("End must be after start", "अंत तिथि आरंभ के बाद हो") : undefined}><Input id="r-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-invalid={invalid} /></Field>
        <Field label={L("Channel", "चैनल")} htmlFor="r-ch"><Select id="r-ch" value={channel} onChange={(e) => setChannel(e.target.value)}><option value="all">{L("All", "सभी")}</option><option value="web">{L("Website", "वेबसाइट")}</option><option value="epaper">{L("E-paper", "ई-पेपर")}</option></Select></Field>
        <div className="flex gap-1">
          {[7, 30, 90].map((d) => <Button key={d} variant="outline" size="sm" onClick={() => { setFrom(shiftDays(today, -(d - 1))); setTo(today); }}>{d}d</Button>)}
        </div>
        <Button className="ml-auto" variant="outline" onClick={exportCsv} disabled={!rows.length}><Download aria-hidden />{L("Export CSV", "CSV निर्यात करें")}</Button>
      </div>
      <Card>
        {rows.length ? (
          <Table caption={L("Campaign report", "अभियान रिपोर्ट")}>
            <thead><tr><Th>{L("Campaign", "अभियान")}</Th><Th>{L("Advertiser", "विज्ञापनदाता")}</Th><Th>{L("Status", "स्थिति")}</Th><Th className="text-right">{L("Impressions", "इम्प्रेशन")}</Th><Th className="text-right">{L("Clicks", "क्लिक")}</Th><Th className="text-right">CTR</Th><Th className="text-right">{L("Revenue", "आय")}</Th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.c.id}><Td className="font-medium">{r.c.name}<div className="text-xs text-muted">{r.c.channel} · {r.c.slotCodes.join(", ")}</div></Td><Td>{r.adv}</Td><Td><StatusBadge status={r.c.status} /></Td>
                  <Td className="text-right tabular-nums">{num(r.impressions)}</Td><Td className="text-right tabular-nums">{num(r.clicks)}</Td><Td className="text-right tabular-nums">{ctr(r.clicks, r.impressions)}%</Td><Td className="text-right tabular-nums">{inr(r.revenue)}</Td></tr>
              ))}
              <tr className="font-semibold"><Td colSpan={3}>{L("Total", "कुल")}</Td><Td className="text-right tabular-nums">{num(tot.impressions)}</Td><Td className="text-right tabular-nums">{num(tot.clicks)}</Td><Td className="text-right tabular-nums">{ctr(tot.clicks, tot.impressions)}%</Td><Td className="text-right tabular-nums">{inr(tot.revenue)}</Td></tr>
            </tbody>
          </Table>
        ) : <div className="p-5"><EmptyState title={L("No campaign activity in this range", "इस अवधि में कोई गतिविधि नहीं")} /></div>}
      </Card>
      <p className="text-xs text-muted">{L("Advertiser invoicing stays offline in v1: export this report and bill from your accounts software.", "v1 में विज्ञापनदाता बिलिंग ऑफ़लाइन है: रिपोर्ट निर्यात कर अपने अकाउंट सॉफ़्टवेयर से बिल बनाएँ।")}</p>
    </div>
  );
}
