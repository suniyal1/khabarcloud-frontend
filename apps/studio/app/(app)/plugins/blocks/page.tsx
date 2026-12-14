"use client";

import * as React from "react";
import { Blocks, Pencil, Plus, Trash2 } from "lucide-react";
import { renderCustomBlock } from "@khabarcloud/plugin-sdk";
import { Badge, Button, Card, CardBody, CardHeader, Checkbox, EmptyState, Field, Input, PageHeader, Select, SimulatedNote, Textarea, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { dateFmt, useL } from "@/lib/i18n";
import { blocks as listBlocks, deleteBlock, saveBlock, templateFields, type CustomBlock } from "@/lib/services/plugins";

const slots = ["home-top", "home-sidebar", "article-bottom", "article-sidebar", "category-bottom", "footer"];
const example = { name: "Blood donation appeal", template: "{{headline}}\nBlood group needed: {{group}} · Hospital: {{hospital}}\nCall {{phone}}", sample: { headline: "रक्तदान की अपील", group: "O-negative", hospital: "एम.वाय. अस्पताल, इंदौर", phone: "0731-2527301" }, slot: "home-sidebar" };

type Draft = Omit<CustomBlock, "id" | "updatedAt" | "tenantId"> & { id?: string };

export default function CustomBlocksPage() {
  const { db, tenant } = useCurrent();
  const L = useL();
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [busy, setBusy] = React.useState(false);
  if (!tenant) return null;
  const list = listBlocks(db, tenant.id);
  const fields = draft ? templateFields(draft.template) : [];
  const brand = db.themes.find((t) => t.id === tenant.themeId)?.tokens.primary ?? tenant.primaryColor;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || draft.name.trim().length < 3 || !draft.template.trim()) return;
    setBusy(true);
    await saveBlock({ ...draft, tenantId: tenant.id, sample: Object.fromEntries(fields.map((f) => [f, draft.sample[f] ?? ""])) });
    setBusy(false);
    setDraft(null);
    toast(L("Block saved", "ब्लॉक सहेजा गया"));
  };

  return (
    <>
      <PageHeader title={L("Custom blocks", "कस्टम ब्लॉक")}
        description={L("Level 1: your desk writes a template with {{fields}}; we render it as escaped text with your theme styles. No scripts, no external requests.", "लेवल 1: डेस्क {{fields}} वाला टेम्पलेट लिखता है; हम इसे आपकी थीम में एस्केप किए टेक्स्ट के रूप में दिखाते हैं। कोई स्क्रिप्ट या बाहरी अनुरोध नहीं।")}
        actions={!draft && <><Button variant="outline" onClick={() => setDraft({ ...example, enabled: true })}>{L("Start from example", "उदाहरण से शुरू करें")}</Button><Button onClick={() => setDraft({ name: "", template: "{{title}}\n{{text}}", sample: {}, slot: "home-sidebar", enabled: true })}><Plus aria-hidden />{L("New block", "नया ब्लॉक")}</Button></>} />

      {draft && (
        <form onSubmit={save} className="mb-6 grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title={draft.id ? L("Edit block", "ब्लॉक संपादित करें") : L("New block", "नया ब्लॉक")} />
            <CardBody className="space-y-4">
              <Field label={L("Name", "नाम")} htmlFor="b-name" required error={draft.name && draft.name.trim().length < 3 ? L("3+ characters", "3+ अक्षर") : undefined}>
                <Input id="b-name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} required minLength={3} />
              </Field>
              <Field label={L("Template", "टेम्पलेट")} htmlFor="b-tpl" hint={L("Use {{field}} placeholders. HTML is shown as text.", "{{field}} प्लेसहोल्डर लिखें। HTML टेक्स्ट के रूप में दिखेगा।")}>
                <Textarea id="b-tpl" value={draft.template} onChange={(e) => setDraft({ ...draft, template: e.target.value })} className="min-h-32 font-mono text-xs" required />
              </Field>
              {fields.length > 0 && (
                <fieldset className="space-y-3">
                  <legend className="text-sm font-medium">{L("Field values", "फ़ील्ड मान")}</legend>
                  {fields.map((f) => (
                    <Field key={f} label={<code className="font-mono text-xs">{f}</code>} htmlFor={`f-${f}`}>
                      <Input id={`f-${f}`} value={draft.sample[f] ?? ""} onChange={(e) => setDraft({ ...draft, sample: { ...draft.sample, [f]: e.target.value } })} />
                    </Field>
                  ))}
                </fieldset>
              )}
              <Field label={L("Placement", "स्थान")} htmlFor="b-slot">
                <Select id="b-slot" value={draft.slot} onChange={(e) => setDraft({ ...draft, slot: e.target.value })}>{slots.map((s) => <option key={s}>{s}</option>)}</Select>
              </Field>
              <Checkbox id="b-on" checked={draft.enabled} onChange={(v) => setDraft({ ...draft, enabled: v })} label={L("Show on the site", "साइट पर दिखाएँ")} />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={busy}>{L("Save block", "ब्लॉक सहेजें")}</Button>
                <Button type="button" variant="outline" onClick={() => setDraft(null)}>{L("Cancel", "रद्द करें")}</Button>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={L("Live preview", "लाइव पूर्वावलोकन")} description={`${tenant.name} · ${draft.slot}`} />
            <CardBody><BlockPreview template={draft.template} data={draft.sample} color={brand} /></CardBody>
          </Card>
        </form>
      )}

      {list.length === 0 && !draft ? <EmptyState icon={<Blocks />} title={L("No custom blocks yet", "अभी कोई कस्टम ब्लॉक नहीं")} description={L("Make notices, appeals or sponsor boxes your desk can update without a developer.", "सूचनाएँ, अपीलें या प्रायोजक बॉक्स बनाएँ जिन्हें डेस्क बिना डेवलपर के बदल सके।")} /> : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((b) => (
            <li key={b.id}>
              <Card className="flex h-full flex-col p-4">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div><p className="font-semibold">{b.name}</p><p className="text-xs text-muted">{b.slot} · {dateFmt(b.updatedAt)}</p></div>
                  <Badge tone={b.enabled ? "success" : "neutral"}>{b.enabled ? L("Live", "लाइव") : L("Hidden", "छिपा")}</Badge>
                </div>
                <div className="flex-1"><BlockPreview template={b.template} data={b.sample} color={brand} /></div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setDraft(b)}><Pencil aria-hidden />{L("Edit", "संपादित करें")}</Button>
                  <Button size="sm" variant="ghost" onClick={async () => { await deleteBlock(b.id); toast(L("Block deleted", "ब्लॉक हटाया")); }}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <SimulatedNote className="mt-4" />
    </>
  );
}

/** renderCustomBlock escapes everything, so inserting its output as HTML can never run code. */
function BlockPreview({ template, data, color }: { template: string; data: Record<string, string>; color: string }) {
  return (
    <div className="whitespace-pre-line rounded-lg border-l-4 bg-surface-2 p-4 text-sm leading-relaxed" style={{ borderColor: color }}
      dangerouslySetInnerHTML={{ __html: renderCustomBlock(template, data) }} />
  );
}
