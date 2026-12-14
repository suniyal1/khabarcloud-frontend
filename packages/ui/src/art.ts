// Deterministic illustration generator used instead of stock photos (no licensed photos ship with the prototype).
// Each seed produces a distinct landscape/cityscape scene as an SVG string.

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rand(seed: number) {
  let s = seed || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}

const palettes: Record<string, [string, string, string, string]> = {
  khel: ["#14532d", "#22c55e", "#bbf7d0", "#fef9c3"], sports: ["#14532d", "#22c55e", "#bbf7d0", "#fef9c3"],
  shahar: ["#881337", "#fb7185", "#fde68a", "#fff7ed"], city: ["#881337", "#fb7185", "#fde68a", "#fff7ed"],
  vyapar: ["#78350f", "#f59e0b", "#fde68a", "#fffbeb"], business: ["#78350f", "#f59e0b", "#fde68a", "#fffbeb"],
  desh: ["#0f172a", "#334155", "#93c5fd", "#eff6ff"], india: ["#0f172a", "#334155", "#93c5fd", "#eff6ff"],
  pradesh: ["#134e4a", "#14b8a6", "#99f6e4", "#f0fdfa"], manoranjan: ["#4c1d95", "#a855f7", "#f0abfc", "#faf5ff"],
  culture: ["#4c1d95", "#a855f7", "#f0abfc", "#faf5ff"], tech: ["#1e3a8a", "#3b82f6", "#a5f3fc", "#eff6ff"],
  education: ["#1e3a8a", "#3b82f6", "#a5f3fc", "#eff6ff"], dharm: ["#7c2d12", "#f97316", "#fed7aa", "#fff7ed"],
};

export function newsArtSvg(seed: string, w = 1200, h = 675) {
  const key = Object.keys(palettes).find((k) => seed.startsWith(k));
  const r = rand(hash(seed));
  const [deep, mid, light, sky] = key ? palettes[key]! : (["#1e293b", "#e11d48", "#fda4af", "#f8fafc"] as const);
  const sunX = 0.15 + r() * 0.7, sunY = 0.18 + r() * 0.2;
  let shapes = "";
  // Distant hills
  for (let layer = 0; layer < 3; layer++) {
    const base = h * (0.55 + layer * 0.12);
    let d = `M0 ${h} L0 ${base}`;
    for (let x = 0; x <= w; x += w / 8) d += ` Q ${x + w / 16} ${base - (40 + r() * 90) / (layer + 1)} ${x + w / 8} ${base + (r() * 30 - 15)}`;
    d += ` L${w} ${h} Z`;
    shapes += `<path d="${d}" fill="${[light, mid, deep][layer]}" opacity="${[0.55, 0.75, 0.95][layer]}"/>`;
  }
  // City skyline or crowd blocks for urban seeds
  const blocks = 10 + Math.floor(r() * 8);
  for (let i = 0; i < blocks; i++) {
    const bw = w / blocks * (0.6 + r() * 0.5), bh = h * (0.12 + r() * 0.3), bx = (i / blocks) * w + r() * 8;
    shapes += `<rect x="${bx.toFixed(1)}" y="${(h * 0.86 - bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="2" fill="${deep}" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`;
    for (let wy = h * 0.86 - bh + 10; wy < h * 0.84; wy += 18) {
      if (r() > 0.55) shapes += `<rect x="${(bx + 6).toFixed(1)}" y="${wy.toFixed(1)}" width="${Math.max(4, bw - 12).toFixed(1)}" height="5" fill="${light}" opacity="0.5"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${light}"/></linearGradient>
<radialGradient id="g" cx="${sunX}" cy="${sunY}" r="0.35"><stop offset="0" stop-color="#fff7cc" stop-opacity="0.95"/><stop offset="1" stop-color="#fff7cc" stop-opacity="0"/></radialGradient></defs>
<rect width="${w}" height="${h}" fill="url(#s)"/><rect width="${w}" height="${h}" fill="url(#g)"/>
<circle cx="${(sunX * w).toFixed(0)}" cy="${(sunY * h).toFixed(0)}" r="${(h * 0.07).toFixed(0)}" fill="#fde68a"/>
${shapes}
<rect y="${h * 0.86}" width="${w}" height="${h * 0.14}" fill="${deep}"/>
</svg>`;
}

export const newsArtDataUri = (seed: string, w?: number, h?: number) => `data:image/svg+xml;utf8,${encodeURIComponent(newsArtSvg(seed, w, h))}`;
