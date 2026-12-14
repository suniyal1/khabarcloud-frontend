"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button, Field, Input, toast } from "@khabarcloud/ui";
import { AuthShell } from "@/components/marketing/auth-shell";
import { OtpBlock, OtpInput } from "@/components/marketing/auth-otp";
import { useSession } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { safeNext } from "@/lib/services/auth";
import { bff, googleError, otpSendError, toIdentifier, type Identifier } from "@/lib/bff";
import { GoogleButton } from "@/components/marketing/google-button";

export default function Page() {
  return <React.Suspense><Login /></React.Suspense>;
}

// Sign-in with a one-time code (design: OTP first; passwords and passkeys come later).
function Login() {
  const L = useL();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const signInAccount = useSession((s) => s.signInAccount);
  const [step, setStep] = React.useState<"form" | "otp" | "2fa">("form");
  const [input, setInput] = React.useState("");
  const [id, setId] = React.useState<Identifier | null>(null);
  const [challenge, setChallenge] = React.useState<{ challengeId: number; devCode: string | null } | null>(null);
  const [entered, setEntered] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  // the code request / check in flight; "Use a different account" (or typing a new address) cancels it at once
  const inflight = React.useRef<AbortController | null>(null);
  const fresh = () => { inflight.current?.abort(); inflight.current = new AbortController(); return inflight.current.signal; };
  const cancelPending = () => { inflight.current?.abort(); inflight.current = null; setBusy(false); };

  // a cancelled request settles quietly: the screen has already moved on
  async function send(target: Identifier, signal: AbortSignal) {
    const r = await bff.sendOtp(target, "login", signal);
    if (!signal.aborted) setChallenge({ challengeId: r.challengeId, devCode: r.devCode });
  }

  // drop the old code and ask for another address
  function useDifferentAccount() {
    cancelPending();
    setChallenge(null); setId(null); setEntered(""); setInput(""); setError("");
    setStep("form");
  }

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    const target = toIdentifier(input);
    if (!target) return setError(L("Enter a valid email or 10-digit mobile number", "सही ईमेल या 10 अंकों का मोबाइल नंबर दर्ज करें"));
    setBusy(true);
    const signal = fresh();
    try {
      await send(target, signal);
      if (signal.aborted) return;
      setId(target);
      setError("");
      setEntered("");
      setStep("otp");
    } catch (err) {
      if (signal.aborted) return;
      setError(otpSendError(err, L, target));
      setBusy(false);
      return;
    }
    setBusy(false);
  }

  async function finish() {
    const account = await bff.me();
    signInAccount(account);
    toast(L(`Welcome back, ${account.displayName}`, `स्वागत है, ${account.displayName}`));
    router.push(next ?? (account.tenants.length ? "/dashboard" : account.isPlatformAdmin ? "/admin" : "/onboarding"));
  }

  // Google: the e-mail is verified by Google, so no code; two-factor still applies
  async function withGoogle(credential: string) {
    setBusy(true);
    try {
      const r = await bff.google(credential, "login");
      setError("");
      if (r.twoFactorRequired) { setEntered(""); setStep("2fa"); }
      else await finish();
    } catch (err) {
      setError(googleError(err, L));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !challenge) return;
    setBusy(true);
    const signal = fresh();
    try {
      const r = await bff.login(id, challenge.challengeId, entered, signal);
      if (signal.aborted) return;
      setError("");
      if (r.twoFactorRequired) { setEntered(""); setStep("2fa"); }
      else await finish();
    } catch (err) {
      if (signal.aborted) return;
      const { status, message } = err as { status?: number; message: string };
      // the server answers the same for an unknown account and a wrong code
      setError(status === 401 ? L("That code is not correct, or no account uses this email/mobile", "कोड ग़लत है, या इस ईमेल/मोबाइल से कोई खाता नहीं है") : message);
    } finally {
      setBusy(false);
    }
  }

  if (step === "otp" && id && challenge) {
    return (
      <AuthShell title={L("Enter the code", "कोड दर्ज करें")}>
        <form onSubmit={verifyOtp} className="space-y-5">
          <OtpBlock to={id.value} code={challenge.devCode} value={entered} onChange={(v) => { setEntered(v); setError(""); }} error={error}
            onResend={async () => { const signal = fresh(); try { await send(id, signal); } catch (err) { if (!signal.aborted) setError(otpSendError(err, L, id)); } }} />
          <Button type="submit" className="w-full" size="lg" disabled={entered.length < 6} loading={busy}>{L("Verify and sign in", "सत्यापित करें व साइन इन करें")}</Button>
          <Button type="button" variant="ghost" className="w-full" onClick={useDifferentAccount}><ArrowLeft />{L("Use a different account", "दूसरा खाता इस्तेमाल करें")}</Button>
        </form>
      </AuthShell>
    );
  }

  if (step === "2fa") return <TwoFactor onBack={() => { void bff.logout(); setStep("form"); }} onOk={finish} />;

  return (
    <AuthShell title={L("Sign in to KhabarCloud Studio", "KhabarCloud स्टूडियो में साइन इन करें")} description={L("Your newsroom, e-paper and ads in one place.", "आपका न्यूज़रूम, ई-पेपर और विज्ञापन एक जगह।")}
      footer={<>{L("New publisher?", "नए प्रकाशक?")} <Link href="/signup" className="font-semibold text-brand underline">{L("Create a free account", "मुफ़्त खाता बनाएँ")}</Link></>}>
      <form onSubmit={requestOtp} className="space-y-4" noValidate>
        <Field label={L("Email or mobile number", "ईमेल या मोबाइल नंबर")} htmlFor="login-id" hint={L("We will send you a 6-digit sign-in code.", "हम आपको 6 अंकों का साइन-इन कोड भेजेंगे।")} required>
          <Input id="login-id" autoComplete="username" value={input} onChange={(e) => { if (busy) cancelPending(); setInput(e.target.value); setError(""); }} placeholder="name@example.com" aria-invalid={!!error || undefined} autoFocus />
        </Field>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" size="lg" className="w-full" loading={busy}>{L("Send code", "कोड भेजें")}</Button>
      </form>
      <div className="mt-4"><GoogleButton mode="login" onCredential={withGoogle} /></div>
    </AuthShell>
  );
}

function TwoFactor({ onBack, onOk }: { onBack: () => void; onOk: () => Promise<void> }) {
  const L = useL();
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await bff.verify2fa(value);
      await onOk();
    } catch {
      setError(L("Code is incorrect or expired", "कोड ग़लत है या समय सीमा ख़त्म हो गई"));
      setValue("");
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthShell title={L("Two-factor authentication", "दो-चरणीय सत्यापन")} description={L("Confirm with the 6-digit code from your authenticator app.", "अपने ऑथेंटिकेटर ऐप का 6 अंकों का कोड डालें।")}>
      <form onSubmit={submit} className="space-y-5">
        <OtpInput value={value} onChange={(v) => { setValue(v); setError(""); }} label={L("6-digit code from your authenticator app", "ऑथेंटिकेटर ऐप का 6 अंकों का कोड")} invalid={!!error} autoFocus />
        {error && <p className="text-xs text-danger" role="alert">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={value.length < 6} loading={busy}>{L("Verify", "सत्यापित करें")}</Button>
        <Button type="button" variant="ghost" className="w-full" onClick={onBack}><ArrowLeft />{L("Back", "वापस")}</Button>
      </form>
    </AuthShell>
  );
}
