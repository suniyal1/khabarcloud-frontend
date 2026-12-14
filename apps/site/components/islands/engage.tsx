"use client";

import * as React from "react";
import { Mail, CheckCircle2, Vote } from "lucide-react";

type Locale = "hi" | "en";
const pick = (l: Locale) => (hi: string, en: string) => (l === "hi" ? hi : en);

const Simulated = ({ locale }: { locale: Locale }) => (
  <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-[11px] text-amber-800"><span aria-hidden>●</span>{locale === "hi" ? "स्थानीय सिमुलेशन — कुछ भी सर्वर पर नहीं भेजा गया" : "Simulated locally — nothing was sent to a server"}</p>
);

/** Reader poll: one vote per browser (localStorage), results shown after voting. */
export function PollIsland({ poll, locale }: { poll: { id: string; question: string; status: "open" | "closed"; options: { id: string; label: string; votes: number }[] }; locale: Locale }) {
  const L = pick(locale);
  const key = `kc-poll-${poll.id}`;
  const [voted, setVoted] = React.useState<string | null>(null);
  const [choice, setChoice] = React.useState("");
  const [error, setError] = React.useState("");
  // Browser-only storage is read after hydration so server and client HTML match.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => { setVoted(localStorage.getItem(key)); }, [key]);
  const closed = poll.status === "closed";
  const options = poll.options.map((o) => ({ ...o, votes: o.votes + (voted === o.id ? 1 : 0) }));
  const total = options.reduce((s, o) => s + o.votes, 0);
  const showResults = !!voted || closed;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!choice) { setError(L("कृपया एक विकल्प चुनें।", "Please pick an option.")); return; }
    try { localStorage.setItem(key, choice); } catch { /* storage blocked: still show results for this view */ }
    setVoted(choice);
    setError("");
  }

  return (
    <div className="rounded-[var(--kc-radius)] border border-line bg-surface p-4">
      <p className="mb-3 flex items-center gap-2 text-sm font-bold"><Vote className="size-4 text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]" aria-hidden />{L("जनमत", "Poll")}{closed && <span className="rounded bg-surface-2 px-1.5 text-[10px] font-semibold text-muted">{L("समाप्त", "Closed")}</span>}</p>
      {showResults ? (
        <div>
          <p className="mb-3 text-sm font-semibold">{poll.question}</p>
          <ul className="space-y-2">
            {options.map((o) => {
              const pct = total ? Math.round((o.votes / total) * 100) : 0;
              return (
                <li key={o.id} className="relative overflow-hidden rounded border border-line text-sm">
                  <span className="absolute inset-y-0 left-0 bg-[var(--kc-primary)]/15" style={{ width: `${pct}%` }} aria-hidden />
                  <span className="relative flex justify-between gap-2 px-3 py-2"><span>{o.label}{voted === o.id && <span className="ml-1 text-xs font-semibold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">✓ {L("आपका वोट", "your vote")}</span>}</span><span className="font-semibold tabular-nums">{pct}%</span></span>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-muted" role="status">{total.toLocaleString("en-IN")} {L("वोट", "votes")}{voted ? ` · ${L("धन्यवाद! आपका वोट दर्ज हुआ।", "Thanks — your vote is counted.")}` : ""}</p>
          {voted && <Simulated locale={locale} />}
        </div>
      ) : (
        <form onSubmit={submit}>
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">{poll.question}</legend>
            <div className="space-y-2">
              {poll.options.map((o) => (
                <label key={o.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded border border-line px-3 text-sm has-[:checked]:border-[var(--kc-primary)] has-[:checked]:bg-[var(--kc-primary)]/5">
                  <input type="radio" name={`poll-${poll.id}`} value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} className="size-4 accent-[var(--kc-primary)]" />{o.label}
                </label>
              ))}
            </div>
          </fieldset>
          {error && <p role="alert" className="mt-2 text-xs text-danger">{error}</p>}
          <button type="submit" className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-[var(--kc-primary)] px-4 text-sm font-semibold text-white">{L("वोट दें", "Vote")}</button>
        </form>
      )}
    </div>
  );
}

/** Newsletter sign-up (PDF §9 block). Stored locally; a toast-like status confirms. */
export function NewsletterIsland({ locale, title, text, variant = "band" }: { locale: Locale; title: string; text: string; variant?: "band" | "card" }) {
  const L = pick(locale);
  const id = React.useId();
  const [email, setEmail] = React.useState("");
  const [state, setState] = React.useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = React.useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setError(L("मान्य ईमेल पता लिखें, जैसे naam@example.in", "Enter a valid email, e.g. name@example.in")); return; }
    setError("");
    setState("saving");
    setTimeout(() => {
      try { localStorage.setItem("kc-newsletter", JSON.stringify({ email: email.trim(), at: new Date().toISOString() })); } catch { /* ignore */ }
      setState("done");
    }, 600);
  }

  const dark = variant === "band";
  return (
    <div className={dark ? "flex flex-col items-start gap-4 rounded-[var(--kc-radius)] bg-navy p-6 text-white md:flex-row md:items-center md:justify-between" : "rounded-[var(--kc-radius)] border border-line bg-surface p-6"}>
      <div className="flex items-start gap-3">
        <Mail className="mt-1 size-6 shrink-0 text-amber" aria-hidden />
        <div><p className="text-lg font-bold">{title}</p><p className={dark ? "text-sm text-white/80" : "text-sm text-muted"}>{text}</p></div>
      </div>
      {state === "done" ? (
        <div role="status" className={`flex items-start gap-2 rounded-md px-4 py-3 text-sm ${dark ? "bg-white/10" : "bg-green-50 text-green-900"}`}>
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green-500" aria-hidden />
          <div>
            <p className="font-semibold">{L("सदस्यता पक्की! कल सुबह 7 बजे पहला न्यूज़लेटर।", "You're subscribed! First edition arrives tomorrow at 7 AM.")}</p>
            <p className={`text-xs ${dark ? "text-white/70" : "text-muted"}`}>{L("स्थानीय सिमुलेशन — कोई ईमेल नहीं भेजा गया।", "Simulated locally — no email is actually sent.")}</p>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="w-full md:w-auto">
          <div className="flex gap-2">
            <label htmlFor={id} className="sr-only">{L("ईमेल", "Email")}</label>
            <input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="naam@example.in" aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined}
              className="h-11 min-w-0 flex-1 rounded-md border border-line bg-white px-3 text-sm text-navy-900 md:w-64" />
            <button type="submit" disabled={state === "saving"} className="h-11 shrink-0 rounded-md bg-[var(--kc-primary)] px-4 text-sm font-semibold text-white disabled:opacity-60">{state === "saving" ? "…" : L("सदस्यता लें", "Subscribe")}</button>
          </div>
          {error && <p id={`${id}-err`} role="alert" className={`mt-1 text-xs ${dark ? "text-red-200" : "text-danger"}`}>{error}</p>}
        </form>
      )}
    </div>
  );
}

/** Generic simulated form (contact, grievance): validates required fields, shows a reference number. */
export function SimulatedForm({ locale, fields, submitLabel, successTitle, refPrefix }: {
  locale: Locale; submitLabel: string; successTitle: string; refPrefix: string;
  fields: { name: string; label: string; type?: "text" | "email" | "tel" | "textarea" | "select"; options?: string[]; required?: boolean; autoComplete?: string }[];
}) {
  const L = pick(locale);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [done, setDone] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const errs: Record<string, string> = {};
    for (const f of fields) {
      const v = String(data.get(f.name) ?? "").trim();
      if (f.required && !v) errs[f.name] = L("यह जानकारी ज़रूरी है।", "This field is required.");
      else if (v && f.type === "email" && !/^\S+@\S+\.\S+$/.test(v)) errs[f.name] = L("मान्य ईमेल लिखें।", "Enter a valid email.");
      else if (v && f.type === "tel" && !/^[6-9]\d{9}$/.test(v)) errs[f.name] = L("10 अंकों का मोबाइल नंबर लिखें।", "Enter a 10-digit mobile number.");
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    setTimeout(() => { setBusy(false); setDone(`${refPrefix}-${Math.floor(10000 + Math.random() * 89999)}`); }, 700);
  }

  if (done) {
    return (
      <div role="status" className="rounded-[var(--kc-radius)] border border-green-300 bg-green-50 p-5 text-green-900">
        <p className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-5" aria-hidden />{successTitle}</p>
        <p className="mt-1 text-sm">{L("संदर्भ संख्या", "Reference number")}: <strong>{done}</strong></p>
        <Simulated locale={locale} />
      </div>
    );
  }
  const base = "w-full rounded-md border border-line bg-surface px-3 text-sm focus-visible:border-[var(--kc-primary)]";
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={`f-${f.name}`} className="mb-1 block text-sm font-medium">{f.label}{f.required && <span className="text-danger" aria-hidden> *</span>}</label>
          {f.type === "textarea" ? (
            <textarea id={`f-${f.name}`} name={f.name} rows={5} required={f.required} aria-invalid={!!errors[f.name]} className={`${base} py-2`} />
          ) : f.type === "select" ? (
            <select id={`f-${f.name}`} name={f.name} required={f.required} className={`${base} h-11`}>{f.options?.map((o) => <option key={o}>{o}</option>)}</select>
          ) : (
            <input id={`f-${f.name}`} name={f.name} type={f.type ?? "text"} autoComplete={f.autoComplete} required={f.required} aria-invalid={!!errors[f.name]} className={`${base} h-11`} />
          )}
          {errors[f.name] && <p role="alert" className="mt-1 text-xs text-danger">{errors[f.name]}</p>}
        </div>
      ))}
      <button type="submit" disabled={busy} className="inline-flex min-h-11 items-center rounded-md bg-[var(--kc-primary)] px-5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "…" : submitLabel}</button>
      <Simulated locale={locale} />
    </form>
  );
}
