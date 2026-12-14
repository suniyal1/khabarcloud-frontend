"use client";

import * as React from "react";
import Link from "next/link";
import { Globe, Lock, RefreshCw, Star, Trash2, Plus, Copy, Info } from "lucide-react";
import { planAtLeast } from "@khabarcloud/config";
import type { Domain } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, Dialog, Field, Input, PageHeader, SimulatedNote, Table, Td, Th, toast } from "@khabarcloud/ui";
import { Guard, StatusBadge } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { addDomain, checkDomain, hostnamePattern, removeDomain, setPrimaryDomain } from "@/lib/services/settings";

const TARGET = "sites.khabarcloud.site";
const APEX_IP = "203.0.113.10";
/** "epaper.suryodaytimes.in" and "suryodaytimes.in" count as one domain for plan limits. */
const registrable = (h: string) => { const p = h.split("."); return p.slice(/\.(co|org|net|gov|ac)\.in$/.test(h) ? -3 : -2).join("."); };
const isApex = (h: string) => h === registrable(h);

function DnsRecords({ host }: { host: string }) {
  const L = useL();
  const token = `kc-verify=${[...host].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)}`;
  const rows = isApex(host)
    ? [["A", "@", APEX_IP], ["CNAME", "www", TARGET], ["TXT", "_khabarcloud", token]]
    : [["CNAME", host.split(".")[0]!, TARGET], ["TXT", `_khabarcloud.${host.split(".")[0]}`, token]];
  const typed = rows as [string, string, string][];
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">{L("Add these records at your domain registrar (GoDaddy, BigRock, Hostinger…). DNS can take up to 72 hours; we check every 2 minutes.", "अपने डोमेन रजिस्ट्रार (GoDaddy, BigRock, Hostinger…) पर ये रिकॉर्ड जोड़ें। DNS में 72 घंटे तक लग सकते हैं; हम हर 2 मिनट जाँचते हैं।")}</p>
      <Table caption={L(`DNS records for ${host}`, `${host} के DNS रिकॉर्ड`)} className="rounded-lg border border-line">
        <thead><tr><Th>{L("Type", "प्रकार")}</Th><Th>{L("Name / host", "नाम / होस्ट")}</Th><Th>{L("Value", "मान")}</Th><Th><span className="sr-only">{L("Copy", "कॉपी")}</span></Th></tr></thead>
        <tbody>{typed.map(([t, n, v]) => (
          <tr key={t + n}><Td className="font-mono text-xs">{t}</Td><Td className="font-mono text-xs">{n}</Td><Td className="break-all font-mono text-xs">{v}</Td>
            <Td><Button variant="ghost" size="iconSm" aria-label={L(`Copy ${t} value`, `${t} मान कॉपी करें`)} onClick={() => { void navigator.clipboard?.writeText(v); toast(L("Copied", "कॉपी हुआ")); }}><Copy /></Button></Td></tr>
        ))}</tbody>
      </Table>
    </div>
  );
}

export default function DomainsPage() {
  const L = useL();
  const { db, user, tenant } = useCurrent();
  const [open, setOpen] = React.useState(false);
  const [host, setHost] = React.useState("");
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState<string | null>(null);
  const [showDns, setShowDns] = React.useState<string | null>(null);
  const domains = React.useMemo(() => (tenant ? db.domains.filter((d) => d.tenantId === tenant.id) : []), [db, tenant]);
  const pendingKey = domains.filter((d) => d.verifyStatus !== "verified" || d.sslStatus !== "active").map((d) => `${d.id}:${d.verifyStatus}:${d.sslStatus}`).join("|");

  // Simulated hostname worker: advances one pending domain every few seconds while this page is open.
  React.useEffect(() => {
    const first = pendingKey.split("|")[0]?.split(":")[0];
    if (!first) return;
    const t = setTimeout(() => { void checkDomain(first); }, 6000);
    return () => clearTimeout(t);
  }, [pendingKey]);

  if (!tenant || !user) return null;
  const sub = domains.find((d) => d.kind === "subdomain");
  const primary = domains.find((d) => d.isPrimary);
  const regDomains = new Set(domains.filter((d) => d.kind === "custom").map((d) => registrable(d.hostname)));
  const canCustom = planAtLeast(tenant.plan, "starter");
  const multi = planAtLeast(tenant.plan, "business");

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const h = host.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!hostnamePattern.test(h)) { setErr(L("Enter a domain like news.example.in (no http://)", "news.example.in जैसा डोमेन लिखें (http:// नहीं)")); return; }
    if (h.endsWith(".khabarcloud.site") || h.endsWith(".khabarcloud.in")) { setErr(L("KhabarCloud addresses can’t be added as custom domains.", "KhabarCloud पते कस्टम डोमेन नहीं हो सकते।")); return; }
    if (!multi && regDomains.size >= 1 && !regDomains.has(registrable(h))) { setErr(L("Your plan includes one custom domain (plus its sub-domains). Upgrade to Business for more.", "आपके प्लान में एक कस्टम डोमेन (और उसके सब-डोमेन) शामिल है। ज़्यादा के लिए बिज़नेस लें।")); return; }
    setBusy("add");
    try {
      await addDomain(tenant.id, h, user.name);
      toast(L("Domain added — waiting for DNS", "डोमेन जोड़ा — DNS की प्रतीक्षा"));
      setOpen(false); setHost(""); setErr(""); setShowDns(h);
    } catch { setErr(L("This domain is already connected to a publication.", "यह डोमेन पहले से किसी प्रकाशन से जुड़ा है।")); }
    finally { setBusy(null); }
  };
  const act = async (id: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(id);
    try { await fn(); toast(ok); } catch { toast(L("Not possible for this domain", "इस डोमेन के लिए संभव नहीं"), { tone: "error" }); }
    finally { setBusy(null); }
  };
  const ready = (d: Domain) => d.verifyStatus === "verified" && d.sslStatus === "active";

  return (
    <Guard perm="settings.manage">
      <PageHeader title={L("Domains & SSL", "डोमेन व SSL")} description={L("Your free sub-domain works immediately. Connect your own domain and we issue and renew the HTTPS certificate automatically.", "मुफ़्त सब-डोमेन तुरंत चलता है। अपना डोमेन जोड़ें, HTTPS सर्टिफ़िकेट हम अपने-आप जारी व नवीनीकृत करते हैं।")}
        actions={<Button onClick={() => setOpen(true)} disabled={!canCustom}><Plus aria-hidden />{L("Add custom domain", "कस्टम डोमेन जोड़ें")}</Button>} />
      {!canCustom && <p className="mb-4 rounded-lg bg-surface-2 p-3 text-sm">{L("Custom domains start on the Starter plan.", "कस्टम डोमेन स्टार्टर प्लान से उपलब्ध।")} <Link href="/billing/plans" className="font-medium text-brand underline">{L("See plans", "प्लान देखें")}</Link></p>}
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader title={L("Sub-domain", "सब-डोमेन")} description={L("Always available, covered by our wildcard certificate.", "हमेशा उपलब्ध, वाइल्डकार्ड सर्टिफ़िकेट से सुरक्षित।")} />
          <CardBody className="flex flex-wrap items-center gap-3 text-sm">
            <Globe className="size-5 text-muted" aria-hidden />
            <a href={`http://localhost:4100/?tenant=${tenant.slug}`} target="_blank" rel="noreferrer" className="font-mono text-brand underline">{sub?.hostname ?? `${tenant.slug}.khabarcloud.site`}</a>
            <Badge tone="success"><Lock className="size-3" aria-hidden />SSL</Badge>
            <p className="w-full text-xs text-muted">{L("The sub-domain name is fixed after sign-up; contact support to rename it.", "साइन-अप के बाद सब-डोमेन नाम तय रहता है; बदलने के लिए सपोर्ट से संपर्क करें।")}</p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Primary address", "मुख्य पता")} />
          <CardBody className="space-y-2 text-sm">
            <p className="font-mono font-semibold">{primary?.hostname ?? "—"}</p>
            <p className="flex gap-2 text-muted"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />{L("All other addresses 301-redirect here, so Google sees one canonical URL per story.", "बाकी सभी पते यहाँ 301-रीडायरेक्ट होते हैं, ताकि Google को हर ख़बर का एक कैनोनिकल URL दिखे।")}</p>
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title={L("All domains", "सभी डोमेन")} action={<SimulatedNote>{L("Verification is simulated: pending domains advance every few seconds, or press Check now.", "सत्यापन सिम्युलेटेड है: लंबित डोमेन कुछ सेकंड में आगे बढ़ते हैं, या 'अभी जाँचें' दबाएँ।")}</SimulatedNote>} />
        <Table caption={L("Domains", "डोमेन")}>
          <thead><tr><Th>{L("Hostname", "होस्टनेम")}</Th><Th>{L("Type", "प्रकार")}</Th><Th>{L("DNS", "DNS")}</Th><Th>SSL</Th><Th>{L("Added", "जोड़ा")}</Th><Th><span className="sr-only">{L("Actions", "क्रियाएँ")}</span></Th></tr></thead>
          <tbody>
            {domains.map((d) => (
              <React.Fragment key={d.id}>
                <tr>
                  <Td><span className="font-mono">{d.hostname}</span> {d.isPrimary && <Badge tone="brand"><Star className="size-3" aria-hidden />{L("Primary", "मुख्य")}</Badge>}</Td>
                  <Td>{d.kind === "subdomain" ? L("Sub-domain", "सब-डोमेन") : L("Custom", "कस्टम")}</Td>
                  <Td><StatusBadge status={d.verifyStatus} /></Td>
                  <Td><StatusBadge status={d.sslStatus} /></Td>
                  <Td className="whitespace-nowrap text-muted">{dateFmt(d.addedAt)}</Td>
                  <Td>
                    <div className="flex flex-wrap justify-end gap-1">
                      {!ready(d) && <>
                        <Button variant="ghost" size="sm" onClick={() => setShowDns(showDns === d.hostname ? null : d.hostname)} aria-expanded={showDns === d.hostname}>{L("DNS records", "DNS रिकॉर्ड")}</Button>
                        <Button variant="outline" size="sm" loading={busy === d.id} onClick={() => act(d.id, () => checkDomain(d.id), L("Status refreshed", "स्थिति अपडेट हुई"))}><RefreshCw aria-hidden />{L("Check now", "अभी जाँचें")}</Button>
                      </>}
                      {ready(d) && !d.isPrimary && <Button variant="outline" size="sm" loading={busy === d.id} onClick={() => act(d.id, () => setPrimaryDomain(tenant.id, d.id, user.name), L(`${d.hostname} is now primary`, `${d.hostname} अब मुख्य पता है`))}>{L("Set primary", "मुख्य बनाएँ")}</Button>}
                      {d.kind === "custom" && !d.isPrimary && <Button variant="ghost" size="iconSm" className="text-danger" aria-label={L(`Remove ${d.hostname}`, `${d.hostname} हटाएँ`)} onClick={() => act(d.id, () => removeDomain(tenant.id, d.id, user.name), L("Domain removed", "डोमेन हटाया गया"))}><Trash2 /></Button>}
                    </div>
                  </Td>
                </tr>
                {showDns === d.hostname && !ready(d) && <tr><td colSpan={6} className="border-b border-line bg-surface-2/40 p-4"><DnsRecords host={d.hostname} /></td></tr>}
              </React.Fragment>
            ))}
          </tbody>
        </Table>
      </Card>
      <Dialog open={open} onOpenChange={setOpen} title={L("Add a custom domain", "कस्टम डोमेन जोड़ें")} description={L("Use www.yournews.in or a sub-domain like epaper.yournews.in.", "www.yournews.in या epaper.yournews.in जैसा सब-डोमेन इस्तेमाल करें।")}
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>{L("Cancel", "रद्द करें")}</Button><Button type="submit" form="dom-form" loading={busy === "add"}>{L("Add domain", "डोमेन जोड़ें")}</Button></>}>
        <form id="dom-form" onSubmit={add} noValidate className="space-y-4">
          <Field label={L("Domain", "डोमेन")} htmlFor="dom-host" error={err || undefined}>
            <Input id="dom-host" autoFocus value={host} onChange={(e) => setHost(e.target.value)} placeholder="www.yournews.in" aria-invalid={!!err} className="font-mono" autoCapitalize="off" spellCheck={false} />
          </Field>
          <div className="rounded-lg bg-surface-2 p-3 text-xs text-muted">
            <p className="font-medium text-fg">{L("What happens next", "आगे क्या होगा")}</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-4">
              <li>{L(`Point a CNAME to ${TARGET} (apex: A record ${APEX_IP}).`, `${TARGET} पर CNAME (मुख्य डोमेन: A रिकॉर्ड ${APEX_IP})।`)}</li>
              <li>{L("We verify DNS: Pending → Verified.", "हम DNS जाँचते हैं: लंबित → सत्यापित।")}</li>
              <li>{L("A free certificate is issued: SSL Pending → Active.", "मुफ़्त सर्टिफ़िकेट जारी: SSL लंबित → सक्रिय।")}</li>
              <li>{L("Set it as primary; the sub-domain then 301-redirects to it.", "इसे मुख्य बनाएँ; फिर सब-डोमेन इस पर 301-रीडायरेक्ट होगा।")}</li>
            </ol>
          </div>
        </form>
      </Dialog>
    </Guard>
  );
}
