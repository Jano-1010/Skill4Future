import XCTest

/// Bedient die App wie eine Person und legt von jeder Station ein Bild ab.
final class AppUITests: XCTestCase {
    let app = XCUIApplication()

    override func setUp() {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(de-CH)", "-AppleLocale", "de_CH"]
        app.launch()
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
        warte(knopf, "Download-Knopf fehlt")
        knopf.tap()
        warte(app.navigationBars.matching(NSPredicate(format: "identifier CONTAINS 'monatsbudget'")).firstMatch,
              "PDF-Ansicht öffnet nicht")
        sleep(2)
        bild("5-pdf")
    }

    func testThemaTeilenUndDrucken() {
        warte(leiste("Themen"), "Leiste unten fehlt")
        leiste("Themen").tap()
        let thema = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH 'Budget'")).firstMatch
        warte(thema, "Thema Budget fehlt")
        for _ in 0..<12 where !thema.isHittable { app.swipeUp() }
        thema.tap()
        let teilen = app.webViews.buttons["Seite teilen"]
        warte(teilen, "Teilen-Knopf fehlt")
        sleep(1)
        bild("6-thema")

        let drucken = app.webViews.buttons["Drucken oder als PDF sichern"]
        for _ in 0..<25 where !drucken.isHittable { app.swipeUp() }
        drucken.tap()
        let druckTitel = app.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'druck' OR label CONTAINS[c] 'print'"))
        sleep(4)
        bild("7-drucken")
        XCTAssertGreaterThan(app.navigationBars.count + app.sheets.count, 0, "Druckansicht öffnet nicht: \(druckTitel.count)")
    }

    func testTeilen() {
        warte(leiste("Themen"), "Leiste unten fehlt")
        leiste("Themen").tap()
        let thema = app.webViews.links.matching(NSPredicate(format: "label BEGINSWITH 'Budget'")).firstMatch
        warte(thema, "Thema Budget fehlt")
        for _ in 0..<12 where !thema.isHittable { app.swipeUp() }
        thema.tap()
        let teilen = app.webViews.buttons["Seite teilen"]
        warte(teilen, "Teilen-Knopf fehlt")
        teilen.tap()
        // Je nach Gerät heisst das Blatt anders, «Kopieren» steht immer darin
        let blatt = app.descendants(matching: .any).matching(NSPredicate(
            format: "identifier == 'ActivityListView' OR label IN {'Kopieren', 'Copy'}")).firstMatch
        let offen = blatt.waitForExistence(timeout: 30)
        bild("8-teilen")
        XCTAssertTrue(offen, "Teilen-Blatt öffnet nicht: \(app.debugDescription.suffix(3000))")
    }
}
