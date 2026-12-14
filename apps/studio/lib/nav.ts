import {
  LayoutDashboard, FileText, MessageSquare, BarChart3, Image, LayoutTemplate, Palette, Newspaper, Megaphone, CreditCard, ToggleRight,
  Puzzle, Radio, Search, Settings, Users, Vote, Activity, Globe, type LucideIcon,
} from "lucide-react";
import type { Permission } from "@khabarcloud/config";

export interface NavItem { href: string; en: string; hi: string; icon: LucideIcon; perm?: Permission }
export interface NavGroup { en: string; hi: string; items: NavItem[] }

export const studioNav: NavGroup[] = [
  { en: "Overview", hi: "अवलोकन", items: [{ href: "/dashboard", en: "Dashboard", hi: "डैशबोर्ड", icon: LayoutDashboard }] },
  {
    en: "Newsroom", hi: "न्यूज़रूम", items: [
      { href: "/articles", en: "Articles", hi: "ख़बरें", icon: FileText, perm: "articles.write" },
      { href: "/comments", en: "Comments", hi: "टिप्पणियाँ", icon: MessageSquare, perm: "comments.moderate" },
      { href: "/polls", en: "Polls", hi: "जनमत", icon: Vote, perm: "articles.write" },
      { href: "/live-blogs", en: "Live blogs", hi: "लाइव ब्लॉग", icon: Activity, perm: "articles.write" },
      { href: "/media", en: "Media library", hi: "मीडिया लाइब्रेरी", icon: Image, perm: "media.write" },
    ],
  },
  {
    en: "Design", hi: "डिज़ाइन", items: [
      { href: "/site", en: "Website builder", hi: "वेबसाइट बिल्डर", icon: LayoutTemplate, perm: "site.design" },
      { href: "/themes", en: "Themes", hi: "थीम", icon: Palette, perm: "site.design" },
      { href: "/epaper", en: "E-paper & magazine", hi: "ई-पेपर व पत्रिका", icon: Newspaper, perm: "epaper.design" },
    ],
  },
  {
    en: "Revenue", hi: "आय", items: [
      { href: "/ads", en: "Advertising", hi: "विज्ञापन", icon: Megaphone, perm: "ads.manage" },
      { href: "/billing", en: "Billing & plan", hi: "बिलिंग व प्लान", icon: CreditCard, perm: "billing.manage" },
    ],
  },
  {
    en: "Audience", hi: "पाठक", items: [
      { href: "/analytics", en: "Analytics", hi: "एनालिटिक्स", icon: BarChart3, perm: "analytics.view" },
      { href: "/seo", en: "SEO & sharing", hi: "एसईओ व शेयरिंग", icon: Search, perm: "seo.manage" },
    ],
  },
  {
    en: "Extend", hi: "विस्तार", items: [
      { href: "/features", en: "Features & visibility", hi: "फ़ीचर व दृश्यता", icon: ToggleRight, perm: "features.manage" },
      { href: "/widgets", en: "Widgets & live media", hi: "विजेट व लाइव मीडिया", icon: Radio, perm: "features.manage" },
      { href: "/plugins", en: "Plugins & integrations", hi: "प्लगइन व इंटीग्रेशन", icon: Puzzle, perm: "plugins.manage" },
    ],
  },
  {
    en: "Account", hi: "खाता", items: [
      { href: "/settings/team", en: "Team & roles", hi: "टीम व भूमिकाएँ", icon: Users, perm: "team.manage" },
      { href: "/settings/domains", en: "Domains", hi: "डोमेन", icon: Globe, perm: "settings.manage" },
      { href: "/settings", en: "Settings", hi: "सेटिंग्स", icon: Settings },
    ],
  },
];

export const allNavItems = studioNav.flatMap((g) => g.items);
