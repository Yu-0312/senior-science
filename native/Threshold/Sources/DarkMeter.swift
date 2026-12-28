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
    var tuning = false
    private let emitter: Channel
    private(set) var dial = Setting()
    private(set) var shots: [Observation] = []
    private(set) var corrected = false
    private(set) var opened = false
    private(set) var prediction: Bool?
    private(set) var scrub: Int?
    mutating func inspect(at percent: Int?) {
        guard opened else { return }
        scrub = percent.map { min(100, max(0, $0)) }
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
    var stage: Stage {
        if !opened { return comparison == nil ? .investigate : .explain }
        return high - low == 1 ? .complete : .measure
    }
    func metal(_ c: Channel) -> Metal? {
        guard opened else { return nil }
        return c == emitter ? .sodium : .magnesium
    }
    var flightTip: String {
        guard opened else { return "" }
        if dial.ticks == 0 { return "With no brake, the electron crosses the gap at constant speed. Its kinetic energy stays the same." }
        if Self.outcome(.sodium, at: dial) == .crossed {
            return "The electric force slows the outgoing electron. It reaches the collector with kinetic energy left. Try raising the voltage."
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
        tuning = true
    }
    var report: String {
        var lines = ["Threshold • The dark meter"] + shots.map(\.summary)
        if let source {
            lines.append("With the same blue light, \(source) alone lights up at zero bias.")
            lines.append("A · \(metal(.a)!.rawValue)    B · \(metal(.b)!.rawValue)")
            lines.append("Stopping potential at 460 nm · " + interval)
        }
        if let prediction {
            lines.append("My prediction for five times the photon rate: " + (prediction ? "Higher" : "The same"))
            lines += receiver.notes
        }
        return lines.joined(separator: "\n")
    }
}

/// Normalized displacement across a parallel plate gap. The time scale is
/// chosen so x = 2 sqrt(K) t − V t², with K in eV and V in volts.
struct Flight {
    let energy: Double
    let barrier: Double
    var end: Double {
        guard energy > 0 else { return 0 }
        if energy <= barrier { return 2 * sqrt(energy) / barrier }
        return 1 / (sqrt(energy) + sqrt(energy - barrier))
    }
    func kineticEnergy(_ progress: Double) -> Double {
        max(0, energy - position(progress) * barrier)
    }
    func annotation(_ percent: Int) -> String {
        let t = Double(percent) / 100
        let path = Int((position(t) * 100).rounded())
        let direction = energy > barrier ? (percent == 100 ? "Arrived" : "Out")
            : (percent < 50 ? "Out" : percent == 50 ? "Turn" : percent == 100 ? "Back at plate" : "Back")
        return direction + String(format:" · %d%% of gap · %.3f eV kinetic",path,kineticEnergy(t))
    }
    func position(_ progress: Double) -> Double {
        let t = min(1, max(0, progress)) * end
        return max(0, min(1, 2 * sqrt(max(0,energy)) * t - barrier * t * t))
    }
}
