"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { Badge, Button, Card, CardBody, CardHeader, Field, Input, toast } from "@khabarcloud/ui";
import { useSeo } from "@/components/business/seo/use-seo";
import { useL } from "@/lib/i18n";
import { seoService } from "@/lib/services/seo";

/** Accept either the bare token or the full <meta> tag Google shows, and keep only "google-site-verification=<token>". */
const normaliseTag = (v: string) => {
  const m = v.match(/content=["']([\w-]+)["']/) ?? v.match(/google-site-verification=([\w-…]+)/);
  return m ? `google-site-verification=${m[1]}` : v.trim();
};

export default function SeoIntegrationsPage() {
  const L = useL();
  const { tenant, seo } = useSeo();
  const [f, setF] = React.useState({ searchConsoleTag: "", gaId: "", gtmId: "", googleNewsName: "" });
  const [saving, setSaving] = React.useState(false);
  const [verify, setVerify] = React.useState<"idle" | "checking" | "ok">("idle");
  React.useEffect(() => { if (seo) setF({ searchConsoleTag: seo.searchConsoleTag, gaId: seo.gaId, gtmId: seo.gtmId, googleNewsName: seo.googleNewsName }); }, [seo?.tenantId]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes
  if (!tenant || !seo) return null;
  const errs = {
    sc: f.searchConsoleTag && !/^google-site-verification=[\w-…]+$/.test(f.searchConsoleTag) ? L("Paste the meta tag or its content value", "मेटा टैग या उसका content मान पेस्ट करें") : undefined,
    ga: f.gaId && !/^G-[A-Z0-9]{6,12}$/.test(f.gaId) ? L("GA4 IDs look like G-4KD82PL1QX", "GA4 ID ऐसा दिखता है: G-4KD82PL1QX") : undefined,
    gtm: f.gtmId && !/^GTM-[A-Z0-9]{4,10}$/.test(f.gtmId) ? L("GTM IDs look like GTM-AB12CD", "GTM ID ऐसा दिखता है: GTM-AB12CD") : undefined,
  };
  const save = async () => {
    if (Object.values(errs).some(Boolean)) { toast(L("Fix the highlighted fields", "चिह्नित फ़ील्ड ठीक करें"), { tone: "error" }); return; }
    setSaving(true); await seoService.save(tenant.id, f); setSaving(false); toast(L("Settings saved", "सेटिंग्स सहेजी गईं"));
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader title="Google Search Console" description={L("We add the verification meta tag to your home page <head>. No scripts are injected.", "हम होम पेज <head> में सत्यापन मेटा टैग जोड़ते हैं। कोई स्क्रिप्ट नहीं।")} />
        <CardBody className="space-y-4">
          <Field label={L("Verification tag", "सत्यापन टैग")} htmlFor="sc" error={errs.sc} hint={'<meta name="google-site-verification" content="…">'}>
            <Input id="sc" value={f.searchConsoleTag} aria-invalid={!!errs.sc} onChange={(e) => setF({ ...f, searchConsoleTag: normaliseTag(e.target.value) })} />
          </Field>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" loading={verify === "checking"} disabled={!f.searchConsoleTag || !!errs.sc} onClick={() => { setVerify("checking"); setTimeout(() => { setVerify("ok"); toast(L("Tag found on the home page (simulated)", "होम पेज पर टैग मिला (सिम्युलेटेड)")); }, 900); }}>{L("Check tag", "टैग जाँचें")}</Button>
            {verify === "ok" && <Badge tone="success"><CheckCircle2 className="size-3" aria-hidden />{L("Tag live", "टैग लाइव")}</Badge>}
          </div>
          <Field label={L("Google News publication name", "Google News प्रकाशन नाम")} htmlFor="gn"><Input id="gn" value={f.googleNewsName} onChange={(e) => setF({ ...f, googleNewsName: e.target.value })} /></Field>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Google Analytics / Tag Manager" description={L("Loaded with consent-aware defaults after the main content.", "मुख्य सामग्री के बाद लोड होता है।")} />
        <CardBody className="space-y-4">
          <Field label={L("GA4 measurement ID", "GA4 मेज़रमेंट ID")} htmlFor="ga" error={errs.ga}><Input id="ga" value={f.gaId} aria-invalid={!!errs.ga} onChange={(e) => setF({ ...f, gaId: e.target.value.trim().toUpperCase() })} placeholder="G-XXXXXXXXXX" /></Field>
          <Field label={L("GTM container ID (optional)", "GTM कंटेनर ID (वैकल्पिक)")} htmlFor="gtm" error={errs.gtm}><Input id="gtm" value={f.gtmId} aria-invalid={!!errs.gtm} onChange={(e) => setF({ ...f, gtmId: e.target.value.trim().toUpperCase() })} placeholder="GTM-XXXXXX" /></Field>
        </CardBody>
      </Card>
      <div className="flex justify-end lg:col-span-2"><Button loading={saving} onClick={save}>{L("Save", "सहेजें")}</Button></div>
    </div>
  );
}
