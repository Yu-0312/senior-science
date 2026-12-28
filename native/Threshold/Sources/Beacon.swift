import Foundation

/// A sodium receiver sees eight consecutive, equal-duration light pulses.
/// The count scale is idealized: every photon launches one fastest normal electron.
/// A clean run must reject all six blue pulses and keep the two violet pulses.
struct Beacon {
    enum Signal: String, CaseIterable {
        case noise = "Blue leakage", clear = "Violet only", dark = "No signal"
    }
    struct Scan: Identifiable, Equatable {
        let ticks: Int
        let counts: [Int]
        var id: Int { ticks }
        var signal: Signal {
            if counts.contains(5) { return .noise }
            return counts.contains(1) ? .clear : .dark
        }
        var voltage: String { DarkMeter.volts(ticks) }
        var summary: String { voltage + " • " + signal.rawValue + " • " + counts.map(String.init).joined(separator:" ") }
    }
    struct Stress: Equatable {
        let center: Int
        let lower: Scan
        let upper: Scan
        var passed: Bool { lower.signal == .clear && upper.signal == .clear }
        var feedback: String {
            if passed { return "Both extremes keep the same two pulses. Your receiver holds the signal even when its supply drifts." }
            if lower.signal == .noise { return "Blue leaks through at the lower end. Move your setting up." }
            return "The beacon goes dark at the upper end. Move your setting down."
        }
    }
    enum Step { case separate, ceiling, balance, finished }

    static let wavelengths = [410,420,430]
    static let singleSlots = [0,2,3,5,6]
    let wavelength: Int
    private let slots: Set<Int>
    private(set) var scans: [Scan] = []
    private(set) var ticks = 0
    private(set) var stress: Stress?
    private(set) var attempts = 0

    init(wavelength: Int = Beacon.wavelengths.randomElement()!,
         slots: Set<Int> = Set(Beacon.singleSlots.shuffled().prefix(2))) {
        precondition(Self.wavelengths.contains(wavelength))
        precondition(slots.count == 2 && slots.isSubset(of: Self.singleSlots))
        self.wavelength = wavelength
        self.slots = slots
    }

    func sample(_ t: Int) -> Scan {
        let counts = (0..<8).map { i -> Int in
            let rate = Self.singleSlots.contains(i) ? 1 : 5
            let beam = Beam(wavelength: Double(slots.contains(i) ? wavelength : 460), flux: Double(rate), metal: .sodium)
            return beam.emits && beam.maximumEnergy > Double(t)/100 ? rate : 0
        }
        return Scan(ticks:t, counts:counts)
    }
    var current: Scan? { scans.first { $0.ticks == ticks } }
    var lastNoise: Int? { scans.filter { $0.signal == .noise }.map(\.ticks).max() }
    var firstClear: Int? { scans.filter { $0.signal == .clear }.map(\.ticks).min() }
    var lastClear: Int? { scans.filter { $0.signal == .clear }.map(\.ticks).max() }
    var firstDark: Int? { scans.filter { $0.signal == .dark }.map(\.ticks).min() }
    var blueProven: Bool {
        guard let a=lastNoise, let b=firstClear else { return false }
        return b-a == 1
    }
    var violetProven: Bool {
        guard let a=lastClear, let b=firstDark else { return false }
        return b-a == 1
    }
    var step: Step {
        if !blueProven { return .separate }
        if !violetProven { return .ceiling }
        return stress?.passed == true ? .finished : .balance
    }
    // Distinguish sampled limits from the continuous physical cutoff.
    var span: ClosedRange<Int>? {
        guard blueProven,violetProven,let firstClear,let lastClear else { return nil }
        return firstClear...lastClear
    }
    var drift: Int? { span.map { ($0.upperBound-$0.lowerBound)/2 } }
    var midpoint: Int? {
        guard step == .ceiling, let lastClear, let firstDark else { return nil }
        return (lastClear+firstDark)/2
    }
    var channelList: String {
        guard let scan=scans.first(where:{$0.signal == .clear}) else { return "?" }
        return scan.counts.indices.filter { scan.counts[$0] == 1 }.map { String($0+1) }.joined(separator:" & ")
    }
    mutating func move(_ value:Int) {
        guard step != .finished else { return }
        let range = drift.map { $0...(80-$0) } ?? 0...80
        ticks=min(range.upperBound,max(range.lowerBound,value))
        if stress?.center != ticks { stress=nil }
    }
    @discardableResult mutating func scan() -> Bool {
        guard current == nil, step == .separate || step == .ceiling else { return false }
        scans.append(sample(ticks))
        // Keep both ends of the simulated supply inside the physical dial.
        if step == .balance { move(firstClear!) }
        return true
    }
    @discardableResult mutating func test() -> Bool {
        guard step == .balance,let drift,stress == nil else { return false }
        attempts+=1
        stress=Stress(center:ticks,lower:sample(ticks-drift),upper:sample(ticks+drift))
        return true
    }
    var notes: [String] {
        var rows=["Sodium receiver • 460 nm blue at 1× and 5× • "+String(wavelength)+" nm violet at 1×"]
        rows+=scans.map(\.summary)
        if blueProven { rows.append("Both blue rates stop within the same 0.01 V bracket.") }
        if let span {
            rows.append("Clean settings, 0.01 V steps: "+DarkMeter.volts(span.lowerBound)+" to "+DarkMeter.volts(span.upperBound))
        }
        if let stress,let drift,stress.passed {
            rows+=["Stable: "+DarkMeter.volts(stress.center)+" ± "+DarkMeter.volts(drift),stress.lower.summary,stress.upper.summary]
        }
        return rows
    }
}
