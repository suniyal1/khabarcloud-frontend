"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, RefreshCw, Trash2, Upload } from "lucide-react";
import type { WidgetConfig } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, Checkbox, EmptyState, Field, Input, PageHeader, Select, SimulatedNote, Switch, Textarea, toast } from "@khabarcloud/ui";
import { Guard, NOW_ISO } from "@/components/business/common";
import { WidgetPreview, matches, signs } from "@/components/business/widgets/preview";
import { StreamPreview } from "@/components/business/widgets/hls-preview";
import { useCurrent } from "@/lib/session";
import { useL, bytes, dateFmt } from "@/lib/i18n";
import { fetchMockAqi, widgetService } from "@/lib/services/widgets";

const placementOptions = ["header-badge", "home-hero", "home-top", "home-sidebar", "article-sidebar", "root-mini-player"];
const cityOptions = ["Indore", "Bhopal", "Ujjain", "Lucknow", "Kanpur", "Pune", "PCMC", "Jaipur"];

export default function WidgetDetailPage() {
  return <Guard perm="features.manage"><Detail /></Guard>;
}

function Detail() {
  const L = useL();
  const { key } = useParams<{ key: WidgetConfig["key"] }>();
  const { db, tenant } = useCurrent();
  const w = db.widgets.find((x) => x.tenantId === tenant?.id && x.key === key);
  const [placements, setPlacements] = React.useState<string[]>([]);
  const [schedule, setSchedule] = React.useState("");
  const [s, setS] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => { if (w) { setPlacements(w.placements); setSchedule(w.schedule); setS(w.settings); } }, [w?.key, tenant?.id]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes

  if (!tenant) return null;
  if (!w) return <EmptyState title={L("Widget not found", "विजेट नहीं मिला")} action={<Link href="/widgets" className="text-brand underline">{L("Back to widgets", "विजेट पर वापस")}</Link>} />;
  const set = (k: string, v: string) => setS((x) => ({ ...x, [k]: v }));
  const save = async () => {
    setSaving(true);
    await widgetService.update(tenant.id, w.key, { placements, schedule });
    await widgetService.saveSettings(tenant.id, w.key, s);
    setSaving(false);
    toast(L(`${w.name} saved`, `${w.name} सहेजा गया`));
  };
  const panelProps = { s, set, tenantId: tenant.id, w };

  return (
    <>
      <Link href="/widgets" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />{L("All widgets", "सभी विजेट")}</Link>
      <PageHeader title={w.name} description={`${w.provider} · ${w.refresh}`} actions={<><SimulatedNote /><Button loading={saving} onClick={save}>{L("Save", "सहेजें")}</Button></>} />
      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader title={L("Settings", "सेटिंग्स")} />
            <CardBody className="space-y-4">
              {w.key === "live-tv" && <LiveTvPanel {...panelProps} />}
              {w.key === "radio" && <RadioPanel {...panelProps} />}
              {w.key === "weather" && <CityPick {...panelProps} />}
              {w.key === "aqi" && <AqiPanel {...panelProps} />}
              {w.key === "rashifal" && <RashifalPanel {...panelProps} />}
              {w.key === "cricket" && <CricketPanel {...panelProps} />}
              {w.key === "city" && <Field label={L("Cities (comma separated)", "शहर (अल्पविराम से)")} htmlFor="cities" hint={L("Each city gets weather, AQI and mandi rates.", "हर शहर के लिए मौसम, AQI और मंडी भाव।")}><Input id="cities" value={s.cities ?? ""} onChange={(e) => set("cities", e.target.value)} /></Field>}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={L("Placement & schedule", "स्थान व समय")} />
            <CardBody className="space-y-4">
              <fieldset><legend className="mb-1 text-sm font-medium">{L("Placements", "स्थान")}</legend>
                <div className="grid gap-1 sm:grid-cols-2">{placementOptions.map((p) => <Checkbox key={p} id={`p-${p}`} checked={placements.includes(p)} onChange={(v) => setPlacements(v ? [...placements, p] : placements.filter((x) => x !== p))} label={p} />)}</div>
              </fieldset>
              <Field label={L("Schedule", "समय-सारणी")} htmlFor="sched" hint={L("e.g. Always, 19:00–21:00 daily, Match days", "जैसे: हमेशा, 19:00–21:00 रोज़")}><Input id="sched" value={schedule} onChange={(e) => setSchedule(e.target.value)} /></Field>
              <p className="text-sm text-muted">{L("Audience rules (city, device, subscriber) live in", "दर्शक नियम यहाँ हैं:")} <Link className="text-brand underline" href={`/features/${w.key}`}>{L("Features & visibility", "फ़ीचर व दृश्यता")}</Link>.</p>
            </CardBody>
          </Card>
        </div>
        <div className="space-y-4">
          <Card><CardHeader title={L("Preview", "पूर्वावलोकन")} description={L("Unsaved changes included.", "बिना सहेजे बदलाव शामिल।")} /><CardBody><WidgetPreview w={{ ...w, settings: s, placements, schedule }} /></CardBody></Card>
        </div>
      </div>
    </>
  );
}

type PanelProps = { s: Record<string, string>; set: (k: string, v: string) => void; tenantId: string; w: WidgetConfig };

function LiveTvPanel({ s, set }: PanelProps) {
  const L = useL();
  const live = s.live !== "0";
  return (
    <>
      <div className="flex items-center gap-3 rounded-lg border border-line p-3">
        <Switch id="golive" checked={live} onCheckedChange={(v) => { set("live", v ? "1" : "0"); toast(v ? L("You are live — header badge shows LIVE", "आप लाइव हैं") : L("Stream marked off air", "प्रसारण बंद"), { tone: "info" }); }} label={L("Go live", "लाइव जाएँ")} />
        <label htmlFor="golive" className="text-sm font-medium">{L("Go live now (overrides the schedule)", "अभी लाइव जाएँ (समय-सारणी से ऊपर)")}</label>
        {live && <Badge tone="danger" className="ml-auto">● LIVE</Badge>}
      </div>
      <Field label={L("Stream URL (YouTube embed or HLS .m3u8)", "स्ट्रीम URL (YouTube या HLS .m3u8)")} htmlFor="url"><Input id="url" value={s.url ?? ""} onChange={(e) => set("url", e.target.value)} /></Field>
      <Field label={L("Title", "शीर्षक")} htmlFor="title"><Input id="title" value={s.title ?? ""} onChange={(e) => set("title", e.target.value)} /></Field>
      <StreamPreview url={s.url ?? ""} title={s.title ?? "Live TV"} />
      <p className="text-xs text-muted">{L("We never transcode video; streaming bandwidth stays with your provider. Status is cached for 30 s.", "हम वीडियो ट्रांसकोड नहीं करते; बैंडविड्थ प्रदाता का। स्थिति 30 सेकंड कैश।")}</p>
    </>
  );
}

interface Bulletin { name: string; bytes: number; at: string }
function RadioPanel({ s, set }: PanelProps) {
  const L = useL();
  const list: Bulletin[] = (() => { try { return JSON.parse(s.bulletins ?? "[]") as Bulletin[]; } catch { return []; } })();
  const upload = (files: FileList | null) => {
    const ok = [...(files ?? [])].filter((f) => f.type.startsWith("audio/") && f.size <= 25e6);
    if (files && ok.length < files.length) toast(L("Only audio files up to 25 MB", "केवल 25 MB तक की ऑडियो फ़ाइलें"), { tone: "error" });
    if (!ok.length) return;
    set("bulletins", JSON.stringify([...ok.map((f) => ({ name: f.name, bytes: f.size, at: new Date().toISOString() })), ...list]));
    toast(L(`${ok.length} bulletin(s) uploaded (simulated)`, `${ok.length} बुलेटिन अपलोड (सिम्युलेटेड)`));
  };
  return (
    <>
      <Field label={L("Stream URL (Icecast or HLS audio)", "स्ट्रीम URL (Icecast या HLS ऑडियो)")} htmlFor="url"><Input id="url" value={s.url ?? ""} onChange={(e) => set("url", e.target.value)} /></Field>
      <Field label={L("Station name", "स्टेशन का नाम")} htmlFor="title"><Input id="title" value={s.title ?? ""} onChange={(e) => set("title", e.target.value)} /></Field>
      <StreamPreview url={s.url ?? ""} title={s.title ?? "Radio"} audio />
      <div>
        <p className="mb-2 text-sm font-medium">{L("News bulletins", "समाचार बुलेटिन")}</p>
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line px-4 text-sm hover:bg-surface-2">
          <Upload className="size-4" aria-hidden />{L("Upload audio bulletin", "ऑडियो बुलेटिन अपलोड करें")}
          <input type="file" accept="audio/*" multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ""; }} />
        </label>
        {list.length === 0 ? <p className="mt-2 text-sm text-muted">{L("No bulletins yet.", "अभी कोई बुलेटिन नहीं।")}</p> : (
          <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
            {list.map((b, i) => (
              <li key={b.at + b.name} className="flex items-center gap-2 px-3 py-2 text-sm">
                <span className="flex-1 truncate">{b.name}</span><span className="text-muted">{bytes(b.bytes)} · {dateFmt(b.at, true)}</span>
                <Button size="iconSm" variant="ghost" aria-label={L(`Delete ${b.name}`, `${b.name} हटाएँ`)} onClick={() => set("bulletins", JSON.stringify(list.filter((_, j) => j !== i)))}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

function CityPick({ s, set }: PanelProps) {
  const L = useL();
  return (
    <Field label={L("City", "शहर")} htmlFor="city">
      <Select id="city" value={s.city ?? ""} onChange={(e) => set("city", e.target.value)}>{cityOptions.map((c) => <option key={c}>{c}</option>)}</Select>
    </Field>
  );
}

function AqiPanel(p: PanelProps) {
  const L = useL();
  const [busy, setBusy] = React.useState(false);
  const [attempt, setAttempt] = React.useState(0);
  const [err, setErr] = React.useState<string | null>(null);
  const refresh = async () => {
    setBusy(true); setErr(null);
    try {
      const r = await fetchMockAqi(p.s.city ?? "Indore", attempt);
      const patch = { lastAqi: String(r.aqi), lastPm25: String(r.pm25), lastStation: r.station, lastAqiAt: new Date().toISOString() };
      Object.entries(patch).forEach(([k, v]) => p.set(k, v));
      await widgetService.saveSettings(p.tenantId, "aqi", patch);
      toast(L("AQI refreshed", "AQI रिफ़्रेश हुआ"));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Provider error");
      toast(L("Provider failed — keeping the last good value", "प्रदाता विफल — पिछला सही मान रखा"), { tone: "error" });
    } finally { setBusy(false); setAttempt((a) => a + 1); }
  };
  return (
    <>
      <CityPick {...p} />
      <p className="text-sm"><span className="font-medium">{L("Provider", "प्रदाता")}:</span> {p.w.provider} <span className="text-muted">— {L("attribution is shown under the widget", "विजेट के नीचे स्रोत दिखता है")}</span></p>
      <div className="rounded-lg border border-line p-3 text-sm">
        {p.s.lastAqi ? <p><span className="text-2xl font-bold">{p.s.lastAqi}</span> AQI · PM2.5 {p.s.lastPm25} µg/m³<span className="block text-xs text-muted">{p.s.lastStation} · {L("updated", "अपडेट")} {p.s.lastAqiAt ? dateFmt(p.s.lastAqiAt, true) : ""}</span></p> : <p className="text-muted">{L("No reading yet. Refresh to fetch one.", "अभी कोई रीडिंग नहीं।")}</p>}
        {err && <p role="alert" className="mt-2 text-danger">{err}. {L("Readers keep seeing the last good value.", "पाठकों को पिछला सही मान दिखता रहेगा।")}</p>}
      </div>
      <Button variant="outline" loading={busy} onClick={refresh}><RefreshCw aria-hidden />{L("Refresh now", "अभी रिफ़्रेश करें")}</Button>
    </>
  );
}

function RashifalPanel({ s, set }: PanelProps) {
  const L = useL();
  return (
    <>
      <Field label={L("Date", "तारीख़")} htmlFor="rdate"><Input id="rdate" type="date" value={s.date ?? NOW_ISO.slice(0, 10)} onChange={(e) => set("date", e.target.value)} className="sm:w-48" /></Field>
      <div className="grid gap-4 md:grid-cols-2">
        {signs.map(([en, hi], i) => (
          <Field key={en} label={L(en, hi)} htmlFor={`sign-${i}`} hint={`${(s[`sign-${i}`] ?? "").length}/280`}>
            <Textarea id={`sign-${i}`} maxLength={280} className="min-h-20" value={s[`sign-${i}`] ?? ""} onChange={(e) => set(`sign-${i}`, e.target.value)} />
          </Field>
        ))}
      </div>
    </>
  );
}

function CricketPanel({ s, set }: PanelProps) {
  const L = useL();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{L("Match to show", "दिखाने के लिए मैच")}</legend>
      <div className="space-y-2">
        {matches.map((m) => (
          <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line p-3 has-[:checked]:border-brand">
            <input type="radio" name="match" value={m.id} checked={(s.matchId ?? matches[0]!.id) === m.id} onChange={() => set("matchId", m.id)} className="accent-[var(--color-brand)]" />
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{m.title}</span><span className="block text-xs text-muted">{m.venue} · {m.score}</span></span>
            <Badge tone={m.status === "live" ? "danger" : m.status === "upcoming" ? "info" : "neutral"}>{m.status}</Badge>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
