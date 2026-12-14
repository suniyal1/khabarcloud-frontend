import type { Page } from "@playwright/test";

// The Studio signs in through the ASP.NET Core BFF. These UI tests answer its /api/v1/auth calls in the browser,
// so they run without the backend; the real API is covered by backend/tests/KhabarCloud.IntegrationTests.
export const account = {
  userId: 1, displayName: "Test Owner", email: "owner@example.test", phone: null, preferredLanguageCode: "hi-IN",
  twoFactorEnabled: true, mfaCompleted: true, isPlatformAdmin: false,
  tenants: [{ tenantId: 1, slug: "test-times", name: "Test Times", status: "active", memberId: 1, primaryHostname: "test-times.khabarcloud.site", roleCodes: "owner" }],
};

export async function fakeApi(page: Page) {
  let publication = { name: "Test Times", nameLatin: "", tagline: "", language: "mr-IN", city: "", timezone: "Asia/Kolkata", tenantRowVer: "AAAAAAAAB9A=", settingsRowVer: "AAAAAAAAB9A=", logoMediaId: null as number | null, logoName: null as string | null };
  const saved: Record<string, string>[] = [];
  const replies: Record<string, unknown> = {
    "/api/v1/auth/otp/send": { challengeId: 1, expiresAtUtc: "2026-12-12T00:10:00Z", sentTo: null, devCode: "123456" },
    "/api/v1/auth/login": { userId: 1, twoFactorRequired: true },
    "/api/v1/auth/2fa/verify": { twoFactorEnabled: true, justEnabled: false, mfaCompleted: true },
    "/api/v1/auth/me": account,
  };
  await page.route("**/api/v1/auth/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    // a mail server that hangs: the reply comes far too late (the page has usually moved on or closed)
    if (path === "/api/v1/auth/otp/send" && route.request().postDataJSON()?.value === "slow@example.test") {
      await new Promise((r) => setTimeout(r, 20_000));
      return route.fulfill({ json: replies[path] }).catch(() => {});
    }
    if (path === "/api/v1/auth/logout") return route.fulfill({ status: 204 });
    if (path === "/api/v1/auth/google/config") return route.fulfill({ json: { clientId: null } });
    if (path === "/api/v1/auth/otp/send" && route.request().postDataJSON()?.value === "nobody@example.test")
      return route.fulfill({ status: 404, json: { detail: "No account uses this e-mail or mobile number." } });
    const body = replies[path];
    return body ? route.fulfill({ json: body }) : route.fulfill({ status: 404, json: { detail: "not faked" } });
  });  // Settings → Publication: answers like the API and keeps what was saved, so a test can read it back
  await page.route("**/api/v1/tenants/1/publication", async (route) => {
    if (route.request().method() === "PUT") {
      saved.push(route.request().postDataJSON());
      if (saved.at(-1).name === "Stale Times") return route.fulfill({ status: 409, json: { detail: "Row not found or changed by someone else; reload and try again." } });
      publication = { ...publication, ...saved.at(-1), tenantRowVer: "AAAAAAAAB9E=", settingsRowVer: "AAAAAAAAB9I=" };
    }
    return route.fulfill({ json: publication });
  });
  // a 1×1 PNG stands in for the stored logo
  await page.route("**/api/v1/tenants/1/publication/logo**", async (route) => {
    if (route.request().method() === "POST") {
      publication = { ...publication, logoMediaId: 7, logoName: "Sun-News.png" };
      return route.fulfill({ json: { logoMediaId: 7, logoName: "Sun-News.png" } });
    }
    return route.fulfill({ contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64") });
  });
  return { saved };
}
