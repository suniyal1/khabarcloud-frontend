"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Search } from "lucide-react";
import { plans } from "@khabarcloud/config";
import { csv, storageLimitMb } from "@khabarcloud/mock-data";
import { Button, Card, EmptyState, Input, PageHeader, Progress, Select, Table, Td, Th, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { useAdmin } from "@/components/business/admin/shell";
import { useL, compact, dateFmt, downloadText } from "@/lib/i18n";

export default function TenantsPage() {
  const { db } = useAdmin();
  const L = useL();
  const [q, setQ] = React.useState("");
  const [plan, setPlan] = React.useState("all");
  const [status, setStatus] = React.useState("all");
  const needle = q.trim().toLowerCase();
  const list = db.tenants.filter((t) =>
    (plan === "all" || t.plan === plan) && (status === "all" || t.status === status) &&
    (!needle || `${t.name} ${t.nameLatin} ${t.slug} ${t.city} ${t.customDomain ?? ""}`.toLowerCase().includes(needle)));

  const exportCsv = () => {
    downloadText("tenants.csv", csv(list.map((t) => ({ id: t.id, slug: t.slug, name: t.nameLatin, plan: t.plan, status: t.status, city: t.city, storageMb: t.storageUsedMb, seats: t.seatsUsed, monthlyViews: t.monthlyViews, createdAt: t.createdAt.slice(0, 10) }))));
    toast(L(`Exported ${list.length} tenants`, `${list.length} टेनेंट निर्यात हुए`));
  };

  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("All tenants", "सभी टेनेंट")} description={L("Every publication on the platform. Open one to see usage, members and actions.", "प्लेटफ़ॉर्म के सभी प्रकाशन। उपयोग, सदस्य और कार्रवाइयाँ देखने के लिए खोलें।")}
        actions={<Button variant="outline" onClick={exportCsv} disabled={!list.length}><Download aria-hidden />{L("Export CSV", "CSV निर्यात")}</Button>} />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted" aria-hidden />
            <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" placeholder={L("Search name, slug, city or domain", "नाम, स्लग, शहर या डोमेन खोजें")} aria-label={L("Search tenants", "टेनेंट खोजें")} />
          </div>
          <Select value={plan} onChange={(e) => setPlan(e.target.value)} aria-label={L("Filter by plan", "प्लान से छाँटें")} className="sm:w-40">
            <option value="all">{L("All plans", "सभी प्लान")}</option>
            {plans.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label={L("Filter by status", "स्थिति से छाँटें")} className="sm:w-44">
            <option value="all">{L("All statuses", "सभी स्थितियाँ")}</option>
            {["active", "trialing", "past_due", "suspended", "deleted"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
          </Select>
        </div>
        {list.length === 0 ? <div className="p-6"><EmptyState title={L("No tenants match", "कोई टेनेंट नहीं मिला")} description={L("Clear the search or filters.", "खोज या फ़िल्टर हटाएँ।")} action={<Button variant="outline" onClick={() => { setQ(""); setPlan("all"); setStatus("all"); }}>{L("Clear filters", "फ़िल्टर हटाएँ")}</Button>} /></div> : (
          <Table caption={L("Tenants", "टेनेंट")}>
            <thead><tr><Th>{L("Publication", "प्रकाशन")}</Th><Th>{L("Plan", "प्लान")}</Th><Th>{L("Status", "स्थिति")}</Th><Th>{L("Storage", "स्टोरेज")}</Th><Th className="text-right">{L("Views/mo", "व्यू/माह")}</Th><Th>{L("Created", "बना")}</Th></tr></thead>
            <tbody>
              {list.map((t) => {
                const pct = (t.storageUsedMb / storageLimitMb(t.plan)) * 100;
                return (
                  <tr key={t.id} className="hover:bg-surface-2/50">
                    <Td>
                      <Link href={`/admin/tenants/${t.id}`} className="font-medium hover:text-brand hover:underline">{t.name}</Link>
                      <span className="block text-xs text-muted">{t.customDomain ?? `${t.slug}.khabarcloud.site`} · {t.city}</span>
                    </Td>
                    <Td className="capitalize">{t.plan}</Td>
                    <Td><StatusBadge status={t.status} /></Td>
                    <Td className="w-40"><Progress value={pct} tone={pct >= 100 ? "danger" : pct >= 80 ? "warning" : "brand"} label={L(`${t.name} storage`, `${t.name} स्टोरेज`)} /><span className="text-xs text-muted">{Math.round(pct)}%</span></Td>
                    <Td className="text-right tabular-nums">{compact(t.monthlyViews)}</Td>
                    <Td>{dateFmt(t.createdAt)}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
