# Skill4Future
Kompetenzen fürs Leben.

Gratis Lernplattform für junge Menschen (ca. 15–25) in der Schweiz am Übergang von der Schule in Beruf und Erwachsenenleben. «Was dir die Schule nicht beigebracht hat.»

## Grundsätze

- **Reine Lernbasis:** kein Login, kein Shop, keine Preise. Alle Inhalte sind gratis.
- **Keine Datenspeicherung:** keine Cookies, kein `localStorage`, kein Tracking, keine fremden Server (auch Schriften liegen lokal). Die Content-Security-Policy in `content/_rahmen.html` blockiert Verbindungen nach aussen und Formulare. Wer später etwas Externes einbindet, muss sie bewusst lockern und `datenschutz.html` anpassen.
- **Nur Bildung:** keine Anlage-, Steuer- oder Rechtsberatung.

## Aufbau der Plattform

Die Navigation hat vier Punkte: **Lernen, Testen, Planer, Vorlagen**.

1. **Lernen:** Startseite mit 7 Lernbereichen, zuerst die vier Geldthemen. Jeder Bereich hat eine Seite unter `lernen/` mit der Liste seiner Themen und eine eigene Farbe (unten in `assets/site.css`). Die Startseite hat eine Themensuche und eine Frage zum Ausprobieren.
2. **47 Themenseiten** als kurze Lektionen: Das Wichtigste ist sofort sichtbar, der Rest sind aufklappbare Schritte. Aufbau: Auf einen Blick, So funktioniert's, Beispiel, Häufige Fehler, Kurztest mit drei Fragen, Checkliste, Quellen
3. **Testen** (`test.html`): zehn zufällige Fragen aus einem Lernbereich oder gemischt, mit Erklärung zu jeder Antwort. Die Fragen stammen aus den Kurztests der Themen. `test.html?bereich=vorsorge` startet direkt.
4. **Planer** (`planer.html`): Budget, Lohn, Vermögen und Sparen direkt im Browser rechnen und als Excel (mit Formeln), PDF oder CSV herunterladen. Rechnung und Oberfläche stehen in `assets/planer.js`, die Dateien erstellt `assets/export.js`. Wer eine Rechnung ändert, muss auch die Excel-Formel im gleichen Planer (`blatt`) anpassen.
5. **Vorlagen:** Gratis-PDFs zum Ausdrucken

Zusätzlich gibt es den Einstiegs-Check (`einstieg.html`, verlinkt beim Test) und 7 Lernpfade (`pfade/`, verlinkt unter «Über uns»).

### Aufbau des Repositorys

| Pfad | Inhalt |
| --- | --- |
| `content/themen/*.md` | **Die Inhalte**, ein Markdown-Dokument pro Thema |
| `content/lernpfade.json` | Lernpfade und Aussagen des Einstiegs-Checks |
| `content/bereiche.json` | Lernbereiche der Startseite (`lernbereiche`) und Zuordnung der Themen (`bereiche`) |
| `content/seiten/*.html` | Startseite, Test, Einstieg, Planer, Vorlagen, Über uns, Datenschutz (nur der Inhalt) |
| `content/downloads/*.html` | Quellen der Gratis-PDFs. Nach einer Änderung im Browser öffnen und als PDF nach `downloads/` drucken (A4, ohne Ränder, mit Hintergrundgrafiken) |
| `downloads/*.pdf` | Gratis-Vorlagen. Das Repository ist öffentlich |
| `content/_rahmen.html` | Gemeinsamer Rahmen aller Seiten: Kopf, Menü, Fusszeile, Sicherheitsregeln |
| `content/_thema.html`, `content/_bereich.html`, `content/_pfad.html` | Vorlagen für Themen-, Bereichs- und Lernpfadseiten |
| `build.ps1` | Erzeugt alle Seiten sowie `assets/nodes.js` und `assets/fragen.js` und `assets/suche.js` aus `content/` |
| `*.html`, `lernen/`, `themen/`, `pfade/`, `assets/nodes.js`, `assets/fragen.js`, `assets/suche.js` | **Erzeugt, nicht von Hand bearbeiten** |
| `assets/*.css`, `assets/*.js` | Gestaltung und Funktionen (`rechner.js`: Rechner pro Thema-ID) |
| `assets/fonts/` | Schriften, lokal eingebunden (SIL Open Font License) |

### Design
Das Design stammt aus dem Claude-Design-Handoff (Logo-Blau `#164782`, Akzent Himmelblau `#4FA3E0`, Schriften League Spartan und Source Sans 3). Die Farben stehen als Variablen oben in `assets/site.css`. Himmelblau wird nie als Textfarbe auf Weiss verwendet, dafür gilt `#1F5F8F`.

### Inhalte ändern oder ergänzen

1. Datei in `content/themen/` bearbeiten oder eine neue anlegen (am einfachsten eine bestehende kopieren).
2. Aufbau einer Themendatei: Oben ein Kopfbereich zwischen `---`, danach Text.

```
---
id: saeule3a
bereich: vorsorge          # budget, versicherung, vorsorge, investition, allokation,
                           # persoenlichkeit, alltag oder beruf
titel: Säule 3a – gebundene Vorsorge
kurztitel: Säule 3a        # Kurze Beschriftung
icon: 🔒
reihenfolge: 3             # Position im Bereich
verwandt: etf, saeule2     # IDs verwandter Themen
vorlage: monatsbudget      # optional, Name eines PDF in downloads/
planer: budget             # optional, verlinkt planer-budget.html
video:                     # optional, YouTube-Link (wird als Link gezeigt, nicht eingebettet)
stand: Oktober 2026
---
Einleitungsabsatz (Kurz erklärt).

## Auf einen Blick
- Stichpunkt

## So funktioniert's
Text mit **Fettdruck**, Links wie [ETF](thema:etf) oder [Quelle](https://...).
```

3. Seiten neu erzeugen (Windows PowerShell, im Ordner des Repositorys):

```
powershell -ExecutionPolicy Bypass -File build.ps1
```

4. Änderungen committen und pushen. GitHub Pages veröffentlicht automatisch.

Überschriften, die mit "Auf einen Blick", "Beispiel", "Übung", "Kurztest", "Checkliste" oder "Quellen" beginnen, erhalten ihre besondere Darstellung. Tabellen werden mit `| a | b |` geschrieben, Checklisten mit `- [ ] Punkt`.

Jedes Thema braucht einen Kurztest mit genau drei Fragen, sonst bricht der Build ab. So sieht eine Frage aus (`+` richtig, `-` falsch, `=` Begründung):

```
## Kurztest
? Welche Zahl nimmst du für dein Budget?
+ Den Nettolohn
- Den Bruttolohn
= Nur der Nettolohn landet auf deinem Konto.
```

### Hinweise zu den Inhalten
Die Texte sind allgemeine Information und keine Anlage-, Steuer- oder Rechtsberatung. Zahlen wie Franchise, Säule-3a-Höchstbetrag oder BVG-Grenzen ändern sich in der Regel jährlich. Prüfe sie vor einer Veröffentlichung gegen die verlinkten Quellen und passe das Feld `stand` an.
