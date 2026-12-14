import { describe, expect, it } from "vitest";
import { htmlToText, wordDiff } from "./diff";
import { allowedActions, slugify } from "@/lib/services/content";

describe("wordDiff", () => {
  it("marks added and removed words and rebuilds both sides", () => {
    const parts = wordDiff("metro trial on Monday", "metro trial run on Tuesday");
    const side = (skip: "add" | "del") => parts.filter((p) => p.op !== skip).map((p) => p.text).join("");
    expect(side("add")).toBe("metro trial on Monday");
    expect(side("del")).toBe("metro trial run on Tuesday");
    expect(parts.some((p) => p.op === "add" && p.text.includes("Tuesday"))).toBe(true);
    expect(parts.some((p) => p.op === "del" && p.text.includes("Monday"))).toBe(true);
  });
  it("strips html to text", () => {
    expect(htmlToText("<p>नमस्ते <b>इंदौर</b></p>")).toBe("नमस्ते इंदौर");
  });
});

describe("newsroom rules", () => {
  it("reporters cannot publish; editors can", () => {
    expect(allowedActions("draft", false)).toEqual(["submit"]);
    expect(allowedActions("review", false)).not.toContain("approve");
    expect(allowedActions("review", true)).toContain("approve");
    expect(allowedActions("approved", true)).toContain("publish");
  });
  it("slugifies latin titles and falls back for Devanagari", () => {
    expect(slugify("Indore Metro: Phase 2 trial!")).toBe("indore-metro-phase-2-trial");
    expect(slugify("इंदौर मेट्रो")).toMatch(/^khabar-\d{4}-\d{2}-\d{2}$/);
  });
});
