# Skill4Future
Kompetenzen fürs Leben.

Gratis Lernplattform für junge Menschen (ca. 15–25) in der Schweiz am Übergang von der Schule in Beruf und Erwachsenenleben. «Was dir die Schule nicht beigebracht hat.»

Website: https://jano-1010.github.io/Skill4Future/

## Grundsätze

- **Reine Lernbasis:** kein Login, kein Shop, keine Preise. Verkauf und Angebote laufen getrennt, ausserhalb dieses Repositorys.
- **Keine Datenspeicherung:** keine Cookies, kein `localStorage`, kein Tracking, keine fremden Server (auch Schriften liegen lokal). Die Content-Security-Policy in `content/_rahmen.html` blockiert Verbindungen nach aussen und Formulare. Wer später etwas Externes einbindet, muss sie bewusst lockern und `datenschutz.html` anpassen.
- **Nur Bildung:** keine Anlage-, Steuer- oder Rechtsberatung.

## Aufbau der Plattform

1. **Einstieg:** Check mit 12 Aussagen und Punktzahl (`einstieg.html`) oder direkte Wahl der Situation
2. **Lernpfade:** 7 Situationen, zum Beispiel «Mein erster Lohn» oder «Versicherungs-Cockpit». Der Pfad steht nur in der Adresse (`?pfad=...`).
3. **Vier Bereiche:** Geld (mit 5 Untergruppen), Ich, Alltag, Beruf
4. **47 Themenseiten:** Auf einen Blick, So funktioniert's, Beispiel, Häufige Fehler, Checkliste, Quellen. Die 19 Themen vom Dezember 2026 haben zusätzlich Übung und Kurztest.

### Aufbau des Repositorys

| Pfad | Inhalt |
| --- | --- |
| `content/themen/*.md` | **Die Inhalte**, ein Markdown-Dokument pro Thema |
| `content/lernpfade.json` | Lernpfade und Aussagen des Einstiegs-Checks |
| `content/bereiche.json` | Hauptbereiche und Untergruppen |
| `content/seiten/*.html` | Startseite, Einstieg, Gratis-Vorlagen, Über uns, Datenschutz (nur der Inhalt) |
| `content/downloads/*.html` | Quellen der Gratis-PDFs. Nach einer Änderung im Browser öffnen und als PDF nach `downloads/` drucken (A4, ohne Ränder, mit Hintergrundgrafiken) |
| `downloads/*.pdf` | Gratis-Vorlagen. **Bezahlte Unterlagen nie hier ablegen**, das Repository ist öffentlich |
| `app/` | iPhone- und iPad-App mit einer Kopie der Website, siehe [app/README.md](app/README.md) |
| `content/_rahmen.html` | Gemeinsamer Rahmen aller Seiten: Kopf, Menü, Fusszeile, Sicherheitsregeln |
| `content/_thema.html`, `content/_pfad.html` | Vorlagen für Themen- und Lernpfadseiten |
| `build.ps1` | Erzeugt alle Seiten und `assets/nodes.js` aus `content/` |
| `*.html`, `themen/`, `pfade/`, `assets/nodes.js` | **Erzeugt, nicht von Hand bearbeiten** |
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
kurztitel: Säule 3a        # Beschriftung im Netz
icon: 🔒
reihenfolge: 3             # Position im Bereich
verwandt: etf, saeule2     # IDs verwandter Themen
vorlage: monatsbudget      # optional, Name eines PDF in downloads/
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

Ein Kurztest sieht so aus (`+` richtig, `-` falsch, `=` Begründung):

```
## Kurztest
? Welche Zahl nimmst du für dein Budget?
+ Den Nettolohn
- Den Bruttolohn
= Nur der Nettolohn landet auf deinem Konto.
```

### Hinweise zu den Inhalten
Die Texte sind allgemeine Information und keine Anlage-, Steuer- oder Rechtsberatung. Zahlen wie Franchise, Säule-3a-Höchstbetrag oder BVG-Grenzen ändern sich in der Regel jährlich. Prüfe sie vor einer Veröffentlichung gegen die verlinkten Quellen und passe das Feld `stand` an.
