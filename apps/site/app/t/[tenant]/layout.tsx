import { LangToggle } from "@/components/islands/lang-toggle";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Search, Tv, CloudSun, Home, Newspaper, PlayCircle } from "lucide-react";
import { t, formatDate } from "@khabarcloud/i18n";
import { BreakingTickerBlock, FooterBlock, themeVars } from "@khabarcloud/theme-blocks";
import { getSite, siteOrigin, bi, featureOn, widgetOn, NOW_ISO } from "@/lib/tenant";
import { JsonLd } from "@/components/site/bits";
import { MobileMenu, AccountLink, StickyAd, RadioMiniPlayer } from "@/components/islands/chrome";
import { SwRegister } from "@/components/islands/offline";
import { SiteAd } from "@/components/site/ad-slot";
import { slotAllowed } from "@/lib/ads";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, seo } = getSite(slug);
  const origin = siteOrigin(tenant);
  const verification = seo?.searchConsoleTag.replace(/^google-site-verification=/, "");
  return {
    metadataBase: new URL(origin),
    title: { default: seo?.defaultTitle ? `${seo.defaultTitle} — ${tenant.tagline}` : tenant.name, template: seo?.titleTemplate ?? `%s | ${tenant.name}` },
    description: seo?.description,
    applicationName: tenant.name,
    alternates: { canonical: "/", types: { "application/rss+xml": [{ url: "/rss.xml", title: `${tenant.name} RSS` }] }, languages: { [tenant.language]: "/" } },
    openGraph: { siteName: tenant.name, locale: tenant.language.replace("-", "_"), type: "website", url: "/", title: tenant.name, description: seo?.description },
    twitter: { card: "summary_large_image" },
    robots: tenant.noindex ? { index: false, follow: false } : { index: true, follow: true, "max-image-preview": "large" },
    verification: verification ? { google: verification } : undefined,
    manifest: "/manifest.webmanifest",
    appleWebApp: { capable: true, title: tenant.nameLatin },
    icons: { icon: "/pwa-icon/192", apple: "/pwa-icon/192" },
  };
}

export async function generateViewport({ params }: P): Promise<Viewport> {
  const { tenant: slug } = await params;
  return { themeColor: getSite(slug).tenant.primaryColor || "#E11D48" };
}

export default async function TenantLayout({ children, params }: P & { children: React.ReactNode }) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const origin = siteOrigin(tenant);
  const radio = ctx.widgets.find((w) => w.key === "radio");
  const liveTv = featureOn(db, tenant.id, "live-tv") && widgetOn(ctx, "live-tv");
  const menuCats = ctx.categories.filter((c) => c.showInMenu);
  // City names of the demo tenants in both scripts, for the reader-chosen language.
  const cityNames: Record<string, [hi: string, en: string]> = { "इंदौर": ["इंदौर", "Indore"], "लखनऊ": ["लखनऊ", "Lucknow"], Pune: ["पुणे", "Pune"] };
  const weatherCity = cityNames[tenant.city] ? L(...cityNames[tenant.city]!) : tenant.city;
  const moreLinks = [
    { href: "/latest", label: t(ctx.locale, "latest") }, { href: "/epaper", label: t(ctx.locale, "epaper") }, { href: "/videos", label: t(ctx.locale, "video") },
    { href: "/photos", label: t(ctx.locale, "photos") }, { href: "/live", label: L("लाइव ब्लॉग", "Live blogs") }, { href: "/live-tv", label: t(ctx.locale, "liveTv") },
    { href: "/radio", label: t(ctx.locale, "radio") }, { href: "/rashifal", label: t(ctx.locale, "rashifal") }, { href: "/subscribe", label: t(ctx.locale, "subscribe") },
  ];
  const isDev = process.env.NODE_ENV !== "production";

  return (
    <div lang={tenant.language} style={themeVars(ctx)} className="flex min-h-dvh flex-col overflow-x-clip pb-28 lg:pb-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">{L("मुख्य सामग्री पर जाएँ", "Skip to content")}</a>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "NewsMediaOrganization", name: tenant.name, alternateName: tenant.nameLatin, url: origin, logo: { "@type": "ImageObject", url: `${origin}/og/logo`, width: 1200, height: 630 }, address: { "@type": "PostalAddress", addressLocality: tenant.city, addressCountry: "IN" } },
        { "@context": "https://schema.org", "@type": "WebSite", name: tenant.name, url: origin, inLanguage: tenant.language, potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${origin}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
      ]} />

      {/* Utility bar: date, weather, live TV badge, radio mini-player, account */}
      <div className="border-b border-line bg-surface text-sm">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1 sm:gap-4">
          <p className="hidden shrink-0 text-xs text-muted md:block">{formatDate(NOW_ISO, ctx.locale)}</p>
          {widgetOn(ctx, "weather") && (
            <p className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2 py-1 text-xs" title={L("मौसम (डेमो डेटा)", "Weather (demo data)")}>
              <CloudSun className="size-3.5 text-amber" aria-hidden /><span className="sr-only">{t(ctx.locale, "weather")}:</span>{weatherCity} 19°
            </p>
          )}
          {liveTv && (
            <Link href="/live-tv" className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--kc-primary)] px-2.5 text-xs font-bold text-white">
              <span className="kc-live-dot size-1.5 rounded-full bg-white" aria-hidden /><Tv className="size-3.5" aria-hidden />{t(ctx.locale, "liveTv")}
            </Link>
          )}
          <div className="min-w-0 flex-1">{radio?.enabled && featureOn(db, tenant.id, "radio") && <RadioMiniPlayer url={radio.settings.url ?? ""} title={radio.settings.title ?? t(ctx.locale, "radio")} locale={ctx.locale} />}</div>
          <Link href="/epaper" className="hidden min-h-11 items-center gap-1 px-2 text-sm font-medium hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] sm:inline-flex"><Newspaper className="size-4" aria-hidden />{t(ctx.locale, "epaper")}</Link>
          <Link href="/subscribe" className="hidden min-h-9 items-center rounded-md bg-amber px-3 text-xs font-bold text-navy-900 sm:inline-flex">{t(ctx.locale, "subscribe")}</Link>
          <LangToggle locale={ctx.locale} />
          <AccountLink tenant={tenant.slug} locale={ctx.locale} />
        </div>
      </div>

      <header>
        {/* Same markup as the shared MastheadBlock, with live ear-panel slots instead of static placeholders */}
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
          <div className="hidden w-44 lg:block"><SiteAd ctx={ctx} slot="ear-left" /></div>
          <Link href="/" className="flex flex-col items-center text-center">
            <span className="font-serif text-3xl font-black tracking-tight text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] sm:text-5xl">{tenant.name}</span>
            <span className="mt-1 text-xs text-muted sm:text-sm">{tenant.tagline} · {formatDate(NOW_ISO, ctx.locale)}</span>
          </Link>
          <div className="hidden w-44 lg:block"><SiteAd ctx={ctx} slot="ear-right" /></div>
        </div>
      </header>

      <nav aria-label={t(ctx.locale, "allCategories")} className="sticky top-0 z-40 border-y border-line bg-surface/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-2 sm:px-4">
          <MobileMenu locale={ctx.locale} categories={menuCats.map((c) => ({ slug: c.slug, name: c.name, color: c.color }))} links={moreLinks} />
          <ul className="kc-scrollbar-none flex min-w-0 flex-1 items-center overflow-x-auto">
            <li><Link href="/" className="inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-bold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{t(ctx.locale, "home")}</Link></li>
            {menuCats.map((c) => (
              <li key={c.id}><Link href={`/${c.slug}`} className="inline-flex min-h-11 items-center whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-semibold hover:border-[var(--kc-primary)]">{c.name}</Link></li>
            ))}
            <li className="hidden xl:block"><Link href="/videos" className="inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-semibold">{t(ctx.locale, "video")}</Link></li>
            <li className="hidden xl:block"><Link href="/photos" className="inline-flex min-h-11 items-center whitespace-nowrap px-3 text-sm font-semibold">{t(ctx.locale, "photos")}</Link></li>
          </ul>
          <Link href="/search" aria-label={t(ctx.locale, "search")} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-surface-2"><Search className="size-5" aria-hidden /></Link>
        </div>
      </nav>

      <BreakingTickerBlock ctx={ctx} />

      <main id="main" className="flex-1">{children}</main>

      <FooterBlock ctx={ctx} />

      {/* Mobile-first chrome: sticky 320×50 ad above a bottom navigation bar */}
      {slotAllowed(tenant.plan, "sticky-mobile") && <StickyAd><SiteAd ctx={ctx} slot="sticky-mobile" /></StickyAd>}
      <SwRegister />
      <nav aria-label={L("मुख्य नेविगेशन", "Main navigation")} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface lg:hidden">
        <ul className="grid h-14 grid-cols-5 text-[11px]">
          {([["/", Home, t(ctx.locale, "home")], ["/videos", PlayCircle, t(ctx.locale, "video")], ["/epaper", Newspaper, t(ctx.locale, "epaper")], ["/search", Search, t(ctx.locale, "search")]] as const).map(([href, Icon, label]) => (
            <li key={href}><Link href={href} className="flex h-full flex-col items-center justify-center gap-0.5"><Icon className="size-5" aria-hidden />{label}</Link></li>
          ))}
          <li className="flex items-center justify-center"><AccountLink tenant={tenant.slug} locale={ctx.locale} compact /></li>
        </ul>
      </nav>

      {isDev && (
        <details className="fixed bottom-32 left-2 z-50 rounded-lg border border-line bg-surface text-xs shadow-lg lg:bottom-3">
          <summary className="flex min-h-9 cursor-pointer items-center px-3 font-semibold">DEV · {tenant.slug}</summary>
          <ul className="border-t border-line p-1">
            {["suryodaytimes", "dainiknews", "puneledger"].map((s) => (
              <li key={s}><a href={`/?tenant=${s}`} aria-current={s === tenant.slug ? "true" : undefined} className="flex min-h-9 items-center rounded px-2 hover:bg-surface-2 aria-[current]:font-bold">{s}</a></li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
