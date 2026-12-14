"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Layers, MapPin, Plus, Trash2 } from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import type { EditionZone } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, Field, Input, PageHeader, Select, toast } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { epaperService } from "@/lib/services/epaper";

export default function EpaperSettingsPage() {
  const L = useL();
  const db = useDb();
  const { tenant, can } = useCurrent();
  const pubs = db.publications.filter((p) => p.tenantId === tenant?.id);
  const [pubId, setPubId] = React.useState(pubs[0]?.id ?? "");
  const [secName, setSecName] = React.useState("");
  const [secColor, setSecColor] = React.useState("#E11D48");
  const [zName, setZName] = React.useState("");
  const [zKind, setZKind] = React.useState<EditionZone["kind"]>("city");
  const [zParent, setZParent] = React.useState("");
  const [err, setErr] = React.useState<{ sec?: string; zone?: string }>({});
  if (!can("epaper.design")) return <NoAccess need="epaper.design" />;
  if (!tenant) return null;

  const pub = pubId || pubs[0]?.id || "";
  const sections = db.sections.filter((s) => s.publicationId === pub).sort((a, b) => a.sortOrder - b.sortOrder);
  const zones = db.zones.filter((z) => z.publicationId === pub);
  const roots = zones.filter((z) => !z.parentId || !zones.some((p) => p.id === z.parentId));
  const kindLabel = (k: EditionZone["kind"]) => ({ national: L("National", "राष्ट्रीय"), state: L("State", "राज्य"), city: L("City", "शहर") })[k];
  const guard = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast(ok); } catch (e) { toast((e as Error).message, { tone: "error" }); } };

  const addSection = async () => {
    if (secName.trim().length < 2) return setErr({ sec: L("Enter a section name", "सेक्शन का नाम लिखें") });
    setErr({});
    await guard(() => epaperService.addSection(pub, secName, secColor), L("Section added", "सेक्शन जुड़ा"));
    setSecName("");
  };
  const addZone = async () => {
    if (zName.trim().length < 2) return setErr({ zone: L("Enter a zone name", "ज़ोन का नाम लिखें") });
    if (zKind !== "national" && !zParent && zones.length) return setErr({ zone: L("Pick the parent edition", "मूल संस्करण चुनें") });
    setErr({});
    await guard(() => epaperService.addZone(pub, zName, zKind, zParent || null), L("Zone added", "ज़ोन जुड़ा"));
    setZName("");
  };

  const ZoneNode = ({ z, depth }: { z: EditionZone; depth: number }) => (
    <li>
      <div className="flex items-center gap-2 border-b border-line py-2" style={{ paddingLeft: depth * 20 + 16, paddingRight: 16 }}>
        <MapPin className="size-4 text-muted" aria-hidden />
        <span className="flex-1 font-medium">{z.name}</span>
        <Badge tone={z.kind === "city" ? "info" : "navy"}>{kindLabel(z.kind)}</Badge>
        <Button variant="ghost" size="iconSm" onClick={() => guard(() => epaperService.deleteZone(z.id), L("Zone removed", "ज़ोन हटाया"))} aria-label={L(`Remove ${z.name}`, `${z.name} हटाएँ`)}><Trash2 /></Button>
      </div>
      <ul>{zones.filter((c) => c.parentId === z.id).map((c) => <ZoneNode key={c.id} z={c} depth={depth + 1} />)}</ul>
    </li>
  );

  return (
    <>
      <PageHeader eyebrow={<Link href="/epaper" className="hover:underline">{L("E-paper", "ई-पेपर")}</Link>} title={L("Sections & city editions", "सेक्शन व शहर संस्करण")}
        description={L("Every page belongs to one section so readers can jump by section. City editions reuse the shared pages of their parent edition and replace only local pages.", "हर पेज एक सेक्शन में होता है ताकि पाठक सेक्शन से कूद सकें। शहर संस्करण मूल संस्करण के साझा पेज लेते हैं और सिर्फ़ स्थानीय पेज बदलते हैं।")}
        actions={<Field label={L("Publication", "प्रकाशन")} htmlFor="s-pub" className="min-w-56"><Select id="s-pub" value={pub} onChange={(e) => setPubId(e.target.value)}>{pubs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={L("Sections", "सेक्शन")} description={L("Order and colour appear in the reader's section strip.", "क्रम व रंग पाठक की सेक्शन पट्टी में दिखते हैं।")} />
          <ol className="divide-y divide-line">
            {sections.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 px-4 py-2">
                <input type="color" value={s.color} onChange={(e) => void epaperService.updateSection(s.id, { color: e.target.value.toUpperCase() })} aria-label={L(`Colour for ${s.name}`, `${s.name} का रंग`)} className="h-9 w-10 cursor-pointer rounded border border-line bg-surface" />
                <label className="sr-only" htmlFor={`sec-${s.id}`}>{L("Section name", "सेक्शन नाम")}</label>
                <Input id={`sec-${s.id}`} defaultValue={s.name} onBlur={(e) => e.target.value.trim() && e.target.value !== s.name && guard(() => epaperService.updateSection(s.id, { name: e.target.value.trim() }), L("Section renamed", "सेक्शन का नाम बदला"))} className="h-9 flex-1" />
                <Button variant="ghost" size="iconSm" disabled={i === 0} onClick={() => epaperService.moveSection(s.id, -1)} aria-label={L(`Move ${s.name} up`, `${s.name} ऊपर`)}><ArrowUp /></Button>
                <Button variant="ghost" size="iconSm" disabled={i === sections.length - 1} onClick={() => epaperService.moveSection(s.id, 1)} aria-label={L(`Move ${s.name} down`, `${s.name} नीचे`)}><ArrowDown /></Button>
                <Button variant="ghost" size="iconSm" onClick={() => guard(() => epaperService.deleteSection(s.id), L("Section removed", "सेक्शन हटाया"))} aria-label={L(`Remove ${s.name}`, `${s.name} हटाएँ`)}><Trash2 /></Button>
              </li>
            ))}
            {!sections.length && <li className="px-4 py-6 text-center text-sm text-muted">{L("No sections yet.", "अभी कोई सेक्शन नहीं।")}</li>}
          </ol>
          <CardBody className="flex flex-wrap items-end gap-3 border-t border-line">
            <Field label={L("New section", "नया सेक्शन")} htmlFor="new-sec" error={err.sec} className="min-w-48 flex-1"><Input id="new-sec" value={secName} onChange={(e) => setSecName(e.target.value)} placeholder={L("e.g. Agriculture", "जैसे खेती-किसानी")} /></Field>
            <Field label={L("Colour", "रंग")} htmlFor="new-sec-c"><input id="new-sec-c" type="color" value={secColor} onChange={(e) => setSecColor(e.target.value)} className="h-10 w-12 cursor-pointer rounded border border-line bg-surface" /></Field>
            <Button onClick={addSection}><Plus />{L("Add", "जोड़ें")}</Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={L("Editions & zones", "संस्करण व ज़ोन")} description={L("National → state → city. A city edition inherits shared pages from its parent.", "राष्ट्रीय → राज्य → शहर। शहर संस्करण मूल से साझा पेज लेता है।")} />
          <ul>{roots.map((z) => <ZoneNode key={z.id} z={z} depth={0} />)}</ul>
          {!zones.length && <p className="px-4 py-6 text-center text-sm text-muted">{L("No zones for this publication.", "इस प्रकाशन के लिए कोई ज़ोन नहीं।")}</p>}
          <CardBody className="grid gap-3 border-t border-line sm:grid-cols-3">
            <Field label={L("Name", "नाम")} htmlFor="z-name" error={err.zone}><Input id="z-name" value={zName} onChange={(e) => setZName(e.target.value)} placeholder={L("e.g. Dewas", "जैसे देवास")} /></Field>
            <Field label={L("Kind", "प्रकार")} htmlFor="z-kind"><Select id="z-kind" value={zKind} onChange={(e) => setZKind(e.target.value as EditionZone["kind"])}><option value="national">{kindLabel("national")}</option><option value="state">{kindLabel("state")}</option><option value="city">{kindLabel("city")}</option></Select></Field>
            <Field label={L("Parent", "मूल")} htmlFor="z-parent"><Select id="z-parent" value={zParent} onChange={(e) => setZParent(e.target.value)}><option value="">—</option>{zones.filter((z) => z.kind !== "city").map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}</Select></Field>
            <Button className="sm:col-span-3 sm:justify-self-start" onClick={addZone}><Plus />{L("Add zone", "ज़ोन जोड़ें")}</Button>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={<span className="flex items-center gap-2"><Layers className="size-4" aria-hidden />{L("Shared vs local pages", "साझा बनाम स्थानीय पेज")}</span>} />
          <CardBody className="grid gap-4 text-sm sm:grid-cols-3">
            <p><strong>{L("Shared pages", "साझा पेज")}</strong> — {L("front page, nation, sports, business. Designed once in the state edition and rendered once.", "मुख पृष्ठ, देश, खेल, व्यापार। राज्य संस्करण में एक बार डिज़ाइन, एक बार रेंडर।")}</p>
            <p><strong>{L("Local pages", "स्थानीय पेज")}</strong> — {L("city news and local ads. Each city edition replaces only these, so ten city editions don't cost ten times the work.", "शहर की ख़बरें व स्थानीय विज्ञापन। हर शहर संस्करण केवल इन्हें बदलता है।")}</p>
            <p><strong>{L("In the editor", "एडिटर में")}</strong> — {L("mark each page Shared or Local and assign its section from the page thumbnails panel.", "पेज थंबनेल पैनल से हर पेज को साझा/स्थानीय चिह्नित करें और सेक्शन दें।")}</p>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
