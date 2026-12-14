// Share URLs exactly as specified in PDF §15. Every link carries utm_source so analytics can attribute readers to a network.

export type Network = "whatsapp" | "facebook" | "x" | "linkedin" | "telegram";

export const withUtm = (url: string, source: string) => `${url}${url.includes("?") ? "&" : "?"}utm_source=${source}&utm_medium=social`;

export function shareUrl(network: Network, url: string, title: string) {
  const u = encodeURIComponent(withUtm(url, network));
  const t = encodeURIComponent(title);
  switch (network) {
    case "whatsapp": return `https://wa.me/?text=${t}%20${u}`;
    case "facebook": return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case "linkedin": return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    case "x": return `https://x.com/intent/post?url=${u}&text=${t}`;
    case "telegram": return `https://t.me/share/url?url=${u}&text=${t}`;
  }
}

// fg keeps share-button text at WCAG AA contrast on each network colour.
export const networks: { id: Network; label: string; bg: string; fg: string }[] = [
  { id: "whatsapp", label: "WhatsApp", bg: "#25D366", fg: "#0B141A" },
  { id: "facebook", label: "Facebook", bg: "#0866FF", fg: "#FFFFFF" },
  { id: "x", label: "X", bg: "#0F1419", fg: "#FFFFFF" },
  { id: "linkedin", label: "LinkedIn", bg: "#0A66C2", fg: "#FFFFFF" },
  { id: "telegram", label: "Telegram", bg: "#229ED9", fg: "#0B141A" },
];
