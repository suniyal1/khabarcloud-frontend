import { request } from "@khabarcloud/api-client";
import { GST_RATE, planByCode, planOrder, type PlanCode } from "@khabarcloud/config";
import { NOW, newId, type BillingProfile, type Db, type Subscription } from "@khabarcloud/mock-data";
import { writeAudit } from "./admin";

// Billing lifecycle (PDF §17), all mocked. The payment provider is simulated as a hosted page; no card data ever reaches this code.

export interface SubExtra { addOns?: Record<string, number>; pendingPlan?: { plan: PlanCode; interval: "monthly" | "yearly" } | null; cancelReason?: string }
export type Sub = Subscription & SubExtra;
export const subOf = (db: Db, tenantId: string) => db.subscriptions.find((s) => s.tenantId === tenantId) as Sub | undefined;

const COUPONS: Record<string, { pct: number; en: string; hi: string }> = {
  LAUNCH20: { pct: 20, en: "20% off the first invoice", hi: "पहले इनवॉइस पर 20% छूट" },
};
export function checkCoupon(code: string) {
  const c = COUPONS[code.trim().toUpperCase()];
  return c ? { code: code.trim().toUpperCase(), ...c } : null;
}

export const price = (plan: PlanCode, interval: "monthly" | "yearly") => {
  const p = planByCode(plan);
  return interval === "yearly" ? p.priceYearly ?? p.priceMonthly * 12 : p.priceMonthly;
};

/** Quote for a plan change. Upgrades charge now with credit for unused days; downgrades take effect at period end. */
export function quote(sub: Sub | undefined, plan: PlanCode, interval: "monthly" | "yearly", couponPct = 0) {
  const current = sub?.plan ?? "free";
  const upgrade = (sub?.status === "trialing" && plan !== "free") || planOrder.indexOf(plan) > planOrder.indexOf(current) || (plan === current && interval !== sub?.interval);
  const daysLeft = sub ? Math.max(0, Math.ceil((Date.parse(sub.periodEnd) - NOW) / 86_400_000)) : 0;
  const periodDays = sub?.interval === "yearly" ? 365 : 30;
  const paying = sub && (sub.status === "active" || sub.status === "past_due");
  const credit = paying && upgrade ? Math.round(price(current, sub.interval) * (daysLeft / periodDays)) : 0;
  const base = price(plan, interval);
  const discount = Math.round(base * couponPct / 100);
  const amount = upgrade ? Math.max(0, base - credit - discount) : 0;
  const gst = Math.round(amount * GST_RATE);
  return { upgrade, daysLeft, credit, base, discount, amount, gst, total: amount + gst };
}

function invoiceNo(db: Db) { return `KC/26-27/${String(1000 + db.invoices.length).padStart(5, "0")}`; }

export const completeCheckout = (tenantId: string, opts: { plan: PlanCode; interval: "monthly" | "yearly"; provider: "razorpay" | "stripe"; method: string; coupon?: string; actor: string }) =>
  request("billing.checkout.complete", (db) => {
    const sub = subOf(db, tenantId);
    const tenant = db.tenants.find((t) => t.id === tenantId);
    if (!sub || !tenant) throw new Error("No subscription");
    const q = quote(sub, opts.plan, opts.interval, checkCoupon(opts.coupon ?? "")?.pct ?? 0);
    const at = new Date().toISOString();
    if (q.total > 0) {
      db.invoices.unshift({ id: newId("inv"), tenantId, number: invoiceNo(db), date: at.slice(0, 10), plan: opts.plan, amount: q.amount, gst: q.gst, total: q.total, status: "paid", provider: opts.provider });
      db.payments.unshift({ id: newId("pay"), tenantId, at, amount: q.total, method: opts.method, status: "captured", reference: `${opts.provider === "razorpay" ? "pay" : "pi"}_${Math.random().toString(36).slice(2, 12)}` });
    }
    Object.assign(sub, { plan: opts.plan, interval: opts.interval, status: "active", provider: opts.provider, cancelAtPeriodEnd: false, pendingPlan: null, periodEnd: new Date(NOW + (opts.interval === "yearly" ? 365 : 30) * 86_400_000).toISOString() });
    Object.assign(tenant, { plan: opts.plan, status: "active", trialEndsAt: null });
    writeAudit(db, { actor: opts.actor, action: "subscription.change", target: `${tenant.slug} → ${opts.plan} (${opts.interval})` });
    return q;
  }, 900);

export const recordFailedPayment = (tenantId: string, amount: number, method: string) =>
  request("billing.checkout.failed", (db) => {
    db.payments.unshift({ id: newId("pay"), tenantId, at: new Date().toISOString(), amount, method, status: "failed", reference: `fail_${Math.random().toString(36).slice(2, 10)}` });
  }, 400);

export const scheduleDowngrade = (tenantId: string, plan: PlanCode, interval: "monthly" | "yearly", actor: string) =>
  request("billing.downgrade.schedule", (db) => {
    const sub = subOf(db, tenantId);
    if (!sub) return;
    sub.pendingPlan = { plan, interval };
    writeAudit(db, { actor, action: "subscription.downgrade_scheduled", target: `${tenantId} → ${plan} at period end` });
  });

export const cancelPendingChange = (tenantId: string) => request("billing.downgrade.cancel", (db) => { const s = subOf(db, tenantId); if (s) s.pendingPlan = null; }, 300);

/** Retry the failed invoice during the grace period (simulated provider retry). */
export const retryPastDue = (tenantId: string, method: string, succeed: boolean) =>
  request("billing.retry", (db) => {
    const sub = subOf(db, tenantId);
    const inv = db.invoices.find((i) => i.tenantId === tenantId && i.status === "failed");
    const amount = inv?.total ?? 0;
    db.payments.unshift({ id: newId("pay"), tenantId, at: new Date().toISOString(), amount, method, status: succeed ? "captured" : "failed", reference: `retry_${Math.random().toString(36).slice(2, 10)}` });
    if (!succeed) return false;
    if (inv) inv.status = "paid";
    if (sub) sub.status = "active";
    const t = db.tenants.find((x) => x.id === tenantId);
    if (t && t.status === "past_due") t.status = "active";
    return true;
  }, 900);

export const cancelSubscription = (tenantId: string, reason: string, actor: string) =>
  request("billing.cancel", (db) => {
    const sub = subOf(db, tenantId);
    if (!sub) return;
    sub.cancelAtPeriodEnd = true;
    sub.cancelReason = reason;
    writeAudit(db, { actor, action: "subscription.cancel", target: tenantId, reason });
  });

export const resumeSubscription = (tenantId: string) => request("billing.resume", (db) => { const s = subOf(db, tenantId); if (s) { s.cancelAtPeriodEnd = false; s.cancelReason = undefined; } });

export const setAddOn = (tenantId: string, code: string, qty: number) =>
  request("billing.addon", (db) => {
    const s = subOf(db, tenantId);
    if (!s) return;
    s.addOns = { ...(s.addOns ?? {}), [code]: Math.max(0, Math.min(20, qty)) };
  }, 400);

export const saveBillingProfile = (p: BillingProfile) =>
  request("billing.profile.save", (db) => {
    const i = db.billingProfiles.findIndex((x) => x.tenantId === p.tenantId);
    if (i >= 0) db.billingProfiles[i] = p; else db.billingProfiles.push(p);
  });

// GSTIN: 2-digit state code, 10-char PAN, entity number, "Z", checksum character.
export const GSTIN_RE = /^(\d{2})[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const SUPPLIER = { name: "KhabarCloud Technologies Pvt Ltd (demo)", gstin: "23AAKCK4821M1Z3", stateCode: "23", address: "Vijay Nagar, Indore, Madhya Pradesh 452010", sac: "998315" };

export const states: [string, string][] = [
  ["01", "Jammu & Kashmir"], ["02", "Himachal Pradesh"], ["03", "Punjab"], ["04", "Chandigarh"], ["05", "Uttarakhand"], ["06", "Haryana"], ["07", "Delhi"], ["08", "Rajasthan"],
  ["09", "Uttar Pradesh"], ["10", "Bihar"], ["18", "Assam"], ["19", "West Bengal"], ["20", "Jharkhand"], ["21", "Odisha"], ["22", "Chhattisgarh"], ["23", "Madhya Pradesh"],
  ["24", "Gujarat"], ["27", "Maharashtra"], ["29", "Karnataka"], ["30", "Goa"], ["32", "Kerala"], ["33", "Tamil Nadu"], ["36", "Telangana"], ["37", "Andhra Pradesh"],
];

/** Intra-state supply → CGST + SGST (9% + 9%); inter-state → IGST 18%. */
export function gstSplit(gst: number, buyerState: string) {
  if (buyerState === SUPPLIER.stateCode) { const half = Math.round(gst / 2); return { cgst: half, sgst: gst - half, igst: 0 }; }
  return { cgst: 0, sgst: 0, igst: gst };
}
