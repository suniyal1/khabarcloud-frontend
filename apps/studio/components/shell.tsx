"use client";

import { ImpersonationBanner } from "@/components/business/admin/shell";
import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronsUpDown, Menu as MenuIcon, Moon, Sun, Search, LogOut, User, RotateCcw, ExternalLink, Shield, Check, Languages, Lock } from "lucide-react";
import { roles } from "@khabarcloud/config";
import { resetDemoData, articles as listArticles } from "@khabarcloud/mock-data";
import { mutate } from "@khabarcloud/api-client";
import {
  Avatar, Badge, Button, Dialog, Input, Kbd, Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger, Popover, PopoverContent,
  PopoverTrigger, Sheet, Tooltip, cn, toast,
} from "@khabarcloud/ui";
import { useAccountGuard, useCurrent, useSession, useHydrated, signOutEverywhere } from "@/lib/session";
import { studioNav, allNavItems } from "@/lib/nav";
import { useL } from "@/lib/i18n";
import { customRoles, roleLabel, type RoleId } from "@/lib/services/settings";

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 px-2">
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand font-black text-white" aria-hidden>K</span>
      <span className="text-lg font-bold tracking-tight">KhabarCloud <span className="text-xs font-medium text-muted">Studio</span></span>
    </Link>
  );
}

function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const L = useL();
  const { can } = useCurrent();
  const active = (href: string) => (href === "/settings" ? pathname === "/settings" || (pathname.startsWith("/settings/") && !allNavItems.some((i) => i.href !== "/settings" && pathname.startsWith(i.href))) : pathname === href || pathname.startsWith(href + "/"));
  return (
    <nav aria-label={L("Studio", "स्टूडियो")} className="flex flex-col gap-5 px-3 py-4">
      {studioNav.map((g) => (
        <div key={g.en}>
          <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{L(g.en, g.hi)}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const allowed = !it.perm || can(it.perm);
              const Icon = it.icon;
              return (
                <li key={it.href}>
                  <Link href={it.href} onClick={onNavigate} aria-current={active(it.href) ? "page" : undefined}
                    className={cn("flex min-h-10 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors",
                      active(it.href) ? "bg-brand-50 text-brand-600 dark:bg-rose-950/60 dark:text-rose-300" : "text-fg/80 hover:bg-surface-2 hover:text-fg")}>
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{L(it.en, it.hi)}</span>
                    {!allowed && <Lock className="size-3.5 text-muted" aria-label={L("No access for this role", "इस भूमिका के लिए अनुमति नहीं")} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function TenantSwitcher() {
  const { tenant, memberships } = useCurrent();
  const setTenant = useSession((s) => s.setTenant);
  const L = useL();
  if (!tenant) return null;
  return (
    <Menu>
      <MenuTrigger asChild>
        <button className="flex w-full items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-2 text-left hover:bg-surface-2">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md text-sm font-bold text-white" style={{ background: tenant.primaryColor }} aria-hidden>{[...tenant.name][0]}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{tenant.name}</span>
            <span className="block truncate text-xs text-muted">{tenant.customDomain ?? `${tenant.slug}.khabarcloud.site`}</span>
          </span>
          <ChevronsUpDown className="size-4 text-muted" aria-hidden />
        </button>
      </MenuTrigger>
      <MenuContent align="start" className="w-64">
        <MenuLabel>{L("Your publications", "आपके प्रकाशन")}</MenuLabel>
        {memberships.map((m) => (
          <MenuItem key={m.tenantId} onSelect={() => { setTenant(m.tenantId); toast(L(`Switched to ${m.tenant.nameLatin}`, `${m.tenant.name} पर स्विच किया`)); }}>
            <span className="size-2 rounded-full" style={{ background: m.tenant.primaryColor }} aria-hidden />
            <span className="flex-1 truncate">{m.tenant.name}</span>
            {m.tenantId === tenant.id && <Check aria-hidden />}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem asChild><Link href="/onboarding">+ {L("Create another publication", "नया प्रकाशन बनाएँ")}</Link></MenuItem>
      </MenuContent>
    </Menu>
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const L = useL();
  const parts = pathname.split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
      <ol className="flex items-center gap-1.5 truncate text-sm text-muted">
        <li><Link href="/dashboard" className="hover:text-fg">{L("Studio", "स्टूडियो")}</Link></li>
        {parts.map((p, i) => {
          const href = "/" + parts.slice(0, i + 1).join("/");
          // Only nav sections are linked: intermediate segments like /site/editor have no page of their own.
          const nav = allNavItems.find((n) => n.href === href);
          const label = nav ? L(nav.en, nav.hi) : decodeURIComponent(p).replace(/-/g, " ");
          return (
            <li key={href} className="flex items-center gap-1.5 truncate">
              <span aria-hidden>/</span>
              {i === parts.length - 1 || !nav ? <span aria-current={i === parts.length - 1 ? "page" : undefined} className={cn("truncate capitalize", i === parts.length - 1 && "font-medium text-fg")}>{label}</span> : <Link href={href} className="truncate capitalize hover:text-fg">{label}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function CommandSearch() {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState("");
  const router = useRouter();
  const L = useL();
  const { db, tenant } = useCurrent();
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const pages = allNavItems.filter((n) => !q || `${n.en} ${n.hi}`.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
  const stories = tenant && q.length > 1 ? listArticles(db, tenant.id, { status: "all", q }).slice(0, 6) : [];
  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-muted hover:bg-surface-2 sm:w-64">
        <Search className="size-4 shrink-0" aria-hidden />
        <span className="hidden flex-1 text-left sm:block">{L("Search studio…", "स्टूडियो में खोजें…")}</span>
        <span className="hidden sm:block"><Kbd>Ctrl K</Kbd></span>
        <span className="sr-only sm:hidden">{L("Search", "खोजें")}</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={L("Search", "खोजें")} size="lg">
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Pages, stories, settings…", "पेज, ख़बरें, सेटिंग्स…")} aria-label={L("Search query", "खोज")} />
        <div className="mt-4 space-y-4">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-muted">{L("Pages", "पेज")}</p>
            <ul>{pages.map((p) => <li key={p.href}><button onClick={() => go(p.href)} className="flex min-h-10 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-surface-2"><p.icon className="size-4 text-muted" aria-hidden />{L(p.en, p.hi)}</button></li>)}</ul>
          </div>
          {stories.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold uppercase text-muted">{L("Stories", "ख़बरें")}</p>
              <ul>{stories.map((a) => <li key={a.id}><button onClick={() => go(`/articles/${a.id}`)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-sm hover:bg-surface-2"><span className="truncate">{a.title}</span><Badge>{a.status}</Badge></button></li>)}</ul>
            </div>
          )}
        </div>
      </Dialog>
    </>
  );
}

function Notifications() {
  const { db, tenant } = useCurrent();
  const L = useL();
  const list = db.notifications.filter((n) => n.tenantId === tenant?.id);
  const unread = list.filter((n) => !n.read).length;
  const markAll = () => mutate((d) => d.notifications.forEach((n) => { if (n.tenantId === tenant?.id) n.read = true; }));
  const tone = { info: "bg-blue-500", success: "bg-success", warning: "bg-amber", error: "bg-danger" } as const;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="relative flex size-10 items-center justify-center rounded-lg hover:bg-surface-2" aria-label={L(`Notifications, ${unread} unread`, `सूचनाएँ, ${unread} अपठित`)}>
          <Bell className="size-5" aria-hidden />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">{unread}</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(380px,calc(100vw-2rem))]">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <p className="font-semibold">{L("Notifications", "सूचनाएँ")}</p>
          <Button variant="link" size="sm" onClick={markAll} disabled={!unread}>{L("Mark all read", "सब पढ़ा हुआ करें")}</Button>
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {list.map((n) => (
            <li key={n.id} className={cn("border-b border-line last:border-0", !n.read && "bg-brand-50/40 dark:bg-rose-950/20")}>
              <Link href={n.href ?? "/dashboard"} onClick={() => mutate((d) => { const x = d.notifications.find((y) => y.id === n.id); if (x) x.read = true; })} className="flex gap-3 px-4 py-3 hover:bg-surface-2">
                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", tone[n.kind])} aria-hidden />
                <span className="min-w-0"><span className="block text-sm font-medium">{n.title}</span><span className="block text-xs text-muted">{n.body}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function ProfileMenu() {
  const { db, user, tenant, role } = useCurrent();
  const { setRole, roleOverride } = useSession();
  const previewRoles = [...roles.map((r) => ({ id: r.code as RoleId, en: r.label, hi: r.labelHi })), ...(tenant ? customRoles(db, tenant.id).map((r) => ({ id: r.id, en: r.name, hi: r.nameHi || r.name })) : [])];
  const router = useRouter();
  const L = useL();
  if (!user) return null;
  return (
    <Menu>
      <MenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-lg p-1 hover:bg-surface-2">
          <Avatar name={user.name} hue={user.avatarHue} />
          <span className="sr-only lg:hidden">{user.name}</span>
          <span className="hidden text-left lg:block"><span className="block text-sm font-medium leading-tight">{user.name}</span><span className="block text-xs capitalize text-muted">{L(...roleLabel(db, tenant?.id ?? null, role))}{roleOverride ? " (preview)" : ""}</span></span>
        </button>
      </MenuTrigger>
      <MenuContent className="w-64">
        <MenuLabel>{user.email}</MenuLabel>
        <MenuItem asChild><Link href="/settings/profile"><User aria-hidden />{L("Profile", "प्रोफ़ाइल")}</Link></MenuItem>
        <MenuItem asChild><Link href="/settings/security"><Shield aria-hidden />{L("Security & 2FA", "सुरक्षा व 2FA")}</Link></MenuItem>
        {user.platformRole && <MenuItem asChild><Link href="/admin"><Shield aria-hidden />{L("Platform admin", "प्लेटफ़ॉर्म एडमिन")}</Link></MenuItem>}
        <MenuSeparator />
        <MenuLabel>{L("Preview as role (demo)", "भूमिका पूर्वावलोकन (डेमो)")}</MenuLabel>
        {previewRoles.map((r) => (
          <MenuItem key={r.id} onSelect={() => { setRole(r.id); toast(L(`Now previewing as ${r.en}`, `अब ${r.hi} के रूप में`), { tone: "info" }); }}>
            <span className="w-4">{role === r.id && <Check aria-hidden />}</span>{L(r.en, r.hi)}
          </MenuItem>
        ))}
        <MenuSeparator />
        <MenuItem onSelect={() => { resetDemoData(); toast(L("Demo data reset", "डेमो डेटा रीसेट हुआ")); }}><RotateCcw aria-hidden />{L("Reset demo data", "डेमो डेटा रीसेट करें")}</MenuItem>
        <MenuItem onSelect={() => { void signOutEverywhere().then(() => router.push("/login")); }}><LogOut aria-hidden />{L("Sign out", "साइन आउट")}</MenuItem>
      </MenuContent>
    </Menu>
  );
}

export function ThemeLangToggles() {
  const { theme, setTheme, lang, setLang } = useSession();
  const L = useL();
  React.useEffect(() => { document.documentElement.classList.toggle("dark", theme === "dark"); document.documentElement.lang = lang === "hi" ? "hi" : "en"; }, [theme, lang]);
  return (
    <>
      <Tooltip content={L("Switch language", "भाषा बदलें")}>
        <button onClick={() => setLang(lang === "hi" ? "en" : "hi")} className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm font-medium hover:bg-surface-2" aria-label={lang === "hi" ? "EN — Switch to English" : "हि — हिन्दी में बदलें"}>
          <Languages className="size-4" aria-hidden />{lang === "hi" ? "EN" : "हि"}
        </button>
      </Tooltip>
      <Tooltip content={L("Toggle dark mode", "डार्क मोड")}>
        <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="flex size-10 items-center justify-center rounded-lg hover:bg-surface-2" aria-label={L("Toggle dark mode", "डार्क मोड बदलें")}>
          {theme === "dark" ? <Sun className="size-5" aria-hidden /> : <Moon className="size-5" aria-hidden />}
        </button>
      </Tooltip>
    </>
  );
}

export function StudioShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const { user, tenant, db } = useCurrent();
  const signIn = useSession((s) => s.signIn);
  const { account, error } = useAccountGuard();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const L = useL();

  React.useEffect(() => {
    if (!hydrated) return;
    if (!user) router.replace("/login?next=" + encodeURIComponent(window.location.pathname));
    else if (account && !account.tenants.length) router.replace(account.isPlatformAdmin ? "/admin" : "/onboarding");
    else if (!tenant) {
      const first = db.members.find((m) => m.userId === user.id);
      if (first) signIn(user.id, first.tenantId);
      else if (user.platformRole) router.replace("/admin");
    }
  }, [hydrated, user, tenant, db, router, signIn, account]);

  if (!hydrated || !user || !tenant || !account) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-muted" role={error ? "alert" : "status"}>{error || L("Loading studio…", "स्टूडियो लोड हो रहा है…")}</div>;
  }
  const siteUrl = `http://localhost:4100/?tenant=${tenant.slug}`;
  const trialDays = tenant.trialEndsAt ? Math.ceil((Date.parse(tenant.trialEndsAt) - Date.parse("2026-12-10T05:30:00.000Z")) / 86_400_000) : null;

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-surface focus:px-3 focus:py-2">{L("Skip to content", "मुख्य सामग्री पर जाएँ")}</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-line px-3"><Brand /></div>
        <div className="border-b border-line p-3"><TenantSwitcher /></div>
        <div className="flex-1 overflow-y-auto"><SideNav /></div>
        <div className="border-t border-line p-3">
          <a href={siteUrl} target="_blank" rel="noreferrer" className="flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm text-muted hover:bg-surface-2 hover:text-fg"><ExternalLink className="size-4" aria-hidden />{L("View live site", "लाइव साइट देखें")}</a>
        </div>
      </aside>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen} title="KhabarCloud Studio">
        <div className="border-b border-line p-3"><TenantSwitcher /></div>
        <SideNav onNavigate={() => setMobileOpen(false)} />
      </Sheet>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur sm:px-5">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label={L("Open navigation", "नेविगेशन खोलें")}><MenuIcon /></Button>
          <Breadcrumbs />
          <div className="ml-auto flex items-center gap-1">
            <CommandSearch />
            <ThemeLangToggles />
            <Notifications />
            <ProfileMenu />
          </div>
        </header>
        <ImpersonationBanner />
        {tenant.status === "trialing" && trialDays !== null && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
            {L(`Pro trial: ${trialDays} days left. No card needed until you choose a plan.`, `प्रो ट्रायल: ${trialDays} दिन बाकी। प्लान चुनने तक कार्ड की ज़रूरत नहीं।`)}
            <Link href="/billing/plans" className="font-semibold underline">{L("Choose a plan", "प्लान चुनें")}</Link>
          </div>
        )}
        {tenant.status === "past_due" && (
          <div className="border-b border-red-200 bg-red-50 px-4 py-2 text-center text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
            {L("Payment failed. You are in a 7-day grace period.", "भुगतान विफल रहा। 7 दिन की छूट अवधि चल रही है।")} <Link href="/billing" className="font-semibold underline">{L("Update payment", "भुगतान अपडेट करें")}</Link>
          </div>
        )}
        <main id="main" className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}

/** Shown in place of a page when the previewed role lacks permission. */
export function NoAccess({ need }: { need: string }) {
  const L = useL();
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <Lock className="mx-auto size-10 text-muted" aria-hidden />
      <h1 className="mt-4 text-xl font-bold">{L("You don't have access to this page", "आपको इस पेज की अनुमति नहीं है")}</h1>
      <p className="mt-2 text-sm text-muted">{L(`Your role needs the "${need}" permission. Ask an owner or admin, or switch the preview role from the account menu.`, `आपकी भूमिका को "${need}" अनुमति चाहिए। मालिक या एडमिन से संपर्क करें।`)}</p>
    </div>
  );
}
