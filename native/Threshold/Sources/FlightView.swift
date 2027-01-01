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
    @Binding var lab: DarkMeter
    let paused: Bool
    @Environment(\.accessibilityReduceMotion) private var still
    @Binding var camera: BenchCamera
    @State private var origin: BenchCamera?
    @State private var trace: FlightDrag?
    @State private var carriage: BrakeRail.Grip?
    @GestureState private var dragging=false
    @State private var playback = FlightPlayback()
    @State private var clock = PlaybackClock()
    @Environment(\.playbackVisible) private var visible
    @Environment(\.scenePhase) private var scene

    var body: some View {
        let presented=visible && scene == .active
        // Occlusion freezes the shared time, not the pulse. Changing the pulse's
        // active flag during a reveal would open both shutters immediately.
        let input=FlightPlayback.State(lab,playing:!still && !paused && (presented || clock.hasStarted))
        TimelineView(.animation(minimumInterval: 1/30, paused: !presented || !input.active)) { _ in
            let now=clock.timestamp()
            let phase = playback.position(input,at:now)
            let aperture = playback.aperture(input,at:now)
            VStack(spacing: 12) {
                channel(.a, phase, aperture)
                channel(.b, phase, aperture)
            }
        }
        .onChange(of:dragging) { _,down in
            if !down {
                if trace != nil { lab.cancelTrace() }
                origin=nil; trace=nil; carriage=nil
            }
        }
        .onChange(of:presented,initial:true) { _,shown in
            clock.run(shown)
        }
        .onDisappear { clock.run(false) }
        .onChange(of:input,initial:true) { _,next in
            playback.update(next,at:clock.timestamp())
        }
    }

    private func channel(_ c: DarkMeter.Channel, _ phase: Double, _ aperture:Double) -> some View {
        let tube = lab.tube(c)
        let metal = tube.metal
        let state = metal == nil ? tube.state : tube.meter
        let outcome = tube.outcome
        let on = tube.measured == true
        let label = metal?.rawValue ?? "Sealed"
        let color: Color = on ? .sea : (tube.measured != nil && outcome == .returned ? .amber : .secondaryInk)
        let detail=tube.flight?.collectorWindow
        let passes=lab.passOverlay
        let overlay=passes?.pair.source == c ? passes : nil
        let budget=overlay?.caption ?? tube.modelDescription(at:lab.scrub)
        let magnified=detail != nil || lab.tube(c == .a ? .b : .a).flight?.collectorWindow != nil
        return VStack(spacing: magnified ? 2 : 4) {
            HStack(spacing: 9) {
                Text(c.rawValue).bold().foregroundStyle(.black)
                    .frame(width: 24,height: 24).background(Color.white,in: Circle())
                Text(label).fontWeight(.semibold)
                Spacer()
                Label(state,systemImage: on ? "bolt.fill" : tube.measured == nil ? "circle.dashed" : "0.circle")
                    .fontWeight(.semibold).foregroundStyle(color)
            }.accessibilityHidden(true)
            GeometryReader { proxy in
                VacuumTube(tube:tube,phase:phase,scrub:lab.scrub,camera:camera,viewSize:proxy.size,aperture:aperture,
                           brakeReplay:lab.stage == .explain)
                    .overlay {
                        if let percent=lab.scrub, let flight=tube.flight {
                            FlightCursor(flight:flight,percent:percent,camera:camera,overlay:overlay)
                        }
                    }
                    .contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance:0)
                        .updating($dragging) { _,active,_ in active=true }
                        .onChanged { value in
                            if origin==nil,trace==nil,carriage==nil {
                                if metal==nil {
                                    let rail=BrakeRail(view:BenchProjection(proxy.size,camera))
                                    carriage=rail.grab(value.startLocation,at:lab.dial.ticks)
                                }
                                if metal != nil {
                                    trace=FlightDrag.catchFlight(at:value.startLocation,tube:tube,phase:phase,
                                                               aperture:aperture,cursor:lab.scrub,
                                                               view:BenchProjection(proxy.size,camera))
                                }
                                if trace==nil && carriage==nil { origin=camera }
                            }
                            if let carriage {
                                let tick=carriage.tick(value.location)
                                if tick != lab.dial.ticks { lab.slideBrake(to:tick) }
                            } else if var drag=trace {
                                let next=drag.seek(value.location)
                                trace=drag
                                if !lab.isSeekingPass || lab.scrub != next { lab.previewTrace(at:next) }
                            } else if let origin {
                                camera=origin.rotated(by:value.translation,in:proxy.size)
                            }
                        }.onEnded { value in
                            if let carriage {
                                let tick=carriage.tick(value.location)
                                if tick != lab.dial.ticks { lab.slideBrake(to:tick) }
                            } else if var drag=trace { lab.finishTrace(at:drag.seek(value.location)) }
                            origin=nil; trace=nil; carriage=nil
                        })
                    .onTapGesture(count:2) { camera=BenchCamera() }
                    .help(metal == nil ?
                          (lab.stage == .explain ? "Slide the brass handle to replay the two recorded pulses." :
                            "Drag the brass handle to set both brakes. Drag the housing to turn both tubes.") :
                          tube.flight != nil ?
                          "Catch the electron on its lit path. Drag the glass to rotate both tubes." :
                          "Drag either tube to turn both. Double-click to centre the camera.")
                    .overlay {
                        if let overlay,let flight=tube.flight {
                            let view=BenchProjection(proxy.size,camera)
                            ForEach(PassBadge.place(overlay,on:flight,in:view)) { badge in
                                TimeBadge(badge:badge,selected:overlay.selected==badge.id) {
                                    lab.selectPass(badge.id,in:overlay.pair)
                                }
                            }
                        }
                    }
            }.frame(minHeight:magnified ? 65 : 74)
            if metal != nil {
                HStack(spacing:7) {
                    Text(budget).font(.callout.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                        .fixedSize(horizontal:false,vertical:true)
                        .frame(maxWidth:.infinity,alignment:.leading)
                        .accessibilityHidden(true)
                    if let flight=tube.flight,let detail {
                        Button { lab.inspect(at:flight.closestTime) } label: {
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
            .accessibilityLabel("Tube \(c.rawValue), \(label), \(state). " + (overlay?.spoken ?? budget))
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

/// Seek along the projected electron path. A returning electron crosses
/// most positions twice. Stay on the selected leg until the turn, then
/// let the hand follow the electron back to its source.
struct FlightDrag {
    let flight: Flight
    let projection: BenchProjection
    let offset: CGVector
    private(set) var returning: Bool
    private var crossedTurn = false
    private var reverses: Bool { flight.energy <= flight.barrier }

    static func head(_ percent: Int, _ flight: Flight, _ view: BenchProjection) -> CGPoint {
        let fraction=flight.position(Double(percent)/100)
        return view.screen(InstrumentPoint(FlightProbe.coordinate(fraction)))
    }
    /// Pick up a moving electron without opening a separate timeline first.
    /// The trail is also a target so catching a fast electron never depends
    /// on reaction time. The passing direction belongs to the displayed frame.
    static func catchFlight(at point: CGPoint, tube: DarkMeter.Tube, phase: Double,
                            aperture: Double, cursor: Int?, view: BenchProjection) -> Self? {
        guard aperture >= 1, let flight=tube.flight, point.x.isFinite, point.y.isFinite else { return nil }
        if let cursor {
            return Self(point,percent:cursor,flight:flight,projection:view)
        }
        guard phase.isFinite, phase >= 0 else { return nil }
        let current=Int(min(100,phase*128).rounded())
        func distance(to n: Int) -> CGFloat {
            let q=head(n,flight,view)
            return hypot(q.x-point.x,q.y-point.y)
        }
        // Keep a click on the particle at its existing time. Away from
        // the lit line, rotating either piece of glass remains possible.
        if distance(to:current) <= 14 {
            return Self(point,percent:current,flight:flight,projection:view)
        }
        let last=flight.closestTime
        guard let n=(0...last).min(by:{distance(to:$0) < distance(to:$1)}),
              distance(to:n) <= 8 else { return nil }
        let timed=last==50 && current>50 ? 100-n : n
        return Self(point,percent:timed,flight:flight,projection:view)
    }
    init?(_ location: CGPoint, percent: Int, flight: Flight, projection: BenchProjection) {
        guard flight.energy > 0, location.x.isFinite, location.y.isFinite else { return nil }
        let head=Self.head(percent,flight,projection)
        let delta=CGVector(dx:head.x-location.x,dy:head.y-location.y)
        // The two handles attached to the particle move along with it.
        guard hypot(delta.dx,delta.dy) <= 23 else { return nil }
        self.flight=flight
        self.projection=projection
        self.offset=delta
        self.returning=flight.energy <= flight.barrier && percent>=50
        self.crossedTurn=percent==50
    }

    mutating func seek(_ location: CGPoint) -> Int {
        // The keyboard and the on-tube control have 101 identical frames.
        // Compare in screen space so that both rotation and perspective
        // change the touch positions without changing the stored reading.
        var best=0, distance=CGFloat.infinity
        for step in 0...flight.closestTime {
            let p=Self.head(step,flight,projection)
            let d=hypot(p.x-location.x-offset.dx,p.y-location.y-offset.dy)
            if d<distance { distance=d; best=step }
        }
        if reverses && best==50 && !crossedTurn {
            returning.toggle()
            crossedTurn=true
        }
        return returning ? 100-best : best
    }
}

extension Flight {
    func otherPass(at percent: Int) -> Int? {
        guard energy>0, energy<=barrier, (0...100).contains(percent), percent != 50 else { return nil }
        return 100-percent
    }
    /// Arrow lengths on the playback rail are relative to launch speed.
    func velocityFraction(at percent: Int) -> Double {
        guard energy>0 else { return 0 }
        let t=Double(max(0,min(100,percent)))/100
        if energy<=barrier { return 1-2*t }
        return sqrt(kineticEnergy(t)/energy)
    }
}

/// A tag is on the opposite side of the electron from its arrow. Keep the
/// luminous point clear so it can still be grabbed at either instant.
struct PassBadge: Identifiable {
    let id: Int
    let center: CGPoint
    var outward: Bool { id<50 }
    var rect: CGRect { CGRect(x:center.x-21,y:center.y-12,width:42,height:24) }

    static func place(_ overlay:DarkMeter.PassOverlay, on flight:Flight,
                      in view:BenchProjection) -> [PassBadge] {
        let point=FlightDrag.head(overlay.selected,flight,view)
        let axis=FlightProbe.axis(in:view,returning:false)
        let dx=max(35,36*axis.dx-18*axis.dy)
        let dy=max(12,36*axis.dy+18*axis.dx)
        return [overlay.pair.out,overlay.pair.back].map { time in
            let sign:CGFloat=time<50 ? -1:1
            let center=CGPoint(x:min(view.size.width-23,max(23,point.x+dx*sign)),
                               y:min(view.size.height-14,max(14,point.y+dy*sign)))
            return PassBadge(id:time,center:center)
        }
    }
}

private struct TimeBadge: View {
    let badge: PassBadge
    let selected: Bool
    let action: () -> Void
    @State private var hover=false

    var body: some View {
        let color:Color=badge.outward ? .sea:.amber
        Button(action:action) {
            Text("\(badge.id)%").font(.system(size:12,weight:.bold,design:.monospaced))
                .foregroundStyle(selected ? Color.ink:color)
                .frame(width:badge.rect.width,height:badge.rect.height-2)
                .background(selected ? color:Color.ink.opacity(0.96),in:RoundedRectangle(cornerRadius:6))
                .overlay(RoundedRectangle(cornerRadius:6)
                    .stroke(hover || selected ? Color.white:color,lineWidth:hover ? 2:1.1))
                .frame(height:badge.rect.height).contentShape(Rectangle())
        }.buttonStyle(.plain)
            .onHover { hover=$0 }
            .help("Replay \(badge.id)% of the electron’s flight.")
            .accessibilityLabel("Show \(badge.id) percent in the tube")
            .accessibilityAddTraits(selected ? .isSelected:[])
            .position(badge.center)
    }
}

private struct FlightCursor: View {
    let flight: Flight
    let percent: Int
    let camera: BenchCamera
    let overlay: DarkMeter.PassOverlay?

    var body: some View {
        Canvas { g,size in
            let view=BenchProjection(size,camera)
            let head=FlightDrag.head(percent,flight,view)
            let axis=FlightProbe.axis(in:view,returning:false)
            func p(_ x:CGFloat,_ y:CGFloat)->CGPoint {
                CGPoint(x:head.x+x*axis.dx-y*axis.dy,y:head.y+x*axis.dy+y*axis.dx)
            }
            func mark(_ pts:[CGPoint],_ color:Color,_ width:CGFloat=1.8) {
                var path=Path()
                path.addLines(pts)
                g.stroke(path,with:.color(.ink.opacity(0.86)),style:StrokeStyle(lineWidth:width+2,lineCap:.round,lineJoin:.round))
                g.stroke(path,with:.color(color),style:StrokeStyle(lineWidth:width,lineCap:.round,lineJoin:.round))
            }
            if let overlay {
                // One luminous point, two tangents. A circle and a square
                // correspond to the two symbols on the position plot. The
                // badges stay upright even when the camera is tilted.
                for t in [overlay.pair.out,overlay.pair.back] {
                    let outward = t == overlay.pair.out
                    let chosen = t == percent
                    let sign:CGFloat = outward ? 1 : -1
                    let tint:Color = outward ? .sea : .amber
                    let y:CGFloat = -sign*18
                    let tip = CGFloat(flight.velocityFraction(at:t))*42
                    let length = min(5,abs(tip)*0.58)
                    let width:CGFloat = chosen ? 2.4 : 1.7
                    mark([p(0,y),p(tip,y)],tint,width)
                    mark([p(tip-sign*length,y-length*0.72),p(tip,y),p(tip-sign*length,y+length*0.72)],tint,width)
                    if abs(tip)<8 {
                        // Keep velocity proportional even at 49% and 51%.
                        // The open chevron is a direction key, separate from
                        // the short, quantitative line.
                        mark([p(11*sign,y-3),p(15*sign,y),p(11*sign,y+3)],tint,2.2)
                    }
                    let point = p(0,-sign*10)
                    let box = CGRect(x:point.x-3,y:point.y-3,width:6,height:6)
                    let marker = outward ? Path(ellipseIn:box) : Path(box)
                    g.fill(marker,with:.color(chosen ? tint:.ink))
                    g.stroke(marker,with:.color(tint),lineWidth:1.5)
                }
                return
            }
            // Two white chevrons sit above and below the particle. They
            // never enlarge the luminous spot at the collector.
            for d in [CGFloat(-1),1] {
                mark([p(-4,d*15),p(0,d*11),p(4,d*15)],.white)
            }
            let f=flight.velocityFraction(at:percent)
            let y: CGFloat=21
            if abs(f)>0.000001 {
                let sign:CGFloat=f>0 ? 1 : -1
                let tip=42*CGFloat(f)
                let length=min(5,abs(tip)*0.66)
                let leg: Color=f>0 ? .sea : .amber
                mark([p(0,y),p(tip,y)],leg,2)
                mark([p(tip-sign*length,y-length*0.72),p(tip,y),p(tip-sign*length,y+length*0.72)],leg)
                // Keep the arrow proportional, even below one point. A
                // separate direction mark sits across the particle from it.
                if abs(tip)<13 {
                    mark([p(-3*sign,-29),p(3*sign,-24),p(-3*sign,-19)],leg,2.6)
                }
            } else {
                mark([p(0,y-3),p(0,y+3)],.amber,2.3)
            }
        }.allowsHitTesting(false).accessibilityHidden(true)
    }
}
