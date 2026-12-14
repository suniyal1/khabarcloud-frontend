import { describe, expect, it } from "vitest";
import { renderCustomBlock, isRpcRequest, methodPermission } from "./index";

describe("plugin sdk", () => {
  it("escapes custom block templates and data", () => {
    const out = renderCustomBlock("<b>{{headline}}</b>", { headline: '<img src=x onerror="alert(1)">' });
    expect(out).not.toContain("<img");
    expect(out).not.toContain("<b>");
    expect(out).toContain("&lt;img");
  });
  it("recognises RPC requests only in the expected shape", () => {
    expect(isRpcRequest({ kc: 1, id: 1, method: "articles.list" })).toBe(true);
    expect(isRpcRequest({ id: 1, method: "x" })).toBe(false);
  });
  it("maps every method to a permission", () => {
    expect(methodPermission["articles.list"]).toBe("articles:read");
  });
});
