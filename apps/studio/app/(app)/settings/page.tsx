"use client";

import Link from "next/link";
import { User, Building2, Newspaper, Palette, Bell, ShieldCheck, Users, KeyRound, Globe, Plug, type LucideIcon } from "lucide-react";
import { planByCode } from "@khabarcloud/config";
import { Card, PageHeader, Badge } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { tenantExtras } from "@/lib/services/settings";

export default function SettingsHub() {
  const L = useL();
  const { db, user, tenant, role } = useCurrent();
  if (!tenant || !user) return null;
  const members = db.members.filter((m) => m.tenantId === tenant.id).length;
  const seats = planByCode(tenant.plan).seats;
  const domains = db.domains.filter((d) => d.tenantId === tenant.id);
  const connected = Object.values(tenantExtras(db, tenant.id).integrations).filter((i) => i.connected).length;
  const cards: { href: string; icon: LucideIcon; en: string; hi: string; den: string; dhi: string; status?: React.ReactNode }[] = [
    { href: "/settings/profile", icon: User, en: "Profile", hi: "प्रोफ़ाइल", den: "Your name, email, phone and avatar.", dhi: "आपका नाम, ईमेल, फ़ोन और अवतार।" },
    { href: "/settings/account", icon: Building2, en: "Account & preferences", hi: "खाता व प्राथमिकताएँ", den: "Studio language, theme, data export and account deletion.", dhi: "स्टूडियो भाषा, थीम, डेटा एक्सपोर्ट और खाता हटाना।" },
    { href: "/settings/publication", icon: Newspaper, en: "Publication", hi: "प्रकाशन", den: "Name, tagline, language, timezone, city and logo.", dhi: "नाम, टैगलाइन, भाषा, समय क्षेत्र, शहर और लोगो।" },
    { href: "/settings/branding", icon: Palette, en: "Branding", hi: "ब्रांडिंग", den: "Brand colour, logo and favicon previews.", dhi: "ब्रांड रंग, लोगो और फ़ेविकॉन।" },
    { href: "/settings/notifications", icon: Bell, en: "Notifications", hi: "सूचनाएँ", den: "Which alerts reach you by email, SMS or push.", dhi: "कौन-सी सूचना ईमेल, SMS या पुश से मिले।" },
    { href: "/settings/security", icon: ShieldCheck, en: "Security", hi: "सुरक्षा", den: "Password, two-factor, devices and sign-in history.", dhi: "पासवर्ड, टू-फ़ैक्टर, डिवाइस और लॉगिन इतिहास।",
      status: user.twoFactor ? <Badge tone="success">{L("2FA on", "2FA चालू")}</Badge> : <Badge tone={role === "owner" || role === "admin" ? "danger" : "warning"}>{L("2FA off", "2FA बंद")}</Badge> },
    { href: "/settings/team", icon: Users, en: "Team members", hi: "टीम सदस्य", den: "Invite people, change roles, remove access.", dhi: "लोगों को आमंत्रित करें, भूमिका बदलें।",
      status: <Badge>{members} / {seats ?? "∞"} {L("seats", "सीट")}</Badge> },
    { href: "/settings/roles", icon: KeyRound, en: "Roles & permissions", hi: "भूमिकाएँ व अनुमतियाँ", den: "What each newsroom role can do.", dhi: "हर भूमिका क्या कर सकती है।" },
    { href: "/settings/domains", icon: Globe, en: "Domains & SSL", hi: "डोमेन व SSL", den: "Sub-domain, custom domains and certificates.", dhi: "सब-डोमेन, कस्टम डोमेन और सर्टिफ़िकेट।",
      status: <Badge>{domains.length} {L("domains", "डोमेन")}</Badge> },
    { href: "/settings/integrations", icon: Plug, en: "Connected services", hi: "जुड़ी सेवाएँ", den: "Payments, email, SMS, Search Console, AdSense, social.", dhi: "भुगतान, ईमेल, SMS, सर्च कंसोल, ऐडसेंस, सोशल।",
      status: <Badge>{connected} {L("connected", "जुड़ी")}</Badge> },
  ];
  return (
    <>
      <PageHeader title={L("Settings", "सेटिंग्स")} description={L(`Manage ${tenant.nameLatin} and your own account.`, `${tenant.name} और अपने खाते को प्रबंधित करें।`)} />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <li key={c.href}>
            <Card className="h-full transition-colors hover:border-brand">
              <Link href={c.href} className="flex h-full gap-4 p-5 focus-visible:outline-2 focus-visible:outline-brand">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-brand" aria-hidden><c.icon className="size-5" /></span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">{L(c.en, c.hi)} {c.status}</span>
                  <span className="mt-1 block text-sm text-muted">{L(c.den, c.dhi)}</span>
                </span>
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
