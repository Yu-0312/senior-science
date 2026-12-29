import SwiftUI

/// Non-interacting plane inside a single model flight. In normalized gap
/// units x = 2 sqrt(K) t − V t². The two roots describe different instants
/// with identical kinetic energy at the sensor.
struct FlightProbe {
    enum Reading: Equatable {
        case passage(Double)
        case pair(Double,Double)
        case tangent
        case beyond

        var times: [Double] {
            switch self {
            case let .passage(t): [t]
            case let .pair(a,b): [a,b]
            case .tangent: [0.5]
            case .beyond: []
            }
        }
        var headline: String {
            switch self {
            case .passage: "One crossing"
            case .pair: "Two crossings"
            case .tangent: "Touches the sensor"
            case .beyond: "Out of reach"
            }
        }
    }
    let flight: Flight
    let position: Double

    init(flight: Flight, position: Double) {
        self.flight=flight
        self.position=position.isFinite ? min(1,max(0.01,position)) : 1
    }
    var reach: Double { flight.reach }
    var reading: Reading {
        guard flight.energy > 0 else { return .beyond }
        let returns=flight.energy <= flight.barrier
        if returns && abs(reach-position) < 1e-12 { return .tangent }
        if position > reach { return .beyond }
        let energy=max(0,flight.energy-flight.barrier*position)
        // Rationalized earlier root is stable near the emitter and at 0 V.
        let t=min(1,position/(sqrt(flight.energy)+sqrt(energy))/flight.end)
        return returns ? .pair(t,1-t) : .passage(t)
    }
    var details: String {
        switch reading {
        case .beyond:
            "The electron turns at "+Flight.positionText(reach)+" of the gap. Move the sensor toward the source until it sees the electron."
        case .tangent:
            "The electron arrives with zero kinetic energy and reverses here. Move the sensor a little left to split one instant into two."
        case .passage:
            "The electron passes once with "+Flight.energyText(max(0,flight.energy-flight.barrier*position))+" of kinetic energy. It reaches the collector."
        case .pair:
            "One electron, two directions. At this position its kinetic energy is "+Flight.energyText(max(0,flight.energy-flight.barrier*position))+" on both passes."
        }
    }
    static func coordinate(_ position: Double) -> Double { 220*position-110 }

    /// The camera can be tilted. Use the projected flight axis so that the
    /// indicator remains tangent to the electron path in every view.
    static func axis(in view: BenchProjection, returning: Bool) -> CGVector {
        let a=view.screen(InstrumentPoint(-110))
        let b=view.screen(InstrumentPoint(110))
        let dx=b.x-a.x, dy=b.y-a.y
        let scale=(returning ? -1.0 : 1.0)/max(hypot(dx,dy),0.001)
        return CGVector(dx:dx*scale,dy:dy*scale)
    }

    /// Invert the live perspective along the electrode axis. Interpolating
    /// between screen endpoints would bias the reading on a tilted tube.
    static func position(at x: CGFloat, in view: BenchProjection) -> Double {
        var lower=0.01, upper=1.0
        for _ in 0..<32 {
            let mid=(lower+upper)/2
            if view.screen(InstrumentPoint(coordinate(mid))).x < x { lower=mid }
            else { upper=mid }
        }
        return (lower+upper)/2
    }
}


enum SensorGate {
    static func draw(_ context:inout GraphicsContext,view:BenchProjection,size:CGSize,position:Double,tint:Color) {
        let plane=FlightProbe.coordinate(position)
        let dot=view.screen(InstrumentPoint(plane))
        var gate=Path()
        for i in 0...80 {
            let p=view.rim(plane,39,Double(i)*Double.pi/40)
            if i==0 { gate.move(to:p) } else { gate.addLine(to:p) }
        }
        context.fill(gate,with:.color(tint.opacity(0.08)))
        context.stroke(gate,with:.color(tint),lineWidth:2)
        let leader=Path { p in
            p.move(to:CGPoint(x:dot.x,y:15))
            p.addLine(to:CGPoint(x:dot.x,y:size.height-13))
        }
        context.stroke(leader,with:.color(tint.opacity(0.85)),style:StrokeStyle(lineWidth:1,dash:[3,4]))
        context.fill(Path(roundedRect:CGRect(x:dot.x-17,y:3,width:34,height:16),cornerRadius:8),with:.color(tint))
        for offset in [-5.0,0,5.0] {
            context.fill(Path(CGRect(x:dot.x+offset-1,y:7,width:2,height:8)),with:.color(.ink))
        }
    }
}

struct SensorView: View {
    let tube: DarkMeter.Tube
    let flight: Flight
    @Binding var camera: BenchCamera
    @State var position = 0.35
    @State var returning = false
    @StateObject var playback = SensorPlayback()
    var pair: FlightPair?
    var pin: ((Double) -> Void)?
    @State var comparing = false
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var scene
    private var probe: FlightProbe { FlightProbe(flight:flight,position:position) }
    private var reading: FlightProbe.Reading { probe.reading }
    private var track: SensorTrack { SensorTrack(reading:reading) }
    private var contacts: Int { playback.elapsed.map { track.events(at:$0) } ?? 0 }
    private var replayTime: Double? {
        guard let seconds=playback.elapsed else { return nil }
        return track.positionInTime(at:seconds,reduceMotion:still)
    }
    private var backSelected: Bool { playback.active ? contacts==2 : returning }
    private var time: Double {
        if let t=replayTime { return t }
        if case let .pair(a,b) = reading { return returning ? b : a }
        return reading.times.first ?? 0.5
    }
    private var tint: Color {
        if case .pair = reading, backSelected { return .amber }
        return reading == .beyond ? .amber : .sea
    }
    private var description: String {
        (reading.times.map { Flight.positionText($0)+" of the flight" } + [probe.details]).joined(separator:". ")
    }
    private func set(_ x: Double) {
        playback.stop()
        position=min(1,max(0.01,x))
    }
    private func crossing(_ back: Bool, at instant: Double) -> some View {
        let selected = back == backSelected && (!playback.active || contacts>0)
        let color: Color = back ? .amber : .sea
        let when = Flight.positionText(instant)
        let title = back ? "Back" : "Out"
        return Button { playback.stop(); returning=back } label: {
            Label(title+"  "+when,systemImage:back ? "arrow.left" : "arrow.right")
                .font(.callout.weight(.semibold))
                .foregroundStyle(selected ? Color.ink : color)
                .padding(.horizontal,12).frame(minHeight:29)
                .background(selected ? color : color.opacity(0.08),in:.capsule)
                .overlay(Capsule().stroke(color.opacity(selected ? 1 : 0.55)))
                .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .help(back ? "Show the return crossing" : "Show the outward crossing")
        .accessibilityLabel(back ? "Return crossing" : "Outward crossing")
        .accessibilityValue(when+" of flight time")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
    var body: some View {
        if comparing, let pair, let pin {
            CompareSensor(pair:pair,channel:tube.channel,position:$position,close:{ comparing=false;returning=false },pin:pin)
        } else {
            single
        }
    }

    private var single: some View {
        VStack(alignment:.leading,spacing:12) {
            VStack(spacing:6) {
                HStack {
                    Label("Virtual sensor",systemImage:"scope").foregroundStyle(Color.sea)
                    Spacer()
                    Text(tube.setting.label).foregroundStyle(Color.secondaryInk)
                    Spacer()
                    if let detail=flight.collectorWindow {
                        MeshGauge(detail:detail)
                        Spacer()
                    }
                    Text(tube.preview ? "Preview" : "Recorded pulse")
                }.font(.headline.monospacedDigit())
                instrument
                HStack {
                    Text("Drag across the tube").foregroundStyle(Color.secondaryInk)
                    Spacer()
                    Button("Angle") { camera=BenchCamera() }
                    Button("Section") { camera = .section }
                    Button("Reverse") { camera = .detail }
                }.buttonStyle(.borderless).foregroundStyle(Color.sea)
            }.padding(14).panel(18)
            HStack {
                Text("Position").fontWeight(.semibold)
                Text(Flight.positionText(position)).foregroundStyle(Color.sea)
                    .monospacedDigit().frame(minWidth:69,alignment:.leading)
                Slider(value:Binding(get:{position},set:{set(($0*1000).rounded()/1000)}),in:0.01...1)
                    .accessibilityLabel("Sensor position across the gap")
                    .accessibilityValue(Flight.positionText(position)+". "+reading.headline+". "+description)
                    .accessibilityAdjustableAction { direction in
                        set(position+(direction == .increment ? 0.01 : -0.01))
                    }
                if flight.energy <= flight.barrier {
                    Button("At turn") { set(probe.reach) }.help("Put the sensor at the point where the electron reverses")
                }
                Button("At collector") { set(1) }
            }.controlSize(.large)
            VStack(alignment:.leading,spacing:8) {
                HStack(spacing:10) {
                    Text(reading.headline).font(.title3.bold()).foregroundStyle(tint)
                    Spacer()
                    if case let .pair(a,b) = reading {
                        crossing(false,at:a)
                        crossing(true,at:b)
                    } else if let t=reading.times.first {
                        Text("At "+Flight.positionText(t)+" of the flight")
                    }
                }.frame(height:31).monospacedDigit()
                timeline
                Text(probe.details).lineSpacing(2).fixedSize(horizontal:false,vertical:true)
                    .frame(minHeight:39,alignment:.topLeading)
            }.padding(14).panel(15)
            replayControls
        }
        .onDisappear { playback.stop() }
        .onChange(of:scene) { _,phase in if phase != .active { playback.stop() } }
    }

    private var replayControls: some View {
        HStack(spacing:10) {
            Button {
                if playback.active { playback.stop() }
                else { playback.start(track,audible:false) }
            } label: {
                Label(playback.active ? "Stop" : "Replay",systemImage:playback.active ? "stop.fill" : "play.fill")
            }
            .keyboardShortcut("r",modifiers:[])
            .help("Replay silently or stop playback (R). The sensor never absorbs the electron.")
            Button {
                playback.start(track,audible:true)
            } label: {
                Label("Listen",systemImage:"speaker.wave.2.fill")
            }.keyboardShortcut("l",modifiers:[])
                .accessibilityHint("Hear one sharp click at each contact. Two soft taps bracket the flight. Press R to stop.")
                .help("Replay with sound (L). Two soft taps around the flight, a sharp click per contact.")
            Text(playback.unavailable ? "Audio unavailable. The timeline still shows every contact."
                 : "Each click marks a contact between two soft taps.")
                .font(.callout).foregroundStyle(Color.secondaryInk)
                .fixedSize(horizontal:false,vertical:true)
            Spacer(minLength:0)
            if pair != nil, pin != nil {
                Button {
                    playback.stop()
                    comparing=true
                } label: {
                    Label("Compare here",systemImage:"rectangle.split.2x1")
                }.keyboardShortcut("k",modifiers:[])
                    .help("Compare two measured pulses at the same sensor position (K)")
            }
        }
    }

    private var instrument: some View {
        GeometryReader { proxy in
            let size=proxy.size
            let view=BenchProjection(size,camera)
            let plane=FlightProbe.coordinate(position)
            let dot=view.screen(InstrumentPoint(plane))
            ZStack {
                VacuumTube(tube:tube,phase:time/1.28,scrub:nil,camera:camera,viewSize:size,probeTime:time)
                Canvas { context,_ in
                    SensorGate.draw(&context,view:view,size:size,position:position,tint:tint)
                    if case .pair = reading, !playback.active {
                        let axis=FlightProbe.axis(in:view, returning:returning)
                        func mark(_ along: CGFloat,_ across: CGFloat=0) -> CGPoint {
                            CGPoint(x:dot.x+along*axis.dx-across*axis.dy,
                                    y:dot.y+along*axis.dy+across*axis.dx)
                        }
                        let arrow=Path { p in
                            p.move(to:mark(13))
                            p.addLine(to:mark(34))
                            p.addLine(to:mark(28,-6))
                            p.move(to:mark(34))
                            p.addLine(to:mark(28,6))
                        }
                        context.stroke(arrow,with:.color(.ink.opacity(0.86)),style:StrokeStyle(lineWidth:5,lineCap:.round))
                        context.stroke(arrow,with:.color(tint),style:StrokeStyle(lineWidth:2.5,lineCap:.round))
                    }
                }
            }.contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance:0).onChanged { drag in
                    let f=FlightProbe.position(at:drag.location.x,in:view)
                    set((f*1000).rounded()/1000)
                })
                .accessibilityHidden(true)
        }.frame(minHeight:113)
    }

    private var timeline: some View {
        VStack(spacing:1) {
            Canvas { ctx,size in
                let left=8.0
                let width=size.width-2*left
                let baseline=size.height-6
                for j in 0...10 {
                    let x=left+width*Double(j)/10
                    ctx.fill(Path(CGRect(x:x-0.5,y:0,width:1,height:baseline+4)),with:.color(.white.opacity(0.12)))
                }
                ctx.fill(Path(CGRect(x:left,y:baseline-1,width:width,height:2)),with:.color(.secondaryInk.opacity(0.6)))
                for t in reading.times {
                    let x=left+width*t
                    let c:Color=t>0.5 && reading.times.count==2 ? .amber : .sea
                    let mark=Path { p in
                        p.move(to:CGPoint(x:x,y:baseline))
                        p.addLine(to:CGPoint(x:x,y:6))
                    }
                    ctx.stroke(mark,with:.color(c),lineWidth:2)
                    let seen=playback.elapsed.map { $0 >= SensorTrack.lead + SensorTrack.span*t }
                    let r=(seen ?? (t==time)) ? 5.0 : 3.0
                    ctx.fill(Path(ellipseIn:CGRect(x:x-r,y:6-r,width:2*r,height:2*r)),with:.color(c))
                }
                if let phase=replayTime, !still {
                    let cursor=left+width*phase
                    ctx.fill(Path(CGRect(x:cursor-1,y:0,width:2,height:baseline+4)),with:.color(.white))
                }
            }.frame(height:27)
            HStack {
                Text("Release")
                Spacer()
                Text(playback.active ? "Contacts so far: \(contacts)" : "Flight time").monospacedDigit()
                Spacer()
                Text(flight.energy<=flight.barrier ? "Return" : "Arrival")
            }.font(.caption).foregroundStyle(Color.secondaryInk)
        }.accessibilityHidden(true)
    }
}
