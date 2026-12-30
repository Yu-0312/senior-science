import WebKit

/// A separate, weak delegate lets the user content controller own its handler.
@MainActor final class SiteBridge: NSObject, WKScriptMessageHandler {
    weak var owner: LabBrowser?

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage) {
        guard let owner, message.webView === owner.view,
              let page = message.frameInfo.request.url, owner.site.relativePath(page) != nil,
              let payload = message.body as? [String: Any],
              let action = payload["action"] as? String else { return }
        switch action {
        case "print":
            owner.printPage()
        case "save":
            guard let name = payload["name"] as? String, let encoded = payload["data"] as? String,
                  let file = LabExport(name: name, encoded: encoded) else {
                owner.showExportError()
                return
            }
            owner.download = file
        case "failed":
            owner.showExportError()
        default:
            break
        }
    }

    // WKWebView doesn't present the browser's normal print or download UI.
    // Some site exports click detached anchors then revoke the URL immediately.
    // Begin reading the blob synchronously, before the original click returns.
    static let script = WKUserScript(source: #"""
    (() => {
      if (location.protocol !== "file:") return;
      const send = body => window.webkit.messageHandlers.physicsLab.postMessage(body);
      window.print = () => send({action: "print"});
      const deliver = link => {
        if (!link || !link.download || !["blob:", "data:"].includes(link.protocol)) return false;
        const name = link.download;
        const request = new XMLHttpRequest();
        const fail = () => send({action: "failed"});
        try {
          request.open("GET", link.href);
          request.responseType = "blob";
          request.onerror = request.onabort = fail;
          request.onload = () => {
            const blob = request.response;
            if (!blob || blob.size > \#(LabExport.byteLimit)) return fail();
            const reader = new FileReader();
            reader.onerror = reader.onabort = fail;
            reader.onload = () => send({action: "save", name, data: reader.result.split(",")[1]});
            reader.readAsDataURL(blob);
          };
          request.send();
        } catch { fail(); }
        return true;
      };
      const original = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function() {
        if (!deliver(this)) original.call(this);
      };
      document.addEventListener("click", event => {
        if (!event.defaultPrevented && deliver(event.target.closest?.("a[download]"))) event.preventDefault();
      });
    })();
    """#, injectionTime: .atDocumentStart, forMainFrameOnly: false)
}
