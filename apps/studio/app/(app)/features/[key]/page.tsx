"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Eye, History, Lock, RotateCcw, X } from "lucide-react";
import { planAtLeast, planByCode, roles, type Role } from "@khabarcloud/config";
import { Badge, Button, Card, CardBody, CardHeader, Checkbox, EmptyState, Field, Input, PageHeader, Select, SimulatedNote, Switch, Table, Td, Th, toast } from "@khabarcloud/ui";
import { Guard, StatusBadge, NOW_ISO } from "@/components/business/common";
import { evaluate, ruleJson, ruleOf, type FeatureWithDraft, type Reader, type Rule } from "@/components/business/features/rule";
import { useCurrent } from "@/lib/session";
import { editableBy } from "@/lib/services/settings";
import { useL, dateFmt } from "@/lib/i18n";
import { featureService } from "@/lib/services/features";

const placementOptions = ["header-badge", "home-hero", "home-top", "home-sidebar", "article-sidebar", "article-bottom", "category-bottom", "root-mini-player"];
const devices = ["mobile", "desktop", "tablet"] as const;
const langs = [{ code: "hi-IN", label: "हिन्दी" }, { code: "en-IN", label: "English" }];

export default function FeatureDetailPage() {
  return <Guard perm="features.manage"><Editor /></Guard>;
}

function Editor() {
  const L = useL();
  const { key } = useParams<{ key: string }>();
  const { db, tenant, user, role, can } = useCurrent();
  const f = db.features.find((x) => x.tenantId === tenant?.id && x.key === key) as FeatureWithDraft | undefined;
  const [rule, setRule] = React.useState<Rule | null>(null);
  const [busy, setBusy] = React.useState<string | null>(null);
  const [summary, setSummary] = React.useState("");
  const [reader, setReader] = React.useState<Reader>({ city: "Indore", device: "mobile", language: "hi-IN", subscriber: true, date: NOW_ISO.slice(0, 10), time: "19:30" });

  // Load the saved draft (or the live rule) once per feature.
  React.useEffect(() => { if (f) setRule(structuredClone(f.draft ?? ruleOf(f))); }, [f?.key, f?.version, f?.status]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes

  if (!tenant || !user) return null;
  if (!f) return <EmptyState title={L("Feature not found", "फ़ीचर नहीं मिला")} action={<Link href="/features" className="text-brand underline">{L("Back to features", "फ़ीचर पर वापस")}</Link>} />;
  if (!rule) return null;

  const allowed = planAtLeast(tenant.plan, f.minPlan);
  const canEdit = allowed && editableBy(f.editRoles, role, can);
  const set = (patch: Partial<Rule>) => setRule({ ...rule, ...patch });
  const aud = (patch: Partial<Rule["audience"]>) => set({ audience: { ...rule.audience, ...patch } });
  const sch = (patch: Partial<Rule["schedule"]>) => set({ schedule: { ...rule.schedule, ...patch } });
  const toggleIn = <T,>(list: T[], v: T, on: boolean) => (on ? [...new Set([...list, v])] : list.filter((x) => x !== v));
  const [from = "", to = ""] = (rule.schedule.daily ?? "").split("-");
  const result = evaluate(rule, reader);
  const dirty = JSON.stringify(rule) !== JSON.stringify(f.draft ?? ruleOf(f));

  const run = async (name: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(name);
    try { await fn(); toast(ok); } catch (e) { toast(L("Action failed", "कार्रवाई विफल"), { tone: "error", description: e instanceof Error ? e.message : undefined }); } finally { setBusy(null); }
  };

  return (
    <>
      <Link href="/features" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />{L("All features", "सभी फ़ीचर")}</Link>
      <PageHeader title={f.name} eyebrow={L("Feature rule", "फ़ीचर नियम")}
        description={<span className="flex flex-wrap items-center gap-2">v{f.version} · <StatusBadge status={f.draft ? "draft" : "published"} /> <Badge>{planByCode(f.minPlan).name}+</Badge> {L("Published", "प्रकाशित")} {dateFmt(f.publishedAt, true)}</span>}
        actions={canEdit && (
          <>
            <Button variant="outline" disabled={!dirty} loading={busy === "draft"} onClick={() => run("draft", () => featureService.saveDraft(tenant.id, f.key, rule), L("Draft saved", "ड्राफ़्ट सहेजा"))}>{L("Save draft", "ड्राफ़्ट सहेजें")}</Button>
            {f.draft && <Button variant="ghost" loading={busy === "discard"} onClick={() => run("discard", () => featureService.discardDraft(tenant.id, f.key), L("Draft discarded", "ड्राफ़्ट हटाया"))}>{L("Discard draft", "ड्राफ़्ट हटाएँ")}</Button>}
          </>
        )} />

      {!allowed && <p role="alert" className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"><Lock className="size-4" aria-hidden />{L(`Needs the ${planByCode(f.minPlan).name} plan.`, `${planByCode(f.minPlan).name} प्लान चाहिए।`)} <Link className="font-semibold underline" href="/billing/plans">{L("See plans", "प्लान देखें")}</Link></p>}
      {allowed && !canEdit && <p role="alert" className="mb-4 rounded-lg border border-line bg-surface-2 p-3 text-sm">{L(`Read-only: only ${f.editRoles.join(", ")} can edit this feature.`, `केवल पढ़ने के लिए: इसे ${f.editRoles.join(", ")} ही बदल सकते हैं।`)}</p>}

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <fieldset disabled={!canEdit} className="min-w-0 space-y-6">
          <Card>
            <CardHeader title={L("On/off & placements", "चालू/बंद व स्थान")} />
            <CardBody className="space-y-4">
              <div className="flex items-center gap-3"><Switch id="enabled" checked={rule.enabled} disabled={!canEdit} onCheckedChange={(v) => set({ enabled: v })} label={L("Enabled", "चालू")} /><label htmlFor="enabled" className="text-sm font-medium">{rule.enabled ? L("Enabled", "चालू") : L("Disabled", "बंद")}</label></div>
              <div className="grid gap-1 sm:grid-cols-2">{placementOptions.map((p) => <Checkbox key={p} id={`pl-${p}`} checked={rule.placements.includes(p)} onChange={(v) => set({ placements: toggleIn(rule.placements, p, v) })} label={p} />)}</div>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={L("Audience", "दर्शक")} description={L("Leave a list empty to include everyone.", "सभी को शामिल करने के लिए सूची ख़ाली छोड़ें।")} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Field label={L("Cities (comma separated)", "शहर (अल्पविराम से)")} htmlFor="cities" className="sm:col-span-2" hint="indore, bhopal">
                <Input id="cities" value={rule.audience.cities.join(", ")} onChange={(e) => aud({ cities: e.target.value.split(",").map((c) => c.trim().toLowerCase()).filter(Boolean) })} />
              </Field>
              <fieldset><legend className="mb-1 text-sm font-medium">{L("Devices", "डिवाइस")}</legend>{devices.map((d) => <div key={d}><Checkbox id={`dev-${d}`} checked={rule.audience.devices.includes(d)} onChange={(v) => aud({ devices: toggleIn(rule.audience.devices, d, v) })} label={d} /></div>)}</fieldset>
              <fieldset><legend className="mb-1 text-sm font-medium">{L("Languages", "भाषाएँ")}</legend>{langs.map((l) => <div key={l.code}><Checkbox id={`lang-${l.code}`} checked={rule.audience.languages.includes(l.code)} onChange={(v) => aud({ languages: toggleIn(rule.audience.languages, l.code, v) })} label={l.label} /></div>)}</fieldset>
              <Field label={L("Subscriber visibility", "सब्सक्राइबर दृश्यता")} htmlFor="subs">
                <Select id="subs" value={rule.audience.subscribers} onChange={(e) => aud({ subscribers: e.target.value as Rule["audience"]["subscribers"] })}>
                  <option value="all">{L("Everyone", "सभी")}</option><option value="subscribers">{L("Subscribers only", "केवल सब्सक्राइबर")}</option><option value="non-subscribers">{L("Non-subscribers only", "केवल ग़ैर-सब्सक्राइबर")}</option>
                </Select>
              </Field>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={L("Schedule", "समय-सारणी")} />
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 sm:col-span-2"><Switch id="daily" checked={!!rule.schedule.daily} disabled={!canEdit} onCheckedChange={(v) => sch({ daily: v ? "19:00-21:00" : null })} label={L("Daily window", "दैनिक समय")} /><label htmlFor="daily" className="text-sm">{L("Only show during a daily time window", "केवल तय दैनिक समय में दिखाएँ")}</label></div>
              {rule.schedule.daily && <>
                <Field label={L("From", "से")} htmlFor="tf"><Input id="tf" type="time" value={from} onChange={(e) => sch({ daily: `${e.target.value}-${to}` })} /></Field>
                <Field label={L("To", "तक")} htmlFor="tt"><Input id="tt" type="time" value={to} onChange={(e) => sch({ daily: `${from}-${e.target.value}` })} /></Field>
              </>}
              <Field label={L("Time zone", "समय क्षेत्र")} htmlFor="tz"><Select id="tz" value={rule.schedule.tz} onChange={(e) => sch({ tz: e.target.value })}><option>Asia/Kolkata</option><option>Asia/Dubai</option><option>Europe/London</option><option>UTC</option></Select></Field>
              <div />
              <Field label={L("Start date", "आरंभ तिथि")} htmlFor="df"><Input id="df" type="date" value={rule.schedule.from ?? ""} onChange={(e) => sch({ from: e.target.value || null })} /></Field>
              <Field label={L("End date", "अंतिम तिथि")} htmlFor="dt" error={rule.schedule.from && rule.schedule.to && rule.schedule.to < rule.schedule.from ? L("End date is before the start date", "अंतिम तिथि आरंभ से पहले है") : undefined}><Input id="dt" type="date" value={rule.schedule.to ?? ""} onChange={(e) => sch({ to: e.target.value || null })} /></Field>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={L("Who can edit", "कौन बदल सकता है")} description={L("Every change is written to the audit log.", "हर बदलाव ऑडिट लॉग में दर्ज होता है।")} />
            <CardBody className="grid gap-1 sm:grid-cols-3">{roles.map((r) => <Checkbox key={r.code} id={`role-${r.code}`} checked={rule.editRoles.includes(r.code)} onChange={(v) => set({ editRoles: toggleIn<Role>(rule.editRoles, r.code, v) })} label={L(r.label, r.labelHi)} />)}</CardBody>
          </Card>
        </fieldset>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title={<span className="inline-flex items-center gap-2"><Eye className="size-4" aria-hidden />{L("Preview as reader", "पाठक के रूप में देखें")}</span>} description={L("Evaluates the draft rule.", "ड्राफ़्ट नियम की जाँच।")} />
            <CardBody className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label={L("City", "शहर")} htmlFor="rc"><Input id="rc" value={reader.city} onChange={(e) => setReader({ ...reader, city: e.target.value })} /></Field>
                <Field label={L("Device", "डिवाइस")} htmlFor="rd"><Select id="rd" value={reader.device} onChange={(e) => setReader({ ...reader, device: e.target.value as Reader["device"] })}>{devices.map((d) => <option key={d}>{d}</option>)}</Select></Field>
                <Field label={L("Language", "भाषा")} htmlFor="rl"><Select id="rl" value={reader.language} onChange={(e) => setReader({ ...reader, language: e.target.value })}>{langs.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</Select></Field>
                <Field label={L("Reader", "पाठक")} htmlFor="rs"><Select id="rs" value={reader.subscriber ? "1" : "0"} onChange={(e) => setReader({ ...reader, subscriber: e.target.value === "1" })}><option value="1">{L("Subscriber", "सब्सक्राइबर")}</option><option value="0">{L("Not subscribed", "ग़ैर-सब्सक्राइबर")}</option></Select></Field>
                <Field label={L("Date", "तारीख़")} htmlFor="rdt"><Input id="rdt" type="date" value={reader.date} onChange={(e) => setReader({ ...reader, date: e.target.value })} /></Field>
                <Field label={L("Time (IST)", "समय (IST)")} htmlFor="rt"><Input id="rt" type="time" value={reader.time} onChange={(e) => setReader({ ...reader, time: e.target.value })} /></Field>
              </div>
              <div role="status" className={result.visible ? "rounded-lg border border-green-300 bg-green-50 p-3 dark:bg-green-950/40" : "rounded-lg border border-red-300 bg-red-50 p-3 dark:bg-red-950/40"}>
                <p className="font-semibold">{result.visible ? L(`Visible in ${rule.placements.join(", ") || "no placement"}`, `दिखेगा: ${rule.placements.join(", ") || "कोई स्थान नहीं"}`) : L("Hidden for this reader", "इस पाठक से छिपा")}</p>
                <ul className="mt-2 space-y-1 text-sm">{result.reasons.map((r, i) => <li key={i} className="flex items-start gap-2">{r.ok ? <Check className="mt-0.5 size-4 shrink-0 text-success" aria-label="pass" /> : <X className="mt-0.5 size-4 shrink-0 text-danger" aria-label="fail" />}{L(r.en, r.hi)}</li>)}</ul>
              </div>
              {canEdit && (
                <div className="space-y-2 border-t border-line pt-3">
                  <Field label={L("Change summary", "बदलाव का सार")} htmlFor="sum"><Input id="sum" value={summary} onChange={(e) => setSummary(e.target.value)} placeholder={L("e.g. Live TV only in the evening", "जैसे: लाइव टीवी केवल शाम को")} /></Field>
                  <Button className="w-full" loading={busy === "publish"} onClick={() => run("publish", async () => { if (dirty) await featureService.saveDraft(tenant.id, f.key, rule); await featureService.publish(tenant.id, f.key, user.name, summary); setSummary(""); }, L("Published — cache tags revalidated", "प्रकाशित — कैश अपडेट हुआ"))}>{L("Publish", "प्रकाशित करें")}</Button>
                  <SimulatedNote />
                </div>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={L("Rule JSON", "नियम JSON")} description={L("Same shape as the API stores (PDF §12).", "API में संग्रहीत रूप।")} />
            <pre className="max-h-80 overflow-auto bg-navy-900 p-4 text-xs leading-relaxed text-slate-100" tabIndex={0} aria-label="Rule JSON">{ruleJson(f.key, rule)}</pre>
          </Card>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader title={<span className="inline-flex items-center gap-2"><History className="size-4" aria-hidden />{L("Version history", "संस्करण इतिहास")}</span>} />
        <Table caption={L("Version history", "संस्करण इतिहास")}>
          <thead><tr><Th>{L("Version", "संस्करण")}</Th><Th>{L("When", "कब")}</Th><Th>{L("By", "किसने")}</Th><Th>{L("Summary", "सार")}</Th><Th><span className="sr-only">{L("Actions", "कार्रवाई")}</span></Th></tr></thead>
          <tbody>
            {[...f.history].sort((a, b) => b.version - a.version).map((h) => (
              <tr key={`${h.version}-${h.at}`}>
                <Td className="font-medium">v{h.version}{h.version === f.version && <Badge tone="success" className="ml-2">{L("live", "लाइव")}</Badge>}</Td>
                <Td>{dateFmt(h.at, true)}</Td><Td>{h.by}</Td><Td>{h.summary}</Td>
                <Td className="text-right">{canEdit && h.version !== f.version && (h.snapshot
                  ? <Button size="sm" variant="outline" loading={busy === `rb-${h.version}`} onClick={() => run(`rb-${h.version}`, () => featureService.rollback(tenant.id, f.key, h.version, user.name), L(`Rolled back to v${h.version}`, `v${h.version} पर वापस`))}><RotateCcw aria-hidden />{L("Roll back", "वापस लें")}</Button>
                  : <span className="text-xs text-muted">{L("No snapshot (imported)", "स्नैपशॉट नहीं")}</span>)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
    </>
  );
}
