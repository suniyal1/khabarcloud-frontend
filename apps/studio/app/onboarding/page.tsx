"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ExternalLink, Loader2, XCircle, Globe, Sparkles } from "lucide-react";
import { signupInput, type SignupInput } from "@khabarcloud/mock-data";
import { useDb } from "@khabarcloud/api-client";
import { languages, newspaperCategories, plans, TRIAL_DAYS, type PlanCode } from "@khabarcloud/config";
import { Badge, Button, Field, Input, Progress, SimulatedNote, cn, toast } from "@khabarcloud/ui";
import { AuthShell } from "@/components/marketing/auth-shell";
import { OtpBlock } from "@/components/marketing/auth-otp";
import { useSession, useHydrated } from "@/lib/session";
import { useL, inr } from "@/lib/i18n";
import { slugify, type SlugProblem } from "@/lib/services/auth";
import { bff, otpSendError, toIdentifier } from "@/lib/bff";
import { cardDigits, cvvValid, expiryValid, formatCardNumber, formatExpiry, luhnValid } from "@/lib/card";
import { readSignupDraft, clearSignupDraft } from "./draft";

const STEPS: [string, string][] = [
  ["Create account", "खाता बनाएँ"], ["Verify code", "कोड सत्यापन"], ["Publication name", "प्रकाशन का नाम"], ["Language", "भाषा"],
  ["Newspaper category", "अख़बार की श्रेणी"], ["Template", "टेम्पलेट"], ["Sub-domain", "सब-डोमेन"], ["Availability check", "उपलब्धता जाँच"],
  ["Plan", "प्लान"], ["Card", "कार्ड"], ["Review", "समीक्षा"], ["Provisioning", "सेटअप"], ["Success", "सफल"], ["Dashboard", "डैशबोर्ड"],
];
const S = { account: 0, otp: 1, name: 2, lang: 3, cat: 4, tpl: 5, slug: 6, check: 7, plan: 8, card: 9, review: 10, provision: 11, success: 12, done: 13 } as const;
const N = STEPS.length;
type Card = { name: string; number: string; expiry: string; cvv: string };
const noCard: Card = { name: "", number: "", expiry: "", cvv: "" };
const catHi: Record<string, string> = { "Daily newspaper": "दैनिक अख़बार", "Weekly newspaper": "साप्ताहिक अख़बार", "City news portal": "शहर का न्यूज़ पोर्टल", Magazine: "पत्रिका", "TV / digital news": "टीवी / डिजिटल न्यूज़", "Community bulletin": "सामुदायिक बुलेटिन" };

type SlugState = { status: "idle" | "checking" | "ok" | "bad"; problem: SlugProblem; suggestions: string[] };

export default function Page() {
  return <React.Suspense><Onboarding /></React.Suspense>;
}

function Choice<T extends string>({ name, value, onChange, options, cols = 2 }: { name: string; value: T; onChange: (v: T) => void; options: { value: T; title: React.ReactNode; desc?: React.ReactNode; aside?: React.ReactNode; swatch?: number }[]; cols?: 2 | 3 }) {
  return (
    <div role="radiogroup" className={cn("grid gap-3 sm:grid-cols-2", cols === 3 && "lg:grid-cols-3")}>
      {options.map((o) => (
        <label key={o.value} className={cn("relative flex min-h-14 cursor-pointer gap-3 rounded-xl border-2 p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand", value === o.value ? "border-brand bg-brand-50/50 dark:bg-rose-950/30" : "border-line hover:border-muted")}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
          {o.swatch !== undefined && (
            <span aria-hidden className="flex h-16 w-20 shrink-0 flex-col gap-1 rounded-md p-1.5" style={{ background: `hsl(${o.swatch} 40% 92%)` }}>
              <span className="h-2 rounded-sm" style={{ background: `hsl(${o.swatch} 60% 40%)` }} />
              <span className="flex flex-1 gap-1"><span className="flex-[2] rounded-sm bg-white/80" /><span className="flex-1 rounded-sm bg-white/60" /></span>
            </span>
          )}
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 font-medium">{o.title}{o.aside}</span>
            {o.desc && <span className="mt-0.5 block text-sm text-muted">{o.desc}</span>}
          </span>
          {value === o.value && <Check className="size-5 shrink-0 text-brand" aria-hidden />}
        </label>
      ))}
    </div>
  );
}

function Onboarding() {
  const L = useL();
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useHydrated();
  const db = useDb();
  const { account, signInAccount } = useSession();
  const planParam = params.get("plan");
  const initialPlan: PlanCode = plans.some((p) => p.code === planParam) ? (planParam as PlanCode) : "pro";

  const form = useForm<SignupInput>({
    resolver: zodResolver(signupInput),
    mode: "onTouched",
    defaultValues: { name: "", contact: "", publicationName: "", language: "hi-IN", category: "Daily newspaper", templateId: "tpl-daily", slug: "", plan: initialPlan },
  });
  const { register, watch, setValue, trigger, getValues, formState: { errors } } = form;
  const v = watch();

  const [step, setStep] = React.useState<number>(S.account);
  const [minStep, setMinStep] = React.useState<number>(S.account);
  const [challenge, setChallenge] = React.useState<{ challengeId: number; devCode: string | null } | null>(null);
  const [entered, setEntered] = React.useState("");
  const [otpError, setOtpError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [slugState, setSlugState] = React.useState<SlugState>({ status: "idle", problem: null, suggestions: [] });
  const [provDone, setProvDone] = React.useState(0);
  // shortcut: card is checked in the browser only, never sent or stored (no payment gateway yet); connect Razorpay Checkout here later
  const [card, setCard] = React.useState<Card>(noCard);
  const [cardTouched, setCardTouched] = React.useState(false);
  const [result, setResult] = React.useState<{ host: string; tenantId: number } | null>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  // Decide the starting step once the persisted session is known.
  const started = React.useRef(false);
  React.useEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    void (async () => {
      // already signed in (cookie): skip the account steps
      const me = await bff.me().catch(() => null);
      if (me) {
        signInAccount(me);
        setValue("name", me.displayName);
        setValue("contact", me.email ?? me.phone?.replace(/^\+91/, "") ?? "");
        setStep(S.name);
        setMinStep(S.name);
        return;
      }
      const draft = params.get("from") === "signup" ? readSignupDraft() : null;
      if (draft) {
        setValue("name", draft.name);
        setValue("contact", draft.contact);
        setMinStep(S.otp);
        if (await sendOtp(draft.contact)) setStep(S.otp);
        else setMinStep(S.account);
      }
    })();
  }, [hydrated, params, setValue, signInAccount]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Sends the sign-up code (purpose verify_contact) to the e-mail / mobile; false when it failed. */
  async function sendOtp(contact: string) {
    const id = toIdentifier(contact);
    if (!id) return false;
    try {
      const r = await bff.sendOtp(id);
      setChallenge({ challengeId: r.challengeId, devCode: r.devCode });
      setEntered("");
      return true;
    } catch (e) {
      toast(L("Could not send the code", "कोड नहीं भेजा जा सका"), { tone: "error", description: otpSendError(e, L, id) });
      return false;
    }
  }

  React.useEffect(() => { headingRef.current?.focus(); }, [step]);

  // Live, debounced availability check while typing the sub-domain.
  const slug = v.slug;
  React.useEffect(() => {
    if (step !== S.slug && step !== S.check) return;
    if (!slug) { setSlugState({ status: "idle", problem: null, suggestions: [] }); return; }
    let live = true;
    setSlugState((s) => ({ ...s, status: "checking" }));
    const t = setTimeout(async () => {
      const r = await bff.slugAvailability(slug).catch(() => null);
      const problem: SlugProblem = !r ? "taken" : r.available ? null : r.reason === "invalid" ? "format" : r.reason ?? "taken";
      if (live) setSlugState({ status: problem ? "bad" : "ok", problem, suggestions: [] });
    }, step === S.slug ? 400 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [slug, step]);

  // Provisioning: run the simulated transaction and animate the PDF §6.4 steps alongside it.
  const provStarted = React.useRef(false);
  React.useEffect(() => {
    if (step !== S.provision || provStarted.current) return;
    provStarted.current = true;
    const f = getValues();
    const p = bff.provisionTenant(crypto.randomUUID(), { slug: f.slug, name: f.publicationName, defaultLanguageCode: f.language, planCode: f.plan, templateCode: f.templateId })
      .then(async (r) => { signInAccount(await bff.me()); useSession.setState({ realTenantId: r.tenantId }); return { r }; }, (e: Error) => ({ e }));
    (async () => {
      for (let i = 1; i <= 8; i++) { await new Promise((r) => setTimeout(r, 380)); setProvDone(i); }
      const out = await p;
      if ("e" in out) {
        const needsCard = (out.e as Error & { status?: number }).status === 402;
        toast(L("Could not create the site", "साइट नहीं बन सकी"), { tone: "error", description: needsCard ? L("Please add your card again.", "कृपया कार्ड फिर से जोड़ें।") : out.e.message });
        provStarted.current = false;
        setProvDone(0);
        setStep(needsCard ? S.card : S.slug);
        return;
      }
      clearSignupDraft();
      setCard(noCard);
      setResult({ host: out.r.primaryHostname, tenantId: out.r.tenantId });
      toast(L("Your site is live", "आपकी साइट लाइव है"), { description: out.r.primaryHostname });
      setStep(S.success);
    })();
  }, [step, getValues, signInAccount, L]);

  // Success screen auto-continues to the dashboard (step 13).
  const [countdown, setCountdown] = React.useState(8);
  React.useEffect(() => {
    if (step !== S.success) return;
    if (countdown <= 0) { setStep(S.done); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown]);
  React.useEffect(() => { if (step === S.done) router.push("/dashboard"); }, [step, router]);

  async function next() {
    switch (step) {
      case S.account: {
        if (!(await trigger(["name", "contact"]))) return;
        setBusy(true);
        const sent = await sendOtp(getValues("contact"));
        setBusy(false);
        return sent && setStep(S.otp);
      }
      case S.otp: {
        const id = toIdentifier(getValues("contact"));
        if (!id || !challenge) return;
        setBusy(true);
        try {
          await bff.verifyOtp(id, challenge.challengeId, entered);
          await bff.register(getValues("name").trim(), id, challenge.challengeId);
          signInAccount(await bff.me());
        } catch (e) {
          const { status, message } = e as { status?: number; message: string };
          return setOtpError(status === 401 ? L("That code is not correct", "यह कोड सही नहीं है")
            : status === 409 ? L("An account with this email/mobile already exists. Please sign in.", "इस ईमेल/मोबाइल से खाता पहले से है। कृपया साइन इन करें।") : message);
        } finally {
          setBusy(false);
        }
        setOtpError("");
        setMinStep(S.name);
        return setStep(S.name);
      }
      case S.name:
        if (!(await trigger("publicationName"))) return;
        if (!getValues("slug")) setValue("slug", slugify(getValues("publicationName")));
        return setStep(S.lang);
      case S.lang: return (await trigger("language")) && setStep(S.cat);
      case S.cat: return (await trigger("category")) && setStep(S.tpl);
      case S.tpl: return (await trigger("templateId")) && setStep(S.slug);
      case S.slug:
        if (!(await trigger("slug"))) return;
        return setStep(S.check);
      case S.check:
        if (slugState.status !== "ok") return;
        return setStep(S.plan);
      case S.plan: return (await trigger("plan")) && setStep(getValues("plan") === "free" ? S.review : S.card);
      case S.card:
        setCardTouched(true);
        return Object.values(cardErrors).every((e) => !e) && setStep(S.review);
      case S.review:
        if (!(await trigger())) return toast(L("Please fix the highlighted fields", "कृपया ग़लत फ़ील्ड ठीक करें"), { tone: "error" });
        return setStep(S.provision);
    }
  }

  const back = () => setStep((s) => Math.max(minStep, s === S.check ? S.slug : s === S.review && getValues("plan") === "free" ? S.plan : s - 1));

  const host = `${v.slug || "your-paper"}.khabarcloud.site`;
  const plan = plans.find((p) => p.code === v.plan)!;
  const tpl = db.templates.find((t) => t.id === v.templateId);
  const lang = languages.find((l) => l.code === v.language);
  const showNav = step < S.provision;
  const cardErrors = {
    name: card.name.trim().length < 2 ? L("Enter the name printed on the card", "कार्ड पर छपा नाम लिखें") : "",
    number: !luhnValid(card.number) ? L("Enter a valid card number", "सही कार्ड नंबर लिखें") : "",
    expiry: !expiryValid(card.expiry) ? L("Enter a valid expiry date (MM/YY)", "सही एक्सपायरी तारीख़ लिखें (MM/YY)") : "",
    cvv: !cvvValid(card.cvv, card.number) ? L("Enter the 3-digit CVV (4 for Amex)", "3 अंकों का CVV लिखें (Amex में 4)") : "",
  };
  const cardErr = (k: keyof Card) => (cardTouched ? cardErrors[k] || undefined : undefined);
  const nextDisabled = (step === S.otp && entered.length < 6) || (step === S.check && slugState.status !== "ok");

  if (!hydrated) return <div className="flex min-h-dvh items-center justify-center text-sm text-muted" role="status">{L("Loading…", "लोड हो रहा है…")}</div>;

  const slugMsg = slugState.problem === "format" ? L("3–30 lowercase letters, numbers or hyphens (not at the start or end).", "3–30 छोटे अंग्रेज़ी अक्षर, अंक या हाइफ़न (शुरू/अंत में नहीं)।")
    : slugState.problem === "reserved" ? L("This name is reserved by KhabarCloud.", "यह नाम KhabarCloud के लिए आरक्षित है।")
    : slugState.problem === "taken" ? L("Another publication already uses this sub-domain.", "यह सब-डोमेन पहले से किसी और प्रकाशन का है।") : "";

  const SlugStatus = (
    <div aria-live="polite" className="min-h-6 text-sm">
      {slugState.status === "checking" && <span className="inline-flex items-center gap-1.5 text-muted"><Loader2 className="size-4 animate-spin" aria-hidden />{L("Checking availability…", "उपलब्धता जाँची जा रही है…")}</span>}
      {slugState.status === "ok" && <span className="inline-flex items-center gap-1.5 text-success"><CheckCircle2 className="size-4" aria-hidden />{L(`${host} is available`, `${host} उपलब्ध है`)}</span>}
      {slugState.status === "bad" && <span className="inline-flex items-center gap-1.5 text-danger"><XCircle className="size-4" aria-hidden />{slugMsg}</span>}
      {slugState.suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="text-muted">{L("Try:", "आज़माएँ:")}</span>
          {slugState.suggestions.map((s) => <Button key={s} type="button" size="sm" variant="outline" onClick={() => setValue("slug", s, { shouldValidate: true })}>{s}</Button>)}
        </div>
      )}
    </div>
  );

  return (
    <AuthShell wide title={L("Set up your publication", "अपना प्रकाशन सेट करें")} description={L(`${TRIAL_DAYS}-day Pro trial on every plan. Paid plans need a card; nothing is charged during the trial.`, `हर प्लान पर ${TRIAL_DAYS} दिन का प्रो ट्रायल। पेड प्लान के लिए कार्ड ज़रूरी; ट्रायल में कोई शुल्क नहीं।`)}
      footer={!account && step <= S.otp ? <>{L("Already have an account?", "पहले से खाता है?")} <Link href="/login" className="font-semibold text-brand underline">{L("Sign in", "साइन इन")}</Link></> : undefined}>
      <div className="grid gap-6 lg:grid-cols-[190px_1fr]">
        <nav aria-label={L("Progress", "प्रगति")}>
          <div className="lg:hidden">
            <p className="mb-2 text-sm font-medium">{L(`Step ${step + 1} of ${N}`, `चरण ${step + 1} / ${N}`)} — {L(...STEPS[step]!)}</p>
            <Progress value={((step + 1) / N) * 100} label={L("Setup progress", "सेटअप प्रगति")} />
          </div>
          <ol className="hidden space-y-1 lg:block">
            {STEPS.map(([en, hi], i) => (
              <li key={en} aria-current={i === step ? "step" : undefined} className={cn("flex items-center gap-2 rounded-md px-2 py-1 text-sm", i === step ? "bg-surface-2 font-semibold" : i < step ? "text-fg" : "text-muted")}>
                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold", i < step ? "bg-success text-white" : i === step ? "bg-brand text-white" : "bg-surface-2 text-muted")}>
                  {i < step ? <Check className="size-3" aria-label={L("done", "पूर्ण")} /> : i + 1}
                </span>
                {L(en, hi)}
              </li>
            ))}
          </ol>
        </nav>

        <form onSubmit={(e) => { e.preventDefault(); void next(); }} noValidate className="min-w-0">
          <h2 ref={headingRef} tabIndex={-1} className="mb-4 text-lg font-semibold focus:outline-none">{L(...STEPS[step]!)}</h2>

          {step === S.account && (
            <div className="space-y-4">
              <Field label={L("Full name", "पूरा नाम")} htmlFor="ob-name" error={errors.name?.message} required><Input id="ob-name" autoComplete="name" {...register("name")} aria-invalid={!!errors.name || undefined} /></Field>
              <Field label={L("Email or mobile number", "ईमेल या मोबाइल नंबर")} htmlFor="ob-contact" error={errors.contact?.message} required><Input id="ob-contact" autoComplete="username" {...register("contact")} aria-invalid={!!errors.contact || undefined} /></Field>
            </div>
          )}

          {step === S.otp && (
            <OtpBlock to={v.contact} code={challenge?.devCode} value={entered} onChange={(x) => { setEntered(x); setOtpError(""); }} error={otpError} onResend={async () => { await sendOtp(v.contact); }} />
          )}

          {step === S.name && (
            <Field label={L("Publication name", "प्रकाशन का नाम")} htmlFor="ob-pub" error={errors.publicationName?.message} hint={L("As readers see it, e.g. सूर्योदय टाइम्स or The Pune Ledger.", "जैसा पाठक देखेंगे, जैसे सूर्योदय टाइम्स।")} required>
              <Input id="ob-pub" {...register("publicationName")} aria-invalid={!!errors.publicationName || undefined} autoFocus />
            </Field>
          )}

          {step === S.lang && (
            <Choice name="language" value={v.language} onChange={(x) => setValue("language", x, { shouldValidate: true })}
              options={languages.map((l) => ({ value: l.code as string, title: l.label, desc: l.english }))} cols={3} />
          )}

          {step === S.cat && (
            <Choice name="category" value={v.category} onChange={(x) => setValue("category", x, { shouldValidate: true })}
              options={newspaperCategories.map((c) => ({ value: c as string, title: L(c, catHi[c] ?? c) }))} />
          )}

          {step === S.tpl && (
            <Choice name="template" value={v.templateId} onChange={(x) => setValue("templateId", x, { shouldValidate: true })}
              options={db.templates.filter((t) => t.kind === "website").map((t) => ({ value: t.id, title: t.name, desc: t.description, swatch: t.hue, aside: t.isPremium ? <Badge tone="warning" className="whitespace-normal"><Sparkles className="size-3 shrink-0" aria-hidden />{L("Premium · free in trial", "प्रीमियम · ट्रायल में मुफ़्त")}</Badge> : undefined }))} />
          )}

          {step === S.slug && (
            <div className="space-y-3">
              <Field label={L("Sub-domain", "सब-डोमेन")} htmlFor="ob-slug" error={errors.slug?.message} hint={L("You can connect your own domain later from Settings → Domains.", "अपना डोमेन बाद में सेटिंग्स → डोमेन से जोड़ सकते हैं।")} required>
                <div className="flex items-stretch overflow-hidden rounded-lg border border-line focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
                  <span className="hidden items-center bg-surface-2 px-3 text-sm text-muted sm:flex" aria-hidden>https://</span>
                  <input id="ob-slug" {...register("slug", { setValueAs: (x: string) => x.trim().toLowerCase() })} aria-invalid={!!errors.slug || undefined} autoCapitalize="none" spellCheck={false}
                    className="h-11 min-w-0 flex-1 bg-surface px-3 text-sm focus:outline-none" placeholder="suryodaytimes" />
                  <span className="flex items-center bg-surface-2 px-3 text-sm text-muted">.khabarcloud.site</span>
                </div>
              </Field>
              {SlugStatus}
            </div>
          )}

          {step === S.check && (
            <div className="space-y-4">
              <p className="flex items-center gap-2 text-base font-medium"><Globe className="size-5 text-muted" aria-hidden />{host}</p>
              <ul className="space-y-2 text-sm">
                {[
                  [L("Format: 3–30 characters a–z, 0–9, -", "फ़ॉर्मैट: 3–30 अक्षर a–z, 0–9, -"), slugState.problem !== "format"],
                  [L("Not a reserved name (www, api, admin, epaper…)", "आरक्षित नाम नहीं (www, api, admin, epaper…)"), slugState.problem !== "reserved" && slugState.problem !== "format"],
                  [L("Not used by another publication", "किसी दूसरे प्रकाशन का नहीं"), slugState.status === "ok"],
                  [L("Reserved for you for 30 s while you finish (lock:slug)", "सेटअप पूरा होने तक 30 सेकंड के लिए आरक्षित (lock:slug)"), slugState.status === "ok"],
                ].map(([label, ok], i) => (
                  <li key={i} className="flex items-center gap-2">
                    {slugState.status === "checking" ? <Loader2 className="size-4 animate-spin text-muted" aria-hidden /> : ok ? <CheckCircle2 className="size-4 text-success" aria-hidden /> : <XCircle className="size-4 text-danger" aria-hidden />}
                    <span>{label as string}</span>
                    <span className="sr-only">{slugState.status === "checking" ? L("checking", "जाँच जारी") : ok ? L("passed", "सफल") : L("failed", "असफल")}</span>
                  </li>
                ))}
              </ul>
              {SlugStatus}
            </div>
          )}

          {step === S.plan && (
            <div className="space-y-3">
              <Choice name="plan" value={v.plan} onChange={(x) => setValue("plan", x, { shouldValidate: true })}
                options={plans.map((p) => ({
                  value: p.code, title: p.name,
                  aside: <span className="text-sm font-normal text-muted">{p.priceMonthly ? `${inr(p.priceMonthly)}/${L("mo", "माह")}` : L("Free", "मुफ़्त")}</span>,
                  desc: `${p.storageGb} GB · ${p.seats ? L(`${p.seats} seats`, `${p.seats} सदस्य`) : L("Unlimited seats", "असीमित सदस्य")} · ${p.editions}`,
                }))} />
              <p className="text-xs text-muted">{L(`Prices exclude 18% GST. All plans start with a ${TRIAL_DAYS}-day Pro trial. Paid plans ask for a card next; it is charged only when the trial ends.`, `कीमतों में 18% GST शामिल नहीं। सभी प्लान ${TRIAL_DAYS} दिन के प्रो ट्रायल से शुरू होते हैं। पेड प्लान में अगले चरण में कार्ड लगेगा; शुल्क ट्रायल ख़त्म होने पर ही।`)}</p>
              {v.plan === "free" && <p className="text-xs text-muted">{L("Free sites stay hidden from search engines (noindex) until 5 real articles are published.", "मुफ़्त साइटें 5 असली ख़बरें प्रकाशित होने तक सर्च इंजन से छिपी (noindex) रहती हैं।")}</p>}
            </div>
          )}

          {step === S.card && (
            <div className="space-y-4">
              <p className="text-sm">{L(`Add a debit or credit card to start the ${TRIAL_DAYS}-day trial of ${plan.name}. Nothing is charged during the trial; ${inr(plan.priceMonthly)}/month + GST starts when it ends. You can cancel any time from Billing.`,
                `${plan.name} का ${TRIAL_DAYS} दिन का ट्रायल शुरू करने के लिए डेबिट या क्रेडिट कार्ड जोड़ें। ट्रायल में कोई शुल्क नहीं; ख़त्म होने पर ${inr(plan.priceMonthly)}/माह + GST शुरू होगा। बिलिंग से कभी भी रद्द कर सकते हैं।`)}</p>
              <Field label={L("Name on card", "कार्ड पर नाम")} htmlFor="cc-name" error={cardErr("name")} required>
                <Input id="cc-name" autoComplete="cc-name" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} aria-invalid={!!cardErr("name") || undefined} />
              </Field>
              <Field label={L("Card number", "कार्ड नंबर")} htmlFor="cc-number" error={cardErr("number")} required>
                <Input id="cc-number" autoComplete="cc-number" inputMode="numeric" placeholder="1234 5678 9012 3456" value={card.number}
                  onChange={(e) => setCard({ ...card, number: formatCardNumber(e.target.value) })} aria-invalid={!!cardErr("number") || undefined} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={L("Expiry (MM/YY)", "एक्सपायरी (MM/YY)")} htmlFor="cc-exp" error={cardErr("expiry")} required>
                  <Input id="cc-exp" autoComplete="cc-exp" inputMode="numeric" placeholder="MM/YY" value={card.expiry}
                    onChange={(e) => setCard({ ...card, expiry: formatExpiry(e.target.value) })} aria-invalid={!!cardErr("expiry") || undefined} />
                </Field>
                <Field label="CVV" htmlFor="cc-csc" error={cardErr("cvv")} required>
                  <Input id="cc-csc" type="password" autoComplete="cc-csc" inputMode="numeric" maxLength={4} value={card.cvv}
                    onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) })} aria-invalid={!!cardErr("cvv") || undefined} />
                </Field>
              </div>
              <SimulatedNote>{L("Card payments are not connected yet: the card is only checked on this screen and is not saved or charged.", "कार्ड भुगतान अभी जुड़ा नहीं है: कार्ड सिर्फ़ इस स्क्रीन पर जाँचा जाता है, न सेव होता है न शुल्क लगता है।")}</SimulatedNote>
            </div>
          )}

          {step === S.review && (
            <dl className="divide-y divide-line rounded-xl border border-line">
              {([
                [L("Account", "खाता"), `${v.name} · ${v.contact}`, account ? null : S.account],
                [L("Publication", "प्रकाशन"), v.publicationName, S.name],
                [L("Language", "भाषा"), lang ? `${lang.label} (${lang.english})` : v.language, S.lang],
                [L("Category", "श्रेणी"), L(v.category, catHi[v.category] ?? v.category), S.cat],
                [L("Template", "टेम्पलेट"), tpl?.name ?? v.templateId, S.tpl],
                [L("Address", "पता"), host, S.slug],
                [L("Card", "कार्ड"), v.plan === "free" ? L("Not needed on the Free plan", "Free प्लान में ज़रूरी नहीं") : `•••• ${cardDigits(card.number).slice(-4)}`, v.plan === "free" ? null : S.card],
                [L("Plan", "प्लान"), `${plan.name}${plan.priceMonthly ? ` · ${inr(plan.priceMonthly)}/${L("mo", "माह")} + GST` : ""} · ${L(`${TRIAL_DAYS}-day Pro trial`, `${TRIAL_DAYS} दिन प्रो ट्रायल`)}`, S.plan],
              ] as [string, string, number | null][]).map(([k, val, goto]) => (
                <div key={k} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                  <dt className="w-28 text-sm text-muted">{k}</dt>
                  <dd className="min-w-0 flex-1 break-words text-sm font-medium">{val}</dd>
                  {goto !== null && <Button type="button" variant="link" size="sm" onClick={() => setStep(goto)} aria-label={L(`Edit ${k}`, `${k} बदलें`)}>{L("Edit", "बदलें")}</Button>}
                </div>
              ))}
            </dl>
          )}

          {step === S.provision && (
            <div aria-live="polite">
              <p className="mb-4 text-sm text-muted">{L("Creating everything in one transaction. Your site will be live before this finishes.", "सब कुछ एक ट्रांज़ैक्शन में बन रहा है।")}</p>
              <ol className="space-y-2.5">
                {[
                  L("Create tenant record", "टेनेंट रिकॉर्ड बनाना"),
                  L(`Add owner ${v.name}`, `मालिक ${v.name} जोड़ना`),
                  L(`Start ${TRIAL_DAYS}-day trial subscription`, `${TRIAL_DAYS} दिन की ट्रायल सदस्यता शुरू करना`),
                  L(`Apply theme from “${tpl?.name ?? "template"}”`, `“${tpl?.name ?? "टेम्पलेट"}” की थीम लगाना`),
                  L("Create 8 categories", "8 श्रेणियाँ बनाना"),
                  L("Add sample articles", "नमूना ख़बरें जोड़ना"),
                  L(`Map host ${host}`, `होस्ट ${host} मैप करना`),
                  L("Queue 4-page demo e-paper", "4 पेज का डेमो ई-पेपर कतार में डालना"),
                ].map((label, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-sm">
                    {provDone > i ? <CheckCircle2 className="size-5 text-success" aria-hidden /> : provDone === i ? <Loader2 className="size-5 animate-spin text-brand" aria-hidden /> : <span className="size-5 rounded-full border-2 border-line" aria-hidden />}
                    <span className={provDone > i ? "" : "text-muted"}>{label}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-5"><Progress value={(provDone / 8) * 100} label={L("Provisioning progress", "सेटअप प्रगति")} /></div>
            </div>
          )}

          {(step === S.success || step === S.done) && result && (
            <div className="space-y-5 text-center sm:text-left">
              <CheckCircle2 className="mx-auto size-12 text-success sm:mx-0" aria-hidden />
              <div>
                <p className="text-xl font-bold">{L(`${v.publicationName} is live!`, `${v.publicationName} लाइव है!`)}</p>
                <p className="mt-1 break-all font-mono text-sm text-brand">https://{result.host}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                <Button type="button" size="lg" onClick={() => setStep(S.done)}>{L("Go to dashboard", "डैशबोर्ड पर जाएँ")}<ArrowRight /></Button>
                <a href={`http://localhost:4100/?tenant=${v.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-lg border border-line px-5 text-sm font-medium hover:bg-surface-2">
                  <ExternalLink className="size-4" aria-hidden />{L("Open site", "साइट खोलें")}
                </a>
              </div>
              <p className="text-sm text-muted" aria-live="polite">{step === S.done ? L("Redirecting…", "रीडायरेक्ट हो रहा है…") : L(`Opening your dashboard in ${countdown}s`, `${countdown} सेकंड में डैशबोर्ड खुलेगा`)}</p>
              <SimulatedNote>{L("Your newsroom is saved in the database. The Studio screens and the public site (port 4100) still show demo content for now.", "आपका न्यूज़रूम डेटाबेस में सेव हो गया है। स्टूडियो की अंदर की स्क्रीन और पब्लिक साइट (4100) अभी डेमो सामग्री दिखाती हैं।")}</SimulatedNote>
            </div>
          )}

          {showNav && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
              <Button type="button" variant="ghost" onClick={back} disabled={step <= minStep}><ArrowLeft />{L("Back", "वापस")}</Button>
              <Button type="submit" size="lg" loading={busy} disabled={nextDisabled}>
                {step === S.review ? L("Create my site", "मेरी साइट बनाएँ") : L("Next", "आगे")}<ArrowRight />
              </Button>
            </div>
          )}
        </form>
      </div>
    </AuthShell>
  );
}
