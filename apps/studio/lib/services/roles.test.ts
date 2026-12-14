import { describe, expect, it } from "vitest";
import type { Db } from "@khabarcloud/mock-data";
import { editableBy, roleCan, roleLabel, type CustomRole } from "./settings";

const desk: CustomRole = { id: "cr-desk", name: "Desk chief", nameHi: "डेस्क प्रमुख", description: "", perms: ["articles.write", "articles.publish"], basedOn: "reporter", createdAt: "2026-12-10T05:30:00.000Z" };
const db = { kcSettings: { "t-1": { customRoles: [desk] } } } as unknown as Db;

describe("role permission resolution", () => {
  it("grants exactly the custom role's permissions", () => {
    expect(roleCan(db, "t-1", "cr-desk", "articles.publish")).toBe(true);
    expect(roleCan(db, "t-1", "cr-desk", "billing.manage")).toBe(false);
  });
  it("falls back to config for built-in roles", () => {
    expect(roleCan(db, "t-1", "owner", "billing.manage")).toBe(true);
    expect(roleCan(db, "t-1", "admin", "billing.manage")).toBe(false);
    expect(roleCan(db, "t-1", "reporter", "articles.publish")).toBe(false);
  });
  it("gives a deleted or foreign custom role no permissions", () => {
    expect(roleCan(db, "t-1", "cr-gone", "articles.write")).toBe(false);
    expect(roleCan(db, "t-2", "cr-desk", "articles.write")).toBe(false);
    expect(roleCan(db, null, "cr-desk", "articles.write")).toBe(false);
    expect(roleLabel(db, "t-1", "cr-gone")[0]).toBe("Removed role");
  });
  it("lets custom roles edit features only with features.manage", () => {
    expect(editableBy(["admin"], "cr-desk", (p) => roleCan(db, "t-1", "cr-desk", p))).toBe(false);
    expect(editableBy(["admin"], "admin", () => false)).toBe(true);
  });
});
