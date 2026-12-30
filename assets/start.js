/* Startseite: eine Frage zum Ausprobieren und die Themensuche. Nichts wird gespeichert oder gesendet. */
(function () {
  "use strict";
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text) { e.textContent = text; }
    return e;
  }

  // Eine kurze, zufällige Geldfrage
  var probe = document.getElementById("probe"), kurz = [];
  (window.S4F_FRAGEN || []).forEach(function (g) {
    if (g.block !== "geld") { return; }
    g.themen.forEach(function (t) {
      t.fragen.forEach(function (f) {
        if (f.q.length < 80 && f.a.every(function (a) { return a.length < 50; })) { kurz.push({ g: g, t: t, f: f }); }
      });
    });
  });
  if (probe && kurz.length) {
    var x = kurz[Math.floor(Math.random() * kurz.length)], fertig = false;
    var antworten = el("div", "probe__a"), info = el("p", "probe__why");
    info.setAttribute("role", "status");
    probe.appendChild(el("p", "probe__k", "Weisst du es?"));
    probe.appendChild(el("h2", "", x.f.q));
    x.f.a.forEach(function (text, k) {
      var b = el("button", "", text);
      b.type = "button";
      b.addEventListener("click", function () {
        if (fertig) { return; }
        fertig = true;
        var ok = k === x.f.r;
        Array.prototype.forEach.call(antworten.children, function (c, i) {
          c.setAttribute("aria-disabled", "true");
          if (i === x.f.r) { c.className = "is-right"; c.appendChild(el("small", "", "Richtig")); }
        });
        if (!ok) { b.className = "is-wrong"; b.appendChild(el("small", "", "Deine Antwort")); }
        info.appendChild(el("strong", "", ok ? "Richtig. " : "Leider falsch. "));
        info.appendChild(document.createTextNode(x.f.w + " "));
        var a = el("a", "", "Mehr dazu: " + x.t.titel);
        a.href = "themen/" + x.t.id + ".html";
        info.appendChild(a);
      });
      antworten.appendChild(b);
    });
    probe.appendChild(antworten);
    probe.appendChild(info);
  }

  // Themensuche: jedes Wort muss vorkommen, Treffer im Titel stehen zuerst
  var box = document.getElementById("sucheBox"), feld = document.getElementById("suche");
  var liste = document.getElementById("treffer"), meldung = document.getElementById("sucheInfo"), bereiche = document.getElementById("bereiche");
  var daten = window.S4F_SUCHE || [];
  if (!box || !daten.length) { return; }
  box.hidden = false;
  function suchen() {
    var worte = feld.value.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; });
    liste.textContent = "";
    bereiche.hidden = worte.length > 0;
    if (!worte.length) { meldung.textContent = ""; return; }
    var treffer = daten.map(function (d) {
      var titel = d.t.toLowerCase(), alles = titel + " " + d.b.toLowerCase() + " " + d.s;
      if (!worte.every(function (w) { return alles.indexOf(w) !== -1; })) { return null; }
      return { d: d, p: worte.filter(function (w) { return titel.indexOf(w) !== -1; }).length };
    }).filter(Boolean).sort(function (a, b) { return b.p - a.p; });
    meldung.textContent = treffer.length === 0 ? "Dazu gibt es noch kein Thema. Versuche ein anderes Wort."
      : treffer.length === 1 ? "1 Thema gefunden" : treffer.length + " Themen gefunden";
    treffer.forEach(function (t) {
      var li = el("li"), a = el("a");
      a.href = "themen/" + t.d.id + ".html";
      a.setAttribute("data-lb", t.d.lb);
      a.appendChild(el("strong", "", t.d.t));
      a.appendChild(el("span", "", t.d.b));
      li.appendChild(a);
      liste.appendChild(li);
    });
  }
  feld.addEventListener("input", suchen);
  if (feld.value) { suchen(); }
})();
