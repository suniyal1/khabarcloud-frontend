"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Eye, Lock, MousePointerClick, Newspaper, Users, IndianRupee } from "lucide-react";
import { articles as listArticles, categoryById, csv, editions as listEditions } from "@khabarcloud/mock-data";
import { planByCode } from "@khabarcloud/config";
import { Button, Card, CardBody, CardHeader, EmptyState, PageHeader, StatCard, Table, Tabs, TabsContent, TabsList, TabsTrigger, Td, Th, toast } from "@khabarcloud/ui";
import { BarsChart, DonutChart, TrendChart } from "@/components/charts";
import { Guard, StatusBadge } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, compact, downloadText, inr, num, dateFmt } from "@/lib/i18n";

const historyDays = { free: 7, starter: 30, pro: 90, business: 90 } as const;
type Tab = "overview" | "articles" | "epaper" | "ads";

export default function AnalyticsPage() {
  return <Guard perm="analytics.view"><Analytics /></Guard>;
}

function Analytics() {
  const L = useL();
  const { db, tenant } = useCurrent();
  const max = tenant ? historyDays[tenant.plan] : 7;
  const [days, setDays] = React.useState<number>(7);
  const [tab, setTab] = React.useState<Tab>("overview");
  if (!tenant) return null;

  const all = db.stats[tenant.id] ?? [];
  const rows = all.slice(-days);
  const prev = all.slice(-days * 2, -days);
  const sum = (r: typeof rows, k: keyof (typeof rows)[number]) => r.reduce((a, x) => a + Number(x[k]), 0);
  const delta = (k: keyof (typeof rows)[number]) => {
    const p = sum(prev, k);
    if (!p || prev.length < days) return undefined;
    const d = ((sum(rows, k) - p) / p) * 100;
    return { value: `${Math.abs(d).toFixed(1)}%`, up: d >= 0 };
  };
  const chart = rows.map((r) => ({ ...r, day: r.date.slice(5), ctr: r.adImpressions ? +(r.adClicks / r.adImpressions * 100).toFixed(2) : 0 }));
  const top = listArticles(db, tenant.id).sort((a, b) => b.views - a.views).slice(0, 15);
  const eds = listEditions(db, tenant.id).filter((e) => e.status === "published").slice(0, 15);
  const camps = db.campaigns.filter((c) => c.tenantId === tenant.id);
  const sources = db.sources[tenant.id] ?? [];
  const devices = db.devices[tenant.id] ?? [];
  const imp = sum(rows, "adImpressions"), clk = sum(rows, "adClicks");

  const exportCsv = () => {
    const data: Record<string, string | number | null>[] =
      tab === "articles" ? top.map((a) => ({ title: a.title, section: categoryById(db, a.categoryId)?.name ?? "", published: a.publishedAt, views: a.views, est_readers: Math.round(a.views * 0.62) }))
      : tab === "epaper" ? eds.map((e) => ({ date: e.date, edition: e.title, pages: e.pageCount, reads: e.reads }))
      : tab === "ads" ? camps.map((c) => ({ campaign: c.name, channel: c.channel, status: c.status, impressions: c.impressions, clicks: c.clicks, ctr_pct: c.impressions ? +(c.clicks / c.impressions * 100).toFixed(2) : 0, revenue_inr: c.revenue }))
      : rows.map((r) => ({ ...r }));
    downloadText(`${tenant.slug}-analytics-${tab}-${days}d.csv`, csv(data));
    toast(L("CSV downloaded", "CSV डाउनलोड हुई"));
  };

  return (
    <>
      <PageHeader title={L("Analytics", "एनालिटिक्स")} description={L(`Your plan keeps ${planByCode(tenant.plan).analyticsHistory} of history.`, `आपके प्लान में ${planByCode(tenant.plan).analyticsHistory} का इतिहास है।`)}
        actions={<>
          <div role="radiogroup" aria-label={L("Date range", "तारीख़ सीमा")} className="inline-flex rounded-lg border border-line p-1">
            {[7, 30, 90].map((d) => {
              const locked = d > max;
              return (
                <button key={d} role="radio" aria-checked={days === d} disabled={locked} onClick={() => setDays(d)}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-md px-3 text-sm font-medium ${days === d ? "bg-brand text-white" : "text-fg hover:bg-surface-2"} disabled:cursor-not-allowed disabled:opacity-50`}>
                  {locked && <Lock className="size-3" aria-hidden />}{L(`${d} days`, `${d} दिन`)}
                </button>
              );
            })}
          </div>
          <Button variant="outline" onClick={exportCsv}><Download aria-hidden />{L("Export CSV", "CSV निर्यात")}</Button>
        </>} />
      {max < 90 && <p className="mb-4 text-sm text-muted"><Lock className="mr-1 inline size-3.5" aria-hidden />{L("Longer ranges need a higher plan.", "लंबी अवधि के लिए बड़ा प्लान चाहिए।")} <Link href="/billing/plans" className="font-medium text-brand underline">{L("Upgrade", "अपग्रेड")}</Link></p>}

      <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
        <TabsList>
          <TabsTrigger value="overview">{L("Traffic", "ट्रैफ़िक")}</TabsTrigger>
          <TabsTrigger value="articles">{L("Articles", "ख़बरें")}</TabsTrigger>
          <TabsTrigger value="epaper">{L("E-paper", "ई-पेपर")}</TabsTrigger>
          <TabsTrigger value="ads">{L("Ads & campaigns", "विज्ञापन व अभियान")}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={L("Page views", "पेज व्यू")} value={compact(sum(rows, "views"))} delta={delta("views")} icon={<Eye />} hint={L("vs previous period", "पिछली अवधि से")} />
            <StatCard label={L("Readers", "पाठक")} value={compact(sum(rows, "readers"))} delta={delta("readers")} icon={<Users />} />
            <StatCard label={L("E-paper reads", "ई-पेपर रीड")} value={compact(sum(rows, "epaperReads"))} delta={delta("epaperReads")} icon={<Newspaper />} />
            <StatCard label={L("Ad revenue (mock)", "विज्ञापन आय (मॉक)")} value={inr(sum(rows, "revenue"))} delta={delta("revenue")} icon={<IndianRupee />} />
          </div>
          <Card><CardHeader title={L("Page views & readers", "पेज व्यू व पाठक")} /><CardBody>
            <TrendChart data={chart} x="day" series={[{ key: "views", label: L("Page views", "पेज व्यू") }, { key: "readers", label: L("Readers", "पाठक") }]} summary={L(`Page views and readers over ${days} days`, `${days} दिन के पेज व्यू व पाठक`)} />
          </CardBody></Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card><CardHeader title={L("Traffic sources", "ट्रैफ़िक स्रोत")} description={L("WhatsApp shares bring the most readers.", "सबसे ज़्यादा पाठक WhatsApp से।")} /><CardBody><DonutChart data={sources.map((s) => ({ name: s.source, value: s.share }))} summary={sources.map((s) => `${s.source} ${s.share}%`).join(", ")} /></CardBody></Card>
            <Card><CardHeader title={L("Devices", "डिवाइस")} /><CardBody><DonutChart data={devices.map((d) => ({ name: d.device, value: d.share }))} summary={devices.map((d) => `${d.device} ${d.share}%`).join(", ")} /></CardBody></Card>
          </div>
          <Card><CardHeader title={L("Daily breakdown", "दैनिक विवरण")} />
            <Table caption={L("Daily traffic", "दैनिक ट्रैफ़िक")}>
              <thead><tr><Th>{L("Date", "तारीख़")}</Th><Th className="text-right">{L("Views", "व्यू")}</Th><Th className="text-right">{L("Readers", "पाठक")}</Th><Th className="text-right">{L("E-paper", "ई-पेपर")}</Th></tr></thead>
              <tbody>{[...rows].reverse().map((r) => <tr key={r.date}><Td>{dateFmt(r.date)}</Td><Td className="text-right tabular-nums">{num(r.views)}</Td><Td className="text-right tabular-nums">{num(r.readers)}</Td><Td className="text-right tabular-nums">{num(r.epaperReads)}</Td></tr>)}</tbody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="articles" className="space-y-6">
          {top.length === 0 ? <EmptyState title={L("No published stories yet", "अभी कोई प्रकाशित ख़बर नहीं")} /> : <>
            <Card><CardHeader title={L("Most read stories", "सबसे ज़्यादा पढ़ी गई ख़बरें")} /><CardBody>
              <BarsChart horizontal height={320} data={top.slice(0, 8).map((a) => ({ title: [...a.title].slice(0, 28).join("") + "…", views: a.views }))} x="title" series={[{ key: "views", label: L("Views", "व्यू") }]} summary={L("Top 8 stories by views", "व्यू के अनुसार शीर्ष 8 ख़बरें")} />
            </CardBody></Card>
            <Card><CardHeader title={L("Article analytics", "ख़बर एनालिटिक्स")} />
              <Table caption={L("Article analytics", "ख़बर एनालिटिक्स")}>
                <thead><tr><Th>{L("Story", "ख़बर")}</Th><Th>{L("Section", "सेक्शन")}</Th><Th>{L("Published", "प्रकाशित")}</Th><Th className="text-right">{L("Views", "व्यू")}</Th><Th className="text-right">{L("Est. readers", "अनुमानित पाठक")}</Th><Th className="text-right">{L("Avg. read", "औसत पढ़ाई")}</Th></tr></thead>
                <tbody>{top.map((a, i) => (
                  <tr key={a.id}>
                    <Td className="max-w-80"><Link href={`/articles/${a.id}`} className="line-clamp-2 font-medium hover:text-brand">{a.title}</Link></Td>
                    <Td>{categoryById(db, a.categoryId)?.name}</Td><Td>{a.publishedAt ? dateFmt(a.publishedAt) : "—"}</Td>
                    <Td className="text-right tabular-nums">{num(a.views)}</Td><Td className="text-right tabular-nums">{num(Math.round(a.views * 0.62))}</Td>
                    <Td className="text-right tabular-nums">{1 + (i % 3)}m {10 + ((i * 17) % 50)}s</Td>
                  </tr>
                ))}</tbody>
              </Table>
            </Card>
          </>}
        </TabsContent>

        <TabsContent value="epaper" className="space-y-6">
          <Card><CardHeader title={L("E-paper reads per day", "प्रतिदिन ई-पेपर रीड")} /><CardBody>
            <TrendChart data={chart} x="day" series={[{ key: "epaperReads", label: L("E-paper reads", "ई-पेपर रीड") }]} summary={L("E-paper reads trend", "ई-पेपर रीड रुझान")} />
          </CardBody></Card>
          <Card><CardHeader title={L("Editions", "संस्करण")} />
            {eds.length === 0 ? <CardBody><EmptyState title={L("No published editions", "कोई प्रकाशित संस्करण नहीं")} /></CardBody> : (
              <Table caption={L("Edition reads", "संस्करण रीड")}>
                <thead><tr><Th>{L("Date", "तारीख़")}</Th><Th>{L("Edition", "संस्करण")}</Th><Th>{L("Status", "स्थिति")}</Th><Th className="text-right">{L("Pages", "पेज")}</Th><Th className="text-right">{L("Reads", "रीड")}</Th></tr></thead>
                <tbody>{eds.map((e) => <tr key={e.id}><Td>{dateFmt(e.date)}</Td><Td>{e.title}</Td><Td><StatusBadge status={e.status} /></Td><Td className="text-right">{e.pageCount}</Td><Td className="text-right tabular-nums">{num(e.reads)}</Td></tr>)}</tbody>
              </Table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="ads" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={L("Impressions", "इम्प्रेशन")} value={compact(imp)} delta={delta("adImpressions")} />
            <StatCard label={L("Clicks", "क्लिक")} value={compact(clk)} icon={<MousePointerClick />} delta={delta("adClicks")} />
            <StatCard label="CTR" value={`${imp ? (clk / imp * 100).toFixed(2) : "0.00"}%`} />
            <StatCard label={L("Revenue (mock)", "आय (मॉक)")} value={inr(sum(rows, "revenue"))} />
          </div>
          <Card><CardHeader title={L("Impressions & clicks", "इम्प्रेशन व क्लिक")} /><CardBody>
            <BarsChart data={chart} x="day" series={[{ key: "adClicks", label: L("Clicks", "क्लिक") }]} summary={L("Daily ad clicks", "दैनिक विज्ञापन क्लिक")} height={220} />
            <TrendChart data={chart} x="day" type="line" series={[{ key: "adImpressions", label: L("Impressions", "इम्प्रेशन") }]} summary={L("Daily ad impressions", "दैनिक विज्ञापन इम्प्रेशन")} height={220} />
          </CardBody></Card>
          <Card><CardHeader title={L("Campaign analytics", "अभियान एनालिटिक्स")} action={<Link href="/ads/reports" className="text-sm font-medium text-brand underline">{L("Full ad reports", "पूरी विज्ञापन रिपोर्ट")}</Link>} />
            <Table caption={L("Campaigns", "अभियान")}>
              <thead><tr><Th>{L("Campaign", "अभियान")}</Th><Th>{L("Channel", "चैनल")}</Th><Th>{L("Status", "स्थिति")}</Th><Th className="text-right">{L("Impressions", "इम्प्रेशन")}</Th><Th className="text-right">{L("Clicks", "क्लिक")}</Th><Th className="text-right">CTR</Th><Th className="text-right">{L("Revenue", "आय")}</Th></tr></thead>
              <tbody>{camps.map((c) => <tr key={c.id}><Td className="font-medium">{c.name}</Td><Td>{c.channel === "web" ? L("Website", "वेबसाइट") : L("E-paper", "ई-पेपर")}</Td><Td><StatusBadge status={c.status} /></Td><Td className="text-right tabular-nums">{num(c.impressions)}</Td><Td className="text-right tabular-nums">{num(c.clicks)}</Td><Td className="text-right">{c.impressions ? (c.clicks / c.impressions * 100).toFixed(2) : "0.00"}%</Td><Td className="text-right">{inr(c.revenue)}</Td></tr>)}</tbody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
