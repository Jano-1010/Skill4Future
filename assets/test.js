/* Wissenstest: zehn zufällige Fragen aus dem gewählten Gebiet. Alles bleibt im Speicher dieser Seite. */
(function () {
  "use strict";
  var ANZAHL = 10;
  var gebiete = window.S4F_FRAGEN || [];
  var main = document.querySelector(".tst"), box = document.getElementById("tBox");
  var titel = document.getElementById("tTitel"), lead = document.getElementById("tLead"), alt = document.getElementById("tAlt");
  if (!box || !gebiete.length) { return; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text) { e.textContent = text; }
    return e;
  }
  function knopf(text, cls, fn) {
    var b = el("button", cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  function symbol(d) {
    var ns = "http://www.w3.org/2000/svg", h = el("span", "ic"), s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
    h.setAttribute("aria-hidden", "true");
    s.setAttribute("viewBox", "0 0 24 24");
    p.setAttribute("d", d);
    s.appendChild(p);
    h.appendChild(s);
    return h;
  }
  function mischen(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function rahmen(laeuft, text) {
    main.classList.toggle("is-running", laeuft);
    titel.textContent = text;
    lead.hidden = alt.hidden = laeuft;
    box.textContent = "";
  }

  // Zuerst aus jedem Thema eine Frage, dann die zweite Runde: So sind die Themen gut verteilt.
  function ziehen(themen) {
    var runden = [[], [], []];
    themen.forEach(function (t) {
      mischen(t.fragen).forEach(function (f, i) {
        (runden[i] = runden[i] || []).push({ thema: t, frage: f });
      });
    });
    var alle = runden.reduce(function (a, r) { return a.concat(mischen(r)); }, []);
    return mischen(alle.slice(0, ANZAHL));
  }

  function auswahl(fokus) {
    rahmen(false, "Teste dein Wissen");
    var geld = gebiete.filter(function (g) { return g.block === "geld"; });
    var rest = gebiete.filter(function (g) { return g.block !== "geld"; });
    function gruppe(name, mix, liste) {
      box.appendChild(el("h2", "", name));
      var w = el("div", "wahl");
      if (mix) { w.appendChild(knopf(mix.titel, "wide", function () { start(mix); })); }
      liste.forEach(function (g) {
        var b = knopf("", "", function () { start(g); });
        b.setAttribute("data-lb", g.id);
        b.appendChild(symbol(g.icon));
        b.appendChild(el("span", "", g.titel));
        w.appendChild(b);
      });
      box.appendChild(w);
    }
    function mix(name, liste) {
      return { titel: name, themen: liste.reduce(function (a, g) { return a.concat(g.themen); }, []) };
    }
    gruppe("Mit Geld umgehen", mix("Geld gemischt", geld), geld);
    gruppe("Leben und Beruf", null, rest);
    gruppe("Alles", mix("Alle Gebiete gemischt", gebiete), []);
    if (fokus) { titel.tabIndex = -1; titel.focus(); window.scrollTo(0, 0); }
  }

  function start(gebiet) {
    var fragen = ziehen(gebiet.themen), richtig = 0, lesen = [];

    function zeigen(n) {
      var x = fragen[n];
      rahmen(true, "Test: " + gebiet.titel);
      box.appendChild(el("p", "tst__nr", "Frage " + (n + 1) + " von " + fragen.length));
      var bar = el("div", "tst__bar"), i = el("i");
      bar.setAttribute("aria-hidden", "true");
      i.style.width = (n + 1) / fragen.length * 100 + "%";
      bar.appendChild(i);
      box.appendChild(bar);
      var q = el("h2", "tst__q", x.frage.q);
      q.tabIndex = -1;
      box.appendChild(q);

      var liste = el("div", "antw"), warum = el("p", "tst__why"), weiter = el("div", "tst__go"), fertig = false;
      warum.setAttribute("role", "status");
      mischen(x.frage.a.map(function (text, k) { return { text: text, ok: k === x.frage.r }; })).forEach(function (a) {
        var b = knopf(a.text, "", function () {
          if (fertig) { return; }
          fertig = true;
          if (a.ok) { richtig++; } else if (lesen.indexOf(x.thema) === -1) { lesen.push(x.thema); }
          Array.prototype.forEach.call(liste.children, function (c) {
            c.setAttribute("aria-disabled", "true");
            if (c.s4fOk) { c.classList.add("is-right"); c.appendChild(el("small", "", "Richtige Antwort")); }
          });
          if (!a.ok) { b.classList.add("is-wrong"); b.appendChild(el("small", "", "Deine Antwort")); }
          warum.appendChild(el("strong", "", a.ok ? "Richtig. " : "Leider falsch. "));
          warum.appendChild(document.createTextNode(x.frage.w));
          var letzte = n === fragen.length - 1;
          weiter.appendChild(knopf(letzte ? "Ergebnis ansehen" : "Weiter", "btn", function () {
            if (letzte) { ergebnis(); } else { zeigen(n + 1); }
          }));
          weiter.scrollIntoView({ block: "nearest" });
        });
        b.s4fOk = a.ok;
        liste.appendChild(b);
      });
      box.appendChild(liste);
      box.appendChild(warum);
      box.appendChild(weiter);
      q.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }

    function ergebnis() {
      rahmen(true, "Test: " + gebiet.titel);
      var anteil = richtig / fragen.length;
      var s = el("h2", "tst__score", richtig + " von " + fragen.length + " richtig");
      s.tabIndex = -1;
      box.appendChild(s);
      box.appendChild(el("p", "", anteil === 1 ? "Alles richtig. Das sitzt."
        : anteil >= 0.7 ? "Gut gemacht. Ein paar Punkte kannst du noch nachlesen."
        : "Da ist noch Luft nach oben. Lies die Themen unten und versuche es nochmals."));
      if (lesen.length) {
        box.appendChild(el("h2", "", "Lies hier nach"));
        var ul = el("ul", "tst__lies");
        lesen.forEach(function (t) {
          var li = el("li"), a = el("a", "", t.titel);
          a.href = "themen/" + t.id + ".html";
          li.appendChild(a);
          ul.appendChild(li);
        });
        box.appendChild(ul);
      }
      var go = el("div", "tst__go");
      go.appendChild(knopf("Nochmals mit neuen Fragen", "btn", function () { start(gebiet); }));
      go.appendChild(knopf("Anderes Gebiet wählen", "btn btn--ghost", function () { auswahl(true); }));
      box.appendChild(go);
      s.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }

    zeigen(0);
  }

  // test.html?bereich=vorsorge startet direkt
  var m = /[?&]bereich=([a-z-]+)/.exec(location.search);
  var direkt = m && gebiete.filter(function (g) { return g.id === m[1]; })[0];
  if (direkt) { start(direkt); } else { auswahl(false); }
})();
