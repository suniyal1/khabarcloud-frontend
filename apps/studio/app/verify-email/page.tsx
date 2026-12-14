"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { delay } from "@khabarcloud/api-client";
import { Button, SimulatedNote, toast } from "@khabarcloud/ui";
import { AuthShell } from "@/components/marketing/auth-shell";
import { useCountdown } from "@/components/marketing/auth-otp";
import { useL } from "@/lib/i18n";
import { useSession } from "@/lib/session";

export default function Page() {
  return <React.Suspense><VerifyEmail /></React.Suspense>;
}

function VerifyEmail() {
  const L = useL();
  const params = useSearchParams();
  const email = params.get("email") || "ramesh@suryodaytimes.in";
  const token = params.get("token");
  const signedIn = useSession((s) => !!s.userId);
  const [state, setState] = React.useState<"checking" | "done">("checking");
  const { left, restart } = useCountdown(30);

  React.useEffect(() => {
    if (!token) return;
    let live = true;
    void delay(900).then(() => live && setState("done"));
    return () => { live = false; };
  }, [token]);

  if (token) {
    return (
      <AuthShell title={state === "done" ? L("Email verified", "ईमेल सत्यापित") : L("Verifying your email…", "ईमेल सत्यापित हो रहा है…")}>
        <div aria-live="polite" className="space-y-4">
          {state === "checking" ? <Loader2 className="size-10 animate-spin text-muted" aria-hidden /> : <CheckCircle2 className="size-10 text-success" aria-hidden />}
          {state === "done" && (
            <>
              <p className="text-sm">{L(`${email} is confirmed. Invoices and alerts will go to this address.`, `${email} की पुष्टि हो गई। बिल और सूचनाएँ इसी पते पर आएँगी।`)}</p>
              <Link href={signedIn ? "/dashboard" : "/login"} className="inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-medium text-white hover:bg-brand-600">
                {signedIn ? L("Continue to dashboard", "डैशबोर्ड पर जाएँ") : L("Sign in", "साइन इन")}
              </Link>
            </>
          )}
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={L("Check your inbox", "अपना इनबॉक्स देखें")} description={L(`We sent a verification link to ${email}.`, `${email} पर सत्यापन लिंक भेजा गया है।`)}>
      <div className="space-y-4">
        <Mail className="size-10 text-muted" aria-hidden />
        <p className="text-sm text-muted">{L("Open the link on this device. It expires in 24 hours. Check spam or promotions if you can't find it.", "इसी डिवाइस पर लिंक खोलें। यह 24 घंटे में समाप्त होगा। न मिले तो स्पैम देखें।")}</p>
        <SimulatedNote>
          {L("Demo: no email is sent.", "डेमो: कोई ईमेल नहीं भेजा गया।")}{" "}
          <Link className="font-semibold underline" href={`/verify-email?email=${encodeURIComponent(email)}&token=demo`}>{L("Open the verification link", "सत्यापन लिंक खोलें")}</Link>
        </SimulatedNote>
        <Button variant="outline" disabled={left > 0} onClick={() => { restart(); toast(L("Verification email sent again", "सत्यापन ईमेल दोबारा भेजा गया")); }}>
          {left > 0 ? L(`Resend in ${left}s`, `${left} सेकंड में दोबारा भेजें`) : L("Resend email", "ईमेल दोबारा भेजें")}
        </Button>
      </div>
    </AuthShell>
  );
}
