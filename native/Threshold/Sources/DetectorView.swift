import SwiftUI
import AppKit

struct DetectorView: View {
    @Binding var lab: DarkMeter
    let paused: Bool
    @State var camera = BenchCamera()
    @State private var compare = false
    @State private var movingSlider = false
    @State private var drawing = false
    @State private var checking = false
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
    @State private var copyFailed = false
    @State private var confirm = false
    private var stage: DarkMeter.Stage { lab.stage }
    private var title: String {
        if let turn=lab.turnStep {
            switch turn {
            case .catchGlow, .restore: return "Catch the glow."
            case .otherPass: return "Follow its path."
            case .decide: return "Compare the passes."
            case .found: return "Case solved."
            }
        }
        return switch stage {
        case .investigate: "Two dark meters."
        case .explain: "Which tube emitted?"
        case .measure: "Find the cutoff."
        case .complete: lab.prediction == nil ? "Make a prediction." : "Two kinds of zero."
        }
    }
    private var chapter: String {
        if lab.turnStep != nil { return "03    REPLAY" }
        return switch stage {
        case .investigate: "01    INVESTIGATE"
        case .explain: "02    EXPLAIN"
        case .measure: "04    MEASURE"
        case .complete: lab.prediction == nil ? "05    PREDICT" : "05    REVIEW"
        }
    }
    var body: some View {
        Group {
            if lab.tuning {
                ReceiverView(lab:$lab,report:{ report=true },announce:announce)
            } else { tubes }
        }.sheet(isPresented:$drawing) {
            SketchSheet(lab:$lab)
        }.sheet(isPresented:$checking) {
            LampBench(lab:$lab,announce:announce,lamp:lab.checkedBoth ? .ultraviolet:.bright,
                      replay:lab.arrivalNote?.percent ?? 100)
        }.sheet(isPresented:$report,onDismiss:{ copiedReport=nil; copyFailed=false }) {
            FieldReportSheet(lab:lab,copied:copiedReport == lab.report,copy:copyCard,copyFailed:copyFailed)
        }
    }
    private var tubes: some View {
        HStack(alignment: .top,spacing: 18) {
            VStack(spacing: 12) {
                FlightView(lab:$lab,paused:paused,camera:$camera)
                    .transformEnvironment(\.playbackVisible) {
                        $0 = $0 && !drawing && !compare && !checking && inspection == nil && !report && entry == nil && !confirm
                    }
                instruments
            }
            VStack(alignment:.leading,spacing:12) {
                HStack {
                    Text(chapter).tracking(1)
                    Spacer()
                    if lab.reportAvailable {
                        ReportAccess { report=true }
                    }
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
                    VStack(alignment:.leading,spacing:lab.turnStep == .found ? 9:13) {
                        if let step=lab.turnStep { turnLesson(step) } else { lesson }
                        if lab.turnStep == nil {
                            Button { drawing = true } label: {
                                Label(lab.sketch != nil ? "Check my first prediction" :
                                      lab.canSketch ? "Sketch a prediction" : "Which positions still fit?",
                                      systemImage:"pencil.and.ruler")
                                    .font(.headline)
                            }
                            .keyboardShortcut("j",modifiers:.command)
                            .buttonStyle(.borderless).foregroundStyle(Color.sea)
                            .help("Draw the possible paths of the first pulse. Only a new pulse adds evidence. (⌘J)")
                        }
                        if stage != .explain && lab.turnStep != .found && lab.turnStep != .decide { Divider() }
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
                        // Keep both pass readings and the reconstruction in view. The header preserves access to the log.
                        if stage != .explain && lab.turnStep != .found && lab.turnStep != .decide { logbook }
                    }.padding(3).frame(maxWidth:.infinity,alignment:.leading)
                }.id("\(stage)-\(String(describing:lab.turnStep))-\(lab.prediction != nil)")
                if let step=lab.turnStep { turnActions(step) } else { actions }
                HStack {
                    Button("Start over") { confirm=true }
                    Spacer()
                    if lab.evidence != nil {
                        Button(lab.checkedBoth ? "UV check" : "Faulty meter?") { checking=true }
                            .keyboardShortcut("u",modifiers:[])
                            .help("Test the same meters with a different lamp (U)")
                    }
                    if lab.opened && lab.turnStep == nil && lab.evidence == nil {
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
                          },initialPosition:lab.initialSensorPosition,hasTrace:lab.current != nil && lab.scrub != nil)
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
                            Image(systemName:shot.hit(c) ? "bolt.fill" : "0.circle")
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

    private var gestureHint: String {
        if !lab.opened { return stage == .explain ? "Slide to replay" : "Slide the brake" }
        if lab.scrub != nil { return "Drag the electron" }
        return lab.tube(.a).flight != nil || lab.tube(.b).flight != nil ? "Catch the glow" : "Drag to turn"
    }
    private var instruments: some View {
        VStack(spacing:9) {
            HStack(spacing:10) {
                Button { inspection = .parts } label: {
                    Label("Inspect",systemImage:"plus.magnifyingglass")
                }.foregroundStyle(Color.sea).keyboardShortcut("i",modifiers:[])
                    .help("Enlarge a tube and explore its parts (I)")
                if lab.turnStep != nil && lab.canProbe {
                    Button(action:openSensor) {
                        Label("Sensor",systemImage:"scope")
                    }.foregroundStyle(Color.sea).keyboardShortcut("s",modifiers:[])
                        .help("Use G in the sensor to place it at the measured frame (S)")
                } else {
                    Text(gestureHint).foregroundStyle(Color.secondaryInk)
                        .accessibilityLabel("Rotate both instruments").accessibilityValue(camera.description)
                }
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
                        let flight=Flight(energy:DarkMeter.beam(.sodium,.blue).maximumEnergy,barrier:lab.dial.volts)
                        Text("\(percent)%").font(.callout.monospacedDigit()).frame(width:42,alignment:.leading)
                        Slider(value:Binding(get:{Double(percent)},set:{
                            let t=Int($0.rounded())
                            if movingSlider { lab.previewTrace(at:t) }
                            else { lab.inspect(at:t) }
                        }),in:0...100,step:1,onEditingChanged:{ editing in
                            movingSlider=editing
                            if !editing { lab.finishTrace() }
                        })
                            .onDisappear {
                                if movingSlider { lab.cancelTrace(); movingSlider=false }
                            }
                            .accessibilityLabel("Time in one flight")
                            .accessibilityValue("\(percent) percent. " + flight.annotation(percent))
                        if flight.energy<=flight.barrier {
                            Button(lab.passJumpTitle) {
                                if let result = lab.replayJump() { announce(result) }
                            }.buttonStyle(.borderless).foregroundStyle(Color.sea)
                                .keyboardShortcut("j",modifiers:[])
                                .disabled(lab.isSeekingPass)
                                .help("Move to another instant on this flight (J)")
                        }
                        Button { compare=true } label: {
                            Image(systemName:"chart.xyaxis.line")
                        }.buttonStyle(.borderless).keyboardShortcut("k",modifiers:[])
                            .accessibilityLabel("Compare recorded flights")
                            .help("Align the two closest recorded flights (K)")
                        Button("Exit replay") { lab.inspect(at:nil) }.buttonStyle(.borderless).keyboardShortcut("f",modifiers:[])
                    } else {
                        Button { compare=true } label: {
                            Label("Compare flights",systemImage:"chart.xyaxis.line")
                        }.buttonStyle(.borderless).controlSize(.large).foregroundStyle(Color.sea)
                            .keyboardShortcut("k",modifiers:[])
                            .help("Compare your closest readings under the same 460 nm lamp (K)")
                        Spacer()
                        Button {
                            let turn=DarkMeter.outcome(.sodium,at:lab.dial) == .returned
                            lab.inspect(at:turn ? 25 : 50)
                        } label: {
                            Label(lab.current == nil ? "Preview flight" : "Trace electron",systemImage:"timeline.selection")
                        }.buttonStyle(.borderless).controlSize(.large)
                            .keyboardShortcut("f",modifiers:[])
                            .help("Drag the electron along its path without adding a pulse (F)")
                    }
                } else if stage == .explain {
                    Label("Both pulses",systemImage:"lightbulb.max")
                        .foregroundStyle(Color.secondaryInk)
                    Spacer()
                    Text("460 nm · 1× blue").monospacedDigit().font(.callout)
                } else {
                    Picker("Lamp",selection:Binding(get:{lab.dial.lamp},set:{lab.setLamp($0)})){
                        ForEach(DarkMeter.Lamp.allCases,id:\.self) { lamp in Text(lamp.rawValue).tag(lamp) }
                    }.labelsHidden().pickerStyle(.segmented).frame(maxWidth:224)
                        .accessibilityLabel("Lamp setting")
                    Spacer()
                    Text(lab.dial.lamp.description).monospacedDigit().font(.callout)
                }
            }
            if lab.turnStep != nil {
                TurnTrack(flight:openingFlight,cursor:lab.dial == .init() ? lab.scrub : nil,
                          pair:lab.evidence ?? lab.comparing, resolved:lab.evidence != nil, anchor:lab.passAnchor, overlay:lab.passOverlay,
                          seek:{ t in lab.setVoltage(80); lab.previewTrace(at:t) },
                          stop:{ lab.finishTrace(at:$0) },cancel:{ lab.cancelTrace() })
                .accessibilityAdjustableAction { direction in
                    lab.setVoltage(80)
                    lab.inspect(at:(lab.scrub ?? 25) + (direction == .increment ? 1 : -1))
                }
            } else {
                brake
            }
        }.padding(16).panel(18)
    }

    @ViewBuilder private var brake: some View {
            HStack {
                Text(lab.opened ? "460 nm · Brake" : stage == .explain ? "Recorded voltage" : "Opposing voltage").fontWeight(.semibold)
                Spacer()
                Text(lab.dial.voltage).monospacedDigit().bold().foregroundStyle(Color.sea)
                if stage != .explain {
                    Button { lab.setVoltage(lab.dial.ticks-1) } label: { Image(systemName:"minus") }
                        .accessibilityLabel("Decrease by 0.01 volts").disabled(lab.dial.ticks==0)
                    Button { lab.setVoltage(lab.dial.ticks+1) } label: { Image(systemName:"plus") }
                        .accessibilityLabel("Increase by 0.01 volts").disabled(lab.dial.ticks==80)
                }
            }
            Slider(value:Binding(get:{ Double(lab.dial.ticks) },set:{ voltage(Int($0.rounded())) }),in:0...80,step:stage == .explain ? 80:1)
                .accessibilityLabel(stage == .explain ? "Replay recorded pulse" : "Opposing voltage")
                .accessibilityValue(lab.dial.voltage)
            HStack {
                Button("0 V · Off") { voltage(0) }
                Spacer()
                if stage == .measure {
                    Button("Midpoint") { lab.prepareMeasurement((lab.low+lab.high)/2) }.keyboardShortcut("m",modifiers:[])
                        .help("Set the midpoint (M). Press Return to record.")
                }
                if lab.canProbe && !lab.inviteSensor {
                    if stage == .measure { Spacer() }
                    Button(action: openSensor) {
                        Label(stage == .measure ? "Sensor" : "Move sensor",systemImage:"scope").fontWeight(.semibold)
                    }.foregroundStyle(Color.sea).keyboardShortcut("s",modifiers:[])
                        .help("Count crossings in the measured pulse (S)")
                } else if stage != .measure { Text(stage == .explain ? "Replay" : "Electrical brake").foregroundStyle(Color.secondaryInk) }
                Spacer()
                Button("0.80 V · Full") { voltage(80) }
            }.buttonStyle(.borderless).controlSize(.large)
    }

    private func voltage(_ tick:Int) {
        if stage == .explain { lab.slideBrake(to:tick) }
        else { lab.setVoltage(tick) }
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
                                Image(systemName:lit ? "bolt.fill" : "0.circle").frame(width:15)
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

    private var openingFlight: Flight {
        Flight(energy:DarkMeter.beam(.sodium,.blue).maximumEnergy,barrier:0.80)
    }

    @ViewBuilder private func turnLesson(_ step: DarkMeter.TurnStep) -> some View {
        switch step {
        case .restore, .catchGlow:
            Text(lab.controlFinding).font(.headline).lineSpacing(2)
            Text("The meter only sees arrivals. Replay the first pulse inside the tube. How far did the fastest electron get?")
                .foregroundStyle(Color.secondaryInk)
            Label("Catch the glow in tube \(lab.source ?? "") or drag across the plot.",systemImage:"hand.draw")
                .foregroundStyle(Color.sea)
        case .otherPass:
            if let t=lab.scrub {
                Text(openingFlight.annotation(t)).font(.headline.monospacedDigit()).foregroundStyle(Color.amber)
                if t == 50 {
                    Text("Here it stops for an instant. The field still acts. Move away from the turn to find two passages.")
                } else if t == 0 || t == 100 {
                    Text("This is the plate. Choose a spot inside the gap so you can see the motion on both passes.")
                } else {
                    if let first=lab.passAnchor,first != t {
                        Text("Holding \(first)%. Find that spot again, or compare the spot you see now.")
                    } else {
                        Text("Can the same electron pass this spot twice?")
                    }
                    Text("Keep an eye on the arrow and kinetic energy as you switch to the other instant.")
                        .foregroundStyle(Color.secondaryInk)
                }
            }
        case .decide:
            if let pair=lab.comparing {
                Text("One spot, two instants.").font(.headline)
                passRows(pair)
                Text("What changed at this spot?").font(.headline)
                if lab.reconsider {
                    Text("Both readings show \(pair.energy). Select a time and follow its arrow.")
                        .foregroundStyle(Color.amber)
                } else {
                    Text("Select a time on the tube or press J to switch passes.").foregroundStyle(Color.secondaryInk)
                }
            }
        case .found:
            Label("Two kinds of zero",systemImage:"checkmark.circle.fill")
                .font(.headline).foregroundStyle(Color.sea)
            Text(lab.controlFinding)
            Text(lab.inference).foregroundStyle(Color.secondaryInk)
            if let pair=lab.evidence {
                passRows(pair)
                Text("Same spot, same speed, opposite directions. Drag the glow to test a new spot.")
                    .font(.callout).foregroundStyle(Color.sea)
            }
        }
    }

    private func passRows(_ pair:DarkMeter.Passes) -> some View {
        let saved = lab.evidence != nil
        return VStack(alignment:.leading,spacing:4) {
            Text((saved ? "Saved  ·  " : "Model  ·  ") + pair.distance+" of gap")
                .foregroundStyle(Color.secondaryInk)
            ForEach([pair.out,pair.back],id:\.self) { time in
                let first=time==pair.out
                let color: Color = first ? .sea : .amber
                let active=lab.passOverlay?.selected == time
                Button {
                    guard lab.selectPass(time,in:pair) else { return }
                    announce("\(time) percent. "+openingFlight.annotation(time))
                } label:{
                    HStack(spacing:7) {
                        Image(systemName:first ? "circle" : "square")
                            .symbolVariant(active ? .fill : .none)
                            .foregroundStyle(color)
                        Text("\(time)%").frame(width:32,alignment:.leading)
                        Label(first ? "Out" : "Back",systemImage:first ? "arrow.right" : "arrow.left")
                            .foregroundStyle(color)
                        Spacer(minLength:2)
                        Text(pair.energy)
                    }
                    .padding(.horizontal,7).frame(minHeight:27)
                    .background(color.opacity(active ? 0.13:0),in:RoundedRectangle(cornerRadius:6))
                    .contentShape(Rectangle())
                }.buttonStyle(.plain)
                    .accessibilityLabel("Show \(time) percent of flight time. " + (first ? "Out. " : "Back. ") + pair.energy)
                    .accessibilityAddTraits(active ? .isSelected:[])
                    .help("Show this instant in the tube and on the graph.")
            }
        }.font(.callout.monospacedDigit().weight(.medium)).padding(9)
            .background(Color.ink.opacity(0.6),in:RoundedRectangle(cornerRadius:13))
    }

    @ViewBuilder private func turnActions(_ step: DarkMeter.TurnStep) -> some View {
        switch step {
        case .restore, .catchGlow:
            Button("Catch the electron") {
                lab.setVoltage(80)
                lab.inspect(at:25)
                announce("25 percent of flight time. " + openingFlight.annotation(25))
            }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
        case .otherPass:
            if lab.canHoldPassHere {
                Button("Hold this frame instead") {
                    if lab.holdPassHere(), let anchor=lab.passAnchor { announce("Holding at \(anchor) percent.") }
                }.buttonStyle(.borderless).foregroundStyle(Color.sea)
            }
            Button(lab.passJumpTitle == "Other pass" ? "Show the other pass" : lab.passJumpTitle) {
                if let result=lab.replayJump() {
                    announce(result+(lab.comparing == nil ? "" : " What changed at this spot?"))
                }
            }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
                .disabled(lab.isSeekingPass)
        case .decide:
            HStack {
                Button("Direction") {
                    if lab.identifyChange(.direction) { announce("Direction reversed. " + lab.inference) }
                }.buttonStyle(ChoiceStyle()).keyboardShortcut("d",modifiers:[])
                Button("Kinetic energy") {
                    _=lab.identifyChange(.kineticEnergy)
                    announce("Compare both energy readings and try again.")
                }.buttonStyle(ChoiceStyle()).keyboardShortcut("e",modifiers:[])
            }
        case .found:
            Button("My evidence") { report=true }
                .buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
            Button(stage == .complete ? "Test a brighter lamp" : "Find the stopping voltage") {
                if lab.extendStudy() {
                    announce(stage == .complete ? "Make a prediction." : "Find the stopping voltage.")
                }
            }.buttonStyle(.borderless).foregroundStyle(Color.sea).controlSize(.large)
        }
    }

    @ViewBuilder private var lesson: some View {
        switch stage {
        case .investigate:
            Text("The first blue pulse left both meters dark. Did any electrons escape?").font(.headline).lineSpacing(2)
            Text("A meter lights up when an electron reaches the far end. The gold slider sets a brake that can turn it back.")
                .foregroundStyle(Color.secondaryInk)
            Text(investigationTip).foregroundStyle(Color.sea)
        case .explain:
            Text("Same light, two brake settings. Slide either gold handle to replay the pulses. Which meter changes?")
            controlledReplay
            Text("At 0.80 V both meters were dark. Which tube released electrons that turned back?")
                .font(.headline).lineSpacing(2)
            if lab.corrected {
                Text(lab.replayTip).foregroundStyle(Color.amber)
            }
        case .measure:
            Text("At 0.80 V, electrons from \(lab.source ?? "") turned back. Blue light freed none from magnesium.")
            if lab.scrub != nil {
                Text(lab.flightTip).foregroundStyle(Color.secondaryInk)
            } else if let plan=lab.measurement {
                Text(plan.reason).foregroundStyle(Color.secondaryInk)
            }
            interval
            if let plan=lab.measurement {
                Text(plan.cue).font(.callout.weight(.semibold)).foregroundStyle(Color.sea)
            }
            if lab.inviteSensor {
                Label("Optional · Can a single electron cross a sensor twice?",systemImage:"scope")
                    .font(.callout).foregroundStyle(Color.secondaryInk)
            }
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
        if lab.dial.lamp == .bright { return lab.brightTip }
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
        return "Change one thing. Drag either gold slider to release both brakes, or try brighter light."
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
                    if lab.needsBrightControl {
                        Button("Keep 5× blue · Release brake") { lab.setVoltage(0) }
                            .buttonStyle(ChoiceStyle(primary:true))
                    } else {
                        Button(lab.dial.ticks == 0 ? "Set 1× blue" : lab.dial.lamp == .blue ? "Keep 1× blue · Release brake" : "Set 1× blue · Release brake") {
                            lab.setLamp(.blue)
                            lab.setVoltage(0)
                        }.buttonStyle(ChoiceStyle(primary:lab.shots.count>1))
                    }
                }
            } else if let plan=lab.measurement, !plan.record {
                HStack {
                    Button("Set " + plan.voltage) {
                        lab.prepareMeasurement(plan.ticks)
                        announce("Set " + plan.voltage + ". Ready to record.")
                    }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
                        .help(plan.cue)
                    if lab.inviteSensor {
                        Button("Try sensor",action:openSensor)
                            .buttonStyle(ChoiceStyle()).keyboardShortcut("s",modifiers:[])
                            .help("Move the sensor through the original pulse (S)")
                    } else if lab.canMeasure {
                        Button("Record " + lab.dial.voltage) { recordPulse() }
                            .buttonStyle(ChoiceStyle())
                            .help("Add a reading outside the current interval")
                    }
                }
            } else {
            Button(action:recordPulse) {
                Label((lab.opened ? "Record at " : "Pulse both at ") + lab.dial.voltage,systemImage:"bolt.fill")
            }.buttonStyle(ChoiceStyle(primary:true)).disabled(!lab.canMeasure).keyboardShortcut(.defaultAction)
            }
        case .explain:
            HStack {
                ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                    Button("Tube " + c.rawValue) {
                        lab.diagnose(c)
                        announce(lab.opened ? "Correct. The tubes are now open." : lab.replayTip)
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
    private func recordPulse() {
        if lab.pulse(),let shot=lab.current {
            announce(shot.summary + (stage == .complete ? ". Stopping voltage found." : ""))
        }
    }
    private func copyCard() {
        let copied=FieldNote(lab:lab).copy(to:.general)
        copyFailed = !copied
        copiedReport=copied ? lab.report : nil
        announce(copied ? "Field report copied" : "Could not copy the report")
    }
    private func announce(_ message:String) {
        guard let window=NSApp.keyWindow,NSWorkspace.shared.isVoiceOverEnabled else { return }
        NSAccessibility.post(element:window, notification:.announcementRequested,
            userInfo:[.announcement:message,.priority:NSAccessibilityPriorityLevel.high.rawValue])
    }
}

extension DarkMeter {
    // A solved two-pulse case is a complete investigation. Later extensions
    // can add to its report without ever withdrawing the learner's copy.
    var reportAvailable: Bool { evidence != nil || receiver.step == .finished }
}

struct ReportAccess: View {
    let open: () -> Void
    var body: some View {
        Button(action: open) {
            Label("My evidence", systemImage: "doc.text")
                .labelStyle(.iconOnly)
                .font(.system(size: 15, weight: .semibold))
                .frame(width: 34, height: 30)
                .background(Color.sea.opacity(0.12), in: RoundedRectangle(cornerRadius: 8))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .keyboardShortcut("r", modifiers: .command)
        .help("Review, copy or print your evidence (⌘R)")
    }
}

struct FieldNote: View {
    let lab: DarkMeter

    // Prepare both representations before touching the destination. Tests
    // use a private named pasteboard, never the system clipboard.
    @MainActor func copy(to destination: NSPasteboard) -> Bool {
        guard lab.reportAvailable, let data=copyImage()?.tiffRepresentation else { return false }
        let item=NSPasteboardItem()
        guard item.setString(lab.report, forType: .string), item.setData(data, forType: .tiff) else { return false }
        destination.clearContents()
        return destination.writeObjects([item])
    }
    @MainActor func copyImage() -> NSImage? {
        let renderer=ImageRenderer(content:self)
        renderer.scale=2
        // Keep a single, explicit 2x bitmap even on a 1x or headless display.
        // AppKit can otherwise add a screen-scale representation before it.
        guard let pixels=renderer.cgImage else { return nil }
        let bitmap=NSBitmapImageRep(cgImage:pixels)
        bitmap.size=NSSize(width:CGFloat(pixels.width)/renderer.scale,
                           height:CGFloat(pixels.height)/renderer.scale)
        let image=NSImage(size:bitmap.size)
        image.addRepresentation(bitmap)
        return image
    }
    var body: some View { ReportGraphic(lab:lab) }
}

/// One horizontal axis is flight time. A horizontal chord cuts the model
/// trajectory at two times with the same distance from the emitting plate.
struct TurnTrack: View {
    let flight: Flight
    let cursor: Int?
    let pair: DarkMeter.Passes?
    var resolved = false
    var anchor: Int?
    var overlay: DarkMeter.PassOverlay?
    var seek: ((Int) -> Void)?
    var stop: ((Int) -> Void)?
    var cancel: (() -> Void)?
    @GestureState private var tracing=false
    @State private var moving=false

    /// Read observations before asking the learner to draw a conclusion.
    /// A solved case always keeps its original pair, even as time changes.
    var spokenReading: String {
        func observation(_ t:Int) -> String {
            "\(t) percent of flight time. " + flight.annotation(t)
        }
        var readings=[String]()
        if let cursor { readings.append(observation(cursor)) }
        if let pair {
            if resolved {
                if let overlay,overlay.pair != pair {
                    readings.append("Same position at " + observation(overlay.companion))
                }
                readings.append("Recorded. " + pair.finding)
            }
            else {
                for t in [pair.out,pair.back] where t != cursor {
                    readings.append(observation(t))
                }
            }
        } else if let anchor, anchor != cursor {
            readings.append("Holding " + observation(anchor))
        }
        return readings.isEmpty ? "At the plate" : readings.joined(separator: ". ")
    }

    @Environment(\.colorSchemeContrast) private var contrast
    var body: some View {
        let pair=overlay?.pair ?? self.pair
        let moved=overlay != nil && resolved && pair != self.pair
        VStack(spacing:3) {
            HStack {
                Text("From plate to turn · "+Flight.positionText(flight.reach))
                Spacer()
                if let pair {
                    Text((moved ? "Live · " : "")+pair.distance+" of gap").foregroundStyle(Color.sea)
                } else if let cursor {
                    if let anchor,anchor != cursor {
                        Text("Held \(anchor)%").foregroundStyle(Color.sea)
                    }
                    Text("Time \(cursor)%").foregroundStyle(Color.amber)
                } else {
                    Text("0.80 V  ·  Model")
                }
            }
            GeometryReader { geo in
                let w=max(1,geo.size.width-16)
                Canvas { context, size in
                    let bottom=size.height-5, height=max(1,bottom-6)
                    let mid=8+w/2
                    let faint=Color.white.opacity(contrast == .increased ? 0.6 : 0.25)
                    func xy(_ t:Double) -> CGPoint {
                        CGPoint(x:8+t*w,y:bottom-height*flight.position(t)/flight.reach)
                    }
                    func line(_ p:CGPoint,_ q:CGPoint,_ ink:Color,_ width:Double=1,_ dash:[CGFloat]=[]) {
                        var path=Path()
                        path.move(to:p)
                        path.addLine(to:q)
                        context.stroke(path,with:.color(ink),style:.init(lineWidth:width,dash:dash))
                    }
                    line(xy(0),xy(1),faint)
                    line(xy(0.5),CGPoint(x:mid,y:bottom),faint,1,[3,4])
                    for index in 0...1 {
                        var path=Path()
                        path.move(to:xy(Double(index)/2))
                        for j in 1...50 { path.addLine(to:xy(Double(index*50+j)/100)) }
                        context.stroke(path,with:.color(index==0 ? .sea : .amber),style:.init(lineWidth:2.5,lineCap:.round))
                    }
                    func mark(_ time:Int,_ active:Bool) {
                        let p=xy(Double(time)/100)
                        line(CGPoint(x:p.x,y:bottom),p,.white.opacity(0.55),1)
                        let other=[cursor,pair?.out,pair?.back,pair == nil ? anchor:nil]
                            .compactMap { $0 }.filter { $0 != time }
                        let gap=other.map { CGFloat(abs($0-time))*w/100 }.min() ?? 16
                        let r=min(active ? 5 : 4,max(1.2,gap/2-1.4))
                        let rect=CGRect(x:p.x-r,y:p.y-r,width:2*r,height:2*r)
                        let dot=time>50 ? Path(roundedRect:rect,cornerRadius:0.6) : Path(ellipseIn:rect)
                        context.fill(dot,with:.color(active ? .white : .ink))
                        context.stroke(dot,with:.color(time<50 ? .sea : .amber),lineWidth:2)
                    }
                    if moved,let saved=self.pair {
                        for t in [saved.out,saved.back] {
                            let p=xy(Double(t)/100)
                            line(CGPoint(x:p.x,y:bottom-5),CGPoint(x:p.x,y:bottom+3),.white.opacity(0.7),2)
                        }
                    }
                    if let pair {
                        line(xy(Double(pair.out)/100),xy(Double(pair.back)/100),.white,1.5,[4,3])
                        mark(pair.out,cursor == pair.out)
                        mark(pair.back,cursor == pair.back)
                    } else if let anchor,anchor != cursor {
                        mark(anchor,false)
                    }
                    if let cursor, cursor != pair?.out && cursor != pair?.back { mark(cursor,true) }
                }
                .contentShape(Rectangle())
                .gesture(DragGesture(minimumDistance:0)
                    .updating($tracing) { _,active,_ in active=true }
                    .onChanged { value in
                        guard let seek else { return }
                        let t=min(1,max(0,(value.location.x-8)/w))
                        let step=Int((t*100).rounded())
                        if !moving || cursor != step { seek(step) }
                        moving=true
                    }.onEnded { value in
                        let t=min(1,max(0,(value.location.x-8)/w))
                        stop?(Int((t*100).rounded()))
                        moving=false
                    })
                .onChange(of:tracing) { _,down in
                    if !down && moving { cancel?(); moving=false }
                }
            }.frame(height:51)
            HStack {
                Text(pair.map { "Out · \($0.out)%" } ?? "0% · Out").foregroundStyle(Color.sea)
                Spacer()
                Text("50% · Turn")
                Spacer()
                Text(pair.map { "\($0.back)% · Back" } ?? "Back · 100%").foregroundStyle(Color.amber)
            }
        }.font(.callout.monospacedDigit().weight(.medium))
            .foregroundStyle(Color.secondaryInk)
            .accessibilityElement(children:.ignore)
            .accessibilityLabel("Model distance against time. The turn is at half the flight time.")
            .accessibilityValue(spokenReading)
    }
}

/// Change one property of the light. Neither control adjusts the original
/// brake, the blue cutoff bracket, or the flight pinned by the learner.
struct LampBench: View {
    @Binding var lab: DarkMeter
    let announce:(String) -> Void
    @State var lamp=DarkMeter.Lamp.bright
    @State var wiring=false
    @State var replay:Int = 100
    private var frame: DarkMeter.LampPlayback? { lab.lampPlayback(lamp,at:replay) }
    @Environment(\.dismiss) private var dismiss
    private var recorded:DarkMeter.Observation? { lab.lampControl(lamp) }
    private var pair:PulseComparison? {
        guard let first=lab.shots.first,let recorded else { return nil }
        return PulseComparison(reference:first,test:recorded)
    }

    var body: some View {
        VStack(alignment:.leading,spacing:16) {
            HStack {
                Text(lab.quietMeter.map { "Could meter \($0.rawValue) be faulty?" } ?? "Could the other meter be broken?")
                    .font(.system(size:25,weight:.bold,design:.rounded))
                Spacer()
                if lab.quietMeter != nil {
                    Button {
                        wiring.toggle()
                        announce(wiring ? "Blue only. Swap the meter leads." : "Same brake. Compare two lamps.")
                    } label: {
                        Label(wiring ? "Test with light" : "Test with leads",
                              systemImage:wiring ? "lightbulb" : "arrow.left.arrow.right")
                    }
                    .keyboardShortcut("k",modifiers:.command)
                    .help("Switch between lamp and wiring tests. Both keep your readings.")
                }
                Button("Done") { dismiss() }.keyboardShortcut(.cancelAction)
            }
            if wiring,lab.quietMeter != nil {
                MeterWiring(lab:$lab,announce:announce)
            } else {
                lampTests
            }
        }.padding(24).frame(width:802,height:536).deskBackdrop()
            .font(.system(size:15)).monospacedDigit().foregroundStyle(Color.white)
            .preferredColorScheme(.dark).tint(.sea)
    }

    @ViewBuilder private var lampTests: some View {
            HStack(spacing:12) {
                Label("Brake   0.80 V",systemImage:"lock.fill").foregroundStyle(Color.secondaryInk)
                Spacer()
                Picker("Test lamp",selection:$lamp) {
                    Text("5× blue  ·  460 nm").tag(DarkMeter.Lamp.bright)
                    Text("1× UV  ·  260 nm").tag(DarkMeter.Lamp.ultraviolet)
                }.labelsHidden().pickerStyle(.segmented).frame(width:330)
                    .onChange(of:lamp) { _,_ in replay=100 }
            }.controlSize(.large)
            HStack(alignment:.top,spacing:17) {
                VStack(alignment:.leading,spacing:9) {
                    ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                        let tube=DarkMeter.Tube(channel:c,setting:.init(lamp:lamp,ticks:80),metal:lab.metal(c),
                                                measured:recorded?.hit(c),preview:false)
                        channel(tube)
                    }
                    if let frame {
                        HStack {
                            Text(frame.clockLabel).font(.callout.monospacedDigit()).frame(width:98,alignment:.leading)
                            Slider(value:Binding(get:{ Double(replay) },set:{ replay=Int($0.rounded()) }),in:0...100,step:1)
                                .accessibilityLabel("Replay both tubes on one clock")
                                .accessibilityValue(frame.accessibilityValue)
                                .help("Both tubes start together. The clock ends when the last flight ends.")
                        }
                    } else {
                        Text("Keep the brake fixed. Predict which meters will light up.")
                            .foregroundStyle(Color.secondaryInk)
                    }
                }.frame(maxWidth:.infinity)
                VStack(alignment:.leading,spacing:12) {
                    if let pair {
                        RecordedSignals(pair:pair).font(.callout)
                        Divider()
                        if lamp == .ultraviolet {
                            timing
                        } else {
                            Text("Two dark meters again.").font(.headline).foregroundStyle(Color.amber)
                            Text("A brighter blue beam sent more photons. Try changing their individual energy instead.")
                            Button("Rewind the model") { replay=25 }
                                .disabled(replay == 25).buttonStyle(.borderless).foregroundStyle(Color.sea)
                        }
                    } else {
                        Label("Original pulse",systemImage:"lock.fill").foregroundStyle(Color.sea)
                        Text("460 nm  ·  1×  ·  0.80 V").font(.headline.monospacedDigit())
                        HStack {
                            Label("A  Dark",systemImage:"0.circle")
                            Spacer()
                            Label("B  Dark",systemImage:"0.circle")
                        }
                        Divider()
                        Text("One change").font(.headline)
                        Text(lamp == .bright ? "Send more blue photons in the same time." : "Keep the photon rate. Change only the wavelength.")
                        Text("A signal from the silent tube would rule out a dead meter.")
                            .foregroundStyle(Color.secondaryInk)
                        Spacer()
                        Button("Pulse both tubes") {
                            if let row=lab.checkMeters(with:lamp) {
                                replay=100
                                announce(row.summary)
                            }
                        }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
                    }
                }.frame(width:315,alignment:.leading).padding(17).panel(16)
            }
    }

    private var timing: some View {
        let candidate=lab.singleArrival(at:replay)
        let saved=lab.arrivalNote
        let atPin=saved?.percent == replay
        return VStack(alignment:.leading,spacing:8) {
            Text("Did they arrive together?").font(.headline).foregroundStyle(Color.sea)
            if let candidate {
                Text(atPin ? "Sodium needs less energy to release an electron. Its electron starts faster." :
                    "Only \(candidate.first.rawValue) has arrived. Keep this frame to explain the two signals.")
            } else {
                Text(replay == 100 ? "Both meters lit under UV. Rewind and find a moment with just one arrival." :
                     "Neither has reached the collector yet. Move the clock forward.")
            }
            HStack {
                if let saved, !atPin {
                    Button("View \(saved.percent)%") { replay=saved.percent }
                        .accessibilityLabel("View \(saved.percent) percent, pinned in my evidence")
                } else {
                    Button("Rewind") { replay=25 }
                        .disabled(replay == 25)
                }
                Spacer()
                Button {
                    if lab.pinArrival(at:replay),let note=lab.arrivalNote {
                        announce("Saved in My evidence. " + note.finding)
                    }
                } label: {
                    Label(atPin ? "Saved" : saved == nil ? "Pin frame" : "Replace pin",
                          systemImage:atPin ? "checkmark" : "pin")
                }
                .disabled(candidate == nil || atPin)
                .help("Save a model frame with just one arrival in My evidence")
            }.controlSize(.regular)
        }
    }

    private func channel(_ tube:DarkMeter.Tube) -> some View {
        let metal=tube.metal?.rawValue ?? "Plate"
        let sample=frame?[tube.channel]
        let summary=sample.map { "Model · " + $0.summary } ?? "Awaiting pulse"
        let result=tube.measured == nil ? tube.meter : "Recorded · " + tube.meter
        return VStack(alignment:.leading,spacing:4) {
            HStack {
                Text(tube.channel.rawValue+"  ·  "+metal).fontWeight(.semibold)
                Spacer()
                Text(result).foregroundStyle(tube.measured == true ? Color.sea : Color.secondaryInk)
            }
            GeometryReader { geometry in
                VacuumTube(tube:tube,phase:1,scrub:nil,camera:.section,viewSize:geometry.size,probeTime:sample?.progress)
            }
            Text(summary).font(.system(size:13,weight:.medium)).foregroundStyle(Color.secondaryInk)
        }.padding(12).panel(16)
            .accessibilityElement(children:.ignore)
            .accessibilityLabel(tube.channel.rawValue+" "+metal+". "+result+". "+summary)
    }
}
