import SwiftUI

/// The learner's virtual tubes have no access to the hidden materials.
/// Position is a percentage of the gap in the original 0.80 V field.
/// Marking 0 means that the electron never moved away from the plate.
struct TurnSketch: Equatable {
    private let a, b: Int
    init?(_ a: Int, _ b: Int) {
        guard (0...100).contains(a), (0...100).contains(b) else { return nil }
        self.a = a
        self.b = b
    }
    subscript(_ channel: DarkMeter.Channel) -> Int { channel == .a ? a : b }

    static func distance(_ mark: Int) -> String {
        mark == 0 ? "At plate" : "\(mark)%"
    }
    static func signal(at mark: Int, brake: Int) -> Bool {
        // 0.80 * x / 100 eV > brake / 100 eV. Reaching the collector
        // with exactly zero kinetic energy still leaves this meter dark.
        4 * mark > 5 * brake
    }
    static func move(_ mark: Int?, by offset: Int) -> Int? {
        // A new track is unmarked. A decrease at its lower limit is not
        // a choice of zero. Only an explicit action can select the plate.
        if mark == nil && offset <= 0 { return nil }
        return min(100,max(0,(mark ?? 0) + offset.signum()))
    }
    static func location(_ point: CGFloat, width: CGFloat) -> Int {
        guard width.isFinite, width > 0, point.isFinite else { return 0 }
        return Int((100 * min(1,max(0,point/width))).rounded())
    }

    /// A tick on the ruler is an alternative hypothesis. Count how many
    /// marks would predict each meter response at a proposed voltage.
    struct Split: Equatable {
        let on, off: Int
        var separates: Bool { on > 0 && off > 0 }
        var cost: Int { off * off + on * on }

        init(_ marks: ClosedRange<Int>, at brake: Int) {
            let boundary = 5 * brake / 4
            off = min(marks.count, max(0, boundary - marks.lowerBound + 1))
            on = marks.count - off
        }
    }

    /// Two distinct drawings can be told apart when at least one tube
    /// would give a different reading. The number of pairs that give the
    /// same readings (including identical drawings) is the product of the
    /// two sums of squares. Every mark is counted once, not used as a prior
    /// on the physical metals. No simulated pulse enters the notebook.
    struct Plan: Equatable {
        let a, b: Split
        let measured, resolved, optimal: Bool
        let direction: Int
        let comparison: Int?
        var useful: Bool { a.separates || b.separates }

        init?(_ left: Evidence, _ right: Evidence, a first: Int?, b second: Int?,
              brake: Int, held: Int? = nil) {
            guard (0...80).contains(brake), (0...80).contains(held ?? 0),
                  (0...100).contains(first ?? 0), (0...100).contains(second ?? 0) else { return nil }
            func span(_ e: Evidence) -> ClosedRange<Int>? {
                let low = e.lower.map { Int($0)+1 } ?? 0
                let high = Int(e.upper)
                guard low <= high else { return nil }
                return low...high
            }
            guard let x = span(left), let y = span(right) else { return nil }
            let pinA = first.flatMap { x.contains($0) ? $0 : nil }
            let pinB = second.flatMap { y.contains($0) ? $0 : nil }
            a = Split(x, at: brake)
            b = Split(y, at: brake)
            measured = left.seen(at: brake) != nil
            let cost = a.cost * b.cost
            comparison = held.map { t in
                (Split(x,at:t).cost * Split(y,at:t).cost - cost).signum()
            }
            var best: (cost:Int, ignored:Int, distance:Int, tick:Int)?
            for t in 0...80 {
                let p = Split(x,at:t), q = Split(y,at:t)
                guard p.separates || q.separates else { continue }
                // On a tie, favor testing a still possible mark nearby.
                var ignored = 2, distance = 401
                if p.separates, let pinA { ignored -= 1; distance = abs(5*t - 4*pinA) }
                if q.separates, let pinB { ignored -= 1; distance = min(distance,abs(5*t - 4*pinB)) }
                let rank = (p.cost * q.cost, ignored, distance, t)
                if let best, best <= rank { continue }
                best = rank
            }
            resolved = best == nil
            optimal = best?.cost == cost
            if let best, best.cost != cost { direction = (best.tick-brake).signum() }
            else { direction = 0 }
        }
    }


    struct Evidence: Equatable {
        struct Test: Equatable {
            let number, brake: Int
            let signal: Bool
        }
        let tests: [Test]
        let lower: Double?
        let upper: Double

        init(_ pulses: [DarkMeter.Observation], _ channel: DarkMeter.Channel) {
            let rows: [Test] = pulses.enumerated().compactMap { index, pulse in
                // Changing brightness is a separate investigation.
                guard pulse.setting.lamp == .blue else { return nil }
                return Test(number: index+1, brake: pulse.setting.ticks, signal: pulse.hit(channel))
            }
            tests = rows
            // A hit supplies a strict lower bound. No hit is an inclusive
            // upper bound. Never turn an absent lower bound into a hit at 0.
            lower = rows.filter(\.signal).map(\.brake).max().map { Double($0) * 1.25 }
            upper = Double(rows.filter { !$0.signal }.map(\.brake).min() ?? 80) * 1.25
        }
        func seen(at brake: Int) -> Bool? {
            tests.first { $0.brake == brake }?.signal
        }
        func conflict(_ mark: Int) -> Int? {
            tests.first { $0.signal != TurnSketch.signal(at:mark,brake:$0.brake) }?.number
        }
        func verdict(_ mark: Int) -> String {
            if let n = conflict(mark) { return "Ruled out by pulse \(n)" }
            return "Fits so far"
        }
        // The detailed ruler uses only the two limiting measurements.
        // A change of scale never snaps the interval to the 1% drawing grid.
        var leftTest: Test? { tests.filter(\.signal).max { $0.brake < $1.brake } }
        var rightTest: Test? { tests.filter { !$0.signal }.min { $0.brake < $1.brake } }

        struct Ruler: Equatable {
            let start, span: Int
            var end: Int { start + span }
            var magnification: Int { 100 / span }
            init(lower: Double?, upper: Double) {
                let left = lower ?? 0
                let extent = upper - left
                span = extent <= 8 ? 10 : extent <= 18 ? 20 : 100
                let middle = Int(floor((left + upper) * 0.5))
                start = max(0,min(100-span,middle-span/2))
            }
            func fraction(_ value: Double) -> Double {
                (value - Double(start)) / Double(span)
            }
        }
        var ruler: Ruler { Ruler(lower:lower,upper:upper) }

        var range: String {
            if upper == 0 { return "At plate" }
            let format = FloatingPointFormatStyle<Double>.number.locale(Locale(identifier:"en_US_POSIX")).precision(.fractionLength(0...2))
            let start = lower.map { $0.formatted(format) + "% < x" } ?? "0% ≤ x"
            return start + " ≤ " + upper.formatted(format) + "%"
        }
    }
}

/// Plan a real measurement while the metal identities are still hidden.
private struct VoltagePlanner: View {
    let plan: TurnSketch.Plan
    let brake: Int
    @Binding var held: Int?
    @Binding var hint: Bool

    var spoken: String {
        let meters = "A: \(plan.a.off) off, \(plan.a.on) on. B: \(plan.b.off) off, \(plan.b.on) on."
        return "\(DarkMeter.volts(brake)). \(meters) \(result). \(comparison)"
    }

    private var result: String {
        if plan.resolved { return "No finer test on this dial" }
        if plan.measured { return "Already measured" }
        if plan.optimal { return "This separates the most pairs of drawings" }
        return plan.useful ? "Some drawings predict different readings" : "All drawings predict the same readings"
    }

    private var comparison: String {
        if plan.resolved {
            return max(plan.a.on+plan.a.off,plan.b.on+plan.b.off) > 1 ?
                "Some positions give the same signal at every voltage on this dial." :
                "One mark fits each tube. The true position may lie between marks."
        }
        if hint && plan.direction != 0 {
            return plan.direction > 0 ? "Raise the voltage and watch both groups." : "Lower the voltage and watch both groups."
        }
        guard let held, let delta = plan.comparison else { return "Only marks that fit every 1× blue reading are included." }
        if held == brake { return "Now move the voltage slider to compare tests." }
        if delta == 0 { return "Both tests separate the same number of pairs." }
        return delta > 0 ? "This test separates more pairs than the held one." : "The held test separates more pairs than this one."
    }

    private func bar(_ label: String, _ row: TurnSketch.Split) -> some View {
        VStack(spacing:5) {
            HStack {
                Text(label).fontWeight(.bold).frame(width:20,height:20).background(.white,in:Circle()).foregroundStyle(Color.ink)
                Text("Off · \(row.off) \(row.off == 1 ? "mark" : "marks")")
                Spacer()
                Text("On · \(row.on) \(row.on == 1 ? "mark" : "marks")").foregroundStyle(Color.sea)
            }.font(.system(size:13,weight:.semibold)).monospacedDigit()
            Canvas { c,size in
                let rect = CGRect(origin:.zero,size:size)
                let boundary = size.width * CGFloat(row.off) / CGFloat(row.on+row.off)
                c.clip(to:Path(roundedRect:rect,cornerRadius:size.height/2))
                c.fill(Path(rect),with:.color(Color(rgb:0x445e78)))
                for x in stride(from:CGFloat.zero,to:size.width+12,by:7) {
                    var stripe = Path()
                    stripe.move(to:CGPoint(x:x,y:0))
                    stripe.addLine(to:CGPoint(x:x-7,y:size.height))
                    c.stroke(stripe,with:.color(.white.opacity(0.24)),lineWidth:2)
                }
                c.fill(Path(CGRect(x:boundary,y:0,width:size.width-boundary,height:size.height)),
                       with:.linearGradient(.init(colors:[.sea,Color(rgb:0x4abca9)]),
                                            startPoint:.zero,endPoint:CGPoint(x:0,y:size.height)))
                // Use an outlined halfway notch, distinct from the off/on boundary.
                let middle = size.width * 0.5
                let notch=Path(CGRect(x:middle-1.5,y:0,width:3,height:size.height*0.6))
                c.fill(notch,with:.color(.ink))
                c.stroke(notch,with:.color(.white),lineWidth:0.9)
            }.frame(height:12).accessibilityHidden(true)
        }
        .accessibilityElement(children:.combine)
    }

    var body: some View {
        VStack(alignment:.leading,spacing:9) {
            bar("A",plan.a)
            bar("B",plan.b)
            Divider()
            Text(result).font(.headline).foregroundStyle(plan.optimal ? Color.sea : Color.amber)
            Text(comparison).font(.callout).foregroundStyle(Color.secondaryInk).fixedSize(horizontal:false,vertical:true)
            if !plan.resolved {
                HStack {
                    Button(held.map { "Release " + DarkMeter.volts($0) } ?? "Hold this voltage") {
                        held = held == nil ? brake : nil
                        hint = false
                    }
                    Spacer()
                    if plan.direction != 0 {
                        Button(hint ? "Hide hint" : "Hint") { hint.toggle() }
                    }
                }.buttonStyle(.bordered)
            }
        }
    }
}


/// Keep the proposed path separate from the experimental dials. Closing
/// the sheet abandons edits. After the next pulse the gold pin cannot move.
struct SketchSheet: View {
    @Binding var lab: DarkMeter
    @Environment(\.dismiss) private var dismiss
    @State private var a: Int?
    @State private var b: Int?
    @State private var brake: Int
    @State private var planning: Bool
    @State private var held: Int?
    @State private var hint = false
    private var needsMarks: Bool { edit && (a == nil || b == nil) }
    private var plan: TurnSketch.Plan? { TurnSketch.Plan(aRows,bRows,a:a,b:b,brake:brake,held:held) }
    private let aRows, bRows: TurnSketch.Evidence
    private var edit: Bool { lab.canSketch }
    private var prepare: Bool { lab.stage == .investigate || (lab.stage == .measure && lab.exploring) }

    init(lab: Binding<DarkMeter>, planning: Bool = false) {
        _planning = State(initialValue:planning)
        _lab = lab
        let trial = lab.wrappedValue
        _a = State(initialValue:trial.sketch?[.a])
        _b = State(initialValue:trial.sketch?[.b])
        _brake = State(initialValue:trial.dial.lamp == .blue && trial.dial.ticks < 80 ? trial.dial.ticks : 0)
        aRows = .init(trial.shots,.a)
        bRows = .init(trial.shots,.b)
    }

    private var spokenVoltage: String {
        if planning, let plan {
            return VoltagePlanner(plan:plan,brake:brake,held:$held,hint:$hint).spoken
        }
        func reading(_ value: Bool?) -> String {
            guard let value else { return "unmarked" }
            return value ? "on" : "off"
        }
        let left=reading(a.map { TurnSketch.signal(at:$0,brake:brake) })
        let right=reading(b.map { TurnSketch.signal(at:$0,brake:brake) })
        var speech = "\(DarkMeter.volts(brake)). Predicted A \(left), B \(right)."
        if let x=aRows.seen(at:brake), let y=bRows.seen(at:brake) {
            speech += " Measured A \(reading(x)), B \(reading(y))."
        } else { speech += " No reading yet." }
        return speech
    }

    private var summary: String {
        if planning {
            return "Move the voltage slider. The bars group possible marks by their predicted reading. The notch marks half. Can a test split them evenly?"
        }
        if edit {
            return "The first pulse left both meters dark. Drag each glow to the farthest point you think an electron reached. Choose At plate if it never moved."
        }
        if lab.sketch == nil {
            return "No prediction was saved. Drag each glow to test an idea. Select a mint range to inspect the 1× blue readings that set its limits."
        }
        return "The gold pins keep your first guess. Drag the glows to try another. Select a mint range to see which 1× blue readings set its limits."
    }

    var body: some View {
        VStack(alignment:.leading,spacing:10) {
            HStack {
                Label("BLUE LIGHT   /   460 NM   ·   1×",systemImage:"pencil.and.ruler")
                    .font(.caption.bold()).tracking(1.5).foregroundStyle(Color.sea)
                Spacer()
                Picker("View",selection:$planning) {
                    Text("Draw").tag(false)
                    Text("Compare").tag(true)
                }.pickerStyle(.segmented).labelsHidden().frame(width:165)
                Button("Close") { dismiss() }.keyboardShortcut(.cancelAction)
            }
            Text(planning ? "Which voltage separates the guesses?" : edit ? "Behind the sleeves" : "How far could it have gone?")
                .font(.system(size:25,weight:.bold,design:.rounded))
            Text(summary).font(.system(size:14)).fixedSize(horizontal:false,vertical:true)
            VStack(spacing:7) {
                if planning, let plan {
                    VoltagePlanner(plan:plan,brake:brake,held:$held,hint:$hint)
                } else {
                    HStack {
                        Text("First pulse   ·   0.80 V").fontWeight(.semibold)
                        Spacer()
                        if lab.sketch != nil && !edit {
                            Label("First prediction",systemImage:"arrowtriangle.down.fill").foregroundStyle(Color.amber)
                        }
                    }.font(.caption)
                    SketchTrack(channel:.a,mark:$a,initial:edit ? nil : lab.sketch?[.a],evidence:aRows,showRange:!edit)
                    Divider()
                    SketchTrack(channel:.b,mark:$b,initial:edit ? nil : lab.sketch?[.b],evidence:bRows,showRange:!edit)
                    HStack {
                        Text("Plate · 0%")
                        Spacer()
                        Text("Collector · 100%")
                    }.font(.caption).foregroundStyle(Color.secondaryInk)
                }
            }
            .padding(.horizontal,16).padding(.vertical,12)
            .background(LinearGradient(colors:[Color(rgb:0x16314a),Color(rgb:0x0a1b2e)],startPoint:.topLeading,endPoint:.bottomTrailing),
                        in:RoundedRectangle(cornerRadius:16))
            .overlay(RoundedRectangle(cornerRadius:16).stroke(.white.opacity(0.13)))
            HStack {
                Text("Test voltage").font(.headline)
                Slider(value:Binding(get:{ Double(brake) },set:{ brake = Int($0.rounded()) }),in:0...80,step:1)
                    .accessibilityLabel("Test voltage for blue light at the original brightness")
                    .accessibilityValue(spokenVoltage)
                Text(DarkMeter.volts(brake)).monospacedDigit().foregroundStyle(Color.sea)
            }
            HStack(spacing:22) {
                signals("Prediction",a.map { TurnSketch.signal(at:$0,brake:brake) },b.map { TurnSketch.signal(at:$0,brake:brake) })
                Divider().frame(height:19)
                if aRows.seen(at:brake) != nil {
                    signals("Measured",aRows.seen(at:brake),bRows.seen(at:brake))
                } else {
                    Text("No reading yet").foregroundStyle(Color.secondaryInk)
                }
            }
            Text(planning ? "Each drawing picks one 1% mark per tube. A test tells two drawings apart if either meter would disagree. Only a pulse adds a reading." : "At 0.80 V in a uniform field, crossing half the gap costs 0.40 eV. Stopping right at the collector still leaves the meter dark. Only a pulse adds a reading.")
                .font(.callout).foregroundStyle(Color.secondaryInk).fixedSize(horizontal:false,vertical:true)
            Group {
                Button {
                    if planning && needsMarks { planning = false; return }
                    if edit, let a, let b { lab.recordSketch(a,b) }
                    if prepare {
                        if lab.stage == .investigate {
                            lab.setLamp(.blue)
                            lab.setVoltage(brake)
                        } else { lab.prepareMeasurement(brake) }
                    }
                    dismiss()
                } label: {
                    Text(needsMarks ? (planning ? "Draw your prediction" : "Mark both tubes first") : edit ? "Keep prediction · Set blue to " + DarkMeter.volts(brake) :
                          prepare ? "Set blue to " + DarkMeter.volts(brake) : "Back to the experiment")
                }
                .buttonStyle(ChoiceStyle(primary:true))
                .disabled(!planning && needsMarks)
                .keyboardShortcut(edit ? .defaultAction : nil)
            }
        }.frame(width:510,alignment:.leading).padding(22)
            .background(Color.ink).preferredColorScheme(.dark).tint(.sea)
            .foregroundStyle(Color.white).font(.system(size:14))
    }

    private func signals(_ label: String,_ a: Bool?,_ b: Bool?) -> some View {
        let signal: (Bool?) -> String = { value in value.map { $0 ? "on" : "off" } ?? "–" }
        return HStack(spacing:10) {
            Text(label).fontWeight(.semibold)
            Text("A " + signal(a))
            Text("B " + signal(b))
        }.accessibilityElement(children:.combine)
    }
}

/// A separate view of the same ruler. The gold guess cannot mask the
/// short mint interval near halfway or a single point on the plate.
struct PositionDetail: View {
    let channel: DarkMeter.Channel
    let evidence: TurnSketch.Evidence
    let guess: Int?
    private var scale: TurnSketch.Evidence.Ruler { evidence.ruler }
    private var gold: Color { .amber }
    private var accent: Color { .sea }

    var body: some View {
        VStack(alignment:.leading,spacing:10) {
            HStack {
                Text("Tube " + channel.rawValue + "  ·  First pulse").font(.headline)
                Spacer()
                Text(scale.magnification == 1 ? "Full ruler" : "\(scale.magnification)× ruler")
                    .foregroundStyle(Color.secondaryInk)
            }
            Text(evidence.range).font(.system(size:21,weight:.semibold,design:.rounded))
                .monospacedDigit().foregroundStyle(accent)
            Canvas { c,size in
                let pad = 20.0, span = size.width - pad * 2, y = 24.0
                func x(_ p: Double) -> Double { pad + span * scale.fraction(p) }
                func bar(_ x:Double,_ y:Double,_ w:Double,_ h:Double,_ color:Color) {
                    c.fill(Path(CGRect(x:x,y:y,width:w,height:h)),with:.color(color))
                }
                bar(pad,y-1,span,2,Color.secondaryInk.opacity(0.52))
                for index in 0...10 {
                    let value = scale.start + index * scale.span/10
                    let major = index.isMultiple(of:5)
                    let px = x(Double(value))
                    bar(px-0.6,y+7,1.2,major ? 9:5,Color.secondaryInk)
                    if major {
                        c.draw(Text("\(value)%").font(.caption.monospacedDigit()).foregroundColor(.white),
                               at:CGPoint(x:px,y:y+26))
                    }
                }
                let right=x(evidence.upper), left=x(evidence.lower ?? 0)
                bar(left,y-3,right-left,6,accent)
                let first=Path(ellipseIn:CGRect(x:left-5,y:y-5,width:10,height:10))
                c.fill(first,with:.color(evidence.lower == nil ? accent : .ink))
                c.stroke(first,with:.color(accent),lineWidth:2)
                c.fill(Path(ellipseIn:CGRect(x:right-5,y:y-5,width:10,height:10)),with:.color(accent))
                if let guess, (scale.start...scale.end).contains(guess) {
                    let tip=x(Double(guess))
                    var marker=Path()
                    marker.addLines([CGPoint(x:tip-6,y:3),CGPoint(x:tip+6,y:3),CGPoint(x:tip,y:14)])
                    marker.closeSubpath()
                    c.fill(marker,with:.color(gold))
                }
            }.frame(height:62).accessibilityHidden(true)
            if let guess {
                HStack {
                    Text("Guess  " + TurnSketch.distance(guess)).foregroundStyle(gold)
                    Spacer()
                    Text(evidence.verdict(guess)).fontWeight(.semibold)
                }.monospacedDigit()
            }
            Divider()
            Text("Which readings set the limits?").font(.headline)
            if let row=evidence.leftTest {
                source(row, "Signal", "Above")
            }
            if let row=evidence.rightTest {
                source(row, "Zero", "Up to")
            }
            Text(evidence.upper == 0
                 ? "At 0 V even a small positive launch energy would give a signal. The zero leaves only the plate."
                 : evidence.lower == nil
                 ? "The readings still allow the plate. A filled dot includes the endpoint."
                 : "A signal excludes the open endpoint. A zero includes the filled endpoint.")
                .font(.callout).foregroundStyle(Color.secondaryInk)
                .fixedSize(horizontal:false,vertical:true)
        }.font(.system(size:14))
            .frame(width:320,alignment:.leading).padding(18)
            .foregroundStyle(Color.white).background(Color.ink).preferredColorScheme(.dark)
    }
    private func source(_ row:TurnSketch.Evidence.Test,_ reading:String,_ rule:String) -> some View {
        let boundary = Double(row.brake)*1.25
        let position = boundary.formatted(.number.locale(Locale(identifier:"en_US_POSIX")).precision(.fractionLength(0...2)))
        return HStack(spacing:8) {
            Text("#\(row.number)").foregroundStyle(Color.secondaryInk)
            Text(DarkMeter.volts(row.brake))
            Text(reading).foregroundStyle(row.signal ? accent : Color.white)
            Spacer()
            Text(rule + " " + position + "%").fontWeight(.semibold)
        }.monospacedDigit().accessibilityElement(children:.combine)
    }
}

private struct SketchTrack: View {
    @State private var inspecting = false
    let channel: DarkMeter.Channel
    @Binding var mark: Int?
    let initial: Int?
    let evidence: TurnSketch.Evidence
    let showRange: Bool
    private var value: String { mark.map(TurnSketch.distance) ?? "Unmarked" }
    private var tint: Color { mark == nil ? .secondaryInk : .amber }

    var body: some View {
        VStack(spacing:3) {
            HStack {
                Text(channel.rawValue).foregroundStyle(Color.ink).font(.headline.bold())
                    .frame(width:21,height:21).background(.white,in:Circle())
                Text(mark == nil ? value : "Guess " + value)
                    .foregroundStyle(tint).font(.headline.monospacedDigit()).fixedSize()
                if showRange {
                    Divider().frame(height:14)
                    Button { inspecting = true } label: {
                        HStack(spacing:4) {
                            Image(systemName:"plus.magnifyingglass")
                            Text(evidence.range).font(.callout.monospacedDigit())
                        }.foregroundStyle(Color.sea)
                    }.buttonStyle(.plain)
                        .accessibilityLabel("Inspect possible positions for tube " + channel.rawValue)
                        .accessibilityValue(evidence.range)
                        .help("Show the ruler and the pulses that set its limits")
                        .popover(isPresented:$inspecting) {
                            PositionDetail(channel:channel,evidence:evidence,guess:mark)
                        }
                }
                Spacer()
                Button("At plate") { mark = 0 }
                    .accessibilityLabel("Keep " + channel.rawValue + " at the plate")
                Button { step(-1) } label:{ Image(systemName:"minus").frame(width:18,height:16) }
                    .accessibilityLabel("Move " + channel.rawValue + " one percent left")
                    .disabled(mark == nil || mark == 0)
                Button { step(1) } label:{ Image(systemName:"plus").frame(width:18,height:16) }
                    .accessibilityLabel("Move " + channel.rawValue + " one percent right")
                    .disabled(mark == 100)
            }
            GeometryReader { geometry in
                let span = max(1,geometry.size.width - 34)
                Canvas { c,size in
                    let mid = 20.0, start = 17.0, end = start + span
                    func x(_ percent: Double) -> CGFloat { start + percent * span / 100 }
                    func stripe(_ left:CGFloat,_ top:CGFloat,_ width:CGFloat,_ height:CGFloat,_ color:Color) {
                        c.fill(Path(CGRect(x:left,y:top,width:width,height:height)),with:.color(color))
                    }
                    let body = CGRect(x:start,y:mid-16,width:span,height:32)
                    c.fill(Path(body),with:.linearGradient(.init(colors:[
                        Color(rgb:0x728dac),Color(rgb:0x1e3a51),Color(rgb:0x0b2031),
                        Color(rgb:0x142f45),Color(rgb:0x426486)]),
                        startPoint:CGPoint(x:start,y:mid-16),endPoint:CGPoint(x:start,y:mid+16)))
                    for index in 1..<20 {
                        stripe(x(Double(5*index)),mid-16,1,index.isMultiple(of:5) ? 6:3,.white.opacity(0.55))
                    }
                    for side in 0...1 {
                        let plate = CGRect(x:side == 0 ? start-10:end,y:mid-19,width:10,height:38)
                        let metal: Color = side == 0 ? .amber : .secondaryInk
                        c.fill(Path(roundedRect:plate,cornerRadius:3),
                               with:.linearGradient(.init(colors:[metal.opacity(0.3),.white,metal,metal.opacity(0.45),metal]),
                                    startPoint:CGPoint(x:start,y:mid-19),endPoint:CGPoint(x:start,y:mid+19)))
                    }
                    if showRange {
                        // This scale is below the glow, not under it. A
                        // singleton at 0 is a point, never an invented range.
                        let y=42.0, left=x(evidence.lower ?? 0), right=x(evidence.upper)
                        stripe(start,y-0.75,span,1.5,Color.secondaryInk.opacity(0.35))
                        if right > left { stripe(left,y-1.75,right-left,3.5,.sea) }
                        let dot=Path(ellipseIn:CGRect(x:left-2.7,y:y-2.7,width:5.4,height:5.4))
                        c.fill(dot,with:.color(evidence.lower == nil ? .sea : .ink))
                        c.stroke(dot,with:.color(.sea),lineWidth:1.25)
                        c.fill(Path(ellipseIn:CGRect(x:right-2.45,y:y-2.45,width:4.9,height:4.9)),with:.color(.sea))
                    }
                    if let initial {
                        let pin = x(Double(initial))
                        var arrow = Path()
                        arrow.addLines([CGPoint(x:pin-5,y:0),CGPoint(x:pin+5,y:0),CGPoint(x:pin,y:7)])
                        arrow.closeSubpath()
                        c.fill(arrow,with:.color(.amber))
                        for j in 0..<6 { stripe(pin-0.75,8+Double(j)*5,1.5,2,.amber) }
                    }
                    let pos = x(Double(mark ?? 0))
                    stripe(start,mid-1,pos-start,2,tint)
                    let center = CGPoint(x:pos,y:mid)
                    c.fill(Path(ellipseIn:CGRect(x:pos-16,y:mid-16,width:32,height:32)),
                           with:.radialGradient(.init(colors:[tint,tint.opacity(0.5),.clear]),center:center,startRadius:0,endRadius:16))
                    c.fill(Path(ellipseIn:CGRect(x:pos-6,y:mid-6,width:12,height:12)),with:.color(tint))
                    c.stroke(Path(ellipseIn:CGRect(x:pos-9,y:mid-9,width:18,height:18)),with:.color(tint),lineWidth:1.5)
                    stripe(pos-3.5,mid-1,7,2,.ink)
                }
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance:0).onChanged { event in
                    mark = TurnSketch.location(event.location.x-17,width:span)
                })
            }
            .frame(height:showRange ? 48:42)
            .focusable()
            .onKeyPress(.leftArrow) { step(-1);return .handled }
            .onKeyPress(.rightArrow) { step(1);return .handled }
            .onKeyPress(.space) { mark=0;return .handled }
            .accessibilityElement(children:.ignore)
            .accessibilityLabel("Farthest position in tube " + channel.rawValue)
            .accessibilityValue(value)
            .accessibilityHint("Use the arrow keys to move one percent. Space selects the plate.")
            .accessibilityAdjustableAction { step($0 == .increment ? 1 : -1) }
            if showRange {
                HStack {
                    if let initial { Text("First · " + TurnSketch.distance(initial)).foregroundStyle(Color.amber) }
                    Spacer()
                    if let mark {
                        Text(evidence.verdict(mark)).foregroundStyle(evidence.conflict(mark) == nil ? Color.sea : Color.amber)
                    } else { Text("Try a position").foregroundStyle(Color.secondaryInk) }
                }.font(.caption.weight(.medium))
            }
        }
    }
    private func step(_ offset:Int) {
        mark = TurnSketch.move(mark,by:offset)
    }
}
