import AppKit
import CoreText
import SwiftUI

/// A lab sheet is built from recorded positions and the local model. No
/// screen capture or unrecorded preview. No file is written here.
@MainActor
enum LabPaper {
    static func data(_ work: Workbench) -> Data? {
        guard let snapshot = try? Record(work) else { return nil }
        return Sheet(snapshot).make()
    }

    private struct Record {
        let spec: LabSpec
        let teacher: Bool
        let verified: Bool
        let rows: [Int]
        let brief: LabBrief
        let diagram: EvidenceDiagram?
        let result, earlier, reason, prediction: String?

        var hasPrediction: Bool {
            teacher ? spec.predictionPrompt?.isEmpty == false : prediction != nil
        }

        @MainActor
        init(_ work: Workbench) throws {
            spec = work.spec
            teacher = work.teaching
            if teacher {
                // Never export the teacher's current station, demonstration
                // answer or the student's saved attempt. Use a fresh model.
                let model = try Observatory(LabCollection.bundled.get())
                rows = try model.enter(spec, variant: 0, rows: []).demo
                brief = try model.enter(spec, variant: 0, rows: rows)
                guard let opening = try model.diagram(brief.start) else {
                    throw InstrumentError.invalidSession
                }
                diagram = opening
                verified = false
                result = nil
                earlier = nil
                reason = nil
                prediction = nil
            } else {
                let log = work.log
                rows = log.rows
                brief = work.brief
                verified = log.verified
                result = work.review?.note
                earlier = log.tried == log.answer ? nil : work.lastReview?.note
                let note = log.reason.trimmingCharacters(in: .whitespacesAndNewlines)
                reason = verified && !note.isEmpty ? note : nil
                let entry = log.prediction?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
                prediction = entry.isEmpty ? nil : entry
                if work.diagram == nil && work.ready && brief.accepts(log.answer) {
                    // A finished board can be hidden while the student is
                    // looking at the apparatus. Rebuild it without navigation.
                    let model = try Observatory(LabCollection.bundled.get())
                    _ = try model.enter(spec, variant: log.variant, rows: rows, restoring: log)
                    diagram = try model.diagram(log.answer)
                } else {
                    diagram = work.diagram
                }
            }
            guard rows.count == brief.samples.count,
                  rows.allSatisfy({ (0..<spec.count).contains($0) }),
                  brief.samples.allSatisfy({ $0.count == spec.y.count }),
                  diagram == nil || diagram?.values.count == brief.axes?.count
            else { throw InstrumentError.invalidSession }
        }

        var evidence: [Int] {
            let keys = Set(brief.keys ?? [])
            let used = rows.indices.filter { keys.contains(rows[$0]) }
            if !used.isEmpty { return used }
            return rows.indices.filter { $0 == 0 || $0 == rows.count - 1 }
        }

        var headings: [String] {
            [spec.x] + (spec.secondary.isEmpty ? [] : [spec.z ?? "Setting"]) + spec.y
        }

        func cells(_ i: Int) -> [String] {
            let k = rows[i], n = spec.xs.count
            let second = spec.secondary.isEmpty ? [] : [spec.secondary[k / n].text]
            return [spec.xs[k % n].text] + second + brief.samples[i]
        }
    }

    @MainActor
    private final class Sheet {
        let record: Record
        let page = CGRect(x: 0, y: 0, width: 595.28, height: 841.89)
        let left: CGFloat = 38
        let bottom: CGFloat = 783
        var right: CGFloat { page.width - left }
        var width: CGFloat { right - left }
        private var cg: CGContext!
        private var pageNumber = 0
        private var drawing = false
        private var compact = false
        private var body: CGFloat { compact ? 10.5 : 11.3 }
        private var gap: CGFloat { compact ? 10 : 15 }
        private let ink = NSColor(srgbRed: 0.065, green: 0.14, blue: 0.21, alpha: 1)
        private let quiet = NSColor(srgbRed: 0.25, green: 0.33, blue: 0.40, alpha: 1)
        private let accent = NSColor(srgbRed: 0, green: 0.37, blue: 0.37, alpha: 1)
        private let rust = NSColor(srgbRed: 0.60, green: 0.25, blue: 0.07, alpha: 1)
        private let rule = NSColor(srgbRed: 0.72, green: 0.78, blue: 0.80, alpha: 1)
        private let wash = NSColor(srgbRed: 0.93, green: 0.96, blue: 0.96, alpha: 1)

        init(_ record: Record) { self.record = record }

        func make() -> Data? {
            let data = NSMutableData()
            var bounds = page
            let title = "Threshold \(record.spec.serial) - \(record.brief.previousTitle ?? record.spec.task)"
            let info = [kCGPDFContextTitle: title, kCGPDFContextCreator: "Threshold"] as CFDictionary
            guard let output = CGDataConsumer(data: data),
                  let context = CGContext(consumer: output, mediaBox: &bounds, info) else { return nil }
            cg = context
            // Measure the actual wrapped lines before committing a page.
            // Keep ordinary investigations together and preserve long logs.
            var chosen = Array(record.rows.indices)
            func fits() -> Bool {
                compact = false
                if mainPage(chosen) <= bottom { return true }
                compact = true
                return mainPage(chosen) <= bottom
            }
            if chosen.count > 10 || !fits() {
                chosen = record.evidence
                _ = fits()
            }
            drawing = true
            begin()
            _ = mainPage(chosen)
            if chosen.count < record.rows.count { journal() }
            end()
            cg.closePDF()
            return data.length > 0 ? data as Data : nil
        }

        private func line(_ x: CGFloat, _ y: CGFloat, _ to: CGFloat,
                          _ color: NSColor, _ weight: CGFloat = 0.65) {
            guard drawing else { return }
            cg.setStrokeColor(color.cgColor)
            cg.setLineWidth(weight)
            cg.move(to: CGPoint(x: x, y: y))
            cg.addLine(to: CGPoint(x: to, y: y))
            cg.strokePath()
        }

        private func type(_ s: String, _ size: CGFloat, _ color: NSColor,
                          _ weight: NSFont.Weight = .regular, mono: Bool = false) -> NSAttributedString {
            let font = mono ? NSFont.monospacedSystemFont(ofSize: size, weight: weight) :
                NSFont.systemFont(ofSize: size, weight: weight)
            let word = NSMutableAttributedString(string: s, attributes: [
                .font: font, .foregroundColor: color, .ligature: 0
            ])
            // In the system face, Quartz may map Σ to Latin Ʃ on copy
            // and lose the telescope's reversal sign. Use a built-in font
            // with distinct Unicode mappings for just these two characters.
            if s.contains("Σ") || s.contains("↶"), let math = NSFont(name: "Menlo-Regular", size: size) {
                for (i, v) in s.utf16.enumerated() where v == 0x03A3 || v == 0x21B6 {
                    word.addAttribute(.font, value: math, range: NSRange(location: i, length: 1))
                }
            }
            return word
        }

        private func label(_ s: String, _ x: CGFloat, _ y: CGFloat, _ size: CGFloat,
                           _ color: NSColor, _ weight: NSFont.Weight = .regular,
                           mono: Bool = false, align: CGFloat = 0) {
            guard drawing else { return }
            let word = type(s, size, color, weight, mono: mono)
            word.draw(at: CGPoint(x: x - word.size().width * align, y: y))
        }

        // Typeset both prose and long, uninterrupted student text with the
        // same line breaks used for layout. Each line is selectable PDF text.
        @discardableResult
        private func text(_ s: String, at x: CGFloat, _ y: CGFloat, width: CGFloat,
                          size: CGFloat, color: NSColor, weight: NSFont.Weight = .regular,
                          paint: Bool = true) -> CGFloat {
            // Several measured quantities share a line. Their spacing
            // separates values (e.g. thickness from the next elapsed time).
            let plain = s.replacingOccurrences(of: "\n", with: " ")
                .replacingOccurrences(of: "\r", with: " ")
                .replacingOccurrences(of: "\t", with: " ")
            let value = type(plain, size, color, weight)
            let setter = CTTypesetterCreateWithAttributedString(value)
            func lines(_ limit: CGFloat) -> [NSRange] {
                var result = [NSRange](), start = 0
                while start < value.length {
                    let count = CTTypesetterSuggestLineBreak(setter, start, limit)
                    guard count > 0 else { break }
                    result.append(NSRange(location: start, length: count))
                    start += count
                }
                return result
            }
            let maximum = width - 0.75
            var breaks = lines(maximum)
            // Avoid a single word on the last line. Give multi-line prose
            // a similar measure on each line, keeping the same page height.
            if width > 240 && breaks.count > 1 {
                let target = value.size().width / CGFloat(breaks.count)
                for allowance: CGFloat in [14, 28, 42] where target + allowance < maximum {
                    let candidate = lines(target + allowance)
                    if candidate.count == breaks.count { breaks = candidate; break }
                }
            }
            var h: CGFloat = 0
            for range in breaks {
                let row = value.attributedSubstring(from: range)
                if drawing && paint { row.draw(at: CGPoint(x: x, y: y + h)) }
                h += ceil(row.size().height) + 1
            }
            return h
        }

        private func begin() {
            pageNumber += 1
            cg.beginPDFPage(nil)
            cg.saveGState()
            cg.translateBy(x: 0, y: page.height)
            cg.scaleBy(x: 1, y: -1)
            NSGraphicsContext.saveGraphicsState()
            NSGraphicsContext.current = NSGraphicsContext(cgContext: cg, flipped: true)
            label("THRESHOLD", left, 29, 10.7, accent, .bold, mono: true)
            label("LAB \(record.spec.serial)   /   \(record.spec.topic.uppercased())",
                  left + 83, 29.5, 10, quiet, .medium, mono: true)
            let state = record.teacher ? "CLASS WORKSHEET" : (record.verified ? "VERIFIED RECORD" : "DRAFT RECORD")
            label(state, right, 29.5, 10, record.teacher || record.verified ? accent : rust,
                  .semibold, mono: true, align: 1)
            line(left, 50, right, rule)
            line(left, 50, left + 66, accent, 2.3)
            line(left, 795, right, rule)
            label("Threshold    /    Simulated measurements    /    Yu-0312    /    CC BY-NC-SA 4.0", left, 798, 8.6, quiet)
            label("Adapted from senior-science.vercel.app    ·    creativecommons.org/licenses/by-nc-sa/4.0/", left, 808.5, 8, quiet)
            label("LAB \(record.spec.serial)    /    \(String(format: "%02d", pageNumber))",
                  right, 803, 9.5, quiet, .medium, mono: true, align: 1)
        }

        private func end() {
            NSGraphicsContext.restoreGraphicsState()
            cg.restoreGState()
            cg.endPDFPage()
        }

        private func next(_ title: String) -> CGFloat {
            end()
            begin()
            let h = text(record.brief.previousTitle ?? record.spec.task, at: left, 63, width: width, size: 19, color: ink, weight: .bold)
            label(title, left, 71 + h, 12, quiet, .semibold)
            return 99 + h
        }

        @discardableResult
        private func section(_ n: String, _ title: String, _ y: CGFloat, _ aside: String = "") -> CGFloat {
            label(n, left, y + 2, 10, accent, .bold, mono: true)
            label(title, left + 22, y, 13, ink, .semibold)
            label(aside, right, y + 2, 9.8, quiet, .medium, align: 1)
            return y + (compact ? 21 : 24)
        }

        private func mainPage(_ rows: [Int]) -> CGFloat {
            let lab = record.spec
            var y: CGFloat = 61
            y += text(record.brief.previousTitle ?? lab.task, at: left, y, width: width, size: compact ? 21 : 23, color: ink, weight: .bold)
            y += 2
            let subWidth = record.teacher ? width - 248 : width
            let sub = text(lab.title, at: left, y, width: subWidth, size: 10.8, color: quiet, weight: .medium)
            if record.teacher {
                label("Name", right - 230, y, 10, quiet)
                line(right - 197, y + 12, right - 98, quiet)
                label("Date", right - 88, y, 10, quiet)
                line(right - 62, y + 12, right, quiet)
            }
            y += sub + gap - 3
            y += text(lab.story, at: left, y, width: width, size: body, color: quiet)
            if record.hasPrediction {
                y = section("01", "Before measuring", y + gap, record.teacher ? "Cover the readings below" : "")
                if let question = lab.predictionPrompt {
                    y += text(question, at: left, y, width: width, size: body, color: ink, weight: .medium)
                }
                if let entry = record.prediction {
                    y += fact("My prediction", entry, y + 5, accent) + 5
                } else {
                    let stride: CGFloat = compact ? 20 : 23
                    for _ in 0..<2 {
                        y += stride
                        line(left, y, right, rule)
                    }
                }
            }
            let full = rows.count == record.rows.count
            let tableName = record.teacher ? "Demonstration readings" : (full ? "My measurements" : "Selected measurements")
            let used = record.evidence.map { "#\($0 + 1)" }.joined(separator: ", ")
            let aside = !full ? "Full log follows  /  \(record.rows.count) readings" :
                (!record.teacher && record.diagram != nil && record.evidence.count < rows.count ? "Diagram uses \(used)" : "")
            y = section(record.hasPrediction ? "02" : "01", tableName, y + gap, aside)
            y += text(record.brief.previousLead ?? lab.lead, at: left, y, width: width, size: body, color: ink, weight: .medium)
            y += compact ? 6 : 9
            y = table(rows, from: y, paged: false)
            let title = record.diagram == nil ? "Plan the next reading" :
                (record.teacher ? "Opening diagram" : (record.verified ? "Verified diagram" : "Working diagram"))
            y = section(record.hasPrediction ? "03" : "02", title, y + gap,
                        record.teacher ? paperCue : "")
            if let question = record.brief.ask ?? record.brief.need {
                y += text(question, at: left, y, width: width, size: body, color: ink)
            }
            y += 9
            if let diagram = record.diagram {
                y += artwork(diagram, at: y)
            } else {
                y += sketch(at: y)
            }
            y += gap
            if !record.teacher {
                var notes = [(String, String, NSColor)]()
                if let live = record.diagram?.live, !live.isEmpty, record.result?.hasPrefix(live) != true {
                    notes.append(("Diagram reading", live, accent))
                }
                if let earlier = record.earlier { notes.append(("Earlier attempt", earlier, rust)) }
                if let result = record.result {
                    notes.append((record.verified ? "Model check" : "Last check", result, record.verified ? accent : rust))
                }
                // Carry all the feedback forward together if a long prediction
                // and a six-part diagram leave little space beneath the plot.
                if drawing {
                    let need = notes.reduce(CGFloat(0)) { sum, note in
                        sum + text(note.1, at: left + 106, y, width: width - 106,
                                   size: compact ? 10 : 10.6, color: ink, paint: false) + 6
                    }
                    if y + need > bottom { y = next("Diagram and evidence") }
                }
                for (key, value, color) in notes { y += fact(key, value, y, color) }
            }
            let prompt: String
            if record.teacher {
                // A demonstration can use different settings from the
                // prediction. Insufficient evidence is a valid observation.
                prompt = record.hasPrediction ?
                    "Use numbers and units to justify your settings. Can these readings test your prediction? If not, what would you measure next?" :
                    "Which readings support your prediction? Show how you used them. Include units and label your changes on the diagram."
            } else if record.diagram == nil {
                prompt = "What will you change next? Sketch the setup and note what you expect to observe."
            } else if record.hasPrediction {
                prompt = "Use the readings to explain your diagram. Can they test your prediction? What else would you measure?"
            } else if record.earlier != nil || record.result != nil && !record.verified {
                prompt = "Which measurement changed your thinking? Explain the adjustment you made or would try next."
            } else {
                prompt = "Use your measurements to explain the diagram. Which observation would change your conclusion?"
            }
            let note = record.reason ?? prompt
            let h = text(note, at: left, y, width: width, size: body, color: ink, paint: false)
            let blank: CGFloat = record.reason == nil ? (record.teacher ? (compact ? 68 : 84) : 43) : 0
            if drawing && y + (compact ? 28 : 31) + h + blank > bottom {
                y = next("Evidence and reasoning")
            }
            let heading = record.hasPrediction ? "Check your prediction" : "Explain your prediction"
            y = section(record.hasPrediction ? "04" : "03", record.teacher ? heading : "My reasoning", y + 2)
            y += text(note, at: left, y, width: width, size: body,
                      color: record.reason == nil ? quiet : ink)
            if record.verified && record.reason != nil {
                let height = text(lab.principle, at: left + 106, y, width: width - 106,
                                  size: compact ? 10 : 10.6, color: ink, paint: false)
                if y + gap * 2 + height + 6 < bottom {
                    line(left, y + gap, right, rule)
                    y += gap * 2
                    y += fact("Principle", lab.principle, y, accent)
                }
            }
            if drawing && record.reason == nil {
                let step: CGFloat = compact ? 21 : 24
                var row = y + step
                while row <= bottom { line(left, row, right, rule); row += step }
            }
            return y + blank + 5
        }

        private func fact(_ title: String, _ content: String, _ y: CGFloat, _ color: NSColor) -> CGFloat {
            label(title, left, y, 10.6, color, .semibold)
            return text(content, at: left + 106, y, width: width - 106, size: compact ? 10 : 10.6, color: ink) + 6
        }

        private func journal() {
            compact = false
            let y = next("Complete measurement log")
            _ = table(Array(record.rows.indices), from: y, paged: true)
        }

        private func table(_ indices: [Int], from top: CGFloat, paged: Bool) -> CGFloat {
            let names = record.headings
            let readings = indices.map { record.cells($0) }
            let available = width - 40 - 12 * CGFloat(names.count)
            let widest = names.indices.map { j -> CGFloat in
                let heading = type(names[j], 10, quiet, .semibold).size().width
                let longest = readings.map { type($0[j], 10.8, ink).size().width }.max() ?? 0
                return max(62, max(heading, longest) + 2)
            }
            let required = widest.reduce(0, +)
            let widths = widest.map {
                required > available ? $0 * available / required : $0 + (available - required) / CGFloat(widest.count)
            }
            func row(_ cells: [String], at y: CGFloat, number: Int? = nil, paint: Bool) -> CGFloat {
                let heading = number == nil
                let size: CGFloat = heading ? 10 : (compact ? 10.3 : 10.8)
                if paint {
                    label(number.map { String(format: "%02d", $0 + 1) } ?? "#",
                          left + 9, y + 4, size, heading ? quiet : accent, .semibold, mono: true)
                }
                var x = left + 40
                var block: CGFloat = 0
                for i in cells.indices {
                    let h = text(cells[i], at: x, y + 4, width: widths[i], size: size,
                                 color: heading ? quiet : ink, weight: heading ? .semibold : .medium, paint: paint)
                    x += widths[i] + 12
                    block = max(block, h)
                }
                return block + (compact ? 6 : 8)
            }
            func header(_ y: CGFloat) -> CGFloat {
                let h = row(names, at: y, paint: false)
                if drawing {
                    cg.setFillColor(wash.cgColor)
                    cg.fill(CGRect(x: left, y: y, width: width, height: h))
                    _ = row(names, at: y, paint: true)
                }
                return y + h
            }
            var y = header(top)
            for j in indices.indices {
                let h = row(readings[j], at: y, number: indices[j], paint: false)
                if paged && drawing && y + h > bottom {
                    y = header(next("Measurement log continued"))
                }
                _ = row(readings[j], at: y, number: indices[j], paint: true)
                y += h
                line(left, y, right, rule)
            }
            if !paged && record.diagram == nil {
                if readings.isEmpty { label("No readings recorded yet", left + 9, y + 6, 10.5, quiet); y += 23 }
                for _ in 0..<2 { y += 23; line(left, y, right, rule) }
            }
            return y
        }

        private func sketch(at y: CGFloat) -> CGFloat {
            let h: CGFloat = compact ? 132 : 166
            if drawing {
                let box = CGRect(x: left, y: y, width: width, height: h)
                cg.setStrokeColor(rule.cgColor)
                cg.setLineWidth(0.7)
                cg.stroke(box)
                cg.setFillColor(rule.cgColor)
                for x in stride(from: box.minX + 12, to: box.maxX - 6, by: 12) {
                    for v in stride(from: box.minY + 12, to: box.maxY - 6, by: 12) {
                        cg.fillEllipse(in: CGRect(x: x, y: v, width: 1.2, height: 1.2))
                    }
                }
            }
            return h
        }

        private var paperCue: String {
            if let axes = record.brief.axes, axes.count > 1,
               let options = axes.first?.steps, (2...3).contains(options.count),
               axes.allSatisfy({ $0.steps == options }) {
                let list = "Choices    " + options.joined(separator: "   /   ")
                if type(list, 9.8, quiet, .medium).size().width < width - 195 { return list }
            }
            if let board = record.diagram, darkPlot(board) { return "Note changes beside the diagram" }
            return "Draw your changes in pencil"
        }

        // Publish the calibration, never the selected stop. A paper-only
        // reader should know the increment or the menu of materials too.
        private func field(_ axis: LabBrief.Axis, count: Int) -> (label: String, scale: String?) {
            guard record.teacher, !axis.steps.isEmpty else { return (axis.name, nil) }
            func prefix(_ s: String) -> String { String(s.prefix { $0.isNumber || "+-−.".contains($0) }) }
            let numbers = axis.steps.map(prefix)
            let units = zip(axis.steps, numbers).map { String($0.dropFirst($1.count)).trimmingCharacters(in: .whitespaces) }
            let decimals = numbers.compactMap { Double($0.replacingOccurrences(of: "−", with: "-")) }
            let numeric = decimals.count == axis.steps.count && Set(units).count == 1
            let suffix = units[0]
            let labeled = numeric && (suffix.first?.isLetter == true || ["°", "%", "°C"].contains(suffix))
            let name = labeled ? axis.name + " (\(suffix))" : axis.name
            guard count <= 3 && !paperCue.hasPrefix("Choices") else { return (name, nil) }
            if axis.steps.count <= 7 {
                let options = (labeled ? numbers : axis.steps).filter { $0 != "— —" }
                let list = options.map { $0.replacingOccurrences(of: " ", with: "\u{a0}") }.joined(separator: "  /  ")
                if options.count >= 2 && list.count <= 58 {
                    let title = record.spec.id == "photoelectric" && !labeled ? "Metal and work function" : name
                    return (title, list)
                }
            } else if count <= 2 && numeric && (labeled || suffix.isEmpty) {
                let step = decimals[1] - decimals[0]
                if step > 0, decimals.enumerated().allSatisfy({
                    abs($0.element - decimals[0] - Double($0.offset) * step) < 1e-8
                }) {
                    let division = String(format: "%.6g", step)
                    return (name, "\(numbers[0]) to \(numbers[numbers.count - 1])   /   step \(division)")
                }
            }
            return (name, nil)
        }

        private func artwork(_ board: EvidenceDiagram, at y: CGFloat) -> CGFloat {
            let w: CGFloat = compact ? 332 : 354
            let x = left + w + 15, space = right - x
            let axes = record.brief.axes ?? []
            let fields = CGFloat(max(1, axes.count))
            let stride = min(record.teacher ? 47 : 42, (w / 2 - 20) / fields)
            // Keep the PDF's content stream in reading order. Otherwise
            // a sidebar value on a plot tick's baseline can be mistaken for
            // the start of a right-to-left span when selecting text.
            let options = axes.map { field($0, count: axes.count) }
            func settings(paint: Bool) -> CGFloat {
                if paint { label(record.teacher ? "Your settings" : "My settings", x, y, 11.4, accent, .semibold) }
                var top = y + 20
                for (index, details) in options.enumerated() {
                    if record.teacher && axes.count >= 4 {
                        // Give each handwritten setting an entire row in
                        // a bank of four to six switches.
                        let lead = type(details.label, 10, quiet, .medium).size().width + 8
                        if lead + 61 < space {
                            if paint {
                                label(details.label, x, top + stride - 17, 10, quiet, .medium)
                                line(x + lead, top + stride - 5, right, quiet)
                            }
                            top += stride
                            continue
                        }
                    }
                    if !record.teacher && axes.count >= 4 {
                        // A bank of short choices reads best as a table.
                        // Keep longer entries together on separate lines.
                        let value = board.values[index]
                        let needed = type(details.label, 10, quiet, .medium).size().width +
                            type(value, 10.6, ink, .semibold).size().width + 12
                        if needed <= space {
                            if paint {
                                let baseline = top + (stride - 13) / 2
                                label(details.label, x, baseline, 10, quiet, .medium)
                                label(value, right, baseline - 0.5, 10.6, ink, .semibold, align: 1)
                                if index + 1 < axes.count { line(x, top + stride, right, rule, 0.45) }
                            }
                            top += stride
                            continue
                        }
                    }
                    var h = text(details.label, at: x, top, width: space, size: 10,
                                 color: quiet, weight: .medium, paint: paint)
                    if record.teacher {
                        if let scale = details.scale {
                            h += text(scale, at: x, top + h + 1, width: space, size: 9.7, color: quiet, paint: paint)
                        }
                        let end = top + max(h + (axes.count <= 3 ? 20 : 10), stride - 5)
                        if paint { line(x, end, right, quiet) }
                        top = end + 5
                    } else {
                        let v = text(board.values[index], at: x, top + h, width: space,
                                     size: 10.6, color: ink, weight: .semibold, paint: paint)
                        top += max(stride, h + v + 3)
                    }
                }
                return top - y - 4
            }
            let height = max(w / 2, settings(paint: false))
            if drawing {
                let box = CGRect(x: left, y: y + (height - w / 2) / 2, width: w, height: w / 2)
                render(board, in: box)
                _ = settings(paint: true)
            }
            return height
        }

        private func darkPlot(_ board: EvidenceDiagram) -> Bool {
            let wording = [record.brief.previousLead ?? record.spec.lead, record.brief.ask ?? "", board.live].joined(separator: " ")
            return wording.localizedCaseInsensitiveContains("white") ||
                board.marks.contains { $0.c.hasPrefix("rgb") || $0.fill?.hasPrefix("rgb") == true }
        }

        /// Preserve the 480 by 240 calibration. Rebuild paths, symbols and
        /// labels directly on the PDF surface. Use an ink-saving light plot
        /// except where white objects or optical intensities are evidence.
        private func render(_ board: EvidenceDiagram, in box: CGRect) {
            let dark = darkPlot(board)
            let palette: [String: NSColor] = [
                "#ecf7ff": ink, "#90a8c2": quiet,
                "#334d68": NSColor(srgbRed: 0.67, green: 0.74, blue: 0.78, alpha: 1),
                "#0b1624": .white,
                "#73eccb": NSColor(srgbRed: 0.00, green: 0.45, blue: 0.33, alpha: 1),
                "#79caff": NSColor(srgbRed: 0.05, green: 0.36, blue: 0.65, alpha: 1),
                "#ffd27b": NSColor(srgbRed: 0.66, green: 0.38, blue: 0.00, alpha: 1),
                "#ff887a": NSColor(srgbRed: 0.72, green: 0.19, blue: 0.14, alpha: 1),
                "#c1a1ff": NSColor(srgbRed: 0.46, green: 0.27, blue: 0.69, alpha: 1)
            ]
            var colors: [String: NSColor] = dark ? [:] : palette
            func color(_ key: String) -> NSColor {
                if let c = colors[key] { return c }
                let value = NSColor(Color.evidence(key)).usingColorSpace(.sRGB) ?? ink
                // Preserve the hue of filled regions on paper. A simple
                // white blend would make blue and gold sectors both gray.
                let c = dark ? value : NSColor(calibratedHue: value.hueComponent,
                    saturation: 0.29 * value.saturationComponent,
                    brightness: 0.93 + value.brightnessComponent * 0.05, alpha: value.alphaComponent)
                colors[key] = c
                return c
            }
            let scale = box.width / 480
            func x(_ v: Double) -> CGFloat { box.minX + scale * v }
            func y(_ v: Double) -> CGFloat { box.minY + scale * v }
            cg.saveGState()
            cg.clip(to: box)
            cg.setFillColor((dark ? color("#0b1624") : NSColor(white: 0.987, alpha: 1)).cgColor)
            cg.fill(box)
            cg.setLineCap(.round)
            cg.setLineJoin(.round)
            for t in board.marks {
                let p = t.p
                guard p.count >= 2 else { continue }
                if let caption = t.text {
                    let value = type(caption, t.w * scale, color(t.c), .medium)
                    let size = value.size()
                    let posX = min(box.maxX - size.width - 2, max(box.minX + 2, x(p[0]) - size.width / 2))
                    let posY = min(box.maxY - size.height - 1, max(box.minY + 1, y(p[1]) - size.height / 2))
                    value.draw(at: CGPoint(x: posX, y: posY))
                    continue
                }
                let path = CGMutablePath()
                if p.count == 3 {
                    let r = p[2] * scale
                    path.addEllipse(in: CGRect(x: x(p[0]) - r, y: y(p[1]) - r, width: 2 * r, height: 2 * r))
                } else if p.count == 5 {
                    let shape = CGRect(x: x(p[0]), y: y(p[1]), width: p[2] * scale, height: p[3] * scale)
                    let radius = min(p[4] * scale, min(shape.width, shape.height) / 2)
                    path.addRoundedRect(in: shape, cornerWidth: radius, cornerHeight: radius)
                } else if p.count >= 4 {
                    path.move(to: CGPoint(x: x(p[0]), y: y(p[1])))
                    for i in stride(from: 2, to: p.count - 1, by: 2) {
                        path.addLine(to: CGPoint(x: x(p[i]), y: y(p[i + 1])))
                    }
                    if t.closed == true { path.closeSubpath() }
                }
                if let fill = t.fill, fill != "none" {
                    cg.setFillColor(color(fill).cgColor)
                    cg.addPath(path)
                    cg.fillPath()
                }
                if t.c != "none" && t.w > 0 {
                    cg.setStrokeColor(color(t.c).cgColor)
                    cg.setLineWidth(max(0.55, t.w * scale))
                    cg.setLineDash(phase: 0, lengths: t.dash == true ? [5 * scale, 5 * scale] : [])
                    cg.addPath(path)
                    cg.strokePath()
                }
            }
            if !record.verified {
                cg.setLineDash(phase: 0, lengths: [])
                for grip in board.grips where grip.mark {
                    let a = x(grip.x), b = y(grip.y), r = 9 * scale
                    let dot = CGRect(x: a - r, y: b - r, width: 2 * r, height: 2 * r)
                    cg.setFillColor(color("#0b1624").cgColor)
                    cg.fillEllipse(in: dot)
                    cg.setStrokeColor(color(grip.color).cgColor)
                    cg.setLineWidth(2.5 * scale)
                    cg.strokeEllipse(in: dot)
                    if grip.tap {
                        cg.strokeLineSegments(between: [
                            CGPoint(x: a - r / 2, y: b), CGPoint(x: a + r / 2, y: b),
                            CGPoint(x: a, y: b - r / 2), CGPoint(x: a, y: b + r / 2)
                        ])
                    } else {
                        cg.setFillColor(color(grip.color).cgColor)
                        cg.fillEllipse(in: dot.insetBy(dx: 6 * scale, dy: 6 * scale))
                    }
                }
            }
            cg.restoreGState()
            if !dark {
                cg.setLineWidth(0.65)
                cg.setStrokeColor(rule.cgColor)
                cg.stroke(box)
            }
        }
    }
}
