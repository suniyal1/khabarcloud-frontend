"use client";

import * as React from "react";
import { z } from "zod";
import { ShieldAlert, ShieldCheck, Smartphone, Monitor, Copy, LogOut } from "lucide-react";
import { Badge, Button, Card, CardBody, CardHeader, Dialog, Field, Input, PageHeader, Progress, SimulatedNote, Table, Td, Th, toast } from "@khabarcloud/ui";
import { QrPlaceholder } from "@/components/business/settings/qr-placeholder";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { changePassword, saveUserExtras, setTwoFactor, userExtras } from "@/lib/services/settings";

const NOW = Date.parse("2026-12-10T05:30:00.000Z");
const H = 3_600_000;
const sessions = [
  { id: "s-current", device: "Chrome 131 · Windows 11", place: "Indore, MP", ip: "157.48.22.9", at: NOW - 2 * 60_000, mobile: false, current: true },
  { id: "s-pwa", device: "Studio app · Android 15", place: "Indore, MP", ip: "157.48.30.4", at: NOW - 2 * H, mobile: true, current: false },
  { id: "s-iphone", device: "Safari · iPhone 15", place: "Bhopal, MP", ip: "49.36.110.2", at: NOW - 26 * H, mobile: true, current: false },
  { id: "s-ubuntu", device: "Firefox · Ubuntu", place: "Mumbai, MH", ip: "103.21.58.14", at: NOW - 6 * 24 * H, mobile: false, current: false },
];
const history = [
  { at: NOW - 2 * 60_000, method: "OTP + password", place: "Indore, MP", ip: "157.48.22.9", ok: true },
  { at: NOW - 2 * H, method: "Passkey", place: "Indore, MP", ip: "157.48.30.4", ok: true },
  { at: NOW - 19 * H, method: "OTP", place: "Lagos, NG", ip: "102.89.4.11", ok: false, note: "Wrong OTP 3 times — locked for 15 min" },
  { at: NOW - 26 * H, method: "OTP + password", place: "Bhopal, MP", ip: "49.36.110.2", ok: true },
  { at: NOW - 3 * 24 * H, method: "OTP + password", place: "Indore, MP", ip: "157.48.22.9", ok: true },
  { at: NOW - 6 * 24 * H, method: "Password", place: "Mumbai, MH", ip: "103.21.58.14", ok: true },
];

const pwSchema = z.object({
  current: z.string().min(1, "Enter your current password / वर्तमान पासवर्ड लिखें"),
  next: z.string().min(10, "At least 10 characters / कम से कम 10 अक्षर"),
  confirm: z.string(),
}).refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Passwords don’t match / पासवर्ड मेल नहीं खाते" })
  .refine((v) => v.next !== v.current, { path: ["next"], message: "Use a new password / नया पासवर्ड चुनें" });

function strength(p: string) {
  return [p.length >= 10, /[A-Z]/.test(p) && /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p), p.length >= 14].filter(Boolean).length;
}
function randomBase32(len: number) {
  const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  return Array.from(crypto.getRandomValues(new Uint8Array(len)), (b) => a[b % 32]).join("");
}

export default function SecurityPage() {
  const L = useL();
  const { db, user, role } = useCurrent();
  const [pw, setPw] = React.useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = React.useState<Record<string, string>>({});
  const [pwBusy, setPwBusy] = React.useState(false);
  const [setup, setSetup] = React.useState<{ secret: string; step: "scan" | "codes"; codes: string[] } | null>(null);
  const [otp, setOtp] = React.useState("");
  const [otpErr, setOtpErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  if (!user) return null;
  const ux = userExtras(db, user.id);
  const mandatory = role === "owner" || role === "admin";
  const s = strength(pw.next);

  const submitPw = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = pwSchema.safeParse(pw);
    if (!r.success) { setPwErr(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    if (s < 3) { setPwErr({ next: L("Too weak: mix upper/lower case, numbers and a symbol", "कमज़ोर: बड़े/छोटे अक्षर, अंक और चिह्न मिलाएँ") }); return; }
    setPwErr({}); setPwBusy(true);
    await changePassword(user.id, user.name);
    setPwBusy(false); setPw({ current: "", next: "", confirm: "" });
    toast(L("Password changed", "पासवर्ड बदला गया"), { description: L("Other devices stay signed in. Sign them out below if needed.", "दूसरे डिवाइस साइन-इन रहेंगे। ज़रूरत हो तो नीचे साइन आउट करें।") });
  };
  const verify = async () => {
    if (!/^\d{6}$/.test(otp)) { setOtpErr(L("Enter the 6-digit code from your app", "ऐप से 6 अंकों का कोड लिखें")); return; }
    // Demo rule: 000000 simulates a wrong code so the error path can be seen.
    if (otp === "000000") { setOtpErr(L("That code is not valid. Check your phone’s time and try again.", "कोड सही नहीं है। फ़ोन का समय जाँचें और दोबारा कोशिश करें।")); return; }
    setBusy(true);
    await setTwoFactor(user.id, true, user.name);
    setBusy(false); setOtp(""); setOtpErr("");
    setSetup((x) => x && { ...x, step: "codes", codes: Array.from({ length: 8 }, () => randomBase32(10).replace(/(.{5})/, "$1-")) });
    toast(L("Two-factor authentication is on", "टू-फ़ैक्टर ऑथेंटिकेशन चालू"));
  };
  const signOutSession = async (id: string) => { await saveUserExtras(user.id, { revokedSessions: [...ux.revokedSessions, id] }); toast(L("Device signed out", "डिवाइस साइन आउट हुआ")); };
  const live = sessions.filter((x) => !ux.revokedSessions.includes(x.id));

  return (
    <>
      <PageHeader title={L("Security", "सुरक्षा")} description={L("Protect your newsroom account. All security changes are written to the audit log.", "अपने न्यूज़रूम खाते को सुरक्षित रखें। हर बदलाव ऑडिट लॉग में दर्ज होता है।")} />
      {mandatory && !user.twoFactor && (
        <div role="alert" className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          <ShieldAlert className="size-5 shrink-0" aria-hidden />
          <p className="flex-1">{L("Two-factor authentication is mandatory for Owners and Admins. Turn it on now to keep publishing access.", "मालिक व एडमिन के लिए टू-फ़ैक्टर ज़रूरी है। प्रकाशन की अनुमति बनाए रखने के लिए अभी चालू करें।")}</p>
          <Button size="sm" onClick={() => setSetup({ secret: randomBase32(32), step: "scan", codes: [] })}>{L("Set up 2FA", "2FA सेट करें")}</Button>
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title={L("Change password", "पासवर्ड बदलें")} description={ux.passwordChangedAt ? L(`Last changed ${dateFmt(ux.passwordChangedAt, true)}`, `पिछली बार ${dateFmt(ux.passwordChangedAt, true)} को बदला`) : undefined} />
          <CardBody>
            <form onSubmit={submitPw} noValidate className="space-y-4">
              <Field label={L("Current password", "वर्तमान पासवर्ड")} htmlFor="pw-cur" error={pwErr.current}><Input id="pw-cur" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} aria-invalid={!!pwErr.current} /></Field>
              <Field label={L("New password", "नया पासवर्ड")} htmlFor="pw-new" error={pwErr.next} hint={L("10+ characters; a passphrase in Hindi or English works well.", "10+ अक्षर; हिन्दी या अंग्रेज़ी वाक्यांश अच्छा रहता है।")}>
                <Input id="pw-new" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} aria-invalid={!!pwErr.next} />
              </Field>
              {pw.next && (
                <div className="space-y-1">
                  <Progress value={s * 20} tone={s >= 4 ? "success" : s >= 3 ? "warning" : "danger"} label={L("Password strength", "पासवर्ड की मज़बूती")} />
                  <p className="text-xs text-muted">{L("Strength", "मज़बूती")}: {[L("Very weak", "बहुत कमज़ोर"), L("Very weak", "बहुत कमज़ोर"), L("Weak", "कमज़ोर"), L("Fair", "ठीक"), L("Strong", "मज़बूत"), L("Very strong", "बहुत मज़बूत")][s]}</p>
                </div>
              )}
              <Field label={L("Confirm new password", "नया पासवर्ड दोबारा")} htmlFor="pw-conf" error={pwErr.confirm}><Input id="pw-conf" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} aria-invalid={!!pwErr.confirm} /></Field>
              <div className="flex flex-wrap items-center gap-3"><Button type="submit" loading={pwBusy}>{L("Update password", "पासवर्ड अपडेट करें")}</Button><SimulatedNote>{L("Nothing is sent or stored — demo only.", "कुछ भेजा या सहेजा नहीं जाता — सिर्फ़ डेमो।")}</SimulatedNote></div>
            </form>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Two-factor authentication", "टू-फ़ैक्टर ऑथेंटिकेशन")} description={L("Authenticator app (TOTP) codes in addition to OTP/password.", "OTP/पासवर्ड के साथ ऑथेंटिकेटर ऐप (TOTP) कोड।")}
            action={user.twoFactor ? <Badge tone="success"><ShieldCheck className="size-3" aria-hidden />{L("On", "चालू")}</Badge> : <Badge tone="danger">{L("Off", "बंद")}</Badge>} />
          <CardBody className="space-y-3 text-sm">
            {user.twoFactor ? (
              <>
                <p className="text-muted">{L("Codes from your authenticator app are required at every new sign-in.", "हर नए साइन-इन पर ऑथेंटिकेटर ऐप का कोड ज़रूरी है।")}</p>
                <Button variant="outline" disabled={mandatory} onClick={async () => { await setTwoFactor(user.id, false, user.name); toast(L("Two-factor turned off", "टू-फ़ैक्टर बंद हुआ"), { tone: "info" }); }}>{L("Turn off 2FA", "2FA बंद करें")}</Button>
                {mandatory && <p className="text-xs text-muted">{L("Owners and Admins can’t turn off 2FA.", "मालिक व एडमिन 2FA बंद नहीं कर सकते।")}</p>}
              </>
            ) : (
              <>
                <p className="text-muted">{L("Use Google Authenticator, Microsoft Authenticator or any TOTP app.", "Google Authenticator, Microsoft Authenticator या कोई भी TOTP ऐप।")}</p>
                <Button onClick={() => setSetup({ secret: randomBase32(32), step: "scan", codes: [] })}>{L("Set up 2FA", "2FA सेट करें")}</Button>
              </>
            )}
          </CardBody>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={L("Signed-in devices", "साइन-इन डिवाइस")} description={L("Sign out any device you don’t recognise.", "जिसे नहीं पहचानते उस डिवाइस से साइन आउट करें।")}
            action={live.length > 1 ? <Button variant="outline" size="sm" onClick={async () => { await saveUserExtras(user.id, { revokedSessions: sessions.filter((x) => !x.current).map((x) => x.id) }); toast(L("All other devices signed out", "बाकी सभी डिवाइस साइन आउट")); }}><LogOut aria-hidden />{L("Sign out all others", "बाकी सबसे साइन आउट")}</Button> : undefined} />
          <ul className="divide-y divide-line">
            {live.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                {x.mobile ? <Smartphone className="size-5 text-muted" aria-hidden /> : <Monitor className="size-5 text-muted" aria-hidden />}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{x.device} {x.current && <Badge tone="success">{L("This device", "यह डिवाइस")}</Badge>}</p>
                  <p className="text-xs text-muted">{x.place} · {x.ip} · {L("active", "सक्रिय")} {dateFmt(new Date(x.at).toISOString(), true)}</p>
                </div>
                {!x.current && <Button variant="outline" size="sm" className="min-h-11 sm:min-h-8" onClick={() => signOutSession(x.id)}>{L("Sign out", "साइन आउट")}</Button>}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title={L("Sign-in history", "लॉगिन इतिहास")} description={L("Last 30 days. Kept for 180 days per CERT-In.", "पिछले 30 दिन। CERT-In के अनुसार 180 दिन तक रखा जाता है।")} />
          <Table caption={L("Sign-in history", "लॉगिन इतिहास")}>
            <thead><tr><Th>{L("When", "कब")}</Th><Th>{L("Method", "तरीका")}</Th><Th>{L("Location", "स्थान")}</Th><Th>IP</Th><Th>{L("Result", "परिणाम")}</Th></tr></thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.at}>
                  <Td>{dateFmt(new Date(h.at).toISOString(), true)}</Td><Td>{h.method}</Td><Td>{h.place}</Td><Td className="font-mono text-xs">{h.ip}</Td>
                  <Td>{h.ok ? <Badge tone="success">{L("Success", "सफल")}</Badge> : <span className="space-y-1"><Badge tone="danger">{L("Blocked", "रोका गया")}</Badge><span className="block text-xs text-muted">{h.note}</span></span>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>

      <Dialog open={!!setup} onOpenChange={(o) => { if (!o) { setSetup(null); setOtp(""); setOtpErr(""); } }} title={setup?.step === "codes" ? L("Save your recovery codes", "रिकवरी कोड सहेजें") : L("Set up two-factor authentication", "टू-फ़ैक्टर सेट करें")}
        footer={setup?.step === "codes"
          ? <Button onClick={() => setSetup(null)}>{L("I’ve saved them", "मैंने सहेज लिए")}</Button>
          : <><Button variant="outline" onClick={() => setSetup(null)}>{L("Cancel", "रद्द करें")}</Button><Button loading={busy} onClick={verify}>{L("Verify & turn on", "सत्यापित कर चालू करें")}</Button></>}>
        {setup?.step === "scan" && (
          <div className="space-y-4 text-sm">
            <ol className="list-decimal space-y-1 pl-5 text-muted">
              <li>{L("Open your authenticator app and scan this code.", "ऑथेंटिकेटर ऐप खोलकर यह कोड स्कैन करें।")}</li>
              <li>{L("Enter the 6-digit code it shows.", "ऐप में दिख रहा 6 अंकों का कोड लिखें।")}</li>
            </ol>
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
              <QrPlaceholder value={setup.secret} label={L("QR code for the authenticator app (demo placeholder)", "ऑथेंटिकेटर ऐप के लिए QR कोड (डेमो)")} />
              <div className="min-w-0 space-y-2">
                <p className="text-xs text-muted">{L("Can’t scan? Enter this key manually:", "स्कैन नहीं हो रहा? यह कुंजी लिखें:")}</p>
                <p className="break-all rounded bg-surface-2 p-2 font-mono text-xs">{setup.secret.replace(/(.{4})/g, "$1 ").trim()}</p>
                <Button variant="ghost" size="sm" onClick={() => { void navigator.clipboard?.writeText(setup.secret); toast(L("Key copied", "कुंजी कॉपी हुई")); }}><Copy aria-hidden />{L("Copy key", "कुंजी कॉपी करें")}</Button>
              </div>
            </div>
            <Field label={L("6-digit code", "6 अंकों का कोड")} htmlFor="otp" error={otpErr || undefined} hint={L("Demo: any 6 digits work; 000000 shows the error state.", "डेमो: कोई भी 6 अंक; 000000 त्रुटि दिखाता है।")}>
              <Input id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-invalid={!!otpErr} className="w-40 text-center font-mono text-lg tracking-[0.4em]" />
            </Field>
          </div>
        )}
        {setup?.step === "codes" && (
          <div className="space-y-3 text-sm">
            <p className="text-muted">{L("Each code works once if you lose your phone. They are shown only now.", "फ़ोन खोने पर हर कोड एक बार काम करेगा। ये सिर्फ़ अभी दिखेंगे।")}</p>
            <ul className="grid grid-cols-2 gap-2 rounded-lg bg-surface-2 p-3 font-mono text-sm">{setup.codes.map((c) => <li key={c}>{c}</li>)}</ul>
            <Button variant="outline" size="sm" onClick={() => { void navigator.clipboard?.writeText(setup.codes.join("\n")); toast(L("Codes copied", "कोड कॉपी हुए")); }}><Copy aria-hidden />{L("Copy all", "सब कॉपी करें")}</Button>
          </div>
        )}
      </Dialog>
    </>
  );
}
