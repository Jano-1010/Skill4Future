(function () {
  "use strict";

  var id = document.body.getAttribute("data-id");
  var root = "../";

  // Checkliste: zählt nur mit, speichert nichts
  var boxes = Array.prototype.slice.call(document.querySelectorAll(".checklist input[type=checkbox]"));
  var progress = document.querySelector(".checks .progress");
  function update() {
    var done = boxes.filter(function (b) { return b.checked; }).length;
    if (progress) { progress.textContent = done + " von " + boxes.length + " erledigt"; }
  }
  boxes.forEach(function (b) { b.addEventListener("change", update); });
  if (boxes.length) { update(); }
  var printBtn = document.getElementById("printBtn");
  if (printBtn) { printBtn.addEventListener("click", function () { window.print(); }); }

  // Kurztest: sofortige Rückmeldung pro Frage
  Array.prototype.forEach.call(document.querySelectorAll(".quiz"), function (q) {
    var answers = Array.prototype.slice.call(q.querySelectorAll(".quiz__a"));
    var why = q.querySelector(".quiz__why");
    answers.forEach(function (a) {
      a.addEventListener("click", function () {
        if (q.classList.contains("done")) { return; }
        var ok = a.getAttribute("data-ok") === "1";
        q.classList.add("done");
        answers.forEach(function (x) {
          x.setAttribute("aria-disabled", "true");
          if (x.getAttribute("data-ok") === "1") { x.classList.add("is-right"); }
        });
        if (!ok) { a.classList.add("is-wrong"); }
        if (why) {
          var b = document.createElement("strong");
          b.textContent = ok ? "Richtig. " : "Nicht ganz. ";
          why.insertBefore(b, why.firstChild);
          why.hidden = false;
        }
      });
    });
  });

  // Lernpfad-Leiste: der Pfad steht nur in der Adresse (?pfad=...)
  var pm = /[?&]pfad=([a-z0-9-]+)/.exec(location.search);
  var pfad = pm && (window.S4F_PFADE || []).filter(function (x) { return x.id === pm[1]; })[0];
  var pos = pfad ? pfad.schritte.indexOf(id) : -1;
  var bar = document.getElementById("pfadLeiste");
  if (bar && pos !== -1) {
    var link = function (href, text, cls) {
      var a = document.createElement("a");
      a.href = href; a.textContent = text; a.className = cls;
      return a;
    };
    var step = function (n) { return pfad.schritte[n] + ".html?pfad=" + pfad.id; };
    var last = pos === pfad.schritte.length - 1;
    var build = function () {
      var w = document.createElement("div");
      w.className = "pfad-leiste__in";
      var info = document.createElement("span");
      info.appendChild(link(root + "pfade/" + pfad.id + ".html", pfad.titel, "pl-name"));
      info.appendChild(document.createTextNode(" · Schritt " + (pos + 1) + " von " + pfad.schritte.length));
      w.appendChild(info);
      var nav = document.createElement("span");
      nav.className = "pl-nav";
      if (pos > 0) { nav.appendChild(link(step(pos - 1), "Zurück", "pl-back")); }
      nav.appendChild(last ? link(root + "index.html#lernpfade", "Pfad abschliessen", "pl-next") : link(step(pos + 1), "Weiter", "pl-next"));
      w.appendChild(nav);
      return w;
    };
    bar.appendChild(build());
    bar.hidden = false;
    // Am Seitenende führt die Navigation im Pfad weiter statt im Bereich
    var pn = document.querySelector(".pn-wrap");
    if (pn) { pn.className = "pfad-leiste pfad-leiste--end"; pn.setAttribute("aria-label", "Lernpfad"); pn.textContent = ""; pn.appendChild(build()); }
  }

  // Inhaltsverzeichnis: aktuellen Abschnitt hervorheben
  var links = Array.prototype.slice.call(document.querySelectorAll(".toc a"));
  var map = {};
  links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
  if ("IntersectionObserver" in window && links.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          links.forEach(function (a) { a.classList.remove("on"); });
          var a = map[e.target.id];
          if (a) { a.classList.add("on"); }
        }
      });
    }, { rootMargin: "-90px 0px -65% 0px" });
    Object.keys(map).forEach(function (sid) {
      var el = document.getElementById(sid);
      if (el) { io.observe(el); }
    });
  }
})();
