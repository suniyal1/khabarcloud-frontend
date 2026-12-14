"use client";

import * as React from "react";
import { Pin, PinOff, Trash2, Send } from "lucide-react";
import type { Article } from "@khabarcloud/mock-data";
import { Badge, Button, Checkbox, Dialog, EmptyState, Field, Textarea, cn, toast } from "@khabarcloud/ui";
import { useL, dateFmt } from "@/lib/i18n";
import { addLiveUpdate, deleteLiveUpdate, togglePinUpdate } from "@/lib/services/content";
import { useRelTime } from "./ui";

type Update = Article["liveUpdates"][number];

/** Compose, pin and delete minute-by-minute updates of a live blog. */
export function LiveUpdatesPanel({ article, editable }: { article: Article; editable: boolean }) {
  const L = useL();
  const rel = useRelTime();
  const [text, setText] = React.useState("");
  const [pinned, setPinned] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [toDelete, setToDelete] = React.useState<Update | null>(null);
  const sorted = [...article.liveUpdates].sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at.localeCompare(a.at));

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 5) { setError(L("Write at least 5 characters", "कम से कम 5 अक्षर लिखें")); return; }
    setError(""); setBusy(true);
    try {
      await addLiveUpdate(article.id, text, pinned);
      setText(""); setPinned(false);
      toast(L("Update posted", "अपडेट पोस्ट हुआ"), { description: article.status === "published" ? L("Readers see it on the next refresh.", "पाठकों को अगले रिफ़्रेश पर दिखेगा।") : L("It goes live when the blog is published.", "ब्लॉग प्रकाशित होने पर दिखेगा।") });
    } catch { toast(L("Could not post update", "अपडेट पोस्ट नहीं हुआ"), { tone: "error" }); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      {editable && (
        <form onSubmit={post} className="space-y-3 rounded-lg border border-line bg-surface-2/40 p-3">
          <Field label={L("New update", "नया अपडेट")} htmlFor={`lu-${article.id}`} error={error} hint={L(`${text.length}/500`, `${text.length}/500`)}>
            <Textarea id={`lu-${article.id}`} value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder={L("e.g. 11:40 — Counting begins at the polytechnic centre…", "जैसे 11:40 — पॉलिटेक्निक केंद्र पर मतगणना शुरू…")} />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Checkbox id={`lu-pin-${article.id}`} checked={pinned} onChange={setPinned} label={L("Pin to top", "ऊपर पिन करें")} />
            <Button type="submit" loading={busy}><Send aria-hidden />{L("Post update", "अपडेट पोस्ट करें")}</Button>
          </div>
        </form>
      )}
      {sorted.length === 0 ? (
        <EmptyState title={L("No updates yet", "अभी कोई अपडेट नहीं")} description={L("Post the first update to start the live coverage.", "लाइव कवरेज शुरू करने के लिए पहला अपडेट पोस्ट करें।")} />
      ) : (
        <ol className="relative space-y-3 border-l-2 border-line pl-4" aria-label={L("Live updates", "लाइव अपडेट")}>
          {sorted.map((u) => (
            <li key={`${u.at}-${u.text.slice(0, 20)}`} className={cn("relative rounded-lg border bg-surface p-3", u.pinned ? "border-amber" : "border-line")}>
              <span className="absolute -left-[23px] top-4 size-3 rounded-full border-2 border-surface bg-brand" aria-hidden />
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <time dateTime={u.at} className="font-semibold text-fg">{dateFmt(u.at, true)}</time>
                <span>({rel(u.at)})</span>
                {u.pinned && <Badge tone="warning"><Pin className="size-3" aria-hidden />{L("Pinned", "पिन")}</Badge>}
              </div>
              <p className="mt-1 text-sm">{u.text}</p>
              {editable && (
                <div className="mt-2 flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => togglePinUpdate(article.id, u).then(() => toast(u.pinned ? L("Unpinned", "पिन हटाया") : L("Pinned to top", "ऊपर पिन किया")))}>
                    {u.pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}{u.pinned ? L("Unpin", "पिन हटाएँ") : L("Pin", "पिन करें")}
                  </Button>
                  <Button size="sm" variant="ghost" className="text-danger" onClick={() => setToDelete(u)}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} title={L("Delete this update?", "यह अपडेट हटाएँ?")} size="sm" description={toDelete?.text}
        footer={<><Button variant="outline" onClick={() => setToDelete(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => { if (toDelete) await deleteLiveUpdate(article.id, toDelete); setToDelete(null); toast(L("Update deleted", "अपडेट हटाया")); }}>{L("Delete", "हटाएँ")}</Button></>} />
    </div>
  );
}
