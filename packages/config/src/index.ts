// Shared product configuration: brand, plans, roles, ad sizes and print presets (PDF §2, §9, §14, §16).

export const brand = {
  name: "KhabarCloud",
  studioDomain: "khabarcloud.in",
  siteDomain: "khabarcloud.site",
  pluginDomain: "plugins.khabarcloud-usercontent.site",
  colors: {
    primary: "#E11D48",
    secondary: "#1E293B",
    accent: "#F59E0B",
    background: "#F8FAFC",
    surface: "#FFFFFF",
    text: "#0F172A",
    muted: "#64748B",
    border: "#E2E8F0",
    success: "#16A34A",
    error: "#DC2626",
  },
} as const;

export type PlanCode = "free" | "starter" | "pro" | "business";

export interface Plan {
  code: PlanCode;
  name: string;
  priceMonthly: number;
  priceYearly: number | null;
  address: string;
  storageGb: number;
  maxFileMb: number;
  maxVideoMb: number | null;
  seats: number | null;
  articlesPerMonth: number | null;
  editions: string;
  magazine: boolean;
  themes: string;
  ads: string;
  analyticsHistory: string;
  branding: string;
  database: string;
  support: string;
  plugins: string[];
}

// Indicative prices in INR excluding 18% GST (PDF §16.2).
export const plans: Plan[] = [
  {
    code: "free", name: "Free", priceMonthly: 0, priceYearly: null, address: "Sub-domain",
    storageGb: 1, maxFileMb: 5, maxVideoMb: null, seats: 2, articlesPerMonth: 100,
    editions: "4 editions/month, 8 pages, watermark", magazine: false, themes: "3 basic themes",
    ads: "2 slots", analyticsHistory: "7 days", branding: "\"Powered by\" badge", database: "Shared",
    support: "Help centre", plugins: ["comments", "polls", "analytics-gtm", "weather"],
  },
  {
    code: "starter", name: "Starter", priceMonthly: 999, priceYearly: 9990, address: "+ 1 custom domain",
    storageGb: 20, maxFileMb: 10, maxVideoMb: null, seats: 5, articlesPerMonth: null,
    editions: "31/month, 16 pages", magazine: false, themes: "All free themes",
    ads: "All slots + AdSense", analyticsHistory: "30 days", branding: "Removable", database: "Shared",
    support: "Email", plugins: ["comments", "polls", "analytics-gtm", "weather", "adsense", "ads-manager", "contact-form", "rss-import"],
  },
  {
    code: "pro", name: "Pro", priceMonthly: 2499, priceYearly: 24990, address: "+ 1 custom domain",
    storageGb: 100, maxFileMb: 25, maxVideoMb: 100, seats: 15, articlesPerMonth: null,
    editions: "Unlimited, 32 pages + supplements", magazine: true, themes: "+ premium, upload/edit own, custom CSS",
    ads: "+ e-paper ad booking", analyticsHistory: "12 months", branding: "Removable", database: "Shared",
    support: "Priority + WhatsApp",
    plugins: ["comments", "polls", "analytics-gtm", "weather", "adsense", "ads-manager", "contact-form", "rss-import", "web-push", "newsletter", "live-blog", "cricket", "auto-post", "epaper-clip-share"],
  },
  {
    code: "business", name: "Business", priceMonthly: 7999, priceYearly: 79990, address: "Multiple domains / editions",
    storageGb: 500, maxFileMb: 50, maxVideoMb: 500, seats: null, articlesPerMonth: null,
    editions: "Unlimited, 64 pages, city editions", magazine: true, themes: "+ white-label, head code",
    ads: "+ multi-edition inventory", analyticsHistory: "24 months + export", branding: "White-label",
    database: "Shared · dedicated DB option", support: "Account manager, 99.9% SLA",
    plugins: ["comments", "polls", "analytics-gtm", "weather", "adsense", "ads-manager", "contact-form", "rss-import", "web-push", "newsletter", "live-blog", "cricket", "auto-post", "epaper-clip-share", "ai-assistant", "paywall", "public-api", "head-code"],
  },
];

export const addOns = [
  { code: "storage-50", name: "+50 GB storage", price: 299 },
  { code: "seat", name: "Extra seat", price: 149 },
  { code: "city-edition", name: "Extra city edition", price: 999 },
] as const;

export const GST_RATE = 0.18;
export const TRIAL_DAYS = 14;
export const GRACE_DAYS = 7;

export function planByCode(code: PlanCode): Plan {
  return plans.find((p) => p.code === code) ?? plans[0]!;
}

export const planOrder: PlanCode[] = ["free", "starter", "pro", "business"];
export const planAtLeast = (have: PlanCode, need: PlanCode) => planOrder.indexOf(have) >= planOrder.indexOf(need);

// Roles (PDF §2.1) and the frontend permission matrix used to simulate role-based access.
export type Role = "owner" | "admin" | "editor" | "reporter" | "designer" | "ad_manager";
export const roles: { code: Role; label: string; labelHi: string }[] = [
  { code: "owner", label: "Owner", labelHi: "मालिक" },
  { code: "admin", label: "Admin", labelHi: "एडमिन" },
  { code: "editor", label: "Editor", labelHi: "संपादक" },
  { code: "reporter", label: "Reporter", labelHi: "संवाददाता" },
  { code: "designer", label: "Designer", labelHi: "डिज़ाइनर" },
  { code: "ad_manager", label: "Ad manager", labelHi: "विज्ञापन प्रबंधक" },
];

export type Permission =
  | "articles.write" | "articles.publish" | "articles.delete" | "comments.moderate"
  | "media.write" | "site.design" | "epaper.design" | "epaper.publish"
  | "ads.manage" | "billing.manage" | "team.manage" | "settings.manage"
  | "features.manage" | "plugins.manage" | "analytics.view" | "seo.manage";

const all: Permission[] = ["articles.write", "articles.publish", "articles.delete", "comments.moderate", "media.write", "site.design", "epaper.design", "epaper.publish", "ads.manage", "billing.manage", "team.manage", "settings.manage", "features.manage", "plugins.manage", "analytics.view", "seo.manage"];

export const permissions: Record<Role, Permission[]> = {
  owner: all,
  admin: all.filter((p) => p !== "billing.manage"),
  editor: ["articles.write", "articles.publish", "articles.delete", "comments.moderate", "media.write", "epaper.publish", "analytics.view", "seo.manage"],
  reporter: ["articles.write", "media.write"],
  designer: ["media.write", "site.design", "epaper.design", "analytics.view"],
  ad_manager: ["ads.manage", "analytics.view", "media.write"],
};

export const can = (role: Role, perm: Permission) => permissions[role].includes(perm);

// Ad sizes (PDF §14).
export const webAdSlots = [
  { code: "leaderboard", name: "Leaderboard", size: "970×90 / 728×90", w: 728, h: 90 },
  { code: "ear-left", name: "Ear panel (left)", size: "180×90", w: 180, h: 90 },
  { code: "ear-right", name: "Ear panel (right)", size: "180×90", w: 180, h: 90 },
  { code: "mrec", name: "Medium rectangle", size: "300×250", w: 300, h: 250 },
  { code: "half-page", name: "Half page", size: "300×600", w: 300, h: 600 },
  { code: "in-article", name: "In-article", size: "Fluid 300×250", w: 300, h: 250 },
  { code: "sticky-mobile", name: "Sticky mobile", size: "320×50", w: 320, h: 50 },
] as const;

export const epaperAdSlots = [
  { code: "ep-ear", name: "Ear panels", size: "2 × 6 cm × 4 cm" },
  { code: "ep-front-strip", name: "Front strip", size: "Full width × 8 cm" },
  { code: "ep-quarter", name: "Quarter page", size: "¼ page" },
  { code: "ep-half", name: "Half page", size: "½ page" },
  { code: "ep-jacket", name: "Jacket", size: "Wrap-around full page" },
  { code: "ep-skybox", name: "Skybox", size: "Above masthead" },
] as const;

// Print page presets in millimetres (PDF §10).
export const pagePresets = [
  { code: "broadsheet", name: "Broadsheet", widthMm: 380, heightMm: 578, columns: 8 },
  { code: "berliner", name: "Berliner", widthMm: 315, heightMm: 470, columns: 6 },
  { code: "tabloid", name: "Tabloid", widthMm: 280, heightMm: 430, columns: 5 },
  { code: "a4-magazine", name: "A4 magazine", widthMm: 210, heightMm: 297, columns: 3 },
] as const;

export const reservedSlugs = ["www", "app", "api", "admin", "mail", "cdn", "epaper", "khabarcloud", "static", "help", "status", "demo"];
export const slugPattern = /^[a-z0-9-]{3,30}$/;

export const languages = [
  { code: "hi-IN", label: "हिन्दी", english: "Hindi" },
  { code: "en-IN", label: "English", english: "English" },
  { code: "mr-IN", label: "मराठी", english: "Marathi" },
  { code: "gu-IN", label: "ગુજરાતી", english: "Gujarati" },
  { code: "bn-IN", label: "বাংলা", english: "Bengali" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ", english: "Punjabi" },
  { code: "ur-IN", label: "اردو", english: "Urdu" },
] as const;

export const newspaperCategories = [
  "Daily newspaper", "Weekly newspaper", "City news portal", "Magazine", "TV / digital news", "Community bulletin",
] as const;

export const formatInr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
