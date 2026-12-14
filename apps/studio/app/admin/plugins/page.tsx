"use client";

import * as React from "react";
import { Star } from "lucide-react";
import type { PluginDef } from "@khabarcloud/mock-data";
import { Badge, Button, Card, Dialog, Field, PageHeader, Select, Table, Td, Textarea, Th, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { ReadOnlyNote, useAdmin } from "@/components/business/admin/shell";
import { adminService, reviewStatusOf, type PluginX } from "@/lib/services/admin";
import { useL, num } from "@/lib/i18n";

export default function PluginReview() {
  const { db, isSuper, actor } = useAdmin();
  const L = useL();
  const [level, setLevel] = React.useState("marketplace");
  const [review, setReview] = React.useState<{ p: PluginDef; decision: "approved" | "rejected" } | null>(null);
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const list = db.plugins.filter((p) => level === "all" || p.level === level);
  const pending = db.plugins.filter((p) => reviewStatusOf(p) === "pending").length;

  const submit = async () => {
    if (!review) return;
    if (review.decision === "rejected" && note.trim().length < 5) return toast(L("Explain the rejection to the developer.", "डेवलपर को अस्वीकृति का कारण बताएँ।"), { tone: "error" });
    setBusy(true);
    try {
      await adminService.reviewPlugin(actor, review.p.code, review.decision, note.trim());
      toast(review.decision === "approved" ? L("Listed in the marketplace", "मार्केटप्लेस में सूचीबद्ध") : L("Plugin rejected", "प्लगइन अस्वीकृत"));
      setReview(null);
    } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader eyebrow={L("Platform", "प्लेटफ़ॉर्म")} title={L("Plugin catalog & review", "प्लगइन कैटलॉग व समीक्षा")}
        description={L(`Marketplace plugins pass code review and automated checks (bundle ≤ 250 KB, permissions match manifest, CSP clean) before listing. ${pending} waiting.`, `मार्केटप्लेस प्लगइन सूचीबद्ध होने से पहले कोड समीक्षा और स्वचालित जाँच से गुज़रते हैं। ${pending} प्रतीक्षा में।`)}
        actions={<Select value={level} onChange={(e) => setLevel(e.target.value)} aria-label={L("Plugin level", "प्लगइन स्तर")} className="w-44">
          <option value="marketplace">{L("Marketplace", "मार्केटप्लेस")}</option><option value="private">{L("Private", "निजी")}</option><option value="built-in">{L("Built-in", "बिल्ट-इन")}</option><option value="all">{L("All", "सभी")}</option>
        </Select>} />
      {!isSuper && <div className="mb-4"><ReadOnlyNote /></div>}
      <Card>
        <Table caption={L("Plugins", "प्लगइन")}>
          <thead><tr><Th>{L("Plugin", "प्लगइन")}</Th><Th>{L("Publisher", "प्रकाशक")}</Th><Th>{L("Permissions", "अनुमतियाँ")}</Th><Th>{L("Min plan", "न्यूनतम प्लान")}</Th><Th className="text-right">{L("Installs", "इंस्टॉल")}</Th><Th>{L("Review", "समीक्षा")}</Th><Th><span className="sr-only">{L("Actions", "कार्रवाई")}</span></Th></tr></thead>
          <tbody>{list.map((p) => {
            const rs = reviewStatusOf(p);
            return (
              <tr key={p.code}>
                <Td><span className="font-medium">{p.name}</span> <span className="text-xs text-muted">v{p.version}</span><span className="block text-xs text-muted">{p.description}</span>{(p as PluginX).reviewNote && <span className="block text-xs italic text-muted">“{(p as PluginX).reviewNote}”</span>}</Td>
                <Td>{p.publisher}</Td>
                <Td><span className="flex flex-wrap gap-1">{p.permissions.map((x) => <Badge key={x} className="font-mono">{x}</Badge>)}</span></Td>
                <Td className="capitalize">{p.minPlan}</Td>
                <Td className="text-right tabular-nums">{num(p.installs)}{p.rating > 0 && <span className="block text-xs text-muted"><Star className="inline size-3" aria-hidden /> {p.rating}</span>}</Td>
                <Td><StatusBadge status={rs} /></Td>
                <Td>{p.level !== "built-in" && (
                  <span className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={!isSuper || rs === "approved"} onClick={() => { setNote(""); setReview({ p, decision: "approved" }); }}>{L("Approve", "स्वीकृत")}</Button>
                    <Button size="sm" variant="ghost" disabled={!isSuper || rs === "rejected"} onClick={() => { setNote(""); setReview({ p, decision: "rejected" }); }}>{L("Reject", "अस्वीकृत")}</Button>
                  </span>
                )}</Td>
              </tr>
            );
          })}</tbody>
        </Table>
      </Card>
      <Dialog open={!!review} onOpenChange={(o) => !o && setReview(null)} title={review?.decision === "approved" ? L(`Approve ${review?.p.name}`, `${review?.p.name} स्वीकृत करें`) : L(`Reject ${review?.p.name ?? ""}`, `${review?.p.name ?? ""} अस्वीकृत करें`)}
        footer={<><Button variant="ghost" onClick={() => setReview(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant={review?.decision === "rejected" ? "danger" : "primary"} loading={busy} onClick={() => void submit()}>{L("Confirm", "पुष्टि करें")}</Button></>}>
        <ul className="mb-4 space-y-1 text-sm">
          <li>✓ {L("Bundle size within 250 KB budget", "बंडल 250 KB सीमा में")}</li>
          <li>✓ {L("Runs only in sandboxed iframe on plugin origin", "सिर्फ़ सैंडबॉक्स iframe में चलता है")}</li>
          <li>✓ {L("Requested permissions:", "माँगी गई अनुमतियाँ:")} <code className="text-xs">{review?.p.permissions.join(", ")}</code></li>
        </ul>
        <Field label={L("Note to developer", "डेवलपर के लिए नोट")} htmlFor="rv-note" required={review?.decision === "rejected"}><Textarea id="rv-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={review?.decision === "rejected" ? "Requests readers:none but calls articles.list; fix manifest" : "Looks good"} /></Field>
      </Dialog>
    </>
  );
}
