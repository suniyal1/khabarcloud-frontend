import { expect, test } from "@playwright/test";

const SITE = "http://localhost:4100";

test("home page shows Hindi news, ad labels and no horizontal scroll", async ({ page }) => {
  await page.goto(`${SITE}/?tenant=suryodaytimes`);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await expect(page.getByText("AD / विज्ञापन").filter({ visible: true }).first()).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("article page has share links and JSON-LD", async ({ page }) => {
  await page.goto(`${SITE}/khel/ranji-4821?tenant=suryodaytimes`);
  await expect(page.locator("h1")).toContainText("रणजी");
  await expect(page.locator('a[href*="wa.me"]').first()).toBeVisible();
  expect(await page.locator('script[type="application/ld+json"]').count()).toBeGreaterThan(0);
});

test("English tenant switches language", async ({ page }) => {
  await page.goto(`${SITE}/?tenant=puneledger`);
  await expect(page.locator("html")).toHaveAttribute("lang", /en/);
});

test("e-paper reader opens", async ({ page }) => {
  await page.goto(`${SITE}/epaper/t-suryoday-ed-0?tenant=suryodaytimes`);
  await expect(page.locator("img, svg").first()).toBeVisible();
});

test("SEO feeds respond", async ({ request }) => {
  for (const p of ["/robots.txt", "/sitemap.xml", "/news-sitemap.xml", "/rss.xml"]) {
    expect((await request.get(`${SITE}${p}`)).status(), p).toBe(200);
  }
});

test("reader can switch a Hindi paper to English and back", async ({ page }) => {
  await page.goto(`${SITE}/khel/ranji-4821?tenant=suryodaytimes`);
  await page.getByRole("link", { name: "English" }).click();
  await expect(page.locator("h1")).toContainText("Ranji Trophy");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-IN");
  await page.getByRole("link", { name: "हिन्दी" }).click();
  await expect(page.locator("h1")).toContainText("रणजी");
});
