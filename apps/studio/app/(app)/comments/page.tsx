"use client";

import * as React from "react";
import Link from "next/link";
import { Check, X, ShieldAlert, Search, Trash2, MessageSquare } from "lucide-react";
import type { Comment } from "@khabarcloud/mock-data";
import { Avatar, Button, Card, Dialog, EmptyState, Input, PageHeader, Tabs, TabsList, TabsTrigger, cn, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { NoAccess } from "@/components/shell";
import { useRelTime } from "@/components/content/ui";
import { deleteComments, setCommentStatus } from "@/lib/services/content";

const TABS: { key: Comment["status"]; en: string; hi: string }[] = [
  { key: "pending", en: "Pending", hi: "लंबित" },
  { key: "approved", en: "Approved", hi: "स्वीकृत" },
  { key: "spam", en: "Spam", hi: "स्पैम" },
  { key: "rejected", en: "Rejected", hi: "अस्वीकृत" },
];

export default function CommentsPage() {
  const { db, tenant, can } = useCurrent();
  const L = useL();
  const rel = useRelTime();
  const [tab, setTab] = React.useState<Comment["status"]>("pending");
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  React.useEffect(() => setSel([]), [tab, q]);
  if (!tenant) return null;
  if (!can("comments.moderate")) return <NoAccess need="comments.moderate" />;

  const all = db.comments.filter((c) => c.tenantId === tenant.id).sort((a, b) => b.at.localeCompare(a.at));
  const list = all.filter((c) => c.status === tab && (!q || `${c.name} ${c.text}`.toLowerCase().includes(q.toLowerCase())));
  const title = (id: string) => db.articles.find((a) => a.id === id)?.title ?? L("Deleted story", "हटाई गई ख़बर");
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const apply = async (ids: string[], status: Comment["status"]) => {
    setBusy(true);
    try {
      await setCommentStatus(ids, status);
      const label = TABS.find((t) => t.key === status)!;
      toast(L(`${ids.length} moved to ${label.en}`, `${ids.length} ${label.hi} में गईं`));
      setSel([]);
    } catch { toast(L("Could not update comments", "टिप्पणियाँ अपडेट नहीं हुईं"), { tone: "error" }); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await deleteComments(sel); toast(L(`${sel.length} deleted`, `${sel.length} हटाई गईं`)); setSel([]); setConfirmDelete(false); }
    finally { setBusy(false); }
  };

  const actionsFor = (ids: string[], size: "sm" | "md" = "sm") => (
    <>
      {tab !== "approved" && <Button size={size} variant="outline" disabled={busy} onClick={() => apply(ids, "approved")}><Check aria-hidden />{L("Approve", "स्वीकृत")}</Button>}
      {tab !== "rejected" && <Button size={size} variant="outline" disabled={busy} onClick={() => apply(ids, "rejected")}><X aria-hidden />{L("Reject", "अस्वीकार")}</Button>}
      {tab !== "spam" && <Button size={size} variant="ghost" disabled={busy} onClick={() => apply(ids, "spam")}><ShieldAlert aria-hidden />{L("Spam", "स्पैम")}</Button>}
    </>
  );

  return (
    <>
      <PageHeader title={L("Comments", "टिप्पणियाँ")} description={L("Approve reader comments before they appear on your site.", "पाठकों की टिप्पणियाँ साइट पर दिखने से पहले स्वीकृत करें।")} />
      <Tabs value={tab} onValueChange={(v) => setTab(v as Comment["status"])}>
        <TabsList>
          {TABS.map((t) => <TabsTrigger key={t.key} value={t.key}>{L(t.en, t.hi)} <span className="ml-1 tabular-nums text-muted">({all.filter((c) => c.status === t.key).length})</span></TabsTrigger>)}
        </TabsList>
      </Tabs>
      <div className="my-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" placeholder={L("Search name or text", "नाम या टिप्पणी खोजें")} aria-label={L("Search comments", "टिप्पणियाँ खोजें")} />
        </div>
        {list.length > 0 && (
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[var(--color-brand)]" checked={list.every((c) => sel.includes(c.id))} onChange={(e) => setSel(e.target.checked ? list.map((c) => c.id) : [])} />
            {L("Select all", "सभी चुनें")}
          </label>
        )}
      </div>
      {sel.length > 0 && (
        <div className="sticky top-16 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-2 shadow-[var(--shadow-card)]" role="region" aria-label={L("Bulk actions", "बल्क कार्रवाई")}>
          <span className="px-2 text-sm font-medium">{L(`${sel.length} selected`, `${sel.length} चुनी गईं`)}</span>
          {actionsFor(sel)}
          <Button size="sm" variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>
        </div>
      )}
      {list.length === 0 ? (
        <EmptyState icon={<MessageSquare />} title={tab === "pending" ? L("No comments waiting", "कोई टिप्पणी लंबित नहीं") : L("Nothing here", "यहाँ कुछ नहीं")} description={tab === "pending" ? L("New reader comments will appear here for approval.", "नई टिप्पणियाँ स्वीकृति के लिए यहाँ दिखेंगी।") : undefined} />
      ) : (
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id}>
              <Card className={cn("flex gap-3 p-4", sel.includes(c.id) && "border-brand")}>
                <input type="checkbox" className="mt-1 size-5 shrink-0 accent-[var(--color-brand)]" checked={sel.includes(c.id)} onChange={() => toggle(c.id)} aria-label={L(`Select comment by ${c.name}`, `${c.name} की टिप्पणी चुनें`)} />
                <Avatar name={c.name} hue={(c.name.length * 47) % 360} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm"><span className="font-semibold">{c.name}</span> <span className="text-muted">· {rel(c.at)}</span></p>
                  <p className="mt-1">{c.text}</p>
                  <p className="mt-1 truncate text-xs text-muted">{L("On", "पर")}: <Link href={`/articles/${c.articleId}`} className="hover:text-brand hover:underline">{title(c.articleId)}</Link></p>
                  <div className="mt-2 flex flex-wrap gap-1">{actionsFor([c.id])}</div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete} size="sm" title={L(`Delete ${sel.length} comments?`, `${sel.length} टिप्पणियाँ हटाएँ?`)} description={L("This cannot be undone. Mark as spam to keep a record.", "यह वापस नहीं होगा। रिकॉर्ड रखने के लिए स्पैम चिह्नित करें।")}
        footer={<><Button variant="outline" onClick={() => setConfirmDelete(false)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" loading={busy} onClick={remove}>{L("Delete", "हटाएँ")}</Button></>} />
    </>
  );
}
