"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { planAtLeast } from "@khabarcloud/config";
import { useQuery } from "@khabarcloud/api-client";
import { Badge, Button, Card, CardBody, Dialog, Field, Select, cn, toast } from "@khabarcloud/ui";
import { bookSlot, cancelBooking } from "@/lib/services/ads";
import { todayIso } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, inr, dateFmt } from "@/lib/i18n";

const pad = (n: number) => String(n).padStart(2, "0");

export default function CalendarPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const canBook = planAtLeast(tenant!.plan, "pro");
  const today = todayIso();
  const [ym, setYm] = React.useState<[number, number]>([Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1]);
  const data = useQuery((db) => ({
    slots: db.adSlots.filter((s) => s.tenantId === tid && s.channel === "epaper"),
    zones: db.zones.filter((z) => z.publicationId === `${tid}-pub-1` && z.kind === "city").map((z) => z.name),
    bookings: db.bookings.filter((b) => b.tenantId === tid),
    campaigns: db.campaigns.filter((c) => c.tenantId === tid && c.channel === "epaper" && c.status !== "ended"),
  }), [tid]);
  const [slotCode, setSlotCode] = React.useState("ep-front-strip");
  const [zone, setZone] = React.useState("");
  const z = zone || data.zones[0] || "";
  const slot = data.slots.find((s) => s.code === slotCode);
  const [book, setBook] = React.useState<string | null>(null);
  const [campaignId, setCampaignId] = React.useState("");

  const [y, m] = ym;
  const first = new Date(Date.UTC(y, m, 1));
  const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7; // Monday-first grid
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => `${y}-${pad(m + 1)}-${pad(i + 1)}`)];
  const bookingOn = (date: string) => data.bookings.find((b) => b.slotCode === slotCode && b.date === date && b.editionZone === z);
  const bookedCount = cells.filter((d) => d && bookingOn(d)).length;
  const monthName = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(first);
  const shift = (d: number) => setYm(([yy, mm]) => { const t = new Date(Date.UTC(yy, mm + d, 1)); return [t.getUTCFullYear(), t.getUTCMonth()]; });

  const confirm = async () => {
    if (!campaignId || !book) return;
    try {
      await bookSlot(tid, { campaignId, slotCode, date: book, editionZone: z });
      toast(L(`Booked ${slot?.name} on ${dateFmt(book)}`, `${dateFmt(book)} को ${slot?.name} बुक हुआ`));
      setBook(null);
    } catch { toast(L("That date was just booked", "यह तिथि अभी बुक हो गई"), { tone: "error" }); }
  };

  return (
    <div className="space-y-4">
      {!canBook && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {L("E-paper ad booking is part of Pro. You can view the calendar but not book.", "ई-पेपर बुकिंग प्रो प्लान में है। आप कैलेंडर देख सकते हैं, बुक नहीं कर सकते।")} <Link href="/billing/plans" className="font-semibold underline">{L("Upgrade", "अपग्रेड करें")}</Link>
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm"><span className="mb-1 block font-medium">{L("E-paper slot", "ई-पेपर स्लॉट")}</span>
          <Select value={slotCode} onChange={(e) => setSlotCode(e.target.value)} className="w-52">{data.slots.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}</Select>
        </label>
        <label className="text-sm"><span className="mb-1 block font-medium">{L("Edition zone", "संस्करण क्षेत्र")}</span>
          <Select value={z} onChange={(e) => setZone(e.target.value)} className="w-44">{data.zones.map((n) => <option key={n} value={n}>{n}</option>)}</Select>
        </label>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => shift(-1)} aria-label={L("Previous month", "पिछला महीना")}><ChevronLeft /></Button>
          <p className="min-w-36 text-center font-semibold" aria-live="polite">{monthName}</p>
          <Button variant="ghost" size="icon" onClick={() => shift(1)} aria-label={L("Next month", "अगला महीना")}><ChevronRight /></Button>
        </div>
      </div>
      <p className="text-sm text-muted">
        {L(`${bookedCount} of ${daysInMonth} days booked · rate ${inr(slot?.rateCard ?? 0)} per insertion · potential unsold ${inr((daysInMonth - bookedCount) * (slot?.rateCard ?? 0))}`,
          `${daysInMonth} में से ${bookedCount} दिन बुक · दर ${inr(slot?.rateCard ?? 0)} प्रति प्रकाशन · बिना बिकी संभावित आय ${inr((daysInMonth - bookedCount) * (slot?.rateCard ?? 0))}`)}
      </p>
      <Card>
        <CardBody className="p-2 sm:p-4">
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted" aria-hidden>
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              if (!d) return <div key={`e${i}`} />;
              const b = bookingOn(d);
              const camp = b ? data.campaigns.find((c) => c.id === b.campaignId) : null;
              const past = d < today;
              return (
                <button key={d} type="button" disabled={past || (!b && !canBook)}
                  onClick={() => b ? undefined : (setBook(d), setCampaignId(data.campaigns[0]?.id ?? ""))}
                  aria-label={`${dateFmt(d)}: ${b ? L(`booked${camp ? ` by ${camp.name}` : ""}`, "बुक") : L("free, book", "ख़ाली, बुक करें")}`}
                  className={cn("flex min-h-16 flex-col items-start rounded-md border p-1 text-left text-xs sm:min-h-20 sm:p-1.5",
                    b ? "cursor-default border-brand/40 bg-brand/10" : "border-line hover:border-success hover:bg-green-50 dark:hover:bg-green-950/30",
                    past && "opacity-50", d === today && "ring-2 ring-brand")}>
                  <span className="font-semibold tabular-nums">{Number(d.slice(8))}</span>
                  {b ? <span className="mt-auto line-clamp-2 text-[10px] text-brand-600 dark:text-rose-300">{camp?.name ?? L("Booked", "बुक")}</span> : <span className="mt-auto hidden text-[10px] text-success sm:block">{L("Free", "ख़ाली")}</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
            <span className="flex items-center gap-1"><span className="size-3 rounded-sm border border-brand/40 bg-brand/10" aria-hidden />{L("Booked", "बुक")}</span>
            <span className="flex items-center gap-1"><span className="size-3 rounded-sm border border-line" aria-hidden />{L("Free — click to book", "ख़ाली — बुक करने के लिए क्लिक करें")}</span>
          </div>
        </CardBody>
      </Card>
      <BookedList bookings={data.bookings.filter((b) => b.slotCode === slotCode && b.date.startsWith(`${y}-${pad(m + 1)}`) && b.editionZone === z)} campaigns={data.campaigns} />
      <Dialog open={!!book} onOpenChange={(o) => !o && setBook(null)} title={L("Book e-paper slot", "ई-पेपर स्लॉट बुक करें")} description={book ? `${slot?.name} · ${z} · ${dateFmt(book)} · ${inr(slot?.rateCard ?? 0)}` : undefined}
        footer={<><Button variant="outline" onClick={() => setBook(null)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={() => void confirm()} disabled={!campaignId}>{L("Book", "बुक करें")}</Button></>}>
        {data.campaigns.length ? (
          <Field label={L("Campaign", "अभियान")} htmlFor="bk-camp">
            <Select id="bk-camp" value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>{data.campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          </Field>
        ) : <p className="text-sm text-muted">{L("No active e-paper campaigns.", "कोई सक्रिय ई-पेपर अभियान नहीं।")} <Link href="/ads/campaigns?new=1" className="text-brand underline">{L("Create one", "बनाएँ")}</Link></p>}
      </Dialog>
    </div>
  );
}

function BookedList({ bookings, campaigns }: { bookings: { id: string; date: string; campaignId: string }[]; campaigns: { id: string; name: string }[] }) {
  const L = useL();
  if (!bookings.length) return null;
  return (
    <Card>
      <CardBody>
        <p className="mb-2 text-sm font-semibold">{L("Bookings this month", "इस महीने की बुकिंग")}</p>
        <ul className="divide-y divide-line">
          {[...bookings].sort((a, b) => a.date.localeCompare(b.date)).map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <Badge>{dateFmt(b.date)}</Badge><span className="flex-1">{campaigns.find((c) => c.id === b.campaignId)?.name ?? L("Ended campaign", "समाप्त अभियान")}</span>
              <Button variant="ghost" size="sm" onClick={async () => { await cancelBooking(b.id); toast(L("Booking cancelled", "बुकिंग रद्द")); }}>{L("Cancel booking", "बुकिंग रद्द करें")}</Button>
            </li>
          ))}
        </ul>
      </CardBody>
    </Card>
  );
}
