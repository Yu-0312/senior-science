import SwiftUI
import AppKit

struct Investigation: View {
    @Binding var lab: Mystery
    let paused: Bool
    @State private var copiedReport: String?
    private var copied: Bool { copiedReport == lab.report }
    @State private var revealHistory = false
    @State private var reset = false

    private var state: String {
        if lab.isSolved { return "Identified" }
        if lab.readings.isEmpty { return "First pulse" }
        return lab.canIdentify ? "Compare" : "Measure"
    }
    private var question: String {
        if let material = lab.revealed { return "You found \(material.rawValue.lowercased())." }
        if lab.readings.isEmpty { return "Name the metal." }
        return lab.canIdentify ? "Which plate fits?" : "Find the cutoff."
    }
    private func announce(_ message: String) {
        if let window = NSApp.keyWindow, NSWorkspace.shared.isVoiceOverEnabled {
            NSAccessibility.post(element: window, notification: .announcementRequested,
                userInfo: [.announcement: message, .priority: NSAccessibilityPriorityLevel.high.rawValue])
        }
    }
    private func takeReading() {
        guard lab.measure(), let last = lab.current else { return }
        announce(last.fullText + ". " + lab.spokenRange + " " + lab.advice)
        copiedReport = nil
    }
    private var wavelength: Binding<Int> {
        Binding(get: { lab.setting }, set: { lab.tune($0) })
    }

    var body: some View {
        HStack(alignment: .top, spacing: 20) {
            VStack(spacing: 14) {
                Chamber(beam: lab.beam, frozen: paused, isBlind: !lab.isSolved, pulse: lab.current)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .frame(minHeight: 176)
                    .background(Color.black.opacity(0.23))
                    .clipShape(RoundedRectangle(cornerRadius: 20))
                    .overlay(RoundedRectangle(cornerRadius: 20).stroke(.white.opacity(0.13)))
                evidence
                if lab.canIdentify, let lo = lab.longestYes, let hi = lab.shortestNo {
                    closeUp(lo: lo, hi: hi)
                } else {
                    tuner
                }
            }
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    Text(state.uppercased()).tracking(1.3)
                    Spacer()
                    Text("\(lab.readings.count) " + (lab.readings.count == 1 ? "PULSE" : "PULSES")).monospacedDigit()
                }.font(.system(size: 12, weight: .bold)).foregroundStyle(Color.sea)
                ScrollView {
                    VStack(alignment: .leading, spacing: 14) {
                        Text(question).font(.system(size: 26, weight: .bold, design: .rounded)).fixedSize(horizontal: false, vertical: true)
                        if lab.isSolved {
                            solution
                        } else if lab.canIdentify {
                            identify
                        } else {
                            instructions
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(3)
                }.id(state)
                if !lab.canIdentify {
                    Button(action: takeReading) {
                        Label(lab.current == nil ? "Fire at \(lab.setting) nm" : "Already measured", systemImage: lab.current == nil ? "bolt.fill" : "checkmark")
                    }.buttonStyle(ChoiceStyle(primary: true)).keyboardShortcut(.defaultAction)
                        .disabled(lab.current != nil)
                } else if lab.isSolved {
                    Button { lab.another(); copiedReport = nil } label: {
                        Label("Try another plate", systemImage: "arrow.clockwise")
                    }.buttonStyle(ChoiceStyle(primary: true))
                }
                HStack {
                    Button { revealHistory = true } label: {
                        Label("Measurements", systemImage: "list.bullet.rectangle")
                    }.disabled(lab.readings.isEmpty)
                        .keyboardShortcut("l", modifiers: .command).help("Open measurements (Command-L)")
                    Spacer()
                    if !lab.isSolved {
                        Button { reset = true } label: { Label("New plate", systemImage: "shuffle") }
                    }
                }.buttonStyle(.borderless).controlSize(.large)
            }
            .frame(width: 314).padding(22)
            .background(Color.surface, in: RoundedRectangle(cornerRadius: 20))
        }
        .sheet(isPresented: $revealHistory) { history }
        .confirmationDialog("Replace this sample and discard its measurements?", isPresented: $reset) {
            Button("New plate", role: .destructive) { lab.another(); copiedReport = nil }
        }
    }

    // The original spectrum is too compressed to distinguish the two final readings.
    // Magnify only the interval supported by the detector. Reveal its interior after identification.
    private func closeUp(lo: Int, hi: Int) -> some View {
        let value = lab.revealed?.cutoff
        let description = value.map { String(format: "Measured range · cutoff %.1f nm", $0) } ?? "Measured range · tap either limit to replay"
        return VStack(alignment: .leading, spacing: 12) {
            Label(description, systemImage: "plus.magnifyingglass")
                .foregroundStyle(Color.secondaryInk).font(.headline)
            GeometryReader { geo in
                let w = max(1, geo.size.width - 24)
                ZStack(alignment: .leading) {
                    Capsule().fill(.white.opacity(0.18)).frame(height: 5)
                    Capsule().fill(LinearGradient(colors: [.sea, .orange], startPoint: .leading, endPoint: .trailing)).frame(height: 4)
                    Circle().fill(Color.sea).frame(width: 14).offset(x: -7)
                    Circle().fill(Color.surface).stroke(Color.orange, lineWidth: 3).frame(width: 14).offset(x: w - 7)
                    if let value {
                        let position = w * CGFloat((value - Double(lo)) / Double(hi - lo))
                        Rectangle().fill(.white).frame(width: 3, height: 24).offset(x: position - 1.5)
                    }
                }.frame(width: w, height: 24).offset(x: 12)
            }.frame(height: 24).accessibilityHidden(true)
            HStack {
                Button {
                    lab.tune(lo)
                    announce("Replaying \(lo) nanometers. Electrons escaped.")
                } label: {
                    Label("\(lo) nm", systemImage: "arrow.up.circle.fill")
                }.accessibilityLabel("Replay \(lo) nanometers, electrons escaped")
                Spacer()
                Text("λ₀").font(.title3.bold())
                Spacer()
                Button {
                    lab.tune(hi)
                    announce("Replaying \(hi) nanometers. No electrons escaped.")
                } label: {
                    Label("\(hi) nm", systemImage: "xmark.square.fill")
                }.accessibilityLabel("Replay \(hi) nanometers, no emission")
            }.controlSize(.large).buttonStyle(.bordered)
        }
        .padding(16).background(Color.surface, in: RoundedRectangle(cornerRadius: 16))
    }

    private var tuner: some View {
        VStack(spacing: 5) {
            HStack {
                Text("\(lab.setting) nm").font(.system(size: 22, weight: .bold)).monospacedDigit()
                Text("· " + lab.beam.photonLabel).foregroundStyle(Color.secondaryInk).monospacedDigit()
                Spacer()
                ForEach([-5, 5], id: \.self) { offset in
                    Button { lab.tune(lab.setting + offset) } label: {
                        Image(systemName: offset > 0 ? "plus" : "minus")
                            .frame(width: 36, height: 28)
                    }.disabled(!Mystery.limits.contains(lab.setting + offset))
                        .accessibilityLabel(offset > 0 ? "Increase by 5 nanometers" : "Decrease by 5 nanometers")
                }
            }
            Spectrum(nm: wavelength, readings: lab.readings, yes: lab.longestYes, no: lab.shortestNo)
        }.padding(.horizontal, 18).padding(.vertical, 12)
            .background(Color.surface, in: RoundedRectangle(cornerRadius: 16))
    }
    private var evidence: some View {
        HStack(spacing: 10) {
            endpoint("Escaped", nm: lab.longestYes, symbol: "arrow.up.circle.fill", tint: .sea)
            endpoint("Stayed", nm: lab.shortestNo, symbol: "xmark.square.fill", tint: .orange)
            endpoint("Gap", nm: lab.span, symbol: "arrow.left.and.right", tint: .white)
        }
    }

    private func endpoint(_ text: String, nm: Int?, symbol: String, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Label(text, systemImage: symbol).font(.system(size: 13, weight: .medium)).foregroundStyle(tint)
            Text(nm.map { "\($0) nm" } ?? "—").monospacedDigit().font(.system(size: 21, weight: .semibold))
        }.frame(maxWidth: .infinity, alignment: .leading).padding(13)
            .background(Color.surface, in: RoundedRectangle(cornerRadius: 14))
            .accessibilityElement(children: .combine)
    }

    private var instructions: some View {
        Group {
            Text(lab.readings.isEmpty
                ? "Four metals, one mystery plate. Your detector can only say whether light knocked an electron loose."
                : "What’s the longest wavelength that still frees an electron? Find it to within 15 nm.")
                .foregroundStyle(Color.secondaryInk).lineSpacing(3)
            if let r = lab.current {
                Label(r.fullText, systemImage: r.emitted ? "arrow.up.circle.fill" : "xmark.square.fill")
                    .foregroundStyle(r.emitted ? Color.sea : Color.orange).fontWeight(.semibold)
            }
            if !lab.readings.isEmpty {
                Text(lab.bracket).font(.title3.monospacedDigit().bold()).accessibilityLabel(lab.spokenRange)
            }
            Text(lab.advice).lineSpacing(3).fixedSize(horizontal: false, vertical: true)
            if !lab.readings.isEmpty {
                Button {
                    lab.suggest()
                    announce("Midpoint selected. \(lab.setting) nanometers. Fire to test.")
                } label: {
                    Label("Set a midpoint", systemImage: "scope")
                }.buttonStyle(ChoiceStyle()).keyboardShortcut("m", modifiers: [])
                    .help("Select a midpoint (M). Press Return to fire.")
                Text("A midpoint divides the remaining range in two. You choose when to fire.").font(.callout)
                    .foregroundStyle(Color.secondaryInk)
            } else {
                Text("Drag the spectrum or use + and − to choose your wavelength. Each pulse helps you test which metal fits.")
                    .font(.callout).foregroundStyle(Color.secondaryInk).fixedSize(horizontal: false, vertical: true)
                Label("New to the photoelectric effect? Try Guided lab at any time. Your measurements will stay here.", systemImage: "lightbulb")
                    .font(.callout).foregroundStyle(Color.secondaryInk).fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private var identify: some View {
        Group {
            Text(lab.bracket).font(.title2.bold().monospacedDigit()).foregroundStyle(Color.sea)
                .accessibilityLabel(lab.spokenRange)
            Text(lab.advice).lineSpacing(3).fixedSize(horizontal: false, vertical: true)
            ForEach(Metal.allCases, id: \.self) { metal in
                Button {
                    lab.identify(metal)
                    announce(lab.isSolved ? "Correct. \(metal.rawValue). " + lab.spokenRange : lab.advice)
                } label: {
                    HStack {
                        Text(metal.rawValue)
                        Spacer()
                        Text(String(format: "%.1f nm", metal.cutoff)).monospacedDigit()
                    }.padding(.horizontal, 14)
                }.buttonStyle(ChoiceStyle())
            }
        }
    }

    private var solution: some View {
        Group {
            if let metal = lab.revealed {
                Text(lab.bracket).font(.title2.monospacedDigit().bold()).foregroundStyle(Color.sea)
                    .accessibilityLabel(lab.spokenRange)
                Text(String(format: "Your range contains %.1f nm, the cutoff for this %@ sample.", metal.cutoff, metal.rawValue.lowercased()))
                    .lineSpacing(3)
                Divider()
                Text("Work function").font(.headline).foregroundStyle(Color.secondaryInk)
                Text(lab.energyBounds ?? "").font(.title2.monospacedDigit().bold())
                Text(String(format: "Energy rises as wavelength falls. Reversing the two limits gives an energy range containing %.2f eV.", metal.workFunction)).lineSpacing(3)
                Text("You identified the metal with yes or no answers. Open Measurements to see which pulses narrowed the range.")
                    .foregroundStyle(Color.sea).lineSpacing(3)
                Button(action: copyReport) {
                    Label(copied ? "Copied" : "Copy lab notes", systemImage: copied ? "checkmark.circle" : "doc.on.doc")
                }.buttonStyle(ChoiceStyle())
            }
        }
    }
    private func copyReport() {
        let board = NSPasteboard.general
        board.clearContents()
        let snapshot = lab.report
        copiedReport = board.setString(snapshot, forType: .string) ? snapshot : nil
    }
    private var history: some View {
        Notebook(lab: lab, copied: copied, copy: copyReport) { wavelength in
            if let wavelength { lab.tune(wavelength) }
            revealHistory = false
        }
    }
}
