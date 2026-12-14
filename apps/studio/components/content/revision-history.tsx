"use client";

import * as React from "react";
import { History, RotateCcw } from "lucide-react";
import type { Article, Revision } from "@khabarcloud/mock-data";
import { useDb } from "@khabarcloud/api-client";
import { Button, Card, CardBody, CardHeader, EmptyState, Field, Select, cn } from "@khabarcloud/ui";
import { useL, dateFmt } from "@/lib/i18n";
import { htmlToText, wordDiff, type DiffPart } from "./diff";
import { useRelTime } from "./ui";

const CURRENT = "__current";

function Side({ parts, show, label }: { parts: DiffPart[]; show: "del" | "add"; label: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-line bg-surface p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <div className="whitespace-pre-wrap break-words text-sm leading-7">
        {parts.filter((p) => p.op === "same" || p.op === show).map((p, i) =>
          p.op === "same" ? <span key={i}>{p.text}</span>
            : show === "del" ? <del key={i} className="rounded bg-red-100 px-0.5 text-red-900 decoration-red-500 dark:bg-red-950 dark:text-red-200">{p.text}</del>
              : <ins key={i} className="rounded bg-green-100 px-0.5 text-green-900 no-underline dark:bg-green-950 dark:text-green-200">{p.text}</ins>)}
      </div>
    </div>
  );
}

/** Revision list plus a side-by-side, word-level comparison of any two versions. */
export function RevisionHistory({ article, current, editable, onRestore }: { article: Article; current: { title: string; bodyHtml: string }; editable: boolean; onRestore: (r: Revision) => void }) {
  const L = useL();
  const rel = useRelTime();
  const db = useDb();
  const revs = article.revisions;
  const [left, setLeft] = React.useState(revs[1]?.id ?? revs[0]?.id ?? CURRENT);
  const [right, setRight] = React.useState(CURRENT);
  if (!revs.length) return <EmptyState icon={<History />} title={L("No revisions yet", "अभी कोई संशोधन नहीं")} description={L("Every manual save and workflow step adds one.", "हर सेव और वर्कफ़्लो बदलाव से एक संशोधन जुड़ता है।")} />;

  const pick = (rid: string) => (rid === CURRENT ? { title: current.title, bodyHtml: current.bodyHtml } : revs.find((r) => r.id === rid) ?? { title: "", bodyHtml: "" });
  const a = pick(left), b = pick(right);
  const titleDiff = wordDiff(a.title, b.title);
  const bodyDiff = wordDiff(htmlToText(a.bodyHtml), htmlToText(b.bodyHtml));
  const added = bodyDiff.filter((p) => p.op === "add").reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
  const removed = bodyDiff.filter((p) => p.op === "del").reduce((n, p) => n + p.text.split(/\s+/).filter(Boolean).length, 0);
  const who = (uid: string) => db.users.find((u) => u.id === uid)?.name ?? L("Unknown", "अज्ञात");
  const label = (rid: string) => (rid === CURRENT ? L("Current editor copy", "एडिटर की मौजूदा प्रति") : (() => { const r = revs.find((x) => x.id === rid); return r ? `${dateFmt(r.at, true)} — ${r.note}` : ""; })());
  const options = [<option key={CURRENT} value={CURRENT}>{label(CURRENT)}</option>, ...revs.map((r) => <option key={r.id} value={r.id}>{label(r.id)}</option>)];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={L("Compare versions", "संस्करणों की तुलना")} description={L(`${added} words added, ${removed} removed`, `${added} शब्द जुड़े, ${removed} हटे`)} />
        <CardBody className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={L("Older version", "पुराना संस्करण")} htmlFor="rev-left"><Select id="rev-left" value={left} onChange={(e) => setLeft(e.target.value)}>{options}</Select></Field>
            <Field label={L("Newer version", "नया संस्करण")} htmlFor="rev-right"><Select id="rev-right" value={right} onChange={(e) => setRight(e.target.value)}>{options}</Select></Field>
          </div>
          <p className="text-xs text-muted">
            <del className="rounded bg-red-100 px-1 text-red-900 dark:bg-red-950 dark:text-red-200">{L("removed", "हटाया")}</del>{" "}
            <ins className="rounded bg-green-100 px-1 text-green-900 no-underline dark:bg-green-950 dark:text-green-200">{L("added", "जोड़ा")}</ins>
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <Side parts={titleDiff} show="del" label={L("Headline — older", "शीर्षक — पुराना")} />
            <Side parts={titleDiff} show="add" label={L("Headline — newer", "शीर्षक — नया")} />
            <Side parts={bodyDiff} show="del" label={L("Story — older", "ख़बर — पुरानी")} />
            <Side parts={bodyDiff} show="add" label={L("Story — newer", "ख़बर — नई")} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={L("Revisions", "संशोधन")} description={L(`${revs.length} saved versions, newest first`, `${revs.length} सेव संस्करण, नए पहले`)} />
        <ol className="divide-y divide-line">
          {revs.map((r, i) => (
            <li key={r.id} className={cn("flex flex-wrap items-center gap-3 px-5 py-3", (r.id === left || r.id === right) && "bg-surface-2/60")}>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{r.note}{i === 0 && <span className="ml-2 text-xs text-muted">({L("latest", "नवीनतम")})</span>}</p>
                <p className="text-xs text-muted">{who(r.byUserId)} · <time dateTime={r.at}>{dateFmt(r.at, true)}</time> ({rel(r.at)})</p>
                <p className="mt-0.5 line-clamp-1 text-xs">{r.title}</p>
              </div>
              <div className="flex gap-1">
                <Button type="button" size="sm" variant="outline" onClick={() => { setLeft(r.id); setRight(CURRENT); }}>{L("Compare with current", "मौजूदा से तुलना")}</Button>
                {editable && <Button type="button" size="sm" variant="ghost" onClick={() => onRestore(r)}><RotateCcw aria-hidden />{L("Restore", "बहाल करें")}</Button>}
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
