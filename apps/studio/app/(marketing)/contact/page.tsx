"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { delay } from "@khabarcloud/api-client";
import { Button, Field, Input, Select, SimulatedNote, Textarea, toast } from "@khabarcloud/ui";
import { useL } from "@/lib/i18n";
import { Reveal } from "@/components/marketing/motion";
import { PageHero } from "@/components/marketing/sections";

export default function ContactPage() {
  const L = useL();
  const schema = z.object({
    name: z.string().trim().min(2, L("Enter your name", "अपना नाम लिखें")),
    email: z.string().trim().email(L("Enter a valid email", "सही ईमेल लिखें")),
    phone: z.string().trim().regex(/^([6-9]\d{9})?$/, L("Enter a 10-digit mobile number or leave empty", "10 अंकों का मोबाइल नंबर लिखें या ख़ाली छोड़ें")),
    publication: z.string().trim().max(80),
    topic: z.enum(["sales", "migration", "support", "partnership"]),
    message: z.string().trim().min(20, L("Tell us a little more (20+ characters)", "थोड़ा और बताएँ (20+ अक्षर)")).max(2000),
  });
  type Form = z.infer<typeof schema>;
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { topic: "sales", phone: "", publication: "" } });
  const [sent, setSent] = React.useState(false);

  const onSubmit = async () => {
    await delay(700); // simulated network call
    setSent(true);
    reset();
    toast(L("Message sent", "संदेश भेजा गया"), { description: L("Our team replies within one working day.", "हमारी टीम एक कार्यदिवस में जवाब देगी।") });
  };

  const cards = [
    { icon: Mail, t: L("Email", "ईमेल"), v: "hello@khabarcloud.in", href: "mailto:hello@khabarcloud.in", tone: "bg-brand" },
    { icon: MessageCircle, t: "WhatsApp", v: "+91 73140 02026", href: "https://wa.me/917314002026", tone: "bg-green-700" },
    { icon: Phone, t: L("Phone", "फ़ोन"), v: "+91 731 400 2026", href: "tel:+917314002026", tone: "bg-navy" },
    { icon: MapPin, t: L("Office", "कार्यालय"), v: L("3rd floor, Vijay Nagar, Indore, Madhya Pradesh 452010", "तीसरी मंज़िल, विजय नगर, इंदौर, मध्य प्रदेश 452010"), href: null, tone: "bg-amber text-slate-900" },
  ];

  return (
    <>
      <PageHero eyebrow={L("Contact", "संपर्क")} title={L("Talk to us", "हमसे बात करें")}
        intro={L("Moving from WordPress or a print DTP setup? We help you migrate stories, redirects and ad bookings.", "वर्डप्रेस या प्रिंट DTP से आ रहे हैं? हम ख़बरें, रीडायरेक्ट और विज्ञापन बुकिंग माइग्रेट करने में मदद करते हैं।")} className="pb-6" />
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 pb-24 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-4">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {cards.map((c, i) => {
              const body = (
                <>
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl text-white ${c.tone}`}><c.icon className="size-5" aria-hidden /></span>
                  <span className="min-w-0"><span className="block text-sm text-muted">{c.t}</span><span className="block break-words font-semibold">{c.v}</span></span>
                </>
              );
              const cls = "flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-all";
              return (
                <Reveal as="li" key={c.t} variant="left" delay={i * 80}>
                  {c.href ? <a href={c.href} className={`${cls} hover:-translate-y-0.5 hover:border-brand hover:shadow-lg`} {...(c.href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{body}</a> : <div className={cls}>{body}</div>}
                </Reveal>
              );
            })}
          </ul>
          <Reveal variant="up" delay={300} className="flex items-start gap-3 rounded-2xl bg-navy-900 p-5 text-sm text-slate-300">
            <Clock className="mt-0.5 size-5 shrink-0 text-rose-300" aria-hidden />
            <p><span className="font-semibold text-white">{L("Mon–Sat, 10 am–7 pm IST", "सोम–शनि, सुबह 10–शाम 7")}</span><br />{L("Breaking-news emergencies on Pro and Business get WhatsApp support round the clock.", "प्रो और बिज़नेस पर ब्रेकिंग-न्यूज़ आपात स्थिति में चौबीसों घंटे WhatsApp सहायता।")}</p>
          </Reveal>
        </div>

        <Reveal variant="right" className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 shadow-[0_30px_80px_-40px_rgb(15_23_42/0.45)] sm:p-8">
          {sent ? (
            <div role="status" className="flex min-h-[420px] flex-col items-center justify-center text-center">
              <svg viewBox="0 0 52 52" className="kc-check-circle size-20" aria-hidden>
                <circle cx="26" cy="26" r="25" fill="#15803d" />
                <path className="kc-check-path" pathLength={1} d="M15 27 l7 7 l15 -16" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <h2 className="kc-rise mt-6 text-2xl font-extrabold" style={{ ["--d" as string]: "500ms" }}>{L("Thanks! Message received.", "धन्यवाद! संदेश मिल गया।")}</h2>
              <p className="kc-rise mt-2 max-w-sm text-muted" style={{ ["--d" as string]: "600ms" }}>{L("Thanks! We received your message and will reply within one working day.", "धन्यवाद! आपका संदेश मिल गया, हम एक कार्यदिवस में जवाब देंगे।")}</p>
              <Button variant="outline" className="kc-rise mt-6 h-11" style={{ ["--d" as string]: "700ms" }} onClick={() => setSent(false)}>{L("Send another message", "एक और संदेश भेजें")}</Button>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold">{L("Send us a message", "हमें संदेश भेजें")}</h2>
              <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label={L("Your name", "आपका नाम")} htmlFor="c-name" error={errors.name?.message} required><Input id="c-name" autoComplete="name" aria-invalid={!!errors.name} {...register("name")} /></Field>
                <Field label={L("Email", "ईमेल")} htmlFor="c-email" error={errors.email?.message} required><Input id="c-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} /></Field>
                <Field label={L("Mobile (optional)", "मोबाइल (वैकल्पिक)")} htmlFor="c-phone" error={errors.phone?.message}><Input id="c-phone" inputMode="numeric" autoComplete="tel-national" aria-invalid={!!errors.phone} {...register("phone")} /></Field>
                <Field label={L("Publication (optional)", "प्रकाशन (वैकल्पिक)")} htmlFor="c-pub"><Input id="c-pub" {...register("publication")} /></Field>
                <Field label={L("Topic", "विषय")} htmlFor="c-topic" className="sm:col-span-2">
                  <Select id="c-topic" {...register("topic")}>
                    <option value="sales">{L("Plans & pricing", "प्लान व क़ीमतें")}</option>
                    <option value="migration">{L("Migration from another platform", "दूसरे प्लेटफ़ॉर्म से माइग्रेशन")}</option>
                    <option value="support">{L("Help with my account", "मेरे खाते में मदद")}</option>
                    <option value="partnership">{L("Agency / partnership", "एजेंसी / साझेदारी")}</option>
                  </Select>
                </Field>
                <Field label={L("Message", "संदेश")} htmlFor="c-msg" error={errors.message?.message} className="sm:col-span-2" required><Textarea id="c-msg" rows={5} aria-invalid={!!errors.message} {...register("message")} /></Field>
                <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2">
                  <SimulatedNote>{L("Demo form — nothing is sent.", "डेमो फ़ॉर्म — कुछ भेजा नहीं जाता।")}</SimulatedNote>
                  <Button type="submit" loading={isSubmitting} className="h-11 px-6">{L("Send message", "संदेश भेजें")}</Button>
                </div>
              </form>
            </>
          )}
        </Reveal>
      </div>
    </>
  );
}
