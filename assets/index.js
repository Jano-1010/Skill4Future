(function () {
  "use strict";

  var ACCENT = "#4FA3E0";
  var ICONS = {
    geld: ["M19 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v3", "M3 6v12a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-3", "M18 12a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1z"],
    persoenlichkeit: ["M12 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z", "M5 21a7 7 0 0 1 14 0"],
    alltag: ["M3 10.5 12 3l9 7.5", "M5 9v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9", "M10 21v-6h4v6"],
    beruf: ["M4 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z", "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2", "M2 13h20"]
  };
  var POS = [["50%", "14%"], ["86%", "50%"], ["50%", "86%"], ["14%", "50%"]];
  var ANGLES = [-90, 0, 90, 180];

  var nodes = window.S4F_NODES || [];
  var byParent = {};
  nodes.forEach(function (n) {
    var k = n.parent || "__root__";
    (byParent[k] = byParent[k] || []).push(n);
  });
  function kids(id) {
    return (byParent[id] || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }

  var areas = kids("hub").map(function (a, i) {
    // Kinder sind entweder Themen (mit Seite) oder Untergruppen mit eigenen Themen
    var groups = kids(a.id).filter(function (k) { return !k.page; }).map(function (g) {
      return { id: g.id, label: g.label, lead: g.description, topics: kids(g.id) };
    });
    var direct = kids(a.id).filter(function (k) { return k.page; });
    if (direct.length) { groups.unshift({ id: a.id, label: "", lead: "", topics: direct }); }
    return { id: a.id, name: a.short || a.label, label: a.label, lead: a.description, groups: groups };
  });
  if (!areas.length) { return; }

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sel = 0;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function iconSvg(id) {
    var d = (ICONS[id] || []).map(function (p) { return '<path d="' + p + '"></path>'; }).join("");
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  }

  // Dekoratives Hintergrundnetz, mit festem Startwert, damit es immer gleich aussieht
  function buildNet(active) {
    var seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function P(r, deg) { var a = deg * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; }
    function f(v) { return +v.toFixed(2); }
    var lines = [], dots = [];
    var cs = getComputedStyle(document.documentElement);
    function v(n) { return cs.getPropertyValue(n).trim(); }
    var C1 = v("--s4f-blau-300"), C2 = v("--s4f-blau-200"), C3 = v("--s4f-linie"), SURF = v("--s4f-flaeche");
    ANGLES.slice(0, areas.length).forEach(function (A, i) {
      var on = i === active, lc = on ? C1 : C2, p = P(36, A), kidsPts = [];
      for (var k = 0; k < 6; k++) {
        var a = A - 50 + k * 20 + (rnd() - 0.5) * 8, r = 58 + rnd() * 10, q = P(r, a);
        kidsPts.push(q);
        lines.push([p[0], p[1], q[0], q[1], lc, on ? 0.35 : 0.25]);
        dots.push([q[0], q[1], 1.7, SURF, on ? ACCENT : C1]);
        for (var g = 0; g < 2; g++) {
          var gp = P(r + 13 + rnd() * 8, a + (g ? 7 : -7) + (rnd() - 0.5) * 4);
          lines.push([q[0], q[1], gp[0], gp[1], C3, 0.2]);
          dots.push([gp[0], gp[1], 1, C3, C2]);
        }
      }
      for (var j = 0; j < kidsPts.length - 1; j++) {
        lines.push([kidsPts[j][0], kidsPts[j][1], kidsPts[j + 1][0], kidsPts[j + 1][1], C3, 0.2]);
      }
    });
    return lines.map(function (l) {
      return '<line x1="' + f(l[0]) + '" y1="' + f(l[1]) + '" x2="' + f(l[2]) + '" y2="' + f(l[3]) + '" stroke="' + l[4] + '" stroke-width="' + l[5] + '" stroke-linecap="round"></line>';
    }).join("") + dots.map(function (d) {
      return '<circle cx="' + f(d[0]) + '" cy="' + f(d[1]) + '" r="' + d[2] + '" fill="' + d[3] + '" stroke="' + d[4] + '" stroke-width=".3"></circle>';
    }).join("");
  }

  var cross = document.getElementById("cross");
  var netEl = document.getElementById("net");
  var tabsEl = document.getElementById("tabs");
  var topicsEl = document.getElementById("topics");

  // Kreuz-Karten einmal anlegen
  areas.forEach(function (a, i) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "area";
    b.style.left = POS[i][0];
    b.style.top = POS[i][1];
    b.setAttribute("data-i", i);
    b.setAttribute("aria-label", a.label);
    b.innerHTML = '<span class="ico">' + iconSvg(a.id) + '</span><span class="nm">' + esc(a.name) + "</span>";
    b.addEventListener("click", function () { select(i, true); });
    cross.appendChild(b);
  });

  // Tabs
  tabsEl.innerHTML = areas.map(function (a, i) {
    return '<button type="button" class="tab" data-i="' + i + '">' + esc(a.name) + "</button>";
  }).join("");
  Array.prototype.forEach.call(tabsEl.querySelectorAll(".tab"), function (t) {
    t.addEventListener("click", function () { select(+t.getAttribute("data-i"), false); });
  });

  // Alle Themen
  document.getElementById("allGrid").innerHTML = areas.map(function (a) {
    return a.groups.map(function (g) {
      return '<div class="all__col"><strong>' + esc(g.label || a.label) + "</strong>" +
        g.topics.map(function (t) { return '<a href="' + esc(t.page) + '">' + esc(t.short || t.label) + "</a>"; }).join("") + "</div>";
    }).join("");
  }).join("");

  function render() {
    var a = areas[sel];
    netEl.innerHTML = buildNet(sel);
    Array.prototype.forEach.call(cross.querySelectorAll(".area"), function (b) {
      var on = +b.getAttribute("data-i") === sel;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    Array.prototype.forEach.call(tabsEl.querySelectorAll(".tab"), function (t) {
      var on = +t.getAttribute("data-i") === sel;
      t.classList.toggle("is-on", on);
      t.setAttribute("aria-pressed", on ? "true" : "false");
    });
    document.getElementById("kicker").textContent = "Bereich " + (sel + 1) + " von " + areas.length;
    document.getElementById("areaName").textContent = a.label;
    document.getElementById("areaLead").textContent = a.lead;
    topicsEl.innerHTML = a.groups.map(function (g) {
      return '<div class="group" id="gruppe-' + esc(g.id) + '">' +
        (g.label ? "<h3>" + esc(g.label) + "</h3><p>" + esc(g.lead) + "</p>" : "") +
        '<div class="topics">' + g.topics.map(function (t) {
          return '<a class="topic" href="' + esc(t.page) + '"><div class="bar"></div><strong>' + esc(t.label) +
            '</strong><span class="d">' + esc(t.description) + '</span><span class="go">Öffnen →</span></a>';
        }).join("") + "</div></div>";
    }).join("");
  }

  function scrollToAreas(id) {
    var el = document.getElementById(id || "bereiche");
    if (el) { el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }
  }

  function select(i, scroll) {
    sel = i;
    render();
    try { history.replaceState(null, "", "#" + areas[i].id); } catch (e) { /* ignorieren */ }
    if (scroll) { scrollToAreas(); }
  }

  function fromHash() {
    var h = (location.hash || "").slice(1);
    for (var i = 0; i < areas.length; i++) {
      if (areas[i].id === h) { sel = i; render(); scrollToAreas(); return true; }
      for (var k = 0; k < areas[i].groups.length; k++) {
        if (areas[i].groups[k].id === h) { sel = i; render(); scrollToAreas("gruppe-" + h); return true; }
      }
    }
    return false;
  }

  document.addEventListener("themechange", function () { netEl.innerHTML = buildNet(sel); });
  window.addEventListener("hashchange", fromHash);
  render();
  fromHash();
})();
