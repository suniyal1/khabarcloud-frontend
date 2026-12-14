"use client";

import { request, delay, getDb, ApiError } from "@khabarcloud/api-client";
import { NOW, newId, type Db, type SignupInput, type Article, type Category, type User } from "@khabarcloud/mock-data";
import { reservedSlugs, slugPattern, TRIAL_DAYS } from "@khabarcloud/config";

// Simulated identity + provisioning service (PDF §6.4, §20). Nothing leaves the browser.

const D = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();

/** Only same-origin relative paths are allowed as post-login redirects (blocks open redirects like //evil.com). */
export function safeNext(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  return next;
}

export function findUser(db: Db, identifier: string): User | null {
  const id = identifier.trim().toLowerCase().replace(/^\+91/, "").replace(/\s+/g, "");
  if (!id) return null;
  return db.users.find((u) => u.email.toLowerCase() === id || u.phone === id) ?? null;
}

export const isContact = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim()) || /^[6-9]\d{9}$/.test(v.trim().replace(/^\+91/, ""));

/** Demo one-time code. A real build sends it by SMS (MSG91, DLT template) or SES and never returns it to the client. */
export const makeCode = () => String(Math.floor(100000 + Math.random() * 900000));

/** Simulated TOTP: changes every 30 s and is derived from the user id, like an authenticator app would show. */
export function demoTotp(userId: string, at = Date.now()) {
  const step = Math.floor(at / 30_000);
  let h = 2166136261;
  for (const ch of `${userId}:${step}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return String(h % 1_000_000).padStart(6, "0");
}

export async function sendCode(_to: string) {
  await delay(600);
  return makeCode();
}

export async function signInUser(userId: string) {
  return request("auth.login", (db) => {
    const u = db.users.find((x) => x.id === userId);
    if (u) u.lastLoginAt = new Date().toISOString();
    const member = db.members.find((m) => m.userId === userId && m.status === "active");
    return { tenantId: member?.tenantId ?? null, platform: !!u?.platformRole };
  }, 350);
}

export type SlugProblem = "format" | "reserved" | "taken" | null;

export function slugProblem(db: Pick<Db, "tenants">, slug: string): SlugProblem {
  if (!slugPattern.test(slug) || slug.startsWith("-") || slug.endsWith("-")) return "format";
  if (reservedSlugs.includes(slug)) return "reserved";
  if (db.tenants.some((t) => t.slug === slug)) return "taken";
  return null;
}

export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);

/** Mock of GET /tenants/slug-available?slug= with network latency. */
export async function checkSlug(slug: string) {
  await delay(450 + Math.random() * 350);
  const db = getDb();
  const problem = slugProblem(db, slug);
  const base = slugify(slug).replace(/-?(news|times)$/, "") || "khabar";
  const suggestions = problem && problem !== "format"
    ? [`${base}-news`, `${base}times`, `${base}-live`, `${base}24`, `${base}-samachar`].filter((s) => s !== slug && !slugProblem(db, s)).slice(0, 3)
    : [];
  return { problem, suggestions };
}

export async function resetPassword(_token: string, _password: string) {
  await delay(700);
  return true;
}

export async function activateAccount(userId: string, name: string) {
  return request("auth.activate", (db) => {
    const m = db.members.find((x) => x.userId === userId && x.status === "invited");
    if (!m) throw new ApiError(410, "Invitation already used or expired");
    m.status = "active";
    m.joinedAt = new Date().toISOString();
    const u = db.users.find((x) => x.id === userId);
    if (u) { u.name = name; u.lastLoginAt = new Date().toISOString(); }
    return m.tenantId;
  }, 700);
}

const catSets = {
  hi: [["desh", "देश", "#1E293B"], ["pradesh", "प्रदेश", "#0F766E"], ["shahar", "शहर", "#E11D48"], ["khel", "खेल", "#16A34A"], ["vyapar", "व्यापार", "#B45309"], ["manoranjan", "मनोरंजन", "#7C3AED"], ["tech", "टेक", "#2563EB"], ["dharm", "धर्म-आस्था", "#C2410C"]],
  en: [["city", "City", "#E11D48"], ["business", "Business", "#B45309"], ["sports", "Sports", "#16A34A"], ["education", "Education", "#2563EB"], ["culture", "Culture", "#7C3AED"], ["india", "India", "#1E293B"], ["opinion", "Opinion", "#0F766E"], ["tech", "Tech", "#0369A1"]],
} as const;

type Sample = [cat: string, slug: string, title: string, subtitle: string, paras: string[], breaking?: boolean];
export const samples: Record<"hi" | "en", Sample[]> = {
  hi: [
    ["shahar", "nagar-nigam-40-e-bus-stop", "नगर निगम ने शहर में 40 नए ई-बस स्टॉप को मंज़ूरी दी", "पहले चरण में बाज़ार और अस्पताल वाले रूट पर बनेंगे स्टॉप, मार्च तक काम पूरा करने का लक्ष्य", ["नगर निगम की बैठक में बुधवार को शहर के प्रमुख मार्गों पर 40 नए ई-बस स्टॉप बनाने का प्रस्ताव सर्वसम्मति से पारित हुआ।", "महापौर ने बताया कि हर स्टॉप पर डिजिटल समय-सारिणी, बैठने की जगह और महिलाओं के लिए अलग हेल्पलाइन नंबर लगाया जाएगा।", "परियोजना पर लगभग 6.2 करोड़ रुपये ख़र्च होंगे, जिसमें से आधी राशि स्मार्ट सिटी मिशन से मिलेगी।"], true],
    ["pradesh", "kohra-school-samay-badla", "घने कोहरे के चलते स्कूलों का समय बदला, अब सुबह 9:30 से लगेंगी कक्षाएँ", "ज़िला शिक्षा अधिकारी का आदेश 20 दिसंबर तक लागू रहेगा", ["मौसम विभाग की चेतावनी के बाद ज़िला प्रशासन ने कक्षा 1 से 8 तक के सभी स्कूलों का समय बदल दिया है।", "आदेश सरकारी और निजी, दोनों तरह के स्कूलों पर लागू होगा। परीक्षाएँ पहले से तय समय पर ही होंगी।"]],
    ["khel", "ranji-trophy-6-wicket-jeet", "रणजी ट्रॉफी: स्थानीय टीम ने 6 विकेट से जीता मुक़ाबला", "युवा बल्लेबाज़ के नाबाद 112 रनों ने दिलाई सीज़न की दूसरी जीत", ["होलकर स्टेडियम में खेले गए मुक़ाबले के आख़िरी दिन टीम ने 241 रनों का लक्ष्य 4 विकेट खोकर हासिल कर लिया।", "कप्तान ने कहा कि गेंदबाज़ों ने पहली पारी में ही मैच की नींव रख दी थी।"]],
    ["vyapar", "mandi-bhav-gehun-soyabean", "मंडी भाव: गेहूँ और सोयाबीन के दाम स्थिर, लहसुन में तेज़ी", "आवक कम होने से लहसुन 600 रुपये प्रति क्विंटल महँगा हुआ", ["कृषि उपज मंडी में मंगलवार को गेहूँ 2,480 से 2,610 रुपये प्रति क्विंटल के बीच बिका।", "व्यापारियों का अनुमान है कि अगले सप्ताह नई फ़सल की आवक बढ़ने से दामों में नरमी आ सकती है।"]],
    ["desh", "rail-kiraya-sardi-vishesh-train", "सर्दियों की छुट्टियों के लिए 24 विशेष ट्रेनें, आरक्षण आज से शुरू", "रेलवे ने दिल्ली, मुंबई और पटना रूट पर अतिरिक्त फेरों की घोषणा की", ["रेलवे बोर्ड ने 20 दिसंबर से 10 जनवरी तक 24 विशेष ट्रेनें चलाने का फ़ैसला किया है।", "यात्री आईआरसीटीसी ऐप और स्टेशन काउंटर से टिकट बुक कर सकेंगे।"]],
    ["pradesh", "kisan-samman-nidhi-kist", "किसान सम्मान निधि की अगली किस्त 15 दिसंबर को खातों में आएगी", "ई-केवाईसी अधूरी होने पर भुगतान रुक सकता है, कृषि विभाग ने शिविर लगाए", ["प्रदेश के 82 लाख किसानों को दो-दो हज़ार रुपये की किस्त मिलेगी।", "जिन किसानों की ई-केवाईसी बाकी है, वे नज़दीकी लोक सेवा केंद्र पर जा सकते हैं।"]],
    ["shahar", "jal-aapurti-band-ravivar", "रविवार को शहर के 22 वार्डों में जलापूर्ति बंद रहेगी", "मुख्य पाइपलाइन की मरम्मत के कारण निगम ने टैंकरों की व्यवस्था की", ["नगर निगम के अनुसार सुबह 6 बजे से शाम 6 बजे तक मरम्मत का काम चलेगा।", "पानी की आपात ज़रूरत के लिए हेल्पलाइन 1800-233-4400 पर संपर्क करें।"]],
    ["manoranjan", "lok-utsav-teen-din", "तीन दिन का लोक उत्सव शुक्रवार से, 40 लोक कलाकार देंगे प्रस्तुति", "मालवी, निमाड़ी और बुंदेली लोकनृत्य एक मंच पर", ["उत्सव रोज़ शाम 6 बजे से शहर के मुक्ताकाश मंच पर होगा।", "प्रवेश निःशुल्क है; बच्चों के लिए हस्तशिल्प कार्यशाला भी लगेगी।"]],
    ["dharm", "gita-jayanti-shobhayatra", "गीता जयंती पर शोभायात्रा, मार्ग में यातायात बदला", "दोपहर 2 से 6 बजे तक पुराने शहर में वाहनों का प्रवेश बंद", ["शोभायात्रा राजवाड़ा से शुरू होकर गीता भवन पर समाप्त होगी।", "पुलिस ने वैकल्पिक मार्गों की सूची जारी की है।"]],
    ["vyapar", "sona-chandi-bhav-aaj", "सराफ़ा: सोना 300 रुपये सस्ता, चाँदी में मामूली बढ़त", "शादियों के सीज़न में ग्राहकी बनी हुई है", ["स्थानीय सराफ़ा बाज़ार में 24 कैरेट सोना 300 रुपये घटकर बिका।", "व्यापारियों का कहना है कि अगले हफ़्ते भाव स्थिर रह सकते हैं।"]],
    ["khel", "school-khel-mahotsav", "ज़िला स्तरीय स्कूल खेल महोत्सव में 1,800 खिलाड़ी उतरेंगे", "कबड्डी, खो-खो और एथलेटिक्स के मुक़ाबले पाँच मैदानों पर", ["महोत्सव 14 दिसंबर से शुरू होकर चार दिन चलेगा।", "विजेता टीमें संभाग स्तरीय प्रतियोगिता में हिस्सा लेंगी।"]],
    ["tech", "naya-news-portal-shuru", "आपका नया न्यूज़ पोर्टल तैयार है — पहली ख़बर ऐसे प्रकाशित करें", "यह नमूना लेख है; इसे संपादित करें या हटा दें", ["स्टूडियो में ‘ख़बरें’ खोलें, ‘नई ख़बर’ पर क्लिक करें और शीर्षक, फ़ोटो व श्रेणी चुनें।", "प्रकाशित करते ही ख़बर आपकी साइट पर दिखने लगेगी। ई-पेपर, विज्ञापन और एसईओ सेटिंग्स बाएँ मेनू में हैं।"]],
  ],
  en: [
    ["city", "civic-body-approves-40-e-bus-stops", "Civic body approves 40 new e-bus stops across the city", "Market and hospital routes come first; work to finish by March", ["The standing committee on Wednesday cleared a proposal to build 40 e-bus stops on the city's busiest corridors.", "Each stop will carry a digital timetable, seating and a women's helpline number, the municipal commissioner said.", "The project will cost about ₹6.2 crore, half of it funded under the Smart Cities Mission."], true],
    ["education", "fog-school-timings-changed", "Dense fog: school timings pushed to 9:30 am till December 20", "District education office order covers government and private schools", ["Following the IMD cold-wave alert, the district administration has moved classes 1 to 8 to a 9:30 am start.", "Board practical exams will continue as scheduled, officials clarified."]],
    ["sports", "ranji-trophy-six-wicket-win", "Ranji Trophy: home side seals six-wicket win on final day", "Unbeaten 112 by the young opener secures second win of the season", ["Chasing 241 on a turning track, the home team got there with four wickets in hand shortly after tea.", "The captain credited the bowlers for setting up the game in the first innings."]],
    ["business", "mandi-prices-wheat-steady", "Mandi watch: wheat and soybean steady, garlic jumps ₹600", "Lower arrivals push garlic prices up at the APMC yard", ["Wheat traded between ₹2,480 and ₹2,610 a quintal on Tuesday, unchanged from last week.", "Traders expect prices to soften next week as fresh arrivals pick up."]],
    ["india", "winter-special-trains-24", "Railways to run 24 winter special trains; bookings open today", "Extra services on Delhi, Mumbai and Patna routes from December 20", ["The railway board has approved 24 special trains between December 20 and January 10.", "Tickets can be booked on the IRCTC app and at station counters."]],
    ["city", "water-supply-cut-sunday", "Water supply cut in 22 wards on Sunday for pipeline repair", "Civic body arranges tankers; helpline open from 6 am", ["Repairs on the main trunk line will run from 6 am to 6 pm.", "Residents can call 1800-233-4400 for emergency water supply."]],
    ["culture", "folk-festival-three-days", "Three-day folk festival opens Friday with 40 artistes", "Lavani, Powada and tribal dance on one stage", ["Performances begin at 6 pm daily at the open-air theatre.", "Entry is free; a crafts workshop for children runs alongside."]],
    ["opinion", "editorial-footpaths-first", "Editorial: Give the city its footpaths back", "Wider roads have not fixed traffic; walkable streets might", ["Half of all trips in the city are under three kilometres.", "Encroachment drives must be followed by design, not just demolition."]],
    ["business", "gold-silver-rates-today", "Bullion: gold falls ₹300, silver edges up", "Wedding-season demand keeps jewellers busy", ["24-carat gold traded ₹300 lower in the local market.", "Traders expect prices to stay range-bound next week."]],
    ["education", "board-exam-practical-dates", "State board announces practical exam dates for Class 12", "Practicals from January 22; hall tickets online next week", ["Schools must upload internal marks by February 5.", "Students can download hall tickets from the board website."]],
    ["sports", "school-games-1800-athletes", "1,800 athletes to compete in district school games", "Kabaddi, kho-kho and athletics across five grounds", ["The games begin on December 14 and run for four days.", "Winners qualify for the divisional championship."]],
    ["tech", "your-new-news-site-is-live", "Your new news site is live — here is how to publish your first story", "This is a sample article; edit or delete it", ["Open Articles in the studio, choose New story, then add a headline, photo and section.", "Published stories appear on your site within seconds. E-paper, ads and SEO settings are in the left menu."]],
  ],
};

const themeForTemplate: Record<string, string> = { "tpl-daily": "theme-classic", "tpl-hyperlocal": "theme-compact", "tpl-magazine": "theme-magazine", "tpl-tv": "theme-bold" };

/**
 * Mock of POST /tenants (PDF §6.4): one "transaction" that creates the tenant, owner, trial subscription, theme,
 * 8 categories and sample articles, maps the host and queues a demo e-paper. Returns the ids to sign in with.
 */
export async function provisionTenant(input: SignupInput, existingUserId: string | null) {
  return request("tenants.create", (db) => {
    const problem = slugProblem(db, input.slug);
    if (problem) throw new ApiError(409, `Sub-domain ${input.slug} is not available (${problem})`, { slug: problem });
    const now = NOW; // fixed demo clock so dates match the rest of the fixtures
    const lang: "hi" | "en" = input.language === "en-IN" ? "en" : "hi";

    let userId = existingUserId;
    if (!userId || !db.users.some((u) => u.id === userId)) {
      userId = newId("u");
      const email = input.contact.includes("@") ? input.contact.trim().toLowerCase() : "";
      db.users.push({ id: userId, name: input.name, email, phone: email ? "" : input.contact.trim().replace(/^\+91/, ""), avatarHue: Math.floor(Math.random() * 360), platformRole: null, twoFactor: false, lastLoginAt: iso(now) });
    }

    const tenantId = newId("t");
    const latin = /^[\x20-\x7E]+$/.test(input.publicationName);
    db.tenants.push({
      id: tenantId, slug: input.slug, name: input.publicationName, nameLatin: latin ? input.publicationName : input.slug,
      tagline: "", language: lang === "en" ? "en-IN" : "hi-IN", city: "", plan: input.plan, status: "trialing",
      themeId: themeForTemplate[input.templateId] ?? "theme-classic", primaryColor: "#E11D48", customDomain: null, createdAt: iso(now),
      trialEndsAt: iso(now + TRIAL_DAYS * D), storageUsedMb: 12, seatsUsed: 1, editionsThisMonth: 0, articlesThisMonth: samples[lang].length,
      monthlyViews: 0, noindex: input.plan === "free",
    });
    db.members.push({ tenantId, userId, role: "owner", status: "active", joinedAt: iso(now) });
    db.subscriptions.push({ tenantId, plan: input.plan, status: "trialing", interval: "monthly", periodEnd: iso(now + TRIAL_DAYS * D), provider: null, cancelAtPeriodEnd: false });

    const cats: Category[] = catSets[lang].map(([slug, name, color], i) => ({ id: `${tenantId}-cat-${slug}`, tenantId, slug, name, parentId: null, color, sortOrder: i, showInMenu: true }));
    db.categories.push(...cats);
    const authorId = `${tenantId}-au-0`;
    db.authors.push({ id: authorId, tenantId, userId, name: input.name, slug: slugify(input.name) || "author-1", bio: "", beat: lang === "hi" ? "संपादक" : "Editor", hue: 340 });

    samples[lang].forEach(([cat, slug, title, subtitle, paras, breaking], i) => {
      const at = iso(now - (i + 1) * 40 * 60_000);
      const a: Article = {
        id: `${tenantId}-a-${i + 1}`, tenantId, slug, title, subtitle, excerpt: paras[0]!.slice(0, 180),
        bodyHtml: paras.map((p) => `<p>${p}</p>`).join(""), kind: "story", status: "published", categoryId: `${tenantId}-cat-${cat}`, tagIds: [],
        authorId, imageSeed: `${cat}-${i}`, imageAlt: subtitle.slice(0, 90), gallery: [], videoUrl: "", liveUpdates: [], isBreaking: !!breaking,
        language: lang === "en" ? "en-IN" : "hi-IN", seoTitle: title.slice(0, 68), seoDescription: subtitle.slice(0, 155), canonicalUrl: "",
        publishedAt: at, updatedAt: at, createdAt: at, scheduledAt: null, views: 0, revisions: [],
      };
      db.articles.push(a);
    });

    const host = `${input.slug}.khabarcloud.site`;
    db.domains.push({ id: newId("dom"), tenantId, hostname: host, isPrimary: true, verifyStatus: "verified", sslStatus: "active", addedAt: iso(now), kind: "subdomain" });
    db.seo.push({ tenantId, defaultTitle: input.publicationName, titleTemplate: `%s | ${input.publicationName}`, description: "", gaId: "", gtmId: "", searchConsoleTag: "", googleNewsName: input.publicationName, robots: `User-agent: *\nAllow: /\nSitemap: https://${host}/sitemap.xml`, indexNow: true, slugStyle: lang === "hi" ? "transliterated" : "unicode" });
    db.billingProfiles.push({ tenantId, legalName: input.publicationName, gstin: "", stateCode: "", address: "", city: "", pin: "", email: input.contact.includes("@") ? input.contact : "" });
    (["home", "category", "article", "header", "footer"] as const).forEach((pageType) => db.layouts.push({ tenantId, pageType, version: 1, status: "published", data: null, savedAt: iso(now), note: "Initial layout from template" }));

    // Demo e-paper is queued for the worker; it shows as a draft edition until rendered.
    const pubId = `${tenantId}-pub-1`;
    db.publications.push({ id: pubId, tenantId, kind: "newspaper", name: input.publicationName, preset: "berliner", widthMm: 315, heightMm: 470, columns: 6, gutterMm: 4 });
    db.zones.push({ id: `${pubId}-z0`, publicationId: pubId, name: lang === "hi" ? "मुख्य संस्करण" : "Main edition", kind: "city", parentId: null });
    db.editions.push({ id: `${tenantId}-ed-demo`, tenantId, publicationId: pubId, zoneId: `${pubId}-z0`, date: iso(now).slice(0, 10), title: lang === "hi" ? "डेमो ई-पेपर (4 पेज)" : "Demo e-paper (4 pages)", status: "draft", pageCount: 4, publishedAt: null, reads: 0 });

    db.stats[tenantId] = Array.from({ length: 30 }, (_, i) => {
      const views = i < 29 ? 0 : 12;
      return { date: iso(now - (29 - i) * D).slice(0, 10), views, readers: Math.round(views * 0.6), epaperReads: 0, adImpressions: 0, adClicks: 0, revenue: 0 };
    });
    db.sources[tenantId] = [];
    db.devices[tenantId] = [];
    db.notifications.unshift({ id: newId("n"), tenantId, at: iso(now), title: lang === "hi" ? "आपकी साइट लाइव है" : "Your site is live", body: lang === "hi" ? `${host} पर 14 दिन का प्रो ट्रायल शुरू हुआ।` : `${host} is live with a 14-day Pro trial.`, kind: "success", read: false, href: "/dashboard" });
    db.activity.unshift({ id: newId("act"), tenantId, at: iso(now), userId, action: lang === "hi" ? "ने प्रकाशन बनाया" : "created the publication", target: input.publicationName });
    return { userId, tenantId, host };
  }, 1400);
}
