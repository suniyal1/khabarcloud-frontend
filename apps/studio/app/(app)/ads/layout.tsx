"use client";

import { PageHeader, SimulatedNote } from "@khabarcloud/ui";
import { Guard, SubNav } from "@/components/business/common";
import { useL } from "@/lib/i18n";

export default function AdsLayout({ children }: { children: React.ReactNode }) {
  const L = useL();
  return (
    <Guard perm="ads.manage">
      <PageHeader title={L("Advertising", "विज्ञापन")} description={L("Sell web and e-paper slots, run campaigns and report to advertisers.", "वेब व ई-पेपर स्लॉट बेचें, अभियान चलाएँ और विज्ञापनदाताओं को रिपोर्ट दें।")} actions={<SimulatedNote />} />
      <SubNav items={[
        { href: "/ads", en: "Overview", hi: "अवलोकन", exact: true },
        { href: "/ads/campaigns", en: "Campaigns", hi: "अभियान" },
        { href: "/ads/advertisers", en: "Advertisers", hi: "विज्ञापनदाता" },
        { href: "/ads/slots", en: "Slots & rate card", hi: "स्लॉट व रेट कार्ड" },
        { href: "/ads/calendar", en: "Booking calendar", hi: "बुकिंग कैलेंडर" },
        { href: "/ads/reports", en: "Reports", hi: "रिपोर्ट" },
      ]} />
      {children}
    </Guard>
  );
}
