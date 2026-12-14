"use client";

import * as React from "react";
import { z } from "zod";
import { roles } from "@khabarcloud/config";
import { Avatar, Button, Card, CardBody, CardHeader, Field, Input, PageHeader, SimulatedNote, toast } from "@khabarcloud/ui";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { updateProfile } from "@/lib/services/settings";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your full name / पूरा नाम लिखें"),
  email: z.string().trim().refine((v) => v === "" || /^\S+@\S+\.\S+$/.test(v), "Enter a valid email / सही ईमेल लिखें"),
  phone: z.string().trim().refine((v) => v === "" || /^[6-9]\d{9}$/.test(v), "10-digit Indian mobile number / 10 अंकों का मोबाइल नंबर"),
}).refine((v) => v.email || v.phone, { message: "Email or phone is required / ईमेल या फ़ोन ज़रूरी है", path: ["email"] });

export default function ProfilePage() {
  const L = useL();
  const { user, role, tenant } = useCurrent();
  const [form, setForm] = React.useState({ name: "", email: "", phone: "", avatarHue: 0 });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  React.useEffect(() => { if (user) setForm({ name: user.name, email: user.email, phone: user.phone, avatarHue: user.avatarHue }); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- sync form state when the loaded record changes
  if (!user || !tenant) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setErrors({});
    setSaving(true);
    const emailChanged = r.data.email !== user.email;
    await updateProfile(user.id, { ...r.data, avatarHue: form.avatarHue });
    setSaving(false);
    toast(L("Profile saved", "प्रोफ़ाइल सेव हुई"), emailChanged ? { description: L(`Verification link sent to ${r.data.email} (simulated).`, `${r.data.email} पर सत्यापन लिंक भेजा गया (सिम्युलेटेड)।`) } : {});
  };
  const roleLabel = roles.find((r) => r.code === role);

  return (
    <>
      <PageHeader title={L("Profile", "प्रोफ़ाइल")} description={L("How you appear to your team and in the audit log.", "टीम और ऑडिट लॉग में आप ऐसे दिखते हैं।")} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title={L("Personal details", "व्यक्तिगत विवरण")} />
          <CardBody>
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
              <Field label={L("Full name", "पूरा नाम")} htmlFor="p-name" error={errors.name} required className="sm:col-span-2">
                <Input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={!!errors.name} autoComplete="name" />
              </Field>
              <Field label={L("Email", "ईमेल")} htmlFor="p-email" error={errors.email} hint={L("Changing it sends a verification link.", "बदलने पर सत्यापन लिंक भेजा जाएगा।")}>
                <Input id="p-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-invalid={!!errors.email} autoComplete="email" />
              </Field>
              <Field label={L("Mobile (for OTP)", "मोबाइल (OTP के लिए)")} htmlFor="p-phone" error={errors.phone}>
                <Input id="p-phone" inputMode="numeric" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} aria-invalid={!!errors.phone} autoComplete="tel-national" />
              </Field>
              <Field label={L("Avatar colour", "अवतार रंग")} htmlFor="p-hue" className="sm:col-span-2">
                <div className="flex items-center gap-3">
                  <Avatar name={form.name || "?"} hue={form.avatarHue} size={44} />
                  <input id="p-hue" type="range" min={0} max={359} value={form.avatarHue} onChange={(e) => setForm({ ...form, avatarHue: Number(e.target.value) })} className="h-11 flex-1 accent-[var(--color-brand)]" />
                </div>
              </Field>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Button type="submit" loading={saving}>{L("Save profile", "प्रोफ़ाइल सेव करें")}</Button>
                <SimulatedNote />
              </div>
            </form>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={L("Membership", "सदस्यता")} />
          <CardBody className="space-y-3 text-sm">
            <div className="flex items-center gap-3"><Avatar name={user.name} hue={user.avatarHue} size={48} /><div><p className="font-semibold">{user.name}</p><p className="text-muted">{user.email || user.phone}</p></div></div>
            <dl className="grid grid-cols-2 gap-2">
              <dt className="text-muted">{L("Publication", "प्रकाशन")}</dt><dd>{tenant.name}</dd>
              <dt className="text-muted">{L("Role", "भूमिका")}</dt><dd>{roleLabel ? L(roleLabel.label, roleLabel.labelHi) : role}</dd>
              <dt className="text-muted">{L("Last sign-in", "पिछला लॉगिन")}</dt><dd>{user.lastLoginAt ? dateFmt(user.lastLoginAt, true) : "—"}</dd>
              <dt className="text-muted">{L("Two-factor", "टू-फ़ैक्टर")}</dt><dd>{user.twoFactor ? L("On", "चालू") : L("Off", "बंद")}</dd>
            </dl>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
