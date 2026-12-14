import localFont from "next/font/local";

// Noto Sans/Serif Devanagari (SIL OFL) bundled locally: covers Devanagari and Latin, no font CDN needed.
export const sans = localFont({
  src: [{ path: "./fonts/NotoSansDevanagari-Regular.ttf", weight: "400" }, { path: "./fonts/NotoSansDevanagari-Bold.ttf", weight: "700" }],
  variable: "--font-noto-sans", display: "swap", fallback: ["Nirmala UI", "Mangal", "system-ui", "sans-serif"],
});
export const serif = localFont({
  src: [{ path: "./fonts/NotoSerifDevanagari-Bold.ttf", weight: "700" }],
  variable: "--font-noto-serif", display: "swap", fallback: ["Nirmala UI", "Georgia", "serif"],
});
