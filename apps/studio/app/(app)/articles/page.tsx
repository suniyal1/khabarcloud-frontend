"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Plus, Search, Zap, ChevronLeft, ChevronRight, Send, CheckCheck, Archive, Trash2, Download } from "lucide-react";
import { articleStatus, articleKind, articles as listArticles, categories as listCategories, csv, type ArticleStatus, type Article } from "@khabarcloud/mock-data";
import { Badge, Button, Card, Checkbox, Dialog, EmptyState, Input, PageHeader, Select, Skeleton, Table, Td, Th, buttonVariants, cn, toast } from "@khabarcloud/ui";
import { useCurrent, useHydrated } from "@/lib/session";
import { useL, compact, downloadText } from "@/lib/i18n";
import { NoAccess } from "@/components/shell";
import { StatusBadge, kindMeta, statusMeta, useRelTime } from "@/components/content/ui";
import { mediaSrc } from "@/components/content/media-src";
import { deleteArticles, transition, type WorkflowAction } from "@/lib/services/content";

const PAGE = 15;

function ArticlesList() {
  const { db, user, tenant, can } = useCurrent();
  const L = useL();
  const rel = useRelTime();
  const params = useSearchParams();
  const initial = params.get("status");
  const [status, setStatus] = React.useState<ArticleStatus | "all">(initial && (articleStatus.options as string[]).includes(initial) ? (initial as ArticleStatus) : "all");
  const [q, setQ] = React.useState("");
  const [cat, setCat] = React.useState("");
  const [author, setAuthor] = React.useState("");
  const [kind, setKind] = React.useState<Article["kind"] | "">("");
  const [mineOnly, setMineOnly] = React.useState(!can("articles.publish"));
  const [page, setPage] = React.useState(1);
  const [sel, setSel] = React.useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { setPage(1); setSel([]); }, [status, q, cat, author, kind, mineOnly]);
  if (!tenant || !user) return null;
  if (!can("articles.write")) return <NoAccess need="articles.write" />;

  const myAuthorIds = db.authors.filter((a) => a.tenantId === tenant.id && a.userId === user.id).map((a) => a.id);
  const base = listArticles(db, tenant.id, { status: "all", q, categoryId: cat || undefined, authorId: author || undefined, kind: kind || undefined })
    .filter((a) => !mineOnly || myAuthorIds.includes(a.authorId));
  const counts = Object.fromEntries(articleStatus.options.map((s) => [s, base.filter((a) => a.status === s).length])) as Record<ArticleStatus, number>;
  const list = status === "all" ? base : base.filter((a) => a.status === status);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const shown = list.slice((page - 1) * PAGE, page * PAGE);
  const cats = listCategories(db, tenant.id);
  const authors = db.authors.filter((a) => a.tenantId === tenant.id);
  const catName = (id: string) => cats.find((c) => c.id === id)?.name ?? "—";
  const authorName = (id: string) => authors.find((a) => a.id === id)?.name ?? "—";
  const allOnPage = shown.length > 0 && shown.every((a) => sel.includes(a.id));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const selected = list.filter((a) => sel.includes(a.id));

  const bulk = async (action: WorkflowAction) => {
    // Only apply to stories where the action is valid for their current status.
    const valid: Partial<Record<WorkflowAction, ArticleStatus[]>> = { submit: ["draft"], publish: ["draft", "review", "approved", "scheduled"], archive: ["published"] };
    const ids = selected.filter((a) => valid[action]?.includes(a.status)).map((a) => a.id);
    if (!ids.length) { toast(L("None of the selected stories can do that", "चुनी गई ख़बरों पर यह लागू नहीं"), { tone: "error" }); return; }
    setBusy(true);
    try {
      const n = await transition(ids, action, user.id);
      toast(L(`${n} ${n === 1 ? "story" : "stories"} updated`, `${n} ख़बरें अपडेट हुईं`), { description: ids.length < sel.length ? L(`${sel.length - ids.length} skipped because of their status`, `${sel.length - ids.length} स्थिति के कारण छोड़ी गईं`) : undefined });
      setSel([]);
    } catch { toast(L("Bulk action failed", "बल्क कार्रवाई विफल"), { tone: "error" }); } finally { setBusy(false); }
  };
  const doDelete = async () => {
    setBusy(true);
    try { const n = await deleteArticles(sel, user.id); toast(L(`${n} deleted`, `${n} हटाई गईं`)); setSel([]); setConfirmDelete(false); }
    catch { toast(L("Delete failed", "हटाना विफल"), { tone: "error" }); } finally { setBusy(false); }
  };
  const exportCsv = () => downloadText(`${tenant.slug}-articles.csv`, csv(list.map((a) => ({ id: a.id, title: a.title, status: a.status, kind: a.kind, section: catName(a.categoryId), author: authorName(a.authorId), views: a.views, updated: a.updatedAt }))));

  return (
    <>
      <PageHeader title={L("Articles", "ख़बरें")} description={L("Write, review, schedule and publish stories.", "ख़बरें लिखें, समीक्षा करें, शेड्यूल और प्रकाशित करें।")}
        actions={<>
          <Button variant="outline" onClick={exportCsv} disabled={!list.length}><Download aria-hidden />{L("Export CSV", "CSV निर्यात")}</Button>
          <Link href="/articles/new" className={buttonVariants()}><Plus aria-hidden />{L("New article", "नई ख़बर")}</Link>
        </>} />

      <div role="tablist" aria-label={L("Filter by status", "स्थिति से छाँटें")} className="kc-scrollbar-none -mx-1 mb-4 flex gap-1 overflow-x-auto px-1">
        {(["all", ...articleStatus.options] as const).map((s) => (
          <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)}
            className={cn("flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-medium", status === s ? "border-navy bg-navy text-white dark:border-slate-500 dark:bg-slate-600" : "border-line bg-surface text-muted hover:text-fg")}>
            {s === "all" ? L("All", "सभी") : L(statusMeta[s].en, statusMeta[s].hi)}
            <span className="tabular-nums">{s === "all" ? base.length : counts[s]}</span>
          </button>
        ))}
      </div>

      <Card className="mb-4 grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" placeholder={L("Search headlines", "शीर्षक खोजें")} aria-label={L("Search headlines", "शीर्षक खोजें")} />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)} aria-label={L("Section", "सेक्शन")}>
          <option value="">{L("All sections", "सभी सेक्शन")}</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select value={author} onChange={(e) => setAuthor(e.target.value)} aria-label={L("Author", "लेखक")}>
          <option value="">{L("All authors", "सभी लेखक")}</option>
          {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
        <Select value={kind} onChange={(e) => setKind(e.target.value as Article["kind"] | "")} aria-label={L("Type", "प्रकार")}>
          <option value="">{L("All types", "सभी प्रकार")}</option>
          {articleKind.options.map((k) => <option key={k} value={k}>{L(kindMeta[k].en, kindMeta[k].hi)}</option>)}
        </Select>
        <div className="flex items-center"><Checkbox id="mine" checked={mineOnly} onChange={setMineOnly} label={L("Only mine", "केवल मेरी")} /></div>
      </Card>

      {sel.length > 0 && (
        <div className="sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-2 shadow-[var(--shadow-card)]" role="region" aria-label={L("Bulk actions", "बल्क कार्रवाई")}>
          <span className="px-2 text-sm font-medium">{L(`${sel.length} selected`, `${sel.length} चुनी गईं`)}</span>
          <Button size="sm" variant="outline" onClick={() => bulk("submit")} disabled={busy}><Send aria-hidden />{L("Submit for review", "समीक्षा हेतु भेजें")}</Button>
          {can("articles.publish") && <Button size="sm" variant="outline" onClick={() => bulk("publish")} disabled={busy}><CheckCheck aria-hidden />{L("Publish", "प्रकाशित करें")}</Button>}
          {can("articles.publish") && <Button size="sm" variant="outline" onClick={() => bulk("archive")} disabled={busy}><Archive aria-hidden />{L("Archive", "संग्रहित करें")}</Button>}
          {can("articles.delete") && <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)} disabled={busy}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>}
          <Button size="sm" variant="ghost" onClick={() => setSel([])}>{L("Clear", "हटाएँ चयन")}</Button>
        </div>
      )}

      {shown.length === 0 ? (
        <EmptyState title={L("No stories match", "कोई ख़बर नहीं मिली")} description={L("Change the filters or write a new story.", "फ़िल्टर बदलें या नई ख़बर लिखें।")}
          action={<Link href="/articles/new" className={buttonVariants({ size: "sm" })}><Plus aria-hidden />{L("New article", "नई ख़बर")}</Link>} />
      ) : (
        <>
          {/* Desktop table */}
          <Card className="hidden md:block">
            <Table caption={L("Articles", "ख़बरें")}>
              <thead><tr>
                <Th className="w-10"><input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={allOnPage} onChange={(e) => setSel(e.target.checked ? [...new Set([...sel, ...shown.map((a) => a.id)])] : sel.filter((id) => !shown.some((a) => a.id === id)))} aria-label={L("Select all on this page", "इस पेज पर सभी चुनें")} /></Th>
                <Th>{L("Headline", "शीर्षक")}</Th><Th>{L("Status", "स्थिति")}</Th><Th>{L("Section", "सेक्शन")}</Th><Th>{L("Author", "लेखक")}</Th><Th className="text-right">{L("Views", "व्यू")}</Th><Th>{L("Updated", "अपडेट")}</Th>
              </tr></thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.id} className={cn("hover:bg-surface-2/50", sel.includes(a.id) && "bg-brand-50/40 dark:bg-rose-950/20")}>
                    <Td><input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} aria-label={L(`Select ${a.title}`, `${a.title} चुनें`)} /></Td>
                    <Td className="max-w-md">
                      <div className="flex items-center gap-3">
                        <img src={mediaSrc(a.imageSeed, 160)} alt="" width={64} height={36} loading="lazy" className="h-9 w-16 shrink-0 rounded object-cover" />
                        <div className="min-w-0">
                          <Link href={`/articles/${a.id}`} className="line-clamp-2 font-medium hover:text-brand">{a.title}</Link>
                          <span className="mt-0.5 flex flex-wrap gap-1">
                            {a.kind !== "story" && <Badge>{L(kindMeta[a.kind].en, kindMeta[a.kind].hi)}</Badge>}
                            {a.isBreaking && <Badge tone="brand"><Zap className="size-3" aria-hidden />{L("Breaking", "ब्रेकिंग")}</Badge>}
                          </span>
                        </div>
                      </div>
                    </Td>
                    <Td><StatusBadge status={a.status} />{a.status === "scheduled" && a.scheduledAt && <span className="block text-xs text-muted">{rel(a.scheduledAt)}</span>}</Td>
                    <Td className="text-muted">{catName(a.categoryId)}</Td>
                    <Td className="text-muted">{authorName(a.authorId)}</Td>
                    <Td className="text-right tabular-nums">{a.views ? compact(a.views) : "—"}</Td>
                    <Td className="whitespace-nowrap text-muted">{rel(a.updatedAt)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {shown.map((a) => (
              <li key={a.id}>
                <Card className={cn("flex gap-3 p-3", sel.includes(a.id) && "border-brand")}>
                  <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--color-brand)]" checked={sel.includes(a.id)} onChange={() => toggle(a.id)} aria-label={L(`Select ${a.title}`, `${a.title} चुनें`)} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/articles/${a.id}`} className="line-clamp-3 font-medium">{a.title}</Link>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      <StatusBadge status={a.status} />
                      {a.isBreaking && <Badge tone="brand">{L("Breaking", "ब्रेकिंग")}</Badge>}
                      <span>{catName(a.categoryId)}</span>·<span>{authorName(a.authorId)}</span>·<span>{rel(a.updatedAt)}</span>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          <nav aria-label={L("Pagination", "पृष्ठ")} className="mt-4 flex items-center justify-between gap-2 text-sm">
            <span className="text-muted">{L(`${(page - 1) * PAGE + 1}–${Math.min(page * PAGE, list.length)} of ${list.length}`, `${list.length} में से ${(page - 1) * PAGE + 1}–${Math.min(page * PAGE, list.length)}`)}</span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" onClick={() => setPage((p) => p - 1)} disabled={page <= 1} aria-label={L("Previous page", "पिछला पेज")}><ChevronLeft /></Button>
              <span className="px-2 tabular-nums" aria-current="page">{page} / {pages}</span>
              <Button variant="outline" size="icon" onClick={() => setPage((p) => p + 1)} disabled={page >= pages} aria-label={L("Next page", "अगला पेज")}><ChevronRight /></Button>
            </div>
          </nav>
        </>
      )}

      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete} title={L(`Delete ${sel.length} stories?`, `${sel.length} ख़बरें हटाएँ?`)} size="sm"
        description={L("Their comments are deleted too. This cannot be undone. Archive instead to keep them off the site.", "इनकी टिप्पणियाँ भी हट जाएँगी। यह वापस नहीं होगा। साइट से हटाने के लिए संग्रहित करें।")}
        footer={<><Button variant="outline" onClick={() => setConfirmDelete(false)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={doDelete} loading={busy}>{L("Delete permanently", "स्थायी रूप से हटाएँ")}</Button></>} />
    </>
  );
}

export default function ArticlesPage() {
  const hydrated = useHydrated();
  const fallback = <div className="space-y-3" aria-busy><Skeleton className="h-10 w-48" /><Skeleton className="h-12" /><Skeleton className="h-64" /></div>;
  return hydrated ? <React.Suspense fallback={fallback}><ArticlesList /></React.Suspense> : fallback;
}
