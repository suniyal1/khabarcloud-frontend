// Font families offered by themes and the e-paper editor. The Noto faces are bundled by next/font under hashed
// family names, so we resolve the real CSS family from the variables on <html> (works in iframes and on canvas).

export const fontChoices = [
  { value: "Noto Sans Devanagari", label: "Noto Sans Devanagari", cssVar: "--font-noto-sans" },
  { value: "Noto Serif Devanagari", label: "Noto Serif Devanagari", cssVar: "--font-noto-serif" },
  { value: "Georgia", label: "Georgia (Latin serif)", cssVar: null },
  { value: "system-ui", label: "System UI", cssVar: null },
] as const;

const cache = new Map<string, string>();

export function cssFamily(name: string) {
  const hit = cache.get(name);
  if (hit) return hit;
  const choice = fontChoices.find((f) => f.value === name);
  let resolved = "";
  if (choice?.cssVar && typeof window !== "undefined") resolved = getComputedStyle(document.documentElement).getPropertyValue(choice.cssVar).trim();
  const fam = `${resolved ? `${resolved}, ` : ""}"${name}", "Nirmala UI", "Mangal", ${name.includes("Serif") || name === "Georgia" ? "serif" : "sans-serif"}`;
  if (typeof window !== "undefined") cache.set(name, fam);
  return fam;
}
