"use client";

import * as React from "react";
import Link from "next/link";
import { planAtLeast } from "@khabarcloud/config";
import { Button, Card, CardBody, CardHeader, Field, Input, PageHeader, SimulatedNote, Switch, toast } from "@khabarcloud/ui";
import { Guard } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { saveTenantExtras, tenantExtras, updateTenant } from "@/lib/services/settings";

const swatches = ["#E11D48", "#B91C1C", "#C2410C", "#0F766E", "#2563EB", "#1E293B", "#7C3AED", "#15803D"];
const hex = /^#[0-9a-fA-F]{6}$/;

/** WCAG relative-luminance contrast against white, to warn when white text on the brand colour is unreadable. */
function contrastWithWhite(c: string) {
  const ch = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const lum = 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
  return 1.05 / (lum + 0.05);
}

export default function BrandingPage() {
  const L = useL();
  const { db, tenant } = useCurrent();
  const [color, setColor] = React.useState("#E11D48");
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => { if (tenant) setColor(tenant.primaryColor); }, [tenant?.id]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes
  if (!tenant) return null;
  const tx = tenantExtras(db, tenant.id);
  const valid = hex.test(color);
  const ratio = valid ? contrastWithWhite(color) : 0;
  const canRemoveBadge = planAtLeast(tenant.plan, "starter");
  const initial = [...tenant.name][0];

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    await updateTenant(tenant.id, { primaryColor: color.toUpperCase() });
    setSaving(false);
    toast(L("Brand colour published to the site", "ब्रांड रंग साइट पर लागू हुआ"));
  };

  return (
    <Guard perm="settings.manage">
      <PageHeader title={L("Branding", "ब्रांडिंग")} description={L("Colour, logo mark and favicon used across the site, e-paper and share cards.", "साइट, ई-पेपर और शेयर कार्ड पर इस्तेमाल होने वाला रंग, लोगो और फ़ेविकॉन।")} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={L("Brand colour", "ब्रांड रंग")} />
          <CardBody className="space-y-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label={L("Suggested colours", "सुझाए गए रंग")}>
              {swatches.map((s) => (
                <button key={s} onClick={() => setColor(s)} aria-label={s} aria-pressed={color.toUpperCase() === s}
                  className="size-11 rounded-lg border-2 border-transparent aria-pressed:border-fg" style={{ background: s }} />
              ))}
            </div>
            <div className="flex items-end gap-3">
              <Field label={L("Hex value", "हेक्स मान")} htmlFor="brand-hex" error={valid ? undefined : L("Use #RRGGBB", "#RRGGBB लिखें")} className="flex-1">
                <Input id="brand-hex" value={color} onChange={(e) => setColor(e.target.value.trim())} aria-invalid={!valid} className="font-mono" />
              </Field>
              <label className="sr-only" htmlFor="brand-picker">{L("Colour picker", "रंग चुनें")}</label>
              <input id="brand-picker" type="color" value={valid ? color : "#000000"} onChange={(e) => setColor(e.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-surface" />
            </div>
            {valid && (
              <p className={ratio >= 4.5 ? "text-sm text-success" : "text-sm text-danger"} role={ratio >= 4.5 ? undefined : "alert"}>
                {L(`Contrast with white text: ${ratio.toFixed(1)}:1 — ${ratio >= 4.5 ? "passes WCAG AA" : "too low for buttons, pick a darker shade"}`, `सफ़ेद टेक्स्ट के साथ कंट्रास्ट: ${ratio.toFixed(1)}:1 — ${ratio >= 4.5 ? "WCAG AA पास" : "बहुत कम, गहरा रंग चुनें"}`)}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3"><Button onClick={save} loading={saving} disabled={!valid}>{L("Save colour", "रंग सेव करें")}</Button><SimulatedNote /></div>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Preview", "पूर्वावलोकन")} />
          <CardBody className="space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted">{L("Masthead", "मास्टहेड")}</p>
              <div className="overflow-hidden rounded-lg border border-line bg-white text-slate-900">
                <div className="h-1.5" style={{ background: valid ? color : tenant.primaryColor }} />
                <div className="flex items-center gap-3 px-4 py-3">
                  <span className="flex size-10 items-center justify-center rounded-md text-lg font-black text-white" style={{ background: valid ? color : tenant.primaryColor }} aria-hidden>{initial}</span>
                  <div><p className="text-xl font-black leading-tight" style={{ fontFamily: "var(--font-serif)" }}>{tenant.name}</p><p className="text-xs text-slate-500">{tenant.tagline}</p></div>
                </div>
                <div className="flex gap-4 px-4 py-2 text-xs font-semibold text-white" style={{ background: valid ? color : tenant.primaryColor }}><span>{L("Home", "होम")}</span><span>{L("City", "शहर")}</span><span>{L("E-paper", "ई-पेपर")}</span></div>
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase text-muted">{L("Favicon in a browser tab", "ब्राउज़र टैब में फ़ेविकॉन")}</p>
              <div className="flex items-end gap-4">
                <div className="flex max-w-xs flex-1 items-center gap-2 rounded-t-lg border border-b-0 border-line bg-surface-2 px-3 py-2 text-xs">
                  <span className="flex size-4 items-center justify-center rounded-sm text-[10px] font-black text-white" style={{ background: valid ? color : tenant.primaryColor }} aria-hidden>{initial}</span>
                  <span className="truncate">{tenant.name} — {L("Latest news", "ताज़ा ख़बरें")}</span>
                </div>
                {[16, 32, 48].map((s) => <span key={s} className="flex items-center justify-center rounded font-black text-white" style={{ width: s, height: s, fontSize: s * 0.6, background: valid ? color : tenant.primaryColor }} title={`${s}×${s}`} aria-label={`${s}×${s} favicon`}>{initial}</span>)}
              </div>
              <p className="mt-2 text-xs text-muted">{L("Generated from your logo mark. Upload a custom logo under Publication.", "आपके लोगो से बनाया गया। कस्टम लोगो 'प्रकाशन' में अपलोड करें।")} <Link className="text-brand underline" href="/settings/publication">{L("Publication", "प्रकाशन")}</Link></p>
            </div>
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-medium">{L("Show “Powered by KhabarCloud” badge", "“Powered by KhabarCloud” बैज दिखाएँ")}</p>
              <p className="text-sm text-muted">{canRemoveBadge ? L("You can remove it on your plan.", "आपके प्लान में इसे हटा सकते हैं।") : <>{L("Required on the Free plan.", "फ़्री प्लान में ज़रूरी।")} <Link href="/billing/plans" className="text-brand underline">{L("Upgrade to remove", "हटाने के लिए अपग्रेड करें")}</Link></>}</p>
            </div>
            <Switch checked={tx.showPoweredBy || !canRemoveBadge} disabled={!canRemoveBadge} label={L("Powered by badge", "पावर्ड बाय बैज")} onCheckedChange={async (v) => { await saveTenantExtras(tenant.id, { showPoweredBy: v }); toast(v ? L("Badge shown", "बैज दिखेगा") : L("Badge hidden", "बैज छिपा")); }} />
          </CardBody>
        </Card>
      </div>
    </Guard>
  );
}
