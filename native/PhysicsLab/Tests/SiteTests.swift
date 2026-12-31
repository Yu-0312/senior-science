import XCTest
import WebKit
@testable import PhysicsLab

final class SiteTests: XCTestCase {
    func testCatalogFiles() throws {
        let site = LabSite.bundled()
        let pages = ["index.html", "lab.html", "duo/index.html", "experiments.html", "missions.html"]
        for prefix in ["", "ja/"] {
            for path in pages {
                let file = try XCTUnwrap(site.page(prefix + path))
                let publicLink = try XCTUnwrap(site.publicLink(for: file))
                XCTAssertEqual(publicLink.scheme, "https")
                XCTAssertEqual(publicLink.host, LabSite.publicHost)
                XCTAssertEqual(site.local(publicLink), file)
            }
            let links = try FileManager.default.contentsOfDirectory(atPath: site.root.appendingPathComponent(prefix + "p").path)
            XCTAssertEqual(links.filter { $0.hasSuffix(".html") }.count, 452)
            for link in links where link.hasSuffix(".html") {
                XCTAssertNotNil(site.page(prefix + "p/" + link))
            }
        }
    }

    func testOnlyKnownResourcesCanOpen() throws {
        let site = LabSite.bundled()
        for bad in ["../index.html", "ja/../index.html", "icons/icon.svg", "js/app.js", "missing.html"] {
            XCTAssertNil(site.page(bad))
        }
        for bad in ["https://example.com/", "http://senior-science.vercel.app/", "file:///etc/passwd",
                    "https://senior-science.vercel.app.evil.com/", "file://evil.com/index.html",
                    "javascript:alert(1)", "https://user@senior-science.vercel.app/duo/",
                    "https://senior-science.vercel.app/%2e%2e%2foutside.html"] {
            XCTAssertNil(site.local(try XCTUnwrap(URL(string: bad))))
        }
        for path in ["/#hw?l=freefall.pendulum&n=%E7%89%A9%E7%90%86", "/ja/duo/#pendulum",
                     "/missions.html?view=3d#freefall/board", "/ja/lab.html#lab=abcd-XYZ_12"] {
            let link = try XCTUnwrap(URL(string: "https://" + LabSite.publicHost + path))
            let file = try XCTUnwrap(site.local(link))
            XCTAssertEqual(site.publicLink(for: file), link)
        }
    }

    func testRejectUnsafeExports() {
        for name in ["", ".file.txt", "../reads.csv", "path/f.html", "a\\b.png", "a:b.png",
                     "report.command", "bad\nname.csv", "lab.js"] {
            XCTAssertNil(LabExport(name: name, encoded: "e30="))
        }
        XCTAssertNil(LabExport(name: "test.csv", encoded: "!"))
        XCTAssertEqual(LabExport(name: "學習單.json", encoded: "e30=")?.data, Data("{}".utf8))
    }
}

#if os(macOS)
// XCTest windows run behind Xcode or off screen. Tell WebKit the host is in
// use while the test is rendering it. No page scripts or animation clocks
// are replaced, and this subclass belongs only to the test bundle.
private final class RenderingWindow: NSWindow {
    override var occlusionState: NSWindow.OcclusionState { .visible }
}
#endif

@MainActor final class MountedSite {
    let browser: LabBrowser
    #if os(macOS)
    let window: NSWindow
    #else
    let window: UIWindow
    #endif

    init(store: WKWebsiteDataStore? = nil) throws {
        browser = LabBrowser(ephemeral: store == nil, dataStore: store)
        #if os(macOS)
        window = RenderingWindow(contentRect: NSRect(x: 60, y: 60, width: 1200, height: 790),
                          styleMask: [.borderless], backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        let parent = try XCTUnwrap(window.contentView)
        browser.view.frame = parent.bounds
        browser.view.autoresizingMask = [.width, .height]
        parent.addSubview(browser.view)
        window.ignoresMouseEvents = true
        window.orderBack(nil)
        #else
        let scene = try XCTUnwrap(UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first)
        window = UIWindow(windowScene: scene)
        let host = UIViewController()
        host.view = browser.view
        window.rootViewController = host
        window.makeKeyAndVisible()
        #endif
    }

    func close() {
        browser.view.stopLoading()
        browser.view.removeFromSuperview()
        #if os(macOS)
        window.contentView = nil
        window.close()
        #else
        window.isHidden = true
        window.rootViewController = nil
        #endif
    }

    enum Problem: Error { case timeout(String) }

    func wait(_ purpose: String, seconds: TimeInterval = 20, until condition: () async throws -> Bool) async throws {
        let end = Date().addingTimeInterval(seconds)
        while Date() < end {
            if try await condition() { return }
            try await Task.sleep(nanoseconds: 70_000_000)
        }
        let info = try? await browser.view.evaluateJavaScript(
            #"[location.pathname.split("/").pop(), location.hash, document.title,document.body.innerText.slice(0,135)].join(' ')"#
        ) as? String
        let detail = purpose + " " + (info ?? "") + " " + (browser.issue ?? "")
        print("Wait expired \(detail), loaded \(browser.finished), missing \(browser.missing)")
        throw Problem.timeout(detail)
    }

    func load(_ page: String, ready: String = "document.body.innerText.length > 8") async throws {
        let url = try XCTUnwrap(browser.site.page(page))
        print("Opening \(page)")
        browser.open(url)
        try await wait(page) {
            guard let current = self.browser.view.url, self.browser.site.relativePath(current) == page,
                  self.browser.finished else { return false }
            return try await self.browser.view.evaluateJavaScript("!!(\(ready))") as? Bool == true
        }
        print("Opened \(page)")
        XCTAssertFalse(browser.missing)
    }
}

final class BrowserTests: XCTestCase {
    @MainActor func testBothLanguagesAndClassroomTools() async throws {
        let host = try MountedSite()
        defer { host.close() }
        for prefix in ["", "ja/"] {
            try await host.load(prefix + "index.html", ready: "document.getElementById('hero-exp-count').textContent==='226'")
            XCTAssertEqual(host.browser.japanese, !prefix.isEmpty)
            try await host.load(prefix + "experiments.html", ready: "document.querySelectorAll('li[data-id]').length===226")
            try await host.load(prefix + "missions.html", ready: "document.getElementById('workspace').children.length>0")
            try await host.load(prefix + "duo/index.html", ready: "document.getElementById('units').children.length>0")
            try await host.load(prefix + "lab.html", ready: "document.getElementById('lab-tiles').children.length>0")
            try await host.load(prefix + "p/pendulum.html")
        }
    }

    @MainActor func testRealWebStorageAndRoute() async throws {
        let host = try MountedSite()
        defer { host.close() }
        try await host.load("index.html")
        let view = host.browser.view
        _ = try await view.evaluateJavaScript("""
            localStorage.setItem('classroom-test', 'record');
            location.hash = 'pendulum';
            """)
        try await host.wait("pendulum") {
            try await view.evaluateJavaScript("!!document.querySelector('[data-sim-id=pendulum]')") as? Bool == true
        }
        try await host.wait("sharing the original route") { host.browser.publicURL?.fragment == "pendulum" }
        try await host.load("missions.html")
        let record = try await view.evaluateJavaScript("localStorage.getItem('classroom-test')") as? String
        XCTAssertEqual(record, "record")
        try await host.wait("back history") { host.browser.back }
        view.goBack()
        try await host.wait("return to pendulum") { host.browser.publicURL?.fragment == "pendulum" }
        try await host.wait("forward history") { host.browser.forward }
    }

    @MainActor func testAllBundledImagesDecode() async throws {
        let host = try MountedSite()
        defer { host.close() }
        try await host.load("experiments.html")
        let files = try FileManager.default.subpathsOfDirectory(atPath: host.browser.site.root.path)
            .filter { $0.hasSuffix(".webp") }.sorted()
        XCTAssertGreaterThanOrEqual(files.count, 452)
        // Pages opened with file: may display sibling files, but JavaScript
        // cannot read their pixels back from a canvas. Take a snapshot of
        // this test's isolated WKWebView instead. Check every rendered tile.
        let columns = 4, rows = 6, strideCount = columns * rows
        var invalid = [String]()
        for start in stride(from: 0, to: files.count, by: strideCount) {
            var chunk = Array(files[start..<min(start + strideCount, files.count)])
            while chunk.count < strideCount { chunk.append(chunk[0]) }
            let output = try await host.browser.view.callAsyncJavaScript("""
                const pane = document.createElement('div');
                pane.style.cssText = 'position:fixed;inset:0;overflow:hidden;background:#0b1624;z-index:10000';
                document.body.replaceChildren(pane);
                const errors = [];
                const rect=pane.getBoundingClientRect(),w=rect.width/columns,h=rect.height/rows;
                await Promise.all(files.map(async (url,i) => {
                  const img = new Image();
                  img.style.cssText='position:absolute;object-fit:contain;display:block;min-width:0;min-height:0';
                  img.style.left = w*(i%columns)+'px';
                  img.style.top = h*Math.floor(i/columns)+'px';
                  img.style.width = w+'px';
                  img.style.height = h+'px';
                  img.src = url;
                  pane.append(img);
                  try {
                    await img.decode();
                    const r=img.getBoundingClientRect();
                    if (!img.naturalWidth || !img.naturalHeight || w<1 || h<1 ||
                        Math.abs(r.width-w)>1 || Math.abs(r.height-h)>1) errors.push(url+' layout');
                  } catch(e) { errors.push(url + ' ' + e.name); }
                }));
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
                return errors;
                """, arguments: ["files":chunk,"columns":columns,"rows":rows], in: nil, contentWorld: .page)
            invalid += try XCTUnwrap(output as? [String])
            // Image decoding and WebKit's first composited frame are asynchronous.
            // Keep the same page and the same image URLs until all 24 are visible.
            var blanks = [String]()
            for attempt in 0..<12 {
                if attempt > 0 { try await Task.sleep(for: .milliseconds(120)) }
                blanks.removeAll()
                let snapshot = try await host.browser.view.takeSnapshot(configuration: nil)
                #if os(macOS)
                let bitmap = try XCTUnwrap(snapshot.cgImage(forProposedRect: nil, context: nil, hints: nil))
                #else
                let bitmap = try XCTUnwrap(snapshot.cgImage)
                #endif
                let unit = 56, w = columns * unit, h = rows * unit
                let canvas = try XCTUnwrap(CGContext(data: nil, width: w, height: h, bitsPerComponent: 8,
                    bytesPerRow: w * 4, space: CGColorSpaceCreateDeviceRGB(),
                    bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
                canvas.draw(bitmap, in: CGRect(x: 0, y: 0, width: w, height: h))
                let pixels = try XCTUnwrap(canvas.data).assumingMemoryBound(to: UInt32.self)
                for (i, name) in chunk.enumerated() {
                    var colors = Set<UInt32>()
                    let x = i % columns * unit, y = i / columns * unit
                    for row in 3..<(unit-3) {
                        let offset = (y+row)*w+x
                        for col in 3..<(unit-3) { colors.insert(pixels[offset+col]) }
                        if colors.count >= 8 { break }
                    }
                    if colors.count < 8 { blanks.append(name + " blank snapshot") }
                }
                if blanks.isEmpty { break }
                if attempt == 0 { print("Waiting for compositing", blanks.prefix(3)) }
            }
            invalid += blanks
        }
        print("WebP decoding and snapshots \(files.count) images, \(invalid.count) failures",invalid.prefix(3))
        XCTAssertTrue(invalid.isEmpty, String(describing:invalid.prefix(6)))
    }

    @MainActor func testArtwork() async throws {
        let host = try MountedSite()
        defer { host.close() }
        for prefix in ["", "ja/"] {
            try await host.load(prefix + "experiments.html")
            let result = try await host.browser.view.callAsyncJavaScript("""
            const art = [...document.querySelectorAll("img.index-art")], errors = [];
            for (let i = 0; i < art.length; i += 8) {
              await Promise.all(art.slice(i, i+8).map(async tile => {
                const photo = new Image();
                photo.src = tile.src;
                try {
                  await photo.decode();
                  if (photo.naturalWidth < 320 || photo.naturalHeight < 160) throw Error();
                } catch { errors.push(tile.getAttribute("src")); }
              }));
            }
            return [String(art.length), ...errors];
            """, arguments: [:], in: nil, contentWorld: .page)
            XCTAssertEqual(result as? [String], ["226"])
        }
    }

    @MainActor func testWorksheetWindowAndPublicDestination() async throws {
        let host = try MountedSite()
        defer { host.close() }
        try await host.load("index.html")
        let browser = host.browser
        let path = "/missions.html?view=3d#pendulum/studio"
        let address = "https://" + LabSite.publicHost + path
        _ = try await browser.view.evaluateJavaScript("""
            (() => {const a=document.createElement('a');a.target='_blank';a.href='p/pendulum.html';
            a.rel='noopener';document.body.append(a);a.click();})()
            """)
        try await host.wait("local new window") { browser.publicURL?.path == "/p/pendulum.html" }
        try await host.wait("worksheet ready") { browser.finished && !browser.view.isLoading }
        _ = try await browser.view.evaluateJavaScript("location.href='\(address)'")
        try await host.wait("online address stays offline") {
            browser.publicURL?.absoluteString == address && browser.view.url?.isFileURL == true
        }
    }

    @MainActor func testOfflineDownloads() async throws {
        let host = try MountedSite()
        defer { host.close() }
        try await host.load("index.html")
        let view = host.browser.view
        for test in [
            "a.href=URL.createObjectURL(new Blob(['{}'])); a.click(); URL.revokeObjectURL(a.href)",
            "a.href='data:application/json;base64,e30='; document.body.append(a); a.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})); a.remove()"
        ] {
            _ = try await view.evaluateJavaScript("(()=>{const a=document.createElement('a');a.download='record.json';\(test)})()")
            try await host.wait("save file") { host.browser.download != nil || host.browser.issue != nil }
            XCTAssertEqual(host.browser.download?.data, Data("{}".utf8))
            XCTAssertEqual(host.browser.download?.name, "record.json")
            XCTAssertNil(host.browser.issue)
            host.browser.download = nil
        }
    }
}
