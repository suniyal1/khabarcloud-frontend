import { describe, expect, it } from "vitest";
import { buildDb, resolveHost, articles, sanitizeHtml, csv, readingMinutes } from "./index";
import { articleInput, signupInput } from "./types";

describe("mock data", () => {
  const db = buildDb();

  it("is deterministic", () => {
    expect(JSON.stringify(buildDb())).toBe(JSON.stringify(db));
  });

  it("resolves sub-domains, custom domains and the demo host", () => {
    expect(resolveHost(db, "suryodaytimes.khabarcloud.site")?.id).toBe("t-suryoday");
    expect(resolveHost(db, "puneledger.com")?.id).toBe("t-ledger");
    expect(resolveHost(db, "demo.khabarcloud.site")?.id).toBe("t-suryoday");
    expect(resolveHost(db, "unknown.example.com")).toBeNull();
  });

  it("keeps tenants isolated", () => {
    const list = articles(db, "t-dainik", { status: "all" });
    expect(list.length).toBeGreaterThan(0);
    expect(list.every((a) => a.tenantId === "t-dainik")).toBe(true);
  });

  it("only lists published stories on the public site", () => {
    expect(articles(db, "t-suryoday").every((a) => a.status === "published")).toBe(true);
  });

  it("strips scripts, handlers and javascript: links", () => {
    const out = sanitizeHtml('<p onclick="x()">hi</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>');
    expect(out).not.toMatch(/script|onclick|javascript:/i);
    expect(out).toContain("<p>hi</p>");
  });

  it("escapes CSV cells", () => {
    expect(csv([{ a: 'x,"y"', b: 2 }])).toBe('a,b\n"x,""y""",2');
  });

  it("estimates reading time", () => {
    expect(readingMinutes("<p>" + "शब्द ".repeat(600) + "</p>")).toBe(3);
  });

  it("validates forms with zod", () => {
    expect(signupInput.safeParse({ name: "R", contact: "x", publicationName: "ab", language: "hi-IN", category: "Daily", templateId: "", slug: "A", plan: "pro" }).success).toBe(false);
    expect(articleInput.safeParse({ title: "इंदौर मेट्रो का दूसरा चरण", slug: "indore-metro", kind: "story", categoryId: "c", authorId: "a", language: "hi-IN" }).success).toBe(true);
  });
});
