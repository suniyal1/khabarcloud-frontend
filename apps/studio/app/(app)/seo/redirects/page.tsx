"use client";

import * as React from "react";
import { Download, Pencil, Plus, Trash2 } from "lucide-react";
import { csv, type Redirect } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardHeader, Dialog, EmptyState, Field, Input, Select, Table, Td, Th, toast } from "@khabarcloud/ui";
import { useSeo } from "@/components/business/seo/use-seo";
import { useL, num, downloadText } from "@/lib/i18n";
import { seoService } from "@/lib/services/seo";

type Form = Pick<Redirect, "from" | "to" | "code">;

export default function SeoRedirectsPage() {
  const L = useL();
  const { db, tenant } = useSeo();
  const [edit, setEdit] = React.useState<{ id: string | null; f: Form } | null>(null);
  const [del, setDel] = React.useState<Redirect | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [q, setQ] = React.useState("");
  if (!tenant) return null;
  const list = db.redirects.filter((r) => r.tenantId === tenant.id && (!q || `${r.from} ${r.to}`.toLowerCase().includes(q.toLowerCase())));
  const f = edit?.f;
  const errs = f ? {
    from: !/^\/\S*$/.test(f.from) ? L("Start with / (a path on your site)", "/ से शुरू करें") : undefined,
    to: !/^(\/\S*|https?:\/\/\S+)$/.test(f.to) ? L("A path (/…) or a full https:// URL", "पाथ (/…) या पूरा https:// URL") : f.to === f.from ? L("Cannot redirect to itself", "ख़ुद पर रीडायरेक्ट नहीं") : undefined,
  } : {};
  const submit = async () => {
    if (!edit || errs.from || errs.to) return;
    setBusy(true);
    try {
      if (edit.id) await seoService.updateRedirect(edit.id, edit.f); else await seoService.addRedirect(tenant.id, edit.f);
      toast(edit.id ? L("Redirect updated", "रीडायरेक्ट अपडेट") : L("Redirect added", "रीडायरेक्ट जोड़ा"));
      setEdit(null);
    } catch (e) { toast(e instanceof Error ? e.message : "Failed", { tone: "error" }); } finally { setBusy(false); }
  };
  return (
    <Card>
      <CardHeader title={L("Redirects", "रीडायरेक्ट")} description={L("Keep old WordPress links working. 301 = permanent (passes ranking), 302 = temporary.", "पुराने लिंक चालू रखें। 301 = स्थायी, 302 = अस्थायी।")}
        action={<div className="flex flex-wrap gap-2">
          <Input aria-label={L("Search redirects", "रीडायरेक्ट खोजें")} placeholder={L("Search…", "खोजें…")} value={q} onChange={(e) => setQ(e.target.value)} className="w-48" />
          <Button variant="outline" disabled={!list.length} onClick={() => downloadText(`${tenant.slug}-redirects.csv`, csv(list.map(({ from, to, code, hits }) => ({ from, to, code, hits }))))}><Download aria-hidden />CSV</Button>
          <Button onClick={() => setEdit({ id: null, f: { from: "/", to: "/", code: 301 } })}><Plus aria-hidden />{L("Add redirect", "रीडायरेक्ट जोड़ें")}</Button>
        </div>} />
      {list.length === 0 ? <div className="p-5"><EmptyState title={L("No redirects", "कोई रीडायरेक्ट नहीं")} description={L("Add one when you move or rename a page.", "पेज बदलने पर जोड़ें।")} /></div> : (
        <Table caption={L("Redirects", "रीडायरेक्ट")}>
          <thead><tr><Th>{L("From", "से")}</Th><Th>{L("To", "तक")}</Th><Th>{L("Type", "प्रकार")}</Th><Th className="text-right">{L("Hits", "हिट")}</Th><Th><span className="sr-only">{L("Actions", "कार्रवाई")}</span></Th></tr></thead>
          <tbody>{list.map((r) => (
            <tr key={r.id}>
              <Td className="font-mono text-xs break-all">{r.from}</Td><Td className="font-mono text-xs break-all">{r.to}</Td>
              <Td><Badge tone={r.code === 301 ? "success" : "info"}>{r.code}</Badge></Td><Td className="text-right tabular-nums">{num(r.hits)}</Td>
              <Td className="whitespace-nowrap text-right">
                <Button size="icon" variant="ghost" aria-label={L(`Edit ${r.from}`, `${r.from} संपादित करें`)} onClick={() => setEdit({ id: r.id, f: { from: r.from, to: r.to, code: r.code } })}><Pencil /></Button>
                <Button size="icon" variant="ghost" aria-label={L(`Delete ${r.from}`, `${r.from} हटाएँ`)} onClick={() => setDel(r)}><Trash2 /></Button>
              </Td>
            </tr>
          ))}</tbody>
        </Table>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.id ? L("Edit redirect", "रीडायरेक्ट संपादित करें") : L("Add redirect", "रीडायरेक्ट जोड़ें")}
        footer={<><Button variant="outline" onClick={() => setEdit(null)}>{L("Cancel", "रद्द करें")}</Button><Button loading={busy} disabled={!!(errs.from || errs.to)} onClick={submit}>{L("Save", "सहेजें")}</Button></>}>
        {edit && f && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <Field label={L("From path", "पुराना पाथ")} htmlFor="rf" error={errs.from}><Input id="rf" value={f.from} aria-invalid={!!errs.from} onChange={(e) => setEdit({ ...edit, f: { ...f, from: e.target.value.trim() } })} /></Field>
            <Field label={L("To path or URL", "नया पाथ या URL")} htmlFor="rt" error={errs.to}><Input id="rt" value={f.to} aria-invalid={!!errs.to} onChange={(e) => setEdit({ ...edit, f: { ...f, to: e.target.value.trim() } })} /></Field>
            <Field label={L("Type", "प्रकार")} htmlFor="rc"><Select id="rc" value={f.code} onChange={(e) => setEdit({ ...edit, f: { ...f, code: Number(e.target.value) as 301 | 302 } })}><option value={301}>301 — {L("Permanent", "स्थायी")}</option><option value={302}>302 — {L("Temporary", "अस्थायी")}</option></Select></Field>
          </form>
        )}
      </Dialog>
      <Dialog open={!!del} onOpenChange={(o) => !o && setDel(null)} title={L("Delete redirect?", "रीडायरेक्ट हटाएँ?")} description={del ? `${del.from} → ${del.to}` : undefined}
        footer={<><Button variant="outline" onClick={() => setDel(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => { if (del) { await seoService.deleteRedirect(del.id); toast(L("Redirect deleted", "रीडायरेक्ट हटाया")); setDel(null); } }}>{L("Delete", "हटाएँ")}</Button></>}>
        <p className="text-sm text-muted">{L("Old links to this path will return 404.", "इस पाथ के पुराने लिंक 404 देंगे।")}</p>
      </Dialog>
    </Card>
  );
}
