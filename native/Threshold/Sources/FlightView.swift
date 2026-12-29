import SwiftUI

/// A pulse owns its clock. Pausing, moving the camera and opening a note
/// keep its position. Firing or recalling another pulse starts at the lamp.
struct FlightPlayback {
    struct State: Equatable {
        let tube: DarkMeter.Tube
        let take: Int
        let cursor: Int?
        let active: Bool
        init(_ lab: DarkMeter, playing: Bool) {
            tube=lab.tube(.a)
            take=lab.replayCount
            cursor=lab.scrub
            active=playing && tube.ready && cursor == nil
        }
    }

    private static let period=2.6
    private var previous: State?
    private var phase=0.0
    private var epoch=Date.distantPast

    func position(_ next: State, at now: Date) -> Double {
        // Particle travel occupies 100/128 of a loop, followed by a hold
        // on the final reading. Keep manual and automatic playback in sync.
        if let percent=next.cursor { return Double(percent)/128 }
        guard let previous, previous.tube == next.tube, previous.take == next.take else {
            return next.active ? 0 : 50.0/128
        }
        guard previous.active else { return phase }
        return (phase + max(0,now.timeIntervalSince(epoch))/Self.period).truncatingRemainder(dividingBy:1)
    }

    mutating func update(_ next: State, at now: Date) {
        phase=position(next,at:now)
        epoch=now
        previous=next
    }
}

/// The two channels share one clock. While sealed, only the lamps and the
/// outside circuit are visible. Replaying a known dial position has no cost.
struct FlightView: View {
    let lab: DarkMeter
    let paused: Bool
    @Environment(\.accessibilityReduceMotion) private var still
    @Binding var camera: BenchCamera
    @State private var origin: BenchCamera?
    @State private var playback = FlightPlayback()
    @Environment(\.scenePhase) private var scene

    var body: some View {
        let input=FlightPlayback.State(lab,playing:!still && !paused && scene == .active)
        TimelineView(.animation(minimumInterval: 1/30, paused: !input.active)) { clock in
            let phase = playback.position(input,at:clock.date)
            VStack(spacing: 12) {
                channel(.a, phase)
                channel(.b, phase)
            }
        }
        .onChange(of:input,initial:true) { _,next in
            playback.update(next,at:Date())
        }
    }

    private func channel(_ c: DarkMeter.Channel, _ phase: Double) -> some View {
        let tube = lab.tube(c)
        let metal = tube.metal
        let replay = tube.metal != nil && tube.measured != nil
        let state = (replay ? "Pulse result · " : "") + tube.state
        let outcome = tube.outcome
        let on = tube.active
        let label = metal?.rawValue ?? "Sealed"
        let color: Color = on ? .sea : (outcome == .returned ? .amber : .secondaryInk)
        return VStack(spacing: 4) {
            HStack(spacing: 9) {
                Text(c.rawValue).bold().foregroundStyle(.black)
                    .frame(width: 24,height: 24).background(Color.white,in: Circle())
                Text(label).fontWeight(.semibold)
                Spacer()
                Label(state,systemImage: on ? "bolt.fill" : outcome == .returned ? "arrow.uturn.left" : "circle.dashed")
                    .fontWeight(.semibold).foregroundStyle(color)
            }
            GeometryReader { proxy in
                VacuumTube(tube:tube,phase:phase,scrub:lab.scrub,camera:camera,viewSize:proxy.size)
                    .contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance:2).onChanged { value in
                        if origin == nil { origin=camera }
                        camera=(origin ?? camera).rotated(by:value.translation,in:proxy.size)
                    }.onEnded { _ in origin=nil })
                    .onTapGesture(count:2) { camera=BenchCamera() }
                    .help("Drag either tube to turn both. Double-click to centre the camera.")
            }.frame(minHeight:74)
            if metal != nil {
                Text(tube.budget(at:lab.scrub)).font(.callout.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                    .frame(maxWidth:.infinity,alignment:.leading)
            }
        }.padding(.horizontal,17).padding(.vertical,13)
            .background(
                RadialGradient(colors:[Color(rgb:0x203a51), Color(rgb:0x102233),Color(rgb:0x101c2c)],
                               center:UnitPoint(x:0.41,y:0.41), startRadius:0,endRadius:370),
                in: RoundedRectangle(cornerRadius:18))
            .overlay(RoundedRectangle(cornerRadius:18).stroke(color.opacity(on ? 0.58 : 0.13)))
            .accessibilityElement(children:.ignore)
            .accessibilityLabel("Tube \(c.rawValue), \(label), \(state). " + tube.budget(at:lab.scrub))
    }
}
