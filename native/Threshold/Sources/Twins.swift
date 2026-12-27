import Foundation

/// Infer an ordered pair of different metals. Only fire() consults the hidden pair.
/// The forecast partitions the public hypotheses, with no access to the next reading.
struct Twins {
    struct Pair: Equatable {
        let a: Metal
        let b: Metal
        func response(_ nm: Int) -> Int {
            (Double(nm) <= a.cutoff ? 2 : 0) + (Double(nm) <= b.cutoff ? 1 : 0)
        }
        var description: String { "A · \(a.rawValue)    B · \(b.rawValue)" }
    }
    struct Shot: Identifiable, Equatable {
        let nm: Int
        let outcome: Int
        let before: Int
        let after: Int
        var id: Int { nm }
        var description: String { "\(nm) nm · \(labels[outcome]) · \(after) left" }
    }
    static let metals = Metal.allCases.sorted { $0.cutoff < $1.cutoff }
    static let pairs = metals.flatMap { a in metals.filter { $0 != a }.map { Pair(a:a, b:$0) } }
    static let labels = ["Neither", "B only", "A only", "Both"]
    private let sample: Pair
    private(set) var possible = pairs
    private(set) var shots = [Shot]()
    private(set) var wrong: String?
    private(set) var solved = false
    private(set) var nm = 310
    var a: Metal? { didSet { wrong = nil } }
    var b: Metal? { didSet { wrong = nil } }

    init(sample: Pair? = nil) { self.sample = sample ?? Self.pairs.randomElement()! }
    var current: Shot? { shots.first { $0.nm == nm } }
    var unique: Bool { possible.count == 1 }
    var ready: Bool { current == nil && !unique }
    var revealed: Pair? { solved ? possible.first : nil }
    var forecast: [Int] {
        possible.reduce(into: [0,0,0,0]) { bins, pair in bins[pair.response(nm)] += 1 }
    }
    var useful: Bool { forecast.filter { $0 > 0 }.count > 1 }
    var bestWorstCase: Int { forecast.max() ?? 0 }
    mutating func tune(_ target: Int) {
        nm = min(700,max(240,Int((Double(target)/5).rounded())*5))
    }
    @discardableResult mutating func fire() -> Bool {
        guard ready else { return false }
        let code = sample.response(nm)
        let old = possible.count
        possible = possible.filter { $0.response(nm) == code }
        shots.append(Shot(nm:nm, outcome:code, before:old, after:possible.count))
        return true
    }
    mutating func identify() {
        guard unique && !solved, let a, let b else { return }
        if a == b { wrong = "The two metals must be different."; return }
        let claim = Pair(a:a, b:b)
        if let conflict = shots.first(where: { claim.response($0.nm) != $0.outcome }) {
            let expected = Self.labels[claim.response(conflict.nm)]
            wrong = "At \(conflict.nm) nm your pair predicts “\(expected)”. The detector read “\(Self.labels[conflict.outcome])”."
            return
        }
        solved = true
    }
    mutating func next() {
        self = Twins(sample: Self.pairs.filter { $0 != sample }.randomElement())
    }
    // Keep a minimal witness for this pair. Only three interior cutoff gaps can
    // split the hypotheses. Equivalent flashes need never be searched twice.
    var proof: [Shot] {
        guard unique else { return [] }
        var kept = shots.filter { $0.after < $0.before }
        for shot in kept.reversed() {
            let other = kept.filter { $0.nm != shot.nm }
            let survivors = Self.pairs.filter { pair in
                other.allSatisfy { pair.response($0.nm) == $0.outcome }
            }
            if survivors.count == 1 { kept = other }
        }
        return kept
    }
    var efficiency: String {
        let wavelengths = proof.map { "\($0.nm) nm" }.joined(separator:", ")
        return "The flashes at " + wavelengths + " alone identify this pair. Try replaying them."
    }
    var report: String {
        var lines = ["Threshold • Twin plates", "A and B are different. Only electron emission is measured."]
        for s in shots {
            lines.append("\(s.nm) nm · \(Self.labels[s.outcome]) · \(s.before) → \(s.after) possible pairs")
        }
        if let revealed { lines.append(revealed.description); lines.append(efficiency) }
        return lines.joined(separator: "\n")
    }
}
