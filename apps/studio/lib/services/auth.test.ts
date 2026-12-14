import { describe, expect, it } from "vitest";
import { demoTotp, safeNext, samples, slugProblem } from "./auth";

describe("auth service", () => {
  it("only allows same-origin relative next paths", () => {
    expect(safeNext("/articles?x=1")).toBe("/articles?x=1");
    expect(safeNext("//evil.example")).toBeNull();
    expect(safeNext("/\\evil.example")).toBeNull();
    expect(safeNext("https://evil.example")).toBeNull();
    expect(safeNext(null)).toBeNull();
  });
  it("rejects bad, reserved and taken sub-domains", () => {
    const db = { tenants: [{ slug: "suryodaytimes" }] } as Parameters<typeof slugProblem>[0];
    expect(slugProblem(db, "ab")).toBe("format");
    expect(slugProblem(db, "-abc")).toBe("format");
    expect(slugProblem(db, "admin")).toBe("reserved");
    expect(slugProblem(db, "suryodaytimes")).toBe("taken");
    expect(slugProblem(db, "malwa-samachar")).toBeNull();
  });
  it("makes a stable 6-digit TOTP per 30 s window", () => {
    expect(demoTotp("u1", 60_000)).toMatch(/^\d{6}$/);
    expect(demoTotp("u1", 60_000)).toBe(demoTotp("u1", 89_999));
  });
});

it("provisioning seeds 12 sample articles per language (PDF §6.4)", () => {
  expect(samples.hi).toHaveLength(12);
  expect(samples.en).toHaveLength(12);
});
