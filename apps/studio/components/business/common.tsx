"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Permission } from "@khabarcloud/config";
import { Badge, cn, type BadgeTone } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";

/** Section sub-navigation rendered as link tabs (keyboard reachable, aria-current on the active one). */
export function SubNav({ items }: { items: { href: string; en: string; hi: string; exact?: boolean }[] }) {
  const pathname = usePathname();
  const L = useL();
  return (
    <nav aria-label={L("Section", "अनुभाग")} className="kc-scrollbar-none relative -mt-2 mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {items.map((it) => {
        const active = it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/");
        return (
          <Link key={it.href} href={it.href} aria-current={active ? "page" : undefined}
            className={cn("-mb-px flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 text-sm font-medium", active ? "border-brand text-fg" : "border-transparent text-muted hover:text-fg")}>
            {L(it.en, it.hi)}
          </Link>
        );
      })}
    </nav>
  );
}

/** Renders children only when the current role has `perm` (and a tenant is loaded). */
export function Guard({ perm, children }: { perm: Permission; children: React.ReactNode }) {
  const { tenant, can } = useCurrent();
  if (!tenant) return null;
  if (!can(perm)) return <NoAccess need={perm} />;
  return <>{children}</>;
}

const tones: Record<string, BadgeTone> = {
  running: "success", active: "success", verified: "success", paid: "success", captured: "success", published: "success", solved: "success", actioned: "success", approved: "success", enabled: "success",
  scheduled: "info", trialing: "info", reviewing: "info", pending: "warning", draft: "neutral", paused: "warning", due: "warning", invited: "warning", open: "warning",
  ended: "neutral", canceled: "neutral", dismissed: "neutral", disabled: "neutral", refunded: "neutral",
  failed: "danger", failing: "danger", past_due: "danger", suspended: "danger", rejected: "danger", urgent: "danger", deleted: "danger",
};
const hiStatus: Record<string, string> = {
  running: "चालू", active: "सक्रिय", verified: "सत्यापित", paid: "भुगतान हुआ", captured: "प्राप्त", published: "प्रकाशित", solved: "हल", scheduled: "निर्धारित",
  trialing: "ट्रायल", pending: "लंबित", draft: "ड्राफ़्ट", paused: "रुका", due: "बकाया", ended: "समाप्त", canceled: "रद्द", failed: "विफल", failing: "विफल हो रहा",
  past_due: "बकाया", suspended: "निलंबित", disabled: "बंद", refunded: "रिफ़ंड", open: "खुला", reviewing: "समीक्षाधीन", actioned: "कार्रवाई हुई", dismissed: "ख़ारिज", invited: "आमंत्रित",
};

/** Status pill with text (never colour alone). */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const L = useL();
  return <Badge tone={tones[status] ?? "neutral"} className={className}>{L(status.replace(/_/g, " "), hiStatus[status] ?? status)}</Badge>;
}

export const NOW_ISO = "2026-12-10T05:30:00.000Z";
export const todayIso = () => NOW_ISO.slice(0, 10);
