/// <reference path="../../../../../packages/flipbook/src/page-flip.d.ts" />
// ^ packages/flipbook's ambient "page-flip" typings are not otherwise part of this app's compilation.
"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, ExternalLink, PenSquare, Play, Scissors, Volume2, VolumeX, ZoomIn, ZoomOut } from "lucide-react";
import { Flipbook, usePaperSound, type FlipbookHandle } from "@khabarcloud/flipbook";
import { Badge, Button, Dialog, EmptyState, Select, SimulatedNote, buttonVariants, cn, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { editionSize, hasSavedDoc, loadDoc, type EditionX } from "@/lib/services/epaper";
import { hotspots, pageUri } from "./render";
import { ClipDialog, type ClipSpot } from "./clip";

interface Story { articleId: string; headline: string; excerpt: string; videoUrl: string; pageNo: number }

export default function EditionPreview({ editionId }: { editionId: string }) {
  const L = useL();
  const router = useRouter();
  const { db, tenant, can } = useCurrent();
  const edition = db.editions.find((e) => e.id === editionId && e.tenantId === tenant?.id) as EditionX | undefined;
  const book = React.useRef<FlipbookHandle>(null);
  const [sound, setSound] = usePaperSound();
  const [zoom, setZoom] = React.useState(1);
  const [current, setCurrent] = React.useState(0);
  const [story, setStory] = React.useState<Story | null>(null);
  const [clip, setClip] = React.useState(false);

  const doc = React.useMemo(() => (edition ? loadDoc(db, edition) : null), [db, edition]);
  const pages = React.useMemo(() => doc?.design.pages.map((p) => {
    const hs = hotspots({ ...p, objects: p.objects.filter((o) => !doc.hidden.includes(o.id)) });
    return { src: pageUri(p, doc.hidden), label: `${L("Page", "पेज")} ${p.pageNo}`, hotspots: hs.map((h, i) => ({ id: `${p.pageNo}:${i}`, label: h.headline, x: h.x, y: h.y, w: h.w, h: h.h })) };
  }) ?? [], [doc, L]);

  if (!tenant) return null;
  if (!edition || !doc) return <EmptyState title={L("Edition not found", "संस्करण नहीं मिला")} action={<Link href="/epaper" className={buttonVariants({ variant: "outline" })}>{L("Back to editions", "संस्करणों पर वापस")}</Link>} />;

  const size = editionSize(db, edition);
  const magazine = size.kind === "magazine";
  const sections = db.sections.filter((s) => s.publicationId === edition.publicationId).sort((a, b) => a.sortOrder - b.sortOrder);
  const pagesBySection = sections.map((s) => ({ s, first: doc.design.pages.findIndex((p) => p.sectionId === s.id) })).filter((x) => x.first >= 0);
  const zones = db.zones.filter((z) => z.publicationId === edition.publicationId);
  const sameDay = db.editions.filter((e) => e.tenantId === tenant.id && e.publicationId === edition.publicationId && e.date === edition.date);

  const site = "http://localhost:4100";
  /** Public URL of a published story, or null (drafts have no public page yet). */
  const storyUrl = (articleId: string) => {
    const a = db.articles.find((x) => x.id === articleId && x.tenantId === tenant.id && x.status === "published");
    const c = a && db.categories.find((x) => x.id === a.categoryId);
    return a && c ? `${site}/${c.slug}/${a.slug}?tenant=${tenant.slug}` : null;
  };
  const clipPage = doc.design.pages[current];
  const clipSpots: ClipSpot[] = clipPage ? hotspots({ ...clipPage, objects: clipPage.objects.filter((o) => !doc.hidden.includes(o.id)) }).map((h) => ({ ...h, url: storyUrl(h.articleId) })) : [];

  const onHotspot = (id: string) => {
    const [pageNo, idx] = id.split(":").map(Number);
    const page = doc.design.pages.find((p) => p.pageNo === pageNo);
    const o = page?.objects.filter((x) => x.type === "story" && !doc.hidden.includes(x.id))[idx!];
    if (o?.type === "story") setStory({ articleId: o.articleId, headline: o.headline, excerpt: o.excerpt, videoUrl: o.videoUrl, pageNo: pageNo! });
  };
  const share = (s: Story) => {
    const url = `https://${tenant.slug}.khabarcloud.site/epaper/${edition.date}/${s.pageNo}`;
    const t = encodeURIComponent(`${s.headline} ${url}`);
    return [["WhatsApp", `https://wa.me/?text=${t}`], ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`], ["X", `https://x.com/intent/post?text=${t}`]] as const;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/epaper" className={buttonVariants({ variant: "ghost", size: "iconSm" })} aria-label={L("Back to editions", "संस्करणों पर वापस")}><ArrowLeft /></Link>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold">{edition.title}</h1>
          <p className="text-xs text-muted">{dateFmt(`${edition.date}T06:00:00+05:30`)} · {doc.design.pages.length} {L("pages", "पेज")} · {magazine ? L("Magazine (hard cover)", "पत्रिका (हार्ड कवर)") : L("Newspaper", "अख़बार")}</p>
        </div>
        <Badge tone={edition.status === "published" ? "success" : "neutral"}>{edition.status}</Badge>
        {!hasSavedDoc(edition.id) && <Badge tone="info">{L("Template pages (not edited yet)", "टेम्पलेट पेज (अभी संपादित नहीं)")}</Badge>}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          {zones.length > 0 && <>
          <label className="sr-only" htmlFor="pv-zone">{L("City edition", "शहर संस्करण")}</label>
          <Select id="pv-zone" value={edition.zoneId} onChange={(e) => {
            const target = sameDay.find((x) => x.zoneId === e.target.value);
            if (target) router.push(`/epaper/${target.id}/preview`);
            else toast(L("No edition for this city on this date yet", "इस तारीख़ इस शहर का संस्करण अभी नहीं"), { tone: "info", description: L("Create one from the editions list; it will reuse the shared pages.", "संस्करण सूची से बनाएँ; साझा पेज दोबारा इस्तेमाल होंगे।") });
          }} className="h-9 w-auto text-sm">
            {zones.map((z) => <option key={z.id} value={z.id}>{z.name}{sameDay.some((x) => x.zoneId === z.id) ? "" : ` (${L("none", "नहीं")})`}</option>)}
          </Select>
          </>}
          <Button variant="outline" size="iconSm" onClick={() => setSound(!sound)} aria-pressed={sound} aria-label={sound ? L("Mute page sound", "पेज ध्वनि बंद") : L("Turn on page sound", "पेज ध्वनि चालू")}>{sound ? <Volume2 /> : <VolumeX />}</Button>
          <Button variant="outline" size="iconSm" disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.25))} aria-label={L("Zoom out", "ज़ूम आउट")}><ZoomOut /></Button>
          <span className="w-12 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button variant="outline" size="iconSm" disabled={zoom >= 2} onClick={() => setZoom((z) => Math.min(2, z + 0.25))} aria-label={L("Zoom in", "ज़ूम इन")}><ZoomIn /></Button>
          <Button variant="outline" size="sm" onClick={() => setClip(true)} disabled={!clipPage}><Scissors />{L("Clip & share", "क्लिप व शेयर")}</Button>
          <Button variant="outline" size="sm" onClick={() => toast(L("PDF download simulated", "PDF डाउनलोड सिम्युलेटेड"), { tone: "info", description: L("The render worker's edition.pdf would download here.", "रेंडर वर्कर की edition.pdf यहाँ डाउनलोड होती।") })}><Download />PDF</Button>
          {can("epaper.design") && <Link href={`/epaper/${edition.id}/edit`} className={buttonVariants({ size: "sm" })}><PenSquare />{L("Edit", "संपादित")}</Link>}
        </div>
      </div>

      {pagesBySection.length > 0 && (
        <nav aria-label={L("Sections", "सेक्शन")} className="kc-scrollbar-none flex gap-1.5 overflow-x-auto">
          {pagesBySection.map(({ s, first }) => (
            <button key={s.id} type="button" onClick={() => book.current?.go(first)} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-sm hover:bg-surface-2">
              <span className="size-2.5 rounded-full" style={{ background: s.color }} aria-hidden />{s.name}
            </button>
          ))}
        </nav>
      )}

      <div className="overflow-auto rounded-xl bg-slate-200 p-4 dark:bg-slate-800">
        <div className="mx-auto" style={{ maxWidth: magazine ? 900 : 1100 }}>
          <Flipbook ref={book} pages={pages} ratio={size.widthMm / size.heightMm} hardCover={magazine} sound={sound} zoom={zoom} onFlip={setCurrent} onHotspot={onHotspot} />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Button variant="outline" size="iconSm" onClick={() => book.current?.prev()} aria-label={L("Previous page", "पिछला पेज")}><ChevronLeft /></Button>
        <ol className="kc-scrollbar-none flex flex-1 gap-2 overflow-x-auto py-1" aria-label={L("Page thumbnails", "पेज थंबनेल")}>
          {pages.map((pg, i) => (
            <li key={i} className="shrink-0">
              <button type="button" onClick={() => book.current?.go(i)} aria-current={i === current ? "page" : undefined} aria-label={pg.label}
                className={cn("block w-16 overflow-hidden rounded border-2 bg-white", i === current ? "border-brand" : "border-transparent hover:border-line")}>
                <img src={pg.src} alt="" width={64} height={Math.round(64 / (size.widthMm / size.heightMm))} loading="lazy" className="h-auto w-full" />
              </button>
            </li>
          ))}
        </ol>
        <Button variant="outline" size="iconSm" onClick={() => book.current?.next()} aria-label={L("Next page", "अगला पेज")}><ChevronRight /></Button>
      </div>
      <p className="text-xs text-muted">{L("Tap a story on the page to open its story card. Swipe or drag a page corner to turn pages.", "स्टोरी कार्ड के लिए पेज पर ख़बर पर टैप करें। पेज पलटने के लिए स्वाइप करें या कोना खींचें।")}</p>

      {clip && clipPage && <ClipDialog pageNo={clipPage.pageNo} src={pages[current]!.src} spots={clipSpots} editionUrl={`${site}/epaper?tenant=${tenant.slug}`} title={edition.title} onClose={() => setClip(false)} />}
      <Dialog open={!!story} onOpenChange={(o) => !o && setStory(null)} title={story?.headline ?? ""} description={story ? `${L("Page", "पेज")} ${story.pageNo}` : undefined}>
        {story && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed">{story.excerpt}</p>
            {story.videoUrl && <a href={story.videoUrl} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "sm" })}><Play />{L("Watch video", "वीडियो देखें")}</a>}
            <div className="flex flex-wrap gap-2">
              {share(story).map(([n, href]) => <a key={n} href={href} target="_blank" rel="noreferrer noopener" className={buttonVariants({ variant: "outline", size: "sm" })}>{n}<ExternalLink /></a>)}
            </div>
            <SimulatedNote>{L("On the live site this opens the full online article.", "लाइव साइट पर यह पूरी ऑनलाइन ख़बर खोलता है।")}</SimulatedNote>
          </div>
        )}
      </Dialog>
    </div>
  );
}
