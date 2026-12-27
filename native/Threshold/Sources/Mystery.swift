import Foundation

/// A binary detector. It exposes one bit per measured wavelength.
/// A positive result supplies a lower bound on the cutoff (inclusive).
/// A negative result supplies an upper bound (exclusive).
struct Mystery {
    struct Reading: Equatable, Identifiable {
        let nm: Int
        let emitted: Bool
        var id: Int { nm }
        var outcome: String { emitted ? "Escaped" : "Stayed" }
        var fullText: String { "\(nm) nm · " + (emitted ? "Electrons escaped" : "No emission") }
    }
    static let limits = 240...700
    static let precision = 15
    static let step = 5
    private let sample: Metal
    private(set) var readings = [Reading]()
    private(set) var setting = 470
    private(set) var guess: Metal?
    private(set) var hintUsed = false

    init(sample: Metal = Metal.allCases.randomElement() ?? .magnesium) {
        self.sample = sample
    }
    var isSolved: Bool { canIdentify && guess == sample }
    var revealed: Metal? { isSolved ? sample : nil }
    var current: Reading? { readings.first { $0.nm == setting } }
    var longestYes: Int? { readings.filter(\.emitted).map(\.nm).max() }
    var shortestNo: Int? { readings.filter { !$0.emitted }.map(\.nm).min() }
    var span: Int? {
        guard let yes = longestYes, let no = shortestNo else { return nil }
        return no - yes
    }
    var canIdentify: Bool { (span ?? Int.max) <= Self.precision }
    var bracket: String {
        switch (longestYes, shortestNo) {
        case (.some(let yes), .some(let no)): "\(yes) ≤ λ₀ < \(no) nm"
        case (.some(let yes), nil): "λ₀ ≥ \(yes) nm"
        case (nil, .some(let no)): "λ₀ < \(no) nm"
        case (nil, nil): "No evidence yet"
        }
    }
    var spokenRange: String {
        let yes = longestYes.map { "at least \($0) nanometers" }
        let no = shortestNo.map { "less than \($0) nanometers" }
        return readings.isEmpty ? "No evidence yet." :
            "The cutoff is " + [yes, no].compactMap { $0 }.joined(separator: " and ") + "."
    }
    var energyBounds: String? {
        guard let yes = longestYes, let no = shortestNo else { return nil }
        // Round outwards so that the displayed interval always contains the solution.
        let low = floor(Beam.hc / Double(no) * 100) / 100
        let high = ceil(Beam.hc / Double(yes) * 100) / 100
        return String(format: "%.2f < φ ≤ %.2f eV", low, high)
    }
    var beam: Beam { Beam(wavelength: Double(setting), flux: 2, metal: sample) }
    var nextSetting: Int? {
        if canIdentify { return nil }
        let low = longestYes ?? Self.limits.lowerBound
        let high = shortestNo ?? Self.limits.upperBound
        let midpoint = Int((Double(low + high) / (2 * Double(Self.step))).rounded()) * Self.step
        return stride(from: low, through: high, by: Self.step)
            .filter { nm in !readings.contains(where: { $0.nm == nm }) }
            .min { abs($0 - midpoint) < abs($1 - midpoint) }
    }
    var advice: String {
        if let guess, !isSolved {
            let failed = readings.filter { ($0.nm <= Int(guess.cutoff)) != $0.emitted }.first
            if let failed {
                let effect = failed.emitted ? "would keep electrons bound" : "would release electrons"
                return "\(guess.rawValue) \(effect) at \(failed.nm) nm. Your detector showed the opposite. Check the range."
            }
        }
        if canIdentify { return "Which sample’s cutoff falls inside your measured range?" }
        if readings.isEmpty { return "Fire a pulse. A shorter wavelength gives each photon more energy." }
        if longestYes == nil { return "No electrons escaped. Try a shorter wavelength to find one that works." }
        if shortestNo == nil { return "Electrons escaped. Try a longer wavelength until they stay bound." }
        return "Test between your two closest opposite outcomes. Narrow the gap to 15 nm or less."
    }
    mutating func tune(_ nm: Int) {
        let bounded = max(Self.limits.lowerBound, min(Self.limits.upperBound, nm))
        setting = Int((Double(bounded) / Double(Self.step)).rounded()) * Self.step
    }
    mutating func suggest() {
        if let nextSetting { tune(nextSetting); hintUsed = true }
    }
    @discardableResult mutating func measure() -> Bool {
        guard !canIdentify, current == nil else { return false }
        readings.append(Reading(nm: setting, emitted: beam.emits))
        return true
    }
    mutating func identify(_ candidate: Metal) {
        guard canIdentify && !isSolved else { return }
        guess = candidate
    }
    mutating func another() {
        let others = Metal.allCases.filter { $0 != sample }
        self = Mystery(sample: others.randomElement() ?? .sodium)
    }
    // Reconstruct only what the observer knew immediately after each shot.
    struct Snapshot: Identifiable {
        let index: Int
        let reading: Reading
        let lower: Int?
        let upper: Int?
        let moved: Bool
        var id: Int { reading.nm }
        var change: String {
            if !moved { return "No change to the range" }
            if let lower, let upper { return "\(lower) ≤ λ₀ < \(upper) nm" }
            if let lower { return "λ₀ ≥ \(lower) nm" }
            if let upper { return "λ₀ < \(upper) nm" }
            return "No evidence yet"
        }
        var explanation: String {
            guard moved else { return "This result confirmed what you already knew." }
            if reading.emitted {
                return "This rules out cutoffs below \(reading.nm) nanometers."
            }
            return "This rules out cutoffs at or above \(reading.nm) nanometers."
        }
    }
    var snapshots: [Snapshot] {
        var lower: Int?, upper: Int?
        return readings.enumerated().map { i, r in
            let oldLower = lower, oldUpper = upper
            if r.emitted { lower = max(lower ?? r.nm, r.nm) }
            else { upper = min(upper ?? r.nm, r.nm) }
            return Snapshot(index: i + 1, reading: r, lower: lower, upper: upper,
                            moved: oldLower != lower || oldUpper != upper)
        }
    }

    var report: String {
        var lines = ["Threshold • Mystery plate", "Ideal one-photon model · 2× photon rate",
                     "Pulses: \(readings.count) · Midpoint hint: \(hintUsed ? "used" : "unused")"]
        for shot in snapshots {
            lines.append("\(shot.index). \(shot.reading.fullText) · \(shot.change)")
        }
        lines.append(spokenRange)
        if let energyBounds { lines.append("Work function: " + energyBounds) }
        if let revealed {
            lines.append("\(revealed.rawValue) · " + String(format: "%.2f eV · %.1f nm", revealed.workFunction, revealed.cutoff))
        }
        return lines.joined(separator: "\n")
    }
}
