import { z } from "zod";
import type { PlanCode, Role } from "@khabarcloud/config";

// ---------- Zod schemas for data that users create in forms ----------

export const articleStatus = z.enum(["draft", "review", "approved", "scheduled", "published", "archived"]);
export type ArticleStatus = z.infer<typeof articleStatus>;
export const articleKind = z.enum(["story", "gallery", "video", "live"]);
export type ArticleKind = z.infer<typeof articleKind>;

export const articleInput = z.object({
  title: z.string().trim().min(8, "Headline needs at least 8 characters").max(160),
  subtitle: z.string().trim().max(240).default(""),
  slug: z.string().trim().regex(/^[\p{L}\p{N}-]{3,120}$/u, "Use letters, numbers and hyphens"),
  kind: articleKind,
  categoryId: z.string().min(1, "Pick a section"),
  tagIds: z.array(z.string()).default([]),
  authorId: z.string().min(1, "Pick an author"),
  bodyHtml: z.string().default(""),
  excerpt: z.string().max(300).default(""),
  imageSeed: z.string().default(""),
  imageAlt: z.string().max(200).default(""),
  isBreaking: z.boolean().default(false),
  seoTitle: z.string().max(70, "Keep SEO titles under 70 characters").default(""),
  seoDescription: z.string().max(160, "Keep descriptions under 160 characters").default(""),
  canonicalUrl: z.string().default(""),
  scheduledAt: z.string().nullable().default(null),
  videoUrl: z.string().default(""),
  language: z.enum(["hi-IN", "en-IN"]),
});
export type ArticleInput = z.infer<typeof articleInput>;

export const signupInput = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  contact: z.string().trim().refine((v) => /^\S+@\S+\.\S+$/.test(v) || /^[6-9]\d{9}$/.test(v), "Enter an email or a 10-digit mobile number"),
  publicationName: z.string().trim().min(3, "Publication name needs 3+ characters").max(80),
  language: z.string().min(2),
  category: z.string().min(2),
  templateId: z.string().min(1, "Pick a template"),
  slug: z.string().regex(/^[a-z0-9-]{3,30}$/, "3–30 lowercase letters, numbers or hyphens"),
  plan: z.enum(["free", "starter", "pro", "business"]),
});
export type SignupInput = z.infer<typeof signupInput>;

export const campaignInput = z.object({
  name: z.string().trim().min(3),
  advertiserId: z.string().min(1, "Pick an advertiser"),
  channel: z.enum(["web", "epaper"]),
  slotCodes: z.array(z.string()).min(1, "Pick at least one slot"),
  startAt: z.string().min(1),
  endAt: z.string().min(1),
  priority: z.number().int().min(1).max(10),
  weight: z.number().int().min(1).max(100),
  budget: z.number().min(0),
});
export type CampaignInput = z.infer<typeof campaignInput>;

// ---------- Entity types ----------

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  nameLatin: string;
  tagline: string;
  language: "hi-IN" | "en-IN";
  city: string;
  plan: PlanCode;
  status: "active" | "trialing" | "past_due" | "suspended" | "deleted";
  themeId: string;
  primaryColor: string;
  customDomain: string | null;
  createdAt: string;
  trialEndsAt: string | null;
  storageUsedMb: number;
  seatsUsed: number;
  editionsThisMonth: number;
  articlesThisMonth: number;
  monthlyViews: number;
  noindex: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarHue: number;
  platformRole: "super_admin" | "support" | null;
  twoFactor: boolean;
  lastLoginAt: string;
}

export interface Member { tenantId: string; userId: string; role: Role; status: "active" | "invited"; joinedAt: string }

export interface Category { id: string; tenantId: string; slug: string; name: string; parentId: string | null; color: string; sortOrder: number; showInMenu: boolean }
export interface Tag { id: string; tenantId: string; slug: string; name: string }
export interface Author { id: string; tenantId: string; userId: string | null; name: string; slug: string; bio: string; beat: string; hue: number }

export interface Revision { id: string; at: string; byUserId: string; title: string; bodyHtml: string; note: string }

export interface Article {
  id: string;
  tenantId: string;
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  bodyHtml: string;
  kind: ArticleKind;
  status: ArticleStatus;
  categoryId: string;
  tagIds: string[];
  authorId: string;
  imageSeed: string;
  imageAlt: string;
  gallery: { seed: string; caption: string }[];
  videoUrl: string;
  liveUpdates: { at: string; text: string; pinned?: boolean }[];
  isBreaking: boolean;
  language: "hi-IN" | "en-IN";
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  publishedAt: string | null;
  updatedAt: string;
  createdAt: string;
  scheduledAt: string | null;
  views: number;
  revisions: Revision[];
}

export interface Comment { id: string; tenantId: string; articleId: string; name: string; text: string; at: string; status: "pending" | "approved" | "spam" | "rejected" }
export interface Poll { id: string; tenantId: string; question: string; options: { id: string; label: string; votes: number }[]; status: "open" | "closed"; endsAt: string }

export interface MediaAsset {
  id: string; tenantId: string; kind: "image" | "video" | "audio" | "document";
  name: string; folder: string; seed: string; mime: string; bytes: number; width: number | null; height: number | null;
  durationSec: number | null; alt: string; credit: string; uploadedAt: string; uploadedBy: string;
}

export interface Publication { id: string; tenantId: string; kind: "newspaper" | "magazine"; name: string; preset: string; widthMm: number; heightMm: number; columns: number; gutterMm: number }
export interface EditionZone { id: string; publicationId: string; name: string; kind: "national" | "state" | "city"; parentId: string | null }
export interface EditionSection { id: string; publicationId: string; name: string; slug: string; sortOrder: number; color: string }

export interface Edition {
  id: string; tenantId: string; publicationId: string; zoneId: string; date: string; title: string;
  status: "draft" | "rendering" | "published" | "failed"; pageCount: number; publishedAt: string | null; reads: number;
}

export interface StoryHotspot { articleId: string | null; headline: string; x: number; y: number; w: number; h: number; videoUrl?: string }

export interface Theme {
  id: string; tenantId: string | null; name: string; version: string; description: string; isPremium: boolean;
  tokens: { primary: string; accent: string; background: string; text: string; headingFont: string; bodyFont: string; radius: number };
  status: "published" | "draft"; previewHue: number; layoutStyle: "classic" | "magazine" | "compact" | "bold";
}

export interface SiteLayout { tenantId: string; pageType: "home" | "category" | "article" | "header" | "footer"; version: number; status: "draft" | "published"; data: unknown; savedAt: string; note: string }

export interface PluginDef {
  code: string; name: string; description: string; minPlan: PlanCode; level: "built-in" | "private" | "marketplace";
  version: string; publisher: string; permissions: string[]; slots: string[]; rating: number; installs: number;
  settingsSchema: { key: string; label: string; type: "string" | "boolean" | "number" | "select"; options?: string[]; default: string | number | boolean }[];
}
export interface PluginInstall { tenantId: string; code: string; enabled: boolean; version: string; settings: Record<string, string | number | boolean>; installedAt: string; errors24h: number; p95ms: number; calls24h: number }

export interface Webhook { id: string; tenantId: string; url: string; events: string[]; status: "active" | "failing" | "disabled"; lastDeliveryAt: string | null; secretPrefix: string }
export interface ApiKey { id: string; tenantId: string; name: string; type: "publishable" | "secret"; prefix: string; scopes: string[]; origins: string[]; createdAt: string; lastUsedAt: string | null; calls30d: number }

export interface AdSlot { id: string; tenantId: string; code: string; channel: "web" | "epaper"; name: string; size: string; placement: string; rateCard: number }
export interface Advertiser { id: string; tenantId: string; name: string; contact: string; phone: string; city: string; category: string }
export interface Campaign {
  id: string; tenantId: string; advertiserId: string; name: string; channel: "web" | "epaper"; slotCodes: string[];
  startAt: string; endAt: string; priority: number; weight: number; status: "scheduled" | "running" | "paused" | "ended" | "draft";
  impressions: number; clicks: number; revenue: number; budget: number; creativeIds: string[];
}
export interface Creative { id: string; tenantId: string; campaignId: string; name: string; size: string; seed: string; clickUrl: string; altText: string }
export interface AdBooking { id: string; tenantId: string; campaignId: string; slotCode: string; date: string; editionZone: string }

export interface Subscription { tenantId: string; plan: PlanCode; status: "trialing" | "active" | "past_due" | "canceled"; interval: "monthly" | "yearly"; periodEnd: string; provider: "razorpay" | "stripe" | null; cancelAtPeriodEnd: boolean }
export interface Invoice { id: string; tenantId: string; number: string; date: string; plan: PlanCode; amount: number; gst: number; total: number; status: "paid" | "due" | "failed" | "refunded"; provider: "razorpay" | "stripe" }
export interface Payment { id: string; tenantId: string; at: string; amount: number; method: string; status: "captured" | "failed" | "refunded"; reference: string }
export interface BillingProfile { tenantId: string; legalName: string; gstin: string; stateCode: string; address: string; city: string; pin: string; email: string }

export interface FeatureSetting {
  tenantId: string; key: string; name: string; enabled: boolean; minPlan: PlanCode; placements: string[];
  audience: { cities: string[]; devices: ("mobile" | "desktop" | "tablet")[]; languages: string[]; subscribers: "all" | "subscribers" | "non-subscribers" };
  schedule: { daily: string | null; tz: string; from: string | null; to: string | null };
  editRoles: Role[]; version: number; status: "published" | "draft"; publishedAt: string;
  history: { version: number; at: string; by: string; summary: string }[];
}

export interface WidgetConfig {
  tenantId: string; key: "live-tv" | "radio" | "weather" | "aqi" | "rashifal" | "cricket" | "city";
  name: string; enabled: boolean; provider: string; refresh: string; placements: string[]; schedule: string; settings: Record<string, string>;
}

export interface Notification { id: string; tenantId: string; at: string; title: string; body: string; kind: "info" | "success" | "warning" | "error"; read: boolean; href?: string }
export interface Activity { id: string; tenantId: string; at: string; userId: string; action: string; target: string }
export interface AuditEntry { id: string; at: string; actor: string; action: string; target: string; ip: string; reason?: string }
export interface AbuseReport { id: string; tenantId: string; at: string; reporter: string; reason: string; url: string; status: "open" | "reviewing" | "actioned" | "dismissed" }
export interface SupportTicket { id: string; tenantId: string; at: string; subject: string; priority: "low" | "normal" | "high" | "urgent"; status: "open" | "pending" | "solved"; assignee: string; messages: { from: string; at: string; text: string }[] }

export interface Domain { id: string; tenantId: string; hostname: string; isPrimary: boolean; verifyStatus: "pending" | "verified" | "failed"; sslStatus: "pending" | "active" | "failed"; addedAt: string; kind: "subdomain" | "custom" }
export interface Redirect { id: string; tenantId: string; from: string; to: string; code: 301 | 302; hits: number }
export interface SeoSettings { tenantId: string; defaultTitle: string; titleTemplate: string; description: string; gaId: string; gtmId: string; searchConsoleTag: string; googleNewsName: string; robots: string; indexNow: boolean; slugStyle: "unicode" | "transliterated" }

export interface DailyStat { date: string; views: number; readers: number; epaperReads: number; adImpressions: number; adClicks: number; revenue: number }

export interface Reader { id: string; tenantId: string; name: string; email: string; plan: "free" | "subscriber"; bookmarks: string[]; joinedAt: string }

export interface Template { id: string; name: string; kind: "website" | "epaper" | "magazine"; isPremium: boolean; hue: number; description: string }
