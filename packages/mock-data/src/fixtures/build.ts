import { plans, webAdSlots, epaperAdSlots, type Role } from "@khabarcloud/config";
import type * as T from "../types";
import { suryodayStories, dainikStories, hiComments, hiCommentNames, type StorySeed } from "./content-hi";
import { ledgerStories, enComments, enCommentNames } from "./content-en";

// Fixed clock so server and client render identical demo data.
export const NOW = Date.parse("2026-12-10T05:30:00.000Z");
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString();
const H = 3_600_000;
const D = 24 * H;

// Small deterministic PRNG so fixtures never change between reloads.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export interface Db {
  version: number;
  tenants: T.Tenant[];
  users: T.User[];
  members: T.Member[];
  categories: T.Category[];
  tags: T.Tag[];
  authors: T.Author[];
  articles: T.Article[];
  comments: T.Comment[];
  polls: T.Poll[];
  media: T.MediaAsset[];
  publications: T.Publication[];
  zones: T.EditionZone[];
  sections: T.EditionSection[];
  editions: T.Edition[];
  themes: T.Theme[];
  layouts: T.SiteLayout[];
  plugins: T.PluginDef[];
  pluginInstalls: T.PluginInstall[];
  webhooks: T.Webhook[];
  apiKeys: T.ApiKey[];
  adSlots: T.AdSlot[];
  advertisers: T.Advertiser[];
  campaigns: T.Campaign[];
  creatives: T.Creative[];
  bookings: T.AdBooking[];
  subscriptions: T.Subscription[];
  invoices: T.Invoice[];
  payments: T.Payment[];
  billingProfiles: T.BillingProfile[];
  features: T.FeatureSetting[];
  widgets: T.WidgetConfig[];
  notifications: T.Notification[];
  activity: T.Activity[];
  audit: T.AuditEntry[];
  abuse: T.AbuseReport[];
  tickets: T.SupportTicket[];
  domains: T.Domain[];
  redirects: T.Redirect[];
  seo: T.SeoSettings[];
  stats: Record<string, T.DailyStat[]>;
  readers: T.Reader[];
  templates: T.Template[];
  sources: Record<string, { source: string; share: number }[]>;
  devices: Record<string, { device: string; share: number }[]>;
}

const catSets: Record<string, [string, string, string][]> = {
  hi: [
    ["desh", "देश", "#1E293B"], ["pradesh", "मध्य प्रदेश", "#0F766E"], ["shahar", "शहर", "#E11D48"], ["khel", "खेल", "#16A34A"],
    ["vyapar", "व्यापार", "#B45309"], ["manoranjan", "मनोरंजन", "#7C3AED"], ["tech", "टेक", "#2563EB"], ["dharm", "धर्म-आस्था", "#C2410C"],
  ],
  en: [
    ["city", "City", "#E11D48"], ["business", "Business", "#B45309"], ["sports", "Sports", "#16A34A"], ["education", "Education", "#2563EB"],
    ["culture", "Culture", "#7C3AED"], ["india", "India", "#1E293B"], ["opinion", "Opinion", "#0F766E"], ["tech", "Tech", "#0369A1"],
  ],
};

const authorSets: Record<string, [string, string, string][]> = {
  hi: [
    ["अनुराग मिश्रा", "शहर संवाददाता", "नगर निगम, परिवहन और शहरी विकास पर 12 वर्षों से रिपोर्टिंग।"],
    ["कविता सोलंकी", "शिक्षा व पर्यावरण", "स्कूलों, विश्वविद्यालयों और पर्यावरण से जुड़ी ख़बरें।"],
    ["विक्रम राठौर", "खेल संपादक", "क्रिकेट और ओलंपिक खेलों के जानकार, 300 से अधिक मैच कवर किए।"],
    ["डॉ. सीमा दुबे", "राजनीतिक संपादक", "संसद और विधानसभा की कार्यवाही पर विश्लेषण।"],
    ["राहुल जैन", "व्यापार संवाददाता", "मंडी, उद्योग और निवेश से जुड़ी ख़बरें।"],
    ["आयशा ख़ान", "मनोरंजन व संस्कृति", "सिनेमा, रंगमंच और लोक कला पर लेखन।"],
  ],
  en: [
    ["Meera Joshi", "City editor", "Covers civic infrastructure, transport and local government in Pune."],
    ["Arjun Rao", "Education reporter", "Writes about schools, universities and youth."],
    ["Nikhil Sathe", "Business correspondent", "Tracks startups, manufacturing and the regional economy."],
    ["Priyanka Iyer", "Sports writer", "Covers domestic cricket and athletics."],
    ["Tanvi Gokhale", "Culture & photo desk", "Music, theatre and photo features."],
  ],
};

function bodyHtml(seed: StorySeed) {
  const [first, ...rest] = seed.paras;
  let html = `<p>${first}</p>`;
  if (seed.quote) html += `<blockquote><p>${seed.quote}</p></blockquote>`;
  rest.forEach((p, i) => { html += i === 0 && rest.length > 1 ? `<h2>${seed.title.split(":")[0]!.split(",")[0]}</h2><p>${p}</p>` : `<p>${p}</p>`; });
  return html;
}

function tenantContent(db: Db, tenant: T.Tenant, stories: StorySeed[], lang: "hi" | "en", seedNo: number) {
  const rand = rng(seedNo);
  const cats = catSets[lang]!.map(([slug, name, color], i): T.Category => ({ id: `${tenant.id}-cat-${slug}`, tenantId: tenant.id, slug, name, parentId: null, color, sortOrder: i, showInMenu: true }));
  db.categories.push(...cats);
  const authors = authorSets[lang]!.map(([name, beat, bio], i): T.Author => ({
    id: `${tenant.id}-au-${i}`, tenantId: tenant.id, userId: i === 0 ? "u-owner-" + tenant.id : null, name, beat, bio,
    slug: lang === "hi" ? `author-${i + 1}` : name.toLowerCase().replace(/[^a-z]+/g, "-"), hue: (i * 57 + seedNo * 13) % 360,
  }));
  db.authors.push(...authors);
  const tagMap = new Map<string, T.Tag>();
  stories.forEach((s, idx) => {
    const tagIds = s.tags.map((name) => {
      let tag = tagMap.get(name);
      if (!tag) {
        tag = { id: `${tenant.id}-tag-${tagMap.size}`, tenantId: tenant.id, name, slug: lang === "hi" ? `tag-${tagMap.size + 1}` : name.toLowerCase().replace(/[^a-z0-9]+/g, "-") };
        tagMap.set(name, tag);
      }
      return tag.id;
    });
    const status = s.status ?? "published";
    const ageMs = idx * 3.2 * H + rand() * 2 * H + 20 * 60_000;
    const published = status === "published" ? iso(ageMs) : null;
    const id = `${tenant.id}-a-${idx + 1}`;
    const article: T.Article = {
      id, tenantId: tenant.id, slug: s.slug, title: s.title, subtitle: s.subtitle,
      excerpt: s.paras[0]!.slice(0, 180), bodyHtml: bodyHtml(s), kind: s.kind ?? "story", status,
      categoryId: `${tenant.id}-cat-${s.cat}`, tagIds, authorId: authors[s.author % authors.length]!.id,
      imageSeed: `${s.cat}-${idx}`, imageAlt: s.subtitle.slice(0, 90),
      gallery: s.kind === "gallery" ? Array.from({ length: 6 }, (_, g) => ({ seed: `${s.cat}-${idx}-g${g}`, caption: lang === "hi" ? `फ़ेस्टिवल की झलक ${g + 1}` : `Construction progress, view ${g + 1}` })) : [],
      videoUrl: s.kind === "video" ? "https://www.youtube.com/embed/live_stream?channel=demo" : "",
      liveUpdates: s.kind === "live" ? [
        { at: iso(10 * 60_000), text: lang === "hi" ? "दिल्ली के सफ़दरजंग में न्यूनतम तापमान 3.8 डिग्री दर्ज किया गया।" : "Shivajinagar AQI reads 212 at 10 am; Hadapsar at 198.", pinned: true },
        { at: iso(45 * 60_000), text: lang === "hi" ? "इंदौर में सुबह 7 बजे पारा 8.2 डिग्री, घना कोहरा रहा।" : "Civic body orders sprinklers at 40 construction sites." },
        { at: iso(95 * 60_000), text: lang === "hi" ? "रेलवे ने कोहरे के कारण 22 ट्रेनों के देरी से चलने की सूचना दी।" : "Doctors at Sassoon hospital report a rise in respiratory cases." },
        { at: iso(150 * 60_000), text: lang === "hi" ? "मौसम विभाग: अगले 48 घंटे में तापमान 2-3 डिग्री और गिरेगा।" : "IMD expects winds to pick up by Friday, improving air quality." },
      ] : [],
      isBreaking: !!s.breaking, language: tenant.language,
      seoTitle: s.title.slice(0, 68), seoDescription: s.subtitle.slice(0, 155), canonicalUrl: "",
      publishedAt: published, updatedAt: iso(Math.max(ageMs - 40 * 60_000, 5 * 60_000)), createdAt: iso(ageMs + 2 * H),
      scheduledAt: status === "scheduled" ? new Date(NOW + 20 * H).toISOString() : null,
      views: status === "published" ? Math.round(2000 + rand() * 38000) : 0,
      revisions: [
        { id: `${id}-r1`, at: iso(ageMs + 2 * H), byUserId: "u-owner-" + tenant.id, title: s.title.replace(/,.*$/, ""), bodyHtml: `<p>${s.paras[0]}</p>`, note: lang === "hi" ? "पहला ड्राफ़्ट" : "First draft" },
        { id: `${id}-r2`, at: iso(ageMs + H), byUserId: "u-owner-" + tenant.id, title: s.title, bodyHtml: bodyHtml(s), note: lang === "hi" ? "संपादक ने तथ्य जाँचे" : "Copy-edited and fact-checked" },
      ],
    };
    db.articles.push(article);
    const names = lang === "hi" ? hiCommentNames : enCommentNames;
    const texts = lang === "hi" ? hiComments : enComments;
    if (status === "published") {
      for (let c = 0; c < 2 + (idx % 3); c++) {
        db.comments.push({
          id: `${id}-c${c}`, tenantId: tenant.id, articleId: id, name: names[(idx + c) % names.length]!, text: texts[(idx * 2 + c) % texts.length]!,
          at: iso(ageMs - (c + 1) * 25 * 60_000 > 0 ? ageMs - (c + 1) * 25 * 60_000 : 60_000), status: c === 2 ? "pending" : idx % 7 === 3 && c === 1 ? "spam" : "approved",
        });
      }
    }
  });
  db.tags.push(...tagMap.values());

  db.polls.push(
    lang === "hi"
      ? { id: `${tenant.id}-poll-1`, tenantId: tenant.id, question: "क्या शहर में मेट्रो शुरू होने के बाद आप निजी वाहन का उपयोग कम करेंगे?", status: "open", endsAt: new Date(NOW + 3 * D).toISOString(), options: [{ id: "o1", label: "हाँ, ज़रूर", votes: 1842 }, { id: "o2", label: "कुछ हद तक", votes: 967 }, { id: "o3", label: "नहीं", votes: 412 }] }
      : { id: `${tenant.id}-poll-1`, tenantId: tenant.id, question: "Will you switch to the metro for your daily commute once Line 3 opens?", status: "open", endsAt: new Date(NOW + 3 * D).toISOString(), options: [{ id: "o1", label: "Yes, every day", votes: 2210 }, { id: "o2", label: "A few days a week", votes: 1180 }, { id: "o3", label: "No", votes: 530 }] },
    lang === "hi"
      ? { id: `${tenant.id}-poll-2`, tenantId: tenant.id, question: "स्वच्छता सर्वेक्षण में इंदौर फिर नंबर वन बनेगा?", status: "closed", endsAt: iso(4 * D), options: [{ id: "o1", label: "हाँ", votes: 5120 }, { id: "o2", label: "नहीं", votes: 640 }] }
      : { id: `${tenant.id}-poll-2`, tenantId: tenant.id, question: "Should schools shift timings during the cold wave?", status: "closed", endsAt: iso(4 * D), options: [{ id: "o1", label: "Yes", votes: 1420 }, { id: "o2", label: "No", votes: 880 }] },
  );

  // Media library
  const folders = lang === "hi" ? ["समाचार फ़ोटो", "ई-पेपर", "विज्ञापन", "वीडियो"] : ["News photos", "E-paper", "Ads", "Video"];
  db.articles.filter((a) => a.tenantId === tenant.id).forEach((a, i) => {
    db.media.push({ id: `${tenant.id}-m-${i}`, tenantId: tenant.id, kind: "image", name: `${a.slug}.webp`, folder: folders[0]!, seed: a.imageSeed, mime: "image/webp", bytes: Math.round(180_000 + rand() * 420_000), width: 2560, height: 1440, durationSec: null, alt: a.imageAlt, credit: lang === "hi" ? "फ़ोटो: संवाददाता" : "Photo: Staff", uploadedAt: a.createdAt, uploadedBy: authors[0]!.name });
  });
  [["epaper-masthead.svg", "image/svg+xml", folders[1]], ["front-page-template.webp", "image/webp", folders[1]], ["sharma-jewellers-quarter.webp", "image/webp", folders[2]], ["city-hospital-strip.webp", "image/webp", folders[2]]].forEach(([name, mime, folder], i) =>
    db.media.push({ id: `${tenant.id}-mx-${i}`, tenantId: tenant.id, kind: "image", name: name!, folder: folder!, seed: `asset-${i}`, mime: mime!, bytes: Math.round(90_000 + rand() * 300_000), width: 1600, height: 900, durationSec: null, alt: name!, credit: "", uploadedAt: iso((i + 3) * D), uploadedBy: authors[1]!.name }));
  db.media.push(
    { id: `${tenant.id}-v-0`, tenantId: tenant.id, kind: "video", name: lang === "hi" ? "narmada-vishram-grih.mp4" : "chakan-plant-tour.mp4", folder: folders[3]!, seed: "video-0", mime: "video/mp4", bytes: 48_000_000, width: 1920, height: 1080, durationSec: 184, alt: "", credit: "", uploadedAt: iso(2 * D), uploadedBy: authors[0]!.name },
    { id: `${tenant.id}-v-1`, tenantId: tenant.id, kind: "video", name: lang === "hi" ? "mayor-interview.mp4" : "aqi-explainer.mp4", folder: folders[3]!, seed: "video-1", mime: "video/mp4", bytes: 31_500_000, width: 1280, height: 720, durationSec: 342, alt: "", credit: "", uploadedAt: iso(5 * D), uploadedBy: authors[2]!.name },
    { id: `${tenant.id}-au-0`, tenantId: tenant.id, kind: "audio", name: lang === "hi" ? "subah-ka-bulletin.mp3" : "morning-bulletin.mp3", folder: folders[3]!, seed: "audio-0", mime: "audio/mpeg", bytes: 4_200_000, width: null, height: null, durationSec: 262, alt: "", credit: "", uploadedAt: iso(D), uploadedBy: authors[1]!.name },
    { id: `${tenant.id}-doc-0`, tenantId: tenant.id, kind: "document", name: "rate-card-2027.pdf", folder: folders[2]!, seed: "doc-0", mime: "application/pdf", bytes: 820_000, width: null, height: null, durationSec: null, alt: "", credit: "", uploadedAt: iso(9 * D), uploadedBy: authors[0]!.name },
  );
}

function makeStats(seed: number, base: number): T.DailyStat[] {
  const rand = rng(seed);
  return Array.from({ length: 90 }, (_, i) => {
    const day = new Date(NOW - (89 - i) * D);
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const growth = 0.7 + i / 300;
    const views = Math.round(base * growth * (weekend ? 0.82 : 1) * (0.85 + rand() * 0.3));
    const imp = Math.round(views * 2.4);
    const clicks = Math.round(imp * (0.004 + rand() * 0.004));
    return { date: day.toISOString().slice(0, 10), views, readers: Math.round(views * 0.38), epaperReads: Math.round(views * 0.09), adImpressions: imp, adClicks: clicks, revenue: Math.round(imp * 0.045) };
  });
}

export function buildDb(): Db {
  const db: Db = {
    version: 1, tenants: [], users: [], members: [], categories: [], tags: [], authors: [], articles: [], comments: [], polls: [], media: [],
    publications: [], zones: [], sections: [], editions: [], themes: [], layouts: [], plugins: [], pluginInstalls: [], webhooks: [], apiKeys: [],
    adSlots: [], advertisers: [], campaigns: [], creatives: [], bookings: [], subscriptions: [], invoices: [], payments: [], billingProfiles: [],
    features: [], widgets: [], notifications: [], activity: [], audit: [], abuse: [], tickets: [], domains: [], redirects: [], seo: [], stats: {}, readers: [], templates: [],
    sources: {}, devices: {},
  };

  const t = (o: Partial<T.Tenant> & Pick<T.Tenant, "id" | "slug" | "name" | "nameLatin">): T.Tenant => ({
    tagline: "", language: "hi-IN", city: "", plan: "free", status: "active", themeId: "theme-classic", primaryColor: "#E11D48", customDomain: null,
    createdAt: iso(200 * D), trialEndsAt: null, storageUsedMb: 400, seatsUsed: 2, editionsThisMonth: 4, articlesThisMonth: 40, monthlyViews: 120_000, noindex: false, ...o,
  });

  db.tenants.push(
    t({ id: "t-suryoday", slug: "suryodaytimes", name: "सूर्योदय टाइम्स", nameLatin: "Suryoday Times", tagline: "मालवा की सच्ची आवाज़", city: "इंदौर", plan: "pro", status: "active", themeId: "theme-classic", primaryColor: "#E11D48", customDomain: "suryodaytimes.in", createdAt: iso(320 * D), storageUsedMb: 38_400, seatsUsed: 11, editionsThisMonth: 9, articlesThisMonth: 486, monthlyViews: 1_840_000 }),
    t({ id: "t-dainik", slug: "dainiknews", name: "दैनिक न्यूज़", nameLatin: "Dainik News", tagline: "लखनऊ से हर सुबह", city: "लखनऊ", plan: "starter", status: "trialing", themeId: "theme-bold", primaryColor: "#B91C1C", createdAt: iso(6 * D), trialEndsAt: new Date(NOW + 8 * D).toISOString(), storageUsedMb: 2_100, seatsUsed: 3, editionsThisMonth: 2, articlesThisMonth: 64, monthlyViews: 92_000 }),
    t({ id: "t-ledger", slug: "puneledger", name: "The Pune Ledger", nameLatin: "The Pune Ledger", tagline: "Pune, every morning", language: "en-IN", city: "Pune", plan: "business", themeId: "theme-magazine", primaryColor: "#0F766E", customDomain: "puneledger.com", createdAt: iso(410 * D), storageUsedMb: 142_000, seatsUsed: 24, editionsThisMonth: 9, articlesThisMonth: 712, monthlyViews: 3_920_000 }),
  );
  const extra: [string, string, string, T.Tenant["plan"], T.Tenant["status"], string][] = [
    ["jaipurjagran", "जयपुर जागरण", "Jaipur Jagran", "pro", "active", "जयपुर"], ["nagpurnews24", "नागपुर न्यूज़ 24", "Nagpur News 24", "starter", "past_due", "नागपुर"],
    ["bhopalbhaskarline", "भोपाल लाइन", "Bhopal Line", "free", "active", "भोपाल"], ["kochiherald", "Kochi Herald", "Kochi Herald", "starter", "active", "Kochi"],
    ["patnaprabhat", "पटना प्रभात", "Patna Prabhat", "free", "suspended", "पटना"], ["suratsamachar", "સુરત સમાચાર", "Surat Samachar", "pro", "trialing", "Surat"],
    ["dehradunpost", "देहरादून पोस्ट", "Dehradun Post", "free", "active", "देहरादून"], ["raipurtoday", "रायपुर टुडे", "Raipur Today", "business", "active", "रायपुर"],
  ];
  extra.forEach(([slug, name, latin, plan, status, city], i) => db.tenants.push(t({ id: `t-${slug}`, slug, name, nameLatin: latin, plan, status, city, createdAt: iso((20 + i * 37) * D), storageUsedMb: 300 + i * 2900, seatsUsed: 1 + (i % 5), monthlyViews: 20_000 + i * 61_000, trialEndsAt: status === "trialing" ? new Date(NOW + (3 + i) * D).toISOString() : null, noindex: plan === "free" && i % 2 === 0 })));

  // Users and memberships
  const roleOrder: Role[] = ["owner", "admin", "editor", "reporter", "designer", "ad_manager"];
  const people: [string, string][] = [["Ramesh Agrawal", "ramesh"], ["Sunita Patidar", "sunita"], ["Imran Qureshi", "imran"], ["Pooja Chouhan", "pooja"], ["Devendra Yadav", "devendra"], ["Kiran Malviya", "kiran"]];
  for (const tenant of db.tenants.slice(0, 3)) {
    people.forEach(([name, handle], i) => {
      const id = i === 0 ? `u-owner-${tenant.id}` : `u-${handle}-${tenant.id}`;
      db.users.push({ id, name: tenant.id === "t-ledger" && i === 0 ? "Meera Joshi" : name, email: `${handle}@${tenant.slug}.in`, phone: `98${String(26000000 + i * 1311 + tenant.slug.length * 77).padStart(8, "0")}`, avatarHue: (i * 60 + 10) % 360, platformRole: null, twoFactor: i < 2, lastLoginAt: iso(i * 5 * H + 20 * 60_000) });
      db.members.push({ tenantId: tenant.id, userId: id, role: roleOrder[i]!, status: i === 5 && tenant.id === "t-dainik" ? "invited" : "active", joinedAt: iso((100 - i * 9) * D) });
    });
  }
  db.users.push({ id: "u-platform", name: "Platform Owner", email: "connect.ukrootsfarm@gmail.com", phone: "8679998034", avatarHue: 220, platformRole: "super_admin", twoFactor: false, lastLoginAt: iso(30 * 60_000) });
  db.users.push({ id: "u-support", name: "Support Desk", email: "support@khabarcloud.in", phone: "9000000000", avatarHue: 160, platformRole: "support", twoFactor: true, lastLoginAt: iso(3 * H) });

  const tS = db.tenants[0]!, tD = db.tenants[1]!, tL = db.tenants[2]!;
  tenantContent(db, tS, suryodayStories, "hi", 11);
  tenantContent(db, tD, dainikStories, "hi", 23);
  tenantContent(db, tL, ledgerStories, "en", 37);

  // E-paper publications, zones, sections, editions
  for (const tenant of [tS, tD, tL]) {
    const hi = tenant.language === "hi-IN";
    const pub: T.Publication = { id: `${tenant.id}-pub-1`, tenantId: tenant.id, kind: "newspaper", name: tenant.name, preset: "berliner", widthMm: 315, heightMm: 470, columns: 6, gutterMm: 4 };
    const mag: T.Publication = { id: `${tenant.id}-pub-2`, tenantId: tenant.id, kind: "magazine", name: hi ? `${tenant.name} रविवारीय` : `${tenant.name} Weekend`, preset: "a4-magazine", widthMm: 210, heightMm: 297, columns: 3, gutterMm: 5 };
    db.publications.push(pub, mag);
    const cityNames = hi ? (tenant.id === "t-dainik" ? ["उत्तर प्रदेश", "लखनऊ", "कानपुर"] : ["मध्य प्रदेश", "इंदौर", "उज्जैन", "भोपाल"]) : ["Maharashtra", "Pune City", "Pimpri-Chinchwad"];
    cityNames.forEach((n, i) => db.zones.push({ id: `${pub.id}-z${i}`, publicationId: pub.id, name: n, kind: i === 0 ? "state" : "city", parentId: i === 0 ? null : `${pub.id}-z0` }));
    const secNames = hi ? [["मुख पृष्ठ", "#E11D48"], ["शहर", "#0F766E"], ["प्रदेश", "#1E293B"], ["देश-विदेश", "#2563EB"], ["खेल", "#16A34A"], ["व्यापार", "#B45309"]] : [["Front page", "#E11D48"], ["City", "#0F766E"], ["State", "#1E293B"], ["Nation & World", "#2563EB"], ["Sports", "#16A34A"], ["Business", "#B45309"]];
    secNames.forEach(([n, c], i) => db.sections.push({ id: `${pub.id}-s${i}`, publicationId: pub.id, name: n!, slug: `section-${i + 1}`, sortOrder: i, color: c! }));
    for (let d = 0; d < 10; d++) {
      const date = new Date(NOW - d * D).toISOString().slice(0, 10);
      db.editions.push({ id: `${tenant.id}-ed-${d}`, tenantId: tenant.id, publicationId: pub.id, zoneId: `${pub.id}-z1`, date, title: hi ? `${cityNames[1]} संस्करण` : `${cityNames[1]} edition`, status: d === 0 ? "published" : d === 1 && tenant.id === "t-dainik" ? "failed" : "published", pageCount: 12, publishedAt: iso(d * D + 18 * H), reads: 4000 + d * 311 });
    }
    db.editions.push({ id: `${tenant.id}-ed-next`, tenantId: tenant.id, publicationId: pub.id, zoneId: `${pub.id}-z1`, date: new Date(NOW + D).toISOString().slice(0, 10), title: hi ? "कल का अंक" : "Tomorrow's edition", status: "draft", pageCount: 8, publishedAt: null, reads: 0 });
    db.editions.push({ id: `${tenant.id}-mag-1`, tenantId: tenant.id, publicationId: mag.id, zoneId: `${pub.id}-z0`, date: new Date(NOW - 4 * D).toISOString().slice(0, 10), title: hi ? "रविवारीय विशेषांक: सर्दियों का सफ़र" : "Weekend special: Winter trails", status: "published", pageCount: 16, publishedAt: iso(4 * D), reads: 2900 });
  }

  // Themes and templates
  db.themes.push(
    { id: "theme-classic", tenantId: null, name: "Akhbaar Classic", version: "2.3.0", description: "Dense front page with ear panels, breaking ticker and category rows.", isPremium: false, status: "published", previewHue: 350, layoutStyle: "classic", tokens: { primary: "#E11D48", accent: "#F59E0B", background: "#FFFFFF", text: "#0F172A", headingFont: "Noto Serif Devanagari", bodyFont: "Noto Sans Devanagari", radius: 4 } },
    { id: "theme-magazine", tenantId: null, name: "Weekend Magazine", version: "1.8.1", description: "Large imagery, generous whitespace and serif headlines for long reads.", isPremium: true, status: "published", previewHue: 170, layoutStyle: "magazine", tokens: { primary: "#0F766E", accent: "#F59E0B", background: "#FFFDF8", text: "#1C1917", headingFont: "Noto Serif Devanagari", bodyFont: "Noto Sans Devanagari", radius: 2 } },
    { id: "theme-compact", tenantId: null, name: "City Compact", version: "1.2.0", description: "Mobile-first list layout for hyperlocal portals with many short updates.", isPremium: false, status: "published", previewHue: 220, layoutStyle: "compact", tokens: { primary: "#2563EB", accent: "#F59E0B", background: "#F8FAFC", text: "#0F172A", headingFont: "Noto Sans Devanagari", bodyFont: "Noto Sans Devanagari", radius: 8 } },
    { id: "theme-bold", tenantId: null, name: "Bold Headlines", version: "3.0.2", description: "High-contrast tabloid style with big type for breaking-news heavy sites.", isPremium: true, status: "published", previewHue: 0, layoutStyle: "bold", tokens: { primary: "#B91C1C", accent: "#FACC15", background: "#FFFFFF", text: "#111827", headingFont: "Noto Sans Devanagari", bodyFont: "Noto Sans Devanagari", radius: 0 } },
    { id: "theme-suryoday-custom", tenantId: tS.id, name: "Suryoday Diwali Edition", version: "0.4.0", description: "Uploaded theme: festive colours on top of Akhbaar Classic.", isPremium: false, status: "draft", previewHue: 30, layoutStyle: "classic", tokens: { primary: "#C2410C", accent: "#F59E0B", background: "#FFFBF5", text: "#1C1917", headingFont: "Noto Serif Devanagari", bodyFont: "Noto Sans Devanagari", radius: 6 } },
  );
  db.templates.push(
    { id: "tpl-daily", name: "Daily newspaper", kind: "website", isPremium: false, hue: 350, description: "Front page, 8 sections, e-paper widget." },
    { id: "tpl-hyperlocal", name: "Hyperlocal city portal", kind: "website", isPremium: false, hue: 220, description: "Short updates, city widgets, WhatsApp-first sharing." },
    { id: "tpl-magazine", name: "Magazine", kind: "website", isPremium: true, hue: 170, description: "Long reads, galleries and a weekly issue." },
    { id: "tpl-tv", name: "TV & video news", kind: "website", isPremium: true, hue: 270, description: "Live TV hero, video rows and breaking ticker." },
    { id: "tpl-ep-front", name: "Hindi front page (Berliner)", kind: "epaper", isPremium: false, hue: 10, description: "Masthead, lead story, 4 briefs and ear panels." },
    { id: "tpl-ep-city", name: "City page, 6 columns", kind: "epaper", isPremium: false, hue: 190, description: "Modular grid with a half-page ad box." },
    { id: "tpl-ep-sports", name: "Sports page", kind: "epaper", isPremium: true, hue: 130, description: "Photo-led layout with score table." },
    { id: "tpl-mag-cover", name: "Magazine cover", kind: "magazine", isPremium: true, hue: 40, description: "Full-bleed cover with cover lines." },
  );
  for (const tenant of [tS, tD, tL]) {
    for (const pageType of ["home", "category", "article", "header", "footer"] as const) {
      db.layouts.push({ tenantId: tenant.id, pageType, version: 3, status: "published", data: null, savedAt: iso(3 * D), note: "Initial layout from template" });
    }
  }

  // Plugins (built-in modules + private + marketplace)
  const p = (code: string, name: string, description: string, minPlan: T.PluginDef["minPlan"], level: T.PluginDef["level"], extra: Partial<T.PluginDef> = {}): T.PluginDef => ({
    code, name, description, minPlan, level, version: "1.0.0", publisher: level === "built-in" ? "KhabarCloud" : "Third party", permissions: ["articles:read"], slots: ["article-bottom"], rating: 4.5, installs: 1200, settingsSchema: [], ...extra,
  });
  db.plugins.push(
    p("comments", "Comments", "Moderated reader comments with spam filtering.", "free", "built-in", { settingsSchema: [{ key: "moderation", label: "Moderation", type: "select", options: ["Pre-moderate", "Post-moderate"], default: "Pre-moderate" }, { key: "guests", label: "Allow guest comments", type: "boolean", default: true }], installs: 4100, rating: 4.6 }),
    p("polls", "Polls", "Run reader polls on the home page and in articles.", "free", "built-in", { installs: 3200 }),
    p("analytics-gtm", "Google Analytics / GTM", "Add your GA4 measurement ID or GTM container.", "free", "built-in", { settingsSchema: [{ key: "gaId", label: "GA4 ID", type: "string", default: "G-XXXXXXX" }], slots: ["head"], installs: 3900 }),
    p("weather", "Weather", "City weather in the header and sidebar.", "free", "built-in", { installs: 2800, slots: ["header-badge", "sidebar"] }),
    p("adsense", "AdSense fill", "Fills empty web ad slots with Google AdSense.", "starter", "built-in", { settingsSchema: [{ key: "client", label: "Publisher ID", type: "string", default: "ca-pub-0000000000000000" }], installs: 1900 }),
    p("ads-manager", "Ads manager", "Direct-sold campaigns, creatives and bookings.", "starter", "built-in", { installs: 1700 }),
    p("contact-form", "Contact form", "Reader contact and news-tip form with captcha.", "starter", "built-in", { installs: 1500 }),
    p("rss-import", "RSS import", "Import stories from an RSS feed (e.g. from WordPress).", "starter", "built-in", { installs: 640 }),
    p("web-push", "Web push", "Breaking-news push notifications to readers.", "pro", "built-in", { installs: 980 }),
    p("newsletter", "Newsletter", "Daily morning email digest with sign-up widget.", "pro", "built-in", { installs: 870 }),
    p("live-blog", "Live blog", "Minute-by-minute updates with pinned posts.", "pro", "built-in", { installs: 760 }),
    p("cricket", "Cricket scores", "Live scorecards (data-provider fee applies).", "pro", "built-in", { installs: 1310 }),
    p("auto-post", "Auto-post to social", "Post new stories to Facebook and LinkedIn pages.", "pro", "built-in", { installs: 540 }),
    p("epaper-clip-share", "E-paper clip & share", "Readers crop a story from the e-paper and share it.", "pro", "built-in", { installs: 690 }),
    p("ai-assistant", "AI newsroom assistant", "Headline and summary suggestions, Hindi ↔ English drafts. Editor approves every output.", "business", "built-in", { installs: 120 }),
    p("paywall", "Reader paywall", "Subscriber-only e-paper pages and premium stories.", "business", "built-in", { installs: 210 }),
    p("public-api", "Public API", "Publishable and secret API keys for apps and partners.", "business", "built-in", { installs: 95 }),
    p("head-code", "Custom head code", "Verified meta tags in <head> (no scripts on tenant pages).", "business", "built-in", { installs: 80 }),
    p("election-board", "Election results board", "Constituency-wise live results from your own feed.", "pro", "private", { version: "0.3.0", publisher: "Suryoday Tech", permissions: ["articles:read", "theme:read"], slots: ["home-top", "article-sidebar"], settingsSchema: [{ key: "state", label: "State", type: "string", default: "Madhya Pradesh" }], installs: 1, rating: 0 }),
    p("mandi-bhav", "Mandi bhav ticker", "Daily commodity prices from APMC markets.", "starter", "marketplace", { version: "2.1.0", publisher: "AgriData Labs", permissions: ["theme:read"], slots: ["home-top", "sidebar"], installs: 410, rating: 4.3 }),
    p("job-board", "Local job board", "Classified job listings with employer self-service.", "pro", "marketplace", { version: "1.4.2", publisher: "NaukriLocal", permissions: ["theme:read", "readers:none"], slots: ["sidebar"], installs: 230, rating: 4.1 }),
    p("obituaries", "Shraddhanjali (obituaries)", "Paid obituary notices with photo and family details.", "starter", "marketplace", { version: "1.0.5", publisher: "SmritiTech", slots: ["sidebar", "category-bottom"], installs: 150, rating: 4.7 }),
  );
  const installed = ["comments", "polls", "analytics-gtm", "weather", "adsense", "ads-manager", "newsletter", "live-blog", "cricket", "epaper-clip-share", "election-board", "mandi-bhav"];
  for (const tenant of [tS, tD, tL]) {
    installed.forEach((code, i) => {
      const def = db.plugins.find((x) => x.code === code)!;
      if (tenant.id === "t-dainik" && i > 6) return;
      db.pluginInstalls.push({ tenantId: tenant.id, code, enabled: !(code === "cricket" && tenant.id === "t-ledger"), version: def.version, settings: Object.fromEntries(def.settingsSchema.map((s) => [s.key, s.default])), installedAt: iso((60 - i * 3) * D), errors24h: code === "election-board" ? 7 : code === "mandi-bhav" ? 1 : 0, p95ms: 80 + i * 23, calls24h: 1000 + i * 870 });
    });
    db.webhooks.push(
      { id: `${tenant.id}-wh-1`, tenantId: tenant.id, url: `https://hooks.${tenant.slug}.in/khabarcloud/published`, events: ["article.published", "edition.published"], status: "active", lastDeliveryAt: iso(14 * 60_000), secretPrefix: "whsec_7Hc2" },
      { id: `${tenant.id}-wh-2`, tenantId: tenant.id, url: "https://erp.example-agency.in/api/ads-sync", events: ["campaign.updated"], status: "failing", lastDeliveryAt: iso(2 * H), secretPrefix: "whsec_Q91x" },
    );
    db.apiKeys.push(
      { id: `${tenant.id}-key-1`, tenantId: tenant.id, name: "Android app", type: "publishable", prefix: "pk_live_8f2a", scopes: ["articles:read", "editions:read"], origins: ["app://in.news.android"], createdAt: iso(80 * D), lastUsedAt: iso(3 * 60_000), calls30d: 1_240_000 },
      { id: `${tenant.id}-key-2`, tenantId: tenant.id, name: "Election results importer", type: "secret", prefix: "sk_live_c71d", scopes: ["articles:write"], origins: [], createdAt: iso(12 * D), lastUsedAt: iso(26 * H), calls30d: 3100 },
    );
  }

  // Ads
  for (const tenant of [tS, tD, tL]) {
    const hi = tenant.language === "hi-IN";
    webAdSlots.forEach((s, i) => db.adSlots.push({ id: `${tenant.id}-slot-${s.code}`, tenantId: tenant.id, code: s.code, channel: "web", name: s.name, size: s.size, placement: ["Home top", "Masthead left", "Masthead right", "Sidebar", "Sidebar sticky", "Article body", "Mobile bottom"][i]!, rateCard: [1500, 800, 800, 1200, 2000, 1000, 900][i]! }));
    epaperAdSlots.forEach((s, i) => db.adSlots.push({ id: `${tenant.id}-slot-${s.code}`, tenantId: tenant.id, code: s.code, channel: "epaper", name: s.name, size: s.size, placement: ["Page 1 masthead", "Page 1 bottom", "Any page", "Any page", "Wrap", "Page 1 top"][i]!, rateCard: [6000, 15000, 9000, 18000, 60000, 12000][i]! }));
    const advs = hi
      ? [["शर्मा ज्वेलर्स", "Jewellery"], ["सिटी केयर हॉस्पिटल", "Healthcare"], ["मालवा मोटर्स", "Automobile"], ["ज्ञानदीप कोचिंग", "Education"], ["अन्नपूर्णा स्वीट्स", "Food"]]
      : [["Deccan Motors", "Automobile"], ["Sahyadri Hospitals", "Healthcare"], ["Kalyani Jewellers", "Jewellery"], ["FitHub Gyms", "Fitness"], ["Westside Realty", "Real estate"]];
    advs.forEach(([name, category], i) => db.advertisers.push({ id: `${tenant.id}-adv-${i}`, tenantId: tenant.id, name: name!, category: category!, contact: hi ? ["सुरेश शर्मा", "डॉ. मेहता", "अजय सिंह", "नीलिमा राव", "गोपाल गुप्ता"][i]! : ["S. Kulkarni", "Dr. Bhide", "A. Pawar", "N. Rao", "G. Shah"][i]!, phone: `98${String(1100000 + i * 37211).padStart(8, "0")}`, city: tenant.city }));
    const camp = (i: number, name: string, channel: "web" | "epaper", slots: string[], startD: number, endD: number, status: T.Campaign["status"], imp: number, budget: number): T.Campaign => ({
      id: `${tenant.id}-camp-${i}`, tenantId: tenant.id, advertiserId: `${tenant.id}-adv-${i % 5}`, name, channel, slotCodes: slots,
      startAt: new Date(NOW + startD * D).toISOString().slice(0, 10), endAt: new Date(NOW + endD * D).toISOString().slice(0, 10), priority: 10 - i, weight: 50 + i * 10, status,
      impressions: imp, clicks: Math.round(imp * 0.0062), revenue: Math.round(budget * (status === "ended" ? 1 : 0.55)), budget, creativeIds: [`${tenant.id}-cr-${i}`],
    });
    db.campaigns.push(
      camp(0, hi ? "शादी सीज़न ज्वेलरी ऑफ़र" : "Year-end SUV offers", "web", ["leaderboard", "mrec"], -12, 18, "running", 412_000, 48_000),
      camp(1, hi ? "निःशुल्क हृदय जाँच शिविर" : "Free heart check-up camp", "epaper", ["ep-front-strip"], -3, 4, "running", 96_000, 45_000),
      camp(2, hi ? "नए साल की कार बुकिंग" : "Diamond festival", "web", ["ear-left", "ear-right", "sticky-mobile"], 5, 35, "scheduled", 0, 30_000),
      camp(3, hi ? "बोर्ड परीक्षा क्रैश कोर्स" : "New year membership", "web", ["in-article", "half-page"], -40, -10, "ended", 680_000, 52_000),
      camp(4, hi ? "मिठाई महोत्सव" : "Weekend open house", "epaper", ["ep-quarter", "ep-ear"], -1, 9, "paused", 21_000, 24_000),
    );
    db.campaigns.filter((c) => c.tenantId === tenant.id).forEach((c, i) => {
      db.creatives.push({ id: `${tenant.id}-cr-${i}`, tenantId: tenant.id, campaignId: c.id, name: `${c.name} — ${c.channel === "web" ? "728×90" : "front strip"}`, size: c.channel === "web" ? "728×90" : "Full width × 8 cm", seed: `ad-${i}`, clickUrl: `https://${tenant.slug}.in/ads/${i}?utm_source=khabarcloud`, altText: c.name });
      const start = Date.parse(c.startAt);
      for (let d = 0; d < 6; d++) db.bookings.push({ id: `${c.id}-b${d}`, tenantId: tenant.id, campaignId: c.id, slotCode: c.slotCodes[0]!, date: new Date(start + d * 2 * D).toISOString().slice(0, 10), editionZone: c.channel === "epaper" ? (hi ? "इंदौर" : "Pune City") : "web" });
    });
  }

  // Billing
  for (const tenant of db.tenants) {
    db.subscriptions.push({ tenantId: tenant.id, plan: tenant.plan, status: tenant.status === "trialing" ? "trialing" : tenant.status === "past_due" ? "past_due" : tenant.status === "suspended" ? "canceled" : "active", interval: tenant.plan === "business" ? "yearly" : "monthly", periodEnd: new Date(NOW + 21 * D).toISOString(), provider: tenant.plan === "free" ? null : tenant.language === "en-IN" ? "stripe" : "razorpay", cancelAtPeriodEnd: false });
    const plan = plans.find((p) => p.code === tenant.plan)!;
    if (plan.priceMonthly > 0 && tenant.status !== "trialing") {
      for (let m = 0; m < 6; m++) {
        const amount = plan.priceMonthly, gst = Math.round(amount * 0.18);
        db.invoices.push({ id: `${tenant.id}-inv-${m}`, tenantId: tenant.id, number: `KC/26-27/${String(1000 + db.invoices.length).padStart(5, "0")}`, date: new Date(NOW - (m * 30 + 9) * D).toISOString().slice(0, 10), plan: tenant.plan, amount, gst, total: amount + gst, status: tenant.status === "past_due" && m === 0 ? "failed" : "paid", provider: tenant.language === "en-IN" ? "stripe" : "razorpay" });
        db.payments.push({ id: `${tenant.id}-pay-${m}`, tenantId: tenant.id, at: new Date(NOW - (m * 30 + 9) * D).toISOString(), amount: amount + gst, method: m % 2 ? "UPI Autopay" : "Card •••• 4417", status: tenant.status === "past_due" && m === 0 ? "failed" : "captured", reference: `pay_${tenant.slug.slice(0, 4)}${1000 + m}` });
      }
    }
    db.billingProfiles.push({ tenantId: tenant.id, legalName: `${tenant.nameLatin} Media Pvt Ltd`, gstin: tenant.id === "t-suryoday" ? "23ABCDE1234F1Z5" : "", stateCode: tenant.id === "t-ledger" ? "27" : "23", address: tenant.id === "t-ledger" ? "4th floor, Senapati Bapat Road" : "12, MG Road", city: tenant.city, pin: tenant.id === "t-ledger" ? "411016" : "452001", email: `accounts@${tenant.slug}.in` });
  }

  // Features & visibility rules
  const featureDefs: [string, string, T.FeatureSetting["minPlan"]][] = [
    ["comments", "Comments", "free"], ["polls", "Polls", "free"], ["analytics", "Analytics / GTM", "free"], ["weather", "Weather", "free"], ["adsense", "AdSense", "starter"],
    ["web-push", "Web push", "pro"], ["newsletter", "Newsletter", "pro"], ["live-blog", "Live blog", "pro"], ["cricket", "Cricket scores", "pro"], ["auto-post", "Auto-post to social", "pro"],
    ["ai-assistant", "AI assistant", "business"], ["paywall", "Reader paywall", "business"], ["live-tv", "Live TV", "pro"], ["radio", "Radio", "pro"], ["aqi", "AQI", "free"], ["rashifal", "Rashifal", "free"],
  ];
  for (const tenant of [tS, tD, tL]) {
    featureDefs.forEach(([key, name, minPlan], i) => db.features.push({
      tenantId: tenant.id, key, name, minPlan, enabled: i % 4 !== 3, placements: key === "live-tv" ? ["header-badge", "home-hero"] : ["home-sidebar"],
      audience: { cities: key === "live-tv" ? ["indore", "bhopal"] : [], devices: ["mobile", "desktop", "tablet"], languages: [], subscribers: key === "paywall" ? "subscribers" : "all" },
      schedule: { daily: key === "live-tv" ? "19:00-21:00" : null, tz: "Asia/Kolkata", from: null, to: null }, editRoles: ["owner", "admin"], version: 2 + (i % 3), status: "published", publishedAt: iso((i + 1) * D),
      history: [{ version: 1, at: iso(40 * D), by: "Ramesh Agrawal", summary: "Enabled from template" }, { version: 2, at: iso((i + 2) * D), by: "Sunita Patidar", summary: "Changed placements" }],
    }));
    const hi = tenant.language === "hi-IN";
    db.widgets.push(
      { tenantId: tenant.id, key: "live-tv", name: "Live TV", enabled: true, provider: "YouTube Live", refresh: "Status cached 30 s", placements: ["header-badge", "home-hero"], schedule: "19:00–21:00 daily", settings: { url: "https://www.youtube.com/embed/live_stream?channel=demo", title: hi ? "सूर्योदय लाइव" : "Ledger Live" } },
      { tenantId: tenant.id, key: "radio", name: "Radio", enabled: true, provider: "Icecast / HLS audio", refresh: "Static URL", placements: ["root-mini-player"], schedule: "Always", settings: { url: "https://radio.example.in/stream.m3u8", title: hi ? "सूर्योदय एफ़एम 91.9" : "Ledger Radio" } },
      { tenantId: tenant.id, key: "weather", name: "Weather", enabled: true, provider: "Mock weather adapter", refresh: "Hourly per city", placements: ["header-badge", "home-sidebar"], schedule: "Always", settings: { city: hi ? "Indore" : "Pune" } },
      { tenantId: tenant.id, key: "aqi", name: "AQI", enabled: true, provider: "Mock CPCB open-data adapter", refresh: "Hourly, last good value on failure", placements: ["home-sidebar"], schedule: "Always", settings: { city: hi ? "Indore" : "Pune" } },
      { tenantId: tenant.id, key: "rashifal", name: "Rashifal", enabled: hi, provider: "Written by the desk", refresh: "Daily", placements: ["home-sidebar"], schedule: "06:00 daily", settings: {} },
      { tenantId: tenant.id, key: "cricket", name: "Cricket scores", enabled: true, provider: "Mock sports data API", refresh: "30 s on match days", placements: ["home-top"], schedule: "Match days", settings: {} },
      { tenantId: tenant.id, key: "city", name: "City widgets", enabled: true, provider: "Mock city data", refresh: "15 min", placements: ["home-sidebar"], schedule: "Always", settings: { cities: hi ? "Indore,Ujjain,Bhopal" : "Pune,PCMC" } },
    );
  }

  // Notifications, activity, audit
  for (const tenant of [tS, tD, tL]) {
    const hi = tenant.language === "hi-IN";
    db.notifications.push(
      { id: `${tenant.id}-n1`, tenantId: tenant.id, at: iso(12 * 60_000), title: hi ? "ई-पेपर प्रकाशित" : "E-paper published", body: hi ? "आज का 12 पेज का संस्करण 1 मिनट 42 सेकंड में तैयार हुआ।" : "Today's 12-page edition rendered in 1 min 42 s.", kind: "success", read: false, href: "/epaper" },
      { id: `${tenant.id}-n2`, tenantId: tenant.id, at: iso(55 * 60_000), title: hi ? "समीक्षा के लिए 2 ख़बरें" : "2 stories waiting for review", body: hi ? "कविता सोलंकी ने ख़बरें भेजी हैं।" : "Arjun Rao submitted stories for approval.", kind: "info", read: false, href: "/articles?status=review" },
      { id: `${tenant.id}-n3`, tenantId: tenant.id, at: iso(3 * H), title: "Storage 76% used", body: "You will get another warning at 80%. Uploads stop at 100%; nothing is deleted.", kind: "warning", read: false, href: "/billing" },
      { id: `${tenant.id}-n4`, tenantId: tenant.id, at: iso(26 * H), title: "Webhook failing", body: "https://erp.example-agency.in/api/ads-sync returned 502 five times.", kind: "error", read: true, href: "/plugins/webhooks" },
      { id: `${tenant.id}-n5`, tenantId: tenant.id, at: iso(2 * D), title: "SSL certificate active", body: `${tenant.customDomain ?? tenant.slug + ".khabarcloud.site"} is now served over HTTPS.`, kind: "success", read: true, href: "/settings/domains" },
    );
    const acts = hi
      ? ["ने ख़बर प्रकाशित की", "ने ई-पेपर का पेज 3 संपादित किया", "ने अभियान शुरू किया", "ने होमपेज लेआउट बदला", "ने 6 फ़ोटो अपलोड कीं", "ने टिप्पणी स्वीकृत की"]
      : ["published a story", "edited e-paper page 3", "started a campaign", "changed the home layout", "uploaded 6 photos", "approved a comment"];
    db.articles.filter((a) => a.tenantId === tenant.id).slice(0, 8).forEach((a, i) => db.activity.push({ id: `${tenant.id}-act-${i}`, tenantId: tenant.id, at: iso(i * 47 * 60_000 + 5 * 60_000), userId: db.members.filter((m) => m.tenantId === tenant.id)[i % 6]!.userId, action: acts[i % acts.length]!, target: a.title }));
    db.domains.push({ id: `${tenant.id}-d1`, tenantId: tenant.id, hostname: `${tenant.slug}.khabarcloud.site`, isPrimary: !tenant.customDomain, verifyStatus: "verified", sslStatus: "active", addedAt: tenant.createdAt, kind: "subdomain" });
    if (tenant.customDomain) db.domains.push({ id: `${tenant.id}-d2`, tenantId: tenant.id, hostname: tenant.customDomain, isPrimary: true, verifyStatus: "verified", sslStatus: "active", addedAt: iso(90 * D), kind: "custom" });
    db.domains.push({ id: `${tenant.id}-d3`, tenantId: tenant.id, hostname: `epaper.${tenant.customDomain ?? tenant.slug + ".in"}`, isPrimary: false, verifyStatus: "pending", sslStatus: "pending", addedAt: iso(2 * H), kind: "custom" });
    db.redirects.push(
      { id: `${tenant.id}-r1`, tenantId: tenant.id, from: "/2019/05/old-wordpress-story/", to: "/shahar/indore-metro-phase-2-trial", code: 301, hits: 1840 },
      { id: `${tenant.id}-r2`, tenantId: tenant.id, from: "/category/sports", to: hi ? "/khel" : "/sports", code: 301, hits: 9200 },
      { id: `${tenant.id}-r3`, tenantId: tenant.id, from: "/election-2026", to: "/live/election-results", code: 302, hits: 75 },
    );
    db.seo.push({ tenantId: tenant.id, defaultTitle: tenant.name, titleTemplate: `%s | ${tenant.name}`, description: hi ? `${tenant.city} और प्रदेश की ताज़ा ख़बरें, ई-पेपर और वीडियो।` : `Latest news from ${tenant.city}, the e-paper and videos.`, gaId: "G-4KD82PL1QX", gtmId: "", searchConsoleTag: "google-site-verification=3fQ…", googleNewsName: tenant.name, robots: "User-agent: *\nAllow: /\nDisallow: /search\nSitemap: https://" + (tenant.customDomain ?? `${tenant.slug}.khabarcloud.site`) + "/sitemap.xml", indexNow: true, slugStyle: hi ? "transliterated" : "unicode" });
    db.stats[tenant.id] = makeStats(tenant.slug.length * 7, tenant.monthlyViews / 30);
    db.sources[tenant.id] = [{ source: "WhatsApp", share: 41 }, { source: "Google Search", share: 24 }, { source: "Direct", share: 14 }, { source: "Facebook", share: 9 }, { source: "Google News", share: 7 }, { source: "X / Telegram", share: 5 }];
    db.devices[tenant.id] = [{ device: "Mobile", share: 82 }, { device: "Desktop", share: 15 }, { device: "Tablet", share: 3 }];
    db.readers.push({ id: `${tenant.id}-rd-1`, tenantId: tenant.id, name: hi ? "अंकित वर्मा" : "Neha Kulkarni", email: "reader@example.in", plan: "subscriber", bookmarks: db.articles.filter((a) => a.tenantId === tenant.id).slice(1, 4).map((a) => a.id), joinedAt: iso(40 * D) });
  }
  db.stats["platform"] = makeStats(99, 260_000);

  db.audit.push(
    { id: "au1", at: iso(20 * 60_000), actor: "Platform Owner", action: "impersonation.start", target: "t-dainik (दैनिक न्यूज़)", ip: "103.21.58.14", reason: "Ticket #2213: editor cannot publish e-paper" },
    { id: "au2", at: iso(18 * 60_000), actor: "Platform Owner", action: "impersonation.end", target: "t-dainik", ip: "103.21.58.14" },
    { id: "au3", at: iso(5 * H), actor: "Support Desk", action: "plan.override", target: "t-raipurtoday → +2 seats until 31 Dec", ip: "49.36.110.2", reason: "Election coverage" },
    { id: "au4", at: iso(28 * H), actor: "Platform Owner", action: "tenant.suspend", target: "t-patnaprabhat", ip: "103.21.58.14", reason: "Abuse report AR-118: copyright violation" },
    { id: "au5", at: iso(3 * D), actor: "Ramesh Agrawal", action: "role.change", target: "pooja@suryodaytimes.in: reporter → editor", ip: "157.48.22.9" },
    { id: "au6", at: iso(4 * D), actor: "Meera Joshi", action: "apikey.create", target: "sk_live_c71d (Election results importer)", ip: "122.170.4.77" },
    { id: "au7", at: iso(6 * D), actor: "Platform Owner", action: "theme.publish", target: "Bold Headlines 3.0.2", ip: "103.21.58.14" },
  );
  db.abuse.push(
    { id: "AR-121", tenantId: "t-bhopalbhaskarline", at: iso(2 * H), reporter: "reader@gmail.com", reason: "Spam: copied articles with misleading headlines", url: "https://bhopalbhaskarline.khabarcloud.site/", status: "open" },
    { id: "AR-120", tenantId: "t-dehradunpost", at: iso(9 * H), reporter: "legal@newsagency.example", reason: "Copyright: photos used without licence", url: "https://dehradunpost.khabarcloud.site/photos", status: "reviewing" },
    { id: "AR-118", tenantId: "t-patnaprabhat", at: iso(30 * H), reporter: "rights@agency.example", reason: "Copyright violation (repeat)", url: "https://patnaprabhat.khabarcloud.site/", status: "actioned" },
    { id: "AR-117", tenantId: "t-suryoday", at: iso(4 * D), reporter: "anonymous", reason: "Disagree with editorial", url: "https://suryodaytimes.in/desh/sheetkalin-satra-data-suraksha", status: "dismissed" },
  );
  db.tickets.push(
    { id: "#2213", tenantId: "t-dainik", at: iso(40 * 60_000), subject: "E-paper stuck on 'rendering' for yesterday", priority: "high", status: "open", assignee: "Support Desk", messages: [{ from: "Imran Qureshi", at: iso(40 * 60_000), text: "Edition for yesterday shows failed. Retry also fails." }, { from: "Support Desk", at: iso(22 * 60_000), text: "Checked: page 7 has an image of 48 MB. Please replace it and retry." }] },
    { id: "#2210", tenantId: "t-ledger", at: iso(5 * H), subject: "Add a second custom domain for the e-paper", priority: "normal", status: "pending", assignee: "Platform Owner", messages: [{ from: "Meera Joshi", at: iso(5 * H), text: "We want epaper.puneledger.com to open the flipbook directly." }] },
    { id: "#2204", tenantId: "t-nagpurnews24", at: iso(2 * D), subject: "UPI Autopay mandate failed", priority: "urgent", status: "open", assignee: "Support Desk", messages: [{ from: "Owner", at: iso(2 * D), text: "Payment failed twice, site shows a grace-period banner." }] },
    { id: "#2198", tenantId: "t-suryoday", at: iso(5 * D), subject: "How to add Rashifal to the sidebar?", priority: "low", status: "solved", assignee: "Support Desk", messages: [{ from: "Sunita Patidar", at: iso(5 * D), text: "Where do I enable Rashifal?" }, { from: "Support Desk", at: iso(5 * D - H), text: "Studio → Widgets → Rashifal → Placement: home sidebar." }] },
  );
  return db;
}
