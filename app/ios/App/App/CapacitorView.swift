import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        HauptViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

final class HauptViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(S4FPlugin())
        // Mit Wischen vom Rand zurück, wie in jeder iPhone-App
        webView?.allowsBackForwardNavigationGestures = true
        // Kein weisses Aufblitzen im Dunkelmodus
        let papier = UIColor { $0.userInterfaceStyle == .dark
            ? UIColor(red: 11 / 255, green: 20 / 255, blue: 36 / 255, alpha: 1)
            : UIColor(red: 245 / 255, green: 247 / 255, blue: 250 / 255, alpha: 1) }
        webView?.isOpaque = false
        webView?.backgroundColor = papier
        webView?.scrollView.backgroundColor = papier
    }
}
