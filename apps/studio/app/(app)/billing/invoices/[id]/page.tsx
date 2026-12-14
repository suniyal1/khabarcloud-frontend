"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { planByCode } from "@khabarcloud/config";
import { useQuery } from "@khabarcloud/api-client";
import { Button, Card, EmptyState } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { SUPPLIER, gstSplit, states } from "@/lib/services/billing";
import { useCurrent } from "@/lib/session";
import { useL, inr, dateFmt } from "@/lib/i18n";

export default function InvoiceDetail() {
  const L = useL();
  const { id } = useParams<{ id: string }>();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const { inv, profile } = useQuery((db) => ({ inv: db.invoices.find((i) => i.id === id && i.tenantId === tid), profile: db.billingProfiles.find((p) => p.tenantId === tid) }), [id, tid]);
  if (!inv) return <EmptyState title={L("Invoice not found", "इनवॉइस नहीं मिला")} action={<Link href="/billing/invoices" className="text-brand underline">{L("Back to invoices", "इनवॉइस पर लौटें")}</Link>} />;
  const split = gstSplit(inv.gst, profile?.stateCode ?? "");
  const stateName = (c: string) => states.find(([k]) => k === c)?.[1] ?? c;
  const plan = planByCode(inv.plan);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/billing/invoices" className="inline-flex min-h-10 items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />{L("Invoices", "इनवॉइस")}</Link>
        <Button variant="outline" onClick={() => window.print()}><Printer aria-hidden />{L("Print / save as PDF", "प्रिंट / PDF सहेजें")}</Button>
      </div>
      <Card className="mx-auto max-w-3xl p-6 sm:p-10 print:border-0 print:shadow-none">
        <article aria-label={L(`Tax invoice ${inv.number}`, `कर इनवॉइस ${inv.number}`)} className="space-y-6 text-sm">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
            <div>
              <p className="text-xl font-bold">{L("Tax invoice", "कर इनवॉइस")}</p>
              <p className="font-mono">{inv.number}</p>
              <p className="text-muted">{L("Date", "तिथि")}: {dateFmt(inv.date)}</p>
            </div>
            <div className="text-right"><StatusBadge status={inv.status} /><p className="mt-2 text-xs text-muted">{inv.provider === "razorpay" ? "Razorpay" : "Stripe"}</p></div>
          </header>
          <div className="grid gap-6 sm:grid-cols-2">
            <section>
              <h2 className="mb-1 text-xs font-semibold uppercase text-muted">{L("Supplier", "आपूर्तिकर्ता")}</h2>
              <p className="font-medium">{SUPPLIER.name}</p><p>{SUPPLIER.address}</p><p>GSTIN: <span className="font-mono">{SUPPLIER.gstin}</span></p>
              <p>{L("State code", "राज्य कोड")}: {SUPPLIER.stateCode} ({stateName(SUPPLIER.stateCode)})</p>
            </section>
            <section>
              <h2 className="mb-1 text-xs font-semibold uppercase text-muted">{L("Billed to", "बिल प्राप्तकर्ता")}</h2>
              {profile ? <>
                <p className="font-medium">{profile.legalName}</p><p>{profile.address}, {profile.city} {profile.pin}</p>
                <p>GSTIN: <span className="font-mono">{profile.gstin || L("Unregistered (B2C)", "अपंजीकृत (B2C)")}</span></p>
                <p>{L("Place of supply", "आपूर्ति स्थान")}: {profile.stateCode} ({stateName(profile.stateCode)})</p>
              </> : <p className="text-muted">{L("No billing details", "बिलिंग विवरण नहीं")}</p>}
            </section>
          </div>
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">{L("Invoice lines", "इनवॉइस पंक्तियाँ")}</caption>
            <thead><tr className="border-b border-line text-left text-xs uppercase text-muted"><th scope="col" className="py-2">{L("Description", "विवरण")}</th><th scope="col">SAC</th><th scope="col" className="text-right">{L("Amount", "राशि")}</th></tr></thead>
            <tbody>
              <tr className="border-b border-line"><td className="py-2">KhabarCloud {plan.name} — {L("news website, e-paper and ads platform subscription", "न्यूज़ वेबसाइट, ई-पेपर व विज्ञापन प्लेटफ़ॉर्म सदस्यता")}</td><td>{SUPPLIER.sac}</td><td className="text-right tabular-nums">{inr(inv.amount)}</td></tr>
            </tbody>
            <tfoot>
              <tr><td colSpan={2} className="pt-2 text-right">{L("Taxable value", "कर योग्य मूल्य")}</td><td className="pt-2 text-right tabular-nums">{inr(inv.amount)}</td></tr>
              {split.igst ? <tr><td colSpan={2} className="text-right">IGST @ 18%</td><td className="text-right tabular-nums">{inr(split.igst)}</td></tr> : <>
                <tr><td colSpan={2} className="text-right">CGST @ 9%</td><td className="text-right tabular-nums">{inr(split.cgst)}</td></tr>
                <tr><td colSpan={2} className="text-right">SGST @ 9%</td><td className="text-right tabular-nums">{inr(split.sgst)}</td></tr>
              </>}
              <tr className="text-base font-bold"><td colSpan={2} className="border-t border-line pt-2 text-right">{L("Total", "कुल")}</td><td className="border-t border-line pt-2 text-right tabular-nums">{inr(inv.total)}</td></tr>
            </tfoot>
          </table>
          <p className="text-xs text-muted">{L("Demo invoice generated locally. Supplier details are illustrative.", "डेमो इनवॉइस स्थानीय रूप से बना है। आपूर्तिकर्ता विवरण उदाहरण मात्र हैं।")}</p>
        </article>
      </Card>
    </div>
  );
}
