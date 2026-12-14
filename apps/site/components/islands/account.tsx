"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, LogOut, BookmarkX, CheckCircle2, Crown, Lock, ExternalLink } from "lucide-react";
import { useReader, signIn, writeReader, updateReader, makeOtp, validContact } from "@/lib/reader";

type Locale = "hi" | "en";
const pick = (l: Locale) => (hi: string, en: string) => (l === "hi" ? hi : en);
const input = "h-11 w-full rounded-md border border-line bg-surface px-3 text-sm";
const primary = "inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-[var(--kc-primary)] px-5 text-sm font-semibold text-white disabled:opacity-50";
const Sim = ({ children }: { children: React.ReactNode }) => <p className="inline-flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-800"><span aria-hidden>●</span>{children}</p>;

/** Email or mobile + simulated OTP. The code is generated and shown in the browser — nothing is sent. */
export function AuthForm({ tenant, locale, mode }: { tenant: string; locale: Locale; mode: "login" | "register" }) {
  const L = pick(locale);
  const router = useRouter();
  const [step, setStep] = React.useState<"contact" | "otp">("contact");
  const [name, setName] = React.useState("");
  const [contact, setContact] = React.useState("");
  const [otp, setOtp] = React.useState("");
  const [code, setCode] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  function sendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "register" && name.trim().length < 2) return setError(L("अपना पूरा नाम लिखें।", "Enter your full name."));
    if (!validContact(contact)) return setError(L("ईमेल या 10 अंकों का मोबाइल नंबर लिखें।", "Enter an email or a 10-digit mobile number."));
    setError(""); setBusy(true);
    setTimeout(() => { setCode(makeOtp()); setStep("otp"); setBusy(false); }, 500);
  }
  function verify(e: React.FormEvent) {
    e.preventDefault();
    if (otp.trim() !== code) return setError(L("OTP ग़लत है। स्क्रीन पर दिखाया गया कोड डालें।", "Wrong code. Enter the code shown on screen."));
    const c = contact.trim();
    signIn(tenant, name.trim() || (c.includes("@") ? c.split("@")[0]! : `${L("पाठक", "Reader")} ${c.slice(-4)}`), c);
    router.push("/account");
  }

  return (
    <div className="rounded-[var(--kc-radius)] border border-line bg-surface p-6">
      {step === "contact" ? (
        <form onSubmit={sendOtp} noValidate className="space-y-4">
          {mode === "register" && (
            <div><label htmlFor="a-name" className="mb-1 block text-sm font-medium">{L("पूरा नाम", "Full name")}</label><input id="a-name" className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
          )}
          <div>
            <label htmlFor="a-contact" className="mb-1 block text-sm font-medium">{L("ईमेल या मोबाइल नंबर", "Email or mobile number")}</label>
            <input id="a-contact" className={input} value={contact} onChange={(e) => setContact(e.target.value)} autoComplete="username" inputMode="email" placeholder="naam@example.in / 98XXXXXXXX" />
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className={`${primary} w-full`}>{busy ? "…" : L("OTP भेजें", "Send OTP")}</button>
        </form>
      ) : (
        <form onSubmit={verify} noValidate className="space-y-4">
          <p className="text-sm">{L(`${contact} पर 6 अंकों का कोड भेजा गया (सिमुलेशन)।`, `A 6-digit code was sent to ${contact} (simulated).`)}</p>
          <p className="rounded-md bg-surface-2 px-3 py-2 text-sm">{L("डेमो कोड", "Demo code")}: <strong className="font-mono text-base tracking-widest">{code}</strong></p>
          <div>
            <label htmlFor="a-otp" className="mb-1 block text-sm font-medium">OTP</label>
            <input id="a-otp" className={`${input} font-mono tracking-[0.4em]`} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus />
          </div>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button type="submit" className={`${primary} w-full`}><ShieldCheck className="size-4" aria-hidden />{L("पुष्टि करें", "Verify")}</button>
          <button type="button" onClick={() => { setStep("contact"); setOtp(""); setError(""); }} className="inline-flex min-h-11 w-full items-center justify-center text-sm text-muted hover:underline">{L("नंबर/ईमेल बदलें", "Change email or number")}</button>
        </form>
      )}
      <div className="mt-4"><Sim>{L("स्थानीय सिमुलेशन — कोई OTP या ईमेल नहीं भेजा जाता, जानकारी केवल इस ब्राउज़र में रहती है।", "Simulated locally — no OTP or email is sent; your details stay in this browser.")}</Sim></div>
    </div>
  );
}

function useSignedIn(tenant: string, locale: Locale) {
  const L = pick(locale);
  const reader = useReader(tenant);
  const gate = reader === undefined ? <div className="h-40 animate-pulse rounded-[var(--kc-radius)] bg-surface-2" aria-label="Loading" />
    : reader === null ? (
      <div className="rounded-[var(--kc-radius)] border border-dashed border-line bg-surface p-8 text-center">
        <p className="font-semibold">{L("इस पेज के लिए साइन इन करें", "Sign in to see this page")}</p>
        <div className="mt-4 flex justify-center gap-2"><Link href="/login" className={primary}>{L("साइन इन", "Sign in")}</Link><Link href="/register" className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm">{L("खाता बनाएँ", "Create account")}</Link></div>
      </div>
    ) : null;
  return { reader, gate };
}

const fmt = (iso: string | null, locale: Locale) => (iso ? new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "—");

export function AccountProfile({ tenant, locale }: { tenant: string; locale: Locale }) {
  const { reader, gate } = useSignedIn(tenant, locale);
  if (gate || !reader) return gate;
  return <ProfileForm key={reader.contact} tenant={tenant} locale={locale} initialName={reader.name} />;
}

function ProfileForm({ tenant, locale, initialName }: { tenant: string; locale: Locale; initialName: string }) {
  const L = pick(locale);
  const router = useRouter();
  const reader = useReader(tenant);
  const [name, setName] = React.useState(initialName);
  const [saved, setSaved] = React.useState(false);
  if (!reader) return null;
  return (
    <div className="space-y-6">
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim().length < 2) return; updateReader(tenant, (r) => ({ ...r, name: name.trim() })); setSaved(true); setTimeout(() => setSaved(false), 2500); }} className="space-y-4 rounded-[var(--kc-radius)] border border-line bg-surface p-5">
        <div><label htmlFor="p-name" className="mb-1 block text-sm font-medium">{L("नाम", "Name")}</label><input id="p-name" className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
        <div><p className="mb-1 text-sm font-medium">{L("ईमेल / मोबाइल", "Email / mobile")}</p><p className="text-sm text-muted">{reader.contact}</p></div>
        <div><p className="mb-1 text-sm font-medium">{L("सदस्य बने", "Member since")}</p><p className="text-sm text-muted">{fmt(reader.joinedAt, locale)}</p></div>
        <div className="flex items-center gap-3"><button type="submit" className={primary}>{L("सहेजें", "Save")}</button>{saved && <span role="status" className="text-sm text-green-700"><CheckCircle2 className="mr-1 inline size-4" aria-hidden />{L("सहेजा गया", "Saved")}</span>}</div>
      </form>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/account/bookmarks" className="rounded-[var(--kc-radius)] border border-line bg-surface p-4 hover:border-[var(--kc-primary)]"><p className="font-semibold">{L("सहेजी गई ख़बरें", "Bookmarks")}</p><p className="text-sm text-muted">{reader.bookmarks.length} {L("ख़बरें", "stories")}</p></Link>
        <Link href="/account/subscription" className="rounded-[var(--kc-radius)] border border-line bg-surface p-4 hover:border-[var(--kc-primary)]"><p className="font-semibold">{L("सदस्यता", "Subscription")}</p><p className="text-sm text-muted">{reader.plan === "subscriber" ? L("सक्रिय", "Active") : L("मुफ़्त पाठक", "Free reader")}</p></Link>
      </div>
      <button type="button" onClick={() => { writeReader(tenant, null); router.push("/"); }} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line px-4 text-sm hover:bg-surface-2"><LogOut className="size-4" aria-hidden />{L("साइन आउट", "Sign out")}</button>
    </div>
  );
}

export function Bookmarks({ tenant, locale, articles }: { tenant: string; locale: Locale; articles: { id: string; title: string; href: string; image: string; category: string }[] }) {
  const L = pick(locale);
  const { reader, gate } = useSignedIn(tenant, locale);
  if (gate || !reader) return gate;
  const list = reader.bookmarks.map((id) => articles.find((a) => a.id === id)).filter((a) => !!a);
  if (!list.length) {
    return (
      <div className="rounded-[var(--kc-radius)] border border-dashed border-line bg-surface p-10 text-center">
        <p className="font-semibold">{L("अभी कोई ख़बर सहेजी नहीं गई", "No saved stories yet")}</p>
        <p className="mt-1 text-sm text-muted">{L("किसी भी ख़बर पर “सहेजें” बटन दबाएँ, वह यहाँ दिखेगी।", "Press “Save” on any story and it will appear here.")}</p>
        <Link href="/latest" className={`${primary} mt-4`}>{L("ताज़ा ख़बरें देखें", "Browse latest news")}</Link>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line rounded-[var(--kc-radius)] border border-line bg-surface">
      {list.map((a) => (
        <li key={a.id} className="flex items-center gap-3 p-3">
          <img src={a.image} alt="" width={128} height={72} loading="lazy" className="aspect-video w-24 shrink-0 rounded object-cover sm:w-32" />
          <Link href={a.href} className="min-w-0 flex-1"><span className="block text-xs font-semibold text-[color-mix(in_srgb,var(--kc-primary)_65%,black)]">{a.category}</span><span className="line-clamp-2 font-semibold hover:underline">{a.title}</span></Link>
          <button type="button" onClick={() => updateReader(tenant, (r) => ({ ...r, bookmarks: r.bookmarks.filter((b) => b !== a.id) }))} aria-label={`${L("हटाएँ", "Remove")}: ${a.title}`} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-danger"><BookmarkX className="size-5" aria-hidden /></button>
        </li>
      ))}
    </ul>
  );
}

export const readerPlans = [
  { id: "monthly" as const, priceInr: 99, hi: "मासिक", en: "Monthly", noteHi: "हर महीने नवीनीकरण", noteEn: "Renews every month" },
  { id: "yearly" as const, priceInr: 999, hi: "वार्षिक", en: "Yearly", noteHi: "2 महीने मुफ़्त", noteEn: "2 months free" },
];

export function SubscriptionStatus({ tenant, locale }: { tenant: string; locale: Locale }) {
  const L = pick(locale);
  const { reader, gate } = useSignedIn(tenant, locale);
  if (gate || !reader) return gate;
  if (reader.plan !== "subscriber") {
    return (
      <div className="rounded-[var(--kc-radius)] border border-line bg-surface p-6">
        <p className="font-semibold">{L("आप अभी मुफ़्त पाठक हैं", "You are on the free plan")}</p>
        <p className="mt-1 text-sm text-muted">{L("ई-पेपर के सभी पृष्ठ और विज्ञापन-मुक्त अनुभव के लिए सदस्यता लें।", "Subscribe for every e-paper page and an ad-light experience.")}</p>
        <Link href="/subscribe" className={`${primary} mt-4`}><Crown className="size-4" aria-hidden />{L("सदस्यता लें", "Subscribe")}</Link>
      </div>
    );
  }
  const plan = readerPlans.find((p) => p.id === reader.interval) ?? readerPlans[0]!;
  return (
    <div className="space-y-4 rounded-[var(--kc-radius)] border border-line bg-surface p-6">
      <p className="flex items-center gap-2 text-lg font-bold"><Crown className="size-5 text-amber" aria-hidden />{L("सब्सक्राइबर", "Subscriber")} · {L(plan.hi, plan.en)}</p>
      <dl className="grid gap-2 text-sm sm:grid-cols-[max-content_1fr] sm:gap-x-6">
        <dt className="font-medium">{L("राशि", "Amount")}</dt><dd>₹{plan.priceInr} {L("(GST सहित)", "(incl. GST)")}</dd>
        <dt className="font-medium">{reader.cancelAtPeriodEnd ? L("समाप्ति", "Ends on") : L("अगला नवीनीकरण", "Renews on")}</dt><dd>{fmt(reader.renewsAt, locale)}</dd>
        <dt className="font-medium">{L("भुगतान", "Payment")}</dt><dd>Razorpay ({L("होस्टेड चेकआउट", "hosted checkout")})</dd>
      </dl>
      {reader.cancelAtPeriodEnd ? (
        <button type="button" onClick={() => updateReader(tenant, (r) => ({ ...r, cancelAtPeriodEnd: false }))} className={primary}>{L("सदस्यता फिर शुरू करें", "Resume subscription")}</button>
      ) : (
        <button type="button" onClick={() => updateReader(tenant, (r) => ({ ...r, cancelAtPeriodEnd: true }))} className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm hover:bg-surface-2">{L("अवधि के अंत में रद्द करें", "Cancel at period end")}</button>
      )}
      {reader.cancelAtPeriodEnd && <p role="status" className="text-sm text-muted">{L("अवधि के अंत तक सभी सुविधाएँ मिलती रहेंगी।", "You keep full access until the period ends.")}</p>}
      <Sim>{L("स्थानीय सिमुलेशन — कोई भुगतान नहीं लिया गया।", "Simulated locally — no payment was taken.")}</Sim>
    </div>
  );
}

/** Reader pricing + mock Razorpay checkout. Card details are never collected here: payment happens on the provider's hosted page. */
export function SubscribePlans({ tenant, locale, publication }: { tenant: string; locale: Locale; publication: string }) {
  const L = pick(locale);
  const reader = useReader(tenant);
  const ref = React.useRef<HTMLDialogElement>(null);
  const [plan, setPlan] = React.useState<(typeof readerPlans)[number] | null>(null);
  const [state, setState] = React.useState<"review" | "redirecting" | "done">("review");

  const open = (p: (typeof readerPlans)[number]) => { setPlan(p); setState("review"); ref.current?.showModal(); };
  function pay() {
    setState("redirecting");
    setTimeout(() => {
      const months = plan?.id === "yearly" ? 12 : 1;
      const renews = new Date(Date.parse("2026-12-10T05:30:00.000Z"));
      renews.setMonth(renews.getMonth() + months);
      updateReader(tenant, (r) => ({ ...r, plan: "subscriber", interval: plan!.id, renewsAt: renews.toISOString(), cancelAtPeriodEnd: false }));
      setState("done");
    }, 1200);
  }

  const perks = [L("ई-पेपर के सभी पृष्ठ और पुराने अंक", "Every e-paper page and the archive"), L("पत्रिका के विशेषांक", "Magazine specials"), L("PDF डाउनलोड", "PDF downloads"), L("कम विज्ञापन", "Fewer ads")];
  return (
    <>
      {reader?.plan === "subscriber" && <p role="status" className="mb-4 rounded-md bg-green-50 px-4 py-3 text-sm text-green-900"><CheckCircle2 className="mr-1 inline size-4" aria-hidden />{L("आप पहले से सब्सक्राइबर हैं।", "You are already a subscriber.")} <Link href="/account/subscription" className="font-semibold underline">{L("सदस्यता देखें", "View subscription")}</Link></p>}
      <ul className="grid gap-4 md:grid-cols-2">
        {readerPlans.map((p) => (
          <li key={p.id} className={`flex flex-col rounded-[var(--kc-radius)] border-2 bg-surface p-6 ${p.id === "yearly" ? "border-[var(--kc-primary)]" : "border-line"}`}>
            {p.id === "yearly" && <span className="mb-2 self-start rounded bg-[var(--kc-primary)] px-2 py-0.5 text-xs font-bold text-white">{L("सबसे लोकप्रिय", "Most popular")}</span>}
            <p className="text-lg font-bold">{L(p.hi, p.en)}</p>
            <p className="mt-1"><span className="text-4xl font-black">₹{p.priceInr}</span><span className="text-muted"> / {p.id === "yearly" ? L("वर्ष", "year") : L("माह", "month")}</span></p>
            <p className="text-sm text-muted">{L(p.noteHi, p.noteEn)} · {L("GST सहित", "incl. GST")}</p>
            <ul className="my-4 flex-1 space-y-1.5 text-sm">{perks.map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600" aria-hidden />{x}</li>)}</ul>
            {reader === null ? (
              <Link href="/register" className={primary}>{L("खाता बनाकर सदस्यता लें", "Create an account to subscribe")}</Link>
            ) : (
              <button type="button" disabled={reader === undefined || reader.plan === "subscriber"} onClick={() => open(p)} className={primary}>{L("सदस्यता लें", "Subscribe")}</button>
            )}
          </li>
        ))}
      </ul>

      <dialog ref={ref} aria-labelledby="pay-h" className="m-auto w-[min(440px,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-0 text-fg backdrop:bg-slate-950/50">
        <div className="border-b border-line bg-[#0C2451] px-5 py-3 text-white"><p id="pay-h" className="font-semibold">Razorpay · {L("सुरक्षित चेकआउट (डेमो)", "Secure checkout (demo)")}</p></div>
        <div className="space-y-4 p-5 text-sm">
          {state === "done" ? (
            <div role="status" className="space-y-3 text-center">
              <CheckCircle2 className="mx-auto size-12 text-green-600" aria-hidden />
              <p className="text-lg font-bold">{L("भुगतान सफल! आप अब सब्सक्राइबर हैं।", "Payment successful — you're subscribed!")}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/epaper" className={primary} onClick={() => ref.current?.close()}>{L("ई-पेपर पढ़ें", "Read the e-paper")}</Link>
                <button type="button" onClick={() => ref.current?.close()} className="inline-flex min-h-11 items-center rounded-md border border-line px-4">{L("बंद करें", "Close")}</button>
              </div>
            </div>
          ) : plan && (
            <>
              <dl className="grid grid-cols-2 gap-y-1">
                <dt className="text-muted">{L("प्रकाशन", "Publication")}</dt><dd className="text-right font-medium">{publication}</dd>
                <dt className="text-muted">{L("योजना", "Plan")}</dt><dd className="text-right font-medium">{L(plan.hi, plan.en)}</dd>
                <dt className="text-muted">{L("कुल (GST सहित)", "Total (incl. GST)")}</dt><dd className="text-right text-lg font-bold">₹{plan.priceInr}</dd>
              </dl>
              <p className="flex items-start gap-2 rounded-md bg-surface-2 p-3"><Lock className="mt-0.5 size-4 shrink-0" aria-hidden />{L("असली सिस्टम में अब आप Razorpay के होस्टेड पेज पर जाएँगे और UPI, कार्ड या नेटबैंकिंग से वहीं भुगतान करेंगे। यह साइट कार्ड नंबर कभी नहीं लेती और न ही सहेजती है।", "In production you would now go to Razorpay's hosted page and pay there by UPI, card or net banking. This site never asks for or stores card numbers.")}</p>
              <button type="button" onClick={pay} disabled={state === "redirecting"} className={`${primary} w-full`}><ExternalLink className="size-4" aria-hidden />{state === "redirecting" ? L("Razorpay पर भेजा जा रहा है…", "Redirecting to Razorpay…") : L("भुगतान सिम्युलेट करें", "Simulate payment")}</button>
              <button type="button" onClick={() => ref.current?.close()} className="inline-flex min-h-11 w-full items-center justify-center rounded-md text-muted hover:bg-surface-2">{L("रद्द करें", "Cancel")}</button>
              <Sim>{L("मॉक चेकआउट — कोई पैसा नहीं कटता।", "Mock checkout — no money is charged.")}</Sim>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
