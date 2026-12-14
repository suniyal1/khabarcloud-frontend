import type { Viewport } from "next";
import { headers } from "next/headers";
import { getServerDb, tenantBySlug } from "@khabarcloud/mock-data";
import { sans, serif } from "./fonts";
import "./globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#E11D48" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts forwards the resolved tenant; the tenant layout also sets lang on its wrapper for direct /t/… requests.
  const h = await headers();
  const slug = h.get("x-kc-tenant");
  const ui = h.get("x-kc-lang");
  const lang = ui === "en" ? "en-IN" : ui === "hi" ? "hi-IN" : (slug && tenantBySlug(getServerDb(), slug)?.language) || "hi-IN";
  return (
    <html lang={lang} className={`${sans.variable} ${serif.variable}`}>
      <body className="min-h-dvh bg-bg antialiased">{children}</body>
    </html>
  );
}
