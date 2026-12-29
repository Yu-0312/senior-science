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
    private(set) var prediction: Bool?
    private(set) var scrub: Int?
    mutating func inspect(at percent: Int?) {
        guard opened else { return }
        scrub = percent.map { min(100, max(0, $0)) }
    }

    /// Read the current frame at activation time. A keyboard shortcut can
    /// outlive the particular frame that supplied its visible button label.
    mutating func swapPass() -> String? {
        guard opened, let step = scrub, Self.outcome(.sodium, at: dial) == .returned else { return nil }
        let flight = Flight(energy: Self.beam(.sodium, .blue).maximumEnergy, barrier: dial.volts)
        let next = flight.otherPass(at: step) ?? 25
        inspect(at: next)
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
        dial.ticks = max(0, min(80, value))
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
        if let source {
            lines.append("With the same blue light, \(source) alone lights up at zero bias.")
            lines.append("A · \(metal(.a)!.rawValue)    B · \(metal(.b)!.rawValue)")
            lines.append("Stopping potential at 460 nm · " + interval)
        }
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
        guard energy > 0 else { return "No electron released" }
        let step = min(100, max(0, percent)), t = Double(step) / 100
        let turns = energy <= barrier
        let direction = !turns ? (step == 100 ? "Arrived" : "Out")
            : (step < 50 ? "Out" : step == 50 ? "Turn" : step == 100 ? "Back at plate" : "Back")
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
