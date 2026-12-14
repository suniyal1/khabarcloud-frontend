"use client";

import * as React from "react";
import Link from "next/link";
import { Check, FileText, Music, Video } from "lucide-react";
import type { MediaAsset } from "@khabarcloud/mock-data";
import { useQuery } from "@khabarcloud/api-client";
import { Button, Dialog, EmptyState, Input, cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { mediaSrc } from "./media-src";

/** Thumbnail for any media asset (image preview or a kind icon). */
export function MediaThumb({ asset, w = 320, className }: { asset: MediaAsset; w?: number; className?: string }) {
  if (asset.kind === "image") return <img src={mediaSrc(asset.seed, w)} alt={asset.alt || asset.name} width={w} height={Math.round((w * 9) / 16)} loading="lazy" className={cn("aspect-video w-full object-cover", className)} />;
  const Icon = asset.kind === "video" ? Video : asset.kind === "audio" ? Music : FileText;
  return <div className={cn("flex aspect-video w-full items-center justify-center bg-surface-2 text-muted", className)}><Icon className="size-8" aria-hidden /></div>;
}

/** Choose one or more assets from the tenant's media library. */
export function MediaPicker({ open, onOpenChange, tenantId, kind = "image", multiple, onPick, title }: {
  open: boolean; onOpenChange: (o: boolean) => void; tenantId: string; kind?: MediaAsset["kind"]; multiple?: boolean; onPick: (assets: MediaAsset[]) => void; title?: string;
}) {
  const L = useL();
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState<string[]>([]);
  const list = useQuery((db) => db.media.filter((m) => m.tenantId === tenantId && m.kind === kind && (!q || `${m.name} ${m.alt} ${m.folder}`.toLowerCase().includes(q.toLowerCase()))), [tenantId, kind, q]);
  React.useEffect(() => { if (open) setSel([]); }, [open]);
  const toggle = (id: string) => setSel((s) => (multiple ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : [id]));
  const done = () => { onPick(list.filter((m) => sel.includes(m.id))); onOpenChange(false); };
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="xl" title={title ?? L("Media library", "मीडिया लाइब्रेरी")}
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={done} disabled={!sel.length}>{multiple ? L(`Insert ${sel.length}`, `${sel.length} जोड़ें`) : L("Use selected", "चुना हुआ इस्तेमाल करें")}</Button></>}>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Search by name, alt text or folder", "नाम, ऑल्ट टेक्स्ट या फ़ोल्डर से खोजें")} aria-label={L("Search media", "मीडिया खोजें")} />
      {list.length === 0 ? (
        <div className="mt-4"><EmptyState title={L("No files found", "कोई फ़ाइल नहीं मिली")} description={L("Upload files in the media library first.", "पहले मीडिया लाइब्रेरी में फ़ाइलें अपलोड करें।")} action={<Link href="/media" className="text-sm font-medium text-brand underline">{L("Open media library", "मीडिया लाइब्रेरी खोलें")}</Link>} /></div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {list.map((m) => {
            const on = sel.includes(m.id);
            return (
              <li key={m.id}>
                <button type="button" onClick={() => toggle(m.id)} aria-pressed={on}
                  className={cn("relative block w-full overflow-hidden rounded-lg border-2 text-left", on ? "border-brand" : "border-line hover:border-muted")}>
                  <MediaThumb asset={m} w={320} />
                  <span className="block truncate px-2 py-1.5 text-xs">{m.name}</span>
                  {on && <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-brand text-white"><Check className="size-4" aria-hidden /></span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Dialog>
  );
}
