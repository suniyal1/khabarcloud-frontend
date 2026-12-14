"use client";

import * as React from "react";
import { CheckCircle2, Lock, ShieldCheck, XCircle } from "lucide-react";
import { planByCode, type PlanCode } from "@khabarcloud/config";
import { useQuery } from "@khabarcloud/api-client";
import { Badge, Button, Dialog, Field, Input, SimulatedNote, cn, toast } from "@khabarcloud/ui";
import { checkCoupon, completeCheckout, quote, recordFailedPayment, scheduleDowngrade, subOf } from "@/lib/services/billing";
import { useCurrent } from "@/lib/session";
import { useL, inr, dateFmt } from "@/lib/i18n";

type Step = "review" | "hosted" | "success" | "failed";
const methods = {
  razorpay: [{ id: "upi", en: "UPI Autopay (e-mandate)", hi: "UPI ऑटोपे (ई-मैंडेट)" }, { id: "card", en: "Debit / credit card (RBI e-mandate)", hi: "डेबिट / क्रेडिट कार्ड (RBI ई-मैंडेट)" }, { id: "netbanking", en: "Net banking", hi: "नेट बैंकिंग" }],
  stripe: [{ id: "card", en: "International card", hi: "अंतरराष्ट्रीय कार्ड" }],
} as const;

/** Plan change flow: review (proration, coupon, GST) → provider-hosted checkout mock → success / failure. Never collects card data. */
export function CheckoutDialog({ plan, interval, onClose }: { plan: PlanCode; interval: "monthly" | "yearly"; onClose: () => void }) {
  const L = useL();
  const { tenant, user } = useCurrent();
  const tid = tenant!.id;
  const sub = useQuery((db) => subOf(db, tid), [tid]);
  const [coupon, setCoupon] = React.useState("");
  const [applied, setApplied] = React.useState<ReturnType<typeof checkCoupon>>(null);
  const [couponErr, setCouponErr] = React.useState<string | null>(null);
  const [provider, setProvider] = React.useState<"razorpay" | "stripe">(sub?.provider ?? (tenant!.language === "en-IN" ? "stripe" : "razorpay"));
  const [method, setMethod] = React.useState<string>("upi");
  const [step, setStep] = React.useState<Step>("review");
  const [busy, setBusy] = React.useState(false);
  const q = quote(sub, plan, interval, applied?.pct ?? 0);
  const p = planByCode(plan);
  const methodLabel = methods[provider].find((m) => m.id === method) ?? methods[provider][0];

  const apply = () => {
    const c = checkCoupon(coupon);
    setApplied(c);
    setCouponErr(c ? null : L("This coupon is not valid or has expired", "यह कूपन मान्य नहीं है या समाप्त हो गया"));
  };
  const finish = async (ok: boolean) => {
    setBusy(true);
    const m = L(methodLabel.en, methodLabel.hi);
    if (ok) { await completeCheckout(tid, { plan, interval, provider, method: m, coupon: applied?.code, actor: user!.name }); setStep("success"); toast(L(`You're on ${p.name} now`, `अब आप ${p.name} प्लान पर हैं`)); }
    else { await recordFailedPayment(tid, q.total, m); setStep("failed"); toast(L("Payment failed — nothing was charged", "भुगतान विफल — कोई राशि नहीं कटी"), { tone: "error" }); }
    setBusy(false);
  };
  const downgrade = async () => {
    setBusy(true);
    await scheduleDowngrade(tid, plan, interval, user!.name);
    toast(L(`Downgrade to ${p.name} scheduled for ${dateFmt(sub!.periodEnd)}`, `${dateFmt(sub!.periodEnd)} को ${p.name} पर डाउनग्रेड तय`));
    onClose();
  };

  const title = step === "hosted" ? (provider === "razorpay" ? "Razorpay Checkout" : "Stripe Checkout") : q.upgrade ? L(`Upgrade to ${p.name}`, `${p.name} पर अपग्रेड`) : L(`Downgrade to ${p.name}`, `${p.name} पर डाउनग्रेड`);
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()} title={title} size="md">
      {step === "review" && (
        <div className="space-y-4">
          {!q.upgrade ? (
            <div className="space-y-3 text-sm">
              <p>{L(`Your current plan keeps working until ${dateFmt(sub?.periodEnd ?? new Date().toISOString())}. Then you move to ${p.name}.`, `आपका मौजूदा प्लान ${dateFmt(sub?.periodEnd ?? new Date().toISOString())} तक चलेगा, फिर ${p.name} लागू होगा।`)}</p>
              <ul className="list-disc space-y-1 pl-5 text-muted">
                <li>{L("Content is kept. Features above the new plan are locked, not deleted.", "सामग्री सुरक्षित रहेगी। नए प्लान से ऊपर के फ़ीचर लॉक होंगे, हटेंगे नहीं।")}</li>
                <li>{L(`Storage above ${p.storageGb} GB blocks new uploads until you free space.`, `${p.storageGb} GB से ऊपर स्टोरेज होने पर नए अपलोड रुकेंगे।`)}</li>
                <li>{L("No refund for the current period; no charge today.", "मौजूदा अवधि का रिफ़ंड नहीं; आज कोई शुल्क नहीं।")}</li>
              </ul>
              <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>{L("Keep current plan", "मौजूदा प्लान रखें")}</Button><Button variant="danger" loading={busy} onClick={() => void downgrade()}>{L("Confirm downgrade", "डाउनग्रेड पक्का करें")}</Button></div>
            </div>
          ) : (
            <>
              <dl className="space-y-1.5 rounded-lg border border-line p-3 text-sm">
                <Row k={L(`${p.name}, ${interval === "yearly" ? "yearly" : "monthly"}`, `${p.name}, ${interval === "yearly" ? "वार्षिक" : "मासिक"}`)} v={inr(q.base)} />
                {q.credit > 0 && <Row k={L(`Credit for ${q.daysLeft} unused days`, `${q.daysLeft} बचे दिनों का क्रेडिट`)} v={`− ${inr(q.credit)}`} />}
                {q.discount > 0 && <Row k={`${applied!.code} (${L(applied!.en, applied!.hi)})`} v={`− ${inr(q.discount)}`} />}
                <Row k={L("Taxable amount", "कर योग्य राशि")} v={inr(q.amount)} />
                <Row k="GST 18%" v={inr(q.gst)} />
                <div className="border-t border-line pt-1.5"><Row k={<strong>{L("Total due today", "आज देय")}</strong>} v={<strong>{inr(q.total)}</strong>} /></div>
              </dl>
              {q.credit > 0 && <p className="text-xs text-muted">{L("Proration: unused days of your current plan are credited against the new plan.", "प्रोरेशन: मौजूदा प्लान के बचे दिनों का मूल्य नए प्लान में घटाया गया है।")}</p>}
              <div className="flex items-end gap-2">
                <Field label={L("Coupon code", "कूपन कोड")} htmlFor="coupon" error={couponErr ?? undefined} hint={applied ? L(`Applied: ${applied.en}`, `लागू: ${applied.hi}`) : L("Try LAUNCH20", "LAUNCH20 आज़माएँ")} className="flex-1">
                  <Input id="coupon" value={coupon} onChange={(e) => setCoupon(e.target.value)} aria-invalid={!!couponErr} autoCapitalize="characters" />
                </Field>
                <Button variant="outline" onClick={apply} disabled={!coupon.trim()} className="mb-6">{L("Apply", "लागू करें")}</Button>
              </div>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{L("Pay with", "भुगतान का तरीका")}</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(["razorpay", "stripe"] as const).map((pv) => (
                    <label key={pv} className={cn("flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm", provider === pv ? "border-brand bg-brand-50/50 dark:bg-rose-950/30" : "border-line")}>
                      <input type="radio" name="provider" checked={provider === pv} onChange={() => { setProvider(pv); setMethod(pv === "stripe" ? "card" : "upi"); }} className="accent-[var(--color-brand)]" />
                      <span><span className="block font-medium">{pv === "razorpay" ? "Razorpay" : "Stripe"}</span><span className="text-xs text-muted">{pv === "razorpay" ? L("India: UPI Autopay, cards, net banking", "भारत: UPI ऑटोपे, कार्ड, नेट बैंकिंग") : L("International cards", "अंतरराष्ट्रीय कार्ड")}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="flex items-start gap-2 text-xs text-muted"><Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />{L("You will finish payment on the provider's secure page. KhabarCloud never sees or stores card or UPI details.", "भुगतान प्रदाता के सुरक्षित पेज पर पूरा होगा। KhabarCloud कार्ड या UPI विवरण कभी नहीं देखता या रखता।")}</p>
              <div className="flex justify-end gap-2"><Button variant="outline" onClick={onClose}>{L("Cancel", "रद्द करें")}</Button><Button onClick={() => q.total > 0 ? setStep("hosted") : void finish(true)} loading={busy}>{q.total > 0 ? L(`Continue to pay ${inr(q.total)}`, `${inr(q.total)} भुगतान जारी रखें`) : L("Confirm", "पक्का करें")}</Button></div>
            </>
          )}
        </div>
      )}
      {step === "hosted" && (
        <div className="space-y-4">
          <SimulatedNote>{L("Mock of the provider-hosted checkout. In production this is the provider's own page or modal.", "प्रदाता-होस्टेड चेकआउट का मॉक। असल में यह प्रदाता का अपना पेज होता है।")}</SimulatedNote>
          <div className={cn("rounded-xl border-2 p-4", provider === "razorpay" ? "border-blue-600/40" : "border-indigo-500/40")}>
            <div className="flex items-center justify-between">
              <p className="font-semibold">{provider === "razorpay" ? "Razorpay" : "Stripe"} <span className="text-xs font-normal text-muted">{provider === "razorpay" ? "checkout.razorpay.com" : "checkout.stripe.com"}</span></p>
              <Badge tone="success"><ShieldCheck className="size-3" aria-hidden />{L("Secure", "सुरक्षित")}</Badge>
            </div>
            <p className="mt-2 text-sm">{SUPPLIER_LINE} · <strong>{inr(q.total)}</strong> · {interval === "yearly" ? L("yearly mandate", "वार्षिक मैंडेट") : L("monthly mandate", "मासिक मैंडेट")}</p>
            <fieldset className="mt-3 space-y-1">
              <legend className="sr-only">{L("Method", "तरीका")}</legend>
              {methods[provider].map((m) => (
                <label key={m.id} className="flex min-h-10 items-center gap-2 text-sm"><input type="radio" name="method" checked={methodLabel.id === m.id} onChange={() => setMethod(m.id)} className="accent-[var(--color-brand)]" />{L(m.en, m.hi)}</label>
              ))}
            </fieldset>
            <p className="mt-2 rounded-md bg-surface-2 p-2 text-xs text-muted">{L("Card number / UPI ID would be entered here, on the provider's domain — not in this demo.", "कार्ड नंबर / UPI ID यहाँ प्रदाता के डोमेन पर डाला जाता — इस डेमो में नहीं।")}</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" onClick={() => setStep("review")} disabled={busy}>{L("Back", "वापस")}</Button>
            <Button variant="outline" onClick={() => void finish(false)} loading={busy}>{L("Simulate failure", "विफलता सिम्युलेट करें")}</Button>
            <Button onClick={() => void finish(true)} loading={busy}>{L("Simulate successful payment", "सफल भुगतान सिम्युलेट करें")}</Button>
          </div>
        </div>
      )}
      {step === "success" && (
        <div className="space-y-3 py-4 text-center" role="status">
          <CheckCircle2 className="mx-auto size-12 text-success" aria-hidden />
          <p className="text-lg font-semibold">{L("Payment successful", "भुगतान सफल")}</p>
          <p className="text-sm text-muted">{L(`${p.name} is active. A GST invoice has been added to Invoices.`, `${p.name} सक्रिय है। GST इनवॉइस जोड़ दिया गया है।`)}</p>
          <Button onClick={onClose}>{L("Done", "हो गया")}</Button>
        </div>
      )}
      {step === "failed" && (
        <div className="space-y-3 py-4 text-center" role="alert">
          <XCircle className="mx-auto size-12 text-danger" aria-hidden />
          <p className="text-lg font-semibold">{L("Payment failed", "भुगतान विफल")}</p>
          <p className="text-sm text-muted">{L("The bank declined the mandate. You have not been charged and your plan has not changed.", "बैंक ने मैंडेट अस्वीकार किया। कोई राशि नहीं कटी और प्लान नहीं बदला।")}</p>
          <div className="flex justify-center gap-2"><Button variant="outline" onClick={onClose}>{L("Close", "बंद करें")}</Button><Button onClick={() => setStep("hosted")}>{L("Try again", "फिर कोशिश करें")}</Button></div>
        </div>
      )}
    </Dialog>
  );
}

const SUPPLIER_LINE = "KhabarCloud";

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return <div className="flex justify-between gap-3"><dt>{k}</dt><dd className="tabular-nums">{v}</dd></div>;
}
