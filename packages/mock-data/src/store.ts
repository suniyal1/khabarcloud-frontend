import { buildDb, type Db } from "./fixtures/build";

// Local persistence for the prototype: one JSON document in localStorage.
// shortcut: the whole demo DB is one localStorage key (~1-2 MB); move to IndexedDB if fixtures grow past ~4 MB.
const KEY = "khabarcloud-demo-db-v1";
const isBrowser = typeof window !== "undefined";

let db: Db | null = null;
const listeners = new Set<() => void>();

function load(): Db {
  if (!isBrowser) return buildDb();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Db;
      if (parsed.version === 1) return parsed;
    }
  } catch {
    // Corrupt or blocked storage: fall back to fresh fixtures.
  }
  return buildDb();
}

// Server renders always use pristine fixtures; the browser uses persisted state after hydration.
const serverDb = buildDb();

export function getDb(): Db {
  if (!isBrowser) return serverDb;
  if (!db) db = load();
  return db;
}

export const getServerDb = () => serverDb;

function persist() {
  if (!isBrowser || !db) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Quota exceeded: keep working in memory.
  }
}

/** Apply a change, persist it and notify subscribers. The top-level object is replaced so React sees a new snapshot. */
export function mutate(fn: (draft: Db) => void) {
  const current = getDb();
  fn(current);
  db = { ...current };
  persist();
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      db = load();
      listener();
    }
  };
  if (isBrowser) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (isBrowser) window.removeEventListener("storage", onStorage);
  };
}

export function resetDemoData() {
  db = buildDb();
  persist();
  listeners.forEach((l) => l());
}

let counter = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;
