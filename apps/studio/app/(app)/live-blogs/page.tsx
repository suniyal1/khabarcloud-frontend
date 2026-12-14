"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Radio } from "lucide-react";
import { categories as listCategories } from "@khabarcloud/mock-data";
import { Button, Card, Dialog, EmptyState, Field, Input, PageHeader, Select, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { NoAccess } from "@/components/shell";
import { StatusBadge, useRelTime } from "@/components/content/ui";
import { createLiveBlog } from "@/lib/services/content";

export default function LiveBlogsPage() {
  const { db, user, tenant, can } = useCurrent();
  const L = useL();
  const rel = useRelTime();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [cat, setCat] = React.useState("");
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  if (!tenant || !user) return null;
  if (!can("articles.write")) return <NoAccess need="articles.write" />;
  const cats = listCategories(db, tenant.id);
  const blogs = db.articles.filter((a) => a.tenantId === tenant.id && a.kind === "live").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 8) { setErr(L("Headline needs at least 8 characters", "शीर्षक में कम से कम 8 अक्षर")); return; }
    setBusy(true);
    try {
      const id = await createLiveBlog(tenant.id, user.id, title, cat || cats[0]!.id, tenant.language);
      toast(L("Live blog created", "लाइव ब्लॉग बना"), { description: L("Post updates, then publish it.", "अपडेट पोस्ट करें, फिर प्रकाशित करें।") });
      router.push(`/live-blogs/${id}`);
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title={L("Live blogs", "लाइव ब्लॉग")} description={L("Minute-by-minute coverage for elections, matches and weather alerts.", "चुनाव, मैच और मौसम अलर्ट की पल-पल कवरेज।")}
        actions={<Button onClick={() => { setTitle(""); setErr(""); setOpen(true); }}><Plus aria-hidden />{L("New live blog", "नया लाइव ब्लॉग")}</Button>} />
      {blogs.length === 0 ? (
        <EmptyState icon={<Radio />} title={L("No live blogs yet", "अभी कोई लाइव ब्लॉग नहीं")} description={L("Start one when a big story is unfolding.", "बड़ी ख़बर चल रही हो तो शुरू करें।")} />
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {blogs.map((b) => {
            const last = [...b.liveUpdates].sort((x, y) => y.at.localeCompare(x.at))[0];
            return (
              <li key={b.id}>
                <Card className="h-full p-4">
                  <div className="flex items-center gap-2">
                    {b.status === "published" && <span className="flex items-center gap-1 text-xs font-bold text-danger"><span className="kc-live-dot size-2 rounded-full bg-danger" aria-hidden />LIVE</span>}
                    <StatusBadge status={b.status} />
                  </div>
                  <Link href={`/live-blogs/${b.id}`} className="mt-2 block font-semibold hover:text-brand">{b.title}</Link>
                  <p className="mt-1 text-sm text-muted">{L(`${b.liveUpdates.length} updates`, `${b.liveUpdates.length} अपडेट`)}{last ? ` · ${L("last", "अंतिम")} ${rel(last.at)}` : ""}</p>
                  {last && <p className="mt-2 line-clamp-2 text-sm">{last.text}</p>}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
      <Dialog open={open} onOpenChange={setOpen} title={L("New live blog", "नया लाइव ब्लॉग")}
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={create} loading={busy}>{L("Create", "बनाएँ")}</Button></>}>
        <form onSubmit={create} className="space-y-4" noValidate>
          <Field label={L("Headline", "शीर्षक")} htmlFor="lb-title" required error={err}>
            <Input id="lb-title" value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={!!err} placeholder={L("e.g. Indore municipal election results LIVE", "जैसे इंदौर नगर निगम चुनाव परिणाम LIVE")} />
          </Field>
          <Field label={L("Section", "सेक्शन")} htmlFor="lb-cat">
            <Select id="lb-cat" value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          </Field>
        </form>
      </Dialog>
    </>
  );
}
