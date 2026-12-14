"use client";

import * as React from "react";
import { CheckCircle2, UploadCloud, XCircle } from "lucide-react";
import { planByCode } from "@khabarcloud/config";
import type { Tenant } from "@khabarcloud/mock-data";
import { Button, Progress, cn } from "@khabarcloud/ui";
import { useL, bytes } from "@/lib/i18n";
import { checkUpload, errText, uploadAsset } from "@/lib/services/media";

export interface FileMeta { url: string; width: number | null; height: number | null; durationSec: number | null }

/** Reads a real local file for preview: object URL plus image dimensions or media duration. */
export function readFileMeta(file: File): Promise<FileMeta> {
  const url = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const done = (m: Partial<FileMeta> = {}) => resolve({ url, width: null, height: null, durationSec: null, ...m });
    const timer = setTimeout(() => done(), 4000); // unreadable media still uploads, just without metadata
    if (file.type.startsWith("image/")) {
      const img = new Image();
      img.onload = () => { clearTimeout(timer); done({ width: img.naturalWidth, height: img.naturalHeight }); };
      img.onerror = () => { clearTimeout(timer); done(); };
      img.src = url;
    } else if (file.type.startsWith("video/") || file.type.startsWith("audio/")) {
      const el = document.createElement(file.type.startsWith("video/") ? "video" : "audio");
      el.preload = "metadata";
      el.onloadedmetadata = () => {
        clearTimeout(timer);
        const v = el as HTMLVideoElement;
        done({ durationSec: Number.isFinite(el.duration) ? Math.round(el.duration) : null, width: v.videoWidth || null, height: v.videoHeight || null });
      };
      el.onerror = () => { clearTimeout(timer); done(); };
      el.src = url;
    } else { clearTimeout(timer); done(); }
  });
}

type Item = { key: string; name: string; size: number; progress: number; error?: string; done?: boolean };
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Drag-and-drop / file picker upload with simulated progress and plan + quota checks. */
export function MediaUploadZone({ tenant, folder, by }: { tenant: Tenant; folder: string; by: string }) {
  const L = useL();
  const lang = L("en", "hi") as "en" | "hi";
  const [over, setOver] = React.useState(false);
  const [items, setItems] = React.useState<Item[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const plan = planByCode(tenant.plan);
  const patch = (key: string, p: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const uploadOne = async (file: File) => {
    const key = `${file.name}-${file.size}-${Math.random()}`;
    setItems((l) => [{ key, name: file.name, size: file.size, progress: 0 }, ...l].slice(0, 12));
    const pre = checkUpload(tenant, file.type, file.size);
    if (pre) return patch(key, { error: pre[lang] });
    const meta = await readFileMeta(file);
    // Simulated transfer: progress speed scales with file size, capped so large files still finish quickly.
    const steps = reduced() ? 1 : Math.min(14, 4 + Math.ceil(file.size / 2_000_000));
    for (let s = 1; s <= steps; s++) {
      await new Promise((r) => setTimeout(r, 110));
      patch(key, { progress: Math.round((s / steps) * 95) });
    }
    try {
      await uploadAsset(tenant.id, by, { name: file.name, mime: file.type, bytes: file.size, width: meta.width, height: meta.height, durationSec: meta.durationSec, folder }, meta.url);
      patch(key, { progress: 100, done: true });
    } catch (e) {
      URL.revokeObjectURL(meta.url);
      patch(key, { error: errText(e, lang) });
    }
  };
  // Sequential so quota is re-checked against the updated usage after every file.
  const handle = async (files: FileList | null) => { if (files) for (const f of Array.from(files)) await uploadOne(f); };

  return (
    <div>
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
        className={cn("flex flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors", over ? "border-brand bg-brand-50/60 dark:bg-rose-950/30" : "border-line")}>
        <UploadCloud className="size-8 text-muted" aria-hidden />
        <p className="text-sm font-medium">{L("Drag files here or", "फ़ाइलें यहाँ खींचें या")}{" "}
          <Button variant="link" size="sm" className="h-auto" onClick={() => inputRef.current?.click()}>{L("browse your device", "डिवाइस से चुनें")}</Button>
        </p>
        <p className="text-xs text-muted">
          {L(`${plan.name} plan: up to ${plan.maxFileMb} MB per file`, `${plan.name} प्लान: प्रति फ़ाइल ${plan.maxFileMb} MB तक`)}
          {" · "}{plan.maxVideoMb ? L(`video up to ${plan.maxVideoMb} MB`, `वीडियो ${plan.maxVideoMb} MB तक`) : L("video: use YouTube embeds", "वीडियो: YouTube एम्बेड करें")}
          {folder ? L(` · into "${folder}"`, ` · "${folder}" में`) : ""}
        </p>
        <input ref={inputRef} type="file" multiple className="sr-only" tabIndex={-1} aria-label={L("Choose files to upload", "अपलोड के लिए फ़ाइलें चुनें")}
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv" onChange={(e) => { handle(e.target.files); e.target.value = ""; }} />
      </div>
      {items.length > 0 && (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {items.map((i) => (
            <li key={i.key} className="rounded-lg border border-line bg-surface px-3 py-2">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 truncate">{i.name} <span className="text-xs text-muted">· {bytes(i.size)}</span></span>
                {i.error ? <XCircle className="size-4 shrink-0 text-danger" aria-label={L("Failed", "विफल")} /> : i.done ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-label={L("Uploaded", "अपलोड हुआ")} /> : <span className="text-xs tabular-nums text-muted">{i.progress}%</span>}
              </div>
              {i.error ? <p role="alert" className="mt-1 text-xs text-danger">{i.error}</p> : <div className="mt-1.5"><Progress value={i.progress} tone={i.done ? "success" : "brand"} label={L(`Uploading ${i.name}`, `${i.name} अपलोड हो रही है`)} /></div>}
            </li>
          ))}
          <li><Button variant="ghost" size="sm" onClick={() => setItems([])}>{L("Clear list", "सूची साफ़ करें")}</Button></li>
        </ul>
      )}
    </div>
  );
}
