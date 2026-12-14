"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, ErrorState, Field, Input, toast } from "@khabarcloud/ui";
import { AuthShell, PasswordStrength, passwordScore } from "@/components/marketing/auth-shell";
import { useL } from "@/lib/i18n";
import { resetPassword } from "@/lib/services/auth";

export default function Page() {
  return <React.Suspense><Reset /></React.Suspense>;
}

function Reset() {
  const L = useL();
  const router = useRouter();
  const token = useSearchParams().get("token");
  const [pw, setPw] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [errors, setErrors] = React.useState<{ pw?: string; confirm?: string }>({});
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = {
      pw: pw.length < 8 ? L("Use at least 8 characters", "कम से कम 8 अक्षर") : passwordScore(pw) < 2 ? L("Too weak: add a number, a symbol or more length", "बहुत कमज़ोर: अंक, चिह्न या लंबाई जोड़ें") : undefined,
      confirm: confirm !== pw ? L("Passwords do not match", "पासवर्ड मेल नहीं खाते") : undefined,
    };
    setErrors(next);
    if (next.pw || next.confirm || !token) return;
    setBusy(true);
    await resetPassword(token, pw);
    toast(L("Password updated. Other devices have been signed out.", "पासवर्ड बदल गया। बाकी डिवाइस से साइन आउट कर दिया गया।"));
    router.push("/login");
  }

  if (!token) {
    return (
      <AuthShell title={L("Reset link is invalid", "रीसेट लिंक अमान्य है")}>
        <ErrorState title={L("This link is missing or has expired", "यह लिंक नहीं है या समाप्त हो गया है")} description={L("Request a new one; links work for 30 minutes.", "नया लिंक माँगें; लिंक 30 मिनट तक चलते हैं।")} />
        <Link href="/forgot-password" className="mt-4 inline-block font-semibold text-brand underline">{L("Request a new link", "नया लिंक माँगें")}</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={L("Choose a new password", "नया पासवर्ड चुनें")}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={L("New password", "नया पासवर्ड")} htmlFor="rp-pw" error={errors.pw} required>
          <Input id="rp-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!errors.pw || undefined} />
        </Field>
        <PasswordStrength password={pw} />
        <Field label={L("Confirm password", "पासवर्ड दोबारा")} htmlFor="rp-confirm" error={errors.confirm} required>
          <Input id="rp-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-invalid={!!errors.confirm || undefined} />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>{L("Update password", "पासवर्ड अपडेट करें")}</Button>
      </form>
    </AuthShell>
  );
}
