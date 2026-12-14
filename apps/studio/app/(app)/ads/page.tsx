"use client";

import Link from "next/link";
import { IndianRupee, Eye, MousePointerClick, Percent } from "lucide-react";
import { useQuery } from "@khabarcloud/api-client";
import { sumStats } from "@khabarcloud/mock-data";
import { Card, CardBody, CardHeader, StatCard, Table, Th, Td, buttonVariants, EmptyState } from "@khabarcloud/ui";
import { TrendChart, BarsChart, DonutChart } from "@/components/charts";
import { StatusBadge } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, inr, compact, num } from "@/lib/i18n";

export default function AdsOverview() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const data = useQuery((db) => {
    const rows = (db.stats[tid] ?? []).slice(-30);
    const now = sumStats(db, tid, 30);
    const prevRows = (db.stats[tid] ?? []).slice(-60, -30);
    const prevRev = prevRows.reduce((a, r) => a + r.revenue, 0);
    const campaigns = db.campaigns.filter((c) => c.tenantId === tid);
    return { rows, now, prevRev, campaigns, advertisers: db.advertisers.filter((a) => a.tenantId === tid) };
  }, [tid]);
  const ctr = data.now.adImpressions ? (data.now.adClicks / data.now.adImpressions) * 100 : 0;
  const delta = data.prevRev ? ((data.now.revenue - data.prevRev) / data.prevRev) * 100 : 0;
  const chartRows = data.rows.map((r) => ({ date: r.date.slice(5), revenue: r.revenue, impressions: r.adImpressions, clicks: r.adClicks }));
  const byStatus = ["running", "scheduled", "paused", "ended", "draft"].map((s) => ({ name: s, value: data.campaigns.filter((c) => c.status === s).length })).filter((x) => x.value);
  const total = byStatus.reduce((a, b) => a + b.value, 0) || 1;
  const top = [...data.campaigns].sort((a, b) => b.impressions - a.impressions).slice(0, 5);

  return (
    <div className="space-y-6">
      {tenant!.plan === "free" && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {L("Free plan: 2 web slots (leaderboard and 300×250), no in-article ads and no e-paper booking.", "फ़्री प्लान: 2 वेब स्लॉट (लीडरबोर्ड व 300×250), लेख के भीतर विज्ञापन और ई-पेपर बुकिंग नहीं।")}{" "}
          <Link href="/billing/plans" className="font-semibold underline">{L("Upgrade", "अपग्रेड करें")}</Link>
        </p>
      )}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label={L("Ad revenue (30 days, mock)", "विज्ञापन आय (30 दिन)")} value={inr(data.now.revenue)} icon={<IndianRupee />} delta={{ value: `${Math.abs(delta).toFixed(1)}%`, up: delta >= 0 }} hint={L("vs previous 30 days", "पिछले 30 दिन से")} />
        <StatCard label={L("Impressions", "इम्प्रेशन")} value={compact(data.now.adImpressions)} icon={<Eye />} />
        <StatCard label={L("Clicks", "क्लिक")} value={compact(data.now.adClicks)} icon={<MousePointerClick />} />
        <StatCard label="CTR" value={`${ctr.toFixed(2)}%`} icon={<Percent />} />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={L("Revenue per day", "प्रतिदिन आय")} description={L("Direct-sold + AdSense fill, last 30 days", "सीधी बिक्री + AdSense, पिछले 30 दिन")} />
          <CardBody><TrendChart data={chartRows} x="date" series={[{ key: "revenue", label: L("Revenue (₹)", "आय (₹)") }]} summary={L(`Ad revenue over 30 days totals ${inr(data.now.revenue)}`, `30 दिन की कुल आय ${inr(data.now.revenue)}`)} /></CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Campaigns by status", "स्थिति अनुसार अभियान")} />
          <CardBody>
            {byStatus.length ? <DonutChart data={byStatus.map((b) => ({ name: b.name, value: Math.round((b.value / total) * 100) }))} summary={byStatus.map((b) => `${b.name}: ${b.value}`).join(", ")} /> : <EmptyState title={L("No campaigns yet", "अभी कोई अभियान नहीं")} />}
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title={L("Impressions and clicks", "इम्प्रेशन व क्लिक")} />
        <CardBody><BarsChart data={chartRows.slice(-14)} x="date" series={[{ key: "impressions", label: L("Impressions", "इम्प्रेशन") }, { key: "clicks", label: L("Clicks", "क्लिक") }]} summary={L("Daily impressions and clicks for the last 14 days", "पिछले 14 दिन के इम्प्रेशन व क्लिक")} /></CardBody>
      </Card>
      <Card>
        <CardHeader title={L("Top campaigns", "शीर्ष अभियान")} action={<Link className={buttonVariants({ variant: "outline", size: "sm" })} href="/ads/campaigns">{L("All campaigns", "सभी अभियान")}</Link>} />
        {top.length ? (
          <Table caption={L("Top campaigns", "शीर्ष अभियान")}>
            <thead><tr><Th>{L("Campaign", "अभियान")}</Th><Th>{L("Advertiser", "विज्ञापनदाता")}</Th><Th>{L("Status", "स्थिति")}</Th><Th className="text-right">{L("Impressions", "इम्प्रेशन")}</Th><Th className="text-right">CTR</Th><Th className="text-right">{L("Revenue", "आय")}</Th></tr></thead>
            <tbody>
              {top.map((c) => (
                <tr key={c.id}>
                  <Td><Link className="font-medium hover:text-brand" href={`/ads/campaigns/${c.id}`}>{c.name}</Link></Td>
                  <Td>{data.advertisers.find((a) => a.id === c.advertiserId)?.name ?? "—"}</Td>
                  <Td><StatusBadge status={c.status} /></Td>
                  <Td className="text-right tabular-nums">{num(c.impressions)}</Td>
                  <Td className="text-right tabular-nums">{c.impressions ? ((c.clicks / c.impressions) * 100).toFixed(2) : "0.00"}%</Td>
                  <Td className="text-right tabular-nums">{inr(c.revenue)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <CardBody><EmptyState title={L("No campaigns yet", "अभी कोई अभियान नहीं")} action={<Link className={buttonVariants()} href="/ads/campaigns?new=1">{L("Create campaign", "अभियान बनाएँ")}</Link>} /></CardBody>}
      </Card>
    </div>
  );
}
