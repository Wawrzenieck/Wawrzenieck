"use strict";
/* "Lago": the TV's home screen. A night lake, the clock behind the rocks, a glass dock of the apps.
   Free My TV hands the page window.TV (GlassHome.Bridge); in a computer's browser a stand-in fills it. */

var bridge = window.TV || mockBridge();
function $(s) { return document.querySelector(s); }
function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

// MARK: - Scene

var fg = $("#fg"), bg = $("#bg");
bg.onload = function () { bg.classList.add("ok"); };
bg.onerror = function () { document.body.style.background = "radial-gradient(120% 90% at 50% 100%, #0f4a3e 0%, #071a1e 45%, #04090c 100%)"; };
fg.onload = function () { fg.classList.add("ok"); document.body.classList.remove("nofg"); };
fg.onerror = function () { document.body.classList.add("nofg"); };
if (!(fg.complete && fg.naturalWidth)) document.body.classList.add("nofg"); else fg.classList.add("ok");
if (bg.complete && bg.naturalWidth) bg.classList.add("ok");
// A picture of their own (pushed to the app's files) wins over the bundled lake.
if (window.TV) {
  var own = new Image();
  own.onload = function () {
    bg.src = own.src;
    var ownFg = new Image();
    ownFg.onload = function () { fg.src = ownFg.src; };
    ownFg.onerror = function () { fg.removeAttribute("src"); fg.classList.remove("ok"); document.body.classList.add("nofg"); };
    ownFg.src = "https://tv.local/file/natal-lago-fg.png";
  };
  own.src = "https://tv.local/file/natal-lago-bg.jpg";
}
(function stars() {
  var box = $("#stars");
  for (var i = 0; i < 22; i++) {
    var s = el("div", "star");
    s.style.left = (Math.random() * 100).toFixed(2) + "%";
    s.style.top = (Math.random() * 90).toFixed(2) + "%";
    var k = .5 + Math.random() * .9;
    s.style.transform = "scale(" + k.toFixed(2) + ")";
    s.style.animationDelay = (Math.random() * 6).toFixed(2) + "s";
    s.style.animationDuration = (4 + Math.random() * 5).toFixed(2) + "s";
    box.appendChild(s);
  }
})();

// MARK: - Clock, greeting, weather

var DAYS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
var MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function pad(n) { return (n < 10 ? "0" : "") + n; }
function tick() {
  var d = new Date(), h = d.getHours();
  $("#hh").textContent = pad(h);
  $("#mm").textContent = pad(d.getMinutes());
  var day = DAYS[d.getDay()];
  $("#date").textContent = day.charAt(0).toUpperCase() + day.slice(1) + ", " + d.getDate() + " de " + MONTHS[d.getMonth()];
  $("#greet").textContent = h < 5 ? "Boa madrugada" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  setTimeout(tick, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
}
var wxSub = "";
window.onWeather = function () {
  var w = {};
  try { w = JSON.parse(bridge.weather()); } catch (e) {}
  if (!w.main || !w.main.ok) { $("#wx").classList.add("hide"); return; }
  $("#wx").classList.remove("hide");
  $("#wxicon").src = "../symbols/" + w.main.icon + ".png";
  $("#wxtemp").textContent = w.main.temp;
  $("#wxcity").textContent = w.main.city + "/AL";
  $("#wxcond").textContent = w.main.cond + "  ·  " + w.main.min + " / " + w.main.max;
  wxSub = w.second && w.second.ok ? w.second.city + " agora: " + w.second.temp + ", " + w.second.cond.toLowerCase() : "";
  $("#sub").textContent = wxSub;
};

// MARK: - Apps

/** The dock, in this order (what isn't installed is skipped); the rest are in "Todos os apps". */
var DOCK = ["com.world.youcinetv", "com.google.android.youtube.tv", "com.stremio.one", "org.smarttube.stable",
  "com.netflix.ninja", "com.amazon.amazonvideo.livingroom", "com.spotify.tv.android", "com.globo.globotv"];
var DOCK_MAX = 6;
var items = [];
function loadItems() { try { items = JSON.parse(bridge.items()); } catch (e) { items = []; } }
function apps() { return items.filter(function (it) { return it.kind === "app"; }); }
function dockApps() {
  var all = apps(), out = [];
  DOCK.forEach(function (p) { var a = all.filter(function (x) { return x.pkg === p; })[0]; if (a && out.length < DOCK_MAX) out.push(a); });
  // Few of the favourites installed: fill up with their other apps.
  all.filter(function (a) { return !a.system && out.indexOf(a) < 0; }).sort(byName).forEach(function (a) { if (out.length < DOCK_MAX) out.push(a); });
  return out;
}
function byName(a, b) { return a.label.localeCompare(b.label, "pt"); }
function iconUrl(it) { return window.TV ? "https://tv.local/icon/" + encodeURIComponent(it.id) : mockIcon(it); }
function appIconUrl(pkg) { return window.TV ? "https://tv.local/appicon/" + encodeURIComponent(pkg) : null; }

var SYM = { apps: "../symbols/apps.png", live: "../symbols/live_tv.png", input: "../symbols/hdmi.png", setting: "../symbols/settings.png" };

/** A tile: the app's TV banner; without one (a phone app), its icon and name on glass. */
function tile(it) {
  var t = el("div", "tile");
  t.dataset.label = it.label;
  if (it.kind === "app") {
    var img = el("img", "banner");
    img.onload = function () {
      // A square picture is the app's icon, not a TV banner: show it small, with the name.
      if (img.naturalWidth && img.naturalWidth < img.naturalHeight * 1.3) {
        t.classList.add("plain"); img.className = "ico"; nm.style.display = "";
      }
    };
    img.onerror = function () { t.classList.add("plain"); img.className = "ico"; var u = appIconUrl(it.pkg); if (u && img.src !== u) img.src = u; };
    img.src = iconUrl(it);
    t.appendChild(img);
    var nm = el("div", "nm"); nm.textContent = it.label; t.appendChild(nm);
  } else {
    t.classList.add("sym", "plain");
    var s = el("img"); s.src = SYM[it.kind] || SYM.setting; t.appendChild(s);
    var n = el("div", "nm"); n.textContent = it.label; t.appendChild(n);
    s.style.marginTop = "-26px";
  }
  t.appendChild(el("div", "sheen"));
  t.item = it;
  return t;
}

var dockTiles = [];
function renderDock() {
  var track = $("#docktrack");
  track.innerHTML = "";
  dockTiles = dockApps().map(tile);
  var all = tile({ id: "all", kind: "all", label: "Todos os apps" });
  all.classList.remove("plain");
  all.querySelector(".nm").style.display = "none";
  all.querySelector("img").style.marginTop = "0";
  all.querySelector("img").src = SYM.apps;
  dockTiles.push(all);
  dockTiles.forEach(function (t) { track.appendChild(t); });
}

// MARK: - Stremio's picks (no key needed)

var picks = [];
window.onStremio = function (json) {
  var o = {};
  try { o = JSON.parse(json); } catch (e) {}
  picks = (o.top || []).slice(0, 10);
  renderPicks();
};
var pickTiles = [];
function renderPicks() {
  var track = $("#picktrack");
  track.innerHTML = "";
  pickTiles = picks.map(function (p) {
    var t = el("div", "pick"), img = el("img");
    img.src = p.poster; img.loading = "lazy";
    t.appendChild(img); t.item = p;
    track.appendChild(t);
    return t;
  });
  $("#hint").style.display = pickTiles.length ? "" : "none";
}

// MARK: - All apps

var sheetTiles = [], COLS = 6;
function renderSheet() {
  var grid = $("#sheetgrid");
  grid.innerHTML = "";
  var list = apps().slice().sort(byName)
    .concat(items.filter(function (it) { return it.kind === "live" || it.kind === "input"; }))
    .concat(items.filter(function (it) { return it.kind === "setting"; }));
  sheetTiles = list.map(tile);
  sheetTiles.forEach(function (t) { grid.appendChild(t); });
  $("#sheettitle").textContent = "Todos os apps";
}

// MARK: - Focus

var zone = "dock", idx = { dock: 0, top: 1, picks: 0, sheet: 0 };
try { idx.dock = +localStorage.getItem("lago.dock") || 0; } catch (e) {}
function tops() { return Array.prototype.slice.call(document.querySelectorAll(".tb")); }
function list(z) { return z === "dock" ? dockTiles : z === "top" ? tops() : z === "picks" ? pickTiles : sheetTiles; }

function paint() {
  document.querySelectorAll(".on").forEach(function (e) { e.classList.remove("on"); });
  var l = list(zone);
  if (!l.length) return;
  idx[zone] = Math.max(0, Math.min(idx[zone], l.length - 1));
  var cur = l[idx[zone]];
  cur.classList.add("on");
  document.body.classList.toggle("down", zone === "picks");
  document.body.classList.toggle("sheet", zone === "sheet");
  if (zone === "dock") {
    $("#docklabel").textContent = cur.dataset.label || "";
    try { localStorage.setItem("lago.dock", idx.dock); } catch (e) {}
  }
  if (zone === "picks") {
    var p = cur.item;
    $("#picklabel").textContent = p.title + (p.year ? "  ·  " + p.year : "") + "  ·  abre no Stremio";
    var shift = Math.max(0, idx.picks - 3) * 204;
    $("#picktrack").style.transform = "translateX(" + -shift + "px)";
  }
  if (zone === "sheet") {
    var row = Math.floor(idx.sheet / COLS);
    $("#sheetgrid").style.transform = "translateY(" + -Math.max(0, row - 3) * 172 + "px)";
  }
}

function move(dx, dy) {
  var l = list(zone);
  if (zone === "sheet") {
    var i = idx.sheet + dx + dy * COLS;
    if (dx && Math.floor(i / COLS) !== Math.floor(idx.sheet / COLS)) return;
    if (i >= 0 && i < l.length) idx.sheet = i;
    else if (dy > 0 && Math.floor(idx.sheet / COLS) < Math.floor((l.length - 1) / COLS)) idx.sheet = l.length - 1;
  } else if (dx) {
    idx[zone] = Math.max(0, Math.min(l.length - 1, idx[zone] + dx));
  } else if (dy < 0) {
    if (zone === "dock") zone = "top";
    else if (zone === "picks") zone = "dock";
  } else if (dy > 0) {
    if (zone === "top") zone = "dock";
    else if (zone === "dock" && pickTiles.length) zone = "picks";
  }
  paint();
}

function activate() {
  var cur = list(zone)[idx[zone]];
  if (!cur) return;
  if (zone === "top") {
    var act = cur.dataset.act;
    if (act === "search") bridge.openUri("", "search");
    else bridge.open("set-tv");
    return;
  }
  var it = cur.item;
  if (it.id === "all") { renderSheet(); idx.sheet = 0; zone = "sheet"; paint(); return; }
  cur.classList.add("press");
  bridge.open(it.id);
}

document.addEventListener("keydown", function (e) {
  var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (d) move(d[0], d[1]);
  else if (e.key === "Enter") { if (!e.repeat) activate(); }
  else if (e.key === "Escape" || e.key === "Backspace") window.onBack();
  else return;
  e.preventDefault();
});
document.addEventListener("focusin", function (e) { if (e.target && e.target.blur) e.target.blur(); });

window.onBack = function () {
  if (zone === "sheet" || zone === "picks" || zone === "top") { zone = "dock"; paint(); }
};
window.reset = function () { zone = "dock"; idx.sheet = 0; idx.picks = 0; paint(); };
window.onResume = function () {
  loadItems(); renderDock(); onWeather();
  if (zone === "sheet") renderSheet();
  bridge.stremio && bridge.stremio();
  paint();
};

// MARK: - Start

tick();
loadItems(); renderDock(); renderPicks(); onWeather();
paint();
bridge.stremio && bridge.stremio();
setInterval(function () { bridge.refresh(); onWeather(); }, 10 * 60000);

// MARK: - A computer's browser (no TV): sample data

function mockBridge() {
  var a = [["com.world.youcinetv", "YouCine", "#e50914"], ["com.google.android.youtube.tv", "YouTube", "#ff0033"],
    ["com.stremio.one", "Stremio", "#7b5bf5"], ["org.smarttube.stable", "SmartTube", "#d32f2f"],
    ["com.netflix.ninja", "Netflix", "#000"], ["com.spotify.tv.android", "Spotify", "#1db954"],
    ["com.vradio.tv", "VRadio", "#ff7a00"], ["com.android.vending", "Play Store", "#01875f"]];
  window.__colors = {};
  var it = a.map(function (x) { window.__colors["app-" + x[0]] = x[2]; return { id: "app-" + x[0], kind: "app", label: x[1], pkg: x[0], system: false }; });
  it.push({ id: "in-0", kind: "input", label: "HDMI 1" }, { id: "set-home", kind: "setting", label: "Ajustes do Free My TV" }, { id: "set-tv", kind: "setting", label: "Ajustes da TV" });
  var posters = ["tt0111161", "tt0068646", "tt0468569", "tt0167260", "tt0110912", "tt1375666", "tt0137523", "tt0109830"];
  return {
    items: function () { return JSON.stringify(it); },
    weather: function () {
      return JSON.stringify({ main: { ok: true, city: "Murici", temp: "26°", cond: "Poucas nuvens", icon: "partly_cloudy_night", min: "22°", max: "31°" },
        second: { ok: true, city: "Maceió", temp: "27°", cond: "Céu limpo" } });
    },
    stremio: function () {
      setTimeout(function () {
        window.onStremio(JSON.stringify({ top: posters.map(function (p, i) {
          return { id: "st-" + p, title: ["Um Sonho de Liberdade", "O Poderoso Chefão", "Batman: O Cavaleiro das Trevas", "O Senhor dos Anéis", "Pulp Fiction", "A Origem", "Clube da Luta", "Forrest Gump"][i],
            poster: "https://images.metahub.space/poster/medium/" + p + "/img", year: "", type: "movie" };
        }) }));
      }, 200);
    },
    open: function (id) { toast("Abrir " + id); }, openUri: function (p, u) { toast("Abrir " + u); }, refresh: function () {}, hasKey: function () { return false; }
  };
}
function mockIcon(it) {
  var c = document.createElement("canvas"); c.width = 320; c.height = 180;
  var g = c.getContext("2d");
  g.fillStyle = (window.__colors || {})[it.id] || "#334"; g.fillRect(0, 0, 320, 180);
  g.fillStyle = "#fff"; g.font = "600 40px Outfit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(it.label, 160, 92);
  return c.toDataURL();
}
function toast(t) { var e = $("#toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(function () { e.classList.remove("show"); }, 1400); }
