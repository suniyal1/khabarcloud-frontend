// KhabarCloud plugin host (port 4102): a dependency-free static origin for sandboxed plugin bundles (PDF §13).
// Plugins are loaded by the studio/site in <iframe sandbox="allow-scripts allow-forms">; this origin never sees studio cookies.
import { createServer } from "node:http";
import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("./public", import.meta.url)));
const PORT = Number(process.env.PORT ?? 4102);
const MAX_BUNDLE_KB = 250;
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json; charset=utf-8" };
const headers = {
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-ancestors http://localhost:4101 http://localhost:4100",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Resource-Policy": "cross-origin",
  "Cache-Control": "no-cache",
};

/** Maps a URL path to a file inside ROOT, or null if it escapes ROOT or is malformed. */
export function safePath(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split("?")[0]); } catch { return null; }
  if (p.includes("\0")) return null;
  if (p.endsWith("/")) p += "index.html";
  const full = resolve(ROOT, "." + normalize("/" + p));
  return full === ROOT || full.startsWith(ROOT + sep) ? full : null;
}

async function check() {
  // Self-check: traversal guard, then every plugin folder has index.html + app.js within the bundle budget and no inline scripts.
  const bad = ["/../server.mjs", "/%2e%2e/server.mjs", "/plugins/..%2f..%2fserver.mjs", "/..%5cserver.mjs", "/%00", "/%E0%A4%A"];
  for (const b of bad) {
    const r = safePath(b);
    if (r !== null && !r.startsWith(ROOT + sep)) throw new Error(`traversal guard failed for ${b}`);
  }
  const dir = join(ROOT, "plugins");
  const plugins = await readdir(dir);
  if (!plugins.length) throw new Error("no plugins in public/plugins");
  for (const name of plugins) {
    let kb = 0;
    for (const f of ["index.html", "app.js"]) {
      const s = await stat(join(dir, name, f));
      kb += s.size / 1024;
    }
    const html = await readFile(join(dir, name, "index.html"), "utf8");
    if (/<script(?![^>]*\ssrc=)[^>]*>/i.test(html)) throw new Error(`${name}: inline <script> is blocked by CSP`);
    if (kb > MAX_BUNDLE_KB) throw new Error(`${name}: ${kb.toFixed(1)} KB exceeds ${MAX_BUNDLE_KB} KB`);
    console.log(`ok  ${name} (${kb.toFixed(1)} KB)`);
  }
  console.log("plugin-host check passed");
}

if (process.argv.includes("--check")) {
  check().then(() => process.exit(0), (e) => { console.error("plugin-host check failed:", e.message); process.exit(1); });
} else {
  createServer(async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { ...headers, Allow: "GET, HEAD" }).end(); return; }
    const file = safePath(req.url ?? "/");
    if (!file) { res.writeHead(400, headers).end("Bad path"); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { ...headers, "Content-Type": types[extname(file)] ?? "application/octet-stream" });
      res.end(req.method === "HEAD" ? undefined : body);
    } catch {
      res.writeHead(404, { ...headers, "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
    }
  }).listen(PORT, () => console.log(`KhabarCloud plugin host on http://localhost:${PORT}`));
}
