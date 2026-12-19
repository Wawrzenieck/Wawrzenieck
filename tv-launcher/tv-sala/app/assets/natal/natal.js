/* The Christmas home screen (home_style=natal): a snowy night with a garland, a village and a tree, posters from
 * Free My TV's recommendations and TMDB's Christmas movies, and the TV's apps wearing Santa hats.
 * Talks to the app through window.TV (GlassHome.Bridge). */
"use strict";

var W = 1920, H = 1080;
var bridge = window.TV || mockBridge();
function $(s) { return document.querySelector(s); }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

// MARK: - The scene (painted once, then kept)

var SCENE_KEY = "sala-scene-v3";

function paintScene() {
  var c = $("#scene").getContext("2d");
  try {
    var saved = localStorage.getItem(SCENE_KEY);
    if (saved) { var im = new Image(); im.onload = function () { c.drawImage(im, 0, 0); }; im.src = saved; return; }
  } catch (e) {}
  drawScene(c);
  try { localStorage.setItem(SCENE_KEY, $("#scene").toDataURL("image/jpeg", 0.9)); } catch (e) {}
}

function needle(c, x, y, len, ang, r) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.strokeStyle = "#3a2410"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke();
  for (var i = 4; i < len; i += 5) {
    c.strokeStyle = ["#1d5a2e", "#2a7a3e", "#164a26", "#3a8f4c"][Math.floor(r() * 4)];
    c.lineWidth = 2.6;
    var n = 12 + r() * 10;
    c.beginPath(); c.moveTo(i, 0); c.lineTo(i + n * 0.55, -n); c.moveTo(i, 0); c.lineTo(i + n * 0.55, n); c.stroke();
  }
  c.restore();
}

function cone(c, x, y, s, ang) {   // a pine cone hanging down: an egg of overlapping scales, lit from the left
  c.save(); c.translate(x, y); c.rotate(ang);
  var rx = s * 0.36, ry = s * 0.6;
  var body = c.createRadialGradient(-rx * 0.4, ry * 0.2, 2, 0, ry * 0.4, ry * 1.1);
  body.addColorStop(0, "#8a5530"); body.addColorStop(1, "#2e1a0a");
  c.fillStyle = body; c.beginPath(); c.ellipse(0, ry * 0.45, rx, ry, 0, 0, Math.PI * 2); c.fill();
  for (var row = 0; row < 8; row++) {
    var yy = row * ry * 0.24 - ry * 0.25, w = rx * Math.sqrt(Math.max(0.08, 1 - Math.pow((yy - ry * 0.45) / ry, 2)));
    for (var k = -2; k <= 2; k++) {
      var sx = k * w * 0.42 + (row % 2 ? w * 0.21 : 0);
      if (Math.abs(sx) > w * 0.95) continue;
      var g = c.createLinearGradient(sx, yy - 6, sx, yy + 10);
      g.addColorStop(0, "#b07a45"); g.addColorStop(1, "#5a3416");
      c.fillStyle = g;
      c.beginPath(); c.moveTo(sx - w * 0.24, yy); c.quadraticCurveTo(sx, yy + s * 0.2, sx + w * 0.24, yy); c.closePath(); c.fill();
    }
  }
  c.strokeStyle = "#3a2410"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -ry * 0.25); c.lineTo(0, -ry * 0.55); c.stroke();
  c.restore();
}

function house(c, x, base, w, h, r) {
  var roofH = h * 0.55;
  c.fillStyle = r() < 0.5 ? "#3a2c3e" : "#2c3550";
  c.fillRect(x, base - h, w, h);
  c.fillStyle = "#4a3a52";
  c.beginPath(); c.moveTo(x - 12, base - h); c.lineTo(x + w / 2, base - h - roofH); c.lineTo(x + w + 12, base - h); c.closePath(); c.fill();
  c.fillStyle = "#f4f8ff";   // snow on the roof
  c.beginPath(); c.moveTo(x - 16, base - h + 4); c.lineTo(x + w / 2, base - h - roofH - 6); c.lineTo(x + w + 16, base - h + 4);
  c.lineTo(x + w + 6, base - h + 10); c.lineTo(x + w / 2, base - h - roofH + 10); c.lineTo(x - 6, base - h + 10); c.closePath(); c.fill();
  var cols = Math.max(1, Math.floor(w / 34)), rows = h > 70 ? 2 : 1;
  for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
    var wx = x + 10 + i * (w - 20) / cols + 4, wy = base - h + 14 + j * 34;
    var glow = c.createRadialGradient(wx + 8, wy + 9, 2, wx + 8, wy + 9, 30);
    glow.addColorStop(0, "rgba(255,200,100,0.55)"); glow.addColorStop(1, "rgba(255,200,100,0)");
    c.fillStyle = glow; c.fillRect(wx - 22, wy - 22, 60, 62);
    c.fillStyle = "#ffcf6e"; c.fillRect(wx, wy, 16, 18);
    c.fillStyle = "#c98a2a"; c.fillRect(wx + 7, wy, 2, 18); c.fillRect(wx, wy + 8, 16, 2);
  }
}

function drawScene(c) {
  var r = rng(2412);
  // Night sky.
  var g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#081430"); g.addColorStop(0.45, "#10265a"); g.addColorStop(0.78, "#1b3a78"); g.addColorStop(1, "#24467f");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Stars.
  for (var s = 0; s < 220; s++) {
    c.fillStyle = "rgba(255,255,255," + (0.2 + r() * 0.6).toFixed(2) + ")";
    var sz = r() < 0.1 ? 2.4 : 1.4;
    c.fillRect(r() * W, r() * H * 0.75, sz, sz);
  }
  // Warm bokeh near the top (out-of-focus lights).
  for (var b = 0; b < 46; b++) {
    var bx = r() * W, by = r() * 330, br = 16 + r() * 40, a = 0.25 + r() * 0.45;
    var bg = c.createRadialGradient(bx, by, 0, bx, by, br);
    bg.addColorStop(0, "rgba(255,214,130," + a.toFixed(2) + ")"); bg.addColorStop(0.75, "rgba(255,200,110," + (a * 0.6).toFixed(2) + ")");
    bg.addColorStop(1, "rgba(255,200,110,0)");
    c.fillStyle = bg; c.beginPath(); c.arc(bx, by, br, 0, Math.PI * 2); c.fill();
  }
  // Snowy hills and the far pines.
  c.fillStyle = "#c9d6ee";
  c.beginPath(); c.moveTo(0, 900);
  for (var x = 0; x <= W; x += 160) c.quadraticCurveTo(x + 80, 860 + r() * 30, x + 160, 890 + r() * 20);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  for (var p = 0; p < 26; p++) {
    var px = 380 + r() * 1200, ph = 50 + r() * 60, pb = 890 + r() * 30;
    c.fillStyle = "#18305a";
    c.beginPath(); c.moveTo(px - ph * 0.3, pb); c.lineTo(px, pb - ph); c.lineTo(px + ph * 0.3, pb); c.closePath(); c.fill();
    c.fillStyle = "rgba(235,242,255,0.8)";
    c.beginPath(); c.moveTo(px - ph * 0.12, pb - ph * 0.6); c.lineTo(px, pb - ph); c.lineTo(px + ph * 0.12, pb - ph * 0.6); c.closePath(); c.fill();
  }
  // The village.
  var hx = 430;
  while (hx < 1480) {
    var w = 90 + r() * 80, hh = 60 + r() * 50;
    house(c, hx, 1000 + r() * 20, w, hh, r);
    hx += w + 30 + r() * 40;
  }
  // A church tower in the middle.
  c.fillStyle = "#33405e"; c.fillRect(1040, 820, 50, 150);
  c.fillStyle = "#f4f8ff"; c.beginPath(); c.moveTo(1030, 822); c.lineTo(1065, 760); c.lineTo(1100, 822); c.closePath(); c.fill();
  c.fillStyle = "#ffcf6e"; c.beginPath(); c.arc(1065, 850, 10, 0, Math.PI * 2); c.fill();
  // Snow in front.
  var sg = c.createLinearGradient(0, 990, 0, H);
  sg.addColorStop(0, "#eef3fd"); sg.addColorStop(1, "#c3d0ea");
  c.fillStyle = sg;
  c.beginPath(); c.moveTo(0, 1020);
  for (var sx = 0; sx <= W; sx += 140) c.quadraticCurveTo(sx + 70, 990 + r() * 30, sx + 140, 1012 + r() * 20);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();

  // The big tree (bottom right).
  var tx = 1700, tb = 1060, th = 470;
  for (var t = 0; t < 7; t++) {
    var ty = tb - t * th * 0.13, tw = 190 * (1 - t * 0.13), tH = th * 0.24;
    c.fillStyle = t % 2 ? "#174d2a" : "#123f22";
    c.beginPath(); c.moveTo(tx - tw, ty); c.quadraticCurveTo(tx - tw * 0.4, ty - tH * 0.5, tx, ty - tH);
    c.quadraticCurveTo(tx + tw * 0.4, ty - tH * 0.5, tx + tw, ty); c.closePath(); c.fill();
    c.fillStyle = "rgba(240,246,255,0.85)";
    c.beginPath(); c.moveTo(tx - tw, ty); c.quadraticCurveTo(tx, ty - 22, tx + tw, ty); c.quadraticCurveTo(tx, ty - 10, tx - tw, ty); c.fill();
  }
  var balls = ["#d4141e", "#e0a915", "#c0c8d8", "#b0101a"];
  for (var o = 0; o < 26; o++) {
    var oy = tb - 30 - r() * (th * 0.82), half = 180 * (1 - (tb - oy) / (th * 1.05)), ox = tx + (r() * 2 - 1) * half * 0.8;
    var og = c.createRadialGradient(ox - 4, oy - 4, 1, ox, oy, 11);
    og.addColorStop(0, "#fff"); og.addColorStop(0.3, balls[o % 4]); og.addColorStop(1, "#300808");
    c.fillStyle = og; c.beginPath(); c.arc(ox, oy, 10, 0, Math.PI * 2); c.fill();
  }
  star(c, tx, tb - th * 0.93 - 18, 30);

  // The garland: heavy along the top right and the top left, pine cones, a few sprigs down the left edge.
  for (var n = 0; n < 230; n++) {
    var gx = 1100 + r() * 860, gy = -20 + r() * 120 + Math.max(0, (gx - 1500)) * 0.12;
    needle(c, gx, gy, 50 + r() * 60, r() * Math.PI * 2, r);
  }
  for (var m = 0; m < 120; m++) needle(c, -20 + r() * 280, -20 + r() * 110, 45 + r() * 50, r() * Math.PI * 2, r);
  for (var l = 0; l < 60; l++) needle(c, -30 + r() * 90, 80 + r() * 360, 40 + r() * 40, r() * Math.PI * 2, r);
  [[1240, 70], [1490, 110], [1890, 150], [1830, 40], [1370, 40], [160, 60], [1610, 60]].forEach(function (q, i) {
    cone(c, q[0], q[1] + 20, 56 + (i % 3) * 8, 0.25 - (i % 2) * 0.5);
  });

  // Vignette.
  var v = c.createRadialGradient(W / 2, H / 2, H * 0.5, W / 2, H / 2, H * 1.05);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(2,6,20,0.55)");
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

function star(c, x, y, R) {
  var glow = c.createRadialGradient(x, y, 2, x, y, R * 3);
  glow.addColorStop(0, "rgba(255,230,140,0.9)"); glow.addColorStop(1, "rgba(255,230,140,0)");
  c.fillStyle = glow; c.beginPath(); c.arc(x, y, R * 3, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#ffd75a"; c.beginPath();
  for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * 0.45 : R; c.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); }
  c.closePath(); c.fill();
}

/** The twinkling bulbs: along the garland and spiralling round the tree (DOM, so they can blink). */
function lights() {
  var r = rng(77), out = [], warm = ["#fff1c2", "#ffd56b", "#ffe9a0", "#ffb84a"];
  for (var i = 0; i < 26; i++) {
    var x = 1120 + i * 32 + r() * 10, y = 40 + Math.sin(i * 0.55) * 30 + Math.max(0, x - 1500) * 0.12 + r() * 14;
    out.push([x, y, warm[i % 4], 9 + r() * 5]);
  }
  for (var j = 0; j < 10; j++) out.push([10 + j * 27 + r() * 8, 40 + Math.sin(j) * 24 + r() * 14, warm[j % 4], 9 + r() * 4]);
  for (var k = 0; k < 8; k++) out.push([20 + r() * 50, 120 + k * 42, warm[k % 4], 8 + r() * 4]);
  var colors = ["#ffe27a", "#ff5a4a", "#7ad0ff", "#9cff8a", "#ffffff"];
  for (var t = 0; t < 44; t++) {   // the tree: a spiral of small coloured bulbs
    var f = t / 44, ty = 1060 - 30 - f * 400, half = 175 * (1 - f) + 8, tx = 1700 + Math.sin(t * 1.7) * half * 0.85;
    out.push([tx, ty, colors[t % 5], 7 + r() * 3]);
  }
  var box = $("#twinkles");
  out.forEach(function (p, n) {
    var s = el("span");
    s.style.cssText = "left:" + (p[0] - p[3] / 2) + "px;top:" + (p[1] - p[3] / 2) + "px;width:" + p[3] + "px;height:" + p[3] +
      "px;background:" + p[2] + ";box-shadow:0 0 " + Math.round(p[3] * 1.6) + "px " + Math.round(p[3] * 0.6) + "px " + p[2] +
      ";animation-delay:" + (r() * 2.6).toFixed(2) + "s";
    box.appendChild(s);
  });
}

function paintWreath() {
  var cv = $("#wreath"), c = cv.getContext("2d"), r = rng(5), cx = 85, cy = 88, R = 58;
  for (var i = 0; i < 90; i++) {
    var a = r() * Math.PI * 2, d = R + (r() - 0.5) * 18;
    needle(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 22 + r() * 16, a + Math.PI / 2 + (r() - 0.5) * 0.8, r);
  }
  var berries = ["#d4141e", "#e0a915"];
  for (var b = 0; b < 12; b++) {
    var ba = b / 12 * Math.PI * 2 + 0.2, bx = cx + Math.cos(ba) * R, by = cy + Math.sin(ba) * R;
    c.fillStyle = berries[b % 2]; c.beginPath(); c.arc(bx, by, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,255,255,0.7)"; c.beginPath(); c.arc(bx - 2, by - 2, 2, 0, Math.PI * 2); c.fill();
  }
  // The red bow at the top.
  c.fillStyle = "#d0141e";
  c.beginPath(); c.moveTo(cx, cy - R); c.quadraticCurveTo(cx - 40, cy - R - 34, cx - 34, cy - R + 6); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(cx, cy - R); c.quadraticCurveTo(cx + 40, cy - R - 34, cx + 34, cy - R + 6); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(cx - 4, cy - R); c.lineTo(cx - 20, cy - R + 40); c.lineTo(cx - 8, cy - R + 36); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(cx + 4, cy - R); c.lineTo(cx + 20, cy - R + 40); c.lineTo(cx + 8, cy - R + 36); c.closePath(); c.fill();
  c.fillStyle = "#a00e16"; c.beginPath(); c.arc(cx, cy - R, 9, 0, Math.PI * 2); c.fill();
}

// MARK: - Falling snow

var flakes = [], snowOn = true, last = 0;
function startSnow() {
  var r = rng(9);
  for (var i = 0; i < 160; i++) flakes.push({ x: r() * W, y: r() * H, s: 1 + r() * 2.6, v: 0.5 + r() * 1.3, p: r() * 6.28, w: 0.4 + r() });
  requestAnimationFrame(frame);
}
function frame(t) {
  requestAnimationFrame(frame);
  if (!snowOn || t - last < 33) return;
  var dt = last ? Math.min(3, (t - last) / 33) : 1;
  last = t;
  var c = $("#snow").getContext("2d");
  c.clearRect(0, 0, W, H);
  c.fillStyle = "rgba(255,255,255,0.88)";
  c.beginPath();
  for (var i = 0; i < flakes.length; i++) {
    var f = flakes[i];
    f.p += 0.02 * dt; f.y += f.v * dt; f.x += Math.sin(f.p) * f.w * 0.6 * dt;
    if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
    if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
    c.moveTo(f.x + f.s, f.y); c.arc(f.x, f.y, f.s, 0, Math.PI * 2);
  }
  c.fill();
}

// MARK: - Clock and weather

var MONTHS = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
function tick() {
  var d = new Date();
  $("#time").textContent = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  $("#date").textContent = d.getDate() + " DE " + MONTHS[d.getMonth()];
  setTimeout(tick, 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 50);
}
window.onWeather = function () {
  var w = {};
  try { w = JSON.parse(bridge.weather()); } catch (e) {}
  if (!w.main || !w.main.ok) return;
  if (wxOk) {   // the reference's picture; beside it the city, today's sky and its low and high
    $("#wxtemp").textContent = w.main.temp;
    $("#wxcity").textContent = w.main.city + "/AL";
    $("#wxcond").textContent = w.main.cond;
    $("#wxhl").textContent = "Mín. " + w.main.min + "  ·  Máx. " + w.main.max;
    return;
  }
  $("#wxicon").src = "../symbols/" + w.main.icon + ".png";
  $("#wxtemp").textContent = w.main.temp;
  $("#wxcity").textContent = w.main.city + (w.second && w.second.ok ? "  ·  " + w.second.city + " " + w.second.temp : "");
};

// MARK: - Data

var items = [], picks = [], xmas = [], hasKey = false, stTop = [], stXmas = [];
/** "Meus aplicativos": seven, as in the reference (the rest are under Configurações › Outros apps). */
var APP_ORDER = ["com.world.youcinetv", "com.google.android.youtube.tv", "com.stremio.one", "com.disney.disneyplus",
  "org.smarttube.stable", "com.globo.globotv", "com.spotify.tv.android", "com.netflix.ninja", "com.amazon.amazonvideo.livingroom"];
var HIDE = ["io.freemytv"];
var CAP = "cap.png", capOk = true;   // the reference's snow cap and Santa hat (taken from its own pixels)

function loadItems() { try { items = JSON.parse(bridge.items()); } catch (e) { items = []; } }
function loadPicks() {
  hasKey = !!bridge.hasKey();
  try { picks = JSON.parse(bridge.picks("")); } catch (e) { picks = []; }
}
function myApps() {
  return APP_ORDER.map(function (p) { return items.filter(function (it) { return it.kind === "app" && it.pkg === p; })[0]; })
    .filter(Boolean).slice(0, 7);
}
function otherApps() {
  var mine = myApps().map(function (a) { return a.pkg; });
  return items.filter(function (it) { return it.kind === "app" && !it.system && HIDE.indexOf(it.pkg) < 0 && mine.indexOf(it.pkg) < 0; })
    .sort(function (a, b) { return a.label.localeCompare(b.label, "pt"); });
}
window.onChristmas = function (json) {
  try { xmas = JSON.parse(json); } catch (e) { xmas = []; }
  if (section === "home" || section === "movies") rerender();
};
/** Stremio's own catalog (no key needed): popular titles and Christmas movies, opening in Stremio. */
window.onStremio = function (json) {
  var o = {};
  try { o = JSON.parse(json); } catch (e) {}
  stTop = o.top || []; stXmas = o.xmas || [];
  if (section === "home" || section === "movies") rerender();
};
function recList() { return hasKey && picks.length ? picks : stTop; }
function xmasList() { return hasKey && xmas.length ? xmas : stXmas; }
window.onPicks = function () {
  loadPicks();
  if (section === "home" || section === "movies") rerender();
};

// MARK: - Drawing the sections

var section = "home", rows = [], grid = [];

function poster(p, x) {
  var e = el("div", "p");
  e.dataset.id = p.id; e.dataset.caption = p.title + (p.app ? "  ·  " + p.app : p.year ? "  ·  " + p.year : "");
  e.style.left = x + "px";
  var t = el("div", "t", p.title);
  e.appendChild(t);
  var img = el("img");
  img.onerror = function () { img.remove(); };
  img.onload = function () { t.style.display = "none"; };
  img.src = p.poster;
  e.appendChild(img);
  return e;
}

function appTile(a, x) {
  var e = el("div", "a");
  e.dataset.id = a.id; e.dataset.caption = a.label;
  e.style.left = x + "px";
  var img = el("img"); img.src = "https://tv.local/appicon/" + encodeURIComponent(a.pkg);
  e.appendChild(img);
  // The reference's snow cap and Santa hat (files/natal-cap.png); without it, the drawn hat.
  if (capOk) { var cap = el("img", "cap"); cap.src = CAP; e.appendChild(cap); }
  else e.insertAdjacentHTML("beforeend", '<svg class="hat"><use href="#hat"/></svg>');
  return e;
}

function keyCard(x, top) {
  var e = el("div", "card wide");
  e.dataset.action = "settings"; e.style.left = x + "px"; e.style.top = top + "px";
  e.innerHTML = "🎄 Carregando filmes…<small>Os pôsteres vêm do catálogo do Stremio e aparecem em instantes.<br>" +
    "Sem internet? Confira o Wi-Fi em Configurações.</small>";
  return e;
}

function renderHome(content) {
  var recs = recList().slice(0, 8), natal = xmasList(), list = recs.concat(natal);
  var box1 = el("div", "rowbox"); box1.style.cssText = "top:225px;height:440px";
  var tr1 = el("div", "track"); box1.appendChild(tr1);
  var first = el("div", "label", recs.length ? "RECOMENDADOS PARA VOCÊ" : natal.length ? "FILMES DE NATAL" : "PARA ASSISTIR");
  first.style.cssText = "left:0;top:12px"; tr1.appendChild(first);
  var row1 = [];
  if (!list.length) { var k = keyCard(0, 58); tr1.appendChild(k); row1.push(k); }
  list.forEach(function (p, i) {
    var x = i * 297, e = poster(p, x);
    tr1.appendChild(e); row1.push(e);
    if (recs.length && natal.length && i === recs.length) {
      var gl = el("div", "label", "FILMES DE NATAL"); gl.style.cssText = "left:" + x + "px;top:12px"; tr1.appendChild(gl);
    }
  });
  content.appendChild(box1);
  var cap = el("div", "caption"); cap.id = "caption"; content.appendChild(cap);

  var al = el("div", "label", "MEUS APLICATIVOS"); al.style.cssText = "left:345px;top:665px;z-index:3"; content.appendChild(al);
  var box2 = el("div", "rowbox"); box2.style.cssText = "top:676px;height:250px";
  var tr2 = el("div", "track"); box2.appendChild(tr2);
  var row2 = [];
  myApps().forEach(function (a, i) { var e = appTile(a, i * 171); tr2.appendChild(e); row2.push(e); });
  content.appendChild(box2);
  rows = [row1, row2].filter(function (r) { return r.length; });
  rowIndex = rows.map(function () { return 0; });
}

function renderGrid(content, title, cells, cellW, cellH, cols) {
  var lb = el("div", "label", title); lb.style.cssText = "left:345px;top:237px"; content.appendChild(lb);
  var box = el("div", "rowbox"); box.style.cssText = "top:262px;bottom:0";
  var tr = el("div", "track"); tr.style.left = "20px"; box.appendChild(tr);
  grid = [];
  cells.forEach(function (e, i) {
    var col = i % cols, row = Math.floor(i / cols);
    e.style.left = (col * cellW) + "px"; e.style.top = (30 + row * cellH) + "px";
    e.dataset.x = col; e.dataset.y = row;
    tr.appendChild(e); grid.push(e);
  });
  content.appendChild(box);
}

function card(label, sub, action, icon) {
  var e = el("div", "card");
  e.dataset.action = action;
  if (icon) { var im = el("img"); im.src = icon; e.appendChild(im); }
  e.appendChild(document.createTextNode(label));
  if (sub) e.appendChild(el("small", null, sub));
  return e;
}

function has(pkg) { return items.some(function (it) { return it.pkg === pkg; }); }

function render(sec) {
  section = sec;
  var menu = document.querySelectorAll(".m");
  for (var i = 0; i < menu.length; i++) menu[i].classList.toggle("current", menu[i].dataset.sec === sec);
  var content = $("#content");
  content.innerHTML = "";
  rows = []; grid = [];
  if (sec === "home") renderHome(content);
  else if (sec === "movies") {
    var cells = recList().concat(xmasList()).map(function (p) { var e = poster(p, 0); e.style.top = "0"; return e; });
    if (!cells.length) cells = [keyCard(0, 0)];
    renderGrid(content, "FILMES", cells, 297, 380, 5);
  } else if (sec === "music") {
    var m = [];
    if (has("com.spotify.tv.android")) {
      m.push(card("Spotify", "Suas músicas e playlists", "app:com.spotify.tv.android", "https://tv.local/appicon/com.spotify.tv.android"));
      m.push(card("Músicas de Natal", "Procurar no Spotify", "uri:com.spotify.tv.android|spotify:search:natal", "https://tv.local/appicon/com.spotify.tv.android"));
    }
    if (has("org.smarttube.stable")) m.push(card("Clipes de Natal", "Procurar no SmartTube", "uri:org.smarttube.stable|https://www.youtube.com/results?search_query=musicas+de+natal", "https://tv.local/appicon/org.smarttube.stable"));
    if (has("com.ilv.vradio")) m.push(card("Rádio", "Rádios ao vivo", "app:com.ilv.vradio", "https://tv.local/appicon/com.ilv.vradio"));
    renderGrid(content, "MÚSICAS", m, 440, 270, 3);
  } else if (sec === "settings") {
    var s = [card("Ajustes do Free My TV", "Tela inicial, chave do TMDB, voltar ao Original", "id:set-home", "../symbols/sparkles.png"),
      card("Ajustes da TV", "Imagem, som, apps e sistema", "id:set-tv", "../symbols/tv_settings.png"),
      card("Wi-Fi", "Redes e internet", "uri:|wifi", "../symbols/wifi.png")];
    items.filter(function (it) { return it.kind === "live" || it.kind === "input"; }).forEach(function (it) {
      s.push(card(it.label, it.kind === "live" ? "Canais da antena" : it.connected === false ? "Sem sinal" : "Entrada", "id:" + it.id, "../symbols/" + (it.kind === "live" ? "live_tv" : "hdmi") + ".png"));
    });
    otherApps().forEach(function (a) { s.push(card(a.label, "Outros apps", "id:" + a.id, "https://tv.local/appicon/" + encodeURIComponent(a.pkg))); });
    renderGrid(content, "CONFIGURAÇÕES", s, 440, 270, 3);
  }
}

function rerender() {
  var z = zone, id = focused && (focused.dataset.id || focused.dataset.action);
  render(section);
  if (z === "content") {
    var all = rows.length ? rows.reduce(function (a, r) { return a.concat(r); }, []) : grid;
    var again = all.filter(function (e) { return (e.dataset.id || e.dataset.action) === id; })[0];
    if (again) { zone = "content"; locate(again); setFocus(again); return; }
    focusSide(sideIndex);
  }
}

// MARK: - Focus and the remote

var zone = "side", sideIndex = 0, focused = null, rowAt = 0, rowIndex = [];
function sideButtons() { return Array.prototype.slice.call(document.querySelectorAll(".m")); }

function setFocus(e) {
  if (focused) focused.classList.remove("focused");
  focused = e;
  if (!e) return;
  e.classList.add("focused");
  var cap = $("#caption");
  if (cap) cap.textContent = zone === "content" && rows.length && rowAt === 0 && e.classList.contains("p") ? e.dataset.caption : "";
  if (zone === "content") scrollTo(e);
}

/** Keeps the focused item in view: rows scroll sideways, grids up and down. */
function scrollTo(e) {
  var tr = e.parentNode, box = tr.parentNode;   // the row's own visible area, right of the menu
  if (rows.length) {
    var view = box.clientWidth - 80, x = e.offsetLeft, shift = Math.max(0, x + e.offsetWidth - view);
    tr.style.transform = "translateX(" + (-shift) + "px)";
  } else {
    var y = e.offsetTop, vh = box.clientHeight - 60, sy = Math.max(0, y + e.offsetHeight - vh);
    tr.style.transform = "translateY(" + (-sy) + "px)";
  }
}

function focusSide(i) {
  var b = sideButtons();
  zone = "side";
  sideIndex = Math.max(0, Math.min(b.length - 1, i));
  setFocus(b[sideIndex]);
  var sec = b[sideIndex].dataset.sec;
  if (sec !== "search" && sec !== section) render(sec);
}

function focusContent() {
  if (rows.length) { zone = "content"; rowAt = 0; setFocus(rows[0][rowIndex[0] || 0]); }
  else if (grid.length) { zone = "content"; setFocus(grid[0]); }
}

/** Which row and index the element is in (after a redraw). */
function locate(e) {
  for (var r = 0; r < rows.length; r++) { var i = rows[r].indexOf(e); if (i >= 0) { rowAt = r; rowIndex[r] = i; } }
}

function move(dx, dy) {
  if (zone === "side") {
    if (dy) focusSide(sideIndex + dy);
    else if (dx > 0) focusContent();
    return;
  }
  if (rows.length) {
    if (dx) {
      var i = rowIndex[rowAt] + dx;
      if (i < 0) { focusSide(sideIndex); return; }
      if (i >= rows[rowAt].length) return;
      rowIndex[rowAt] = i; setFocus(rows[rowAt][i]);
    } else {
      var r = rowAt + dy;
      if (r < 0 || r >= rows.length) return;
      // Into the other row: the item nearest on screen (each row keeps its own scroll).
      var from = focused.getBoundingClientRect(), best = 0, bd = 1e9;
      rows[r].forEach(function (e, n) { var b = e.getBoundingClientRect(), d = Math.abs((b.left + b.width / 2) - (from.left + from.width / 2)); if (d < bd) { bd = d; best = n; } });
      rowAt = r; rowIndex[r] = best; setFocus(rows[r][best]);
    }
    return;
  }
  var x = +focused.dataset.x + dx, y = +focused.dataset.y + dy;
  if (x < 0) { focusSide(sideIndex); return; }
  var next = grid.filter(function (e) { return +e.dataset.x === x && +e.dataset.y === y; })[0];
  if (!next && dy > 0) next = grid.filter(function (e) { return +e.dataset.y === y; }).pop();   // a shorter last row
  if (next) setFocus(next);
}

function activate() {
  if (zone === "side") {
    if (sideButtons()[sideIndex].dataset.sec === "search") bridge.openUri("", "search");
    else focusContent();
    return;
  }
  var e = focused, a = e.dataset.action;
  if (!a) { bridge.open(e.dataset.id); return; }
  if (a === "settings") bridge.open("set-home");
  else if (a.indexOf("id:") === 0) bridge.open(a.slice(3));
  else if (a.indexOf("app:") === 0) bridge.open("app-" + a.slice(4));
  else if (a.indexOf("uri:") === 0) { var p = a.slice(4).split("|"); bridge.openUri(p[0], p[1]); }
}

document.addEventListener("keydown", function (e) {
  var d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (d) move(d[0], d[1]);
  else if (e.key === "Enter") { if (!e.repeat) activate(); }
  else return;
  e.preventDefault();
});
document.addEventListener("focusin", function (e) { if (e.target && e.target.blur) e.target.blur(); });

window.onBack = function () {
  if (zone === "content") focusSide(sideIndex);
  else if (section !== "home") focusSide(0);
};
window.reset = function () { focusSide(0); render("home"); setFocus(sideButtons()[0]); };
window.onResume = function () {
  snowOn = true;
  loadItems(); loadPicks(); onWeather();
  if (hasKey && !xmas.length) bridge.christmas();
  bridge.stremio && bridge.stremio();
  rerender();
};

// MARK: - A computer's browser (no TV): sample data

function mockBridge() {
  var apps = [["com.world.youcinetv", "YouCine"], ["org.smarttube.stable", "SmartTube"], ["com.stremio.one", "Stremio"], ["com.globo.globotv", "Globoplay"],
    ["com.disney.disneyplus", "Disney+"], ["com.spotify.tv.android", "Spotify"], ["com.ilv.vradio", "VRadio"]];
  var t = ["Esqueceram de Mim", "O Grinch", "Um Duende em Nova York", "O Expresso Polar", "Klaus", "Simplesmente Amor", "Milagre na Rua 34", "O Estranho Mundo de Jack"];
  return {
    items: function () {
      var out = apps.map(function (a) { return { id: "app-" + a[0], kind: "app", label: a[1], pkg: a[0], cat: "movies", system: false }; });
      out.push({ id: "in-0", kind: "live", label: "TV ao Vivo", symbol: "tv", cat: "live", connected: true });
      out.push({ id: "in-1", kind: "input", label: "HDMI 1", symbol: "hdmi", cat: "live", connected: false });
      return JSON.stringify(out);
    },
    hasKey: function () { return false; },
    stremio: function () { setTimeout(function () { onStremio(JSON.stringify({ top: t.slice(0, 4).map(function (x, i) { return { id: "st-" + i, title: x, poster: "", app: "Stremio" }; }),
      xmas: t.slice(4).map(function (x, i) { return { id: "sx-" + i, title: x, poster: "", year: "2019" }; }) })); }, 50); },
    picks: function () { return JSON.stringify(t.slice(0, 4).map(function (x, i) { return { id: "pick-" + i, title: x, poster: "", app: "Disney+" }; })); },
    christmas: function () { setTimeout(function () { onChristmas(JSON.stringify(t.slice(4).map(function (x, i) { return { id: "xmas-" + i, title: x, poster: "", year: "2019" }; }))); }, 50); },
    weather: function () { return JSON.stringify({ main: { ok: true, city: "Murici", temp: "26°", icon: "partly_cloudy_night" }, second: { ok: true, city: "Maceió", temp: "27°" } }); },
    open: function (id) { toast("abrir " + id); }, openUri: function (p, u) { toast("abrir " + u); }, refresh: function () {}
  };
}
var toastTimer;
function toast(s) { var t = $("#toast"); t.textContent = s; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove("on"); }, 2000); }

// MARK: - Start

var wxOk = false;
(function () {   // the reference's pictures, when they're on the TV: the snow-capped hat and the weather icon
  var wx = new Image();
  wx.onload = function () {
    wxOk = true; document.body.classList.add("refwx"); $("#wxicon").src = wx.src;
    $("#wx").insertBefore($("#wxtemp"), $("#wxicon").nextSibling);   // the current temperature, large, beside the icon
    onWeather();
  };
  wx.src = "https://tv.local/file/natal-weather.png";
})();
var bg = $("#bg");
bg.onload = function () { document.body.classList.add("withbg"); };
bg.onerror = function () { paintScene(); paintWreath(); lights(); };   // no picture on the TV: the painted night
bg.src = !window.TV && location.hash.indexOf("#bg=") === 0 ? decodeURIComponent(location.hash.slice(4)) : "https://tv.local/bg";
startSnow();
tick();
loadItems();
loadPicks();
onWeather();
render("home");
focusSide(0);
if (hasKey) bridge.christmas();
if (bridge.stremio) bridge.stremio();
setInterval(function () { bridge.refresh(); onWeather(); }, 10 * 60000);
