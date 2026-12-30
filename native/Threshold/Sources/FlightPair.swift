import Foundation

/// A shared *physical* clock, scaled to the duration of the returning flight.
/// Independent 0...100% progress values would show two different instants.
struct FlightPair: Equatable {
    let low: Int
    let high: Int
    static let kinetic = DarkMeter.beam(.sodium, .blue).maximumEnergy
    var passing: Flight { Flight(energy: Self.kinetic, barrier: Double(low)/100) }
    var returning: Flight { Flight(energy: Self.kinetic, barrier: Double(high)/100) }
    var turn: Double { returning.position(0.5) }
    var arrival: Double { passing.end / returning.end }
    var remaining: Double { 1-turn }

    init?(measured: DarkMeter, holding tick: Int? = nil) {
        // A sensor may be on an earlier pulse. Keep that pulse, even if
        // another observation has since narrowed the bracket.
        let a = tick.flatMap { $0 <= measured.low ? $0 : nil } ?? measured.low
        let b = tick.flatMap { $0 >= measured.high ? $0 : nil } ?? measured.high
        guard measured.opened,
              tick == nil || tick == a || tick == b,
              let last=measured.shots.first(where: { $0.setting == .init(ticks:a) }),
              let first=measured.shots.first(where: { $0.setting == .init(ticks:b) }),
              last.a != last.b, !first.a, !first.b,
              last.setting.volts < Self.kinetic,first.setting.volts >= Self.kinetic else { return nil }
        low=last.setting.ticks; high=first.setting.ticks
    }

    struct Sample: Equatable {
        let time: Double
        let firstPosition: Double
        let secondPosition: Double
        let firstKinetic: Double
        let secondKinetic: Double
        let collected: Bool
        var turning: Bool { abs(time-0.5) < 1e-8 }
        var direction: String {
            if time == 0 { return "Released" }
            if time >= 1 { return "Back at plate" }
            if turning { return "Turning" }
            return time < 0.5 ? "Outward" : "Returning"
        }
        var status: String { collected ? "At collector" : time == 0 ? "Released" : "Outward" }
    }
    func sample(_ time: Double) -> Sample {
        let t=min(1,max(0,time))
        let u=min(1,t/arrival)
        return Sample(time:t,firstPosition:passing.position(u),secondPosition:returning.position(t),
                      firstKinetic:passing.kineticEnergy(u),secondKinetic:returning.kineticEnergy(t),
                      collected:t >= arrival)
    }
    var gapText: String { String(format:"%.2f%% of the gap",remaining*100) }
    /// Select a degree of magnification that always contains the turn.
    var window: Double {
        [0.04,0.10,0.20,0.40,0.80,1.0].first(where: { remaining <= 0.76 * $0 }) ?? 1
    }
    struct Note: Equatable {
        let pair: FlightPair
        let time: Double
        var reading: Sample { pair.sample(time) }
        /// Retain small displacements that would otherwise print as an
        /// apparent stop while the cursor still says “Returning”.
        var firstPositionText: String { gapText(reading.firstPosition) }
        var secondPositionText: String { gapText(reading.secondPosition) }
        private func gapText(_ value: Double) -> String {
            let nearTurn=abs(value-pair.turn) <= 0.001+1e-12
            let close=abs(reading.firstPosition-reading.secondPosition)<0.001
            return FlightProbe.gapText(value,fine:nearTurn || close)
        }
        var timeText: String {
            let t=reading.time
            let whole=(t*1000).rounded()
            // An exact tenth needs no trailing zeroes unless it would
            // conceal a distinct turn or arrival on the same clock.
            if abs(t*1000-whole)<1e-9 && ![0.5,pair.arrival].contains(where:{
                abs($0-t)>1e-12 && ($0*1000).rounded()==whole
            }) { return String(format:"%.1f%%",t*100) }
            return SensorTrack.Clock([t,0.5,pair.arrival]).label(t)
        }
        var summary: String {
            let a=DarkMeter.volts(pair.low), b=DarkMeter.volts(pair.high)
            let t=timeText
            let x=firstPositionText
            let y=secondPositionText
            return "Linked clock at " + t + " of the return flight\n"
                + a + " · " + x + " · " + reading.status + "\n"
                + b + " · " + y + " · " + reading.direction
        }
    }
}

extension DarkMeter {
    var pair: FlightPair? { FlightPair(measured:self) }
    mutating func pinFlights(at value: Double) {
        guard let pair, value.isFinite else { return }
        pinned = FlightPair.Note(pair:pair, time:min(1,max(0,value)))
    }
}
