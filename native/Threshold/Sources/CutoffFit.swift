import SwiftUI

/// Run a new test on the same surface. We know neither the work function nor
/// the slope when fitting the lines. Both must be consistent with the actual
/// hit / miss brackets in the scan log. Only a pulse consults the simulation.
struct CutoffFit {
    static let lamp=500
    static let ticks=12...24
    static func frequency(_ nm: Int) -> Double { 299_792.458 / Double(nm) } // THz
    static func value(_ x: Double) -> String { String(format:"%.3f",x) }
    static let unit="× 10⁻¹⁵ eV·s"
    struct Window {
        let nm: Int
        let hit: Int
        let miss: Int
        var f: Double { CutoffFit.frequency(nm) }
        var label: String { "\(nm) nm   \(DarkMeter.volts(hit)) < Vₛ ≤ \(DarkMeter.volts(miss))" }
    }
    struct Line {
        let id: String
        let anchor: Double // THz
        let cutoff: Double // V
        let slope: Double // mV / THz
        func voltage(at f: Double) -> Double { cutoff + (f-anchor)*slope/1000 }
        var green: Double { voltage(at:CutoffFit.frequency(CutoffFit.lamp)) }
        func predictsHit(_ tick: Int) -> Bool { green > Double(tick)/100 }
        func prediction(_ tick: Int) -> String { predictsHit(tick) ? "Hit" : "Miss" }
    }
    struct Reading: Equatable {
        let tick: Int
        let hit: Bool
        var result: String { hit ? "Hit" : "Miss" }
        var title: String { DarkMeter.volts(tick)+" · "+result }
    }
    let blue: Window
    let violet: Window
    private(set) var log: [Reading] = []
    init?(_ r: Beacon) {
        guard r.step == .finished,let b0=r.lastNoise,let b1=r.firstClear,
              let v0=r.lastClear,let v1=r.firstDark else { return nil }
        blue=Window(nm:460,hit:b0,miss:b1)
        violet=Window(nm:r.wavelength,hit:v0,miss:v1)
    }

    // Arbitrary interior points, 1 mV from opposite sides of each bracket.
    // Never use a hit itself as the cutoff (the inequality is strict).
    var lines: [Line] {
        func line(_ id: String,_ b: Int,_ v: Int) -> Line {
            Line(id:id,anchor:blue.f,cutoff:Double(b)/1000,
                 slope:Double(v-b)/(violet.f-blue.f))
        }
        return [line("A",blue.miss*10-1,violet.hit*10+1),
                line("B",blue.hit*10+1,violet.miss*10-1)]
    }
    var hit: Int? { log.filter(\.hit).map(\.tick).max() }
    var miss: Int? { log.filter { !$0.hit }.map(\.tick).min() }
    var green: Window? {
        guard let hit,let miss,miss-hit == 1 else { return nil }
        return Window(nm:Self.lamp,hit:hit,miss:miss)
    }
    func at(_ tick: Int) -> Reading? { log.first { $0.tick == tick } }
    func contradiction(_ line: Line) -> Reading? {
        log.first { $0.hit != line.predictsHit($0.tick) }
    }
    var remaining: [Line] { lines.filter { contradiction($0) == nil } }
    @discardableResult mutating func test(_ tick:Int) -> Bool {
        guard green == nil,Self.ticks.contains(tick),at(tick) == nil else { return false }
        let beam=Beam(wavelength:Double(Self.lamp),metal:.sodium)
        log.append(Reading(tick:tick,hit:beam.emits && beam.maximumEnergy > Double(tick)/100))
        return true
    }

    // For each frequency f a hit L and miss U imply L < m f + b ≤ U.
    // A single intercept b exists precisely when the intersection over f is
    // nonempty. Pair every lower bound with every upper bound and eliminate b.
    // When the vertical axis is mV, mV/THz numerically gives h in 10⁻¹⁵ eV s.
    func bounds(includingGreen: Bool) -> (low: Double, high: Double) {
        let f=Self.frequency(Self.lamp)
        var lows=[(blue.f,blue.hit),(violet.f,violet.hit)]
        var highs=[(blue.f,blue.miss),(violet.f,violet.miss)]
        if includingGreen {
            if let hit { lows.append((f,hit)) }
            if let miss { highs.append((f,miss)) }
        }
        var low = -Double.infinity, high=Double.infinity
        for (fa,a) in lows {
            for (fb,b) in highs where fa != fb {
                let slope=10*Double(a-b)/(fa-fb)
                if fa>fb { low=max(low,slope) }
                else { high=min(high,slope) }
            }
        }
        return (low,high)
    }
    func range(_ include: Bool) -> String {
        let span=bounds(includingGreen:include)
        let a=floor(1000*span.low)/1000,b=ceil(1000*span.high)/1000
        return Self.value(a)+" < h < "+Self.value(b)
    }
    // Near each end of the remaining interval, choose an interior intercept
    // that still agrees with all three lamps. Joining corresponding upper
    // ticks on the outer lamps can miss the middle bracket entirely.
    var examples: [Line] {
        guard let green else { return [] }
        let span=bounds(includingGreen:true)
        let readings=[green,blue,violet]
        return [0.01,0.99].map { fraction in
            let m=span.low+(span.high-span.low)*fraction
            let offsets=readings.map { m*($0.f-green.f) }
            let low=zip(readings,offsets).map { 10*Double($0.hit)-$1 }.max()!
            let high=zip(readings,offsets).map { 10*Double($0.miss)-$1 }.min()!
            return Line(id:fraction<0.5 ? "C" : "D",anchor:green.f,cutoff:(low+high)/2000,slope:m)
        }
    }
    var notes: [String] {
        guard !log.isEmpty else { return [] }
        var rows=["Third lamp • 500 nm • same sodium plate",blue.label,violet.label]
        for line in lines {
            let evidence=contradiction(line).map { "ruled out at "+$0.title } ?? "still possible"
            rows.append("Line "+line.id+" • h = "+Self.value(line.slope)+" "+Self.unit+" (rounded) • "+evidence)
        }
        for r in log {
            rows.append(r.title+" • forecasts "+lines.map { $0.id+" "+$0.prediction(r.tick) }.joined(separator:", "))
        }
        rows.append("h in "+Self.unit+", limits rounded outwards")
        rows.append("Before  "+range(false))
        rows.append("After     "+range(true))
        return rows
    }
}

extension CutoffFit {
    var evidence: String {
        if let green { return green.label }
        let lower=hit.map { DarkMeter.volts($0)+" < " } ?? ""
        let upper=miss.map { " ≤ "+DarkMeter.volts($0) } ?? ""
        return log.isEmpty ? "500 nm   No readings yet" : "500 nm   "+lower+"Vₛ"+upper
    }
    func advice(_ tick:Int) -> String {
        if green != nil {
            return "Neither line survived. A third color narrowed the range of slopes, even though the dial still moves in 0.01 V steps."
        }
        if let hit,let miss,miss>hit+1 {
            return "The cutoff is between your last hit and first miss. Test an empty mark inside that gap."
        }
        if let survivor=remaining.first,remaining.count == 1,let limit=hit ?? miss {
            return "Line "+survivor.id+" still fits. Test one tick "+(hit != nil ? "above " : "below ")+DarkMeter.volts(limit)+". Does its prediction hold?"
        }
        if remaining.isEmpty { return "Both lines failed. Find adjacent marks where green switches from hit to miss." }
        if lines[0].predictsHit(tick) != lines[1].predictsHit(tick) {
            return "The lines disagree here. Before you test, decide which line a hit would rule out."
        }
        if let last=log.last {
            return "Both predicted a "+last.result.lowercased()+" at "+DarkMeter.volts(last.tick)+". Move between their marks to make a more revealing test."
        }
        return "Both lines fit your two colors. Drag the brake on the green scale. Can you find a voltage where the predictions differ?"
    }
}

/// The horizontal coordinate is frequency, not wavelength. The two original
/// brackets stay on the graph even after a new measurement excludes a line.
private struct CutoffPlot: View {
    let fit: CutoffFit
    let tick: Int
    private var f0: Double { CutoffFit.frequency(CutoffFit.lamp) }
    var body: some View {
        Canvas { g,size in
            let left=CGFloat(61), right=size.width-43, base=size.height-47
            func x(_ f: Double) -> CGFloat { left + (right-left) * (f-f0)/(fit.violet.f-f0) }
            func y(_ v: Double) -> CGFloat { base-(base-12)*(v-0.10)/0.70 }
            func stroke(_ a: CGPoint,_ b: CGPoint,_ tint: Color,_ width: CGFloat=1,_ dash:[CGFloat]=[]) {
                var p=Path()
                p.move(to:a)
                p.addLine(to:b)
                g.stroke(p,with:.color(tint),style:StrokeStyle(lineWidth:width,lineCap:.round,dash:dash))
            }
            func label(_ s: String,_ px: CGFloat,_ py: CGFloat,_ color: Color) {
                g.draw(Text(s).font(.system(size:12,weight:.medium).monospacedDigit()).foregroundColor(color),
                       at:CGPoint(x:px,y:py))
            }
            for t in 1...8 {
                let py=y(Double(t)/10)
                label("0.\(t)",19,py,.secondaryInk)
                stroke(CGPoint(x:39,y:py),CGPoint(x:right+23,y:py),.white.opacity(0.105))
            }
            for (nm,c) in [(CutoffFit.lamp,Color.sea),(fit.blue.nm,Color.cyan),(fit.violet.nm,Color(red:0.8,green:0.70,blue:1))] {
                let f=CutoffFit.frequency(nm),px=x(f)
                stroke(CGPoint(x:px,y:y(0.8)),CGPoint(x:px,y:base),c.opacity(0.32),1,[2,4])
                label("\(nm) nm",px,base+15,c)
                label(String(format:"%.1f THz",f),px,base+33,.secondaryInk)
            }
            for l in fit.lines {
                let rejected=fit.contradiction(l) != nil
                let c:Color=l.id == "A" ? .amber : .white
                let from=CGPoint(x:left,y:y(l.green))
                let to=CGPoint(x:right,y:y(l.voltage(at:fit.violet.f)))
                stroke(from,to,c.opacity(rejected ? 0.30 : 0.95),2,l.id == "A" ? [] : [6,5])
                stroke(CGPoint(x:left-8,y:from.y),from,c.opacity(rejected ? 0.35 : 1),2)
            }
            for l in fit.examples {
                stroke(CGPoint(x:left,y:y(l.green)),CGPoint(x:right,y:y(l.voltage(at:fit.violet.f))),.sea.opacity(0.8),1.5)
            }
            for w in [fit.blue,fit.violet] {
                let px=x(w.f)
                for t in [w.hit,w.miss] {
                    let py=y(Double(t)/100)
                    stroke(CGPoint(x:px-8,y:py),CGPoint(x:px+8,y:py),.sea,2)
                }
            }
            for r in fit.log {
                let py=y(Double(r.tick)/100)
                let p=Path(ellipseIn:CGRect(x:left-2.5,y:py-2.5,width:5,height:5))
                if r.hit { g.fill(p,with:.color(.sea)) }
                else { g.stroke(p,with:.color(.sea),lineWidth:1) }
            }
            if fit.green == nil {
                let py=y(Double(tick)/100)
                stroke(CGPoint(x:left-13,y:py),CGPoint(x:left+13,y:py),.sea,1.5,[2,3])
                g.stroke(Path(ellipseIn:CGRect(x:left-6,y:py-6,width:12,height:12)),with:.color(.sea),lineWidth:1.6)
            }
        }
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Stopping voltage against frequency. "+fit.blue.label+". "+fit.violet.label+". "+fit.evidence)
    }
}

private struct GreenDial: View {
    let fit: CutoffFit
    @Binding var tick: Int
    @FocusState private var focused: Bool
    private var reading: String {
        let outcomes=fit.lines.map { "Line "+$0.id+" predicts "+$0.prediction(tick) }
        return DarkMeter.volts(tick)+". "+outcomes.joined(separator:". ")+". "+(fit.at(tick)?.result ?? "Untested")
    }
    private func move(_ t: Int) {
        tick=min(CutoffFit.ticks.upperBound,max(CutoffFit.ticks.lowerBound,t))
    }
    var body: some View {
        let a=CutoffFit.ticks.lowerBound,b=CutoffFit.ticks.upperBound
        GeometryReader { proxy in
            let inset=CGFloat(23)
            let gap=max(1,(proxy.size.width-2*inset)/Double(b-a))
            Canvas { g,size in
                func x(_ t:Double)->CGFloat { inset+gap*(t-Double(a)) }
                func line(_ px:CGFloat,_ y:CGFloat,_ dy:CGFloat,_ color:Color,_ w:CGFloat) {
                    var p=Path()
                    p.move(to:.init(x:px,y:y))
                    p.addLine(to:.init(x:px,y:y+dy))
                    g.stroke(p,with:.color(color),lineWidth:w)
                }
                g.fill(Path(CGRect(x:inset,y:40,width:size.width-2*inset,height:2)),with:.color(.secondaryInk))
                for l in fit.lines {
                    let px=x(l.green*100)
                    let c:Color=l.id == "A" ? .amber : .white
                    line(px,23,16,c,1.8)
                    g.draw(Text(l.id).bold().foregroundColor(c),at:.init(x:px,y:12))
                }
                for n in CutoffFit.ticks {
                    let px=x(Double(n))
                    let sel=n == tick
                    line(px,35,12,.secondaryInk,1)
                    if let r=fit.at(n) {
                        let p=Path(ellipseIn:CGRect(x:px-5,y:36,width:10,height:10))
                        g.fill(p,with:.color(r.hit ? .sea : .ink))
                        g.stroke(p,with:.color(.sea),lineWidth:2)
                    }
                    if n.isMultiple(of:2) {
                        g.draw(Text(String(format:"%.2f",Double(n)/100)).font(.system(size:12).monospacedDigit())
                            .foregroundColor(sel ? .white : .secondaryInk),at:.init(x:px,y:65))
                    }
                    if sel {
                        g.stroke(Path(ellipseIn:CGRect(x:px-10,y:31,width:20,height:20)),with:.color(.white),lineWidth:2.5)
                    }
                }
            }
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance:0).onChanged { value in
                focused=true
                move(a+Int(((value.location.x-inset)/gap).rounded()))
            })
        }
        .frame(height:79)
        .overlay { RoundedRectangle(cornerRadius:9).stroke(Color.sea.opacity(focused ? 1 : 0)) }
        .focusable().focused($focused).focusEffectDisabled()
        .onMoveCommand { direction in
            if direction == .left || direction == .right { move(tick + (direction == .left ? -1 : 1)) }
        }
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Green lamp brake, volts")
        .accessibilityValue(reading)
        .accessibilityAdjustableAction { move(tick + ($0 == .increment ? 1 : -1)) }
        .help("Choose a brake voltage with the pointer or arrow keys. Return tests a new setting.")
    }
}

struct GreenTest: View {
    @Binding var fit: CutoffFit
    let announce:(String)->Void
    let close:()->Void
    @State var tick: Int
    init(fit: Binding<CutoffFit>,announce:@escaping(String)->Void,close:@escaping()->Void) {
        _fit=fit
        self.announce=announce
        self.close=close
        _tick=State(initialValue:fit.wrappedValue.log.last?.tick ?? CutoffFit.ticks.lowerBound)
    }
    private var finished: Bool { fit.green != nil }
    var body: some View {
        VStack(alignment:.leading,spacing:15) {
            HStack {
                Text(finished ? "Two lines ruled out." : "Which line survives?")
                    .font(.system(size:26,weight:.bold,design:.rounded))
                Spacer()
                Label("Third lamp   ·   500 nm",systemImage:"lightbulb.fill").foregroundStyle(Color.sea)
                Button("Done",action:close).keyboardShortcut(.cancelAction).controlSize(.large)
            }
            HStack(alignment:.top,spacing:16) {
                VStack(alignment:.leading,spacing:12) {
                    VStack(alignment:.leading,spacing:7) {
                        HStack {
                            Text("Stopping voltage (V)").bold()
                            Spacer()
                            Text("Frequency →").foregroundStyle(Color.secondaryInk)
                        }.font(.callout)
                        CutoffPlot(fit:fit,tick:tick)
                    }.padding(12).panel(16)
                    VStack(alignment:.leading,spacing:5) {
                        HStack {
                            Text("Green brake").bold()
                            Spacer()
                            Text(DarkMeter.volts(tick)).bold().foregroundStyle(Color.sea)
                            Button { tick-=1 } label: { Image(systemName:"minus") }
                                .disabled(tick <= CutoffFit.ticks.lowerBound).accessibilityLabel("Decrease by 0.01 volts")
                            Button { tick+=1 } label: { Image(systemName:"plus") }
                                .disabled(tick >= CutoffFit.ticks.upperBound).accessibilityLabel("Increase by 0.01 volts")
                        }
                        GreenDial(fit:fit,tick:$tick)
                        HStack {
                            Text(fit.evidence)
                            Spacer()
                            Text("● Hit   ○ Miss").foregroundStyle(Color.secondaryInk)
                        }.font(.callout).foregroundStyle(Color.sea)
                    }.padding(13).panel(16)
                }
                VStack(alignment:.leading,spacing:11) {
                    Text("Same sodium plate").bold().foregroundStyle(Color.sea)
                    Text(fit.blue.label).font(.callout)
                    Text(fit.violet.label).font(.callout)
                    Divider()
                    ForEach(fit.lines,id:\.id) { line in
                        row(line)
                    }
                    if finished {
                        Text("Allowed h  ·  "+CutoffFit.unit).font(.callout).bold().foregroundStyle(Color.sea)
                        HStack {
                            VStack(alignment:.leading,spacing:5) { Text("Before"); Text("Now") }
                            Spacer()
                            VStack(alignment:.trailing,spacing:5) {
                                Text(fit.range(false))
                                Text(fit.range(true)).foregroundStyle(Color.sea)
                            }
                        }.font(.callout.monospacedDigit())
                    } else if let r=fit.log.last {
                        Label("Last test   "+r.title,systemImage:r.hit ? "bolt.fill" : "circle.dashed")
                            .fontWeight(.medium).foregroundStyle(Color.sea)
                    }
                    Text(fit.advice(tick)).fixedSize(horizontal:false,vertical:true)
                    Spacer(minLength:0)
                    if !finished {
                        Button {
                            if fit.test(tick),let r=fit.log.last {
                                announce(r.title+". "+fit.advice(tick))
                            }
                        } label: {
                            Text(fit.at(tick).map { "Measured · "+$0.result } ?? "Test "+DarkMeter.volts(tick))
                        }.buttonStyle(ChoiceStyle(primary:true)).disabled(fit.at(tick) != nil)
                            .keyboardShortcut(.defaultAction)
                    }
                }.frame(width:266).padding(15).panel(16)
            }
            HStack {
                Text("e · Vₛ = hf − φ").bold().foregroundStyle(Color.sea)
                Text(finished ? "Planck’s constant h ≈ 4.136 "+CutoffFit.unit+". Bounds round outward. The green lines fit all three readings." :
                     "The slope is Planck’s constant h divided by e. A hit means the brake is below the cutoff.")
                    .font(.callout).foregroundStyle(Color.secondaryInk)
            }
        }
        .monospacedDigit().padding(21).frame(width:820,height:525).deskBackdrop()
        .font(.system(size:15)).foregroundStyle(.white).tint(.sea).preferredColorScheme(.dark)
    }
    private func row(_ line: CutoffFit.Line) -> some View {
        let c:Color=line.id == "A" ? .amber : .white
        return VStack(alignment:.leading,spacing:4) {
            HStack {
                Text(line.id).bold().foregroundStyle(c)
                Rectangle().fill(.clear).frame(width:27,height:1).overlay {
                    Path { p in p.move(to:.zero);p.addLine(to:CGPoint(x:27,y:0)) }
                        .stroke(c,style:StrokeStyle(lineWidth:2,dash:line.id == "A" ? [] : [5,3]))
                }.accessibilityHidden(true)
                Text(String(format:"%.4f V",line.green)).monospacedDigit()
                Spacer()
                Text("Predicts "+line.prediction(tick)).font(.callout).fontWeight(.semibold)
            }
            if let r=fit.contradiction(line) {
                Label("Ruled out at "+r.title,systemImage:"xmark.circle").font(.callout).foregroundStyle(Color.amber)
            } else {
                Text("h ≈ "+CutoffFit.value(line.slope)+" "+CutoffFit.unit).font(.callout).foregroundStyle(Color.secondaryInk)
            }
        }.padding(9).background(Color.ink,in:RoundedRectangle(cornerRadius:10))
    }
}
