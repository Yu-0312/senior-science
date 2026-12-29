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
    static let pulseCount = 8
    static let incoming = (0..<pulseCount).map { singleSlots.contains($0) ? 1 : 5 }

    /// Observations available to the student, independent of the hidden
    /// arrangement. A single photon is ambiguous until a scan separates it.
    struct Pulse: Equatable, Identifiable {
        enum Source: String { case unknown = "Unresolved", blue = "Blue", violet = "Violet" }
        let id: Int
        let photons: Int
        let source: Source
        let detectedThrough: Int?
        let silentFrom: Int?
        var label: String {
            "Pulse \(id+1) · \(photons) " + (photons == 1 ? "photon" : "photons") + " · " + source.rawValue
        }
        var finding: String {
            switch (detectedThrough, silentFrom) {
            case let (a?, b?):
                let span=DarkMeter.volts(a)+" < Vₛ ≤ "+DarkMeter.volts(b)
                return span
            case let (t?, nil): return "Detected at "+DarkMeter.volts(t)
            case let (nil, t?): return "Silent at "+DarkMeter.volts(t)
            default: return "No scans yet"
            }
        }
    }
    private(set) var selectedPulse: Int?
    mutating func inspect(_ slot: Int) {
        guard Self.incoming.indices.contains(slot) else { return }
        selectedPulse = slot == selectedPulse ? nil : slot
    }
    var pulses: [Pulse] {
        let resolved=scans.first(where: { $0.signal == .clear })
        let history=scans + (stress.map { [$0.lower, $0.upper] } ?? [])
        return Self.incoming.indices.map { i in
            let input=Self.incoming[i]
            let color: Pulse.Source
            if input == 5 { color = .blue }
            else if let resolved { color = resolved.counts[i] == 1 ? .violet : .blue }
            else { color = .unknown }
            let lastHit=history.filter { $0.counts[i] > 0 }.map(\.ticks).max()
            let firstMiss=history.filter { $0.counts[i] == 0 }.map(\.ticks).min()
            return Pulse(id:i,photons:input,source:color,detectedThrough:lastHit,silentFrom:firstMiss)
        }
    }
    let wavelength: Int
    private let slots: Set<Int>
    private(set) var scans: [Scan] = []
    private(set) var ticks = 0
    private(set) var estimate: Int?
    private(set) var draftShift: Int?
    private var forecastMode: Bool?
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
        let counts = Self.incoming.indices.map { i -> Int in
            let rate = Self.incoming[i]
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
    struct RateRow: Identifiable, Equatable {
        let ticks: Int
        let faint: Int
        let bright: Int
        let violet: Int
        var id: Int { ticks }
        var voltage: String { DarkMeter.volts(ticks) }
        var summary: String {
            "\(voltage) • blue 1×: \(faint), blue 5×: \(bright), violet: \(violet) electrons per pulse"
        }
    }
    /// Pick a representative of each observed group. No predicted counts
    /// or hidden slot identities may stand in for a missing observation.
    var blueEvidence: [RateRow] {
        guard blueProven, let low=lastNoise, let high=firstClear else { return [] }
        return [low,high].compactMap { tick in
            guard let scan=scans.first(where:{ $0.ticks==tick }) else { return nil }
            return rates(in:scan)
        }
    }
    func rates(in scan:Scan) -> RateRow? {
        let seen=pulses
        guard let faint=seen.first(where:{ $0.source == .blue && $0.photons==1 }),
              let bright=seen.first(where:{ $0.source == .blue && $0.photons==5 }),
              let violet=seen.first(where:{ $0.source == .violet }),
              scan.counts.count == seen.count else { return nil }
        return RateRow(ticks:scan.ticks,faint:scan.counts[faint.id],
                       bright:scan.counts[bright.id],violet:scan.counts[violet.id])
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

    // The two colors illuminate the same plate. Subtracting the energy
    // balances cancels the work function. This estimate uses the measured
    // blue bracket and photon energies only, never the hidden pulse order.
    var extraEnergy: Double {
        Beam(wavelength:Double(wavelength)).energy - Beam(wavelength:460).energy
    }
    var energyLabel: String { String(format:"+%.3f eV",extraEnergy) }
    var projectedLower: Int? {
        guard blueProven,let lastNoise else { return nil }
        return lastNoise + Int((extraEnergy*100).rounded())
    }
    var violetInterval: String? {
        guard violetProven,let lastClear,let firstDark else { return nil }
        return BrakeScale(low:lastClear,high:firstDark).interval
    }
    var forecastResult: String? {
        guard let estimate,violetProven,let lastClear else { return nil }
        let difference = lastClear - estimate
        if difference == 0 { return "Your predicted interval matches the measurements." }
        let step=abs(difference) == 1 ? "one tick" : "\(abs(difference)) ticks"
        return "The measured interval is \(step) \(difference > 0 ? "above" : "below") your prediction."
    }

    var hasVioletBounds: Bool {
        firstDark != nil || lastClear != firstClear
    }
    /// Only one ruler is live at a time. A draft is separate from a saved
    /// prediction and survives inspecting a scan or returning to the tubes.
    var canForecast: Bool { step == .ceiling && estimate == nil }
    var forecasting: Bool { canForecast && (forecastMode ?? !hasVioletBounds) }
    mutating func showForecast(_ show:Bool) {
        if canForecast { forecastMode=show }
    }
    mutating func draft(_ shift:Int?) {
        guard forecasting,let low=lastNoise else { return }
        draftShift=shift.map { min(79-low,max(0,$0)) }
    }
    var draftLower: Int? {
        guard let low=lastNoise,let draftShift,canForecast else { return nil }
        return low+draftShift
    }
    var blueFinding: String? {
        guard blueProven,let low=lastNoise,let high=firstClear else { return nil }
        return "Both blue levels passed at \(DarkMeter.volts(low)). At \(DarkMeter.volts(high)) only pulses \(channelList) passed."
    }
    // An admissible estimate need not be correct. Rule out only intervals
    // contradicted by the student's own measured endpoints.
    func conflict(at lower:Int) -> String? {
        if let t=lastClear, lower<t {
            return "Violet passed at \(DarkMeter.volts(t)). Shift the dashed mark farther right."
        }
        if let t=firstDark, lower>=t {
            return "Violet stopped at \(DarkMeter.volts(t)). Shift the dashed mark left."
        }
        return nil
    }
    func trial(for lower: Int) -> Int? {
        guard step == .ceiling, estimate == nil, let lastClear, (lastClear..<80).contains(lower),
              conflict(at:lower)==nil else { return nil }
        return [lower,lower+1].first { $0>lastClear && $0<(firstDark ?? 81) }
    }
    /// Pin an interval and put the dial on one of its two marks. Never
    /// substitute a calculated setting or create a reading in this action.
    @discardableResult mutating func predictViolet(_ lower: Int) -> Bool {
        guard let trial=trial(for:lower) else { return false }
        estimate=lower
        draftShift=nil
        forecastMode=nil
        move(trial)
        return true
    }
    // The transferred interval has finite resolution. A scan may require
    // another tick on either side, even after a well placed prediction.
    private var projectionTest: Int? {
        guard step == .ceiling,let lastClear,let projectedLower else { return nil }
        let upper=(firstDark ?? 81)-1
        return min(upper,max(lastClear+1,projectedLower))
    }
    /// Only a setting, never a reading. A separate action is required to
    /// measure, and manual exploration can still choose any untried tick.
    func nextSetting(blueLow:Int, blueHigh:Int) -> Int? {
        guard current != nil else { return nil }
        switch step {
        case .separate:
            return [blueLow,blueHigh].first { t in !scans.contains { $0.ticks == t } }
        case .ceiling:
            // Choosing measurement only should leave the transfer problem
            // open. Bisect observed bounds without computing the answer.
            if estimate == nil { return midpoint ?? 80 }
            return projectionTest ?? midpoint ?? 80
        case .balance, .finished:
            return nil
        }
    }
    var channelList: String {
        guard let scan=scans.first(where:{$0.signal == .clear}) else { return "?" }
        return scan.counts.indices.filter { scan.counts[$0] == 1 }.map { String($0+1) }.joined(separator:" & ")
    }
    mutating func move(_ value:Int) {
        guard step != .finished else { return }
        let range = drift.map { $0...(80-$0) } ?? 0...80
        let next=min(range.upperBound,max(range.lowerBound,value))
        if next != ticks && canForecast { forecastMode=false }
        ticks=next
        if stress?.center != ticks { stress=nil }
    }
    @discardableResult mutating func scan() -> Bool {
        guard !forecasting, current == nil, step == .separate || step == .ceiling else { return false }
        scans.append(sample(ticks))
        // Keep both ends of the simulated supply inside the physical dial.
        if step == .balance {
            draftShift=nil
            forecastMode=nil
            move(firstClear!)
        }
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
        if blueProven {
            rows += blueEvidence.map(\.summary)
            rows.append("Both blue rates stop within the same 0.01 V bracket.")
        }
        if let estimate {
            rows.append("My prediction for \(wavelength) nm • "+BrakeScale(low:estimate,high:estimate+1).interval)
        }
        if let violetInterval {
            rows.append("Violet measured • "+violetInterval+" • "+energyLabel+" per photon compared with blue")
        }
        if let forecastResult { rows.append(forecastResult) }
        if let span {
            rows.append("Clean settings, 0.01 V steps: "+DarkMeter.volts(span.lowerBound)+" to "+DarkMeter.volts(span.upperBound))
        }
        if let stress,let drift,stress.passed {
            rows+=["Stable: "+DarkMeter.volts(stress.center)+" ± "+DarkMeter.volts(drift),stress.lower.summary,stress.upper.summary]
        }
        return rows
    }
}

/// Only use limits the student bracketed on the meter. Supply settings
/// are integer hundredths, so an odd-width measured interval can admit
/// either of two adjacent centers. Testing still samples both endpoints.
extension Beacon {
    struct SupplyWindow: Equatable {
        let span: ClosedRange<Int>
        let center: Int
        let drift: Int
        var low:Int { center-drift }
        var high:Int { center+drift }
        var endpoints:String {
            DarkMeter.volts(low)+" and "+DarkMeter.volts(high)
        }
        var reading:String {
            "Center "+DarkMeter.volts(center)+". Limits "+endpoints +
                ". Violet only from "+DarkMeter.volts(span.lowerBound)+" to "+DarkMeter.volts(span.upperBound)+"."
        }

        // Grab the strip anywhere without displacing the pointer. Selecting
        // unoccupied track seeks directly to that center. Always measure
        // subsequent movement from the start, including on reversal.
        func shifted(start:Double,now:Double) -> Int {
            guard start.isFinite,now.isFinite else { return center }
            let held = start >= Double(low)-0.5 && start <= Double(high)+0.5
            let next = held ? Double(center)+(now-start) : now
            return Int(min(Double(80-drift),max(Double(drift),next)).rounded())
        }
    }

    var supply:SupplyWindow? {
        guard let span,let drift else { return nil }
        return SupplyWindow(span:span,center:ticks,drift:drift)
    }
}
