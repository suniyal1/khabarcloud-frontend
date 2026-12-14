"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CalendarClock, Clock, Minus, Plus } from "lucide-react";
import { addOns, GRACE_DAYS, TRIAL_DAYS, planByCode } from "@khabarcloud/config";
import { useQuery } from "@khabarcloud/api-client";
import { NOW, storageLimitMb } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, Dialog, Field, Progress, Select, Textarea, buttonVariants, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { cancelPendingChange, cancelSubscription, resumeSubscription, retryPastDue, setAddOn, subOf } from "@/lib/services/billing";
import { useCurrent } from "@/lib/session";
import { useL, inr, dateFmt, num } from "@/lib/i18n";

const DAY = 86_400_000;
const editionLimit = { free: 4, starter: 31, pro: null, business: null } as const;
const pageLimit = { free: 8, starter: 16, pro: 32, business: 64 } as const;

export default function BillingOverview() {
  const L = useL();
  const { tenant, user } = useCurrent();
  const t = tenant!;
  const data = useQuery((db) => ({
    sub: subOf(db, t.id),
    failed: db.invoices.find((i) => i.tenantId === t.id && i.status === "failed"),
    invoices: db.invoices.filter((i) => i.tenantId === t.id).slice(0, 6),
    maxPages: Math.max(0, ...db.editions.filter((e) => e.tenantId === t.id).map((e) => e.pageCount)),
  }), [t.id]);
  const { sub } = data;
  const plan = planByCode(sub?.plan ?? t.plan);
  const extra = sub?.addOns ?? {};
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [busy, setBusy] = React.useState<string | null>(null);

  const storageLimit = storageLimitMb(t.plan) + (extra["storage-50"] ?? 0) * 50 * 1024;
  const storagePct = (t.storageUsedMb / storageLimit) * 100;
  const seatLimit = plan.seats === null ? null : plan.seats + (extra["seat"] ?? 0);
  const trialLeft = t.trialEndsAt ? Math.max(0, Math.ceil((Date.parse(t.trialEndsAt) - NOW) / DAY)) : null;
  const graceLeft = data.failed ? Math.max(0, GRACE_DAYS - Math.floor((NOW - Date.parse(data.failed.date)) / DAY)) : GRACE_DAYS;
  const pending = sub?.pendingPlan;
  const addOnTotal = addOns.reduce((s, a) => s + (extra[a.code] ?? 0) * a.price, 0);

  const retry = async (ok: boolean) => {
    setBusy(ok ? "ok" : "fail");
    const res = await retryPastDue(t.id, "UPI Autopay", ok);
    setBusy(null);
    toast(res ? L("Payment received. Your account is active again.", "भुगतान मिला। खाता फिर सक्रिय है।") : L("Retry failed. The provider will try again tomorrow.", "दोबारा प्रयास विफल। प्रदाता कल फिर कोशिश करेगा।"), { tone: res ? "success" : "error" });
  };

  return (
    <div className="space-y-6">
      {sub?.status === "past_due" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <AlertTriangle className="size-5 shrink-0" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold">{L(`Payment failed — ${graceLeft} of ${GRACE_DAYS} grace days left`, `भुगतान विफल — ${GRACE_DAYS} में से ${graceLeft} छूट दिन बाकी`)}</p>
            <p>{L("Your site keeps working during the grace period. If payment does not go through, the account moves to Free: premium features lock, content is kept.", "छूट अवधि में साइट चलती रहेगी। भुगतान न होने पर खाता फ़्री पर आ जाएगा: प्रीमियम फ़ीचर लॉक होंगे, सामग्री सुरक्षित रहेगी।")}</p>
          </div>
          <Button variant="outline" size="sm" loading={busy === "fail"} onClick={() => void retry(false)}>{L("Simulate failed retry", "विफल प्रयास सिम्युलेट करें")}</Button>
          <Button size="sm" loading={busy === "ok"} onClick={() => void retry(true)}>{L("Retry payment now", "अभी भुगतान करें")}</Button>
        </div>
      )}
      {t.status === "trialing" && trialLeft !== null && (
        <Card className="border-amber-300 dark:border-amber-900">
          <CardBody className="flex flex-wrap items-center gap-4">
            <Clock className="size-6 text-amber" aria-hidden />
            <div className="min-w-48 flex-1 space-y-2">
              <p className="font-semibold">{L(`Free ${TRIAL_DAYS}-day Pro trial: ${trialLeft} days left`, `${TRIAL_DAYS} दिन का मुफ़्त प्रो ट्रायल: ${trialLeft} दिन बाकी`)}</p>
              <Progress value={((TRIAL_DAYS - trialLeft) / TRIAL_DAYS) * 100} tone="warning" label={L("Trial used", "ट्रायल उपयोग")} />
              <p className="text-xs text-muted">{L(`Ends ${dateFmt(t.trialEndsAt!)}. No card was needed. Without a plan the site moves to Free and keeps all content.`, `${dateFmt(t.trialEndsAt!)} को समाप्त। कार्ड की ज़रूरत नहीं थी। प्लान न चुनने पर साइट फ़्री पर आएगी, सामग्री सुरक्षित रहेगी।`)}</p>
            </div>
            <Link href="/billing/plans" className={buttonVariants()}>{L("Choose a plan", "प्लान चुनें")}</Link>
          </CardBody>
        </Card>
      )}
      {sub?.cancelAtPeriodEnd && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2 p-4 text-sm">
          <CalendarClock className="size-5" aria-hidden />
          <p className="flex-1">{L(`Cancelled: ${plan.name} keeps working until ${dateFmt(sub.periodEnd)}, then the site moves to Free.`, `रद्द: ${plan.name} ${dateFmt(sub.periodEnd)} तक चलेगा, फिर साइट फ़्री पर आएगी।`)}</p>
          <Button size="sm" onClick={async () => { await resumeSubscription(t.id); toast(L("Subscription resumed", "सदस्यता फिर शुरू")); }}>{L("Resume subscription", "सदस्यता जारी रखें")}</Button>
        </div>
      )}
      {pending && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2 p-4 text-sm">
          <CalendarClock className="size-5" aria-hidden />
          <p className="flex-1">{L(`Downgrade to ${planByCode(pending.plan).name} scheduled for ${dateFmt(sub!.periodEnd)}.`, `${dateFmt(sub!.periodEnd)} को ${planByCode(pending.plan).name} पर डाउनग्रेड तय है।`)}</p>
          <Button size="sm" variant="outline" onClick={async () => { await cancelPendingChange(t.id); toast(L("Scheduled change cancelled", "तय बदलाव रद्द")); }}>{L("Keep current plan", "मौजूदा प्लान रखें")}</Button>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-1">
          <CardHeader title={L("Current plan", "मौजूदा प्लान")} action={sub && <StatusBadge status={sub.status} />} />
          <CardBody className="space-y-3">
            <p className="text-3xl font-bold">{plan.name}</p>
            <p className="text-sm text-muted">
              {plan.priceMonthly === 0 ? L("Free forever", "हमेशा मुफ़्त") : sub?.interval === "yearly" ? `${inr(plan.priceYearly ?? 0)} / ${L("year", "वर्ष")} + GST` : `${inr(plan.priceMonthly)} / ${L("month", "माह")} + GST`}
            </p>
            {sub && plan.priceMonthly > 0 && <p className="text-sm">{L("Renews", "नवीनीकरण")} {dateFmt(sub.periodEnd)} · {sub.provider === "stripe" ? "Stripe" : "Razorpay"}</p>}
            {addOnTotal > 0 && <p className="text-sm">{L("Add-ons", "ऐड-ऑन")}: {inr(addOnTotal)} / {L("month", "माह")}</p>}
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/billing/plans" className={buttonVariants()}>{L("Change plan", "प्लान बदलें")}</Link>
              {plan.priceMonthly > 0 && !sub?.cancelAtPeriodEnd && <Button variant="outline" onClick={() => setCancelOpen(true)}>{L("Cancel subscription", "सदस्यता रद्द करें")}</Button>}
            </div>
          </CardBody>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title={L("Usage this month", "इस महीने का उपयोग")} description={L("Warnings at 80% and 100%. At 100% uploads stop; nothing is deleted.", "80% और 100% पर चेतावनी। 100% पर अपलोड रुकते हैं; कुछ हटाया नहीं जाता।")} />
          <CardBody className="grid gap-5 sm:grid-cols-2">
            <Meter label={L("Media storage", "मीडिया स्टोरेज")} used={t.storageUsedMb / 1024} limit={storageLimit / 1024} unit="GB" />
            <Meter label={L("Team seats", "टीम सीटें")} used={t.seatsUsed} limit={seatLimit} />
            <Meter label={L("E-paper editions", "ई-पेपर संस्करण")} used={t.editionsThisMonth} limit={editionLimit[t.plan]} />
            <Meter label={L("Pages per edition (largest)", "प्रति संस्करण पेज (अधिकतम)")} used={data.maxPages} limit={pageLimit[t.plan]} />
            <Meter label={L("Articles", "ख़बरें")} used={t.articlesThisMonth} limit={plan.articlesPerMonth} />
          </CardBody>
        </Card>
      </div>
      {storagePct >= 80 && (
        <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {storagePct >= 100 ? L("Storage is full: new uploads are blocked. Add storage or delete unused media.", "स्टोरेज भर गया: नए अपलोड बंद हैं। स्टोरेज जोड़ें या पुरानी मीडिया हटाएँ।") : L(`Storage is ${storagePct.toFixed(0)}% used.`, `स्टोरेज ${storagePct.toFixed(0)}% उपयोग में।`)}
        </p>
      )}

      <Card>
        <CardHeader title={L("Add-ons", "ऐड-ऑन")} description={L("Billed monthly with your plan, plus GST.", "प्लान के साथ मासिक बिल, GST अतिरिक्त।")} />
        <CardBody className="grid gap-3 md:grid-cols-3">
          {addOns.map((a) => {
            const qty = extra[a.code] ?? 0;
            const locked = t.plan === "free";
            return (
              <div key={a.code} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3">
                <div><p className="font-medium">{a.name}</p><p className="text-xs text-muted">{inr(a.price)} / {L("month", "माह")}</p></div>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="iconSm" disabled={locked || qty === 0} onClick={async () => { await setAddOn(t.id, a.code, qty - 1); toast(L(`${a.name}: ${qty - 1}`, `${a.name}: ${qty - 1}`)); }} aria-label={L(`Remove one ${a.name}`, `एक ${a.name} घटाएँ`)}><Minus /></Button>
                  <span className="w-6 text-center tabular-nums" aria-live="polite">{qty}</span>
                  <Button variant="outline" size="iconSm" disabled={locked} onClick={async () => { await setAddOn(t.id, a.code, qty + 1); toast(L(`${a.name} added`, `${a.name} जोड़ा गया`)); }} aria-label={L(`Add one ${a.name}`, `एक ${a.name} जोड़ें`)}><Plus /></Button>
                </div>
              </div>
            );
          })}
          {t.plan === "free" && <p className="text-xs text-muted md:col-span-3">{L("Add-ons are available on paid plans.", "ऐड-ऑन पेड प्लान में उपलब्ध हैं।")}</p>}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={L("Subscription history", "सदस्यता इतिहास")} action={<Link href="/billing/invoices" className="text-sm text-brand underline">{L("All invoices", "सभी इनवॉइस")}</Link>} />
        <CardBody>
          {data.invoices.length ? (
            <ol className="space-y-2 text-sm">
              {data.invoices.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center gap-2">
                  <span className="w-28 text-muted">{dateFmt(i.date)}</span>
                  <Badge>{planByCode(i.plan).name}</Badge>
                  <Link href={`/billing/invoices/${i.id}`} className="font-mono text-xs hover:text-brand">{i.number}</Link>
                  <span className="ml-auto tabular-nums">{inr(i.total)}</span>
                  <StatusBadge status={i.status} />
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-muted">{L("No paid periods yet.", "अभी कोई भुगतान अवधि नहीं।")}</p>}
        </CardBody>
      </Card>
      {cancelOpen && <CancelDialog onClose={() => setCancelOpen(false)} periodEnd={sub!.periodEnd} tenantId={t.id} actor={user!.name} />}
    </div>
  );
}

function Meter({ label, used, limit, unit = "" }: { label: string; used: number; limit: number | null; unit?: string }) {
  const L = useL();
  const pct = limit ? (used / limit) * 100 : 0;
  const tone = pct >= 100 ? "danger" : pct >= 80 ? "warning" : "brand";
  const f = (n: number) => (unit === "GB" ? n.toFixed(1) : num(n));
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between gap-2 text-sm"><span>{label}</span><span className="tabular-nums text-muted">{f(used)}{unit && ` ${unit}`} / {limit === null ? L("Unlimited", "असीमित") : `${f(limit)}${unit && ` ${unit}`}`}</span></div>
      {limit === null ? <Progress value={4} tone="success" label={label} /> : <Progress value={pct} tone={tone} label={label} />}
      {limit !== null && pct >= 80 && <p className="text-xs font-medium text-danger">{pct >= 100 ? L("Limit reached", "सीमा पूरी") : L(`${pct.toFixed(0)}% used`, `${pct.toFixed(0)}% उपयोग`)}</p>}
    </div>
  );
}

const reasons = [["price", "Too expensive", "बहुत महँगा"], ["features", "Missing features", "फ़ीचर नहीं हैं"], ["closing", "Closing the publication", "प्रकाशन बंद कर रहे हैं"], ["switching", "Moving to another platform", "दूसरे प्लेटफ़ॉर्म पर जा रहे हैं"], ["other", "Other", "अन्य"]] as const;

function CancelDialog({ onClose, periodEnd, tenantId, actor }: { onClose: () => void; periodEnd: string; tenantId: string; actor: string }) {
  const L = useL();
  const [reason, setReason] = React.useState("");
  const [note, setNote] = React.useState("");
  const [err, setErr] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const submit = async () => {
    if (!reason) { setErr(true); return; }
    setBusy(true);
    await cancelSubscription(tenantId, `${reason}${note ? `: ${note}` : ""}`, actor);
    toast(L(`Cancelled. Everything keeps working until ${dateFmt(periodEnd)}.`, `रद्द। ${dateFmt(periodEnd)} तक सब चलता रहेगा।`));
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={L("Cancel subscription", "सदस्यता रद्द करें")} footer={<><Button variant="outline" onClick={onClose}>{L("Keep my plan", "प्लान रखें")}</Button><Button variant="danger" loading={busy} onClick={() => void submit()}>{L("Cancel at period end", "अवधि समाप्ति पर रद्द करें")}</Button></>}>
      <div className="space-y-4 text-sm">
        <ul className="list-disc space-y-1 pl-5">
          <li>{L(`Your site and studio keep working until ${dateFmt(periodEnd)}.`, `आपकी साइट व स्टूडियो ${dateFmt(periodEnd)} तक चलते रहेंगे।`)}</li>
          <li>{L("Then the account moves to Free. Content is kept; the custom domain stays for 30 days.", "फिर खाता फ़्री पर आएगा। सामग्री सुरक्षित रहेगी; कस्टम डोमेन 30 दिन रहेगा।")}</li>
          <li>{L("A full data export (JSON + media) is always available.", "पूरा डेटा निर्यात (JSON + मीडिया) हमेशा उपलब्ध है।")} <Link href="/settings/account" className="text-brand underline">{L("Export data", "डेटा निर्यात करें")}</Link></li>
        </ul>
        <Field label={L("Why are you cancelling?", "रद्द करने का कारण?")} htmlFor="cx-reason" error={err ? L("Pick a reason", "कारण चुनें") : undefined} required>
          <Select id="cx-reason" value={reason} onChange={(e) => { setReason(e.target.value); setErr(false); }} aria-invalid={err}>
            <option value="">{L("Choose…", "चुनें…")}</option>
            {reasons.map(([v, en, hi]) => <option key={v} value={v}>{L(en, hi)}</option>)}
          </Select>
        </Field>
        <Field label={L("Anything we could do better? (optional)", "हम क्या बेहतर कर सकते हैं? (वैकल्पिक)")} htmlFor="cx-note"><Textarea id="cx-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></Field>
      </div>
    </Dialog>
  );
}
