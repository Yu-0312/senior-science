import SwiftUI
import AppKit

struct DetectorView: View {
    @Binding var lab: DarkMeter
    let paused: Bool
    @State var camera = BenchCamera()
    @State private var compare = false
    private enum Inspection: String, Identifiable {
        case parts, sensor
        var id: String { rawValue }
    }
    @State private var inspection: Inspection?
    private func openSensor() {
        lab.visitSensor()
        inspection = .sensor
    }
    @State private var report = false
    private struct Entry: Identifiable { let id: Int }
    @State private var entry: Entry?
    @State private var copiedReport: String?
    @State private var confirm = false
    private var stage: DarkMeter.Stage { lab.stage }
    private var title: String {
        switch stage {
        case .investigate: "Two dark meters."
        case .explain: "Which tube emitted?"
        case .measure: "Catch the turn."
        case .complete: lab.prediction == nil ? "Make a prediction." : "Two kinds of zero."
        }
    }
    private var chapter: String {
        switch stage {
        case .investigate: "01    INVESTIGATE"
        case .explain: "02    EXPLAIN"
        case .measure: "03    MEASURE"
        case .complete: lab.prediction == nil ? "04    PREDICT" : "04    REVIEW"
        }
    }
    var body: some View {
        Group {
            if lab.tuning {
                ReceiverView(lab:$lab,report:{ report=true },announce:announce)
            } else { tubes }
        }.sheet(isPresented:$report) {
            FieldReportSheet(lab:lab,copied:copiedReport == lab.report,copy:copyCard)
        }
    }
    private var tubes: some View {
        HStack(alignment: .top,spacing: 18) {
            VStack(spacing: 12) {
                FlightView(lab:lab,paused:paused || compare || inspection != nil || report || entry != nil,camera:$camera)
                instruments
            }
            VStack(alignment:.leading,spacing:12) {
                HStack {
                    Text(chapter).tracking(1)
                    Spacer()
                    if lab.shots.count > 1 {
                        Button { entry=Entry(id:lab.shots.count-1) } label: {
                            Label("Log · \(lab.shots.count)",systemImage:"rectangle.split.2x1")
                                .padding(.horizontal,9).padding(.vertical,5)
                                .background(Color.sea.opacity(0.10),in:Capsule()).contentShape(Capsule())
                        }.buttonStyle(.plain).keyboardShortcut("l",modifiers:.command)
                            .accessibilityLabel("Compare \(lab.shots.count) recorded pulses")
                            .help("Choose two recorded pulses to compare (⌘L)")
                    } else {
                        Text("\(lab.shots.count) " + (lab.shots.count == 1 ? "PULSE" : "PULSES"))
                    }
                }.font(.system(size:12,weight:.bold)).foregroundStyle(Color.sea)
                Text(title).font(.system(size:24,weight:.bold,design:.rounded)).fixedSize(horizontal:false,vertical:true)
                ScrollView {
                    VStack(alignment:.leading,spacing:13) {
                        lesson
                        if stage != .explain { Divider() }
                        if let gate=lab.sensorNote {
                            Label(gate.heading,systemImage:"scope").font(.headline).foregroundStyle(Color.sea)
                            ForEach(gate.rows) { row in
                                Text(row.voltage+" · "+row.meter+" · "+row.reading.headline)
                                    .font(.callout.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                            }
                        }
                        if let note=lab.pinned {
                            Label("Pinned flight",systemImage:"pin.fill").font(.headline).foregroundStyle(Color.sea)
                            Text(note.summary).font(.caption.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                        }
                        if stage != .explain { logbook }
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
            }.frame(width:302).padding(20).panel(20)
        }.sheet(item:$entry) { item in
            PulseNotebook(lab:lab,selected:item.id) { first,second in
                if lab.pinPulses(first,second) {
                    entry=nil
                    announce("Comparison pinned to the report.")
                }
            } close: { entry=nil }
        }.sheet(item:$inspection) { selection in
            TubeInspector(a:lab.tube(.a),b:lab.tube(.b),channel:lab.tube(.b).flight == nil ? .a : .b,
                          camera:camera,percent:lab.scrub ?? 50,probeActive:selection == .sensor,pair:lab.sensorPair,
                          pin:{ position in
                              if lab.pinSensor(at:position) {
                                  inspection=nil
                                  announce("Sensor comparison pinned. " + (lab.sensorNote?.finding ?? ""))
                              }
                          },initialPosition:lab.initialSensorPosition)
        }.sheet(isPresented:$compare) {
            if let pair=lab.pair {
                FlightComparison(pair:pair,time:lab.pinned?.pair == pair ? lab.pinned?.time ?? 0.5 : 0.5) { value in
                    lab.pinFlights(at:value);compare=false
                    announce("Reading pinned. " + (lab.pinned?.summary ?? ""))
                } close: { compare=false }
            }
        }.confirmationDialog("Clear both tubes and start a new investigation?",isPresented:$confirm) {
            Button("Start over",role:.destructive) { lab=DarkMeter();copiedReport=nil;camera=BenchCamera() }
        }
    }

    private var logbook: some View {
        VStack(alignment:.leading,spacing:7) {
            HStack {
                Text("Pulse log").font(.headline)
                Spacer()
                if lab.shots.count>1 {
                    Button {
                        entry=Entry(id:lab.shots.count-1)
                    } label: {
                        Label("Compare",systemImage:"rectangle.split.2x1")
                    }
                    .buttonStyle(.borderless).foregroundStyle(Color.sea)
                    .help("Choose two recorded pulses to compare (⌘L)")
                }
            }
            if let pair=lab.recordedPair {
                Label(pair.difference,systemImage:"pin.fill")
                    .font(.callout).foregroundStyle(Color.sea)
            }
            ForEach(lab.shots.indices.reversed(),id:\.self) { i in
                let shot=lab.shots[i]
                let line=HStack {
                    Text(shot.setting.label).monospacedDigit()
                    Spacer()
                    ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                        HStack(spacing:3) {
                            Text(c.rawValue)
                            Image(systemName:shot.hit(c) ? "bolt.fill" : "minus.circle")
                                .foregroundStyle(shot.hit(c) ? Color.sea : Color.secondaryInk)
                        }
                    }
                }
                .font(.callout).padding(.horizontal,7).frame(minHeight:27)
                .background(shot.setting == lab.dial ? Color.sea.opacity(0.09) : .white.opacity(0.045),
                            in:RoundedRectangle(cornerRadius:7))
                .contentShape(Rectangle())
                if lab.shots.count == 1 {
                    line.accessibilityElement(children:.ignore).accessibilityLabel(shot.summary)
                } else {
                    Button { entry=Entry(id:i) } label: { line }
                        .buttonStyle(.plain)
                        .accessibilityLabel(shot.summary)
                        .help("Compare this reading with another pulse")
                }
            }
        }
    }

    private var instruments: some View {
        VStack(spacing:9) {
            HStack(spacing:10) {
                Button { inspection = .parts } label: {
                    Label("Inspect",systemImage:"plus.magnifyingglass")
                }.foregroundStyle(Color.sea).keyboardShortcut("i",modifiers:[])
                    .help("Enlarge a tube and explore its parts (I)")
                Text("Drag to turn").foregroundStyle(Color.secondaryInk)
                    .accessibilityLabel("Rotate both instruments").accessibilityValue(camera.description)
                Spacer()
                ForEach(["Angle","Section","Reverse"],id:\.self) { name in
                    let target: BenchCamera = name == "Angle" ? BenchCamera() : name == "Section" ? .section : .detail
                    Button(name) { camera=target }.foregroundStyle(camera == target ? Color.sea : .white)
                        .accessibilityAddTraits(camera == target ? .isSelected : [])
                        .help("Show both tubes from the " + name.lowercased() + " view")
                }
            }.buttonStyle(.borderless).font(.callout.weight(.medium))
            Divider()
            HStack(spacing:9) {
                if lab.opened {
                    if let percent=lab.scrub {
                        Text("\(percent)%").font(.callout.monospacedDigit()).frame(width:42,alignment:.leading)
                        Slider(value:Binding(get:{Double(percent)},set:{lab.inspect(at:Int($0.rounded()))}),in:0...100,step:1)
                            .accessibilityLabel("Time in one flight")
                            .accessibilityValue("\(percent) percent. " + Flight(energy:DarkMeter.beam(.sodium,.blue).maximumEnergy,barrier:lab.dial.volts).annotation(percent))
                        Button { compare=true } label: {
                            Image(systemName:"chart.xyaxis.line")
                        }.buttonStyle(.borderless).keyboardShortcut("k",modifiers:[])
                            .accessibilityLabel("Compare recorded flights")
                            .help("Align the two closest recorded flights (K)")
                        Button("Exit replay") { lab.inspect(at:nil) }.buttonStyle(.borderless)
                    } else {
                        Button { compare=true } label: {
                            Label("Compare flights",systemImage:"chart.xyaxis.line")
                        }.buttonStyle(.borderless).controlSize(.large).foregroundStyle(Color.sea)
                            .keyboardShortcut("k",modifiers:[])
                            .help("Compare your closest readings under the same 460 nm lamp (K)")
                        Spacer()
                        Button { lab.inspect(at:50) } label: {
                            Label(lab.current == nil ? "Preview flight" : "Scrub flight",systemImage:"timeline.selection")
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
                Text(lab.opened ? "460 nm · Brake" : "Opposing voltage").fontWeight(.semibold)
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
                if lab.inviteSensor {
                    Text("Electrical brake").foregroundStyle(Color.secondaryInk)
                } else if lab.canProbe {
                    Button(action: openSensor) {
                        Label("Move sensor",systemImage:"scope").fontWeight(.semibold)
                    }.foregroundStyle(Color.sea).keyboardShortcut("s",modifiers:[])
                        .help("Count crossings in the measured pulse (S)")
                } else if stage == .measure {
                    Button("Set midpoint") { lab.midpoint() }.keyboardShortcut("m",modifiers:[])
                } else { Text("Electrical brake").foregroundStyle(Color.secondaryInk) }
                Spacer()
                Button("0.80 V · Full") { lab.setVoltage(80) }
            }.buttonStyle(.borderless).controlSize(.large).disabled(stage == .explain)
        }.padding(16).panel(18)
    }

    private var controlledReplay: some View {
        VStack(alignment:.leading,spacing:8) {
            HStack {
                Label("Replay",systemImage:"arrow.counterclockwise")
                Spacer()
                Text("460 nm · 1× blue").monospacedDigit()
            }.font(.callout.weight(.medium)).foregroundStyle(Color.secondaryInk)
            ForEach(lab.controlPair) { shot in
                let selected=shot.setting == lab.dial
                let original=shot.setting.ticks == 80
                Button {
                    if lab.replay(shot) { announce("Replaying " + shot.summary) }
                } label: {
                    HStack(spacing:8) {
                        Image(systemName:selected ? "waveform.circle.fill" : "play.circle")
                            .font(.title2).foregroundStyle(selected ? Color.sea : Color.secondaryInk)
                        VStack(alignment:.leading,spacing:2) {
                            Text(shot.setting.voltage).monospacedDigit().bold()
                            Text(original ? "Brake on" : "Brake off").font(.caption).foregroundStyle(Color.secondaryInk)
                        }
                        Spacer(minLength:4)
                        ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                            let lit=shot.hit(c)
                            HStack(spacing:4) {
                                Text(c.rawValue).bold()
                                Image(systemName:lit ? "bolt.fill" : "minus.circle").frame(width:15)
                            }
                            .padding(.vertical,6).padding(.horizontal,6)
                            .foregroundStyle(lit ? Color.ink : Color.secondaryInk)
                            .background(lit ? Color.sea : Color.black.opacity(0.19),in:RoundedRectangle(cornerRadius:8))
                        }
                    }
                    .padding(9)
                    .background(Color.sea.opacity(selected ? 0.10 : 0.025),in:RoundedRectangle(cornerRadius:11))
                    .overlay(RoundedRectangle(cornerRadius:11).stroke(selected ? Color.sea : Color.white.opacity(0.15)))
                    .contentShape(Rectangle())
                }.buttonStyle(.plain).keyboardShortcut(original ? "1" : "2",modifiers:[])
                    .accessibilityLabel("Replay " + shot.summary)
                    .accessibilityAddTraits(selected ? .isSelected : [])
                    .help(original ? "Replay the original pulse (1)" : "Replay without the brake (2)")
            }
        }
    }

    @ViewBuilder private var lesson: some View {
        switch stage {
        case .investigate:
            Text("The first blue pulse left both meters dark. Did any electrons escape?").font(.headline).lineSpacing(2)
            Text("A meter lights up when an electron reaches the far end. An electrical brake can stop it on the way.")
                .foregroundStyle(Color.secondaryInk)
            Text(investigationTip).foregroundStyle(Color.sea)
        case .explain:
            Text("Keep the light the same. Switch between these two pulses and watch the meters.")
            controlledReplay
            Text("Both meters were dark at 0.80 V. Which tube released electrons that turned back?")
                .font(.headline).lineSpacing(2)
            if lab.corrected {
                Text("Remove the brake. Which meter can now collect electrons under the same light?")
                    .foregroundStyle(Color.orange)
            }
        case .measure:
            Text("At 0.80 V the field turned back electrons from tube \(lab.source ?? ""). Blue light freed none from magnesium.")
            if lab.scrub != nil {
                Text(lab.flightTip).foregroundStyle(Color.secondaryInk)
            } else if lab.nearTurn {
                Text("The fastest electron starts with 0.395 eV. Each 0.01 V tick costs it 0.01 eV. Would one tick below the dark reading let it through?")
            } else if lab.inviteSensor {
                Text("Can one electron pass your sensor twice while the meter stays dark?")
                Text("Choose Try sensor. Drag the ring from the collector toward the light.").foregroundStyle(Color.sea)
            } else {
                Text("Choose a tick between the readings. The ruler zooms in with each closer result.")
                    .foregroundStyle(Color.secondaryInk)
            }
            interval
            Text(lab.useful ? "Record this test to tighten the interval." : "Aim for a gap of 0.01 V.")
                .font(.callout).foregroundStyle(Color.sea)
        case .complete:
            interval
            if let pair=lab.pair {
                Button { compare=true } label: {
                    Label("Magnify the last \(Int((100*pair.window).rounded()))%",systemImage:"plus.magnifyingglass")
                        .fontWeight(.semibold)
                }.buttonStyle(.borderless).foregroundStyle(Color.sea)
                Text("At "+DarkMeter.volts(pair.high)+" it missed the collector by "+pair.gapText+".")
                    .font(.callout).foregroundStyle(Color.secondaryInk)
            }
            if lab.prediction != nil {
                if lab.receiver.step == .finished {
                    Text("You isolated two violet pulses from a brighter blue background.").foregroundStyle(Color.sea)
                } else {
                    Text("Your first prediction is saved. Use the receiver to test it.").foregroundStyle(Color.sea)
                }
                Text(lab.scrub != nil ? lab.flightTip : "The fastest electron has 0.395 eV to spare. A brake of 0.40 V stops it. Magnesium never released one under blue light.")
            } else {
                Text("Now imagine five times as many blue photons per second. Would it take a higher voltage to stop every electron?")
            }
        }
    }
    private var interval: some View {
        VStack(alignment:.leading,spacing:6) {
            Text("Stopping voltage").font(.callout.weight(.medium)).foregroundStyle(Color.secondaryInk)
            VoltageWindow(scale:BrakeScale(low:lab.low,high:lab.high),value:lab.dial.ticks) {
                lab.setVoltage($0)
            }
        }
    }
    private var investigationTip: String {
        if lab.dial.lamp == .bright {
            if lab.current == nil {
                return lab.dial.ticks == 0 ? "Test 5× blue with the brake off. Then compare with 1× at the same voltage." : "Will brighter blue light change the result?"
            }
            if lab.dial.ticks == 0 {
                return "One meter lit at 5×. Keep 0 V and match the original 1× rate."
            }
            if lab.dial.ticks == 80 {
                return "Both meters stayed dark at 1× and 5×. Keep 5× and change only the brake."
            }
            return "Keep 5× blue. What happens if you release the brake?"
        }
        if lab.dial.lamp == .ultraviolet {
            return lab.current == nil ? "UV changes the energy of each photon." : "Both meters work. Switch back to blue to test the original light."
        }
        if lab.dial.ticks == 0 {
            if lab.shots.contains(where: { $0.setting == .init(lamp:.bright,ticks:0) }) {
                return "You saw a signal at 5×. Test 1× here to compare brightness and match the original lamp."
            }
            return "Same blue light. No brake. Pulse both tubes to compare."
        }
        if lab.shots.count>1 || lab.dial.ticks<80 { return "For a clean comparison, keep blue at 1× and turn the brake all the way off." }
        return "Change one thing. Will you adjust the light or the brake?"
    }
    @ViewBuilder private var actions: some View {
        switch stage {
        case .investigate, .measure:
            if !lab.canMeasure && stage == .investigate {
                VStack(spacing:8) {
                    if lab.shots.count == 1 {
                        Button("Try 5× blue light") { lab.setLamp(.bright) }
                            .buttonStyle(ChoiceStyle())
                    }
                    if lab.dial.lamp == .bright && lab.dial.ticks > 0 &&
                        !lab.shots.contains(where:{ $0.setting == .init(lamp:.bright,ticks:0) }) {
                        Button("Keep 5× blue · Release brake") { lab.setVoltage(0) }
                            .buttonStyle(ChoiceStyle(primary:true))
                    } else {
                        Button(lab.dial.ticks == 0 ? "Set 1× blue" : lab.dial.lamp == .blue ? "Keep 1× blue · Release brake" : "Set 1× blue · Release brake") {
                            lab.setLamp(.blue)
                            lab.setVoltage(0)
                        }.buttonStyle(ChoiceStyle(primary:lab.shots.count>1))
                    }
                }
            } else if !lab.canMeasure && stage == .measure {
                if lab.inviteSensor {
                    HStack {
                        Button("Try sensor",action:openSensor)
                            .buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut("s",modifiers:[])
                            .help("Move the sensor through the original pulse (S)")
                        Button("Midpoint") { lab.midpoint() }
                            .buttonStyle(ChoiceStyle()).keyboardShortcut("m",modifiers:[])
                    }
                } else if lab.nearTurn {
                    HStack {
                        Button("Midpoint") { lab.midpoint() }.buttonStyle(ChoiceStyle()).keyboardShortcut("m",modifiers:[])
                        Button("One tick below") { lab.setVoltage(lab.high-1) }.buttonStyle(ChoiceStyle(primary:true))
                            .help("Set one tick below the first dark reading, then record a pulse")
                    }
                } else {
                    Button("Set midpoint") { lab.midpoint() }
                        .buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut("m",modifiers:[])
                }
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
            } else if lab.receiver.step == .finished {
                Button("Review receiver") { lab.tuning=true }.buttonStyle(.borderless)
                Button("View my report") { report=true }.buttonStyle(ChoiceStyle(primary:true))
            } else {
                Button("Continue receiver test") { lab.tuning=true }.buttonStyle(ChoiceStyle(primary:true))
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
        let copied=board.writeObjects([item])
        copiedReport=copied ? lab.report : nil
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
    var body: some View { ReportGraphic(lab:lab) }
}
