"use strict";
/* The weather: animated icons drawn in SVG, and the panel with the whole week that opens from the widget. */

// MARK: - Animated icons (the names are Symbols.weather's)

var Wx = (function () {
  var R = '" stroke-linecap="round"';
  function sun(cx, cy, s) {
    var rays = "";
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4, c = Math.cos(a), n = Math.sin(a);
      rays += '<line x1="' + (cx + c * 17 * s).toFixed(1) + '" y1="' + (cy + n * 17 * s).toFixed(1) + '" x2="' + (cx + c * 24 * s).toFixed(1) +
        '" y2="' + (cy + n * 24 * s).toFixed(1) + '"/>';
    }
    var o = "transform-origin:" + cx + "px " + cy + "px";
    return '<g class="w-rays" style="' + o + '" stroke="#ffd36a" stroke-width="' + (3.4 * s).toFixed(1) + R + ">" + rays + "</g>" +
      '<circle class="w-core" style="' + o + '" cx="' + cx + '" cy="' + cy + '" r="' + (11.5 * s).toFixed(1) + '" fill="#ffd25e"/>';
  }
  function moon(cx, cy, s) {
    var o = "transform-origin:" + cx + "px " + cy + "px";
    return '<g class="w-moon" style="' + o + '"><path fill="#e8efff" transform="translate(' + (cx - 32 * s) + "," + (cy - 32 * s) + ") scale(" + s + ')" ' +
      'd="M38 13a19 19 0 1 0 13 31 16 16 0 0 1-13-31z"/></g>';
  }
  function cloud(dy, fill, cls) {
    // The offset sits on an outer group: the drift animates the inner one's transform.
    return '<g transform="translate(0,' + dy + ')"><g class="' + (cls || "w-cloud") + '" fill="' + fill + '">' +
      '<circle cx="24" cy="38" r="9"/><circle cx="34" cy="31" r="12.5"/><circle cx="45" cy="38" r="8.5"/>' +
      '<rect x="15" y="37" width="38.5" height="13" rx="6.5"/></g></g>';
  }
  function drops(color, at) {
    var s = "";
    (at || [[23, 0], [33, .35], [43, .7]]).forEach(function (d) {
      s += '<line class="w-drop" style="animation-delay:' + d[1] + 's" x1="' + d[0] + '" y1="49" x2="' + (d[0] - 2) + '" y2="55" stroke="' + color +
        '" stroke-width="3' + R + "/>";
    });
    return s;
  }
  function flakes() {
    var s = "";
    [[24, 0], [34, .9], [44, 1.7]].forEach(function (d) {
      s += '<circle class="w-flake" style="animation-delay:' + d[1] + 's" cx="' + d[0] + '" cy="51" r="2.6" fill="#f2f8ff"/>';
    });
    return s;
  }
  function stars() {
    return '<circle class="w-star" cx="50" cy="14" r="1.8" fill="#fff"/><circle class="w-star" style="animation-delay:1.1s" cx="56" cy="26" r="1.3" fill="#fff"/>';
  }
  var DRAW = {
    sunny: function () { return sun(32, 32, 1); },
    clear_night: function () { return moon(30, 33, 1) + stars(); },
    partly_cloudy_day: function () { return sun(24, 24, .78) + cloud(4, "#f3f8ff"); },
    partly_cloudy_night: function () { return moon(24, 25, .72) + '<circle class="w-star" cx="52" cy="12" r="1.6" fill="#fff"/>' + cloud(4, "#e9f0f8"); },
    cloud: function () { return cloud(-4, "#aebdcc", "w-cloud2") + cloud(4, "#f1f6fc"); },
    foggy: function () {
      return cloud(-8, "#dfe8f1") + '<g stroke="#e9f1f8" stroke-width="3.4' + R + '>' +
        '<line class="w-fog" x1="14" y1="48" x2="50" y2="48"/><line class="w-fog f2" x1="20" y1="55" x2="54" y2="55"/></g>';
    },
    rainy: function () { return cloud(-6, "#e6eef7") + drops("#86ccff"); },
    snowflake: function () { return cloud(-6, "#eef4fb") + flakes(); },
    thunderstorm: function () {
      return cloud(-6, "#c9d4e0") + '<polygon class="w-bolt" points="35,40 26,52 32,52 28,62 41,47 35,47 39,40" fill="#ffe066"/>' + drops("#86ccff", [[22, 0], [46, .5]]);
    }
  };
  function svg(name) {
    return '<svg class="wsvg" viewBox="0 0 64 64">' + (DRAW[name] || DRAW.cloud)() + "</svg>";
  }
  /** Draws the icon into el, popping it in when the weather changed. */
  function put(el, name) {
    if (el.dataset.icon === name) return;
    var first = !el.dataset.icon;
    el.dataset.icon = name;
    el.innerHTML = svg(name);
    if (!first) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }
  }
  return { svg: svg, put: put };
})();

// MARK: - The week panel

var Clima = (function () {
  var open = false, cities = [], city = 0, sel = 0, data = null;
  var WEEK = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  var MON = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  function $(s) { return document.querySelector(s); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var DROP = '<svg class="drop" viewBox="0 0 12 16"><path d="M6 0C6 0 0 7 0 10.5A6 6 0 0 0 12 10.5C12 7 6 0 6 0Z"/></svg>';
  function num(s) { var n = parseInt(s, 10); return isNaN(n) ? null : n; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function dateOf(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dayName(s, i) {
    var d = dateOf(s), t = new Date(); t.setHours(0, 0, 0, 0);
    var diff = Math.round((d - t) / 864e5);
    return diff === 0 ? "Hoje" : diff === 1 ? "Amanhã" : WEEK[d.getDay()];
  }
  function dateLabel(s) { var d = dateOf(s); return d.getDate() + " " + MON[d.getMonth()]; }
  function uvLabel(u) { u = +u; return u <= 2 ? "Baixo" : u <= 5 ? "Moderado" : u <= 7 ? "Alto" : u <= 10 ? "Muito alto" : "Extremo"; }

  /** Cool blue at 16°, mint, warm yellow, orange, red at 36°. */
  var STOPS = [[16, [120, 196, 255]], [21, [130, 236, 205]], [26, [255, 214, 110]], [31, [255, 158, 90]], [36, [255, 100, 92]]];
  function tempColor(t) {
    if (t <= STOPS[0][0]) return "rgb(" + STOPS[0][1] + ")";
    for (var i = 1; i < STOPS.length; i++) {
      if (t <= STOPS[i][0]) {
        var a = STOPS[i - 1], b = STOPS[i], k = (t - a[0]) / (b[0] - a[0]);
        return "rgb(" + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * k); }) + ")";
      }
    }
    return "rgb(" + STOPS[STOPS.length - 1][1] + ")";
  }

  function stagger(el, i) { el.classList.add("st"); el.style.animationDelay = (90 + i * 45) + "ms"; return el; }

  function render(dir) {
    var w = cities[city];
    if (!w) return;
    var card = $("#wxcard");
    // The city line, with a dot per city when there are two.
    var dots = cities.length > 1 ? '<span class="dots">' + cities.map(function (c, i) { return "<i" + (i === city ? ' class="on"' : "") + "></i>"; }).join("") + "</span>" : "";
    $("#wxcityname").innerHTML = esc(w.city) + "/AL" + dots;

    var now = $("#wxnow");
    now.innerHTML = "";
    var n = 0;
    var big = h("div", "bigrow");
    var bi = h("div", "wi big"); Wx.put(bi, w.icon); big.appendChild(bi);
    big.appendChild(h("div", "bigtemp", esc(w.temp)));
    now.appendChild(stagger(big, n++));
    now.appendChild(stagger(h("div", "bigcond", esc(w.cond)), n++));
    now.appendChild(stagger(h("div", "hilo", "Máx <b>" + esc(w.max) + "</b>&nbsp;&nbsp;·&nbsp;&nbsp;Mín <b>" + esc(w.min) + "</b>"), n++));
    var today = (w.week || [])[0] || {};
    var chips = [
      ["Sensação", w.feels && w.feels !== "—" ? w.feels : ""],
      ["Umidade", w.humidity ? w.humidity + "%" : ""],
      ["Vento", w.wind ? w.wind + " km/h" : ""],
      ["Chuva hoje", today.pop !== "" && today.pop != null ? today.pop + "%" : ""],
      ["Índice UV", today.uv ? today.uv + " · " + uvLabel(today.uv) : ""],
      ["Sol", w.sunrise ? "↑ " + w.sunrise + "&nbsp;&nbsp;↓ " + w.sunset : ""]
    ].filter(function (c) { return c[1]; });
    var grid = h("div", "chips");
    chips.forEach(function (c) { grid.appendChild(h("div", "chip", "<span>" + c[0] + "</span><b>" + c[1] + "</b>")); });
    now.appendChild(stagger(grid, n++));
    var path = sunPath(w);
    if (path) now.appendChild(stagger(path, n++));

    // The next 24 hours, every 2 hours.
    var hours = $("#wxhours");
    hours.innerHTML = "";
    (w.next || []).filter(function (x, i) { return i % 2 === 0; }).slice(0, 12).forEach(function (x, i) {
      var c = h("div", "hr");
      c.appendChild(h("div", "ht", esc(x.t)));
      var ic = h("div", "wi"); Wx.put(ic, x.icon); c.appendChild(ic);
      c.appendChild(h("div", "hv", esc(x.temp)));
      c.appendChild(h("div", "hp", x.pop && +x.pop >= 10 ? DROP + x.pop + "%" : "&nbsp;"));
      hours.appendChild(stagger(c, i));
    });

    // The week: a bar per day across the week's lowest and highest.
    var week = (w.week || []), lo = 99, hi = -99;
    week.forEach(function (d) { var a = num(d.min), b = num(d.max); if (a !== null) lo = Math.min(lo, a); if (b !== null) hi = Math.max(hi, b); });
    if (hi <= lo) hi = lo + 1;
    var list = $("#wxweek");
    list.innerHTML = '<div id="wxsel"></div>';
    week.forEach(function (d, i) {
      var r = h("div", "day");
      r.appendChild(h("div", "dn", esc(dayName(d.date, i)) + "<small>" + dateLabel(d.date) + "</small>"));
      var ic = h("div", "wi"); Wx.put(ic, d.icon); r.appendChild(ic);
      r.appendChild(h("div", "dc", esc(d.cond)));
      r.appendChild(h("div", "dp", d.pop !== "" && +d.pop >= 10 ? DROP + d.pop + "%" : ""));
      r.appendChild(h("div", "dmin", esc(d.min)));
      var a = num(d.min), b = num(d.max), bar = h("div", "bar");
      if (a !== null && b !== null) {
        var f = h("i");
        f.style.left = ((a - lo) / (hi - lo) * 100) + "%";
        f.style.width = Math.max(6, (b - a) / (hi - lo) * 100) + "%";
        f.style.background = "linear-gradient(90deg," + tempColor(a) + "," + tempColor(b) + ")";
        f.style.animationDelay = (260 + i * 55) + "ms";
        bar.appendChild(f);
        var t = num(w.temp);
        if (i === 0 && t !== null) {
          var dot = h("b");
          dot.style.left = (Math.max(0, Math.min(1, (t - lo) / (hi - lo))) * 100) + "%";
          bar.appendChild(dot);
        }
      }
      r.appendChild(bar);
      r.appendChild(h("div", "dmax", esc(d.max)));
      list.appendChild(stagger(r, i + 2));
    });
    sel = Math.max(0, Math.min(sel, week.length - 1));
    paintDay(true);
    if (dir) { card.classList.remove("cl", "cr"); void card.offsetWidth; card.classList.add(dir > 0 ? "cr" : "cl"); }
  }

  /** The highlight glides to the chosen day, and the card under the list tells everything about it. */
  function paintDay(still) {
    var w = cities[city], rows = document.querySelectorAll("#wxweek .day"), d = (w.week || [])[sel];
    if (!rows.length || !d) return;
    Array.prototype.forEach.call(rows, function (r, i) { r.classList.toggle("on", i === sel); });
    var hl = $("#wxsel");
    if (still) { hl.style.transition = "none"; }
    hl.style.transform = "translateY(" + rows[sel].offsetTop + "px)";
    if (still) { void hl.offsetWidth; hl.style.transition = ""; }
    var parts = [];
    if (d.pop !== "") parts.push(["Chance de chuva", d.pop + "%"]);
    if (d.rain !== "") parts.push(["Chuva", d.rain.replace(".", ",") + " mm"]);
    if (d.wind !== "") parts.push(["Vento até", d.wind + " km/h"]);
    if (d.uv !== "") parts.push(["UV", d.uv + " · " + uvLabel(d.uv)]);
    if (d.sunrise) parts.push(["Sol", "↑ " + d.sunrise + "&nbsp;&nbsp;↓ " + d.sunset]);
    var det = $("#wxdetail");
    det.innerHTML = '<div class="dh"><span>' + esc(dayName(d.date, sel)) + ", " + dateLabel(d.date) + "</span>" + esc(d.cond) +
      " · " + esc(d.min) + " a " + esc(d.max) + "</div>" +
      '<div class="dd">' + parts.map(function (p) { return "<div><span>" + p[0] + "</span><b>" + p[1] + "</b></div>"; }).join("") + "</div>";
    det.classList.remove("in"); void det.offsetWidth; det.classList.add("in");
  }

  /** Where the sun is now, on its arc from sunrise to sunset. */
  function sunPath(w) {
    var rise = minutes(w.sunrise), set = minutes(w.sunset);
    if (rise === null || set === null || set <= rise) return null;
    var d = new Date(), f = (d.getHours() * 60 + d.getMinutes() - rise) / (set - rise);
    var box = h("div", "sunpath"), up = f >= 0 && f <= 1;
    var x = 280 - 250 * Math.cos(Math.PI * Math.max(0, Math.min(1, f))), y = 84 - 64 * Math.sin(Math.PI * Math.max(0, Math.min(1, f)));
    box.innerHTML = '<svg viewBox="0 0 560 104">' +
      '<line x1="0" y1="84" x2="560" y2="84" class="hz"/>' +
      '<path d="M30 84A250 64 0 0 1 530 84" class="arc"/>' +
      (up ? '<path d="M30 84A250 64 0 0 1 ' + x.toFixed(1) + " " + y.toFixed(1) + '" class="done"/>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="10" class="sundot"/>' : "") +
      '<text x="30" y="102" text-anchor="middle">' + esc(w.sunrise) + "</text>" +
      '<text x="530" y="102" text-anchor="middle">' + esc(w.sunset) + "</text>" +
      (up ? "" : '<text x="280" y="62" text-anchor="middle" class="nt">' + (f > 1 ? "O sol nasce às " + esc(((w.week || [])[1] || w).sunrise || w.sunrise) : "O sol nasce às " + esc(w.sunrise)) + "</text>") +
      "</svg>";
    return box;
  }

  function load(w) {
    data = w;
    cities = [w.main, w.second].filter(function (c) { return c && c.ok; });
    if (city >= cities.length) city = 0;
  }

  return {
    isOpen: function () { return open; },
    /** Opens from the widget: the panel grows out of it. */
    open: function (w, from) {
      load(w);
      if (!cities.length) return;
      sel = 0;
      var p = $("#wxp"), card = $("#wxcard"), r = from.getBoundingClientRect();
      card.style.transformOrigin = (r.left + r.width / 2 - 120) + "px " + (r.top + r.height / 2 - 96) + "px";
      render(0);
      open = true;
      card.classList.remove("cl", "cr", "in"); void card.offsetWidth;
      document.body.classList.add("wxopen");
      card.classList.add("in");
    },
    close: function () {
      if (!open) return;
      open = false;
      document.body.classList.remove("wxopen");
    },
    update: function (w) { if (open) { load(w); render(0); } },
    /** The remote while the panel is open: ▲▼ the days, ◀▶ the city. */
    key: function (k) {
      var w = cities[city];
      if (k === "ArrowUp" || k === "ArrowDown") {
        var n = sel + (k === "ArrowUp" ? -1 : 1);
        if (w && n >= 0 && n < w.week.length) { sel = n; paintDay(false); }
        else { var c = $("#wxcard"); c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
      } else if ((k === "ArrowLeft" || k === "ArrowRight") && cities.length > 1) {
        var dir = k === "ArrowRight" ? 1 : -1;
        city = (city + dir + cities.length) % cities.length;
        render(dir);
      }
    }
  };
})();
