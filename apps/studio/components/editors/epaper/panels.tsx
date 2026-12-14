"use client";

import * as React from "react";
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalDistributeCenter, AlignStartHorizontal, AlignStartVertical,
  AlignVerticalDistributeCenter, ArrowDown, ArrowUp, Circle, Copy, Eye, EyeOff, FileText, GripVertical, Heading, Image as ImageIcon, Lock, Megaphone, Minus,
  Newspaper, Plus, QrCode, RefreshCw, RotateCcw, Square, Trash2, Type, Unlock, Upload, CalendarCheck, Languages, AlignLeft, AlignRight, AlignJustify, AlignCenter,
} from "lucide-react";
import { epaperAdSlots } from "@khabarcloud/config";
import type { AdBooking, Article, Campaign, Db, EditionSection, MediaAsset } from "@khabarcloud/mock-data";
import type { PageDesign, PageObject } from "@khabarcloud/print-schema";
import { Badge, Button, Field, Input, Select, Switch, Textarea, cn, toast } from "@khabarcloud/ui";
import { art, dateFmt, bytes } from "@/lib/i18n";
import type { PageTemplate } from "@/lib/services/epaper";
import { fontChoices } from "../fonts";
import { pageUri } from "./render";
import { adPreset, createObject, MM_PER_PT, oid, r1, storyFromArticle, storyOutdated, type InsertKind, type MasterCtx } from "./model";
import type { EditorApi } from "./use-editor";

export type Lfn = (en: string, hi: string) => string;
export interface Env { L: Lfn; db: Db; sections: EditionSection[]; masters: MasterCtx; articles: Article[]; media: MediaAsset[]; campaigns: Campaign[]; bookings: AdBooking[]; editionDate: string }

const MAX_LOCAL_IMG = 1.5 * 1024 * 1024;
export function readLocalImage(file: File, L: Lfn): Promise<string | null> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { toast(L("Use a PNG, JPG or WebP image", "PNG, JPG या WebP इमेज चुनें"), { tone: "error" }); return Promise.resolve(null); }
  if (file.size > MAX_LOCAL_IMG) { toast(L(`Image is ${bytes(file.size)} — keep it under 1.5 MB in the demo`, `इमेज ${bytes(file.size)} है — डेमो में 1.5 MB से कम रखें`), { tone: "error" }); return Promise.resolve(null); }
  return new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => res(null); r.readAsDataURL(file); });
}

export const typeIcon = (o: PageObject) => {
  const c = "size-4 shrink-0 text-muted";
  switch (o.type) {
    case "text": return o.role === "headline" || o.role === "masthead" ? <Heading className={c} aria-hidden /> : <Type className={c} aria-hidden />;
    case "image": return <ImageIcon className={c} aria-hidden />;
    case "shape": return o.shape === "ellipse" ? <Circle className={c} aria-hidden /> : o.h < 2 ? <Minus className={c} aria-hidden /> : <Square className={c} aria-hidden />;
    case "ad": return <Megaphone className="size-4 shrink-0 text-amber" aria-hidden />;
    case "story": return <Newspaper className="size-4 shrink-0 text-brand" aria-hidden />;
    case "qr": return <QrCode className={c} aria-hidden />;
  }
};

// ---------------- Pages ----------------

const Thumb = React.memo(function Thumb({ page, hidden, label }: { page: PageDesign; hidden: ReadonlySet<string>; label: string }) {
  const src = React.useMemo(() => pageUri(page, hidden), [page, hidden]);
  return <img src={src} alt={label} width={page.widthMm / 2} height={page.heightMm / 2} className="h-auto w-full bg-white" draggable={false} />;
});

export function PagesPanel({ api, env }: { api: EditorApi; env: Env }) {
  const { L } = env;
  const [drag, setDrag] = React.useState<number | null>(null);
  const p = api.page;
  const sec = (id: string | null) => env.sections.find((s) => s.id === id);
  return (
    <div className="space-y-4 p-3">
      <div className="flex flex-wrap gap-1.5">
        <Select aria-label={L("Add page from template", "टेम्पलेट से पेज जोड़ें")} value="" onChange={(e) => { if (e.target.value) { api.addPage(e.target.value as PageTemplate); toast(L("Page added", "पेज जुड़ा")); } }} className="h-9 w-auto flex-1 text-xs">
          <option value="">{L("+ Add page…", "+ पेज जोड़ें…")}</option>
          <option value="blank">{L("Blank page", "खाली पेज")}</option>
          <option value="inside">{L("Inside news page", "अंदर का समाचार पेज")}</option>
          <option value="sports">{L("Sports page", "खेल पेज")}</option>
          <option value="front">{L("Front page", "मुख पृष्ठ")}</option>
          <option value="cover">{L("Magazine cover", "पत्रिका कवर")}</option>
        </Select>
        <Button size="iconSm" variant="outline" onClick={api.duplicatePage} aria-label={L("Duplicate page", "पेज की कॉपी")} title={L("Duplicate page", "पेज की कॉपी")}><Copy /></Button>
        <Button size="iconSm" variant="outline" onClick={() => { if (window.confirm(L(`Delete page ${p.pageNo}? You can undo with Ctrl+Z.`, `पेज ${p.pageNo} हटाएँ? Ctrl+Z से वापस ला सकते हैं।`))) api.deletePage() || toast(L("An edition needs at least one page", "संस्करण में कम से कम एक पेज चाहिए"), { tone: "error" }); }} aria-label={L("Delete page", "पेज हटाएँ")} title={L("Delete page", "पेज हटाएँ")}><Trash2 /></Button>
      </div>
      <ol className="grid grid-cols-2 gap-2" aria-label={L("Pages", "पेज")}>
        {api.design.pages.map((pg, i) => {
          const s = sec(pg.sectionId);
          return (
            <li key={pg.id} draggable onDragStart={() => setDrag(i)} onDragEnd={() => setDrag(null)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag !== null) api.movePage(drag, i); setDrag(null); }}>
              <button type="button" onClick={() => api.goTo(i)} aria-current={i === api.pageIdx ? "page" : undefined} aria-label={`${L("Page", "पेज")} ${pg.pageNo}${s ? ` · ${s.name}` : ""}`}
                className={cn("block w-full overflow-hidden rounded border-2 text-left", i === api.pageIdx ? "border-brand" : "border-transparent hover:border-line", drag === i && "opacity-50")}>
                <Thumb page={pg} hidden={api.hidden} label="" />
                <span className="flex items-center gap-1 bg-surface-2 px-1.5 py-1 text-[11px]">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: s?.color ?? "#94a3b8" }} aria-hidden />
                  <span className="font-semibold tabular-nums">{pg.pageNo}</span>
                  <span className="truncate text-muted">{s?.name ?? "—"}</span>
                  <span className="ml-auto text-[10px] font-medium uppercase text-muted">{pg.isLocal ? L("Local", "स्था.") : L("Shared", "साझा")}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex gap-1.5">
        <Button size="sm" variant="outline" className="flex-1" disabled={api.pageIdx === 0} onClick={() => api.movePage(api.pageIdx, api.pageIdx - 1)}><ArrowUp />{L("Move earlier", "पहले")}</Button>
        <Button size="sm" variant="outline" className="flex-1" disabled={api.pageIdx === api.design.pages.length - 1} onClick={() => api.movePage(api.pageIdx, api.pageIdx + 1)}><ArrowDown />{L("Move later", "बाद में")}</Button>
      </div>
      <PageSettings api={api} env={env} />
    </div>
  );
}

function PageSettings({ api, env }: { api: EditorApi; env: Env }) {
  const { L } = env;
  const p = api.page;
  const set = (patch: Partial<PageDesign>, key: string) => api.updatePage((x) => ({ ...x, ...patch }), `page:${p.id}:${key}`);
  return (
    <section className="space-y-3 rounded-lg border border-line p-3" aria-label={L("Page settings", "पेज सेटिंग्स")}>
      <h3 className="text-sm font-semibold">{L(`Page ${p.pageNo} settings`, `पेज ${p.pageNo} सेटिंग्स`)}</h3>
      <Field label={L("Section", "सेक्शन")} htmlFor="pg-sec"><Select id="pg-sec" value={p.sectionId ?? ""} onChange={(e) => set({ sectionId: e.target.value || null }, "sec")}><option value="">—</option>{env.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></Field>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span id="pg-local-l">{p.isLocal ? L("Local page (this city only)", "स्थानीय पेज (केवल यह शहर)") : L("Shared page (all city editions)", "साझा पेज (सभी शहर संस्करण)")}</span>
        <Switch checked={p.isLocal} onCheckedChange={(v) => set({ isLocal: v }, "local")} label={L("Local page", "स्थानीय पेज")} />
      </div>
      <Field label={L("Background", "पृष्ठभूमि")} htmlFor="pg-bg"><div className="flex gap-2"><input id="pg-bg" type="color" value={p.background.length === 7 ? p.background : "#ffffff"} onChange={(e) => set({ background: e.target.value.toUpperCase() }, "bg")} className="h-10 w-12 rounded border border-line" /><Input aria-label={L("Background hex", "पृष्ठभूमि hex")} value={p.background} onChange={(e) => /^#[0-9a-fA-F]{6}$/.test(e.target.value) && set({ background: e.target.value }, "bg")} /></div></Field>
      <div className="grid grid-cols-3 gap-2">
        <Num label={L("Columns", "कॉलम")} value={p.columns} min={1} max={10} step={1} onChange={(v) => set({ columns: Math.round(v) }, "cols")} />
        <Num label={L("Gutter", "गटर")} value={p.gutterMm} min={0} max={20} onChange={(v) => set({ gutterMm: v }, "gut")} />
        <Num label={L("Margin", "मार्जिन")} value={p.marginMm} min={0} max={40} onChange={(v) => set({ marginMm: v }, "mar")} />
      </div>
      <p className="text-xs text-muted">{p.widthMm} × {p.heightMm} mm</p>
    </section>
  );
}

// ---------------- Layers ----------------

export function LayersPanel({ api, env }: { api: EditorApi; env: Env }) {
  const { L } = env;
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const list = [...api.page.objects].reverse();
  if (!list.length) return <p className="p-4 text-sm text-muted">{L("This page is empty. Add elements from Insert.", "यह पेज खाली है। इन्सर्ट से तत्व जोड़ें।")}</p>;
  return (
    <ol className="divide-y divide-line" aria-label={L("Layers, top first", "लेयर, ऊपर वाली पहले")}>
      {list.map((o, i) => {
        const sel = api.selected.includes(o.id);
        const hid = api.hidden.has(o.id);
        return (
          <li key={o.id} className={cn("flex items-center gap-1 px-2 py-1", sel && "bg-brand-50 dark:bg-rose-950/50")}>
            {typeIcon(o)}
            {renaming === o.id ? (
              <Input autoFocus aria-label={L("Layer name", "लेयर नाम")} defaultValue={o.name} className="h-8 flex-1 text-xs"
                onBlur={(e) => { api.patch([{ id: o.id, changes: { name: e.target.value.trim() || o.name } }]); setRenaming(null); }}
                onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setRenaming(null); }} />
            ) : (
              <button type="button" onClick={(e) => api.setSelected(e.shiftKey ? (sel ? api.selected.filter((x) => x !== o.id) : [...api.selected, o.id]) : [o.id])} onDoubleClick={() => setRenaming(o.id)}
                className={cn("min-h-9 min-w-0 flex-1 truncate rounded px-1.5 text-left text-xs", hid && "text-muted line-through")} title={L("Click to select, double-click to rename", "चुनने हेतु क्लिक, नाम बदलने हेतु डबल-क्लिक")}>
                {o.name || o.type}
              </button>
            )}
            <Button variant="ghost" size="iconSm" onClick={() => setRenaming(o.id)} aria-label={L(`Rename ${o.name}`, `${o.name} का नाम बदलें`)} className="hidden xl:inline-flex"><FileText /></Button>
            <Button variant="ghost" size="iconSm" onClick={() => api.toggleHidden(o.id)} aria-label={hid ? L(`Show ${o.name}`, `${o.name} दिखाएँ`) : L(`Hide ${o.name}`, `${o.name} छिपाएँ`)} aria-pressed={hid}>{hid ? <EyeOff /> : <Eye />}</Button>
            <Button variant="ghost" size="iconSm" onClick={() => api.patch([{ id: o.id, changes: { locked: !o.locked } }])} aria-label={o.locked ? L(`Unlock ${o.name}`, `${o.name} अनलॉक`) : L(`Lock ${o.name}`, `${o.name} लॉक`)} aria-pressed={o.locked}>{o.locked ? <Lock /> : <Unlock />}</Button>
            <Button variant="ghost" size="iconSm" disabled={i === 0} onClick={() => api.arrange(o.id, 1)} aria-label={L(`Bring ${o.name} forward`, `${o.name} आगे लाएँ`)}><ArrowUp /></Button>
            <Button variant="ghost" size="iconSm" disabled={i === list.length - 1} onClick={() => api.arrange(o.id, -1)} aria-label={L(`Send ${o.name} backward`, `${o.name} पीछे भेजें`)}><ArrowDown /></Button>
          </li>
        );
      })}
    </ol>
  );
}

// ---------------- Insert ----------------

export function InsertPanel({ api, env }: { api: EditorApi; env: Env }) {
  const { L } = env;
  const [tab, setTab] = React.useState<"stories" | "ads" | "media" | "elements">("stories");
  const [q, setQ] = React.useState("");
  const p = api.page;
  const centre = { x: p.widthMm / 2, y: p.heightMm / 3 };
  const add = (k: InsertKind) => { const o = createObject(k, p, p.marginMm + 10, centre.y, env.masters); api.add(o); };
  const bookedBySlot = new Map(env.bookings.map((b) => [b.slotCode, env.campaigns.find((c) => c.id === b.campaignId)]));
  const stories = env.articles.filter((a) => !q.trim() || a.title.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40);
  const tabs = [["stories", L("Stories", "ख़बरें")], ["ads", L("Ads", "विज्ञापन")], ["media", L("Media", "मीडिया")], ["elements", L("Elements", "तत्व")]] as const;

  return (
    <div>
      <div role="tablist" aria-label={L("Insert", "इन्सर्ट")} className="grid grid-cols-4 border-b border-line text-xs">
        {tabs.map(([k, label]) => <button key={k} role="tab" type="button" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("min-h-10 border-b-2 px-1 font-medium", tab === k ? "border-brand text-fg" : "border-transparent text-muted hover:text-fg")}>{label}</button>)}
      </div>
      <div className="space-y-3 p-3" role="tabpanel">
        {tab === "stories" && (
          <>
            <p className="text-xs text-muted">{L("Drag a story onto the page to create a linked story block, or use Place.", "ख़बर को पेज पर खींचें या “रखें” दबाएँ — लिंक्ड स्टोरी ब्लॉक बनेगा।")}</p>
            <Input aria-label={L("Search stories", "ख़बरें खोजें")} placeholder={L("Search CMS stories…", "CMS ख़बरें खोजें…")} value={q} onChange={(e) => setQ(e.target.value)} className="h-9" />
            <ul className="space-y-1.5">
              {stories.map((a) => (
                <li key={a.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/x-kc-article", a.id); e.dataTransfer.effectAllowed = "copy"; }}
                  className="flex cursor-grab items-center gap-2 rounded-lg border border-line bg-surface p-1.5 active:cursor-grabbing">
                  <GripVertical className="size-4 shrink-0 text-muted" aria-hidden />
                  <img src={art(a.imageSeed, 120)} alt="" width={48} height={32} loading="lazy" className="h-8 w-12 shrink-0 rounded object-cover" />
                  <span className="line-clamp-2 min-w-0 flex-1 text-xs font-medium">{a.title}</span>
                  <Button size="sm" variant="ghost" onClick={() => api.add(storyFromArticle(a, p, centre.x, centre.y))} aria-label={L(`Place "${a.title}" on the page`, `“${a.title}” पेज पर रखें`)}>{L("Place", "रखें")}</Button>
                </li>
              ))}
              {!stories.length && <li className="py-6 text-center text-xs text-muted">{L("No stories match.", "कोई ख़बर नहीं मिली।")}</li>}
            </ul>
          </>
        )}
        {tab === "ads" && (
          <>
            <p className="flex items-start gap-1.5 text-xs text-muted"><CalendarCheck className="mt-0.5 size-4 shrink-0" aria-hidden />{L(`Bookings for ${dateFmt(`${env.editionDate}T06:00:00+05:30`)} are shown per slot.`, `${dateFmt(`${env.editionDate}T06:00:00+05:30`)} की बुकिंग हर स्लॉट पर दिखती है।`)}</p>
            <ul className="space-y-1.5">
              {epaperAdSlots.map((s) => {
                const booked = bookedBySlot.get(s.code);
                return (
                  <li key={s.code} className="rounded-lg border border-line p-2">
                    <div className="flex items-center gap-2">
                      <Megaphone className="size-4 shrink-0 text-amber" aria-hidden />
                      <div className="min-w-0 flex-1"><p className="text-xs font-semibold">{s.name}</p><p className="text-[11px] text-muted">{s.size}</p></div>
                      <Button size="sm" variant="outline" onClick={() => api.add({ id: oid("ad"), type: "ad", name: s.name, ...adPreset(s.code, p), rotation: 0, locked: false, slotCode: s.code, campaignId: booked?.id ?? null, label: "AD / विज्ञापन" })}><Plus />{L("Add", "जोड़ें")}</Button>
                    </div>
                    {booked ? <Badge tone="success" className="mt-1.5">{L("Booked", "बुक")}: {booked.name}</Badge> : <Badge className="mt-1.5">{L("Free on this date", "इस तारीख़ खाली")}</Badge>}
                  </li>
                );
              })}
            </ul>
            <Button size="sm" variant="outline" className="w-full" onClick={() => {
              let n = 0;
              api.patch(p.objects.filter((o) => o.type === "ad" && !o.campaignId && bookedBySlot.get(o.slotCode)).map((o) => { n++; return { id: o.id, changes: { campaignId: bookedBySlot.get((o as Extract<PageObject, { type: "ad" }>).slotCode)!.id } }; }));
              toast(n ? L(`${n} ad box(es) filled from bookings`, `${n} विज्ञापन बॉक्स बुकिंग से भरे`) : L("No unfilled ad boxes match today's bookings", "आज की बुकिंग से मेल खाता खाली बॉक्स नहीं"), { tone: n ? "success" : "info" });
            }}><CalendarCheck />{L("Auto-fill booked ads on this page", "इस पेज पर बुक विज्ञापन भरें")}</Button>
          </>
        )}
        {tab === "media" && (
          <>
            <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line text-sm hover:bg-surface-2 focus-within:ring-2 focus-within:ring-brand">
              <Upload className="size-4" aria-hidden />{L("Upload from computer", "कंप्यूटर से अपलोड")}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const uri = await readLocalImage(f, L); if (uri) api.add({ ...(createObject("image", p, p.marginMm, centre.y, env.masters) as Extract<PageObject, { type: "image" }>), seed: uri, name: f.name }); }} />
            </label>
            <ul className="grid grid-cols-3 gap-1.5">
              {env.media.slice(0, 36).map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => api.add({ ...(createObject("image", p, p.marginMm, centre.y, env.masters) as Extract<PageObject, { type: "image" }>), seed: m.seed, name: m.alt || m.name, caption: m.credit })} className="block w-full overflow-hidden rounded border border-line hover:border-brand" aria-label={L(`Insert ${m.alt || m.name}`, `${m.alt || m.name} डालें`)}>
                    <img src={art(m.seed, 160)} alt="" width={80} height={56} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {tab === "elements" && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {([["text", L("Text frame", "टेक्स्ट फ़्रेम")], ["headline", L("Headline", "शीर्षक")], ["kicker", L("Kicker", "किकर")], ["caption", L("Caption", "कैप्शन")], ["rect", L("Rectangle", "आयत")], ["ellipse", L("Ellipse", "दीर्घवृत्त")], ["line", L("Rule / line", "रेखा")], ["qr", L("QR code", "QR कोड")]] as [InsertKind, string][]).map(([k, label]) => (
                <Button key={k} size="sm" variant="outline" onClick={() => add(k)} className="justify-start">{label}</Button>
              ))}
            </div>
            <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted">{L("Master elements (auto-filled)", "मास्टर तत्व (स्वतः भरे)")}</h3>
            <div className="grid grid-cols-3 gap-1.5">
              <Button size="sm" variant="outline" onClick={() => add("masthead")}>{L("Masthead", "मास्टहेड")}</Button>
              <Button size="sm" variant="outline" onClick={() => add("dateline")}>{L("Date line", "तिथि पंक्ति")}</Button>
              <Button size="sm" variant="outline" onClick={() => add("pageno")}>{L("Page no.", "पृष्ठ सं.")}</Button>
            </div>
            <Button size="sm" variant="ghost" className="w-full justify-start" onClick={() => api.add({ ...(createObject("text", p, p.marginMm + 10, centre.y, env.masters) as Extract<PageObject, { type: "text" }>), columns: 1, fontSize: 6, name: L("Hindi typography sample", "हिंदी टाइपोग्राफ़ी नमूना"), text: "क्षत्रिय · त्रिवेणी · ज्ञान · श्रद्धा · द्वार · हृदय · प्रश्न — संयुक्ताक्षर जाँच" })}><Languages />{L("Hindi conjunct test (क्ष त्र ज्ञ)", "संयुक्ताक्षर परीक्षण (क्ष त्र ज्ञ)")}</Button>
            <h3 className="pt-2 text-xs font-semibold uppercase tracking-wide text-muted">{L("Apply template to this page", "इस पेज पर टेम्पलेट लगाएँ")}</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {([["front", L("Front page", "मुख पृष्ठ")], ["inside", L("City page, 6 col", "शहर पेज")], ["sports", L("Sports page", "खेल पेज")], ["cover", L("Magazine cover", "पत्रिका कवर")], ["blank", L("Clear page", "पेज साफ़")]] as [PageTemplate, string][]).map(([k, label]) => (
                <Button key={k} size="sm" variant="outline" onClick={() => { api.applyTemplate(k); toast(L("Template applied — Ctrl+Z to undo", "टेम्पलेट लगा — वापस के लिए Ctrl+Z"), { tone: "info" }); }}>{label}</Button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------- Versions ----------------

export function VersionsPanel({ api, env }: { api: EditorApi; env: Env }) {
  const { L } = env;
  const [note, setNote] = React.useState("");
  return (
    <div className="space-y-3 p-3">
      <Field label={L("Version note", "वर्ज़न नोट")} htmlFor="ver-note"><Input id="ver-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={L("e.g. Front page locked at 11 pm", "जैसे रात 11 बजे मुख पृष्ठ फ़ाइनल")} /></Field>
      <Button size="sm" className="w-full" onClick={() => { const v = api.saveVersion(note.trim() || L("Manual snapshot", "मैनुअल स्नैपशॉट")); setNote(""); toast(L(`Version ${v.design.version} saved`, `वर्ज़न ${v.design.version} सेव`)); }}><Plus />{L("Save version", "वर्ज़न सेव करें")}</Button>
      <ol className="divide-y divide-line rounded-lg border border-line">
        {api.versions.map((v) => (
          <li key={v.id} className="space-y-1 p-2.5">
            <p className="text-sm font-medium">v{v.design.version} · {v.note}</p>
            <p className="text-xs text-muted">{dateFmt(v.at, true)} · {v.design.pages.length} {L("pages", "पेज")}</p>
            <Button size="sm" variant="ghost" onClick={() => { api.restoreVersion(v); toast(L("Version restored — Ctrl+Z to undo", "वर्ज़न बहाल — वापस के लिए Ctrl+Z")); }}><RotateCcw />{L("Restore", "बहाल करें")}</Button>
          </li>
        ))}
        {!api.versions.length && <li className="p-4 text-center text-xs text-muted">{L("No versions yet. Publishing also saves one.", "अभी कोई वर्ज़न नहीं। प्रकाशन पर भी एक सेव होता है।")}</li>}
      </ol>
    </div>
  );
}

// ---------------- Properties ----------------

function Num({ label, value, onChange, step = 0.5, min, max, suffix }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; suffix?: string }) {
  const id = React.useId();
  const [txt, setTxt] = React.useState(String(value));
  const [prev, setPrev] = React.useState(value);
  // Follow outside changes (canvas drags, undo) without clobbering what the user is typing.
  if (prev !== value) { setPrev(value); if (Number(txt) !== value) setTxt(String(value)); }
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-[11px] font-medium text-muted">{label}{suffix ? ` (${suffix})` : ""}</label>
      <Input id={id} type="number" inputMode="decimal" step={step} min={min} max={max} value={txt} className="h-9 px-2 text-sm tabular-nums"
        onChange={(e) => { setTxt(e.target.value); const v = Number(e.target.value); if (e.target.value !== "" && Number.isFinite(v) && (min === undefined || v >= min) && (max === undefined || v <= max)) onChange(v); }} />
    </div>
  );
}

const AlignBtn = ({ label, icon, onClick, disabled }: { label: string; icon: React.ReactNode; onClick: () => void; disabled?: boolean }) => (
  <Button variant="outline" size="iconSm" onClick={onClick} disabled={disabled} aria-label={label} title={label}>{icon}</Button>
);

export function PropertiesPanel({ api, env, textRef }: { api: EditorApi; env: Env; textRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const { L } = env;
  const sel = api.selectedObjs;
  const o = sel.length === 1 ? sel[0]! : null;
  const set = (field: string, changes: Record<string, unknown>) => o && api.patch([{ id: o.id, changes }], `prop:${o.id}:${field}`);
  const multi = sel.filter((x) => !x.locked).length;

  return (
    <div className="space-y-4 p-3">
      <section aria-label={L("Alignment", "संरेखण")}>
        <h3 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{multi > 1 ? L("Align selection", "चयन संरेखित करें") : L("Align to page margins", "मार्जिन से संरेखित")}</h3>
        <div className="flex flex-wrap gap-1">
          <AlignBtn disabled={!multi} label={L("Align left", "बाएँ")} icon={<AlignStartVertical />} onClick={() => api.align("left")} />
          <AlignBtn disabled={!multi} label={L("Align centre", "बीच")} icon={<AlignCenterVertical />} onClick={() => api.align("hcenter")} />
          <AlignBtn disabled={!multi} label={L("Align right", "दाएँ")} icon={<AlignEndVertical />} onClick={() => api.align("right")} />
          <AlignBtn disabled={!multi} label={L("Align top", "ऊपर")} icon={<AlignStartHorizontal />} onClick={() => api.align("top")} />
          <AlignBtn disabled={!multi} label={L("Align middle", "मध्य")} icon={<AlignCenterHorizontal />} onClick={() => api.align("vmiddle")} />
          <AlignBtn disabled={!multi} label={L("Align bottom", "नीचे")} icon={<AlignEndHorizontal />} onClick={() => api.align("bottom")} />
          <AlignBtn disabled={multi < 3} label={L("Distribute horizontally", "क्षैतिज बाँटें")} icon={<AlignHorizontalDistributeCenter />} onClick={() => api.align("distH")} />
          <AlignBtn disabled={multi < 3} label={L("Distribute vertically", "लंबवत बाँटें")} icon={<AlignVerticalDistributeCenter />} onClick={() => api.align("distV")} />
        </div>
      </section>

      {!o ? (
        <p className="rounded-lg bg-surface-2 p-3 text-sm text-muted">{sel.length > 1 ? L(`${sel.length} objects selected. Drag to move them together, or use the alignment buttons.`, `${sel.length} वस्तुएँ चुनी गईं। साथ में खिसकाएँ या संरेखण बटन इस्तेमाल करें।`) : L("Select an object on the page or in Layers to edit its properties.", "गुण बदलने के लिए पेज या लेयर में कोई वस्तु चुनें।")}</p>
      ) : (
        <>
          <div className="flex items-center gap-2">
            {typeIcon(o)}
            <Input aria-label={L("Object name", "वस्तु का नाम")} value={o.name} onChange={(e) => set("name", { name: e.target.value })} className="h-9 flex-1" />
            <Button variant="ghost" size="iconSm" onClick={() => api.patch([{ id: o.id, changes: { locked: !o.locked } }])} aria-pressed={o.locked} aria-label={o.locked ? L("Unlock", "अनलॉक") : L("Lock", "लॉक")}>{o.locked ? <Lock /> : <Unlock />}</Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Num label="X" suffix="mm" value={o.x} onChange={(v) => set("x", { x: r1(v) })} />
            <Num label="Y" suffix="mm" value={o.y} onChange={(v) => set("y", { y: r1(v) })} />
            <Num label={L("Rotate", "घुमाएँ")} suffix="°" step={1} value={o.rotation} onChange={(v) => set("rot", { rotation: v })} />
            <Num label={L("Width", "चौड़ाई")} suffix="mm" min={0.2} value={o.w} onChange={(v) => set("w", { w: r1(v) })} />
            <Num label={L("Height", "ऊँचाई")} suffix="mm" min={0.2} value={o.h} onChange={(v) => set("h", { h: r1(v) })} />
          </div>
          {o.locked && <p className="text-xs text-muted">{L("Locked objects can't be moved on the canvas.", "लॉक वस्तुएँ कैनवास पर नहीं खिसकतीं।")}</p>}

          {o.type === "text" && (
            <div className="space-y-3">
              <Field label={L("Text", "टेक्स्ट")} htmlFor="p-text" hint={o.role === "pageno" || o.role === "dateline" ? L("Auto-filled master element — updated when pages move.", "स्वतः भरा मास्टर तत्व — पेज बदलने पर अपडेट।") : undefined}>
                <Textarea id="p-text" ref={textRef} value={o.text} onChange={(e) => set("text", { text: e.target.value })} className="min-h-28" lang={env.masters.hindi ? "hi" : "en"} />
              </Field>
              <Field label={L("Font", "फ़ॉन्ट")} htmlFor="p-font"><Select id="p-font" value={o.fontFamily} onChange={(e) => set("font", { fontFamily: e.target.value })}>{fontChoices.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}</Select></Field>
              <div className="grid grid-cols-3 gap-2">
                <Num label={L("Size", "आकार")} suffix="pt" step={0.5} min={4} max={300} value={r1(o.fontSize / MM_PER_PT)} onChange={(v) => set("size", { fontSize: Math.round(v * MM_PER_PT * 100) / 100 })} />
                <div className="space-y-1"><label htmlFor="p-weight" className="block text-[11px] font-medium text-muted">{L("Weight", "मोटाई")}</label><Select id="p-weight" value={o.fontWeight} onChange={(e) => set("weight", { fontWeight: Number(e.target.value) })} className="h-9 px-2"><option value={400}>{L("Regular", "सामान्य")}</option><option value={700}>{L("Bold", "मोटा")}</option></Select></div>
                <Num label={L("Leading", "पंक्ति अंतर")} step={0.05} min={0.8} max={3} value={o.lineHeight} onChange={(v) => set("lh", { lineHeight: v })} />
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div className="space-y-1"><label htmlFor="p-color" className="block text-[11px] font-medium text-muted">{L("Colour", "रंग")}</label><input id="p-color" type="color" value={o.color} onChange={(e) => set("color", { color: e.target.value.toUpperCase() })} className="h-9 w-12 rounded border border-line" /></div>
                <div role="radiogroup" aria-label={L("Text align", "टेक्स्ट संरेखण")} className="flex gap-1">
                  {([["left", <AlignLeft key="l" />], ["center", <AlignCenter key="c" />], ["right", <AlignRight key="r" />], ["justify", <AlignJustify key="j" />]] as const).map(([a, icon]) => (
                    <Button key={a} role="radio" aria-checked={o.align === a} aria-label={a} variant={o.align === a ? "secondary" : "outline"} size="iconSm" onClick={() => set("align", { align: a })}>{icon}</Button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Num label={L("Columns", "कॉलम")} step={1} min={1} max={8} value={o.columns} onChange={(v) => set("cols", { columns: Math.round(v) })} />
                <div className="space-y-1"><label htmlFor="p-role" className="block text-[11px] font-medium text-muted">{L("Role", "भूमिका")}</label>
                  <Select id="p-role" value={o.role} onChange={(e) => set("role", { role: e.target.value })} className="h-9 px-2">{["body", "headline", "kicker", "caption", "masthead", "dateline", "pageno"].map((r) => <option key={r} value={r}>{r}</option>)}</Select></div>
              </div>
              <div className="flex items-end gap-2">
                <Num label={L("Continued on page", "जारी पृष्ठ")} step={1} min={0} max={api.design.pages.length} value={o.continuedOn ?? 0} onChange={(v) => set("cont", { continuedOn: v > 0 ? Math.round(v) : null })} />
                <p className="pb-2 text-[11px] text-muted">{L("0 = none. True text threading is phase 2.5.", "0 = नहीं। असली टेक्स्ट थ्रेडिंग चरण 2.5 में।")}</p>
              </div>
              {o.columns > 1 && <p className="text-[11px] text-muted">{L("Multi-column frames are edited here (double-click jumps to this box); the canvas shows the real column flow.", "बहु-कॉलम फ़्रेम यहाँ संपादित होते हैं; कैनवास असली कॉलम दिखाता है।")}</p>}
            </div>
          )}

          {o.type === "shape" && (
            <div className="space-y-3">
              <Field label={L("Shape", "आकृति")} htmlFor="p-shape"><Select id="p-shape" value={o.shape} onChange={(e) => set("shape", { shape: e.target.value })}><option value="rect">{L("Rectangle", "आयत")}</option><option value="ellipse">{L("Ellipse", "दीर्घवृत्त")}</option><option value="line">{L("Diagonal line", "तिरछी रेखा")}</option></Select></Field>
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1"><label htmlFor="p-fill" className="block text-[11px] font-medium text-muted">{L("Fill", "भराव")}</label><input id="p-fill" type="color" value={o.fill.startsWith("#") ? o.fill : "#ffffff"} onChange={(e) => set("fill", { fill: e.target.value.toUpperCase() })} className="h-9 w-12 rounded border border-line" /></div>
                <div className="space-y-1"><label htmlFor="p-stroke" className="block text-[11px] font-medium text-muted">{L("Stroke", "रेखा")}</label><input id="p-stroke" type="color" value={o.stroke.startsWith("#") ? o.stroke : "#000000"} onChange={(e) => set("stroke", { stroke: e.target.value.toUpperCase() })} className="h-9 w-12 rounded border border-line" /></div>
                <div className="w-24"><Num label={L("Stroke", "रेखा")} suffix="mm" step={0.1} min={0} max={10} value={o.strokeWidth} onChange={(v) => set("sw", { strokeWidth: v })} /></div>
                <Button size="sm" variant="ghost" onClick={() => set("stroke", { stroke: "transparent", strokeWidth: 0 })}>{L("No stroke", "रेखा नहीं")}</Button>
              </div>
            </div>
          )}

          {o.type === "image" && (
            <div className="space-y-3">
              <Field label={L("Caption", "कैप्शन")} htmlFor="p-cap"><Input id="p-cap" value={o.caption} onChange={(e) => set("cap", { caption: e.target.value })} /></Field>
              <Field label={L("Media", "मीडिया")} htmlFor="p-seed"><Select id="p-seed" value={o.seed.startsWith("data:") ? "__local" : o.seed} onChange={(e) => e.target.value !== "__local" && set("seed", { seed: e.target.value })}>
                {o.seed.startsWith("data:") && <option value="__local">{L("Uploaded image", "अपलोड की गई इमेज")}</option>}
                {!env.media.some((m) => m.seed === o.seed) && !o.seed.startsWith("data:") && <option value={o.seed}>{o.seed}</option>}
                {env.media.slice(0, 60).map((m) => <option key={m.id} value={m.seed}>{m.alt || m.name}</option>)}
              </Select></Field>
              <label className="flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line text-sm hover:bg-surface-2 focus-within:ring-2 focus-within:ring-brand"><Upload className="size-4" aria-hidden />{L("Replace from computer", "कंप्यूटर से बदलें")}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { const uri = await readLocalImage(f, L); if (uri) set("seed", { seed: uri }); } }} /></label>
            </div>
          )}

          {o.type === "ad" && <AdProps o={o} env={env} set={set} />}

          {o.type === "story" && (() => {
            const a = env.articles.find((x) => x.id === o.articleId) ?? env.db.articles.find((x) => x.id === o.articleId);
            const stale = storyOutdated(o, a);
            return (
              <div className="space-y-3">
                <p className="text-xs text-muted">{L("Linked to CMS article", "CMS ख़बर से लिंक")}: <span className="font-medium text-fg">{a?.title ?? L("missing article", "ख़बर नहीं मिली")}</span></p>
                {stale && <p role="status" className="rounded-md bg-amber-50 p-2 text-xs text-amber-900 dark:bg-amber-950 dark:text-amber-200">{L("The article changed since this block was placed.", "ब्लॉक रखने के बाद ख़बर बदली है।")}</p>}
                <Button size="sm" variant={stale ? "primary" : "outline"} disabled={!a} onClick={() => { if (a) { api.patch([{ id: o.id, changes: { headline: a.title, excerpt: a.excerpt || a.subtitle, seed: a.imageSeed, videoUrl: a.videoUrl } }]); toast(L("Story refreshed from the article", "ख़बर से स्टोरी रिफ़्रेश")); } }}><RefreshCw />{L("Refresh from article", "ख़बर से रिफ़्रेश")}</Button>
                <Field label={L("Linked article", "लिंक्ड ख़बर")} htmlFor="p-art"><Select id="p-art" value={o.articleId} onChange={(e) => { const n = env.articles.find((x) => x.id === e.target.value); if (n) api.patch([{ id: o.id, changes: { articleId: n.id, headline: n.title, excerpt: n.excerpt || n.subtitle, seed: n.imageSeed, videoUrl: n.videoUrl, name: n.title.slice(0, 40) } }]); }}>{env.articles.map((x) => <option key={x.id} value={x.id}>{x.title.slice(0, 70)}</option>)}</Select></Field>
                <Field label={L("Print headline", "प्रिंट शीर्षक")} htmlFor="p-hl"><Textarea id="p-hl" value={o.headline} onChange={(e) => set("hl", { headline: e.target.value })} className="min-h-16" /></Field>
                <Field label={L("Print text", "प्रिंट टेक्स्ट")} htmlFor="p-ex"><Textarea id="p-ex" ref={textRef} value={o.excerpt} onChange={(e) => set("ex", { excerpt: e.target.value })} /></Field>
                <Field label={L("Video URL (opens from the story card / QR)", "वीडियो URL (स्टोरी कार्ड / QR से)")} htmlFor="p-vid"><Input id="p-vid" value={o.videoUrl} onChange={(e) => set("vid", { videoUrl: e.target.value })} placeholder="https://…" /></Field>
              </div>
            );
          })()}

          {o.type === "qr" && (
            <Field label={L("QR link", "QR लिंक")} htmlFor="p-qr" hint={L("Placeholder pattern; the render worker encodes the real QR at publish.", "प्लेसहोल्डर पैटर्न; प्रकाशन पर असली QR बनता है।")}>
              <Input id="p-qr" value={o.url} onChange={(e) => set("url", { url: e.target.value })} />
            </Field>
          )}

          <div className="flex flex-wrap gap-1.5 border-t border-line pt-3">
            <Button size="sm" variant="outline" onClick={() => api.arrange(o.id, "top")}>{L("Bring to front", "सबसे आगे")}</Button>
            <Button size="sm" variant="outline" onClick={() => api.arrange(o.id, "bottom")}>{L("Send to back", "सबसे पीछे")}</Button>
            <Button size="sm" variant="ghost" onClick={api.duplicate} disabled={o.locked}><Copy />{L("Duplicate", "कॉपी")}</Button>
            <Button size="sm" variant="ghost" onClick={api.remove} disabled={o.locked} className="text-danger"><Trash2 />{L("Delete", "हटाएँ")}</Button>
          </div>
        </>
      )}
    </div>
  );
}

function AdProps({ o, env, set }: { o: Extract<PageObject, { type: "ad" }>; env: Env; set: (field: string, c: Record<string, unknown>) => void }) {
  const { L } = env;
  const matching = env.campaigns.filter((c) => c.slotCodes.includes(o.slotCode));
  const booking = env.bookings.find((b) => b.slotCode === o.slotCode);
  const bookedCampaign = booking && env.campaigns.find((c) => c.id === booking.campaignId);
  return (
    <div className="space-y-3">
      <p className="inline-flex rounded bg-amber-50 px-2 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200">{o.label || "AD / विज्ञापन"}</p>
      <Field label={L("Ad slot", "विज्ञापन स्लॉट")} htmlFor="p-slot"><Select id="p-slot" value={o.slotCode} onChange={(e) => set("slot", { slotCode: e.target.value, campaignId: null })}>{epaperAdSlots.map((s) => <option key={s.code} value={s.code}>{s.name} · {s.size}</option>)}</Select></Field>
      <Field label={L("Linked campaign", "लिंक्ड कैंपेन")} htmlFor="p-camp" hint={L("Booked campaigns also auto-fill at publish.", "बुक कैंपेन प्रकाशन पर स्वतः भरते हैं।")}>
        <Select id="p-camp" value={o.campaignId ?? ""} onChange={(e) => set("camp", { campaignId: e.target.value || null })}>
          <option value="">{L("Unsold — house ad", "बिना बिका — हाउस विज्ञापन")}</option>
          {matching.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.status}</option>)}
        </Select>
      </Field>
      {bookedCampaign ? <Badge tone="success"><CalendarCheck className="size-3" aria-hidden />{L("Booked for this date", "इस तारीख़ बुक")}: {bookedCampaign.name}</Badge> : <Badge>{L("No booking for this slot on this date", "इस तारीख़ इस स्लॉट की बुकिंग नहीं")}</Badge>}
    </div>
  );
}
