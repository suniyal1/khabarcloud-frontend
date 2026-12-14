import { describe, expect, it } from "vitest";
import { sanitizeCss } from "./css";
import { listZipEntries, unsafeZipPath } from "./zip";

describe("sanitizeCss", () => {
  it("drops imports, external urls and expressions and scopes selectors", () => {
    const r = sanitizeCss(`@import url("https://x.io/a.css");\nh1, .lead { color: red; background: url(http://evil/x.png) }\n@media (max-width: 600px) { body { width: expression(alert(1)) } }`, "t-suryoday");
    expect(r.css).not.toMatch(/@import|http|expression/);
    expect(r.css).toContain(".t-t-suryoday h1, .t-t-suryoday .lead");
    expect(r.css).toContain("@media (max-width: 600px)");
    expect(r.css).toMatch(/\.t-t-suryoday \{/);
    expect(r.removed.length).toBe(3);
  });
});

describe("zip reader", () => {
  it("flags zip-slip paths", () => {
    expect(unsafeZipPath("../etc/passwd")).toBe(true);
    expect(unsafeZipPath("/abs.css")).toBe(true);
    expect(unsafeZipPath("assets/logo.png")).toBe(false);
  });
  it("lists entries of a stored zip", () => {
    // Minimal zip with one stored entry "a.json" containing "{}".
    const name = new TextEncoder().encode("a.json");
    const data = new TextEncoder().encode("{}");
    const lh = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint32(18, 2, true); lv.setUint32(22, 2, true); lv.setUint16(26, name.length, true);
    lh.set(name, 30); lh.set(data, 30 + name.length);
    const cd = new Uint8Array(46 + name.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint32(20, 2, true); cv.setUint32(24, 2, true); cv.setUint16(28, name.length, true); cv.setUint32(42, 0, true);
    cd.set(name, 46);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(10, 1, true); ev.setUint32(12, cd.length, true); ev.setUint32(16, lh.length, true);
    const buf = new Uint8Array([...lh, ...cd, ...end]).buffer;
    expect(listZipEntries(buf).map((e) => e.name)).toEqual(["a.json"]);
  });
});
