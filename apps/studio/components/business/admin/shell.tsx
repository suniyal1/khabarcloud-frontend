"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  LayoutDashboard, Building2, ShieldAlert, Palette, LayoutTemplate, Puzzle, BarChart3, Megaphone, ScrollText, LifeBuoy, LogOut, Menu as MenuIcon, ArrowLeft, AlertTriangle,
} from "lucide-react";
import { Avatar, Badge, Button, Sheet, cn, toast } from "@khabarcloud/ui";
import { ThemeLangToggles } from "@/components/shell";
import { useAccountGuard, useCurrent, useHydrated, useSession, signOutEverywhere } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { adminService } from "@/lib/services/admin";

// ---------- Impersonation state (local to the platform console; persisted so a reload keeps the warning) ----------
export interface Impersonation { tenantId: string; tenantName: string; reason: string; until: number; prevTenantId: string | null }
export const useImpersonation = create<{ current: Impersonation | null; set: (i: Impersonation | null) => void }>()(
  persist((set) => ({ current: null, set: (current) => set({ current }) }), { name: "kc-admin-impersonation" }),
);

/** Platform user + whether they may perform destructive actions (support is read-mostly). */
export function useAdmin() {
  const cur = useCurrent();
  const isSuper = cur.user?.platformRole === "super_admin";
  return { ...cur, isSuper, actor: cur.user?.name ?? "Platform" };
}

export function useEndImpersonation() {
  const { current, set } = useImpersonation();
  const setTenant = useSession((s) => s.setTenant);
  const { actor } = useAdmin();
  const L = useL();
  return React.useCallback(async (auto = false) => {
    if (!current) return;
    set(null);
    if (current.prevTenantId) setTenant(current.prevTenantId);
    else useSession.setState({ tenantId: null });
    await adminService.impersonate(actor, current.tenantId, "", 0, true);
    toast(auto ? L("Impersonation time limit reached — session ended", "समय सीमा पूरी — इम्पर्सनेशन समाप्त") : L("Impersonation ended and logged", "इम्पर्सनेशन समाप्त, ऑडिट में दर्ज"), { tone: "info" });
  }, [current, set, setTenant, actor, L]);
}

const nav = [
  { href: "/admin", en: "Dashboard", hi: "डैशबोर्ड", icon: LayoutDashboard, exact: true },
  { href: "/admin/tenants", en: "Tenants", hi: "टेनेंट", icon: Building2 },
  { href: "/admin/abuse", en: "Abuse reports", hi: "दुरुपयोग रिपोर्ट", icon: ShieldAlert },
  { href: "/admin/themes", en: "Theme catalog", hi: "थीम कैटलॉग", icon: Palette },
  { href: "/admin/templates", en: "Template catalog", hi: "टेम्पलेट कैटलॉग", icon: LayoutTemplate },
  { href: "/admin/plugins", en: "Plugin review", hi: "प्लगइन समीक्षा", icon: Puzzle },
  { href: "/admin/analytics", en: "Platform analytics", hi: "प्लेटफ़ॉर्म एनालिटिक्स", icon: BarChart3 },
  { href: "/admin/notifications", en: "System notifications", hi: "सिस्टम सूचनाएँ", icon: Megaphone },
  { href: "/admin/audit", en: "Audit log", hi: "ऑडिट लॉग", icon: ScrollText },
  { href: "/admin/support", en: "Support", hi: "सपोर्ट", icon: LifeBuoy },
];

function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const L = useL();
  return (
    <nav aria-label={L("Platform admin", "प्लेटफ़ॉर्म एडमिन")} className="px-3 py-4">
      <ul className="space-y-0.5">
        {nav.map((it) => {
          const active = it.exact ? pathname === it.href : pathname.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link href={it.href} onClick={onNavigate} aria-current={active ? "page" : undefined}
                className={cn("flex min-h-11 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors",
                  active ? "bg-white/10 text-white" : "text-slate-300 hover:bg-white/5 hover:text-white")}>
                <it.icon className="size-4 shrink-0" aria-hidden />{L(it.en, it.hi)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function SideBrand() {
  return (
    <Link href="/admin" className="flex items-center gap-2 px-2 text-white">
      <span className="flex size-8 items-center justify-center rounded-lg bg-amber font-black text-navy-900" aria-hidden>K</span>
      <span className="text-lg font-bold tracking-tight">KhabarCloud</span>
      <Badge className="bg-amber text-navy-900">Platform</Badge>
    </Link>
  );
}

export function ImpersonationBanner() {
  const { current } = useImpersonation();
  const end = useEndImpersonation();
  const L = useL();
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setNow(Date.now()), 15_000); return () => clearInterval(t); }, []);
  React.useEffect(() => { if (current && now >= current.until) void end(true); }, [current, now, end]);
  if (!current) return null;
  const mins = Math.max(0, Math.ceil((current.until - now) / 60_000));
  return (
    <div role="alert" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 bg-danger px-4 py-2 text-center text-sm text-white">
      <AlertTriangle className="size-4" aria-hidden />
      <span>
        <strong>{L("Impersonating", "इम्पर्सनेशन चालू")}: {current.tenantName}</strong> · {L(`${mins} min left`, `${mins} मिनट बाकी`)} · {L("Every action is recorded in the audit log.", "हर कार्रवाई ऑडिट लॉग में दर्ज हो रही है।")}
        <span className="sr-only"> {L("Reason", "कारण")}: {current.reason}</span>
      </span>
      <Link href="/dashboard" className="rounded-md bg-white/15 px-3 py-1.5 font-medium hover:bg-white/25">{L("Open studio as tenant", "टेनेंट के रूप में स्टूडियो खोलें")}</Link>
      <button onClick={() => void end()} className="min-h-9 rounded-md bg-white px-3 py-1.5 font-semibold text-danger hover:bg-red-50">{L("End impersonation", "इम्पर्सनेशन समाप्त करें")}</button>
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const { user } = useCurrent();
  const { account, error } = useAccountGuard();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const L = useL();

  React.useEffect(() => {
    if (hydrated && (!user || !user.platformRole || (account && !account.isPlatformAdmin))) router.replace("/login?next=/admin");
  }, [hydrated, user, router, account]);

  if (!hydrated || !user || !user.platformRole || !account?.isPlatformAdmin) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-muted" role={error ? "alert" : "status"}>{error || L("Checking platform access…", "प्लेटफ़ॉर्म अनुमति जाँची जा रही है…")}</div>;
  }
  const sidebar = (
    <>
      <div className="flex-1 overflow-y-auto"><AdminNav onNavigate={() => setOpen(false)} /></div>
      <div className="space-y-1 border-t border-white/10 p-3 text-slate-300">
        <div className="flex items-center gap-2 px-2 py-1">
          <Avatar name={user.name} hue={user.avatarHue} />
          <span className="min-w-0 text-sm"><span className="block truncate font-medium text-white">{user.name}</span><span className="block text-xs">{user.platformRole === "super_admin" ? L("Super admin", "सुपर एडमिन") : L("Support (read-mostly)", "सपोर्ट (सीमित)")}</span></span>
        </div>
        <button onClick={() => { void signOutEverywhere().then(() => router.push("/login")); }} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-sm hover:bg-white/5 hover:text-white"><LogOut className="size-4" aria-hidden />{L("Sign out", "साइन आउट")}</button>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-surface focus:px-3 focus:py-2">{L("Skip to content", "मुख्य सामग्री पर जाएँ")}</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy-900 lg:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-3"><SideBrand /></div>
        {sidebar}
      </aside>
      <Sheet open={open} onOpenChange={setOpen} title="KhabarCloud Platform" className="bg-navy-900 text-white">
        <div className="flex h-full flex-col">{sidebar}</div>
      </Sheet>
      <div className="lg:pl-64">
        <ImpersonationBanner />
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur sm:px-5">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label={L("Open navigation", "नेविगेशन खोलें")}><MenuIcon /></Button>
          <Badge tone="navy" className="hidden sm:inline-flex">{L("Platform console", "प्लेटफ़ॉर्म कंसोल")}</Badge>
          <div className="ml-auto flex items-center gap-1">
            <Link href="/dashboard" className="hidden min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg sm:flex"><ArrowLeft className="size-4" aria-hidden />{L("Publisher studio", "पब्लिशर स्टूडियो")}</Link>
            <ThemeLangToggles />
          </div>
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

/** Explains why a support user cannot run a destructive action. */
export function ReadOnlyNote() {
  const L = useL();
  return <p className="text-xs text-muted">{L("Support accounts are read-mostly: suspend, impersonate, plan overrides and approvals need a super admin.", "सपोर्ट खाते सीमित हैं: निलंबन, इम्पर्सनेशन, प्लान ओवरराइड और स्वीकृति के लिए सुपर एडमिन चाहिए।")}</p>;
}

export const planPrice = (plan: string, interval: "monthly" | "yearly", plans: { code: string; priceMonthly: number; priceYearly: number | null }[]) => {
  const p = plans.find((x) => x.code === plan);
  if (!p) return 0;
  return interval === "yearly" && p.priceYearly ? Math.round(p.priceYearly / 12) : p.priceMonthly;
};
