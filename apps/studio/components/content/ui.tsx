"use client";

import { NOW, type ArticleKind, type ArticleStatus } from "@khabarcloud/mock-data";
import { Badge, type BadgeTone } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";

export const statusMeta: Record<ArticleStatus, { en: string; hi: string; tone: BadgeTone }> = {
  draft: { en: "Draft", hi: "ड्राफ़्ट", tone: "neutral" },
  review: { en: "In review", hi: "समीक्षा में", tone: "warning" },
  approved: { en: "Approved", hi: "स्वीकृत", tone: "info" },
  scheduled: { en: "Scheduled", hi: "निर्धारित", tone: "navy" },
  published: { en: "Published", hi: "प्रकाशित", tone: "success" },
  archived: { en: "Archived", hi: "संग्रहित", tone: "neutral" },
};

export const kindMeta: Record<ArticleKind, { en: string; hi: string }> = {
  story: { en: "Story", hi: "ख़बर" },
  video: { en: "Video", hi: "वीडियो" },
  gallery: { en: "Gallery", hi: "गैलरी" },
  live: { en: "Live", hi: "लाइव" },
};

export function StatusBadge({ status }: { status: ArticleStatus }) {
  const L = useL();
  const m = statusMeta[status];
  return <Badge tone={m.tone}>{L(m.en, m.hi)}</Badge>;
}

/** "5 min ago" relative to the demo clock (or the real clock for items created later). */
export function useRelTime() {
  const L = useL();
  return (iso: string) => {
    const diff = Math.max(Date.now(), NOW) - Date.parse(iso);
    const fut = diff < 0;
    const m = Math.round(Math.abs(diff) / 60_000);
    if (m < 1) return L("just now", "अभी");
    const [n, en, hi] = m < 60 ? [m, "min", "मिनट"] : m < 1440 ? [Math.round(m / 60), "h", "घंटे"] : [Math.round(m / 1440), "d", "दिन"];
    return fut ? L(`in ${n} ${en}`, `${n} ${hi} में`) : L(`${n} ${en} ago`, `${n} ${hi} पहले`);
  };
}

/** Value for <input type="datetime-local"> in IST from an ISO string, and back. */
export const toLocalInput = (iso: string | null) => (iso ? new Date(Date.parse(iso) + 5.5 * 3_600_000).toISOString().slice(0, 16) : "");
export const fromLocalInput = (v: string) => (v ? new Date(Date.parse(v + ":00.000Z") - 5.5 * 3_600_000).toISOString() : null);
