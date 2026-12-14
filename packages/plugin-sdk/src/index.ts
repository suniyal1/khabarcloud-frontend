// @khabarcloud/plugin-sdk — the only channel between a sandboxed plugin iframe and the host page (PDF §13).
// Plugins run on a separate origin with sandbox="allow-scripts allow-forms" (no same-origin); every call is checked
// against the permissions the tenant approved at install time.

export type PluginPermission = "articles:read" | "theme:read" | "editions:read" | "settings:read";

export interface PluginManifest {
  id: string;
  version: string;
  slots: string[];
  permissions: PluginPermission[];
  webhooks: string[];
  settings: Record<string, { type: "string" | "number" | "boolean" }>;
  entry: string;
  maxBundleKb: number;
}

export interface RpcRequest { kc: 1; id: number; method: string; params?: unknown }
export interface RpcResponse { kc: 1; id: number; result?: unknown; error?: string }

export const methodPermission: Record<string, PluginPermission> = {
  "articles.list": "articles:read",
  "theme.get": "theme:read",
  "editions.latest": "editions:read",
  "settings.get": "settings:read",
};

export function isRpcRequest(v: unknown): v is RpcRequest {
  return typeof v === "object" && v !== null && (v as RpcRequest).kc === 1 && typeof (v as RpcRequest).id === "number" && typeof (v as RpcRequest).method === "string";
}

/** Host side: answer RPC calls from one plugin iframe. Returns a disposer. */
export function servePlugin(opts: {
  frame: HTMLIFrameElement;
  origin: string;
  granted: PluginPermission[];
  handlers: Record<string, (params: unknown) => unknown>;
  onDenied?: (method: string) => void;
}) {
  const listener = (e: MessageEvent) => {
    if (e.source !== opts.frame.contentWindow) return;
    // Sandboxed frames without allow-same-origin report the opaque origin "null".
    if (e.origin !== opts.origin && e.origin !== "null") return;
    if (!isRpcRequest(e.data)) return;
    const req = e.data;
    const need = methodPermission[req.method];
    const reply = (r: Omit<RpcResponse, "kc" | "id">) => opts.frame.contentWindow?.postMessage({ kc: 1, id: req.id, ...r } satisfies RpcResponse, "*");
    if (!need || !opts.granted.includes(need)) {
      opts.onDenied?.(req.method);
      reply({ error: `Permission denied: ${req.method}` });
      return;
    }
    try {
      reply({ result: opts.handlers[req.method]?.(req.params) ?? null });
    } catch (err) {
      reply({ error: err instanceof Error ? err.message : "Plugin call failed" });
    }
  };
  window.addEventListener("message", listener);
  return () => window.removeEventListener("message", listener);
}

/** Plugin side: call the host. Used inside plugin bundles served by apps/plugin-host. */
export function connect(target: Window = window.parent) {
  let next = 1;
  const pending = new Map<number, (r: RpcResponse) => void>();
  window.addEventListener("message", (e) => {
    const d = e.data as RpcResponse;
    if (d && d.kc === 1 && pending.has(d.id)) { pending.get(d.id)!(d); pending.delete(d.id); }
  });
  return {
    call<T = unknown>(method: string, params?: unknown): Promise<T> {
      const id = next++;
      return new Promise<T>((resolve, reject) => {
        pending.set(id, (r) => (r.error ? reject(new Error(r.error)) : resolve(r.result as T)));
        target.postMessage({ kc: 1, id, method, params } satisfies RpcRequest, "*");
        setTimeout(() => { if (pending.delete(id)) reject(new Error("Host did not answer within 3 s")); }, 3000);
      });
    },
  };
}

/** Level-1 custom blocks: {{field}} templates rendered to escaped HTML — never scripts. */
export function renderCustomBlock(template: string, data: Record<string, string>) {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  return esc(template).replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k: string) => esc(data[k] ?? ""));
}
