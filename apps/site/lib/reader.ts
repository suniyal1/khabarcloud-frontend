"use client";

import * as React from "react";

// Simulated reader session (PDF §12: reader-level dimensions are evaluated in the browser, so page HTML stays shared).
// Everything lives in localStorage per tenant; no OTP, login or payment provider is ever called.

export interface ReaderState {
  name: string;
  contact: string;
  plan: "free" | "subscriber";
  interval: "monthly" | "yearly" | null;
  renewsAt: string | null;
  cancelAtPeriodEnd: boolean;
  bookmarks: string[];
  joinedAt: string;
}

const key = (tenant: string) => `kc-reader-${tenant}`;
const EVT = "kc-reader-change";
let cacheRaw: string | null = null;
let cacheVal: ReaderState | null = null;

function read(tenant: string): ReaderState | null {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(key(tenant)); } catch { /* storage blocked */ }
  if (raw === cacheRaw) return cacheVal;
  cacheRaw = raw;
  try { cacheVal = raw ? (JSON.parse(raw) as ReaderState) : null; } catch { cacheVal = null; }
  return cacheVal;
}

export function writeReader(tenant: string, next: ReaderState | null) {
  try {
    if (next) window.localStorage.setItem(key(tenant), JSON.stringify(next));
    else window.localStorage.removeItem(key(tenant));
  } catch { /* quota or blocked: session stays in memory only */ }
  window.dispatchEvent(new Event(EVT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
}

/** Returns undefined during SSR/hydration, null when signed out, the reader when signed in. */
export function useReader(tenant: string): ReaderState | null | undefined {
  return React.useSyncExternalStore(subscribe, () => read(tenant), () => undefined);
}

export function signIn(tenant: string, name: string, contact: string) {
  const existing = read(tenant);
  writeReader(tenant, existing && existing.contact === contact ? existing : {
    name, contact, plan: "free", interval: null, renewsAt: null, cancelAtPeriodEnd: false, bookmarks: [], joinedAt: new Date().toISOString(),
  });
}

export function updateReader(tenant: string, fn: (r: ReaderState) => ReaderState) {
  const r = read(tenant);
  if (r) writeReader(tenant, fn(r));
}

/** Simulated OTP: generated in the browser and shown on screen, never sent. */
export const makeOtp = () => String(Math.floor(100000 + Math.random() * 900000));

export const validContact = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim()) || /^[6-9]\d{9}$/.test(v.trim());
