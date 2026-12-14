"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Trash2, AlertTriangle } from "lucide-react";
import { planByCode } from "@khabarcloud/config";
import { Badge, Button, Card, CardBody, CardHeader, Checkbox, Dialog, Field, Input, PageHeader, Select, SimulatedNote, toast } from "@khabarcloud/ui";
import { Guard, StatusBadge } from "@/components/business/common";
import { useCurrent, useSession } from "@/lib/session";
import { useL, dateFmt, downloadText } from "@/lib/i18n";
import { cancelDeletion, exportTenantData, requestDeletion, saveUserExtras, tenantExtras, userExtras } from "@/lib/services/settings";

const reasons = [
  ["Too expensive", "बहुत महँगा"], ["Moving to another platform", "दूसरे प्लेटफ़ॉर्म पर जा रहे हैं"], ["Publication is closing", "प्रकाशन बंद हो रहा है"], ["Missing features", "ज़रूरी फ़ीचर नहीं हैं"], ["Other", "अन्य"],
] as const;

export default function AccountPage() {
  const L = useL();
  const { db, user, tenant, role } = useCurrent();
  const { lang, setLang, theme, setTheme } = useSession();
  const [delOpen, setDelOpen] = React.useState(false);
  const [reason, setReason] = React.useState<string>(reasons[0][0]);
  const [typed, setTyped] = React.useState("");
  const [exported, setExported] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  if (!tenant || !user) return null;
  const tx = tenantExtras(db, tenant.id);
  const ux = userExtras(db, user.id);
  const purgeOn = tx.deletionRequestedAt ? new Date(Date.parse(tx.deletionRequestedAt) + 30 * 86_400_000).toISOString() : null;

  const doExport = () => {
    downloadText(`${tenant.slug}-export-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(exportTenantData(db, tenant.id), null, 2), "application/json");
    setExported(true);
    toast(L("Export downloaded", "एक्सपोर्ट डाउनलोड हुआ"), { description: L("JSON of all articles, editions, ads, billing and settings for this publication.", "इस प्रकाशन की सभी ख़बरें, संस्करण, विज्ञापन, बिलिंग व सेटिंग्स का JSON।") });
  };
  const doDelete = async () => {
    setBusy(true);
    await requestDeletion(tenant.id, reason, user.name);
    setBusy(false); setDelOpen(false); setTyped("");
    toast(L("Deletion scheduled in 30 days", "30 दिन में हटाना निर्धारित"), { tone: "info" });
  };
  const savePref = async (patch: Parameters<typeof saveUserExtras>[1]) => { await saveUserExtras(user.id, patch); toast(L("Preference saved", "प्राथमिकता सेव हुई")); };

  return (
    <Guard perm="settings.manage">
      <PageHeader title={L("Account & preferences", "खाता व प्राथमिकताएँ")} description={L("Account details, how the studio behaves for you, and your data.", "खाते का विवरण, स्टूडियो की प्राथमिकताएँ और आपका डेटा।")} />
      {tx.deletionRequestedAt && purgeOn && (
        <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <p className="flex-1">{L(`Account deletion requested. The site goes offline now in production and everything is purged on ${dateFmt(purgeOn)} (30-day soft delete). You can cancel until then.`, `खाता हटाने का अनुरोध दर्ज है। ${dateFmt(purgeOn)} को सब कुछ स्थायी रूप से हटेगा (30 दिन का सॉफ़्ट डिलीट)। तब तक रद्द कर सकते हैं।`)}</p>
          <Button variant="outline" size="sm" onClick={async () => { await cancelDeletion(tenant.id, user.name); toast(L("Deletion cancelled", "हटाना रद्द हुआ")); }}>{L("Cancel deletion", "हटाना रद्द करें")}</Button>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={L("Account", "खाता")} />
          <CardBody>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
              <dt className="text-muted">{L("Account ID", "खाता आईडी")}</dt><dd className="font-mono text-xs">{tenant.id}</dd>
              <dt className="text-muted">{L("Owner", "मालिक")}</dt><dd>{db.users.find((u) => db.members.some((m) => m.tenantId === tenant.id && m.userId === u.id && m.role === "owner"))?.name ?? "—"}</dd>
              <dt className="text-muted">{L("Created", "बनाया गया")}</dt><dd>{dateFmt(tenant.createdAt)}</dd>
              <dt className="text-muted">{L("Plan", "प्लान")}</dt><dd className="flex items-center gap-2">{planByCode(tenant.plan).name} <Link href="/billing" className="text-brand underline">{L("Manage", "प्रबंधित करें")}</Link></dd>
              <dt className="text-muted">{L("Status", "स्थिति")}</dt><dd><StatusBadge status={tenant.status} /></dd>
              <dt className="text-muted">{L("Data region", "डेटा क्षेत्र")}</dt><dd>{L("India (Mumbai)", "भारत (मुंबई)")}</dd>
            </dl>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Preferences", "प्राथमिकताएँ")} description={L("Only affect your own studio view.", "सिर्फ़ आपके स्टूडियो पर लागू।")} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field label={L("Studio language", "स्टूडियो भाषा")} htmlFor="pref-lang">
              <Select id="pref-lang" value={lang} onChange={(e) => { setLang(e.target.value as "en" | "hi"); toast(e.target.value === "hi" ? "भाषा बदली" : "Language changed"); }}>
                <option value="en">English</option><option value="hi">हिन्दी</option>
              </Select>
            </Field>
            <Field label={L("Theme", "थीम")} htmlFor="pref-theme">
              <Select id="pref-theme" value={theme} onChange={(e) => setTheme(e.target.value as "light" | "dark")}>
                <option value="light">{L("Light", "लाइट")}</option><option value="dark">{L("Dark", "डार्क")}</option>
              </Select>
            </Field>
            <Field label={L("Date format", "तारीख़ प्रारूप")} htmlFor="pref-date">
              <Select id="pref-date" value={ux.dateFormat} onChange={(e) => savePref({ dateFormat: e.target.value as "dd-mm-yyyy" | "d-mmm-yyyy" })}>
                <option value="d-mmm-yyyy">10 Dec 2026</option><option value="dd-mm-yyyy">10-12-2026</option>
              </Select>
            </Field>
            <Field label={L("Open after sign-in", "लॉगिन के बाद खोलें")} htmlFor="pref-landing">
              <Select id="pref-landing" value={ux.landing} onChange={(e) => savePref({ landing: e.target.value })}>
                <option value="/dashboard">{L("Dashboard", "डैशबोर्ड")}</option><option value="/articles">{L("Articles", "ख़बरें")}</option><option value="/epaper">{L("E-paper", "ई-पेपर")}</option><option value="/analytics">{L("Analytics", "एनालिटिक्स")}</option>
              </Select>
            </Field>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Export your data", "अपना डेटा एक्सपोर्ट करें")} description={L("Always available, on every plan — even after cancelling.", "हर प्लान पर हमेशा उपलब्ध — रद्द करने के बाद भी।")} />
          <CardBody className="space-y-3 text-sm">
            <p className="text-muted">{L("Downloads a JSON file with articles, categories, e-paper editions, ads, invoices, team and settings. Media files come as a separate zip in production.", "ख़बरें, श्रेणियाँ, ई-पेपर, विज्ञापन, इनवॉइस, टीम व सेटिंग्स की JSON फ़ाइल। मीडिया फ़ाइलें प्रोडक्शन में अलग ज़िप में।")}</p>
            <div className="flex flex-wrap items-center gap-3"><Button variant="outline" onClick={doExport}><Download aria-hidden />{L("Download JSON export", "JSON एक्सपोर्ट डाउनलोड करें")}</Button><SimulatedNote /></div>
          </CardBody>
        </Card>
        <Card className="border-red-200 dark:border-red-900">
          <CardHeader title={<span className="text-danger">{L("Delete publication", "प्रकाशन हटाएँ")}</span>} description={L("Owner only. 30-day soft delete, then permanent purge (DPDP).", "सिर्फ़ मालिक। 30 दिन सॉफ़्ट डिलीट, फिर स्थायी रूप से हटाना (DPDP)।")} />
          <CardBody className="space-y-3 text-sm">
            <p className="text-muted">{L("The website, e-paper and studio access stop. Within 30 days you can restore everything; after that articles, media and invoices are purged from our database and storage.", "वेबसाइट, ई-पेपर और स्टूडियो बंद होंगे। 30 दिन तक सब वापस ला सकते हैं; उसके बाद सब स्थायी रूप से हटेगा।")}</p>
            <Button variant="danger" onClick={() => setDelOpen(true)} disabled={role !== "owner" || !!tx.deletionRequestedAt}><Trash2 aria-hidden />{L("Delete this publication", "यह प्रकाशन हटाएँ")}</Button>
            {role !== "owner" && <p className="text-xs text-muted">{L("Only the owner can delete the publication.", "सिर्फ़ मालिक प्रकाशन हटा सकते हैं।")}</p>}
          </CardBody>
        </Card>
      </div>
      <Dialog open={delOpen} onOpenChange={setDelOpen} title={L("Delete this publication?", "यह प्रकाशन हटाएँ?")} description={L("This schedules deletion. You have 30 days to change your mind.", "हटाना निर्धारित होगा। 30 दिन में मन बदल सकते हैं।")}
        footer={<><Button variant="outline" onClick={() => setDelOpen(false)}>{L("Keep publication", "प्रकाशन रखें")}</Button><Button variant="danger" loading={busy} disabled={typed !== tenant.slug || !exported} onClick={doDelete}>{L("Schedule deletion", "हटाना निर्धारित करें")}</Button></>}>
        <div className="space-y-4">
          <Field label={L("Why are you leaving?", "आप क्यों जा रहे हैं?")} htmlFor="del-reason">
            <Select id="del-reason" value={reason} onChange={(e) => setReason(e.target.value)}>{reasons.map(([en, hi]) => <option key={en} value={en}>{L(en, hi)}</option>)}</Select>
          </Field>
          <div className="space-y-2">
            <Checkbox id="del-export" checked={exported} onChange={(v) => { if (v) doExport(); else setExported(false); }} label={L("Download my data export first (required)", "पहले मेरा डेटा एक्सपोर्ट डाउनलोड करें (ज़रूरी)")} />
          </div>
          <Field label={<>{L("Type the site address to confirm:", "पुष्टि के लिए साइट पता लिखें:")} <Badge className="font-mono">{tenant.slug}</Badge></>} htmlFor="del-confirm">
            <Input id="del-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </Field>
        </div>
      </Dialog>
    </Guard>
  );
}
