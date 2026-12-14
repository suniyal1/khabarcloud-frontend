import { describe, expect, it } from "vitest";
import { NOW, type Subscription } from "@khabarcloud/mock-data";
import { GSTIN_RE, checkCoupon, gstSplit, quote } from "./billing";

const sub = (o: Partial<Subscription>): Subscription => ({ tenantId: "t", plan: "starter", status: "active", interval: "monthly", periodEnd: new Date(NOW + 15 * 86_400_000).toISOString(), provider: "razorpay", cancelAtPeriodEnd: false, ...o });

describe("billing", () => {
  it("prorates an upgrade with credit for unused days and adds 18% GST", () => {
    const q = quote(sub({}), "pro", "monthly");
    expect(q.upgrade).toBe(true);
    expect(q.credit).toBe(Math.round(999 * 15 / 30));
    expect(q.amount).toBe(2499 - q.credit);
    expect(q.gst).toBe(Math.round(q.amount * 0.18));
  });
  it("charges nothing now for a downgrade", () => {
    expect(quote(sub({ plan: "pro" }), "starter", "monthly").total).toBe(0);
  });
  it("accepts only known coupons", () => {
    expect(checkCoupon(" launch20 ")?.pct).toBe(20);
    expect(checkCoupon("FREE100")).toBeNull();
  });
  it("validates GSTIN and splits tax by state", () => {
    expect(GSTIN_RE.test("23ABCDE1234F1Z5")).toBe(true);
    expect(GSTIN_RE.test("23ABCDE1234F1X5")).toBe(false);
    expect(gstSplit(180, "23")).toEqual({ cgst: 90, sgst: 90, igst: 0 });
    expect(gstSplit(180, "27")).toEqual({ cgst: 0, sgst: 0, igst: 180 });
  });
});
