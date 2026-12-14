// Service worker (PDF §10 offline e-paper). Served from the root so its scope is "/"; proxy.ts lets /sw.js through untouched.
// Strategies: cache-first for /_next/static and /art/*, network-first with cache fallback for pages (offline → /offline),
// and per-edition caches ("kc-ep-<editionId>") filled on request from the e-paper reader.
const script = String.raw`
const STATIC = "kc-static-v1", PAGES = "kc-pages-v1", EP = "kc-ep-", OFFLINE = "/offline", META = "/__kc-offline-meta";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.add(OFFLINE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== STATIC && k !== PAGES && !k.startsWith(EP)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (name, req, res) => { if (res.ok) { const copy = res.clone(); caches.open(name).then((c) => c.put(req, copy)); } return res; };

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname === "/sw.js") return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/art/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => keep(STATIC, req, res))));
  } else if (req.mode === "navigate") {
    // shortcut: the pages cache is never trimmed; add an LRU cap before real traffic
    e.respondWith(fetch(req).then((res) => keep(PAGES, req, res))
      .catch(() => caches.match(req).then((hit) => hit || caches.match(OFFLINE)).then((hit) => hit || Response.error())));
  } else if (/^\/epaper\/[^/]+\/p\/\d+/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.match(req).then((hit) => hit || Response.error())));
  }
});

const samePath = (u) => typeof u === "string" && u.startsWith("/") && !u.startsWith("//");

async function saveEdition(m, client) {
  const urls = [m.readerUrl, ...m.pageUrls].filter(samePath);
  const name = EP + m.id, cache = await caches.open(name);
  const say = (msg) => client && client.postMessage({ id: m.id, ...msg });
  try {
    let done = 0;
    for (const u of urls) {
      const res = await fetch(u, { credentials: "same-origin" });
      if (!res.ok) throw new Error(u + " → " + res.status);
      await cache.put(u, res);
      say({ type: "save-progress", done: ++done, total: urls.length });
    }
    // Written last: its presence means the copy is complete.
    await cache.put(META, new Response(JSON.stringify({ ...m.meta, id: m.id, href: m.readerUrl, pages: m.pageUrls.length, savedAt: Date.now() }), { headers: { "Content-Type": "application/json" } }));
    say({ type: "save-done" });
  } catch (err) {
    await caches.delete(name);
    say({ type: "save-error", message: String(err && err.message || err) });
  }
}

self.addEventListener("message", (e) => {
  const m = e.data || {};
  if (typeof m.id !== "string" || !/^[\w-]+$/.test(m.id)) return;
  if (m.type === "save-edition" && samePath(m.readerUrl) && Array.isArray(m.pageUrls)) e.waitUntil(saveEdition(m, e.source));
  if (m.type === "remove-edition") e.waitUntil(caches.delete(EP + m.id));
});
`;

export function GET() {
  return new Response(script, { headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
}
