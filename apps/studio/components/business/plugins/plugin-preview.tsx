"use client";

import * as React from "react";
import { RotateCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { methodPermission, servePlugin, type PluginPermission } from "@khabarcloud/plugin-sdk";
import { articles, type PluginDef, type PluginInstall } from "@khabarcloud/mock-data";
import { Badge, Button, Card, CardBody, CardHeader } from "@khabarcloud/ui";
import { getDb } from "@khabarcloud/api-client";
import { useCurrent } from "@/lib/session";
import { useL } from "@/lib/i18n";

export const PLUGIN_ORIGIN = "http://localhost:4102";
/** Bundles that apps/plugin-host actually serves. */
export const hostedBundles = ["mandi-bhav", "election-board"];

type LogRow = { at: string; method: string; ok: boolean };

/** Sandboxed preview of a plugin bundle; the host answers only the permissions approved at install. */
export function PluginPreview({ def, install }: { def: PluginDef; install: PluginInstall }) {
  const { tenant } = useCurrent();
  const L = useL();
  const frame = React.useRef<HTMLIFrameElement>(null);
  const [log, setLog] = React.useState<LogRow[]>([]);
  const [reloadKey, setReloadKey] = React.useState(0);
  const [silent, setSilent] = React.useState(false);
  const known = new Set<string>(Object.values(methodPermission));
  const granted = def.permissions.filter((p): p is PluginPermission => known.has(p));
  const calls = React.useRef(0);

  React.useEffect(() => {
    if (!frame.current || !tenant) return;
    setLog([]);
    setSilent(false);
    calls.current = 0;
    const add = (method: string, ok: boolean) => { calls.current++; setLog((l) => [{ at: new Date().toLocaleTimeString("en-IN"), method, ok }, ...l].slice(0, 30)); };
    const theme = () => getDb().themes.find((t) => t.id === tenant.themeId)?.tokens;
    const handlers: Record<string, (p: unknown) => unknown> = {
      "articles.list": () => { add("articles.list", true); return articles(getDb(), tenant.id, { limit: 5 }).map((a) => ({ title: a.title, url: `/${a.slug}`, publishedAt: a.publishedAt })); },
      "theme.get": () => { add("theme.get", true); return { ...theme(), name: tenant.name }; },
      "settings.get": () => { add("settings.get", true); return install.settings; },
      "editions.latest": () => { add("editions.latest", true); return getDb().editions.find((e) => e.tenantId === tenant.id && e.status === "published") ?? null; },
    };
    const stop = servePlugin({ frame: frame.current, origin: PLUGIN_ORIGIN, granted, handlers, onDenied: (m) => add(m, false) });
    // If the frame never calls us, plugin-host is probably not running.
    const t = setTimeout(() => { if (!calls.current) setSilent(true); }, 5000);
    return () => { stop(); clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey, tenant?.id, def.code]);

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <Card>
        <CardHeader title={L("Sandboxed preview", "सैंडबॉक्स पूर्वावलोकन")} description={`${PLUGIN_ORIGIN}/plugins/${def.code}/index.html`}
          action={<Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}><RotateCw aria-hidden />{L("Reload", "दोबारा लोड")}</Button>} />
        <CardBody>
          <iframe key={reloadKey} ref={frame} title={L(`${def.name} plugin preview`, `${def.name} प्लगइन पूर्वावलोकन`)} sandbox="allow-scripts allow-forms"
            src={`${PLUGIN_ORIGIN}/plugins/${def.code}/index.html`} loading="lazy" referrerPolicy="no-referrer"
            className="h-80 w-full rounded-lg border border-line bg-white" />
          {silent && (
            <p role="alert" className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              {L("No calls from the plugin yet. Start the plugin host: ", "प्लगइन से कोई कॉल नहीं आई। प्लगइन होस्ट चालू करें: ")}<code className="font-mono text-xs">pnpm --filter @khabarcloud/plugin-host dev</code>
            </p>
          )}
          <p className="mt-3 text-xs text-muted">{L("sandbox=\"allow-scripts allow-forms\" — no same-origin, no cookies, no studio session. CSP on the plugin origin blocks all network requests.", "sandbox=\"allow-scripts allow-forms\" — same-origin नहीं, कुकी नहीं, स्टूडियो सेशन नहीं। प्लगइन ऑरिजिन की CSP सभी नेटवर्क अनुरोध रोकती है।")}</p>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={L("RPC calls", "RPC कॉल")} description={L("Granted: ", "स्वीकृत: ") + (granted.join(", ") || "—")} />
        <CardBody className="p-0">
          {log.length === 0 ? <p className="px-5 py-6 text-sm text-muted">{L("Waiting for the plugin…", "प्लगइन की प्रतीक्षा…")}</p> : (
            <ul className="max-h-80 divide-y divide-line overflow-y-auto" aria-live="polite">
              {log.map((r, i) => (
                <li key={i} className="flex items-center gap-2 px-4 py-2 text-sm">
                  {r.ok ? <ShieldCheck className="size-4 text-success" aria-hidden /> : <ShieldAlert className="size-4 text-danger" aria-hidden />}
                  <code className="flex-1 font-mono text-xs">{r.method}</code>
                  <Badge tone={r.ok ? "success" : "danger"}>{r.ok ? L("allowed", "अनुमत") : L("denied", "अस्वीकृत")}</Badge>
                  <span className="text-xs text-muted">{r.at}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
