"use client";

import * as React from "react";
import { Download } from "lucide-react";
import { plans } from "@khabarcloud/config";
import { csv, sumStats } from "@khabarcloud/mock-data";
import { Button, Card, CardBody, CardHeader, PageHeader, Select, StatCard, Table, Td, Th, toast } from "@khabarcloud/ui";
import { BarsChart, TrendChart } from "@/components/charts";
import { planPrice, useAdmin } from "@/components/business/admin/shell";
import { useL, compact, inr, num, downloadText } from "@/lib/i18n";

export default function PlatformAnalytics() {
  const { db } = useAdmin();
  const L = useL();
  const [days, setDays] = React.useState(30);
  const rows = (db.stats.platform ?? []).slice(-days);
  const total = sumStats(db, "platform", days);
  const ctr = total.adImpressions ? ((total.adClicks / total.adImpressions) * 100).toFixed(2) : "0";
  const mrrByPlan = plans.filter((p) => p.priceMonthly > 0).map((p) => ({
    plan: p.name,
    mrr: db.subscriptions.filter((s) => s.plan === p.code && (s.status === "active" || s.status === "past_due")).reduce((a, s) => a + planPrice(s.plan, s.interval, plans), 0),
  }));
  const top = [...db.tenants].sort((a, b) => b.monthlyViews - a.monthlyViews);
  const exportCsv = () => {
    downloadText(`platform-traffic-${days}d.csv`, csv(rows.map((r) => ({ ...r }))));
    toast(L("CSV exported", "CSV डाउनलोड हुई"));
  };
  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Platform analytics", "प्लेटफ़ॉर्म एनालिटिक्स")}
        actions={<>
          <label className="sr-only" htmlFor="range">{L("Date range", "अवधि")}</label>
          <Select id="range" value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-36">
            <option value={7}>{L("Last 7 days", "पिछले 7 दिन")}</option><option value={30}>{L("Last 30 days", "पिछले 30 दिन")}</option><option value={90}>{L("Last 90 days", "पिछले 90 दिन")}</option>
          </Select>
          <Button variant="outline" onClick={exportCsv}><Download aria-hidden />CSV</Button>
        </>} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={L("Page views", "पेज व्यू")} value={compact(total.views)} />
        <StatCard label={L("Readers", "पाठक")} value={compact(total.readers)} />
        <StatCard label={L("E-paper reads", "ई-पेपर पठन")} value={compact(total.epaperReads)} />
        <StatCard label={L("Ad CTR (all tenants)", "विज्ञापन CTR (सभी)")} value={`${ctr}%`} hint={`${compact(total.adImpressions)} ${L("impressions", "इम्प्रेशन")}`} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card><CardHeader title={L("Traffic", "ट्रैफ़िक")} /><CardBody>
          <TrendChart data={rows.map((r) => ({ date: r.date.slice(5), views: r.views, epaper: r.epaperReads }))} x="date" series={[{ key: "views", label: L("Page views", "पेज व्यू") }, { key: "epaper", label: L("E-paper reads", "ई-पेपर पठन") }]} summary={L("Daily platform traffic", "दैनिक प्लेटफ़ॉर्म ट्रैफ़िक")} />
        </CardBody></Card>
        <Card><CardHeader title={L("MRR by plan", "प्लान अनुसार मासिक आय")} /><CardBody>
          <BarsChart data={mrrByPlan} x="plan" series={[{ key: "mrr", label: "MRR ₹" }]} summary={L("Monthly recurring revenue per plan", "प्रति प्लान मासिक आय")} />
        </CardBody></Card>
      </div>
      <Card className="mt-6">
        <CardHeader title={L("Tenants by monthly views", "मासिक व्यू अनुसार टेनेंट")} />
        <Table caption={L("Tenant usage", "टेनेंट उपयोग")}>
          <thead><tr><Th>{L("Publication", "प्रकाशन")}</Th><Th>{L("Plan", "प्लान")}</Th><Th className="text-right">{L("Monthly views", "मासिक व्यू")}</Th><Th className="text-right">{L("Storage", "स्टोरेज")}</Th><Th className="text-right">{L("Seats", "सीटें")}</Th><Th className="text-right">MRR</Th></tr></thead>
          <tbody>{top.map((t) => {
            const s = db.subscriptions.find((x) => x.tenantId === t.id);
            return (
              <tr key={t.id}><Td className="font-medium">{t.name}</Td><Td className="capitalize">{t.plan}</Td><Td className="text-right tabular-nums">{num(t.monthlyViews)}</Td><Td className="text-right tabular-nums">{(t.storageUsedMb / 1024).toFixed(1)} GB</Td><Td className="text-right tabular-nums">{t.seatsUsed}</Td><Td className="text-right tabular-nums">{s && s.status !== "trialing" && s.status !== "canceled" ? inr(planPrice(s.plan, s.interval, plans)) : "—"}</Td></tr>
            );
          })}</tbody>
        </Table>
      </Card>
    </>
  );
}
