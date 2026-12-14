"use client";

import Link from "next/link";
import { Building2, IndianRupee, Clock, AlertTriangle, Eye, ShieldAlert, LifeBuoy } from "lucide-react";
import { plans } from "@khabarcloud/config";
import { sumStats } from "@khabarcloud/mock-data";
import { Card, CardBody, CardHeader, PageHeader, StatCard, Table, Td, Th } from "@khabarcloud/ui";
import { TrendChart, DonutChart } from "@/components/charts";
import { StatusBadge } from "@/components/business/common";
import { planPrice, useAdmin } from "@/components/business/admin/shell";
import { useL, inr, compact, dateFmt } from "@/lib/i18n";

export default function AdminDashboard() {
  const { db } = useAdmin();
  const L = useL();
  const paying = db.subscriptions.filter((s) => s.status === "active" || s.status === "past_due");
  const mrr = paying.reduce((a, s) => a + planPrice(s.plan, s.interval, plans), 0);
  const trials = db.tenants.filter((t) => t.status === "trialing");
  const pastDue = db.tenants.filter((t) => t.status === "past_due");
  const traffic30 = sumStats(db, "platform", 30);
  const series = (db.stats.platform ?? []).slice(-30).map((r) => ({ date: r.date.slice(5), views: r.views, readers: r.readers }));
  const byPlan = plans.map((p) => ({ name: p.name, value: Math.round((db.tenants.filter((t) => t.plan === p.code).length / db.tenants.length) * 100) }));
  const openAbuse = db.abuse.filter((a) => a.status === "open" || a.status === "reviewing").length;
  const openTickets = db.tickets.filter((t) => t.status !== "solved").length;

  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Platform overview", "प्लेटफ़ॉर्म अवलोकन")} description={L("All publishers on KhabarCloud, revenue and health at a glance.", "KhabarCloud के सभी प्रकाशक, आय और स्थिति एक नज़र में।")} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={L("Tenants", "टेनेंट")} value={db.tenants.length} icon={<Building2 />} hint={L(`${db.tenants.filter((t) => t.status === "active").length} active`, `${db.tenants.filter((t) => t.status === "active").length} सक्रिय`)} />
        <StatCard label={L("MRR (ex-GST)", "मासिक आय (GST रहित)")} value={inr(mrr)} icon={<IndianRupee />} hint={L(`${paying.length} paying subscriptions`, `${paying.length} भुगतान वाली सदस्यताएँ`)} />
        <StatCard label={L("On trial", "ट्रायल पर")} value={trials.length} icon={<Clock />} hint={L("14-day Pro trial", "14 दिन का प्रो ट्रायल")} />
        <StatCard label={L("Past due", "बकाया")} value={pastDue.length} icon={<AlertTriangle />} hint={L("In 7-day grace period", "7 दिन की छूट अवधि में")} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={L("Platform traffic, last 30 days", "प्लेटफ़ॉर्म ट्रैफ़िक, पिछले 30 दिन")} description={L(`${compact(traffic30.views)} page views · ${compact(traffic30.readers)} readers`, `${compact(traffic30.views)} पेज व्यू · ${compact(traffic30.readers)} पाठक`)} action={<Link href="/admin/analytics" className="text-sm font-medium text-brand hover:underline">{L("Details", "विवरण")}</Link>} />
          <CardBody><TrendChart data={series} x="date" series={[{ key: "views", label: L("Page views", "पेज व्यू") }, { key: "readers", label: L("Readers", "पाठक") }]} summary={L("Daily platform page views and readers for 30 days", "30 दिनों के दैनिक पेज व्यू और पाठक")} /></CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Tenants by plan", "प्लान अनुसार टेनेंट")} />
          <CardBody><DonutChart data={byPlan} summary={L("Share of tenants on each plan", "हर प्लान पर टेनेंट का हिस्सा")} /></CardBody>
        </Card>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title={L("Needs attention", "ध्यान दें")} description={L("Trials ending soon and failed payments", "जल्द ख़त्म होने वाले ट्रायल और विफल भुगतान")} />
          <Table caption={L("Tenants needing attention", "ध्यान देने योग्य टेनेंट")}>
            <thead><tr><Th>{L("Publication", "प्रकाशन")}</Th><Th>{L("Plan", "प्लान")}</Th><Th>{L("Status", "स्थिति")}</Th><Th>{L("Trial ends", "ट्रायल समाप्ति")}</Th></tr></thead>
            <tbody>
              {[...pastDue, ...trials].map((t) => (
                <tr key={t.id}>
                  <Td><Link href={`/admin/tenants/${t.id}`} className="font-medium hover:text-brand hover:underline">{t.name}</Link><span className="block text-xs text-muted">{t.slug}.khabarcloud.site</span></Td>
                  <Td className="capitalize">{t.plan}</Td>
                  <Td><StatusBadge status={t.status} /></Td>
                  <Td>{t.trialEndsAt ? dateFmt(t.trialEndsAt) : "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <div className="grid gap-4">
          <StatCard label={L("Open abuse reports", "खुली दुरुपयोग रिपोर्ट")} value={openAbuse} icon={<ShieldAlert />} hint={L("Triage in Abuse reports", "दुरुपयोग रिपोर्ट में देखें")} />
          <StatCard label={L("Open support tickets", "खुले सपोर्ट टिकट")} value={openTickets} icon={<LifeBuoy />} />
          <StatCard label={L("Views, last 30 days", "व्यू, पिछले 30 दिन")} value={compact(traffic30.views)} icon={<Eye />} />
        </div>
      </div>
    </>
  );
}
