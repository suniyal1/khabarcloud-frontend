"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useState } from "react";
import type { Permission } from "@khabarcloud/config";
import { useDb } from "@khabarcloud/api-client";
import { roleCan, type RoleId } from "@/lib/services/settings";
import { bff, type Account } from "@/lib/bff";

// Sign-in is real: the BFF session is an HttpOnly cookie and `account` comes from /api/v1/auth/me (never persisted).
// The screens inside the Studio still run on demo data, so userId/tenantId below point at demo records.
export interface SessionState {
  account: Account | null;
  realTenantId: number | null;
  userId: string | null;
  tenantId: string | null;
  /** Role preview: lets the demo switch roles to see permission-based UI. */
  roleOverride: RoleId | null;
  lang: "en" | "hi";
  theme: "light" | "dark";
  signIn: (userId: string, tenantId: string | null) => void;
  /** After a real sign-in: keep the account and open the demo newsroom that the inner screens use. */
  signInAccount: (account: Account) => void;
  setAccount: (account: Account) => void;
  signOut: () => void;
  setTenant: (tenantId: string) => void;
  setRole: (role: RoleId | null) => void;
  setLang: (lang: "en" | "hi") => void;
  setTheme: (theme: "light" | "dark") => void;
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      account: null,
      realTenantId: null,
      userId: null,
      tenantId: null,
      roleOverride: null,
      lang: "en",
      theme: "light",
      signIn: (userId, tenantId) => set({ userId, tenantId, roleOverride: null }),
      signInAccount: (account) => set({
        account,
        realTenantId: account.tenants[0]?.tenantId ?? null,
        userId: account.tenants.length || !account.isPlatformAdmin ? DEMO_USER : DEMO_PLATFORM_USER,
        tenantId: account.tenants.length ? DEMO_TENANT : null,
        roleOverride: null,
      }),
      setAccount: (account) => set({ account }),
      signOut: () => set({ account: null, realTenantId: null, userId: null, tenantId: null, roleOverride: null }),
      setTenant: (tenantId) => set({ tenantId, roleOverride: null }),
      setRole: (roleOverride) => set({ roleOverride }),
      setLang: (lang) => set({ lang }),
      setTheme: (theme) => set({ theme }),
    }),
    { name: "kc-studio-session", partialize: ({ account: _account, ...rest }) => rest },
  ),
);

/** True after the persisted session has been read on the client (avoids hydration mismatches). */
export function useHydrated() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const done = () => setOk(true);
    if (useSession.persist.hasHydrated()) done();
    return useSession.persist.onFinishHydration(done);
  }, []);
  return ok;
}

/** Checks the cookie session with the server once per page load. 401 (or 2FA not finished) signs out locally,
 *  which makes the shells send the user to /login. */
export function useAccountGuard() {
  const account = useSession((s) => s.account);
  const [error, setError] = useState("");
  useEffect(() => {
    if (account) return;
    let live = true;
    bff.me().then(
      (a) => {
        if (!live) return;
        if (a.twoFactorEnabled && !a.mfaCompleted) void signOutEverywhere();
        else useSession.getState().setAccount(a);
      },
      (e: { status?: number; message: string }) => {
        if (!live) return;
        if (e.status === 401) useSession.getState().signOut();
        else setError(e.message);
      },
    );
    return () => { live = false; };
  }, [account]);
  return { account, error };
}

/** Ends the server session (SQL + Redis + cookie), then clears the local state. */
export async function signOutEverywhere() {
  await bff.logout().catch(() => undefined);
  useSession.getState().signOut();
}

/** Current user, tenant and effective role. Name and newsroom name come from the real account; the rest is demo data. */
export function useCurrent() {
  const db = useDb();
  const { userId, tenantId, roleOverride, account, realTenantId } = useSession();
  const demoUser = db.users.find((u) => u.id === userId) ?? null;
  const demoTenant = db.tenants.find((t) => t.id === tenantId) ?? null;
  const realTenant = account?.tenants.find((t) => t.tenantId === realTenantId) ?? account?.tenants[0] ?? null;
  const user = demoUser && account ? { ...demoUser, name: account.displayName, email: account.email ?? "", phone: account.phone ?? "", twoFactor: account.twoFactorEnabled } : demoUser;
  const tenant = demoTenant && realTenant ? { ...demoTenant, name: realTenant.name } : demoTenant;
  const member = db.members.find((m) => m.userId === userId && m.tenantId === tenantId) ?? null;
  const role: RoleId = roleOverride ?? member?.role ?? "owner";
  const memberships = db.members.filter((m) => m.userId === userId).map((m) => ({ ...m, tenant: db.tenants.find((t) => t.id === m.tenantId)! }));
  return { db, user, tenant, role, member, memberships, can: (p: Permission) => roleCan(db, tenantId, role, p) };
}

/** The demo owner account that every "Sign in" lands on unless another user is chosen. */
export const DEMO_USER = "u-owner-t-suryoday";
export const DEMO_TENANT = "t-suryoday";
export const DEMO_PLATFORM_USER = "u-platform";
