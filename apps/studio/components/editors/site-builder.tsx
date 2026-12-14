"use client";

import * as React from "react";
import Link from "next/link";
import { Puck, createUsePuck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { ArrowLeft, History, Save, Send, RotateCcw, Upload } from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import { Badge, Button, Input, Sheet, toast } from "@khabarcloud/ui";
import type { PuckLikeData } from "@khabarcloud/theme-blocks";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { layoutsOf, siteService, type PageType } from "@/lib/services/site";
import { puckConfigFor } from "./site-blocks";
import { customLinksOf, layoutData, pageTypeLabel, useSiteCtx } from "./site-ctx";

const usePuck = createUsePuck();

function Actions({ pageType, onHistory }: { pageType: PageType; onHistory: () => void }) {
  const L = useL();
  const { tenant } = useCurrent();
  const data = usePuck((s) => s.appState.data) as unknown as PuckLikeData;
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState<"draft" | "publish" | null>(null);
  if (!tenant) return <></>;
  const run = async (kind: "draft" | "publish") => {
    setBusy(kind);
    try {
      const row = kind === "draft" ? await siteService.saveDraft(tenant.id, pageType, data, note) : await siteService.publish(tenant.id, pageType, data, note);
      toast(kind === "draft" ? L(`Draft v${row.version} saved`, `ड्राफ़्ट v${row.version} सेव हुआ`) : L(`v${row.version} published to the live site`, `v${row.version} लाइव साइट पर प्रकाशित`));
      setNote("");
    } catch (e) {
      toast(L("Could not save", "सेव नहीं हो सका"), { tone: "error", description: (e as Error).message });
    } finally { setBusy(null); }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="kc-version-note">{L("Version note", "वर्ज़न नोट")}</label>
      <Input id="kc-version-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={L("Version note (optional)", "वर्ज़न नोट (वैकल्पिक)")} className="hidden h-9 w-48 xl:block" />
      <Button variant="outline" size="sm" onClick={onHistory}><History />{L("History", "इतिहास")}</Button>
      <Button variant="outline" size="sm" loading={busy === "draft"} onClick={() => run("draft")}><Save />{L("Save draft", "ड्राफ़्ट सेव")}</Button>
      <Button size="sm" loading={busy === "publish"} onClick={() => run("publish")}><Send />{L("Publish", "प्रकाशित करें")}</Button>
    </div>
  );
}

export default function SiteBuilder({ pageType }: { pageType: PageType }) {
  const L = useL();
  const db = useDb();
  const { tenant } = useCurrent();
  const ctx = useSiteCtx();
  // Puck treats data as initial state; a new key remounts it (used when loading an older version).
  const [loaded, setLoaded] = React.useState<{ key: number; data: PuckLikeData } | null>(() => (tenant ? { key: 0, data: layoutData(db, tenant, pageType) } : null));
  const [historyOpen, setHistoryOpen] = React.useState(false);

  const headerLinks = React.useMemo(() => (tenant ? customLinksOf(layoutData(db, tenant, "header")) : []), [db, tenant]);
  // Config is rebuilt only when the tenant/theme context changes — not on every keystroke.
  const config = React.useMemo(() => (ctx ? puckConfigFor(pageType, ctx, headerLinks) : null), [ctx, pageType, headerLinks]);
  const versions = tenant ? layoutsOf(db, tenant.id, pageType) : [];

  if (!tenant || !config || !loaded) return <div className="h-[70vh] animate-pulse rounded-xl bg-surface-2" aria-label={L("Loading editor", "एडिटर लोड हो रहा है")} />;

  const load = (data: unknown, label: string) => {
    if (!data) { toast(L("That version uses the template default", "यह वर्ज़न टेम्पलेट डिफ़ॉल्ट है"), { tone: "info" }); return; }
    setLoaded({ key: loaded.key + 1, data: data as PuckLikeData });
    setHistoryOpen(false);
    toast(L(`Loaded ${label} into the editor — save or publish to keep it`, `${label} एडिटर में लोड — रखने के लिए सेव या प्रकाशित करें`), { tone: "info" });
  };

  return (
    <div className="-mx-4 -my-6 sm:-mx-6 lg:-mx-8">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-4 py-2">
        <Button variant="ghost" size="sm" onClick={() => history.back()} aria-label={L("Back", "वापस")}><ArrowLeft /></Button>
        <h1 className="text-base font-semibold">{pageTypeLabel(L, pageType)}</h1>
        <Badge tone={versions[0]?.status === "published" ? "success" : "warning"}>{versions[0] ? `v${versions[0].version} · ${versions[0].status === "published" ? L("Published", "प्रकाशित") : L("Draft", "ड्राफ़्ट")}` : L("Template", "टेम्पलेट")}</Badge>
        <p className="hidden text-xs text-muted md:block">{L("Drag sections from the left, edit them on the right. Sections are responsive — no freeform placement on websites.", "बाएँ से सेक्शन खींचें, दाएँ संपादित करें। सेक्शन रेस्पॉन्सिव हैं — वेबसाइट पर फ़्रीफ़ॉर्म नहीं।")}</p>
        {pageType === "header" && <Link href="/site/navigation" className="ml-auto text-sm font-medium text-brand hover:underline">{L("Edit navigation menu", "नेविगेशन मेन्यू संपादित करें")}</Link>}
      </div>
      <div className="kc-puck h-[calc(100dvh-7.5rem)] min-h-[560px]">
        <Puck
          key={loaded.key}
          config={config}
          data={loaded.data as unknown as Data}
          headerTitle={`${tenant.name} · ${pageTypeLabel(L, pageType)}`}
          viewports={[{ width: 1280, label: L("Desktop", "डेस्कटॉप"), icon: "Monitor" }, { width: 768, label: L("Tablet", "टैबलेट"), icon: "Tablet" }, { width: 375, label: L("Mobile", "मोबाइल"), icon: "Smartphone" }]}
          iframe={{ enabled: true, waitForStyles: true }}
          height="100%"
          overrides={{ headerActions: () => <Actions pageType={pageType} onHistory={() => setHistoryOpen(true)} /> }}
        />
      </div>
      <Sheet open={historyOpen} onOpenChange={setHistoryOpen} title={L("Version history", "वर्ज़न इतिहास")} side="right" className="w-[min(420px,92vw)]">
        <ol className="divide-y divide-line">
          {versions.map((v) => (
            <li key={v.version} className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">v{v.version}</p>
                <Badge tone={v.status === "published" ? "success" : "warning"}>{v.status === "published" ? L("Published", "प्रकाशित") : L("Draft", "ड्राफ़्ट")}</Badge>
              </div>
              <p className="text-sm text-muted">{v.note} · {dateFmt(v.savedAt, true)}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => load(v.data, `v${v.version}`)}><Upload />{L("Open in editor", "एडिटर में खोलें")}</Button>
                <Button size="sm" variant="ghost" onClick={async () => { const row = await siteService.rollback(tenant.id, pageType, v.version); toast(L(`Rolled back — live as v${row.version}`, `रोलबैक हुआ — v${row.version} लाइव`)); setLoaded({ key: loaded.key + 1, data: (row.data as PuckLikeData) ?? layoutData(db, tenant, pageType) }); }}><RotateCcw />{L("Roll back & publish", "रोलबैक व प्रकाशित")}</Button>
              </div>
            </li>
          ))}
          {!versions.length && <li className="p-4 text-sm text-muted">{L("No versions yet.", "अभी कोई वर्ज़न नहीं।")}</li>}
        </ol>
        <p className="p-4 text-xs text-muted">{L("Rolling back publishes a copy of the old version as a new version, so nothing is ever lost.", "रोलबैक पुराने वर्ज़न की कॉपी को नए वर्ज़न के रूप में प्रकाशित करता है, कुछ भी खोता नहीं।")}</p>
      </Sheet>
    </div>
  );
}
