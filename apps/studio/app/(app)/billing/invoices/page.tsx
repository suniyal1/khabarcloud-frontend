"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { planByCode } from "@khabarcloud/config";
import { useQuery } from "@khabarcloud/api-client";
import { csv } from "@khabarcloud/mock-data";
import { Button, Card, EmptyState, Table, Td, Th, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { gstSplit } from "@/lib/services/billing";
import { useCurrent } from "@/lib/session";
import { useL, inr, dateFmt, downloadText } from "@/lib/i18n";

export default function InvoicesPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const { invoices, profile } = useQuery((db) => ({ invoices: db.invoices.filter((i) => i.tenantId === tid), profile: db.billingProfiles.find((p) => p.tenantId === tid) }), [tid]);
  const state = profile?.stateCode ?? "";
  const rows = invoices.map((i) => ({ i, ...gstSplit(i.gst, state) }));
  const exportCsv = () => {
    downloadText(`invoices-${tenant!.slug}.csv`, csv(rows.map(({ i, cgst, sgst, igst }) => ({ number: i.number, date: i.date, plan: i.plan, taxable_inr: i.amount, cgst_inr: cgst, sgst_inr: sgst, igst_inr: igst, total_inr: i.total, status: i.status, provider: i.provider }))));
    toast(L("CSV downloaded", "CSV डाउनलोड हुई"));
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{profile?.gstin ? L(`Invoices carry your GSTIN ${profile.gstin} for input tax credit.`, `इनवॉइस पर आपका GSTIN ${profile.gstin} है।`) : <>{L("Add your GSTIN to claim input tax credit.", "इनपुट टैक्स क्रेडिट के लिए GSTIN जोड़ें।")} <Link href="/billing/details" className="text-brand underline">{L("Add GST details", "GST विवरण जोड़ें")}</Link></>}</p>
        <Button variant="outline" onClick={exportCsv} disabled={!rows.length}><Download aria-hidden />{L("Export CSV", "CSV निर्यात करें")}</Button>
      </div>
      <Card>
        {rows.length ? (
          <Table caption={L("Invoices", "इनवॉइस")}>
            <thead><tr><Th>{L("Invoice", "इनवॉइस")}</Th><Th>{L("Date", "तिथि")}</Th><Th>{L("Plan", "प्लान")}</Th><Th className="text-right">{L("Taxable", "कर योग्य")}</Th><Th className="text-right">CGST</Th><Th className="text-right">SGST</Th><Th className="text-right">IGST</Th><Th className="text-right">{L("Total", "कुल")}</Th><Th>{L("Status", "स्थिति")}</Th></tr></thead>
            <tbody>{rows.map(({ i, cgst, sgst, igst }) => (
              <tr key={i.id}>
                <Td><Link href={`/billing/invoices/${i.id}`} className="font-mono text-xs font-medium hover:text-brand">{i.number}</Link></Td>
                <Td>{dateFmt(i.date)}</Td><Td>{planByCode(i.plan).name}</Td>
                <Td className="text-right tabular-nums">{inr(i.amount)}</Td><Td className="text-right tabular-nums">{inr(cgst)}</Td><Td className="text-right tabular-nums">{inr(sgst)}</Td><Td className="text-right tabular-nums">{inr(igst)}</Td>
                <Td className="text-right font-medium tabular-nums">{inr(i.total)}</Td><Td><StatusBadge status={i.status} /></Td>
              </tr>
            ))}</tbody>
          </Table>
        ) : <div className="p-5"><EmptyState title={L("No invoices yet", "अभी कोई इनवॉइस नहीं")} description={L("Invoices appear after your first paid period. Trials and the Free plan are not invoiced.", "पहली भुगतान अवधि के बाद इनवॉइस दिखेंगे। ट्रायल व फ़्री प्लान का इनवॉइस नहीं बनता।")} /></div>}
      </Card>
    </div>
  );
}
