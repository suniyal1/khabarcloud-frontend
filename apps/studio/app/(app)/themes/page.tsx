"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Download, Eye, Lock, Upload } from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import { planAtLeast } from "@khabarcloud/config";
import type { Theme } from "@khabarcloud/mock-data";
import { Badge, Button, Card, EmptyState, PageHeader, buttonVariants, toast } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL, downloadText } from "@/lib/i18n";
import { siteService, type ThemeX } from "@/lib/services/site";
import { exportManifest } from "@/components/editors/theme-schema";
import { ThemeSwatch } from "@/components/editors/theme-swatch";

export default function ThemesPage() {
  const L = useL();
  const db = useDb();
  const { tenant, can } = useCurrent();
  const [busy, setBusy] = React.useState<string | null>(null);
  if (!can("site.design")) return <NoAccess need="site.design" />;
  if (!tenant) return null;
  const pro = planAtLeast(tenant.plan, "pro");
  const list = db.themes.filter((t) => t.tenantId === null || t.tenantId === tenant.id);
  const current = db.themes.find((t) => t.id === tenant.themeId) as ThemeX | undefined;

  const apply = async (t: Theme) => {
    setBusy(t.id);
    try {
      await siteService.applyTheme(tenant.id, t.id);
      toast(L(`"${t.name}" applied`, `"${t.name}" लागू हुई`), { description: L("Your live site now uses this theme.", "आपकी लाइव साइट अब यही थीम इस्तेमाल करती है।") });
    } finally { setBusy(null); }
  };

  return (
    <>
      <PageHeader eyebrow={L("Design", "डिज़ाइन")} title={L("Themes", "थीम")}
        description={L("Themes are data, not code: colour and font tokens, section layouts and scoped CSS. Premium themes need the Pro plan.", "थीम डेटा हैं, कोड नहीं: रंग व फ़ॉन्ट टोकन, सेक्शन लेआउट और सीमित CSS। प्रीमियम थीम के लिए प्रो प्लान चाहिए।")}
        actions={<>
          <Link href="/themes/import" className={buttonVariants({ variant: "outline" })}><Upload />{L("Import theme", "थीम इम्पोर्ट")}</Link>
          {current && <Button variant="outline" onClick={() => { downloadText(`${current.name.replace(/\W+/g, "-").toLowerCase()}-theme.json`, JSON.stringify(exportManifest(db, tenant, current), null, 2), "application/json"); toast(L("theme.json downloaded", "theme.json डाउनलोड हुई")); }}><Download />{L("Export current", "वर्तमान एक्सपोर्ट")}</Button>}
        </>} />
      {!list.length ? <EmptyState title={L("No themes available", "कोई थीम उपलब्ध नहीं")} /> : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => {
            const locked = t.isPremium && !pro;
            const active = t.id === tenant.themeId;
            return (
              <li key={t.id}>
                <Card className="flex h-full flex-col overflow-hidden">
                  <ThemeSwatch theme={t} />
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold">{t.name}</h2>
                      <span className="text-xs text-muted">v{t.version}</span>
                      {active && <Badge tone="success"><Check className="size-3" aria-hidden />{L("Current", "वर्तमान")}</Badge>}
                      {t.isPremium && <Badge tone="warning">{L("Premium · Pro+", "प्रीमियम · प्रो+")}</Badge>}
                      {t.tenantId && <Badge tone="info">{L("Your theme", "आपकी थीम")}</Badge>}
                      {t.status === "draft" && <Badge>{L("Draft", "ड्राफ़्ट")}</Badge>}
                    </div>
                    <p className="flex-1 text-sm text-muted">{t.description}</p>
                    <p className="text-xs text-muted">{t.tokens.headingFont} / {t.tokens.bodyFont} · {L("radius", "रेडियस")} {t.tokens.radius}px</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Link href={`/themes/${t.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}><Eye />{L("Preview & settings", "प्रीव्यू व सेटिंग्स")}</Link>
                      {locked ? (
                        <Link href="/billing/plans" className={buttonVariants({ variant: "ghost", size: "sm" })}><Lock />{L("Upgrade to Pro", "प्रो में अपग्रेड")}</Link>
                      ) : (
                        <Button size="sm" disabled={active} loading={busy === t.id} onClick={() => apply(t)}>{active ? L("Applied", "लागू") : L("Apply", "लागू करें")}</Button>
                      )}
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
