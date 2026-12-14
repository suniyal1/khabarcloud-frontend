import type { PageDesign, PageObject } from "@khabarcloud/print-schema";
import { renderPageSvg, hotspots } from "@khabarcloud/print-render";

// Thin layer over @khabarcloud/print-render so the canvas, thumbnails, exports and the flipbook all draw from the same
// page JSON. Adds two things the shared renderer doesn't do: hidden layers and locally uploaded images (data URLs).

const LOCAL_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const isLocalImage = (o: PageObject) => o.type === "image" && LOCAL_IMG.test(o.seed);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** SVG markup of one object in page coordinates (mm). */
export function objectMarkup(page: PageDesign, o: PageObject): string {
  if (o.type === "image" && isLocalImage(o)) {
    const rot = o.rotation ? ` transform="rotate(${o.rotation} ${o.x + o.w / 2} ${o.y + o.h / 2})"` : "";
    const cap = o.caption ? `<rect x="${o.x}" y="${o.y + o.h - 5}" width="${o.w}" height="5" fill="#fff" opacity=".85"/><text x="${o.x + 1}" y="${o.y + o.h - 1.4}" font-size="2.4" font-family="sans-serif">${esc(o.caption)}</text>` : "";
    return `<g${rot}><image href="${o.seed}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" preserveAspectRatio="xMidYMid slice"/>${cap}</g>`;
  }
  const svg = renderPageSvg({ ...page, background: "none", objects: [o] });
  // renderPageSvg wraps objects as <svg …><rect …/>{objects}</svg>; keep only the object markup.
  return svg.slice(svg.indexOf("/>", svg.indexOf("<rect")) + 2, -"</svg>".length);
}

export function renderPage(page: PageDesign, hidden: ReadonlySet<string> | string[] = []) {
  const hide = hidden instanceof Set ? hidden : new Set(hidden);
  const { widthMm: W, heightMm: H } = page;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 4}" height="${H * 4}"><rect width="${W}" height="${H}" fill="${esc(page.background)}"/>${page.objects.filter((o) => !hide.has(o.id)).map((o) => objectMarkup(page, o)).join("")}</svg>`;
}

export const pageUri = (page: PageDesign, hidden?: ReadonlySet<string> | string[]) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderPage(page, hidden))}`;

export const PAD = 1;
/** Stand-alone, unrotated SVG of one object for the Fabric canvas: viewBox = object box + PAD mm on each side. */
export function objectImage(page: PageDesign, o: PageObject) {
  const bw = o.w + 2 * PAD, bh = o.h + 2 * PAD;
  const k = Math.min(6, 2400 / Math.max(bw, bh));
  const pxW = Math.max(1, Math.round(bw * k)), pxH = Math.max(1, Math.round(bh * k));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.x - PAD} ${o.y - PAD} ${bw} ${bh}" width="${pxW}" height="${pxH}" preserveAspectRatio="none">${objectMarkup(page, { ...o, rotation: 0 } as PageObject)}</svg>`;
  return { uri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, pxW, pxH };
}

export { hotspots };
