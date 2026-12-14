"use client";

import { SubNav } from "@/components/business/common";

const items = [
  { href: "/settings", en: "Overview", hi: "अवलोकन", exact: true },
  { href: "/settings/profile", en: "Profile", hi: "प्रोफ़ाइल" },
  { href: "/settings/account", en: "Account", hi: "खाता" },
  { href: "/settings/publication", en: "Publication", hi: "प्रकाशन" },
  { href: "/settings/branding", en: "Branding", hi: "ब्रांडिंग" },
  { href: "/settings/notifications", en: "Notifications", hi: "सूचनाएँ" },
  { href: "/settings/security", en: "Security", hi: "सुरक्षा" },
  { href: "/settings/team", en: "Team", hi: "टीम" },
  { href: "/settings/roles", en: "Roles & permissions", hi: "भूमिकाएँ व अनुमतियाँ" },
  { href: "/settings/domains", en: "Domains", hi: "डोमेन" },
  { href: "/settings/integrations", en: "Connected services", hi: "जुड़ी सेवाएँ" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SubNav items={items} />
      {children}
    </>
  );
}
