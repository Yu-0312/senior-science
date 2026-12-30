import XCTest
import PDFKit
@testable import Threshold

@MainActor final class PaperTests: XCTestCase {
    private func clean(_ value: String) -> String {
        value.precomposedStringWithCompatibilityMapping
            .filter { !$0.isWhitespace && $0 != "\u{00ad}" }
    }

    private func paper(_ work: Workbench, save name: String? = nil) throws -> PDFDocument {
        let old = work.log, oldStage = work.stage, pose = work.elapsed
        let data = try XCTUnwrap(LabPaper.data(work), work.spec.id)
        XCTAssertEqual(old, work.log)
        XCTAssertEqual(oldStage, work.stage)
        XCTAssertEqual(pose, work.elapsed)
        if let name {
            let sample = XCTAttachment(data: data, uniformTypeIdentifier: "com.adobe.pdf")
            sample.name = "\(name).pdf"
            sample.lifetime = .keepAlways
            add(sample)
        }
        let pdf = try XCTUnwrap(PDFDocument(data: data))
        XCTAssertTrue(pdf.allowsCopying)
        XCTAssertFalse(pdf.isEncrypted)
        for n in 0..<pdf.pageCount {
            let page = try XCTUnwrap(pdf.page(at: n))
            let box = page.bounds(for: .mediaBox)
            XCTAssertEqual(box.width, 595.28, accuracy: 0.15)
            XCTAssertEqual(box.height, 841.89, accuracy: 0.15)
            let size = page.numberOfCharacters
            XCTAssertGreaterThan(size, 80)
            let selection = try XCTUnwrap(page.selection(for: NSRange(location: 0, length: size)))
            XCTAssertTrue(box.insetBy(dx: 20, dy: 18).contains(selection.bounds(for: page)),
                          "Text outside print margins on \(work.spec.id), page \(n + 1), \(selection.bounds(for: page))")
            let text = try XCTUnwrap(page.string)
            XCTAssertTrue(text.contains("THRESHOLD"), work.spec.id)
            XCTAssertFalse(text.contains("undefined") || text.contains("NaN") || text.contains("\u{fffd}"), work.spec.id)
        }
        return pdf
    }

    func testAll226WorksheetsAreOnePageWithOnlyOpeningEvidence() throws {
        let library = try LabCollection.bundled.get()
        let independent = try Observatory(library)
        var total = 0
        for spec in library.entries {
            try autoreleasepool {
                // Vary the displayed node. Even a checked board must print
                // the original, unanswered classroom exercise.
                let work = try Workbench(library: library, spec: spec, role: .teach, step: spec.number % 4)
                if work.showingDiagram { work.verify() }
                let expected = try independent.enter(spec, variant: 0, rows: work.brief.demo)
                let pdf = try paper(work, save: "Worksheet-\(spec.serial)")
                total += pdf.pageCount
                XCTAssertEqual(pdf.pageCount, 1, spec.id)
                let text = clean(try XCTUnwrap(pdf.string))
                let page = try XCTUnwrap(pdf.page(at: 0))
                let heading = spec.predictionPrompt?.isEmpty == false ? "Check your prediction" : "Explain your prediction"
                let title = try XCTUnwrap(pdf.findString(heading, withOptions: .literal).first, spec.id)
                XCTAssertGreaterThan(title.bounds(for: page).minY, 160, "Too little writing room on \(spec.id)")
                if let prompt = spec.predictionPrompt {
                    XCTAssertTrue(text.contains(clean(prompt)), spec.id)
                    XCTAssertFalse(text.contains(clean("My prediction")))
                }
                if spec.id == "photoelectric" {
                    for item in try XCTUnwrap(expected.axes?.first?.steps.dropFirst()) {
                        XCTAssertTrue(text.contains(clean(item)), "Missing work function \(item)")
                    }
                }
                for piece in [spec.task, spec.title, spec.story, spec.lead, try XCTUnwrap(expected.ask),
                              "CLASS WORKSHEET", "Opening diagram", "Your settings", heading] {
                    XCTAssertTrue(text.contains(clean(piece)), "Missing \(spec.id) \(piece) in \(text)")
                }
                for reading in expected.samples.flatMap({ $0 }) {
                    XCTAssertTrue(text.contains(clean(reading)), "Missing \(spec.id) reading \(reading)")
                }
                for privateText in [spec.principle, expected.hint, "My reasoning", "Last check",
                                    "Earlier attempt", "Model check", work.review?.note].compactMap({ $0 }) {
                    XCTAssertFalse(text.contains(clean(privateText)), "Unexpected \(spec.id) \(privateText)")
                }
            }
        }
        XCTAssertEqual(total, 226)
    }

    func testDraftReviewReasonAndTeacherIsolation() throws {
        let library = try LabCollection.bundled.get()
        let spec = try XCTUnwrap(library.entries.first { $0.id == "spring" })
        let work = try Workbench(library: library, spec: spec, role: .challenge,
                                 draft: LabProgress(variant: 0))
        var writes = 0
        work.onSave = { _ in writes += 1 }
        let blank = try paper(work)
        XCTAssertTrue(blank.string?.contains("No readings recorded yet") == true)
        XCTAssertEqual(writes, 0)
        for k in work.brief.demo { work.choose(k); work.record() }
        work.setDrawing(true)
        let start = try XCTUnwrap(work.diagram?.live)
        let first = try paper(work)
        XCTAssertEqual(first.pageCount, 1)
        XCTAssertTrue(clean(first.string ?? "").contains(clean(start)))
        XCTAssertFalse(first.string?.contains("Model check") == true)
        work.verify()
        XCTAssertFalse(work.log.verified)
        let failed = try XCTUnwrap(work.review?.note)
        let attempt = try paper(work, save: "Draft")
        XCTAssertTrue(clean(attempt.string ?? "").contains(clean(failed)))
        for index in try XCTUnwrap(work.brief.axes?.first?.steps.indices) {
            work.update([index])
            work.verify()
            if work.log.verified { break }
        }
        XCTAssertTrue(work.log.verified)
        let corrected = try XCTUnwrap(work.review?.note)
        let previous = try XCTUnwrap(work.lastReview?.note)
        let ownWords = "Both points lie on the line I extended. Its intercept gives the hidden mass. I checked the scale twice."
        work.explain(ownWords)
        work.setDrawing(false)
        XCTAssertNil(work.diagram)
        let count = writes
        let checked = try paper(work, save: "Verified")
        XCTAssertEqual(checked.pageCount, 1)
        XCTAssertEqual(writes, count)
        for item in [ownWords, previous, corrected, spec.principle, "Verified diagram", "VERIFIED RECORD"] {
            XCTAssertTrue(clean(checked.string ?? "").contains(clean(item)), item)
        }

        let teacher = try Workbench(library: library, spec: spec, role: .teach, draft: work.log, step: 3)
        let original = clean(try XCTUnwrap(try paper(teacher).string))
        teacher.update(work.log.answer)
        teacher.verify()
        XCTAssertTrue(teacher.log.verified)
        for node in [3, 1, 0, 2] {
            if node != 3 { teacher.station(node) }
            let printed = clean(try XCTUnwrap(try paper(teacher).string))
            XCTAssertEqual(printed, original)
            XCTAssertFalse(printed.contains(clean(ownWords)))
            XCTAssertFalse(printed.contains(clean(corrected)))
        }

        work.explain(String(repeating: "W", count: 217) + "END")
        let long = try paper(work)
        XCTAssertTrue(clean(long.string ?? "").contains("END"))
    }

    func testRevisedButUncheckedMultiAxisDraft() throws {
        let library = try LabCollection.bundled.get()
        let spec = try XCTUnwrap(library.entries.first { $0.id == "electrolysis" })
        let work = try Workbench(library: library, spec: spec, role: .challenge,
                                 draft: LabProgress(variant: 0))
        for key in work.brief.demo { work.choose(key); work.record() }
        work.setDrawing(true)
        work.verify()
        let failure = try XCTUnwrap(work.review?.note)
        var next = work.log.answer
        XCTAssertEqual(next.count, 6)
        next[0] = 1 - next[0]
        work.update(next)
        XCTAssertNil(work.review)
        let latest = try XCTUnwrap(work.diagram?.live)
        work.setDrawing(false)
        let draft = try paper(work, save: "Revised")
        XCTAssertEqual(draft.pageCount, 1)
        let printed = clean(try XCTUnwrap(draft.string))
        for item in [latest, failure, "My settings", "Earlier attempt", "DRAFT RECORD"] {
            XCTAssertTrue(printed.contains(clean(item)), item)
        }
        for axis in work.brief.axes ?? [] { XCTAssertTrue(printed.contains(clean(axis.name))) }
        XCTAssertFalse(printed.contains(clean("Model check")))
    }

    func testPredictionIsOptionalAndPrivate() throws {
        let library = try LabCollection.bundled.get()
        let spec = try XCTUnwrap(library.entries.first { $0.id == "photoelectric" })
        let prompt = try XCTUnwrap(spec.predictionPrompt)
        let work = try Workbench(library: library, spec: spec, role: .challenge, draft: LabProgress(variant: 0))
        for empty in ["", "   \n"] {
            work.predict(empty)
            let noEntry = try XCTUnwrap(try paper(work).string)
            XCTAssertFalse(clean(noEntry).contains(clean(prompt)))
            XCTAssertFalse(noEntry.contains("Before measuring"))
        }
        let value = "I expect a reading of zero until the photons carry enough energy to get the electrons across the grid."
        work.predict(value)
        let early = try XCTUnwrap(try paper(work).string)
        XCTAssertTrue(clean(early).contains(clean(prompt)))
        XCTAssertTrue(clean(early).contains(clean(value)))
        for key in work.brief.demo { work.choose(key); work.record() }
        work.setDrawing(true)
        work.verify()
        let draft = try paper(work, save: "Before-and-after")
        XCTAssertEqual(draft.pageCount, 1)
        let both = clean(try XCTUnwrap(draft.string))
        XCTAssertTrue(both.contains(clean(value)))
        XCTAssertTrue(both.contains(clean(prompt)))
        let teach = try Workbench(library: library, spec: spec, role: .teach, draft: work.log, step: 3)
        let sheet = clean(try XCTUnwrap(try paper(teach).string))
        XCTAssertTrue(sheet.contains(clean(prompt)))
        XCTAssertFalse(sheet.contains(clean(value)))

        let stress = try Workbench(library: library, spec: spec, role: .challenge, draft: LabProgress(variant: 0))
        stress.predict(String(repeating: "W", count: 157) + "END")
        let maximum = try paper(stress)
        XCTAssertTrue(clean(try XCTUnwrap(maximum.string)).contains("END"))
    }

    func testLongNotebookEntriesAndSixPartBoard() throws {
        let library = try LabCollection.bundled.get()
        let spec = try XCTUnwrap(library.entries.first { $0.id == "electrolysis" })
        let work = try Workbench(library: library, spec: spec, role: .challenge,
                                 draft: LabProgress(variant: 0))
        let prediction = String(repeating: "W", count: 151) + "PREDICTED"
        work.predict(prediction)
        for key in work.brief.demo { work.choose(key); work.record() }
        work.setDrawing(true)
        for bits in 0..<64 {
            work.update((0..<6).map { (bits >> $0) & 1 })
            work.verify()
            if work.log.verified { break }
        }
        XCTAssertTrue(work.log.verified)
        let reason = String(repeating: "W", count: 211) + "EXPLAINED"
        work.explain(reason)
        let pdf = try paper(work, save: "Long-record")
        XCTAssertLessThanOrEqual(pdf.pageCount, 2)
        let text = clean(try XCTUnwrap(pdf.string))
        for item in [prediction, reason, "My reasoning", "Model check", "Earlier attempt"] {
            XCTAssertTrue(text.contains(clean(item)), item)
        }
    }

    func testReversalAndSummationAreSelectable() throws {
        let library = try LabCollection.bundled.get()
        for id in ["lens", "optical-instruments"] {
            let spec = try XCTUnwrap(library.entries.first { $0.id == id })
            let work = try Workbench(library: library, spec: spec, role: .challenge,
                                     draft: LabProgress(variant: spec.variants - 1))
            for key in work.brief.demo { work.choose(key); work.record() }
            work.setDrawing(true)
            work.verify()
            let pdf = try paper(work)
            let text = clean(try XCTUnwrap(pdf.string))
            let note = try XCTUnwrap(work.review?.note)
            XCTAssertTrue(note.contains(id == "lens" ? "Σ" : "↶"))
            XCTAssertTrue(text.contains(clean(note)), id)
        }
    }

    func testNumericTicksStayInsideTheSelection() throws {
        let library = try LabCollection.bundled.get()
        let spec = try XCTUnwrap(library.entries.first { $0.id == "sound-interference" })
        let work = try Workbench(library: library, spec: spec, role: .challenge, draft: LabProgress(variant: 0))
        work.predict("I think the signals will cancel when one speaker is delayed by half a cycle.")
        for key in work.brief.demo { work.choose(key); work.record() }
        work.setDrawing(true)
        work.verify()
        let pdf = try paper(work, save: "Phase")
        let page = try XCTUnwrap(pdf.page(at: 0))
        let text = try XCTUnwrap(page.string)
        XCTAssertTrue(text.contains("−1"))
        XCTAssertTrue(text.contains("Upward component"))
    }

    func testBlindPreviewIsNotAReading() throws {
        let library = try LabCollection.bundled.get()
        let spec = try XCTUnwrap(library.entries.first { $0.id == "freefall" })
        XCTAssertTrue(spec.sealed)
        let work = try Workbench(library: library, spec: spec, role: .explore,
                                 draft: LabProgress(variant: spec.variants - 1))
        let keys = work.brief.demo
        work.choose(keys[0])
        work.record()
        let actual = try XCTUnwrap(work.brief.samples.first?.first)
        work.choose(keys[1])
        let preview = try XCTUnwrap(work.instrument.scene.display?.first)
        XCTAssertNotEqual(actual, preview)
        let record = try paper(work)
        let text = try XCTUnwrap(record.string)
        XCTAssertTrue(text.contains(actual))
        XCTAssertFalse(text.contains(preview))
        XCTAssertFalse(text.contains("My settings"))
        let teacher = try Workbench(library: library, spec: spec, role: .teach, draft: work.log, step: 2)
        let sheet = try XCTUnwrap(try paper(teacher).string)
        XCTAssertFalse(sheet.contains(actual))
        XCTAssertFalse(sheet.contains(preview))
        for item in teacher.brief.samples.flatMap({ $0 }) { XCTAssertTrue(sheet.contains(item)) }
    }

    func testAcquisitionAndLongJournal() throws {
        let library = try LabCollection.bundled.get()
        let spec = try XCTUnwrap(library.entries.max { $0.count < $1.count })
        let work = try Workbench(library: library, spec: spec, role: .explore)
        work.choose(spec.count - 1)
        work.record()
        work.choose(0)
        let partial = try paper(work, save: "Collecting")
        XCTAssertTrue(partial.string?.contains("Plan the next reading") == true)
        XCTAssertFalse(partial.string?.contains("Demonstration readings") == true)
        for key in 0..<spec.count - 1 { work.choose(key); work.record() }
        XCTAssertTrue(work.ready)
        let pdf = try paper(work, save: "Journal")
        XCTAssertGreaterThan(pdf.pageCount, 1)
        XCTAssertLessThanOrEqual(pdf.pageCount, 4)
        let tail = (1..<pdf.pageCount).compactMap { pdf.page(at: $0)?.string }.joined(separator: " ")
        XCTAssertTrue(tail.contains("Complete measurement log"))
        for values in work.brief.samples {
            for value in values { XCTAssertTrue(clean(tail).contains(clean(value)), value) }
        }
    }
}
