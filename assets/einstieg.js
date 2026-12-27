/* Einstiegs-Check: rechnet nur im Arbeitsspeicher, nichts wird gespeichert oder gesendet */
(function () {
  "use strict";
  var fragen = window.S4F_CHECK || [], nodes = {}, box = document.getElementById("check");
  (window.S4F_NODES || []).forEach(function (n) { nodes[n.id] = n; });
  if (!box || !fragen.length) { return; }
  var ANTWORTEN = [["Ja", 2], ["Teilweise", 1], ["Nein", 0]];
  var werte = [], pos = 0;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }
  function knopf(cls, text, fn) {
    var b = el("button", cls, text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }

  function frage(fokus) {
    box.textContent = "";
    box.appendChild(el("p", "ein__nr", "Aussage " + (pos + 1) + " von " + fragen.length));
    var bar = el("div", "ein__bar"), fill = el("i");
    bar.setAttribute("aria-hidden", "true");
    fill.style.width = (pos / fragen.length * 100) + "%";
    bar.appendChild(fill);
    box.appendChild(bar);
    var h = el("h2", null, fragen[pos].text);
    h.tabIndex = -1;
    box.appendChild(h);
    var row = el("div", "ein__ans");
    ANTWORTEN.forEach(function (a) {
      row.appendChild(knopf("ein__a" + (werte[pos] === a[1] ? " is-on" : ""), a[0], function () {
        werte[pos] = a[1];
        pos++;
        if (pos < fragen.length) { frage(true); } else { ergebnis(); }
      }));
    });
    box.appendChild(row);
    if (pos > 0) { box.appendChild(knopf("ein__back", "Zurück", function () { pos--; frage(true); })); }
    if (fokus) { h.focus({ preventScroll: true }); }
  }

  function ergebnis() {
    var total = werte.reduce(function (a, b) { return a + b; }, 0), max = fragen.length * 2;
    box.textContent = "";
    box.appendChild(el("p", "ein__nr", "Dein Ergebnis"));
    var h = el("h2", null, total + " von " + max + " Punkten");
    h.tabIndex = -1;
    box.appendChild(h);

    // Punkte pro Bereich
    var ber = {}, order = [];
    fragen.forEach(function (f, i) {
      if (!ber[f.bereich]) { ber[f.bereich] = { p: 0, m: 0 }; order.push(f.bereich); }
      ber[f.bereich].p += werte[i];
      ber[f.bereich].m += 2;
    });
    var dl = el("ul", "ein__ber");
    order.forEach(function (b) {
      var li = el("li"), t = el("div", "ein__bar"), i = el("i");
      i.style.width = (ber[b].p / ber[b].m * 100) + "%";
      t.setAttribute("aria-hidden", "true");
      t.appendChild(i);
      li.appendChild(el("span", null, nodes[b].label));
      li.appendChild(el("b", null, ber[b].p + " / " + ber[b].m));
      li.appendChild(t);
      dl.appendChild(li);
    });
    box.appendChild(dl);

    // Tiefste Werte zuerst, höchstens vier Vorschläge
    var offen = fragen.map(function (f, i) { return { t: f.thema, w: werte[i], i: i }; })
      .filter(function (x) { return x.w < 2; })
      .sort(function (a, b) { return a.w - b.w || a.i - b.i; }).slice(0, 4);
    if (offen.length) {
      box.appendChild(el("h3", null, "Damit startest du am besten"));
      var ol = el("ol", "ein__list");
      offen.forEach(function (x) {
        var n = nodes[x.t], li = el("li"), a = el("a");
        a.href = n.page;
        a.appendChild(el("strong", null, n.label));
        a.appendChild(el("span", null, n.description));
        li.appendChild(a);
        ol.appendChild(li);
      });
      box.appendChild(ol);
    } else {
      box.appendChild(el("p", null, "Stark, die Grundlagen sitzen. Vertiefe dich in einen Lernpfad weiter unten, zum Beispiel «Anfangen zu investieren»."));
    }
    var row = el("div", "ein__ans");
    row.appendChild(knopf("btn btn--ghost", "Ergebnis drucken", function () { window.print(); }));
    row.appendChild(knopf("btn btn--ghost", "Nochmals starten", function () { werte = []; pos = 0; frage(true); }));
    box.appendChild(row);
    h.focus({ preventScroll: true });
    box.scrollIntoView({ block: "start" });
  }
  frage(false);
})();
