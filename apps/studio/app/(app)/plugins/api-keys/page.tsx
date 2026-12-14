"use client";

import * as React from "react";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { planAtLeast } from "@khabarcloud/config";
import type { ApiKey } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader, Checkbox, Dialog, EmptyState, Field, Input, PageHeader, Select, SimulatedNote, Table, Td, Textarea, Th, toast } from "@khabarcloud/ui";
import { BarsChart } from "@/components/charts";
import { SecretOnce } from "@/components/business/plugins/secret-once";
import { useCurrent } from "@/lib/session";
import { compact, dateFmt, num, useL } from "@/lib/i18n";
import { createApiKey, keyScopes, readScopes, revokeApiKey } from "@/lib/services/plugins";

export default function ApiKeysPage() {
  const { db, tenant, user } = useCurrent();
  const L = useL();
  const [create, setCreate] = React.useState(false);
  const [full, setFull] = React.useState<string | null>(null);
  const [revoke, setRevoke] = React.useState<ApiKey | null>(null);
  if (!tenant) return null;
  const keys = db.apiKeys.filter((k) => k.tenantId === tenant.id);
  const allowed = planAtLeast(tenant.plan, "business");

  return (
    <>
      <PageHeader title={L("API keys", "API कुंजियाँ")}
        description={L("Publishable keys are read-only and origin-restricted (apps, widgets). Secret keys allow scoped writes from your server only.", "पब्लिशेबल कुंजियाँ केवल पढ़ने व तय ऑरिजिन के लिए हैं (ऐप, विजेट)। सीक्रेट कुंजियाँ केवल आपके सर्वर से सीमित लिखने के लिए।")}
        actions={<Button onClick={() => setCreate(true)}><Plus aria-hidden />{L("Create key", "कुंजी बनाएँ")}</Button>} />
      {!allowed && <p className="mb-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">{L("The Public API plugin is a Business plan feature. Existing keys keep working in this demo.", "पब्लिक API प्लगइन बिज़नेस प्लान का फ़ीचर है। इस डेमो में मौजूदा कुंजियाँ काम करती रहेंगी।")}</p>}

      {keys.length === 0 ? <EmptyState icon={<KeyRound />} title={L("No API keys", "कोई API कुंजी नहीं")} action={<Button onClick={() => setCreate(true)}>{L("Create key", "कुंजी बनाएँ")}</Button>} /> : (
        <div className="space-y-4">
          <Card>
            <Table caption={L("API keys", "API कुंजियाँ")}>
              <thead><tr><Th>{L("Name", "नाम")}</Th><Th>{L("Key", "कुंजी")}</Th><Th>{L("Scopes", "स्कोप")}</Th><Th>{L("Allowed origins", "अनुमत ऑरिजिन")}</Th><Th>{L("Last used", "अंतिम उपयोग")}</Th><Th>{L("Calls (30 d)", "कॉल (30 दिन)")}</Th><Th><span className="sr-only">{L("Actions", "कार्रवाई")}</span></Th></tr></thead>
              <tbody>{keys.map((k) => (
                <tr key={k.id}>
                  <Td><p className="font-medium">{k.name}</p><Badge tone={k.type === "secret" ? "danger" : "info"}>{k.type === "secret" ? L("secret", "सीक्रेट") : L("publishable", "पब्लिशेबल")}</Badge></Td>
                  <Td><code className="font-mono text-xs">{k.prefix}…</code><p className="text-xs text-muted">{L("Created", "बनाई")} {dateFmt(k.createdAt)}</p></Td>
                  <Td><div className="flex max-w-56 flex-wrap gap-1">{k.scopes.map((s) => <Badge key={s}>{s}</Badge>)}</div></Td>
                  <Td className="text-xs">{k.origins.length ? k.origins.join(", ") : <span className="text-muted">{L("Server only", "केवल सर्वर")}</span>}</Td>
                  <Td className="whitespace-nowrap text-xs">{k.lastUsedAt ? dateFmt(k.lastUsedAt, true) : L("Never", "कभी नहीं")}</Td>
                  <Td className="tabular-nums">{num(k.calls30d)}</Td>
                  <Td><Button size="sm" variant="outline" onClick={() => setRevoke(k)}><Trash2 aria-hidden />{L("Revoke", "रद्द करें")}</Button></Td>
                </tr>
              ))}</tbody>
            </Table>
          </Card>
          <Card>
            <CardHeader title={L("Usage by key (30 days)", "कुंजी अनुसार उपयोग (30 दिन)")} description={L("Each key has its own rate limit: 600 req/min publishable, 120 req/min secret.", "हर कुंजी की अपनी सीमा: पब्लिशेबल 600/मिनट, सीक्रेट 120/मिनट।")} />
            <CardBody><BarsChart horizontal height={Math.max(140, keys.length * 48)} data={keys.map((k) => ({ name: k.name, calls: k.calls30d }))} x="name" series={[{ key: "calls", label: L("Calls", "कॉल") }]} summary={keys.map((k) => `${k.name}: ${compact(k.calls30d)} calls`).join("; ")} /></CardBody>
          </Card>
        </div>
      )}
      <SimulatedNote className="mt-4">{L("Keys are generated in your browser with crypto.getRandomValues; only the prefix and a SHA-256 hash are saved.", "कुंजियाँ ब्राउज़र में crypto.getRandomValues से बनती हैं; केवल प्रीफ़िक्स व SHA-256 हैश सहेजा जाता है।")}</SimulatedNote>

      {create && <CreateKeyDialog onClose={() => setCreate(false)} onCreated={setFull} />}
      <SecretOnce value={full} onClose={() => setFull(null)} title={L("Your new API key", "आपकी नई API कुंजी")} />
      <Dialog open={!!revoke} onOpenChange={(o) => !o && setRevoke(null)} title={L("Revoke this key?", "यह कुंजी रद्द करें?")}
        description={L(`Apps using ${revoke?.prefix}… stop working immediately. This cannot be undone.`, `${revoke?.prefix}… इस्तेमाल करने वाले ऐप तुरंत बंद होंगे। यह वापस नहीं होगा।`)}
        footer={<><Button variant="outline" onClick={() => setRevoke(null)}>{L("Cancel", "रद्द करें")}</Button><Button variant="danger" onClick={async () => { await revokeApiKey(revoke!.id, user?.id); setRevoke(null); toast(L("Key revoked", "कुंजी रद्द की")); }}>{L("Revoke key", "कुंजी रद्द करें")}</Button></>} />
    </>
  );
}

function CreateKeyDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (k: string) => void }) {
  const { tenant, user } = useCurrent();
  const L = useL();
  const [name, setName] = React.useState("");
  const [type, setType] = React.useState<ApiKey["type"]>("publishable");
  const [scopes, setScopes] = React.useState<string[]>(["articles:read"]);
  const [origins, setOrigins] = React.useState("");
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [busy, setBusy] = React.useState(false);
  const available: readonly string[] = type === "publishable" ? readScopes : keyScopes;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = origins.split(/[\s,]+/).filter(Boolean);
    const errs: Record<string, string> = {};
    if (name.trim().length < 3) errs.name = L("Give the key a name (3+ characters)", "कुंजी का नाम दें (3+ अक्षर)");
    if (!scopes.length) errs.scopes = L("Pick at least one scope", "कम से कम एक स्कोप चुनें");
    if (type === "publishable" && !list.length) errs.origins = L("Publishable keys need at least one allowed origin", "पब्लिशेबल कुंजी के लिए कम से कम एक ऑरिजिन चाहिए");
    if (list.some((o) => !/^(https:\/\/[a-z0-9.-]+(:\d+)?|app:\/\/[\w.-]+)$/i.test(o))) errs.origins = L("Origins look like https://example.in or app://in.news.android", "ऑरिजिन ऐसे लिखें: https://example.in या app://in.news.android");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const full = await createApiKey(tenant!.id, { name: name.trim(), type, scopes, origins: type === "publishable" ? list : [] }, user?.id);
    setBusy(false);
    toast(L("API key created", "API कुंजी बनी"));
    onClose();
    onCreated(full);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={L("Create API key", "API कुंजी बनाएँ")}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label={L("Name", "नाम")} htmlFor="k-name" required error={errors.name}><Input id="k-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={L("e.g. iOS app", "जैसे iOS ऐप")} aria-invalid={!!errors.name} /></Field>
        <Field label={L("Type", "प्रकार")} htmlFor="k-type">
          <Select id="k-type" value={type} onChange={(e) => { const t = e.target.value as ApiKey["type"]; setType(t); if (t === "publishable") setScopes((s) => s.filter((x) => x.endsWith(":read"))); }}>
            <option value="publishable">{L("Publishable (read-only, browser/app)", "पब्लिशेबल (केवल पढ़ना, ब्राउज़र/ऐप)")}</option>
            <option value="secret">{L("Secret (server-to-server)", "सीक्रेट (सर्वर से सर्वर)")}</option>
          </Select>
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{L("Scopes", "स्कोप")}</legend>
          <div className="grid gap-1 sm:grid-cols-2">{available.map((s) => <Checkbox key={s} id={`sc-${s}`} checked={scopes.includes(s)} onChange={(v) => setScopes((x) => (v ? [...x, s] : x.filter((y) => y !== s)))} label={<code className="font-mono text-xs">{s}</code>} />)}</div>
          {errors.scopes && <p role="alert" className="mt-1 text-xs text-danger">{errors.scopes}</p>}
        </fieldset>
        {type === "publishable" && (
          <Field label={L("Allowed origins", "अनुमत ऑरिजिन")} htmlFor="k-origins" hint={L("One per line", "हर पंक्ति में एक")} error={errors.origins}>
            <Textarea id="k-origins" value={origins} onChange={(e) => setOrigins(e.target.value)} placeholder={"https://suryodaytimes.in\napp://in.suryoday.android"} aria-invalid={!!errors.origins} />
          </Field>
        )}
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button type="button" variant="outline" onClick={onClose}>{L("Cancel", "रद्द करें")}</Button>
          <Button type="submit" loading={busy}>{L("Create key", "कुंजी बनाएँ")}</Button>
        </div>
      </form>
    </Dialog>
  );
}
