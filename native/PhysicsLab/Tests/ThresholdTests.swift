import XCTest
import WebKit
@testable import PhysicsLab

final class ClassroomLinkTests: XCTestCase {
    func testPastedLessonURLs() throws {
        let site = LabSite.bundled()
        for path in ["/#pendulum?teach=3", "/#photoelectric?threshold=dark",
                     "/ja/#photoelectric?threshold=message&teach=1",
                     "/missions.html?view=3d#freefall/teach/board/3",
                     "/#hw?l=freefall.pendulum&n=%E7%89%A9%E7%90%86",
                     "/ja/duo/#pendulum", "/p/worksheet-photoelectric.html"] {
            let input = "https://" + LabSite.publicHost + path
            let local = try XCTUnwrap(site.lessonLink("  " + input + "\n"))
            XCTAssertTrue(local.isFileURL)
            XCTAssertEqual(site.publicLink(for: local)?.absoluteString, input)
        }
        for link in ["", "https://example.org/", "https://\(LabSite.publicHost):1234/",
                     "https://\(LabSite.publicHost)/no-such.html", "file:///etc/passwd",
                     "https://\(LabSite.publicHost)/js/app.js", "data:text/html,test",
                     "http://\(LabSite.publicHost)/#pendulum", site.page("index.html")!.absoluteString] {
            XCTAssertNil(site.lessonLink(link), link)
        }
    }
}

@MainActor
private extension MountedSite {
    func visit(_ path: String, until ready: String) async throws {
        let site = browser.site
        let url = try XCTUnwrap(site.lessonLink("https://" + LabSite.publicHost + path))
        browser.open(url)
        try await wait(path) {
            guard let here = self.browser.view.url,
                  site.relativePath(here) == site.relativePath(url),
                  here.fragment == url.fragment else { return false }
            return (try? await self.browser.view.evaluateJavaScript("!!(\(ready))") as? Bool) == true
        }
        XCTAssertTrue(browser.view.url?.isFileURL == true)
        XCTAssertFalse(browser.missing)
    }

    func check(_ expression: String, file: StaticString = #filePath, line: UInt = #line) async throws {
        let result = try await browser.view.evaluateJavaScript(expression)
        XCTAssertEqual(result as? Bool, true, expression, file: file, line: line)
    }
}

@MainActor
final class ThresholdTests: XCTestCase {
    func testTeacherNodesAreIsolatedAndExportIsLocal() async throws {
        let host = try MountedSite()
        defer { host.close() }
        let keys = [("dark", "brake"), ("trace", "clock"), ("arrival", "report"),
                    ("stop", "brake"), ("sensor", "probe"), ("receiver", "scan"),
                    ("message", "ink-0"), ("fit", "fit-test"), ("guided", "guide-guess-false"),
                    ("mystery", "mystery-test"), ("twins", "fire")]
        for lang in ["", "ja/"] {
            try await host.visit("/\(lang)#photoelectric", until: "!document.querySelector('#exp-threshold').hidden")
            try await host.check("""
                (() => {
                  document.querySelector('#exp-investigate').click();
                  const links = document.querySelectorAll('.investigate-optics a');
                  const ok = links.length === 11 && Array.from(links).every(a => a.hash.endsWith('&teach=1'));
                  document.querySelector('dialog.investigate').close();
                  document.querySelector('#exp-threshold').click();
                  return ok;
                })()
                """)
            try await host.wait("Student enters from the original experiment") {
                try await host.browser.view.evaluateJavaScript("!!document.querySelector('[data-th=brake]')") as? Bool == true
            }
            try await host.check("""
                (() => {
                  document.querySelector('[data-th=report]').click();
                  const area=document.querySelector('.th-note textarea');
                  area.value='A local note';
                  area.dispatchEvent(new Event('input', {bubbles:true}));
                  document.querySelector('[data-th=export]').click();
                  return !!localStorage.getItem("pl-threshold-v1");
                })()
                """)
            try await host.wait("Evidence export") { host.browser.download != nil }
            let data = try XCTUnwrap(host.browser.download)
            XCTAssertEqual(data.name, "Threshold.txt")
            XCTAssertTrue(String(decoding: data.data, as: UTF8.self).contains("A local note"))
            host.browser.download = nil
            let baseline = try await host.browser.view.evaluateJavaScript("localStorage.getItem('pl-threshold-v1')") as? String
            for (index, pair) in keys.enumerated() {
                let step = String(format: "%02d", index + 1)
                try await host.visit("/\(lang)#photoelectric?threshold=\(pair.0)&teach=1",
                    until: "document.querySelector('.th-top .th-parent')?.hash?.endsWith('teach=1') && document.querySelector('.th-kicker')?.textContent.includes('\(step)') && document.querySelector('[data-th=\(pair.1)]')")
                try await host.check("""
                    (() => {
                      const enter = document.querySelector('[data-th=report]');
                      enter.click();
                      const panel = document.querySelector('dialog.th-report[open]');
                      const note = panel.querySelector('textarea');
                      const clean = !note.value && !panel.innerText.includes('A local note');
                      note.value='Class example';
                      note.dispatchEvent(new Event('input', {bubbles:true}));
                      panel.close();
                      return clean && document.documentElement.scrollWidth <= innerWidth + 1;
                    })()
                    """)
            }
            let after = try await host.browser.view.evaluateJavaScript("localStorage.getItem('pl-threshold-v1')") as? String
            XCTAssertEqual(after, baseline)
        }
    }

    func testMoveResearchToNewClassroom() async throws {
        let source = try MountedSite()
        defer { source.close() }
        try await source.visit("/missions.html#freefall/challenge/board",
                               until: "document.querySelector('.idea-write textarea')")
        try await source.check("""
            (() => {
              const area = document.querySelector('.idea-write textarea');
              area.value = '從一公尺落下';
              area.dispatchEvent(new Event('input',{bubbles:true}));
              return !!document.querySelector('.idea-status:not(.unsaved)');
            })()
            """)
        try await source.load("index.html", ready: "document.querySelector('#home-export-save')")
        try await source.check("""
            (() => {
              localStorage.setItem('pl-progress','["pendulum"]');
              localStorage.setItem('pl-path','{}');
              document.querySelector('#home-export-save').click();
              return !!document.querySelector('#save-status.ok');
            })()
            """)
        try await source.wait("Save file reaches the native exporter") {
            source.browser.download != nil || source.browser.issue != nil
        }
        XCTAssertNil(source.browser.issue)
        let file = try XCTUnwrap(source.browser.download)
        XCTAssertTrue(file.name.hasSuffix(".json"))
        let payload = try XCTUnwrap(try JSONSerialization.jsonObject(with: file.data) as? [String: Any])
        XCTAssertEqual(payload["version"] as? Int, 2)
        let data = try XCTUnwrap(payload["data"] as? [String: String])
        XCTAssertTrue(data["probe-v1-run-freefall:board-v1"]?.contains("從一公尺落下") == true)

        let dest = try MountedSite()
        defer { dest.close() }
        try await dest.load("ja/index.html", ready: "document.querySelector('#home-import-save')")
        let view = dest.browser.view
        let result = try await view.callAsyncJavaScript("""
            if (localStorage.getItem("probe-v1-run-freefall:board-v1")) return false;
            localStorage.setItem("pl-progress",'["freefall"]');
            const input = document.querySelector("#import-save-file");
            const transfer = new DataTransfer();
            transfer.items.add(new File([text], "lab.json", { type: "application/json" }));
            input.files = transfer.files;
            input.dispatchEvent(new Event("change", {bubbles:true}));
            return true;
            """, arguments: ["text": String(decoding: file.data, as: UTF8.self)], in: nil, contentWorld: .page)
        XCTAssertEqual(result as? Bool, true)
        try await dest.wait("Preview keeps the local version by default") {
            try await view.evaluateJavaScript("!!document.querySelector('dialog[open] #notebook-keep:checked')") as? Bool == true
        }
        try await dest.check("document.querySelector('#confirm-notebooks').click() === undefined")
        try await dest.wait("Finished importing both languages") {
            try await view.evaluateJavaScript("!!document.querySelector('#save-status.ok')") as? Bool == true
        }
        try await dest.check("JSON.parse(localStorage.getItem('pl-progress'))[0] === 'freefall'")
        try await dest.visit("/ja/missions.html#freefall/challenge/board",
                             until: "document.querySelector('.idea-write textarea')")
        try await dest.check("document.querySelector('.idea-write textarea').value === '從一公尺落下'")
    }

    func testStudentEvidenceSurvivesNewWebView() async throws {
        // A fresh, isolated website data store exercises disk persistence without
        // reading or writing the installed app's default classroom.
        let key = UUID()
        do {
            try await writeEvidence(store: WKWebsiteDataStore(forIdentifier: key))
            try await readEvidence(store: WKWebsiteDataStore(forIdentifier: key))
        } catch {
            try? await removeTestStore(key)
            throw error
        }
        try await removeTestStore(key)
    }

    private func removeTestStore(_ key: UUID) async throws {
        for attempt in 0..<24 {
            do {
                try await WKWebsiteDataStore.remove(forIdentifier: key)
                return
            } catch {
                if attempt == 23 { throw error }
                try await Task.sleep(for: .milliseconds(150))
            }
        }
    }

    private func writeEvidence(store: WKWebsiteDataStore) async throws {
        let host = try MountedSite(store: store)
        defer { host.close() }
        try await host.visit("/#photoelectric?threshold=dark", until: "document.querySelector('[data-th=off]')")
        try await host.check("""
            (() => {
              document.querySelector('[data-th=off]').click();
              document.querySelector('[data-th=pulse]').click();
              document.querySelector('[data-th=report]').click();
              const area=document.querySelector('.th-note textarea');
              area.value='只改變反向電壓';
              area.dispatchEvent(new Event('input',{bubbles:true}));
              return document.querySelectorAll('.th-table tbody tr').length===2;
            })()
            """)
        try await host.visit("/missions.html#freefall/challenge/board", until: "document.querySelector('.idea-write textarea')")
        try await host.check("""
            (() => {
              const area=document.querySelector('.idea-write textarea');
              area.value='同一個高度';
              area.dispatchEvent(new Event('input',{bubbles:true}));
              return document.querySelector('.idea-status:not(.unsaved)')!=null;
            })()
            """)
        try await host.load("experiments.html")
    }

    private func readEvidence(store: WKWebsiteDataStore) async throws {
        let host = try MountedSite(store: store)
        defer { host.close() }
        try await host.visit("/#photoelectric?threshold=dark", until: "document.querySelector('[data-th=report]')")
        try await host.check("""
            (() => {
              document.querySelector('[data-th=report]').click();
              return document.querySelectorAll('.th-table tbody tr').length===2 &&
                     document.querySelector('.th-note textarea').value==='只改變反向電壓';
            })()
            """)
        try await host.visit("/missions.html#freefall/challenge/board", until: "document.querySelector('.idea-write textarea')")
        try await host.check("document.querySelector('.idea-write textarea').value==='同一個高度'")
    }
}
