// Election results board — private plugin (Suryoday Tech). Sandboxed iframe; host RPC over postMessage only.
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
  function el(tag, text, className) { var x = document.createElement(tag); if (text != null) x.textContent = text; if (className) x.className = className; return x; }

  // Demo tally; a real build would receive updates through its own backend (signed webhooks), never connect-src from here.
  var parties = [["भाजपा", 128, "#f97316"], ["कांग्रेस", 86, "#2563eb"], ["बसपा", 4, "#1e40af"], ["अन्य", 9, "#64748b"]];
  var counted = 227;
  function render() {
    var box = document.getElementById("tally"); box.textContent = "";
    parties.forEach(function (p) {
      var wrap = el("div", null, "party"), row = el("div", null, "row");
      row.appendChild(el("span", p[0])); row.appendChild(el("b", String(p[1])));
      var bar = el("div", null, "bar"), fill = el("span");
      fill.style.width = (p[1] / 230 * 100).toFixed(1) + "%"; fill.style.background = p[2];
      bar.setAttribute("role", "img"); bar.setAttribute("aria-label", p[0] + ": " + p[1] + " सीटें");
      bar.appendChild(fill); wrap.appendChild(row); wrap.appendChild(bar); box.appendChild(wrap);
    });
    document.getElementById("counted").textContent = counted + " / 230 सीटों के रुझान · " + new Date().toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" });
  }
  render();
  document.getElementById("refresh").addEventListener("click", function () {
    if (counted < 230) { counted++; parties[counted % 2][1]++; }
    render();
  });

  call("theme.get").then(function (t) {
    if (!t) return;
    if (t.primary) document.documentElement.style.setProperty("--brand", t.primary);
    if (t.name) document.getElementById("title").textContent = t.name + " · चुनाव परिणाम";
  }).catch(function () {});

  call("articles.list", { limit: 5 }).then(function (list) {
    var ul = document.getElementById("news"); ul.textContent = "";
    if (!list || !list.length) { ul.appendChild(el("li", "अभी कोई ख़बर नहीं", "muted")); return; }
    list.slice(0, 5).forEach(function (a) { ul.appendChild(el("li", a.title)); });
  }).catch(function () {
    var ul = document.getElementById("news"); ul.textContent = ""; ul.appendChild(el("li", "ख़बरें अभी उपलब्ध नहीं", "muted"));
  });

  // Not in this plugin's approved permissions (editions:read) — the host denies it; we degrade gracefully.
  call("editions.latest").then(function (ed) {
    if (ed) document.getElementById("epaper").textContent = "आज का ई-पेपर: " + ed.title;
  }).catch(function () {
    document.getElementById("epaper").textContent = "ई-पेपर लिंक के लिए editions:read अनुमति आवश्यक है।";
  });
})();
