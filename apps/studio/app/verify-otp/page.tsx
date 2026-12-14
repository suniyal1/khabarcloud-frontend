"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Skeleton, toast } from "@khabarcloud/ui";
import { AuthShell } from "@/components/marketing/auth-shell";
import { OtpBlock } from "@/components/marketing/auth-otp";
import { useL } from "@/lib/i18n";
import { safeNext, sendCode } from "@/lib/services/auth";

export default function Page() {
  return <React.Suspense><VerifyOtp /></React.Suspense>;
}

function VerifyOtp() {
  const L = useL();
  const router = useRouter();
  const params = useSearchParams();
  const to = params.get("to") || "+91 98260 01234";
  const next = safeNext(params.get("next")) ?? "/login";
  const [code, setCode] = React.useState("");
  const [value, setValue] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => { void sendCode(to).then(setCode); }, [to]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (value !== code) return setError(L("That code is not correct", "यह कोड सही नहीं है"));
    setBusy(true);
    await new Promise((r) => setTimeout(r, 400));
    toast(L("Verified", "सत्यापित"));
    router.push(next);
  }

  return (
    <AuthShell title={L("Verify it's you", "पुष्टि करें कि यह आप हैं")}>
      {code ? (
        <form onSubmit={submit} className="space-y-5">
          <OtpBlock to={to} code={code} value={value} onChange={(v) => { setValue(v); setError(""); }} error={error} onResend={async () => setCode(await sendCode(to))} />
          <Button type="submit" size="lg" className="w-full" disabled={value.length < 6} loading={busy}>{L("Verify", "सत्यापित करें")}</Button>
        </form>
      ) : (
        <div className="space-y-3" role="status" aria-label={L("Sending code", "कोड भेजा जा रहा है")}><Skeleton className="h-5 w-2/3" /><Skeleton className="h-12 w-full" /></div>
      )}
    </AuthShell>
  );
}
