import SwiftUI

@main
struct ThresholdApp: App {
    @State private var shelf:LabShelf? = (try? LabCollection.bundled.get()).map{ LabShelf($0) }
    var body: some Scene {
        Window("Threshold", id: "lab") {
            LabView(shelf:shelf,libraryActive:true)
                .frame(minWidth: 900, minHeight: 610)
                .preferredColorScheme(.dark)
                .modifier(WindowPlayback())
        }
        .defaultSize(width: 1180, height: 770)
        .windowResizability(.contentMinSize)
    }
}

/// Scoped to the one window that owns this view. Detached previews and printed
/// views have their own playback policy and never observe other windows.
private struct PlaybackVisibleKey:EnvironmentKey {
    static let defaultValue=true
}
extension EnvironmentValues {
    var playbackVisible:Bool {
        get {self[PlaybackVisibleKey.self]}
        set {self[PlaybackVisibleKey.self]=newValue}
    }
}

private struct WindowPlayback:ViewModifier {
    @State private var visible=false
    func body(content: Content) -> some View {
        content.environment(\.playbackVisible,visible)
            .background { WindowProbe(visible:$visible).allowsHitTesting(false) }
    }
}

private struct WindowProbe:NSViewRepresentable {
    @Binding var visible:Bool

    final class Probe:NSView {
        var publish:((Bool)->Void)?
        private let changes=[NSWindow.didChangeOcclusionStateNotification,
                             NSWindow.didMiniaturizeNotification,NSWindow.didDeminiaturizeNotification]
        func stop() {
            for name in changes {
                NotificationCenter.default.removeObserver(self,name:name,object:nil)
            }
        }
        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            stop()
            guard let window else {return}
            for name in changes {
                NotificationCenter.default.addObserver(self,selector:#selector(windowChanged(_:)),name:name,object:window)
            }
            refresh()
        }
        @objc private func windowChanged(_ notification:Notification) {refresh()}
        private func refresh() {
            // Do not mutate SwiftUI state during installation. Read the current
            // window on delivery so an old window cannot suspend a new one.
            DispatchQueue.main.async { [weak self] in
                guard let self,let window=self.window else {return}
                publish?(window.isVisible && !window.isMiniaturized && window.occlusionState.contains(.visible))
            }
        }
    }
    func makeNSView(context:Context)->Probe {
        let view=Probe()
        view.publish={ if visible != $0 {visible=$0} }
        return view
    }
    func updateNSView(_ view:Probe,context:Context) {}
    static func dismantleNSView(_ view:Probe,coordinator:()) {
        view.publish=nil
        view.stop()
    }
}

/// Monotonic visible time for the bench replay and the two light experiments.
/// Dropping the start on suspension excludes hidden intervals and system sleep.
struct PlaybackClock {
    typealias Instant=SuspendingClock.Instant
    private var start:Instant?
    private var accumulated=Duration.zero
    private(set) var hasStarted=false

    mutating func run(_ running:Bool,at now:Instant = .now) {
        guard running != (start != nil) else {return}
        if let start {accumulated += start.duration(to:now)}
        start=running ? now:nil
        if running {hasStarted=true}
    }
    func seconds(at now:Instant = .now) -> Double {
        (accumulated + (start?.duration(to:now) ?? .zero)) / .seconds(1)
    }
    // FlightPlayback accepts dates for deterministic pulse and shutter tests.
    func timestamp(at now:Instant = .now) -> Date {
        Date(timeIntervalSinceReferenceDate:seconds(at:now))
    }
}

struct LabView: View {
    @State var experiment = Experiment()
    @State var mystery = Mystery()
    enum Mode: String, CaseIterable {
        case dark = "Dark meter"
        case mystery = "Mystery metal"
        case twins = "Twin plates"
        case guided = "Guided lab"
        var hint: String {
            switch self {
            case .dark: "Investigate two silent detectors, then build a receiver."
            case .mystery: "Find a hidden metal by searching for its cutoff."
            case .twins: "Compare two plates with a single flash."
            case .guided: "Learn the basics with four measurements."
            }
        }
    }
    @State var mode = Mode.dark
    @State var detector = DarkMeter()
    @State var twins = Twins()
    var shelf:LabShelf?=nil
    @State var libraryActive=false
    @State private var hasEntered=false
    @State var comparing = false
    private var displayed: Beam { comparing ? trial.initial : beam }
    @State private var paused = false
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var showPhysics = false
    @State private var showBudget = false
    @State private var confirmReset = false
    private var trial: Trial { experiment.trial }
    private var beam: Beam { experiment.beam }
    private var waiting: Bool { experiment.prediction == nil }
    private var final: Bool { trial == .conclusion }
    private var quiz: Bool { final && experiment.answer != .sodium }
    private var changingRate: Bool { trial == .brightness || trial == .flux }
    private var canRecord: Bool { experiment.canRecord }

    @ViewBuilder var body: some View {
        if libraryActive,let shelf {
            Group {
                if let running=shelf.current {
                    StudyRoom(shelf:shelf,work:running,featured:openFeature)
                        .id(ObjectIdentifier(running))
                } else {
                    LibraryHome(shelf:shelf,hasBegun:hasEntered,start:openFeature)
                }
            }
            .alert("Experiment library",isPresented:Binding(get:{shelf.problem != nil},set:{if !$0 {shelf.problem=nil}})){
                Button("OK",role:.cancel){}
            }message:{Text(shelf.problem ?? "")}
        }else if libraryActive {
            ContentUnavailableView {
                Label("Experiment library unavailable",systemImage:"books.vertical")
            } description:{
                Text(InstrumentError.resources.localizedDescription)
            } actions:{
                Button("Open Threshold",action:openFeature)
            }
        } else {
            feature
        }
    }

    private func openFeature(){
        shelf?.close();hasEntered=true;libraryActive=false
    }

    private var feature: some View {
        VStack(spacing: 16) {
            HStack(spacing: 16) {
                if shelf != nil {
                    Button {libraryActive=true} label:{
                        Label("Library",systemImage:"chevron.left")
                    }.buttonStyle(BenchButtonStyle(small:true))
                        .keyboardShortcut("[",modifiers:.command)
                        .help("All 226 experiments")
                } else {
                    HStack(spacing: 5) {
                    ThresholdMark().frame(width: 40,height: 40)
                    Text("Threshold").font(.system(size: 23, weight: .bold, design: .rounded))
                        .lineLimit(1).minimumScaleFactor(0.88)
                        .accessibilityLabel("Threshold. Explore the photoelectric effect.")
                    }
                }
                LabModes(mode:$mode)
                Spacer(minLength:0)
                DeskActions(pauseVisible: mode != .twins && (mode != .dark || (detector.scrub == nil && !detector.tuning)),
                            pauseEnabled: !(quiz && experiment.answer == nil && mode == .guided),
                            still:reduceMotion,paused:paused,guided:mode == .guided,
                            pause:{paused.toggle()}, model:{showPhysics=true},restart:{confirmReset=true})
            }
            if mode == .dark {
                DetectorView(lab: $detector, paused: paused)
                    .transformEnvironment(\.playbackVisible) { $0 = $0 && !showPhysics }
            } else if mode == .twins {
                TwinView(lab: $twins)
            } else if mode == .mystery {
                Investigation(lab: $mystery, paused: paused || showPhysics)
            } else {
                guidedLab
            }
        }
        .padding(.horizontal,24).padding(.top,15).padding(.bottom,21)
        .font(.system(size: 15))
        .deskBackdrop()
        .foregroundStyle(Color.white)
        .tint(Color.sea)
        .onChange(of: mode) { _, _ in comparing = false }
        .sheet(isPresented: $showPhysics) { ModelGuide(mode:mode) }
        .sheet(isPresented: $showBudget) { BudgetSheet(beam:displayed) }
        .confirmationDialog("Clear the four readings and start again?", isPresented: $confirmReset) {
            Button("Restart experiment", role: .destructive) { restart() }
        }
    }

    private func restart() {
        comparing = false
        experiment = Experiment()
    }

    private var guidedLab: some View {
        HStack(alignment: .top, spacing: 20) {
            if quiz && experiment.answer == nil {
                unknownPlate
            } else {
                VStack(spacing: 16) {
                    Chamber(beam: displayed, frozen: paused || showPhysics || showBudget || confirmReset)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .frame(minHeight: 190)
                        .background(Color.black.opacity(0.23))
                        .clipShape(RoundedRectangle(cornerRadius: 20))
                        .overlay(RoundedRectangle(cornerRadius: 20).stroke(.white.opacity(0.12)))
                    if !waiting && !final {
                        HStack {
                            Text(comparing ? "Showing the starting conditions" : "Live measurements")
                                .font(.subheadline).foregroundStyle(Color.secondaryInk)
                            Spacer()
                            if !comparing {
                                Button { comparing = true } label: {
                                    Label("Compare with start", systemImage: "arrow.left.arrow.right")
                                }.buttonStyle(.borderless).disabled(trial.initial == beam)
                            }
                        }
                    }
                    meters
                    energyScale
                }
            }
            VStack(alignment: .leading, spacing: 18) {
                progress
                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Text(quiz ? "Which metal will release electrons?" : trial.question).font(.system(size: 26, weight: .bold, design: .rounded)).fixedSize(horizontal: false, vertical: true)
                        if !comparing {
                            Text(quiz ? "A new lamp sends 400 nm light at 5× the photon rate. Each photon has 3.100 eV. Pick the plate that works." : trial.prompt).foregroundStyle(Color.secondaryInk).lineSpacing(3)
                        }
                        if waiting {
                            prediction
                        } else if quiz {
                            challenge
                        } else if final {
                            summary
                        } else {
                            if comparing {
                                comparison
                            } else {
                                controls
                            }
                        }
                    }.frame(maxWidth: .infinity, alignment: .leading).padding(3)
                }
                .scrollIndicators(.automatic)
                .id(trial)
                if !waiting && !quiz {
                    HStack {
                        if trial != .brightness && !comparing {
                            Button { experiment.back() } label: { Image(systemName: "chevron.backward").frame(width: 38, height: 38) }
                                .buttonStyle(ChoiceStyle()).frame(width: 48).accessibilityLabel("Previous experiment")
                        }
                        Button {
                            if comparing { comparing = false } else if final { mode = .mystery } else { experiment.record() }
                        } label: {
                            Label(comparing ? "Back to my test" : final ? "Try mystery metal" : trial == .material ? "Test your idea" : "Record & continue",
                                  systemImage: comparing ? "arrow.uturn.backward" : "arrow.right")
                        }.buttonStyle(ChoiceStyle(primary: true))
                            .disabled(!comparing && !final && !canRecord).keyboardShortcut(.defaultAction)
                    }
                }
            }
            .frame(width: 314).padding(22)
            .panel(20)
        }
        .onChange(of: trial) { _, _ in comparing = false }
    }

    private var progress: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text(quiz ? "ONE LAST TEST" : trial.name.uppercased()).tracking(1.4)
                Spacer()
                Text(quiz ? "APPLY" : final ? "COMPLETE" : "0\(trial.rawValue + 1) / 04").monospacedDigit()
            }.font(.system(size: 12, weight: .bold)).foregroundStyle(Color.sea)
            HStack(spacing: 5) {
                ForEach(0..<4, id: \.self) { i in
                    Capsule().fill(i <= trial.rawValue ? Color.sea : .white.opacity(0.13)).frame(height: 4)
                }
            }.accessibilityHidden(true)
        }
    }

    private var prediction: some View {
        VStack(spacing: 10) {
            Button("Yes, some will escape") { experiment.prediction = true }.buttonStyle(ChoiceStyle())
            Button("No, they will stay bound") { experiment.prediction = false }.buttonStyle(ChoiceStyle())
            Text("Choose a prediction. You’ll compare it with the result after four short tests.")
                .font(.callout).foregroundStyle(Color.secondaryInk).frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private var comparison: some View {
        let first = trial.initial
        let last = beam
        let rows: [(String, String, String)] = [
            ("Wavelength", "\(Int(first.wavelength)) nm", "\(Int(last.wavelength)) nm"),
            ("Photon rate", "\(Int(first.flux))×", "\(Int(last.flux))×"),
            ("Photon (eV)", String(format: "%.3f", first.energy), String(format: "%.3f", last.energy)),
            ("Emission", "\(Int(first.yield))×", "\(Int(last.yield))×"),
            ("Max K (eV)", first.emits ? String(format: "%.3f", first.maximumEnergy) : "—",
                last.emits ? String(format: "%.3f", last.maximumEnergy) : "—")
        ]
        return VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Reading")
                Spacer()
                Text("Start").frame(width: 65, alignment: .trailing)
                Text("My test").frame(width: 70, alignment: .trailing)
            }.foregroundStyle(Color.secondaryInk).fontWeight(.semibold)
            ForEach(rows.indices, id: \.self) { i in
                let row = rows[i]
                let changed = row.1 != row.2
                HStack {
                    Text(row.0)
                    Spacer()
                    Text(row.1).frame(width: 65, alignment: .trailing)
                    Text(row.2).frame(width: 70, alignment: .trailing)
                        .foregroundStyle(changed ? Color.sea : Color.white)
                        .fontWeight(changed ? .bold : .regular)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel("\(row.0). Start \(row.1). Your test \(row.2). " + (changed ? "Changed." : "Unchanged."))
            }
            Divider()
            Text(first.emits && last.emits && first.energy == last.energy
                 ? "The count changed. The maximum kinetic energy stayed the same."
                 : "A dash means no electrons escaped, so there is no kinetic energy to measure.")
                .foregroundStyle(Color.secondaryInk).lineSpacing(2)
        }.monospacedDigit().font(.system(size: 14))
    }

    private var controls: some View {
        VStack(alignment: .leading, spacing: 12) {
            if trial == .brightness {
                Text(experiment.prediction == true ? "Your prediction: electrons escape" : "Your prediction: none escape")
                    .font(.callout).foregroundStyle(Color.secondaryInk)
            }
            HStack {
                Text(changingRate ? "Photon rate" : "Wavelength")
                Spacer()
                Text(changingRate ? "\(Int(beam.flux))×" : "\(Int(beam.wavelength)) nm").bold().monospacedDigit()
            }
            if changingRate {
                Slider(value: $experiment.beam.flux, in: 1...5, step: 1)
                    .accessibilityLabel("Photon rate").accessibilityValue("\(Int(beam.flux)) times")
            } else {
                Spectrum(nm: Binding(
                    get: { Int(experiment.beam.wavelength) },
                    set: { experiment.beam.wavelength = Double($0) }
                ))
            }
            if canRecord {
                Label(trial.observation, systemImage: "checkmark.circle.fill")
                    .lineSpacing(3).foregroundStyle(Color.sea).fixedSize(horizontal: false, vertical: true)
            } else {
                Label(changingRate ? "Move the slider to 5×." : "Move left until photon energy reaches the work function.", systemImage: "hand.draw")
                    .foregroundStyle(Color.secondaryInk).fixedSize(horizontal: false, vertical: true)
            }
            if trial == .flux {
                Text(String(format: "At 1× · 1× emission · %.3f eV maximum", trial.initial.maximumEnergy)).font(.callout).foregroundStyle(Color.secondaryInk)
            }
        }
    }

    private var unknownPlate: some View {
        VStack(alignment: .leading, spacing: 18) {
            Text("NEW LIGHT SOURCE").font(.headline).tracking(1.1).foregroundStyle(Color.secondaryInk)
            Text("400 nm · 5×").font(.system(size: 36, weight: .bold, design: .rounded))
            Text("Same lamp, different surfaces. Compare the energy of one violet photon with the energy each plate needs.")
                .foregroundStyle(Color.secondaryInk).lineSpacing(3)
            ForEach(0..<3, id: \.self) { index in
                let energies = [Experiment.mystery.energy, Metal.sodium.workFunction, Metal.zinc.workFunction]
                let labels = ["One photon", "Sodium", "Zinc"]
                let color = index == 0 ? Experiment.mystery.tint : Color.secondaryInk
                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        Text(labels[index]).bold()
                        Spacer()
                        Text(index == 0 ? Experiment.mystery.photonLabel : String(format: "%.2f eV", energies[index])).monospacedDigit()
                    }
                    GeometryReader { geo in
                        ZStack(alignment: .leading) {
                            Capsule().fill(.white.opacity(0.1))
                            Capsule().fill(color).frame(width: geo.size.width * energies[index] / 5.5)
                        }
                    }.frame(height: 14).accessibilityHidden(true)
                }.accessibilityElement(children: .combine)
            }
        }
        .padding(30).frame(maxWidth: .infinity, maxHeight: .infinity)
        .panel(20)
    }

    private var challenge: some View {
        VStack(alignment: .leading, spacing: 12) {
            ForEach([Metal.sodium, .zinc], id: \.self) { metal in
                Button(metal.rawValue + String(format: "  ·  %.2f eV", metal.workFunction)) {
                    experiment.choose(metal)
                }.buttonStyle(ChoiceStyle())
            }
            if experiment.answer == .zinc {
                Text("Look at the white mark on the energy bar. Even at 5×, each photon falls short of zinc’s work function. Try the other plate.")
                    .foregroundStyle(Color.secondaryInk)
            }
            Button("Review the last experiment") { experiment.back() }
                .buttonStyle(.borderless)
        }
    }

    private var summary: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Correct · 3.100 − 2.30 = 0.800 eV").foregroundStyle(Color.sea).bold()
            Button("Replay the 400 nm test") { experiment.choose(.sodium) }
                .font(.callout).buttonStyle(.borderless)
            Text("Your four tests · maximum energy").font(.callout).foregroundStyle(Color.secondaryInk)
            ForEach(experiment.captures.indices, id: \.self) { i in
                let capture = experiment.captures[i]
                Button { experiment.revisit(i) } label: {
                    HStack {
                        Circle().fill(capture.tint).frame(width: 10, height: 10)
                        Text(["Red · 5×", "Color · \(Int(capture.wavelength)) nm", "Blue · 1× → 5×", "Zinc · \(Int(capture.wavelength)) nm"][i])
                        Spacer()
                        Text(capture.emits ? String(format: "%.3f eV", capture.maximumEnergy) : "No emission").bold()
                    }.padding(.horizontal, 10).frame(height: 40)
                        .background(Color.white.opacity(experiment.selected == i ? 0.14 : 0.045), in: RoundedRectangle(cornerRadius: 9))
                }.buttonStyle(.plain)
            }
            Text("You predicted " + (experiment.prediction == true ? "some electrons." : "no electrons.") + " Even at 5×, red light could not free an electron from sodium.")
                .font(.callout).foregroundStyle(Color.secondaryInk)
        }
    }

    private var meters: some View {
        HStack(spacing: 12) {
            meter("Photon energy", displayed.photonLabel, displayed.tint)
            meter("Emission rate", "\(Int(displayed.yield))×", .sea)
            meter("Max kinetic energy", displayed.emits ? String(format: "%.3f eV", displayed.maximumEnergy) : "—", .white)
        }
    }

    private func meter(_ name: String, _ value: String, _ color: Color) -> some View {
        VStack(alignment: .leading, spacing: 7) {
            Text(name).foregroundStyle(Color.secondaryInk).font(.system(size: 13, weight: .medium))
            Text(value).monospacedDigit().font(.system(size: 23, weight: .bold)).foregroundStyle(color)
        }.frame(maxWidth: .infinity, alignment: .leading).padding(13)
            .panel(14)
            .accessibilityElement(children: .combine)
    }

    private var energyScale: some View {
        let budget=PhotonBudget(beam:displayed)
        let reveal = !waiting && !quiz
        return VStack(alignment: .leading, spacing: 12) {
            HStack {
                if reveal {
                    Button { showBudget=true } label: {
                        Label("Energy per photon",systemImage:"plus.magnifyingglass").fontWeight(.semibold)
                    }.buttonStyle(.borderless).foregroundStyle(Color.sea)
                        .keyboardShortcut("b",modifiers:[])
                        .help("Compare the same photons at different rates (B)")
                        .accessibilityValue(budget.description)
                } else {
                    Text("Energy per photon").fontWeight(.semibold)
                }
                Spacer()
                Text("\(Int(displayed.wavelength)) nm  ·  \(Int(displayed.flux))× photon rate").foregroundStyle(Color.secondaryInk)
            }
            if reveal {
                PhotonTrack(budget:budget).frame(height:24).contentShape(Rectangle())
                    .onTapGesture { showBudget=true }
            } else {
                GeometryReader { proxy in
                    let unit = proxy.size.width / 5.5
                    ZStack(alignment: .leading) {
                        Capsule().fill(.white.opacity(0.11)).frame(height: 12)
                        Capsule().fill(displayed.tint).frame(width: unit * displayed.energy, height: 12)
                        Rectangle().fill(.white).frame(width: 2, height: 24).offset(x: unit * displayed.metal.workFunction)
                    }
                }
                .frame(height: 24).accessibilityHidden(true)
            }
            HStack {
                Text(displayed.metal.rawValue + " work function")
                Spacer()
                Text(String(format: "%.2f eV", displayed.metal.workFunction)).monospacedDigit().bold()
            }
        }.padding(18).panel(16)
    }
}
