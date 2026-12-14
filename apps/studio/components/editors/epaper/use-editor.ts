"use client";

import * as React from "react";
import type { Db } from "@khabarcloud/mock-data";
import type { EditionDesign, PageDesign, PageObject } from "@khabarcloud/print-schema";
import { epaperService, loadDoc, saveDoc, templatePage, type EditionVersion, type EditionX, type PageTemplate } from "@/lib/services/epaper";
import { alignObjects, applyMasters, clonePage, oid, withNewIds, type AlignKind, type MasterCtx } from "./model";
import type { Patch, Tool } from "./canvas";

// Editor state + command stack. Every change goes through commit(): the previous design is pushed on the undo
// stack (pages are shared structurally, so snapshots are cheap) and the autosave timer writes it every 3 s.

const HISTORY = 100;
type Coalesce = { key: string; at: number } | null;

export function useEditor(db: Db, edition: EditionX, masters: MasterCtx) {
  const [initial] = React.useState(() => loadDoc(db, edition));
  const [design, setDesign] = React.useState<EditionDesign>(initial.design);
  const [hidden, setHidden] = React.useState<string[]>(initial.hidden);
  const [versions, setVersions] = React.useState<EditionVersion[]>(initial.versions);
  const [pageIdx, setPageIdx] = React.useState(0);
  const [selected, setSelected] = React.useState<string[]>([]);
  const [tool, setTool] = React.useState<Tool>("select");
  const [savedAt, setSavedAt] = React.useState<number | null>(null);
  const [saveError, setSaveError] = React.useState(false);
  const [now, setNow] = React.useState(() => Date.now());
  const [stack, setStack] = React.useState({ past: 0, future: 0 });
  const ref = React.useRef(design);
  const past = React.useRef<EditionDesign[]>([]);
  const future = React.useRef<EditionDesign[]>([]);
  const last = React.useRef<Coalesce>(null);
  const dirty = React.useRef(false);
  const clipboard = React.useRef<PageObject[]>([]);

  const idx = Math.min(pageIdx, design.pages.length - 1);
  const page = design.pages[idx]!;
  const hiddenSet = React.useMemo(() => new Set(hidden), [hidden]);

  const syncStack = () => setStack({ past: past.current.length, future: future.current.length });
  // Handlers are recreated every render, so they always see the current page index and masters.
  const commit = (next: EditionDesign, key?: string) => {
    const t = Date.now();
    const merge = key && last.current?.key === key && t - last.current.at < 1200;
    if (!merge) { past.current.push(ref.current); if (past.current.length > HISTORY) past.current.shift(); }
    future.current = [];
    last.current = key ? { key, at: t } : null;
    ref.current = next;
    dirty.current = true;
    setDesign(next);
    syncStack();
  };
  const updatePage = (fn: (p: PageDesign) => PageDesign, key?: string) => {
    const d = ref.current;
    commit({ ...d, pages: d.pages.map((p, j) => (j === idx ? fn(p) : p)) }, key);
  };
  const patch = (patches: Patch[], key?: string) =>
    updatePage((p) => ({ ...p, objects: p.objects.map((o) => { const c = patches.find((x) => x.id === o.id); return c ? ({ ...o, ...c.changes } as PageObject) : o; }) }), key);

  const restore = (d: EditionDesign) => { ref.current = d; dirty.current = true; last.current = null; setDesign(d); setSelected([]); syncStack(); };
  const undo = () => { const prev = past.current.pop(); if (!prev) return; future.current.push(ref.current); restore(prev); };
  const redo = () => { const nx = future.current.pop(); if (!nx) return; past.current.push(ref.current); restore(nx); };

  const pagesChanged = (pages: PageDesign[], selectIdx: number) => {
    commit(applyMasters({ ...ref.current, pages }, masters));
    setPageIdx(selectIdx);
    setSelected([]);
    void epaperService.setPageCount(edition.id, pages.length);
  };

  const selectedObjs = page.objects.filter((o) => selected.includes(o.id));
  const unlockedSel = selectedObjs.filter((o) => !o.locked);

  const api = {
    design, page, pageIdx: idx, hidden: hiddenSet, versions, selected, selectedObjs, tool, savedAt, saveError, now,
    canUndo: stack.past > 0, canRedo: stack.future > 0,
    setTool, setSelected,
    goTo: (i: number) => { setPageIdx(Math.max(0, Math.min(i, ref.current.pages.length - 1))); setSelected([]); },
    undo, redo, patch, updatePage,
    add: (o: PageObject | PageObject[]) => {
      const list = Array.isArray(o) ? o : [o];
      updatePage((p) => ({ ...p, objects: [...p.objects, ...list] }));
      setSelected(list.map((x) => x.id));
      setTool("select");
    },
    remove: () => {
      if (!unlockedSel.length) return;
      const ids = new Set(unlockedSel.map((o) => o.id));
      updatePage((p) => ({ ...p, objects: p.objects.filter((o) => !ids.has(o.id)) }));
      setSelected([]);
    },
    copy: () => { clipboard.current = structuredClone(selectedObjs); return selectedObjs.length; },
    paste: () => {
      if (!clipboard.current.length) return 0;
      const objs = withNewIds(clipboard.current, 5, 5).map((o) => ({ ...o, locked: false }));
      clipboard.current = withNewIds(clipboard.current, 5, 5);
      api.add(objs);
      return objs.length;
    },
    duplicate: () => { if (unlockedSel.length) api.add(withNewIds(unlockedSel, 5, 5)); },
    nudge: (dx: number, dy: number) => { if (unlockedSel.length) patch(unlockedSel.map((o) => ({ id: o.id, changes: { x: Math.round((o.x + dx) * 10) / 10, y: Math.round((o.y + dy) * 10) / 10 } })), `nudge:${selected.join()}`); },
    align: (k: AlignKind) => updatePage((p) => alignObjects(p, selected, k)),
    selectAll: () => setSelected(page.objects.filter((o) => !o.locked && !hiddenSet.has(o.id)).map((o) => o.id)),
    /** dir: +1 = forward (towards top of stack), -1 = backward, "top"/"bottom" = to front/back. */
    arrange: (id: string, dir: 1 | -1 | "top" | "bottom") => updatePage((p) => {
      const list = [...p.objects];
      const i = list.findIndex((o) => o.id === id);
      if (i < 0) return p;
      const [o] = list.splice(i, 1);
      const j = dir === "top" ? list.length : dir === "bottom" ? 0 : Math.max(0, Math.min(list.length, i + dir));
      list.splice(j, 0, o!);
      return { ...p, objects: list };
    }),
    toggleHidden: (id: string) => { setHidden((h) => (h.includes(id) ? h.filter((x) => x !== id) : [...h, id])); dirty.current = true; setSelected((s) => s.filter((x) => x !== id)); },
    // Page operations re-number pages and refresh the master elements.
    addPage: (tpl: PageTemplate) => {
      const d = ref.current, i = idx;
      const np = templatePage(db, edition, tpl, i + 2, d.pages[i]?.sectionId ?? null);
      pagesChanged([...d.pages.slice(0, i + 1), { ...np, widthMm: page.widthMm, heightMm: page.heightMm }, ...d.pages.slice(i + 1)], i + 1);
    },
    duplicatePage: () => { const d = ref.current, i = idx; pagesChanged([...d.pages.slice(0, i + 1), clonePage(d.pages[i]!), ...d.pages.slice(i + 1)], i + 1); },
    deletePage: () => { const d = ref.current, i = idx; if (d.pages.length <= 1) return false; pagesChanged(d.pages.filter((_, j) => j !== i), Math.max(0, i - 1)); return true; },
    movePage: (from: number, to: number) => {
      const d = ref.current;
      if (to < 0 || to >= d.pages.length || from === to) return;
      const list = [...d.pages];
      const [p] = list.splice(from, 1);
      list.splice(to, 0, p!);
      pagesChanged(list, to);
    },
    applyTemplate: (tpl: PageTemplate) => updatePage((p) => {
      const t = templatePage(db, edition, tpl, p.pageNo, p.sectionId);
      return { ...p, objects: applyMasters({ ...ref.current, pages: [{ ...t, pageNo: p.pageNo }] }, masters).pages[0]!.objects.map((o) => ({ ...o, id: oid(o.type) })), background: t.background };
    }),
    saveVersion: (note: string) => {
      const v: EditionVersion = { id: oid("ver"), at: new Date().toISOString(), note, design: { ...ref.current, version: ref.current.version + 1 } };
      ref.current = { ...ref.current, version: ref.current.version + 1 };
      setDesign(ref.current);
      setVersions((vs) => [v, ...vs].slice(0, 20));
      dirty.current = true;
      return v;
    },
    restoreVersion: (v: EditionVersion) => { commit({ ...structuredClone(v.design), version: ref.current.version }); setPageIdx(0); setSelected([]); },
    saveNow: () => {
      const ok = saveDoc({ design: { ...ref.current, savedAt: new Date().toISOString() }, hidden, versions });
      setSaveError(!ok);
      if (ok) { dirty.current = false; setSavedAt(Date.now()); }
      return ok;
    },
  };

  // Autosave every 3 s when something changed (PDF §10: "autosave 3 s + versions").
  const saveRef = React.useRef<() => boolean>(() => false);
  React.useLayoutEffect(() => { saveRef.current = api.saveNow; });
  React.useEffect(() => {
    const t = window.setInterval(() => { if (dirty.current) saveRef.current(); }, 3000);
    const flush = () => { if (dirty.current) saveRef.current(); };
    window.addEventListener("beforeunload", flush);
    return () => { window.clearInterval(t); window.removeEventListener("beforeunload", flush); flush(); };
  }, []);
  // Versions and hidden layers are saved right away.
  React.useEffect(() => { dirty.current = true; }, [versions, hidden]);
  // "Saved • 3 s ago" ticker.
  React.useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(t); }, []);

  return api;
}

export type EditorApi = ReturnType<typeof useEditor>;
