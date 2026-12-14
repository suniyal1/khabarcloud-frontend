import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, AlertTriangle, MapPin } from "lucide-react";
import { editions } from "@khabarcloud/mock-data";
import { formatDate, t } from "@khabarcloud/i18n";
import { getSite, bi, pageMeta } from "@/lib/tenant";
import { Container, PageTitle, Empty } from "@/components/site/bits";
import { SavedEditions } from "@/components/islands/offline";

type P = { params: Promise<{ tenant: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant: slug } = await params;
  const { tenant, ctx } = getSite(slug);
  return pageMeta(tenant, "/epaper", `${t(ctx.locale, "epaper")} — ${tenant.name}`, bi(ctx)("आज का अंक, शहर संस्करण और पिछले अंक ऑनलाइन पढ़ें।", "Read today's edition, city editions and the archive online."));
}

const d = (date: string, locale: "hi" | "en") => formatDate(`${date}T06:00:00.000Z`, locale);

export default async function EpaperLanding({ params }: P) {
  const { tenant: slug } = await params;
  const { db, tenant, ctx } = getSite(slug);
  const L = bi(ctx);
  const pubs = db.publications.filter((p) => p.tenantId === tenant.id);
  const paper = pubs.find((p) => p.kind === "newspaper");
  const all = editions(db, tenant.id).filter((e) => e.status !== "draft");
  const news = all.filter((e) => e.publicationId === paper?.id);
  const mags = all.filter((e) => pubs.find((p) => p.id === e.publicationId)?.kind === "magazine" && e.status === "published");
  const today = news.find((e) => e.status === "published");
  const zones = paper ? db.zones.filter((z) => z.publicationId === paper.id) : [];
  const archive = news.slice(0, 10);

  if (!today || !paper) {
    return <Container><PageTitle title={t(ctx.locale, "epaper")} /><Empty title={L("अभी कोई ई-पेपर प्रकाशित नहीं हुआ", "No e-paper has been published yet")} description={L("आज का अंक सुबह 6 बजे तक प्रकाशित होगा।", "Today's edition will be published by 6 AM.")} /></Container>;
  }

  return (
    <Container>
      <PageTitle title={t(ctx.locale, "epaper")} description={L("अख़बार जैसा अनुभव — पन्ने पलटें, ख़बर पर टैप करें, क्लिप करके शेयर करें।", "The newspaper as printed — turn pages, tap a story, clip and share.")} />

      {/* Today's edition hero */}
      <section aria-labelledby="today-h" className="grid items-center gap-6 rounded-[var(--kc-radius)] bg-navy p-5 text-white sm:p-8 md:grid-cols-[minmax(0,280px)_1fr]">
        <Link href={`/epaper/${today.id}`} className="mx-auto block w-full max-w-[280px] overflow-hidden rounded bg-white shadow-2xl ring-1 ring-white/20 transition-transform hover:-rotate-1">
          <img src={`/epaper/${today.id}/p/1`} alt={L("आज के अंक का मुख पृष्ठ", "Front page of today's edition")} width={315} height={470} fetchPriority="high" className="w-full" style={{ aspectRatio: `${paper.widthMm} / ${paper.heightMm}` }} />
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-amber">{t(ctx.locale, "todayEdition")}</p>
          <h2 id="today-h" className="mt-1 font-serif text-3xl font-bold">{paper.name}</h2>
          <p className="mt-1 text-white/80">{today.title} · {d(today.date, ctx.locale)} · {today.pageCount} {L("पृष्ठ", "pages")}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/epaper/${today.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[var(--kc-primary)] px-5 font-semibold"><BookOpen className="size-4" aria-hidden />{t(ctx.locale, "readEpaper")}</Link>
          </div>
          {zones.length > 1 && (
            <div className="mt-6">
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold"><MapPin className="size-4" aria-hidden />{L("शहर संस्करण चुनें", "Choose a city edition")}</p>
              <ul className="flex flex-wrap gap-2">
                {zones.map((z) => (
                  <li key={z.id}><Link href={`/epaper/${today.id}${z.id === today.zoneId ? "" : `?zone=${z.id}`}`} className="inline-flex min-h-11 items-center rounded-full border border-white/30 px-4 text-sm hover:bg-white/10">{z.name}{z.kind === "state" ? ` (${L("राज्य", "state")})` : ""}</Link></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Archive: last 10 editions as a calendar-style grid */}
      <section aria-labelledby="arch-h" className="mt-10">
        <h2 id="arch-h" className="mb-4 border-b-2 border-fg/90 pb-2 font-serif text-xl font-bold">{L("पिछले 10 अंक", "Last 10 editions")}</h2>
        <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {archive.map((e) => (
            <li key={e.id}>
              {e.status === "published" ? (
                <Link href={`/epaper/${e.id}`} className="group block">
                  <div className="overflow-hidden rounded border border-line bg-white shadow-sm group-hover:shadow-md">
                    <img src={`/epaper/${e.id}/p/1`} alt="" loading="lazy" width={315} height={470} className="w-full" style={{ aspectRatio: `${paper.widthMm} / ${paper.heightMm}` }} />
                  </div>
                  <p className="mt-2 text-sm font-semibold group-hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]"><time dateTime={e.date}>{d(e.date, ctx.locale)}</time></p>
                  <p className="text-xs text-muted">{e.title} · {e.pageCount} {L("पृष्ठ", "pages")}</p>
                </Link>
              ) : (
                <div>
                  <div className="flex items-center justify-center rounded border border-dashed border-line bg-surface-2 text-center text-xs text-muted" style={{ aspectRatio: `${paper.widthMm} / ${paper.heightMm}` }}>
                    <span className="px-2"><AlertTriangle className="mx-auto mb-1 size-5 text-amber" aria-hidden />{L("यह अंक उपलब्ध नहीं है", "This edition is unavailable")}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold"><time dateTime={e.date}>{d(e.date, ctx.locale)}</time></p>
                </div>
              )}
            </li>
          ))}
        </ol>
      </section>

      {/* Magazines */}
      <section aria-labelledby="mag-h" className="mt-10">
        <h2 id="mag-h" className="mb-4 border-b-2 border-fg/90 pb-2 font-serif text-xl font-bold">{L("पत्रिका", "Magazine")}</h2>
        {mags.length === 0 ? <p className="text-sm text-muted">{L("अभी कोई पत्रिका अंक नहीं।", "No magazine issues yet.")}</p> : (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {mags.map((m) => {
              const pub = pubs.find((p) => p.id === m.publicationId)!;
              return (
                <li key={m.id}>
                  <Link href={`/magazine/${m.id}`} className="group block">
                    <div className="overflow-hidden rounded-md border border-line bg-white shadow-md group-hover:shadow-lg">
                      <img src={`/epaper/${m.id}/p/1`} alt="" loading="lazy" width={210} height={297} className="w-full" style={{ aspectRatio: `${pub.widthMm} / ${pub.heightMm}` }} />
                    </div>
                    <p className="mt-2 text-sm font-semibold group-hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{m.title}</p>
                    <p className="text-xs text-muted">{pub.name} · {d(m.date, ctx.locale)} · {m.pageCount} {L("पृष्ठ", "pages")}</p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <div className="mt-8"><SavedEditions tenant={tenant.slug} locale={ctx.locale} /></div>
    </Container>
  );
}
