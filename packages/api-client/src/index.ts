"use client";

import { useSyncExternalStore, useMemo } from "react";
import { getDb, getServerDb, mutate, subscribe, type Db } from "@khabarcloud/mock-data";

// Mock implementation of the KhabarCloud API client. The UI only talks to this layer and to
// per-module services built on `request()`, so swapping in real fetch() calls later does not touch components.

/** Live snapshot of the local demo database; re-renders on every change (also across tabs). */
export function useDb(): Db {
  return useSyncExternalStore(subscribe, getDb, getServerDb);
}

/** Memoised selector over the demo database. */
export function useQuery<T>(select: (db: Db) => T, deps: unknown[] = []): T {
  const db = useDb();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => select(db), [db, ...deps]);
}

export const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message); }
}

/**
 * Simulated network call: waits like a real request, then applies the change to the local store.
 * Mirrors RFC 9457 problem details by throwing ApiError for validation failures.
 */
export async function request<T>(name: string, fn: (db: Db) => T, latencyMs = 450): Promise<T> {
  await delay(latencyMs);
  let result!: T;
  mutate((db) => { result = fn(db); });
  if (process.env.NODE_ENV === "development") console.debug(`[mock api] ${name}`);
  return result;
}

export { mutate, getDb };
