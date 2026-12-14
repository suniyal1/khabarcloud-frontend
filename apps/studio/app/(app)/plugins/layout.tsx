"use client";

import { Guard, SubNav } from "@/components/business/common";

export default function PluginsLayout({ children }: { children: React.ReactNode }) {
  return (
    <Guard perm="plugins.manage">
      <SubNav items={[
        { href: "/plugins", en: "Catalogue", hi: "कैटलॉग", exact: true },
        { href: "/plugins/blocks", en: "Custom blocks", hi: "कस्टम ब्लॉक" },
        { href: "/plugins/webhooks", en: "Webhooks", hi: "वेबहुक" },
        { href: "/plugins/api-keys", en: "API keys", hi: "API कुंजियाँ" },
      ]} />
      {children}
    </Guard>
  );
}
