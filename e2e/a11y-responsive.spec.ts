import AxeBuilder from "@axe-core/playwright";
import { fakeApi } from "./fake-api";
import { expect, test, type Page } from "@playwright/test";

// WCAG 2.2 AA (axe tags) and no horizontal scroll from 320 to 1920 px. Runs once (desktop project); widths are set per check.
const SITE = "http://localhost:4100";
const STUDIO = process.env.KC_STUDIO_URL ?? "http://localhost:4101";
const widths = [320, 375, 768, 1024, 1280, 1920];

const sitePages = ["/", "/khel", "/khel/ranji-4821", "/search?q=इंदौर", "/epaper", "/epaper/t-suryoday-ed-0", "/rashifal", "/subscribe", "/login"];
const studioPublic = ["/", "/pricing", "/product", "/login", "/signup"];
const studioApp = ["/dashboard", "/articles", "/articles/t-suryoday-a-1", "/media", "/site", "/themes", "/epaper", "/ads", "/ads/slots", "/billing", "/features", "/plugins", "/widgets", "/analytics", "/seo", "/settings/team", "/settings/roles"];

test.skip(({ isMobile }) => isMobile, "widths are covered explicitly");

async function signIn(page: Page) {
  await fakeApi(page);
  await page.goto(`${STUDIO}/login`);
  await page.evaluate(() => localStorage.setItem("kc-studio-session", JSON.stringify({ state: { userId: "u-owner-t-suryoday", tenantId: "t-suryoday", roleOverride: null, lang: "en", theme: "light" }, version: 0 })));
}

async function audit(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).exclude("iframe").analyze();
  const serious = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.nodes.length}× ${v.nodes[0]?.target.join(" ")} | ${(v.nodes[0]?.any[0]?.message ?? v.nodes[0]?.failureSummary ?? "").slice(0, 160)} | ${v.nodes[0]?.html.slice(0, 140)}`), url).toEqual([]);
}

async function noOverflow(page: Page, url: string) {
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(url);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, `${url} @ ${w}px`).toBeLessThanOrEqual(1);
  }
}

for (const p of sitePages) {
  test(`site a11y ${p}`, async ({ page }) => audit(page, `${SITE}${p}?tenant=suryodaytimes`.replace("?q=इंदौर?tenant", "?q=इंदौर&tenant")));
  test(`site widths ${p}`, async ({ page }) => noOverflow(page, `${SITE}${p}`));
}
for (const p of studioPublic) {
  test(`studio a11y ${p}`, async ({ page }) => audit(page, `${STUDIO}${p}`));
  test(`studio widths ${p}`, async ({ page }) => noOverflow(page, `${STUDIO}${p}`));
}
for (const p of studioApp) {
  test(`app a11y ${p}`, async ({ page }) => { await signIn(page); await audit(page, `${STUDIO}${p}`); });
  test(`app widths ${p}`, async ({ page }) => { await signIn(page); await noOverflow(page, `${STUDIO}${p}`); });
}
