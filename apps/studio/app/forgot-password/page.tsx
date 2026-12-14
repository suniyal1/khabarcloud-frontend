"use client";

import * as React from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { useDb, delay } from "@khabarcloud/api-client";
import { Button, Field, Input, SimulatedNote } from "@khabarcloud/ui";
import { AuthShell } from "@/components/marketing/auth-shell";
import { useL } from "@/lib/i18n";
import { findUser, isContact } from "@/lib/services/auth";

export default function Page() {
  const L = useL();
  const db = useDb();
  const [id, setId] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [sent, setSent] = React.useState<{ userId: string | null } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!isContact(id)) return setError(L("Enter an email or a 10-digit mobile number", "ईमेल या 10 अंकों का मोबाइल नंबर दर्ज करें"));
    setError("");
    setBusy(true);
    await delay(700);
    setBusy(false);
    setSent({ userId: findUser(db, id)?.id ?? null });
  }

  return (
    <AuthShell title={L("Reset your password", "पासवर्ड रीसेट करें")} description={L("We will send a reset link by email or a code by SMS.", "हम ईमेल पर रीसेट लिंक या SMS पर कोड भेजेंगे।")}
      footer={<Link href="/login" className="font-semibold text-brand underline">{L("Back to sign in", "साइन इन पर वापस")}</Link>}>
      {sent ? (
        <div className="space-y-4" role="status">
          <MailCheck className="size-10 text-success" aria-hidden />
          {/* Same message whether or not the account exists, so this page cannot be used to discover accounts. */}
          <p className="text-sm">{L(`If an account uses ${id}, a reset link is on its way. It expires in 30 minutes.`, `अगर ${id} से कोई खाता है, तो रीसेट लिंक भेज दिया गया है। यह 30 मिनट में समाप्त होगा।`)}</p>
          {sent.userId && (
            <SimulatedNote>
              {L("Demo: no email is sent.", "डेमो: कोई ईमेल नहीं भेजा गया।")}{" "}
              <Link className="font-semibold underline" href={`/reset-password?token=${encodeURIComponent(`rst-${sent.userId}`)}`}>{L("Open the reset link", "रीसेट लिंक खोलें")}</Link>
              {" · "}
              <Link className="font-semibold underline" href={`/verify-otp?to=${encodeURIComponent(id)}&next=${encodeURIComponent(`/reset-password?token=rst-${sent.userId}`)}`}>{L("Use SMS code instead", "SMS कोड इस्तेमाल करें")}</Link>
            </SimulatedNote>
          )}
          <Button variant="outline" onClick={() => setSent(null)}>{L("Try another email or number", "दूसरा ईमेल या नंबर आज़माएँ")}</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label={L("Email or mobile number", "ईमेल या मोबाइल नंबर")} htmlFor="fp-id" error={error} required>
            <Input id="fp-id" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} aria-invalid={!!error || undefined} />
          </Field>
          <Button type="submit" size="lg" className="w-full" loading={busy}>{L("Send reset link", "रीसेट लिंक भेजें")}</Button>
        </form>
      )}
    </AuthShell>
  );
}
