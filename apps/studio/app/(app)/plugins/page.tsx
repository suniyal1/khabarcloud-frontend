"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, Puzzle, Search, Star, Upload } from "lucide-react";
import { planAtLeast, planByCode } from "@khabarcloud/config";
import type { PluginDef } from "@khabarcloud/mock-data";
import { Badge, Button, Card, Dialog, EmptyState, Field, Input, PageHeader, SimulatedNote, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, toast } from "@khabarcloud/ui";
import { StatusBadge } from "@/components/business/common";
import { useCurrent } from "@/lib/session";
import { compact, useL } from "@/lib/i18n";
import { pluginOwner, registerPrivatePlugin } from "@/lib/services/plugins";
import { methodPermission } from "@khabarcloud/plugin-sdk";

export default function PluginCatalogue() {
  const { db, tenant } = useCurrent();
  const L = useL();
  const [q, setQ] = React.useState("");
  const [upload, setUpload] = React.useState(false);
  if (!tenant) return null;
  const installs = db.pluginInstalls.filter((i) => i.tenantId === tenant.id);
  const visible = db.plugins.filter((p) => p.level !== "private" || !pluginOwner(p) || pluginOwner(p) === tenant.id);
  const match = (p: PluginDef) => !q || `${p.name} ${p.description} ${p.publisher}`.toLowerCase().includes(q.toLowerCase());
  const groups = {
    installed: visible.filter((p) => installs.some((i) => i.code === p.code)),
    "built-in": visible.filter((p) => p.level === "built-in"),
    private: visible.filter((p) => p.level === "private"),
    marketplace: visible.filter((p) => p.level === "marketplace"),
  };
  const tabs: [keyof typeof groups, string, string][] = [["installed", "Installed", "इंस्टॉल किए"], ["built-in", "Built-in", "बिल्ट-इन"], ["private", "Private", "निजी"], ["marketplace", "Marketplace", "मार्केटप्लेस"]];

  return (
    <>
      <PageHeader title={L("Plugins & integrations", "प्लगइन व इंटीग्रेशन")}
        description={L("Built-in modules, your own private plugins and reviewed marketplace plugins. Third-party code only ever runs in a sandboxed iframe on a separate origin.", "बिल्ट-इन मॉड्यूल, आपके निजी प्लगइन और जाँचे गए मार्केटप्लेस प्लगइन। बाहरी कोड हमेशा अलग ऑरिजिन के सैंडबॉक्स iframe में चलता है।")}
        actions={<Button variant="outline" onClick={() => setUpload(true)}><Upload aria-hidden />{L("Register private plugin", "निजी प्लगइन जोड़ें")}</Button>} />
      <div className="relative mb-4 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" placeholder={L("Search plugins…", "प्लगइन खोजें…")} aria-label={L("Search plugins", "प्लगइन खोजें")} />
      </div>
      <Tabs defaultValue="installed">
        <TabsList>
          {tabs.map(([k, en, hi]) => <TabsTrigger key={k} value={k}>{L(en, hi)} <span className="ml-1 text-xs text-muted">({groups[k].length})</span></TabsTrigger>)}
        </TabsList>
        {tabs.map(([k]) => {
          const list = groups[k].filter(match);
          return (
            <TabsContent key={k} value={k}>
              {k === "private" && <p className="mb-4 text-sm text-muted">{L("Level 2: built by your developer with @khabarcloud/plugin-sdk, served from the plugin origin, limited to the permissions you approve.", "लेवल 2: आपके डेवलपर द्वारा @khabarcloud/plugin-sdk से बने, प्लगइन ऑरिजिन से चलते हैं, केवल स्वीकृत अनुमतियों के साथ।")}</p>}
              {k === "marketplace" && <p className="mb-4 text-sm text-muted">{L("Level 3: third-party plugins, code-reviewed by KhabarCloud before listing. You approve permissions at install.", "लेवल 3: थर्ड-पार्टी प्लगइन, लिस्टिंग से पहले KhabarCloud द्वारा जाँचे गए। इंस्टॉल पर अनुमति आप देते हैं।")}</p>}
              {list.length === 0 ? <EmptyState icon={<Puzzle />} title={L("No plugins here", "यहाँ कोई प्लगइन नहीं")} description={q ? L("Try a different search.", "दूसरा शब्द खोजें।") : undefined} /> : (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((p) => {
                    const inst = installs.find((i) => i.code === p.code);
                    const locked = !planAtLeast(tenant.plan, p.minPlan);
                    return (
                      <li key={p.code}>
                        <Card className="flex h-full flex-col p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link href={`/plugins/${p.code}`} className="font-semibold hover:underline">{p.name}</Link>
                              <p className="text-xs text-muted">{p.publisher} · v{p.version}</p>
                            </div>
                            {inst ? <StatusBadge status={inst.enabled ? "active" : "disabled"} /> : locked ? <Badge tone="warning"><Lock className="size-3" aria-hidden />{planByCode(p.minPlan).name}+</Badge> : null}
                          </div>
                          <p className="mt-2 flex-1 text-sm text-muted">{p.description}</p>
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
                            {p.rating > 0 && <span className="inline-flex items-center gap-1"><Star className="size-3.5 fill-amber text-amber" aria-hidden />{p.rating.toFixed(1)}<span className="sr-only">{L("out of 5", "5 में से")}</span></span>}
                            <span>{compact(p.installs)} {L("installs", "इंस्टॉल")}</span>
                            <Badge>{L("Min plan", "न्यूनतम प्लान")}: {planByCode(p.minPlan).name}</Badge>
                          </div>
                          <Link href={`/plugins/${p.code}`} className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-brand hover:underline">{inst ? L("Manage", "प्रबंधित करें") : L("View details", "विवरण देखें")} →</Link>
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              )}
            </TabsContent>
          );
        })}
      </Tabs>
      <PrivatePluginDialog open={upload} onOpenChange={setUpload} />
    </>
  );
}

const sample = `{
  "id": "mandi-weather-strip",
  "name": "Mandi weather strip",
  "description": "Rain alerts for farmers next to mandi prices.",
  "version": "0.1.0",
  "slots": ["home-top"],
  "permissions": ["theme:read"],
  "entry": "index.html",
  "maxBundleKb": 180
}`;

function PrivatePluginDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { tenant } = useCurrent();
  const L = useL();
  const [text, setText] = React.useState(sample);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const known = new Set(Object.values(methodPermission));
  const submit = async () => {
    setError("");
    try {
      const m = JSON.parse(text) as Record<string, unknown>;
      if (typeof m.id !== "string" || !/^[a-z0-9-]{3,40}$/.test(m.id)) throw new Error(L("id: 3–40 lowercase letters, numbers or hyphens", "id: 3–40 छोटे अक्षर, अंक या हाइफ़न"));
      if (typeof m.version !== "string" || !/^\d+\.\d+\.\d+$/.test(m.version)) throw new Error(L("version must be semver, e.g. 0.1.0", "version semver होना चाहिए, जैसे 0.1.0"));
      if (!Array.isArray(m.slots) || !m.slots.length) throw new Error(L("slots: list at least one slot", "slots: कम से कम एक स्लॉट"));
      if (!Array.isArray(m.permissions) || m.permissions.some((p) => !known.has(p))) throw new Error(L(`permissions may only contain: ${[...known].join(", ")}`, `permissions में केवल: ${[...known].join(", ")}`));
      if (m.entry !== "index.html") throw new Error(L('entry must be "index.html"', 'entry "index.html" होना चाहिए'));
      if (typeof m.maxBundleKb !== "number" || m.maxBundleKb > 250) throw new Error(L("maxBundleKb must be 250 or less", "maxBundleKb 250 या कम होना चाहिए"));
      setBusy(true);
      await registerPrivatePlugin(tenant!.id, tenant!.nameLatin, { id: m.id, version: m.version, slots: m.slots as string[], permissions: m.permissions as string[], name: String(m.name ?? m.id), description: String(m.description ?? "") });
      toast(L("Private plugin registered", "निजी प्लगइन जोड़ा गया"), { description: L("Upload the bundle to the plugin origin, then install it from the Private tab.", "बंडल प्लगइन ऑरिजिन पर अपलोड करें, फिर निजी टैब से इंस्टॉल करें।") });
      onOpenChange(false);
    } catch (e) {
      setError(e instanceof SyntaxError ? L("Manifest is not valid JSON", "मैनिफ़ेस्ट मान्य JSON नहीं है") : e instanceof Error ? e.message : String(e));
    } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange} size="lg" title={L("Register a private plugin", "निजी प्लगइन जोड़ें")}
      description={L("Paste the plugin manifest. It is validated here; the bundle itself is never run inside the studio.", "प्लगइन मैनिफ़ेस्ट पेस्ट करें। यहाँ जाँच होती है; बंडल स्टूडियो में कभी नहीं चलता।")}
      footer={<><Button variant="outline" onClick={() => onOpenChange(false)}>{L("Cancel", "रद्द करें")}</Button><Button onClick={submit} loading={busy}>{L("Validate & register", "जाँचें व जोड़ें")}</Button></>}>
      <Field label="manifest.json" htmlFor="manifest" error={error}>
        <Textarea id="manifest" value={text} onChange={(e) => setText(e.target.value)} className="min-h-64 font-mono text-xs" aria-invalid={!!error} spellCheck={false} />
      </Field>
      <SimulatedNote className="mt-3" />
    </Dialog>
  );
}
