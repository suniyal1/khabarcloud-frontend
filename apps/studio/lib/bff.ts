// Client for the ASP.NET Core BFF (proxied at /api by next.config.ts). The session is an HttpOnly cookie
// the browser sends by itself; this code never sees a token.

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function call<T>(path: string, body?: unknown, extraHeaders?: Record<string, string>, cancel?: AbortSignal, method?: "PUT"): Promise<T> {
  const timeout = AbortSignal.timeout(90_000);   // never spin forever; above the 60 s SQL limit of tenant provisioning, the slowest call
  let r: Response;
  try {
    r = await fetch(`/api/v1${path}`, {
      method: method ?? (body === undefined ? "GET" : "POST"),
      credentials: "same-origin",
      cache: "no-store",
      // a FormData body (file upload) sets its own multipart Content-Type
      headers: { ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }), "X-KC-CSRF": "1", ...extraHeaders },
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
      signal: cancel ? AbortSignal.any([cancel, timeout]) : timeout,
    });
  } catch (e) {
    if ((e as Error).name === "TimeoutError") throw new ApiError(0, "The server took too long to answer. Please try again.");
    throw new ApiError(0, "Cannot reach the KhabarCloud server. Is the backend running?");
  }
  if (r.status === 204) return undefined as T;
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, data.detail ?? data.title ?? `Error ${r.status}`);
  return data as T;
}

/** User-facing text for the errors the code-sending step can return. */
export function otpSendError(e: unknown, L: (en: string, hi: string) => string, id?: Identifier | null): string {
  const { status, message } = e as { status?: number; message: string };
  if (status === 404) return L("No account uses this email or mobile number. Create a free account first.", "इस ईमेल या मोबाइल नंबर से कोई खाता नहीं है। पहले मुफ़्त खाता बनाएँ।");
  if (status === 409) return L("An account already uses this email or mobile number. Please sign in.", "इस ईमेल या मोबाइल नंबर से खाता पहले से है। कृपया साइन इन करें।");
  if (status === 429) return L("Too many codes requested. Wait a few minutes and try again.", "बहुत बार कोड माँगा गया। कुछ मिनट रुककर फिर कोशिश करें।");
  if (status === 503 && id?.identifierType === "phone") return L("Codes by SMS are not available yet. Please use your email address instead.", "SMS से कोड अभी उपलब्ध नहीं है। कृपया अपना ईमेल पता डालें।");
  if (status === 503) return L("Sign-in codes cannot be sent right now (email is not set up). Please contact support.", "अभी साइन-इन कोड नहीं भेजा जा सकता (ईमेल सेट नहीं है)। कृपया सपोर्ट से संपर्क करें।");
  if (status === 502) return L("The code could not be emailed. Try again in a minute.", "कोड ईमेल नहीं हो सका। एक मिनट बाद फिर कोशिश करें।");
  return message;
}

/** User-facing text for Google sign-in / sign-up errors. */
export function googleError(e: unknown, L: (en: string, hi: string) => string): string {
  const { status } = e as { status?: number };
  if (status === 401) return L("Google sign-in failed. Please try again.", "Google साइन-इन नहीं हो सका। फिर कोशिश करें।");
  if (status === 503) return L("Google sign-in is not set up yet. Use the email code for now.", "Google साइन-इन अभी सेट नहीं है। अभी ईमेल कोड इस्तेमाल करें।");
  return otpSendError(e, L);
}

export type Identifier = { identifierType: "email" | "phone"; value: string };

/** "a@b.in" -> email; "98260 01234" -> +919826001234; "+44..." kept. Null when it is neither. */
export function toIdentifier(input: string): Identifier | null {
  const v = input.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { identifierType: "email", value: v };
  const digits = v.replace(/[\s-]/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return { identifierType: "phone", value: `+91${digits}` };
  if (/^\+[1-9]\d{7,14}$/.test(digits)) return { identifierType: "phone", value: digits };
  return null;
}

export type OtpSent = { challengeId: number; expiresAtUtc: string; sentTo: "email" | null; devCode: string | null };
export type MyTenant = { tenantId: number; slug: string; name: string; status: string; memberId: number; primaryHostname: string | null; roleCodes: string | null };
export type Account = {
  userId: number; displayName: string; email: string | null; phone: string | null; preferredLanguageCode: string;
  twoFactorEnabled: boolean; mfaCompleted: boolean; isPlatformAdmin: boolean; tenants: MyTenant[];
};

/** Settings → Publication. The row versions go back with a save so a change made meanwhile in another tab is refused (409). */
export type Publication = { name: string; nameLatin: string; tagline: string; language: string; city: string; timezone: string; tenantRowVer: string; settingsRowVer: string; logoMediaId: number | null; logoName: string | null };
/** Same-origin URL of the stored logo (the cookie session reaches it through the BFF); ?v changes with every new logo. */
export const logoUrl = (tenantId: number, logoMediaId: number) => `/api/v1/tenants/${tenantId}/publication/logo?v=${logoMediaId}`;

export const bff = {
  sendOtp: (id: Identifier, purpose?: "login", cancel?: AbortSignal) => call<OtpSent>("/auth/otp/send", { ...id, purpose }, undefined, cancel),
  verifyOtp: (id: Identifier, challengeId: number, code: string) => call<{ result: string }>("/auth/otp/verify", { ...id, challengeId, code }),
  login: (id: Identifier, challengeId: number, code: string, cancel?: AbortSignal) => call<{ userId: number; twoFactorRequired: boolean }>("/auth/login", { ...id, challengeId, code }, undefined, cancel),
  register: (displayName: string, id: Identifier, challengeId: number, preferredLanguageCode?: string) =>
    call<{ userId: number }>("/auth/register", { displayName, email: id.identifierType === "email" ? id.value : null, phone: id.identifierType === "phone" ? id.value : null, challengeId, preferredLanguageCode }),
  verify2fa: (code: string) => call<{ mfaCompleted: boolean }>("/auth/2fa/verify", { code }),
  googleConfig: () => call<{ clientId: string | null }>("/auth/google/config"),
  google: (credential: string, mode: "login" | "signup") => call<{ userId: number; twoFactorRequired: boolean }>("/auth/google", { credential, mode }),
  me: () => call<Account>("/auth/me"),
  logout: () => call<void>("/auth/logout", {}),
  slugAvailability: (slug: string) => call<{ slug: string; available: boolean; reason: "invalid" | "reserved" | "taken" | null }>(`/onboarding/slug-availability?slug=${encodeURIComponent(slug)}`),
  provisionTenant: (idempotencyKey: string, t: { slug: string; name: string; defaultLanguageCode: string; planCode: string; templateCode: string }) =>
    call<{ tenantId: number; slug: string; status: string; primaryHostname: string }>("/tenants", t, { "Idempotency-Key": idempotencyKey }),
  publication: (tenantId: number) => call<Publication>(`/tenants/${tenantId}/publication`),
  uploadLogo: (tenantId: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return call<{ logoMediaId: number; logoName: string }>(`/tenants/${tenantId}/publication/logo`, form);
  },
  savePublication: (tenantId: number, p: Publication) => call<Publication>(`/tenants/${tenantId}/publication`, p, undefined, undefined, "PUT"),
};

