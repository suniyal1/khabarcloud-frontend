"use client";

import * as React from "react";
import { Download, Lock, Search } from "lucide-react";
import { csv } from "@khabarcloud/mock-data";
import { Button, Card, EmptyState, Input, PageHeader, Select, Table, Td, Th, toast } from "@khabarcloud/ui";
import { useAdmin } from "@/components/business/admin/shell";
import { useL, dateFmt, downloadText } from "@/lib/i18n";

export default function AuditLog() {
  const { db } = useAdmin();
  const L = useL();
  const [q, setQ] = React.useState("");
  const [actor, setActor] = React.useState("all");
  const [area, setArea] = React.useState("all");
  const actors = [...new Set(db.audit.map((a) => a.actor))];
  const areas = [...new Set(db.audit.map((a) => a.action.split(".")[0]!))];
  const needle = q.trim().toLowerCase();
  const list = db.audit.filter((a) => (actor === "all" || a.actor === actor) && (area === "all" || a.action.startsWith(area + ".")) &&
    (!needle || `${a.action} ${a.target} ${a.reason ?? ""} ${a.ip}`.toLowerCase().includes(needle)));

  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Audit log", "ऑडिट लॉग")}
        description={L("Append-only record of security-relevant actions. Entries cannot be edited or deleted; retained 180 days (CERT-In).", "सुरक्षा से जुड़ी कार्रवाइयों का केवल-जोड़ने-योग्य रिकॉर्ड। प्रविष्टियाँ बदली या हटाई नहीं जा सकतीं; 180 दिन रखी जाती हैं।")}
        actions={<Button variant="outline" disabled={!list.length} onClick={() => { downloadText("audit-log.csv", csv(list.map((a) => ({ at: a.at, actor: a.actor, action: a.action, target: a.target, reason: a.reason ?? "", ip: a.ip })))); toast(L("Audit CSV exported", "ऑडिट CSV डाउनलोड")); }}><Download aria-hidden />CSV</Button>} />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted" aria-hidden />
            <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" placeholder={L("Search target, reason or IP", "लक्ष्य, कारण या IP खोजें")} aria-label={L("Search audit log", "ऑडिट लॉग खोजें")} />
          </div>
          <Select value={actor} onChange={(e) => setActor(e.target.value)} aria-label={L("Filter by actor", "व्यक्ति से छाँटें")} className="sm:w-48"><option value="all">{L("All actors", "सभी व्यक्ति")}</option>{actors.map((a) => <option key={a}>{a}</option>)}</Select>
          <Select value={area} onChange={(e) => setArea(e.target.value)} aria-label={L("Filter by action type", "कार्रवाई प्रकार से छाँटें")} className="sm:w-48"><option value="all">{L("All actions", "सभी कार्रवाइयाँ")}</option>{areas.map((a) => <option key={a}>{a}</option>)}</Select>
        </div>
        <p className="flex items-center gap-2 border-b border-line bg-surface-2/60 px-4 py-2 text-xs text-muted"><Lock className="size-3.5" aria-hidden />{L(`${list.length} entries · read-only · hash-chained in production`, `${list.length} प्रविष्टियाँ · केवल पढ़ने योग्य`)}</p>
        {list.length === 0 ? <div className="p-6"><EmptyState title={L("No entries match", "कोई प्रविष्टि नहीं मिली")} /></div> : (
          <Table caption={L("Audit entries", "ऑडिट प्रविष्टियाँ")} className="font-mono text-xs">
            <thead><tr><Th>{L("Time (IST)", "समय (IST)")}</Th><Th>{L("Actor", "व्यक्ति")}</Th><Th>{L("Action", "कार्रवाई")}</Th><Th>{L("Target", "लक्ष्य")}</Th><Th>{L("Reason", "कारण")}</Th><Th>IP</Th></tr></thead>
            <tbody>{list.map((a) => (
              <tr key={a.id}>
                <Td className="whitespace-nowrap">{dateFmt(a.at, true)}</Td>
                <Td className="whitespace-nowrap">{a.actor}</Td>
                <Td className={a.action.startsWith("impersonation") || a.action.includes("suspend") ? "font-semibold text-danger" : "font-semibold"}>{a.action}</Td>
                <Td>{a.target}</Td>
                <Td className="text-muted">{a.reason ?? "—"}</Td>
                <Td className="whitespace-nowrap">{a.ip}</Td>
              </tr>
            ))}</tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
