"use client";

import { PageHeader, SimulatedNote } from "@khabarcloud/ui";
import { Guard, SubNav } from "@/components/business/common";
import { useL } from "@/lib/i18n";

export default function SeoLayout({ children }: { children: React.ReactNode }) {
  const L = useL();
  return (
    <Guard perm="seo.manage">
      <PageHeader title={L("SEO & sharing", "एसईओ व शेयरिंग")} description={L("How search engines and WhatsApp see your site.", "सर्च इंजन और WhatsApp आपकी साइट को कैसे देखते हैं।")} actions={<SimulatedNote />} />
      <SubNav items={[
        { href: "/seo", en: "Dashboard", hi: "डैशबोर्ड", exact: true },
        { href: "/seo/meta", en: "Meta & social", hi: "मेटा व सोशल" },
        { href: "/seo/crawling", en: "Sitemaps, robots & RSS", hi: "साइटमैप, robots व RSS" },
        { href: "/seo/integrations", en: "Search Console & analytics", hi: "सर्च कंसोल व एनालिटिक्स" },
        { href: "/seo/redirects", en: "Redirects", hi: "रीडायरेक्ट" },
      ]} />
      {children}
    </Guard>
  );
}
