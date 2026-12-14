import { describe, expect, it } from "vitest";
import { evaluate, type Rule } from "./rule";

const rule: Rule = { enabled: true, placements: ["home-hero"], audience: { cities: ["indore", "bhopal"], devices: ["mobile", "desktop"], languages: [], subscribers: "all" }, schedule: { daily: "19:00-21:00", tz: "Asia/Kolkata", from: null, to: null }, editRoles: ["owner"] };
const reader = { city: "Indore", device: "mobile" as const, language: "hi-IN", subscriber: true, date: "2026-12-10", time: "19:30" };

describe("feature rule engine", () => {
  it("shows to a matching reader", () => expect(evaluate(rule, reader).visible).toBe(true));
  it("hides outside the city list, device list and time window", () => {
    expect(evaluate(rule, { ...reader, city: "Pune" }).visible).toBe(false);
    expect(evaluate(rule, { ...reader, device: "tablet" }).visible).toBe(false);
    expect(evaluate(rule, { ...reader, time: "22:00" }).visible).toBe(false);
  });
  it("handles windows crossing midnight", () => expect(evaluate({ ...rule, schedule: { ...rule.schedule, daily: "22:00-02:00" } }, { ...reader, time: "01:00" }).visible).toBe(true));
});
