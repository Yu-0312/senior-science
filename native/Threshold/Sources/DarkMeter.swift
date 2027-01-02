import Foundation

/// The circuit observes collection. The surface itself is hidden until the
/// student explains a controlled comparison, even when a pulse was measured.
struct DarkMeter {
    enum Lamp: String, CaseIterable {
        case blue = "Blue"
        case bright = "5× blue"
        case ultraviolet = "UV"
        var wavelength: Int { self == .ultraviolet ? 260 : 460 }
        var rate: Int { self == .bright ? 5 : 1 }
        var description: String { "\(wavelength) nm · \(rate)×" }
    }
    enum Channel: String, CaseIterable { case a = "A", b = "B" }
    enum Stage { case investigate, explain, measure, complete }
    enum Outcome: String { case bound = "Stayed bound", returned = "Turned back", crossed = "Collected" }
    /// The lamp follows the time cursor. A completed pulse in the notebook
    /// can be a hit even while its replay has not arrived yet.
    enum Indicator: String {
        case idle = "Unmeasured"
        case travel = "In flight"
        case dark = "Meter dark"
        case lit = "Meter on"

        static func reading(collected: Bool, progress: Double) -> Self {
            if progress < 1 { return .travel }
            return collected ? .lit : .dark
        }
    }

    struct Setting: Hashable {
        var lamp = Lamp.blue
        var ticks = 80
        var volts: Double { Double(ticks) / 100 }
        var voltage: String { DarkMeter.volts(ticks) }
        var label: String { "\(lamp.description) · \(voltage)" }
    }
    struct Observation: Equatable, Identifiable {
        let setting: Setting
        let a: Bool
        let b: Bool
        var id: Setting { setting }
        func hit(_ c: Channel) -> Bool { c == .a ? a : b }
        var summary: String {
            setting.label + "   A " + (a ? "on" : "off") + "  B " + (b ? "on" : "off")
        }
    }
    var receiver = Beacon()
    var message = LightMessage()
    private(set) var messageNote: LightMessage.Note?
    @discardableResult mutating func pinMessage() -> Bool {
        guard prediction != nil,let data=LightMessage.Calibration(receiver),
              let picture=message.snapshot(data) else { return false }
        messageNote=picture
        return true
    }
    var thirdLamp: CutoffFit?
    var pinned: FlightPair.Note?
    private(set) var sensorNote: GateComparison?
    private(set) var visitedSensor = false
    var recordedPair: PulseComparison?
    var tuning = false
    private let emitter: Channel
    private(set) var dial = Setting()
    private(set) var shots: [Observation] = []
    private(set) var replayCount = 0
    private(set) var corrected = false
    private(set) var opened = false
    // Saved predictions must precede the second pulse, even if a later
    // control is restored or the user reviews the opening pulse.
    private(set) var sketch: TurnSketch?
    var canSketch: Bool { !opened && shots.count == 1 }

    @discardableResult mutating func recordSketch(_ a: Int, _ b: Int) -> Bool {
        guard canSketch, let proposal = TurnSketch(a,b), sketch != proposal else { return false }
        sketch = proposal
        return true
    }

    var sketchSummary: String? {
        guard let sketch else { return nil }
        let rows = Channel.allCases.map { channel in
            let reading = TurnSketch.Evidence(shots,channel)
            let mark = sketch[channel]
            return "\(channel.rawValue)  \(TurnSketch.distance(mark)) · " +
                reading.verdict(mark) + " · Possible range " + reading.range
        }
        return "Before pulse 2 · Proposed reach at 460 nm and 0.80 V\n" + rows.joined(separator:"\n")
    }

    private(set) var prediction: Bool?
    // A reading from the detector is a binary signal. The two instantaneous
    // velocities below are model evidence from replaying that same pulse.
    struct Passes: Equatable {
        let source: Channel
        let out: Int
        var back: Int { 100 - out }
        let position: Double
        let kinetic: Double
        var distance: String { Flight.positionText(position) }
        var energy: String { Flight.energyText(kinetic) }

        init?(source: Channel, flight: Flight, first: Int, second: Int) {
            guard (1...99).contains(first), first != 50, second == 100 - first,
                  flight.energy > 0, flight.energy <= flight.barrier else { return nil }
            let early = min(first,second)
            let a = Double(early) / 100, b = Double(100-early) / 100
            let x = flight.position(a), k = flight.kineticEnergy(a)
            guard abs(x - flight.position(b)) < 1e-12, x > 0, x < flight.reach,
                  k > 0, abs(k - flight.kineticEnergy(b)) < 1e-12 else { return nil }
            self.source=source
            out=early
            position=x
            kinetic=k
        }
        var finding: String {
            "Model · Tube \(source.rawValue) at 0.80 V. At \(out)% and \(back)% of the flight, the electron was \(distance) across the gap. Its direction reversed. Its kinetic energy was \(energy) on both passes."
        }
    }
    /// Both strokes belong to one electron. Until the student finds a pair,
    /// no model-generated counterpart or direction can appear in the tube.
    struct PassOverlay: Equatable {
        let pair: Passes
        let selected: Int

        var companion: Int { selected == pair.out ? pair.back : pair.out }
        var caption: String {
            "Model · \(pair.out)% and \(pair.back)% · \(pair.distance) of gap · \(pair.energy) each"
        }
        var spoken: String {
            let leg = selected == pair.out ? "outward" : "returning"
            return caption + ". Selected time, \(selected) percent, " + leg + "."
        }
    }

    /// Once the finding is recorded, the two time markers move together.
    /// Neither dragging nor a trip to the turning point changes the report.
    var passOverlay: PassOverlay? {
        guard let t=scrub, Self.isInterior(t), opened, !exploring,
              prediction == nil, dial == Setting(), current != nil else { return nil }
        if evidence != nil, let probe=Passes(source:emitter,flight:openingFlight,first:t,second:100-t) {
            return PassOverlay(pair:probe,selected:t)
        }
        guard !isSeekingPass,let pair=comparing,t == pair.out || t == pair.back else { return nil }
        return PassOverlay(pair:pair,selected:t)
    }

    /// The live markers and the saved observation are the only two places a
    /// time button may take us. A stale label cannot manufacture a comparison.
    @discardableResult mutating func selectPass(_ time:Int, in pair:Passes) -> Bool {
        guard !isSeekingPass, turnStep == .decide || turnStep == .found,
              time == pair.out || time == pair.back,
              passOverlay?.pair == pair || evidence == pair else { return false }
        setVoltage(80)
        inspect(at:time)
        return passOverlay?.selected == time
    }

    enum Change { case direction, kineticEnergy }
    enum TurnStep { case restore, catchGlow, otherPass, decide, found }
    private(set) var comparing: Passes?
    private(set) var evidence: Passes?
    private(set) var reconsider = false
    private(set) var exploring = false
    var turnStep: TurnStep? {
        guard opened, !exploring, prediction == nil else { return nil }
        if evidence != nil { return .found }
        guard dial == Setting(), current != nil else { return .restore }
        if comparing != nil { return .decide }
        return scrub == nil ? .catchGlow : .otherPass
    }
    var controlFinding: String {
        guard let source else { return "" }
        return "At 460 nm and 1×, both meters were dark at 0.80 V. At 0 V only \(source) lit up."
    }
    var inference: String {
        guard let source else { return "" }
        let other = emitter == .a ? "B" : "A"
        return "At 0.80 V, sodium in \(source) released electrons that turned back. Blue light freed none from magnesium in \(other)."
    }

    @discardableResult mutating func identifyChange(_ change: Change) -> Bool {
        guard !isSeekingPass, turnStep == .decide, let comparing else { return false }
        guard change == .direction else { reconsider=true; return false }
        evidence=comparing
        passAnchor=nil
        reconsider=false
        return true
    }

    @discardableResult mutating func extendStudy() -> Bool {
        guard !isSeekingPass, turnStep == .found else { return false }
        exploring=true
        inspect(at:nil)
        return true
    }

    /// A suggested measurement must start with a clean meter. Deliberate
    /// continuous adjustments in replay can still explore the model.
    mutating func prepareMeasurement(_ tick: Int) {
        guard stage == .measure else { return }
        inspect(at:nil)
        setVoltage(tick)
    }

    private(set) var scrub: Int?

    // Only a deliberate stop in the recorded opening flight can hold a
    // location. Keep this separate from the live cursor and the final receipt.
    private(set) var passAnchor: Int?
    private struct TraceStart {
        let scrub: Int?
        let comparing: Passes?
        let reconsider: Bool
    }
    private var traceStart: TraceStart?
    var isSeekingPass: Bool { traceStart != nil }
    private var canMatchPass: Bool {
        opened && !exploring && prediction == nil && evidence == nil &&
            dial == Setting() && current != nil
    }

    private static func isInterior(_ frame: Int) -> Bool {
        (1...99).contains(frame) && frame != 50
    }
    var openingFlight: Flight {
        Flight(energy: Self.beam(.sodium, .blue).maximumEnergy, barrier: Setting().volts)
    }

    /// Discrete input is a stop. Continuous input is provisional until
    /// finishTrace, including any intermediate SwiftUI slider callbacks.
    mutating func inspect(at percent: Int?) {
        guard opened else { return }
        guard let percent else {
            traceStart=nil
            scrub=nil
            passAnchor=nil
            comparing=nil
            reconsider=false
            return
        }
        if isSeekingPass {
            previewTrace(at:percent)
            return
        }
        let next=min(100,max(0,percent))
        if next != scrub { reconsider=false }
        scrub=next
        guard canMatchPass else {
            passAnchor=nil
            comparing=nil
            return
        }
        // Moving between the two already compared instants is reversible.
        if let pair=comparing, next==pair.out || next==pair.back { return }
        comparing=nil
        guard Self.isInterior(next) else { return }
        if let first=passAnchor {
            comparing=Passes(source:emitter,flight:openingFlight,first:first,second:next)
        } else {
            passAnchor=next
        }
    }

    /// Crossing a matching point during a drag never advances the lesson.
    /// A cancelled drag even restores a pending correction to the learner.
    mutating func previewTrace(at percent: Int) {
        guard opened else { return }
        if traceStart == nil {
            traceStart=TraceStart(scrub:scrub,comparing:comparing,reconsider:reconsider)
            comparing=nil
            reconsider=false
        }
        scrub=min(100,max(0,percent))
    }

    mutating func finishTrace(at percent: Int? = nil) {
        guard isSeekingPass else { return }
        let end=percent ?? scrub
        cancelTrace()
        inspect(at:end)
    }

    mutating func cancelTrace() {
        guard let start=traceStart else { return }
        scrub=start.scrub
        comparing=start.comparing
        reconsider=start.reconsider
        traceStart=nil
    }

    /// A run of arrow-key steps can cross a turn or an old pairing. Never
    /// move the held location to a nearby frame as a side effect of stepping.
    var canHoldPassHere: Bool {
        guard canMatchPass, !isSeekingPass, comparing == nil, let scrub else { return false }
        return Self.isInterior(scrub) && scrub != passAnchor
    }
    @discardableResult mutating func holdPassHere() -> Bool {
        guard canHoldPassHere else { return false }
        passAnchor=scrub
        reconsider=false
        return true
    }

    /// The plate and the turning point cannot form a pair inside the gap.
    /// In the lesson, J and Return move back inside rather than shuttling
    /// between the two plate events. Free replay retains both endpoints.
    var passJumpTitle: String {
        guard let step=scrub else { return "Catch the electron" }
        if turnStep != nil && dial == Setting() && !Self.isInterior(step) {
            return passAnchor != nil || evidence != nil ? "Return to spot" : "Move inside"
        }
        if canHoldPassHere { return "Compare here" }
        return step == 50 ? "Before turn" : "Other pass"
    }
    mutating func replayJump() -> String? {
        guard !isSeekingPass, let step=scrub else { return nil }
        if turnStep != nil, dial == Setting(), !Self.isInterior(step) {
            let next=passAnchor ?? evidence?.out ?? 25
            inspect(at:next)
            return "\(next) percent. " + openingFlight.annotation(next)
        }
        return swapPass()
    }

    /// Use the current frame at activation time. If the student moved away
    /// from the held point, Compare here explicitly requests a new location.
    mutating func swapPass() -> String? {
        guard opened, !isSeekingPass, let step=scrub,
              Self.outcome(.sodium, at:dial) == .returned else { return nil }
        let flight=Flight(energy: Self.beam(.sodium,.blue).maximumEnergy,barrier:dial.volts)
        let next=flight.otherPass(at:step) ?? 25
        if canMatchPass && comparing == nil && Self.isInterior(step) { passAnchor=step }
        inspect(at:next)
        // A jump from the turn itself is a repositioning, not a second stop.
        if !Self.isInterior(step) { comparing=nil }
        return "\(next) percent. " + flight.annotation(next)
    }

    init(emitter: Channel = Bool.random() ? .a : .b) {
        self.emitter = emitter
        shots = [Self.observe(dial, emitter)]
    }
    static func volts(_ n: Int) -> String { String(format: "%.2f V", Double(n) / 100) }
    static func beam(_ metal: Metal, _ lamp: Lamp) -> Beam {
        Beam(wavelength: Double(lamp.wavelength), flux: Double(lamp.rate), metal: metal)
    }
    static func outcome(_ metal: Metal, at setting: Setting) -> Outcome {
        let beam = beam(metal, setting.lamp)
        guard beam.emits else { return .bound }
        return beam.maximumEnergy > setting.volts ? .crossed : .returned
    }
    private static func observe(_ setting: Setting, _ emitter: Channel) -> Observation {
        func detects(_ c: Channel) -> Bool {
            outcome(c == emitter ? .sodium : .magnesium, at: setting) == .crossed
        }
        return Observation(setting: setting, a: detects(.a), b: detects(.b))
    }
    /// Isolate the original pulse from the voltage search. A control uses a
    /// different lamp at the original 0.80 V. It may already be in the log.
    func lampControl(_ lamp:Lamp) -> Observation? {
        shots.first { $0.setting == Setting(lamp:lamp,ticks:80) }
    }
    /// A shared clock for the two plates under one recorded pulse. A
    /// percentage of each tube's own flight would make the slower electron
    /// look farther ahead. The longer nonzero flight sets the common scale.
    struct LampPlayback {
        struct Sample {
            let progress: Double       // local flight fraction for rendering
            let position: Double?      // fraction of gap
            let kinetic: Double?       // eV, retained at arrival
            let arrived: Bool
            let summary: String

            fileprivate init(_ tube: Tube, time: Double) {
                guard let flight=tube.flight else {
                    progress=0
                    position=nil
                    kinetic=nil
                    arrived=false
                    summary="No electron escaped"
                    return
                }
                let p=min(1,time/flight.end)
                progress=p
                position=flight.position(p)
                kinetic=flight.kineticEnergy(p)
                arrived=tube.active && time >= flight.end
                summary=flight.annotation(progress:p)
            }
        }

        let percent: Int
        let duration: Double
        let time: Double
        private let a: Sample
        private let b: Sample
        private let clockDescription: String

        fileprivate init?(a: Tube, b: Tube, percent: Int) {
            let first=a.flight?.end ?? 0, second=b.flight?.end ?? 0
            let end=max(first,second)
            guard end > 0 else { return nil }
            let tick=min(100,max(0,percent)), elapsed=end*(Double(tick)/100)
            self.percent=tick
            duration=end
            time=elapsed
            self.a=Sample(a,time:elapsed)
            self.b=Sample(b,time:elapsed)
            clockDescription=first > 0 && second > 0 ? "of the longer flight" : "of the flight"
        }

        subscript(_ channel: Channel) -> Sample { channel == .a ? a : b }
        var clockLabel: String { "Time \(percent)%" }
        var accessibilityValue: String {
            "\(percent) percent " + clockDescription + ". Tube A. " + a.summary + ". Tube B. " + b.summary + "."
        }
    }

    func lampPlayback(_ lamp: Lamp, at percent: Int) -> LampPlayback? {
        guard opened, let row=lampControl(lamp) else { return nil }
        func tube(_ c: Channel) -> Tube {
            Tube(channel:c,setting:row.setting,metal:metal(c),measured:row.hit(c),preview:false)
        }
        return LampPlayback(a:tube(.a),b:tube(.b),percent:percent)
    }

    /// A one-frame timing observation from the model. The meters themselves
    /// retain only the final yes/no outcomes, never these flight times.
    struct ArrivalNote: Equatable {
        let percent: Int
        let first: Channel
        let other: Channel
        let distance: String
        var observation: String {
            "At \(percent)% of the longer flight, \(first.rawValue) had arrived. \(other.rawValue) was \(distance) across the gap."
        }
        var finding: String { "Model · 260 nm at 0.80 V. " + observation }
    }
    private(set) var arrivalNote: ArrivalNote?

    func singleArrival(at percent: Int) -> ArrivalNote? {
        guard evidence != nil,checkedBoth,(0...100).contains(percent),
              let frame=lampPlayback(.ultraviolet,at:percent),
              frame[.a].arrived != frame[.b].arrived else { return nil }
        let first: Channel=frame[.a].arrived ? .a : .b
        let other: Channel=first == .a ? .b : .a
        guard let x=frame[other].position else { return nil }
        return ArrivalNote(percent:percent,first:first,other:other,distance:Flight.positionText(x))
    }

    @discardableResult mutating func pinArrival(at percent: Int) -> Bool {
        guard let note=singleArrival(at:percent) else { return false }
        arrivalNote=note
        return true
    }

    var checkedBoth: Bool {
        guard opened,let uv=lampControl(.ultraviolet) else { return false }
        return uv.a && uv.b
    }
    var lampFinding: String? {
        guard checkedBoth else { return nil }
        return "At 0.80 V and 1×, both meters responded to 260 nm light. Both were dark at 460 nm."
    }
    @discardableResult mutating func checkMeters(with lamp:Lamp) -> Observation? {
        guard evidence != nil else { return nil }
        if let recorded=lampControl(lamp) { return recorded }
        let row=Self.observe(Setting(lamp:lamp,ticks:80),emitter)
        shots.append(row)
        return row
    }
    // Both meters read buffered outputs. Exchanging them changes neither
    // the tube bias nor which collector was reached. A crossed result must
    // never be counted as a tube observation in the cutoff search.
    struct LeadTest: Equatable {
        enum Brake: Int, CaseIterable { case on = 80, off = 0
            var setting: Setting { Setting(ticks:rawValue) }
            var label: String { setting.voltage }
        }
        let brake: Brake
        let direct: Observation
        let a: Bool
        let b: Bool

        func hit(_ meter:Channel) -> Bool { meter == .a ? a : b }
        var summary: String {
            "Leads crossed · \(brake.label), 460 nm, 1× · Tube B → meter A \(a ? "on" : "off"), tube A → meter B \(b ? "on" : "off")."
        }
    }

    private(set) var leadTests: [LeadTest] = []
    var quietMeter: Channel? {
        guard evidence != nil,let reference=comparison,reference.a != reference.b else { return nil }
        return reference.a ? .b : .a
    }
    func leadResult(_ brake:LeadTest.Brake) -> LeadTest? {
        leadTests.first { $0.brake == brake }
    }
    @discardableResult mutating func crossLeads(at brake:LeadTest.Brake) -> LeadTest? {
        guard quietMeter != nil,
              let direct=controlPair.first(where:{ $0.setting == brake.setting }) else { return nil }
        if let saved=leadResult(brake) { return saved }
        let collectors=Self.observe(brake.setting,emitter)
        let reading=LeadTest(brake:brake,direct:direct,a:collectors.b,b:collectors.a)
        leadTests.append(reading)
        return reading
    }
    var leadFinding: String? {
        guard let meter=quietMeter,!leadTests.isEmpty else { return nil }
        if let reading=leadTests.first(where:{ $0.hit(meter) }) {
            let source=reading.direct.a ? "A" : "B"
            return "At \(reading.brake.label), tube \(source) lit meter \(meter.rawValue) after the swap. That meter can respond."
        }
        return "At 0.80 V, neither connection lit a meter. This test alone cannot rule out a fault."
    }

    var needsBrightControl: Bool {
        dial.lamp == .bright && dial.ticks > 0 && !shots.contains(where: { $0.setting == Setting(lamp:.bright,ticks:0) })
    }
    var brightTip: String {
        if current == nil {
            return dial.ticks == 0 ? "Test 5× blue with the brake off. Then compare with 1× at the same voltage." : "Will brighter blue light change the result?"
        }
        if !needsBrightControl {
            return "One meter lit at 5× with the brake off. Test 1× at 0 V to match the original light."
        }
        if dial.ticks==80 { return "Both meters stayed dark at 1× and 5×. Keep 5× and change only the brake." }
        return "Keep 5× blue. What happens if you release the brake?"
    }

    var current: Observation? { shots.first { $0.setting == dial } }
    var comparison: Observation? { shots.first { $0.setting == Setting(ticks: 0) } }
    /// Only the two pulses that held both wavelength and flux constant.
    var controlPair: [Observation] {
        guard let first=shots.first, let comparison else { return [] }
        return [first,comparison]
    }
    @discardableResult mutating func replay(_ shot: Observation) -> Bool {
        guard stage == .explain, controlPair.contains(shot) else { return false }
        dial=shot.setting
        replayCount += 1
        return true
    }
    var stage: Stage {
        if !opened { return comparison == nil ? .investigate : .explain }
        return high - low == 1 ? .complete : .measure
    }
    func metal(_ c: Channel) -> Metal? {
        guard opened else { return nil }
        return c == emitter ? .sodium : .magnesium
    }
    /// Every visible part, annotation and accessibility label uses this
    /// snapshot. A fresh voltage is silent until fired or explicitly scrubbed.
    struct Tube: Equatable {
        let channel: Channel
        let setting: Setting
        let metal: Metal?
        let measured: Bool?
        let preview: Bool
        var outcome: Outcome? {
            guard measured != nil || preview, let metal else { return nil }
            return DarkMeter.outcome(metal,at:setting)
        }
        var active: Bool { outcome.map { $0 == .crossed } ?? measured ?? false }
        var ready: Bool { preview || measured != nil }
        func indicator(at progress: Double) -> Indicator {
            guard ready else { return .idle }
            // Before unsealing, only the stored result may be shown. A
            // bound electron has no flight to replay.
            guard flight != nil else { return active ? .lit : .dark }
            return .reading(collected:active,progress:progress)
        }
        var meter: String {
            measured.map { $0 ? "Meter on" : "Meter off" } ?? "Unmeasured"
        }
        func modelDescription(at percent: Int?) -> String {
            guard metal != nil else { return "" }
            let value=budget(at:percent)
            guard let outcome else { return value }
            let origin=preview ? "Preview" : "Model"
            if percent != nil, flight != nil { return origin+" · "+value }
            return origin+" · "+outcome.rawValue+" · "+value
        }
        var state: String {
            let status = outcome?.rawValue ?? (measured.map { $0 ? "Signal" : "No signal" } ?? "Unmeasured")
            return preview ? "Model · " + status : status
        }
        var beam: Beam { DarkMeter.beam(metal ?? .sodium,setting.lamp) }
        var flight: Flight? {
            guard let outcome, outcome != .bound else { return nil }
            return Flight(energy:beam.maximumEnergy,barrier:setting.volts)
        }
        func budget(at percent: Int?) -> String {
            guard let metal else { return "" }
            guard ready else { return "Ready to pulse · " + setting.label }
            if let flight, let percent { return flight.annotation(percent) }
            return beam.emits
                ? String(format:"%.3f eV left after escape · %.2f eV barrier",beam.maximumEnergy,setting.volts)
                : String(format:"%.3f eV photon · %.2f eV needed to escape",beam.energy,metal.workFunction)
        }
    }
    func tube(_ channel: Channel) -> Tube {
        let hit = current?.hit(channel)
        return Tube(channel:channel, setting:dial, metal:metal(channel), measured:hit,
                    preview:opened && hit == nil && (scrub != nil || stage == .complete))
    }
    var flightTip: String {
        guard opened else { return "" }
        if dial.ticks == 0 { return "With no brake, the electron crosses the gap at constant speed. Its kinetic energy stays the same." }
        if Self.outcome(.sodium, at: dial) == .crossed {
            return "The electric force slows the outgoing electron. It reaches the collector with kinetic energy left. Try raising the voltage."
        }
        if scrub==50 {
            return "The electron stops here for an instant. The electric force still acts, so it accelerates back toward the plate."
        }
        if scrub != nil {
            return "Try Other pass. The arrow shows velocity. What changes when the electron returns to this same spot? Compare its kinetic energy."
        }
        return "The electric force slows the outgoing electron. At 50% of this flight its kinetic energy is zero. Then it accelerates back to the plate."
    }
    var source: String? { opened ? emitter.rawValue : nil }
    var low: Int {
        shots.filter { $0.setting.lamp == .blue && ($0.a || $0.b) }.map(\.setting.ticks).max() ?? 0
    }
    var high: Int {
        shots.filter { $0.setting.lamp == .blue && !$0.a && !$0.b }.map(\.setting.ticks).min() ?? 80
    }
    var interval: String { "\(Self.volts(low)) < Vₛ ≤ \(Self.volts(high))" }
    var canMeasure: Bool { current == nil && stage != .explain && stage != .complete }
    var useful: Bool { dial.ticks > low && dial.ticks < high }
    /// One tick can settle the question when the known kinetic energy
    /// falls inside an interval whose upper endpoint has already been tested.
    var nearTurn: Bool {
        stage == .measure && Int(ceil(100 * Self.beam(.sodium,.blue).maximumEnergy)) == high
    }
    var replayTip: String {
        if dial.ticks == 0 { return "Look for the lightning bolt in the 0.00 V row. Which meter lights up?" }
        return "Replay 0.00 V (2). The light stayed the same. Which meter came on?"
    }

    /// The next action and its explanation share a source of truth. A student
    /// can make a new observation at any tick, including outside the interval.
    struct Measurement {
        let ticks: Int
        let record: Bool
        let oneBelow: Bool
        let reason: String
        var voltage: String { DarkMeter.volts(ticks) }
        var cue: String {
            if record { return "Record \(voltage) to narrow the gap." }
            if oneBelow { return "Set \(voltage), one tick below the dark reading." }
            return "Try the midpoint, \(voltage). Aim for a 0.01 V gap."
        }
    }
    var measurement: Measurement? {
        guard stage == .measure else { return nil }
        let record = canMeasure && useful
        let oneBelow = nearTurn && (!record || dial.ticks == high - 1)
        let ticks = record ? dial.ticks : oneBelow ? high-1 : (low+high)/2
        let reason: String
        if canMeasure && !useful {
            reason = "\(dial.voltage) is outside the gap. Only a reading between the two marks can narrow it."
        } else if oneBelow {
            reason = "The fastest electron starts with 0.395 eV. Each 0.01 V tick costs it 0.01 eV. Will it reach the mesh at \(Self.volts(ticks))?"
        } else if record {
            reason = "Predict the result at \(dial.voltage). A signal raises the lower limit. A dark meter lowers the upper limit."
        } else if inviteSensor {
            reason = "How much braking just stops the fastest electron? Halve the interval to find out."
        } else {
            reason = "A signal sets a lower limit. A dark meter sets an upper limit. Which will move on your next pulse?"
        }
        return Measurement(ticks:ticks,record:record,oneBelow:oneBelow,reason:reason)
    }
    var canProbe: Bool { opened && current != nil && tube(emitter).flight != nil }
    var inviteSensor: Bool {
        canProbe && stage == .measure && !visitedSensor && sensorNote == nil &&
            dial.ticks == 80 && low == 0 && high == 80
    }
    mutating func visitSensor() {
        if canProbe { visitedSensor = true }
    }
    var initialSensorPosition: Double { sensorNote?.position ?? 1 }
    var sensorPair: FlightPair? { canProbe ? FlightPair(measured:self,holding:dial.ticks) : nil }
    @discardableResult mutating func pinSensor(at position: Double) -> Bool {
        guard let pair=sensorPair,position.isFinite,(0.01...1).contains(position) else { return false }
        sensorNote=GateComparison(pair:pair,position:position)
        return true
    }
    /// A single physical control has two explicit jobs. On a sealed bench
    /// it sets up a pulse. With both controls in the log, only those actual
    /// recordings can be recalled. Hysteresis avoids repeated replays as a
    /// pointer moves across the half-way mark.
    mutating func slideBrake(to tick:Int) {
        switch stage {
        case .investigate: setVoltage(tick)
        case .explain:
            guard tick<=37 || tick>=43 else { return }
            let target=tick<40 ? 0:80
            guard dial.ticks != target,
                  let shot=controlPair.first(where:{$0.setting.ticks==target}) else { return }
            replay(shot)
        case .complete,.measure: break
        }
    }
    mutating func setVoltage(_ value: Int) {
        guard stage != .explain else { return }
        let tick = max(0, min(80, value))
        if dial.ticks != tick {
            cancelTrace()
            passAnchor=nil
            comparing=nil
            reconsider=false
        }
        dial.ticks=tick
    }
    mutating func setLamp(_ lamp: Lamp) {
        guard stage == .investigate else { return }
        dial.lamp = lamp
    }
    @discardableResult mutating func pulse() -> Bool {
        guard canMeasure else { return false }
        shots.append(Self.observe(dial, emitter))
        return true
    }
    mutating func diagnose(_ c: Channel) {
        guard stage == .explain, let control = comparison else { return }
        if !control.hit(c) { corrected = true; return }
        opened = true
        corrected = false
        dial = Setting()
    }
    mutating func midpoint() {
        guard stage == .measure else { return }
        setVoltage((low + high) / 2)
    }
    mutating func predict(_ increases: Bool) {
        guard stage == .complete, prediction == nil else { return }
        prediction = increases
        if receiver.scans.isEmpty { receiver.move(low) }
        tuning = true
    }
    var report: String {
        var lines = ["Threshold • The dark meter"] + shots.map(\.summary)
        if opened {
            lines.append(controlFinding)
            lines.append("Model · " + inference)
            if let evidence { lines.append(evidence.finding) }
            if let lampFinding { lines.append(lampFinding) }
            for reading in leadTests { lines.append(reading.summary) }
            if let leadFinding { lines.append(leadFinding) }
            if let arrivalNote { lines.append(arrivalNote.finding) }
            lines.append("A · \(metal(.a)!.rawValue)    B · \(metal(.b)!.rawValue)")
            lines.append("Stopping potential at 460 nm · " + interval)
        }
        if let sketchSummary { lines.append(sketchSummary) }
        if let recordedPair { lines.append(recordedPair.summary) }
        if let sensorNote { lines.append(sensorNote.summary) }
        if let pinned { lines.append(pinned.summary) }
        if let prediction {
            lines.append("My prediction for five times the photon rate: " + (prediction ? "Higher" : "The same"))
            lines += receiver.notes
            if let thirdLamp { lines += thirdLamp.notes }
            if let messageNote {
                lines.append(messageNote.summary)
                lines += messageNote.pixels
            }
        }
        return lines.joined(separator: "\n")
    }
}

/// Normalized displacement across a parallel plate gap. The time scale is
/// chosen so x = 2 sqrt(K) t − V t², with K in eV and V in volts.
struct Flight {
    let energy: Double
    let barrier: Double
    var closestTime: Int { energy > barrier ? 100 : 50 }
    var reach: Double { position(Double(closestTime)/100) }

    /// Magnify near misses and arrivals within four percent of the stopping
    /// voltage. Always map position to distance, irrespective of camera yaw.
    struct CollectorWindow {
        static let span = 0.04
        let reach: Double
        let arrived: Bool
        func scaled(_ gapFraction: Double) -> Double {
            min(1,max(0,1-(1-gapFraction)/Self.span))
        }
        var description: String {
            arrived ? "Reached the mesh at 100%." :
                "Turned at " + Flight.positionText(reach) + ". Fell short by " + Flight.positionText(1-reach) + " of the gap."
        }
    }
    var collectorWindow: CollectorWindow? {
        guard energy > 0, abs(energy-barrier) <= energy * CollectorWindow.span else { return nil }
        return CollectorWindow(reach:reach,arrived:energy > barrier)
    }
    var end: Double {
        guard energy > 0 else { return 0 }
        if energy <= barrier { return 2 * sqrt(energy) / barrier }
        return 1 / (sqrt(energy) + sqrt(energy - barrier))
    }
    func kineticEnergy(_ progress: Double) -> Double {
        if energy <= barrier {
            // Avoid subtracting nearly equal terms near the turning point.
            let velocityFraction=1-2*min(1,max(0,progress))
            return max(0,energy)*velocityFraction*velocityFraction
        }
        return max(0, energy - position(progress) * barrier)
    }
    static func energyText(_ value: Double) -> String {
        value > 0 && value < 0.001 ? "<0.001 eV" : String(format:"%.3f eV",value)
    }
    static func positionText(_ fraction: Double) -> String {
        if fraction >= 0.99995 && fraction < 1 { return ">99.99%" }
        if fraction > 0 && fraction < 0.00005 { return "<0.01%" }
        return String(format:"%.2f%%",fraction * 100)
    }
    func annotation(_ percent: Int) -> String {
        annotation(progress: Double(min(100,max(0,percent))) / 100)
    }
    func annotation(progress: Double) -> String {
        guard energy > 0 else { return "No electron released" }
        let t=min(1,max(0,progress))
        let turns = energy <= barrier
        let direction = !turns ? (t == 1 ? "Arrived" : "Out")
            : (t < 0.5 ? "Out" : t == 0.5 ? "Turn" : t == 1 ? "Back at plate" : "Back")
        return direction + " · " + Self.positionText(position(t)) + " of gap · " +
            Self.energyText(kineticEnergy(t)) + " kinetic"
    }
    func position(_ progress: Double) -> Double {
        guard energy > 0 else { return 0 }
        let p = min(1, max(0, progress))
        if energy <= barrier { return (energy / barrier) * 4 * p * (1-p) }
        if p == 1 { return 1 }
        let t = p * end
        return max(0, min(1, 2 * sqrt(max(0,energy)) * t - barrier * t * t))
    }
}
