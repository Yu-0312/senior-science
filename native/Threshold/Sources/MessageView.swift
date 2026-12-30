import SwiftUI

/// Re-use the measured phototube responses to paint a one-bit display.
struct MessageView: View {
    @Binding var draft: LightMessage
    let data: LightMessage.Calibration
    let pinned: LightMessage.Note?
    let pin: () -> Void
    let close: () -> Void
    @State private var stroke: LightMessage.Stroke?
    @State var sweep=LightMessage.Sweep()
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var scene
    private var playing:Bool { sweep.running && !still && scene == .active }
    private var cell:Int { sweep.cursor ?? draft.cursor }
    private var output:UInt64 { frame.received & sweep.mask }
    private var sweepLabel:String {
        if still { return sweep.cursor==63 ? "Reset" : "Next row" }
        return sweep.running ? "Pause" : sweep.complete ? "Read" : "Resume"
    }
    @FocusState private var editing: Bool
    @FocusState private var tracing: Bool
    private var frame: LightMessage.Frame { draft.frame(data) }
    private var saved: Bool { pinned != nil && pinned == draft.snapshot(data) }
    private var violet: Color { Beacon.Pulse.Source.violet.ink }

    private func inspect(_ i:Int) {
        sweep.inspect(i)
        draft.select(i)
    }
    private func moveProbe(_ by:Int) {
        inspect(min(63,max(0,cell+by)))
    }

    var body: some View {
        VStack(alignment:.leading,spacing:13) {
            HStack(spacing:10) {
                Image(systemName:"square.grid.3x3.fill").foregroundStyle(Color.sea)
                Text("A picture made of light").font(.system(size:24,weight:.bold,design:.rounded))
                Spacer()
                Button("Done",action:close).keyboardShortcut(.cancelAction)
            }.controlSize(.large)
            Text("Each pixel sends one flash. The display lights up when at least one electron reaches the collector.")
                .foregroundStyle(Color.secondaryInk)
            HStack(alignment:.top,spacing:22) {
                VStack(alignment:.leading,spacing:9) {
                    HStack {
                        Text("Send").font(.headline)
                        Spacer()
                        Text("◆ \(data.wavelength) nm").foregroundStyle(violet)
                        Text("▪ 460 nm").foregroundStyle(Color.cyan)
                    }
                    editor
                    HStack(spacing:13) {
                        Button("Heart") { draft.replace(with:LightMessage.heart) }
                        Button("Wave") { draft.replace(with:LightMessage.wave) }
                        Button("Clear") { draft.replace(with:0) }
                        Spacer()
                        Button("Undo") { draft.restore() }
                            .keyboardShortcut("z",modifiers:.command).disabled(draft.undo.isEmpty)
                    }.buttonStyle(.borderless).foregroundStyle(Color.sea)
                }.frame(width:246)
                VStack(alignment:.leading,spacing:9) {
                    HStack {
                        Button {
                            sweep.toggle(manual:still)
                        } label: {
                            Label(sweepLabel,systemImage:still ? "arrow.down.to.line" : sweep.running ? "pause.fill" : "play.fill")
                        }.buttonStyle(.borderless).font(.headline).foregroundStyle(Color.sea)
                            .keyboardShortcut("r",modifiers:[])
                            .help("Read the light message one pulse at a time (R)")
                        Spacer()
                        Text("\(output.nonzeroBitCount) / \(sweep.shown) lit").foregroundStyle(Color.sea)
                    }
                    MessageArray(bits:output,cursor:cell)
                        .frame(width:246,height:246)
                        .contentShape(Rectangle())
                        .gesture(DragGesture(minimumDistance:0).onChanged { event in
                            if let i=LightMessage.cell(x:event.location.x,y:event.location.y,size:246) {
                                tracing=true
                                inspect(i)
                            }
                        })
                        .focusable().focused($tracing)
                        .onKeyPress(keys:[.leftArrow,.rightArrow,.upArrow,.downArrow,.space]) { key in
                            switch key.key {
                            case .leftArrow: moveProbe(-1)
                            case .rightArrow: moveProbe(1)
                            case .upArrow: moveProbe(-8)
                            case .downArrow: moveProbe(8)
                            case .space:
                                if !key.phase.contains(.repeat) { sweep.toggle(manual:still) }
                            default: return .ignored
                            }
                            return .handled
                        }
                        .help("Select a pixel or use the arrow keys to trace a flash. Space reads or pauses.")
                        .accessibilityElement(children:.ignore)
                        .accessibilityLabel("Receiver. "+frame.spokenProgress(sweep))
                        .accessibilityValue(frame.spokenProbe(cell))
                        .accessibilityHint("Move through the received flashes. During a read, moving pauses the shutter.")
                        .accessibilityAdjustableAction { change in
                            switch change {
                            case .increment: moveProbe(1)
                            case .decrement: moveProbe(-1)
                            @unknown default: break
                            }
                        }
                        .accessibilityAction(named:Text(sweepLabel)) { sweep.toggle(manual:still) }
                    HStack {
                        Text(frame.row.voltage).foregroundStyle(Color.sea)
                        Spacer()
                        Text(LightMessage.electronCount(frame.electrons(through:sweep))).foregroundStyle(Color.secondaryInk)
                    }
                }.frame(width:246)
                VStack(alignment:.leading,spacing:10) {
                    Text("Blue background").font(.headline)
                    Picker("Photons per blue pixel",selection:$draft.bright) {
                        Text("1 photon").tag(false)
                        Text("5 photons").tag(true)
                    }.pickerStyle(.segmented).labelsHidden()
                    Text("1 photon per violet pixel")
                        .font(.callout).foregroundStyle(Color.secondaryInk)
                        .fixedSize(horizontal:false,vertical:true)
                    Divider()
                    Text(frame.probe(cell)).font(.system(size:14,weight:.semibold,design:.monospaced))
                        .foregroundStyle(draft.painted(cell) ? violet : Color.cyan)
                    Text(sweep.complete ? frame.caption : "Predicted counts from your voltage test. Read left to right, row by row.")
                        .font(.headline).foregroundStyle(Color.sea)
                        .fixedSize(horizontal:false,vertical:true)
                    Text(sweep.complete ? "Paint on the left. Select a pixel on the right to check it." :
                              "Drag on the receiver to rewind or skip ahead.")
                        .font(.callout).foregroundStyle(Color.secondaryInk)
                        .fixedSize(horizontal:false,vertical:true)
                    Spacer(minLength:0)
                    if sweep.complete {
                        Button(action:pin) {
                            Label(saved ? "Pinned" : pinned == nil ? "Pin to report" : "Replace in report",
                                  systemImage:saved ? "checkmark" : "pin.fill")
                        }.buttonStyle(ChoiceStyle(primary:true))
                            .disabled(draft.snapshot(data) == nil || saved)
                            .help("Choose a voltage that preserves the pattern, then pin it to the report.")
                    } else {
                        Button { sweep=LightMessage.Sweep() } label: {
                            Label("Show all 64",systemImage:"square.grid.3x3")
                        }.buttonStyle(ChoiceStyle(primary:false))
                            .help("Finish the read and see all 64 predictions.")
                    }
                }.padding(13).frame(width:210,height:306,alignment:.topLeading).panel(16)
            }
            Divider()
            HStack {
                Text("Which voltages keep the picture intact?").font(.headline)
                Spacer()
                Text("From your scans and supply test").font(.callout).foregroundStyle(Color.secondaryInk)
            }
            HStack(spacing:8) {
                ForEach(LightMessage.Stop.allCases,id:\.self) { stop in
                    voltage(stop)
                }
            }
        }.monospacedDigit().font(.system(size:15)).foregroundStyle(.white)
            .tint(.sea).padding(.horizontal,22).padding(.vertical,18)
            .frame(width:792,height:532).deskBackdrop().preferredColorScheme(.dark)
            .onChange(of:draft.bright) { sweep=LightMessage.Sweep() }
            .onChange(of:still) { sweep=LightMessage.Sweep() }
            .task(id:playing) {
                guard playing else { return }
                while sweep.running {
                    do { try await Task.sleep(for:.milliseconds(90)) }
                    catch { return }
                    if Task.isCancelled { return }
                    sweep.advance()
                }
            }
    }

    private func voltage(_ stop: LightMessage.Stop) -> some View {
        let selected=draft.stop == stop
        let label=data[stop].voltage
        return Button {
            sweep=LightMessage.Sweep()
            draft.stop=stop
        } label: {
            HStack {
                Text(stop.name)
                Spacer()
                Text(label).bold()
            }.frame(maxWidth:.infinity,minHeight:42).padding(.horizontal,12)
                .foregroundStyle(selected ? Color.ink : .white)
                .background(selected ? Color.sea : Color.surface,in:RoundedRectangle(cornerRadius:10))
                .contentShape(Rectangle())
        }.buttonStyle(.plain)
            .keyboardShortcut(KeyEquivalent(Character(String(stop.rawValue+1))),modifiers:[])
            .accessibilityLabel(stop.name+" · "+label)
            .accessibilityValue(draft.frame(data,at:stop).caption)
            .accessibilityAddTraits(selected ? .isSelected : [])
            .help(stop.name+" · "+label+" ("+String(stop.rawValue+1)+")")
    }

    private var editor: some View {
        MessageArray(bits:draft.ink,input:true,cursor:cell)
            .frame(width:246,height:246).contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance:0)
                .onChanged { event in
                    guard let next=LightMessage.cell(x:event.location.x,y:event.location.y,size:246) else { return }
                    sweep=LightMessage.Sweep()
                    editing=true
                    if var current=stroke {
                        draft.drag(&current,to:next)
                        stroke=current
                    } else {
                        stroke=draft.begin(next)
                    }
                }
                .onEnded { _ in stroke=nil })
            .focusable().focused($editing)
            .help("Use the arrow keys to move and Space to change the selected pixel.")
            .onChange(of:draft.ink) { sweep=LightMessage.Sweep() }
            .onKeyPress(keys:[.leftArrow,.rightArrow,.upArrow,.downArrow,.space]) { key in
                sweep=LightMessage.Sweep()
                switch key.key {
                case .leftArrow: draft.move(-1,0)
                case .rightArrow: draft.move(1,0)
                case .upArrow: draft.move(0,-1)
                case .downArrow: draft.move(0,1)
                case .space:
                    if !key.phase.contains(.repeat) { _=draft.begin(draft.cursor) }
                default: return .ignored
                }
                return .handled
            }
            // Keep the keyboard cursor on the sender. Representing the
            // whole board as a single replacement Grid lets the last cell
            // claim focus even when the pointer is in a different row.
            .accessibilityElement(children:.contain)
            .accessibilityLabel("Sender")
            .accessibilityValue(frame.spokenProbe(draft.cursor))
            .accessibilityHint("Use the arrow keys to move and Space to change a pixel.")
            .accessibilityChildren {
                Grid {
                    ForEach(0..<8,id:\.self) { row in
                        GridRow {
                            ForEach(0..<8,id:\.self) { col in
                                accessibleCell(8*row+col)
                            }
                        }
                    }
                }
            }
    }

    private func accessibleCell(_ i:Int) -> some View {
        return Button("Row \(i/8+1), column \(i%8+1)") {
            sweep=LightMessage.Sweep()
            _=draft.begin(i)
        }
            .accessibilityAddTraits(draft.cursor==i ? .isSelected : [])
            .accessibilityValue(frame.spokenProbe(i))
            .accessibilityHint("Switch color")
    }
}

/// The left panel uses diamonds and squares to distinguish colors. The
/// receiver is monochrome, so it cannot infer photon color from a hit.
struct MessageArray: View {
    let bits: UInt64
    var input=false
    var cursor:Int?
    var body: some View {
        Canvas { c,size in
            let u=min(size.width,size.height)/8
            for i in 0..<64 {
                let on=(bits & (UInt64(1)<<i)) != 0
                let box=CGRect(x:CGFloat(i%8)*u,y:CGFloat(i/8)*u,width:u,height:u)
                let base=box.insetBy(dx:u*0.06,dy:u*0.06)
                let cell=Path(roundedRect:base,cornerRadius:u*0.2)
                c.fill(cell,with:.color(Color.white.opacity(0.065)))
                if input {
                    let tint=on ? Beacon.Pulse.Source.violet.ink : .cyan
                    if on {
                        c.fill(cell,with:.color(tint.opacity(0.17)))
                        var diamond=Path()
                        diamond.move(to:CGPoint(x:box.midX,y:box.minY+u*0.18))
                        diamond.addLine(to:CGPoint(x:box.maxX-u*0.18,y:box.midY))
                        diamond.addLine(to:CGPoint(x:box.midX,y:box.maxY-u*0.18))
                        diamond.addLine(to:CGPoint(x:box.minX+u*0.18,y:box.midY))
                        diamond.closeSubpath()
                        c.fill(diamond,with:.color(tint))
                    } else {
                        c.fill(Path(roundedRect:box.insetBy(dx:u*0.345,dy:u*0.345),cornerRadius:u*0.05),
                               with:.color(tint))
                    }
                } else if on {
                    let lamp=Path(ellipseIn:box.insetBy(dx:u*0.13,dy:u*0.13))
                    c.fill(cell,with:.color(Color.sea.opacity(0.17)))
                    c.fill(lamp,with:.radialGradient(Gradient(colors:[.white,.sea,Color(rgb:0x26a799)]),
                                                   center:CGPoint(x:box.midX,y:box.midY),startRadius:0,endRadius:u*0.4))
                }
                if cursor == i { c.stroke(cell,with:.color(.white),lineWidth:2) }
            }
        }.background(Color.ink,in:RoundedRectangle(cornerRadius:12))
    }
}

struct MessageEvidence: View {
    let note: LightMessage.Note
    var compact=false
    var body: some View {
        VStack(alignment:.leading,spacing:9) {
            if !compact { Text("My light message").font(.headline) }
            Text("Model from recorded counts · Blue \(note.frames[0].bright ? 5 : 1)× · Violet 1×")
                .font(.callout).foregroundStyle(Color.secondaryInk)
            HStack {
                ForEach(note.frames,id:\.row.id) { frame in
                    VStack(spacing:4) {
                        MessageArray(bits:frame.received).frame(width:compact ? 68:93,height:compact ? 68:93)
                        Text(frame.row.voltage).font(.callout.weight(.semibold))
                        Text("\(frame.lit) lit").font(.caption).foregroundStyle(Color.secondaryInk)
                    }.frame(maxWidth:.infinity)
                }
            }
        }.padding(16).background(Color.surface,in:RoundedRectangle(cornerRadius:17))
            .accessibilityElement(children:.ignore).accessibilityLabel(note.summary)
    }
}
