"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useDb } from "@khabarcloud/api-client";
import { roleLabel } from "@/lib/services/settings";
import { Button, Checkbox, ErrorState, Field, Input, SimulatedNote, toast } from "@khabarcloud/ui";
import { AuthShell, PasswordStrength } from "@/components/marketing/auth-shell";
import { useSession } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { activateAccount } from "@/lib/services/auth";

export default function Page() {
  return <React.Suspense><Activate /></React.Suspense>;
}

function Activate() {
  const L = useL();
  const router = useRouter();
  const db = useDb();
  const signIn = useSession((s) => s.signIn);
  const token = useSearchParams().get("token");
  // Invite tokens are "inv-<userId>" in the demo; without one we open the first pending invite so the page can be tried.
  const target = React.useRef<string | null>(null);
  target.current ??= db.members.find((m) => m.status === "invited" && (!token || `inv-${m.userId}` === token))?.userId ?? null;
  const invite = db.members.find((m) => m.userId === target.current) ?? null;
  const user = invite ? db.users.find((u) => u.id === invite.userId) : null;
  const tenant = invite ? db.tenants.find((t) => t.id === invite.tenantId) : null;
  const [name, setName] = React.useState("");
  const [pw, setPw] = React.useState("");
  const [agree, setAgree] = React.useState(false);
  const [errors, setErrors] = React.useState<{ name?: string; pw?: string; agree?: string }>({});
  const [busy, setBusy] = React.useState(false);
  const userName = user?.name;
  React.useEffect(() => { if (userName) setName((n) => n || userName); }, [userName]);

  // While activating, the member flips to "active"; keep showing the form until the redirect happens.
  if (!invite || !user || !tenant || (invite.status !== "invited" && !busy)) {
    return (
      <AuthShell title={L("Invitation not found", "आमंत्रण नहीं मिला")}>
        <ErrorState title={L("This invitation was already used or has expired", "यह आमंत्रण पहले ही इस्तेमाल हो चुका है या समाप्त हो गया")} description={L("Ask the owner or admin to send a new invite.", "मालिक या एडमिन से नया आमंत्रण भेजने को कहें।")} />
        <Link href="/login" className="mt-4 inline-block font-semibold text-brand underline">{L("Go to sign in", "साइन इन पर जाएँ")}</Link>
      </AuthShell>
    );
  }
  const [roleEn, roleHi] = roleLabel(db, invite.tenantId, invite.role);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = {
      name: name.trim().length < 2 ? L("Enter your full name", "पूरा नाम दर्ज करें") : undefined,
      pw: pw.length < 8 ? L("Use at least 8 characters", "कम से कम 8 अक्षर") : undefined,
      agree: agree ? undefined : L("Please accept the terms", "कृपया नियम स्वीकार करें"),
    };
    setErrors(next);
    if (next.name || next.pw || next.agree) return;
    setBusy(true);
    try {
      const tenantId = await activateAccount(user!.id, name.trim());
      signIn(user!.id, tenantId);
      toast(L(`Welcome to ${tenant!.nameLatin}`, `${tenant!.name} में स्वागत है`));
      router.push("/dashboard");
    } catch (err) {
      setBusy(false);
      toast((err as Error).message, { tone: "error" });
    }
  }

  return (
    <AuthShell title={L("Activate your account", "अपना खाता सक्रिय करें")} description={L(`You were invited to ${tenant.nameLatin} as ${roleEn}.`, `आपको ${tenant.name} में ${roleHi} के रूप में आमंत्रित किया गया है।`)}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={L("Email", "ईमेल")} htmlFor="ac-email"><Input id="ac-email" value={user.email} readOnly /></Field>
        <Field label={L("Full name", "पूरा नाम")} htmlFor="ac-name" error={errors.name} required><Input id="ac-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name || undefined} /></Field>
        <Field label={L("Create a password", "पासवर्ड बनाएँ")} htmlFor="ac-pw" error={errors.pw} required><Input id="ac-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} aria-invalid={!!errors.pw || undefined} /></Field>
        <PasswordStrength password={pw} />
        <div>
          <Checkbox id="ac-terms" checked={agree} onChange={setAgree} label={<span>{L("I agree to the", "मैं सहमत हूँ")} <Link href="/terms" className="text-brand underline">{L("Terms", "नियमों")}</Link></span>} />
          {errors.agree && <p className="text-xs text-danger" role="alert">{errors.agree}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={busy}>{L("Activate and sign in", "सक्रिय करें व साइन इन करें")}</Button>
        {!token && <SimulatedNote>{L("Demo: opened the first pending invite. Real invite links carry a one-time token.", "डेमो: पहला लंबित आमंत्रण खोला गया। असली लिंक में एक बार का टोकन होता है।")}</SimulatedNote>}
      </form>
    </AuthShell>
  );
}
