"use client";

import { usePathname } from "next/navigation";
import { Languages } from "lucide-react";

/** हिन्दी / English switch for the reader interface. The proxy stores the choice in a cookie and strips ?lang. */
export function LangToggle({ locale }: { locale: "hi" | "en" }) {
  const path = usePathname() || "/";
  const opts = [{ code: "hi", label: "हिन्दी", name: "Hindi" }, { code: "en", label: "English", name: "English" }] as const;
  return (
    <div role="group" aria-label={locale === "hi" ? "भाषा चुनें" : "Choose language"} className="inline-flex shrink-0 items-center rounded-full border border-line p-0.5 text-xs">
      <Languages className="mx-1 size-3.5 text-muted" aria-hidden />
      {opts.map((o) => (
        <a key={o.code} href={`${path}?lang=${o.code}`} lang={o.code} hrefLang={o.code} aria-current={locale === o.code ? "true" : undefined}
          className={`inline-flex min-h-8 items-center rounded-full px-2.5 font-semibold ${locale === o.code ? "bg-navy text-white" : "text-fg hover:bg-surface-2"}`}>
          {o.label}
        </a>
      ))}
    </div>
  );
}
