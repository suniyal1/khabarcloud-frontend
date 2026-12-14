"use client";

import * as React from "react";
import { KeyRound, Pencil, Plus, Send, Trash2, Webhook as WebhookIcon } from "lucide-react";
import type { Webhook } from "@khabarcloud/mock-data";
import { Badge, Button, Card, Checkbox, Dialog, EmptyState, Field, Input, PageHeader, SimulatedNote, Table, Td, Th, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { SecretOnce } from "@/components/business/plugins/secret-once";
import { useCurrent } from "@/lib/session";
import { dateFmt, useL } from "@/lib/i18n";
import { createWebhook, deleteWebhook, deliveries, rotateWebhookSecret, seedDeliveries, testWebhook, updateWebhook, webhookEvents } from "@/lib/services/plugins";

export default function WebhooksPage() {
  const { db, tenant, user } = useCurrent();
  const L = useL();
  const [editing, setEditing] = React.useState<Webhook | "new" | null>(null);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [del, setDel] = React.useState<Webhook | null>(null);
  const [open, setOpen] = React.useState<string | null>(null);
  const [testing, setTesting] = React.useState<string | null>(null);
  if (!tenant) return null;
  const hooks = db.webhooks.filter((w) => w.tenantId === tenant.id);

  const test = async (w: Webhook) => {
    setTesting(w.id);
    const d = await testWebhook(w.id);
    setTesting(null);
    setOpen(w.id);
    if (!d) return;
    if (d.status === 200) toast(L("Test delivered: HTTP 200", "टेस्ट डिलीवर: HTTP 200"), { description: `${d.ms} ms` });
    else if (d.status === 0) toast(L("Webhook is disabled — nothing sent", "वेबहुक बंद है — कुछ नहीं भेजा"), { tone: "info" });
    else toast(L(`Test failed: HTTP ${d.status}`, `टेस्ट विफल: HTTP ${d.status}`), { tone: "error", description: L("The provider will retry with back-off.", "बैक-ऑफ़ के साथ दोबारा प्रयास होगा।") });
  };

  return (
    <>
      <PageHeader title={L("Webhooks", "वेबहुक")}
        description={L("We POST signed JSON (HMAC-SHA256 with timestamp, 5-minute replay window) to your server when things happen.", "घटनाओं पर हम आपके सर्वर पर साइन किया हुआ JSON (HMAC-SHA256, टाइमस्टैम्प, 5 मिनट रीप्ले विंडो) भेजते हैं।")}
        actions={<Button onClick={() => setEditing("new")}><Plus aria-hidden />{L("Add webhook", "वेबहुक जोड़ें")}</Button>} />
      {hooks.length === 0 ? <EmptyState icon={<WebhookIcon />} title={L("No webhooks yet", "अभी कोई वेबहुक नहीं")} action={<Button onClick={() => setEditing("new")}>{L("Add webhook", "वेबहुक जोड़ें")}</Button>} /> : (
        <div className="space-y-4">
          {hooks.map((w) => {
            const log = [...deliveries(db, w.id), ...seedDeliveries(w)];
            return (
              <Card key={w.id}>
                <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <p className="break-all font-mono text-sm">{w.url}</p>
                    <div className="mt-2 flex flex-wrap gap-1">{w.events.map((e) => <Badge key={e}>{e}</Badge>)}</div>
                    <p className="mt-2 text-xs text-muted">{L("Secret", "सीक्रेट")}: <code className="font-mono">{w.secretPrefix}…</code> · {L("Last delivery", "अंतिम डिलीवरी")}: {w.lastDeliveryAt ? dateFmt(w.lastDeliveryAt, true) : "—"}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={w.status} />
                    <Button size="sm" variant="outline" loading={testing === w.id} onClick={() => test(w)}><Send aria-hidden />{L("Send test", "टेस्ट भेजें")}</Button>
                    <Button size="sm" variant="outline" onClick={async () => { setSecret(await rotateWebhookSecret(w.id)); toast(L("Secret rotated", "सीक्रेट बदला गया")); }}><KeyRound aria-hidden />{L("Rotate secret", "सीक्रेट बदलें")}</Button>
                    <Button size="iconSm" variant="ghost" aria-label={L("Edit webhook", "वेबहुक संपादित करें")} onClick={() => setEditing(w)}><Pencil /></Button>
                    <Button size="iconSm" variant="ghost" aria-label={L("Delete webhook", "वेबहुक हटाएँ")} onClick={() => setDel(w)}><Trash2 /></Button>
                  </div>
                </div>
                <details open={open === w.id} className="border-t border-line" onToggle={(e) => { const isOpen = e.currentTarget.open; setOpen((cur) => (isOpen ? w.id : cur === w.id ? null : cur)); }}>
                  <summary className="flex min-h-11 cursor-pointer items-center px-5 text-sm font-medium">{L(`Delivery log (${log.length})`, `डिलीवरी लॉग (${log.length})`)}</summary>
                  <Table caption={L("Webhook deliveries", "वेबहुक डिलीवरी")}>
                    <thead><tr><Th>{L("Time", "समय")}</Th><Th>{L("Event", "घटना")}</Th><Th>{L("Response", "जवाब")}</Th><Th>{L("Duration", "अवधि")}</Th></tr></thead>
                    <tbody>{log.map((d) => (
                      <tr key={d.id}>
                        <Td className="whitespace-nowrap">{dateFmt(d.at, true)}</Td>
                        <Td><code className="font-mono text-xs">{d.event}</code>{d.test && <Badge className="ml-2" tone="info">{L("test", "टेस्ट")}</Badge>}</Td>
                        <Td><Badge tone={d.status === 200 ? "success" : d.status === 0 ? "neutral" : "danger"}>{d.status === 0 ? L("not sent", "नहीं भेजा") : `HTTP ${d.status}`}</Badge></Td>
                        <Td>{d.status ? `${d.ms} ms` : "—"}</Td>
                      </tr>
                    ))}</tbody>
                  </Table>
                </details>
              </Card>
            );
          })}
        </div>
      )}
      <SimulatedNote className="mt-4" />

      {editing && <WebhookDialog hook={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSecret={setSecret} tenantId={tenant.id} userId={user?.id} />}
      <SecretOnce value={secret} onClose={() => setSecret(null)} title={L("Signing secret", "साइनिंग सीक्रेट")} />
      <Dialog open={!!del} onOpenChange={(o) => !o && setDel(null)} title={L("Delete webhook?", "वेबहुक हटाएँ?")} description={del?.url}
        footer={<><Button variant="outline" onClick={() => setDel(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => { await deleteWebhook(del!.id, user?.id); setDel(null); toast(L("Webhook deleted", "वेबहुक हटाया")); }}>{L("Delete", "हटाएँ")}</Button></>} />
    </>
  );
}

function WebhookDialog({ hook, onClose, onSecret, tenantId, userId }: { hook: Webhook | null; onClose: () => void; onSecret: (s: string) => void; tenantId: string; userId?: string }) {
  const L = useL();
  const [url, setUrl] = React.useState(hook?.url ?? "https://");
  const [events, setEvents] = React.useState<string[]>(hook?.events ?? ["article.published"]);
  const [enabled, setEnabled] = React.useState(hook?.status !== "disabled");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    let u: URL | null = null;
    try { u = new URL(url); } catch { /* handled below */ }
    // SSRF guard: https only, no localhost/private ranges.
    if (!u || u.protocol !== "https:" || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.0\.0\.0|\[::1\])/.test(u.hostname)) return setError(L("Use a public https:// URL (private and local addresses are blocked).", "सार्वजनिक https:// URL दें (निजी व लोकल पते ब्लॉक हैं)।"));
    if (!events.length) return setError(L("Pick at least one event.", "कम से कम एक घटना चुनें।"));
    setBusy(true);
    if (hook) {
      await updateWebhook(hook.id, { url, events, status: enabled ? (hook.status === "disabled" ? "active" : hook.status) : "disabled" });
      toast(L("Webhook updated", "वेबहुक अपडेट हुआ"));
    } else {
      onSecret(await createWebhook(tenantId, url, events, userId));
      toast(L("Webhook created", "वेबहुक बनाया"));
    }
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={hook ? L("Edit webhook", "वेबहुक संपादित करें") : L("Add webhook", "वेबहुक जोड़ें")}>
      <form onSubmit={save} className="space-y-4">
        <Field label={L("Endpoint URL", "एंडपॉइंट URL")} htmlFor="wh-url" required error={error}>
          <Input id="wh-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} aria-invalid={!!error} />
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{L("Events", "घटनाएँ")}</legend>
          <div className="grid gap-1 sm:grid-cols-2">
            {webhookEvents.map((ev) => <Checkbox key={ev} id={`ev-${ev}`} checked={events.includes(ev)} onChange={(v) => setEvents((s) => (v ? [...s, ev] : s.filter((x) => x !== ev)))} label={<code className="font-mono text-xs">{ev}</code>} />)}
          </div>
        </fieldset>
        {hook && <Checkbox id="wh-enabled" checked={enabled} onChange={setEnabled} label={L("Enabled", "चालू")} />}
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button type="button" variant="outline" onClick={onClose}>{L("Cancel", "रद्द करें")}</Button>
          <Button type="submit" loading={busy}>{hook ? L("Save", "सहेजें") : L("Create & show secret", "बनाएँ व सीक्रेट दिखाएँ")}</Button>
        </div>
      </form>
    </Dialog>
  );
}
