"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Ban, CheckCircle2, ExternalLink, SlidersHorizontal, UserCog } from "lucide-react";
import { planByCode } from "@khabarcloud/config";
import { storageLimitMb } from "@khabarcloud/mock-data";
import {
  Avatar, Badge, Button, Card, CardBody, CardHeader, Dialog, EmptyState, Field, Input, PageHeader, Progress, Select, SimulatedNote, Table, Td, Textarea, Th, toast,
} from "@khabarcloud/ui";
import { StatusBadge, NOW_ISO } from "@/components/business/common";
import { ReadOnlyNote, useAdmin, useImpersonation } from "@/components/business/admin/shell";
import { adminService, type TenantX } from "@/lib/services/admin";
import { roleLabel } from "@/lib/services/settings";
import { useSession } from "@/lib/session";
import { useL, compact, dateFmt, inr } from "@/lib/i18n";

export default function TenantDetail() {
  const { id } = useParams<{ id: string }>();
  const { db, isSuper, actor } = useAdmin();
  const L = useL();
  const router = useRouter();
  const tenant = db.tenants.find((t) => t.id === decodeURIComponent(id)) as TenantX | undefined;
  const imp = useImpersonation();
  const [dialog, setDialog] = React.useState<null | "impersonate" | "status" | "override">(null);
  const [reason, setReason] = React.useState("");
  const [minutes, setMinutes] = React.useState("30");
  const [seats, setSeats] = React.useState("2");
  const [storage, setStorage] = React.useState("0");
  const [until, setUntil] = React.useState("2026-12-31");
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");

  if (!tenant) return <EmptyState title={L("Tenant not found", "टेनेंट नहीं मिला")} action={<Link href="/admin/tenants" className="text-sm font-medium text-brand underline">{L("Back to tenants", "टेनेंट सूची पर लौटें")}</Link>} />;

  const plan = planByCode(tenant.plan);
  const sub = db.subscriptions.find((s) => s.tenantId === tenant.id);
  const members = db.members.filter((m) => m.tenantId === tenant.id).map((m) => ({ ...m, user: db.users.find((u) => u.id === m.userId) }));
  const domains = db.domains.filter((d) => d.tenantId === tenant.id);
  const activity = db.activity.filter((a) => a.tenantId === tenant.id).slice(0, 8);
  const audit = db.audit.filter((a) => a.target.includes(tenant.id)).slice(0, 8);
  const invoices = db.invoices.filter((i) => i.tenantId === tenant.id).slice(0, 4);
  const extraStorageGb = tenant.override && tenant.override.until >= NOW_ISO.slice(0, 10) ? tenant.override.storageGb ?? 0 : 0;
  const extraSeats = tenant.override && tenant.override.until >= NOW_ISO.slice(0, 10) ? tenant.override.seats ?? 0 : 0;
  const storageLimit = storageLimitMb(tenant.plan) + extraStorageGb * 1024;
  const storagePct = (tenant.storageUsedMb / storageLimit) * 100;
  const seatLimit = plan.seats === null ? null : plan.seats + extraSeats;
  const suspended = tenant.status === "suspended";
  const open = (d: typeof dialog) => { setReason(""); setErr(""); setDialog(d); };

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); toast(ok); setDialog(null); } catch (e) { toast(e instanceof Error ? e.message : "Failed", { tone: "error" }); } finally { setBusy(false); }
  };

  const startImpersonation = () => {
    if (reason.trim().length < 10) return setErr(L("Give a reason of at least 10 characters (e.g. a ticket number).", "कम से कम 10 अक्षरों का कारण लिखें (जैसे टिकट नंबर)।"));
    const mins = Number(minutes);
    void run(async () => {
      await adminService.impersonate(actor, tenant.id, reason.trim(), mins);
      imp.set({ tenantId: tenant.id, tenantName: tenant.name, reason: reason.trim(), until: Date.now() + mins * 60_000, prevTenantId: useSession.getState().tenantId });
      useSession.getState().setTenant(tenant.id);
    }, L("Impersonation started — logged in audit", "इम्पर्सनेशन शुरू — ऑडिट में दर्ज"));
  };
  const changeStatus = () => {
    if (reason.trim().length < 5) return setErr(L("A reason is required.", "कारण ज़रूरी है।"));
    void run(() => adminService.setTenantStatus(actor, tenant.id, suspended ? "active" : "suspended", reason.trim()), suspended ? L("Tenant activated", "टेनेंट सक्रिय किया") : L("Tenant suspended", "टेनेंट निलंबित किया"));
  };
  const saveOverride = () => {
    const s = Number(seats), g = Number(storage);
    if (!(s > 0 || g > 0)) return setErr(L("Add seats or storage.", "सीटें या स्टोरेज जोड़ें।"));
    if (until <= NOW_ISO.slice(0, 10)) return setErr(L("The end date must be in the future.", "समाप्ति तारीख़ भविष्य की हो।"));
    if (reason.trim().length < 5) return setErr(L("A reason is required.", "कारण ज़रूरी है।"));
    void run(() => adminService.overridePlan(actor, tenant.id, { seats: s || null, storageGb: g || null, until, reason: reason.trim() }), L("Plan override saved", "प्लान ओवरराइड सहेजा"));
  };

  return (
    <>
      <Link href="/admin/tenants" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />{L("All tenants", "सभी टेनेंट")}</Link>
      <PageHeader eyebrow={tenant.id} title={<span className="flex flex-wrap items-center gap-3">{tenant.name}<StatusBadge status={tenant.status} /></span>}
        description={`${tenant.customDomain ?? tenant.slug + ".khabarcloud.site"} · ${tenant.city} · ${L("since", "से")} ${dateFmt(tenant.createdAt)}`}
        actions={<>
          <a href={`http://localhost:4100/?tenant=${tenant.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium hover:bg-surface-2"><ExternalLink className="size-4" aria-hidden />{L("Live site", "लाइव साइट")}</a>
          <Button variant="outline" disabled={!isSuper || suspended} onClick={() => open("impersonate")}><UserCog aria-hidden />{L("Impersonate", "इम्पर्सनेट करें")}</Button>
          <Button variant="outline" disabled={!isSuper} onClick={() => open("override")}><SlidersHorizontal aria-hidden />{L("Plan override", "प्लान ओवरराइड")}</Button>
          <Button variant={suspended ? "primary" : "danger"} disabled={!isSuper} onClick={() => open("status")}>{suspended ? <CheckCircle2 aria-hidden /> : <Ban aria-hidden />}{suspended ? L("Activate", "सक्रिय करें") : L("Suspend", "निलंबित करें")}</Button>
        </>} />
      {!isSuper && <div className="-mt-3 mb-4"><ReadOnlyNote /></div>}
      {imp.current?.tenantId === tenant.id && <p role="status" className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">{L("You are impersonating this tenant. Use the red banner to end it.", "आप इस टेनेंट को इम्पर्सनेट कर रहे हैं। समाप्त करने के लिए लाल बैनर का उपयोग करें।")} <Button variant="link" size="sm" onClick={() => router.push("/dashboard")}>{L("Open studio", "स्टूडियो खोलें")}</Button></p>}
      {suspended && tenant.suspendReason && <p className="mb-4 text-sm text-danger">{L("Suspended:", "निलंबन कारण:")} {tenant.suspendReason}</p>}

      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title={L("Plan & subscription", "प्लान व सदस्यता")} />
          <CardBody className="space-y-2 text-sm">
            <p className="flex justify-between"><span className="text-muted">{L("Plan", "प्लान")}</span><span className="font-medium">{plan.name} · {inr(plan.priceMonthly)}/{L("mo", "माह")}</span></p>
            <p className="flex justify-between"><span className="text-muted">{L("Subscription", "सदस्यता")}</span>{sub ? <StatusBadge status={sub.status} /> : "—"}</p>
            <p className="flex justify-between"><span className="text-muted">{L("Billing", "बिलिंग")}</span><span>{sub?.interval ?? "—"} · {sub?.provider ?? L("none", "कोई नहीं")}</span></p>
            <p className="flex justify-between"><span className="text-muted">{L("Period ends", "अवधि समाप्ति")}</span><span>{sub ? dateFmt(sub.periodEnd) : "—"}</span></p>
            {tenant.trialEndsAt && <p className="flex justify-between"><span className="text-muted">{L("Trial ends", "ट्रायल समाप्ति")}</span><span>{dateFmt(tenant.trialEndsAt)}</span></p>}
            {tenant.override && (
              <div className="mt-3 rounded-lg border border-amber/50 bg-amber-50 p-3 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-medium">{L("Override", "ओवरराइड")}: {tenant.override.seats ? `+${tenant.override.seats} ${L("seats", "सीटें")} ` : ""}{tenant.override.storageGb ? `+${tenant.override.storageGb} GB` : ""}</p>
                <p className="text-xs">{L("until", "तक")} {tenant.override.until} · {tenant.override.reason}</p>
                {isSuper && <Button variant="link" size="sm" onClick={() => void run(() => adminService.clearOverride(actor, tenant.id), L("Override removed", "ओवरराइड हटाया"))}>{L("Remove override", "ओवरराइड हटाएँ")}</Button>}
              </div>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Usage", "उपयोग")} />
          <CardBody className="space-y-4 text-sm">
            <div>
              <p className="mb-1 flex justify-between"><span>{L("Storage", "स्टोरेज")}</span><span className="tabular-nums">{(tenant.storageUsedMb / 1024).toFixed(1)} / {(storageLimit / 1024).toFixed(0)} GB</span></p>
              <Progress value={storagePct} tone={storagePct >= 100 ? "danger" : storagePct >= 80 ? "warning" : "brand"} label={L("Storage used", "स्टोरेज उपयोग")} />
            </div>
            <div>
              <p className="mb-1 flex justify-between"><span>{L("Seats", "सीटें")}</span><span className="tabular-nums">{tenant.seatsUsed} / {seatLimit ?? "∞"}</span></p>
              <Progress value={seatLimit ? (tenant.seatsUsed / seatLimit) * 100 : 10} label={L("Seats used", "सीट उपयोग")} />
            </div>
            <p className="flex justify-between"><span className="text-muted">{L("Editions this month", "इस माह संस्करण")}</span><span className="tabular-nums">{tenant.editionsThisMonth}</span></p>
            <p className="flex justify-between"><span className="text-muted">{L("Articles this month", "इस माह ख़बरें")}</span><span className="tabular-nums">{tenant.articlesThisMonth}</span></p>
            <p className="flex justify-between"><span className="text-muted">{L("Monthly views", "मासिक व्यू")}</span><span className="tabular-nums">{compact(tenant.monthlyViews)}</span></p>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Recent activity", "हाल की गतिविधि")} />
          <CardBody>
            {activity.length === 0 ? <p className="text-sm text-muted">{L("No activity recorded for this tenant in the demo data.", "डेमो डेटा में इस टेनेंट की कोई गतिविधि नहीं।")}</p> : (
              <ul className="space-y-3 text-sm">{activity.map((a) => <li key={a.id}><span className="font-medium">{db.users.find((u) => u.id === a.userId)?.name ?? a.userId}</span> {a.action}<span className="block truncate text-xs text-muted">{a.target} · {dateFmt(a.at, true)}</span></li>)}</ul>
            )}
          </CardBody>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={L("Domains", "डोमेन")} />
          {domains.length === 0 ? <CardBody><p className="text-sm text-muted">{tenant.slug}.khabarcloud.site</p></CardBody> : (
            <Table caption={L("Domains", "डोमेन")}>
              <thead><tr><Th>{L("Hostname", "होस्टनेम")}</Th><Th>{L("Verification", "सत्यापन")}</Th><Th>SSL</Th></tr></thead>
              <tbody>{domains.map((d) => <tr key={d.id}><Td className="font-mono text-xs">{d.hostname}{d.isPrimary && <Badge tone="brand" className="ml-2">{L("primary", "मुख्य")}</Badge>}</Td><Td><StatusBadge status={d.verifyStatus} /></Td><Td><StatusBadge status={d.sslStatus} /></Td></tr>)}</tbody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title={L("Members", "सदस्य")} description={`${members.length} ${L("in demo data", "डेमो डेटा में")}`} />
          {members.length === 0 ? <CardBody><p className="text-sm text-muted">{L(`${tenant.seatsUsed} seats in use; member details are not loaded for this demo tenant.`, `${tenant.seatsUsed} सीटें उपयोग में; इस डेमो टेनेंट के सदस्य विवरण उपलब्ध नहीं।`)}</p></CardBody> : (
            <Table caption={L("Members", "सदस्य")}>
              <thead><tr><Th>{L("Name", "नाम")}</Th><Th>{L("Role", "भूमिका")}</Th><Th>2FA</Th><Th>{L("Status", "स्थिति")}</Th></tr></thead>
              <tbody>{members.map((m) => (
                <tr key={m.userId}>
                  <Td><span className="flex items-center gap-2"><Avatar name={m.user?.name ?? "?"} hue={m.user?.avatarHue} size={28} /><span><span className="block font-medium">{m.user?.name}</span><span className="block text-xs text-muted">{m.user?.email}</span></span></span></Td>
                  <Td>{L(...roleLabel(db, m.tenantId, m.role))}</Td>
                  <Td>{m.user?.twoFactor ? <Badge tone="success">{L("on", "चालू")}</Badge> : <Badge tone={m.role === "owner" || m.role === "admin" ? "danger" : "neutral"}>{L("off", "बंद")}</Badge>}</Td>
                  <Td><StatusBadge status={m.status} /></Td>
                </tr>
              ))}</tbody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title={L("Invoices", "इनवॉइस")} />
          {invoices.length === 0 ? <CardBody><p className="text-sm text-muted">{L("No invoices (free or trial).", "कोई इनवॉइस नहीं (फ़्री या ट्रायल)।")}</p></CardBody> : (
            <Table caption={L("Invoices", "इनवॉइस")}>
              <thead><tr><Th>{L("Number", "संख्या")}</Th><Th>{L("Date", "तारीख़")}</Th><Th className="text-right">{L("Total", "कुल")}</Th><Th>{L("Status", "स्थिति")}</Th></tr></thead>
              <tbody>{invoices.map((i) => <tr key={i.id}><Td className="font-mono text-xs">{i.number}</Td><Td>{dateFmt(i.date)}</Td><Td className="text-right tabular-nums">{inr(i.total)}</Td><Td><StatusBadge status={i.status} /></Td></tr>)}</tbody>
            </Table>
          )}
        </Card>
        <Card>
          <CardHeader title={L("Platform actions on this tenant", "इस टेनेंट पर प्लेटफ़ॉर्म कार्रवाइयाँ")} action={<Link href="/admin/audit" className="text-sm font-medium text-brand hover:underline">{L("Audit log", "ऑडिट लॉग")}</Link>} />
          <CardBody>
            {audit.length === 0 ? <p className="text-sm text-muted">{L("No audit entries yet.", "अभी कोई ऑडिट प्रविष्टि नहीं।")}</p> : (
              <ul className="space-y-2 text-sm">{audit.map((a) => <li key={a.id}><code className="text-xs">{a.action}</code> · {a.actor} · <span className="text-muted">{dateFmt(a.at, true)}</span>{a.reason && <span className="block text-xs text-muted">{a.reason}</span>}</li>)}</ul>
            )}
          </CardBody>
        </Card>
      </div>

      <Dialog open={dialog === "impersonate"} onOpenChange={(o) => !o && setDialog(null)} title={L(`Impersonate ${tenant.name}`, `${tenant.name} को इम्पर्सनेट करें`)}
        description={L("You will see the studio exactly as this tenant's owner. The reason, duration and every action are written to the immutable audit log.", "आप स्टूडियो को इस टेनेंट के मालिक की तरह देखेंगे। कारण, अवधि और हर कार्रवाई ऑडिट लॉग में दर्ज होगी।")}
        footer={<><Button variant="ghost" onClick={() => setDialog(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" loading={busy} onClick={startImpersonation}>{L("Start impersonation", "इम्पर्सनेशन शुरू करें")}</Button></>}>
        <div className="space-y-4">
          <p role="note" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">{L("Only impersonate to resolve a support request. The tenant can see this entry in their activity.", "सिर्फ़ सपोर्ट अनुरोध हल करने के लिए इम्पर्सनेट करें। टेनेंट यह प्रविष्टि देख सकता है।")}</p>
          <Field label={L("Reason (ticket number and problem)", "कारण (टिकट नंबर और समस्या)")} htmlFor="imp-reason" required error={err || undefined}>
            <Textarea id="imp-reason" value={reason} onChange={(e) => { setReason(e.target.value); setErr(""); }} placeholder="Ticket #2213: editor cannot publish e-paper" aria-invalid={!!err} />
          </Field>
          <Field label={L("Time limit", "समय सीमा")} htmlFor="imp-mins">
            <Select id="imp-mins" value={minutes} onChange={(e) => setMinutes(e.target.value)}>
              {["15", "30", "60"].map((m) => <option key={m} value={m}>{m} {L("minutes", "मिनट")}</option>)}
            </Select>
          </Field>
          <SimulatedNote />
        </div>
      </Dialog>

      <Dialog open={dialog === "status"} onOpenChange={(o) => !o && setDialog(null)} title={suspended ? L("Activate tenant", "टेनेंट सक्रिय करें") : L("Suspend tenant", "टेनेंट निलंबित करें")}
        description={suspended ? L("The site and studio become available again.", "साइट और स्टूडियो फिर उपलब्ध होंगे।") : L("The public site shows an unavailable page and members cannot sign in. Content is kept.", "सार्वजनिक साइट बंद दिखेगी और सदस्य साइन इन नहीं कर पाएँगे। सामग्री सुरक्षित रहेगी।")}
        footer={<><Button variant="ghost" onClick={() => setDialog(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant={suspended ? "primary" : "danger"} loading={busy} onClick={changeStatus}>{suspended ? L("Activate", "सक्रिय करें") : L("Suspend", "निलंबित करें")}</Button></>}>
        <Field label={L("Reason (saved to audit log)", "कारण (ऑडिट लॉग में)")} htmlFor="st-reason" required error={err || undefined}>
          <Textarea id="st-reason" value={reason} onChange={(e) => { setReason(e.target.value); setErr(""); }} placeholder={suspended ? "AR-118 resolved, licence provided" : "Abuse report AR-121: copied articles"} aria-invalid={!!err} />
        </Field>
      </Dialog>

      <Dialog open={dialog === "override"} onOpenChange={(o) => !o && setDialog(null)} title={L("Plan override", "प्लान ओवरराइड")} description={L("Temporarily add seats or storage above the plan without changing billing.", "बिलिंग बदले बिना अस्थायी रूप से सीटें या स्टोरेज जोड़ें।")}
        footer={<><Button variant="ghost" onClick={() => setDialog(null)}>{L("Cancel", "रद्द करें")}</Button><Button loading={busy} onClick={saveOverride}>{L("Save override", "ओवरराइड सहेजें")}</Button></>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={L("Extra seats", "अतिरिक्त सीटें")} htmlFor="ov-seats"><Input id="ov-seats" type="number" min={0} value={seats} onChange={(e) => setSeats(e.target.value)} /></Field>
          <Field label={L("Extra storage (GB)", "अतिरिक्त स्टोरेज (GB)")} htmlFor="ov-gb"><Input id="ov-gb" type="number" min={0} value={storage} onChange={(e) => setStorage(e.target.value)} /></Field>
          <Field label={L("Valid until", "तक मान्य")} htmlFor="ov-until"><Input id="ov-until" type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></Field>
          <Field label={L("Reason", "कारण")} htmlFor="ov-reason" required className="sm:col-span-2" error={err || undefined}>
            <Input id="ov-reason" value={reason} onChange={(e) => { setReason(e.target.value); setErr(""); }} placeholder="Election coverage" aria-invalid={!!err} />
          </Field>
        </div>
      </Dialog>
    </>
  );
}
