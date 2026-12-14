"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Copy, Lock, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { permissions, planAtLeast, roles, type Permission, type Role } from "@khabarcloud/config";
import { Badge, Button, Card, CardBody, CardHeader, Checkbox, Dialog, EmptyState, Field, Input, PageHeader, Select, Table, Td, Textarea, Th, toast } from "@khabarcloud/ui";
import { Guard } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";
import { customRoles, deleteCustomRole, saveCustomRole, type CustomRole, type CustomRoleInput, type RoleId } from "@/lib/services/settings";

const permLabels: Record<Permission, [string, string]> = {
  "articles.write": ["Write & edit stories", "ख़बर लिखना व संपादन"], "articles.publish": ["Publish stories", "ख़बर प्रकाशित करना"], "articles.delete": ["Delete stories", "ख़बर हटाना"],
  "comments.moderate": ["Moderate comments", "टिप्पणी मॉडरेशन"], "media.write": ["Upload media", "मीडिया अपलोड"], "site.design": ["Design website", "वेबसाइट डिज़ाइन"],
  "epaper.design": ["Design e-paper", "ई-पेपर डिज़ाइन"], "epaper.publish": ["Publish e-paper", "ई-पेपर प्रकाशित करना"], "ads.manage": ["Manage ads", "विज्ञापन प्रबंधन"],
  "billing.manage": ["Billing & plan", "बिलिंग व प्लान"], "team.manage": ["Manage team", "टीम प्रबंधन"], "settings.manage": ["Publication settings", "प्रकाशन सेटिंग्स"],
  "features.manage": ["Features & widgets", "फ़ीचर व विजेट"], "plugins.manage": ["Plugins & API keys", "प्लगइन व API कुंजी"], "analytics.view": ["View analytics", "एनालिटिक्स देखना"], "seo.manage": ["SEO settings", "एसईओ सेटिंग्स"],
};
const permHelp: Record<Permission, [string, string]> = {
  "articles.write": ["Create drafts and edit stories before they go live.", "ड्राफ़्ट बनाना और लाइव होने से पहले ख़बर बदलना।"],
  "articles.publish": ["Push stories live on the website and app, and edit published ones.", "ख़बर वेबसाइट व ऐप पर लाइव करना और प्रकाशित ख़बर बदलना।"],
  "articles.delete": ["Move stories to the bin. Readers will no longer see them.", "ख़बर को कचरे में डालना। पाठक उसे नहीं देख पाएँगे।"],
  "comments.moderate": ["Approve, hide or block reader comments.", "पाठकों की टिप्पणियाँ स्वीकारना, छिपाना या रोकना।"],
  "media.write": ["Upload photos, videos and files to the media library.", "मीडिया लाइब्रेरी में फ़ोटो, वीडियो व फ़ाइल अपलोड करना।"],
  "site.design": ["Change the website theme, menus and homepage layout.", "वेबसाइट थीम, मेनू व होमपेज लेआउट बदलना।"],
  "epaper.design": ["Lay out e-paper pages in the page designer.", "पेज डिज़ाइनर में ई-पेपर पेज बनाना।"],
  "epaper.publish": ["Release an e-paper edition to readers.", "ई-पेपर संस्करण पाठकों के लिए जारी करना।"],
  "ads.manage": ["Create ad campaigns, book slots and see ad revenue.", "विज्ञापन अभियान बनाना, स्लॉट बुक करना, विज्ञापन आय देखना।"],
  "billing.manage": ["Change the plan, pay invoices and update payment details.", "प्लान बदलना, इनवॉइस भरना, भुगतान विवरण बदलना।"],
  "team.manage": ["Invite or remove people and change their roles (including this page).", "लोगों को जोड़ना-हटाना और भूमिका बदलना (यह पेज भी)।"],
  "settings.manage": ["Edit publication name, domains and account settings.", "प्रकाशन का नाम, डोमेन व खाता सेटिंग्स बदलना।"],
  "features.manage": ["Turn site features and widgets on or off.", "साइट फ़ीचर व विजेट चालू या बंद करना।"],
  "plugins.manage": ["Install plugins and create API keys.", "प्लगइन लगाना और API कुंजी बनाना।"],
  "analytics.view": ["See traffic, top stories and reader reports.", "ट्रैफ़िक, टॉप ख़बरें व पाठक रिपोर्ट देखना।"],
  "seo.manage": ["Edit search titles, sitemaps and redirects.", "सर्च शीर्षक, साइटमैप व रीडायरेक्ट बदलना।"],
};
const groups: { en: string; hi: string; perms: Permission[] }[] = [
  { en: "Newsroom", hi: "न्यूज़रूम", perms: ["articles.write", "articles.publish", "articles.delete", "comments.moderate", "media.write"] },
  { en: "Design & e-paper", hi: "डिज़ाइन व ई-पेपर", perms: ["site.design", "epaper.design", "epaper.publish"] },
  { en: "Revenue & reach", hi: "आय व पहुँच", perms: ["ads.manage", "analytics.view", "seo.manage", "billing.manage"] },
  { en: "Administration", hi: "प्रशासन", perms: ["team.manage", "settings.manage", "features.manage", "plugins.manage"] },
];
const allPerms = groups.flatMap((g) => g.perms);
const blank: CustomRoleInput = { name: "", nameHi: "", description: "", basedOn: "reporter", perms: [...permissions.reporter] };

export default function RolesPage() {
  const L = useL();
  const { db, tenant, user, role } = useCurrent();
  const [editing, setEditing] = React.useState<{ id: string | null; v: CustomRoleInput } | null>(null);
  const [removing, setRemoving] = React.useState<CustomRole | null>(null);
  if (!tenant || !user) return null;
  const business = planAtLeast(tenant.plan, "business");
  const custom = customRoles(db, tenant.id);
  const usage = (id: string) => db.members.filter((m) => m.tenantId === tenant.id && m.role === id).length;
  const cols = [...roles.map((r) => ({ id: r.code as string, en: r.label, hi: r.labelHi, perms: permissions[r.code] })), ...custom.map((r) => ({ id: r.id, en: r.name, hi: r.nameHi || r.name, perms: r.perms }))];

  return (
    <Guard perm="team.manage">
      <PageHeader title={L("Roles & permissions", "भूमिकाएँ व अनुमतियाँ")}
        description={L("Built-in newsroom roles are fixed; Business plans can add custom roles. Every endpoint checks these on the server; the studio hides what you can’t do.", "तय न्यूज़रूम भूमिकाएँ बदली नहीं जा सकतीं; बिज़नेस प्लान में कस्टम भूमिकाएँ जोड़ें। सर्वर हर अनुरोध पर इन्हें जाँचता है; स्टूडियो वही दिखाता है जो आप कर सकते हैं।")}
        actions={business ? <Button onClick={() => setEditing({ id: null, v: { ...blank, perms: [...blank.perms] } })}><Plus aria-hidden />{L("Create custom role", "कस्टम भूमिका बनाएँ")}</Button> : undefined} />

      <Card className="mb-6">
        <CardHeader title={L("Custom roles", "कस्टम भूमिकाएँ")} description={L("Pick exactly which permissions a role has — for example a desk chief who can publish but not delete.", "भूमिका की अनुमतियाँ ख़ुद चुनें — जैसे डेस्क प्रमुख जो प्रकाशित कर सके पर हटा न सके।")} />
        <CardBody>
          {!business ? (
            <p className="flex flex-wrap items-center gap-2 text-sm"><Lock className="size-4 text-muted" aria-hidden />{L("Custom roles come with the Business plan.", "कस्टम भूमिकाएँ बिज़नेस प्लान में मिलती हैं।")} <Link href="/billing/plans" className="font-medium text-brand underline">{L("See plans & upgrade", "प्लान देखें व अपग्रेड करें")}</Link></p>
          ) : custom.length === 0 ? (
            <EmptyState title={L("No custom roles yet", "अभी कोई कस्टम भूमिका नहीं")} description={L("Start from a built-in role and switch permissions on or off.", "किसी तय भूमिका से शुरू करें और अनुमतियाँ चालू/बंद करें।")} />
          ) : (
            <ul className="divide-y divide-line">
              {custom.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{L(r.name, r.nameHi || r.name)} {r.id === role && <Badge tone="info">{L("your role", "आपकी भूमिका")}</Badge>}</p>
                    {r.description && <p className="text-sm text-muted">{r.description}</p>}
                    <p className="text-xs text-muted">{r.perms.length} {L("permissions", "अनुमतियाँ")} · {usage(r.id)} {L("members", "सदस्य")}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditing({ id: r.id, v: { name: r.name, nameHi: r.nameHi, description: r.description, basedOn: r.basedOn, perms: [...r.perms] } })} aria-label={L(`Edit ${r.name}`, `${r.name} संपादित करें`)}><Pencil aria-hidden />{L("Edit", "संपादित")}</Button>
                    <Button variant="ghost" size="sm" onClick={() => setEditing({ id: null, v: { name: `${r.name} (copy)`, nameHi: r.nameHi ? `${r.nameHi} (प्रति)` : "", description: r.description, basedOn: r.basedOn, perms: [...r.perms] } })} aria-label={L(`Duplicate ${r.name}`, `${r.name} की प्रति बनाएँ`)}><Copy aria-hidden />{L("Duplicate", "प्रति")}</Button>
                    <Button variant="ghost" size="sm" className="text-danger" onClick={() => setRemoving(r)} aria-label={L(`Delete ${r.name}`, `${r.name} हटाएँ`)}><Trash2 aria-hidden />{L("Delete", "हटाएँ")}</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <Table caption={L("Permission matrix: rows are permissions, columns are roles", "अनुमति तालिका: पंक्तियाँ अनुमतियाँ, कॉलम भूमिकाएँ")}>
          <thead>
            <tr><Th>{L("Permission", "अनुमति")}</Th>{cols.map((r) => <Th key={r.id} className={r.id === role ? "text-center text-brand" : "text-center"}>{L(r.en, r.hi)}{r.id === role && <span className="sr-only"> ({L("your role", "आपकी भूमिका")})</span>}</Th>)}</tr>
          </thead>
          <tbody>
            {allPerms.map((p) => (
              <tr key={p}>
                <Td><span className="font-medium">{L(...permLabels[p])}</span><span className="block font-mono text-xs text-muted">{p}</span></Td>
                {cols.map((r) => (
                  <Td key={r.id} className="text-center">
                    {r.perms.includes(p) ? <Check className="mx-auto size-4 text-success" aria-label={L("Allowed", "अनुमति है")} /> : <Minus className="mx-auto size-4 text-muted" aria-label={L("Not allowed", "अनुमति नहीं")} />}
                  </Td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
        <CardBody className="border-t border-line text-sm text-muted">
          {L("Built-in roles are read-only. The owner always has every permission and cannot be removed. Each feature on Features & visibility also lists which roles may edit it.", "तय भूमिकाएँ केवल पढ़ने के लिए हैं। मालिक के पास हमेशा सभी अनुमतियाँ होती हैं और उसे हटाया नहीं जा सकता। 'फ़ीचर व दृश्यता' में हर फ़ीचर की संपादन भूमिकाएँ भी तय होती हैं।")}
        </CardBody>
      </Card>

      {editing && <RoleEditor key={editing.id ?? "new"} initial={editing} custom={custom} onClose={() => setEditing(null)} tenantId={tenant.id} actor={user.name} />}
      {removing && <DeleteRole role={removing} inUse={usage(removing.id)} custom={custom} onClose={() => setRemoving(null)} tenantId={tenant.id} actor={user.name} />}
    </Guard>
  );
}

function RoleEditor({ initial, custom, onClose, tenantId, actor }: { initial: { id: string | null; v: CustomRoleInput }; custom: CustomRole[]; onClose: () => void; tenantId: string; actor: string }) {
  const L = useL();
  const [v, setV] = React.useState(initial.v);
  const [err, setErr] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const bases = [...roles.map((r) => ({ id: r.code as string, en: r.label, hi: r.labelHi, perms: permissions[r.code], base: r.code })), ...custom.filter((r) => r.id !== initial.id).map((r) => ({ id: r.id, en: r.name, hi: r.nameHi || r.name, perms: r.perms, base: r.basedOn }))];
  const toggle = (p: Permission, on: boolean) => setV({ ...v, perms: on ? [...new Set([...v.perms, p])] : v.perms.filter((x) => x !== p) });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (v.name.trim().length < 2) return setErr(L("Give the role a name (at least 2 letters).", "भूमिका का नाम दें (कम से कम 2 अक्षर)।"));
    if (v.perms.length === 0) return setErr(L("Choose at least one permission.", "कम से कम एक अनुमति चुनें।"));
    setBusy(true);
    try {
      await saveCustomRole(tenantId, initial.id, v, actor);
      toast(initial.id ? L("Role updated", "भूमिका अपडेट हुई") : L("Role created", "भूमिका बनी"), { description: L("Recorded in the audit log. Members on this role get the new permissions immediately.", "ऑडिट लॉग में दर्ज। इस भूमिका वाले सदस्यों को नई अनुमतियाँ तुरंत मिलेंगी।") });
      onClose();
    } catch {
      setErr(L("A role with this name already exists.", "इस नाम की भूमिका पहले से है।"));
    } finally { setBusy(false); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} size="lg" title={initial.id ? L("Edit custom role", "कस्टम भूमिका संपादित करें") : L("Create custom role", "कस्टम भूमिका बनाएँ")}
      description={L("Changes apply to everyone on this role.", "बदलाव इस भूमिका वाले सभी पर लागू होंगे।")}
      footer={<><Button variant="outline" onClick={onClose}>{L("Cancel", "रद्द करें")}</Button><Button type="submit" form="role-form" loading={busy}>{L("Save role", "भूमिका सहेजें")}</Button></>}>
      <form id="role-form" onSubmit={submit} noValidate className="space-y-4">
        {err && <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={L("Name (English)", "नाम (अंग्रेज़ी)")} htmlFor="cr-name" required>
            <Input id="cr-name" autoFocus value={v.name} maxLength={40} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="Desk chief" />
          </Field>
          <Field label={L("Name (Hindi)", "नाम (हिन्दी)")} htmlFor="cr-namehi" hint={L("Shown when the studio is in Hindi.", "स्टूडियो हिन्दी में होने पर दिखेगा।")}>
            <Input id="cr-namehi" lang="hi" value={v.nameHi} maxLength={40} onChange={(e) => setV({ ...v, nameHi: e.target.value })} placeholder="डेस्क प्रमुख" />
          </Field>
        </div>
        <Field label={L("Description", "विवरण")} htmlFor="cr-desc">
          <Textarea id="cr-desc" value={v.description} maxLength={200} onChange={(e) => setV({ ...v, description: e.target.value })} placeholder={L("Night desk lead: publishes city stories, cannot delete.", "रात्रि डेस्क प्रमुख: शहर की ख़बरें प्रकाशित करता है, हटा नहीं सकता।")} className="min-h-16" />
        </Field>
        <Field label={L("Start from role", "इस भूमिका से शुरू करें")} htmlFor="cr-base" hint={L("Copies that role’s permissions — you can still change each one below.", "उस भूमिका की अनुमतियाँ कॉपी होंगी — नीचे हर एक बदल सकते हैं।")}>
          <Select id="cr-base" defaultValue="" onChange={(e) => { const b = bases.find((x) => x.id === e.target.value); if (b) setV({ ...v, basedOn: b.base, perms: [...b.perms] }); }}>
            <option value="" disabled>{L("Choose a role to copy…", "कॉपी करने के लिए भूमिका चुनें…")}</option>
            {bases.map((b) => <option key={b.id} value={b.id}>{L(b.en, b.hi)}</option>)}
          </Select>
        </Field>
        {groups.map((g) => (
          <fieldset key={g.en} className="rounded-lg border border-line p-3">
            <legend className="px-1 text-sm font-semibold">{L(g.en, g.hi)}</legend>
            <ul className="space-y-2">
              {g.perms.map((p) => (
                <li key={p}>
                  <Checkbox id={`cr-${p}`} checked={v.perms.includes(p)} onChange={(on) => toggle(p, on)}
                    label={<span><span className="font-medium">{L(...permLabels[p])}</span><span className="block text-xs text-muted">{L(...permHelp[p])}</span></span>} />
                </li>
              ))}
            </ul>
          </fieldset>
        ))}
        <p className="text-sm text-muted" aria-live="polite">{v.perms.length} / {allPerms.length} {L("permissions selected", "अनुमतियाँ चुनी गईं")}</p>
      </form>
    </Dialog>
  );
}

function DeleteRole({ role, inUse, custom, onClose, tenantId, actor }: { role: CustomRole; inUse: number; custom: CustomRole[]; onClose: () => void; tenantId: string; actor: string }) {
  const L = useL();
  const targets = [...roles.filter((r) => r.code !== "owner").map((r) => ({ id: r.code as RoleId, en: r.label, hi: r.labelHi })), ...custom.filter((r) => r.id !== role.id).map((r) => ({ id: r.id, en: r.name, hi: r.nameHi || r.name }))];
  const [to, setTo] = React.useState<RoleId>(role.basedOn === "owner" ? "admin" : (role.basedOn as Role));
  const [busy, setBusy] = React.useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await deleteCustomRole(tenantId, role.id, actor, inUse ? to : undefined);
      toast(L("Role deleted", "भूमिका हटाई गई"), { description: inUse ? L(`${inUse} member(s) moved. Recorded in the audit log.`, `${inUse} सदस्य स्थानांतरित। ऑडिट लॉग में दर्ज।`) : L("Recorded in the audit log.", "ऑडिट लॉग में दर्ज।") });
      onClose();
    } catch {
      toast(L("Couldn’t delete the role", "भूमिका नहीं हटी"), { tone: "error", description: L("Members still use it — choose a role to move them to.", "सदस्य अभी इसे इस्तेमाल कर रहे हैं — उन्हें दूसरी भूमिका दें।") });
    } finally { setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={L(`Delete “${role.name}”?`, `“${role.nameHi || role.name}” हटाएँ?`)}
      description={inUse ? L(`${inUse} member(s) have this role. Move them to another role before it is deleted.`, `${inUse} सदस्यों की यह भूमिका है। हटाने से पहले उन्हें दूसरी भूमिका दें।`) : L("Nobody uses this role. This cannot be undone.", "यह भूमिका कोई इस्तेमाल नहीं करता। यह वापस नहीं होगा।")}
      footer={<><Button variant="outline" onClick={onClose}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" loading={busy} onClick={go}>{inUse ? L("Move members & delete", "सदस्य स्थानांतरित कर हटाएँ") : L("Delete role", "भूमिका हटाएँ")}</Button></>}>
      {inUse > 0 && (
        <Field label={L("Move members to", "सदस्यों को यह भूमिका दें")} htmlFor="cr-reassign">
          <Select id="cr-reassign" value={to} onChange={(e) => setTo(e.target.value)}>{targets.map((t) => <option key={t.id} value={t.id}>{L(t.en, t.hi)}</option>)}</Select>
        </Field>
      )}
    </Dialog>
  );
}
