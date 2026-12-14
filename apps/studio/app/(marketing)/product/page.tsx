"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, BookOpen, Check, Globe, Megaphone, Newspaper, PenLine, Puzzle, Radio, ShieldCheck, type LucideIcon } from "lucide-react";
import { cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { Reveal, useScrollSpy } from "@/components/marketing/motion";
import { AdsCalendarMock, BuilderMock, CmsEditorMock, EpaperEditorMock, EpaperPageMock, LiveMock, PluginSandboxMock, SecurityMock, SeoMock } from "@/components/marketing/mocks";
import { CtaBand, PageHero, ctaPrimary, ctaSecondary } from "@/components/marketing/sections";

type Sec = { id: string; icon: LucideIcon; title: string; body: string; points: string[]; mock: React.ReactNode };

export default function FeaturesPage() {
  const L = useL();
  const sections: Sec[] = [
    { id: "newsroom", icon: PenLine, title: L("Newsroom & CMS", "न्यूज़रूम व CMS"), body: L("Reporters file from phones, editors review and publish — with roles, version history and an audit trail.", "संवाददाता फ़ोन से ख़बर भेजते हैं, संपादक जाँचकर प्रकाशित करते हैं — भूमिकाओं, संस्करण इतिहास और ऑडिट के साथ।"),
      points: [L("Rich editor with images, embeds and Hindi typing", "चित्र, एम्बेड और हिन्दी टाइपिंग वाला रिच एडिटर"), L("Roles: owner, editor, reporter, designer, ad manager", "भूमिकाएँ: मालिक, संपादक, संवाददाता, डिज़ाइनर, विज्ञापन प्रबंधक"), L("Draft → review → scheduled → published workflow", "ड्राफ़्ट → समीक्षा → शेड्यूल → प्रकाशित वर्कफ़्लो")], mock: <CmsEditorMock /> },
    { id: "website", icon: Globe, title: L("News website", "न्यूज़ वेबसाइट"), body: L("Ready themes and a section-based visual builder with desktop, tablet and mobile preview.", "तैयार थीम और डेस्कटॉप, टैबलेट व मोबाइल प्रीव्यू वाला सेक्शन-आधारित विज़ुअल बिल्डर।"),
      points: [L("Free sub-domain + your own domain with automatic SSL", "मुफ़्त सब-डोमेन + अपना डोमेन, अपने-आप SSL"), L("Breaking ticker, categories, authors, tags", "ब्रेकिंग टिकर, कैटेगरी, लेखक, टैग"), L("Theme import/export and custom CSS (Pro)", "थीम इम्पोर्ट/एक्सपोर्ट और कस्टम CSS (प्रो)")], mock: <BuilderMock /> },
    { id: "epaper", icon: Newspaper, title: L("Daily e-paper", "दैनिक ई-पेपर"), body: L("A Canva-style multi-page editor built for Indian print layouts.", "भारतीय प्रिंट लेआउट के लिए कैनवा जैसा मल्टी-पेज एडिटर।"),
      points: [L("Broadsheet, Berliner and tabloid presets in millimetres", "ब्रॉडशीट, बर्लिनर, टैब्लॉइड प्रीसेट मिलीमीटर में"), L("Text frames with columns, Indic fonts, ad boxes", "कॉलम वाले टेक्स्ट फ़्रेम, भारतीय फ़ॉन्ट, विज्ञापन बॉक्स"), L("Link a block to the online story", "ब्लॉक को ऑनलाइन ख़बर से जोड़ें"), L("3D page flip, zoom, thumbnails, clip & share", "3D पेज फ़्लिप, ज़ूम, थंबनेल, कतरन व शेयर")], mock: <EpaperEditorMock /> },
    { id: "magazine", icon: BookOpen, title: L("Magazine mode", "पत्रिका मोड"), body: L("Weekend supplements and monthly magazines with a hard cover and A4 layouts.", "हार्ड कवर और A4 लेआउट के साथ रविवारीय परिशिष्ट और मासिक पत्रिकाएँ।"),
      points: [L("Hard-cover page-flip reader (Pro)", "हार्ड कवर पेज-फ़्लिप रीडर (प्रो)"), L("Full-bleed covers with cover lines", "कवर लाइन के साथ फ़ुल-ब्लीड कवर"), L("Subscriber-only issues with the paywall plugin", "पेवॉल प्लगइन से केवल ग्राहकों के लिए अंक")],
      mock: <div className="flex justify-center gap-4" aria-hidden>{["रविवार विशेष", "मालवा की रसोई"].map((h, i) => <EpaperPageMock key={h} cover seed={`mag-${i}`} title={i ? "The Pune Ledger" : "सूर्योदय रविवार"} headline={h} className={cn("aspect-[3/4] w-[44%] max-w-[220px]", i ? "translate-y-6 rotate-3" : "-rotate-3")} />)}</div> },
    { id: "ads", icon: Megaphone, title: L("Advertising", "विज्ञापन"), body: L("Sell web and e-paper inventory to local advertisers and track every campaign.", "स्थानीय विज्ञापनदाताओं को वेब और ई-पेपर इन्वेंटरी बेचें और हर अभियान ट्रैक करें।"),
      points: [L("Leaderboard, ear panels, 300×250, in-article, sticky mobile", "लीडरबोर्ड, ईयर पैनल, 300×250, इन-आर्टिकल, स्टिकी मोबाइल"), L("E-paper front strip, quarter/half page, jacket, skybox", "ई-पेपर फ़्रंट स्ट्रिप, चौथाई/आधा पेज, जैकेट, स्काईबॉक्स"), L("Date and priority rotation, impressions and clicks", "तारीख़ व प्राथमिकता रोटेशन, इम्प्रेशन और क्लिक"), L("AdSense fill for empty web slots", "ख़ाली वेब स्लॉट के लिए AdSense")], mock: <AdsCalendarMock /> },
    { id: "seo", icon: BarChart3, title: L("SEO & analytics", "SEO व एनालिटिक्स"), body: L("Everything Google News and WhatsApp need, generated automatically — and numbers you can act on.", "Google News और WhatsApp को जो चाहिए, सब अपने-आप — और ऐसे आँकड़े जिन पर काम कर सकें।"),
      points: [L("sitemap.xml, Google News sitemap, robots.txt, RSS", "sitemap.xml, Google News साइटमैप, robots.txt, RSS"), L("NewsArticle JSON-LD, canonical, OpenGraph and Twitter cards", "NewsArticle JSON-LD, कैनोनिकल, OpenGraph और Twitter कार्ड"), L("Real-time readers, top stories, traffic sources", "रियल-टाइम पाठक, टॉप ख़बरें, ट्रैफ़िक स्रोत")], mock: <SeoMock /> },
    { id: "plugins", icon: Puzzle, title: L("Plugins & integrations", "प्लगइन व इंटीग्रेशन"), body: L("Switch modules on per plan, or build your own plugin in a secure sandbox.", "प्लान के अनुसार मॉड्यूल चालू करें या सुरक्षित सैंडबॉक्स में अपना प्लगइन बनाएँ।"),
      points: [L("Comments, polls, GA/GTM, web push, newsletter", "टिप्पणियाँ, पोल, GA/GTM, वेब पुश, न्यूज़लेटर"), L("Cricket scores, auto-post to social, AI assistant", "क्रिकेट स्कोर, सोशल पर ऑटो-पोस्ट, AI सहायक"), L("Webhooks and scoped API keys", "वेबहुक और सीमित API कुंजियाँ")], mock: <PluginSandboxMock /> },
    { id: "live", icon: Radio, title: L("Live media & city widgets", "लाइव मीडिया व सिटी विजेट"), body: L("Bring TV, radio and live updates to your homepage.", "होमपेज पर टीवी, रेडियो और लाइव अपडेट लाएँ।"),
      points: [L("Live TV and radio players with schedules", "शेड्यूल के साथ लाइव टीवी और रेडियो प्लेयर"), L("Live blogs with pinned updates", "पिन किए अपडेट के साथ लाइव ब्लॉग"), L("Weather, AQI, rashifal and mandi bhav widgets", "मौसम, AQI, राशिफल और मंडी भाव विजेट")], mock: <LiveMock /> },
    { id: "security", icon: ShieldCheck, title: L("Security & privacy", "सुरक्षा व गोपनीयता"), body: L("Eight independent layers so one mistake never becomes a breach.", "आठ स्वतंत्र परतें, ताकि एक ग़लती कभी सेंध न बने।"),
      points: [L("OTP + password sign-in, mandatory 2FA for owners and admins", "OTP + पासवर्ड लॉग-इन, मालिक व एडमिन के लिए अनिवार्य 2FA"), L("Tenant isolation on every query, audited admin access", "हर क्वेरी पर टेनेंट अलगाव, ऑडिट के साथ एडमिन पहुँच"), L("Plugins run in sandboxed iframes on a separate origin", "प्लगइन अलग ऑरिजिन पर सैंडबॉक्स iframe में चलते हैं"), L("Daily backups, DPDP Act 2023 compliant data handling", "रोज़ बैकअप, DPDP अधिनियम 2023 के अनुरूप डेटा")], mock: <SecurityMock /> },
  ];
  const active = useScrollSpy(sections.map((s) => s.id));
  const variants = ["left", "right", "tilt", "scale"] as const;

  return (
    <>
      <PageHero eyebrow={L("Product tour", "प्रोडक्ट टूर")} title={L("Everything a newsroom needs, in one studio", "न्यूज़रूम की हर ज़रूरत, एक स्टूडियो में")}
        intro={L("From the first draft to the printed page and the ad invoice.", "पहले ड्राफ़्ट से छपे पन्ने और विज्ञापन बिल तक।")}>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/signup" className={ctaPrimary}>{L("Start your 14-day trial", "14 दिन का ट्रायल शुरू करें")}<ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden /></Link>
          <Link href="/demo" className={ctaSecondary}>{L("See live demo", "लाइव डेमो देखें")}</Link>
        </div>
      </PageHero>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 pb-8 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-14">
        <nav aria-label={L("Feature sections", "फ़ीचर सेक्शन")} className="sticky top-16 z-20 -mx-4 border-y border-line bg-bg/90 px-4 py-2 backdrop-blur lg:top-28 lg:mx-0 lg:self-start lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <p className="mb-3 hidden text-xs font-bold uppercase tracking-[0.18em] text-muted lg:block">{L("On this page", "इस पेज पर")}</p>
          <ul className="kc-scrollbar-none flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible lg:border-l lg:border-line">
            {sections.map((s) => {
              const on = active === s.id;
              return (
                <li key={s.id} className="shrink-0">
                  <a href={`#${s.id}`} aria-current={on ? "true" : undefined}
                    className={cn("relative flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors lg:-ml-px lg:rounded-none lg:border-l-2 lg:pl-4",
                      on ? "bg-surface-2 text-fg lg:border-brand lg:bg-transparent" : "text-muted hover:text-fg lg:border-transparent")}>
                    <s.icon className={cn("size-4 shrink-0 transition-colors", on && "text-brand")} aria-hidden />{s.title}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0 space-y-24 lg:space-y-32">
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="grid scroll-mt-32 grid-cols-1 items-center gap-10 xl:grid-cols-2">
              <Reveal variant={i % 2 ? "right" : "left"} className={cn(i % 2 && "xl:order-2")}>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-600 text-white shadow-[0_10px_24px_-10px_rgb(225_29_72/0.8)]"><s.icon className="size-5" aria-hidden /></span>
                <p className="mt-5 font-mono text-xs font-semibold text-muted">{String(i + 1).padStart(2, "0")} / {String(sections.length).padStart(2, "0")}</p>
                <h2 id={`${s.id}-h`} className="mt-1 text-3xl font-extrabold tracking-tight">{s.title}</h2>
                <p className="mt-3 text-lg text-muted">{s.body}</p>
                <ul className="mt-6 space-y-3">
                  {s.points.map((p) => <li key={p} className="flex gap-3"><span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-green-700 text-white"><Check className="size-3" aria-hidden /></span>{p}</li>)}
                </ul>
              </Reveal>
              <Reveal variant={variants[i % variants.length]} delay={120} className="relative" aria-hidden>
                <div className="kc-dots-bg absolute -inset-4 -z-10 rounded-[2rem] opacity-70" />
                {s.mock}
              </Reveal>
            </section>
          ))}
        </div>
      </div>
      <CtaBand />
    </>
  );
}
