import SwiftUI

/// Keep hundreds of paths for the housing out of the 30 fps particle update.
/// No layer sees the identity of a sealed electrode.
struct VacuumTube: View {
    let tube: DarkMeter.Tube
    let phase: Double
    let scrub: Int?
    let camera: BenchCamera
    let viewSize: CGSize
    var probeTime: Double? = nil
    var aperture=1.0
    var brakeReplay: Bool? = nil

    var body: some View {
        let layout = BenchProjection(viewSize,camera)
        let progress = probeTime ?? scrub.map { Double($0)/100 } ?? min(1,phase*1.28)
        let reading = tube.indicator(at:progress)
        ZStack {
            Housing(tube:tube,camera:camera,size:viewSize).equatable()
            Faces(indicator:reading,camera:camera,size:viewSize,
                  voltage:tube.metal == nil ? tube.setting.ticks:nil,replaying:brakeReplay).equatable()
            if tube.ready {
                Canvas { g,_ in
                    let art = InstrumentArt(pen:g,view:layout)
                    art.photons(tube.beam,phase:phase)
                    if let outcome = tube.outcome {
                        let flight = Flight(energy:tube.beam.maximumEnergy,barrier:tube.setting.volts)
                        // Electrons are always gold. Only the meter announces an arrival.
                        art.showFlight(flight,outcome:outcome,fraction:progress,tint:.amber)
                    }
                }
            }
            if tube.metal != nil {
                if aperture < 1 {
                    Canvas { g,_ in
                        InstrumentArt(pen:g,view:layout).unseal(aperture,brakeReplay:brakeReplay,ticks:tube.setting.ticks)
                    }
                }
                Glass(camera:camera,size:viewSize).equatable()
            }
        }.accessibilityHidden(true)
    }

    /// Drawing the glass, collars and opaque ribs is the expensive pass.
    /// Only geometry, the illuminated source and the exposed metal matter.
    /// The instantaneous reading, playback clock and selected voltage do not.
    struct Housing: View, Equatable {
        let metal: Metal?
        let wavelength: Int
        let camera: BenchCamera
        let size: CGSize
        init(tube:DarkMeter.Tube,camera:BenchCamera,size:CGSize) {
            metal=tube.metal
            wavelength=tube.setting.lamp.wavelength
            self.camera=camera
            self.size=size
        }
        var body: some View {
            Canvas { g, _ in
                let art = InstrumentArt(pen:g,view:BenchProjection(size,camera))
                let tint = Beam(wavelength:Double(wavelength)).tint
                // The end that leans toward the camera is painted after the tube.
                let lampNear = !art.view.towardCamera(-160)
                let meterNear = art.view.towardCamera(160)
                art.supports()
                if !lampNear { art.emitter(tint) }
                if !meterNear { art.monitorBody() }
                art.envelope(isOpen:metal != nil)
                if let metal { art.contacts(metal:metal) } else { art.shutter() }
                if lampNear { art.emitter(tint) }
                if meterNear { art.monitorBody() }
            }
        }
    }

    private struct Faces: View, Equatable {
        let indicator: DarkMeter.Indicator
        let camera: BenchCamera
        let size: CGSize
        let voltage: Int?
        let replaying: Bool?
        var body: some View {
            Canvas { g,_ in
                let art=InstrumentArt(pen:g,view:BenchProjection(size,camera))
                art.monitorFace(indicator)
                if let voltage { art.sleeveFace(replaying,ticks:voltage) }
            }
        }
    }

    private struct Glass: View, Equatable {
        let camera: BenchCamera
        let size: CGSize
        var body: some View {
            Canvas { g,_ in
                InstrumentArt(pen:g,view:BenchProjection(size,camera)).reflections()
            }
        }
    }
}

extension InstrumentArt {
    fileprivate func supports() {
        let blue=Color(rgb:0x87c5fc)
        for x in [-132.0,132.0] {
            for side in [-1.0,1.0] {
                line(V(x,-22,23*side),V(x,-44,29*side),.black.opacity(0.6),13)
                line(V(x,-22,23*side),V(x,-44,29*side),Color(rgb:0x4e647b),10)
                line(V(x-2,-22,24*side),V(x-2,-44,30*side),blue.opacity(0.35),2)
                line(V(x-10,-45,29*side),V(x+12,-45,29*side),Color(rgb:0x172638),6)
                line(V(x-10,-43.5,30*side),V(x+12,-43.5,30*side),blue.opacity(0.48),1.8)
            }
        }
        line(V(-132,-41,-28),V(132,-41,-28),Color(rgb:0x2e4a61),3)
        line(V(-132,-40,-28),V(132,-40,-28),.white.opacity(0.24),0.75)
    }
    fileprivate func emitter(_ tint:Color){
        shell(-252,-242,radius:11,to:19,.shadow)
        shell(-243,-207,radius:21,.rubber)
        for i in 0..<7 {
            rim(-240+Double(i)*4,21,.white.opacity(0.22),1.25,front:true)
        }
        shell(-210,-200,radius:22,.steel)
        shell(-202,-183,radius:19,to:13,.shadow)
        shell(-185,-179,radius:14,.brass)
        shell(-179,-174,radius:10,.steel)
        let q=p(-173)
        glow(q,23,tint,0.56)
        rim(-173,10,tint,2)
    }
    fileprivate func monitorBody() {
        shell(136,203,radius:5,.copper)
        shell(162,174,radius:8,.rubber)
        for x in [162.0,166,170] {rim(x,8,.white.opacity(0.24),1,front:true)}
        shell(192,242,radius:22,.shadow)
        shell(205,236,radius:25,.steel)
        shell(237,246,radius:21,to:11,.shadow)
        rim(201,22,Color(rgb:0x8ba1b8),1.1,front:true)
    }
    fileprivate func monitorFace(_ indicator:DarkMeter.Indicator) {
        // This head swivels towards the observer. Its marks have a
        // constant projected size as the tube rotates underneath it.
        let pos=view.meterCenter, r=BenchProjection.meterRadius
        let c:Color=indicator == .lit ? .sea : indicator == .idle ? Color(rgb:0x9aaec2) : Color(rgb:0xd8e2ec)
        func q(_ x:Double,_ y:Double) -> CGPoint {
            CGPoint(x:pos.x+x*unit,y:pos.y+y*unit)
        }
        dot(pos,r,.ink)
        ring(pos,r-1,Color(rgb:0x748ca4),1.8)
        if indicator == .idle {
            // Match the dashed outline in the instrument legend.
            let frame=CGRect(x:q(-20,-20).x,y:q(-20,-20).y,width:40*unit,height:40*unit)
            pen.stroke(Path(ellipseIn:frame),with:.color(c),
                       style:StrokeStyle(lineWidth:1.7*unit,dash:[5.5*unit,4.15*unit]))
        } else {
            ring(pos,20,c.opacity(0.74),1.7)
        }
        switch indicator {
        case .lit:
            light(pos,10,c)
        case .travel:
            ring(pos,10,c,2)
            stroke(pos,q(0,-6.5),c,2.3)
            stroke(pos,q(5,3),c,2.3)
        case .dark:
            // A hollow, tall zero stays distinct from the electron and the clock.
            let rect=CGRect(x:q(-6.8,-10).x,y:q(-6.8,-10).y,width:13.6*unit,height:20*unit)
            pen.stroke(Path(roundedRect:rect,cornerRadius:6.8*unit),with:.color(c),lineWidth:3.2*unit)
        case .idle:
            for j in -1...1 {dot(q(Double(j)*8,0),2,c)}
        }
    }
    fileprivate func envelope(isOpen:Bool) {
        shell(-143,143,radius:35,.glass,capped:false)
        for side in [-1.0,1.0] {
            func piece(_ a:Double,_ b:Double,_ r:Double,_ m:Finish){
                shell(min(side*a,side*b),max(side*a,side*b),radius:r,m)
            }
            piece(138,148,29,.rubber)
            piece(130,142,36,.steel)
            piece(125,131,39,.brass)
            piece(120,125,38,.shadow)
            piece(117,120,37,.steel)
            for j in 0..<4{
                let theta=0.37+Double(j)*0.77
                bolt(view.rim(134*side,36,theta),2.1)
            }
            if isOpen {
                for j in 0...1 {
                    let z=Double(j*2-1)*16
                    line(V(118*side,20,z),V(111*side,20,z),.secondaryInk,2)
                    line(V(118*side,-20,z),V(111*side,-20,z),.secondaryInk,2)
                }
            }
        }
    }
    fileprivate func shutter(open:Double=0) {
        // Nested sleeves fold into the collars. Each ridge stays on the
        // projected cylinder, even if the observer rotates the apparatus.
        let fraction=min(1,max(0,(open-0.12)/0.88))
        let span=118*(1-fraction)
        guard span>0.2 else { return }
        for side in [-1.0,1.0] {
            let end=side*118,edge=side*(118-span)
            let a=min(edge,end),b=max(edge,end)
            shell(a,b,radius:34,.shadow,capped:false)
            let shrink=min(1,span/72)
            for i in 3...12 {
                let x=edge+side*Double(i)*8*(1-fraction)
                rim(x,34,Color.ink.opacity(0.50),2.6*shrink,front:true)
                rim(x+1.6*shrink,34,.white.opacity(0.16),0.9*shrink,front:true)
            }
            let lip=edge+side*min(2,span*0.09)
            rim(lip,34,.ink,2*shrink,front:true)
            rim(lip+side*2*shrink,34,Color.sea.opacity(0.30+0.48*fraction),1.4*shrink,front:true)
            rim(end-8*side*shrink,34,.secondaryInk.opacity(0.65),1.4*shrink,front:true)
            rail(a,b,34,0.51,.white.opacity(0.12),2)
            rail(a,b,34,2.54,.black.opacity(0.25),2.5)
        }
    }
    fileprivate func unseal(_ open:Double,brakeReplay:Bool?,ticks:Int) {
        shutter(open:open)
        guard open<0.16 else { return }
        var art=self
        art.pen.opacity *= 1-open/0.16
        art.sleeveFace(brakeReplay,ticks:ticks)
    }
    fileprivate func sleeveFace(_ replay:Bool?,ticks:Int) {
        if let replay { brakeRail(ticks,playback:replay) }
        else { lockBadge() }
    }
    private func lockBadge() {
        let plate=p(0,0,35)
        dot(plate,16,Color(rgb:0x0c1b2a))
        ring(plate,16,.secondaryInk.opacity(0.5))
        let rect=CGRect(x:plate.x-6.8*unit,y:plate.y-1.7*unit,width:13.6*unit,height:9.8*unit)
        var loop=Path()
        loop.addArc(center:CGPoint(x:plate.x,y:plate.y-2*unit),radius:4.8*unit,startAngle:.degrees(180),endAngle:.degrees(360),clockwise:false)
        pen.stroke(loop,with:.color(.secondaryInk),lineWidth:1.8*unit)
        pen.fill(Path(roundedRect:rect,cornerRadius:unit*2),with:.color(.secondaryInk))
        dot(CGPoint(x:plate.x,y:plate.y+3*unit),1.35,.ink)
    }
    fileprivate func contacts(metal:Metal) {
        for x in stride(from:-88.0,through:88.1,by:22) {
            line(V(x,24,-14),V(x,-24,-14),.white.opacity(0.067))
        }
        shell(-117,-110,radius:27,metal == .sodium ? .brass : .emitter)
        rim(-110,27,.white.opacity(0.65),1)
        // Transparent collector mesh leaves the last few percent observable.
        rim(110,27,.secondaryInk.opacity(0.65),1.4)
        for j in -4...4{
            let v=Double(j)*5.4,width=sqrt(27*27-v*v)
            line(V(110,v,-width),V(110,v,width),.secondaryInk.opacity(0.26),0.8)
            line(V(110,-width,v),V(110,width,v),.secondaryInk.opacity(0.26),0.8)
        }
        rim(112,27,.white.opacity(0.4),1.6)
        for x in [-110.0,110.0] {
            for y in [-25.0,25.0] {bolt(p(x,y,4),1.6)}
        }
    }
    fileprivate func photons(_ beam:Beam,phase:Double) {
        let lamp=beam.tint
        for j in -1...1 {
            let y=Double(j)*7.2
            stroke(p(-174,y),p(-115,y),lamp.opacity(0.30),1.35)
            let t=(phase*2+Double(j+1)*0.37).truncatingRemainder(dividingBy:1)
            for i in 0..<Int(beam.flux) {
                let offset=(t+Double(i)/beam.flux).truncatingRemainder(dividingBy:1)
                let q=p(-173+53*offset,y)
                light(q,beam.flux>1 ? 1.85 : 2.65,lamp)
            }
        }
    }
    fileprivate func showFlight(_ flight:Flight,outcome:DarkMeter.Outcome,fraction:Double,tint:Color) {
        if outcome == .bound {
            // A stationary minus sign on the surface is a bound charge.
            // Keep it visually distinct from an incoming beam or a lit meter.
            for j in -1...1 {
                let y=Double(j)*10
                let q=p(-110,y), h=max(2,3.5*unit)
                stroke(CGPoint(x:q.x-h,y:q.y),CGPoint(x:q.x+h,y:q.y),.white.opacity(0.95),2.1)
            }
            return
        }
        // Limit every luminous mark to its side of the collector axis.
        // At 0.40 V only 2.58 model units separate the turn and the mesh.
        let x=220*flight.reach-110
        let mesh=p(110)
        func clearance(_ q:CGPoint)->Double {
            max(0,hypot(mesh.x-q.x,mesh.y-q.y)/unit-0.8)
        }
        stroke(p(-110),p(x),tint.opacity(0.50),1.8)
        if outcome == .returned {
            stroke(p(x,11),p(x,-11),tint,1.8)
            if clearance(p(x))>8.5 { ring(p(x),7.8,tint.opacity(0.36)) }
        }
        for j in 1...12 {
            let t=max(0,fraction-Double(j)*0.014)
            let q=p(220*flight.position(t)-110)
            dot(q,outcome == .returned ? min(2.6,clearance(q)) : 2.6,tint.opacity((13-Double(j))/19))
        }
        let head=p(220*flight.position(fraction)-110)
        let room=clearance(head)
        if outcome == .returned && room<21 {
            let r=min(room,5.2)
            glow(head,room,tint,0.64)
            dot(head,r,tint)
            dot(head,r*0.38,.white)
            if room>9 { ring(head,8.7,.white.opacity(0.35)) }
        } else {
            light(head,5.2,tint);ring(head,8.7,.white.opacity(0.35))
        }
    }
    fileprivate func reflections() {
        rail(-116,116,35,0.48,.white.opacity(0.25),2.6)
        rail(-115,112,35,0.6,.white.opacity(0.13),1.1)
        rail(-106,-40,35,0.65,.white.opacity(0.075),5)
        rail(-117,117,35,2.73,Color.cyan.opacity(0.36),1.45)
        for x in [-103.0,103.0] {rim(x,35,.white.opacity(0.12),1,front:true)}
    }
}

extension Color {
    static let amber=Color(red:1,green:0.73,blue:0.39)
}
