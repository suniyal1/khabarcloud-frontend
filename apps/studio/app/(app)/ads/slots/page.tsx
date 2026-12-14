"use client";

import * as React from "react";
import { useQuery } from "@khabarcloud/api-client";
import type { AdSlot } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, Input, Table, Td, Th, cn, toast } from "@khabarcloud/ui";
import { AdLabel, slotAllowed } from "@/components/business/ads/ad-bits";
import { setRateCard } from "@/lib/services/ads";
import { useCurrent } from "@/lib/session";
import { useL, inr } from "@/lib/i18n";

export default function SlotsPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const slots = useQuery((db) => db.adSlots.filter((s) => s.tenantId === tid), [tid]);
  const [active, setActive] = React.useState<string | null>(null);
  const web = slots.filter((s) => s.channel === "web");
  const ep = slots.filter((s) => s.channel === "epaper");

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={L("Website placements", "वेबसाइट प्लेसमेंट")} description={L("Select a box to highlight its rate card row.", "रेट कार्ड पंक्ति देखने के लिए बॉक्स चुनें।")} />
          <CardBody><WebDiagram active={active} onPick={setActive} /></CardBody>
        </Card>
        <Card>
          <CardHeader title={L("E-paper placements", "ई-पेपर प्लेसमेंट")} description={L("Front page of a Berliner newspaper.", "बर्लिनर अख़बार का मुख पृष्ठ।")} />
          <CardBody><PaperDiagram active={active} onPick={setActive} /></CardBody>
        </Card>
      </div>
      <RateTable title={L("Website rate card (₹ per day)", "वेबसाइट रेट कार्ड (₹ प्रतिदिन)")} rows={web} active={active} onPick={setActive} />
      <RateTable title={L("E-paper rate card (₹ per insertion)", "ई-पेपर रेट कार्ड (₹ प्रति प्रकाशन)")} rows={ep} active={active} onPick={setActive} />
    </div>
  );
}

function RateTable({ title, rows, active, onPick }: { title: string; rows: AdSlot[]; active: string | null; onPick: (c: string) => void }) {
  const L = useL();
  const { tenant } = useCurrent();
  return (
    <Card>
      <CardHeader title={title} />
      <Table caption={title}>
        <thead><tr><Th>{L("Slot", "स्लॉट")}</Th><Th>{L("Size", "आकार")}</Th><Th>{L("Placement", "स्थान")}</Th><Th>{L("Availability", "उपलब्धता")}</Th><Th className="w-56">{L("Rate (₹)", "दर (₹)")}</Th></tr></thead>
        <tbody>{rows.map((s) => {
          const gate = slotAllowed(tenant!.plan, s.code, s.channel);
          return (
            <tr key={s.id} className={cn(active === s.code && "bg-brand-50/60 dark:bg-rose-950/30")} onClick={() => onPick(s.code)}>
              <Td className="font-medium">{s.name}<div className="font-mono text-xs text-muted">{s.code}</div></Td>
              <Td>{s.size}</Td><Td>{s.placement}</Td>
              <Td>{gate.ok ? <Badge tone="success">{L("On your plan", "आपके प्लान में")}</Badge> : <Badge tone="warning">{L(gate.en!, gate.hi!)}</Badge>}</Td>
              <Td><RateInput slot={s} /></Td>
            </tr>
          );
        })}</tbody>
      </Table>
    </Card>
  );
}

function RateInput({ slot }: { slot: AdSlot }) {
  const L = useL();
  const [v, setV] = React.useState(String(slot.rateCard));
  const n = Number(v);
  const valid = v !== "" && Number.isFinite(n) && n >= 0;
  return (
    <form className="flex items-center gap-2" onSubmit={async (e) => { e.preventDefault(); if (!valid) return; await setRateCard(slot.tenantId, slot.id, Math.round(n)); toast(L(`${slot.name}: rate set to ${inr(n)}`, `${slot.name}: दर ${inr(n)}`)); }}>
      <Input type="number" min={0} step={100} value={v} onChange={(e) => setV(e.target.value)} aria-label={L(`Rate for ${slot.name}`, `${slot.name} की दर`)} aria-invalid={!valid} className="w-28" />
      <Button type="submit" size="sm" variant="outline" disabled={!valid || n === slot.rateCard}>{L("Save", "सहेजें")}</Button>
    </form>
  );
}

function Box({ code, active, onPick, className, label }: { code: string; active: string | null; onPick: (c: string) => void; className?: string; label: string }) {
  return (
    <button type="button" onClick={() => onPick(code)} aria-pressed={active === code}
      className={cn("relative flex min-h-11 flex-col items-center justify-center rounded border-2 border-dashed p-1 text-center text-[11px] font-medium leading-tight transition-colors",
        active === code ? "border-brand bg-brand/15 text-fg" : "border-amber bg-amber/10 text-fg hover:bg-amber/20", className)}>
      <AdLabel className="mb-0.5 scale-90" />{label}
    </button>
  );
}

const lines = (n: number) => Array.from({ length: n }, (_, i) => <div key={i} className="h-1.5 rounded bg-line" style={{ width: `${70 + ((i * 13) % 30)}%` }} />);

function WebDiagram({ active, onPick }: { active: string | null; onPick: (c: string) => void }) {
  const L = useL();
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_120px]" role="group" aria-label={L("Website ad placement diagram", "वेबसाइट विज्ञापन प्लेसमेंट चित्र")}>
      <div className="space-y-2 rounded-lg border border-line bg-surface-2 p-2">
        <div className="grid grid-cols-[1fr_2fr_1fr] items-center gap-2">
          <Box code="ear-left" active={active} onPick={onPick} label={L("Ear L", "ईयर बायाँ")} />
          <div className="rounded bg-navy py-3 text-center text-xs font-bold text-white">{L("Masthead", "मास्टहेड")}</div>
          <Box code="ear-right" active={active} onPick={onPick} label={L("Ear R", "ईयर दायाँ")} />
        </div>
        <Box code="leaderboard" active={active} onPick={onPick} label="Leaderboard 728×90" className="w-full" />
        <div className="grid grid-cols-[2fr_1fr] gap-2">
          <div className="space-y-1.5 rounded bg-surface p-2">
            {lines(4)}
            <Box code="in-article" active={active} onPick={onPick} label={L("In-article", "लेख के भीतर")} className="my-1 w-full" />
            {lines(3)}
          </div>
          <div className="space-y-2">
            <Box code="mrec" active={active} onPick={onPick} label="300×250" className="aspect-[6/5] w-full" />
            <Box code="half-page" active={active} onPick={onPick} label="300×600" className="aspect-[1/2] w-full" />
          </div>
        </div>
      </div>
      <div className="mx-auto flex w-[120px] flex-col overflow-hidden rounded-xl border-4 border-navy bg-surface" aria-label={L("Mobile", "मोबाइल")}>
        <div className="flex-1 space-y-1.5 p-2">{lines(9)}</div>
        <Box code="sticky-mobile" active={active} onPick={onPick} label="Sticky 320×50" className="rounded-none border-x-0 border-b-0" />
      </div>
    </div>
  );
}

function PaperDiagram({ active, onPick }: { active: string | null; onPick: (c: string) => void }) {
  const L = useL();
  return (
    <div className="mx-auto max-w-sm" role="group" aria-label={L("Newspaper ad placement diagram", "अख़बार विज्ञापन प्लेसमेंट चित्र")}>
      <div className={cn("rounded-md border-4 p-2", active === "ep-jacket" ? "border-brand" : "border-transparent")}>
        <div className="space-y-2 rounded bg-[#fbf8f1] p-2 text-slate-900 shadow-inner dark:bg-slate-200">
          <Box code="ep-skybox" active={active} onPick={onPick} label="Skybox" className="w-full" />
          <div className="grid grid-cols-[1fr_2.4fr_1fr] items-center gap-2">
            <Box code="ep-ear" active={active} onPick={onPick} label={L("Ear", "ईयर")} />
            <div className="text-center font-serif text-lg font-black">{L("The Daily", "दैनिक समाचार")}</div>
            <Box code="ep-ear" active={active} onPick={onPick} label={L("Ear", "ईयर")} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2 space-y-1.5">{lines(6)}</div>
            <div className="space-y-1.5">{lines(6)}</div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Box code="ep-half" active={active} onPick={onPick} label={L("Half page", "आधा पेज")} className="h-24" />
            <div className="grid grid-rows-2 gap-2"><div className="space-y-1.5">{lines(3)}</div><Box code="ep-quarter" active={active} onPick={onPick} label={L("Quarter", "चौथाई")} /></div>
          </div>
          <Box code="ep-front-strip" active={active} onPick={onPick} label={L("Front strip", "फ़्रंट स्ट्रिप")} className="w-full" />
        </div>
      </div>
      <button type="button" onClick={() => onPick("ep-jacket")} aria-pressed={active === "ep-jacket"} className="mt-2 min-h-11 w-full rounded border border-dashed border-amber text-xs font-medium hover:bg-amber/10">
        <AdLabel className="mr-1" />{L("Jacket: full wrap-around page (outline above)", "जैकेट: पूरा रैप-अराउंड पेज (ऊपर रूपरेखा)")}
      </button>
    </div>
  );
}
