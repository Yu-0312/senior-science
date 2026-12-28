import SwiftUI

/// The two channels share one clock. While sealed, only the lamps and the
/// outside circuit are visible. Replaying a known dial position has no cost.
struct FlightView: View {
    let lab: DarkMeter
    let paused: Bool
    @Environment(\.accessibilityReduceMotion) private var still
    @State private var elapsed = 0.0
    @State private var epoch = Date()
    private var running: Bool { !still && !paused && lab.scrub == nil }
    private var lamp: Color { lab.dial.lamp == .ultraviolet ? .purple : Color(red: 0.31,green: 0.71,blue: 1) }

    var body: some View {
        TimelineView(.animation(minimumInterval: 1/30, paused: !running)) { clock in
            let seconds = elapsed + (running ? max(0,clock.date.timeIntervalSince(epoch)) : 0)
            let phase = lab.scrub.map { Double($0) / 128 } ?? (still ? 0.390625 : seconds.truncatingRemainder(dividingBy: 2.6) / 2.6)
            VStack(spacing: 12) {
                channel(.a, phase)
                channel(.b, phase)
            }
        }
        .onChange(of: running) { before, after in
            let now = Date()
            if before { elapsed += max(0,now.timeIntervalSince(epoch)) }
            if after { epoch = now }
        }
    }

    private func channel(_ c: DarkMeter.Channel, _ phase: Double) -> some View {
        let metal = lab.metal(c)
        let outcome = metal.map { DarkMeter.outcome($0,at:lab.dial) }
        let measured = lab.current?.hit(c)
        let state = outcome?.rawValue ?? (measured.map { $0 ? "Signal" : "No signal" } ?? "Unmeasured")
        let on = outcome.map { $0 == .crossed } ?? measured ?? false
        let label = metal?.rawValue ?? "Sealed"
        let color: Color = on ? .sea : (outcome == .returned ? .orange : .secondaryInk)
        return VStack(spacing: 4) {
            HStack(spacing: 9) {
                Text(c.rawValue).bold().foregroundStyle(.black)
                    .frame(width: 24,height: 24).background(Color.white,in: Circle())
                Text(label).fontWeight(.semibold)
                Spacer()
                Label(state,systemImage: on ? "bolt.fill" : outcome == .returned ? "arrow.uturn.left" : "circle.dashed")
                    .fontWeight(.semibold).foregroundStyle(color)
            }
            Canvas { context, size in
                let w = size.width, h = size.height, mid = h * 0.51
                let x0 = w * 0.23 + 6, x1 = w * 0.78 - 6, gap = x1 - x0
                func line(_ x: Double,_ y: Double,_ a: Double,_ b: Double,_ tint: Color,_ width: CGFloat = 1) {
                    var p = Path()
                    p.move(to: CGPoint(x:x,y:y));p.addLine(to:CGPoint(x:a,y:b))
                    context.stroke(p,with:.color(tint),lineWidth:width)
                }
                func dot(_ x: Double,_ y: Double,_ r: Double,_ tint: Color) {
                    context.fill(Path(ellipseIn: CGRect(x:x-r,y:y-r,width:2*r,height:2*r)),with:.color(tint))
                }
                func light(_ x: Double,_ y: Double,_ tint: Color) {
                    for i in 1...4 { dot(x,y,Double(i)*4,tint.opacity(0.08)) }
                    dot(x,y,5,tint);dot(x-1,y-1,2,.white)
                }
                let tube = Path(roundedRect:CGRect(x:4,y:8,width:w-8,height:h-16),cornerRadius:min(h*0.42,42))
                context.fill(tube,with:.linearGradient(Gradient(colors:[Color.white.opacity(0.08),Color.ink,.black.opacity(0.35),.white.opacity(0.06)]),startPoint:.zero,endPoint:CGPoint(x:0,y:h)))
                context.stroke(tube,with:.color(.white.opacity(0.19)),lineWidth:1)
                for j in 0..<3 {
                    let y = mid+Double(j-1)*min(12,h*0.13)
                    line(16,y,x0-12,y,lamp.opacity(0.28),2)
                    let t = (phase*3+Double(j)*0.29).truncatingRemainder(dividingBy:1)
                    let x = 18+(x0-31)*t
                    if lab.dial.lamp == .bright {
                        for k in 0..<5 { dot(18+(x0-31)*(t+Double(k)/5).truncatingRemainder(dividingBy:1),y,2.2,lamp) }
                    } else { dot(x,y,3,lamp) }
                }
                for x in [x0-12,x1] {
                    let rect=CGRect(x:x,y:h*0.18,width:12,height:h*0.64)
                    let plate=Path(roundedRect:rect,cornerRadius:4)
                    context.fill(plate,with:.linearGradient(Gradient(colors:[.gray,.white,.gray]),startPoint:rect.origin,endPoint:CGPoint(x:rect.maxX,y:rect.minY)))
                }
                line(x1+12,mid,w-44,mid,color.opacity(0.65),2)
                if let metal {
                    let k = DarkMeter.beam(metal,lab.dial.lamp).maximumEnergy
                    let motion = Flight(energy:k, barrier:lab.dial.volts)
                    for i in 1..<10 {
                        let x = x0+gap*Double(i)/10
                        line(x,mid-h*0.24,x,mid+h*0.24,.white.opacity(0.075))
                    }
                    if outcome == .bound {
                        for j in -2...2 { dot(x0-6,mid+Double(j)*min(10,h*0.09),3,.sea) }
                    } else {
                        let fraction = lab.scrub.map { Double($0)/100 } ?? min(1,phase*1.28)
                        let reach = outcome == .returned ? motion.position(0.5) : 1
                        line(x0,mid,x0+gap*reach,mid,color.opacity(0.32),2)
                        if outcome == .returned {
                            let turn = x0+gap*reach
                            line(turn,mid-12,turn,mid+12,.orange,2)
                        }
                        for j in 1...8 {
                            let t = max(0,fraction-Double(j)*0.015)
                            dot(x0+gap*motion.position(t),mid,3,color.opacity((9-Double(j))/13))
                        }
                        light(x0+gap*motion.position(fraction),mid,color)
                    }
                } else {
                    let shutter=CGRect(x:x0+10,y:h*0.17,width:gap-20,height:h*0.66)
                    let shape=Path(roundedRect:shutter,cornerRadius:9)
                    context.fill(shape,with:.color(Color(red:0.125,green:0.18,blue:0.25)))
                    for i in 1..<27 {
                        let x=shutter.minX+shutter.width*Double(i)/27
                        line(x,shutter.minY+6,x,shutter.maxY-6,.white.opacity(0.065),2)
                    }
                    context.draw(Text("?").font(.title.bold()).foregroundColor(.secondaryInk),at:CGPoint(x:w/2,y:mid))
                }
                let dial = CGPoint(x:w-30,y:mid)
                dot(dial.x,mid,14,Color.ink)
                context.stroke(Path(ellipseIn:CGRect(x:dial.x-14,y:mid-14,width:28,height:28)),with:.color(color.opacity(0.65)),lineWidth:1.5)
                if on { light(dial.x,mid,.sea) }
                else { line(dial.x-5,mid,dial.x+5,mid,color,2) }
            }.frame(minHeight:74)
            if let metal {
                Text(budget(metal)).font(.callout.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                    .frame(maxWidth:.infinity,alignment:.leading)
            }
        }.padding(.horizontal,17).padding(.vertical,13)
            .background(Color.surface,in: RoundedRectangle(cornerRadius:18))
            .overlay(RoundedRectangle(cornerRadius:18).stroke(color.opacity(on ? 0.58 : 0.13)))
            .accessibilityElement(children:.ignore)
            .accessibilityLabel("Tube \(c.rawValue), \(label), \(state). " + (metal.map(budget) ?? ""))
    }

    private func budget(_ m: Metal) -> String {
        let b = DarkMeter.beam(m,lab.dial.lamp)
        if b.emits, let t = lab.scrub {
            return Flight(energy:b.maximumEnergy,barrier:lab.dial.volts).annotation(t)
        }
        return b.emits ? String(format:"%.3f eV left after escape · %.2f eV barrier",b.maximumEnergy,lab.dial.volts)
            : String(format:"%.3f eV photon · %.2f eV needed to escape",b.energy,m.workFunction)
    }
}
