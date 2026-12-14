"use client";

import Link from "next/link";
import { Lock, ChevronRight } from "lucide-react";
import { planAtLeast, planByCode } from "@khabarcloud/config";
import { Badge, Card, CardHeader, PageHeader, SimulatedNote, Switch, toast } from "@khabarcloud/ui";
import { Guard, StatusBadge } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { editableBy } from "@/lib/services/settings";
import { useL } from "@/lib/i18n";
import { featureService } from "@/lib/services/features";

const groups: { en: string; hi: string; keys: string[] }[] = [
  { en: "Reader engagement", hi: "पाठक जुड़ाव", keys: ["comments", "polls", "newsletter", "web-push", "live-blog", "auto-post"] },
  { en: "Live media & widgets", hi: "लाइव मीडिया व विजेट", keys: ["live-tv", "radio", "weather", "aqi", "rashifal", "cricket"] },
  { en: "Revenue", hi: "आय", keys: ["adsense", "paywall"] },
  { en: "Tools & tracking", hi: "टूल व ट्रैकिंग", keys: ["analytics", "ai-assistant"] },
];

export default function FeaturesPage() {
  return <Guard perm="features.manage"><Catalog /></Guard>;
}

function Catalog() {
  const L = useL();
  const { db, tenant, user, role, can } = useCurrent();
  if (!tenant || !user) return null;
  const list = db.features.filter((f) => f.tenantId === tenant.id);
  const known = new Set(groups.flatMap((g) => g.keys));
  const all = [...groups, { en: "Other", hi: "अन्य", keys: list.filter((f) => !known.has(f.key)).map((f) => f.key) }].filter((g) => g.keys.length);
  return (
    <>
      <PageHeader title={L("Features & visibility", "फ़ीचर व दृश्यता")} description={L("Turn features on or off, choose where they appear, who sees them and when. Changes are drafted, previewed, published and can be rolled back.", "फ़ीचर चालू/बंद करें, जगह, दर्शक और समय चुनें। बदलाव ड्राफ़्ट, पूर्वावलोकन, प्रकाशित और वापस लिए जा सकते हैं।")} actions={<SimulatedNote />} />
      <div className="space-y-6">
        {all.map((g) => (
          <Card key={g.en}>
            <CardHeader title={L(g.en, g.hi)} />
            <ul className="divide-y divide-line">
              {g.keys.map((k) => list.find((f) => f.key === k)).filter((f) => !!f).map((f) => {
                const allowed = planAtLeast(tenant.plan, f.minPlan);
                const canEdit = editableBy(f.editRoles, role, can);
                return (
                  <li key={f.key} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <Link href={`/features/${f.key}`} className="inline-flex min-h-11 items-center gap-1 font-medium hover:text-brand">{f.name}<ChevronRight className="size-4" aria-hidden /></Link>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                        <Badge tone={allowed ? "neutral" : "warning"}>{planByCode(f.minPlan).name}+</Badge>
                        <StatusBadge status={f.status} />
                        <span>v{f.version}</span>
                        <span>· {f.placements.join(", ")}</span>
                      </div>
                    </div>
                    {allowed ? (
                      <Switch checked={f.enabled} disabled={!canEdit} label={L(`${f.name} on/off`, `${f.name} चालू/बंद`)}
                        onCheckedChange={async (v) => { await featureService.toggle(tenant.id, f.key, v, user.name); toast(v ? L(`${f.name} switched on`, `${f.name} चालू`) : L(`${f.name} switched off`, `${f.name} बंद`)); }} />
                    ) : (
                      <Link href="/billing/plans" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand"><Lock className="size-4" aria-hidden />{L(`Upgrade to ${planByCode(f.minPlan).name}`, `${planByCode(f.minPlan).name} में अपग्रेड करें`)}</Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
