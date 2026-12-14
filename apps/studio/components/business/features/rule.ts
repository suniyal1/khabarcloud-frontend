import type { FeatureSetting } from "@khabarcloud/mock-data";

export type Rule = Pick<FeatureSetting, "enabled" | "placements" | "audience" | "schedule" | "editRoles">;
export type HistoryEntry = FeatureSetting["history"][number] & { snapshot?: Rule };
export type FeatureWithDraft = Omit<FeatureSetting, "history"> & { draft?: Rule; history: HistoryEntry[] };

export interface Reader { city: string; device: "mobile" | "desktop" | "tablet"; language: string; subscriber: boolean; date: string; time: string }

export const ruleOf = (f: Rule): Rule => structuredClone({ enabled: f.enabled, placements: f.placements, audience: f.audience, schedule: f.schedule, editRoles: f.editRoles });

/** The rule as JSON, shaped like PDF §12. */
export function ruleJson(key: string, r: Rule) {
  const all: Record<string, unknown>[] = [];
  if (r.audience.cities.length) all.push({ city: r.audience.cities });
  if (r.audience.devices.length && r.audience.devices.length < 3) all.push({ device: r.audience.devices });
  if (r.audience.languages.length) all.push({ language: r.audience.languages });
  if (r.audience.subscribers !== "all") all.push({ subscriber: r.audience.subscribers === "subscribers" });
  return JSON.stringify({ feature: key, enabled: r.enabled, placements: r.placements, audience: { all }, schedule: { daily: r.schedule.daily, tz: r.schedule.tz, from: r.schedule.from, to: r.schedule.to }, editRoles: r.editRoles }, null, 2);
}

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return (h ?? 0) * 60 + (m ?? 0); };

/** Evaluate a visibility rule for one simulated reader. Every check returns a reason so the preview can explain itself. */
export function evaluate(r: Rule, reader: Reader) {
  const reasons: { ok: boolean; en: string; hi: string }[] = [];
  const add = (ok: boolean, en: string, hi: string) => reasons.push({ ok, en, hi });
  add(r.enabled, r.enabled ? "Feature is switched on" : "Feature is switched off", r.enabled ? "फ़ीचर चालू है" : "फ़ीचर बंद है");
  const city = reader.city.trim().toLowerCase();
  const cities = r.audience.cities.map((c) => c.toLowerCase());
  add(!cities.length || cities.includes(city), cities.length ? `City "${city}" ${cities.includes(city) ? "is" : "is not"} in ${cities.join(", ")}` : "All cities", cities.length ? `शहर "${city}" ${cities.includes(city) ? "सूची में है" : "सूची में नहीं है"}` : "सभी शहर");
  const devOk = !r.audience.devices.length || r.audience.devices.includes(reader.device);
  add(devOk, devOk ? `Device ${reader.device} allowed` : `Device ${reader.device} not targeted`, devOk ? `डिवाइस ${reader.device} की अनुमति` : `डिवाइस ${reader.device} लक्षित नहीं`);
  const langOk = !r.audience.languages.length || r.audience.languages.includes(reader.language);
  add(langOk, langOk ? `Language ${reader.language} allowed` : `Language ${reader.language} not targeted`, langOk ? `भाषा ${reader.language} की अनुमति` : `भाषा ${reader.language} लक्षित नहीं`);
  const subOk = r.audience.subscribers === "all" || (r.audience.subscribers === "subscribers") === reader.subscriber;
  add(subOk, subOk ? "Subscriber rule satisfied" : `Only for ${r.audience.subscribers}`, subOk ? "सब्सक्राइबर नियम पूरा" : `केवल ${r.audience.subscribers === "subscribers" ? "सब्सक्राइबर" : "ग़ैर-सब्सक्राइबर"} के लिए`);
  if (r.schedule.from || r.schedule.to) {
    const ok = (!r.schedule.from || reader.date >= r.schedule.from) && (!r.schedule.to || reader.date <= r.schedule.to);
    add(ok, ok ? "Inside the date range" : "Outside the date range", ok ? "तारीख़ सीमा के भीतर" : "तारीख़ सीमा के बाहर");
  }
  if (r.schedule.daily) {
    const [a = "00:00", b = "23:59"] = r.schedule.daily.split("-");
    const t = toMin(reader.time), s = toMin(a), e = toMin(b);
    const ok = s <= e ? t >= s && t <= e : t >= s || t <= e; // windows may cross midnight
    add(ok, `${reader.time} ${ok ? "is inside" : "is outside"} ${r.schedule.daily} (${r.schedule.tz})`, `${reader.time} समय ${r.schedule.daily} ${ok ? "के भीतर" : "के बाहर"}`);
  }
  return { visible: reasons.every((x) => x.ok), reasons };
}
