"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Pin, Zap, FileQuestion } from "lucide-react";
import { authorById, categoryById, readingMinutes, sanitizeHtml, tagById } from "@khabarcloud/mock-data";
import { Avatar, Badge, EmptyState, SimulatedNote, buttonVariants } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { NoAccess } from "@/components/shell";
import { StatusBadge } from "@/components/content/ui";
import { mediaSrc } from "@/components/content/media-src";

/** Studio preview that mirrors the public article layout (works for drafts too). */
export default function ArticlePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const { db, tenant, can } = useCurrent();
  const L = useL();
  if (!can("articles.write")) return <NoAccess need="articles.write" />;
  const a = db.articles.find((x) => x.id === id && x.tenantId === tenant?.id);
  if (!a || !tenant) return <EmptyState icon={<FileQuestion />} title={L("Story not found", "ख़बर नहीं मिली")} action={<Link href="/articles" className={buttonVariants({ size: "sm" })}>{L("Back to articles", "ख़बरों पर लौटें")}</Link>} />;
  const cat = categoryById(db, a.categoryId);
  const author = authorById(db, a.authorId);
  const updates = [...a.liveUpdates].sort((x, y) => Number(!!y.pinned) - Number(!!x.pinned) || y.at.localeCompare(x.at));
  const yt = a.videoUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/)?.[1];

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
        <span className="flex items-center gap-2">{L("Preview — readers cannot see this page.", "पूर्वावलोकन — पाठक यह पेज नहीं देख सकते।")} <StatusBadge status={a.status} /></span>
        <Link href={`/articles/${a.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}><ArrowLeft aria-hidden />{L("Back to editor", "एडिटर पर लौटें")}</Link>
      </div>
      <article lang={a.language === "hi-IN" ? "hi" : "en"} className="mx-auto max-w-3xl rounded-xl border border-line bg-surface px-4 py-6 sm:px-8 sm:py-10">
        <p className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          {cat && <span className="font-semibold uppercase tracking-wide" style={{ color: cat.color }}>{cat.name}</span>}
          {a.isBreaking && <Badge tone="brand"><Zap className="size-3" aria-hidden />{L("Breaking", "ब्रेकिंग")}</Badge>}
          {a.kind === "live" && <Badge tone="danger"><span className="kc-live-dot size-2 rounded-full bg-danger" aria-hidden />LIVE</Badge>}
        </p>
        <h1 className="font-serif text-3xl font-bold leading-tight text-balance sm:text-4xl">{a.title}</h1>
        {a.subtitle && <p className="mt-3 text-lg text-muted">{a.subtitle}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3 border-y border-line py-3 text-sm text-muted">
          {author && <span className="flex items-center gap-2 font-medium text-fg"><Avatar name={author.name} hue={author.hue} size={28} />{author.name}</span>}
          <span>{a.publishedAt ? dateFmt(a.publishedAt, true) : a.scheduledAt ? L(`Scheduled ${dateFmt(a.scheduledAt, true)}`, `${dateFmt(a.scheduledAt, true)} निर्धारित`) : L("Not published", "अप्रकाशित")}</span>
          <span className="flex items-center gap-1"><Clock className="size-4" aria-hidden />{L(`${readingMinutes(a.bodyHtml)} min read`, `${readingMinutes(a.bodyHtml)} मिनट`)}</span>
        </div>
        {a.kind === "video" && yt ? (
          <iframe src={`https://www.youtube-nocookie.com/embed/${yt}`} title={a.title} className="mt-6 aspect-video w-full rounded-lg" sandbox="allow-scripts allow-same-origin allow-presentation" loading="lazy" />
        ) : a.imageSeed ? (
          <figure className="mt-6">
            <img src={mediaSrc(a.imageSeed, 1200)} alt={a.imageAlt} width={1200} height={675} className="aspect-video w-full rounded-lg object-cover" />
            {a.imageAlt && <figcaption className="mt-2 text-xs text-muted">{a.imageAlt}</figcaption>}
          </figure>
        ) : null}

        {a.kind === "live" && (
          <section aria-label={L("Live updates", "लाइव अपडेट")} className="mt-6 space-y-3">
            {updates.map((u) => (
              <div key={`${u.at}-${u.text.slice(0, 16)}`} className={`rounded-lg border-l-4 bg-surface-2/60 p-3 ${u.pinned ? "border-amber" : "border-brand"}`}>
                <p className="flex items-center gap-2 text-xs font-semibold text-muted"><time dateTime={u.at}>{dateFmt(u.at, true)}</time>{u.pinned && <><Pin className="size-3" aria-hidden />{L("Pinned", "पिन")}</>}</p>
                <p className="mt-1">{u.text}</p>
              </div>
            ))}
          </section>
        )}

        <div className="kc-prose mt-6" dangerouslySetInnerHTML={{ __html: sanitizeHtml(a.bodyHtml) }} />

        {a.kind === "gallery" && a.gallery.length > 0 && (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {a.gallery.map((g, i) => (
              <figure key={`${g.seed}-${i}`}>
                <img src={mediaSrc(g.seed, 640)} alt={g.caption} width={640} height={360} loading="lazy" className="aspect-video w-full rounded-lg object-cover" />
                <figcaption className="mt-1 text-xs text-muted">{g.caption}</figcaption>
              </figure>
            ))}
          </div>
        )}

        {a.tagIds.length > 0 && (
          <ul className="mt-8 flex flex-wrap gap-2" aria-label={L("Tags", "टैग")}>
            {a.tagIds.map((t) => <li key={t}><Badge>#{tagById(db, t)?.name ?? t}</Badge></li>)}
          </ul>
        )}
      </article>
      <div className="mx-auto mt-4 max-w-3xl"><SimulatedNote>{L("Rendered from your local draft. The public site uses the same typography.", "आपके लोकल ड्राफ़्ट से बना। सार्वजनिक साइट यही टाइपोग्राफ़ी इस्तेमाल करती है।")}</SimulatedNote></div>
    </>
  );
}
