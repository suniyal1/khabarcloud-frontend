"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";
import { Badge, Card, CardBody, PageHeader, SimulatedNote, Switch, buttonVariants, toast } from "@khabarcloud/ui";
import { Guard } from "@/components/business/common";
import { WidgetPreview, widgetIcons } from "@/components/business/widgets/preview";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { widgetService } from "@/lib/services/widgets";

export default function WidgetsPage() {
  return <Guard perm="features.manage"><Catalogue /></Guard>;
}

function Catalogue() {
  const L = useL();
  const { db, tenant } = useCurrent();
  if (!tenant) return null;
  const list = db.widgets.filter((w) => w.tenantId === tenant.id);
  return (
    <>
      <PageHeader title={L("Widgets & live media", "विजेट व लाइव मीडिया")} description={L("Live TV, radio, weather, AQI, rashifal, cricket and city widgets share one framework: a source, a refresh rule, a placement and a schedule. Providers are mocked locally.", "लाइव टीवी, रेडियो, मौसम, AQI, राशिफल, क्रिकेट और शहर विजेट — स्रोत, रिफ़्रेश, स्थान और समय। प्रदाता स्थानीय रूप से सिम्युलेटेड हैं।")} actions={<SimulatedNote />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((w) => {
          const Icon = widgetIcons[w.key];
          return (
            <Card key={w.key} className="flex flex-col">
              <CardBody className="flex flex-1 flex-col gap-3">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-surface-2 text-brand"><Icon className="size-5" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold">{w.name}</h2>
                    <p className="text-xs text-muted">{w.provider} · {w.refresh}</p>
                  </div>
                  <Switch checked={w.enabled} label={L(`${w.name} on/off`, `${w.name} चालू/बंद`)} onCheckedChange={async (v) => { await widgetService.update(tenant.id, w.key, { enabled: v }); toast(v ? L(`${w.name} enabled`, `${w.name} चालू`) : L(`${w.name} disabled`, `${w.name} बंद`)); }} />
                </div>
                <div className="flex flex-wrap gap-1">{w.placements.map((p) => <Badge key={p}>{p}</Badge>)}<Badge tone="info">{w.schedule}</Badge></div>
                <WidgetPreview w={w} />
                <Link href={`/widgets/${w.key}`} className={buttonVariants({ variant: "outline", className: "mt-auto" })}><Settings2 aria-hidden />{L("Settings", "सेटिंग्स")}</Link>
              </CardBody>
            </Card>
          );
        })}
      </div>
    </>
  );
}
