"use strict";
/* The search panel: a keyboard for the remote on the left, where to search on the right. Google's own search closes as
   soon as it opens here (its results are drawn by Google TV's home app, which Free My TV turns off), so the words go
   straight to the apps that take a search in a link. Nothing is sent anywhere from this page. */

var Busca = (function () {
  /** The apps that open on the results, best first (tested on the TV). YouCine takes no search from outside. */
  var ONDE = [
    { pkg: "org.smarttube.stable", uri: "https://www.youtube.com/results?search_query=" },
    { pkg: "com.google.android.youtube.tv", uri: "https://www.youtube.com/results?search_query=" },
    { pkg: "com.stremio.one", uri: "stremio:///search?search=", dica: "Filmes e séries" }
  ];
  var ROWS = ["1234567890", "qwertyuiop", "asdfghjklç", "zxcvbnm-'."].map(function (r) {
    return r.split("").map(function (c) { return { t: c, w: 1 }; });
  });
  ROWS.push([{ t: "espaço", w: 5, a: "space" }, { t: "apagar", w: 3, a: "del" }, { t: "limpar", w: 2, a: "clear" }]);
  var KW = 78, KH = 78, GAP = 10, MAX = 60;

  var open = false, q = "", side = "keys", row = 1, col = 0, pick = 0, results = [], shown = null, built = false, keyEls = [];

  function recents() { try { return JSON.parse(localStorage.getItem("lago.buscas")) || []; } catch (e) { return []; } }
  function remember(s) {
    var l = recents().filter(function (x) { return x !== s; });
    l.unshift(s);
    try { localStorage.setItem("lago.buscas", JSON.stringify(l.slice(0, 5))); } catch (e) {}
  }
  function plain(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

  function build() {
    if (built) return;
    built = true;
    var box = $("#sbkeys");
    keyEls = ROWS.map(function (r, y) {
      var x = 0;
      return r.map(function (k) {
        var e = el("div", "sbk" + (k.a ? " wide" : ""));
        e.textContent = k.t;
        k.x = x * (KW + GAP); k.pw = k.w * KW + (k.w - 1) * GAP; k.at = x;
        e.style.left = k.x + "px"; e.style.top = y * (KH + GAP) + "px"; e.style.width = k.pw + "px";
        x += k.w;
        box.appendChild(e);
        return e;
      });
    });
  }

  /** The right side: the last searches while nothing is typed, then where to search and the apps with that name. */
  function fill() {
    var box = $("#sbres"), t = q.trim();
    $("#sbq").textContent = q;
    $("#sbfield").classList.toggle("empty", !q);
    var all = apps(), hits = t ? all.filter(function (a) { return plain(a.label).indexOf(plain(t)) >= 0; }).slice(0, 2) : [];
    // The same lines as before the last letter: left alone, or their logos would blink at every key.
    var sig = t ? "t|" + hits.map(function (a) { return a.id; }).join("|") : null;
    if (sig && sig === shown) return;
    shown = sig;
    box.innerHTML = "";
    results = [];
    function head(s) { var h = el("div", "wxh"); h.textContent = s; box.appendChild(h); }
    function line(name, tip, it, run) {
      var e = el("div", "sbr"), n = el("b"), s = el("span");
      if (it) { var c = tile(it); c.classList.add("mini"); e.appendChild(c); }
      n.textContent = name; s.textContent = tip;
      var x = el("div", "sbt"); x.appendChild(n); if (tip) x.appendChild(s);
      e.appendChild(x);
      box.appendChild(e);
      results.push({ el: e, run: run });
    }
    if (!t) {
      var old = recents();
      head(old.length ? "Buscas recentes" : "Como funciona");
      old.forEach(function (s) { line(s, "", null, function () { q = s; side = "res"; pick = 0; fill(); paint(); }); });
      if (!old.length) { var p = el("div", "sbtip"); p.textContent = "Digite o nome e escolha onde procurar. Os resultados abrem direto no app."; box.appendChild(p); }
    } else {
      head("Procurar em");
      ONDE.forEach(function (o) {
        var it = all.filter(function (a) { return a.pkg === o.pkg; })[0];
        if (it) line(it.label, o.dica || "Vídeos", it, function () { var s = q.trim(); remember(s); go(function () { bridge.openUri(o.pkg, o.uri + encodeURIComponent(s)); }); });
      });
      if (hits.length) {
        head("Apps na TV");
        hits.forEach(function (a) { line(a.label, "Abrir o app", a, function () { go(function () { bridge.open(a.id); }); }); });
      }
    }
    pick = Math.max(0, Math.min(pick, results.length - 1));
    if (!results.length) side = "keys";
  }
  function go(f) { later(f); }

  function paint() {
    var k = ROWS[row][col], hl = $("#sbhl");
    hl.style.transform = "translate(" + k.x + "px," + row * (KH + GAP) + "px)";
    hl.style.width = k.pw + "px";
    hl.classList.toggle("off", side !== "keys");
    keyEls.forEach(function (r, y) { r.forEach(function (e, x) { e.classList.toggle("sel", side === "keys" && y === row && x === col); }); });
    results.forEach(function (r, i) { r.el.classList.toggle("sel", side === "res" && i === pick); });
  }

  function type(c) { if (q.length < MAX && !(c === " " && (!q || / $/.test(q)))) { q += c; pick = 0; fill(); paint(); } }
  function erase() { q = q.slice(0, -1); fill(); paint(); }

  function ok() {
    if (side === "res") {
      var r = results[pick];
      if (!r || pressing) return;
      r.el.classList.add("press");
      r.run();
      return;
    }
    var k = ROWS[row][col];
    if (k.a === "space") type(" ");
    else if (k.a === "del") erase();
    else if (k.a === "clear") { q = ""; fill(); paint(); }
    else type(k.t);
    var e = keyEls[row][col];
    e.classList.remove("hit"); void e.offsetWidth; e.classList.add("hit");
  }

  function arrow(k) {
    if (side === "res") {
      if (k === "ArrowLeft") side = "keys";
      else if (k === "ArrowUp" && pick > 0) pick--;
      else if (k === "ArrowDown" && pick < results.length - 1) pick++;
    } else if (k === "ArrowLeft") { if (col > 0) col--; }
    else if (k === "ArrowRight") {
      if (col < ROWS[row].length - 1) col++;
      else if (results.length) side = "res";
    } else {
      var to = row + (k === "ArrowUp" ? -1 : 1);
      if (to < 0 || to >= ROWS.length) return;
      // The key right above or below, on the wide ones too.
      var at = ROWS[row][col].at + (ROWS[row][col].w > 1 ? Math.floor(ROWS[row][col].w / 2) : 0);
      row = to;
      for (col = ROWS[row].length - 1; col > 0 && ROWS[row][col].at > at;) col--;
    }
    paint();
  }

  return {
    isOpen: function () { return open; },
    open: function () {
      build();
      q = ""; side = "keys"; row = 1; col = 0; pick = 0; shown = null;
      var from = $("#wxblur"), c = $("#sbblur");
      c.width = from.width; c.height = from.height;
      if (from.width) c.getContext("2d").drawImage(from, 0, 0);
      fill(); paint();
      open = true;
      document.body.classList.add("sbopen");
    },
    close: function () {
      if (!open) return;
      open = false;
      document.body.classList.remove("sbopen");
    },
    /** The remote, or a keyboard plugged in the TV. True when the key was used. */
    key: function (e) {
      if (/^Arrow/.test(e.key)) arrow(e.key);
      else if (e.key === "Enter") { if (!e.repeat) ok(); }
      else if (e.key === "Escape") this.close();
      else if (e.key === "Backspace") erase();
      else if (e.key.length === 1 && !e.ctrlKey && !e.altKey) type(e.key.toLowerCase());
      else return false;
      return true;
    }
  };
})();
