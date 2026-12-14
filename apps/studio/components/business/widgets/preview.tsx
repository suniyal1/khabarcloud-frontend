"use client";

import { CloudSun, Radio, Tv, Wind, Sparkles, Trophy, Building2 } from "lucide-react";
import type { WidgetConfig } from "@khabarcloud/mock-data";
import { Badge } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";

export const widgetIcons = { "live-tv": Tv, radio: Radio, weather: CloudSun, aqi: Wind, rashifal: Sparkles, cricket: Trophy, city: Building2 } as const;

export const signs = [
  ["Mesh", "मेष"], ["Vrishabh", "वृषभ"], ["Mithun", "मिथुन"], ["Kark", "कर्क"], ["Singh", "सिंह"], ["Kanya", "कन्या"],
  ["Tula", "तुला"], ["Vrishchik", "वृश्चिक"], ["Dhanu", "धनु"], ["Makar", "मकर"], ["Kumbh", "कुंभ"], ["Meen", "मीन"],
] as const;

export const matches = [
  { id: "ind-aus-3", title: "India vs Australia, 3rd ODI", venue: "Holkar Stadium, Indore", score: "IND 287/6 (46.2)", status: "live" },
  { id: "mp-up-ranji", title: "Madhya Pradesh vs Uttar Pradesh, Ranji Trophy", venue: "Ekana, Lucknow", score: "MP 312 & 41/1", status: "live" },
  { id: "mh-kar-smat", title: "Maharashtra vs Karnataka, SMAT final", venue: "MCA, Pune", score: "Starts 7:00 pm", status: "upcoming" },
  { id: "wpl-mi-dc", title: "WPL: Mumbai vs Delhi", venue: "Wankhede, Mumbai", score: "MI won by 6 wickets", status: "result" },
];

const weatherFor = (city: string) => { const n = [...city].reduce((s, c) => s + c.charCodeAt(0), 0); return { temp: 12 + (n % 14), cond: ["Clear", "Haze", "Fog", "Partly cloudy"][n % 4]! }; };

/** Small reader-side preview of a widget, as it would appear in a sidebar slot. */
export function WidgetPreview({ w }: { w: WidgetConfig }) {
  const L = useL();
  const s = w.settings;
  const body = (() => {
    switch (w.key) {
      case "live-tv": return <div className="flex aspect-video items-center justify-center rounded bg-navy-900 text-white"><span className="flex items-center gap-2 text-sm"><Badge tone="danger">{s.live === "0" ? L("OFF AIR", "प्रसारण बंद") : "● LIVE"}</Badge>{s.title}</span></div>;
      case "radio": return <p className="flex items-center gap-2 text-sm"><Radio className="size-4 text-brand" aria-hidden />{s.title} — {L("tap to listen", "सुनने के लिए टैप करें")}</p>;
      case "weather": { const x = weatherFor(s.city ?? ""); return <p className="text-sm"><span className="text-2xl font-bold">{x.temp}°C</span> {s.city} · {x.cond}</p>; }
      case "aqi": return <p className="text-sm"><span className="text-2xl font-bold">{s.lastAqi ?? "—"}</span> AQI · {s.city}<span className="block text-xs text-muted">{L("Source", "स्रोत")}: {w.provider}</span></p>;
      case "rashifal": return <p className="line-clamp-2 text-sm"><b>{L(signs[0][0], signs[0][1])}:</b> {s["sign-0"] || L("Not written yet today", "आज अभी लिखा नहीं गया")}</p>;
      case "cricket": { const m = matches.find((x) => x.id === s.matchId) ?? matches[0]!; return <p className="text-sm"><b>{m.title}</b><span className="block">{m.score}</span></p>; }
      case "city": return <ul className="text-sm">{(s.cities ?? "").split(",").filter(Boolean).map((c) => <li key={c}>{c.trim()} · {weatherFor(c.trim()).temp}°C</li>)}</ul>;
    }
  })();
  return (
    <div className="rounded-lg border border-line bg-bg p-3" aria-label={L(`${w.name} preview`, `${w.name} पूर्वावलोकन`)}>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{w.name}</p>
      {body}
    </div>
  );
}
