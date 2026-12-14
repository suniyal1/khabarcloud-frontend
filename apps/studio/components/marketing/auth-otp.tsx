"use client";

import * as React from "react";
import { Button, SimulatedNote } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";

/** Six single-digit boxes with paste, backspace and arrow-key navigation. */
export function OtpInput({ value, onChange, length = 6, label, invalid, autoFocus }: { value: string; onChange: (v: string) => void; length?: number; label: string; invalid?: boolean; autoFocus?: boolean }) {
  const refs = React.useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");
  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();
  const setAt = (i: number, d: string) => {
    const next = digits.slice();
    next[i] = d;
    onChange(next.join("").slice(0, length));
  };
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex gap-2">
        {digits.map((d, i) => (
          <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1}
            autoFocus={autoFocus && i === 0} aria-label={`${label} ${i + 1}/${length}`} aria-invalid={invalid || undefined}
            className="h-12 w-full min-w-0 max-w-12 rounded-lg border border-line bg-surface text-center text-lg font-semibold tabular-nums focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 aria-[invalid=true]:border-danger"
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "");
              if (!v) return setAt(i, "");
              if (v.length > 1) { onChange((digits.slice(0, i).join("") + v).slice(0, length)); focus(i + v.length); return; }
              setAt(i, v);
              focus(i + 1);
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !d) { e.preventDefault(); setAt(i - 1, ""); focus(i - 1); }
              else if (e.key === "ArrowLeft") focus(i - 1);
              else if (e.key === "ArrowRight") focus(i + 1);
            }}
            onPaste={(e) => {
              const v = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
              if (!v) return;
              e.preventDefault();
              onChange(v);
              focus(v.length);
            }}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function useCountdown(seconds: number) {
  const [left, setLeft] = React.useState(seconds);
  React.useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return { left, restart: () => setLeft(seconds) };
}

/** Code entry + resend timer. `code` is shown only when the server could not send it (local development without e-mail). */
export function OtpBlock({ to, code, value, onChange, onResend, error, label }: { to: string; code?: string | null; value: string; onChange: (v: string) => void; onResend: () => Promise<void> | void; error?: string; label?: string }) {
  const L = useL();
  const { left, restart } = useCountdown(30);
  const [busy, setBusy] = React.useState(false);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">{L(`We sent a 6-digit code to ${to}.`, `${to} पर 6 अंकों का कोड भेजा गया है।`)}</p>
      <OtpInput value={value} onChange={onChange} label={label ?? L("Verification code", "सत्यापन कोड")} invalid={!!error} autoFocus />
      {error && <p className="text-xs text-danger" role="alert">{error}</p>}
      {code && <SimulatedNote>{L(`Local test code: ${code} (e-mail sending is not set up on this computer yet).`, `लोकल टेस्ट कोड: ${code} (इस कंप्यूटर पर अभी ईमेल भेजना सेट नहीं है)।`)}</SimulatedNote>}
      <div className="flex items-center gap-2 text-sm text-muted">
        {left > 0 ? <span aria-live="polite">{L(`Resend code in ${left}s`, `${left} सेकंड में दोबारा भेजें`)}</span> : (
          <Button variant="link" type="button" loading={busy} onClick={async () => { setBusy(true); await onResend(); setBusy(false); restart(); }}>{L("Resend code", "कोड दोबारा भेजें")}</Button>
        )}
      </div>
    </div>
  );
}
