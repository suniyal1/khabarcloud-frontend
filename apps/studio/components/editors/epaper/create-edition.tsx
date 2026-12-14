"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { pagePresets, planAtLeast, planByCode } from "@khabarcloud/config";
import { NOW } from "@khabarcloud/mock-data";
import { Button, Dialog, Field, Input, Select, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { epaperService } from "@/lib/services/epaper";

export const maxPagesFor = (plan: string) => ({ free: 8, starter: 16, pro: 32, business: 64 })[plan] ?? 8;

export function CreateEditionDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const L = useL();
  const router = useRouter();
  const { db, tenant } = useCurrent();
  const pubs = db.publications.filter((p) => p.tenantId === tenant?.id);
  const tomorrow = new Date(NOW + 86_400_000).toISOString().slice(0, 10);
  const [f, setF] = React.useState({ publicationId: pubs[0]?.id ?? "", zoneId: "", date: tomorrow, title: "", preset: pubs[0]?.preset ?? "berliner", widthMm: 315, heightMm: 470, columns: 6, pageCount: 8, templateId: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  if (!tenant) return null;

  const pub = pubs.find((p) => p.id === f.publicationId);
  const zones = db.zones.filter((z) => z.publicationId === f.publicationId).length ? db.zones.filter((z) => z.publicationId === f.publicationId) : db.zones.filter((z) => pubs.some((p) => p.id === z.publicationId));
  const templates = db.templates.filter((t) => t.kind === (pub?.kind === "magazine" ? "magazine" : "epaper") || (pub?.kind === "magazine" && t.kind === "epaper"));
  const maxPages = maxPagesFor(tenant.plan);
  const pro = planAtLeast(tenant.plan, "pro");
  const zoneId = f.zoneId || zones[0]?.id || "";
  const set = (patch: Partial<typeof f>) => setF((x) => ({ ...x, ...patch }));

  const onPreset = (code: string) => {
    const p = pagePresets.find((x) => x.code === code);
    set(p ? { preset: code, widthMm: p.widthMm, heightMm: p.heightMm, columns: p.columns } : { preset: "custom" });
  };
  const onPub = (id: string) => {
    const p = pubs.find((x) => x.id === id);
    set({ publicationId: id, zoneId: "", templateId: "" });
    if (p) onPreset(p.preset);
  };

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!pub) e.publicationId = L("Pick a publication", "प्रकाशन चुनें");
    if (pub?.kind === "magazine" && !planByCode(tenant.plan).magazine) e.publicationId = L("Magazines need the Pro plan", "पत्रिका के लिए प्रो प्लान चाहिए");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) e.date = L("Pick a date", "तारीख़ चुनें");
    if (f.widthMm < 100 || f.widthMm > 600 || f.heightMm < 140 || f.heightMm > 800) e.size = L("Width 100–600 mm, height 140–800 mm", "चौड़ाई 100–600 mm, ऊँचाई 140–800 mm");
    if (f.columns < 1 || f.columns > 10) e.size = L("Columns 1–10", "कॉलम 1–10");
    if (!Number.isInteger(f.pageCount) || f.pageCount < 2 || f.pageCount > maxPages || f.pageCount % 2) e.pageCount = L(`Even number from 2 to ${maxPages} on your plan`, `आपके प्लान पर 2 से ${maxPages} तक सम संख्या`);
    if (templates.find((t) => t.id === f.templateId)?.isPremium && !pro) e.templateId = L("Premium templates need Pro", "प्रीमियम टेम्पलेट के लिए प्रो चाहिए");
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const zone = db.zones.find((z) => z.id === zoneId);
      const title = f.title.trim() || (tenant.language === "hi-IN" ? `${zone?.name ?? ""} संस्करण` : `${zone?.name ?? ""} edition`);
      const id = await epaperService.createEdition(tenant.id, { publicationId: f.publicationId, zoneId, date: f.date, title, pageCount: f.pageCount, widthMm: f.widthMm, heightMm: f.heightMm, columns: f.columns, templateId: f.templateId || null });
      toast(L("Edition created", "संस्करण बना"), { description: title });
      onOpenChange(false);
      router.push(`/epaper/${id}/edit`);
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title={L("Create edition", "नया संस्करण")} description={L("Pages start from the chosen template; you can change everything in the editor.", "पेज चुने गए टेम्पलेट से बनते हैं; एडिटर में सब बदल सकते हैं।")}
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{L("Cancel", "रद्द करें")}</Button><Button loading={busy} onClick={submit}>{L("Create & open editor", "बनाएँ व एडिटर खोलें")}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={L("Publication", "प्रकाशन")} htmlFor="ce-pub" error={errors.publicationId} required>
          <Select id="ce-pub" value={f.publicationId} onChange={(e) => onPub(e.target.value)}>{pubs.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.kind === "magazine" ? L("Magazine", "पत्रिका") : L("Newspaper", "अख़बार")}</option>)}</Select>
        </Field>
        <Field label={L("Edition date", "संस्करण तारीख़")} htmlFor="ce-date" error={errors.date} required><Input id="ce-date" type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Field label={L("City edition / zone", "शहर संस्करण / ज़ोन")} htmlFor="ce-zone">
          <Select id="ce-zone" value={zoneId} onChange={(e) => set({ zoneId: e.target.value })}>{zones.map((z) => <option key={z.id} value={z.id}>{z.name} · {z.kind}</option>)}</Select>
        </Field>
        <Field label={L("Title", "शीर्षक")} htmlFor="ce-title" hint={L("Leave empty to use the zone name", "खाली छोड़ें तो ज़ोन का नाम")}><Input id="ce-title" value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
        <Field label={L("Page size", "पेज आकार")} htmlFor="ce-preset">
          <Select id="ce-preset" value={f.preset} onChange={(e) => onPreset(e.target.value)}>
            {pagePresets.map((p) => <option key={p.code} value={p.code}>{p.name} · {p.widthMm}×{p.heightMm} mm</option>)}
            <option value="custom">{L("Custom size", "कस्टम आकार")}</option>
          </Select>
        </Field>
        <Field label={L("Pages", "पेज")} htmlFor="ce-pages" error={errors.pageCount} hint={L(`Up to ${maxPages} on your plan`, `आपके प्लान पर ${maxPages} तक`)}><Input id="ce-pages" type="number" min={2} max={maxPages} step={2} value={f.pageCount} onChange={(e) => set({ pageCount: Number(e.target.value) })} /></Field>
        <div className="grid grid-cols-3 gap-3 sm:col-span-2">
          <Field label={L("Width (mm)", "चौड़ाई (mm)")} htmlFor="ce-w"><Input id="ce-w" type="number" value={f.widthMm} disabled={f.preset !== "custom"} onChange={(e) => set({ widthMm: Number(e.target.value) })} /></Field>
          <Field label={L("Height (mm)", "ऊँचाई (mm)")} htmlFor="ce-h"><Input id="ce-h" type="number" value={f.heightMm} disabled={f.preset !== "custom"} onChange={(e) => set({ heightMm: Number(e.target.value) })} /></Field>
          <Field label={L("Columns", "कॉलम")} htmlFor="ce-c"><Input id="ce-c" type="number" min={1} max={10} value={f.columns} disabled={f.preset !== "custom"} onChange={(e) => set({ columns: Number(e.target.value) })} /></Field>
          {errors.size && <p role="alert" className="col-span-3 text-xs text-danger">{errors.size}</p>}
        </div>
        <Field label={L("Template", "टेम्पलेट")} htmlFor="ce-tpl" error={errors.templateId} className="sm:col-span-2">
          <Select id="ce-tpl" value={f.templateId} onChange={(e) => set({ templateId: e.target.value })}>
            <option value="">{L("Standard (front page + inside pages)", "मानक (मुख पृष्ठ + अंदर के पेज)")}</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}{t.isPremium ? ` · ${L("Premium", "प्रीमियम")}` : ""} — {t.description}</option>)}
          </Select>
        </Field>
      </div>
    </Dialog>
  );
}
