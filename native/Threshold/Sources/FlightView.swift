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
    private var unlock: Date?
    static let lift = 0.64

    // The sleeve travels once, after a supported diagnosis. Resuming an
    // existing investigation, Reduce Motion and direct inspection skip it.
    func aperture(_ next:State,at now:Date) -> Double {
        guard next.tube.metal != nil else { return 0 }
        guard next.active,let previous else { return 1 }
        if previous.tube.metal == nil { return 0 }
        guard let unlock,next == previous else { return 1 }
        let x=min(1,max(0,now.timeIntervalSince(unlock)/Self.lift))
        return x*x*(3-2*x)
    }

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
        guard next != previous else { return }
        let lifting=previous != nil && previous?.tube.metal == nil && next.tube.metal != nil && next.active
        unlock=lifting ? now : nil
        phase=position(next,at:now)
        epoch=lifting ? now.addingTimeInterval(Self.lift) : now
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
    let inspect: (Int)->Void
    @State private var origin: BenchCamera?
    @State private var playback = FlightPlayback()
    @Environment(\.scenePhase) private var scene

    var body: some View {
        let input=FlightPlayback.State(lab,playing:!still && !paused && scene == .active)
        TimelineView(.animation(minimumInterval: 1/30, paused: !input.active)) { clock in
            let phase = playback.position(input,at:clock.date)
            let aperture = playback.aperture(input,at:clock.date)
            VStack(spacing: 12) {
                channel(.a, phase, aperture)
                channel(.b, phase, aperture)
            }
        }
        .onChange(of:input,initial:true) { _,next in
            playback.update(next,at:Date())
        }
    }

    private func channel(_ c: DarkMeter.Channel, _ phase: Double, _ aperture:Double) -> some View {
        let tube = lab.tube(c)
        let metal = tube.metal
        let replay = tube.metal != nil && tube.measured != nil
        let state = (replay ? "Pulse result · " : "") + tube.state
        let outcome = tube.outcome
        let on = tube.active
        let label = metal?.rawValue ?? "Sealed"
        let color: Color = on ? .sea : (outcome == .returned ? .amber : .secondaryInk)
        let detail=tube.flight?.collectorWindow
        let budget=tube.budget(at:lab.scrub)
        let magnified=detail != nil || lab.tube(c == .a ? .b : .a).flight?.collectorWindow != nil
        return VStack(spacing: magnified ? 2 : 4) {
            HStack(spacing: 9) {
                Text(c.rawValue).bold().foregroundStyle(.black)
                    .frame(width: 24,height: 24).background(Color.white,in: Circle())
                Text(label).fontWeight(.semibold)
                Spacer()
                Label(state,systemImage: on ? "bolt.fill" : outcome == .returned ? "arrow.uturn.left" : "circle.dashed")
                    .fontWeight(.semibold).foregroundStyle(color)
            }.accessibilityHidden(true)
            GeometryReader { proxy in
                VacuumTube(tube:tube,phase:phase,scrub:lab.scrub,camera:camera,viewSize:proxy.size,aperture:aperture)
                    .contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance:2).onChanged { value in
                        if origin == nil { origin=camera }
                        camera=(origin ?? camera).rotated(by:value.translation,in:proxy.size)
                    }.onEnded { _ in origin=nil })
                    .onTapGesture(count:2) { camera=BenchCamera() }
                    .help("Drag either tube to turn both. Double-click to centre the camera.")
            }.frame(minHeight:magnified ? 65 : 74)
            if metal != nil {
                HStack(spacing:7) {
                    Text(budget).font(.callout.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                        .fixedSize(horizontal:false,vertical:true)
                        .frame(maxWidth:.infinity,alignment:.leading)
                        .accessibilityHidden(true)
                    if let flight=tube.flight,let detail {
                        Button { inspect(flight.closestTime) } label: {
                            MeshGauge(detail:detail)
                        }
                        .buttonStyle(.plain)
                        .keyboardShortcut("t",modifiers:[])
                        .help("Last 4% of the gap. Show the closest approach (T).")
                        .accessibilityLabel("Show closest approach. " + detail.description)
                    }
                }.frame(minHeight:magnified ? 35 : 14)
            }
        }.padding(.horizontal,17).padding(.vertical,magnified ? 7 : 13)
            .background(
                RadialGradient(colors:[Color(rgb:0x203a51), Color(rgb:0x102233),Color(rgb:0x101c2c)],
                               center:UnitPoint(x:0.41,y:0.41), startRadius:0,endRadius:370),
                in: RoundedRectangle(cornerRadius:18))
            .overlay(RoundedRectangle(cornerRadius:18).stroke(color.opacity(on ? 0.58 : 0.13)))
            .accessibilityElement(children:.contain)
            .accessibilityLabel("Tube \(c.rawValue), \(label), \(state). " + budget)
    }
}

/// The projected end of a tube is only a few points wide. This orthogonal
/// ruler keeps the closest approach readable throughout the entire replay.
struct MeshGauge: View {
    let detail: Flight.CollectorWindow
    var body: some View {
        let color: Color=detail.arrived ? .sea : .amber
        VStack(spacing:2) {
            HStack(spacing:2) {
                Text("96%")
                Spacer(minLength:1)
                Text(detail.arrived ? "Reached 100%" : "Turn " + Flight.positionText(detail.reach))
                    .bold().foregroundStyle(color)
                Spacer(minLength:1)
                Text("Mesh")
            }.font(.system(size:11,design:.rounded).monospacedDigit())
            Canvas { g,s in
                let x0=2.0,x1=s.width-5,y=s.height/2
                let end=x0+(x1-x0)*detail.scaled(detail.reach)
                func bar(_ x:Double,_ w:Double,_ h:Double,_ tint:Color) {
                    g.fill(Path(CGRect(x:x,y:y-h/2,width:w,height:h)),with:.color(tint))
                }
                bar(x0,x1-x0,1,.secondaryInk.opacity(0.5))
                for j in 0..<8 {
                    bar(x0+(x1-x0)*Double(j)/8,1,j%2 == 0 ? 8 : 4,.secondaryInk)
                }
                bar(x1,2,12,.white)
                bar(x1+3,1,12,.secondaryInk)
                bar(x0,end-x0,2,color)
                if detail.arrived {
                    g.fill(Path(ellipseIn:CGRect(x:end-4,y:y-4,width:8,height:8)),with:.color(color))
                } else {
                    bar(end-1.5,3,12,color)
                    var turn=Path()
                    turn.addLines([CGPoint(x:end-5,y:y-4),CGPoint(x:end,y:y),CGPoint(x:end-5,y:y+4)])
                    g.stroke(turn,with:.color(color),lineWidth:2)
                }
            }.frame(height:12)
        }
        .foregroundStyle(Color.secondaryInk).frame(width:164).padding(.horizontal,8).padding(.vertical,4)
        .background(Color.ink.opacity(0.7),in:RoundedRectangle(cornerRadius:8))
        .overlay(RoundedRectangle(cornerRadius:8).stroke(color.opacity(0.4)))
        .contentShape(Rectangle())
        .accessibilityElement(children:.ignore)
        .accessibilityLabel(detail.description)
    }
}
