/* Planer: rechnen direkt auf der Seite, Eingaben bleiben im Browser und verschwinden beim Schliessen.
   Jeder Planer hat Startwerte, Eingaben (Tabellen und Felder), eine Rechnung und ein Blatt für den Download.
   Die Formeln im Blatt müssen dasselbe ergeben wie die Rechnung auf der Seite. */
(function () {
  "use strict";
  var ort = document.getElementById("planer");
  if (!ort) { return; }

  // ---------- Hilfen ----------
  function grp(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, "'"); }
  function num(n, d) {
    var t = Math.abs(n).toFixed(d || 0), p = t.split(".");
    return (n < 0 && Number(t) !== 0 ? "\u2212" : "") + grp(p[0]) + (p[1] ? "." + p[1] : "");
  }
  function chf(n, d) { return "CHF\u00a0" + num(n, d); }
  function pct(x, d) { return num(x * 100, d === undefined ? 1 : d).replace(".", ",") + "\u00a0%"; }
  function teil(a, b) { return b ? a / b : 0; }
  // Liest 1'234.50 und 1234,50. Gibt null zurück, wenn es keine Zahl ist.
  function lies(s) {
    s = String(s).replace(/['\u2019\s]/g, "").replace(",", ".");
    if (s === "") { return 0; }
    return /^\d*\.?\d*$/.test(s) && s !== "." ? Math.min(Number(s), 1e9) : null;
  }
  function summe(a) { return a.reduce(function (s, z) { return s + z.b; }, 0); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }
  function zeilen(a) { return a.map(function (z) { return { n: z[0], b: z[1], k: z[2] }; }); }

  // ---------- Blatt für den Download ----------
  function Blatt(titel, breiten, hinweis) {
    this.titel = titel; this.breiten = breiten; this.zeilen = [];
    this.add("titel", [{ v: titel }]);
    this.add("text", [{ v: "Gelbe Felder kannst du ändern, der Rest rechnet mit." }]);
    this.zeilen[1].reserve = true;  // nur in Excel sinnvoll
    if (hinweis) { this.add("text", [{ v: hinweis }]); }
    this.leer();
  }
  Blatt.prototype.add = function (art, zellen) { this.zeilen.push({ art: art, zellen: zellen }); return this.zeilen.length; };
  Blatt.prototype.leer = function () { return this.add("leer", []); };
  // Tabelle mit Bezeichnung und Betrag, dazu zwei leere Zeilen zum Ergänzen (reserve = nur in Excel). Gibt die Zeile des Totals zurück.
  Blatt.prototype.liste = function (titel, einheit, liste, totalName, n) {
    var b = this;
    function voll(z) { while (z.length < n) { z.push({ v: "" }); } return z; }
    b.add("kopf", voll([{ v: titel }, { v: einheit, rechts: true }]));
    var von = b.zeilen.length + 1;
    liste.forEach(function (z) { b.add("zeile", voll([{ v: z.n, ein: true }, { v: z.b, s: "chf", ein: true }])); });
    for (var i = 0; i < 2; i++) { b.add("zeile", voll([{ v: "", ein: true }, { v: "", s: "chf", ein: true }])); b.zeilen[b.zeilen.length - 1].reserve = true; }
    var bis = b.zeilen.length;
    return b.add("total", voll([{ v: totalName }, { v: summe(liste), s: "chf", f: "SUM(B" + von + ":B" + bis + ")" }]));
  };

  // ---------- Planer ----------
  var P = {};

  P.budget = {
    titel: "Budgetplaner",
    start: function () {
      return {
        ein: zeilen([["Nettolohn", 3990], ["Nebenverdienst", 0]]),
        fix: zeilen([["Miete", 1200], ["Krankenkasse", 320], ["ÖV, Velo oder Auto", 90], ["Handy und Internet", 60], ["Abos", 40]]),
        jahr: zeilen([["Steuern", 4200], ["Gesundheit", 600], ["Versicherungen", 300], ["Ferien", 1500], ["Geschenke", 400]]),
        tag: zeilen([["Essen", 500], ["Ausgang und Hobby", 250], ["Kleider", 80]]),
        spar: zeilen([["Notgroschen", 300], ["Säule 3a", 100]])
      };
    },
    eingaben: [
      { liste: "ein", titel: "Einnahmen", einheit: "CHF pro Monat", neu: "Einnahme" },
      { liste: "fix", titel: "Fixe Kosten", einheit: "CHF pro Monat", neu: "Ausgabe" },
      { liste: "jahr", titel: "Jahresrechnungen", einheit: "CHF pro Jahr", neu: "Jahresrechnung", hilfe: "Der Planer teilt diese Beträge durch zwölf." },
      { liste: "tag", titel: "Alltag", einheit: "CHF pro Monat", neu: "Ausgabe" },
      { liste: "spar", titel: "Sparen", einheit: "CHF pro Monat", neu: "Sparziel" }
    ],
    rechne: function (S) {
      var e = summe(S.ein), f = summe(S.fix), j = summe(S.jahr) / 12, t = summe(S.tag), s = summe(S.spar);
      return { e: e, f: f, j: j, t: t, s: s, rest: e - f - j - t - s };
    },
    ergebnis: function (S, r) {
      var minus = r.rest < 0;
      return {
        haupt: [minus ? "Dir fehlen pro Monat" : "Frei verfügbar pro Monat", chf(Math.abs(r.rest))],
        warnung: minus ? "Du gibst mehr aus, als du einnimmst. Beginne beim Kürzen mit Abos und Ausgang." : "",
        werte: [["Einnahmen", chf(r.e)], ["Ausgaben und Sparen", chf(r.e - r.rest)], ["Jahresrechnungen pro Monat", chf(r.j)], ["Sparquote", pct(teil(r.s, r.e))]],
        balken: { titel: "Wohin dein Geld geht", von: r.e, teile: [["Fixe Kosten", r.f], ["Jahresrechnungen", r.j], ["Alltag", r.t], ["Sparen", r.s], ["Frei", Math.max(0, r.rest)]] }
      };
    },
    blatt: function (S, r) {
      var b = new Blatt("Budgetplaner", [46, 18, 16]);
      var e = b.liste("Einnahmen", "CHF pro Monat", S.ein, "Total Einnahmen", 3); b.leer();
      var f = b.liste("Fixe Kosten", "CHF pro Monat", S.fix, "Total fixe Kosten", 3); b.leer();
      var j = b.liste("Jahresrechnungen", "CHF pro Jahr", S.jahr, "Total pro Jahr", 3); b.leer();
      var t = b.liste("Alltag", "CHF pro Monat", S.tag, "Total Alltag", 3); b.leer();
      var s = b.liste("Sparen", "CHF pro Monat", S.spar, "Total Sparen", 3); b.leer();
      b.add("kopf", [{ v: "Übersicht" }, { v: "CHF pro Monat", rechts: true }, { v: "Anteil", rechts: true }]);
      function z(n, v, form, art) {
        var i = b.zeilen.length + 1;
        return b.add(art || "zeile", [{ v: n }, { v: v, s: "chf", f: form }, { v: teil(v, r.e), s: "pct", f: "IF(B" + e + "=0,0,B" + i + "/B" + e + ")" }]);
      }
      z("Einnahmen", r.e, "B" + e);
      var a = z("Fixe Kosten", r.f, "B" + f);
      z("Jahresrechnungen, durch zwölf geteilt", r.j, "B" + j + "/12");
      z("Alltag", r.t, "B" + t);
      var c = z("Sparen", r.s, "B" + s);
      z("Frei verfügbar", r.rest, "B" + (a - 1) + "-SUM(B" + a + ":B" + c + ")", "total");
      return b;
    }
  };

  P.lohn = {
    titel: "Lohnplaner",
    start: function () {
      return {
        werte: {
          b: [4500, 4800], m: [12, 13], h: [42, 40], n: [1.5, 1.5], k: [0, 0], p: [150, 170], st: [4200, 4900], a: [1, 1]
        }
      };
    },
    leer: { b: [0, 0], m: [12, 12], h: [0, 0], n: [0, 0], k: [0, 0], p: [0, 0], st: [0, 0], a: [1, 1] },
    eingaben: [{
      felder: "werte", titel: "Zwei Löhne vergleichen", spalten: ["Jetzt", "Neu"], hilfe: "Zum Beispiel heute und nach der Lohnerhöhung oder zwei Stellenangebote.",
      reihen: [
        { k: "b", l: "Bruttolohn", u: "CHF pro Monat" },
        { k: "m", l: "Monatslöhne", u: "pro Jahr", wahl: [[12, "12"], [13, "13"]] },
        { k: "h", l: "Arbeitszeit", u: "Stunden pro Woche", d: 1, max: 80 },
        { k: "a", l: "AHV-pflichtig", u: "ab 1. Januar nach dem 17. Geburtstag", wahl: [[1, "Ja"], [0, "Nein"]] },
        { k: "n", l: "Nichtberufsunfall", u: "% vom Lohn, steht auf der Abrechnung", d: 2, max: 20 },
        { k: "k", l: "Krankentaggeld", u: "% vom Lohn, nicht in jedem Betrieb", d: 2, max: 20 },
        { k: "p", l: "Pensionskasse", u: "CHF pro Monat, dein Anteil" },
        { k: "st", l: "Steuern", u: "CHF pro Jahr, deine Schätzung" }
      ]
    }],
    rechne: function (S) {
      var w = S.werte;
      return [0, 1].map(function (i) {
        var b = w.b[i], jahr = b * w.m[i], max = 148200, a = w.a[i];
        var o = { b: b, ahv: b * 0.053 * a, alv: Math.min(b, max / 12) * 0.011 * a, nbu: Math.min(b, max / 12) * w.n[i] / 100, ktg: b * w.k[i] / 100, pk: w.p[i], jahr: jahr };
        o.netto = b - o.ahv - o.alv - o.nbu - o.ktg - o.pk;
        o.nj = jahr - jahr * 0.053 * a - Math.min(jahr, max) * 0.011 * a - Math.min(jahr, max) * w.n[i] / 100 - jahr * w.k[i] / 100 - o.pk * 12;
        o.st = w.st[i];
        o.bleibt = (o.nj - o.st) / 12;
        o.std = w.h[i] ? jahr / 52 / w.h[i] : 0;
        return o;
      });
    },
    ergebnis: function (S, r) {
      var d = r[1].netto - r[0].netto, j = r[1].nj - r[0].nj;
      return {
        haupt: ["Nettolohn neu pro Monat", chf(r[1].netto, 2)],
        warnung: r[0].netto < 0 || r[1].netto < 0 ? "Die Abzüge sind höher als der Lohn. Prüfe deine Eingaben." : "",
        tabelle: {
          kopf: ["", "Jetzt", "Neu"],
          reihen: [["Netto pro Monat", num(r[0].netto, 2), num(r[1].netto, 2)], ["Netto pro Jahr", num(r[0].nj), num(r[1].nj)], ["Nach Steuern, pro Monat", num(r[0].bleibt), num(r[1].bleibt)], ["Brutto pro Arbeitsstunde", num(r[0].std, 2), num(r[1].std, 2)]]
        },
        werte: [["Unterschied pro Monat", (d > 0 ? "+" : "") + num(d, 2)], ["Unterschied pro Jahr", (j > 0 ? "+" : "") + num(j)]],
        balken: { titel: "Abzüge vom neuen Bruttolohn", von: r[1].b, teile: [["AHV/IV/EO", r[1].ahv], ["Arbeitslosenversicherung", r[1].alv], ["Nichtberufsunfall", r[1].nbu], ["Krankentaggeld", r[1].ktg], ["Pensionskasse", r[1].pk], ["Netto", Math.max(0, r[1].netto)]].filter(function (x) { return x[1] > 0; }) },
        notiz: "Sätze 2026 und 2027, ohne Quellensteuer. Deine Lohnabrechnung kann leicht abweichen."
      };
    },
    blatt: function (S, r) {
      var b = new Blatt("Lohnplaner", [46, 17, 17], "Sätze 2026 und 2027, ohne Quellensteuer."), w = S.werte, z = {}, SP = ["B", "C"];
      b.add("kopf", [{ v: "Angaben" }, { v: "Jetzt", rechts: true }, { v: "Neu", rechts: true }]);
      function ein(k, n, s, teiler) { z[k] = b.add("zeile", [{ v: n }].concat([0, 1].map(function (i) { return { v: teiler ? w[k][i] / teiler : w[k][i], s: s, ein: true }; }))); }
      ein("b", "Bruttolohn pro Monat (CHF)", "rp"); ein("m", "Monatslöhne pro Jahr", "zahl"); ein("h", "Stunden pro Woche", "rp");
      ein("a", "AHV-pflichtig (1 = ja, 0 = nein)", "zahl"); ein("n", "Nichtberufsunfall (%)", "rp"); ein("k", "Krankentaggeld (%)", "rp");
      ein("p", "Pensionskasse pro Monat (CHF)", "rp"); ein("st", "Steuern pro Jahr (CHF)", "rp");
      b.leer();
      b.add("kopf", [{ v: "Lohn pro Monat" }, { v: "Jetzt", rechts: true }, { v: "Neu", rechts: true }]);
      function aus(n, k, form, art, minus) {
        return b.add(art || "zeile", [{ v: n }].concat([0, 1].map(function (i) {
          return { v: minus ? -r[i][k] : r[i][k], s: "rp", f: form.replace(/\{(\w+)\}/g, function (m, x) { return SP[i] + z[x]; }).replace(/#/g, SP[i]) };
        })));
      }
      var e = aus("Bruttolohn", "b", "{b}");
      aus("AHV/IV/EO 5,3 %", "ahv", "-{b}*0.053*{a}", "", true);
      aus("Arbeitslosenversicherung 1,1 %", "alv", "-MIN({b},12350)*0.011*{a}", "", true);
      aus("Nichtberufsunfall", "nbu", "-MIN({b},12350)*{n}/100", "", true);
      aus("Krankentaggeld", "ktg", "-{b}*{k}/100", "", true);
      var p = aus("Pensionskasse", "pk", "-{p}", "", true);
      aus("Nettolohn pro Monat", "netto", "SUM(#" + e + ":#" + p + ")", "total");
      b.leer();
      b.add("kopf", [{ v: "Lohn pro Jahr" }, { v: "Jetzt", rechts: true }, { v: "Neu", rechts: true }]);
      z.jahr = aus("Bruttolohn pro Jahr", "jahr", "{b}*{m}");
      z.nj = aus("Nettolohn pro Jahr", "nj", "{jahr}-{jahr}*0.053*{a}-MIN({jahr},148200)*0.011*{a}-MIN({jahr},148200)*{n}/100-{jahr}*{k}/100-{p}*12");
      aus("Bleibt nach Steuern pro Monat", "bleibt", "({nj}-{st})/12", "total");
      aus("Brutto pro Arbeitsstunde", "std", "IF({h}=0,0,{jahr}/52/{h})");
      return b;
    }
  };

  var FREI = ["Liquidität", "Obligationen", "Aktien", "Immobilienfonds", "Edelmetalle", "Andere"], KLASSEN = FREI.concat(["Eigenheim", "Vorsorge"]);
  P.vermoegen = {
    titel: "Vermögensplaner",
    start: function () {
      return {
        posten: zeilen([["Sparkonto", 12000, "Liquidität"], ["Aktien-ETF", 18000, "Aktien"], ["Obligationenfonds", 5000, "Obligationen"], ["Säule 3a", 14000, "Vorsorge"], ["Pensionskasse", 22000, "Vorsorge"]]),
        schuld: zeilen([["Kredit oder Leasing", 0]]),
        ziel: { z: FREI.map(function (k, i) { return [30, 20, 50, 0, 0, 0][i]; }) }
      };
    },
    leer: { ziel: { z: [0, 0, 0, 0, 0, 0] } },
    eingaben: [
      { liste: "posten", titel: "Was du besitzt", einheit: "CHF heute", neu: "Position", klassen: KLASSEN, hilfe: "Ein Eigenheim trägst du mit dem ganzen Wert ein, die Hypothek kommt zu den Schulden." },
      { liste: "schuld", titel: "Was du schuldest", einheit: "CHF heute", neu: "Schuld" },
      { ziele: "ziel", titel: "Deine Zielaufteilung", hilfe: "Gilt für dein freies Vermögen, also ohne Eigenheim und Vorsorge. Die Beispielwerte sind keine Empfehlung." }
    ],
    rechne: function (S) {
      var t = summe(S.posten), s = summe(S.schuld);
      var jeK = KLASSEN.map(function (k) { return summe(S.posten.filter(function (p) { return p.k === k; })); });
      var frei = jeK.slice(0, 6).reduce(function (a, b) { return a + b; }, 0);
      return { t: t, s: s, netto: t - s, k: jeK, frei: frei, zs: S.ziel.z.reduce(function (a, b) { return a + b; }, 0) };
    },
    ergebnis: function (S, r) {
      var voll = Math.abs(r.zs - 100) < 0.05;
      return {
        haupt: ["Nettovermögen", (r.netto < 0 ? "\u2212" : "") + chf(Math.abs(r.netto))],
        werte: [["Total Besitz", chf(r.t)], ["Schulden", chf(r.s)], ["Frei verfügbar", chf(r.frei) + " (" + pct(teil(r.frei, r.t), 0) + ")"], ["Gebunden oder Eigenheim", chf(r.t - r.frei)]],
        balken: { titel: "So ist dein Vermögen aufgeteilt", von: r.t, teile: KLASSEN.map(function (k, i) { return [k, r.k[i]]; }).filter(function (x) { return x[1] > 0; }) },
        ziele: { summe: r.zs, voll: voll, reihen: FREI.map(function (k, i) { return { ist: teil(r.k[i], r.frei), diff: S.ziel.z[i] / 100 * r.frei - r.k[i] }; }) }
      };
    },
    blatt: function (S, r) {
      var b = new Blatt("Vermögensplaner", [34, 19, 16, 13, 13, 17]);
      function voll(z) { while (z.length < 6) { z.push({ v: "" }); } return z; }
      b.add("kopf", voll([{ v: "Besitz" }, { v: "Klasse" }, { v: "CHF", rechts: true }]));
      var von = b.zeilen.length + 1;
      S.posten.forEach(function (p) { b.add("zeile", voll([{ v: p.n, ein: true }, { v: p.k, ein: true, wahl: KLASSEN }, { v: p.b, s: "chf", ein: true }])); });
      for (var i = 0; i < 3; i++) { b.add("zeile", voll([{ v: "", ein: true }, { v: "", ein: true, wahl: KLASSEN }, { v: "", s: "chf", ein: true }])); b.zeilen[b.zeilen.length - 1].reserve = true; }
      var bis = b.zeilen.length;
      var t = b.add("total", voll([{ v: "Total Besitz" }, { v: "" }, { v: r.t, s: "chf", f: "SUM(C" + von + ":C" + bis + ")" }]));
      b.leer();
      b.add("kopf", voll([{ v: "Schulden" }, { v: "" }, { v: "CHF", rechts: true }]));
      var sv = b.zeilen.length + 1;
      S.schuld.concat([{ n: "", b: "", res: true }]).forEach(function (p) { b.add("zeile", voll([{ v: p.n, ein: true }, { v: "" }, { v: p.b, s: "chf", ein: true }])); b.zeilen[b.zeilen.length - 1].reserve = p.res; });
      var sb = b.zeilen.length;
      var s = b.add("total", voll([{ v: "Total Schulden" }, { v: "" }, { v: r.s, s: "chf", f: "SUM(C" + sv + ":C" + sb + ")" }]));
      b.add("total", voll([{ v: "Nettovermögen" }, { v: "" }, { v: r.netto, s: "chf", f: "C" + t + "-C" + s }]));
      b.leer();
      b.add("kopf", [{ v: "Freies Vermögen" }, { v: "" }, { v: "CHF heute", rechts: true }, { v: "Anteil", rechts: true }, { v: "Ziel", rechts: true }, { v: "Differenz CHF", rechts: true }]);
      var a = b.zeilen.length + 1, e = a + FREI.length;
      FREI.forEach(function (k, i) {
        var z = a + i;
        b.add("zeile", [{ v: k }, { v: "" }, { v: r.k[i], s: "chf", f: "SUMIF(B" + von + ":B" + bis + ",A" + z + ",C" + von + ":C" + bis + ")" }, { v: teil(r.k[i], r.frei), s: "pct", f: "IF(C" + e + "=0,0,C" + z + "/C" + e + ")" }, { v: S.ziel.z[i] / 100, s: "pct", ein: true }, { v: S.ziel.z[i] / 100 * r.frei - r.k[i], s: "chf", f: "E" + z + "*C" + e + "-C" + z }]);
      });
      b.add("total", [{ v: "Total frei" }, { v: "" }, { v: r.frei, s: "chf", f: "SUM(C" + a + ":C" + (e - 1) + ")" }, { v: r.frei ? 1 : 0, s: "pct", f: "SUM(D" + a + ":D" + (e - 1) + ")" }, { v: r.zs / 100, s: "pct", f: "SUM(E" + a + ":E" + (e - 1) + ")" }, { v: "" }]);
      ["Eigenheim", "Vorsorge"].forEach(function (k, i) {
        var z = b.zeilen.length + 1;
        b.add("zeile", voll([{ v: k }, { v: "" }, { v: r.k[6 + i], s: "chf", f: "SUMIF(B" + von + ":B" + bis + ",A" + z + ",C" + von + ":C" + bis + ")" }]));
      });
      b.add("text", [{ v: "Plus bei der Differenz: aufstocken. Minus: abbauen." }]);
      return b;
    }
  };

  P.spar = {
    titel: "Sparplaner",
    start: function () { return { werte: { s: [2000], m: [200], e: [0], r: [4], k: [0.3], t: [1], j: [20], z: [80000] } }; },
    leer: { s: [0], m: [0], e: [0], r: [0], k: [0], t: [0], j: [10], z: [0] },
    eingaben: [{
      felder: "werte", titel: "Deine Angaben", hilfe: "Rendite und Teuerung sind Annahmen. Niemand kennt die Zukunft, rechne darum auch mit tieferen Werten.",
      reihen: [
        { k: "s", l: "Startbetrag", u: "CHF" },
        { k: "m", l: "Einzahlung", u: "CHF pro Monat" },
        { k: "e", l: "Einzahlung steigt um", u: "% pro Jahr", d: 1, max: 20 },
        { k: "j", l: "Dauer", u: "Jahre, höchstens 50", min: 1, max: 50, ganz: true },
        { k: "r", l: "Rendite", u: "% pro Jahr", d: 2, max: 15 },
        { k: "k", l: "Kosten", u: "% pro Jahr", d: 2, max: 5 },
        { k: "t", l: "Teuerung", u: "% pro Jahr", d: 2, max: 15 },
        { k: "z", l: "Sparziel", u: "CHF, freiwillig" }
      ]
    }],
    rechne: function (S) {
      var w = S.werte, kap = w.s[0], ein = w.s[0], jahre = [], satz = (w.r[0] - w.k[0]) / 100, n = w.j[0], ziel = null;
      for (var i = 1; i <= n; i++) {
        var p = w.m[0] * 12 * Math.pow(1 + w.e[0] / 100, i - 1), ertrag = kap * satz;
        kap += ertrag + p; ein += p;
        if (ziel === null && w.z[0] > 0 && kap >= w.z[0]) { ziel = i; }
        jahre.push({ j: i, p: p, e: ertrag, k: kap, ein: ein });
      }
      return { kap: kap, ein: ein, real: kap / Math.pow(1 + w.t[0] / 100, n), jahre: jahre, ziel: w.z[0] > 0 && w.s[0] >= w.z[0] ? 0 : ziel };
    },
    ergebnis: function (S, r) {
      var w = S.werte, n = w.j[0];
      return {
        haupt: ["Vermögen nach " + n + (n === 1 ? " Jahr" : " Jahren"), chf(r.kap)],
        warnung: "",
        werte: [["Selbst einbezahlt", chf(r.ein)], ["Ertrag nach Kosten", (r.kap < r.ein ? "\u2212" : "") + chf(Math.abs(r.kap - r.ein))], ["Kaufkraft heute", chf(r.real)]].concat(w.z[0] > 0 ? [["Sparziel " + chf(w.z[0]), r.ziel === null ? "nicht erreicht" : r.ziel === 0 ? "schon erreicht" : "erreicht im " + r.ziel + ". Jahr"]] : []),
        kurve: [{ j: 0, k: w.s[0], ein: w.s[0] }].concat(r.jahre),
        notiz: "Modellrechnung mit gleichbleibender Rendite und Einzahlung am Jahresende. In Wirklichkeit schwanken die Werte."
      };
    },
    blatt: function (S, r) {
      var b = new Blatt("Sparplaner", [30, 17, 17, 17, 17], "Modellrechnung, keine Prognose."), w = S.werte, z = {};
      function voll(a) { while (a.length < 5) { a.push({ v: "" }); } return a; }
      b.add("kopf", voll([{ v: "Angaben" }]));
      [["s", "Startbetrag (CHF)", "chf", 1], ["m", "Einzahlung pro Monat (CHF)", "chf", 1], ["e", "Einzahlung steigt pro Jahr", "pct", 100], ["r", "Rendite pro Jahr", "pct2", 100], ["k", "Kosten pro Jahr", "pct2", 100], ["t", "Teuerung pro Jahr", "pct2", 100]].forEach(function (f) {
        z[f[0]] = "$B$" + b.add("zeile", voll([{ v: f[1] }, { v: w[f[0]][0] / f[3], s: f[2], ein: true }]));
      });
      b.leer();
      b.add("kopf", ["Jahr", "Einzahlung", "Ertrag", "Vermögen", "Kaufkraft heute"].map(function (t, i) { return { v: t, rechts: i > 0 }; }));
      var a = b.add("zeile", [{ v: "Start" }, { v: w.s[0], s: "chf", f: z.s }, { v: 0, s: "chf" }, { v: w.s[0], s: "chf", f: z.s }, { v: w.s[0], s: "chf", f: z.s }]);
      r.jahre.forEach(function (y) {
        var i = a + y.j;
        b.add("zeile", [{ v: "Jahr " + y.j }, { v: y.p, s: "chf", f: z.m + "*12*(1+" + z.e + ")^" + (y.j - 1) }, { v: y.e, s: "chf", f: "D" + (i - 1) + "*(" + z.r + "-" + z.k + ")" }, { v: y.k, s: "chf", f: "D" + (i - 1) + "+C" + i + "+B" + i }, { v: y.k / Math.pow(1 + w.t[0] / 100, y.j), s: "chf", f: "D" + i + "/(1+" + z.t + ")^" + y.j }]);
      });
      var l = a + r.jahre.length;
      b.add("total", [{ v: "Total" }, { v: r.ein, s: "chf", f: "SUM(B" + a + ":B" + l + ")" }, { v: r.kap - r.ein, s: "chf", f: "SUM(C" + a + ":C" + l + ")" }, { v: r.kap, s: "chf", f: "D" + l }, { v: r.real, s: "chf", f: "E" + l }]);
      return b;
    }
  };

  // ---------- Oberfläche ----------
  var art = ort.getAttribute("data-planer"), plan = P[art], S = plan.start(), geaendert = false, ausgaben = {};
  var links = el("div", "pl__ein"), rechts = el("div", "pl__aus");
  ort.textContent = "";
  ort.appendChild(links);
  ort.appendChild(rechts);

  function zahlFeld(wert, name, o, setze) {
    var i = el("input", "pl__zahl");
    i.type = "text"; i.inputMode = "decimal"; i.autocomplete = "off";
    i.setAttribute("aria-label", name);
    function zeig(v) { i.value = v ? grp(String(v).split(".")[0]) + (String(v).split(".")[1] ? "." + String(v).split(".")[1] : "") : ""; i.placeholder = "0"; }
    zeig(wert);
    function grenzen(v) {
      if (o.ganz) { v = Math.round(v); }
      if (o.max !== undefined) { v = Math.min(v, o.max); }
      if (o.min !== undefined) { v = Math.max(v, o.min); }
      return Math.round(v * 100) / 100;
    }
    i.addEventListener("input", function () {
      var v = lies(i.value);
      if (v === null) { i.setAttribute("aria-invalid", "true"); return; }
      i.removeAttribute("aria-invalid");
      setze(grenzen(v));
      neu(true);
    });
    i.addEventListener("focus", function () { i.select(); });
    // Beim Verlassen schön formatieren. Was keine Zahl ist, bleibt rot markiert stehen.
    i.addEventListener("blur", function () { var v = lies(i.value); if (v !== null) { zeig(grenzen(v)); } });
    return i;
  }
  function auswahl(werte, wert, name, setze) {
    var s = el("select", "pl__wahl");
    s.setAttribute("aria-label", name);
    werte.forEach(function (w, i) { var o = el("option", "", w[1]); o.value = String(i); o.selected = w[0] === wert; s.appendChild(o); });
    s.addEventListener("change", function () { setze(werte[Number(s.value)][0]); neu(true); });
    return s;
  }

  function listenTeil(e, sec) {
    var ul = el("ul", "pl__liste" + (e.klassen ? " pl__liste--k" : "")), fuss = el("p", "pl__total");
    ausgaben["t_" + e.liste] = fuss;
    function zeile(z) {
      var li = el("li"), n = el("input", "pl__name");
      n.type = "text"; n.value = z.n; n.maxLength = 60; n.autocomplete = "off"; n.placeholder = "Bezeichnung";
      n.setAttribute("aria-label", e.titel + ", Bezeichnung");
      var b = zahlFeld(z.b, "", {}, function (v) { z.b = v; }), x = el("button", "pl__weg");
      function namen() { var t = z.n || e.neu; b.setAttribute("aria-label", t + ", " + e.einheit); x.setAttribute("aria-label", t + " entfernen"); if (k) { k.setAttribute("aria-label", t + ", Anlageklasse"); } }
      var k = e.klassen ? auswahl(e.klassen.map(function (c) { return [c, c]; }), z.k, "", function (v) { z.k = v; }) : null;
      n.addEventListener("input", function () { z.n = n.value; namen(); neu(true); });
      x.type = "button";
      x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>';
      x.addEventListener("click", function () {
        S[e.liste].splice(S[e.liste].indexOf(z), 1);
        li.remove();
        plus.focus();
        neu(true);
      });
      namen();
      li.appendChild(n);
      if (k) { li.appendChild(k); }
      li.appendChild(b);
      li.appendChild(x);
      ul.appendChild(li);
      return n;
    }
    S[e.liste].forEach(zeile);
    var plus = el("button", "pl__plus", "+ " + e.neu + " hinzufügen");
    plus.type = "button";
    plus.addEventListener("click", function () {
      var z = { n: "", b: 0, k: e.klassen ? e.klassen[0] : undefined };
      S[e.liste].push(z);
      zeile(z).focus();
      neu(true);
    });
    var unten = el("div", "pl__unten");
    unten.appendChild(plus);
    unten.appendChild(fuss);
    sec.appendChild(ul);
    sec.appendChild(unten);
  }

  function feldTeil(e, sec) {
    var zwei = !!e.spalten, box = el("div", "pl__felder" + (zwei ? " pl__felder--2" : ""));
    if (zwei) {
      var kopf = el("div", "pl__reihe pl__reihe--kopf");
      kopf.setAttribute("aria-hidden", "true");
      kopf.appendChild(el("span"));
      e.spalten.forEach(function (t) { kopf.appendChild(el("strong", "", t)); });
      box.appendChild(kopf);
    }
    e.reihen.forEach(function (f) {
      var r = el("div", "pl__reihe"), t = el("span", "pl__label", f.l);
      t.appendChild(el("small", "", f.u));
      r.appendChild(t);
      S[e.felder][f.k].forEach(function (v, i) {
        var name = f.l + ", " + f.u + (zwei ? ", " + e.spalten[i] : ""), setze = function (x) { S[e.felder][f.k][i] = x; };
        r.appendChild(f.wahl ? auswahl(f.wahl, v, name, setze) : zahlFeld(v, name, f, setze));
      });
      box.appendChild(r);
    });
    sec.appendChild(box);
  }

  function zielTeil(e, sec) {
    var tab = el("table", "pl__ziele"), kopf = el("tr"), tb = el("tbody");
    ["Klasse", "Heute", "Ziel in %", "Differenz"].forEach(function (t) { var th = el("th", "", t); th.scope = "col"; kopf.appendChild(th); });
    var th = el("thead"); th.appendChild(kopf); tab.appendChild(th);
    ausgaben.ziele = [];
    FREI.forEach(function (k, i) {
      var tr = el("tr"), h = el("th", "", k), ist = el("td"), z = el("td"), d = el("td");
      h.scope = "row";
      z.appendChild(zahlFeld(S.ziel.z[i], k + ", Ziel in Prozent", { max: 100 }, function (v) { S.ziel.z[i] = v; }));
      [h, ist, z, d].forEach(function (c) { tr.appendChild(c); });
      tb.appendChild(tr);
      ausgaben.ziele.push([ist, d]);
    });
    tab.appendChild(tb);
    sec.appendChild(tab);
    ausgaben.zielInfo = el("p", "pl__info");
    sec.appendChild(ausgaben.zielInfo);
  }

  function eingabenBauen() {
    links.textContent = "";
    ausgaben = {};
    plan.eingaben.forEach(function (e, i) {
      var sec = el("section", "pl__teil"), h = el("h2", "", e.titel);
      h.id = "pl-h" + i;
      sec.setAttribute("aria-labelledby", h.id);
      var kopf = el("div", "pl__kopf");
      kopf.appendChild(h);
      if (e.einheit) { kopf.appendChild(el("span", "", e.einheit)); }
      sec.appendChild(kopf);
      if (e.hilfe) { sec.appendChild(el("p", "pl__hilfe", e.hilfe)); }
      if (e.liste) { listenTeil(e, sec); } else if (e.felder) { feldTeil(e, sec); } else { zielTeil(e, sec); }
      links.appendChild(sec);
    });
  }

  // Ergebnis und Download
  var karte = el("section", "pl__erg"), inhalt = el("div"), lade = el("div", "pl__lade"), meldung = el("p", "pl__melde");
  karte.setAttribute("aria-label", "Ergebnis");
  karte.id = "ergebnis";
  meldung.setAttribute("role", "status");
  karte.appendChild(inhalt);
  lade.appendChild(el("h2", "", "Herunterladen als"));
  var reihe = el("div", "pl__knopfe");
  [["xlsx", "Excel"], ["pdf", "PDF"], ["csv", "CSV"]].forEach(function (f) {
    var b = el("button", f[0] === "xlsx" ? "btn" : "btn btn--ghost", f[1]);
    b.type = "button";
    b.addEventListener("click", function () {
      var d = new Date(), tag = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
      var name = plan.titel.toLowerCase().replace("ö", "oe") + "-" + tag + "." + f[0];
      window.S4F_EXPORT.laden(window.S4F_EXPORT[f[0]](plan.blatt(S, plan.rechne(S))), name);
      geaendert = false;
      meldung.textContent = name + " ist bereit.";
    });
    reihe.appendChild(b);
  });
  lade.appendChild(reihe);
  lade.appendChild(el("p", "pl__klein", "Die Excel-Datei rechnet weiter, wenn du Zahlen änderst. Auf dieser Seite wird nichts gespeichert."));
  lade.appendChild(meldung);
  karte.appendChild(lade);
  rechts.appendChild(karte);

  // Am Handy bleibt das wichtigste Ergebnis unten sichtbar
  var leiste = el("a", "pl__leiste"), leisteText = el("span"), leisteZahl = el("strong");
  leiste.href = "#ergebnis";
  leiste.appendChild(leisteText);
  leiste.appendChild(leisteZahl);
  ort.appendChild(leiste);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { leiste.classList.toggle("is-weg", e[0].isIntersecting || e[0].boundingClientRect.top < 0); }).observe(karte);
  }

  function balken(b) {
    var f = el("figure", "pl__balken");
    f.appendChild(el("figcaption", "", b.titel));
    var ul = el("ul"), max = Math.max.apply(null, b.teile.map(function (t) { return t[1]; }).concat([1]));
    b.teile.forEach(function (t) {
      var li = el("li"), z = el("div"), s = el("i");
      z.appendChild(el("span", "", t[0]));
      z.appendChild(el("span", "", num(t[1]) + " · " + pct(teil(t[1], b.von), 0)));
      s.style.width = Math.max(0, t[1] / max * 100) + "%";
      li.appendChild(z);
      li.appendChild(s);
      ul.appendChild(li);
    });
    f.appendChild(ul);
    return f;
  }

  // Zwei Linien: Vermögen und selbst Einbezahltes
  function kurve(daten) {
    var NS = "http://www.w3.org/2000/svg", B = 360, H = 200, l = 8, r = 8, o = 12, u = 24;
    var n = daten.length - 1, max = Math.max.apply(null, daten.map(function (d) { return Math.max(d.k, d.ein); }).concat([1]));
    function x(i) { return l + i / n * (B - l - r); }
    function y(v) { return H - u - v / max * (H - o - u); }
    function s(tag, a) { var e = document.createElementNS(NS, tag); Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); return e; }
    function pfad(k) { return daten.map(function (d, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(d[k]).toFixed(1); }).join(""); }
    var f = el("figure", "pl__kurve"), kopf = el("figcaption"), info = el("p", "pl__punkt");
    [["k", "Vermögen"], ["ein", "Selbst einbezahlt"]].forEach(function (t) { var e = el("span", "leg leg--" + t[0], t[1]); kopf.appendChild(e); });
    var svg = s("svg", { viewBox: "0 0 " + B + " " + H, role: "img", "aria-label": "Entwicklung über " + n + " Jahre: Vermögen " + chf(daten[n].k) + ", selbst einbezahlt " + chf(daten[n].ein) });
    svg.appendChild(s("line", { x1: l, x2: B - r, y1: y(0), y2: y(0), "class": "achse" }));
    svg.appendChild(s("path", { d: pfad("k") + "L" + x(n) + " " + y(0) + "L" + x(0) + " " + y(0) + "Z", "class": "flaeche" }));
    svg.appendChild(s("path", { d: pfad("ein"), "class": "linie linie--ein" }));
    svg.appendChild(s("path", { d: pfad("k"), "class": "linie linie--k" }));
    var strich = s("line", { y1: o, y2: y(0), "class": "strich" }), p1 = s("circle", { r: 4.5, "class": "pkt pkt--k" }), p2 = s("circle", { r: 4.5, "class": "pkt pkt--ein" });
    [strich, p2, p1].forEach(function (e) { svg.appendChild(e); });
    [[0, "Heute", "start"], [n, "Jahr " + n, "end"]].forEach(function (t) { var e = s("text", { x: x(t[0]), y: H - 6, "text-anchor": t[2] }); e.textContent = t[1]; svg.appendChild(e); });
    function zeig(i) {
      strich.setAttribute("x1", x(i)); strich.setAttribute("x2", x(i));
      p1.setAttribute("cx", x(i)); p1.setAttribute("cy", y(daten[i].k));
      p2.setAttribute("cx", x(i)); p2.setAttribute("cy", y(daten[i].ein));
      info.textContent = (i ? "Jahr " + i : "Heute") + ": " + chf(daten[i].k) + ", davon einbezahlt " + chf(daten[i].ein);
    }
    function zeiger(e) { var q = svg.getBoundingClientRect(); zeig(Math.max(0, Math.min(n, Math.round(((e.clientX - q.left) / q.width * B - l) / (B - l - r) * n)))); }
    svg.addEventListener("pointermove", zeiger);
    svg.addEventListener("pointerdown", zeiger);
    zeig(n);
    f.appendChild(kopf);
    f.appendChild(svg);
    f.appendChild(info);
    var det = el("details"), tab = el("table"), tb = el("tbody"), tk = el("thead"), kr = el("tr");
    det.appendChild(el("summary", "", "Alle Jahre als Tabelle"));
    ["Jahr", "Einbezahlt", "Vermögen"].forEach(function (t) { var th = el("th", "", t); th.scope = "col"; kr.appendChild(th); });
    tk.appendChild(kr); tab.appendChild(tk);
    daten.slice(1).forEach(function (d) { var tr = el("tr"); [d.j, num(d.ein), num(d.k)].forEach(function (v) { tr.appendChild(el("td", "", String(v))); }); tb.appendChild(tr); });
    tab.appendChild(tb);
    det.open = tabelleOffen;
    det.addEventListener("toggle", function () { tabelleOffen = det.open; });
    det.appendChild(tab);
    f.appendChild(det);
    return f;
  }
  var tabelleOffen = false;

  function neu(vonHand) {
    if (vonHand) { geaendert = true; meldung.textContent = ""; }
    var r = plan.rechne(S), e = plan.ergebnis(S, r);
    plan.eingaben.forEach(function (x) { if (x.liste) { ausgaben["t_" + x.liste].textContent = "Total " + num(summe(S[x.liste])); } });
    if (e.ziele) {
      e.ziele.reihen.forEach(function (z, i) {
        ausgaben.ziele[i][0].textContent = pct(z.ist, 0);
        ausgaben.ziele[i][1].textContent = e.ziele.voll ? (Math.round(z.diff) > 0 ? "+" : "") + num(z.diff) : "–";
      });
      ausgaben.zielInfo.textContent = e.ziele.voll ? "Plus heisst aufstocken, minus heisst abbauen." : "Deine Ziele ergeben " + num(e.ziele.summe, 1).replace(".0", "").replace(".", ",") + " %. Sie müssen zusammen 100 % ergeben.";
      ausgaben.zielInfo.classList.toggle("is-warn", !e.ziele.voll);
    }
    inhalt.textContent = "";
    inhalt.appendChild(el("h2", "pl__was", e.haupt[0]));
    inhalt.appendChild(el("p", "pl__gross", e.haupt[1]));
    if (e.warnung) { inhalt.appendChild(el("p", "pl__info is-warn", e.warnung)); }
    if (e.tabelle) {
      var t = el("table", "pl__vergl"), kopf = el("tr"), th = el("thead"), tb = el("tbody");
      e.tabelle.kopf.forEach(function (k) { kopf.appendChild(el(k ? "th" : "td", "", k)); });
      th.appendChild(kopf); t.appendChild(th);
      e.tabelle.reihen.forEach(function (z) { var tr = el("tr"); z.forEach(function (v, i) { tr.appendChild(el(i ? "td" : "th", "", v)); }); tb.appendChild(tr); });
      t.appendChild(tb);
      inhalt.appendChild(t);
    }
    var dl = el("dl", "pl__werte");
    e.werte.forEach(function (w) { var d = el("div"); d.appendChild(el("dt", "", w[0])); d.appendChild(el("dd", "", w[1])); dl.appendChild(d); });
    inhalt.appendChild(dl);
    if (e.kurve) { inhalt.appendChild(kurve(e.kurve)); }
    if (e.balken && e.balken.von > 0) { inhalt.appendChild(balken(e.balken)); }
    if (e.notiz) { inhalt.appendChild(el("p", "pl__klein", e.notiz)); }
    leisteText.textContent = e.haupt[0];
    leisteZahl.textContent = e.haupt[1];
  }

  // Beispielzahlen leeren oder zurückholen
  var oben = document.getElementById("planerStart");
  if (oben) {
    var satz = el("span", "", "Das sind Beispielzahlen. Überschreibe sie mit deinen eigenen."), wechsel = el("button", "pl__leeren", "Alles leeren");
    wechsel.type = "button";
    oben.appendChild(satz);
    oben.appendChild(wechsel);
    var istLeer = false;
    wechsel.addEventListener("click", function () {
      if (geaendert && !window.confirm("Deine Eingaben gehen verloren. Trotzdem weiter?")) { return; }
      S = plan.start();
      istLeer = !istLeer;
      if (istLeer) {
        Object.keys(S).forEach(function (k) { if (Array.isArray(S[k])) { S[k].forEach(function (z) { z.b = 0; }); } });
        if (S.werte) { S.werte = JSON.parse(JSON.stringify(plan.leer)); }
        if (S.ziel) { S.ziel = JSON.parse(JSON.stringify(plan.leer.ziel)); }
      }
      satz.textContent = istLeer ? "Trage deine Zahlen ein. Leere Felder zählen als null." : "Das sind Beispielzahlen. Überschreibe sie mit deinen eigenen.";
      wechsel.textContent = istLeer ? "Beispiel zeigen" : "Alles leeren";
      eingabenBauen();
      neu(false);
      geaendert = false;
    });
  }

  // Vor dem Schliessen warnen, wenn etwas eingetippt und noch nicht heruntergeladen ist
  window.addEventListener("beforeunload", function (e) { if (geaendert) { e.preventDefault(); e.returnValue = ""; } });

  eingabenBauen();
  neu(false);
})();
