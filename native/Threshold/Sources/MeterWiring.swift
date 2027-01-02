import SwiftUI

/// Route the buffered current outputs to the two meters. The switch does
/// not change the electrodes inside either tube or the direction of bias.
struct MeterWiring: View {
    typealias Brake = DarkMeter.LeadTest.Brake
    typealias Channel = DarkMeter.Channel
    @Binding var lab: DarkMeter
    let announce: (String) -> Void
    @State var brake: Brake = .on
    @State var crossed = false
    private var quiet: String { lab.quietMeter?.rawValue ?? "–" }
    private var direct: DarkMeter.Observation? { lab.controlPair.first { $0.setting == brake.setting } }
    private var saved: DarkMeter.LeadTest? { lab.leadResult(brake) }
    private var other: Brake { brake == .on ? .off : .on }
    private func reading(_ meter: Channel) -> Bool? {
        crossed ? saved?.hit(meter) : direct?.hit(meter)
    }
    private var routing: String {
        crossed ? "Tube A feeds meter B. Tube B feeds meter A." : "Tube A feeds meter A. Tube B feeds meter B."
    }
    private var question: String {
        if saved != nil && brake == .off { return lab.leadFinding ?? "" }
        if !crossed && saved == nil { return "Could the other tube light meter \(quiet)? Keep the light and brake fixed. Swap the signal leads and test again." }
        if saved == nil { return "The tubes are unchanged. Each meter now listens to the opposite tube. Predict which meter will respond, then pulse." }
        return lab.leadResult(.off) == nil
            ? "Both meters stayed dark. This pair alone cannot rule out a fault. Which setting gave you a signal to follow?"
            : "No signal here, even with the leads crossed. Compare the same wiring at 0 V to see the signal move."
    }
    private var actionTitle: String {
        if !crossed { return "Swap the leads" }
        if saved == nil { return "Pulse both tubes" }
        if lab.leadResult(other) == nil { return "Compare at \(other.label)" }
        return "Reconnect straight"
    }
    private func change(_ connection: Bool) {
        crossed=connection
        announce(routing + " " + question)
    }
    private func act() {
        if !crossed { change(true) }
        else if saved == nil {
            if let row=lab.crossLeads(at:brake) {
                announce(row.summary + " " + question)
            }
        } else if lab.leadResult(other) == nil {
            brake=other
        } else { change(false) }
    }

    var body: some View {
        HStack {
            Label("Blue   460 nm   ·   1×",systemImage:"lock.fill").foregroundStyle(Color.secondaryInk)
            Spacer()
            Text("Brake")
            Picker("Opposing voltage",selection:$brake) {
                ForEach(Brake.allCases,id:\.self) { b in Text(b.label).tag(b) }
            }.labelsHidden().pickerStyle(.segmented).frame(width:182)
            .onChange(of:brake) { _, newValue in announce(newValue.label + ". " + routing + " " + question) }
        }.controlSize(.large)
        HStack(alignment:.top,spacing:17) {
            VStack(spacing:12) {
                VStack(spacing:2) {
                    HStack {
                        Text("TUBE OUTPUTS")
                        Spacer()
                        Text("METERS")
                    }.font(.system(size:12.5,weight:.bold)).tracking(1.2).foregroundStyle(Color.secondaryInk)
                    PlugBoard(crossed:crossed,a:reading(.a),b:reading(.b),change:change)
                    HStack {
                        Label(crossed ? "Crossed" : "Straight",
                              systemImage:crossed ? "arrow.triangle.swap" : "arrow.right").fontWeight(.semibold)
                        Spacer()
                        Text(crossed && saved == nil ? "Awaiting pulse" : "Recorded").foregroundStyle(Color.secondaryInk)
                    }.font(.callout)
                }.padding(17).panel(16)
                Text("Drag a plug on the right to the other meter, or use the button. Only the signal leads switch places.")
                    .font(.callout).foregroundStyle(Color.secondaryInk)
                    .fixedSize(horizontal:false,vertical:true).frame(maxWidth:.infinity,alignment:.leading)
            }.frame(maxWidth:.infinity)
            VStack(alignment:.leading,spacing:12) {
                Text("Watch meter \(quiet)").font(.system(size:21,weight:.bold,design:.rounded))
                Grid(alignment:.leading,horizontalSpacing:9,verticalSpacing:10) {
                    GridRow {
                        Text("Wiring")
                        Text("Meter A")
                        Text("Meter B")
                    }.fontWeight(.semibold).foregroundStyle(Color.secondaryInk)
                    GridRow {
                        Text("Straight")
                        indicator(direct?.a)
                        indicator(direct?.b)
                    }.accessibilityElement(children:.combine)
                    GridRow {
                        Text("Crossed")
                        indicator(saved?.a)
                        indicator(saved?.b)
                    }.accessibilityElement(children:.combine)
                }.frame(maxWidth:.infinity,alignment:.leading)
                Divider()
                Text(question).fixedSize(horizontal:false,vertical:true)
                Spacer(minLength:2)
                Button(actionTitle,action:act).buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
            }.frame(width:315,alignment:.leading).padding(17).panel(16)
        }
    }

    private func indicator(_ value: Bool?) -> some View {
        HStack(spacing:5) {
            Image(systemName:value == nil ? "circle.dotted" : (value == true ? "bolt.circle.fill" : "0.circle"))
                .accessibilityHidden(true)
            Text(value == nil ? "—" : (value == true ? "On" : "Dark"))
                .accessibilityLabel(value == nil ? "Unmeasured" : (value == true ? "On" : "Dark"))
        }.frame(maxWidth:.infinity,alignment:.leading)
            .foregroundStyle(value == true ? Color.sea : value == nil ? Color.secondaryInk : .white)
    }
}

// Both plugs ride the same two-position reversing switch. Only a release
// over the opposite socket changes the route. A cancelled drag is inert.
struct MeterSwitch {
    let size: CGSize
    var x: CGFloat { size.width - 82 }
    func y(_ index:Int) -> CGFloat { size.height*(index == 0 ? 0.23 : 0.77) }
    func position(_ index:Int) -> CGPoint { CGPoint(x:x,y:y(index)) }
    func plug(at p:CGPoint) -> Int? {
        (0...1).first { hypot(p.x-x,p.y-y($0)) <= 25 }
    }
    func shouldSwap(from start:CGPoint,to end:CGPoint) -> Bool {
        guard let i=plug(at:start) else { return false }
        return hypot(end.x-x,end.y-y(1-i)) <= 35
    }
}

private struct PlugBoard: View {
    let crossed: Bool
    let a: Bool?
    let b: Bool?
    let change: (Bool) -> Void
    @GestureState private var finger: DragGesture.Value?
    private var explanation: String {
        func name(_ on:Bool?) -> String { on == nil ? "unmeasured" : (on == true ? "on" : "dark") }
        return "Tube A to meter \(crossed ? "B" : "A"). Tube B to meter \(crossed ? "A" : "B"). Meter A \(name(a)). Meter B \(name(b))."
    }

    var body: some View {
        GeometryReader { g in
            let layout=MeterSwitch(size:g.size)
            let index=finger.flatMap { layout.plug(at:$0.startLocation) }
            Canvas { c,size in
                let active=index != nil
                let left:CGFloat=56
                let tint:[Color]=[.sea,.amber]
                for i in 0...1 {
                    let p=layout.position(i),name=i == 0 ? "A" : "B"
                    let signal=i == 0 ? a : b
                    terminal(&c,at:CGPoint(x:left,y:p.y))
                    socket(&c,center:p,rim:index == 1-i ? .white:.secondaryInk)
                    c.draw(Text(name).bold().font(.system(size:20)).foregroundStyle(.white),
                           at:CGPoint(x:14,y:p.y))
                    let lens=CGPoint(x:size.width-30,y:p.y)
                    dial(&c,p:lens,signal:active ? nil:signal)
                    c.draw(Text(name).bold().font(.system(size:17)).foregroundStyle(Color.white),
                           at:CGPoint(x:lens.x,y:p.y-37))
                }
                let top=index.map { crossed ? 1-$0 : $0 } ?? 0
                for s in [1-top,top] {
                    let start=CGPoint(x:left,y:layout.y(s))
                    let dest=crossed ? 1-s:s
                    var end=layout.position(dest)
                    if let index,index != dest { end.x -= 52 }
                    if index == dest,let finger {
                        end.x=min(layout.x+8,max(110,finger.location.x))
                        end.y=min(size.height-15,max(15,finger.location.y))
                    }
                    wire(&c,from:start,to:end,color:tint[s],striped:s == 1,lifted:index == dest)
                }
            }.contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance:3,coordinateSpace:.local)
                .updating($finger) { v,state,_ in state=v }
                .onEnded { value in
                    if layout.shouldSwap(from:value.startLocation,to:value.location) { change(!crossed) }
                })
        }
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Signal leads")
        .accessibilityValue(explanation)
        .accessibilityAction(named:Text(crossed ? "Reconnect straight" : "Swap the leads")) { change(!crossed) }
    }

    private func disc(_ p:CGPoint,_ r:CGFloat) -> Path {
        Path(ellipseIn:CGRect(x:p.x-r,y:p.y-r,width:2*r,height:2*r))
    }
    private func terminal(_ c:inout GraphicsContext,at p:CGPoint) {
        let block=Path(roundedRect:CGRect(x:p.x-19,y:p.y-22,width:38,height:44),cornerRadius:5)
        c.fill(block,with:.linearGradient(Gradient(colors:[Color(rgb:0x50657c),Color(rgb:0x152536)]),
            startPoint:CGPoint(x:p.x,y:p.y-21),endPoint:CGPoint(x:p.x,y:p.y+21)))
        c.stroke(block,with:.color(Color.secondaryInk.opacity(0.9)),lineWidth:1)
        for x:CGFloat in [-13,13] {
            for y:CGFloat in [-17,17] {
                c.fill(disc(CGPoint(x:p.x+x,y:p.y+y),1.7),with:.color(.secondaryInk))
            }
        }
    }
    private func socket(_ c:inout GraphicsContext,center p:CGPoint,rim:Color) {
        c.fill(disc(p,18),with:.linearGradient(Gradient(colors:[.white,.gray,.black]),
                startPoint:CGPoint(x:p.x-11,y:p.y-12),endPoint:CGPoint(x:p.x+11,y:p.y+15)))
        c.fill(disc(p,15),with:.color(.ink))
        c.stroke(disc(p,12),with:.color(rim),lineWidth:2)
    }
    private func wire(_ c:inout GraphicsContext,from p:CGPoint,to q:CGPoint,color:Color,striped:Bool,lifted:Bool) {
        var path=Path()
        let d=(q.x-p.x)*0.44
        let bend:CGFloat=abs(p.y-q.y)<20 ? 29:10
        path.move(to:p)
        path.addCurve(to:q,control1:CGPoint(x:p.x+d,y:p.y+bend),control2:CGPoint(x:q.x-d,y:q.y+bend))
        c.stroke(path,with:.color(.ink),style:StrokeStyle(lineWidth:15,lineCap:.round))
        c.stroke(path,with:.color(color.opacity(0.65)),lineWidth:8)
        c.stroke(path,with:.color(color),style:StrokeStyle(lineWidth:4,lineCap:.round,dash:striped ? [7,7]:[]))
        // A fixed screw terminal at the tube end and a knurled plug
        // on the meter side give the two ends different silhouettes.
        let barrel=Path(roundedRect:CGRect(x:q.x-28,y:q.y-8,width:29,height:16),cornerRadius:4)
        c.fill(barrel,with:.color(color))
        c.stroke(barrel,with:.color(.ink),lineWidth:2)
        for i:CGFloat in [15,19,23] {
            var groove=Path()
            groove.move(to:CGPoint(x:q.x-i,y:q.y-5))
            groove.addLine(to:CGPoint(x:q.x-i,y:q.y+5))
            c.stroke(groove,with:.color(.ink),lineWidth:1.5)
        }
        for t in [p,q] {
            c.fill(disc(t,10),with:.color(color))
            c.fill(disc(t,6),with:.color(.ink))
            if t==q { c.fill(disc(t,3),with:.color(.white)) }
            else {
                var slot=Path()
                slot.move(to:CGPoint(x:p.x-3,y:p.y+3))
                slot.addLine(to:CGPoint(x:p.x+3,y:p.y-3))
                c.stroke(slot,with:.color(.white),lineWidth:1.8)
            }
        }
        c.stroke(disc(q,lifted ? 19:15),with:.color(color),lineWidth:2)
    }
    private func dial(_ c:inout GraphicsContext,p:CGPoint,signal:Bool?) {
        let lit=signal == true
        c.fill(disc(p,21),with:.color(lit ? Color.sea:.ink))
        c.stroke(disc(p,21),with:.color(lit ? .white:.secondaryInk),
                 style:StrokeStyle(lineWidth:2,dash:signal == nil ? [3,4]:[]))
        let name=signal == nil ? "…" : (lit ? "On" : "0")
        c.draw(Text(name).font(.system(size:lit ? 15:19,weight:.bold,design:.rounded))
            .foregroundStyle(lit ? Color.ink:.white),at:p)
    }
}
