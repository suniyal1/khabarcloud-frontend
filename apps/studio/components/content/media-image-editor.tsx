"use client";

import * as React from "react";
import { Lock, Unlock } from "lucide-react";
import type { MediaAsset } from "@khabarcloud/mock-data";
import { Button, Dialog, Field, Input, SimulatedNote, cn, toast } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { useCurrent } from "@/lib/session";
import { errText, saveImageCopy } from "@/lib/services/media";
import { mediaSrc } from "./media-src";

// Crop box in fractions (0..1) of the displayed image.
type Box = { x: number; y: number; w: number; h: number };
const presets = [{ id: "free", label: "Free", r: null }, { id: "16:9", label: "16:9", r: 16 / 9 }, { id: "4:3", label: "4:3", r: 4 / 3 }, { id: "1:1", label: "1:1", r: 1 }, { id: "9:16", label: "9:16", r: 9 / 16 }] as const;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Fit a box to an aspect ratio (r = width/height in pixels) inside the image, keeping its centre. */
function fitAspect(b: Box, r: number, imgRatio: number): Box {
  // In fraction space: (w * imgW) / (h * imgH) = r  =>  h = w * imgRatio / r
  let w = b.w, h = (w * imgRatio) / r;
  if (h > 1) { h = 1; w = (h * r) / imgRatio; }
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  return { w, h, x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h) };
}

export function MediaImageEditor({ asset, open, onOpenChange }: { asset: MediaAsset; open: boolean; onOpenChange: (o: boolean) => void }) {
  const L = useL();
  const { user } = useCurrent();
  const imgRef = React.useRef<HTMLImageElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const [box, setBox] = React.useState<Box>({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [preset, setPreset] = React.useState<(typeof presets)[number]["id"]>("free");
  const [natural, setNatural] = React.useState<{ w: number; h: number } | null>(null);
  const [outW, setOutW] = React.useState(0);
  const [outH, setOutH] = React.useState(0);
  const [lock, setLock] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const drag = React.useRef<{ mode: "move" | "resize"; sx: number; sy: number; start: Box } | null>(null);

  // Real pixel size of the original (fixtures record 2560×1440 even though the preview is smaller).
  const srcW = asset.width ?? natural?.w ?? 1;
  const srcH = asset.height ?? natural?.h ?? 1;
  const ratio = presets.find((p) => p.id === preset)!.r;
  const cropPxW = Math.max(1, Math.round(box.w * srcW));
  const cropPxH = Math.max(1, Math.round(box.h * srcH));

  React.useEffect(() => { if (open) { setBox({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 }); setPreset("free"); } }, [open, asset.id]);
  // Output size follows the crop until the user types a size.
  React.useEffect(() => { setOutW(cropPxW); setOutH(cropPxH); }, [cropPxW, cropPxH]);

  // Draw the canvas preview of crop + resize.
  React.useEffect(() => {
    const img = imgRef.current, c = canvasRef.current;
    if (!img || !c || !natural || !outW || !outH) return;
    c.width = outW; c.height = outH;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, box.x * natural.w, box.y * natural.h, box.w * natural.w, box.h * natural.h, 0, 0, outW, outH);
  }, [box, outW, outH, natural]);

  const choosePreset = (id: (typeof presets)[number]["id"]) => {
    setPreset(id);
    const r = presets.find((p) => p.id === id)!.r;
    if (r) setBox((b) => fitAspect(b, r, srcW / srcH));
  };

  const onPointerDown = (mode: "move" | "resize") => (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { mode, sx: e.clientX, sy: e.clientY, start: box };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current, f = frameRef.current;
    if (!d || !f) return;
    const r = f.getBoundingClientRect();
    const dx = (e.clientX - d.sx) / r.width, dy = (e.clientY - d.sy) / r.height;
    const s = d.start;
    if (d.mode === "move") setBox({ ...s, x: clamp(s.x + dx, 0, 1 - s.w), y: clamp(s.y + dy, 0, 1 - s.h) });
    else {
      const w = clamp(s.w + dx, 0.05, 1 - s.x);
      let h = clamp(s.h + dy, 0.05, 1 - s.y);
      if (ratio) { h = (w * (srcW / srcH)) / ratio; if (s.y + h > 1) return; }
      setBox({ ...s, w, h });
    }
  };
  const onPointerUp = () => { drag.current = null; };

  // Arrows move the box; Shift+arrows resize it (1% steps).
  const onKey = (e: React.KeyboardEvent) => {
    const step = 0.01;
    const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = map[e.key];
    if (!m) return;
    e.preventDefault();
    setBox((b) => {
      if (!e.shiftKey) return { ...b, x: clamp(b.x + m[0], 0, 1 - b.w), y: clamp(b.y + m[1], 0, 1 - b.h) };
      const w = clamp(b.w + m[0], 0.05, 1 - b.x);
      const h = ratio ? (w * (srcW / srcH)) / ratio : clamp(b.h + m[1], 0.05, 1 - b.y);
      return b.y + h > 1 ? b : { ...b, w, h };
    });
  };

  const setWidth = (v: number) => { setOutW(v); if (lock && v) setOutH(Math.round((v * cropPxH) / cropPxW)); };
  const setHeight = (v: number) => { setOutH(v); if (lock && v) setOutW(Math.round((v * cropPxW) / cropPxH)); };
  const sizeOk = outW >= 16 && outH >= 16 && outW <= 4096 && outH <= 4096;

  const save = async () => {
    const c = canvasRef.current;
    if (!c || !sizeOk) return;
    let url: string;
    try { url = c.toDataURL("image/jpeg", 0.88); } catch {
      toast(L("This image cannot be edited in the browser", "इस चित्र को ब्राउज़र में संपादित नहीं किया जा सकता"), { tone: "error" });
      return;
    }
    setSaving(true);
    try {
      await saveImageCopy(asset.id, user?.name ?? "Studio", url, outW, outH);
      toast(L("Edited copy saved to the library", "संपादित कॉपी लाइब्रेरी में सहेजी गई"), { description: `${outW}×${outH}` });
      onOpenChange(false);
    } catch (err) {
      toast(L("Could not save copy", "कॉपी सहेजी नहीं जा सकी"), { tone: "error", description: errText(err, L("en", "hi") as "en" | "hi") });
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="xl" title={L("Crop & resize", "क्रॉप व आकार बदलें")} description={asset.name}
      footer={<>
        <Button variant="outline" onClick={() => onOpenChange(false)}>{L("Cancel", "रद्द करें")}</Button>
        <Button onClick={save} loading={saving} disabled={!sizeOk || !natural}>{L("Save as copy", "कॉपी के रूप में सहेजें")}</Button>
      </>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
        <div>
          <div role="radiogroup" aria-label={L("Aspect ratio", "अनुपात")} className="mb-3 flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={preset === p.id} onClick={() => choosePreset(p.id)}
                className={cn("min-h-9 rounded-md border px-3 text-sm", preset === p.id ? "border-brand bg-brand-50 text-brand-600 dark:bg-rose-950 dark:text-rose-300" : "border-line hover:bg-surface-2")}>
                {p.id === "free" ? L("Free", "मुक्त") : p.label}
              </button>
            ))}
          </div>
          <div ref={frameRef} className="relative touch-none select-none overflow-hidden rounded-lg bg-surface-2" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
            <img ref={imgRef} src={mediaSrc(asset.seed, 1280)} alt={asset.alt || asset.name} className="block w-full" draggable={false}
              onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
            <div role="slider" tabIndex={0} aria-label={L("Crop area. Arrow keys move, Shift + arrow keys resize.", "क्रॉप क्षेत्र। तीर कुंजियाँ खिसकाएँ, Shift + तीर आकार बदलें।")}
              aria-valuetext={`${cropPxW}×${cropPxH}`} onKeyDown={onKey} onPointerDown={onPointerDown("move")}
              className="absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgb(15_23_42/0.55)] outline-offset-2"
              style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }}>
              <span className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3" aria-hidden>
                {Array.from({ length: 9 }, (_, i) => <span key={i} className="border border-white/30" />)}
              </span>
              <span onPointerDown={onPointerDown("resize")} aria-hidden className="absolute -bottom-2 -right-2 size-5 cursor-se-resize rounded-sm border-2 border-white bg-brand" />
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">{L(`Crop: ${cropPxW} × ${cropPxH} px of ${srcW} × ${srcH} px`, `क्रॉप: ${srcW} × ${srcH} px में से ${cropPxW} × ${cropPxH} px`)}</p>
        </div>
        <div className="space-y-4">
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold">{L("Resize output", "आउटपुट आकार")}</legend>
            <div className="flex items-end gap-2">
              <Field label={L("Width (px)", "चौड़ाई (px)")} htmlFor="kc-out-w" className="flex-1"><Input id="kc-out-w" type="number" min={16} max={4096} value={outW || ""} onChange={(e) => setWidth(Number(e.target.value))} /></Field>
              <Button variant="outline" size="icon" type="button" onClick={() => setLock((v) => !v)} aria-pressed={lock} aria-label={lock ? L("Unlock aspect ratio", "अनुपात अनलॉक करें") : L("Lock aspect ratio", "अनुपात लॉक करें")}>{lock ? <Lock /> : <Unlock />}</Button>
              <Field label={L("Height (px)", "ऊँचाई (px)")} htmlFor="kc-out-h" className="flex-1"><Input id="kc-out-h" type="number" min={16} max={4096} value={outH || ""} onChange={(e) => setHeight(Number(e.target.value))} /></Field>
            </div>
            {!sizeOk && <p role="alert" className="text-xs text-danger">{L("Size must be between 16 and 4096 px.", "आकार 16 से 4096 px के बीच होना चाहिए।")}</p>}
            <div className="flex flex-wrap gap-1.5">
              {[1920, 1280, 640].map((w) => <Button key={w} variant="outline" size="sm" type="button" onClick={() => { setOutW(w); setOutH(Math.round((w * cropPxH) / cropPxW)); }}>{w}px</Button>)}
            </div>
          </fieldset>
          <div>
            <p className="mb-1.5 text-sm font-semibold">{L("Preview", "पूर्वावलोकन")}</p>
            <canvas ref={canvasRef} className="max-h-48 w-full rounded-md border border-line bg-surface-2 object-contain" aria-label={L(`Edited image preview, ${outW} by ${outH} pixels`, `संपादित चित्र पूर्वावलोकन, ${outW} × ${outH} पिक्सेल`)} role="img" />
          </div>
          <SimulatedNote>{L("Edited in your browser with canvas; the original is kept.", "कैनवास से ब्राउज़र में संपादित; मूल फ़ाइल सुरक्षित रहती है।")}</SimulatedNote>
        </div>
      </div>
    </Dialog>
  );
}
