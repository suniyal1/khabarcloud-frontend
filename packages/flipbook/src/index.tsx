/// <reference path="./page-flip.d.ts" />
"use client";

import * as React from "react";

// 2.5D page-flip reader built on StPageFlip (PDF §10). Pages are images; story hotspots are buttons laid over them.

export interface FlipPage {
  src: string;
  label: string;
  hotspots?: { id: string; label: string; x: number; y: number; w: number; h: number }[];
}

export interface FlipbookHandle {
  next(): void;
  prev(): void;
  go(index: number): void;
}

export interface FlipbookProps {
  pages: FlipPage[];
  /** Page aspect ratio (width / height). */
  ratio: number;
  /** Magazine mode: hard cover pages. */
  hardCover?: boolean;
  sound?: boolean;
  zoom?: number;
  onFlip?: (index: number) => void;
  onHotspot?: (hotspotId: string) => void;
  className?: string;
}

// Short synthetic paper rustle made with Web Audio — no sound file to download (PDF §10: "or Web Audio").
function playPaperSound(ctx: AudioContext) {
  const dur = 0.28;
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2) * (0.6 + 0.4 * Math.sin(t * 40));
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 2400;
  filter.Q.value = 0.7;
  const gain = ctx.createGain();
  gain.gain.value = 0.35;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
}

export const Flipbook = React.forwardRef<FlipbookHandle, FlipbookProps>(function Flipbook({ pages, ratio, hardCover, sound, zoom = 1, onFlip, onHotspot, className }, ref) {
  const host = React.useRef<HTMLDivElement>(null);
  const flip = React.useRef<import("page-flip").PageFlip | null>(null);
  const audio = React.useRef<AudioContext | null>(null);
  const soundRef = React.useRef(sound);
  const onFlipRef = React.useRef(onFlip);
  const onHotspotRef = React.useRef(onHotspot);
  soundRef.current = sound;
  onFlipRef.current = onFlip;
  onHotspotRef.current = onHotspot;

  React.useImperativeHandle(ref, () => ({
    next: () => flip.current?.flipNext(),
    prev: () => flip.current?.flipPrev(),
    go: (i: number) => flip.current?.flip(i),
  }));

  const key = pages.map((p) => p.src.length + p.label).join("|") + String(hardCover);

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    let cancelled = false;
    // React never renders children into `el`; StPageFlip owns that DOM.
    const nodes = pages.map((p, i) => {
      const page = document.createElement("div");
      page.className = "kc-flip-page";
      if (hardCover && (i === 0 || i === pages.length - 1)) page.dataset.density = "hard";
      page.style.background = "#fff";
      const img = document.createElement("img");
      img.src = p.src;
      img.alt = p.label;
      img.draggable = false;
      img.loading = i < 4 ? "eager" : "lazy";
      img.style.cssText = "width:100%;height:100%;object-fit:contain;display:block;user-select:none";
      page.appendChild(img);
      p.hotspots?.forEach((h) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "kc-hotspot";
        b.setAttribute("aria-label", h.label);
        b.title = h.label;
        b.dataset.hotspot = h.id;
        b.style.cssText = `position:absolute;left:${h.x * 100}%;top:${h.y * 100}%;width:${h.w * 100}%;height:${h.h * 100}%;`;
        page.appendChild(b);
      });
      page.style.position = "relative";
      return page;
    });
    const inner = document.createElement("div");
    el.appendChild(inner);
    nodes.forEach((n) => inner.appendChild(n));

    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLElement>("[data-hotspot]");
      if (target?.dataset.hotspot) {
        e.stopPropagation();
        onHotspotRef.current?.(target.dataset.hotspot);
      }
    };
    el.addEventListener("click", onClick, true);

    import("page-flip").then(({ PageFlip }) => {
      if (cancelled) return;
      const w = 550, h = Math.round(w / ratio);
      const pf = new PageFlip(inner, {
        width: w, height: h, size: "stretch", minWidth: 240, maxWidth: 1400, minHeight: Math.round(240 / ratio), maxHeight: 2000,
        showCover: !!hardCover, mobileScrollSupport: true, maxShadowOpacity: 0.45, usePortrait: true, autoSize: true, drawShadow: true, flippingTime: 700,
        disableFlipByClick: false, clickEventForward: true, showPageCorners: true,
      });
      pf.loadFromHTML(nodes);
      pf.on("flip", (e) => {
        if (soundRef.current) {
          audio.current ??= new AudioContext();
          playPaperSound(audio.current);
        }
        onFlipRef.current?.(Number(e.data));
      });
      flip.current = pf;
    });

    return () => {
      cancelled = true;
      el.removeEventListener("click", onClick, true);
      try { flip.current?.destroy(); } catch { /* already detached */ }
      flip.current = null;
      el.innerHTML = "";
    };
    // Rebuild only when the set of pages changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ratio]);

  return (
    <div className={className} style={{ transform: `scale(${zoom})`, transformOrigin: "top center", transition: "transform .2s" }}>
      <style>{`.kc-hotspot{background:transparent;border:2px solid transparent;border-radius:4px;cursor:pointer}.kc-hotspot:hover,.kc-hotspot:focus-visible{border-color:#E11D48;background:rgba(225,29,72,.08);outline:none}.kc-flip-page{box-shadow:inset 0 0 0 1px rgba(0,0,0,.06)}`}</style>
      <div ref={host} />
    </div>
  );
});

/** Persisted sound toggle: muted by default on first visit (PDF §10). */
export function usePaperSound(): [boolean, (v: boolean) => void] {
  const [on, setOn] = React.useState(false);
  React.useEffect(() => { setOn(window.localStorage.getItem("kc-flip-sound") === "on"); }, []);
  const set = React.useCallback((v: boolean) => { setOn(v); window.localStorage.setItem("kc-flip-sound", v ? "on" : "off"); }, []);
  return [on, set];
}
