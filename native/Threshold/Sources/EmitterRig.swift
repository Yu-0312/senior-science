import SwiftUI

/// An illuminated sample on a translation rail. No undisclosed work
/// function is passed to the drawing code. A blind measurement supplies
/// only an optional metal after identification and the measured yes/no bit.
struct EmitterRig: View {
    let beam: Beam
    let surface: Metal?
    let reading: Bool?
    let vertical: Bool
    let pose: BenchCamera
    let elapsed: Double
    let size: CGSize

    var body: some View {
        let s=vertical ? CGSize(width:size.height,height:size.width) : size
        let v=BenchProjection(s,pose,width:vertical ? 366:544,vertical:vertical ? 222:172)
        let compact=vertical
        let color=beam.tint
        ZStack {
            Housing(metal:surface,tint:color,compact:compact,pose:pose,size:size).equatable()
            Canvas { c,_ in
                if compact {
                    c.translateBy(x:size.width,y:0)
                    c.rotate(by:.degrees(90))
                }
                let art=InstrumentArt(pen:c,view:v)
                art.illuminate(elapsed:elapsed,tint:color,reading:reading,compact:compact,
                               wavelength:beam.wavelength,flux:beam.flux,
                               speed:surface == nil || compact ? 1 : sqrt(beam.maximumEnergy))
            }
        }.frame(width:size.width,height:size.height)
            .accessibilityHidden(true)
    }

    private struct Housing: View, Equatable {
        let metal: Metal?
        let tint: Color
        let compact: Bool
        let pose: BenchCamera
        let size: CGSize
        var body: some View {
            Canvas { c,_ in
                if compact {
                    c.translateBy(x:size.width,y:0)
                    c.rotate(by:.degrees(90))
                }
                let s = compact ? CGSize(width:size.height,height:size.width) : size
                let view = BenchProjection(s,pose,width:compact ? 366:544,vertical:compact ? 222:172)
                InstrumentArt(pen:c,view:view).photocathode(metal,compact:compact,tint:tint)
            }
        }
    }
}

private extension InstrumentArt {
    func photocathode(_ metal:Metal?,compact:Bool,tint:Color) {
        let face:Finish = switch metal {
        case .sodium: .brass
        case .copper: .copper
        case .magnesium: .steel
        case .zinc: .emitter
        case .none: .emitter
        }
        let target=compact ? 97.0:145.0,source=compact ? -107.0 : -153.0
        let support=compact ? 58.0:43.0
        let rail=compact ? -85.0 : -65.0
        let left=compact ? -142.0:-221.0,right=compact ? 135.0:194.0
        line(V(left,rail,-36),V(right,rail,-36),Color(rgb:0x405c72),8)
        line(V(left,rail+3,-36),V(right,rail+3,-36),Color(rgb:0x7697ae),1.5)
        for x in [left+13,right-12] {
            line(V(x,rail,-36),V(x,rail,6),Color(rgb:0x284056),12)
            line(V(x,rail,-36),V(x,0,0),Color(rgb:0x192b3c),16)
            line(V(x-3,rail,-35),V(x-3,0,0),.secondaryInk,2.2)
            bolt(p(x,rail,6),3.6)
        }
        for i in 0...20 {
            let x=left+(right-left)*Double(i)/20
            line(V(x,rail,-31),V(x,rail+(i.isMultiple(of:5) ? 3.6:1.8),-31),Color.white.opacity(0.5))
        }
        let radius=compact ? 28.0:34.0
        let len=compact ? 61.0:85.0
        shell(source-len,source-31,radius:radius,.shadow)
        shell(source-len-3,source-len+5,radius:radius+1,.rubber)
        for i in 0..<6 {
            rim(source-len+7+Double(i)*4,radius,.white.opacity(0.28),1.4,front:true)
        }
        shell(source-41,source-33,radius:radius+3,.steel)
        shell(source-32,source-15,radius:radius,to:radius-6,.rubber)
        shell(source-14,source-6,radius:radius-5,.brass)
        shell(source-7,source,radius:radius-9,.steel)
        rim(source,radius-9,tint,2.5)
        glow(p(source),44,tint,0.45)

        let rad=compact ? 68.0 : 56.0
        shell(target+28,target+56,radius:support,.rubber)
        shell(target+13,target+30,radius:rad+3,.shadow)
        shell(target+8,target+14,radius:rad+4,.steel)
        shell(target,target+8,radius:rad,face)
        rim(target,rad-3,Color.white.opacity(0.38))
        for i in 0..<10 {
            bolt(view.rim(target,rad-7,Double(i)*Double.pi/5),2.65)
        }
        rim(target,rad-14,Color.ink.opacity(0.24))
        rim(target,rad-15,Color.white.opacity(0.3))
        for y in [-1.0,1.0] {
            line(V(target+17,rad*y,-6),V(target+17,(rad+8)*y,-6),Color(rgb:0x899aaa),6)
            bolt(p(target+17,(rad+7)*y,-6),3.1)
        }
        stroke(p(source,0),p(target,0),tint.opacity(0.13),1.7)
    }

    func illuminate(elapsed:Double,tint:Color,reading:Bool?,compact:Bool,
                    wavelength:Double,flux:Double,speed:Double) {
        let source=compact ? -107.0 : -153.0, target=compact ? 97.0:145.0
        let distance=target-source
        guard let emitted=reading else {
            var path=Path()
            path.move(to:p(source));path.addLine(to:p(target))
            pen.stroke(path,with:.color(tint.opacity(0.74)),style:StrokeStyle(lineWidth:1.5,dash:[5,5]))
            ring(p(target),13,tint,2);dot(p(target),3.5,tint)
            return
        }
        let count=max(1,Int(flux)*3)
        for i in 0..<count {
            let age=(elapsed*0.60+Double(i)/Double(count)).truncatingRemainder(dividingBy:1)
            let y=compact ? 0 : Double((i*7)%5-2)*6
            let z=compact ? 0 : Double(i%3-1)*6
            let x=source+distance*age
            let q=p(x,y,z)
            let segments=(0...28).compactMap{ n -> CGPoint? in
                let offset=Double(n)*1.12
                if x-offset < source {return nil}
                let dy=sin(Double(n)*173/wavelength)*5.7*(1-Double(n)/28)
                return p(x-offset,y+dy,z)
            }
            var wave=Path();wave.addLines(segments)
            pen.stroke(wave,with:.color(tint),lineWidth:max(1,unit*1.7))
            light(q,compact ? 4.7:3.6,tint)
            if age<0.18 {
                ring(p(target,y,z),3+63*age,tint.opacity(1-age/0.18),1.8)
            }
            guard emitted else { continue }
            // Direction is illustrative. In guided mode the speed along a
            // ray scales with sqrt(K); hidden samples use identical tracks.
            let travel=age*speed
            let angle=compact ? Double(i+1)*0.21 : Double((i+1)%5-2)*0.11
            let d=travel*(compact ? 189:191)
            let depth=compact ? 0.0:Double(i%3-1)*0.1
            let len=d/sqrt(1+depth*depth)
            let dx=cos(angle)*len,dy=sin(angle)*len,dz=depth*len
            let head=p(target-dx,y+dy,z+dz)
            let tail=p(target-dx*0.73,y+dy*0.73,z+dz*0.73)
            let c=Color.sea.opacity(min(1,max(0,(1-age)*5)))
            stroke(tail,head,c.opacity(0.6),2)
            glow(head,15,c,0.42);dot(head,6.35,c)
            let r=3*unit
            stroke(CGPoint(x:head.x-r,y:head.y),CGPoint(x:head.x+r,y:head.y),Color.ink,1.75)
        }
    }
}
