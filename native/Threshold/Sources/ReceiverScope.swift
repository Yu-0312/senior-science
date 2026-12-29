import SwiftUI

extension Beacon.Pulse.Source {
    var ink: Color {
        switch self {
        case .blue: .cyan
        case .violet: Color(red: 0.81, green: 0.70, blue: 1)
        case .unknown: Color(red: 0.84, green: 0.89, blue: 0.94)
        }
    }
}

extension Beacon.Signal {
    var tint: Color {
        switch self {
        case .noise: .cyan
        case .clear: .sea
        case .dark: .orange
        }
    }
}

/// The source strip displays only the known incoming packet sizes. Shapes
/// distinguish resolved sources even when hue is hard to see.
struct PacketLens: View {
    let pulse: Beacon.Pulse
    var selected: Bool
    var body: some View {
        let tint = pulse.source.ink
        VStack(spacing: 3) {
            Canvas { g, size in
                let center = CGPoint(x: size.width / 2, y: size.height / 2)
                func circle(_ r: CGFloat, _ p: CGPoint) -> Path {
                    Path(ellipseIn: CGRect(x: p.x-r, y: p.y-r, width: 2*r, height: 2*r))
                }
                let radius = min(center.x,center.y)-1
                let back = circle(radius, center)
                g.fill(back, with: .linearGradient(
                    Gradient(colors: [.white.opacity(0.48),.surface,.ink,.white.opacity(0.22)]),
                    startPoint: .zero, endPoint: CGPoint(x:size.width, y:size.height)))
                g.stroke(back, with: .color(tint.opacity(selected ? 1 : 0.32)), lineWidth: selected ? 1.5 : 0.6)
                let r = max(2, radius-2.5)
                g.fill(circle(r, center),with:.radialGradient(
                    Gradient(colors:[tint.opacity(0.24),Color.ink,Color.black.opacity(0.87)]),
                    center:center,startRadius:0,endRadius:r))
                let offsets: [(CGFloat,CGFloat)] = pulse.photons == 5 ?
                    [(-1,-1),(1,-1),(0,0),(-1,1),(1,1)] : [(0,0)]
                for (dx,dy) in offsets {
                    let c = CGPoint(x:center.x+dx*r*0.45,y:center.y+dy*r*0.45)
                    let b = r * (pulse.photons == 5 ? 0.18 : 0.29)
                    var mark = Path()
                    switch pulse.source {
                    case .unknown: mark = circle(b,c)
                    case .blue: mark.addRoundedRect(in:CGRect(x:c.x-b,y:c.y-b,width:b*2,height:b*2),cornerSize:CGSize(width:0.7,height:0.7))
                    case .violet:
                        let d = b*1.35
                        mark.move(to:CGPoint(x:c.x,y:c.y-d))
                        mark.addLine(to:CGPoint(x:c.x+d,y:c.y))
                        mark.addLine(to:CGPoint(x:c.x,y:c.y+d))
                        mark.addLine(to:CGPoint(x:c.x-d,y:c.y))
                        mark.closeSubpath()
                    }
                    g.fill(mark,with:.color(tint))
                }
            }.frame(height:30)
            Text(String(pulse.id+1)).font(.caption.monospacedDigit().bold())
                .foregroundStyle(selected ? .sea : Color.secondaryInk)
        }
        .frame(maxWidth:.infinity)
        .padding(.vertical,3)
        .background(selected ? Color.sea.opacity(0.13) : .clear,in:RoundedRectangle(cornerRadius:9))
    }
}

/// Equal-width windows represent equal-duration flashes. The height is the
/// number of electrons collected. No sample means no path, including the
/// baseline, so unmeasured data cannot look like zero.
struct PulseTrace: View {
    let sample: Beacon.Scan?
    let pulses: [Beacon.Pulse]
    let selected: Int?

    var body: some View {
        Canvas { g,size in
            let w=size.width/CGFloat(pulses.count)
            let top:CGFloat=20, base=max(26,size.height-6), step=(base-top)/5
            if let selected {
                let area=CGRect(x:CGFloat(selected)*w+1,y:0,width:w-2,height:size.height)
                g.fill(Path(roundedRect:area,cornerRadius:6), with:.color(.sea.opacity(0.085)))
            }
            func line(_ a:CGPoint,_ b:CGPoint,_ c:Color,_ width:CGFloat=1) {
                var p=Path()
                p.move(to:a)
                p.addLine(to:b)
                g.stroke(p,with:.color(c),lineWidth:width)
            }
            for i in 1..<pulses.count {
                let x=w*CGFloat(i)
                line(CGPoint(x:x,y:6),CGPoint(x:x,y:base),.white.opacity(0.1),0.8)
            }
            for j in 0...5 {
                let y=base-CGFloat(j)*step
                line(CGPoint(x:0,y:y),CGPoint(x:size.width,y:y),.white.opacity(j == 0 ? 0.23 : 0.075),0.7)
            }
            guard let sample else { return }
            for (i,n) in sample.counts.enumerated() {
                let x=(CGFloat(i)+0.5)*w
                let color = n == 0 ? Color.secondaryInk : pulses[i].source.ink
                let y=base-CGFloat(n)*step
                let left=x-w*0.27, right=x+w*0.27
                var signal=Path()
                signal.move(to:CGPoint(x:x-w/2,y:base))
                signal.addLine(to:CGPoint(x:left,y:base))
                signal.addLine(to:CGPoint(x:left,y:y))
                signal.addLine(to:CGPoint(x:right,y:y))
                signal.addLine(to:CGPoint(x:right,y:base))
                signal.addLine(to:CGPoint(x:x+w/2,y:base))
                if n > 0 {
                    g.fill(signal,with:.linearGradient(Gradient(colors:[color.opacity(0.48),color.opacity(0.05)]),
                                                         startPoint:CGPoint(x:x,y:y),endPoint:CGPoint(x:x,y:base)))
                    g.stroke(signal,with:.color(color.opacity(0.11)),style:StrokeStyle(lineWidth:5,lineJoin:.round))
                }
                g.stroke(signal,with:.color(color.opacity(n > 0 ? 1 : 0.68)),
                         style:StrokeStyle(lineWidth:n > 0 ? 2 : 1.1,lineJoin:.round))
                let value=Text(String(n)).font(.system(size:12,weight:.bold,design:.monospaced)).foregroundColor(color)
                g.draw(value,at:CGPoint(x:x,y:min(y-10,base-11)))
            }
        }
        .frame(minHeight:38)
        .accessibilityHidden(true)
    }
}

struct ReceiverScope: View {
    @Binding var receiver: Beacon
    let announce: (String)->Void
    let scan: ()->Void

    private var selected: Int? { receiver.selectedPulse }
    private var pulses: [Beacon.Pulse] { receiver.pulses }
    private var history: Beacon.Scan? { receiver.scans.last { $0.ticks != receiver.ticks } }

    private func inspect(_ n: Int) {
        receiver.inspect(n)
        if let selected {
            let flash=pulses[selected]
            announce(flash.label + ". " + flash.finding)
        }
    }

    var body: some View {
        let input=pulses
        VStack(alignment:.leading,spacing:7) {
            HStack {
                Label("Input · photons",systemImage:"waveform.path").fontWeight(.semibold)
                Spacer()
                Label("460 nm",systemImage:"square.fill").foregroundStyle(Beacon.Pulse.Source.blue.ink)
                Label("\(receiver.wavelength) nm",systemImage:"diamond.fill").foregroundStyle(Beacon.Pulse.Source.violet.ink)
            }.font(.callout).lineLimit(1)
            HStack(spacing:0) {
                ForEach(input) { pulse in
                    Button { inspect(pulse.id) } label: {
                        PacketLens(pulse:pulse,selected:pulse.id == selected).contentShape(Rectangle())
                    }.buttonStyle(.plain)
                        .accessibilityLabel(pulse.label)
                        .accessibilityValue(pulse.finding)
                        .accessibilityAddTraits(pulse.id == selected ? .isSelected : [])
                        .help(pulse.label + "\n" + pulse.finding)
                }
            }
            .padding(.horizontal,9)
            if let stress=receiver.stress {
                trace("Low supply",stress.lower,input)
                trace("High supply",stress.upper,input)
            } else if let span=receiver.span {
                trace("First clean scan",receiver.scans.first { $0.ticks == span.lowerBound },input)
                trace("Last clean scan",receiver.scans.first { $0.ticks == span.upperBound },input)
            } else {
                if let history { trace("Previous",history,input) }
                trace("Collector",receiver.current,input)
            }
            if let selected {
                let flash=input[selected]
                HStack(spacing:4) {
                    Text(flash.label).foregroundStyle(flash.source.ink)
                    Spacer()
                    Text(flash.finding).monospacedDigit()
                }
                .font(.callout.weight(.medium)).lineLimit(1).minimumScaleFactor(0.84)
            } else {
                Label("Select a pulse to trace its electrons across scans.",systemImage:"scope")
                    .font(.callout).foregroundStyle(Color.secondaryInk)
            }
        }.padding(14)
        .frame(maxWidth:.infinity,maxHeight:.infinity)
        .panel(18)
    }

    private func trace(_ title:String,_ row:Beacon.Scan?,_ input:[Beacon.Pulse]) -> some View {
        VStack(alignment:.leading,spacing:4) {
            HStack {
                Text(title + "  ·  electrons").fontWeight(.medium)
                Spacer(minLength:4)
                if let row {
                    Text(row.voltage).monospacedDigit().bold()
                    Text(row.signal.rawValue).foregroundStyle(row.signal.tint)
                } else {
                    Text(DarkMeter.volts(receiver.ticks)).monospacedDigit()
                    Text("Unmeasured").foregroundStyle(Color.secondaryInk)
                }
            }.font(.callout).lineLimit(1).minimumScaleFactor(0.8)
            ZStack {
                PulseTrace(sample:row,pulses:input,selected:selected)
                if let row {
                    GeometryReader { geo in
                        Color.clear.contentShape(Rectangle()).onTapGesture { position in
                            let u=position.x/max(geo.size.width,1)
                            inspect(min(input.count-1,max(0,Int(u*CGFloat(input.count)))))
                        }
                    }.accessibilityLabel("Electrons per pulse. " + row.summary)
                } else if receiver.forecasting {
                    Text("Prediction only · No scan").font(.callout).foregroundStyle(Color.secondaryInk)
                } else {
                    Button(action:scan) {
                        Label("Scan at "+DarkMeter.volts(receiver.ticks),systemImage:"waveform.path")
                            .font(.callout.weight(.semibold)).foregroundStyle(Color.sea)
                            .padding(.horizontal,16).padding(.vertical,8)
                            .background(Color.ink,in: Capsule())
                            .overlay(Capsule().stroke(Color.sea.opacity(0.5)))
                            .contentShape(Capsule())
                    }
                    .buttonStyle(.plain)
                    .help("Count electrons at this voltage")
                }
            }
        }
        .padding(9)
        .background(LinearGradient(colors:[Color(red:0.051,green:0.121,blue:0.175),.ink],startPoint:.top,endPoint:.bottom),
                    in:RoundedRectangle(cornerRadius:12))
        .overlay(RoundedRectangle(cornerRadius:12).stroke(.white.opacity(0.11)))
        .accessibilityElement(children:row == nil ? .contain : .ignore)
        .accessibilityLabel(title + ". Electrons per pulse. " + (row?.summary ?? "No measurement"))
    }
}
