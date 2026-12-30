/* Dateien direkt im Browser erstellen: Excel, PDF und CSV. Es wird nichts übertragen oder gespeichert.
   Eingabe ist ein «Blatt»: { titel, breiten, zeilen }. Eine Zeile hat eine Art und Zellen,
   eine Zelle einen Wert v, eine Zahlenform s (chf, rp, pct, pct2, zahl) und für Excel eine Formel f. */
(function () {
  "use strict";

  // ---------- Hilfen ----------
  function xml(s) {
    return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function grp(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, "'"); }
  function text(c) {
    if (c.v === "" || c.v === null || c.v === undefined) { return ""; }
    if (typeof c.v !== "number") { return String(c.v); }
    var proz = c.s === "pct" || c.s === "pct2", d = c.s === "rp" || c.s === "pct2" ? 2 : proz ? 1 : 0, w = proz ? c.v * 100 : c.v;
    var t = Math.abs(w).toFixed(d);
    var minus = w < 0 && Number(t) !== 0 ? "-" : "";
    var p = t.split(".");
    return minus + (c.s === "zahl" ? p[0] : grp(p[0])) + (p[1] ? (proz ? "," : ".") + p[1] : "") + (proz ? " %" : "");
  }
  function spalte(i) { return String.fromCharCode(65 + i); }

  // ---------- ZIP ohne Kompression ----------
  var tab = [];
  for (var n = 0; n < 256; n++) {
    var c0 = n;
    for (var k = 0; k < 8; k++) { c0 = c0 & 1 ? 0xEDB88320 ^ (c0 >>> 1) : c0 >>> 1; }
    tab[n] = c0 >>> 0;
  }
  function crc(b) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < b.length; i++) { c = tab[(c ^ b[i]) & 255] ^ (c >>> 8); }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function zip(dateien) {
    var enc = new TextEncoder(), teile = [], verz = [], pos = 0, anz = 0, vlen = 0;
    function kopf(sig, felder) {
      var len = 4, i;
      for (i = 0; i < felder.length; i++) { len += felder[i][1]; }
      var b = new Uint8Array(len), d = new DataView(b.buffer), p = 4;
      d.setUint32(0, sig, true);
      felder.forEach(function (f) { if (f[1] === 2) { d.setUint16(p, f[0], true); } else { d.setUint32(p, f[0], true); } p += f[1]; });
      return b;
    }
    Object.keys(dateien).forEach(function (name) {
      var nb = enc.encode(name), db = enc.encode(dateien[name]), c = crc(db);
      // Version, Kennzeichen (UTF-8), Methode 0, Zeit, Datum (1.1.1980), Prüfsumme, Grössen, Namenslänge, Extra
      var gem = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [33, 2], [c, 4], [db.length, 4], [db.length, 4], [nb.length, 2], [0, 2]];
      var lk = kopf(0x04034b50, gem);
      var vk = kopf(0x02014b50, [[20, 2]].concat(gem, [[0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]]));
      teile.push(lk, nb, db);
      verz.push(vk, nb);
      pos += lk.length + nb.length + db.length;
      vlen += vk.length + nb.length;
      anz++;
    });
    return teile.concat(verz, [kopf(0x06054b50, [[0, 2], [0, 2], [anz, 2], [anz, 2], [vlen, 4], [pos, 4], [0, 2]])]);
  }

  // ---------- Excel ----------
  // Zellformate: Schrift (0 normal, 1 fett, 2 Titel, 3 grau), Füllung (0 keine, 2 Kopf, 3 Eingabe, 4 Total)
  var FORMATE = [], INDEX = {};
  function stil(zahl, schrift, fuell, rechts) {
    var key = [zahl, schrift, fuell, !!rechts].join("|");
    if (INDEX[key] === undefined) { INDEX[key] = FORMATE.length; FORMATE.push([zahl, schrift, fuell, rechts]); }
    return INDEX[key];
  }
  function xlsx(blatt) {
    FORMATE = []; INDEX = {}; stil(0, 0, 0);
    var NUM = { chf: 3, rp: 4, pct: 164, pct2: 10, zahl: 1 }, wahl = [];
    var zeilen = blatt.zeilen.map(function (z, i) {
      var r = i + 1;
      var zellen = z.zellen.map(function (c, j) {
        var ref = spalte(j) + r;
        var schrift = z.art === "titel" ? 2 : z.art === "text" ? 3 : z.art === "kopf" || z.art === "total" ? 1 : 0;
        var fuell = z.art === "kopf" ? 2 : z.art === "total" ? 4 : c.ein ? 3 : 0;
        var s = stil(NUM[c.s] || 0, schrift, fuell, c.rechts);
        if (c.wahl) { wahl.push([ref, c.wahl]); }
        if (c.f) { return '<c r="' + ref + '" s="' + s + '"' + (typeof c.v === "number" ? "" : ' t="str"') + "><f>" + xml(c.f) + "</f><v>" + xml(c.v) + "</v></c>"; }
        if (typeof c.v === "number") { return '<c r="' + ref + '" s="' + s + '"><v>' + c.v + "</v></c>"; }
        if (!c.v) { return '<c r="' + ref + '" s="' + s + '"/>'; }
        return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + xml(c.v) + "</t></is></c>";
      }).join("");
      return '<row r="' + r + '"' + (z.art === "titel" ? ' ht="26" customHeight="1"' : "") + ">" + zellen + "</row>";
    }).join("");
    var kopf = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
    var rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", pak = "http://schemas.openxmlformats.org/package/2006/";
    function farbe(h) { return '<fill><patternFill patternType="solid"><fgColor rgb="FF' + h + '"/><bgColor indexed="64"/></patternFill></fill>'; }
    var art = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    var dv = wahl.length ? '<dataValidations count="' + wahl.length + '">' + wahl.map(function (w) {
      return '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + w[0] + '"><formula1>' + xml('"' + w[1].join(",") + '"') + "</formula1></dataValidation>";
    }).join("") + "</dataValidations>" : "";
    return new Blob(zip({
      "[Content_Types].xml": kopf + '<Types xmlns="' + pak + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + art + 'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + art + 'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="' + art + 'styles+xml"/></Types>',
      "_rels/.rels": kopf + '<Relationships xmlns="' + pak + 'relationships"><Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      "xl/workbook.xml": kopf + "<workbook " + ns + ' xmlns:r="' + rel + '"><sheets><sheet name="' + xml(blatt.titel) + '" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>',
      "xl/_rels/workbook.xml.rels": kopf + '<Relationships xmlns="' + pak + 'relationships"><Relationship Id="rId1" Type="' + rel + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + rel + '/styles" Target="styles.xml"/></Relationships>',
      "xl/styles.xml": kopf + "<styleSheet " + ns + '><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0%"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FF164782"/><name val="Calibri"/></font><font><sz val="10"/><color rgb="FF5A6474"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + farbe("CBD9EC") + farbe("FFF8E1") + farbe("EAF0F8") + '</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="' + FORMATE.length + '">' + FORMATE.map(function (f) {
        return '<xf numFmtId="' + f[0] + '" fontId="' + f[1] + '" fillId="' + f[2] + '" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"' + (f[3] ? ' applyAlignment="1"><alignment horizontal="right"/></xf>' : "/>");
      }).join("") + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
      "xl/worksheets/sheet1.xml": kopf + "<worksheet " + ns + '><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>' + blatt.breiten.map(function (b, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + b + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>" + zeilen + "</sheetData>" + dv + '<pageMargins left="0.6" right="0.6" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" fitToHeight="0"/></worksheet>'
    }), { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }

  // ---------- CSV (Strichpunkt und BOM, damit Excel Umlaute und Spalten richtig liest) ----------
  function csv(blatt) {
    return new Blob(["\ufeff" + druckbar(blatt).map(function (z) {
      return z.zellen.map(function (c) {
        var t = typeof c.v === "number" ? (/^pct/.test(c.s) ? (c.v * 100).toFixed(c.s === "pct" ? 1 : 2) + "%" : String(Math.round(c.v * 100) / 100)) : String(c.v || "");
        // Text, der wie eine Formel beginnt, soll nicht ausgeführt werden
        if (typeof c.v !== "number" && /^[=+\-@\t]/.test(t)) { t = "'" + t; }
        return /[";\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
      }).join(";");
    }).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
  }
  function druckbar(blatt) { return blatt.zeilen.filter(function (z) { return !z.reserve; }); }

  // ---------- PDF (A4, eingebaute Schrift Helvetica) ----------
  var BREIT = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  var WIN = { "\u20ac": 128, "\u2026": 133, "\u2018": 145, "\u2019": 146, "\u201c": 147, "\u201d": 148, "\u2022": 149, "\u2013": 150, "\u2014": 151, "\u2212": 45, "\u202f": 32, "\u00a0": 32 };
  function bytes(s) {
    var out = [];
    Array.from(String(s).normalize("NFC")).forEach(function (z) {
      var c = z.codePointAt(0);
      if (WIN[z]) { out.push(WIN[z]); return; }
      if ((c >= 32 && c < 127) || (c >= 161 && c < 256)) { out.push(c); return; }
      var b = z.normalize("NFD").charCodeAt(0);
      out.push(b >= 32 && b < 127 ? b : 63);
    });
    return out;
  }
  function breite(b, g, fett) {
    var w = 0;
    b.forEach(function (c) {
      var x = BREIT[c - 32];
      if (c > 126) { x = c < 192 ? 556 : c < 224 ? 722 : 556; }
      // Fette Buchstaben sind etwas breiter, Ziffern gleich breit
      w += fett && !(c >= 48 && c <= 57) && c !== 46 && c !== 32 ? x + 50 : x;
    });
    return w * g / 1000;
  }
  function pdf(blatt) {
    var B = 595.28, H = 841.89, L = 48, R = B - 48, seiten = [], s, y;
    var sum = blatt.breiten.reduce(function (a, b) { return a + b; }, 0), xs = [L];
    blatt.breiten.forEach(function (b, i) { xs.push(xs[i] + b / sum * (R - L)); });
    function z(v) { return v.toFixed(2); }
    function rect(x, yy, w, h, rgb) { s.push(rgb + " rg " + z(x) + " " + z(yy) + " " + z(w) + " " + z(h) + " re f"); }
    function schreibe(b, x, yy, g, fett, rgb) {
      s.push("BT " + rgb + " rg /F" + (fett ? 2 : 1) + " " + g + " Tf " + z(x) + " " + z(yy) + " Td <" + b.map(function (c) { return (c < 16 ? "0" : "") + c.toString(16); }).join("") + "> Tj ET");
    }
    var BLAU = "0.086 0.278 0.51", TEXT = "0.059 0.106 0.176", GRAU = "0.353 0.392 0.455";
    function seite() {
      s = []; seiten.push(s);
      schreibe(bytes("SKILL4FUTURE"), L, H - 44, 10, true, BLAU);
      rect(L, H - 52, R - L, 1, BLAU);
      y = H - 74;
    }
    function umbruch(t, max, g, fett) {
      var zeilen = [], akt = [];
      String(t).split(/\s+/).forEach(function (wort) {
        var b = bytes(wort), test = akt.length ? akt.concat([32], b) : b;
        if (akt.length && breite(test, g, fett) > max) { zeilen.push(akt); test = b; }
        while (breite(test, g, fett) > max && test.length > 1) {
          var n = test.length;
          while (n > 1 && breite(test.slice(0, n), g, fett) > max) { n--; }
          zeilen.push(test.slice(0, n)); test = test.slice(n);
        }
        akt = test;
      });
      zeilen.push(akt);
      return zeilen;
    }
    seite();
    var kopf = null, alle = druckbar(blatt);
    alle.forEach(function (r, i) {
      if (r.art === "leer") { y -= 10; kopf = null; return; }
      var g = r.art === "titel" ? 20 : 10, fett = r.art !== "zeile" && r.art !== "text", ganz = r.art === "titel" || r.art === "text";
      var zeilen = r.zellen.map(function (c, j) { return umbruch(text(c), ganz ? R - L : xs[j + 1] - xs[j] - 12, g, fett); });
      var n = Math.max.apply(null, zeilen.map(function (a) { return a.length; })), h = n * g * 1.25 + (ganz ? 4 : 7);
      // Tabellen, die auf eine Seite passen, nicht trennen
      var folgt = 0;
      if (r.art === "kopf") {
        for (var q = i + 1; alle[q] && alle[q].art !== "leer"; q++) { folgt += 20; }
        if (folgt > H - 180) { folgt = 40; }
      }
      if (y - h - folgt < 62) {
        var k = kopf;
        seite();
        if (k && r.art !== "kopf") { zeichne(k.r, k.zeilen, k.h, 10, true, false); }
      }
      if (r.art === "kopf") { kopf = { r: r, zeilen: zeilen, h: h }; }
      zeichne(r, zeilen, h, g, fett, ganz);
      if (r.art === "zeile" && alle[i + 1] && alle[i + 1].art === "zeile") { rect(L, y, R - L, 0.4, "0.867 0.89 0.922"); }
    });
    function zeichne(r, zeilen, h, g, fett, ganz) {
      if (r.art === "kopf") { rect(L, y - h, R - L, h, "0.796 0.851 0.925"); }
      if (r.art === "total") { rect(L, y - h, R - L, h, "0.918 0.941 0.973"); }
      r.zellen.forEach(function (c, j) {
        var rechts = !ganz && (typeof c.v === "number" || c.rechts);
        zeilen[j].forEach(function (b, m) {
          schreibe(b, ganz ? L : rechts ? xs[j + 1] - 6 - breite(b, g, fett) : xs[j] + 6, y - g - (ganz ? 0 : 3) - m * g * 1.25, g, fett, r.art === "titel" ? BLAU : r.art === "text" ? GRAU : TEXT);
        });
      });
      y -= h;
    }
    seiten.forEach(function (q, i) {
      s = q;
      schreibe(bytes("Erstellt mit Skill4Future. Allgemeine Information, keine Beratung."), L, 36, 8, false, GRAU);
      var b = bytes("Seite " + (i + 1) + " von " + seiten.length);
      schreibe(b, R - breite(b, 8, false), 36, 8, false, GRAU);
    });
    // Objekte: 1 Katalog, 2 Seitenbaum, 3 und 4 Schriften, 5 Angaben, danach Seite und Inhalt im Wechsel
    var obj = ["<</Type/Catalog/Pages 2 0 R/Lang(de-CH)>>",
      "<</Type/Pages/Count " + seiten.length + "/Kids[" + seiten.map(function (q, i) { return (6 + i * 2) + " 0 R"; }).join(" ") + "]>>",
      "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>",
      "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>",
      "<</Title<" + bytes(blatt.titel).map(function (c) { return (c < 16 ? "0" : "") + c.toString(16); }).join("") + ">/Producer(Skill4Future)>>"];
    seiten.forEach(function (q, i) {
      var inh = q.join("\n");
      obj.push("<</Type/Page/Parent 2 0 R/MediaBox[0 0 " + B + " " + H + "]/Resources<</Font<</F1 3 0 R/F2 4 0 R>>>>/Contents " + (7 + i * 2) + " 0 R>>");
      obj.push("<</Length " + inh.length + ">>\nstream\n" + inh + "\nendstream");
    });
    var aus = "%PDF-1.4\n", orte = [];
    obj.forEach(function (o, i) { orte.push(aus.length); aus += (i + 1) + " 0 obj\n" + o + "\nendobj\n"; });
    var start = aus.length;
    aus += "xref\n0 " + (obj.length + 1) + "\n0000000000 65535 f \n" + orte.map(function (o) { return ("000000000" + o).slice(-10) + " 00000 n \n"; }).join("") +
      "trailer\n<</Size " + (obj.length + 1) + "/Root 1 0 R/Info 5 0 R>>\nstartxref\n" + start + "\n%%EOF";
    return new Blob([aus], { type: "application/pdf" });
  }

  function laden(blob, name) {
    var a = document.createElement("a"), u = URL.createObjectURL(blob);
    a.href = u; a.download = name; a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 60000);
  }

  window.S4F_EXPORT = { xlsx: xlsx, pdf: pdf, csv: csv, laden: laden };
})();
