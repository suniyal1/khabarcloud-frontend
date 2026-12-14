"use client";

import { Badge, Card, CardBody, PageHeader, Switch, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { ReadOnlyNote, useAdmin } from "@/components/business/admin/shell";
import { adminService } from "@/lib/services/admin";
import { useL } from "@/lib/i18n";

export default function ThemeCatalog() {
  const { db, isSuper, actor } = useAdmin();
  const L = useL();
  const themes = db.themes.filter((t) => t.tenantId === null);
  const uploads = db.themes.filter((t) => t.tenantId !== null);
  const update = async (id: string, patch: { status?: "published" | "draft"; isPremium?: boolean }, msg: string) => { await adminService.updateTheme(actor, id, patch); toast(msg); };
  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Theme catalog", "थीम कैटलॉग")} description={L("Platform themes offered to every tenant. Unpublished themes disappear from the studio theme picker; sites already using them keep working.", "सभी टेनेंट को दी जाने वाली थीम। अप्रकाशित थीम स्टूडियो में नहीं दिखेगी; पहले से उपयोग करने वाली साइटें चलती रहेंगी।")} />
      {!isSuper && <div className="mb-4"><ReadOnlyNote /></div>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {themes.map((t) => (
          <Card key={t.id} className="overflow-hidden">
            <div className="h-28 p-3" style={{ background: t.tokens.background }} aria-hidden>
              <div className="h-4 rounded-sm" style={{ background: t.tokens.primary }} />
              <div className="mt-2 h-10 rounded-sm" style={{ background: `hsl(${t.previewHue} 40% 80%)` }} />
              <div className="mt-2 flex gap-1"><span className="h-2 w-1/2 rounded" style={{ background: t.tokens.text }} /><span className="h-2 w-1/4 rounded" style={{ background: t.tokens.accent }} /></div>
            </div>
            <CardBody className="space-y-3">
              <div className="flex items-start justify-between gap-2"><p className="font-semibold">{t.name}</p><StatusBadge status={t.status} /></div>
              <p className="text-xs text-muted">v{t.version} · {t.layoutStyle} · {db.tenants.filter((x) => x.themeId === t.id).length} {L("sites", "साइटें")}</p>
              <p className="text-sm text-muted">{t.description}</p>
              <label className="flex min-h-10 items-center justify-between text-sm">{L("Published", "प्रकाशित")}
                <Switch checked={t.status === "published"} disabled={!isSuper} label={L(`Publish ${t.name}`, `${t.name} प्रकाशित`)} onCheckedChange={(v) => void update(t.id, { status: v ? "published" : "draft" }, v ? L("Theme published", "थीम प्रकाशित") : L("Theme unpublished", "थीम अप्रकाशित"))} />
              </label>
              <label className="flex min-h-10 items-center justify-between text-sm">{L("Premium (Pro+)", "प्रीमियम (प्रो+)")}
                <Switch checked={t.isPremium} disabled={!isSuper} label={L(`Premium ${t.name}`, `${t.name} प्रीमियम`)} onCheckedChange={(v) => void update(t.id, { isPremium: v }, L("Theme tier updated", "थीम श्रेणी अपडेट"))} />
              </label>
            </CardBody>
          </Card>
        ))}
      </div>
      <h2 className="mb-3 mt-8 text-lg font-semibold">{L("Tenant-uploaded themes", "टेनेंट द्वारा अपलोड थीम")}</h2>
      <Card><CardBody>
        {uploads.length === 0 ? <p className="text-sm text-muted">{L("None", "कोई नहीं")}</p> : (
          <ul className="divide-y divide-line">{uploads.map((t) => <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span><span className="font-medium">{t.name}</span> <span className="text-muted">v{t.version} · {db.tenants.find((x) => x.id === t.tenantId)?.name}</span></span><span className="flex gap-2"><Badge>{L("private to tenant", "टेनेंट तक सीमित")}</Badge><StatusBadge status={t.status} /></span></li>)}</ul>
        )}
      </CardBody></Card>
    </>
  );
}
