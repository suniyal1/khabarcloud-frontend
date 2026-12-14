import { expect, test } from "@playwright/test";
import { fakeApi } from "./fake-api";

const STUDIO = process.env.KC_STUDIO_URL ?? "http://localhost:4101";

test("marketing home and pricing render", async ({ page }) => {
  await page.goto(STUDIO);
  await expect(page.getByRole("heading").first()).toBeVisible();
  await page.goto(`${STUDIO}/pricing`);
  await expect(page.getByText(/GST/).first()).toBeVisible();
});

test("protected pages redirect to login", async ({ page }) => {
  await page.goto(`${STUDIO}/dashboard`);
  await expect(page).toHaveURL(/\/login/);
});

test("owner signs in with code and 2FA, then reaches dashboard and core modules", async ({ page }) => {
  await fakeApi(page);
  await page.goto(`${STUDIO}/login`);
  await expect(page.getByText(/Demo accounts/)).toHaveCount(0);
  await page.getByLabel(/Email or mobile number/).fill("owner@example.test");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByRole("textbox").first().click();
  await page.keyboard.type("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  // Owners must pass 2FA (PDF §20)
  await page.getByRole("textbox").first().click();
  await page.keyboard.type("654321");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });
  await expect(page.locator("main").getByText("Test Times").first()).toBeVisible();
  for (const p of ["/articles", "/media", "/site", "/epaper", "/ads", "/billing", "/analytics", "/plugins", "/settings"]) {
    await page.goto(`${STUDIO}${p}`);
    await expect(page.locator("main h1").first(), p).toBeVisible();
  }
});

test("sign-in and sign-up show Google, with a note while it is not set up", async ({ page }) => {
  await fakeApi(page);
  for (const [path, label] of [["login", "Sign in with Google"], ["signup", "Sign up with Google"]]) {
    await page.goto(`${STUDIO}/${path}`);
    await expect(page.getByRole("button", { name: label })).toBeVisible();
    await expect(page.getByText("Google sign-in is not set up yet")).toBeVisible();
  }
});

test("sign-up Continue stays disabled until the terms box is ticked", async ({ page }) => {
  await fakeApi(page);
  await page.goto(`${STUDIO}/signup`);
  const go = page.getByRole("button", { name: "Continue" });
  await expect(go).toBeDisabled();
  await page.getByLabel(/I agree to the/).check();
  await expect(go).toBeEnabled();
  await page.getByLabel(/I agree to the/).uncheck();
  await expect(go).toBeDisabled();
});

test("sign-in refuses an email that has no account", async ({ page }) => {
  await fakeApi(page);
  await page.goto(`${STUDIO}/login`);
  await page.getByLabel(/Email or mobile number/).fill("nobody@example.test");
  await page.getByRole("button", { name: "Send code" }).click();
  await expect(page.getByText(/No account uses this email/)).toBeVisible();
  await expect(page.getByText("Enter the code")).toHaveCount(0);
});

test("sign-in: 'Use a different account' drops the code and asks for a new address; typing cancels a stuck send", async ({ page }) => {
  await fakeApi(page);
  await page.goto(`${STUDIO}/login`);
  const address = page.getByLabel(/Email or mobile number/);
  const send = page.getByRole("button", { name: "Send code" });

  await address.fill("owner@example.test");
  await send.click();
  await expect(page.getByText("We sent a 6-digit code to owner@example.test.")).toBeVisible();
  await page.getByRole("button", { name: "Use a different account" }).click();
  await expect(address).toHaveValue("");
  await expect(send).toBeEnabled();

  await address.fill("slow@example.test");
  await send.click();
  await expect(send).toBeDisabled();   // spinner while the code is on its way
  await address.fill("other@example.test");
  await expect(send).toBeEnabled();    // the stuck request was cancelled
  await send.click();
  await expect(page.getByText("We sent a 6-digit code to other@example.test.")).toBeVisible();
});

test("settings → publication loads from the API, saves, and reports a conflict", async ({ page }) => {
  const { saved } = await fakeApi(page);
  await page.goto(`${STUDIO}/login`);
  await page.getByLabel(/Email or mobile number/).fill("owner@example.test");
  await page.getByRole("button", { name: "Send code" }).click();
  await page.getByRole("textbox").first().click();
  await page.keyboard.type("123456");
  await page.getByRole("button", { name: "Verify and sign in" }).click();
  await page.getByRole("textbox").first().click();
  await page.keyboard.type("654321");
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15_000 });

  await page.goto(`${STUDIO}/settings/publication`);
  await expect(page.getByLabel(/Publication name/)).toHaveValue("Test Times");
  await expect(page.getByLabel(/Primary language/)).toHaveValue("mr-IN");   // a language chosen at onboarding beyond Hindi/English
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/At least 3 characters/).first()).toBeVisible();   // Latin name is still empty
  expect(saved).toHaveLength(0);

  await page.getByLabel(/Publication name/).fill("Naya Samachar");
  await page.getByLabel(/Name in Latin script/).fill("Naya Samachar");
  await page.getByLabel(/Tagline/).fill("Sach ki awaaz");
  await page.getByLabel(/Home city/).fill("Indore");
  await page.getByLabel(/Timezone/).selectOption("Asia/Dubai");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Publication settings saved")).toBeVisible();
  expect(saved[0]).toMatchObject({ name: "Naya Samachar", nameLatin: "Naya Samachar", tagline: "Sach ki awaaz", city: "Indore", language: "mr-IN", timezone: "Asia/Dubai", tenantRowVer: "AAAAAAAAB9A=" });

  // logo: upload, then it is still there after a reload (it used to live only in the browser)
  await page.locator('input[type="file"]').setInputFiles({ name: "Sun-News.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64") });
  await expect(page.getByText("Logo uploaded")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(/Home city/)).toHaveValue("Indore");
  await expect(page.getByAltText("Uploaded logo")).toHaveAttribute("src", "/api/v1/tenants/1/publication/logo?v=7");
  await expect(page.getByText("Current file: Sun-News.png")).toBeVisible();
  await expect(page.getByText(/Simulated locally/)).toHaveCount(0);
  await page.getByLabel(/Publication name/).fill("Stale Times");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/changed somewhere else/)).toBeVisible();
});

test("plugin host serves sandboxed bundle with strict CSP", async ({ request }) => {
  const res = await request.get("http://localhost:4102/plugins/mandi-bhav/index.html");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-security-policy"]).toContain("default-src 'none'");
  expect((await request.get("http://localhost:4102/../server.mjs")).status()).not.toBe(200);
});
