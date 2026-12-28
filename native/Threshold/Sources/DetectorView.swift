import SwiftUI
import AppKit

struct DetectorView: View {
    @Binding var lab: DarkMeter
    let paused: Bool
    @State private var copied = false
    @State private var confirm = false
    private var stage: DarkMeter.Stage { lab.stage }
    private var title: String {
        switch stage {
        case .investigate: "Two dark meters."
        case .explain: "Which one escaped?"
        case .measure: "Catch the turn."
        case .complete: lab.prediction == nil ? "Make a prediction." : "Two kinds of zero."
        }
    }
    private var chapter: String {
        switch stage {
        case .investigate: "01    INVESTIGATE"
        case .explain: "02    EXPLAIN"
        case .measure: "03    MEASURE"
        case .complete: "04    PREDICT"
        }
    }
    var body: some View {
        if lab.tuning {
            ReceiverView(lab:$lab,copy:copyCard,copied:copied,announce:announce)
        } else { tubes }
    }
    private var tubes: some View {
        HStack(alignment: .top,spacing: 18) {
            VStack(spacing: 12) {
                FlightView(lab:lab,paused:paused)
                instruments
            }
            VStack(alignment:.leading,spacing:12) {
                HStack {
                    Text(chapter).tracking(1)
                    Spacer()
                    Text("\(lab.shots.count) " + (lab.shots.count == 1 ? "PULSE" : "PULSES"))
                }.font(.system(size:12,weight:.bold)).foregroundStyle(Color.sea)
                Text(title).font(.system(size:24,weight:.bold,design:.rounded)).fixedSize(horizontal:false,vertical:true)
                ScrollView {
                    VStack(alignment:.leading,spacing:13) {
                        lesson
                        Divider()
                        Text("Pulse log").font(.headline)
                        ForEach(lab.shots.reversed()) { shot in
                            HStack {
                                Text(shot.setting.label).monospacedDigit()
                                Spacer()
                                ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                                    HStack(spacing:3) {
                                        Text(c.rawValue)
                                        Image(systemName:shot.hit(c) ? "bolt.fill" : "minus.circle")
                                            .foregroundStyle(shot.hit(c) ? Color.sea : Color.secondaryInk)
                                    }
                                }
                            }.font(.callout)
                                .accessibilityElement(children:.ignore).accessibilityLabel(shot.summary)
                        }
                    }.padding(3).frame(maxWidth:.infinity,alignment:.leading)
                }.id("\(stage)-\(lab.prediction != nil)")
                actions
                HStack {
                    Button("Start over") { confirm=true }
                    Spacer()
                    if lab.opened {
                        Button("Original pulse") { lab.setVoltage(80) }
                            .disabled(lab.dial.ticks == 80)
                    }
                }.buttonStyle(.borderless).controlSize(.large)
            }.frame(width:302).padding(20).background(Color.surface,in:RoundedRectangle(cornerRadius:20))
        }.confirmationDialog("Clear both tubes and start a new investigation?",isPresented:$confirm) {
            Button("Start over",role:.destructive) { lab=DarkMeter();copied=false }
        }
    }

    private var instruments: some View {
        VStack(spacing:10) {
            HStack(spacing:9) {
                if lab.opened {
                    if let percent=lab.scrub {
                        Text("\(percent)%").font(.callout.monospacedDigit()).frame(width:42,alignment:.leading)
                        Slider(value:Binding(get:{Double(percent)},set:{lab.inspect(at:Int($0.rounded()))}),in:0...100,step:1)
                            .accessibilityLabel("Time in one flight")
                            .accessibilityValue("\(percent) percent. " + Flight(energy:DarkMeter.beam(.sodium,.blue).maximumEnergy,barrier:lab.dial.volts).annotation(percent))
                        Button("Exit replay") { lab.inspect(at:nil) }.buttonStyle(.borderless)
                    } else {
                        Label("460 nm · Blue",systemImage:"sun.max.fill").foregroundStyle(Color.sea)
                        Spacer()
                        Button { lab.inspect(at:50) } label: {
                            Label("Scrub flight",systemImage:"timeline.selection")
                        }.buttonStyle(.borderless).controlSize(.large)
                            .help("Inspect the electron at any instant without adding a pulse")
                    }
                } else {
                    Picker("Lamp",selection:Binding(get:{lab.dial.lamp},set:{lab.setLamp($0)})){
                        ForEach(DarkMeter.Lamp.allCases,id:\.self) { lamp in Text(lamp.rawValue).tag(lamp) }
                    }.labelsHidden().pickerStyle(.segmented).frame(maxWidth:224)
                        .disabled(stage == .explain)
                        .accessibilityLabel("Lamp setting")
                    Spacer()
                    Text(lab.dial.lamp.description).monospacedDigit().font(.callout)
                }
            }
            HStack {
                Text("Opposing voltage").fontWeight(.semibold)
                Spacer()
                Text(lab.dial.voltage).monospacedDigit().bold().foregroundStyle(Color.sea)
                Button { lab.setVoltage(lab.dial.ticks-1) } label: { Image(systemName:"minus") }
                    .accessibilityLabel("Decrease by 0.01 volts").disabled(lab.dial.ticks==0)
                Button { lab.setVoltage(lab.dial.ticks+1) } label: { Image(systemName:"plus") }
                    .accessibilityLabel("Increase by 0.01 volts").disabled(lab.dial.ticks==80)
            }.disabled(stage == .explain)
            Slider(value:Binding(get:{ Double(lab.dial.ticks) },set:{lab.setVoltage(Int($0.rounded()))}),in:0...80,step:1)
                .accessibilityLabel("Opposing voltage").accessibilityValue(lab.dial.voltage)
                .disabled(stage == .explain)
            HStack {
                Button("0 V · Off") { lab.setVoltage(0) }
                Spacer()
                if stage == .measure {
                    Button("Try midpoint") { lab.midpoint() }.keyboardShortcut("m",modifiers:[])
                } else { Text("Electrical brake").foregroundStyle(Color.secondaryInk) }
                Spacer()
                Button("0.80 V · Full") { lab.setVoltage(80) }
            }.buttonStyle(.borderless).controlSize(.large).disabled(stage == .explain)
        }.padding(16).background(Color.surface,in:RoundedRectangle(cornerRadius:18))
    }

    @ViewBuilder private var lesson: some View {
        switch stage {
        case .investigate:
            Text("The first pulse used 460 nm blue light at 1× and a 0.80 V brake. Neither meter lit up. Did an electron leave either surface?")
            Text("A meter only lights if an electron reaches the far end. The voltage pushes electrons back.")
                .foregroundStyle(Color.secondaryInk)
            Text(investigationTip).foregroundStyle(Color.sea)
        case .explain:
            Text("Compare the 460 nm · 1× pulses. At 0.80 V both meters were dark. At 0 V one meter lit up.")
            Text("In the original pulse, which tube released electrons that turned back?")
            if lab.corrected {
                Text("Check 460 nm · 1× · 0.00 V. Only the tube with a bolt released electrons under the original blue light.")
                    .foregroundStyle(Color.orange)
            }
        case .measure:
            Text("Tube \(lab.source ?? "") released electrons. The field sent them back. Magnesium held on to its electrons.")
            Text(lab.scrub != nil ? lab.flightTip : "Move the brake, or scrub one flight. Record the last voltage that lets electrons through and the first that stops them, 0.01 V apart.")
                .foregroundStyle(Color.secondaryInk)
            interval
            Text(lab.useful ? "Record this test to tighten the interval." : "Try a voltage inside your interval.")
                .font(.callout).foregroundStyle(Color.sea)
        case .complete:
            interval
            if lab.prediction != nil {
                if lab.receiver.step == .finished {
                    Text("You isolated two violet pulses from a brighter blue background.").foregroundStyle(Color.sea)
                } else {
                    Text("Your first prediction is saved. Use the receiver to test it.").foregroundStyle(Color.sea)
                }
                Text(lab.scrub != nil ? lab.flightTip : "The fastest electron has 0.395 eV to spare. A brake of 0.40 V stops it. Magnesium never released one under blue light.")
                Text("You separated escape from arrival using a controlled test.").foregroundStyle(Color.secondaryInk)
            } else {
                Text("Now imagine five times as many blue photons per second. Would it take a higher voltage to stop every electron?")
            }
        }
    }
    private var interval: some View {
        VStack(alignment:.leading,spacing:7) {
            Text("Stopping voltage").font(.callout).foregroundStyle(Color.secondaryInk)
            Text(lab.interval).bold().monospacedDigit()
            GeometryReader { proxy in
                let unit=proxy.size.width/80
                ZStack(alignment:.leading) {
                    Capsule().fill(Color.secondaryInk.opacity(0.25))
                    Capsule().fill(Color.sea).frame(width:max(3,unit*CGFloat(lab.high-lab.low))).offset(x:unit*CGFloat(lab.low))
                }
            }.frame(height:7).accessibilityHidden(true)
        }
    }
    private var investigationTip: String {
        if lab.dial.lamp == .bright {
            return lab.current == nil ? "Will brighter blue light change the result?" : "More blue photons carry the same energy each. Can you change the brake alone?"
        }
        if lab.dial.lamp == .ultraviolet {
            return lab.current == nil ? "UV changes the energy of each photon." : "Both meters work. Switch back to blue to test the original light."
        }
        if lab.dial.ticks == 0 { return "Same blue light. No brake. Pulse both tubes to compare." }
        if lab.shots.count>1 || lab.dial.ticks<80 { return "For a clean comparison, keep blue at 1× and turn the brake all the way off." }
        return "Try changing just one thing. Keep the lamp, or keep the brake?"
    }
    @ViewBuilder private var actions: some View {
        switch stage {
        case .investigate, .measure:
            if !lab.canMeasure && stage == .investigate {
                VStack(spacing:8) {
                    if lab.shots.count == 1 {
                        Button("Try five times the light") { lab.setLamp(.bright) }
                            .buttonStyle(ChoiceStyle())
                    }
                    Button("Set blue light · Brake off") {
                        lab.setLamp(.blue)
                        lab.setVoltage(0)
                    }.buttonStyle(ChoiceStyle(primary:lab.shots.count>1))
                }
            } else if !lab.canMeasure && stage == .measure {
                Button("Set midpoint") { lab.midpoint() }
                    .buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
            } else {
            Button {
                if lab.pulse(),let shot=lab.current {
                    announce(shot.summary + (stage == .complete ? ". Stopping voltage found." : ""))
                }
            } label: {
                Label((lab.opened ? "Record at " : "Pulse both at ") + lab.dial.voltage,systemImage:"bolt.fill")
            }.buttonStyle(ChoiceStyle(primary:true)).disabled(!lab.canMeasure).keyboardShortcut(.defaultAction)
            }
        case .explain:
            HStack {
                ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                    Button("Tube " + c.rawValue) {
                        lab.diagnose(c)
                        announce(lab.opened ? "Correct. The tubes are now open." : "Check the 460 nanometer, one times, zero volt row.")
                    }.buttonStyle(ChoiceStyle())
                    .keyboardShortcut(c == .a ? "a" : "b", modifiers:[])
                }
            }
        case .complete:
            if lab.prediction == nil {
                HStack {
                    Button("Higher") { lab.predict(true) }.buttonStyle(ChoiceStyle())
                    Button("The same") { lab.predict(false) }.buttonStyle(ChoiceStyle())
                }
            } else {
                Button(lab.receiver.step == .finished ? "View field report" : "Continue receiver test") {
                    lab.tuning=true
                }.buttonStyle(ChoiceStyle(primary:true))
            }
        }
    }
    private func copyCard() {
        guard lab.receiver.step == .finished else { return }
        let board=NSPasteboard.general
        let image=FieldNote(lab:lab).copyImage()
        let item=NSPasteboardItem()
        item.setString(lab.report,forType:.string)
        if let data=image?.tiffRepresentation { item.setData(data,forType:.tiff) }
        board.clearContents()
        copied=board.writeObjects([item])
        announce(copied ? "Field report copied" : "Could not copy the report")
    }
    private func announce(_ message:String) {
        guard let window=NSApp.keyWindow,NSWorkspace.shared.isVoiceOverEnabled else { return }
        NSAccessibility.post(element:window, notification:.announcementRequested,
            userInfo:[.announcement:message,.priority:NSAccessibilityPriorityLevel.high.rawValue])
    }
}

struct FieldNote: View {
    let lab: DarkMeter
    @MainActor func copyImage() -> NSImage? {
        let renderer=ImageRenderer(content:self)
        renderer.scale=2
        return renderer.nsImage
    }
    var body: some View {
        VStack(alignment:.leading,spacing:17) {
            HStack {
                Label("THRESHOLD    /    460 nm",systemImage:"waveform.path")
                Spacer()
                Text("\(lab.shots.count) PULSES")
            }.font(.headline.monospaced()).foregroundStyle(Color.sea)
            Text("Two kinds of zero.").font(.largeTitle.bold())
            Text("Same blue light. Tube \(lab.source ?? "") released electrons that the field sent back. The other surface held on to them.").fixedSize(horizontal:false,vertical:true)
            ForEach([80,0,lab.low,lab.high],id:\.self) { voltage in
                if let shot=lab.shots.first(where:{$0.setting == DarkMeter.Setting(ticks:voltage)}) {
                    HStack {
                        Text(shot.setting.voltage).fontWeight(.semibold)
                        Spacer()
                        ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                            Text(c.rawValue + (shot.hit(c) ? "   signal" : "   dark"))
                                .frame(width:130).foregroundStyle(shot.hit(c) ? Color.sea : Color.secondaryInk)
                        }
                    }.padding(10).background(Color.surface,in:RoundedRectangle(cornerRadius:10))
                }
            }
            Text(lab.interval).font(.title.bold()).foregroundStyle(Color.sea)
            if let stress=lab.receiver.stress,stress.passed,let drift=lab.receiver.drift {
                Text("Sodium receiver  /  " + String(lab.receiver.wavelength) + " nm").font(.headline)
                Text("My 5× prediction: " + (lab.prediction == true ? "Higher" : "The same") + ". Both blue rates stopped at the same boundary.").fixedSize(horizontal:false,vertical:true)
                if let span=lab.receiver.span {
                    Text("Clean window: " + DarkMeter.volts(span.lowerBound) + " to " + DarkMeter.volts(span.upperBound))
                }
                Text("Pulses " + lab.receiver.channelList + " survived at both extremes.").foregroundStyle(Color.secondaryInk)
                Text(DarkMeter.volts(stress.center)+" ± "+DarkMeter.volts(drift)).font(.title2.bold()).foregroundStyle(Color.sea)
            }
        }.monospacedDigit().padding(30).frame(width:600).foregroundStyle(Color.white).background(Color.ink)
    }
}
