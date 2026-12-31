import SwiftUI
import WebKit
import UniformTypeIdentifiers

@MainActor final class LabBrowser: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate {
    let view: WKWebView
    let site: LabSite
    private var observers = [NSKeyValueObservation]()
    private let bridge = SiteBridge()
    private var lastPage: URL?
    private var didAttemptRecovery = false
    private var started = false

    // The macOS sandbox requires network.client for the WebKit subprocesses
    // even for loadFileURL. Web pages themselves may only read local assets.
    private var filtered = false
    private var preparing = false
    private var nextPage: URL?

    private func prepareLocalOnly() {
        guard !preparing else { return }
        preparing = true
        let block = #"[{"trigger":{"url-filter":"^https?://"},"action":{"type":"block"}},{"trigger":{"url-filter":"^wss?://"},"action":{"type":"block"}}]"#
        WKContentRuleListStore.default().compileContentRuleList(
            forIdentifier: "PhysicsLabLocalResources", encodedContentRuleList: block
        ) { [weak self] rule, _ in
            guard let self else { return }
            preparing = false
            guard let rule else { missing = true; return }
            view.configuration.userContentController.add(rule)
            filtered = true
            if let local = nextPage {
                nextPage = nil
                open(local)
            }
        }
    }


    @Published var back = false
    @Published var forward = false
    @Published var publicURL: URL?
    @Published var download: LabExport?
    @Published var issue: String?
    @Published var japanese = false
    @Published var title = "物理實驗室"
    @Published var finished = false
    @Published var missing = false

    init(site: LabSite = .bundled(), ephemeral: Bool = false, dataStore: WKWebsiteDataStore? = nil) {
        self.site = site
        let config = WKWebViewConfiguration()
        if let dataStore {
            config.websiteDataStore = dataStore
        } else if ephemeral {
            config.websiteDataStore = .nonPersistent()
            config.preferences.inactiveSchedulingPolicy = .none
        }
        config.preferences.isElementFullscreenEnabled = true
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        #if os(macOS)
        config.preferences.shouldPrintBackgrounds = true
        #else
        config.allowsInlineMediaPlayback = true
        #endif
        config.userContentController.add(bridge, name: "physicsLab")
        config.userContentController.addUserScript(SiteBridge.script)
        view = WKWebView(frame: .zero, configuration: config)
        super.init()
        bridge.owner = self
        view.navigationDelegate = self
        view.uiDelegate = self
        view.allowsBackForwardNavigationGestures = true
        #if os(macOS)
        view.allowsMagnification = true
        #else
        view.scrollView.contentInsetAdjustmentBehavior = .never
        #endif
        observers = [
            watch(\.canGoBack) { $0.back = $1 },
            watch(\.canGoForward) { $0.forward = $1 },
            watch(\.url) { browser, url in
                guard let url, let path = browser.site.relativePath(url) else { return }
                browser.lastPage = url
                browser.japanese = path.hasPrefix("ja/")
                browser.publicURL = browser.site.publicLink(for: url)
            },
            watch(\.title) { $0.title = $1 ?? "物理實驗室" }
        ]
    }

    private func watch<Value: Sendable>(_ path: KeyPath<WKWebView, Value>,
                              _ update: @escaping @MainActor @Sendable (LabBrowser, Value) -> Void) -> NSKeyValueObservation {
        view.observe(path, options: [.new]) { [weak self] _, change in
            guard let value = change.newValue else { return }
            Task { @MainActor in
                if let self { update(self, value) }
            }
        }
    }

    func start() {
        guard !started else { return }
        started = true
        go("index.html")
    }

    func go(_ path: String, fragment: String? = nil) {
        // Resolve the bundled file first. A section name must not become
        // part of a filename, even in the Japanese directory.
        guard let page = site.page((japanese ? "ja/" : "") + path),
              var parts = URLComponents(url: page, resolvingAgainstBaseURL: false) else {
            missing = true
            return
        }
        parts.fragment = fragment
        guard let url = parts.url else {
            missing = true
            return
        }
        open(url)
    }

    func open(_ url: URL) {
        guard let local = site.local(url) else { return }
        missing = false
        finished = false
        guard filtered else {
            nextPage = local
            prepareLocalOnly()
            return
        }
        view.loadFileURL(local, allowingReadAccessTo: site.root)
    }

    func retry() {
        if let lastPage { open(lastPage) } else { go("index.html") }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if site.relativePath(url) != nil {
            if action.targetFrame == nil {
                decisionHandler(.cancel)
                open(url)
            } else {
                decisionHandler(.allow)
            }
            return
        }
        if action.targetFrame?.isMainFrame == false,
           ["about:blank", "about:srcdoc"].contains(url.absoluteString) {
            decisionHandler(.allow)
            return
        }
        decisionHandler(.cancel)
        if let local = site.local(url), action.targetFrame?.isMainFrame != false {
            open(local)
        } else if action.navigationType == .linkActivated, action.sourceFrame.isMainFrame,
                  url.scheme == "https", url.host != nil, url.user == nil, url.password == nil {
            #if os(macOS)
            NSWorkspace.shared.open(url)
            #else
            UIApplication.shared.open(url)
            #endif
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        finished = true
        missing = false
        didAttemptRecovery = false
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!,
                 withError error: Error) {
        fail(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        fail(error)
    }

    private func fail(_ error: Error) {
        let failure = error as NSError
        if failure.domain == NSURLErrorDomain && failure.code == NSURLErrorCancelled { return }
        // WebKit cancels the original request when a public URL is routed locally.
        if failure.domain == "WebKitErrorDomain" && failure.code == 102 { return }
        missing = true
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        guard !didAttemptRecovery else { missing = true; return }
        didAttemptRecovery = true
        retry()
    }

    func showExportError() {
        issue = japanese ? "保存できません。25 MB 以下のファイルを選んでください。" : "無法儲存，請確認檔案格式和大小（上限 25 MB）。"
    }

    func printPage() {
        #if os(macOS)
        guard let window = view.window else { return }
        let operation = view.printOperation(with: NSPrintInfo.shared)
        operation.runModal(for: window, delegate: nil, didRun: nil, contextInfo: nil)
        #else
        guard UIPrintInteractionController.isPrintingAvailable else {
            issue = japanese ? "プリンタを利用できません。" : "此裝置目前無法列印。"
            return
        }
        let controller = UIPrintInteractionController.shared
        let info = UIPrintInfo(dictionary: nil)
        info.jobName = title
        info.outputType = .general
        controller.printInfo = info
        controller.printFormatter = view.viewPrintFormatter()
        if view.traitCollection.userInterfaceIdiom == .pad {
            let anchor = CGRect(x: view.bounds.midX, y: 0, width: 1, height: 1)
            controller.present(from: anchor, in: view, animated: true)
        } else {
            controller.present(animated: true)
        }
        #endif
    }

    #if os(macOS)
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard let window = webView.window else { completionHandler(nil); return }
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = false
        panel.allowedContentTypes = [.json, .plainText, .commaSeparatedText]
        panel.beginSheetModal(for: window) { result in
            completionHandler(result == .OK ? panel.urls : nil)
        }
    }
    #endif

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        dialog(message, asks: true, completion: completionHandler)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        dialog(message, asks: false) { _ in completionHandler() }
    }

    private func dialog(_ message: String, asks: Bool, completion: @escaping (Bool) -> Void) {
        let ok = japanese ? "OK" : "確定"
        let cancel = japanese ? "キャンセル" : "取消"
        #if os(macOS)
        guard let window = view.window else { completion(false); return }
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: ok)
        if asks { alert.addButton(withTitle: cancel) }
        alert.beginSheetModal(for: window) { completion($0 == .alertFirstButtonReturn) }
        #else
        guard let presenter = view.window?.rootViewController, presenter.presentedViewController == nil
        else { completion(false); return }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        if asks { alert.addAction(UIAlertAction(title: cancel, style: .cancel) { _ in completion(false) }) }
        alert.addAction(UIAlertAction(title: ok, style: .default) { _ in completion(true) })
        presenter.present(alert, animated: true)
        #endif
    }
}
