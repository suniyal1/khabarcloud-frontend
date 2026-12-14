"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Eye, PenSquare, Plus, RefreshCw, Settings2 } from "lucide-react";
import { useDb } from "@khabarcloud/api-client";
import { editions as editionsOf, type Edition } from "@khabarcloud/mock-data";
import { Badge, Button, Card, EmptyState, Field, PageHeader, Select, Table, Td, Th, buttonVariants, toast, type BadgeTone } from "@khabarcloud/ui";
import { NoAccess } from "@/components/shell";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt, num } from "@/lib/i18n";
import type { EditionX } from "@/lib/services/epaper";
import { CreateEditionDialog } from "@/components/editors/epaper/create-edition";
import { runRenderJob } from "@/components/editors/epaper/render-job";

export default function EditionsPage() {
  const L = useL();
  const db = useDb();
  const { tenant, can } = useCurrent();
  const [kind, setKind] = React.useState<"all" | "newspaper" | "magazine">("all");
  const [zone, setZone] = React.useState("all");
  const [status, setStatus] = React.useState<"all" | Edition["status"]>("all");
  const [creating, setCreating] = React.useState(false);
  const [retrying, setRetrying] = React.useState<string | null>(null);
  if (!can("epaper.design") && !can("epaper.publish")) return <NoAccess need="epaper.design" />;
  if (!tenant) return null;

  const pubs = db.publications.filter((p) => p.tenantId === tenant.id);
  const zones = db.zones.filter((z) => pubs.some((p) => p.id === z.publicationId));
  const rows = editionsOf(db, tenant.id).filter((e) =>
    (kind === "all" || pubs.find((p) => p.id === e.publicationId)?.kind === kind) && (zone === "all" || e.zoneId === zone) && (status === "all" || e.status === status));
  const tone: Record<Edition["status"], BadgeTone> = { draft: "neutral", rendering: "info", published: "success", failed: "danger" };
  const label = (s: Edition["status"]) => ({ draft: L("Draft", "ड्राफ़्ट"), rendering: L("Rendering…", "रेंडर हो रहा…"), published: L("Published", "प्रकाशित"), failed: L("Failed", "विफल") })[s];

  const retry = async (e: Edition) => {
    setRetrying(e.id);
    try {
      await runRenderJob(e.id, 1, e.pageCount, () => {});
      toast(L("Render finished — edition published", "रेंडर पूरा — संस्करण प्रकाशित"));
    } finally { setRetrying(null); }
  };

  return (
    <>
      <PageHeader eyebrow={L("Design", "डिज़ाइन")} title={L("E-paper & magazine", "ई-पेपर व पत्रिका")}
        description={L("Daily editions, city editions and weekend magazines. Shared pages render once; each city edition replaces only its local pages.", "दैनिक, शहर संस्करण और साप्ताहिक पत्रिका। साझा पेज एक बार रेंडर; हर शहर संस्करण केवल अपने स्थानीय पेज बदलता है।")}
        actions={<>
          <Link href="/epaper/settings" className={buttonVariants({ variant: "outline" })}><Settings2 />{L("Sections & zones", "सेक्शन व ज़ोन")}</Link>
          {can("epaper.design") && <Button onClick={() => setCreating(true)}><Plus />{L("Create edition", "नया संस्करण")}</Button>}
        </>} />

      <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <Field label={L("Publication", "प्रकाशन")} htmlFor="f-kind"><Select id="f-kind" value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}><option value="all">{L("All", "सभी")}</option><option value="newspaper">{L("Newspaper", "अख़बार")}</option><option value="magazine">{L("Magazine", "पत्रिका")}</option></Select></Field>
        <Field label={L("Zone", "ज़ोन")} htmlFor="f-zone"><Select id="f-zone" value={zone} onChange={(e) => setZone(e.target.value)}><option value="all">{L("All zones", "सभी ज़ोन")}</option>{zones.map((z) => <option key={z.id} value={z.id}>{z.name} · {z.kind}</option>)}</Select></Field>
        <Field label={L("Status", "स्थिति")} htmlFor="f-status"><Select id="f-status" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}><option value="all">{L("All", "सभी")}</option>{(["draft", "rendering", "published", "failed"] as const).map((s) => <option key={s} value={s}>{label(s)}</option>)}</Select></Field>
      </Card>

      {!rows.length ? (
        <EmptyState icon={<BookOpen />} title={L("No editions match these filters", "इन फ़िल्टर से कोई संस्करण नहीं")} action={<Button variant="outline" onClick={() => { setKind("all"); setZone("all"); setStatus("all"); }}>{L("Clear filters", "फ़िल्टर हटाएँ")}</Button>} />
      ) : (
        <Card>
          <Table caption={L("Editions", "संस्करण")}>
            <thead><tr><Th>{L("Date", "तारीख़")}</Th><Th>{L("Edition", "संस्करण")}</Th><Th>{L("Zone", "ज़ोन")}</Th><Th>{L("Pages", "पेज")}</Th><Th>{L("Status", "स्थिति")}</Th><Th>{L("Reads", "पाठ")}</Th><Th><span className="sr-only">{L("Actions", "कार्रवाई")}</span></Th></tr></thead>
            <tbody>
              {rows.map((e) => {
                const pub = pubs.find((p) => p.id === e.publicationId);
                const z = db.zones.find((x) => x.id === e.zoneId);
                return (
                  <tr key={e.id}>
                    <Td className="whitespace-nowrap tabular-nums">{dateFmt(`${e.date}T06:00:00+05:30`)}</Td>
                    <Td><p className="font-medium">{e.title}</p><p className="text-xs text-muted">{pub?.name} · {pub?.kind === "magazine" ? L("Magazine", "पत्रिका") : L("Newspaper", "अख़बार")}</p></Td>
                    <Td>{z?.name ?? "—"}</Td>
                    <Td className="tabular-nums">{e.pageCount}</Td>
                    <Td>
                      <Badge tone={tone[e.status]}>{label(e.status)}</Badge>
                      {e.status === "failed" && <p className="mt-1 text-xs text-danger">{(e as EditionX).renderError ?? L("Render worker timed out on page 7", "रेंडर वर्कर पेज 7 पर रुक गया")}</p>}
                    </Td>
                    <Td className="tabular-nums">{num(e.reads)}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        {e.status === "failed" && can("epaper.publish") && <Button size="sm" variant="outline" loading={retrying === e.id} onClick={() => retry(e)}><RefreshCw />{L("Retry", "फिर से")}</Button>}
                        <Link href={`/epaper/${e.id}/preview`} className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label={`${L("Preview", "प्रीव्यू")} ${e.title}`}><Eye /></Link>
                        {can("epaper.design") && <Link href={`/epaper/${e.id}/edit`} className={buttonVariants({ size: "sm" })}><PenSquare />{L("Edit", "संपादित")}</Link>}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
      )}
      {creating && <CreateEditionDialog open={creating} onOpenChange={setCreating} />}
    </>
  );
}
