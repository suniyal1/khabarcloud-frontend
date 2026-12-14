"use client";

import * as React from "react";
import { Plus, Pencil, Trash2, Search } from "lucide-react";
import { z } from "zod";
import { useQuery } from "@khabarcloud/api-client";
import type { Advertiser } from "@khabarcloud/mock-data";
import { Button, Card, Dialog, EmptyState, Field, Input, Table, Td, Th, toast } from "@khabarcloud/ui";
import { saveAdvertiser, deleteAdvertiser, type AdvertiserInput } from "@/lib/services/ads";
import { useCurrent } from "@/lib/session";
import { useL, inr } from "@/lib/i18n";

const schema = z.object({
  name: z.string().trim().min(2, "Enter the advertiser's name"),
  contact: z.string().trim().min(2, "Enter a contact person"),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
  city: z.string().trim().min(2, "Enter a city"),
  category: z.string().trim().min(2, "Enter a category"),
});

export default function AdvertisersPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const [q, setQ] = React.useState("");
  const [editing, setEditing] = React.useState<Advertiser | "new" | null>(null);
  const [deleting, setDeleting] = React.useState<Advertiser | null>(null);
  const rows = useQuery((db) => db.advertisers.filter((a) => a.tenantId === tid).map((a) => {
    const camps = db.campaigns.filter((c) => c.advertiserId === a.id);
    return { ...a, campaigns: camps.length, live: camps.filter((c) => c.status === "running").length, spend: camps.reduce((s, c) => s + c.revenue, 0) };
  }), [tid]);
  const list = rows.filter((r) => !q || `${r.name} ${r.contact} ${r.category} ${r.city}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" placeholder={L("Search advertisers", "विज्ञापनदाता खोजें")} aria-label={L("Search advertisers", "विज्ञापनदाता खोजें")} />
        </div>
        <Button className="ml-auto" onClick={() => setEditing("new")}><Plus aria-hidden />{L("Add advertiser", "विज्ञापनदाता जोड़ें")}</Button>
      </div>
      <Card>
        {list.length ? (
          <Table caption={L("Advertisers", "विज्ञापनदाता")}>
            <thead><tr><Th>{L("Name", "नाम")}</Th><Th>{L("Contact", "संपर्क")}</Th><Th>{L("Category", "श्रेणी")}</Th><Th>{L("City", "शहर")}</Th><Th className="text-right">{L("Campaigns", "अभियान")}</Th><Th className="text-right">{L("Billed (mock)", "बिल (मॉक)")}</Th><Th><span className="sr-only">{L("Actions", "कार्य")}</span></Th></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id}>
                  <Td className="font-medium">{a.name}</Td>
                  <Td><div>{a.contact}</div><div className="text-xs text-muted">{a.phone}</div></Td>
                  <Td>{a.category}</Td>
                  <Td>{a.city}</Td>
                  <Td className="text-right tabular-nums">{a.campaigns} <span className="text-xs text-muted">({a.live} {L("live", "चालू")})</span></Td>
                  <Td className="text-right tabular-nums">{inr(a.spend)}</Td>
                  <Td className="whitespace-nowrap text-right">
                    <Button variant="ghost" size="icon" onClick={() => setEditing(a)} aria-label={L(`Edit ${a.name}`, `${a.name} संपादित करें`)}><Pencil /></Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleting(a)} aria-label={L(`Delete ${a.name}`, `${a.name} हटाएँ`)}><Trash2 /></Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : <div className="p-5"><EmptyState title={q ? L("No advertisers match", "कोई मेल नहीं") : L("No advertisers yet", "अभी कोई विज्ञापनदाता नहीं")} description={L("Add the local businesses that buy space in your paper.", "आपके अख़बार में जगह ख़रीदने वाले स्थानीय व्यापार जोड़ें।")} /></div>}
      </Card>
      {editing && <AdvertiserDialog tenantId={tid} city={tenant!.city} initial={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title={L("Delete advertiser?", "विज्ञापनदाता हटाएँ?")}
        description={deleting ? L(`${deleting.name} will be removed. Past campaign reports stay.`, `${deleting.name} हटा दिया जाएगा। पुरानी रिपोर्ट बनी रहेंगी।`) : undefined}
        footer={<><Button variant="outline" onClick={() => setDeleting(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => {
          try { await deleteAdvertiser(tid, deleting!.id); toast(L("Advertiser deleted", "विज्ञापनदाता हटाया गया")); setDeleting(null); }
          catch { toast(L("Can't delete: it has running or scheduled campaigns", "हटा नहीं सकते: चालू या निर्धारित अभियान हैं"), { tone: "error" }); }
        }}>{L("Delete", "हटाएँ")}</Button></>} />
    </div>
  );
}

function AdvertiserDialog({ tenantId, city, initial, onClose }: { tenantId: string; city: string; initial: Advertiser | null; onClose: () => void }) {
  const L = useL();
  const [form, setForm] = React.useState<AdvertiserInput>(initial ? { name: initial.name, contact: initial.contact, phone: initial.phone, city: initial.city, category: initial.category } : { name: "", contact: "", phone: "", city, category: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const set = (k: keyof AdvertiserInput) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setBusy(true);
    await saveAdvertiser(tenantId, r.data, initial?.id);
    toast(initial ? L("Advertiser updated", "विज्ञापनदाता अपडेट हुआ") : L("Advertiser added", "विज्ञापनदाता जोड़ा गया"));
    onClose();
  };
  const fields: [keyof AdvertiserInput, string, string][] = [["name", "Business name", "व्यवसाय का नाम"], ["contact", "Contact person", "संपर्क व्यक्ति"], ["phone", "Mobile", "मोबाइल"], ["city", "City", "शहर"], ["category", "Category (e.g. Jewellery)", "श्रेणी (जैसे ज्वेलरी)"]];
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={initial ? L("Edit advertiser", "विज्ञापनदाता संपादित करें") : L("Add advertiser", "विज्ञापनदाता जोड़ें")}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {fields.map(([k, en, hi]) => (
          <Field key={k} label={L(en, hi)} htmlFor={`adv-${k}`} error={errors[k]} required>
            <Input id={`adv-${k}`} value={form[k]} onChange={set(k)} aria-invalid={!!errors[k]} inputMode={k === "phone" ? "numeric" : undefined} />
          </Field>
        ))}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>{L("Cancel", "रद्द करें")}</Button>
          <Button type="submit" loading={busy}>{L("Save", "सहेजें")}</Button>
        </div>
      </form>
    </Dialog>
  );
}
