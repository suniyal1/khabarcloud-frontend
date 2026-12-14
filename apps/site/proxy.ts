import { NextResponse, type NextRequest } from "next/server";
import { getServerDb, resolveHost } from "@khabarcloud/mock-data";

// Next.js 16 proxy (formerly middleware): Host → tenant, then an internal rewrite to /t/{slug}/… (PDF §6.1).
// Local development: use http://suryodaytimes.localhost:4100, or http://localhost:4100/?tenant=puneledger (remembered in a cookie).
const DEFAULT_TENANT = "suryodaytimes";

export function proxy(req: NextRequest) {
  const url = req.nextUrl;
  if (url.pathname.startsWith("/t/") || url.pathname.startsWith("/art/") || url.pathname.startsWith("/_next") || url.pathname === "/sw.js") return NextResponse.next();

  const pick = url.searchParams.get("tenant");
  const lang = url.searchParams.get("lang");
  if (pick || lang) {
    const clean = url.clone();
    clean.searchParams.delete("tenant");
    clean.searchParams.delete("lang");
    const res = NextResponse.redirect(clean);
    if (pick) res.cookies.set("kc-tenant", pick, { path: "/", sameSite: "lax", httpOnly: true });
    if (lang === "hi" || lang === "en") res.cookies.set("kc-lang", lang, { path: "/", sameSite: "lax", maxAge: 31536000 });
    return res;
  }

  const host = req.headers.get("host") ?? "localhost";
  const fromHost = resolveHost(getServerDb(), host);
  const slug = fromHost?.slug ?? req.cookies.get("kc-tenant")?.value ?? DEFAULT_TENANT;
  const target = url.clone();
  // A reader's interface-language choice travels in the tenant segment ("slug~en") so server pages stay cacheable per language.
  const uiLang = req.cookies.get("kc-lang")?.value;
  const segment = uiLang === "hi" || uiLang === "en" ? `${slug}~${uiLang}` : slug;
  target.pathname = `/t/${segment}${url.pathname === "/" ? "" : url.pathname}`;
  // Page-level visibility dimensions become part of the cache key, never reader identity (PDF §4, §12).
  // The tenant is also passed as a request header so the root layout can set <html lang> per tenant.
  const headers = new Headers(req.headers);
  headers.set("x-kc-tenant", slug);
  if (uiLang === "hi" || uiLang === "en") headers.set("x-kc-lang", uiLang);
  const res = NextResponse.rewrite(target, { request: { headers } });
  res.headers.set("x-kc-tenant", slug);
  return res;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
