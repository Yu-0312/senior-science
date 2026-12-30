import SwiftUI

/// A transfer task. Unmeasured dial positions remain blank, even while scrubbing.
struct ReceiverView: View {
    @Binding var lab: DarkMeter
    let report: () -> Void
    let announce: (String) -> Void
    @State private var reviewing=false
    @State private var testingGreen=false
    @State private var writing=false
    @FocusState private var dialFocused:Bool
    private var r: Beacon { lab.receiver }
    private var final: Bool { r.step == .finished }
    private var balancing: Bool { r.drift != nil }
    private var placing: Bool { r.forecasting }
    private var violet: Color { Beacon.Pulse.Source.violet.ink }
    private var title: String {
        switch r.step {
        case .separate: "Find the beacon."
        case .ceiling: placing ? "Predict the cutoff." : "Where does it fade?"
        case .balance: "Steady the signal."
        case .finished: "Signal recovered."
        }
    }
    private func move(_ ticks: Int) {
        lab.receiver.move(ticks)
    }
    private func switchTool(_ forecast:Bool) {
        lab.receiver.showForecast(forecast)
        announce(forecast ? "Predict violet. Move the dashed bracket below the traces." :
            "Measure voltage. Set a voltage, then scan to test it.")
    }
    private func record() {
        if balancing {
            if lab.receiver.test(),let result=lab.receiver.stress { announce(result.feedback) }
        } else if lab.receiver.scan(),let scan=lab.receiver.scans.last {
            announce(scan.summary + ". " + title)
        }
    }
    var body: some View {
        HStack(spacing:18) {
            VStack(spacing:12) {
                ReceiverScope(receiver:$lab.receiver,announce:announce,scan:record)
                if placing {
                    forecastControl
                } else {
                    control
                }
            }
            VStack(alignment:.leading,spacing:12) {
                HStack {
                    Text(final ? "05    REVIEW" : "05    RECEIVER").tracking(1.2)
                    Spacer()
                    if lab.reportAvailable && !final { ReportAccess(open:report) }
                    if r.scans.isEmpty {
                        Text("0 SCANS")
                    } else {
                        Button { reviewing=true } label: {
                            Label("Scan map · \(r.scans.count)",systemImage:"square.grid.3x3.fill")
                                .padding(.horizontal,9).padding(.vertical,5)
                                .background(Color.sea.opacity(0.10),in:Capsule()).contentShape(Capsule())
                        }.buttonStyle(.plain).keyboardShortcut("g",modifiers:[])
                            .help("Compare recorded voltages and replay a scan (G)")
                    }
                }.font(.system(size:12,weight:.bold)).foregroundStyle(Color.sea)
                Text(title).font(.system(size:24,weight:.bold,design:.rounded))
                    .fixedSize(horizontal:false,vertical:true)
                ScrollView {
                    VStack(alignment:.leading,spacing:12) {
                        lesson
                    }.frame(maxWidth:.infinity,alignment:.leading).padding(3)
                }.id(placing ? "estimate" : String(describing:r.step))
                if final {
                    Button { writing=true } label: {
                        Label("Send a light picture",systemImage:"square.grid.3x3.fill")
                    }.buttonStyle(.borderless).foregroundStyle(Color.sea)
                        .keyboardShortcut("d",modifiers:[])
                        .help("Draw with violet pulses and test the receiver (D)")
                    Button { testingGreen=true } label: {
                        Label(lab.thirdLamp == nil ? "Try a third color" : "Review third color",systemImage:"chart.xyaxis.line")
                    }.buttonStyle(.borderless).foregroundStyle(Color.sea)
                        .keyboardShortcut("h",modifiers:[])
                        .help("Test two possible slopes with a green lamp (H)")
                }
                action
                Button("Back to the tubes") { lab.tuning=false }
                    .buttonStyle(.borderless).controlSize(.large)
            }.frame(width:302).padding(20).panel(20)
        }.sheet(isPresented:$writing) {
            if let data=LightMessage.Calibration(r) {
                MessageView(draft:$lab.message,data:data,pinned:lab.messageNote,pin:{
                    if lab.pinMessage() { announce("Light picture pinned to your report.") }
                },close:{ writing=false })
            }
        }.sheet(isPresented:$testingGreen) {
            if let initial=CutoffFit(r) {
                GreenTest(fit:Binding(get:{ lab.thirdLamp ?? initial },set:{ lab.thirdLamp=$0 }),
                          announce:announce,close:{ testingGreen=false })
            }
        }.sheet(isPresented:$reviewing) {
            ScanMap(receiver:r) { voltage in
                if let voltage, !balancing {
                    move(voltage)
                    if let reading=r.current { announce(reading.summary) }
                }
                reviewing=false
            }
        }
    }

    @ViewBuilder private var lesson: some View {
        switch r.step {
        case .separate:
            Text("Eight flashes hit sodium. Two are violet and six are blue. One dot is one photon of either color. Five dots always mean blue.")
            Text("You predicted a " + (lab.prediction == true ? "higher" : "matching") + " stopping voltage for brighter blue.")
                .foregroundStyle(Color.secondaryInk)
            Text("Scan both ends of the blue bracket. Can one click stop both blue levels and keep violet?")
                .foregroundStyle(Color.sea)
            HStack {
                ForEach([lab.low,lab.high],id:\.self) { t in
                    Button { move(t) } label: {
                        Label(DarkMeter.volts(t),systemImage:r.scans.contains(where:{$0.ticks==t}) ? "checkmark.circle" : "scope")
                    }.controlSize(.large).help("Set the voltage, then scan")
                }
            }
        case .ceiling:
            if let evidence=r.blueFinding {
                Text(evidence.replacingOccurrences(of:" V",with:"\u{00a0}V"))
            }
            if r.blueProven {
                Text((lab.prediction == true ? "You expected a higher cutoff. " : "Your prediction fits. ") +
                     "Different counts, same 0.01 V bracket.").font(.callout.weight(.semibold)).foregroundStyle(Color.sea)
            }
            if let estimate=r.estimate {
                Text("Your prediction   \(DarkMeter.volts(estimate)) – \(DarkMeter.volts(estimate+1))")
                    .font(.callout.bold().monospacedDigit()).foregroundStyle(Beacon.Pulse.Source.violet.ink)
                if let projected=r.projectedLower {
                    Text("Same sodium, same escape cost. \(r.energyLabel) moves the blue limits by about \(projected-lab.low) ticks. Check where violet vanishes.")
                }
            } else if placing {
                Text("An electron needs the same energy to leave sodium. How much more braking can it overcome under \(r.wavelength) nm light?")
                Label("\(r.energyLabel) per photon",systemImage:"diamond.fill").font(.headline).foregroundStyle(violet)
                Text("Each tick costs 0.01 eV. Drag the violet bracket below the traces to shift the blue interval.")
                if let lower=r.draftLower,let conflict=r.conflict(at:lower) {
                    Label(conflict,systemImage:"arrow.left.and.right").font(.callout).foregroundStyle(Color.amber)
                } else if let tick=r.draftShift {
                    Text("\(tick) ticks  ·  "+String(format:"%.2f eV",Double(tick)/100)+" more braking")
                        .font(.headline.monospacedDigit()).foregroundStyle(violet)
                }
                Button("Measure without a prediction") { switchTool(false) }
                    .buttonStyle(.borderless).foregroundStyle(Color.sea)
                    .keyboardShortcut("v",modifiers:[]).help("Return to the voltage dial (V). Your draft will be kept.")
            }
            if !placing {
                if let lower=r.lastClear,let upper=r.firstDark {
                    VoltageWindow(scale:BrakeScale(low:lower,high:upper),value:r.ticks,move:move)
                } else if let last=r.lastClear {
                    Text("Violet still reaches the meter at "+DarkMeter.volts(last)+". Can you stop it?").foregroundStyle(Color.sea)
                }
                if r.canForecast {
                    if r.current != nil {
                        Text(r.midpoint == nil
                             ? "Try the highest brake to find a voltage with no signal."
                             : "Test the middle of the gap. A hit moves the lower limit up. A miss moves the upper limit down.")
                            .font(.callout).foregroundStyle(Color.secondaryInk)
                    }
                    Button(r.draftShift == nil ? "Estimate violet cutoff" : "Resume prediction") { switchTool(true) }
                        .foregroundStyle(violet).keyboardShortcut("v",modifiers:[])
                        .help("Switch to the prediction ruler (V). The dial will stay where it is.")
                }
            }
        case .balance:
            if let last=r.scans.last {
                Text("Last scan · \(last.voltage) · \(last.signal.rawValue)").font(.callout.monospacedDigit())
            }
            if let interval=r.violetInterval {
                Text("Violet · "+interval).font(.headline.monospacedDigit()).foregroundStyle(Beacon.Pulse.Source.violet.ink)
            }
            if let comparison=r.forecastResult { Text(comparison).font(.callout) }
            Text("Keep pulses "+r.channelList+" and block all blue even if the power supply drifts.")
            if let d=r.drift {
                Text("Supply drift   ± "+DarkMeter.volts(d)).bold().foregroundStyle(Color.sea)
            }
            if let stress=r.stress { Text(stress.feedback).foregroundStyle(Color.orange) }
            else { Text("Slide the white band. Can you fit both ends inside the green range you measured?").foregroundStyle(Color.secondaryInk) }
        case .finished:
            Text("Pulses "+r.channelList+" survived at both supply limits.")
            BlueEvidence(rows:r.blueEvidence)
            Text((lab.prediction == true ? "You predicted a higher cutoff." : "Your prediction fits.") + " Both blue levels went dark within the same 0.01 V.").foregroundStyle(Color.sea)
            Text("Five blue photons released five electrons. Each still had the same energy to cross the gap.").foregroundStyle(Color.secondaryInk)
        }
    }

    @ViewBuilder private var action: some View {
        if final {
            Button(action:report) {
                Label("View my report",systemImage:"doc.text")
            }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
        } else if placing {
            if let lower=r.draftLower, let tick=r.trial(for:lower) {
                Button {
                    if lab.receiver.predictViolet(lower) {
                        announce("Prediction saved. Scan at "+DarkMeter.volts(r.ticks)+" to test it.")
                    }
                } label: {
                    Label("Save & set "+DarkMeter.volts(tick),systemImage:"diamond")
                }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
            } else {
                Label(r.draftShift == nil ? "Place your prediction" : "Revise your prediction",systemImage:"diamond")
                    .frame(maxWidth:.infinity,minHeight:44)
                    .foregroundStyle(r.draftShift == nil ? Color.secondaryInk : Color.amber)
            }
        } else if let tick=r.nextSetting(blueLow:lab.low,blueHigh:lab.high) {
            Button {
                move(tick)
                announce("Set to "+DarkMeter.volts(tick)+". Scan to measure.")
            } label: {
                Label((r.estimate == nil && r.midpoint == tick ? "Midpoint  " : "Set ")+DarkMeter.volts(tick),
                      systemImage:"dial.medium")
            }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
        } else {
            Button(action:record) {
                Label(balancing ? "Test both extremes" : "Scan at "+DarkMeter.volts(r.ticks),
                      systemImage:balancing ? "arrow.left.and.right" : "waveform.path")
            }.buttonStyle(ChoiceStyle(primary:true))
                .disabled(balancing ? r.stress != nil : r.current != nil)
                .keyboardShortcut(.defaultAction)
        }
    }

    private var forecastControl: some View {
        VStack(spacing:8) {
            HStack {
                Label("Predict only",systemImage:"diamond").bold().foregroundStyle(violet)
                Spacer()
                Text("Dial held at "+DarkMeter.volts(r.ticks))
                    .font(.callout.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                Button { lab.receiver.draft(nil) } label: { Image(systemName:"arrow.counterclockwise") }
                    .disabled(r.draftShift == nil).accessibilityLabel("Clear prediction")
                    .help("Clear the draft. Recorded scans stay in the log.")
            }
            VioletRuler(blue:lab.low,offset:Binding(get:{ r.draftShift },set:{ lab.receiver.draft($0) }))
        }.padding(14).panel(18)
            .overlay(RoundedRectangle(cornerRadius:18).stroke(violet.opacity(0.42)))
    }

    private var control: some View {
        let d=r.drift ?? 0
        return VStack(spacing:9) {
            HStack {
                Text(balancing ? "Supply setting" : "Opposing voltage").bold()
                Spacer()
                Text(DarkMeter.volts(r.ticks)).monospacedDigit().foregroundStyle(Color.sea).bold()
                if !final {
                    Button { move(r.ticks-1) } label: { Image(systemName:"minus") }
                        .disabled(r.ticks<=d).accessibilityLabel("Decrease by 0.01 volts")
                    Button { move(r.ticks+1) } label: { Image(systemName:"plus") }
                        .disabled(r.ticks>=80-d).accessibilityLabel("Increase by 0.01 volts")
                }
            }
            if let supply=r.supply,!final {
                SupplyTrack(setting:supply,move:move)
            } else {
                EvidenceStrip(receiver:r,estimate:r.step == .ceiling ? r.estimate : nil)
                if !final {
                    Slider(value:Binding(get:{Double(r.ticks)},set:{move(Int($0.rounded()))}),in:0...80,step:1)
                        .focused($dialFocused)
                        .onAppear { dialFocused=true }
                        .accessibilityLabel("Voltage in hundredths of a volt").accessibilityValue(DarkMeter.volts(r.ticks))
                }
            }
            HStack {
                if let span=r.span {
                    Text("Violet only   "+DarkMeter.volts(span.lowerBound)+" – "+DarkMeter.volts(span.upperBound))
                    Spacer()
                    Text("± "+DarkMeter.volts(d)).foregroundStyle(Color.sea)
                } else {
                    Button("0 V") { move(0) }
                    Spacer()
                    if let midpoint=r.midpoint {
                        Button("Set midpoint") { move(midpoint) }.keyboardShortcut("m",modifiers:[])
                    } else {
                        Text("Marks show recorded scans").foregroundStyle(Color.secondaryInk)
                    }
                    Spacer()
                    Button("0.80 V") { move(80) }
                }
            }.font(.callout.monospacedDigit()).buttonStyle(.borderless).controlSize(.large)
        }.padding(16).panel(18)
    }
}

/// The same evidence is readable in the closing scene and the exported
/// report. Every cell is taken from a scan the learner actually made.
struct BlueEvidence: View {
    let rows: [Beacon.RateRow]
    var large=false
    private func cell(_ text:String,_ color:Color) -> some View {
        Text(text).foregroundStyle(color).frame(maxWidth:.infinity)
    }
    var body: some View {
        VStack(alignment:.leading,spacing:5) {
            if !large { Text("Electrons per pulse").fontWeight(.semibold) }
            Grid(horizontalSpacing:6,verticalSpacing:4) {
                GridRow {
                    Text(large ? "e⁻ per pulse" : "Brake").foregroundStyle(Color.secondaryInk)
                    cell("Blue 1×",.cyan)
                    cell("Blue 5×",.cyan)
                    cell("Violet",Beacon.Pulse.Source.violet.ink)
                }
                ForEach(rows) { row in
                    GridRow {
                        Text(row.voltage)
                        cell(String(row.faint),.white)
                        cell(String(row.bright),.white)
                        cell(String(row.violet),.white)
                    }
                }
            }.monospacedDigit().fontWeight(.medium)
        }.font(.system(size:large ? 15 : 13)).lineLimit(1)
            .padding(9).background(Color.ink,in:RoundedRectangle(cornerRadius:12))
            .accessibilityElement(children:.ignore)
            .accessibilityLabel(rows.map(\.summary).joined(separator:". "))
    }
}

/// Moving the dashed handle never changes the voltage or creates a scan.
private struct VioletRuler: View {
    let blue: Int
    @Binding var offset: Int?
    @FocusState private var focused: Bool
    private let violet=Beacon.Pulse.Source.violet.ink
    private var value: Int { offset ?? 0 }
    private var interval: String {
        DarkMeter.volts(blue+value)+" – "+DarkMeter.volts(blue+value+1)
    }
    private func set(_ tick:Int) { offset=min(79-blue,max(0,tick)) }

    var body: some View {
        VStack(spacing:7) {
            HStack {
                Label(offset == nil ? "Drag to shift" : "+\(value) ticks",systemImage:"arrow.left.and.right")
                Spacer()
                Text(interval)
            }.font(.callout.monospacedDigit().bold()).foregroundStyle(offset == nil ? .cyan : violet)
            GeometryReader { size in
                let step = (size.size.width - 24) / CGFloat(80-blue)
                Canvas { ctx,extent in
                    let y=16.0
                    let px=12+step*CGFloat(value)
                    let length=extent.width-24
                    ctx.fill(Path(CGRect(x:12,y:y-1,width:length,height:2)),with:.color(.white.opacity(0.25)))
                    ctx.fill(Path(CGRect(x:12,y:y-1,width:px-12,height:2)),with:.color(violet))
                    for tick in 0...80-blue {
                        let h:CGFloat = tick%5 == 0 ? 14 : 6
                        let x = 12+step*CGFloat(tick)
                        ctx.fill(Path(CGRect(x:x-0.5,y:y-h/2,width:1,height:h)),with:.color(.white.opacity(0.68)))
                        if tick%10 == 0 {
                            ctx.draw(Text(tick == 0 ? "0" : "+\(tick)").font(.system(size:11,design:.rounded).bold())
                                .foregroundColor(.secondaryInk),at:CGPoint(x:x,y:40))
                        }
                    }
                    ctx.fill(Path(roundedRect:CGRect(x:12,y:y-11,width:step,height:22),cornerRadius:2),with:.color(.cyan))
                    let mark=Path(roundedRect:CGRect(x:px-5,y:y-15,width:step+10,height:30),cornerRadius:5)
                    ctx.fill(mark,with:.color(violet.opacity(0.19)))
                    ctx.stroke(mark,with:.color(violet),style:StrokeStyle(lineWidth:2,dash:[4,2]))
                }
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance:0).onChanged { drag in
                    focused=true
                    set(Int(((drag.location.x-12)/step - 0.5).rounded()))
                })
            }.frame(height:48)
            HStack {
                Text("Blue · \(DarkMeter.volts(blue)) – \(DarkMeter.volts(blue+1))").foregroundStyle(.cyan)
                Spacer()
                Text("1 tick = 0.01 V")
            }.font(.caption.monospacedDigit()).foregroundStyle(Color.secondaryInk)
        }.padding(8).background(Color.ink,in:RoundedRectangle(cornerRadius:12))
            .overlay { RoundedRectangle(cornerRadius:12).stroke(violet.opacity(focused ? 1 : 0.35)) }
            .focusable().focused($focused).focusEffectDisabled()
            .onAppear { focused=true }
            .onMoveCommand { key in
                if key == .left || key == .right { set(value+(key == .left ? -1 : 1)) }
            }
            .accessibilityElement(children:.ignore)
            .accessibilityLabel("My predicted violet interval")
            .accessibilityValue(offset == nil ? "Start at the blue interval, "+interval : "\(value) ticks above blue, "+interval)
            .accessibilityHint("Adjust by one hundredth of a volt. Confirm the estimate before scanning.")
            .accessibilityAdjustableAction { direction in set(value+(direction == .increment ? 1 : -1)) }
            .help("Drag the dashed marker or press the left and right arrows to shift the interval")
    }
}

private struct EvidenceStrip: View {
    let receiver: Beacon
    let estimate: Int?
    var body: some View {
        Canvas { context,size in
            let x: (Int)->CGFloat = { 5+(size.width-10)*CGFloat($0)/80 }
            let y=size.height/2
            context.fill(Path(CGRect(x:5,y:y-1,width:size.width-10,height:2)),with:.color(.white.opacity(0.26)))
            if let span=receiver.span {
                context.fill(Path(CGRect(x:x(span.lowerBound),y:y-5,width:x(span.upperBound)-x(span.lowerBound),height:10)),with:.color(.sea.opacity(0.55)))
            }
            if let estimate {
                let rect=CGRect(x:x(estimate)-3,y:2,width:x(estimate+1)-x(estimate)+6,height:size.height-4)
                context.stroke(Path(roundedRect:rect,cornerRadius:3),with:.color(Beacon.Pulse.Source.violet.ink),
                               style:StrokeStyle(lineWidth:1.5,dash:[3,2]))
            }
            if let d=receiver.drift {
                let start=x(receiver.ticks-d),end=x(receiver.ticks+d)
                context.stroke(Path(roundedRect:CGRect(x:start,y:y-10,width:end-start,height:20),cornerRadius:4),with:.color(.white),lineWidth:1.3)
            }
            for scan in receiver.scans {
                let rect=CGRect(x:x(scan.ticks)-2,y:y-6,width:4,height:12)
                context.fill(Path(roundedRect:rect,cornerRadius:2),with:.color(scan.signal.tint))
            }
            let px=x(receiver.ticks)
            context.fill(Path(CGRect(x:px-1.5,y:0,width:3,height:size.height)),with:.color(.white))
        }.frame(height:26).accessibilityHidden(true)
    }
}

/// Move the two extremes as a single fixed-width instrument. The measured
/// span stays put. No new signals are inferred until both limits are tested.
private struct SupplyTrack: View {
    let setting:Beacon.SupplyWindow
    let move:(Int)->Void
    @State private var grip:Beacon.SupplyWindow?
    @FocusState private var active:Bool

    var body: some View {
        GeometryReader { box in
            let inset:CGFloat=13
            let width=max(1,box.size.width-2*inset)
            let x:(Int)->CGFloat={ inset+width*CGFloat($0)/80 }
            let tick:(CGFloat)->Double={ Double(($0-inset)/width)*80 }
            let left=x(setting.low),right=x(setting.high)
            let lo=x(setting.span.lowerBound),hi=x(setting.span.upperBound)
            ZStack(alignment:.topLeading) {
                Canvas { c,size in
                    // Inner ticks cost 0.01 V. Longer ticks mark every 0.10 V.
                    let center=x(setting.center)
                    let measured=CGRect(x:lo,y:49,width:hi-lo,height:12)
                    c.fill(Path(roundedRect:measured,cornerRadius:3),with:.color(.sea.opacity(0.53)))
                    for i in 0...80 {
                        let major=i%10==0
                        let tick=CGRect(x:x(i)-0.5,y:53,width:1,height:major ? 10 : 5)
                        c.fill(Path(tick),with:.color(.white.opacity(major ? 0.75 : 0.42)))
                    }
                    for edge in [lo,hi] {
                        c.fill(Path(CGRect(x:edge-1,y:45,width:2,height:18)),with:.color(.sea))
                    }
                    let band=Path(roundedRect:CGRect(x:left,y:27,width:right-left,height:15),cornerRadius:4)
                    c.fill(band,with:.color(.white.opacity(0.18)))
                    c.stroke(band,with:.color(.white),lineWidth:1.5)
                    for edge in [left,right] {
                        var wire=Path()
                        wire.move(to:CGPoint(x:edge,y:22))
                        wire.addLine(to:CGPoint(x:edge,y:60))
                        c.stroke(wire,with:.color(.white.opacity(0.84)),style:StrokeStyle(lineWidth:1.25,dash:[3,2]))
                        c.fill(Path(ellipseIn:CGRect(x:edge-3,y:31,width:6,height:6)),with:.color(.white))
                    }
                    c.fill(Path(roundedRect:CGRect(x:center-10,y:23,width:20,height:23),cornerRadius:6),
                           with:.color(.white))
                    for off in [-3,0,3] {
                        c.fill(Path(CGRect(x:center+CGFloat(off)-0.6,y:29,width:1.2,height:11)),with:.color(.ink))
                    }
                }
                ForEach([setting.low,setting.high],id:\.self) { n in
                    Text(DarkMeter.volts(n))
                        .font(.system(size:13,weight:.semibold,design:.monospaced))
                        .fixedSize().position(x:min(box.size.width-32,max(32,x(n))),y:13)
                        .allowsHitTesting(false)
                }
            }
            .background(Color.ink,in:RoundedRectangle(cornerRadius:10))
            .overlay { RoundedRectangle(cornerRadius:10).stroke(.white.opacity(active ? 0.7 : 0.1)) }
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance:0)
                .onChanged { event in
                    active=true
                    if grip == nil { grip=setting }
                    let v=(grip ?? setting).shifted(start:tick(event.startLocation.x),now:tick(event.location.x))
                    if v != setting.center { move(v) }
                }
                .onEnded { _ in grip=nil })
        }
        .frame(height:70)
        .focusable().focused($active).focusEffectDisabled()
        .onAppear { active=true }
        .onMoveCommand { key in
            switch key {
            case .left,.down: move(setting.center-1)
            case .right,.up: move(setting.center+1)
            default: break
            }
        }
        .help("Drag the white band or use the arrow keys to change the supply by 0.01 V.")
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Supply setting")
        .accessibilityValue(setting.reading)
        .accessibilityHint("Move both supply limits into the measured range. Each step changes the center by 0.01 volts.")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: move(setting.center+1)
            case .decrement: move(setting.center-1)
            @unknown default: break
            }
        }
    }
}
