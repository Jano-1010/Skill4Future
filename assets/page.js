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

  function knopf(text, cls, fn) {
    var k = document.createElement("button");
    k.type = "button"; k.className = cls; k.textContent = text;
    k.addEventListener("click", fn);
    return k;
  }

  // Schritte: «Weiter» schliesst den aktuellen und öffnet den nächsten
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
  function oeffnen(s) {
    s.open = true;
    var kopf = s.querySelector("summary");
    kopf.focus({ preventScroll: true });
    kopf.scrollIntoView({ block: "start" });
  }
  steps.forEach(function (s, i) {
    var n = steps[i + 1];
    if (!n || n.classList.contains("sources")) { return; }
    var p = document.createElement("div");
    p.className = "step__weiter";
    p.appendChild(knopf("Weiter: " + n.querySelector("h2").textContent.split(":")[0], "btn", function () {
      s.open = false;
      s.classList.add("is-done");
      oeffnen(n);
    }));
    p.hidden = !!s.querySelector(".quiz");  // im Kurztest erst nach der letzten Frage
    s.querySelector(".step__in").appendChild(p);
  });
  function ausAdresse() {
    var z = location.hash && document.getElementById(location.hash.slice(1));
    if (z && z.classList.contains("step")) { oeffnen(z); }
  }
  window.addEventListener("hashchange", ausAdresse);
  ausAdresse();
  // Beim Drucken ist alles offen
  var vorher = [];
  window.addEventListener("beforeprint", function () {
    vorher = steps.map(function (s) { return s.open; });
    steps.forEach(function (s) { s.open = true; });
  });
  window.addEventListener("afterprint", function () { steps.forEach(function (s, i) { s.open = vorher[i]; }); });

  // Kurztest: eine Frage nach der anderen, sofortige Rückmeldung
  var quizze = Array.prototype.slice.call(document.querySelectorAll(".quiz")), richtig = 0;
  quizze.forEach(function (q, nr) {
    var answers = Array.prototype.slice.call(q.querySelectorAll(".quiz__a"));
    var why = q.querySelector(".quiz__why"), next = quizze[nr + 1];
    if (nr > 0) { q.classList.add("is-later"); }
    q.setAttribute("aria-label", "Frage " + (nr + 1) + " von " + quizze.length);
    answers.forEach(function (a) {
      a.addEventListener("click", function () {
        if (q.classList.contains("done")) { return; }
        var ok = a.getAttribute("data-ok") === "1";
        if (ok) { richtig++; }
        q.classList.add("done");
        answers.forEach(function (x) {
          x.setAttribute("aria-disabled", "true");
          if (x.getAttribute("data-ok") === "1") { x.classList.add("is-right"); }
        });
        if (!ok) { a.classList.add("is-wrong"); }
        var b = document.createElement("strong");
        b.textContent = ok ? "Richtig. " : "Nicht ganz. ";
        why.insertBefore(b, why.firstChild);
        why.hidden = false;
        if (next) {
          q.appendChild(knopf("Nächste Frage", "btn btn--ghost btn--next", function () {
            q.classList.add("is-later");
            next.classList.remove("is-later");
            next.querySelector(".quiz__a").focus();
          }));
        } else {
          var e = document.createElement("p");
          e.className = "quiz__why";
          var s = document.createElement("strong");
          s.textContent = richtig + " von " + quizze.length + " richtig.";
          e.appendChild(s);
          q.appendChild(e);
          var w = q.closest(".step").querySelector(".step__weiter");
          if (w) { w.hidden = false; }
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
      nav.appendChild(last ? link(root + "test.html", "Zum Test", "pl-next") : link(step(pos + 1), "Weiter", "pl-next"));
      w.appendChild(nav);
      return w;
    };
    bar.appendChild(build());
    bar.hidden = false;
    // Am Seitenende führt die Navigation im Pfad weiter statt im Bereich
    var pn = document.querySelector(".pn-wrap");
    if (pn) { pn.className = "pfad-leiste pfad-leiste--end"; pn.setAttribute("aria-label", "Lernpfad"); pn.textContent = ""; pn.appendChild(build()); }
  }

})();
