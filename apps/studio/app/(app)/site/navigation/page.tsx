"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import { categories as catsOf, newId } from "@khabarcloud/mock-data";
import { Button, Card, CardBody, CardHeader, Field, Input, PageHeader, Switch, cn, toast } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { siteService, type CustomLink } from "@/lib/services/site";
import { blocksFor, ThemeRoot } from "@/components/editors/site-blocks";
import { customLinksOf, layoutData, useSiteCtx } from "@/components/editors/site-ctx";

interface Row { id: string; name: string; showInMenu: boolean }
const move = <T,>(list: T[], from: number, to: number) => { const c = [...list]; const [x] = c.splice(from, 1); c.splice(to, 0, x!); return c; };
const validUrl = (u: string) => /^https?:\/\/[^\s]+$/i.test(u) || /^\/[^\s]*$/.test(u);

export default function NavigationPage() {
  const L = useL();
  const db = useDb();
  const { tenant, can } = useCurrent();
  const ctx = useSiteCtx();
  const [rows, setRows] = React.useState<Row[] | null>(() => (tenant ? catsOf(db, tenant.id).filter((c) => !c.parentId).map((c) => ({ id: c.id, name: c.name, showInMenu: c.showInMenu })) : null));
  const [links, setLinks] = React.useState<CustomLink[]>(() => (tenant ? customLinksOf(layoutData(db, tenant, "header")) : []));
  const [label, setLabel] = React.useState("");
  const [url, setUrl] = React.useState("");
  const [error, setError] = React.useState("");
  const [dragging, setDragging] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);

  if (!can("site.design")) return <NoAccess need="site.design" />;
  if (!tenant || !rows || !ctx) return null;

  const addLink = () => {
    if (label.trim().length < 2) return setError(L("Enter a menu label", "मेन्यू लेबल लिखें"));
    if (!validUrl(url.trim())) return setError(L("Use a full https:// address or a site path like /epaper", "पूरा https:// पता या /epaper जैसा पाथ लिखें"));
    setLinks([...links, { id: newId("lnk"), label: label.trim(), url: url.trim(), visible: true }]);
    setLabel(""); setUrl(""); setError("");
  };
  const save = async () => {
    setSaving(true);
    try {
      await siteService.saveNavigation(tenant.id, rows.map((r) => ({ id: r.id, showInMenu: r.showInMenu })), links, layoutData(db, tenant, "header"));
      toast(L("Navigation published", "नेविगेशन प्रकाशित"), { description: L("Saved as a new header version.", "नए हेडर वर्ज़न के रूप में सेव।") });
    } finally { setSaving(false); }
  };

  const previewCtx = { ...ctx, categories: rows.map((r, i) => ({ ...ctx.categories.find((c) => c.id === r.id)!, showInMenu: r.showInMenu, sortOrder: i })) };

  return (
    <>
      <PageHeader eyebrow={L("Website builder", "वेबसाइट बिल्डर")} title={L("Navigation menu", "नेविगेशन मेन्यू")}
        description={L("Reorder sections in the main menu, hide the ones you don't need and add custom links. Use the arrow buttons or drag the handle.", "मुख्य मेन्यू में सेक्शन का क्रम बदलें, अनचाहे छिपाएँ और कस्टम लिंक जोड़ें। तीर बटन या हैंडल खींचें।")}
        actions={<Button loading={saving} onClick={save}>{L("Publish menu", "मेन्यू प्रकाशित करें")}</Button>} />

      <Card className="mb-6 overflow-hidden">
        <CardHeader title={L("Live preview", "लाइव प्रीव्यू")} />
        <ThemeRoot ctx={previewCtx}>{blocksFor("header", links).NavBar!.render({}, previewCtx)}</ThemeRoot>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={L("Sections in menu", "मेन्यू में सेक्शन")} />
          <ol className="divide-y divide-line">
            {rows.map((r, i) => (
              <li key={r.id} draggable onDragStart={() => setDragging(i)} onDragEnd={() => setDragging(null)}
                onDragOver={(e) => { e.preventDefault(); if (dragging !== null && dragging !== i) { setRows(move(rows, dragging, i)); setDragging(i); } }}
                className={cn("flex items-center gap-2 px-4 py-2", dragging === i && "bg-surface-2")}>
                <GripVertical className="size-4 shrink-0 cursor-grab text-muted" aria-hidden />
                <span className={cn("flex-1 font-medium", !r.showInMenu && "text-muted line-through")}>{r.name}</span>
                <Button variant="ghost" size="iconSm" disabled={i === 0} onClick={() => setRows(move(rows, i, i - 1))} aria-label={L(`Move ${r.name} up`, `${r.name} ऊपर`)}><ArrowUp /></Button>
                <Button variant="ghost" size="iconSm" disabled={i === rows.length - 1} onClick={() => setRows(move(rows, i, i + 1))} aria-label={L(`Move ${r.name} down`, `${r.name} नीचे`)}><ArrowDown /></Button>
                <Switch checked={r.showInMenu} onCheckedChange={(v) => setRows(rows.map((x) => (x.id === r.id ? { ...x, showInMenu: v } : x)))} label={L(`Show ${r.name} in menu`, `${r.name} मेन्यू में दिखाएँ`)} />
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader title={L("Custom links", "कस्टम लिंक")} description={L("Shown after the sections, e.g. E-paper, Live TV or an event page.", "सेक्शन के बाद दिखते हैं, जैसे ई-पेपर, लाइव टीवी।")} />
          <CardBody className="space-y-4">
            <ul className="divide-y divide-line rounded-lg border border-line">
              {links.map((l, i) => (
                <li key={l.id} className="flex items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1"><p className="font-medium">{l.label}</p><p className="truncate text-xs text-muted">{l.url}</p></div>
                  <Button variant="ghost" size="iconSm" disabled={i === 0} onClick={() => setLinks(move(links, i, i - 1))} aria-label={L(`Move ${l.label} up`, `${l.label} ऊपर`)}><ArrowUp /></Button>
                  <Switch checked={l.visible} onCheckedChange={(v) => setLinks(links.map((x) => (x.id === l.id ? { ...x, visible: v } : x)))} label={L(`Show ${l.label}`, `${l.label} दिखाएँ`)} />
                  <Button variant="ghost" size="iconSm" onClick={() => setLinks(links.filter((x) => x.id !== l.id))} aria-label={L(`Remove ${l.label}`, `${l.label} हटाएँ`)}><Trash2 /></Button>
                </li>
              ))}
              {!links.length && <li className="px-3 py-6 text-center text-sm text-muted">{L("No custom links yet.", "अभी कोई कस्टम लिंक नहीं।")}</li>}
            </ul>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={L("Label", "लेबल")} htmlFor="nav-label"><Input id="nav-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder={L("E-paper", "ई-पेपर")} /></Field>
              <Field label={L("Link", "लिंक")} htmlFor="nav-url"><Input id="nav-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="/epaper" /></Field>
            </div>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <Button variant="outline" onClick={addLink}><Plus />{L("Add link", "लिंक जोड़ें")}</Button>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
