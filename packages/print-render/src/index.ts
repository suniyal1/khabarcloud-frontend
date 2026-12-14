import type { PageDesign, PageObject } from "@khabarcloud/print-schema";

// One renderer for editor thumbnails, the flipbook and the (simulated) print output.
// Produces a self-contained SVG; text uses <foreignObject> so the browser shapes Devanagari conjuncts and multi-column flow.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function hashHue(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

function photo(o: { x: number; y: number; w: number; h: number; seed: string }) {
  const hue = hashHue(o.seed);
  return `<g><rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" fill="hsl(${hue} 35% 78%)"/>
<path d="M${o.x} ${o.y + o.h} L${o.x + o.w * 0.3} ${o.y + o.h * 0.55} L${o.x + o.w * 0.5} ${o.y + o.h * 0.75} L${o.x + o.w * 0.75} ${o.y + o.h * 0.45} L${o.x + o.w} ${o.y + o.h * 0.8} L${o.x + o.w} ${o.y + o.h} Z" fill="hsl(${hue} 40% 38%)"/>
<circle cx="${o.x + o.w * 0.78}" cy="${o.y + o.h * 0.25}" r="${Math.min(o.w, o.h) * 0.08}" fill="hsl(45 90% 75%)"/></g>`;
}

function html(o: { x: number; y: number; w: number; h: number }, inner: string, style = "") {
  return `<foreignObject x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:100%;height:100%;overflow:hidden;font-family:'Noto Serif Devanagari','Nirmala UI','Mangal',serif;${style}">${inner}</div></foreignObject>`;
}

function renderObject(o: PageObject): string {
  const rot = o.rotation ? ` transform="rotate(${o.rotation} ${o.x + o.w / 2} ${o.y + o.h / 2})"` : "";
  switch (o.type) {
    case "shape":
      if (o.shape === "ellipse") return `<ellipse${rot} cx="${o.x + o.w / 2}" cy="${o.y + o.h / 2}" rx="${o.w / 2}" ry="${o.h / 2}" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${o.strokeWidth}"/>`;
      if (o.shape === "line") return `<line${rot} x1="${o.x}" y1="${o.y}" x2="${o.x + o.w}" y2="${o.y + o.h}" stroke="${o.fill}" stroke-width="${Math.max(o.strokeWidth, 0.3)}"/>`;
      return `<rect${rot} x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" fill="${o.fill}" stroke="${o.stroke}" stroke-width="${o.strokeWidth}"/>`;
    case "text":
      return `<g${rot}>${html(o, esc(o.text).replace(/\n/g, "<br/>"), `font-size:${o.fontSize}px;font-weight:${o.fontWeight};color:${o.color};text-align:${o.align};line-height:${o.lineHeight};column-count:${o.columns};column-gap:3px;font-family:'${o.fontFamily}','Nirmala UI',serif`)}</g>`;
    case "image":
      return `<g${rot}>${photo({ ...o })}${o.caption ? html({ x: o.x, y: o.y + o.h - 5, w: o.w, h: 5 }, esc(o.caption), "font-size:2.4px;background:rgba(255,255,255,.85);padding:0 1px") : ""}</g>`;
    case "story": {
      const imgH = o.h * 0.42;
      const cols = o.w > 120 ? 3 : o.w > 70 ? 2 : 1;
      const head = Math.min(9, Math.max(4.2, o.w / 16));
      return `<g${rot}>${photo({ x: o.x, y: o.y, w: o.w, h: imgH, seed: o.seed })}${html({ x: o.x, y: o.y + imgH + 1.5, w: o.w, h: o.h - imgH - 1.5 },
        `<div style="font-weight:700;font-size:${head}px;line-height:1.2;margin-bottom:1.5px;color:#111">${esc(o.headline)}</div><div style="font-size:3px;line-height:1.4;column-count:${cols};column-gap:3px;color:#222;text-align:justify">${esc(o.excerpt)} ${esc(o.excerpt)}</div>`)}</g>`;
    }
    case "ad":
      return `<g${rot}><rect x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" fill="#FFF7ED" stroke="#F59E0B" stroke-width="0.5" stroke-dasharray="2 1"/>${html(o, `<div style="display:flex;height:100%;flex-direction:column;align-items:center;justify-content:center;font-family:sans-serif;color:#92400E;text-align:center"><div style="font-size:2.6px;font-weight:700;letter-spacing:.2px">${esc(o.label)}</div><div style="font-size:${Math.min(6, o.w / 10)}px;font-weight:700">${esc(o.name)}</div></div>`)}</g>`;
    case "qr": {
      let cells = "";
      const n = 21, s = o.w / n;
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const finder = (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
        const on = finder ? (r % 6 === 0 || c % 6 === 0 || (r > 1 && r < 5 && c > 1 && c < 5) || (r % 6 === 0 && c >= n - 7) || (c >= n - 7 && (r === 0 || r === 6 || c === n - 1 || c === n - 7 || (r > 1 && r < 5 && c > n - 6 && c < n - 2))) || (r >= n - 7 && (c === 0 || c === 6 || r === n - 1 || r === n - 7 || (r > n - 6 && r < n - 2 && c > 1 && c < 5)))) : hashHue(`${o.url}${r}-${c}`) % 2 === 0;
        if (on) cells += `<rect x="${(o.x + c * s).toFixed(2)}" y="${(o.y + r * s).toFixed(2)}" width="${s.toFixed(2)}" height="${s.toFixed(2)}"/>`;
      }
      return `<g${rot} fill="#111"><rect x="${o.x - 1}" y="${o.y - 1}" width="${o.w + 2}" height="${o.h + 2}" fill="#fff"/>${cells}</g>`;
    }
  }
}

export function renderPageSvg(page: PageDesign, opts: { showGrid?: boolean; watermark?: string } = {}) {
  const { widthMm: W, heightMm: H } = page;
  let grid = "";
  if (opts.showGrid) {
    const colW = (W - 2 * page.marginMm - (page.columns - 1) * page.gutterMm) / page.columns;
    for (let c = 0; c < page.columns; c++) grid += `<rect x="${page.marginMm + c * (colW + page.gutterMm)}" y="${page.marginMm}" width="${colW}" height="${H - 2 * page.marginMm}" fill="#38bdf8" opacity="0.06"/>`;
  }
  const wm = opts.watermark ? `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="${W / 12}" fill="#000" opacity="0.06" transform="rotate(-30 ${W / 2} ${H / 2})" font-family="sans-serif">${esc(opts.watermark)}</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 4}" height="${H * 4}"><rect width="${W}" height="${H}" fill="${page.background}"/>${grid}${page.objects.map(renderObject).join("")}${wm}</svg>`;
}

export const pageSvgDataUri = (page: PageDesign, opts?: { showGrid?: boolean; watermark?: string }) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderPageSvg(page, opts))}`;

/** Hotspots (fractions of the page) for every story block: the clickable article areas in the flipbook. */
export function hotspots(page: PageDesign) {
  return page.objects.filter((o) => o.type === "story").map((o) => ({
    articleId: o.type === "story" ? o.articleId : "", headline: o.type === "story" ? o.headline : "",
    x: o.x / page.widthMm, y: o.y / page.heightMm, w: o.w / page.widthMm, h: o.h / page.heightMm,
  }));
}
