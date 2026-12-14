"use client";

import * as React from "react";
import { z } from "zod";
import { useQuery } from "@khabarcloud/api-client";
import type { BillingProfile } from "@khabarcloud/mock-data";
import { Button, Card, CardBody, CardHeader, Field, Input, Select, Textarea, toast } from "@khabarcloud/ui";
import { GSTIN_RE, SUPPLIER, saveBillingProfile, states } from "@/lib/services/billing";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";

const schema = z.object({
  legalName: z.string().trim().min(3, "Enter the registered business name"),
  gstin: z.string().trim().toUpperCase().refine((v) => v === "" || GSTIN_RE.test(v), "GSTIN must be 15 characters, e.g. 23ABCDE1234F1Z5"),
  stateCode: z.string().regex(/^\d{2}$/, "Pick a state"),
  address: z.string().trim().min(5, "Enter the billing address"),
  city: z.string().trim().min(2, "Enter the city"),
  pin: z.string().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code"),
  email: z.string().trim().email("Enter a valid email for invoices"),
}).refine((v) => !v.gstin || v.gstin.slice(0, 2) === v.stateCode, { path: ["gstin"], message: "First 2 digits of GSTIN must match the state code" });

type Form = Omit<BillingProfile, "tenantId">;

export default function BillingDetailsPage() {
  const L = useL();
  const { tenant } = useCurrent();
  const tid = tenant!.id;
  const profile = useQuery((db) => db.billingProfiles.find((p) => p.tenantId === tid), [tid]);
  const [f, setF] = React.useState<Form>(() => ({ legalName: profile?.legalName ?? "", gstin: profile?.gstin ?? "", stateCode: profile?.stateCode ?? "", address: profile?.address ?? "", city: profile?.city ?? "", pin: profile?.pin ?? "", email: profile?.email ?? "" }));
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(f);
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setErrors({});
    setBusy(true);
    await saveBillingProfile({ tenantId: tid, ...r.data });
    setF(r.data);
    setBusy(false);
    toast(L("Billing details saved", "बिलिंग विवरण सहेजा गया"), { description: L("Used on your next invoice.", "अगले इनवॉइस पर लागू होगा।") });
  };
  const gstPreview = f.gstin.length === 15 ? (f.stateCode === SUPPLIER.stateCode ? L("Intra-state: CGST 9% + SGST 9%", "राज्य के भीतर: CGST 9% + SGST 9%") : L("Inter-state: IGST 18%", "अंतर-राज्य: IGST 18%")) : null;

  return (
    <Card className="max-w-3xl">
      <CardHeader title={L("GST details & billing address", "GST विवरण व बिलिंग पता")} description={L("Printed on every tax invoice.", "हर कर इनवॉइस पर छपता है।")} />
      <CardBody>
        <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          <Field label={L("Legal business name", "क़ानूनी व्यावसायिक नाम")} htmlFor="b-name" error={errors.legalName} required className="sm:col-span-2"><Input id="b-name" value={f.legalName} onChange={set("legalName")} aria-invalid={!!errors.legalName} /></Field>
          <Field label="GSTIN" htmlFor="b-gstin" error={errors.gstin} hint={gstPreview ?? L("Optional. 15 characters; leave empty if unregistered.", "वैकल्पिक। 15 अक्षर; पंजीकृत न हों तो ख़ाली छोड़ें।")}>
            <Input id="b-gstin" value={f.gstin} onChange={(e) => setF((p) => ({ ...p, gstin: e.target.value.toUpperCase().replace(/\s/g, "") }))} maxLength={15} className="font-mono uppercase" aria-invalid={!!errors.gstin} autoComplete="off" />
          </Field>
          <Field label={L("State (place of supply)", "राज्य (आपूर्ति स्थान)")} htmlFor="b-state" error={errors.stateCode} required>
            <Select id="b-state" value={f.stateCode} onChange={set("stateCode")} aria-invalid={!!errors.stateCode}>
              <option value="">{L("Choose state", "राज्य चुनें")}</option>
              {states.map(([c, n]) => <option key={c} value={c}>{c} — {n}</option>)}
            </Select>
          </Field>
          <Field label={L("Address", "पता")} htmlFor="b-addr" error={errors.address} required className="sm:col-span-2"><Textarea id="b-addr" value={f.address} onChange={set("address")} className="min-h-16" aria-invalid={!!errors.address} /></Field>
          <Field label={L("City", "शहर")} htmlFor="b-city" error={errors.city} required><Input id="b-city" value={f.city} onChange={set("city")} aria-invalid={!!errors.city} /></Field>
          <Field label={L("PIN code", "पिन कोड")} htmlFor="b-pin" error={errors.pin} required><Input id="b-pin" value={f.pin} onChange={set("pin")} inputMode="numeric" maxLength={6} aria-invalid={!!errors.pin} /></Field>
          <Field label={L("Invoice email", "इनवॉइस ईमेल")} htmlFor="b-email" error={errors.email} required className="sm:col-span-2"><Input id="b-email" type="email" value={f.email} onChange={set("email")} aria-invalid={!!errors.email} /></Field>
          <div className="flex justify-end sm:col-span-2"><Button type="submit" loading={busy}>{L("Save details", "विवरण सहेजें")}</Button></div>
        </form>
      </CardBody>
    </Card>
  );
}
