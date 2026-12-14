"use client";

import * as React from "react";
import { CreditCard, Mail, MessageSquareText, Search, BadgeIndianRupee, Share2, Globe2, ExternalLink, ShieldCheck, type LucideIcon } from "lucide-react";
import { Badge, Button, Card, Dialog, PageHeader, SimulatedNote, toast } from "@khabarcloud/ui";
import { Guard } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { saveTenantExtras, tenantExtras } from "@/lib/services/settings";

interface Service { id: string; name: string; icon: LucideIcon; cat: [string, string]; en: string; hi: string; scopes: string[]; account: (slug: string) => string }
const services: Service[] = [
  { id: "razorpay", name: "Razorpay", icon: CreditCard, cat: ["Payments", "भुगतान"], en: "Collect reader subscriptions and classified payments via UPI, cards and netbanking.", hi: "UPI, कार्ड व नेटबैंकिंग से पाठक सदस्यता और विज्ञापन भुगतान लें।", scopes: ["Create payment links", "Read settlements"], account: (s) => `acc_${s.slice(0, 8)} (test mode)` },
  { id: "stripe", name: "Stripe", icon: Globe2, cat: ["Payments", "भुगतान"], en: "International card payments for NRI readers.", hi: "NRI पाठकों के लिए अंतरराष्ट्रीय कार्ड भुगतान।", scopes: ["Stripe Connect: read & write charges"], account: (s) => `acct_1Q${s.slice(0, 6).toUpperCase()} (test mode)` },
  { id: "ses", name: "Amazon SES", icon: Mail, cat: ["Email", "ईमेल"], en: "Send newsletters and alerts from your own domain with DKIM.", hi: "अपने डोमेन से DKIM के साथ न्यूज़लेटर व अलर्ट भेजें।", scopes: ["Verified sending identity", "DKIM records"], account: (s) => `news@${s}.in (ap-south-1)` },
  { id: "msg91", name: "MSG91 (DLT)", icon: MessageSquareText, cat: ["SMS & OTP", "SMS व OTP"], en: "Breaking-news SMS and reader OTP using your TRAI DLT-registered sender ID and templates.", hi: "TRAI DLT पंजीकृत सेंडर आईडी व टेम्पलेट से ब्रेकिंग SMS और OTP।", scopes: ["Sender ID", "Approved templates"], account: () => "Sender ID: SRYDAY · 6 templates" },
  { id: "search-console", name: "Google Search Console", icon: Search, cat: ["SEO", "एसईओ"], en: "Verify ownership, submit sitemaps and see search queries.", hi: "स्वामित्व सत्यापित करें, साइटमैप भेजें और सर्च क्वेरी देखें।", scopes: ["webmasters.readonly", "Sitemap submit"], account: () => "Domain property verified" },
  { id: "adsense", name: "Google AdSense", icon: BadgeIndianRupee, cat: ["Ads", "विज्ञापन"], en: "Fill unsold web ad slots automatically (Starter and above).", hi: "बिना बिके वेब विज्ञापन स्लॉट अपने-आप भरें (स्टार्टर से)।", scopes: ["Ad units", "Earnings reports (read)"], account: () => "ca-pub-74…3301" },
  { id: "meta", name: "Meta (Facebook & Instagram)", icon: Share2, cat: ["Social", "सोशल"], en: "Auto-post new stories to your Facebook page; Instagram needs a business account.", hi: "नई ख़बरें फ़ेसबुक पेज पर अपने-आप पोस्ट करें; इंस्टाग्राम के लिए बिज़नेस खाता ज़रूरी।", scopes: ["pages_manage_posts", "pages_read_engagement"], account: (s) => `Page: ${s}` },
  { id: "linkedin", name: "LinkedIn", icon: Share2, cat: ["Social", "सोशल"], en: "Share business and opinion stories to your company page.", hi: "व्यापार व विचार की ख़बरें कंपनी पेज पर साझा करें।", scopes: ["w_organization_social"], account: (s) => `Company page: ${s}` },
];

export default function IntegrationsPage() {
  const L = useL();
  const { db, tenant } = useCurrent();
  const [active, setActive] = React.useState<Service | null>(null);
  const [step, setStep] = React.useState<"consent" | "provider">("consent");
  const [busy, setBusy] = React.useState(false);
  if (!tenant) return null;
  const tx = tenantExtras(db, tenant.id);

  const authorise = async () => {
    if (!active) return;
    setBusy(true);
    await saveTenantExtras(tenant.id, { integrations: { ...tx.integrations, [active.id]: { connected: true, account: active.account(tenant.slug), at: new Date().toISOString() } } });
    setBusy(false); setActive(null);
    toast(L(`${active.name} connected`, `${active.name} जुड़ गया`));
  };
  const disconnect = async (s: Service) => {
    await saveTenantExtras(tenant.id, { integrations: { ...tx.integrations, [s.id]: { connected: false, account: "", at: new Date().toISOString() } } });
    toast(L(`${s.name} disconnected`, `${s.name} हटाया गया`), { tone: "info", description: L("Access tokens revoked.", "एक्सेस टोकन रद्द।") });
  };

  return (
    <Guard perm="settings.manage">
      <PageHeader title={L("Connected services", "जुड़ी सेवाएँ")} description={L("Connect through each provider’s own sign-in. KhabarCloud never asks you to paste passwords or secret keys here.", "हर सेवा अपने साइन-इन से जुड़ती है। KhabarCloud यहाँ कभी पासवर्ड या सीक्रेट कुंजी नहीं माँगता।")} />
      <ul className="grid gap-4 md:grid-cols-2">
        {services.map((s) => {
          const st = tx.integrations[s.id];
          const on = !!st?.connected;
          return (
            <li key={s.id}>
              <Card className="flex h-full flex-col gap-3 p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2" aria-hidden><s.icon className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{s.name} <Badge>{L(...s.cat)}</Badge> {on ? <Badge tone="success">{L("Connected", "जुड़ा")}</Badge> : <Badge>{L("Not connected", "नहीं जुड़ा")}</Badge>}</p>
                    <p className="mt-1 text-sm text-muted">{L(s.en, s.hi)}</p>
                  </div>
                </div>
                {on && st && <p className="text-xs text-muted">{st.account} · {L("since", "से")} {dateFmt(st.at)}</p>}
                <div className="mt-auto flex gap-2">
                  {on ? <Button variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={() => disconnect(s)}>{L("Disconnect", "डिस्कनेक्ट")}</Button>
                    : <Button size="sm" className="min-h-11 sm:min-h-8" onClick={() => { setActive(s); setStep("consent"); }}>{L("Connect", "जोड़ें")}</Button>}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)} title={active ? L(`Connect ${active.name}`, `${active.name} जोड़ें`) : ""}
        footer={step === "consent"
          ? <><Button variant="outline" onClick={() => setActive(null)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={() => setStep("provider")}><ExternalLink aria-hidden />{L(`Continue to ${active?.name}`, `${active?.name} पर जाएँ`)}</Button></>
          : <><Button variant="outline" onClick={() => setActive(null)}>{L("Deny", "अस्वीकार")}</Button><Button loading={busy} onClick={authorise}>{L("Allow access", "अनुमति दें")}</Button></>}>
        {active && step === "consent" && (
          <div className="space-y-3 text-sm">
            <p>{L(`You’ll sign in on ${active.name}’s own page and approve these permissions:`, `आप ${active.name} के अपने पेज पर साइन-इन कर ये अनुमतियाँ देंगे:`)}</p>
            <ul className="list-disc space-y-1 pl-5 text-muted">{active.scopes.map((x) => <li key={x}>{x}</li>)}</ul>
            <p className="flex gap-2 rounded-lg bg-surface-2 p-3 text-xs"><ShieldCheck className="size-4 shrink-0 text-success" aria-hidden />{L("We store only a revocable access token, encrypted. You can disconnect at any time.", "हम सिर्फ़ एन्क्रिप्टेड, रद्द करने योग्य एक्सेस टोकन रखते हैं। कभी भी डिस्कनेक्ट कर सकते हैं।")}</p>
          </div>
        )}
        {active && step === "provider" && (
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border border-line">
              <div className="flex items-center gap-2 border-b border-line bg-surface-2 px-3 py-2 font-mono text-xs text-muted"><ShieldCheck className="size-3.5" aria-hidden />{`https://auth.${active.id.replace(/[^a-z]/g, "")}.example/authorize`}</div>
              <div className="space-y-2 p-4">
                <p className="font-semibold">{active.name}</p>
                <p>{L(`KhabarCloud wants to access your ${active.name} account for “${tenant.nameLatin}”.`, `KhabarCloud “${tenant.name}” के लिए आपके ${active.name} खाते तक पहुँच चाहता है।`)}</p>
              </div>
            </div>
            <SimulatedNote>{L("Provider sign-in page is simulated — no request leaves your browser.", "प्रोवाइडर साइन-इन पेज सिम्युलेटेड है — कोई अनुरोध बाहर नहीं जाता।")}</SimulatedNote>
          </div>
        )}
      </Dialog>
    </Guard>
  );
}
