"use client";

import * as React from "react";
import Link from "next/link";
import type { SupportTicket } from "@khabarcloud/mock-data";
import { Avatar, Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, PageHeader, Select, Textarea, cn, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { useAdmin } from "@/components/business/admin/shell";
import { adminService } from "@/lib/services/admin";
import { useL, dateFmt } from "@/lib/i18n";

const prioTone = { low: "neutral", normal: "info", high: "warning", urgent: "danger" } as const;

export default function SupportPage() {
  const { db, actor } = useAdmin();
  const L = useL();
  const [filter, setFilter] = React.useState("open-pending");
  const [selId, setSelId] = React.useState<string | null>(null);
  const [reply, setReply] = React.useState("");
  const [nextStatus, setNextStatus] = React.useState<SupportTicket["status"]>("pending");
  const [busy, setBusy] = React.useState(false);
  const list = db.tickets.filter((t) => filter === "all" || (filter === "open-pending" ? t.status !== "solved" : t.status === filter));
  const sel = db.tickets.find((t) => t.id === selId) ?? list[0] ?? null;
  const staff = db.users.filter((u) => u.platformRole).map((u) => u.name);

  const send = async () => {
    if (!sel) return;
    if (!reply.trim() && nextStatus === sel.status) return toast(L("Write a reply or change the status.", "जवाब लिखें या स्थिति बदलें।"), { tone: "error" });
    setBusy(true);
    try {
      await adminService.replyTicket(actor, sel.id, reply, nextStatus);
      toast(L("Reply sent to the publisher (simulated email)", "प्रकाशक को जवाब भेजा (सिम्युलेटेड ईमेल)"));
      setReply("");
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Support", "सपोर्ट")} description={L("Publisher tickets with full conversation. Replies are emailed to the tenant (simulated).", "प्रकाशकों के टिकट और पूरी बातचीत। जवाब टेनेंट को ईमेल होते हैं (सिम्युलेटेड)।")}
        actions={<Select value={filter} onChange={(e) => { setFilter(e.target.value); setSelId(null); }} aria-label={L("Filter tickets", "टिकट छाँटें")} className="w-44">
          <option value="open-pending">{L("Unsolved", "अनसुलझे")}</option><option value="open">{L("Open", "खुले")}</option><option value="pending">{L("Pending", "लंबित")}</option><option value="solved">{L("Solved", "हल")}</option><option value="all">{L("All", "सभी")}</option>
        </Select>} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <Card className="h-fit">
          {list.length === 0 ? <div className="p-5"><EmptyState title={L("No tickets", "कोई टिकट नहीं")} /></div> : (
            <ul className="divide-y divide-line" aria-label={L("Tickets", "टिकट")}>
              {list.map((t) => (
                <li key={t.id}>
                  <button onClick={() => { setSelId(t.id); setNextStatus(t.status === "open" ? "pending" : t.status); }} aria-current={sel?.id === t.id ? "true" : undefined}
                    className={cn("w-full px-4 py-3 text-left hover:bg-surface-2", sel?.id === t.id && "bg-surface-2")}>
                    <span className="flex items-center justify-between gap-2"><span className="font-mono text-xs text-muted">{t.id}</span><Badge tone={prioTone[t.priority]}>{t.priority}</Badge></span>
                    <span className="mt-1 block text-sm font-medium">{t.subject}</span>
                    <span className="mt-1 flex items-center justify-between gap-2 text-xs text-muted"><span className="truncate">{db.tenants.find((x) => x.id === t.tenantId)?.name}</span><StatusBadge status={t.status} /></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        {sel && (
          <Card>
            <CardHeader title={`${sel.id} · ${sel.subject}`} description={<Link href={`/admin/tenants/${sel.tenantId}`} className="underline">{db.tenants.find((x) => x.id === sel.tenantId)?.name}</Link>}
              action={<div className="flex flex-wrap gap-2">
                <Select value={sel.assignee} onChange={(e) => void adminService.setTicket(sel.id, { assignee: e.target.value }).then(() => toast(L("Assignee updated", "ज़िम्मेदार बदला")))} aria-label={L("Assignee", "ज़िम्मेदार")} className="h-9 w-40">{staff.map((s) => <option key={s}>{s}</option>)}</Select>
                <Select value={sel.priority} onChange={(e) => void adminService.setTicket(sel.id, { priority: e.target.value as SupportTicket["priority"] }).then(() => toast(L("Priority updated", "प्राथमिकता बदली")))} aria-label={L("Priority", "प्राथमिकता")} className="h-9 w-32">{(["low", "normal", "high", "urgent"] as const).map((p) => <option key={p}>{p}</option>)}</Select>
              </div>} />
            <CardBody>
              <ol className="space-y-4">
                {sel.messages.map((m, i) => {
                  const staffMsg = staff.includes(m.from);
                  return (
                    <li key={i} className={cn("flex gap-3", staffMsg && "flex-row-reverse text-right")}>
                      <Avatar name={m.from} hue={staffMsg ? 220 : 20} size={32} />
                      <div className={cn("max-w-[85%] rounded-xl px-4 py-2 text-sm", staffMsg ? "bg-navy text-white" : "bg-surface-2")}>
                        <p className="text-xs font-semibold opacity-80">{m.from} · {dateFmt(m.at, true)}</p>
                        <p className="whitespace-pre-wrap text-left">{m.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <div className="mt-6 space-y-3 border-t border-line pt-4">
                <Field label={L("Reply", "जवाब")} htmlFor="tk-reply"><Textarea id="tk-reply" value={reply} onChange={(e) => setReply(e.target.value)} placeholder={L("Hi, we checked your account and…", "नमस्ते, हमने आपका खाता जाँचा और…")} /></Field>
                <div className="flex flex-wrap items-end gap-3">
                  <Field label={L("Set status", "स्थिति")} htmlFor="tk-status" className="w-40">
                    <Select id="tk-status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value as SupportTicket["status"])}><option value="open">open</option><option value="pending">pending</option><option value="solved">solved</option></Select>
                  </Field>
                  <Button onClick={() => void send()} loading={busy}>{L("Send reply", "जवाब भेजें")}</Button>
                </div>
              </div>
            </CardBody>
          </Card>
        )}
      </div>
    </>
  );
}
