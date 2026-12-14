"use client";

import * as React from "react";
import { CloudDownload, CheckCircle2, Trash2, Loader2 } from "lucide-react";

type Locale = "hi" | "en";
const pick = (l: Locale) => (hi: string, en: string) => (l === "hi" ? hi : en);

// Must match the names used in app/sw.js/route.ts.
const EP = "kc-ep-";
const META = "/__kc-offline-meta";

export interface SavedMeta { id: string; tenant: string; title: string; date: string; href: string; pages: number; savedAt: number }

/** Registers /sw.js in production builds only, on a secure context (https or localhost). */
export function SwRegister() {
  React.useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register("/sw.js").catch(() => { /* offline features stay unavailable */ });
  }, []);
  return null;
}

async function readMeta(cacheName: string): Promise<SavedMeta | null> {
  if (!(await caches.has(cacheName))) return null; // caches.open would create an empty cache
  const res = await (await caches.open(cacheName)).match(META);
  return res ? ((await res.json()) as SavedMeta) : null;
}

type State = { kind: "checking" } | { kind: "idle" } | { kind: "saving"; done: number; total: number } | { kind: "saved" } | { kind: "error"; message: string } | { kind: "unsupported" };

/** "Save edition for offline" for the e-paper reader: asks the service worker to cache the reader page and every page image. */
export function SaveOffline({ editionId, tenant, title, date, pageUrls, locale }: { editionId: string; tenant: string; title: string; date: string; pageUrls: string[]; locale: Locale }) {
  const L = pick(locale);
  const [state, setState] = React.useState<State>({ kind: "checking" });

  React.useEffect(() => {
    let live = true;
    (async () => {
      const reg = "serviceWorker" in navigator && "caches" in window ? await navigator.serviceWorker.getRegistration() : undefined;
      if (!live) return;
      if (!reg) return setState({ kind: "unsupported" });
      setState((await readMeta(EP + editionId)) ? { kind: "saved" } : { kind: "idle" });
    })().catch(() => live && setState({ kind: "unsupported" }));
    const onMsg = (e: MessageEvent) => {
      const m = e.data as { id?: string; type?: string; done?: number; total?: number; message?: string };
      if (m?.id !== editionId) return;
      if (m.type === "save-progress") setState({ kind: "saving", done: m.done ?? 0, total: m.total ?? 0 });
      if (m.type === "save-done") setState({ kind: "saved" });
      if (m.type === "save-error") setState({ kind: "error", message: m.message ?? "" });
    };
    navigator.serviceWorker?.addEventListener("message", onMsg);
    return () => { live = false; navigator.serviceWorker?.removeEventListener("message", onMsg); };
  }, [editionId]);

  const save = async () => {
    const reg = await navigator.serviceWorker.ready;
    setState({ kind: "saving", done: 0, total: pageUrls.length + 1 });
    reg.active?.postMessage({ type: "save-edition", id: editionId, readerUrl: location.pathname + location.search, pageUrls, meta: { tenant, title, date } });
  };
  const remove = async () => {
    await caches.delete(EP + editionId);
    setState({ kind: "idle" });
  };

  const btn = "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-sm font-medium hover:bg-surface-2 disabled:opacity-60";
  return (
    <div className="flex items-center gap-2">
      {state.kind === "saved" ? (
        <>
          <span className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-success"><CheckCircle2 className="size-4" aria-hidden />{L("ऑफ़लाइन सहेजा गया", "Saved offline")}</span>
          <button type="button" onClick={remove} className={btn}><Trash2 className="size-4" aria-hidden />{L("ऑफ़लाइन कॉपी हटाएँ", "Remove offline copy")}</button>
        </>
      ) : (
        <button type="button" onClick={save} disabled={state.kind !== "idle" && state.kind !== "error"} className={btn}
          aria-describedby={state.kind === "unsupported" ? `ep-offline-note-${editionId}` : undefined}>
          {state.kind === "saving" ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <CloudDownload className="size-4" aria-hidden />}
          {state.kind === "saving" ? `${L("सहेजा जा रहा है", "Saving")} ${state.done}/${state.total}` : L("ऑफ़लाइन के लिए सहेजें", "Save for offline")}
        </button>
      )}
      <p role="status" id={`ep-offline-note-${editionId}`} className={state.kind === "unsupported" || state.kind === "error" ? "text-xs text-muted" : "sr-only"}>
        {state.kind === "unsupported" && L("ऑफ़लाइन सेव के लिए सर्विस वर्कर चाहिए (प्रोडक्शन बिल्ड, https या localhost)।", "Offline saving needs the service worker (production build on https or localhost).")}
        {state.kind === "error" && <span className="text-danger">{L("सहेजना विफल रहा, फिर कोशिश करें।", "Saving failed — try again.")}</span>}
        {state.kind === "saved" && L("यह अंक इंटरनेट के बिना भी खुलेगा।", "This edition opens without internet.")}
      </p>
    </div>
  );
}

/** Editions this browser saved for offline reading, for the current tenant (caches are per origin, shared by tenants on localhost). */
export function SavedEditions({ tenant, locale }: { tenant: string; locale: Locale }) {
  const L = pick(locale);
  const [list, setList] = React.useState<SavedMeta[] | null>(null);
  const [error, setError] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!("caches" in window)) return setList([]);
    const keys = (await caches.keys()).filter((k) => k.startsWith(EP));
    const metas = await Promise.all(keys.map(readMeta));
    setList(metas.filter((m): m is SavedMeta => !!m && m.tenant === tenant).sort((a, b) => b.savedAt - a.savedAt));
  }, [tenant]);

  // Cache Storage is browser-only, so the list is read after hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => { load().catch(() => setError(true)); }, [load]);

  return (
    <section aria-labelledby="saved-ep-h" className="rounded-[var(--kc-radius)] border border-line bg-surface p-4">
      <h2 id="saved-ep-h" className="flex items-center gap-2 font-semibold"><CloudDownload className="size-5" aria-hidden />{L("ऑफ़लाइन सहेजे गए अंक", "Editions saved for offline")}</h2>
      {error ? <p role="alert" className="mt-2 text-sm text-danger">{L("सहेजे गए अंक नहीं पढ़े जा सके।", "Could not read saved editions.")}</p>
        : list === null ? <p className="mt-2 text-sm text-muted">{L("जाँच हो रही है…", "Checking…")}</p>
        : list.length === 0 ? <p className="mt-2 text-sm text-muted">{L("अभी कोई अंक ऑफ़लाइन सहेजा नहीं गया। ई-पेपर रीडर में “ऑफ़लाइन के लिए सहेजें” दबाएँ।", "No editions saved yet. Use “Save for offline” in the e-paper reader.")}</p>
        : (
          <ul className="mt-2 divide-y divide-line">
            {list.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                {/* Plain <a>: a full navigation lets the service worker answer from the edition cache when offline. */}
                <a href={m.href} className="min-h-11 py-2 font-medium text-[color-mix(in_srgb,var(--kc-primary)_65%,black)] hover:underline">{m.title} · {m.date} · {m.pages} {L("पृष्ठ", "pages")}</a>
                <button type="button" onClick={async () => { await caches.delete(EP + m.id); await load(); }}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-surface-2"><Trash2 className="size-4" aria-hidden />{L("हटाएँ", "Remove")}</button>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
