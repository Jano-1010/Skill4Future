import UIKit
import QuickLook
import Capacitor

/// Verbindet die Lernseiten (app/web/app.js) mit iOS: Teilen, Drucken und PDF-Ansicht.
/// Es werden keine Daten gespeichert oder verschickt.
@objc(S4FPlugin)
final class S4FPlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource {
    let identifier = "S4FPlugin"
    let jsName = "S4F"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "teilen", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "drucken", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pdf", returnType: CAPPluginReturnPromise)
    ]

    private var pdfDatei: URL?

    @objc func teilen(_ call: CAPPluginCall) {
        guard let adresse = call.getString("url"), let url = URL(string: adresse) else {
            call.reject("Adresse fehlt")
            return
        }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { return call.reject("Keine Ansicht") }
            let blatt = UIActivityViewController(activityItems: [url], applicationActivities: nil)
            // Auf dem iPad braucht das Blatt einen Ankerpunkt: oben rechts beim Knopf
            blatt.popoverPresentationController?.sourceView = vc.view
            blatt.popoverPresentationController?.sourceRect = CGRect(
                x: vc.view.bounds.maxX - 150, y: vc.view.safeAreaInsets.top + 50, width: 1, height: 1)
            vc.present(blatt, animated: true) { call.resolve() }
        }
    }

    @objc func drucken(_ call: CAPPluginCall) {
        let titel = call.getString("titel") ?? "Skill4Future"
        DispatchQueue.main.async {
            guard let webView = self.bridge?.webView else { return call.reject("Keine Ansicht") }
            let info = UIPrintInfo.printInfo()
            info.outputType = .general
            info.jobName = titel
            let druck = UIPrintInteractionController.shared
            druck.printInfo = info
            druck.printFormatter = webView.viewPrintFormatter()
            if UIDevice.current.userInterfaceIdiom == .pad {
                let mitte = CGRect(x: webView.bounds.midX, y: webView.bounds.midY, width: 1, height: 1)
                druck.present(from: mitte, in: webView, animated: true, completionHandler: nil)
            } else {
                druck.present(animated: true, completionHandler: nil)
            }
            call.resolve()
        }
    }

    @objc func pdf(_ call: CAPPluginCall) {
        // Nur Dateien aus dem mitgelieferten Ordner «downloads»
        guard let datei = call.getString("datei"), !datei.contains("/"),
              let url = Bundle.main.url(forResource: datei, withExtension: nil, subdirectory: "public/downloads") else {
            call.reject("PDF nicht gefunden")
            return
        }
        DispatchQueue.main.async {
            self.pdfDatei = url
            let ansicht = QLPreviewController()
            ansicht.dataSource = self
            self.bridge?.viewController?.present(ansicht, animated: true) { call.resolve() }
        }
    }

    func numberOfPreviewItems(in controller: QLPreviewController) -> Int { pdfDatei == nil ? 0 : 1 }

    func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem {
        (pdfDatei ?? Bundle.main.bundleURL) as NSURL
    }
}
