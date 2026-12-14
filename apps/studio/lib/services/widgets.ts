import { request } from "@khabarcloud/api-client";
import type { Db, WidgetConfig } from "@khabarcloud/mock-data";

const find = (db: Db, tenantId: string, key: string) => {
  const w = db.widgets.find((x) => x.tenantId === tenantId && x.key === key);
  if (!w) throw new Error("Widget not found");
  return w;
};

export const widgetService = {
  update: (tenantId: string, key: WidgetConfig["key"], patch: Partial<Pick<WidgetConfig, "enabled" | "placements" | "schedule">>) =>
    request("widgets.update", (db) => { Object.assign(find(db, tenantId, key), patch); }),
  saveSettings: (tenantId: string, key: WidgetConfig["key"], settings: Record<string, string>) =>
    request("widgets.saveSettings", (db) => { const w = find(db, tenantId, key); w.settings = { ...w.settings, ...settings }; }),
};

/** Mock AQI provider: one call per city per hour in the real system; here it fails sometimes so the "last good value" path is visible. */
export async function fetchMockAqi(city: string, attempt: number): Promise<{ aqi: number; pm25: number; station: string }> {
  await new Promise((r) => setTimeout(r, 500));
  if (attempt % 3 === 2) throw new Error("Provider timed out (simulated)");
  const base = [...city].reduce((s, c) => s + c.charCodeAt(0), 0) % 120;
  const aqi = 90 + base + (attempt * 7) % 30;
  return { aqi, pm25: Math.round(aqi * 0.55), station: `${city} — Collectorate (CPCB)` };
}
