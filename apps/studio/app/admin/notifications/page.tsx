"use client";

import * as React from "react";
import { Send } from "lucide-react";
import type { Notification } from "@khabarcloud/mock-data";
import { Button, Card, CardBody, CardHeader, EmptyState, Field, Input, PageHeader, Select, Textarea, toast, cn } from "@khabarcloud/ui";
import { ReadOnlyNote, useAdmin } from "@/components/business/admin/shell";
import { adminService } from "@/lib/services/admin";
import { useL, dateFmt } from "@/lib/i18n";

type Kind = "info" | "warning" | "error" | "success";
const kindStyle: Record<Kind, string> = {
  info: "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200",
  warning: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  error: "border-red-300 bg-red-50 text-red-900 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200",
  success: "border-green-300 bg-green-50 text-green-900 dark:border-green-900 dark:bg-green-950/50 dark:text-green-200",
};

export default function SystemNotifications() {
  const { db, isSuper, actor } = useAdmin();
  const L = useL();
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [kind, setKind] = React.useState<Kind>("info");
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  // Rebuild sent batches from "sys-<batch>-<tenantId>" notification ids.
  const sent = React.useMemo(() => {
    const m = new Map<string, { n: Notification; count: number; read: number }>();
    db.notifications.filter((n) => n.id.startsWith("sys-")).forEach((n) => {
      const key = n.id.slice(0, n.id.lastIndexOf("-t-"));
      const cur = m.get(key) ?? { n, count: 0, read: 0 };
      cur.count++; if (n.read) cur.read++;
      m.set(key, cur);
    });
    return [...m.values()];
  }, [db.notifications]);

  const send = async () => {
    if (title.trim().length < 5 || body.trim().length < 10) return setErr(L("Title needs 5+ and message 10+ characters.", "शीर्षक 5+ और संदेश 10+ अक्षर का हो।"));
    setBusy(true);
    try {
      await adminService.broadcast(actor, { title: title.trim(), body: body.trim(), kind });
      toast(L(`Sent to ${db.tenants.length} tenants`, `${db.tenants.length} टेनेंट को भेजा`));
      setTitle(""); setBody("");
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("System notifications", "सिस्टम सूचनाएँ")} description={L("Banner sent to the notification bell of every tenant's studio — maintenance windows, incidents, new features.", "हर टेनेंट के स्टूडियो की सूचना घंटी पर भेजा जाने वाला संदेश — रखरखाव, घटनाएँ, नए फ़ीचर।")} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title={L("Compose", "लिखें")} />
          <CardBody className="space-y-4">
            {!isSuper && <ReadOnlyNote />}
            <Field label={L("Title", "शीर्षक")} htmlFor="sn-title" required><Input id="sn-title" value={title} maxLength={80} onChange={(e) => { setTitle(e.target.value); setErr(""); }} placeholder="Scheduled maintenance: Sunday 02:00–02:30 IST" /></Field>
            <Field label={L("Message", "संदेश")} htmlFor="sn-body" required error={err || undefined}><Textarea id="sn-body" value={body} maxLength={300} onChange={(e) => { setBody(e.target.value); setErr(""); }} placeholder="E-paper rendering will pause for 30 minutes. Published sites stay online." aria-invalid={!!err} /></Field>
            <Field label={L("Type", "प्रकार")} htmlFor="sn-kind">
              <Select id="sn-kind" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                <option value="info">{L("Information", "जानकारी")}</option><option value="warning">{L("Warning / maintenance", "चेतावनी / रखरखाव")}</option><option value="error">{L("Incident", "घटना")}</option><option value="success">{L("New feature", "नया फ़ीचर")}</option>
              </Select>
            </Field>
            <div>
              <p className="mb-1 text-sm font-medium">{L("Preview", "पूर्वावलोकन")}</p>
              <div className={cn("rounded-lg border px-4 py-3 text-sm", kindStyle[kind])}><p className="font-semibold">{title || L("Your title", "आपका शीर्षक")}</p><p>{body || L("Your message", "आपका संदेश")}</p></div>
            </div>
            <Button onClick={() => void send()} loading={busy} disabled={!isSuper}><Send aria-hidden />{L(`Send to all ${db.tenants.length} tenants`, `सभी ${db.tenants.length} टेनेंट को भेजें`)}</Button>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Sent", "भेजे गए")} />
          <CardBody>
            {sent.length === 0 ? <EmptyState title={L("No system notifications sent yet", "अभी कोई सिस्टम सूचना नहीं भेजी गई")} /> : (
              <ul className="space-y-3">{sent.map(({ n, count, read }) => (
                <li key={n.id} className={cn("rounded-lg border px-4 py-3 text-sm", kindStyle[n.kind])}>
                  <p className="font-semibold">{n.title}</p><p>{n.body}</p>
                  <p className="mt-1 text-xs opacity-80">{dateFmt(n.at, true)} · {L(`${count} tenants · ${read} read`, `${count} टेनेंट · ${read} ने पढ़ा`)}</p>
                </li>
              ))}</ul>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
