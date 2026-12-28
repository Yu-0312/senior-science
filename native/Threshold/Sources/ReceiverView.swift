import SwiftUI

/// A transfer task. Unmeasured dial positions remain blank, even while scrubbing.
struct ReceiverView: View {
    @Binding var lab: DarkMeter
    let copy: () -> Void
    let copied: Bool
    let announce: (String) -> Void
    private var r: Beacon { lab.receiver }
    private var final: Bool { r.step == .finished }
    private var balancing: Bool { r.drift != nil }
    private var title: String {
        switch r.step {
        case .separate: "Find the beacon."
        case .ceiling: "Where does it fade?"
        case .balance: "Steady the signal."
        case .finished: "Signal recovered."
        }
    }
    private func move(_ ticks: Int) { lab.receiver.move(ticks) }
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
                readout
                control
            }
            VStack(alignment:.leading,spacing:12) {
                HStack {
                    Text(final ? "FIELD REPORT" : "05    RECEIVER").tracking(1.2)
                    Spacer()
                    Text("\(r.scans.count) SCANS")
                }.font(.system(size:12,weight:.bold)).foregroundStyle(Color.sea)
                Text(title).font(.system(size:24,weight:.bold,design:.rounded))
                    .fixedSize(horizontal:false,vertical:true)
                ScrollView {
                    VStack(alignment:.leading,spacing:12) {
                        lesson
                        if !balancing && !r.scans.isEmpty {
                            Divider()
                            Text("Replay a scan").font(.headline)
                            ForEach(r.scans.sorted(by:{ $0.ticks < $1.ticks })) { scan in
                                Button { move(scan.ticks) } label: {
                                    HStack {
                                        Text(scan.voltage).monospacedDigit()
                                        Spacer()
                                        Text(scan.signal.rawValue)
                                        Image(systemName:"arrow.uturn.backward.circle")
                                    }.padding(.vertical,4).contentShape(Rectangle())
                                }.buttonStyle(.plain)
                                    .foregroundStyle(r.current==scan ? Color.sea : Color.secondaryInk)
                                    .accessibilityLabel("Replay " + scan.summary)
                            }
                        }
                    }.frame(maxWidth:.infinity,alignment:.leading).padding(3)
                }.id(r.step)
                action
                Button("Back to the tubes") { lab.tuning=false }
                    .buttonStyle(.borderless).controlSize(.large)
            }.frame(width:302).padding(20).background(Color.surface,in:RoundedRectangle(cornerRadius:20))
        }
    }

    @ViewBuilder private var lesson: some View {
        switch r.step {
        case .separate:
            Text("Two faint violet flashes hide among six blue ones. All hit sodium. Blue arrives in packets of 1 or 5 photons. Each violet flash brings just 1.")
            Text("You predicted a " + (lab.prediction == true ? "higher" : "matching") + " stopping voltage for brighter blue.")
                .foregroundStyle(Color.secondaryInk)
            Text("Scan both ends of your blue bracket. Can one click silence both blue levels and keep violet?")
                .foregroundStyle(Color.sea)
            HStack {
                ForEach([lab.low,lab.high],id:\.self) { t in
                    Button { move(t) } label: {
                        Label(DarkMeter.volts(t),systemImage:r.scans.contains(where:{$0.ticks==t}) ? "checkmark.circle" : "scope")
                    }.controlSize(.large).help("Set the voltage, then scan")
                }
            }
        case .ceiling:
            Text("At "+DarkMeter.volts(lab.low)+" the blue counts were 1 and 5. At "+DarkMeter.volts(lab.high)+" both fell to zero. Five times the rate leaves the stopping voltage unchanged.")
            Text("Violet still gets through. Find two neighboring settings where the last two pulses disappear.").foregroundStyle(Color.sea)
            if let lower=r.lastClear,let upper=r.firstDark {
                Text(DarkMeter.volts(lower)+" < Vₛ ≤ "+DarkMeter.volts(upper)).bold().monospacedDigit()
            } else {
                Text("First find a brake strong enough to stop violet.").foregroundStyle(Color.secondaryInk)
            }
        case .balance:
            Text("Choose a voltage that keeps only violet even if the power supply drifts up or down.")
            if let d=r.drift {
                Text("Supply drift   ± "+DarkMeter.volts(d)).bold().foregroundStyle(Color.sea)
            }
            if let stress=r.stress { Text(stress.feedback).foregroundStyle(Color.orange) }
            else { Text("Fit the white outline inside the green range you measured.").foregroundStyle(Color.secondaryInk) }
        case .finished:
            Text("Pulses "+r.channelList+" survived. Six blue flashes disappeared, even the ones five times stronger.")
            Text(lab.prediction == true ? "You expected a higher stopping voltage. Both blue intensities stopped at the same boundary." : "Your prediction held. The blue boundary stayed put.").foregroundStyle(Color.sea)
            Text("Each violet photon carried more energy. It gave a single electron enough to cross the gap.")
            if let stress=r.stress { Text(stress.feedback).foregroundStyle(Color.secondaryInk) }
        }
    }

    @ViewBuilder private var action: some View {
        if final {
            Button(action:copy) {
                Label(copied ? "Copied" : "Copy field report",systemImage:"doc.on.doc")
            }.buttonStyle(ChoiceStyle(primary:true))
        } else {
            Button(action:record) {
                Label(balancing ? "Test both extremes" : "Scan at "+DarkMeter.volts(r.ticks),
                      systemImage:balancing ? "arrow.left.and.right" : "waveform.path")
            }.buttonStyle(ChoiceStyle(primary:true))
                .disabled(balancing ? r.stress != nil : r.current != nil)
                .keyboardShortcut(.defaultAction)
        }
    }

    private var readout: some View {
        VStack(alignment:.leading,spacing:10) {
            HStack {
                Text("Sodium").bold()
                Spacer()
                Label("460 nm",systemImage:"square.fill").foregroundStyle(Color.cyan)
                Label("\(r.wavelength) nm",systemImage:"diamond.fill").foregroundStyle(Color(red:0.79,green:0.68,blue:1))
            }.font(.callout)
            if balancing {
                trace(r.stress?.lower,"Lower extreme")
                trace(r.stress?.upper,"Upper extreme")
            } else {
                let reference = r.scans.last(where:{$0.ticks != r.ticks})
                trace(reference,"Previous scan")
                trace(r.current,"Current setting")
            }
            Text("Electrons per pulse   ·   Gray 1 = source unknown")
                .font(.callout).foregroundStyle(Color.secondaryInk)
        }.padding(16).frame(maxWidth:.infinity,maxHeight:.infinity)
            .background(Color.surface,in:RoundedRectangle(cornerRadius:18))
    }
    private func trace(_ sample: Beacon.Scan?,_ label:String) -> some View {
        VStack(alignment:.leading,spacing:6) {
            HStack(spacing:7) {
                Text(label).fontWeight(.medium)
                Spacer()
                if let sample {
                    Text(sample.voltage).monospacedDigit().bold()
                    Text(sample.signal.rawValue).foregroundStyle(sample.signal.tint)
                } else {
                    Text(balancing ? "Awaiting test" : "No reading").foregroundStyle(Color.secondaryInk)
                }
            }.font(.callout).lineLimit(1).minimumScaleFactor(0.85)
            HStack(spacing:7){
                ForEach(0..<8,id:\.self){ i in
                    let count=sample?.counts[i]
                    let clean = sample?.signal == .clear
                    // A single detection in a mixed scan cannot identify the source.
                    let color: Color = clean ? Color(red:0.79,green:0.68,blue:1)
                        : (count == 5 ? Color.cyan : Color.secondaryInk)
                    VStack(spacing:2) {
                        HStack(spacing:3) {
                            if clean && count == 1 {
                                Image(systemName:"diamond.fill").font(.system(size:8)).foregroundStyle(color)
                            }
                            Text(count.map(String.init) ?? "·").font(.callout.monospacedDigit().bold())
                        }
                        GeometryReader { geo in
                            ZStack(alignment:.bottom) {
                                RoundedRectangle(cornerRadius:5).fill(Color.white.opacity(0.05))
                                if let count {
                                    RoundedRectangle(cornerRadius:4).fill(count>0 ? color : Color.secondaryInk.opacity(0.5))
                                        .frame(height:max(2,geo.size.height*CGFloat(count)/5))
                                }
                            }
                        }.frame(minHeight:18)
                        Text(String(i+1)).font(.caption.monospacedDigit()).foregroundStyle(Color.secondaryInk)
                    }.frame(maxWidth:.infinity)
                }
            }
        }.padding(10).background(Color.ink,in:RoundedRectangle(cornerRadius:12))
            .accessibilityElement(children:.ignore).accessibilityLabel(label + ". " + (sample?.summary ?? "No measurement"))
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
            EvidenceStrip(receiver:r)
            if !final {
                Slider(value:Binding(get:{Double(r.ticks)},set:{move(Int($0.rounded()))}),in:0...80,step:1)
                    .accessibilityLabel("Voltage in hundredths of a volt").accessibilityValue(DarkMeter.volts(r.ticks))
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
        }.padding(16).background(Color.surface,in:RoundedRectangle(cornerRadius:18))
    }
}

private extension Beacon.Signal {
    var tint: Color {
        switch self { case .noise: .cyan; case .clear: .sea; case .dark: .orange }
    }
}

private struct EvidenceStrip: View {
    let receiver: Beacon
    var body: some View {
        Canvas { context,size in
            let x: (Int)->CGFloat = { 5+(size.width-10)*CGFloat($0)/80 }
            let y=size.height/2
            context.fill(Path(CGRect(x:5,y:y-1,width:size.width-10,height:2)),with:.color(.white.opacity(0.26)))
            if let span=receiver.span {
                context.fill(Path(CGRect(x:x(span.lowerBound),y:y-5,width:x(span.upperBound)-x(span.lowerBound),height:10)),with:.color(.sea.opacity(0.55)))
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
