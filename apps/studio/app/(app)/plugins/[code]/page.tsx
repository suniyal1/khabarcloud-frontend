"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertOctagon, ArrowLeft, Download, Lock, Power, RotateCcw, Star, Trash2 } from "lucide-react";
import { planAtLeast, planByCode } from "@khabarcloud/config";
import type { PluginDef, PluginInstall } from "@khabarcloud/mock-data";
import {
  Badge, Button, Card, CardBody, CardHeader, Checkbox, Dialog, EmptyState, Field, Input, PageHeader, Select, SimulatedNote, StatCard, Switch,
  Table, Tabs, TabsContent, TabsList, TabsTrigger, Td, Th, toast,
} from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { PluginPreview, hostedBundles } from "@/components/business/plugins/plugin-preview";
import { useCurrent } from "@/lib/session";
import { compact, dateFmt, num, useL } from "@/lib/i18n";
import { errorLogs, installPlugin, releases, savePluginSettings, setPluginEnabled, setPluginVersion, uninstallPlugin } from "@/lib/services/plugins";

const permText: Record<string, [string, string]> = {
  "articles:read": ["Read your published articles (titles, links, dates)", "आपकी प्रकाशित ख़बरें पढ़ना (शीर्षक, लिंक, तारीख़)"],
  "theme:read": ["Read your theme colours and fonts", "आपकी थीम के रंग व फ़ॉन्ट पढ़ना"],
  "editions:read": ["Read your latest e-paper edition", "आपका नवीनतम ई-पेपर संस्करण पढ़ना"],
  "settings:read": ["Read this plugin's own settings", "इस प्लगइन की अपनी सेटिंग्स पढ़ना"],
  "articles:write": ["Create and edit articles", "ख़बरें बनाना व संपादित करना"],
};

export default function PluginDetail() {
  const { code } = useParams<{ code: string }>();
  const { db, tenant, user } = useCurrent();
  const L = useL();
  const router = useRouter();
  const [consent, setConsent] = React.useState(false);
  const [agree, setAgree] = React.useState(false);
  const [confirm, setConfirm] = React.useState<null | "uninstall" | "kill">(null);
  const [busy, setBusy] = React.useState(false);
  if (!tenant) return null;
  const def = db.plugins.find((p) => p.code === code);
  if (!def) return <EmptyState title={L("Plugin not found", "प्लगइन नहीं मिला")} action={<Link href="/plugins" className="text-brand underline">{L("Back to catalogue", "कैटलॉग पर लौटें")}</Link>} />;
  const inst = db.pluginInstalls.find((i) => i.tenantId === tenant.id && i.code === code);
  const locked = !planAtLeast(tenant.plan, def.minPlan);
  const health = !inst ? null : !inst.enabled ? "disabled" : inst.errors24h > 5 ? "failing" : "active";

  const run = async (fn: () => Promise<unknown>, msg: string) => { setBusy(true); try { await fn(); toast(msg); } catch (e) { toast(L("Action failed", "कार्रवाई विफल"), { tone: "error", description: e instanceof Error ? e.message : undefined }); } finally { setBusy(false); } };

  return (
    <>
      <Link href="/plugins" className="mb-3 inline-flex min-h-10 items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />{L("All plugins", "सभी प्लगइन")}</Link>
      <PageHeader title={def.name} eyebrow={`${def.level} · ${def.publisher}`}
        description={def.description}
        actions={!inst ? (
          locked ? <Link href="/billing/plans" className="inline-flex h-10 items-center gap-2 rounded-lg bg-navy px-4 text-sm font-medium text-white"><Lock className="size-4" aria-hidden />{L(`Upgrade to ${planByCode(def.minPlan).name}`, `${planByCode(def.minPlan).name} पर अपग्रेड करें`)}</Link>
            : <Button onClick={() => { setAgree(false); setConsent(true); }}><Download aria-hidden />{L("Install", "इंस्टॉल करें")}</Button>
        ) : (
          <>
            <div className="flex min-h-10 items-center gap-2 rounded-lg border border-line px-3">
              <Switch checked={inst.enabled} disabled={busy} label={L("Plugin active", "प्लगइन सक्रिय")} onCheckedChange={(v) => run(() => setPluginEnabled(tenant.id, def.code, v, user?.id), v ? L("Plugin activated", "प्लगइन सक्रिय किया") : L("Plugin deactivated", "प्लगइन निष्क्रिय किया"))} />
              <span className="text-sm">{inst.enabled ? L("Active", "सक्रिय") : L("Inactive", "निष्क्रिय")}</span>
            </div>
            {def.level !== "built-in" && <Button variant="danger" onClick={() => setConfirm("kill")} disabled={!inst.enabled}><Power aria-hidden />{L("Kill switch", "किल स्विच")}</Button>}
            <Button variant="outline" onClick={() => setConfirm("uninstall")}><Trash2 aria-hidden />{L("Uninstall", "अनइंस्टॉल")}</Button>
          </>
        )} />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={L("Status", "स्थिति")} value={health ? <StatusBadge status={health} className="text-sm" /> : <span className="text-base text-muted">{L("Not installed", "इंस्टॉल नहीं")}</span>} />
        <StatCard label={L("Calls (24 h)", "कॉल (24 घंटे)")} value={inst ? compact(inst.calls24h) : "—"} />
        <StatCard label={L("p95 latency", "p95 लेटेंसी")} value={inst ? `${inst.p95ms} ms` : "—"} />
        <StatCard label={L("Errors (24 h)", "त्रुटियाँ (24 घंटे)")} value={inst ? num(inst.errors24h) : "—"} />
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">{L("Overview", "अवलोकन")}</TabsTrigger>
          <TabsTrigger value="settings">{L("Settings", "सेटिंग्स")}</TabsTrigger>
          <TabsTrigger value="versions">{L("Versions", "संस्करण")}</TabsTrigger>
          <TabsTrigger value="logs">{L("Usage & errors", "उपयोग व त्रुटियाँ")}</TabsTrigger>
          {def.level !== "built-in" && <TabsTrigger value="preview">{L("Preview", "पूर्वावलोकन")}</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title={L("Permissions", "अनुमतियाँ")} description={L("Every call from the plugin is checked against this list.", "प्लगइन की हर कॉल इस सूची से जाँची जाती है।")} />
              <CardBody><PermissionList def={def} /></CardBody>
            </Card>
            <Card>
              <CardHeader title={L("Details", "विवरण")} />
              <CardBody>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-muted">{L("Publisher", "प्रकाशक")}</dt><dd>{def.publisher}</dd>
                  <dt className="text-muted">{L("Version", "संस्करण")}</dt><dd>{inst?.version ?? def.version}</dd>
                  <dt className="text-muted">{L("Minimum plan", "न्यूनतम प्लान")}</dt><dd>{planByCode(def.minPlan).name}</dd>
                  <dt className="text-muted">{L("Slots", "स्लॉट")}</dt><dd className="flex flex-wrap gap-1">{def.slots.map((s) => <Badge key={s}>{s}</Badge>)}</dd>
                  <dt className="text-muted">{L("Rating", "रेटिंग")}</dt><dd className="inline-flex items-center gap-1">{def.rating > 0 ? <><Star className="size-4 fill-amber text-amber" aria-hidden />{def.rating.toFixed(1)} / 5</> : L("Not rated (private)", "रेटिंग नहीं (निजी)")}</dd>
                  <dt className="text-muted">{L("Installs", "इंस्टॉल")}</dt><dd>{num(def.installs)}</dd>
                  {inst && <><dt className="text-muted">{L("Installed", "इंस्टॉल हुआ")}</dt><dd>{dateFmt(inst.installedAt)}</dd></>}
                  <dt className="text-muted">{L("Runs on", "कहाँ चलता है")}</dt>
                  <dd>{def.level === "built-in" ? L("Rendered by KhabarCloud (no third-party code)", "KhabarCloud द्वारा (कोई बाहरी कोड नहीं)") : L("Sandboxed iframe on the plugin origin", "प्लगइन ऑरिजिन पर सैंडबॉक्स iframe")}</dd>
                </dl>
              </CardBody>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="settings">
          {!inst ? <EmptyState title={L("Install the plugin to change its settings", "सेटिंग्स बदलने के लिए प्लगइन इंस्टॉल करें")} /> : <SettingsForm def={def} inst={inst} />}
        </TabsContent>

        <TabsContent value="versions">
          <Card>
            <CardHeader title={L("Version management", "संस्करण प्रबंधन")} description={inst ? L(`Running ${inst.version}`, `चल रहा संस्करण ${inst.version}`) : undefined} />
            <ul className="divide-y divide-line">
              {releases(def).map((r) => (
                <li key={r.version} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="font-medium">v{r.version} {r.latest && <Badge tone="info">{L("Update available", "अपडेट उपलब्ध")}</Badge>} {inst?.version === r.version && <Badge tone="success">{L("Installed", "इंस्टॉल")}</Badge>}</p>
                    <p className="text-xs text-muted">{dateFmt(r.date)}</p>
                    <p className="mt-1 text-sm">{r.notes}</p>
                  </div>
                  {inst && inst.version !== r.version && (
                    <Button size="sm" variant={r.latest ? "primary" : "outline"} loading={busy}
                      onClick={() => run(() => setPluginVersion(tenant.id, def.code, r.version, user?.id), r.latest ? L(`Updated to v${r.version}`, `v${r.version} पर अपडेट किया`) : L(`Rolled back to v${r.version}`, `v${r.version} पर वापस किया`))}>
                      {r.latest ? L("Update", "अपडेट करें") : <><RotateCcw aria-hidden />{L("Roll back", "वापस करें")}</>}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </TabsContent>

        <TabsContent value="logs">
          {!inst ? <EmptyState title={L("No usage yet", "अभी कोई उपयोग नहीं")} /> : (
            <Card>
              <CardHeader title={L("Error log (last 24 h)", "त्रुटि लॉग (पिछले 24 घंटे)")} description={L(`${num(inst.calls24h)} calls · p95 ${inst.p95ms} ms · ${inst.errors24h} errors`, `${num(inst.calls24h)} कॉल · p95 ${inst.p95ms} ms · ${inst.errors24h} त्रुटियाँ`)} />
              {inst.errors24h === 0 ? <CardBody><EmptyState title={L("No errors in the last 24 hours", "पिछले 24 घंटे में कोई त्रुटि नहीं")} /></CardBody> : (
                <Table caption={L("Plugin error log", "प्लगइन त्रुटि लॉग")}>
                  <thead><tr><Th>{L("Time", "समय")}</Th><Th>{L("Level", "स्तर")}</Th><Th>{L("Message", "संदेश")}</Th></tr></thead>
                  <tbody>{errorLogs(def.code, inst.errors24h).map((e) => (
                    <tr key={e.id}><Td className="whitespace-nowrap">{dateFmt(e.at, true)}</Td><Td><Badge tone={e.level === "error" ? "danger" : "warning"}>{e.level}</Badge></Td><Td className="font-mono text-xs">{e.message}</Td></tr>
                  ))}</tbody>
                </Table>
              )}
            </Card>
          )}
        </TabsContent>

        {def.level !== "built-in" && (
          <TabsContent value="preview">
            {!inst ? <EmptyState title={L("Install to preview", "पूर्वावलोकन के लिए इंस्टॉल करें")} />
              : !inst.enabled ? <EmptyState icon={<Power />} title={L("Plugin is disabled", "प्लगइन बंद है")} description={L("Disabled plugins are never loaded.", "बंद प्लगइन कभी लोड नहीं होते।")} />
              : !hostedBundles.includes(def.code) ? <EmptyState title={L("No bundle on the local plugin host", "लोकल प्लगइन होस्ट पर बंडल नहीं")} description={L("The demo host serves mandi-bhav and election-board.", "डेमो होस्ट mandi-bhav और election-board चलाता है।")} />
              : <PluginPreview def={def} install={inst} />}
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={consent} onOpenChange={setConsent} title={L(`Install ${def.name}?`, `${def.name} इंस्टॉल करें?`)}
        description={L(`${def.publisher} is asking for these permissions on ${tenant.nameLatin}.`, `${def.publisher} ${tenant.name} पर ये अनुमतियाँ माँग रहा है।`)}
        footer={<><Button variant="outline" onClick={() => setConsent(false)}>{L("Cancel", "रद्द करें")}</Button>
          <Button disabled={!agree} loading={busy} onClick={() => run(async () => { await installPlugin(tenant.id, def.code, user?.id); setConsent(false); }, L("Plugin installed and active", "प्लगइन इंस्टॉल व सक्रिय"))}>{L("Approve & install", "स्वीकृत करें व इंस्टॉल")}</Button></>}>
        <PermissionList def={def} />
        <p className="mt-3 text-sm text-muted">{L("The plugin never sees reader cookies, your studio session or other publications' data. You can disable it at any time.", "प्लगइन पाठकों की कुकी, आपका स्टूडियो सेशन या अन्य प्रकाशनों का डेटा कभी नहीं देखता। आप इसे कभी भी बंद कर सकते हैं।")}</p>
        <div className="mt-3"><Checkbox id="consent" checked={agree} onChange={setAgree} label={L("I approve these permissions", "मैं ये अनुमतियाँ स्वीकृत करता/करती हूँ")} /></div>
      </Dialog>

      <Dialog open={confirm !== null} onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "kill" ? L("Activate kill switch?", "किल स्विच चालू करें?") : L(`Uninstall ${def.name}?`, `${def.name} अनइंस्टॉल करें?`)}
        description={confirm === "kill" ? L("The plugin is unloaded from every page within seconds and stays off until you re-activate it. This is logged in the audit log.", "प्लगइन कुछ सेकंड में हर पेज से हट जाएगा और दोबारा चालू करने तक बंद रहेगा। यह ऑडिट लॉग में दर्ज होगा।") : L("Its settings are removed. Content it created on your site is not touched.", "इसकी सेटिंग्स हटेंगी। साइट पर बनी सामग्री नहीं हटेगी।")}
        footer={<><Button variant="outline" onClick={() => setConfirm(null)}>{L("Cancel", "रद्द करें")}</Button>
          <Button variant="danger" loading={busy} onClick={() => confirm === "kill"
            ? run(async () => { await setPluginEnabled(tenant.id, def.code, false, user?.id, true); setConfirm(null); }, L("Kill switch active — plugin unloaded", "किल स्विच चालू — प्लगइन हटाया"))
            : run(async () => { await uninstallPlugin(tenant.id, def.code, user?.id); setConfirm(null); router.push("/plugins"); }, L("Plugin uninstalled", "प्लगइन अनइंस्टॉल किया"))}>
            {confirm === "kill" ? <><AlertOctagon aria-hidden />{L("Disable now", "अभी बंद करें")}</> : L("Uninstall", "अनइंस्टॉल")}
          </Button></>} />
    </>
  );
}

function PermissionList({ def }: { def: PluginDef }) {
  const L = useL();
  if (!def.permissions.length) return <p className="text-sm text-muted">{L("No data access requested.", "कोई डेटा अनुमति नहीं माँगी गई।")}</p>;
  return (
    <ul className="space-y-2">
      {def.permissions.map((p) => {
        const t = permText[p];
        return (
          <li key={p} className="flex items-start gap-2 text-sm">
            <code className="mt-0.5 rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">{p}</code>
            <span>{t ? L(t[0], t[1]) : L("Unknown permission — will be denied by the host", "अज्ञात अनुमति — होस्ट द्वारा अस्वीकृत होगी")}</span>
          </li>
        );
      })}
    </ul>
  );
}

function SettingsForm({ def, inst }: { def: PluginDef; inst: PluginInstall }) {
  const L = useL();
  const [values, setValues] = React.useState(inst.settings);
  const [busy, setBusy] = React.useState(false);
  if (!def.settingsSchema.length) return <EmptyState title={L("This plugin has no settings", "इस प्लगइन की कोई सेटिंग नहीं")} />;
  const set = (k: string, v: string | number | boolean) => setValues((s) => ({ ...s, [k]: v }));
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await savePluginSettings(inst.tenantId, inst.code, values);
    setBusy(false);
    toast(L("Settings saved", "सेटिंग्स सहेजी गईं"));
  };
  return (
    <Card>
      <CardHeader title={L("Plugin settings", "प्लगइन सेटिंग्स")} description={L("Generated from the plugin's settings schema.", "प्लगइन के सेटिंग स्कीमा से बना फ़ॉर्म।")} />
      <CardBody>
        <form onSubmit={save} className="grid max-w-xl gap-4">
          {def.settingsSchema.map((s) => {
            const id = `set-${s.key}`;
            const v = values[s.key] ?? s.default;
            if (s.type === "boolean") return (
              <div key={s.key} className="flex min-h-10 items-center justify-between gap-3">
                <label htmlFor={id} className="text-sm font-medium">{s.label}</label>
                <Switch id={id} checked={Boolean(v)} onCheckedChange={(x) => set(s.key, x)} label={s.label} />
              </div>
            );
            return (
              <Field key={s.key} label={s.label} htmlFor={id}>
                {s.type === "select" ? (
                  <Select id={id} value={String(v)} onChange={(e) => set(s.key, e.target.value)}>{s.options?.map((o) => <option key={o}>{o}</option>)}</Select>
                ) : (
                  <Input id={id} type={s.type === "number" ? "number" : "text"} value={String(v)} required onChange={(e) => set(s.key, s.type === "number" ? Number(e.target.value) : e.target.value)} />
                )}
              </Field>
            );
          })}
          <div className="flex flex-wrap items-center gap-3"><Button type="submit" loading={busy}>{L("Save settings", "सेटिंग्स सहेजें")}</Button><SimulatedNote /></div>
        </form>
      </CardBody>
    </Card>
  );
}
