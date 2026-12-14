"use client";

import * as React from "react";
import Link from "next/link";
import type { AbuseReport } from "@khabarcloud/mock-data";
import { Button, Card, Dialog, EmptyState, Field, PageHeader, Select, Table, Td, Textarea, Th, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { ReadOnlyNote, useAdmin } from "@/components/business/admin/shell";
import { adminService } from "@/lib/services/admin";
import { useL, dateFmt } from "@/lib/i18n";

const statuses: AbuseReport["status"][] = ["open", "reviewing", "actioned", "dismissed"];

export default function AbusePage() {
  const { db, isSuper, actor } = useAdmin();
  const L = useL();
  const [filter, setFilter] = React.useState("all");
  const [edit, setEdit] = React.useState<AbuseReport | null>(null);
  const [next, setNext] = React.useState<AbuseReport["status"]>("reviewing");
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const list = db.abuse.filter((a) => filter === "all" || a.status === filter);

  const save = async () => {
    if (!edit) return;
    setBusy(true);
    try {
      await adminService.setAbuseStatus(actor, edit.id, next, note.trim());
      toast(L(`${edit.id} marked ${next}`, `${edit.id} की स्थिति बदली`));
      setEdit(null);
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Abuse reports", "दुरुपयोग रिपोर्ट")} description={L("Copyright, spam and illegal-content reports against tenant sites. Suspend a tenant from its detail page.", "टेनेंट साइटों पर कॉपीराइट, स्पैम और अवैध सामग्री की रिपोर्ट। निलंबन टेनेंट पेज से करें।")}
        actions={<Select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={L("Filter by status", "स्थिति से छाँटें")} className="w-44"><option value="all">{L("All statuses", "सभी स्थितियाँ")}</option>{statuses.map((s) => <option key={s} value={s}>{s}</option>)}</Select>} />
      {!isSuper && <div className="mb-4"><ReadOnlyNote /></div>}
      <Card>
        {list.length === 0 ? <div className="p-6"><EmptyState title={L("No reports in this state", "इस स्थिति में कोई रिपोर्ट नहीं")} /></div> : (
          <Table caption={L("Abuse reports", "दुरुपयोग रिपोर्ट")}>
            <thead><tr><Th>ID</Th><Th>{L("Tenant", "टेनेंट")}</Th><Th>{L("Reason", "कारण")}</Th><Th>{L("Reporter", "रिपोर्टर")}</Th><Th>{L("Received", "प्राप्त")}</Th><Th>{L("Status", "स्थिति")}</Th><Th><span className="sr-only">{L("Actions", "कार्रवाई")}</span></Th></tr></thead>
            <tbody>{list.map((a) => {
              const t = db.tenants.find((x) => x.id === a.tenantId);
              return (
                <tr key={a.id}>
                  <Td className="font-mono text-xs">{a.id}</Td>
                  <Td><Link href={`/admin/tenants/${a.tenantId}`} className="font-medium hover:text-brand hover:underline">{t?.name ?? a.tenantId}</Link></Td>
                  <Td className="max-w-xs">{a.reason}<a href={a.url} target="_blank" rel="noreferrer noopener" className="block truncate text-xs text-muted underline">{a.url}</a></Td>
                  <Td className="text-xs">{a.reporter}</Td>
                  <Td>{dateFmt(a.at, true)}</Td>
                  <Td><StatusBadge status={a.status} /></Td>
                  <Td><Button size="sm" variant="outline" disabled={!isSuper} onClick={() => { setEdit(a); setNext(a.status === "open" ? "reviewing" : a.status); setNote(""); }}>{L("Triage", "जाँचें")}</Button></Td>
                </tr>
              );
            })}</tbody>
          </Table>
        )}
      </Card>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={L(`Triage ${edit?.id ?? ""}`, `${edit?.id ?? ""} की जाँच`)} description={edit?.reason}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>{L("Cancel", "रद्द करें")}</Button><Button loading={busy} onClick={() => void save()}>{L("Save", "सहेजें")}</Button></>}>
        <div className="space-y-4">
          <Field label={L("New status", "नई स्थिति")} htmlFor="ab-status">
            <Select id="ab-status" value={next} onChange={(e) => setNext(e.target.value as AbuseReport["status"])}>{statuses.map((s) => <option key={s} value={s}>{s}</option>)}</Select>
          </Field>
          <Field label={L("Internal note (audit log)", "आंतरिक नोट (ऑडिट लॉग)")} htmlFor="ab-note"><Textarea id="ab-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Takedown notice sent to tenant owner" /></Field>
        </div>
      </Dialog>
    </>
  );
}
