"use client";

import * as React from "react";
import Link from "next/link";
import { z } from "zod";
import { UserPlus, Send, Trash2 } from "lucide-react";
import { planByCode, roles } from "@khabarcloud/config";
import { Avatar, Button, Card, Dialog, EmptyState, Field, Input, PageHeader, Progress, Select, SimulatedNote, Table, Td, Th, toast } from "@khabarcloud/ui";
import { Guard, StatusBadge } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL, dateFmt } from "@/lib/i18n";
import { changeRole, customRoles, inviteMember, removeMember, resendInvite, roleLabel } from "@/lib/services/settings";

const inviteSchema = z.object({
  contact: z.string().trim().toLowerCase().refine((v) => /^\S+@\S+\.\S+$/.test(v) || /^[6-9]\d{9}$/.test(v), "Enter an email or a 10-digit mobile number / ईमेल या 10 अंकों का मोबाइल नंबर"),
  role: z.string().min(1),
});

export default function TeamPage() {
  const L = useL();
  const { db, user, tenant } = useCurrent();
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ contact: "", role: "reporter" });
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [removing, setRemoving] = React.useState<{ userId: string; name: string; invited: boolean } | null>(null);
  if (!tenant || !user) return null;
  const members = db.members.filter((m) => m.tenantId === tenant.id).map((m) => ({ ...m, user: db.users.find((u) => u.id === m.userId) }));
  // Custom roles are listed even if the plan was downgraded, so existing assignments stay visible.
  const assignable = [...roles.filter((r) => r.code !== "owner").map((r) => ({ id: r.code as string, en: r.label, hi: r.labelHi })), ...customRoles(db, tenant.id).map((r) => ({ id: r.id, en: r.name, hi: r.nameHi || r.name }))];
  const seats = planByCode(tenant.plan).seats;
  const full = seats !== null && members.length >= seats;

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = inviteSchema.safeParse(form);
    if (!r.success) { setErr(r.error.issues[0]!.message); return; }
    if (!assignable.some((a) => a.id === r.data.role)) { setErr(L("Choose a role from the list.", "सूची से भूमिका चुनें।")); return; }
    if (full) return;
    setBusy(true);
    try {
      await inviteMember(tenant.id, r.data.contact, r.data.role, user.name);
      toast(L("Invite sent", "आमंत्रण भेजा गया"), { description: r.data.contact.includes("@") ? L(`Email to ${r.data.contact} (simulated).`, `${r.data.contact} को ईमेल (सिम्युलेटेड)।`) : L(`SMS with link to +91 ${r.data.contact} (simulated).`, `+91 ${r.data.contact} पर SMS (सिम्युलेटेड)।`) });
      setOpen(false); setForm({ contact: "", role: "reporter" }); setErr("");
    } catch {
      setErr(L("This person is already on the team.", "यह व्यक्ति पहले से टीम में है।"));
    } finally { setBusy(false); }
  };

  return (
    <Guard perm="team.manage">
      <PageHeader title={L("Team members", "टीम सदस्य")} description={L("Invite reporters, editors and designers. Each person gets their own login — never share passwords.", "संवाददाता, संपादक और डिज़ाइनर आमंत्रित करें। हर व्यक्ति का अपना लॉगिन — पासवर्ड साझा न करें।")}
        actions={<Button onClick={() => setOpen(true)} disabled={full}><UserPlus aria-hidden />{L("Invite member", "सदस्य आमंत्रित करें")}</Button>} />
      <Card className="mb-6 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p><span className="font-semibold">{members.length}</span> {seats === null ? L("members · unlimited seats on Business", "सदस्य · बिज़नेस में असीमित सीटें") : L(`of ${seats} seats used on ${planByCode(tenant.plan).name}`, `${seats} में से सीटें इस्तेमाल (${planByCode(tenant.plan).name})`)}</p>
          {full && <p className="text-danger" role="alert">{L("Seat limit reached.", "सीट सीमा पूरी।")} <Link href="/billing/plans" className="underline">{L("Upgrade or add a seat (₹149/mo)", "अपग्रेड करें या सीट जोड़ें (₹149/माह)")}</Link></p>}
        </div>
        {seats !== null && <div className="mt-3"><Progress value={(members.length / seats) * 100} tone={full ? "danger" : members.length / seats >= 0.8 ? "warning" : "brand"} label={L("Seats used", "इस्तेमाल सीटें")} /></div>}
      </Card>
      <Card>
        {members.length === 0 ? <div className="p-5"><EmptyState title={L("No team members yet", "अभी कोई सदस्य नहीं")} /></div> : (
          <Table caption={L("Team members", "टीम सदस्य")}>
            <thead><tr><Th>{L("Member", "सदस्य")}</Th><Th>{L("Role", "भूमिका")}</Th><Th>{L("Status", "स्थिति")}</Th><Th>{L("Since", "कब से")}</Th><Th><span className="sr-only">{L("Actions", "क्रियाएँ")}</span></Th></tr></thead>
            <tbody>
              {members.map((m) => {
                const name = m.user?.name ?? m.userId;
                const self = m.userId === user.id;
                const isOwner = m.role === "owner";
                return (
                  <tr key={m.userId}>
                    <Td><div className="flex items-center gap-3"><Avatar name={name} hue={m.user?.avatarHue} /><div className="min-w-0"><p className="font-medium">{name} {self && <span className="text-xs text-muted">({L("you", "आप")})</span>}</p><p className="truncate text-xs text-muted">{m.user?.email || (m.user?.phone ? `+91 ${m.user.phone}` : "")}</p></div></div></Td>
                    <Td>
                      {isOwner ? <span className="font-medium">{L("Owner", "मालिक")}</span> : (
                        <Select aria-label={L(`Role for ${name}`, `${name} की भूमिका`)} value={m.role} disabled={self} className="w-40"
                          onChange={async (e) => { await changeRole(tenant.id, m.userId, e.target.value, user.name); toast(L("Role updated", "भूमिका बदली"), { description: L("Recorded in the audit log.", "ऑडिट लॉग में दर्ज।") }); }}>
                          {!assignable.some((a) => a.id === m.role) && <option value={m.role}>{L(...roleLabel(db, tenant.id, m.role))}</option>}
                          {assignable.map((r) => <option key={r.id} value={r.id}>{L(r.en, r.hi)}</option>)}
                        </Select>
                      )}
                    </Td>
                    <Td><StatusBadge status={m.status} /></Td>
                    <Td className="whitespace-nowrap text-muted">{dateFmt(m.joinedAt)}</Td>
                    <Td>
                      <div className="flex justify-end gap-1">
                        {m.status === "invited" && <Button variant="ghost" size="sm" onClick={async () => { await resendInvite(tenant.id, m.userId); toast(L("Invite re-sent", "आमंत्रण दोबारा भेजा")); }}><Send aria-hidden />{L("Resend", "दोबारा भेजें")}</Button>}
                        {!isOwner && !self && (
                          <Button variant="ghost" size="sm" className="text-danger" onClick={() => setRemoving({ userId: m.userId, name, invited: m.status === "invited" })}>
                            <Trash2 aria-hidden />{m.status === "invited" ? L("Revoke", "रद्द करें") : L("Remove", "हटाएँ")}
                          </Button>
                        )}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen} title={L("Invite a team member", "टीम सदस्य आमंत्रित करें")} description={L("They’ll get a link to join by email or SMS.", "उन्हें ईमेल या SMS से जुड़ने का लिंक मिलेगा।")}
        footer={<><SimulatedNote className="mr-auto" /><Button variant="outline" onClick={() => setOpen(false)}>{L("Cancel", "रद्द करें")}</Button><Button type="submit" form="invite-form" loading={busy}>{L("Send invite", "आमंत्रण भेजें")}</Button></>}>
        <form id="invite-form" onSubmit={invite} noValidate className="space-y-4">
          <Field label={L("Email or mobile number", "ईमेल या मोबाइल नंबर")} htmlFor="inv-contact" error={err || undefined}>
            <Input id="inv-contact" autoFocus value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="kavita@suryodaytimes.in / 98xxxxxxxx" aria-invalid={!!err} />
          </Field>
          <Field label={L("Role", "भूमिका")} htmlFor="inv-role" hint={<Link href="/settings/roles" className="text-brand underline">{L("What can each role do?", "हर भूमिका क्या कर सकती है?")}</Link>}>
            <Select id="inv-role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{assignable.map((r) => <option key={r.id} value={r.id}>{L(r.en, r.hi)}</option>)}</Select>
          </Field>
        </form>
      </Dialog>
      <Dialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title={removing?.invited ? L("Revoke invite?", "आमंत्रण रद्द करें?") : L(`Remove ${removing?.name}?`, `${removing?.name} को हटाएँ?`)}
        description={L("They lose access immediately. Their stories stay published under their byline.", "उनकी पहुँच तुरंत बंद होगी। उनकी ख़बरें उनके नाम से प्रकाशित रहेंगी।")}
        footer={<><Button variant="outline" onClick={() => setRemoving(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => { if (!removing) return; await removeMember(tenant.id, removing.userId, user.name, removing.invited); toast(removing.invited ? L("Invite revoked", "आमंत्रण रद्द") : L("Member removed", "सदस्य हटाया गया")); setRemoving(null); }}>{removing?.invited ? L("Revoke", "रद्द करें") : L("Remove", "हटाएँ")}</Button></>} />
    </Guard>
  );
}
