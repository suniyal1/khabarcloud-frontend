"use client";

import { useQuery } from "@khabarcloud/api-client";
import { Card, EmptyState, Table, Td, Th } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, inr, dateFmt } from "@/lib/i18n";

export default function PaymentsPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const payments = useQuery((db) => db.payments.filter((p) => p.tenantId === tid).sort((a, b) => b.at.localeCompare(a.at)), [tid]);
  return (
    <Card>
      {payments.length ? (
        <Table caption={L("Payment history", "भुगतान इतिहास")}>
          <thead><tr><Th>{L("Date", "तिथि")}</Th><Th>{L("Method", "तरीका")}</Th><Th>{L("Reference", "संदर्भ")}</Th><Th className="text-right">{L("Amount", "राशि")}</Th><Th>{L("Status", "स्थिति")}</Th></tr></thead>
          <tbody>{payments.map((p) => (
            <tr key={p.id}><Td>{dateFmt(p.at, true)}</Td><Td>{p.method}</Td><Td className="font-mono text-xs">{p.reference}</Td><Td className="text-right tabular-nums">{inr(p.amount)}</Td><Td><StatusBadge status={p.status} /></Td></tr>
          ))}</tbody>
        </Table>
      ) : <div className="p-5"><EmptyState title={L("No payments yet", "अभी कोई भुगतान नहीं")} /></div>}
    </Card>
  );
}
