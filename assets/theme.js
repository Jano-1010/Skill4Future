/* Dunkelmodus: Es gilt die Systemeinstellung. Die Wahl am Schalter wird nicht gespeichert,
   sondern beim Klick auf interne Links in der Adresse weitergegeben (?farbe=dunkel). */
(function () {
  "use strict";
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  var m = /[?&]farbe=(dunkel|hell)/.exec(location.search);
  var chosen = m ? (m[1] === "dunkel" ? "dark" : "light") : null;
  function current() { return chosen || (mq && mq.matches ? "dark" : "light"); }
  function apply(t) {
    root.setAttribute("data-theme", t);
    var sw = document.getElementById("themeSw");
    if (sw) { sw.setAttribute("aria-checked", t === "dark" ? "true" : "false"); }
    document.dispatchEvent(new CustomEvent("themechange", { detail: t }));
  }

  // sofort setzen, damit die Seite nicht kurz hell aufblitzt
  root.setAttribute("data-theme", current());

  function init() {
    var wrap = document.querySelector(".menu-wrap");
    if (!wrap) { return; }
    var right = document.createElement("div");
    right.className = "head-r";
    wrap.parentNode.insertBefore(right, wrap);

    var b = document.createElement("button");
    b.type = "button";
    b.id = "themeSw";
    b.className = "theme-sw";
    b.setAttribute("role", "switch");
    b.setAttribute("aria-label", "Dunkelmodus");
    b.innerHTML =
      '<svg class="i-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"></path></svg>' +
      '<svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"></path></svg>' +
      '<span class="theme-sw__knob"></span>';
    b.addEventListener("click", function () {
      chosen = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(chosen);
    });
    right.appendChild(b);
    right.appendChild(wrap);
    b.setAttribute("aria-checked", root.getAttribute("data-theme") === "dark" ? "true" : "false");
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init); } else { init(); }

  // Gewählte Farbe an interne Links weitergeben
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!chosen || !a || a.host !== location.host || a.protocol !== location.protocol) { return; }
    if (a.getAttribute("href").charAt(0) === "#") { return; }
    var u = new URL(a.href);
    u.searchParams.set("farbe", chosen === "dark" ? "dunkel" : "hell");
    a.href = u.href;
  }, true);

  // Systemeinstellung folgen, solange nichts gewählt wurde
  if (mq && mq.addEventListener) {
    mq.addEventListener("change", function () { if (!chosen) { apply(current()); } });
  }
})();
