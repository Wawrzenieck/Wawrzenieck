"use strict";
/* "Lago": the TV's home screen. A night lake, the clock behind the rocks, a glass dock of the apps.
   Free My TV hands the page window.TV (GlassHome.Bridge); in a computer's browser a stand-in fills it. */

var bridge = window.TV || mockBridge();
function $(s) { return document.querySelector(s); }
function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

// MARK: - Scene

/** The lake at four times of day; each has its rocks cut out, drawn over the clock. */
var PERIODS = ["amanhecer", "dia", "pordosol", "noite"];
var bgs = document.querySelectorAll(".bgl"), fgs = document.querySelectorAll(".fgl"), shown = null, front = 0;
var sun = { rise: 5 * 60 + 15, set: 17 * 60 + 40 };   // Murici in summer, until the forecast says
var forced = (location.search.match(/[?&]p=(\w+)/) || [])[1];

function minutes(t) {
  var m = /(\d{1,2}):(\d{2})/.exec(t || "");
  if (!m) return null;
  var h = +m[1] % 12 + (/p\.?\s*m/i.test(t) ? 12 : /a\.?\s*m/i.test(t) ? 0 : +m[1] >= 12 ? 12 : 0);
  return h * 60 + +m[2];
}
function period(d) {
  if (forced && PERIODS.indexOf(forced) >= 0) return forced;
  var m = d.getHours() * 60 + d.getMinutes();
  if (m >= sun.rise - 40 && m < sun.rise + 80) return "amanhecer";
  if (m >= sun.rise + 80 && m < sun.set - 80) return "dia";
  if (m >= sun.set - 80 && m < sun.set + 30) return "pordosol";
  return "noite";
}
function setPeriod(p) {
  if (p === shown) return;
  shown = p;
  PERIODS.forEach(function (x) { document.body.classList.toggle("p-" + x, x === p); });
  var next = 1 - front, b = bgs[next], f = fgs[next], loaded = 0;
  function both() {
    if (++loaded < 2 || shown !== p) return;
    b.classList.add("ok"); f.classList.add("ok");
    bgs[front].classList.remove("ok"); fgs[front].classList.remove("ok");
    front = next;
    document.body.classList.remove("nofg");
    frost();
  }
  b.onload = both; f.onload = both;
  f.onerror = function () { document.body.classList.add("nofg"); both(); };
  b.onerror = function () { if (p !== "noite") { shown = null; setPeriod("noite"); } };
  b.src = "bg-" + p + ".jpg";
  f.src = "fg-" + p + ".png";
}
document.body.classList.add("nofg");

/** The lake as seen through the dock's and the panel's glass: blurred once into a small canvas. */
function frost() {
  var d = $("#dock"), w = d.offsetWidth, h = d.offsetHeight;
  if (!bgs[front].naturalWidth || !w) return;
  pane($("#dockblur"), (1920 - w) / 2, $("#dockzone").offsetTop, w, h, "blur(4px) saturate(1.5) brightness(1.15)");
  pane($("#wxblur"), 120, 96, 1680, 888, "blur(7px) saturate(1.5) brightness(.62)");
}
function pane(c, x, y, w, h, filter) {
  var k = 1 / 4, g = c.getContext("2d");
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  // As object-fit: cover does in the scene, 24 px larger than the screen on each side.
  var W = 1968, s = Math.max(W / 1920, 1128 / 1080), iw = 1920 * s, ih = 1080 * s;
  g.filter = filter;
  [bgs[front], fgs[front]].forEach(function (img) {
    if (img.naturalWidth) g.drawImage(img, ((1920 - iw) / 2 - x) * k, ((1080 - ih) / 2 - y) * k, iw * k, ih * k);
  });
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
  showMessage(d);
  setPeriod(period(d));
  setTimeout(tick, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
}
/** The day's line from mensagens.js: a date's own, else one per day (one for resting at night). */
var shownMsg = "";
function showMessage(d) {
  if (typeof MENSAGENS === "undefined") return;
  var night = d.getHours() >= 21 || d.getHours() < 5;
  var day = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(2000, 0, 1)) / 864e5);
  var m = MENSAGENS_DATAS[pad(d.getDate()) + "/" + pad(d.getMonth() + 1)]
    || (night ? MENSAGENS_NOITE[day % MENSAGENS_NOITE.length] : MENSAGENS[day % MENSAGENS.length]);
  if (m[0] + m[1] === shownMsg) return;
  shownMsg = m[0] + m[1];
  var box = $("#sub");
  box.innerHTML = "";
  var t = document.createElement("span");
  t.className = "msg";
  t.textContent = m[1] ? "\u201C" + m[0] + "\u201D" : m[0];
  box.appendChild(t);
  if (m[1]) {
    var r = document.createElement("span");
    r.className = "ref";
    r.textContent = m[1];
    box.appendChild(r);
  }
  box.classList.remove("in"); void box.offsetWidth; box.classList.add("in");
}
var lastWx = {};
window.onWeather = function () {
  var w = {};
  try { w = JSON.parse(bridge.weather()); } catch (e) {}
  lastWx = w;
  if (!w.main || !w.main.ok) { $("#wx").classList.add("hide"); return; }
  $("#wx").classList.remove("hide");
  var r = minutes(w.main.sunrise), s = minutes(w.main.sunset);
  if (r !== null && s !== null && s > r) { sun.rise = r; sun.set = s; setPeriod(period(new Date())); }
  Wx.put($("#wxicon"), w.main.icon);
  Clima.update(w);
  $("#wxtemp").textContent = w.main.temp;
  $("#wxcity").textContent = w.main.city + "/AL";
  $("#wxcond").textContent = w.main.cond + "  ·  " + w.main.min + " / " + w.main.max;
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
function appIconUrl(pkg) { return window.TV ? "https://tv.local/appicon/" + encodeURIComponent(pkg) : mockIcon({ id: "app-" + pkg, label: "▶" }); }

var SYM = { apps: "../symbols/apps.png", live: "../symbols/live_tv.png", input: "../symbols/hdmi.png", setting: "../symbols/settings.png" };

function logoUrl(it) { return window.TV ? "https://tv.local/logo/" + encodeURIComponent(it.pkg) : mockLogo(it); }

/** "#rrggbb" mixed with white (k > 0) or black (k < 0). */
function shade(hex, k) {
  var n = parseInt(hex.slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
  return "rgb(" + c.map(function (v) { return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); }).join(",") + ")";
}
function alpha(hex, a) { var n = parseInt(hex.slice(1), 16); return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }

/**
 * The logo's look: a colored logo (Netflix's red, Spotify's green) stays in its colors on a dark card lit by the brand
 * from below; a white one goes on the brand color itself. A wide logo is the name already.
 */
function lookOf(t, img) {
  if (img.naturalWidth > img.naturalHeight * 2.3) t.classList.add("wordmark");
  var colored = true;
  try {
    var w = 64, h = Math.max(1, Math.round(64 * img.naturalHeight / img.naturalWidth)), c = document.createElement("canvas");
    c.width = w; c.height = h;
    var g = c.getContext("2d");
    g.drawImage(img, 0, 0, w, h);
    var px = g.getImageData(0, 0, w, h).data, ink = 0, sat = 0, lum = 0, vivid = 0;
    for (var i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 128) continue;
      var mx = Math.max(px[i], px[i + 1], px[i + 2]), mn = Math.min(px[i], px[i + 1], px[i + 2]);
      ink++; sat += mx ? (mx - mn) / mx : 0; lum += mx / 255; if (mx > 60 && mx - mn > mx * .6) vivid++;
    }
    colored = ink > 0 && (sat / ink > 0.35 || vivid / ink > 0.15);
    if (!colored && lum / Math.max(1, ink) < .7) t.classList.add("ink");   // a dark logo is drawn in white; a light one stays as it is
  } catch (e) {}
  t.classList.add(colored ? "dark" : "brand");
}

/** An app's card: its logo, its name and its brand color, with depth; a symbol on clear glass for the rest. */
function tile(it) {
  var t = el("div", "tile");
  t.dataset.label = it.label;
  if (it.kind === "app") {
    var color = /^#[0-9a-f]{6}$/i.test(it.color || "") ? it.color : "#2b2e3a";
    t.classList.add("card");
    t.style.setProperty("--b", color);
    t.style.setProperty("--b1", shade(color, .22));
    t.style.setProperty("--b2", shade(color, -.5));
    t.style.setProperty("--glow", alpha(color, .6));
    t.style.setProperty("--rb1", alpha(color, .74));                       // resin: the brand color, see-through
    t.style.setProperty("--rb2", shade(color, -.55).replace("rgb", "rgba").replace(")", ",.9)"));
    var face = el("div", "face"), img = el("img", "logo"), nm = el("div", "nm");
    nm.textContent = shortName(it.label);
    img.crossOrigin = "anonymous";
    img.onload = function () { if (!t.classList.contains("icon")) lookOf(t, img); };
    img.onerror = function () {
      // No TV art to lift a logo from: the app's own icon, with the name.
      var u = appIconUrl(it.pkg);
      if (t.classList.contains("icon") || !u) { t.classList.add("icon", "noart"); img.remove(); return; }
      t.classList.add("icon");
      img.className = "appico";
      img.src = u;
    };
    img.src = logoUrl(it);
    face.appendChild(img);
    t.appendChild(face);
    t.appendChild(nm);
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

/** Whole words that fit on a card: "BrowseHere Navegador TV" reads "BrowseHere". */
function shortName(s) {
  while (s.length > 18 && s.indexOf(" ") > 0) s = s.slice(0, s.lastIndexOf(" "));
  return s;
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
  lensAt = null;
  frost();
}

/** Moves the glass lens and the edge highlight to the tile in focus; the lens stretches the way it goes. */
var lensAt = null;
function glide(t) {
  var lens = $("#lens"), x = t.offsetLeft + 26 + t.offsetWidth / 2, y = 22 + t.offsetHeight / 2;
  lens.style.transform = "translate(" + (x - 131) + "px," + (y - 81 - 6) + "px)";
  lens.style.setProperty("--lg", t.style.getPropertyValue("--glow") || "rgba(130, 255, 210, .4)");
  $("#dockshine").style.transform = "translateX(" + x + "px)";
  if (lensAt === null) { lens.classList.add("still"); void lens.offsetWidth; lens.classList.remove("still"); }
  else if (lensAt !== x) {
    lens.classList.remove("flow", "flowl"); void lens.offsetWidth;
    lens.classList.add(x > lensAt ? "flow" : "flowl");
  }
  lensAt = x;
}

// MARK: - All apps

var sheetTiles = [], COLS = 6;
function renderSheet() {
  var grid = $("#sheetgrid");
  grid.innerHTML = "";
  // The settings app is the "Ajustes da TV" below.
  var list = apps().filter(function (a) { return a.pkg !== "com.android.tv.settings"; }).sort(byName)
    .concat(items.filter(function (it) { return it.kind === "live" || it.kind === "input"; }))
    .concat(items.filter(function (it) { return it.kind === "setting"; }));
  sheetTiles = list.map(tile);
  sheetTiles.forEach(function (t) { grid.appendChild(t); });
  $("#sheettitle").textContent = "Todos os apps";
}

// MARK: - Focus

var zone = "dock", idx = { dock: 0, top: 0, sheet: 0 }, shownDock = -1;
try { idx.dock = +localStorage.getItem("lago.dock") || 0; } catch (e) {}
function tops() { return Array.prototype.slice.call(document.querySelectorAll("#right .f")).filter(function (e) { return !e.classList.contains("hide"); }); }
function list(z) { return z === "dock" ? dockTiles : z === "top" ? tops() : sheetTiles; }

function paint() {
  document.querySelectorAll(".on").forEach(function (e) { e.classList.remove("on"); });
  var l = list(zone);
  if (!l.length) return;
  idx[zone] = Math.max(0, Math.min(idx[zone], l.length - 1));
  var cur = l[idx[zone]];
  cur.classList.add("on");
  document.body.classList.toggle("sheet", zone === "sheet");
  document.body.classList.toggle("offdock", zone !== "dock");
  if (zone === "dock") {
    glide(cur);
    var dir = shownDock < 0 ? 0 : idx.dock - shownDock;
    shownDock = idx.dock;
    // The tiles beside it make room, and the one in focus leans in the way the lens came from, then settles.
    dockTiles.forEach(function (t, i) {
      t.classList.toggle("nl", i === idx.dock - 1);
      t.classList.toggle("nr", i === idx.dock + 1);
      if (dir) t.classList.remove("tl", "tr");
    });
    if (dir) {
      void cur.offsetWidth; cur.classList.add(dir > 0 ? "tr" : "tl");
      clearTimeout(paint.tilt);
      paint.tilt = setTimeout(function () { cur.classList.remove("tl", "tr"); }, 560);
    }
    var lab = $("#docklabel");
    if (lab.textContent !== (cur.dataset.label || "")) {
      lab.textContent = cur.dataset.label || "";
      lab.classList.remove("ll", "lr", "lin"); void lab.offsetWidth;
      lab.classList.add(dir > 0 ? "lr" : dir < 0 ? "ll" : "lin");
    }
    try { localStorage.setItem("lago.dock", idx.dock); } catch (e) {}
  } else {
    dockTiles.forEach(function (t) { t.classList.remove("nl", "nr"); });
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
    var to = Math.max(0, Math.min(l.length - 1, idx[zone] + dx));
    if (to === idx[zone] && zone === "dock") bump(dx);
    idx[zone] = to;
  } else if (dy < 0) {
    if (zone === "dock") zone = "top";
  } else if (dy > 0) {
    if (zone === "top") zone = "dock";
  }
  paint();
}

/** Past the last app: the glass gives a little and springs back. */
function bump(dx) {
  var d = $("#dock");
  d.classList.remove("bumpl", "bumpr"); void d.offsetWidth;
  d.classList.add(dx > 0 ? "bumpr" : "bumpl");
}

/** OK: the tile dips and springs, a ring of light leaves it, and the app opens as it does. */
function press(el) {
  el.classList.remove("press", "tl", "tr"); void el.offsetWidth; el.classList.add("press");
  setTimeout(function () { el.classList.remove("press"); }, 600);
  if (zone === "dock") {
    var ring = $("#ring"), lens = $("#lens");
    ring.style.transform = lens.style.transform;
    ring.classList.remove("go"); void ring.offsetWidth; ring.classList.add("go");
    lens.classList.remove("pulse", "flow", "flowl"); void lens.offsetWidth; lens.classList.add("pulse");
  }
}

var pressing = false;
function activate() {
  var cur = list(zone)[idx[zone]];
  if (!cur || pressing) return;
  press(cur);
  if (zone === "top") {
    var act = cur.dataset.act;
    if (act === "weather") { setTimeout(function () { Clima.open(lastWx, cur); }, 170); return; }
    if (act === "search") { setTimeout(Busca.open, 170); return; }
    later(function () { bridge.open("set-tv"); });
    return;
  }
  var it = cur.item;
  if (it.id === "all") { setTimeout(function () { renderSheet(); idx.sheet = 0; zone = "sheet"; paint(); }, 160); return; }
  later(function () { bridge.open(it.id); });
}
/** Lets the press animation play before the app covers the screen. */
function later(f) { pressing = true; setTimeout(function () { pressing = false; f(); }, 210); }

document.addEventListener("keydown", function (e) {
  var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (Clima.isOpen()) {
    if (d) Clima.key(e.key);
    else if (e.key === "Enter" || e.key === "Escape" || e.key === "Backspace") { if (!e.repeat) Clima.close(); }
    else return;
    e.preventDefault();
    return;
  }
  if (Busca.isOpen()) { if (Busca.key(e)) e.preventDefault(); return; }
  if (d) move(d[0], d[1]);
  else if (e.key === "Enter") { if (!e.repeat) activate(); }
  else if (e.key === "Escape" || e.key === "Backspace") window.onBack();
  else return;
  e.preventDefault();
});
document.addEventListener("focusin", function (e) { if (e.target && e.target.blur) e.target.blur(); });

window.onBack = function () {
  if (Clima.isOpen()) Clima.close();
  else if (Busca.isOpen()) Busca.close();
  else if (zone === "sheet" || zone === "top") { zone = "dock"; paint(); }
};
window.reset = function () { Clima.close(); Busca.close(); zone = "dock"; idx.sheet = 0; paint(); };
window.onResume = function () {
  loadItems(); renderDock(); onWeather();
  if (zone === "sheet") renderSheet();
  paint();
};

// MARK: - Start

tick();
loadItems(); renderDock(); onWeather();
paint();
setInterval(function () { bridge.refresh(); onWeather(); }, 10 * 60000);

// MARK: - A computer's browser (no TV): sample data

function mockBridge() {
  var a = [["com.world.youcinetv", "YouCine", "#e50914"], ["com.google.android.youtube.tv", "YouTube", "#ff0033"],
    ["com.stremio.one", "Stremio", "#7b5bf5"], ["org.smarttube.stable", "SmartTube", "#d32f2f"],
    ["com.netflix.ninja", "Netflix", "#E50914"], ["com.spotify.tv.android", "Spotify", "#1db954"],
    ["com.vradio.tv", "VRadio", "#ff7a00"], ["com.android.vending", "Play Store", "#01875f"]];
  window.__colors = {};
  var it = a.map(function (x) { window.__colors["app-" + x[0]] = x[2]; return { id: "app-" + x[0], kind: "app", label: x[1], pkg: x[0], system: false, color: x[2] }; });
  it.push({ id: "in-0", kind: "input", label: "HDMI 1" }, { id: "set-home", kind: "setting", label: "Ajustes do Free My TV" }, { id: "set-tv", kind: "setting", label: "Ajustes da TV" });
  return {
    items: function () { return JSON.stringify(it); },
    weather: function () {
      return JSON.stringify({ main: mockCity("Murici", 26, "Poucas nuvens", "partly_cloudy_night", 0), second: mockCity("Maceió", 28, "Céu limpo", "clear_night", 2) });
    },
    open: function (id) { toast("Abrir " + id); }, openUri: function (p, u) { toast("Abrir " + u); }, refresh: function () {}, hasKey: function () { return false; }
  };
}
function mockCity(name, t, cond, icon, seed) {
  var icons = ["sunny", "partly_cloudy_day", "rainy", "thunderstorm", "cloud", "rainy", "sunny"],
    conds = ["Ensolarado", "Parcialmente nublado", "Chuva", "Trovoadas", "Nublado", "Pancadas de chuva", "Ensolarado"];
  var week = [], next = [], d = new Date();
  for (var i = 0; i < 7; i++) {
    var k = (i + seed) % 7, dd = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
    week.push({ date: dd.getFullYear() + "-" + pad(dd.getMonth() + 1) + "-" + pad(dd.getDate()), max: (30 + (k * 3) % 5) + "°", min: (21 + k % 3) + "°",
      icon: icons[k], cond: conds[k], pop: String([5, 20, 80, 90, 40, 70, 10][k]), rain: ["0.0", "0.4", "12.6", "24.1", "1.8", "8.3", "0.0"][k],
      wind: String(12 + k * 2), uv: String(7 + k % 5), sunrise: "05:1" + (4 + i % 3), sunset: "17:4" + (2 + i % 3) });
  }
  for (var j = 0; j < 24; j++) {
    var hh = (d.getHours() + 1 + j) % 24, day = hh >= 5 && hh < 18;
    next.push({ t: pad(hh) + ":00", temp: Math.round(t - 3 + 6 * Math.sin((hh - 9) / 24 * 2 * Math.PI)) + "°",
      icon: j > 14 && j < 19 ? "rainy" : day ? "partly_cloudy_day" : "partly_cloudy_night", pop: String(j > 14 && j < 19 ? 60 : 5) });
  }
  return { ok: true, city: name, temp: t + "°", cond: cond, icon: icon, min: "22°", max: "31°", sunrise: "05:14", sunset: "17:42",
    feels: (t + 2) + "°", humidity: "74", wind: "14", week: week, next: next };
}
/** A stand-in logo (no TV here): a colored wordmark, a white wordmark or a white symbol, to try each look. */
function mockLogo(it) {
  var red = it.label === "Netflix" || it.label === "YouTube", green = it.label === "Spotify";
  if (it.label === "Play Store") return "missing.png";
  var c = document.createElement("canvas"), g = c.getContext("2d"), wide = it.label !== "Stremio" && it.label !== "VRadio";
  c.width = wide ? 360 : 160; c.height = 140;
  g.fillStyle = red ? "#E50914" : green ? "#1ED760" : "#fff";
  if (wide) {
    g.font = "800 92px Outfit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    var w = g.measureText(it.label.toUpperCase()).width; c.width = Math.ceil(w) + 8; g = c.getContext("2d");
    g.fillStyle = red ? "#E50914" : green ? "#1ED760" : "#fff";
    g.font = "800 92px Outfit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(it.label.toUpperCase(), c.width / 2, 74);
  } else {
    g.beginPath(); g.arc(80, 70, 62, 0, 7); g.fill();
    g.globalCompositeOperation = "destination-out";
    g.beginPath(); g.moveTo(62, 40); g.lineTo(108, 70); g.lineTo(62, 100); g.fill();
  }
  return c.toDataURL();
}
function mockIcon(it) {
  var c = document.createElement("canvas"); c.width = 320; c.height = 180;
  var g = c.getContext("2d");
  g.fillStyle = (window.__colors || {})[it.id] || "#334"; g.fillRect(0, 0, 320, 180);
  g.fillStyle = "#fff"; g.font = "600 40px Outfit, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(it.label, 160, 92);
  return c.toDataURL();
}
function toast(t) { var e = $("#toast"); e.textContent = t; e.classList.add("show"); clearTimeout(toast.h); toast.h = setTimeout(function () { e.classList.remove("show"); }, 1400); }
