"use client";

import * as React from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Lock, LockOpen, Trash2, X, Vote } from "lucide-react";
import type { Poll } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, Dialog, EmptyState, Field, Input, PageHeader, Textarea, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, num, dateFmt } from "@/lib/i18n";
import { NoAccess } from "@/components/shell";
import { fromLocalInput, toLocalInput, useRelTime } from "@/components/content/ui";
import { deletePoll, savePoll, setPollStatus, stamp } from "@/lib/services/content";

const pollSchema = z.object({
  question: z.string().trim().min(10, "Ask a full question (10+ characters)").max(200),
  options: z.array(z.object({ id: z.string().optional(), label: z.string().trim().min(1, "Option cannot be empty").max(80) })).min(2, "Add at least 2 options").max(6),
  endsAt: z.string().min(1, "Pick a closing time").refine((v) => Date.parse(v) > Date.parse(stamp()), "Closing time must be in the future"),
});
type PollForm = z.infer<typeof pollSchema>;

function PollEditor({ tenantId, poll, open, onOpenChange }: { tenantId: string; poll: Poll | null; open: boolean; onOpenChange: (o: boolean) => void }) {
  const L = useL();
  const defaults = (): PollForm => poll
    ? { question: poll.question, options: poll.options.map((o) => ({ id: o.id, label: o.label })), endsAt: poll.endsAt }
    : { question: "", options: [{ label: "" }, { label: "" }], endsAt: new Date(Date.parse(stamp()) + 3 * 86_400_000).toISOString() };
  const { register, control, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm<PollForm>({ resolver: zodResolver(pollSchema), defaultValues: defaults() });
  const { fields, append, remove } = useFieldArray({ control, name: "options" });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (open) reset(defaults()); }, [open, poll?.id]);
  const hasVotes = !!poll && poll.options.some((o) => o.votes > 0);
  const submit = handleSubmit(async (v) => {
    await savePoll(tenantId, poll?.id ?? null, v);
    toast(poll ? L("Poll updated", "जनमत अपडेट हुआ") : L("Poll created", "जनमत बनाया गया"), { description: poll ? undefined : L("Add it to the home page from the website builder.", "वेबसाइट बिल्डर से होम पेज पर जोड़ें।") });
    onOpenChange(false);
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={poll ? L("Edit poll", "जनमत संपादित करें") : L("New poll", "नया जनमत")} size="lg"
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={submit} loading={isSubmitting}>{L("Save poll", "जनमत सेव करें")}</Button></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={L("Question", "प्रश्न")} htmlFor="pq" required error={errors.question?.message}>
          <Textarea id="pq" rows={2} className="min-h-0" aria-invalid={!!errors.question} {...register("question")} />
        </Field>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-sm font-medium">{L("Options", "विकल्प")} <span className="text-muted">(2–6)</span></legend>
          {hasVotes && <p className="text-xs text-muted">{L("Votes are kept for existing options. Removing an option deletes its votes.", "मौजूदा विकल्पों के वोट बने रहेंगे। विकल्प हटाने पर उसके वोट हट जाएँगे।")}</p>}
          {fields.map((f, i) => (
            <div key={f.id}>
              <div className="flex gap-2">
                <Input aria-label={L(`Option ${i + 1}`, `विकल्प ${i + 1}`)} aria-invalid={!!errors.options?.[i]?.label} {...register(`options.${i}.label`)} />
                <Button type="button" variant="ghost" size="icon" disabled={fields.length <= 2} onClick={() => remove(i)} aria-label={L(`Remove option ${i + 1}`, `विकल्प ${i + 1} हटाएँ`)}><X /></Button>
              </div>
              {errors.options?.[i]?.label && <p className="mt-1 text-xs text-danger" role="alert">{errors.options[i]!.label!.message}</p>}
            </div>
          ))}
          {errors.options?.root && <p className="text-xs text-danger" role="alert">{errors.options.root.message}</p>}
          <Button type="button" variant="outline" size="sm" disabled={fields.length >= 6} onClick={() => append({ label: "" })}><Plus aria-hidden />{L("Add option", "विकल्प जोड़ें")}</Button>
        </fieldset>
        <Field label={L("Closes at (IST)", "समाप्ति (IST)")} htmlFor="pe" required error={errors.endsAt?.message}>
          <Input id="pe" type="datetime-local" value={toLocalInput(watch("endsAt"))} onChange={(e) => setValue("endsAt", fromLocalInput(e.target.value) ?? "", { shouldValidate: true })} />
        </Field>
      </form>
    </Dialog>
  );
}

export default function PollsPage() {
  const { db, tenant, can } = useCurrent();
  const L = useL();
  const rel = useRelTime();
  const [editing, setEditing] = React.useState<Poll | null>(null);
  const [open, setOpen] = React.useState(false);
  const [toDelete, setToDelete] = React.useState<Poll | null>(null);
  if (!tenant) return null;
  if (!can("articles.write")) return <NoAccess need="articles.write" />;
  const polls = db.polls.filter((p) => p.tenantId === tenant.id);
  const canManage = can("articles.publish");

  return (
    <>
      <PageHeader title={L("Polls", "जनमत")} description={L("Ask readers a question and watch results come in.", "पाठकों से सवाल पूछें और नतीजे देखें।")}
        actions={canManage && <Button onClick={() => { setEditing(null); setOpen(true); }}><Plus aria-hidden />{L("New poll", "नया जनमत")}</Button>} />
      {!canManage && <p className="mb-4 text-sm text-muted">{L("Reporters can view results; editors create and close polls.", "संवाददाता नतीजे देख सकते हैं; संपादक जनमत बनाते और बंद करते हैं।")}</p>}
      {polls.length === 0 ? (
        <EmptyState icon={<Vote />} title={L("No polls yet", "अभी कोई जनमत नहीं")} description={L("Polls drive repeat visits — try one on a civic issue.", "जनमत से पाठक बार-बार आते हैं — किसी नागरिक मुद्दे पर आज़माएँ।")} />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {polls.map((p) => {
            const total = p.options.reduce((n, o) => n + o.votes, 0);
            const lead = Math.max(...p.options.map((o) => o.votes));
            return (
              <Card key={p.id}>
                <CardBody>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-semibold leading-snug">{p.question}</h2>
                    <Badge tone={p.status === "open" ? "success" : "neutral"}>{p.status === "open" ? L("Open", "खुला") : L("Closed", "बंद")}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted">{L(`${num(total)} votes`, `${num(total)} वोट`)} · {p.status === "open" ? L(`closes ${dateFmt(p.endsAt, true)} (${rel(p.endsAt)})`, `${dateFmt(p.endsAt, true)} को बंद (${rel(p.endsAt)})`) : L(`ended ${dateFmt(p.endsAt)}`, `${dateFmt(p.endsAt)} को समाप्त`)}</p>
                  <ul className="mt-4 space-y-3">
                    {p.options.map((o) => {
                      const pct = total ? (o.votes / total) * 100 : 0;
                      return (
                        <li key={o.id}>
                          <div className="mb-1 flex justify-between gap-2 text-sm"><span className={o.votes === lead && total ? "font-semibold" : ""}>{o.label}</span><span className="tabular-nums text-muted">{pct.toFixed(0)}% · {num(o.votes)}</span></div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${o.label}: ${pct.toFixed(0)}%`}>
                            <div className={o.votes === lead && total ? "h-full bg-brand" : "h-full bg-navy/60 dark:bg-slate-500"} style={{ width: `${pct}%` }} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  {canManage && (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
                      <Button size="sm" variant="outline" onClick={() => { setEditing(p); setOpen(true); }}><Pencil aria-hidden />{L("Edit", "संपादित")}</Button>
                      {p.status === "open"
                        ? <Button size="sm" variant="outline" onClick={() => setPollStatus(p.id, "closed").then(() => toast(L("Poll closed", "जनमत बंद")))}><Lock aria-hidden />{L("Close poll", "बंद करें")}</Button>
                        : <Button size="sm" variant="outline" onClick={() => { if (Date.parse(p.endsAt) <= Date.parse(stamp())) { setEditing(p); setOpen(true); toast(L("Set a new closing time to reopen", "दोबारा खोलने के लिए नई समाप्ति तय करें"), { tone: "info" }); } else setPollStatus(p.id, "open").then(() => toast(L("Poll reopened", "जनमत फिर खुला"))); }}><LockOpen aria-hidden />{L("Reopen", "फिर खोलें")}</Button>}
                      <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(p)}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>
                    </div>
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
      <PollEditor tenantId={tenant.id} poll={editing} open={open} onOpenChange={setOpen} />
      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} size="sm" title={L("Delete this poll?", "यह जनमत हटाएँ?")} description={toDelete?.question}
        footer={<><Button variant="outline" onClick={() => setToDelete(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => { if (toDelete) await deletePoll(toDelete.id); setToDelete(null); toast(L("Poll deleted", "जनमत हटाया")); }}>{L("Delete", "हटाएँ")}</Button></>} />
    </>
  );
}
