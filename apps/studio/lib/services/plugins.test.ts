import { describe, expect, it } from "vitest";
import { generateApiKey, sha256Hex, templateFields } from "./plugins";

describe("plugins service", () => {
  it("generates a key whose stored hash matches and whose prefix is short", async () => {
    const k = await generateApiKey("secret");
    expect(k.full).toMatch(/^sk_live_[0-9A-Za-z]{32}$/);
    expect(k.prefix).toBe(k.full.slice(0, 12));
    expect(k.hash).toBe(await sha256Hex(k.full));
    expect(k.hash).not.toContain(k.full.slice(12));
  });
  it("lists template fields once", () => {
    expect(templateFields("{{a}} {{ b }} {{a}}")).toEqual(["a", "b"]);
  });
});
