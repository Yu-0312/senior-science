import XCTest
import WebKit
@testable import PhysicsLab

final class ClassroomLinkTests: XCTestCase {
    func testPastedLessonURLs() throws {
        let site = LabSite.bundled()
        for path in ["/#pendulum?teach=3", "/#photoelectric?threshold=dark",
                     "/ja/#photoelectric?threshold=message&teach=1",
                     "/#photoelectric?threshold=dark&teach=1&ask=zero",
                     "/ja/#photoelectric?threshold=arrival&teach=1&ask=uv",
                     "/missions.html?view=3d#freefall/teach/board/3",
                     "/missions.html#measurements/apply", "/ja/missions.html#measurements/teach/apply",
                     "/ja/missions.html?view=3d#photoelectric/teach/apply/2",
                     "/#hw?l=freefall.pendulum&n=%E7%89%A9%E7%90%86",
                     "/experiments.html#challenge", "/ja/experiments.html#teach",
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
    func testSixDiscussionLinksWorkOffline() async throws {
        let host = try MountedSite()
        defer { host.close() }
        let cards = [("dark", "meters", "class-zero-fact"), ("dark", "draw", "class-pencil"),
                     ("dark", "zero", "pulse"), ("trace", "passes", "clock"),
                     ("arrival", "rate", "flash-bright"), ("arrival", "uv", "flash-ultraviolet")]
        for language in ["", "ja/"] {
            for (mode, question, control) in cards {
                let query = "photoelectric?threshold=\(mode)&teach=1&ask=\(question)"
                try await host.visit("/\(language)#" + query,
                    until: "document.querySelector('.th-step[aria-current=step]')?.hash === '#\(query)' && document.querySelector('[data-th=\(control)]')")
                try await host.check("""
                    (() => {
                      const find = key => document.querySelector('[data-th="' + key + '"]');
                      const box = document.getElementById("threshold-view");
                      if (box.dataset.teaching !== "true" || find('\(control)').disabled) return false;
                      if (box.querySelectorAll(".th-step").length !== 6) return false;
                      if (("\(question)" === "uv" && find("flash-bright")) ||
                          ("\(question)" === "rate" && find("flash-ultraviolet"))) return false;
                      find("class-sheet").click();
                      const sheet = document.querySelector(".th-class-sheet[open]");
                      if (!sheet || sheet.querySelector("textarea")) return false;
                      const ok = sheet.querySelectorAll(".th-class-card").length === 6 &&
                          sheet.querySelectorAll(".th-empty-track").length === 2 &&
                          sheet.querySelector(".th-card-link[aria-current=step]")?.hash === location.hash;
                      sheet.close();
                      return ok;
                    })()
                    """)
            }
        }
    }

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
        try await source.load("index.html", ready: "document.querySelector('#home-export-save') && document.querySelector('#hero-exp-count').textContent === '226'")
        let report = try await source.browser.view.evaluateJavaScript("""
            (() => {
              const b = document.querySelector('#home-export-save'), log = [];
              const fold = b.closest('details');
              fold.querySelector('summary').click();
              b.scrollIntoView({block:'center',behavior:'instant'});
              window.addEventListener('error', e => log.push(e.message), {once:true});
              b.addEventListener('click', () => log.push('delivered'), {once:true});
              localStorage.setItem('pl-progress','["pendulum"]');
              localStorage.setItem('pl-path','{}');
              b.click();
              const out = document.querySelector('#save-status');
              return JSON.stringify({ok:out.classList.contains('ok'), log, status:out.textContent, expanded:fold.open,
                  ready:document.readyState, visible:b.offsetWidth, entries:localStorage.length});
            })()
            """) as? String
        print("Classroom export check",report ?? "missing")
        XCTAssertTrue(report?.contains(#""ok":true"#) == true)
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
        try await dest.load("ja/index.html", ready: "document.querySelector('#home-import-save') && document.querySelector('#hero-exp-count').textContent === '226'")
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

    func testOfflineCatalogChoosesAClassroomStepAndStudentTask() async throws {
        let host = try MountedSite()
        defer { host.close() }
        let browser = host.browser
        let view = browser.view
        try await host.visit("/ja/experiments.html#teach",
                             until: "document.querySelector('#catalog-roles a[href=\"#teach\"][aria-current]')")
        try await host.check("""
            (() => {
              const choices = [...document.querySelectorAll('.catalog-branch[data-mode=teach]')];
              if (choices.length !== 226 || PhysicsBoardMoments.size !== 226) return false;
              if (!choices.every(c => c.querySelectorAll('.board-setting').length === 3 &&
                                       c.querySelectorAll('.named a').length === 3)) return false;
              const field = document.querySelector('#catalog-filter input');
              field.value = '００２ ' + PhysicsApplicationIndex.get('freefall')[2];
              field.dispatchEvent(new Event('input', {bubbles:true}));
              const records = document.querySelectorAll('.catalog-unit li:not([hidden])');
              if (records.length !== 1 || records[0].dataset.id !== 'freefall') return false;
              const board = records[0].querySelectorAll('.catalog-jumps:not(.named) a');
              if (!board[0].textContent.includes('0.5 m') ||
                  !board[1].textContent.includes('1 m') ||
                  board[1].hash !== '#freefall/teach/board/2') return false;
              board[1].click();
              return true;
            })()
            """)
        try await host.wait("Open the selected observations offline") {
            guard let url = view.url, url.isFileURL,
                  url.fragment == "freefall/teach/board/2" else { return false }
            return (try? await view.evaluateJavaScript("""
                document.documentElement.lang === 'ja' &&
                !!document.querySelector('.inquiry-nodes [aria-current=step]') &&
                !localStorage.getItem(ProbeLab.inquiry.key(ProbeLab.cases.get('freefall')))
                """) as? Bool) == true
        }
        browser.go("experiments.html", fragment: "challenge")
        try await host.wait("Reload the gallery in the same language") {
            guard view.url?.fragment == "challenge" else { return false }
            return (try? await view.evaluateJavaScript("""
                document.documentElement.lang === 'ja' &&
                document.querySelectorAll('.catalog-branch[data-mode=challenge]').length === 226 &&
                document.querySelectorAll('.catalog-direct .catalog-plot').length === 452
                """) as? Bool) == true
        }
        try await host.check("""
            (() => {
              const card = document.querySelector('li[data-id=freefall]');
              const link = card.querySelector('a[href$="#freefall/challenge"]');
              if (!link) return false;
              link.click();
              return true;
            })()
            """)
        try await host.wait("Open a separate student challenge") {
            guard let url = view.url, url.isFileURL, url.fragment == "freefall/challenge" else { return false }
            return (try? await view.evaluateJavaScript("""
                !!document.querySelector('.application-goal') &&
                document.querySelector('[data-action=verify]')?.disabled === true
                """) as? Bool) == true
        }
        XCTAssertFalse(browser.missing)
    }

    func testMeasurementApplicationPersistsAcrossLanguages() async throws {
        let host = try MountedSite()
        defer { host.close() }
        let view = host.browser.view
        try await host.visit("/missions.html?view=2d#freefall/challenge",
                             until: "document.querySelector('.application-goal')")
        // Model an existing, verified meter record. It has no solution for the second device.
        try await host.check("""
            (() => {
              const K = ProbeLab, m = K.cases.get('freefall'), demo = K.consequence.demo(m, 0);
              const {v, rows, pick, cursor} = demo;
              const saved = {v, rows, pick, cursor, done:true};
              K.inquiry.write(m, saved, m.id, 'after', '一公尺');
              localStorage.setItem(K.storeKey(m,false), JSON.stringify(saved));
              return K.restore(m, saved).done;
            })()
            """)
        try await host.visit("/ja/missions.html?view=2d#freefall/challenge",
                             until: "document.querySelector('[data-action=apply-record]')")
        try await host.check("""
            (() => {
              const K = ProbeLab, m = K.cases.get('freefall'), key = K.storeKey(m,false);
              const state = () => JSON.parse(localStorage.getItem(key));
              const hit = action => document.querySelector('[data-action="'+action+'"]').click();
              const prior = state();
              hit('apply-record');
              const s = state();
              if (!s.opened || s.done || !s.certified || s.rows.join() !== prior.rows.join()) return false;
              hit('inquiry-check');
              if (state().done || !state().tried) return false;
              const plan = K.consequence.open(m,s).plan;
              hit('inquiry-fine');
              plan.example.forEach((value,i) => {
                const input = document.querySelector('#inquiry-axis-'+i);
                input.value = value;
                input.dispatchEvent(new Event('input', {bubbles:true}));
              });
              hit('inquiry-check');
              return state().done && K.grade(m,state()) === 'won' && !!state().earlier;
            })()
            """)
        let read = "localStorage.getItem(ProbeLab.storeKey(ProbeLab.cases.get('freefall'),false))"
        let before = try await view.evaluateJavaScript(read) as? String
        XCTAssertTrue(before?.contains("一公尺") == true)
        try await host.check("""
            (() => {
              const button = key => document.querySelector('[data-action="inquiry-'+key+'"]');
              if (!button("wipe") || button("wipe").hidden) return false;
              button("wipe").click();
              const bar = button("time"), split = button("divider");
              if (!bar || bar.closest("[hidden]") || split.closest("[hidden]")) return false;
              const input = (control,value) => {
                control.value = value;
                control.dispatchEvent(new Event("input", { bubbles:true }));
              };
              input(bar,47); input(split,63); button("step-next").click();
              const frame = document.querySelector(".inquiry-frame");
              if (bar.valueAsNumber !== 52 || frame.style.getPropertyValue("--divide") !== "63%") return false;
              if (!frame.querySelector(".inquiry-before svg g")?.childElementCount) return false;
              button("unwipe").click();
              return !!split.closest("[hidden]");
            })()
            """)
        let reviewed = try await view.evaluateJavaScript(read) as? String
        XCTAssertEqual(before,reviewed)
        try await host.visit("/#freefall", until: "document.querySelector('#sim-root[data-sim-id=freefall] canvas')")
        try await host.check("document.querySelector('#exp-investigate').click() === undefined")
        try await host.wait("Application choices in the original lesson") {
            try await view.evaluateJavaScript("document.querySelectorAll('.investigate-application details a').length") as? Int == 3
        }
        try await host.check("""
            (() => {
              const picker = document.querySelector('.investigate-application details');
              picker.open = true;
              const last = picker.querySelector('a:last-child');
              if (!last || last.hash !== '#freefall/teach/apply/3') return false;
              last.click();
              return true;
            })()
            """)
        try await host.wait("Teacher link opens from the offline file") {
            guard view.url?.fragment == "freefall/teach/apply/3" else { return false }
            return (try? await view.evaluateJavaScript(
                "!!document.querySelector('.application-nodes a[aria-current=step]')"
            ) as? Bool) == true
        }
        try await host.check("""
            (() => {
              const items = document.querySelectorAll('.application-nodes a');
              if (items.length !== 3 || !items[2].hasAttribute('aria-current')) return false;
              document.querySelector('[data-action=inquiry-check]').click();
              items[0].click();
              return true;
            })()
            """)
        try await host.wait("Move directly between conditions") {
            try await view.evaluateJavaScript(
                "document.querySelector('.application-nodes a[aria-current=step]')?.hash === '#freefall/teach/apply/1'"
            ) as? Bool == true
        }
        let after = try await view.evaluateJavaScript(read) as? String
        XCTAssertEqual(before,after)
        host.browser.go("missions.html", fragment: "measurements/apply")
        try await host.wait("Offline application shelf") {
            guard view.url?.fragment == "measurements/apply" else { return false }
            return (try? await view.evaluateJavaScript("!!document.querySelector('.application-tabs')") as? Bool) == true
        }
        try await host.check("""
            (() => {
              const cards = document.querySelectorAll('.specimen');
              const pass = document.querySelector('.specimen.finished .ticket');
              return cards.length === PhysicsApplicationIndex.size && cards.length > 0 &&
                pass?.hash === '#freefall/challenge' &&
                document.querySelector('progress').value === 1;
            })()
            """)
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
