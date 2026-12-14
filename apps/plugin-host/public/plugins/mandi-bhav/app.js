// Mandi bhav ticker — runs on the plugin origin inside a sandboxed iframe. Talks to the host only via postMessage RPC.
(function () {
  "use strict";
  var next = 1, pending = {};
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (!d || d.kc !== 1 || !pending[d.id]) return;
    var p = pending[d.id]; delete pending[d.id];
    d.error ? p.reject(new Error(d.error)) : p.resolve(d.result);
  });
  function call(method, params) {
    var id = next++;
    return new Promise(function (resolve, reject) {
      pending[id] = { resolve: resolve, reject: reject };
      window.parent.postMessage({ kc: 1, id: id, method: method, params: params }, "*");
      setTimeout(function () { if (pending[id]) { delete pending[id]; reject(new Error("Host did not answer within 3 s")); } }, 3000);
    });
  }

  // connect-src 'none': prices ship with the bundle (a real plugin would get them via its own backend + webhook).
  var prices = [
    ["सोयाबीन", 4310, 4725, 35], ["गेहूँ (लोकवन)", 2480, 2910, -20], ["चना", 5650, 6020, 60], ["मक्का", 2010, 2240, 0],
    ["प्याज़", 900, 1850, -150], ["आलू", 1100, 1600, 40], ["लहसुन", 6200, 11800, 400], ["डॉलर चना", 8100, 9450, -75],
  ];
  var fmt = function (n) { return "₹" + n.toLocaleString("en-IN"); };
  var arrow = function (c) { return c > 0 ? "▲ " + c : c < 0 ? "▼ " + Math.abs(c) : "—"; };
  var cls = function (c) { return c > 0 ? "up" : c < 0 ? "down" : ""; };
  function el(tag, text, className) { var x = document.createElement(tag); x.textContent = text; if (className) x.className = className; return x; }

  document.getElementById("date").textContent = new Date().toLocaleDateString("hi-IN", { day: "numeric", month: "long" });
  var track = document.getElementById("track"), rows = document.getElementById("rows");
  prices.concat(prices).forEach(function (p) {
    var s = el("span", p[0] + " " + fmt(p[2]) + " "); s.appendChild(el("b", arrow(p[3]), cls(p[3]))); track.appendChild(s);
  });
  prices.forEach(function (p) {
    var tr = document.createElement("tr");
    tr.appendChild(el("td", p[0])); tr.appendChild(el("td", fmt(p[1]))); tr.appendChild(el("td", fmt(p[2]))); tr.appendChild(el("td", arrow(p[3]), cls(p[3])));
    rows.appendChild(tr);
  });

  call("theme.get").then(function (t) {
    if (t && t.primary) document.documentElement.style.setProperty("--brand", t.primary);
  }).catch(function () { /* keep default colours */ });

  // This plugin was approved only for theme:read, so the host denies this call — show a graceful fallback.
  call("articles.list", { category: "vyapar", limit: 3 }).then(function (list) {
    var n = document.getElementById("related");
    n.hidden = false; n.textContent = "संबंधित ख़बरें: " + list.map(function (a) { return a.title; }).join(" · ");
  }).catch(function (err) {
    var n = document.getElementById("related");
    n.hidden = false;
    n.textContent = "संबंधित ख़बरें नहीं दिखाई जा सकतीं — प्रकाशक ने articles:read अनुमति नहीं दी है।";
    console.info("[mandi-bhav] " + err.message);
  });
})();
