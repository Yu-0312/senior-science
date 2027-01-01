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
    /// The printed gap is never used as a contact tolerance. Within one
    /// detent of a turn, read both positions on the same finer scale.
    var returns: Bool { flight.energy > 0 && flight.energy <= flight.barrier }
    var nearTurn: Bool { returns && abs(reach-position) <= 0.001 + 1e-12 }
    var positionText: String {
        let offGrid=abs(position*1000-(position*1000).rounded()) > 1e-9
        return Self.gapText(position,fine:nearTurn || offGrid)
    }
    static func gapText(_ value: Double, fine: Bool) -> String {
        fine ? String(format:"%.4f%%",value*100) : Flight.positionText(value)
    }
    var turnText: String { Self.gapText(reach,fine:nearTurn) }
    var offsetText: String {
        let d=abs(position-reach)
        if d < 0.000001 && reading != .tangent { return "<0.0001%" }
        return Self.gapText(d,fine:nearTurn)
    }
    var side: String {
        switch reading {
        case .pair: "before"
        case .tangent: "at"
        case .beyond: "beyond"
        case .passage: ""
        }
    }
    var location: String {
        guard returns else { return positionText+" of the gap" }
        let relation=reading == .tangent ? "at the turn" : offsetText+" of the gap "+side+" the turn"
        return positionText+" of the gap, "+relation+" ("+turnText+")"
    }
    /// A vernier step from a non-grid point must visit the nearest detent
    /// on the requested side. An exact turn is never snapped on entry.
    func adjacent(forward: Bool) -> Double {
        let units=position*1000,nearest=units.rounded()
        let x=abs(units-nearest)<1e-9 ? nearest : units
        let next=forward ? floor(x)+1 : ceil(x)-1
        return min(1,max(0.01,next/1000))
    }

    func dragged(from start: CGFloat, to x: CGFloat, in view: BenchProjection) -> Double {
        let gate=view.screen(InstrumentPoint(Self.coordinate(position))).x
        if abs(x-start)<1.5 && abs(start-gate)<9 { return position }
        return (Self.position(at:x,in:view)*1000).rounded()/1000
    }

    /// One optional, measured frame from the main bench. A position alone
    /// selects the outward pass. An accompanying time selects the leg too.
    struct Trace {
        let position: Double
        let time: Double
        init?(flight: Flight, position: Double?, time: Double? = nil) {
            guard let position, position.isFinite, (0.01...1).contains(position) else { return nil }
            let probe=FlightProbe(flight:flight,position:position)
            guard let first=probe.reading.times.first else { return nil }
            let instant=time ?? first
            guard instant.isFinite,(0...1).contains(instant),
                  abs(flight.position(instant)-position)<1e-12 else { return nil }
            self.position=position
            self.time=instant
        }
    }
    var details: String {
        let energy=max(0,flight.energy-flight.barrier*position)
        let kinetic=energy > 1e-7 && energy < 0.001 ? String(format:"%.7f eV",energy) : Flight.energyText(energy)
        switch reading {
        case .beyond:
            return "The sensor lies beyond the turn at "+turnText+". Move it toward the source to meet the electron."
        case .tangent:
            return "At the turn, kinetic energy is zero for an instant. Move the sensor one tick left to separate the two passes."
        case .passage:
            return "The electron passes once with "+kinetic+" of kinetic energy. It reaches the collector."
        case .pair:
            return "Before the turn, one electron passes in opposite directions with "+kinetic+" of kinetic energy each time."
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
        // A narrow split collar centred on the 39 unit rim. Every edge is a
        // projected rim, and the tinted seam lies on the exact sensor plane.
        let pi=Double.pi,outer=41.5,inner=36.5,back=plane-3.5,front=plane+3.5
        let limb=view.silhouette(plane,outer)
        // The rim point facing the camera and its opposite both project onto
        // the flight axis. Open the metal there by 12 units each way, so that
        // no edge covers the electron in any view or at either electrode.
        let near=(limb.top+limb.bottom)/2,far=near+pi,slot=asin(12/inner)
        let outside=[(limb.top,near-slot),(near+slot,limb.bottom)]
        let bore=[(limb.bottom,far-slot),(far+slot,limb.top+2*pi)]
        func arc(_ x:Double,_ radius:Double,_ span:(Double,Double)) -> [CGPoint] {
            (0...12).map { view.rim(x,radius,span.0+(span.1-span.0)*Double($0)/12) }
        }
        func edge(_ x:Double,_ radius:Double,_ spans:[(Double,Double)]) -> Path {
            Path { p in
                for span in spans { p.addLines(arc(x,radius,span)) }
            }
        }
        func band(_ a:Double,_ first:Double,_ b:Double,_ last:Double,_ spans:[(Double,Double)]) -> Path {
            Path { p in
                for span in spans {
                    p.addLines(arc(a,first,span)+arc(b,last,span).reversed())
                    p.closeSubpath()
                }
            }
        }
        let top=view.rim(plane,outer,limb.top),bottom=view.rim(plane,outer,limb.bottom)
        func metal(_ colors:[Color]) -> GraphicsContext.Shading {
            .linearGradient(Gradient(colors:colors),startPoint:top,endPoint:bottom)
        }
        let steel=InstrumentArt.Finish.steel.colors,line=max(1.1,1.8*view.scale)

        // The post and the leader stop at the collar, clear of the flight.
        let post=Path { p in
            p.move(to:CGPoint(x:dot.x,y:18))
            p.addLine(to:view.rim(plane,outer,0))
        }
        context.stroke(post,with:.color(steel[2]),lineWidth:3.5)
        let foot=view.rim(plane,outer,pi).y
        let leader=Path { p in
            p.move(to:CGPoint(x:dot.x,y:foot))
            p.addLine(to:CGPoint(x:dot.x,y:max(foot,size.height-13)))
        }
        context.stroke(leader,with:.color(tint.opacity(0.85)),style:StrokeStyle(lineWidth:1,dash:[3,4]))

        // Paint from the far bore to the near wall. The bore takes its light
        // from below, so that it reads as hollow.
        let disc=Path { p in p.addLines(arc(plane,inner,(0,pi))+arc(plane,inner,(pi,2*pi))) }
        context.fill(disc,with:.color(tint.opacity(0.08)))
        context.fill(band(back,inner,front,inner,bore),with:metal(InstrumentArt.Finish.shadow.colors.reversed()))
        context.stroke(edge(plane,inner,bore),with:.color(tint.opacity(0.7)),lineWidth:line)
        // Seen edge on, the end face simply falls behind the wall.
        let end=view.towardCamera(front) ? front : back
        let face=band(end,outer,end,inner,outside+bore)
        let wall=band(back,outer,front,outer,outside)
        var outline=face
        outline.addPath(wall)
        // At a grazing angle the front and return edges can project almost
        // parallel. Rounded joins keep the stroke out of the optical slit.
        context.stroke(outline,with:.color(.ink.opacity(0.8)),style:StrokeStyle(lineWidth:2,lineJoin:.round))
        context.fill(face,with:.linearGradient(Gradient(colors:[steel[1],steel[3],steel[6]]),
            startPoint:view.rim(end,outer,-pi/4),endPoint:view.rim(end,outer,3*pi/4)))
        context.fill(wall,with:metal(steel))
        let knurl=Path { p in
            for span in outside {
                for k in 1...5 {
                    let angle=span.0+(span.1-span.0)*Double(k)/6
                    p.move(to:view.rim(back,outer,angle))
                    p.addLine(to:view.rim(front,outer,angle))
                }
            }
        }
        context.stroke(knurl,with:.color(.ink.opacity(0.5)),lineWidth:0.8)
        var chamfer=edge(end,inner,outside+bore)
        chamfer.addPath(edge(back,outer,outside))
        chamfer.addPath(edge(front,outer,outside))
        context.stroke(chamfer,with:.color(.white.opacity(0.45)),lineWidth:0.8)
        let seam=edge(plane,outer,outside)
        context.stroke(seam,with:.color(.ink),lineWidth:line+1)
        // Two lit cut faces look across the opening at the electron.
        let optics=Path { p in
            for angle in [near-slot,near+slot] {
                p.addLines([view.rim(back,outer,angle),view.rim(front,outer,angle),
                            view.rim(front,inner,angle),view.rim(back,inner,angle)])
                p.closeSubpath()
            }
        }
        context.fill(optics,with:.color(tint))
        context.stroke(seam,with:.color(tint),lineWidth:line)

        let handle=Path(roundedRect:CGRect(x:dot.x-17,y:3,width:34,height:16),cornerRadius:8)
        context.fill(handle,with:.color(tint))
        context.fill(handle,with:.linearGradient(Gradient(colors:[.white.opacity(0.3),.white.opacity(0),.black.opacity(0.14)]),
            startPoint:CGPoint(x:dot.x,y:3),endPoint:CGPoint(x:dot.x,y:19)))
        for offset in [-5.0,0,5.0] {
            context.fill(Path(CGRect(x:dot.x+offset-1,y:7,width:2,height:8)),with:.color(.ink))
        }
    }
}


/// Both instruments use the same exact jumps and the same set of detents.
/// Only direct manipulation snaps. Merely displaying a pinned location
/// or a captured frame must not feed a rounded coordinate back to the model.
struct SensorPositionBar: View {
    let probe: FlightProbe
    @Binding var position: Double
    var trace: FlightProbe.Trace?
    var traceDuration=1.0
    var arrival=1.0
    var contactSummary: String? = nil
    let place: (Double,Double?) -> Void

    private func step(_ forward: Bool) {
        // The keyboard shortcut can outlive the view value that
        // installed it. Always step from the current bound location.
        let current=FlightProbe(flight:probe.flight,position:position)
        place(current.adjacent(forward:forward),nil)
    }
    private func nudge(_ forward: Bool) -> some View {
        let text=forward ? "Next 0.1% gap mark" : "Previous 0.1% gap mark"
        return Button { step(forward) } label: {
            Image(systemName:forward ? "plus" : "minus").frame(width:12)
        }
        .keyboardShortcut(forward ? "]" : "[",modifiers:[])
        .accessibilityLabel(text).help(text+(forward ? " · ]" : " · ["))
        .disabled(probe.position == (forward ? 1 : 0.01))
    }
    var body: some View {
        HStack(spacing:8) {
            Text("Sensor").fontWeight(.semibold)
            Text(probe.positionText).monospacedDigit().foregroundStyle(Color.sea)
                .frame(minWidth:78,alignment:.leading)
            nudge(false)
            Slider(value:Binding(get:{probe.position},set:{place(($0*1000).rounded()/1000,nil)}),in:0.01...1)
                .accessibilityLabel("Sensor position across the gap")
                .accessibilityValue(probe.location+". "+(contactSummary ?? probe.reading.headline)+".")
                .accessibilityAdjustableAction { direction in
                    step(direction == .increment)
                }
                .help("Drag the sensor or use the minus and plus buttons to step between 0.1% marks.")
            nudge(true)
            if let trace {
                Button("Place here") { place(trace.position,trace.time*traceDuration) }
                    .keyboardShortcut("g",modifiers:[])
                    .accessibilityHint("Set the sensor at the electron in the captured frame, without rounding.")
                    .help("Move to the electron's exact position at "+Flight.positionText(trace.time)+" of its flight (G).")
            }
            if probe.returns {
                Button("At turn") { place(probe.reach,0.5) }
                    .keyboardShortcut("t",modifiers:[])
                    .help("Set the sensor at the exact turn, between marks (T).")
            }
            Button("At collector") { place(1,arrival) }
                .help("Move to the collector at 100% of the gap.")
        }.controlSize(.regular)
    }
}

/// For a subpixel near miss, magnify the strip around the physical turn.
/// The triangle marks the turn. The vertical bar is the virtual plane.
struct TurnGauge: View {
    let probe: FlightProbe
    private var zoom: Double? {
        guard probe.nearTurn else { return nil }
        let separation=abs(probe.position-probe.reach)
        return [0.00005,0.0001,0.0005,0.001].first(where:{ separation <= $0 }) ?? 0.001
    }
    var body: some View {
        HStack(spacing:7) {
            Text("Turn "+probe.turnText).fontWeight(.semibold).foregroundStyle(Color.amber)
            VStack(spacing:0) {
                Canvas { g,size in
                    let x:(Double)->Double = { value in
                        let f=zoom.map { 0.5+0.5*(value-probe.reach)/$0 } ?? value
                        return 5+f*(size.width-10)
                    }
                    let gate=x(probe.position),limit=x(probe.reach)
                    let mid=size.height/2
                    func bar(_ x:Double,_ y:Double,_ width:Double,_ height:Double,_ color:Color) {
                        g.fill(Path(CGRect(x:x,y:y,width:width,height:height)),with:.color(color))
                    }
                    bar(5,mid,size.width-10,1,.secondaryInk)
                    for j in 0...10 {
                        bar(5+(size.width-10)*Double(j)/10,mid-2,1,5,.secondaryInk)
                    }
                    bar(min(limit,gate),mid-0.5,abs(gate-limit),2,.sea)
                    bar(gate-1.5,mid-6,3,13,.sea)
                    let pointer=Path { p in
                        p.addLines([CGPoint(x:limit-4,y:0),CGPoint(x:limit+4,y:0),CGPoint(x:limit,y:6)])
                        p.closeSubpath()
                    }
                    g.fill(pointer,with:.color(.amber))
                }.frame(width:104,height:16)
                Text(zoom.map { String(format:"±%.3f%% of gap",100*$0) } ?? "Full gap")
                    .font(.caption2).foregroundStyle(Color.secondaryInk)
            }
            Text(probe.reading == .tangent ? "At turn" : probe.offsetText+" of gap "+probe.side+" turn")
                .foregroundStyle(Color.sea)
        }.monospacedDigit().font(.callout)
            .accessibilityElement(children:.ignore)
            .accessibilityLabel("Sensor at "+probe.location+".")
            .help("The triangle marks the turn. The bar marks the sensor. Near the turn, the scale enlarges the space between them.")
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
    var tracePosition: Double? = nil
    var traceTime: Double? = nil
    private var trace: FlightProbe.Trace? {
        guard !tube.preview, tube.measured != nil else { return nil }
        return FlightProbe.Trace(flight:flight,position:tracePosition,time:traceTime)
    }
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
        if playback.active { return "Contacts so far: " + String(contacts) }
        let labels=reading.times.enumerated().map { i,t in
            let prefix=reading == .tangent ? "Turn" : (i == 0 ? "Outward" : "Return")
            return prefix+" at "+track.clock.label(t)
        }
        let delta=track.intervalLabel.map { ". Crossings about "+$0+" of the flight time apart." } ?? ""
        return labels.isEmpty ? "No contact." : labels.joined(separator:", ")+delta
    }
    private func set(_ x: Double) {
        playback.stop()
        position=min(1,max(0.01,x))
    }
    private func crossing(_ back: Bool, at instant: Double) -> some View {
        let selected = back == backSelected && (!playback.active || contacts>0)
        let color: Color = back ? .amber : .sea
        let when = track.clock.label(instant)
        let title = back ? "Back" : "Out"
        return Button { playback.stop(); returning=back } label: {
            Label(title+"  "+when,systemImage:back ? "arrow.left" : "arrow.right")
                .font(.callout.weight(.semibold))
                .foregroundStyle(selected ? Color.ink : color)
                .padding(.horizontal,12).frame(minHeight:29)
                .background(selected ? color : color.opacity(0.08),in:.capsule)
                .overlay(Capsule().strokeBorder(color.opacity(selected ? 1 : 0.55)))
                .contentShape(Capsule())
        }
        .buttonStyle(.plain)
        .keyboardShortcut(back ? "j" : "f",modifiers:[])
        .help(back ? "Show the return crossing (J)" : "Show the outward crossing (F)")
        .accessibilityLabel(back ? "Return crossing" : "Outward crossing")
        .accessibilityValue(when+" of flight time")
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
    var body: some View {
        if comparing, let pair, let pin {
            let duration=probe.returns ? 1 : pair.arrival
            CompareSensor(pair:pair,channel:tube.channel,position:$position,time:time*duration,
                          close:{ comparing=false },pin:pin,trace:trace,traceDuration:duration)
        } else {
            single
        }
    }

    private var single: some View {
        VStack(alignment:.leading,spacing:9) {
            VStack(spacing:4) {
                HStack {
                    Label("Virtual sensor",systemImage:"scope").foregroundStyle(Color.sea)
                    Spacer()
                    Text(tube.setting.label).foregroundStyle(Color.secondaryInk)
                    Spacer()
                    if tube.preview {
                        Text("Model preview")
                    } else {
                        Text(tube.measured == true ? "Recorded · meter on" : "Recorded · meter dark")
                    }
                }.font(.headline.monospacedDigit())
                instrument
                HStack {
                    if probe.returns {
                        TurnGauge(probe:probe)
                    } else if let detail=flight.collectorWindow {
                        MeshGauge(detail:detail)
                    } else {
                        Text("Drag the sensor across the tube").foregroundStyle(Color.secondaryInk)
                    }
                    Spacer(minLength:4)
                    Button("Angle") { camera=BenchCamera() }
                    Button("Section") { camera = .section }
                    Button("Reverse") { camera = .detail }
                }.buttonStyle(.borderless).foregroundStyle(Color.sea)
            }.padding(.horizontal,14).padding(.vertical,10).panel(18)
            SensorPositionBar(probe:probe,position:$position,trace:trace) { x,t in
                set(x)
                if let t { returning=t>0.5 && t<1 && probe.returns }
            }
            VStack(alignment:.leading,spacing:6) {
                HStack(spacing:10) {
                    Text(reading.headline).font(.title3.bold()).foregroundStyle(tint)
                    Spacer()
                    if case let .pair(a,b) = reading {
                        crossing(false,at:a)
                        crossing(true,at:b)
                    } else if let t=reading.times.first {
                        Text("At "+track.clock.label(t)+" of the flight")
                    }
                }.frame(height:31).monospacedDigit()
                timeline
                Text(probe.details).lineSpacing(2).fixedSize(horizontal:false,vertical:true)
                    .frame(minHeight:37,alignment:.topLeading)
            }.padding(.horizontal,14).padding(.vertical,10).panel(15)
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
                 : track.playbackHint)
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
                    SensorGate.draw(&context,view:view,size:size,position:position,tint:.sea)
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
                    set(probe.dragged(from:drag.startLocation.x,to:drag.location.x,in:view))
                })
                .accessibilityHidden(true)
                .help("Drag across the tube to position the sensor.")
        }.frame(minHeight:108)
    }

    private var timeline: some View {
        VStack(spacing:1) {
            ContactScale(reading:reading,cursor:still ? nil : replayTime,selected:backSelected ? 1 : 0,
                         seen:playback.active ? contacts : nil)
            HStack {
                Text("Release")
                Spacer()
                if playback.active {
                    Text("Contacts so far: \(contacts)").monospacedDigit()
                } else if let spacing=track.intervalLabel {
                    Text("Crossings about "+spacing+" of the flight time apart").monospacedDigit()
                } else {
                    Text("Flight time")
                }
                Spacer()
                Text(probe.returns ? "Return" : "Arrival")
            }.font(.caption).foregroundStyle(Color.secondaryInk)
        }.accessibilityElement(children:.ignore)
            .accessibilityLabel("Model flight timeline")
            .accessibilityValue(description)
    }
}
