"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Pause, Play, Trash2, Upload, Eye, MousePointerClick, Percent, IndianRupee } from "lucide-react";
import { useQuery } from "@khabarcloud/api-client";
import type { Creative } from "@khabarcloud/mock-data";
import { Button, Card, CardBody, CardHeader, Dialog, EmptyState, Field, Input, Progress, StatCard, Table, Tabs, TabsContent, TabsList, TabsTrigger, Td, Th, toast } from "@khabarcloud/ui";
import { TrendChart } from "@/components/charts";
import { CampaignForm } from "@/components/business/ads/campaign-form";
import { CreativePreview } from "@/components/business/ads/ad-bits";
import { StatusBadge, todayIso } from "@/components/business/common";
import { addCreative, campaignDaily, cancelBooking, deleteCampaign, removeCreative, setCampaignStatus, updateCreative } from "@/lib/services/ads";
import { useCurrent } from "@/lib/session";
import { useL, inr, num, dateFmt, compact } from "@/lib/i18n";

export default function CampaignDetail() {
  const L = useL();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const data = useQuery((db) => {
    const c = db.campaigns.find((x) => x.id === id && x.tenantId === tid);
    if (!c) return null;
    return { c, adv: db.advertisers.find((a) => a.id === c.advertiserId), creatives: db.creatives.filter((x) => x.campaignId === c.id), bookings: db.bookings.filter((b) => b.campaignId === c.id).sort((a, b) => a.date.localeCompare(b.date)), days: (db.stats[tid] ?? []).slice(-30) };
  }, [id, tid]);
  const [confirmDelete, setConfirmDelete] = React.useState(false);
  if (!data) return <EmptyState title={L("Campaign not found", "अभियान नहीं मिला")} action={<Link href="/ads/campaigns" className="text-brand underline">{L("Back to campaigns", "अभियानों पर लौटें")}</Link>} />;
  const { c } = data;
  const ctr = c.impressions ? (c.clicks / c.impressions) * 100 : 0;
  const used = c.budget ? Math.min(100, (c.revenue / c.budget) * 100) : 0;
  const daily = campaignDaily(c, data.days);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/ads/campaigns" className="inline-flex min-h-10 items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />{L("Campaigns", "अभियान")}</Link>
        <h2 className="text-xl font-bold">{c.name}</h2>
        <StatusBadge status={c.status} />
        <span className="text-sm text-muted">{data.adv?.name}</span>
        <div className="ml-auto flex gap-2">
          {(c.status === "running" || c.status === "scheduled" || c.status === "paused") && (
            <Button variant="outline" onClick={async () => { await setCampaignStatus(tid, c.id, c.status === "paused" ? "resume" : "pause", todayIso()); toast(c.status === "paused" ? L("Campaign resumed", "अभियान फिर शुरू") : L("Campaign paused", "अभियान रोका गया")); }}>
              {c.status === "paused" ? <><Play aria-hidden />{L("Resume", "फिर शुरू करें")}</> : <><Pause aria-hidden />{L("Pause", "रोकें")}</>}
            </Button>
          )}
          <Button variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label={L("Impressions", "इम्प्रेशन")} value={compact(c.impressions)} icon={<Eye />} />
        <StatCard label={L("Clicks", "क्लिक")} value={num(c.clicks)} icon={<MousePointerClick />} />
        <StatCard label="CTR" value={`${ctr.toFixed(2)}%`} icon={<Percent />} />
        <StatCard label={L("Revenue (mock)", "आय (मॉक)")} value={inr(c.revenue)} icon={<IndianRupee />} hint={L(`of ${inr(c.budget)} budget`, `${inr(c.budget)} बजट में से`)} />
      </div>
      <Card><CardBody className="space-y-2"><div className="flex justify-between text-sm"><span>{L("Budget delivered", "बजट उपयोग")}</span><span className="tabular-nums">{used.toFixed(0)}%</span></div><Progress value={used} label={L("Budget delivered", "बजट उपयोग")} tone={used >= 100 ? "danger" : "brand"} /></CardBody></Card>
      <Tabs defaultValue="stats">
        <TabsList>
          <TabsTrigger value="stats">{L("Stats", "आँकड़े")}</TabsTrigger>
          <TabsTrigger value="creatives">{L("Creatives", "क्रिएटिव")} ({data.creatives.length})</TabsTrigger>
          <TabsTrigger value="bookings">{L("Bookings", "बुकिंग")} ({data.bookings.length})</TabsTrigger>
          <TabsTrigger value="settings">{L("Settings", "सेटिंग्स")}</TabsTrigger>
        </TabsList>
        <TabsContent value="stats">
          <Card><CardHeader title={L("Delivery, last 30 days", "डिलीवरी, पिछले 30 दिन")} />
            <CardBody><TrendChart data={daily} x="date" series={[{ key: "impressions", label: L("Impressions", "इम्प्रेशन") }, { key: "clicks", label: L("Clicks", "क्लिक") }]} type="line" summary={L(`Daily impressions and clicks for ${c.name}`, `${c.name} के दैनिक इम्प्रेशन व क्लिक`)} /></CardBody>
          </Card>
        </TabsContent>
        <TabsContent value="creatives"><Creatives tenantId={tid} campaignId={c.id} channel={c.channel} creatives={data.creatives} /></TabsContent>
        <TabsContent value="bookings">
          <Card>
            {data.bookings.length ? (
              <Table caption={L("Bookings", "बुकिंग")}>
                <thead><tr><Th>{L("Date", "तिथि")}</Th><Th>{L("Slot", "स्लॉट")}</Th><Th>{L("Edition / zone", "संस्करण / क्षेत्र")}</Th><Th><span className="sr-only">{L("Actions", "कार्य")}</span></Th></tr></thead>
                <tbody>{data.bookings.map((b) => (
                  <tr key={b.id}><Td>{dateFmt(b.date)}</Td><Td>{b.slotCode}</Td><Td>{b.editionZone}</Td>
                    <Td className="text-right"><Button variant="ghost" size="sm" onClick={async () => { await cancelBooking(b.id); toast(L("Booking cancelled", "बुकिंग रद्द")); }}>{L("Cancel", "रद्द करें")}</Button></Td></tr>
                ))}</tbody>
              </Table>
            ) : <div className="p-5"><EmptyState title={L("No bookings", "कोई बुकिंग नहीं")} action={<Link href="/ads/calendar" className="text-brand underline">{L("Open booking calendar", "बुकिंग कैलेंडर खोलें")}</Link>} /></div>}
          </Card>
        </TabsContent>
        <TabsContent value="settings"><Card><CardBody><CampaignForm initial={c} onSaved={() => undefined} /></CardBody></Card></TabsContent>
      </Tabs>
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete} title={L("Delete campaign?", "अभियान हटाएँ?")} description={L("Creatives and bookings of this campaign are removed too. This cannot be undone.", "इस अभियान के क्रिएटिव व बुकिंग भी हट जाएँगे। यह वापस नहीं होगा।")}
        footer={<><Button variant="outline" onClick={() => setConfirmDelete(false)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => { await deleteCampaign(tid, c.id); toast(L("Campaign deleted", "अभियान हटाया गया")); router.push("/ads/campaigns"); }}>{L("Delete", "हटाएँ")}</Button></>} />
    </div>
  );
}

const MAX_MB = 2;

function Creatives({ tenantId, campaignId, channel, creatives }: { tenantId: string; campaignId: string; channel: "web" | "epaper"; creatives: Creative[] }) {
  const L = useL();
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [clickUrl, setClickUrl] = React.useState("https://");
  const [alt, setAlt] = React.useState("");
  const [err, setErr] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  React.useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const pick = (f: File | undefined) => {
    setErr(null);
    if (!f) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) { setErr(L("Use a PNG, JPG, WebP or GIF image", "PNG, JPG, WebP या GIF इमेज चुनें")); return; }
    if (f.size > MAX_MB * 1024 * 1024) { setErr(L(`Image is larger than ${MAX_MB} MB`, `इमेज ${MAX_MB} MB से बड़ी है`)); return; }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };
  const upload = async () => {
    if (!file) { setErr(L("Choose an image", "इमेज चुनें")); return; }
    try { new URL(clickUrl); } catch { setErr(L("Enter a valid click URL (https://…)", "सही क्लिक URL डालें (https://…)")); return; }
    if (!/^https:\/\//.test(clickUrl)) { setErr(L("Click URL must start with https://", "क्लिक URL https:// से शुरू हो")); return; }
    if (alt.trim().length < 3) { setErr(L("Add alt text for screen readers", "स्क्रीन रीडर के लिए alt टेक्स्ट लिखें")); return; }
    setErr(null);
    for (let p = 10; p <= 90; p += 20) { setProgress(p); await new Promise((r) => setTimeout(r, 120)); }
    await addCreative(tenantId, campaignId, { name: file.name, size: channel === "web" ? "728×90" : "Full width × 8 cm", seed: `ad-${file.name}`, clickUrl, altText: alt.trim() });
    setProgress(null); setFile(null); setPreview(null); setAlt(""); setClickUrl("https://");
    toast(L("Creative uploaded", "क्रिएटिव अपलोड हुआ"), { description: L("Simulated: the file stays in your browser.", "सिम्युलेटेड: फ़ाइल आपके ब्राउज़र में ही है।") });
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-4">
        {creatives.length ? creatives.map((cr) => <CreativeRow key={cr.id} cr={cr} campaignId={campaignId} />) : <EmptyState title={L("No creatives yet", "अभी कोई क्रिएटिव नहीं")} description={L("Upload the advertiser's artwork.", "विज्ञापनदाता की आर्टवर्क अपलोड करें।")} />}
      </div>
      <Card>
        <CardHeader title={L("Upload creative", "क्रिएटिव अपलोड करें")} description={L(`PNG/JPG/WebP/GIF up to ${MAX_MB} MB`, `PNG/JPG/WebP/GIF, ${MAX_MB} MB तक`)} />
        <CardBody className="space-y-3">
          <Field label={L("Image file", "इमेज फ़ाइल")} htmlFor="cr-file"><Input id="cr-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => pick(e.target.files?.[0])} className="h-auto py-2" /></Field>
          {preview && <div className="relative overflow-hidden rounded-md border border-line"><img src={preview} alt="" className="max-h-40 w-full object-contain" /><span className="absolute left-2 top-2 rounded-sm bg-navy px-1.5 py-0.5 text-[10px] font-bold text-white">AD / विज्ञापन</span></div>}
          <Field label={L("Click URL", "क्लिक URL")} htmlFor="cr-url"><Input id="cr-url" type="url" value={clickUrl} onChange={(e) => setClickUrl(e.target.value)} /></Field>
          <Field label={L("Alt text", "Alt टेक्स्ट")} htmlFor="cr-alt"><Input id="cr-alt" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder={L("e.g. Sharma Jewellers wedding offer, 20% off making", "जैसे शर्मा ज्वेलर्स शादी ऑफ़र")} /></Field>
          {err && <p className="text-xs text-danger" role="alert">{err}</p>}
          {progress !== null && <Progress value={progress} label={L("Upload progress", "अपलोड प्रगति")} />}
          <Button onClick={() => void upload()} loading={progress !== null} className="w-full"><Upload aria-hidden />{L("Upload", "अपलोड करें")}</Button>
        </CardBody>
      </Card>
    </div>
  );
}

function CreativeRow({ cr, campaignId }: { cr: Creative; campaignId: string }) {
  const L = useL();
  const [url, setUrl] = React.useState(cr.clickUrl);
  const [alt, setAlt] = React.useState(cr.altText);
  const dirty = url !== cr.clickUrl || alt !== cr.altText;
  return (
    <Card>
      <CardBody className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <CreativePreview seed={cr.seed} alt={cr.altText} size={cr.size} />
          <p className="mt-2 truncate text-sm font-medium">{cr.name}</p><p className="text-xs text-muted">{cr.size}</p>
        </div>
        <div className="space-y-3">
          <Field label={L("Click URL", "क्लिक URL")} htmlFor={`u-${cr.id}`}><Input id={`u-${cr.id}`} value={url} onChange={(e) => setUrl(e.target.value)} /></Field>
          <Field label={L("Alt text", "Alt टेक्स्ट")} htmlFor={`a-${cr.id}`}><Input id={`a-${cr.id}`} value={alt} onChange={(e) => setAlt(e.target.value)} /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={async () => { await removeCreative(campaignId, cr.id); toast(L("Creative removed", "क्रिएटिव हटाया गया")); }}><Trash2 aria-hidden />{L("Remove", "हटाएँ")}</Button>
            <Button size="sm" disabled={!dirty || !/^https:\/\//.test(url)} onClick={async () => { await updateCreative(cr.id, { clickUrl: url, altText: alt }); toast(L("Creative updated", "क्रिएटिव अपडेट हुआ")); }}>{L("Save", "सहेजें")}</Button>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
