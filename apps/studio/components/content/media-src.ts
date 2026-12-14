import { art } from "@/lib/i18n";

// Uploaded files keep a real local preview only for this browser session (object URL / data URI held in memory).
// The persisted asset stores a seed such as "upload-<id>", which falls back to a generated illustration after reload.
// shortcut: previews live in memory only, so reloads show the fallback art; a real build would read the R2 URL.
const previews = new Map<string, string>();

export function setPreview(seed: string, url: string) {
  previews.set(seed, url);
}

export function hasPreview(seed: string) {
  return previews.has(seed);
}

/** Image URL for a media/article seed: the session preview if one exists, else the generated illustration. */
export function mediaSrc(seed: string, w = 640) {
  if (!seed) return art("placeholder", w);
  return previews.get(seed) ?? (seed.startsWith("data:") || seed.startsWith("blob:") ? seed : art(seed, w));
}
