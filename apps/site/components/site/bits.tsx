import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** JSON-LD script; "<" is escaped so article text can never close the script tag. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function PageTitle({ title, kicker, description, color, children }: { title: string; kicker?: string; description?: string; color?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-6 border-b-2 border-fg/90 pb-3">
      {kicker && <p className="text-xs font-bold uppercase tracking-wide text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{kicker}</p>}
      <h1 className="mt-1 flex items-center gap-2 font-serif text-2xl font-bold sm:text-3xl">
        <span className="inline-block h-6 w-1.5 shrink-0 rounded-sm" style={{ background: color ?? "var(--kc-primary)" }} aria-hidden />
        {title}
      </h1>
      {description && <p className="mt-2 max-w-3xl text-muted">{description}</p>}
      {children}
    </header>
  );
}

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((it, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
            {it.href ? <Link href={it.href} className="inline-flex min-h-8 items-center hover:text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline">{it.label}</Link> : <span className="line-clamp-1" aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Pagination({ page, pages, base, locale }: { page: number; pages: number; base: string; locale: "hi" | "en" }) {
  if (pages <= 1) return null;
  const href = (p: number) => (p === 1 ? base : `${base}${base.includes("?") ? "&" : "?"}page=${p}`);
  const cls = "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md border border-line px-3 text-sm";
  return (
    <nav aria-label={locale === "hi" ? "पेज" : "Pagination"} className="mt-8 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? <Link href={href(page - 1)} rel="prev" className={`${cls} hover:bg-surface-2`}><ChevronLeft className="size-4" aria-hidden />{locale === "hi" ? "पिछला" : "Previous"}</Link> : null}
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <Link key={p} href={href(p)} aria-current={p === page ? "page" : undefined} className={`${cls} ${p === page ? "border-[var(--kc-primary)] bg-[var(--kc-primary)] text-white" : "hover:bg-surface-2"}`}>{p}</Link>
      ))}
      {page < pages ? <Link href={href(page + 1)} rel="next" className={`${cls} hover:bg-surface-2`}>{locale === "hi" ? "अगला" : "Next"}<ChevronRight className="size-4" aria-hidden /></Link> : null}
    </nav>
  );
}

export function Empty({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="rounded-[var(--kc-radius)] border border-dashed border-line bg-surface px-6 py-12 text-center">
      <p className="font-serif text-lg font-bold">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const Container = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`mx-auto w-full max-w-7xl px-4 py-6 ${className}`}>{children}</div>;

export const pageParam = (v: string | string[] | undefined) => Math.max(1, Number.parseInt(String(v ?? "1"), 10) || 1);
