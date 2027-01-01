import XCTest
import WebKit
@testable import PhysicsLab

/// Run short smoke tests with Cmd-U. For release validation add the
/// PHYSICS_LAB_WHOLE_LIBRARY condition and run one method per mode.
final class LibraryTests: XCTestCase {
    @MainActor func testStudents() async throws { try await check("student", page: "index.html") }
    @MainActor func testTeachers() async throws { try await check("teacher", page: "index.html") }
    @MainActor func testModels() async throws { try await check("model", page: "index.html") }
    @MainActor func testChallenges() async throws { try await check("duo", page: "duo/index.html") }
    @MainActor func testStudio() async throws { try await check("studio", page: "missions.html") }
    @MainActor func testApplications() async throws { try await check("application", page: "missions.html") }
    @MainActor func testInquiry() async throws { try await check("inquiry", page: "missions.html") }

    @MainActor func testColdTeacherNavigation() async throws {
        let file = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "site-probe", withExtension: "js"))
        let script = try String(contentsOf: file, encoding: .utf8)
        let host = try MountedSite()
        defer { host.close() }
        try await host.load("ja/index.html")
        let view = host.browser.view
        _ = try await view.evaluateJavaScript(script)
        let data = try await view.callAsyncJavaScript(
            "return await window.SiteProbe.run('teacher',{from:13,count:1,timeoutMs:25000})",
            arguments: [:], in: nil, contentWorld: .page)
        let json = try XCTUnwrap(data as? String)
        let result = try JSONDecoder().decode(Result.self, from: Data(json.utf8))
        print("Cold classroom \(json)")
        XCTAssertTrue(result.ok, json)
        XCTAssertEqual(result.rows.map(\.id), ["newton2"])
    }

    private struct Result: Decodable {
        struct Row: Decodable {
            let id: String
            let ok: Bool
        }
        let ok: Bool
        let rows: [Row]
        let count: Int
    }

    @MainActor private func check(_ mode: String, page: String) async throws {
        let file = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "site-probe", withExtension: "js"))
        let script = try String(contentsOf: file, encoding: .utf8)
        #if PHYSICS_LAB_WHOLE_LIBRARY
        let total = mode == "application" ? 129 : 226
        #else
        let total = 2
        #endif
        #if PHYSICS_LAB_CHINESE
        let prefixes = [""]
        #elseif PHYSICS_LAB_JAPANESE
        let prefixes = ["ja/"]
        #else
        let prefixes = ["", "ja/"]
        #endif
        for prefix in prefixes {
            var visited = Set<String>()
            // Periodically drop detached instruments, cached WebGL contexts and
            // workers, just as when starting a fresh lesson with another class.
            for start in stride(from: 1, through: total, by: 12) {
                if start > 1 {
                    // Allow the previous ephemeral WebKit store and its media
                    // surfaces to drain before requesting a new classroom.
                    try await Task.sleep(for: .milliseconds(230))
                }
                do {
                    try await checkClass(script, mode: mode, page: prefix + page, from: start,
                                         through: min(start + 11, total), visited: &visited)
                } catch {
                    print("Classroom \(prefix + page) \(mode) #\(start): \(error)")
                    XCTFail("Classroom \(prefix + page) \(mode) #\(start): \(error)")
                    return
                }
            }
            XCTAssertEqual(visited.count, total, "\(mode) \(prefix)")
        }
    }

    @MainActor private func checkClass(_ script: String, mode: String, page: String, from: Int,
                                        through end: Int, visited: inout Set<String>) async throws {
        let host = try MountedSite()
        defer { host.close() }
        try await host.load(page)
        let view = host.browser.view
        let visibility = try await view.evaluateJavaScript("document.visibilityState")
        XCTAssertEqual(visibility as? String, "visible", "WebKit cannot animate a hidden classroom")
        _ = try await view.evaluateJavaScript(script)
        #if os(macOS)
        let batch = mode == "duo" ? 1 : 3
        #else
        // A cold simulator can spend several seconds creating a new
        // hardware surface. Isolate each mobile lesson's time budget.
        let batch = 1
        #endif
        for start in stride(from: from, through: end, by: batch) {
            let size = min(batch, end + 1 - start)
            let output = try await view.callAsyncJavaScript(
                "return await window.SiteProbe.run(command, options)",
                arguments: ["command": mode, "options": ["from": start, "count": size, "timeoutMs": 25000]],
                in: nil, contentWorld: .page)
            let json = try XCTUnwrap(output as? String)
            let result = try JSONDecoder().decode(Result.self, from: Data(json.utf8))
            print("Lab check \(page) \(mode) #\(start) \(json)")
            XCTAssertTrue(result.ok, "\(page) \(mode) #\(start) \(json)")
            XCTAssertEqual(result.count, size)
            for row in result.rows {
                XCTAssertTrue(row.ok, "\(mode) \(row.id)")
                if row.ok { XCTAssertTrue(visited.insert(row.id).inserted, row.id) }
            }
        }
    }
}
