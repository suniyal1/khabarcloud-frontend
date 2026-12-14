"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, Copy, Download, ImageUp, Lock, RotateCcw, Save, ShieldCheck } from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import { planAtLeast } from "@khabarcloud/config";
import type { Theme } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, PageHeader, Progress, Select, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, buttonVariants, toast } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt, downloadText, bytes } from "@/lib/i18n";
import { siteService, type ThemeX } from "@/lib/services/site";
import { DeviceToggle, FramePreview, type Device } from "@/components/editors/frame-preview";
import { RenderBlocks } from "@/components/editors/site-blocks";
import { customLinksOf, defaultData, layoutData, useSiteCtx } from "@/components/editors/site-ctx";
import { cssFamily, fontChoices } from "@/components/editors/fonts";
import { MAX_CSS_BYTES, sanitizeCss } from "@/components/editors/css";
import { exportManifest } from "@/components/editors/theme-schema";

type Draft = { tokens: Theme["tokens"]; layoutStyle: Theme["layoutStyle"]; logoDataUrl: string; css: string };
const MAX_LOGO = 200 * 1024;

export default function ThemeDetailPage() {
  const L = useL();
  const router = useRouter();
  const db = useDb();
  const { themeId } = useParams<{ themeId: string }>();
  const { tenant, can } = useCurrent();
  const theme = db.themes.find((t) => t.id === themeId) as ThemeX | undefined;
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [device, setDevice] = React.useState<Device>("desktop");
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [logoError, setLogoError] = React.useState("");

  // Reset the form only when switching theme or after a save bumps the version.
  const [formKey, setFormKey] = React.useState("");
  const key = theme ? `${theme.id}@${theme.version}` : "";
  if (key !== formKey) {
    setFormKey(key);
    setDraft(theme ? { tokens: { ...theme.tokens }, layoutStyle: theme.layoutStyle, logoDataUrl: theme.logoDataUrl ?? "", css: theme.css ?? "" } : null);
  }

  const previewTheme = React.useMemo(() => (theme && draft ? { ...theme, tokens: draft.tokens, layoutStyle: draft.layoutStyle, css: draft.css } : null), [theme, draft]);
  const ctx = useSiteCtx(previewTheme);
  const sanitized = React.useMemo(() => (tenant && draft ? sanitizeCss(draft.css, tenant.id) : null), [draft, tenant]);

  if (!can("site.design")) return <NoAccess need="site.design" />;
  if (!tenant) return null;
  if (!theme) return <EmptyState title={L("Theme not found", "थीम नहीं मिली")} action={<Link href="/themes" className={buttonVariants({ variant: "outline" })}>{L("Back to themes", "थीम पर वापस")}</Link>} />;
  if (!draft || !ctx || !sanitized) return null;

  const pro = planAtLeast(tenant.plan, "pro");
  const own = theme.tenantId === tenant.id;
  const locked = theme.isPremium && !pro;
  const setTok = <K extends keyof Theme["tokens"]>(k: K, v: Theme["tokens"][K]) => setDraft({ ...draft, tokens: { ...draft.tokens, [k]: v } });
  const cssBytes = new Blob([draft.css]).size;

  const customise = async () => {
    const id = await siteService.customise(tenant.id, theme.id);
    toast(L("Editable copy created", "संपादन योग्य कॉपी बनी"));
    router.push(`/themes/${id}`);
  };
  const save = async () => {
    if (sanitized.tooLarge) return toast(L("Custom CSS is over 100 KB", "कस्टम CSS 100 KB से ज़्यादा है"), { tone: "error" });
    setBusy(true);
    try {
      await siteService.saveSettings(tenant.id, theme.id, { tokens: draft.tokens, layoutStyle: draft.layoutStyle, logoDataUrl: draft.logoDataUrl, css: pro ? draft.css : theme.css ?? "" }, note);
      setNote("");
      toast(L("Theme saved as a new version", "थीम नए वर्ज़न के रूप में सेव"));
    } catch (e) { toast((e as Error).message, { tone: "error" }); } finally { setBusy(false); }
  };
  const onLogo = (f: File | undefined) => {
    setLogoError("");
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return setLogoError(L("Use PNG, JPG or WebP (SVG logos are uploaded through a theme package so they can be sanitised).", "PNG, JPG या WebP इस्तेमाल करें।"));
    if (f.size > MAX_LOGO) return setLogoError(L(`Logo is ${bytes(f.size)} — keep it under 200 KB.`, `लोगो ${bytes(f.size)} है — 200 KB से कम रखें।`));
    const r = new FileReader();
    r.onload = () => setDraft({ ...draft, logoDataUrl: String(r.result) });
    r.readAsDataURL(f);
  };

  const readOnly = !own;
  const header = layoutData(db, tenant, "header");

  return (
    <>
      <PageHeader eyebrow={<Link href="/themes" className="hover:underline">{L("Themes", "थीम")}</Link>} title={<span className="flex flex-wrap items-center gap-2">{theme.name} <span className="text-base font-normal text-muted">v{theme.version}</span>{theme.isPremium && <Badge tone="warning">{L("Premium", "प्रीमियम")}</Badge>}{tenant.themeId === theme.id && <Badge tone="success"><Check className="size-3" aria-hidden />{L("Current", "वर्तमान")}</Badge>}</span>}
        description={theme.description}
        actions={<>
          <Button variant="outline" onClick={() => downloadText(`${theme.name.replace(/\W+/g, "-").toLowerCase()}-theme.json`, JSON.stringify(exportManifest(db, tenant, theme), null, 2), "application/json")}><Download />{L("Export theme.json", "theme.json एक्सपोर्ट")}</Button>
          {readOnly && <Button variant="outline" onClick={customise}><Copy />{L("Customise a copy", "कॉपी बनाकर बदलें")}</Button>}
          {locked ? <Link href="/billing/plans" className={buttonVariants()}><Lock />{L("Upgrade to Pro to apply", "लागू करने हेतु प्रो लें")}</Link>
            : <Button disabled={tenant.themeId === theme.id} onClick={async () => { await siteService.applyTheme(tenant.id, theme.id); toast(L("Theme applied", "थीम लागू हुई")); }}>{L("Apply theme", "थीम लागू करें")}</Button>}
        </>} />

      <Tabs defaultValue="preview">
        <TabsList>
          <TabsTrigger value="preview">{L("Preview", "प्रीव्यू")}</TabsTrigger>
          <TabsTrigger value="settings">{L("Settings", "सेटिंग्स")}</TabsTrigger>
          <TabsTrigger value="css">{L("Custom CSS", "कस्टम CSS")}</TabsTrigger>
          <TabsTrigger value="versions">{L("Versions", "वर्ज़न")}</TabsTrigger>
        </TabsList>

        <TabsContent value="preview" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DeviceToggle value={device} onChange={setDevice} />
            <p className="text-xs text-muted">{L("Showing your content with this theme's tokens and default home layout. Unsaved setting changes are included.", "आपकी सामग्री इस थीम के टोकन व डिफ़ॉल्ट होम लेआउट के साथ। बिना सेव बदलाव भी शामिल।")}</p>
          </div>
          <FramePreview device={device} title={L("Theme preview", "थीम प्रीव्यू")} height={760}>
            <RenderBlocks pageType="header" data={header} ctx={ctx} links={customLinksOf(header)} />
            <RenderBlocks pageType="home" data={defaultData(db, tenant, "home", draft.layoutStyle)} ctx={ctx} />
            <RenderBlocks pageType="footer" data={layoutData(db, tenant, "footer")} ctx={ctx} />
          </FramePreview>
        </TabsContent>

        <TabsContent value="settings">
          {readOnly && <p className="mb-4 rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm">{L("Catalogue themes are maintained by KhabarCloud. Create a copy to change colours, fonts and layout — you can still preview changes here.", "कैटलॉग थीम KhabarCloud संभालता है। बदलाव के लिए कॉपी बनाएँ — प्रीव्यू यहाँ देख सकते हैं।")}</p>}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader title={L("Colours", "रंग")} />
              <CardBody className="grid gap-4 sm:grid-cols-2">
                {([["primary", L("Primary", "मुख्य")], ["accent", L("Accent", "सहायक")], ["background", L("Background", "पृष्ठभूमि")], ["text", L("Text", "टेक्स्ट")]] as const).map(([k, label]) => (
                  <Field key={k} label={label} htmlFor={`tok-${k}`}>
                    <div className="flex gap-2">
                      <input type="color" aria-label={`${label} picker`} value={draft.tokens[k]} onChange={(e) => setTok(k, e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded border border-line bg-surface" />
                      <Input id={`tok-${k}`} value={draft.tokens[k]} onChange={(e) => setTok(k, e.target.value)} pattern="#[0-9A-Fa-f]{6}" />
                    </div>
                  </Field>
                ))}
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={L("Typography & layout", "टाइपोग्राफ़ी व लेआउट")} />
              <CardBody className="grid gap-4 sm:grid-cols-2">
                <Field label={L("Heading font", "शीर्षक फ़ॉन्ट")} htmlFor="tok-hf"><Select id="tok-hf" value={draft.tokens.headingFont} onChange={(e) => setTok("headingFont", e.target.value)}>{fontChoices.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</Select></Field>
                <Field label={L("Body font", "मुख्य फ़ॉन्ट")} htmlFor="tok-bf"><Select id="tok-bf" value={draft.tokens.bodyFont} onChange={(e) => setTok("bodyFont", e.target.value)}>{fontChoices.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</Select></Field>
                <Field label={`${L("Corner radius", "कोने की गोलाई")}: ${draft.tokens.radius}px`} htmlFor="tok-r"><input id="tok-r" type="range" min={0} max={16} value={draft.tokens.radius} onChange={(e) => setTok("radius", Number(e.target.value))} className="w-full accent-[var(--color-brand)]" /></Field>
                <Field label={L("Layout style", "लेआउट शैली")} htmlFor="tok-ls"><Select id="tok-ls" value={draft.layoutStyle} onChange={(e) => setDraft({ ...draft, layoutStyle: e.target.value as Theme["layoutStyle"] })}>
                  <option value="classic">{L("Classic newspaper", "क्लासिक अख़बार")}</option><option value="magazine">{L("Magazine", "पत्रिका")}</option><option value="compact">{L("Compact list", "कॉम्पैक्ट सूची")}</option><option value="bold">{L("Bold tabloid", "बोल्ड टैब्लॉइड")}</option>
                </Select></Field>
                <p className="sm:col-span-2 rounded-lg bg-surface-2 p-3 text-lg" style={{ fontFamily: cssFamily(draft.tokens.headingFont) }}>क्षेत्र · त्र · ज्ञ — {L("Devanagari sample", "देवनागरी नमूना")}</p>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={L("Logo", "लोगो")} description={L("PNG, JPG or WebP, up to 200 KB.", "PNG, JPG या WebP, 200 KB तक।")} />
              <CardBody className="flex flex-wrap items-center gap-4">
                <div className="flex h-20 w-48 items-center justify-center rounded-lg border border-dashed border-line" style={{ background: draft.tokens.background }}>
                  {draft.logoDataUrl ? <img src={draft.logoDataUrl} alt={L("Logo preview", "लोगो प्रीव्यू")} className="max-h-16 max-w-44 object-contain" /> : <span className="font-serif text-xl font-black" style={{ color: draft.tokens.primary }}>{tenant.name}</span>}
                </div>
                <div className="space-y-2">
                  <label className={buttonVariants({ variant: "outline", size: "sm" })}><ImageUp />{L("Upload logo", "लोगो अपलोड")}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} /></label>
                  {draft.logoDataUrl && <Button variant="ghost" size="sm" onClick={() => setDraft({ ...draft, logoDataUrl: "" })}>{L("Remove", "हटाएँ")}</Button>}
                  {logoError && <p role="alert" className="text-xs text-danger">{logoError}</p>}
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={L("Save", "सेव")} />
              <CardBody className="space-y-3">
                <Field label={L("Version note", "वर्ज़न नोट")} htmlFor="th-note"><Input id="th-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={L("e.g. Festive colours for Diwali", "जैसे दिवाली के रंग")} /></Field>
                <Button disabled={readOnly} loading={busy} onClick={save}><Save />{L("Save as new version", "नए वर्ज़न के रूप में सेव")}</Button>
              </CardBody>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="css">
          {!pro ? (
            <EmptyState icon={<Lock />} title={L("Custom CSS needs the Pro plan", "कस्टम CSS के लिए प्रो प्लान चाहिए")} description={L("Pro adds premium themes, theme upload and scoped custom CSS.", "प्रो में प्रीमियम थीम, थीम अपलोड और कस्टम CSS मिलते हैं।")} action={<Link href="/billing/plans" className={buttonVariants()}>{L("See plans", "प्लान देखें")}</Link>} />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader title={L("Your CSS", "आपकी CSS")} description={L("Text only. It is sanitised and scoped before it reaches the site; JavaScript is never run.", "केवल टेक्स्ट। साइट तक पहुँचने से पहले साफ़ व सीमित; JavaScript कभी नहीं चलता।")} />
                <CardBody className="space-y-3">
                  <label htmlFor="css-in" className="sr-only">{L("Custom CSS", "कस्टम CSS")}</label>
                  <Textarea id="css-in" value={draft.css} disabled={readOnly} onChange={(e) => setDraft({ ...draft, css: e.target.value })} spellCheck={false} className="min-h-80 font-mono text-xs" placeholder={".lead h3 { letter-spacing: -0.01em }\n@media (max-width: 640px) { .ticker { display: none } }"} />
                  <Progress value={(cssBytes / MAX_CSS_BYTES) * 100} tone={sanitized.tooLarge ? "danger" : "brand"} label={L("CSS size", "CSS आकार")} />
                  <p className="text-xs text-muted">{bytes(cssBytes)} / 100 KB</p>
                  {readOnly ? <Button variant="outline" onClick={customise}><Copy />{L("Customise a copy to add CSS", "CSS के लिए कॉपी बनाएँ")}</Button> : <Button loading={busy} onClick={save}><Save />{L("Save CSS", "CSS सेव करें")}</Button>}
                </CardBody>
              </Card>
              <Card>
                <CardHeader title={L("Sanitised output", "साफ़ किया गया आउटपुट")} description={`.t-${tenant.id}`} />
                <CardBody className="space-y-3">
                  {sanitized.removed.length > 0 && (
                    <ul role="alert" className="space-y-1 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                      {sanitized.removed.map((r, i) => <li key={i}>{L("Removed", "हटाया")} — {r}</li>)}
                    </ul>
                  )}
                  <pre className="max-h-96 overflow-auto rounded-lg bg-surface-2 p-3 font-mono text-xs"><code>{sanitized.css || L("/* nothing yet */", "/* अभी कुछ नहीं */")}</code></pre>
                  <p className="flex items-center gap-1.5 text-xs text-muted"><ShieldCheck className="size-4 text-success" aria-hidden />{L("@import, external url(), expression() and behaviours are stripped; every selector is prefixed.", "@import, बाहरी url(), expression() हटाए जाते हैं; हर सेलेक्टर पर प्रीफ़िक्स।")}</p>
                </CardBody>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="versions">
          <Card>
            <CardHeader title={L("Version history", "वर्ज़न इतिहास")} description={own ? L("Every save keeps the previous version. Rolling back saves the current state first.", "हर सेव पिछला वर्ज़न रखता है। रोलबैक से पहले वर्तमान स्थिति सेव होती है।") : L("Catalogue themes are versioned by KhabarCloud.", "कैटलॉग थीम का वर्ज़न KhabarCloud रखता है।")} />
            <ol className="divide-y divide-line">
              <li className="flex flex-wrap items-center gap-3 px-5 py-3"><Badge tone="success">v{theme.version}</Badge><span className="text-sm">{L("Current version", "वर्तमान वर्ज़न")}</span></li>
              {(theme.history ?? []).map((h) => (
                <li key={`${h.version}-${h.at}`} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <Badge>v{h.version}</Badge>
                  <span className="inline-flex gap-1" aria-hidden>{[h.tokens.primary, h.tokens.accent, h.tokens.background, h.tokens.text].map((c, i) => <span key={i} className="size-4 rounded-full border border-line" style={{ background: c }} />)}</span>
                  <span className="min-w-0 flex-1 text-sm">{h.note} <span className="text-muted">· {dateFmt(h.at, true)} · {h.layoutStyle}</span></span>
                  {own && <Button size="sm" variant="outline" onClick={async () => { await siteService.rollbackTheme(tenant.id, theme.id, h.version); toast(L(`Rolled back to v${h.version}`, `v${h.version} पर रोलबैक`)); }}><RotateCcw />{L("Roll back", "रोलबैक")}</Button>}
                </li>
              ))}
              {!theme.history?.length && <li className="px-5 py-6 text-sm text-muted">{L("No earlier versions yet.", "अभी कोई पुराना वर्ज़न नहीं।")}</li>}
            </ol>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  );
}
