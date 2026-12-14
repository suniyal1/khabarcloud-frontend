"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { signupInput } from "@khabarcloud/mock-data";
import { Button, Checkbox, Field, Input } from "@khabarcloud/ui";
import { AuthShell } from "@/components/marketing/auth-shell";
import { useL } from "@/lib/i18n";
import { saveSignupDraft } from "@/app/onboarding/draft";
import { bff, googleError } from "@/lib/bff";
import { GoogleButton } from "@/components/marketing/google-button";

const schema = signupInput.pick({ name: true, contact: true }).extend({
  terms: z.literal(true, { message: "Please accept the terms to continue" }),
});
type Values = z.input<typeof schema>;

export default function Page() {
  return <React.Suspense><Signup /></React.Suspense>;
}

function Signup() {
  const L = useL();
  const router = useRouter();
  const plan = useSearchParams().get("plan");
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: "", contact: "", terms: false as unknown as true } });
  const onSubmit = handleSubmit(async (v) => {
    saveSignupDraft({ name: v.name.trim(), contact: v.contact.trim() });
    router.push(`/onboarding?from=signup${plan ? `&plan=${encodeURIComponent(plan)}` : ""}`);
  });
  const [googleErr, setGoogleErr] = React.useState("");
  // Google: account is created straight away (e-mail verified by Google), then the publication steps continue in onboarding
  const withGoogle = async (credential: string) => {
    if (!watch("terms")) return setGoogleErr(L("Please accept the terms to continue", "आगे बढ़ने के लिए नियम स्वीकार करें"));
    try {
      await bff.google(credential, "signup");
      router.push(`/onboarding${plan ? `?plan=${encodeURIComponent(plan)}` : ""}`);
    } catch (err) {
      setGoogleErr(googleError(err, L));
    }
  };
  const perks = [L("Live site on your own sub-domain in seconds", "सेकंडों में आपके सब-डोमेन पर लाइव साइट"), L("14-day Pro trial; no charge until it ends", "14 दिन का प्रो ट्रायल; ख़त्म होने तक कोई शुल्क नहीं"), L("Hindi, English and other Indian languages", "हिन्दी, अंग्रेज़ी और अन्य भारतीय भाषाएँ")];
  return (
    <AuthShell title={L("Start your news site", "अपनी न्यूज़ साइट शुरू करें")} description={L("Create your account, then set up your publication in a few steps.", "खाता बनाएँ, फिर कुछ चरणों में अपना प्रकाशन सेट करें।")}
      footer={<>{L("Already have an account?", "पहले से खाता है?")} <Link href="/login" className="font-semibold text-brand underline">{L("Sign in", "साइन इन")}</Link></>}>
      <ul className="mb-5 space-y-1.5 rounded-xl bg-surface-2 p-3 text-sm">
        {perks.map((p) => <li key={p} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />{p}</li>)}
      </ul>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={L("Full name", "पूरा नाम")} htmlFor="su-name" error={errors.name?.message} required>
          <Input id="su-name" autoComplete="name" {...register("name")} aria-invalid={!!errors.name || undefined} />
        </Field>
        <Field label={L("Email or mobile number", "ईमेल या मोबाइल नंबर")} htmlFor="su-contact" error={errors.contact?.message} hint={L("We will send a one-time code to verify it.", "सत्यापन के लिए एक कोड भेजा जाएगा।")} required>
          <Input id="su-contact" autoComplete="username" {...register("contact")} aria-invalid={!!errors.contact || undefined} />
        </Field>
        <div>
          <Checkbox id="su-terms" checked={!!watch("terms")} onChange={(v) => setValue("terms", v as true, { shouldValidate: true })}
            label={<span>{L("I agree to the", "मैं सहमत हूँ")} <Link href="/terms" className="text-brand underline">{L("Terms", "नियमों")}</Link> {L("and", "और")} <Link href="/privacy" className="text-brand underline">{L("Privacy policy", "गोपनीयता नीति")}</Link></span>} />
          {errors.terms && <p className="text-xs text-danger" role="alert">{L("Please accept the terms to continue", "आगे बढ़ने के लिए नियम स्वीकार करें")}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} disabled={!watch("terms")}>{L("Continue", "आगे बढ़ें")}</Button>
      </form>
      <div className="mt-4">
        <GoogleButton mode="signup" onCredential={withGoogle} disabled={!watch("terms")} />
        {googleErr && <p className="mt-2 text-center text-sm text-danger" role="alert">{googleErr}</p>}
      </div>
    </AuthShell>
  );
}
