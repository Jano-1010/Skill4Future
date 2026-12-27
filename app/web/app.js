/* Nur in der App: verbindet die Lernseiten mit den iPhone-Funktionen Teilen, Drucken und PDF-Ansicht. */
(function () {
  "use strict";
  var WEB = "https://jano-1010.github.io/Skill4Future/";
  var pfad = location.pathname.replace(/^\//, "") || "index.html";
  var root = pfad.indexOf("/") > -1 ? "../" : "";

  function nativ(name, daten) {
    if (!window.Capacitor || !window.Capacitor.nativePromise) { return; }
    window.Capacitor.nativePromise("S4F", name, daten || {}).catch(function () { /* abgebrochen */ });
  }

  // window.print() macht in einer App nichts, darum über iOS drucken
  window.print = function () { nativ("drucken", { titel: document.title }); };

  // PDF in der iOS-Ansicht öffnen, von dort drucken, sichern oder teilen
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href]") : null;
    if (!a || a.host !== location.host || !/\.pdf$/.test(a.pathname)) { return; }
    e.preventDefault();
    e.stopPropagation();
    nativ("pdf", { datei: a.pathname.split("/").pop() });
  }, true);

  // Thema oder Lernpfad teilen (Adresse der Website)
  // Der Kopfbereich .head-r entsteht in theme.js erst bei DOMContentLoaded
  document.addEventListener("DOMContentLoaded", function () {
    var right = document.querySelector(".head-r");
    if (!right || !root) { return; }
    var t = document.createElement("button");
    t.type = "button";
    t.className = "app-teilen";
    t.setAttribute("aria-label", "Seite teilen");
    t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"></path></svg>';
    t.addEventListener("click", function () { nativ("teilen", { titel: document.title, url: WEB + pfad }); });
    right.insertBefore(t, right.firstChild);
  });

  // Leiste unten
  var punkte = [
    ["Start", "index.html", '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"></path>'],
    ["Einstieg", "einstieg.html", '<circle cx="12" cy="12" r="9"></circle><path d="M15.5 8.5l-2 5-5 2 2-5z"></path>'],
    ["Themen", "index.html#alle", '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"></path>'],
    ["Vorlagen", "downloads.html", '<path d="M6 2h8l5 5v15H6zM14 2v5h5M9 13h7M9 17h7"></path>']
  ];
  var nav = document.createElement("nav");
  nav.className = "app-leiste";
  nav.setAttribute("aria-label", "Hauptbereiche");
  nav.innerHTML = punkte.map(function (p) {
    return '<a href="' + root + p[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + p[2] + "</svg>" + p[0] + "</a>";
  }).join("");
  document.body.appendChild(nav);

  function markiere() {
    var aktiv = root || (pfad === "index.html" && location.hash === "#alle") ? 2
      : pfad === "index.html" ? 0 : pfad === "einstieg.html" ? 1 : pfad === "downloads.html" ? 3 : -1;
    Array.prototype.forEach.call(nav.children, function (a, i) {
      if (i === aktiv) { a.setAttribute("aria-current", "page"); } else { a.removeAttribute("aria-current"); }
    });
  }
  markiere();
  window.addEventListener("hashchange", markiere);
  nav.addEventListener("click", function (e) {
    // «Start» auf der Startseite: nach oben statt neu laden
    if (pfad === "index.html" && e.target.closest("a") === nav.firstChild) {
      e.preventDefault();
      history.replaceState(null, "", location.pathname + location.search);
      window.scrollTo({ top: 0 });
      markiere();
    }
  });
})();
