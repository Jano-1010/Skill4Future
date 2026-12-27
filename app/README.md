# Skill4Future als iPhone- und iPad-App

Die App enthält eine Kopie der Website und läuft ohne Internet. Inhalte werden nur an einem Ort gepflegt, in `content/`.

## Was die App zusätzlich kann

| Funktion | Datei |
|---|---|
| Leiste unten: Start, Einstieg, Themen, Vorlagen | `web/app.js`, `web/app.css` |
| Thema teilen, Seite drucken, PDF ansehen | `ios/App/App/S4FPlugin.swift` |
| Mit Wischen zurück | `ios/App/App/CapacitorView.swift` |

## Nach einer Änderung an der Website

1. Im Hauptordner `build.ps1` ausführen.
2. Hier `npm ci` (nur beim ersten Mal) und `npm run ios`.
3. Auf dem Mac mit `npm run xcode` öffnen und starten. Nötig sind Node 24 und Xcode 27.

Ohne Mac: Jeder Pull Request baut die App auf GitHub, bedient sie auf iPhone und iPad im Simulator und legt Bilder davon ab (Actions, «iOS-App»).

## Regeln

- Die App speichert und verschickt nichts. Keine Statistik- oder Werbepakete einbauen.
- Kein Hinweis und kein Link in der App auf Unterlagen, die ausserhalb gekauft werden (Apple-Richtlinie 3.1.1). Verkauft wird nur auf der Website oder direkt an Betriebe.
- Die Kennung `ch.skill4future.app` lässt sich nach dem ersten Hochladen zu Apple nicht mehr ändern.

## Vor der Veröffentlichung

- [ ] Apple Developer Program (99 USD pro Jahr, Verkäufername ist bei Privatpersonen der amtliche Name)
- [ ] Impressum und Support-Seite mit Kontakt (Richtlinie 1.5)
- [ ] Datenschutzerklärung um die App ergänzen
- [ ] Beschreibung, Schlagwörter und Store-Bilder
- [ ] Signieren und über TestFlight auf echten Geräten prüfen
