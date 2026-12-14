import * as React from "react";
import { Play, Radio, Tv, CloudSun, Wind, Trophy, Sparkles, Newspaper, Camera, Mail, ChevronRight, Clock } from "lucide-react";
import { t, formatDate } from "@khabarcloud/i18n";
import type { Article } from "@khabarcloud/mock-data";
import type { SiteCtx } from "./context";

/** Category colours are picked for fills; darken them for small text so it passes WCAG AA (4.5:1). */
export const ink = (c: string) => `color-mix(in srgb, ${c} 60%, black)`;

// Fixed library of server-renderable section blocks (PDF §9). Themes choose blocks, order and props only.

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

function rel(iso: string | null, ctx: SiteCtx) {
  if (!iso) return "";
  const mins = Math.max(1, Math.round((Date.parse("2026-12-10T05:30:00.000Z") - Date.parse(iso)) / 60000));
  if (ctx.locale === "hi") return mins < 60 ? `${mins} मिनट पहले` : mins < 1440 ? `${Math.round(mins / 60)} घंटे पहले` : formatDate(iso, "hi");
  return mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : formatDate(iso, "en");
}

function SectionTitle({ title, href, color, ctx }: { title: string; href?: string; color?: string; ctx: SiteCtx }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b-2 border-fg/90 pb-2">
      <h2 className="flex items-center gap-2 font-serif text-xl font-bold">
        <span className="inline-block h-5 w-1.5 rounded-sm" style={{ background: color ?? "var(--kc-primary)" }} aria-hidden />
        {title}
      </h2>
      {href && (
        <a href={ctx.href(href)} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline">
          {ctx.locale === "hi" ? "और देखें" : "More"} <ChevronRight className="size-4" aria-hidden />
        </a>
      )}
    </div>
  );
}

export function StoryCard({ a, ctx, variant = "default", priority }: { a: Article; ctx: SiteCtx; variant?: "default" | "hero" | "compact" | "horizontal"; priority?: boolean }) {
  const cat = ctx.categories.find((c) => c.id === a.categoryId);
  const kindIcon = a.kind === "video" ? <Play className="size-4" aria-hidden /> : a.kind === "gallery" ? <Camera className="size-4" aria-hidden /> : null;
  if (variant === "compact") {
    return (
      <a href={ctx.articleHref(a)} className="group block border-b border-line py-3 last:border-0">
        <p className="font-semibold leading-snug group-hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{a.title}</p>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted"><Clock className="size-3" aria-hidden />{rel(a.publishedAt, ctx)}</p>
      </a>
    );
  }
  if (variant === "horizontal") {
    return (
      <a href={ctx.articleHref(a)} className="group flex gap-3 py-3">
        <img src={ctx.img(a.imageSeed, 320)} alt="" loading="lazy" width={128} height={72} className="aspect-video w-28 shrink-0 rounded-md object-cover sm:w-32" />
        <div className="min-w-0">
          {cat && <p className="text-xs font-semibold" style={{ color: ink(cat.color) }}>{cat.name}</p>}
          <p className="line-clamp-3 font-semibold leading-snug group-hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{a.title}</p>
        </div>
      </a>
    );
  }
  const hero = variant === "hero";
  return (
    <a href={ctx.articleHref(a)} className="group block">
      <div className="relative overflow-hidden rounded-[var(--kc-radius)]">
        <img src={ctx.img(a.imageSeed, hero ? 1200 : 640)} alt={a.imageAlt} width={hero ? 1200 : 640} height={hero ? 675 : 360}
          loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        {kindIcon && <span className="absolute left-2 top-2 inline-flex size-8 items-center justify-center rounded-full bg-black/70 text-white">{kindIcon}</span>}
        {a.isBreaking && <span className="absolute right-2 top-2 rounded bg-[var(--kc-primary)] px-2 py-0.5 text-xs font-bold text-white">{t(ctx.locale, "breaking")}</span>}
      </div>
      <div className="mt-3">
        {cat && <p className="text-xs font-bold uppercase tracking-wide" style={{ color: ink(cat.color) }}>{cat.name}</p>}
        <h3 className={cx("mt-1 font-serif font-bold leading-snug text-balance group-hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]", hero ? "text-2xl sm:text-3xl" : "text-lg")}>{a.title}</h3>
        {hero && <p className="mt-2 line-clamp-3 text-muted">{a.subtitle}</p>}
        <p className="mt-2 text-xs text-muted">{ctx.authors[a.authorId]?.name} · {rel(a.publishedAt, ctx)}</p>
      </div>
    </a>
  );
}

// ---------------- Blocks ----------------

export function AdSlotBlock({ size = "leaderboard", ctx, className }: { size?: string; ctx: SiteCtx; className?: string }) {
  const dims: Record<string, [number, number, string]> = { leaderboard: [728, 90, "728×90"], mrec: [300, 250, "300×250"], "half-page": [300, 600, "300×600"], "sticky-mobile": [320, 50, "320×50"], "in-article": [300, 250, "In-article"], ear: [180, 90, "Ear panel"] };
  const [w, h, label] = dims[size] ?? dims.leaderboard!;
  return (
    <aside aria-label={t(ctx.locale, "ad")} className={cx("mx-auto flex w-full flex-col items-center", className)} style={{ maxWidth: w }}>
      <span className="self-start text-[10px] font-semibold uppercase tracking-wider text-muted">{t(ctx.locale, "ad")}</span>
      <div className="flex w-full items-center justify-center rounded border border-dashed border-amber-400 bg-amber-50 text-center text-amber-900 dark:bg-amber-950/40 dark:text-amber-200" style={{ aspectRatio: `${w} / ${h}`, maxHeight: h }}>
        <div className="px-2">
          <p className="text-sm font-bold">{ctx.locale === "hi" ? "शर्मा ज्वेलर्स — शादी सीज़न ऑफ़र" : "Deccan Motors — year-end offers"}</p>
          <p className="text-xs opacity-75">{label}</p>
        </div>
      </div>
    </aside>
  );
}

export function MastheadBlock({ ctx, showEars = true, showDate = true }: { ctx: SiteCtx; showEars?: boolean; showDate?: boolean }) {
  return (
    <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4">
      {showEars ? <div className="hidden w-44 lg:block"><AdSlotBlock size="ear" ctx={ctx} /></div> : <span className="hidden lg:block lg:w-44" />}
      <a href={ctx.href("/")} className="flex flex-col items-center text-center">
        <span className="font-serif text-3xl font-black tracking-tight text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] sm:text-5xl">{ctx.tenant.name}</span>
        <span className="mt-1 text-xs text-muted sm:text-sm">{ctx.tenant.tagline}{showDate ? ` · ${formatDate("2026-12-10T05:30:00.000Z", ctx.locale)}` : ""}</span>
      </a>
      {showEars ? <div className="hidden w-44 lg:block"><AdSlotBlock size="ear" ctx={ctx} /></div> : <span className="hidden lg:block lg:w-44" />}
    </div>
  );
}

export function BreakingTickerBlock({ ctx, label }: { ctx: SiteCtx; label?: string }) {
  const items = ctx.breaking.length ? ctx.breaking : ctx.latest.slice(0, 3);
  if (!items.length) return null;
  const list = [...items, ...items];
  return (
    <div className="border-y border-line bg-surface">
      <div className="mx-auto flex max-w-7xl items-center gap-3 overflow-hidden px-4">
        <span className="flex shrink-0 items-center gap-1.5 bg-[var(--kc-primary)] px-3 py-2 text-sm font-bold text-white">
          <span className="kc-live-dot inline-block size-2 rounded-full bg-white" aria-hidden />{label || t(ctx.locale, "breaking")}
        </span>
        <div className="relative min-w-0 flex-1 overflow-hidden" aria-live="off">
          <ul className="kc-ticker flex w-max gap-10 py-2 text-sm font-medium">
            {list.map((a, i) => (
              <li key={`${a.id}-${i}`} aria-hidden={i >= items.length || undefined}>
                <a href={ctx.articleHref(a)} tabIndex={i >= items.length ? -1 : 0} className="hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{a.title}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function LeadStoriesBlock({ ctx, count = 5, showSidebar = true }: { ctx: SiteCtx; count?: number; showSidebar?: boolean }) {
  const [hero, ...rest] = ctx.latest.filter((a) => a.kind !== "live").slice(0, count);
  if (!hero) return null;
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-6 lg:grid-cols-12">
      <div className="lg:col-span-7"><StoryCard a={hero} ctx={ctx} variant="hero" priority /></div>
      <div className="grid gap-6 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
        {rest.slice(0, 2).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} />)}
      </div>
      {showSidebar && rest.length > 2 && (
        <div className="lg:col-span-12">
          <div className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">{rest.slice(2).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} variant="horizontal" />)}</div>
        </div>
      )}
    </section>
  );
}

export function LatestListBlock({ ctx, title, count = 6 }: { ctx: SiteCtx; title?: string; count?: number }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <SectionTitle title={title || t(ctx.locale, "latest")} href="/latest" ctx={ctx} />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{ctx.latest.slice(0, count).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} />)}</div>
    </section>
  );
}

export function PopularListBlock({ ctx, title, kind = "popular" }: { ctx: SiteCtx; title?: string; kind?: "popular" | "trending" }) {
  const list = kind === "popular" ? ctx.popular : [...ctx.latest].sort((a, b) => b.views / (1 + b.title.length) - a.views / (1 + a.title.length)).slice(0, 5);
  return (
    <section>
      <SectionTitle title={title || t(ctx.locale, kind)} ctx={ctx} />
      <ol className="space-y-1">
        {list.map((a, i) => (
          <li key={a.id} className="flex gap-3">
            <span className="w-8 shrink-0 font-serif text-3xl font-black leading-none text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]/30" aria-hidden>{i + 1}</span>
            <div className="min-w-0 flex-1"><StoryCard a={a} ctx={ctx} variant="compact" /></div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function CategoryRowBlock({ ctx, categorySlug, count = 4, layout = "grid" }: { ctx: SiteCtx; categorySlug?: string; count?: number; layout?: "grid" | "list" }) {
  const cat = ctx.categories.find((c) => c.slug === categorySlug) ?? ctx.categories[0];
  if (!cat) return null;
  const list = (ctx.byCategory[cat.id] ?? []).slice(0, count);
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <SectionTitle title={cat.name} href={`/${cat.slug}`} color={cat.color} ctx={ctx} />
      {list.length === 0 ? <p className="text-sm text-muted">{ctx.locale === "hi" ? "इस सेक्शन में अभी कोई ख़बर नहीं है।" : "No stories in this section yet."}</p> : layout === "list" ? (
        <div className="grid gap-x-6 sm:grid-cols-2">{list.map((a) => <StoryCard key={a.id} a={a} ctx={ctx} variant="horizontal" />)}</div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{list.map((a) => <StoryCard key={a.id} a={a} ctx={ctx} />)}</div>
      )}
    </section>
  );
}

export function CategorySectionsBlock({ ctx, count = 3 }: { ctx: SiteCtx; count?: number }) {
  const cats = ctx.categories.filter((c) => (ctx.byCategory[c.id] ?? []).length > 0).slice(0, 6);
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-6 md:grid-cols-2 lg:grid-cols-3">
      {cats.map((c) => (
        <div key={c.id}>
          <SectionTitle title={c.name} href={`/${c.slug}`} color={c.color} ctx={ctx} />
          {(ctx.byCategory[c.id] ?? []).slice(0, 1).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} />)}
          <div className="mt-2">{(ctx.byCategory[c.id] ?? []).slice(1, count).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} variant="compact" />)}</div>
        </div>
      ))}
    </section>
  );
}

export function VideoRowBlock({ ctx, title }: { ctx: SiteCtx; title?: string }) {
  const list = ctx.videos.length ? ctx.videos : ctx.latest.slice(0, 4);
  return (
    <section className="bg-navy-900 py-8 text-white">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-4 flex items-center justify-between border-b border-white/20 pb-2">
          <h2 className="flex items-center gap-2 font-serif text-xl font-bold"><Play className="size-5 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />{title || t(ctx.locale, "video")}</h2>
          <a href={ctx.href("/videos")} className="inline-flex min-h-11 items-center text-sm text-white/80 hover:text-white">{ctx.locale === "hi" ? "सभी वीडियो" : "All videos"} →</a>
        </div>
        <div className="kc-scrollbar-none -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
          {list.slice(0, 6).map((a) => (
            <a key={a.id} href={ctx.articleHref(a)} className="group w-64 shrink-0 snap-start sm:w-72">
              <div className="relative overflow-hidden rounded-lg">
                <img src={ctx.img(a.imageSeed, 480)} alt="" loading="lazy" width={480} height={270} className="aspect-video w-full object-cover opacity-90 group-hover:opacity-100" />
                <span className="absolute inset-0 flex items-center justify-center"><span className="flex size-12 items-center justify-center rounded-full bg-[var(--kc-primary)]"><Play className="size-5 fill-white" aria-hidden /></span></span>
              </div>
              <p className="mt-2 line-clamp-2 font-semibold">{a.title}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PhotoGalleryBlock({ ctx, title }: { ctx: SiteCtx; title?: string }) {
  const g = ctx.galleries[0];
  const seeds = g?.gallery.length ? g.gallery : ctx.latest.slice(0, 5).map((a) => ({ seed: a.imageSeed, caption: a.title }));
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <SectionTitle title={title || t(ctx.locale, "galleries")} href="/photos" ctx={ctx} />
      <a href={g ? ctx.articleHref(g) : ctx.href("/photos")} className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:grid-rows-2">
        {seeds.slice(0, 5).map((s, i) => (
          <figure key={s.seed} className={cx("relative overflow-hidden rounded-lg", i === 0 && "col-span-2 row-span-2")}>
            <img src={ctx.img(s.seed, i === 0 ? 800 : 400)} alt={s.caption} loading="lazy" className="h-full w-full object-cover" />
            {i === 0 && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 p-3 font-semibold text-white">{g?.title ?? s.caption}</figcaption>}
          </figure>
        ))}
      </a>
    </section>
  );
}

function WidgetShell({ icon, title, children, tone = "default" }: { icon: React.ReactNode; title: string; children: React.ReactNode; tone?: "default" | "dark" }) {
  return (
    <div className={cx("rounded-[var(--kc-radius)] border p-4", tone === "dark" ? "border-navy bg-navy text-white" : "border-line bg-surface")}>
      <p className="mb-3 flex items-center gap-2 text-sm font-bold">{icon}{title}</p>
      {children}
    </div>
  );
}

export function EpaperWidgetBlock({ ctx }: { ctx: SiteCtx }) {
  const ed = ctx.editions.find((e) => e.status === "published");
  return (
    <WidgetShell icon={<Newspaper className="size-4 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />} title={t(ctx.locale, "todayEdition")}>
      <a href={ctx.href(ed ? `/epaper/${ed.id}` : "/epaper")} className="group flex gap-3">
        <div className="relative w-20 shrink-0 overflow-hidden rounded border border-line bg-white shadow-sm">
          <img src={ctx.img("desh-epaper", 200)} alt="" loading="lazy" className="aspect-[2/3] w-full object-cover" />
          <span className="absolute inset-x-0 top-0 bg-[var(--kc-primary)] py-0.5 text-center text-[8px] font-bold text-white">{ctx.tenant.name}</span>
        </div>
        <div className="text-sm">
          <p className="font-semibold group-hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{ed?.title}</p>
          <p className="text-muted">{ed ? formatDate(ed.date, ctx.locale) : ""} · {ed?.pageCount} {ctx.locale === "hi" ? "पृष्ठ" : "pages"}</p>
          <span className="mt-2 inline-flex min-h-9 items-center rounded-md bg-[var(--kc-primary)] px-3 text-xs font-semibold text-white">{t(ctx.locale, "readEpaper")}</span>
        </div>
      </a>
    </WidgetShell>
  );
}

export function WeatherWidgetBlock({ ctx, city }: { ctx: SiteCtx; city?: string }) {
  const c = city || (ctx.locale === "hi" ? "इंदौर" : "Pune");
  return (
    <WidgetShell icon={<CloudSun className="size-4 text-amber" aria-hidden />} title={`${t(ctx.locale, "weather")} · ${c}`}>
      <div className="flex items-end justify-between">
        <p className="text-4xl font-bold tabular-nums">19°</p>
        <p className="text-right text-xs text-muted">{ctx.locale === "hi" ? "धुंध · अधिकतम 26° / न्यूनतम 9°" : "Hazy · High 28° / Low 12°"}<br />{ctx.locale === "hi" ? "हवा 8 किमी/घं" : "Wind 8 km/h"}</p>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-1 text-center text-xs">
        {["Thu", "Fri", "Sat", "Sun"].map((d, i) => <div key={d} className="rounded bg-surface-2 py-1.5"><p className="text-muted">{ctx.locale === "hi" ? ["गुरु", "शुक्र", "शनि", "रवि"][i] : d}</p><p className="font-semibold">{[25, 24, 26, 27][i]}°</p></div>)}
      </div>
      <p className="mt-2 text-[10px] text-muted">{ctx.locale === "hi" ? "स्रोत: मौसम डेटा (डेमो)" : "Source: weather data (demo)"}</p>
    </WidgetShell>
  );
}

export function AqiWidgetBlock({ ctx }: { ctx: SiteCtx }) {
  const value = ctx.locale === "hi" ? 142 : 212;
  const band = value > 200 ? ["Poor", "ख़राब", "#DC2626"] : value > 100 ? ["Moderate", "मध्यम", "#D97706"] : ["Good", "अच्छी", "#16A34A"];
  return (
    <WidgetShell icon={<Wind className="size-4 text-sky-600" aria-hidden />} title={t(ctx.locale, "aqi")}>
      <div className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-full text-lg font-bold text-white" style={{ background: ink(band[2]!) }}>{value}</span>
        <div className="text-sm"><p className="font-semibold">{ctx.locale === "hi" ? band[1] : band[0]}</p><p className="text-xs text-muted">PM2.5 · {ctx.locale === "hi" ? "हर घंटे अपडेट" : "updated hourly"}</p></div>
      </div>
      <p className="mt-2 text-[10px] text-muted">{ctx.locale === "hi" ? "स्रोत: सरकारी खुला डेटा (डेमो)" : "Source: government open data (demo)"}</p>
    </WidgetShell>
  );
}

export function CricketWidgetBlock({ ctx }: { ctx: SiteCtx }) {
  return (
    <WidgetShell icon={<Trophy className="size-4 text-green-600" aria-hidden />} title={`${t(ctx.locale, "cricket")} · ${t(ctx.locale, "live")}`}>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between"><span className="font-semibold">{ctx.locale === "hi" ? "मध्य प्रदेश" : "Maharashtra"}</span><span className="font-bold tabular-nums">287/6 (78.2)</span></div>
        <div className="flex justify-between text-muted"><span>{ctx.locale === "hi" ? "बंगाल" : "Saurashtra"}</span><span className="tabular-nums">241 & 198</span></div>
        <p className="text-xs text-green-700 dark:text-green-400">{ctx.locale === "hi" ? "रणजी ट्रॉफी · मध्य प्रदेश को 42 रन चाहिए" : "Ranji Trophy · Maharashtra lead by 46"}</p>
      </div>
    </WidgetShell>
  );
}

export function LiveTvWidgetBlock({ ctx }: { ctx: SiteCtx }) {
  const w = ctx.widgets.find((x) => x.key === "live-tv");
  return (
    <WidgetShell tone="dark" icon={<Tv className="size-4 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />} title={t(ctx.locale, "liveTv")}>
      <a href={ctx.href("/live-tv")} className="group relative block overflow-hidden rounded-md">
        <img src={ctx.img("desh-livetv", 480)} alt="" loading="lazy" className="aspect-video w-full object-cover opacity-80 group-hover:opacity-100" />
        <span className="absolute left-2 top-2 flex items-center gap-1 rounded bg-[var(--kc-primary)] px-1.5 py-0.5 text-[10px] font-bold"><span className="kc-live-dot size-1.5 rounded-full bg-white" aria-hidden />LIVE</span>
        <span className="absolute inset-0 flex items-center justify-center"><Play className="size-10 fill-white" aria-hidden /></span>
      </a>
      <p className="mt-2 text-xs text-white/80">{w?.settings.title} · {w?.schedule}</p>
    </WidgetShell>
  );
}

export function RadioWidgetBlock({ ctx }: { ctx: SiteCtx }) {
  const w = ctx.widgets.find((x) => x.key === "radio");
  return (
    <WidgetShell icon={<Radio className="size-4 text-violet-600" aria-hidden />} title={t(ctx.locale, "radio")}>
      <div className="flex items-center gap-3">
        <a href={ctx.href("/radio")} aria-label={ctx.locale === "hi" ? "रेडियो सुनें" : "Listen to radio"} className="flex size-11 items-center justify-center rounded-full bg-violet-600 text-white"><Play className="size-4 fill-white" aria-hidden /></a>
        <div className="text-sm"><p className="font-semibold">{w?.settings.title}</p><p className="text-xs text-muted">{ctx.locale === "hi" ? "सुबह का समाचार बुलेटिन" : "Morning news bulletin"}</p></div>
      </div>
    </WidgetShell>
  );
}

const rashi = [["मेष", "Aries"], ["वृषभ", "Taurus"], ["मिथुन", "Gemini"], ["कर्क", "Cancer"], ["सिंह", "Leo"], ["कन्या", "Virgo"], ["तुला", "Libra"], ["वृश्चिक", "Scorpio"], ["धनु", "Sagittarius"], ["मकर", "Capricorn"], ["कुंभ", "Aquarius"], ["मीन", "Pisces"]] as const;
export function RashifalWidgetBlock({ ctx }: { ctx: SiteCtx }) {
  return (
    <WidgetShell icon={<Sparkles className="size-4 text-amber" aria-hidden />} title={t(ctx.locale, "rashifal")}>
      <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
        {rashi.map(([hi, en]) => <a key={en} href={ctx.href(`/rashifal#${en.toLowerCase()}`)} className="flex min-h-10 items-center justify-center rounded bg-surface-2 px-1 font-medium hover:bg-amber-100 dark:hover:bg-amber-900">{ctx.locale === "hi" ? hi : en}</a>)}
      </div>
    </WidgetShell>
  );
}

export function PollWidgetBlock({ ctx }: { ctx: SiteCtx }) {
  const p = ctx.polls.find((x) => x.status === "open");
  if (!p) return null;
  const total = p.options.reduce((s, o) => s + o.votes, 0);
  return (
    <WidgetShell icon={<span className="text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden>?</span>} title={t(ctx.locale, "poll")}>
      <p className="mb-3 text-sm font-semibold">{p.question}</p>
      <ul className="space-y-2" data-poll={p.id}>
        {p.options.map((o) => {
          const pct = Math.round((o.votes / total) * 100);
          return (
            <li key={o.id} className="relative overflow-hidden rounded border border-line text-sm">
              <span className="absolute inset-y-0 left-0 bg-[var(--kc-primary)]/10" style={{ width: `${pct}%` }} aria-hidden />
              <span className="relative flex justify-between px-3 py-2"><span>{o.label}</span><span className="font-semibold tabular-nums">{pct}%</span></span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">{total.toLocaleString("en-IN")} {t(ctx.locale, "votes")}</p>
    </WidgetShell>
  );
}

export function NewsletterBlock({ ctx }: { ctx: SiteCtx }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-col items-start gap-4 rounded-[var(--kc-radius)] bg-navy p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Mail className="mt-1 size-6 shrink-0 text-amber" aria-hidden />
          <div><p className="text-lg font-bold">{t(ctx.locale, "newsletter")}</p><p className="text-sm text-white/80">{t(ctx.locale, "newsletterText")}</p></div>
        </div>
        <form action={ctx.href("/newsletter")} className="flex w-full gap-2 sm:w-auto">
          <label htmlFor="nl-email" className="sr-only">{t(ctx.locale, "email")}</label>
          <input id="nl-email" name="email" type="email" required placeholder="you@example.in" className="h-11 min-w-0 flex-1 rounded-md border-0 px-3 text-sm text-navy-900 sm:w-64" />
          <button type="submit" className="h-11 shrink-0 rounded-md bg-[var(--kc-primary)] px-4 text-sm font-semibold">{t(ctx.locale, "subscribe")}</button>
        </form>
      </div>
    </section>
  );
}

export function SidebarWidgetsBlock({ ctx, widgets = "epaper,weather,aqi,cricket,livetv,radio,rashifal,poll" }: { ctx: SiteCtx; widgets?: string }) {
  const enabled = (k: string) => ctx.widgets.find((w) => w.key === k)?.enabled !== false;
  const map: Record<string, React.ReactNode> = {
    epaper: <EpaperWidgetBlock ctx={ctx} />, weather: enabled("weather") && <WeatherWidgetBlock ctx={ctx} />, aqi: enabled("aqi") && <AqiWidgetBlock ctx={ctx} />,
    cricket: enabled("cricket") && <CricketWidgetBlock ctx={ctx} />, livetv: enabled("live-tv") && <LiveTvWidgetBlock ctx={ctx} />, radio: enabled("radio") && <RadioWidgetBlock ctx={ctx} />,
    rashifal: enabled("rashifal") && <RashifalWidgetBlock ctx={ctx} />, poll: <PollWidgetBlock ctx={ctx} />, ad: <AdSlotBlock size="mrec" ctx={ctx} />,
  };
  return <div className="space-y-4">{widgets.split(",").map((k) => <React.Fragment key={k}>{map[k.trim()]}</React.Fragment>)}</div>;
}

export function NewsWithSidebarBlock({ ctx, title }: { ctx: SiteCtx; title?: string }) {
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-4 py-6 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <SectionTitle title={title || t(ctx.locale, "latest")} href="/latest" ctx={ctx} />
        <div className="divide-y divide-line">{ctx.latest.slice(3, 11).map((a) => <StoryCard key={a.id} a={a} ctx={ctx} variant="horizontal" />)}</div>
      </div>
      <aside className="space-y-6 lg:col-span-4">
        <PopularListBlock ctx={ctx} />
        <AdSlotBlock size="mrec" ctx={ctx} />
        <SidebarWidgetsBlock ctx={ctx} widgets="epaper,weather,aqi,cricket" />
      </aside>
    </section>
  );
}

export function WidgetStripBlock({ ctx }: { ctx: SiteCtx }) {
  return (
    <section className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-2 lg:grid-cols-4">
      <LiveTvWidgetBlock ctx={ctx} /><RadioWidgetBlock ctx={ctx} /><RashifalWidgetBlock ctx={ctx} /><PollWidgetBlock ctx={ctx} />
    </section>
  );
}

export function CustomBlock({ html, ctx }: { html?: string; ctx: SiteCtx }) {
  // Level-1 custom block: escaped text with {{field}} placeholders, rendered as plain text — no HTML or scripts.
  const out = (html || "{{name}} — {{tagline}}").replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => ({ name: ctx.tenant.name, tagline: ctx.tenant.tagline, city: ctx.tenant.city } as Record<string, string>)[k] ?? "");
  return <section className="mx-auto max-w-7xl px-4 py-4"><div className="rounded-[var(--kc-radius)] border border-line bg-surface p-4 text-center font-medium">{out}</div></section>;
}

export function PluginSlotBlock({ ctx, plugin = "mandi-bhav", height = 160 }: { ctx: SiteCtx; plugin?: string; height?: number }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-4">
      <p className="mb-1 text-[10px] uppercase tracking-wider text-muted">{ctx.locale === "hi" ? "प्लगइन" : "Plugin"} · {plugin}</p>
      {ctx.preview ? (
        <div className="flex items-center justify-center rounded-[var(--kc-radius)] border border-dashed border-line bg-surface-2 text-sm text-muted" style={{ height }}>Sandboxed plugin frame: {plugin}</div>
      ) : (
        <iframe title={`Plugin ${plugin}`} src={`http://localhost:4102/plugins/${plugin}/index.html`} sandbox="allow-scripts allow-forms" loading="lazy" referrerPolicy="no-referrer" className="w-full rounded-[var(--kc-radius)] border border-line bg-surface" style={{ height }} />
      )}
    </section>
  );
}

export function FooterBlock({ ctx, showGrievance = true }: { ctx: SiteCtx; showGrievance?: boolean }) {
  return (
    <footer className="mt-10 bg-navy-900 text-white/85">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-serif text-2xl font-black text-white">{ctx.tenant.name}</p>
          <p className="mt-2 text-sm">{t(ctx.locale, "footerAbout")}</p>
        </div>
        <nav aria-label={t(ctx.locale, "allCategories")}>
          <p className="mb-2 text-sm font-semibold text-white">{t(ctx.locale, "allCategories")}</p>
          <ul className="grid grid-cols-2 gap-1 text-sm">{ctx.categories.map((c) => <li key={c.id}><a className="inline-flex min-h-9 items-center hover:text-white" href={ctx.href(`/${c.slug}`)}>{c.name}</a></li>)}</ul>
        </nav>
        <nav aria-label="More">
          <p className="mb-2 text-sm font-semibold text-white">{ctx.tenant.nameLatin}</p>
          <ul className="space-y-1 text-sm">
            {([["/epaper", "epaper"], ["/videos", "video"], ["/photos", "photos"], ["/subscribe", "subscribe"], ["/about", "about"], ["/contact", "contact"]] as const).map(([p, k]) => <li key={p}><a className="inline-flex min-h-9 items-center hover:text-white" href={ctx.href(p)}>{t(ctx.locale, k)}</a></li>)}
          </ul>
        </nav>
        <div className="text-sm">
          {showGrievance && <p className="mb-2"><a className="font-semibold text-white hover:underline" href={ctx.href("/grievance")}>{t(ctx.locale, "grievance")}</a><br />{ctx.locale === "hi" ? "आईटी नियम 2021 के अंतर्गत" : "Under IT Rules 2021"}</p>}
          <p><a className="hover:text-white" href={ctx.href("/privacy")}>{t(ctx.locale, "privacy")}</a> · <a className="hover:text-white" href={ctx.href("/terms")}>{t(ctx.locale, "terms")}</a> · <a className="hover:text-white" href={ctx.href("/rss.xml")}>RSS</a></p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">© 2026 {ctx.tenant.nameLatin} · {ctx.tenant.plan === "free" ? "Powered by KhabarCloud" : "Published with KhabarCloud"}</div>
    </footer>
  );
}
