import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { editionById, articleById, articleUrl } from "@khabarcloud/mock-data";
import { hotspots } from "@khabarcloud/print-render";
import { formatDate, t } from "@khabarcloud/i18n";
import { getSite, bi, featureOn, siteOrigin, img } from "@/lib/tenant";
import { buildEdition } from "@/lib/epaper";
import { Breadcrumbs, JsonLd } from "./bits";
import { EpaperReader, type ReaderPage } from "@/components/islands/epaper-reader";

export type EpaperProps = { params: Promise<{ tenant: string; editionId: string }>; searchParams: Promise<{ zone?: string; paywall?: string }> };

function load(slug: string, editionId: string, kind: "newspaper" | "magazine") {
  const site = getSite(slug);
  const ed = editionById(site.db, decodeURIComponent(editionId));
  const pub = ed ? site.db.publications.find((p) => p.id === ed.publicationId) : undefined;
  if (!ed || !pub || ed.tenantId !== site.tenant.id || ed.status !== "published" || pub.kind !== kind) notFound();
  return { ...site, ed, pub };
}

export async function epaperMetadata({ params }: EpaperProps, kind: "newspaper" | "magazine"): Promise<Metadata> {
  const { tenant: slug, editionId } = await params;
  const { tenant, ctx, ed, pub } = load(slug, editionId, kind);
  const base = kind === "magazine" ? "/magazine" : "/epaper";
  const title = `${pub.name} — ${ed.title} · ${formatDate(`${ed.date}T06:00:00.000Z`, ctx.locale)}`;
  return { title, description: bi(ctx)(`${tenant.name} का ई-पेपर, ${ed.pageCount} पृष्ठ।`, `${tenant.name} e-paper, ${ed.pageCount} pages.`), alternates: { canonical: `${base}/${ed.id}` }, openGraph: { title, images: [{ url: `/epaper/${ed.id}/p/1`, width: pub.widthMm * 4, height: pub.heightMm * 4 }] } };
}

/** Server part of the e-paper / magazine viewer: builds page URLs, hotspots and sections; the flipbook island does the rest. */
export async function EpaperReaderPage({ params, searchParams }: EpaperProps, kind: "newspaper" | "magazine") {
  const [{ tenant: slug, editionId }, sp] = await Promise.all([params, searchParams]);
  const { db, tenant, ctx, ed, pub } = load(slug, editionId, kind);
  const L = bi(ctx);
  const zones = db.zones.filter((z) => z.publicationId === pub.id);
  const zoneId = zones.some((z) => z.id === sp.zone) ? sp.zone! : ed.zoneId;
  const design = buildEdition(db, tenant, ed, zoneId);
  const sections = db.sections.filter((s) => s.publicationId === pub.id).sort((a, b) => a.sortOrder - b.sortOrder);
  const zoneQ = zoneId !== ed.zoneId ? `?zone=${encodeURIComponent(zoneId)}` : "";
  const pages: ReaderPage[] = design.pages.map((p) => ({
    no: p.pageNo,
    src: `/epaper/${ed.id}/p/${p.pageNo}${zoneQ}`,
    sectionId: p.sectionId,
    hotspots: hotspots(p).map((h) => {
      const a = articleById(db, h.articleId);
      return { id: `${p.pageNo}:${h.articleId}`, headline: h.headline, excerpt: a?.excerpt ?? "", href: a ? articleUrl(db, a) : null, image: a ? img(a.imageSeed, 640) : null, videoUrl: a?.kind === "video" ? a.videoUrl : null, x: h.x, y: h.y, w: h.w, h: h.h };
    }),
  }));
  const base = kind === "magazine" ? `/magazine/${ed.id}` : `/epaper/${ed.id}`;
  // Reader-level rule (subscriber or not) runs in the browser; the tenant-level switch comes from the visibility rules.
  // ?paywall=preview lets the demo show the gate because the fixtures ship with the paywall feature switched off.
  const paywall = featureOn(db, tenant.id, "paywall") || sp.paywall === "preview";
  const dateLabel = formatDate(`${ed.date}T06:00:00.000Z`, ctx.locale);
  return (
    <div className="mx-auto max-w-7xl px-2 py-4 sm:px-4">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "PublicationIssue", name: `${pub.name} — ${ed.title}`, datePublished: ed.date, numberOfPages: ed.pageCount, isAccessibleForFree: !paywall, url: `${siteOrigin(tenant)}${base}`, publisher: { "@type": "NewsMediaOrganization", name: tenant.name } }} />
      <div className="px-2 sm:px-0">
        <Breadcrumbs items={[{ href: "/", label: t(ctx.locale, "home") }, { href: "/epaper", label: t(ctx.locale, "epaper") }, { label: `${ed.title} · ${dateLabel}` }]} />
        <h1 className="font-serif text-xl font-bold sm:text-2xl">{pub.name} <span className="font-sans text-base font-normal text-muted">· {ed.title} · {dateLabel}</span></h1>
      </div>
      <EpaperReader
        tenant={tenant.slug} locale={ctx.locale} basePath={base} kind={kind} title={`${pub.name} — ${ed.title}`} pages={pages}
        ratio={pub.widthMm / pub.heightMm} zoneId={zoneId} zones={zones.map((z) => ({ id: z.id, name: z.name, kind: z.kind }))}
        sections={sections.map((s) => ({ id: s.id, name: s.name, color: s.color }))} paywall={paywall} plan={tenant.plan}
        origin={siteOrigin(tenant)} pdfPath={`t/${tenant.id}/ep/${ed.id}/v1/edition.pdf`} editionId={ed.id} dateLabel={dateLabel}
      />
      <p className="mt-4 px-2 text-center text-sm text-muted sm:px-0">
        {L("पुराने अंक", "Earlier editions")}: <Link href="/epaper" className="font-medium text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline">{L("ई-पेपर पुरालेख", "e-paper archive")}</Link>
      </p>
    </div>
  );
}
