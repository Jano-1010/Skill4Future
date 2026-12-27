import XCTest

/// Bedient die App wie eine Person und legt von jeder Station ein Bild ab.
final class AppUITests: XCTestCase {
    let app = XCUIApplication()
    /// Was der Test Schritt für Schritt gesehen hat, steht bei einem Fehler in der Meldung
    private var spur: [String] = []

    override func setUp() {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(de-CH)", "-AppleLocale", "de_CH"]
        app.launch()
        // Testrechner sind manchmal sehr langsam, darum hat der Start mehr Zeit als alles andere
        XCTAssertTrue(leiste("Start").waitForExistence(timeout: 90),
                      "App startet nicht: \(app.debugDescription.suffix(2000))")
    }

    private func bild(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }

    private func warte(_ e: XCUIElement, _ text: String) {
        XCTAssertTrue(e.waitForExistence(timeout: 20), text)
    }

    private func leiste(_ name: String) -> XCUIElement {
        app.webViews.links.matching(NSPredicate(format: "label == %@", name)).firstMatch
    }

    private func notiere(_ schritt: String, _ e: XCUIElement? = nil) {
        let seite = app.webViews.otherElements.matching(NSPredicate(format: "label CONTAINS 'Skill4Future'")).firstMatch
        let inhalt = seite.exists ? "\(seite.label) y=\(Int(seite.frame.minY))" : "keine Seite"
        let ziel = e.map { $0.exists ? " | Ziel '\($0.label.prefix(40))' \($0.frame)" : " | Ziel weg" } ?? ""
        spur.append("\(schritt): \(inhalt)\(ziel)")
    }

    /// Wartet, bis die Seite nicht mehr scrollt. Ein Tipp während des Scrollens hält iOS nur an.
    private func ruhig(_ e: XCUIElement) {
        var vorher = e.frame
        for _ in 0..<30 {
            usleep(400_000)
            let jetzt = e.frame
            if jetzt == vorher { return }
            vorher = jetzt
        }
    }

    /// Scrollt, bis das Element ganz über der Leiste unten steht. Sonst trifft der Tipp die Leiste.
    private func tippe(_ e: XCUIElement, _ text: String) {
        warte(e, text)
        let grenze = leiste("Start").frame.minY
        for _ in 0..<40 {
            ruhig(e)
            if e.isHittable && e.frame.maxY < grenze - 8 { break }
            let von = app.coordinate(withNormalizedOffset: CGVector(dx: 0.4, dy: 0.65))
            von.press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.4, dy: 0.4)))
        }
        XCTAssertLessThan(e.frame.maxY, grenze, text + " (liegt unter der Leiste)")
        notiere("vor dem Tippen, Leiste ab \(Int(grenze))", e)
        e.tap()
        notiere("nach dem Tippen")
    }

    func testLeisteUndSeiten() {
        warte(leiste("Vorlagen"), "Leiste unten fehlt")
        sleep(2)
        bild("1-start")
        leiste("Themen").tap()
        sleep(2)
        bild("2-themen")
        leiste("Einstieg").tap()
        warte(app.webViews.buttons.element(boundBy: 3), "Einstiegs-Check fehlt")
        sleep(1)
        bild("3-einstieg")
        leiste("Vorlagen").tap()
        warte(app.webViews.staticTexts["Gratis-Vorlagen zum Ausdrucken"], "Vorlagen fehlen")
        bild("4-vorlagen")
    }

    func testPdfOeffnen() {
        warte(leiste("Vorlagen"), "Leiste unten fehlt")
        leiste("Vorlagen").tap()
        let knopf = app.webViews.links.matching(NSPredicate(format: "label CONTAINS 'erunterladen'")).firstMatch
        tippe(knopf, "Download-Knopf fehlt")
        warte(app.navigationBars.matching(NSPredicate(format: "identifier CONTAINS 'monatsbudget'")).firstMatch,
              "PDF-Ansicht öffnet nicht")
        sleep(2)
        bild("5-pdf")
    }

    func testThemaTeilenUndDrucken() {
        warte(leiste("Themen"), "Leiste unten fehlt")
        leiste("Themen").tap()
        notiere("nach Themen")
        let thema = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH 'Budget'")).firstMatch
        tippe(thema, "Thema Budget fehlt")
        let teilen = app.webViews.buttons["Seite teilen"]
        XCTAssertTrue(teilen.waitForExistence(timeout: 30), "Teilen-Knopf fehlt. \(spur.joined(separator: " // "))")
        sleep(1)
        bild("6-thema")

        let drucken = app.webViews.buttons["Drucken oder als PDF sichern"]
        tippe(drucken, "Druck-Knopf fehlt")
        let druckTitel = app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'druck' OR label CONTAINS[c] 'print'"))
        sleep(4)
        bild("7-drucken")
        XCTAssertGreaterThan(app.navigationBars.count + app.sheets.count, 0, "Druckansicht öffnet nicht: \(druckTitel.count)")
    }

    func testTeilen() {
        warte(leiste("Themen"), "Leiste unten fehlt")
        leiste("Themen").tap()
        notiere("nach Themen")
        let thema = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH 'Budget'")).firstMatch
        tippe(thema, "Thema Budget fehlt")
        let teilen = app.webViews.buttons["Seite teilen"]
        XCTAssertTrue(teilen.waitForExistence(timeout: 30), "Teilen-Knopf fehlt. \(spur.joined(separator: " // "))")
        teilen.tap()
        // Je nach Gerät heisst das Blatt anders, «Kopieren» steht immer darin
        let blatt = app.descendants(matching: .any).matching(NSPredicate(
            format: "identifier == 'ActivityListView' OR label IN {'Kopieren', 'Copy'}")).firstMatch
        let offen = blatt.waitForExistence(timeout: 30)
        bild("8-teilen")
        XCTAssertTrue(offen, "Teilen-Blatt öffnet nicht: \(app.debugDescription.suffix(3000))")
    }
}
