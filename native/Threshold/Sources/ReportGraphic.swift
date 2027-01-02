import SwiftUI
import UniformTypeIdentifiers

/// A local preview. Selecting text or scrolling through the complete log
/// never exports a reading. Copy and Save PDF require separate user actions.
struct FieldReportSheet: View {
    let lab: DarkMeter
    let copied: Bool
    let copy: () -> Void
    var copyFailed = false
    @State var log = false
    @State private var document:ReportPDF?
    @State private var exporting=false
    @State private var exportFailed=false
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing:0) {
            HStack(spacing:14) {
                Label("My report",systemImage:"doc.text").font(.title3.weight(.semibold))
                Spacer()
                Picker("View",selection:$log) {
                    Text("Findings").tag(false)
                    Text("Full log").tag(true)
                }.labelsHidden().pickerStyle(.segmented).frame(width:169)
                Button(action:copy) {
                    Label(copied ? "Copied" : "Copy",systemImage:copied ? "checkmark" : "doc.on.doc")
                }.keyboardShortcut("c",modifiers:[.command,.shift])
                    .help("Copy an image of your findings and the full text log (⇧⌘C)")
                Button("Save PDF…") {
                    document=ReportPDF(lab:lab)
                    if document == nil { exportFailed=true } else { exporting=true }
                }
                .keyboardShortcut("s", modifiers:.command)
                .help("Save the flight plot and full log for printing (⌘S)")
                Button("Done") { dismiss() }.keyboardShortcut(.defaultAction)
            }.controlSize(.large).padding(.horizontal,20).padding(.vertical,13)
            if copyFailed {
                Label("Couldn't copy. Select Full log to copy the text, or try again.", systemImage: "exclamationmark.triangle")
                    .font(.callout).foregroundStyle(Color.amber).padding(.bottom,10)
            }
            Divider()
            ScrollView {
                if log {
                    LazyVStack(alignment:.leading,spacing:13) {
                        ForEach(Array(lab.report.components(separatedBy:"\n").enumerated()),id:\.offset) { _,line in
                            Text(line).textSelection(.enabled).fixedSize(horizontal:false,vertical:true)
                        }
                    }.monospacedDigit().padding(30).frame(width:600)
                } else {
                    ReportGraphic(lab:lab)
                }
            }.id(log).frame(maxWidth:.infinity).background(Color.ink)
        }.frame(width:650,height:520).deskBackdrop()
            .fileExporter(isPresented:$exporting,document:document,contentType:.pdf,
                          defaultFilename:"Threshold – The dark meter") { result in
                document=nil
                if case .failure(let error)=result, (error as? CocoaError)?.code != .userCancelled {
                    exportFailed=true
                }
            }
            .alert("Couldn’t save the PDF",isPresented:$exportFailed) {
                Button("OK",role:.cancel) {}
            } message: {
                Text("Your log is still here. Choose another location or copy your findings.")
            }
            .font(.system(size:15)).foregroundStyle(.white).tint(.sea).preferredColorScheme(.dark)
    }
}

/// Draw the same observations used by the live instruments. An optional pin
/// keeps its own two measured voltages even after the interval gets narrower.
struct ReportGraphic: View {
    let lab: DarkMeter
    private var condensed: Bool {
        let extras=[lab.evidence != nil, lab.sensorNote != nil, lab.recordedPair != nil, lab.messageNote != nil, lab.sketch != nil, !lab.leadTests.isEmpty].filter { $0 }.count
        return extras >= 3 || (lab.receiver.stress?.passed == true && extras >= 2)
    }

    var body: some View {
        VStack(alignment: .leading,spacing:fullPage ? 5 : condensed ? 7 : 12) {
            HStack {
                Label("THRESHOLD    /    DARK METER",systemImage:"waveform.path")
                Spacer()
                Text((lab.leadTests.isEmpty ? "ALL PULSES" : "MAIN PULSES") + "  ·  \(lab.shots.count)")
            }.font(.headline.monospaced()).foregroundStyle(Color.sea)
            HStack(spacing:12) {
                Text("Two kinds of zero.").font(.system(size:32,weight:.bold,design:.rounded))
                    .fixedSize(horizontal:true,vertical:true)
                if let source=DarkMeter.Channel.allCases.first(where:{ lab.metal($0) == .sodium }) {
                    // The opening 0.80 V pulse stays fixed even if the dial
                    // is moved after the receiver task is finished.
                    GeometryReader { geometry in
                        let opening=DarkMeter.Tube(channel:source,setting:.init(),metal:.sodium,measured:false,preview:false)
                        VacuumTube(tube:opening,phase:0.390625,scrub:50,camera:.section,viewSize:geometry.size)
                    }
                }
            }.frame(height:condensed ? 38:58)
            Text(lab.controlFinding).fixedSize(horizontal:false,vertical:true)
            Text("Model · "+lab.inference)
                .fixedSize(horizontal:false,vertical:true)
            results
            if let note=lab.evidence {
                if condensed {
                    Label(note.finding,systemImage:"arrow.left.arrow.right")
                        .fixedSize(horizontal:false,vertical:true)
                } else { passage(note) }
            }
            if let sketch=lab.sketchSummary {
                Label(sketch,systemImage:"pencil.and.ruler").font(.callout.monospacedDigit())
                    .fixedSize(horizontal:false,vertical:true)
            }
            if let finding=lab.leadFinding {
                if condensed {
                    Label(swaps,systemImage:"arrow.triangle.swap")
                        .font(.callout).fixedSize(horizontal:false,vertical:true)
                } else { wiringCheck(finding) }
            }
            if let check=lab.lampFinding {
                Label(check,systemImage:"lightbulb.max").font(.callout).foregroundStyle(Color.sea)
                    .fixedSize(horizontal:false,vertical:true)
            }
            if let note=lab.arrivalNote {
                Label(note.finding,systemImage:"clock")
                    .font(.callout).fixedSize(horizontal:false,vertical:true)
            }
            if let note=lab.sensorNote {
                if condensed { compactSensor(note) }
                else { SensorEvidence(note:note) }
            }
            if let comparison=lab.recordedPair {
                VStack(alignment:.leading,spacing:condensed ? 4 : 8) {
                    Label("My comparison",systemImage:"pin.fill").font(.headline)
                    if condensed {
                        Text(comparison.reference.summary)
                        Text(comparison.test.summary)
                    } else {
                        RecordedSignals(pair:comparison)
                            .accessibilityElement(children:.ignore).accessibilityLabel(comparison.summary)
                    }
                    Text(comparison.difference + ". " + comparison.observed)
                        .fixedSize(horizontal:false,vertical:true)
                        .foregroundStyle(Color.sea)
                }.frame(maxWidth:.infinity,alignment:.leading)
            .padding(.horizontal,16).padding(.vertical,fullPage ? 6 : condensed ? 9 : 11)
            .background(Color.surface,in:RoundedRectangle(cornerRadius:17))
            }
            if let pair=lab.pair {
                if let pinned=lab.pinned { flight(pinned) }
                else if !condensed { flight(FlightPair.Note(pair:pair,time:0.5)) }
            }
            if let stress=lab.receiver.stress,stress.passed,let drift=lab.receiver.drift {
                signal(stress,drift)
                if let note=lab.messageNote { MessageEvidence(note:note,compact:condensed) }
            }
        }
        .monospacedDigit().padding(.horizontal,30).padding(.vertical,fullPage ? 14 : 20).frame(width:600).foregroundStyle(Color.white).background(Color.ink)
    }

    private func compactSensor(_ note:GateComparison) -> some View {
        VStack(alignment:.leading,spacing:5) {
            HStack {
                Label("Sensor at "+note.sensor.positionText+" of gap",systemImage:"scope")
                Spacer()
                Text("Turn at "+note.sensor.turnText).foregroundStyle(Color.secondaryInk)
            }.font(.headline)
            ForEach(note.rows) { row in
                Text(row.label).fixedSize(horizontal:false,vertical:true)
            }
            Text(note.comparison).font(.callout).foregroundStyle(Color.secondaryInk)
            Text(note.finding).foregroundStyle(Color.sea)
        }.padding(.horizontal,16).padding(.vertical,10)
            .frame(maxWidth:.infinity,alignment:.leading)
            .background(Color.surface,in:RoundedRectangle(cornerRadius:17))
            .accessibilityElement(children:.ignore).accessibilityLabel(note.summary)
    }
    /// The channel columns in the main table identify tubes. Keep the
    /// wiring check separate so a meter never gets labelled as a metal.
    private var swaps:String {
        let parts=DarkMeter.LeadTest.Brake.allCases.compactMap { brake -> String? in
            guard let r=lab.leadResult(brake) else { return nil }
            let result=r.a ? "tube B lit meter A" : r.b ? "tube A lit meter B" : "both dark"
            return brake.label + " " + result
        }
        return "Crossed leads  ·  " + parts.joined(separator:"  ·  ")
    }

    private var fullPage: Bool {
        condensed && lab.sketch != nil && lab.receiver.stress?.passed == true
    }

    private func wiringCheck(_ finding:String) -> some View {
        VStack(alignment:.leading,spacing:condensed ? 3 : 6) {
            HStack {
                Label("Lead test  ·  460 nm  ·  1×",systemImage:"arrow.triangle.swap")
                    .fixedSize()
                Spacer()
                Text("Straight").frame(width:126)
                Text("Crossed").frame(width:126)
            }.font(.headline).foregroundStyle(Color.secondaryInk)
            ForEach(DarkMeter.LeadTest.Brake.allCases,id:\.rawValue) { brake in
                if let reading=lab.leadResult(brake) {
                    HStack {
                        Text(brake.label).fontWeight(.semibold)
                        Spacer()
                        response(reading.direct.a,reading.direct.b)
                        response(reading.a,reading.b)
                    }
                    .accessibilityElement(children:.ignore)
                    .accessibilityLabel(reading.summary)
                }
            }
            Text(finding).font(.callout).fixedSize(horizontal:false,vertical:true)
        }
        .padding(.horizontal,16).padding(.vertical,condensed ? 8 : 11)
        .frame(maxWidth:.infinity,alignment:.leading)
        .background(Color.surface,in:RoundedRectangle(cornerRadius:17))
    }

    private func response(_ a:Bool,_ b:Bool) -> some View {
        let meter=a ? "Meter A lit" : b ? "Meter B lit" : "Both dark"
        return Label(meter,systemImage:a || b ? "bolt.fill" : "0.circle")
            .frame(width:126).foregroundStyle(a || b ? Color.sea : Color.secondaryInk)
    }

    private var results: some View {
        let settings=[80,0,lab.low,lab.high].reduce(into:[Int]()) { values,v in
            if !values.contains(v) { values.append(v) }
        }
        return VStack(spacing:condensed ? 4 : 7) {
            HStack {
                Text("Selected  ·  460 nm  ·  1×")
                Spacer()
                ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                    Text(c.rawValue+"  ·  "+(lab.metal(c)?.rawValue ?? "Sealed")).frame(width:126)
                }
            }.font(.headline).foregroundStyle(Color.secondaryInk)
            Divider().overlay(.white.opacity(0.2))
            ForEach(settings,id:\.self) { voltage in
                if let shot=lab.shots.first(where:{$0.setting == DarkMeter.Setting(ticks:voltage)}) {
                    HStack {
                        Text(shot.setting.voltage).fontWeight(.semibold)
                        Spacer()
                        ForEach(DarkMeter.Channel.allCases,id:\.self) { c in
                            let on=shot.hit(c)
                            Label(on ? "Signal" : "Dark",systemImage:on ? "bolt.fill" : "0.circle")
                                .frame(width:126).foregroundStyle(on ? Color.sea : Color.secondaryInk)
                        }
                    }
                }
            }
            HStack {
                Text("Stopping voltage")
                Spacer()
                Text(lab.interval).font(.title3.bold()).foregroundStyle(Color.sea)
            }.padding(.top,5)
        }.frame(maxWidth:.infinity,alignment:.leading)
            .padding(.horizontal,16).padding(.vertical,fullPage ? 6 : condensed ? 9 : 11)
            .background(Color.surface,in:RoundedRectangle(cornerRadius:17))
    }

    private func passage(_ pair:DarkMeter.Passes) -> some View {
        VStack(alignment:.leading,spacing:9) {
            Text("My two passes   /   0.80 V").font(.headline).foregroundStyle(Color.sea)
            TurnTrack(flight:Flight(energy:DarkMeter.beam(.sodium,.blue).maximumEnergy,barrier:0.80),
                      cursor:nil,pair:pair)
                .allowsHitTesting(false).accessibilityHidden(true)
            Text(pair.finding).fixedSize(horizontal:false,vertical:true)
        }.padding(.horizontal,16).padding(.vertical,11)
            .background(Color.surface,in:RoundedRectangle(cornerRadius:17))
    }

    private func flight(_ note:FlightPair.Note) -> some View {
        let read=note.reading
        return VStack(alignment:.leading,spacing:condensed ? 5 : 7) {
            HStack {
                Label(lab.pinned == nil ? "Model at the turn" : "My pinned instant",
                      systemImage:lab.pinned == nil ? "clock" : "pin.fill")
                Spacer()
                Text(note.timeText+" of return time").foregroundStyle(Color.secondaryInk)
            }.font(.headline)
            FlightPlot(pair:note.pair,time:.constant(read.time)).frame(height:condensed ? 73 : 115)
                .allowsHitTesting(false).accessibilityHidden(true)
            HStack {
                Label(DarkMeter.volts(note.pair.low),systemImage:"circle.fill").foregroundStyle(Color.sea)
                Text(read.status)
                Spacer()
                Text(note.firstPositionText+" of gap")
            }
            HStack {
                Label(DarkMeter.volts(note.pair.high),systemImage:"diamond.fill").foregroundStyle(Color.amber)
                Text(read.direction)
                Spacer()
                Text(note.secondPositionText+" of gap")
            }
        }.frame(maxWidth:.infinity,alignment:.leading)
            .padding(.horizontal,16).padding(.vertical,fullPage ? 6 : condensed ? 9 : 11)
            .background(Color.surface,in:RoundedRectangle(cornerRadius:17))
    }

    private func signal(_ test:Beacon.Stress,_ drift:Int) -> some View {
        let receiver=lab.receiver
        return VStack(alignment:.leading,spacing:condensed ? 5 : 7) {
            HStack {
                Text("Sodium receiver  /  \(receiver.wavelength) nm")
                Spacer()
                Text(DarkMeter.volts(test.center)+" ± "+DarkMeter.volts(drift)).foregroundStyle(Color.sea)
            }.font(.title3.bold())
            if condensed {
                let prediction=lab.prediction == true ? "higher" : "unchanged"
                Text("5× prediction · "+prediction+" cutoff. Both fit the same 0.01 V interval.")
                    .fixedSize(horizontal:false,vertical:true)
            } else {
                Text("At 5× brightness I predicted " + (lab.prediction == true ? "a higher stopping voltage." : "no change in stopping voltage.") +
                     " Both values fell in the same 0.01 V interval.").fixedSize(horizontal:false,vertical:true)
            }
            BlueEvidence(rows:receiver.blueEvidence,large:true)
            if let violet=receiver.violetInterval {
                Text("Violet cutoff   "+violet+"   ·   "+receiver.energyLabel+" per photon")
                    .foregroundStyle(Beacon.Pulse.Source.violet.ink)
                if let estimate=receiver.estimate,let result=receiver.forecastResult {
                    Text("Prediction   "+DarkMeter.volts(estimate)+" – "+DarkMeter.volts(estimate+1)+". "+result)
                        .fixedSize(horizontal:false,vertical:true)
                }
            }
            if let span=receiver.span {
                Text("Violet only   "+DarkMeter.volts(span.lowerBound)+" to "+DarkMeter.volts(span.upperBound))
                    .foregroundStyle(Color.secondaryInk)
            }
            VStack(spacing:2) {
                ForEach([test.lower,test.upper]) { row in
                    HStack(spacing:9) {
                        Text(row.voltage).font(.callout.bold()).frame(width:64)
                        PulseTrace(sample:row,pulses:receiver.pulses,selected:nil).frame(height:condensed ? 44 : 56)
                    }
                }
            }.padding(.horizontal,7).padding(.vertical,6)
                .background(Color.ink,in:RoundedRectangle(cornerRadius:11))
            Text("Pulses "+receiver.channelList+" survived at both extremes.").font(.headline)
            if let fit=lab.thirdLamp,!fit.log.isEmpty {
                VStack(alignment:.leading,spacing:2) {
                    HStack {
                        Text(fit.evidence).foregroundStyle(Color.sea)
                        Spacer()
                        Text(String(fit.remaining.count)+" of 2 lines still fit")
                    }
                    Text("Planck’s constant   "+fit.range(true)+"   ("+CutoffFit.unit+", rounded outward)")
                }.font(.callout.monospacedDigit())
            }
        }.frame(maxWidth:.infinity,alignment:.leading)
            .padding(.horizontal,16).padding(.vertical,fullPage ? 6 : condensed ? 9 : 11)
            .background(Color.surface,in:RoundedRectangle(cornerRadius:17))
    }
}
