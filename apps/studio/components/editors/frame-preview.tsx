"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { cn } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";

export type Device = "desktop" | "tablet" | "mobile";
export const deviceWidth: Record<Device, number> = { desktop: 1280, tablet: 768, mobile: 375 };

/**
 * Renders children inside a same-origin iframe so media queries see the device width (real responsive preview).
 * Host stylesheets are copied in; no script ever runs inside the frame.
 */
export function FramePreview({ device, children, title, height = 720, className }: { device: Device; children: React.ReactNode; title: string; height?: number; className?: string }) {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const [mount, setMount] = React.useState<HTMLElement | null>(null);
  const [avail, setAvail] = React.useState(1200);
  const w = deviceWidth[device];

  React.useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    doc.open();
    doc.write("<!doctype html><html><head></head><body></body></html>");
    doc.close();
    document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((n) => doc.head.appendChild(n.cloneNode(true)));
    doc.documentElement.className = document.documentElement.className.replace(/\bdark\b/, "");
    doc.body.className = "bg-bg text-fg antialiased";
    setMount(doc.body);
  }, []);

  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setAvail(e!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = Math.min(1, avail / w);
  return (
    <div ref={box} className={cn("w-full overflow-hidden", className)} style={{ height: height * scale }}>
      <iframe ref={frame} title={title} className="origin-top-left rounded-lg border border-line bg-white shadow-sm" style={{ width: w, height, transform: `scale(${scale})`, marginLeft: scale === 1 ? Math.max(0, (avail - w) / 2) : 0 }} />
      {mount && createPortal(children, mount)}
    </div>
  );
}

export function DeviceToggle({ value, onChange }: { value: Device; onChange: (d: Device) => void }) {
  const L = useL();
  const items: [Device, React.ReactNode, string][] = [["desktop", <Monitor key="d" />, L("Desktop", "डेस्कटॉप")], ["tablet", <Tablet key="t" />, L("Tablet", "टैबलेट")], ["mobile", <Smartphone key="m" />, L("Mobile", "मोबाइल")]];
  return (
    <div role="radiogroup" aria-label={L("Preview device", "प्रीव्यू डिवाइस")} className="inline-flex rounded-lg border border-line bg-surface p-0.5">
      {items.map(([d, icon, label]) => (
        <button key={d} type="button" role="radio" aria-checked={value === d} onClick={() => onChange(d)} aria-label={label} title={label}
          className={cn("inline-flex h-9 min-w-11 items-center justify-center gap-1.5 rounded-md px-2.5 text-sm [&_svg]:size-4", value === d ? "bg-brand text-white" : "text-muted hover:text-fg")}>
          {icon}<span className="hidden md:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
