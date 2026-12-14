"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { plans, planOrder, type Plan, type PlanCode } from "@khabarcloud/config";
import { useQuery } from "@khabarcloud/api-client";
import { Badge, Button, Card, CardBody, CardHeader, Table, Td, Th, cn } from "@khabarcloud/ui";
import { CheckoutDialog } from "@/components/business/billing/checkout";
import { subOf } from "@/lib/services/billing";
import { useCurrent } from "@/lib/session";
import { useL, inr } from "@/lib/i18n";

const rows: [keyof Plan, string, string][] = [
  ["address", "Web address", "वेब पता"], ["storageGb", "Media storage (GB)", "मीडिया स्टोरेज (GB)"], ["maxFileMb", "Max file size (MB)", "अधिकतम फ़ाइल (MB)"], ["maxVideoMb", "Max video (MB)", "अधिकतम वीडियो (MB)"],
  ["seats", "Team members", "टीम सदस्य"], ["articlesPerMonth", "Articles / month", "ख़बरें / माह"], ["editions", "E-paper", "ई-पेपर"], ["magazine", "Magazine (3D flipbook)", "पत्रिका (3D फ़्लिपबुक)"],
  ["themes", "Themes", "थीम"], ["ads", "Ads", "विज्ञापन"], ["analyticsHistory", "Analytics history", "एनालिटिक्स इतिहास"], ["branding", "Branding", "ब्रांडिंग"], ["database", "Database", "डेटाबेस"], ["support", "Support", "सहायता"],
];

export default function PlansPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const sub = useQuery((db) => subOf(db, tenant!.id), [tenant!.id]);
  const [interval, setInterval] = React.useState<"monthly" | "yearly">(sub?.interval ?? "monthly");
  const [chosen, setChosen] = React.useState<PlanCode | null>(null);
  const current = sub?.plan ?? tenant!.plan;
  const trialing = sub?.status === "trialing";
  const cell = (v: unknown) => v === null ? L("Unlimited", "असीमित") : v === true ? <Check className="size-4 text-success" aria-label={L("Yes", "हाँ")} /> : v === false ? <span aria-label={L("No", "नहीं")}>—</span> : String(v);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{L("Prices in INR, excluding 18% GST. Yearly = 2 months free.", "क़ीमतें INR में, 18% GST अतिरिक्त। वार्षिक = 2 महीने मुफ़्त।")}</p>
        <div role="radiogroup" aria-label={L("Billing interval", "बिलिंग अवधि")} className="inline-flex rounded-lg border border-line bg-surface p-1">
          {(["monthly", "yearly"] as const).map((iv) => (
            <button key={iv} role="radio" aria-checked={interval === iv} onClick={() => setInterval(iv)} className={cn("min-h-10 rounded-md px-4 text-sm font-medium", interval === iv ? "bg-navy text-white" : "text-muted hover:text-fg")}>
              {iv === "monthly" ? L("Monthly", "मासिक") : L("Yearly", "वार्षिक")}{iv === "yearly" && <span className="ml-1 text-xs text-amber">−17%</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const isCurrent = p.code === current && (p.priceMonthly === 0 || sub?.interval === interval) && !trialing;
          const up = planOrder.indexOf(p.code) > planOrder.indexOf(current);
          const priceVal = interval === "yearly" && p.priceYearly ? p.priceYearly : p.priceMonthly;
          return (
            <Card key={p.code} className={cn("flex flex-col", p.code === "pro" && "border-brand ring-1 ring-brand")}>
              <CardBody className="flex flex-1 flex-col gap-3">
                <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{p.name}</h2>{p.code === "pro" && <Badge tone="brand">{L("Most popular", "सबसे लोकप्रिय")}</Badge>}{isCurrent && <Badge tone="success">{L("Current", "मौजूदा")}</Badge>}</div>
                <p><span className="text-3xl font-bold">{inr(priceVal)}</span> <span className="text-sm text-muted">/ {interval === "yearly" && p.priceYearly ? L("year", "वर्ष") : L("month", "माह")}</span></p>
                <ul className="flex-1 space-y-1.5 text-sm">
                  {[`${p.storageGb} GB ${L("storage", "स्टोरेज")}`, p.seats === null ? L("Unlimited seats", "असीमित सीटें") : L(`${p.seats} team members`, `${p.seats} टीम सदस्य`), p.editions, p.ads, `${L("Analytics", "एनालिटिक्स")}: ${p.analyticsHistory}`, p.support].map((f) => (
                    <li key={f} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{f}</li>
                  ))}
                </ul>
                <Button variant={up || trialing ? "primary" : "outline"} disabled={isCurrent} onClick={() => setChosen(p.code)} className="w-full">
                  {isCurrent ? L("Current plan", "मौजूदा प्लान") : trialing && p.code !== "free" ? L(`Choose ${p.name}`, `${p.name} चुनें`) : up ? L(`Upgrade to ${p.name}`, `${p.name} पर अपग्रेड`) : p.code === current ? L(`Switch to ${interval}`, "अवधि बदलें") : L(`Downgrade to ${p.name}`, `${p.name} पर डाउनग्रेड`)}
                </Button>
              </CardBody>
            </Card>
          );
        })}
      </div>
      <Card>
        <CardHeader title={L("Compare plans", "प्लान की तुलना")} />
        <Table caption={L("Plan comparison", "प्लान तुलना")}>
          <thead><tr><Th>{L("Feature", "फ़ीचर")}</Th>{plans.map((p) => <Th key={p.code} className={cn(p.code === current && "text-brand")}>{p.name}</Th>)}</tr></thead>
          <tbody>
            {rows.map(([k, en, hi]) => <tr key={k}><Td className="font-medium">{L(en, hi)}</Td>{plans.map((p) => <Td key={p.code}>{cell(p[k])}</Td>)}</tr>)}
            <tr><Td className="font-medium">{L("Plugins included", "शामिल प्लगइन")}</Td>{plans.map((p) => <Td key={p.code} className="text-xs">{p.plugins.length}</Td>)}</tr>
          </tbody>
        </Table>
      </Card>
      {chosen && <CheckoutDialog plan={chosen} interval={chosen === "free" ? "monthly" : interval} onClose={() => setChosen(null)} />}
    </div>
  );
}
