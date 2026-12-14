import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Clock, RefreshCw, Camera, PlayCircle } from "lucide-react";
import { articleBySlug, articleUrl, authorById, categoryById, tagById, related, readingMinutes, sanitizeHtml } from "@khabarcloud/mock-data";
import { formatDate, t } from "@khabarcloud/i18n";
import { StoryCard, PopularListBlock, ink } from "@khabarcloud/theme-blocks";
import { SiteAd } from "@/components/site/ad-slot";
import { getSite, siteOrigin, bi, featureOn, img, relTime } from "@/lib/tenant";
import { Container, Breadcrumbs, JsonLd } from "@/components/site/bits";
import { ShareBar, BookmarkButton, CommentForm, VideoFacade, Gallery, LiveTimeline } from "@/components/islands/article";

type P = { params: Promise<{ tenant: string; category: string; slug: string }> };

function load(slug: string, articleSlug: string) {
  const site = getSite(slug);
  const a = articleBySlug(site.db, site.tenant.id, decodeURIComponent(articleSlug));
  if (!a || a.status !== "published") notFound();
  return { ...site, a };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug, slug: articleSlug } = await params;
  const { db, tenant, a } = load(slug, articleSlug);
  const path = articleUrl(db, a);
  const title = a.seoTitle || a.title;
  const description = a.seoDescription || a.subtitle || a.excerpt;
  const og = { url: `/og/${a.id}`, width: 1200, height: 630, alt: a.title };
  return {
    title,
    description,
    alternates: { canonical: a.canonicalUrl || path },
    openGraph: {
      type: "article", title, description, url: path, siteName: tenant.name, locale: tenant.language.replace("-", "_"), images: [og],
      publishedTime: a.publishedAt ?? undefined, modifiedTime: a.updatedAt, authors: [authorById(db, a.authorId)?.name ?? tenant.name],
      section: categoryById(db, a.categoryId)?.name, tags: a.tagIds.map((id) => tagById(db, id)?.name ?? "").filter(Boolean),
    },
    twitter: { card: "summary_large_image", title, description, images: [og.url] },
  };
}

export default async function ArticlePage({ params }: P) {
  const { tenant: slug, category, slug: articleSlug } = await params;
  const { db, tenant, ctx, a } = load(slug, articleSlug);
  const cat = categoryById(db, a.categoryId);
  // One canonical URL per story: a wrong section in the path 301s to the right one.
  if (cat && decodeURIComponent(category) !== cat.slug) permanentRedirect(articleUrl(db, a));
  const L = bi(ctx);
  const author = authorById(db, a.authorId);
  const tags = a.tagIds.map((id) => tagById(db, id)).filter((x) => x !== null);
  const rel = related(db, a, 4);
  const comments = db.comments.filter((c) => c.articleId === a.id && c.status === "approved");
  const origin = siteOrigin(tenant);
  const path = articleUrl(db, a);
  const url = `${origin}${path}`;
  const mins = readingMinutes(a.bodyHtml);
  const html = sanitizeHtml(a.bodyHtml);
  const paras = html.split(/(?<=<\/p>)/);
  const showInArticleAd = tenant.plan !== "free"; // PDF §14: no ads inside articles on the Free plan
  const commentsOn = featureOn(db, tenant.id, "comments");

  return (
    <Container>
      <JsonLd data={[
        {
          "@context": "https://schema.org", "@type": a.kind === "live" ? "LiveBlogPosting" : "NewsArticle", mainEntityOfPage: url, headline: a.title.slice(0, 110), description: a.subtitle,
          image: [`${origin}/og/${a.id}`, `${origin}${img(a.imageSeed, 1200)}`], datePublished: a.publishedAt, dateModified: a.updatedAt, inLanguage: a.language,
          author: author ? [{ "@type": "Person", name: author.name, url: `${origin}/author/${author.slug}` }] : undefined,
          publisher: { "@type": "NewsMediaOrganization", name: tenant.name, logo: { "@type": "ImageObject", url: `${origin}/og/logo` } },
          articleSection: cat?.name, keywords: tags.map((x) => x.name).join(", "),
          ...(a.kind === "live" ? { coverageStartTime: a.publishedAt, liveBlogUpdate: a.liveUpdates.map((u) => ({ "@type": "BlogPosting", headline: u.text.slice(0, 110), datePublished: u.at })) } : {}),
        },
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: L("होम", "Home"), item: origin }, ...(cat ? [{ "@type": "ListItem", position: 2, name: cat.name, item: `${origin}/${cat.slug}` }] : []), { "@type": "ListItem", position: cat ? 3 : 2, name: a.title, item: url }] },
      ]} />
      <div className="grid gap-8 lg:grid-cols-12">
        <article className="min-w-0 lg:col-span-8">
          <Breadcrumbs items={[{ href: "/", label: L("होम", "Home") }, ...(cat ? [{ href: `/${cat.slug}`, label: cat.name }] : []), { label: a.title }]} />
          <div className="flex flex-wrap items-center gap-2">
            {cat && <Link href={`/${cat.slug}`} className="text-xs font-bold uppercase tracking-wide hover:underline" style={{ color: ink(cat.color) }}>{cat.name}</Link>}
            {a.isBreaking && <span className="rounded bg-[var(--kc-primary)] px-2 py-0.5 text-xs font-bold text-white">{t(ctx.locale, "breaking")}</span>}
            {a.kind === "live" && <span className="inline-flex items-center gap-1 rounded bg-[var(--kc-primary)] px-2 py-0.5 text-xs font-bold text-white"><span className="kc-live-dot size-1.5 rounded-full bg-white" aria-hidden />LIVE</span>}
            {a.kind === "video" && <span className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 text-xs font-bold text-white"><PlayCircle className="size-3.5" aria-hidden />{t(ctx.locale, "video")}</span>}
            {a.kind === "gallery" && <span className="inline-flex items-center gap-1 rounded bg-navy px-2 py-0.5 text-xs font-bold text-white"><Camera className="size-3.5" aria-hidden />{t(ctx.locale, "photos")}</span>}
          </div>
          <h1 className="mt-2 font-serif text-3xl font-bold leading-tight text-balance sm:text-4xl">{a.title}</h1>
          {a.subtitle && <p className="mt-3 text-lg text-muted">{a.subtitle}</p>}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
            <div className="flex items-center gap-3 text-sm">
              {author && <span className="flex size-10 shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ background: `hsl(${author.hue} 55% 42%)` }} aria-hidden>{author.name.replace(/^डॉ\.\s*/, "").charAt(0)}</span>}
              <div>
                {author && <p>{t(ctx.locale, "by")}: <Link href={`/author/${author.slug}`} className="font-semibold hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline" rel="author">{author.name}</Link> · <span className="text-muted">{author.beat}</span></p>}
                <p className="flex flex-wrap gap-x-3 text-xs text-muted">
                  <span>{t(ctx.locale, "published")}: <time dateTime={a.publishedAt ?? undefined}>{a.publishedAt ? formatDate(a.publishedAt, ctx.locale, true) : ""}</time></span>
                  <span className="inline-flex items-center gap-1"><RefreshCw className="size-3" aria-hidden />{t(ctx.locale, "updated")}: <time dateTime={a.updatedAt}>{relTime(a.updatedAt, ctx.locale)}</time></span>
                  <span className="inline-flex items-center gap-1"><Clock className="size-3" aria-hidden />{mins} {t(ctx.locale, "minRead")}</span>
                </p>
              </div>
            </div>
            <BookmarkButton tenant={tenant.slug} articleId={a.id} locale={ctx.locale} />
          </div>

          <div className="mt-5">
            {a.kind === "video" && a.videoUrl ? (
              <VideoFacade url={a.videoUrl} poster={img(a.imageSeed, 1200)} title={a.title} locale={ctx.locale} />
            ) : (
              <figure>
                <img src={img(a.imageSeed, 1200)} alt={a.imageAlt} width={1200} height={675} fetchPriority="high" className="aspect-video w-full rounded-[var(--kc-radius)] object-cover" />
                <figcaption className="mt-1.5 text-xs text-muted">{a.imageAlt} · {L("फ़ोटो: संवाददाता", "Photo: Staff")}</figcaption>
              </figure>
            )}
          </div>

          {a.kind === "live" && a.liveUpdates.length > 0 && <div className="mt-6"><LiveTimeline updates={a.liveUpdates} locale={ctx.locale} /></div>}

          <div className="kc-prose mt-6">
            <div dangerouslySetInnerHTML={{ __html: paras.slice(0, 2).join("") }} />
            {showInArticleAd && paras.length > 2 && <div className="my-6"><SiteAd ctx={ctx} slot="in-article" /></div>}
            <div dangerouslySetInnerHTML={{ __html: paras.slice(2).join("") }} />
          </div>

          {a.kind === "gallery" && a.gallery.length > 0 && (
            <section className="mt-6" aria-label={t(ctx.locale, "photos")}>
              <Gallery items={a.gallery.map((g) => ({ src: img(g.seed, 480), full: img(g.seed, 1200), caption: g.caption }))} locale={ctx.locale} />
            </section>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{t(ctx.locale, "tags")}:</span>
            {cat && <Link href={`/${cat.slug}`} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm hover:border-[var(--kc-primary)]">{cat.name}</Link>}
            {tags.map((tg) => <Link key={tg.id} href={`/tag/${tg.slug}`} className="inline-flex min-h-9 items-center rounded-full bg-surface-2 px-3 text-sm hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">#{tg.name}</Link>)}
          </div>

          <div className="mt-6 rounded-[var(--kc-radius)] border border-line bg-surface p-4">
            <ShareBar url={url} title={a.title} locale={ctx.locale} kicker={cat?.name ?? tenant.name} site={tenant.name} image={img(a.imageSeed, 1080)} color={tenant.primaryColor} />
          </div>

          {commentsOn && (
            <section id="comments" className="mt-10" aria-labelledby="comments-h">
              <h2 id="comments-h" className="mb-4 font-serif text-xl font-bold">{t(ctx.locale, "comments")} ({comments.length})</h2>
              {comments.length === 0 ? <p className="mb-4 text-sm text-muted">{L("अभी कोई टिप्पणी नहीं। पहली टिप्पणी आप करें।", "No comments yet. Be the first to comment.")}</p> : (
                <ul className="mb-6 space-y-4">
                  {comments.map((c) => (
                    <li key={c.id} className="border-b border-line pb-4">
                      <p className="text-sm font-semibold">{c.name} <span className="font-normal text-muted">· {relTime(c.at, ctx.locale)}</span></p>
                      <p className="mt-1">{c.text}</p>
                    </li>
                  ))}
                </ul>
              )}
              <CommentForm articleId={a.id} locale={ctx.locale} />
            </section>
          )}
        </article>

        <aside className="space-y-6 lg:col-span-4">
          <SiteAd ctx={ctx} slot="mrec" />
          <PopularListBlock ctx={ctx} />
          <div className="lg:sticky lg:top-16"><SiteAd ctx={ctx} slot="half-page" className="hidden lg:flex" /></div>
        </aside>
      </div>

      {rel.length > 0 && (
        <section className="mt-12" aria-labelledby="rel-h">
          <h2 id="rel-h" className="mb-4 border-b-2 border-fg/90 pb-2 font-serif text-xl font-bold">{t(ctx.locale, "relatedNews")}</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{rel.map((r) => <StoryCard key={r.id} a={r} ctx={ctx} />)}</div>
        </section>
      )}
    </Container>
  );
}
