"use client";

import { PageHeader, SimulatedNote } from "@khabarcloud/ui";
import { Guard, SubNav } from "@/components/business/common";
import { useL } from "@/lib/i18n";

export default function BillingLayout({ children }: { children: React.ReactNode }) {
  const L = useL();
  return (
    <Guard perm="billing.manage">
      <div className="print:hidden">
        <PageHeader title={L("Billing & plan", "बिलिंग व प्लान")} description={L("Your plan, usage, invoices with GST and payment methods.", "आपका प्लान, उपयोग, GST इनवॉइस और भुगतान।")} actions={<SimulatedNote>{L("Mock payments — no money moves.", "मॉक भुगतान — कोई पैसा नहीं कटता।")}</SimulatedNote>} />
        <SubNav items={[
          { href: "/billing", en: "Overview", hi: "अवलोकन", exact: true },
          { href: "/billing/plans", en: "Plans", hi: "प्लान" },
          { href: "/billing/invoices", en: "Invoices", hi: "इनवॉइस" },
          { href: "/billing/payments", en: "Payments", hi: "भुगतान" },
          { href: "/billing/details", en: "GST & address", hi: "GST व पता" },
        ]} />
      </div>
      {children}
    </Guard>
  );
}
