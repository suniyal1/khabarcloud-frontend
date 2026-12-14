"use client";

import * as React from "react";
import { z } from "zod";
import { Upload } from "lucide-react";
import { Button, Card, CardBody, CardHeader, Field, Input, PageHeader, Select, toast } from "@khabarcloud/ui";
import { languages } from "@khabarcloud/config";
import { Guard } from "@/components/business/common";
import { useCurrent, useSession } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { bff, logoUrl, type Publication } from "@/lib/bff";

const timezones = ["Asia/Kolkata", "Asia/Dubai", "Asia/Kathmandu", "Europe/London", "America/New_York"];
const schema = z.object({
  name: z.string().trim().min(3, "At least 3 characters / कम से कम 3 अक्षर").max(80),
  nameLatin: z.string().trim().min(3, "At least 3 characters / कम से कम 3 अक्षर").max(80),
  tagline: z.string().trim().max(120, "Keep it under 120 characters / 120 अक्षर से कम"),
  language: z.string().min(1),
  city: z.string().trim().min(2, "Enter the city / शहर लिखें").max(80),
  timezone: z.string().min(1),
});
type Form = z.infer<typeof schema>;
const toForm = ({ name, nameLatin, tagline, language, city, timezone }: Publication): Form => ({ name, nameLatin, tagline, language, city, timezone });
const MAX_LOGO = 2 * 1024 * 1024;

export default function PublicationPage() {
  const L = useL();
  const { tenant } = useCurrent();
  // same fallback as useCurrent: a session saved before realTenantId existed still finds the newsroom
  const realTenantId = useSession((s) => s.realTenantId ?? s.account?.tenants[0]?.tenantId ?? null);
  const [form, setForm] = React.useState<Form>({ name: "", nameLatin: "", tagline: "", language: "hi-IN", city: "", timezone: "Asia/Kolkata" });
  const [loaded, setLoaded] = React.useState<Publication | null>(null);
  const [loadError, setLoadError] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [uploading, setUploading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  // details and logo come from the database (GET /tenants/{id}/publication); the logo file is served by the API
  React.useEffect(() => {
    if (realTenantId == null) return;
    let live = true;
    bff.publication(realTenantId).then(
      (p) => { if (live) { setLoaded(p); setForm(toForm(p)); } },
      (e: Error) => { if (live) setLoadError(e.message); },
    );
    return () => { live = false; };
  }, [realTenantId]);
  if (!tenant || realTenantId == null) return null;

  const onLogo = async (file: File | undefined) => {
    if (!file) return;
    // SVG is refused (it can carry script); the server checks the file's bytes again
    if (!/^image\/(png|webp|jpeg)$/.test(file.type)) { toast(L("Use PNG, WebP or JPEG", "PNG, WebP या JPEG चुनें"), { tone: "error" }); return; }
    if (file.size > MAX_LOGO) { toast(L("Logo must be under 2 MB", "लोगो 2 MB से कम हो"), { tone: "error" }); return; }
    setUploading(true);
    try {
      const r = await bff.uploadLogo(realTenantId, file);
      setLoaded((p) => (p ? { ...p, ...r } : p));   // the form's unsaved edits stay as they are
      toast(L("Logo uploaded", "लोगो अपलोड हुआ"));
    } catch (err) {
      toast((err as Error).message, { tone: "error" });
    } finally {
      setUploading(false);
    }
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    if (!loaded) return;
    setErrors({}); setSaving(true);
    try {
      const p = await bff.savePublication(realTenantId, { ...loaded, ...r.data });
      setLoaded(p); setForm(toForm(p));
      bff.me().then((a) => useSession.getState().setAccount(a), () => undefined);   // header shows the new name
      toast(L("Publication settings saved", "प्रकाशन सेटिंग्स सेव हुईं"));
    } catch (err) {
      const { status, message } = err as { status?: number; message: string };
      toast(status === 409 ? L("These settings were changed somewhere else. Reload the page to see the latest.", "ये सेटिंग्स कहीं और बदली गई हैं। नया देखने के लिए पेज रीलोड करें।") : message, { tone: "error" });
    } finally {
      setSaving(false);
    }
  };
  const f = (k: keyof typeof form) => ({ id: `pub-${k}`, value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }), "aria-invalid": !!errors[k] });

  return (
    <Guard perm="settings.manage">
      <PageHeader title={L("Publication", "प्रकाशन")} description={L("Shown in the masthead, browser title, sitemaps and the e-paper.", "मास्टहेड, ब्राउज़र टाइटल, साइटमैप और ई-पेपर में दिखता है।")} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader title={L("Details", "विवरण")} />
          <CardBody>
            {loadError ? <p role="alert" className="text-sm text-danger">{loadError}</p>
            : !loaded ? <p className="text-sm text-muted">{L("Loading…", "लोड हो रहा है…")}</p>
            : <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
              <Field label={L("Publication name", "प्रकाशन का नाम")} htmlFor="pub-name" error={errors.name} required><Input {...f("name")} /></Field>
              <Field label={L("Name in Latin script", "लैटिन लिपि में नाम")} htmlFor="pub-nameLatin" error={errors.nameLatin} required hint={L("Used for invoices and URLs.", "इनवॉइस व URL के लिए।")}><Input {...f("nameLatin")} /></Field>
              <Field label={L("Tagline", "टैगलाइन")} htmlFor="pub-tagline" error={errors.tagline} className="sm:col-span-2"><Input {...f("tagline")} /></Field>
              <Field label={L("Primary language", "मुख्य भाषा")} htmlFor="pub-language"><Select {...f("language")}>{languages.map((l) => <option key={l.code} value={l.code}>{l.label} ({l.code})</option>)}</Select></Field>
              <Field label={L("Timezone", "समय क्षेत्र")} htmlFor="pub-timezone" hint={L("Used for scheduling and e-paper dates.", "शेड्यूल और ई-पेपर तारीख़ के लिए।")}><Select {...f("timezone")}>{[...new Set([form.timezone, ...timezones])].map((t) => <option key={t}>{t}</option>)}</Select></Field>
              <Field label={L("Home city", "मुख्य शहर")} htmlFor="pub-city" error={errors.city} required><Input {...f("city")} /></Field>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button type="submit" loading={saving}>{L("Save changes", "बदलाव सेव करें")}</Button></div>
            </form>}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Logo", "लोगो")} description={L("PNG, WebP or JPEG, under 2 MB. Transparent background works best.", "PNG, WebP या JPEG, 2 MB से कम।")} />
          <CardBody className="space-y-4">
            <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-line bg-surface-2">
              {loaded?.logoMediaId ? <img src={logoUrl(realTenantId, loaded.logoMediaId)} alt={L("Uploaded logo", "अपलोड किया गया लोगो")} width={200} height={80} className="max-h-20 w-auto object-contain" />
                : <span className="text-2xl font-black" style={{ color: tenant.primaryColor, fontFamily: "var(--font-serif)" }}>{tenant.name}</span>}
            </div>
            <p className="text-xs text-muted">{loaded?.logoName ? L(`Current file: ${loaded.logoName}`, `वर्तमान फ़ाइल: ${loaded.logoName}`) : L("No logo uploaded — the name is set in the masthead font.", "कोई लोगो नहीं — नाम मास्टहेड फ़ॉन्ट में दिखता है।")}</p>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium hover:bg-surface-2 focus-within:ring-2 focus-within:ring-brand">
              <Upload className="size-4" aria-hidden />{uploading ? L("Uploading…", "अपलोड हो रहा है…") : L("Upload logo", "लोगो अपलोड करें")}
              <input type="file" accept="image/png,image/webp,image/jpeg" className="sr-only" disabled={!loaded || uploading} onChange={(e) => { void onLogo(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
          </CardBody>
        </Card>
      </div>
    </Guard>
  );
}
