"use client";

import * as React from "react";
import { Copy, Crop, RefreshCw, Trash2, X } from "lucide-react";
import type { MediaAsset } from "@khabarcloud/mock-data";
import { Badge, Button, Dialog, Field, Input, Select, Textarea, toast } from "@khabarcloud/ui";
import { useL, bytes, dateFmt } from "@/lib/i18n";
import { useCurrent } from "@/lib/session";
import { deleteAsset, errText, replaceAsset, updateAsset } from "@/lib/services/media";
import { MediaThumb } from "./media-picker";
import { hasPreview, mediaSrc } from "./media-src";
import { MediaImageEditor } from "./media-image-editor";
import { readFileMeta } from "./media-upload";

const dur = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

/** File details, metadata editing and actions for one asset. */
export function MediaDetails({ asset, folders, onClose }: { asset: MediaAsset; folders: string[]; onClose: () => void }) {
  const L = useL();
  const { tenant } = useCurrent();
  const [alt, setAlt] = React.useState(asset.alt);
  const [credit, setCredit] = React.useState(asset.credit);
  const [saving, setSaving] = React.useState(false);
  const [confirm, setConfirm] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [replacing, setReplacing] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => { setAlt(asset.alt); setCredit(asset.credit); }, [asset.id, asset.alt, asset.credit]);

  const dirty = alt !== asset.alt || credit !== asset.credit;
  const save = async () => {
    setSaving(true);
    try { await updateAsset(asset.id, { alt: alt.trim(), credit: credit.trim() }); toast(L("File details saved", "फ़ाइल विवरण सहेजा गया")); }
    catch (e) { toast(L("Could not save", "सहेजा नहीं जा सका"), { tone: "error", description: (e as Error).message }); }
    finally { setSaving(false); }
  };
  const move = async (folder: string) => {
    await updateAsset(asset.id, { folder });
    toast(L(`Moved to ${folder || "library root"}`, `${folder || "मुख्य लाइब्रेरी"} में ले जाया गया`));
  };
  const cdnUrl = `https://media.khabarcloud.site/t/${tenant?.slug ?? "tenant"}/${encodeURIComponent(asset.name)}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(cdnUrl); toast(L("URL copied", "URL कॉपी हुआ")); }
    catch { toast(L("Copy failed. Select the URL and copy it manually.", "कॉपी नहीं हुआ। URL चुनकर स्वयं कॉपी करें।"), { tone: "error" }); }
  };
  const remove = async () => {
    setDeleting(true);
    try { await deleteAsset(asset.id); toast(L("File deleted", "फ़ाइल हटाई गई"), { description: asset.name }); setConfirm(false); onClose(); }
    finally { setDeleting(false); }
  };
  const replace = async (file: File) => {
    setReplacing(true);
    try {
      const meta = await readFileMeta(file);
      await replaceAsset(asset.id, { name: file.name, mime: file.type, bytes: file.size, width: meta.width, height: meta.height, durationSec: meta.durationSec }, meta.url);
      toast(L("File replaced. Links and stories keep working.", "फ़ाइल बदली गई। लिंक व ख़बरें पहले जैसी काम करेंगी।"));
    } catch (e) { toast(L("Could not replace file", "फ़ाइल बदली नहीं जा सकी"), { tone: "error", description: errText(e, L("en", "hi") as "en" | "hi") }); }
    finally { setReplacing(false); if (fileRef.current) fileRef.current.value = ""; }
  };

  const live = hasPreview(asset.seed);
  const accept = { image: "image/*", video: "video/*", audio: "audio/*", document: ".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv" }[asset.kind];

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-base font-semibold">{asset.name}</h2>
        <Button variant="ghost" size="iconSm" onClick={onClose} aria-label={L("Close details", "विवरण बंद करें")} className="hidden lg:inline-flex"><X /></Button>
      </div>
      <div className="overflow-hidden rounded-lg border border-line">
        {asset.kind === "video" && live ? <video src={mediaSrc(asset.seed)} controls className="aspect-video w-full bg-black" />
          : asset.kind === "audio" && live ? <div className="p-3"><audio src={mediaSrc(asset.seed)} controls className="w-full" /></div>
          : <MediaThumb asset={asset} w={640} />}
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
        <dt className="text-muted">{L("Type", "प्रकार")}</dt><dd className="flex flex-wrap gap-1"><Badge>{asset.kind}</Badge><span className="text-muted">{asset.mime}</span></dd>
        <dt className="text-muted">{L("Size", "आकार")}</dt><dd>{bytes(asset.bytes)}</dd>
        {asset.width && asset.height && <><dt className="text-muted">{L("Dimensions", "माप")}</dt><dd>{asset.width} × {asset.height} px</dd></>}
        {asset.durationSec ? <><dt className="text-muted">{L("Duration", "अवधि")}</dt><dd>{dur(asset.durationSec)}</dd></> : null}
        <dt className="text-muted">{L("Uploaded", "अपलोड")}</dt><dd>{dateFmt(asset.uploadedAt, true)}</dd>
        <dt className="text-muted">{L("By", "द्वारा")}</dt><dd>{asset.uploadedBy}</dd>
      </dl>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
        {asset.kind === "image" && (
          <Field label={L("Alt text", "ऑल्ट टेक्स्ट")} htmlFor="kc-alt" hint={L("Describe the photo for screen readers and Google Images.", "स्क्रीन रीडर व Google Images के लिए चित्र का वर्णन करें।")} error={alt.length > 200 ? L("Keep alt text under 200 characters", "ऑल्ट टेक्स्ट 200 अक्षर से कम रखें") : undefined}>
            <Textarea id="kc-alt" value={alt} onChange={(e) => setAlt(e.target.value)} className="min-h-16" />
          </Field>
        )}
        <Field label={L("Credit", "श्रेय")} htmlFor="kc-credit"><Input id="kc-credit" value={credit} onChange={(e) => setCredit(e.target.value)} placeholder={L("Photo: Staff photographer", "फ़ोटो: स्टाफ़ फ़ोटोग्राफ़र")} /></Field>
        <Button type="submit" size="sm" loading={saving} disabled={!dirty || alt.length > 200}>{L("Save details", "विवरण सहेजें")}</Button>
      </form>
      <Field label={L("Folder", "फ़ोल्डर")} htmlFor="kc-move">
        <Select id="kc-move" value={asset.folder} onChange={(e) => move(e.target.value)}>
          <option value="">{L("Library root", "मुख्य लाइब्रेरी")}</option>
          {folders.map((f) => <option key={f} value={f}>{f}</option>)}
        </Select>
      </Field>
      <Field label={L("Public URL (simulated CDN)", "सार्वजनिक URL (सिम्युलेटेड CDN)")} htmlFor="kc-url">
        <div className="flex gap-2"><Input id="kc-url" readOnly value={cdnUrl} onFocus={(e) => e.target.select()} /><Button variant="outline" size="icon" onClick={copy} aria-label={L("Copy URL", "URL कॉपी करें")}><Copy /></Button></div>
      </Field>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {asset.kind === "image" && <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Crop />{L("Crop & resize", "क्रॉप व आकार")}</Button>}
        <Button variant="outline" size="sm" loading={replacing} onClick={() => fileRef.current?.click()}><RefreshCw />{L("Replace", "बदलें")}</Button>
        <input ref={fileRef} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) replace(f); }} />
        <Button variant="danger" size="sm" onClick={() => setConfirm(true)}><Trash2 />{L("Delete", "हटाएँ")}</Button>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm} size="sm" title={L("Delete this file?", "यह फ़ाइल हटाएँ?")}
        description={L(`"${asset.name}" will be removed from the library and ${bytes(asset.bytes)} of storage freed. Stories using it will show a placeholder.`, `"${asset.name}" लाइब्रेरी से हटेगी और ${bytes(asset.bytes)} स्टोरेज खाली होगा। इसे इस्तेमाल करने वाली ख़बरों में प्लेसहोल्डर दिखेगा।`)}
        footer={<><Button variant="outline" onClick={() => setConfirm(false)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" loading={deleting} onClick={remove}>{L("Delete file", "फ़ाइल हटाएँ")}</Button></>} />
      {asset.kind === "image" && <MediaImageEditor asset={asset} open={editing} onOpenChange={setEditing} />}
    </div>
  );
}
