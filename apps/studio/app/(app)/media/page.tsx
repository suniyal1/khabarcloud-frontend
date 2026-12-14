"use client";

import * as React from "react";
import { Folder, FolderPlus, Grid3x3, List, Pencil, Trash2, Inbox } from "lucide-react";
import { storageLimitMb, type MediaAsset } from "@khabarcloud/mock-data";
import {
  Badge, Button, Card, Dialog, EmptyState, Field, Input, PageHeader, Progress, Select, Sheet, SimulatedNote, Table, Tabs, TabsContent, TabsList, TabsTrigger, Td, Th, cn, toast,
} from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL, bytes, dateFmt, num } from "@/lib/i18n";
import { createFolder, deleteFolder, renameFolder, savedFolders } from "@/lib/services/media";
import { MediaThumb } from "@/components/content/media-picker";
import { MediaDetails } from "@/components/content/media-details";
import { MediaUploadZone } from "@/components/content/media-upload";

type Kind = "all" | MediaAsset["kind"];
type Sort = "new" | "old" | "name" | "size";
const ALL = "\u0000all"; // sentinel for "all folders" (a real folder name can never contain NUL)

function useIsDesktop() {
  const [d, setD] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const on = () => setD(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return d;
}

export default function MediaPage() {
  const L = useL();
  const { db, tenant, user, can } = useCurrent();
  const isDesktop = useIsDesktop();
  const [kind, setKind] = React.useState<Kind>("all");
  const [folder, setFolder] = React.useState<string>(ALL);
  const [q, setQ] = React.useState("");
  const [sort, setSort] = React.useState<Sort>("new");
  const [uploader, setUploader] = React.useState("");
  const [view, setView] = React.useState<"grid" | "list">("grid");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [folderVer, setFolderVer] = React.useState(0);
  const [folderDlg, setFolderDlg] = React.useState<{ mode: "create" | "rename"; from?: string } | null>(null);
  const [folderName, setFolderName] = React.useState("");
  const [delFolder, setDelFolder] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const tenantId = tenant?.id ?? "";
  const all = React.useMemo(() => db.media.filter((m) => m.tenantId === tenantId), [db, tenantId]);
  const folders = React.useMemo(
    () => [...new Set([...all.map((m) => m.folder).filter(Boolean), ...savedFolders(tenantId)])].sort((a, b) => a.localeCompare(b)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, tenantId, folderVer],
  );
  const uploaders = React.useMemo(() => [...new Set(all.map((m) => m.uploadedBy))].sort(), [all]);
  const inFolder = all.filter((m) => folder === ALL || m.folder === folder);
  const counts = { all: inFolder.length, image: 0, video: 0, audio: 0, document: 0 } as Record<Kind, number>;
  inFolder.forEach((m) => counts[m.kind]++);
  const query = q.trim().toLowerCase();
  const list = inFolder
    .filter((m) => (kind === "all" || m.kind === kind) && (!uploader || m.uploadedBy === uploader) && (!query || `${m.name} ${m.alt} ${m.credit}`.toLowerCase().includes(query)))
    .sort((a, b) => sort === "name" ? a.name.localeCompare(b.name) : sort === "size" ? b.bytes - a.bytes : sort === "old" ? a.uploadedAt.localeCompare(b.uploadedAt) : b.uploadedAt.localeCompare(a.uploadedAt));
  const current = all.find((m) => m.id === selected) ?? null;

  if (!tenant || !user) return null;
  if (!can("media.write")) return <NoAccess need="media.write" />;

  const limit = storageLimitMb(tenant.plan);
  const pct = (tenant.storageUsedMb / limit) * 100;
  const usedBytes = tenant.storageUsedMb * 1_048_576, limitBytes = limit * 1_048_576;

  const kinds: { id: Kind; en: string; hi: string }[] = [
    { id: "all", en: "All", hi: "सभी" }, { id: "image", en: "Images", hi: "चित्र" }, { id: "video", en: "Videos", hi: "वीडियो" },
    { id: "audio", en: "Audio", hi: "ऑडियो" }, { id: "document", en: "Documents", hi: "दस्तावेज़" },
  ];

  const nameErr = (() => {
    const n = folderName.trim();
    if (!folderDlg) return undefined;
    if (n.length < 2) return L("Folder name needs 2+ characters", "फ़ोल्डर नाम में 2+ अक्षर चाहिए");
    if (n.length > 40) return L("Keep it under 40 characters", "40 अक्षर से कम रखें");
    if (folders.includes(n) && n !== folderDlg.from) return L("A folder with this name exists", "इस नाम का फ़ोल्डर पहले से है");
    return undefined;
  })();
  const submitFolder = async () => {
    if (!folderDlg || nameErr) return;
    const n = folderName.trim();
    setBusy(true);
    try {
      if (folderDlg.mode === "create") { await createFolder(tenant.id, n); toast(L(`Folder "${n}" created`, `फ़ोल्डर "${n}" बनाया गया`)); setFolder(n); }
      else if (folderDlg.from) { await renameFolder(tenant.id, folderDlg.from, n); toast(L("Folder renamed", "फ़ोल्डर का नाम बदला गया")); if (folder === folderDlg.from) setFolder(n); }
      setFolderVer((v) => v + 1);
      setFolderDlg(null);
    } finally { setBusy(false); }
  };
  const confirmDelFolder = async () => {
    if (!delFolder) return;
    setBusy(true);
    try {
      await deleteFolder(tenant.id, delFolder);
      toast(L(`Folder "${delFolder}" deleted`, `फ़ोल्डर "${delFolder}" हटाया गया`), { description: L("Its files moved to the library root.", "इसकी फ़ाइलें मुख्य लाइब्रेरी में गईं।") });
      if (folder === delFolder) setFolder(ALL);
      setFolderVer((v) => v + 1);
      setDelFolder(null);
    } finally { setBusy(false); }
  };
  const delCount = delFolder ? all.filter((m) => m.folder === delFolder).length : 0;

  const folderBtn = (value: string, label: string, count: number) => (
    <button type="button" onClick={() => setFolder(value)} aria-current={folder === value ? "true" : undefined}
      className={cn("flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm", folder === value ? "bg-brand-50 font-medium text-brand-600 dark:bg-rose-950/60 dark:text-rose-300" : "hover:bg-surface-2")}>
      {value === ALL ? <Inbox className="size-4 shrink-0" aria-hidden /> : <Folder className="size-4 shrink-0" aria-hidden />}
      <span className="flex-1 truncate">{label}</span>
      <span className="text-xs text-muted">{count}</span>
    </button>
  );

  const details = current && <MediaDetails asset={current} folders={folders} onClose={() => setSelected(null)} />;

  return (
    <div>
      <PageHeader title={L("Media library", "मीडिया लाइब्रेरी")} description={L("Photos, videos, audio and documents for stories, e-paper pages and ads.", "ख़बरों, ई-पेपर पेजों और विज्ञापनों के लिए फ़ोटो, वीडियो, ऑडियो और दस्तावेज़।")}
        actions={<SimulatedNote>{L("Files stay in this browser — nothing is uploaded to R2.", "फ़ाइलें इसी ब्राउज़र में रहती हैं — R2 पर कुछ अपलोड नहीं होता।")}</SimulatedNote>} />

      <Card className="mb-5 p-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
          <span className="font-medium">{L("Storage", "स्टोरेज")}</span>
          <span className="tabular-nums text-muted">{bytes(usedBytes)} / {bytes(limitBytes)} ({pct.toFixed(1)}%)</span>
        </div>
        <Progress value={pct} tone={pct >= 100 ? "danger" : pct >= 80 ? "warning" : "brand"} label={L("Storage used", "उपयोग किया गया स्टोरेज")} />
        {pct >= 100 ? (
          <p role="alert" className="mt-2 text-sm text-danger">{L("Storage full: uploads are paused. Nothing has been deleted — free space or add +50 GB storage.", "स्टोरेज भरा: अपलोड रुके हैं। कुछ नहीं हटाया गया — जगह खाली करें या +50 GB स्टोरेज जोड़ें।")}</p>
        ) : pct >= 80 ? (
          <p role="alert" className="mt-2 text-sm text-amber-800 dark:text-amber-300">{L("Over 80% of storage used. Uploads stop at 100%.", "80% से अधिक स्टोरेज उपयोग हुआ। 100% पर अपलोड रुक जाएँगे।")}</p>
        ) : null}
      </Card>

      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_320px]">
        <aside aria-label={L("Folders", "फ़ोल्डर")} className="min-w-0 space-y-1">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">{L("Folders", "फ़ोल्डर")}</h2>
            <Button variant="ghost" size="iconSm" onClick={() => { setFolderName(""); setFolderDlg({ mode: "create" }); }} aria-label={L("New folder", "नया फ़ोल्डर")}><FolderPlus /></Button>
          </div>
          <div className="flex gap-1 overflow-x-auto lg:block lg:space-y-1">
            <div className="min-w-40 lg:min-w-0">{folderBtn(ALL, L("All files", "सभी फ़ाइलें"), all.length)}</div>
            {all.some((m) => !m.folder) && <div className="min-w-40 lg:min-w-0">{folderBtn("", L("Unfiled", "बिना फ़ोल्डर"), all.filter((m) => !m.folder).length)}</div>}
            {folders.map((f) => (
              <div key={f} className="group flex min-w-48 items-center lg:min-w-0">
                <div className="min-w-0 flex-1">{folderBtn(f, f, all.filter((m) => m.folder === f).length)}</div>
                <Button variant="ghost" size="iconSm" onClick={() => { setFolderName(f); setFolderDlg({ mode: "rename", from: f }); }} aria-label={L(`Rename folder ${f}`, `फ़ोल्डर ${f} का नाम बदलें`)}><Pencil /></Button>
                <Button variant="ghost" size="iconSm" onClick={() => setDelFolder(f)} aria-label={L(`Delete folder ${f}`, `फ़ोल्डर ${f} हटाएँ`)}><Trash2 /></Button>
              </div>
            ))}
          </div>
        </aside>

        <section className="min-w-0 space-y-4" aria-label={L("Files", "फ़ाइलें")}>
          {pct < 100 && <MediaUploadZone tenant={tenant} folder={folder === ALL ? "" : folder} by={user.name} />}

          <Tabs value={kind} onValueChange={(v) => setKind(v as Kind)}>
            <TabsList aria-label={L("File type", "फ़ाइल प्रकार")}>
              {kinds.map((k) => <TabsTrigger key={k.id} value={k.id}>{L(k.en, k.hi)} <Badge className="ml-1">{counts[k.id]}</Badge></TabsTrigger>)}
            </TabsList>
          {/* Filter results sit in the active tab panel so the tab's aria-controls points at a real element. */}
          <TabsContent value={kind} className="space-y-4 pt-0">

          <div className="flex flex-wrap items-end gap-2">
            <Field label={L("Search", "खोजें")} htmlFor="kc-media-q" className="min-w-48 flex-1">
              <Input id="kc-media-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Name, alt text or credit", "नाम, ऑल्ट टेक्स्ट या श्रेय")} />
            </Field>
            <Field label={L("Sort", "क्रम")} htmlFor="kc-media-sort">
              <Select id="kc-media-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="new">{L("Newest first", "नई पहले")}</option>
                <option value="old">{L("Oldest first", "पुरानी पहले")}</option>
                <option value="name">{L("Name A–Z", "नाम अ–ज़")}</option>
                <option value="size">{L("Largest first", "बड़ी पहले")}</option>
              </Select>
            </Field>
            <Field label={L("Uploaded by", "अपलोडकर्ता")} htmlFor="kc-media-by">
              <Select id="kc-media-by" value={uploader} onChange={(e) => setUploader(e.target.value)}>
                <option value="">{L("Anyone", "कोई भी")}</option>
                {uploaders.map((u) => <option key={u} value={u}>{u}</option>)}
              </Select>
            </Field>
            <div className="flex rounded-lg border border-line p-0.5" role="group" aria-label={L("View", "दृश्य")}>
              <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon" onClick={() => setView("grid")} aria-pressed={view === "grid"} aria-label={L("Grid view", "ग्रिड दृश्य")}><Grid3x3 /></Button>
              <Button variant={view === "list" ? "secondary" : "ghost"} size="icon" onClick={() => setView("list")} aria-pressed={view === "list"} aria-label={L("List view", "सूची दृश्य")}><List /></Button>
            </div>
          </div>

          <p className="text-sm text-muted" aria-live="polite">{L(`${num(list.length)} files`, `${num(list.length)} फ़ाइलें`)}</p>

          {list.length === 0 ? (
            <EmptyState title={L("No files here", "यहाँ कोई फ़ाइल नहीं")} description={all.length ? L("Try another folder, type or search.", "दूसरा फ़ोल्डर, प्रकार या खोज आज़माएँ।") : L("Drag photos into the upload area to start your library.", "लाइब्रेरी शुरू करने के लिए फ़ोटो अपलोड क्षेत्र में खींचें।")}
              action={(q || uploader || kind !== "all") ? <Button variant="outline" size="sm" onClick={() => { setQ(""); setUploader(""); setKind("all"); }}>{L("Clear filters", "फ़िल्टर हटाएँ")}</Button> : undefined} />
          ) : view === "grid" ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
              {list.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => setSelected(m.id)} aria-pressed={selected === m.id}
                    className={cn("block w-full overflow-hidden rounded-lg border-2 bg-surface text-left", selected === m.id ? "border-brand" : "border-line hover:border-muted")}>
                    <MediaThumb asset={m} w={320} />
                    <span className="block truncate px-2 pt-1.5 text-xs font-medium">{m.name}</span>
                    <span className="block px-2 pb-1.5 text-[11px] text-muted">{bytes(m.bytes)}{m.width ? ` · ${m.width}×${m.height}` : ""}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <Card className="hidden overflow-hidden md:block">
                <Table caption={L("Media files", "मीडिया फ़ाइलें")}>
                  <thead><tr><Th>{L("File", "फ़ाइल")}</Th><Th>{L("Type", "प्रकार")}</Th><Th>{L("Folder", "फ़ोल्डर")}</Th><Th>{L("Size", "आकार")}</Th><Th>{L("Uploaded", "अपलोड")}</Th></tr></thead>
                  <tbody>
                    {list.map((m) => (
                      <tr key={m.id} className={cn("hover:bg-surface-2/60", selected === m.id && "bg-brand-50/50 dark:bg-rose-950/20")}>
                        <Td>
                          <button type="button" onClick={() => setSelected(m.id)} className="flex items-center gap-3 text-left hover:underline">
                            <span className="w-16 shrink-0 overflow-hidden rounded"><MediaThumb asset={m} w={160} /></span>
                            <span className="min-w-0 truncate font-medium">{m.name}</span>
                          </button>
                        </Td>
                        <Td><Badge>{m.kind}</Badge></Td>
                        <Td className="text-muted">{m.folder || "—"}</Td>
                        <Td className="tabular-nums">{bytes(m.bytes)}</Td>
                        <Td className="text-muted">{dateFmt(m.uploadedAt)}<span className="block text-xs">{m.uploadedBy}</span></Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>
              <ul className="space-y-2 md:hidden">
                {list.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => setSelected(m.id)} className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface p-2 text-left">
                      <span className="w-20 shrink-0 overflow-hidden rounded"><MediaThumb asset={m} w={160} /></span>
                      <span className="min-w-0"><span className="block truncate text-sm font-medium">{m.name}</span><span className="block text-xs text-muted">{m.kind} · {bytes(m.bytes)} · {dateFmt(m.uploadedAt)}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          </TabsContent>
          </Tabs>
        </section>

        {/* Details: side panel on wide screens, sheet below xl */}
        <aside aria-label={L("File details", "फ़ाइल विवरण")} className="hidden xl:block">
          {details ? <Card className="sticky top-20 p-4">{details}</Card> : <Card className="p-6 text-center text-sm text-muted">{L("Select a file to see its details.", "विवरण देखने के लिए फ़ाइल चुनें।")}</Card>}
        </aside>
      </div>

      <Sheet open={!!current && !isDesktop} onOpenChange={(o) => { if (!o) setSelected(null); }} side="right" title={L("File details", "फ़ाइल विवरण")} className="w-[min(420px,94vw)]">
        <div className="p-4">{details}</div>
      </Sheet>

      <Dialog open={!!folderDlg} onOpenChange={(o) => { if (!o) setFolderDlg(null); }} size="sm"
        title={folderDlg?.mode === "rename" ? L("Rename folder", "फ़ोल्डर का नाम बदलें") : L("New folder", "नया फ़ोल्डर")}
        footer={<><Button variant="outline" onClick={() => setFolderDlg(null)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={submitFolder} loading={busy} disabled={!!nameErr}>{L("Save", "सहेजें")}</Button></>}>
        <form onSubmit={(e) => { e.preventDefault(); submitFolder(); }}>
          <Field label={L("Folder name", "फ़ोल्डर नाम")} htmlFor="kc-folder-name" error={folderName ? nameErr : undefined}>
            <Input id="kc-folder-name" autoFocus value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder={L("Election 2027", "चुनाव 2027")} />
          </Field>
        </form>
      </Dialog>

      <Dialog open={!!delFolder} onOpenChange={(o) => { if (!o) setDelFolder(null); }} size="sm" title={L(`Delete folder "${delFolder}"?`, `फ़ोल्डर "${delFolder}" हटाएँ?`)}
        description={delCount ? L(`${delCount} files inside will move to the library root. No files are deleted.`, `अंदर की ${delCount} फ़ाइलें मुख्य लाइब्रेरी में चली जाएँगी। कोई फ़ाइल नहीं हटेगी।`) : L("The folder is empty.", "फ़ोल्डर ख़ाली है।")}
        footer={<><Button variant="outline" onClick={() => setDelFolder(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" loading={busy} onClick={confirmDelFolder}>{L("Delete folder", "फ़ोल्डर हटाएँ")}</Button></>} />
    </div>
  );
}
