import SwiftUI
import AppKit

struct TwinView: View {
    @Binding var lab: Twins
    @State private var history = false
    @State private var reset = false
    @State private var saved: String?
    private var wavelength: Binding<Int> { Binding(get: { lab.nm }, set: { lab.tune($0) }) }
    private var beam: Beam { Beam(wavelength: Double(lab.nm)) }
    private var stage: String { lab.solved ? "Identified" : lab.unique ? "Deduce" : "Plan" }
    private var advice: String {
        if let shot = lab.current {
            if shot.before == shot.after { return "No pair was ruled out. Try a wavelength between two cutoffs." }
            return "That flash ruled out \(shot.before - shot.after) pairs. Move the spectrum to plan your next test."
        }
        if !lab.useful { return "All remaining pairs predict the same result. Try a gap between two cutoffs." }
        return "At worst, \(lab.bestWorstCase) of \(lab.possible.count) pairs will remain. Try to split the possibilities into small groups."
    }

    var body: some View {
        HStack(alignment: .top, spacing: 20) {
            VStack(spacing: 12) {
                HStack(spacing: 10) {
                    detector("A", bit: 2)
                    detector("B", bit: 1)
                }.frame(maxHeight: .infinity)
                if !lab.unique { controls }
                reference
            }
            VStack(alignment: .leading, spacing: 13) {
                HStack {
                    Text(stage.uppercased()).tracking(1.2)
                    Spacer()
                    Text("\(lab.shots.count) " + (lab.shots.count == 1 ? "FLASH" : "FLASHES"))
                }.font(.system(size: 12, weight: .bold)).foregroundStyle(Color.sea)
                ScrollView {
                    VStack(alignment: .leading, spacing: 13) {
                        Text(lab.solved ? "Case closed." : lab.unique ? "Name both plates." : "One flash. Two plates.")
                            .font(.system(size: 25, weight: .bold, design: .rounded))
                        if let pair = lab.revealed {
                            Text(pair.description).foregroundStyle(Color.sea).bold()
                            let easier = pair.a.cutoff > pair.b.cutoff ? "A" : "B"
                            Text("Plate \(easier) has the longer cutoff. Lower-energy photons can still release electrons from it.")
                            Text(lab.efficiency).foregroundStyle(Color.sea).font(.callout)
                            Text("Your evidence").font(.headline)
                            forShots
                            copyButton
                        } else if lab.unique {
                            if let wrong = lab.wrong {
                                Text(wrong).foregroundStyle(Color.orange).fixedSize(horizontal:false,vertical:true)
                            } else {
                                Text("Match the flashes to the cutoffs. Tap a row to replay it.").foregroundStyle(Color.secondaryInk)
                            }
                            picker("A", pick: $lab.a)
                            picker("B", pick: $lab.b)
                            forShots
                        } else {
                            Text("Identify two different metals. Which plates release electrons under the same light?")
                                .foregroundStyle(Color.secondaryInk)
                            forecast
                            Text(advice).foregroundStyle(Color.sea).lineSpacing(2)
                            if lab.shots.isEmpty {
                                Text("Move the spectrum to see how many pairs predict each outcome.").font(.callout).foregroundStyle(Color.secondaryInk)
                            }
                        }
                    }.frame(maxWidth: .infinity,alignment: .leading).padding(4)
                }.id(stage + (lab.wrong ?? ""))
                if lab.solved {
                    Button("Try another pair") { lab.next(); saved = nil }.buttonStyle(ChoiceStyle(primary:true))
                } else if lab.unique {
                    Button("Check both plates") {
                        lab.identify()
                        announce(lab.wrong ?? lab.revealed?.description ?? "")
                    }.buttonStyle(ChoiceStyle(primary:true)).disabled(lab.a == nil || lab.b == nil)
                    .keyboardShortcut(.defaultAction)
                } else {
                    Button {
                        if lab.fire(), let shot = lab.current { announce(shot.description + (lab.unique ? ". Name both plates." : "")) }
                    } label: {
                        Label(lab.ready ? "Fire at \(lab.nm) nm" : "Already measured", systemImage: "bolt.fill")
                    }.buttonStyle(ChoiceStyle(primary:true)).disabled(!lab.ready).keyboardShortcut(.defaultAction)
                }
                HStack {
                    Button { history = true } label: { Label("Evidence", systemImage: "list.bullet.rectangle") }
                        .disabled(lab.shots.isEmpty).keyboardShortcut("l",modifiers:.command)
                    Spacer()
                    if !lab.solved { Button("New pair") { reset = true } }
                }.buttonStyle(.borderless).controlSize(.large)
            }.frame(width:314).padding(22).background(Color.surface,in:RoundedRectangle(cornerRadius:20))
        }
        .confirmationDialog("Replace both plates and clear your evidence?",isPresented:$reset) {
            Button("New pair",role:.destructive) { lab.next(); saved = nil }
        }
        .sheet(isPresented:$history) {
            VStack(alignment:.leading,spacing:16) {
                Text("Flash history").font(.title.bold())
                Text("Choose a flash to replay both detectors. The conclusion keeps all the evidence.").foregroundStyle(Color.secondaryInk)
                ScrollView { forShots.padding(4) }
                HStack {
                    copyButton
                    Button("Done") { history=false }.buttonStyle(ChoiceStyle(primary:true)).keyboardShortcut(.defaultAction)
                }
            }.frame(width:440,height:390).padding(23)
        }
    }
    private func announce(_ value:String) {
        guard let window=NSApp.keyWindow,NSWorkspace.shared.isVoiceOverEnabled else { return }
        NSAccessibility.post(element:window, notification:.announcementRequested,
            userInfo:[.announcement:value,.priority:NSAccessibilityPriorityLevel.high.rawValue])
    }

    private var controls: some View {
        VStack(spacing:3) {
            HStack {
                Text("\(lab.nm) nm").font(.title2.bold()).monospacedDigit()
                Text(beam.photonLabel).font(.callout).foregroundStyle(Color.secondaryInk)
                Spacer()
                Button { lab.tune(lab.nm-5) } label: { Image(systemName:"minus").frame(width:32,height:24) }
                    .disabled(lab.nm<=240).accessibilityLabel("Shorter by 5 nanometers")
                Button { lab.tune(lab.nm+5) } label: { Image(systemName:"plus").frame(width:32,height:24) }
                    .disabled(lab.nm>=700).accessibilityLabel("Longer by 5 nanometers")
            }
            Spectrum(nm:wavelength)
        }.padding(14).background(Color.surface,in:RoundedRectangle(cornerRadius:16))
    }
    private var reference: some View {
        VStack(alignment:.leading,spacing:8) {
            Text("Longest wavelength that releases an electron").font(.headline)
            HStack {
                ForEach(Twins.metals,id:\.self) { metal in
                    VStack(alignment:.leading,spacing:4) {
                        Text(metal.rawValue).foregroundStyle(Color.secondaryInk)
                        Text(String(format:"%.1f nm",metal.cutoff)).monospacedDigit().bold()
                    }.frame(maxWidth:.infinity,alignment:.leading).accessibilityElement(children:.combine)
                }
            }.font(.system(size:13))
        }.padding(15).background(Color.surface,in:RoundedRectangle(cornerRadius:16))
    }
    private var forecast: some View {
        let bins=lab.forecast
        return VStack(alignment:.leading,spacing:8) {
            Text("\(lab.possible.count) pairs still possible").font(.title3.bold()).monospacedDigit()
            ForEach([3,2,1,0],id:\.self) { i in
                HStack {
                    Text(Twins.labels[i]).frame(width:68,alignment:.leading)
                    GeometryReader { box in
                        Capsule().fill(.white.opacity(0.11))
                        Capsule().fill(i == 2 || i == 1 ? Color.sea : Color.blue)
                            .frame(width:box.size.width * CGFloat(bins[i]) / CGFloat(lab.possible.count))
                    }.frame(height:9)
                    Text(String(bins[i])).monospacedDigit().frame(width:22,alignment:.trailing)
                }.accessibilityElement(children:.ignore)
                    .accessibilityLabel("\(Twins.labels[i]). \(bins[i]) possible pairs.")
            }
        }.padding(14).background(Color.ink,in:RoundedRectangle(cornerRadius:14))
    }

    private func picker(_ label:String, pick:Binding<Metal?>) -> some View {
        PlateChoice(label: label, selected: pick)
    }
    private var forShots: some View {
        VStack(spacing:6) {
            ForEach(lab.shots) { shot in
                Button { lab.tune(shot.nm);history=false } label: {
                    HStack {
                        Text(shot.description).monospacedDigit().font(.system(size:13))
                        Spacer()
                        Image(systemName:"arrow.uturn.backward")
                    }.padding(.horizontal,10)
                }.buttonStyle(ChoiceStyle()).help("Replay this flash")
            }
        }
    }
    private var copyButton: some View {
        Button(saved == lab.report ? "Copied" : "Copy lab notes") {
            let board=NSPasteboard.general, notes=lab.report
            board.clearContents()
            saved=board.setString(notes,forType:.string) ? notes : nil
        }.buttonStyle(ChoiceStyle())
    }
    private func detector(_ label:String, bit:Int) -> some View {
        let active=lab.current.map { $0.outcome & bit != 0 }
        let state=active.map { $0 ? "Escaped" : "Stayed" } ?? "Ready"
        let color=active == true ? Color.sea : active == false ? Color.orange : Color.secondaryInk
        let light=beam.tint
        return VStack(spacing:10) {
            HStack {
                Text("Plate "+label).bold()
                Spacer()
                Text("\(lab.nm) nm").font(.callout.monospacedDigit()).foregroundStyle(light)
            }
            Canvas { g, size in
                let x=size.width/2, y=size.height*0.79
                let base=CGRect(x:x-69,y:y,width:138,height:15)
                g.fill(Path(roundedRect:base,cornerRadius:5),with:.linearGradient(
                    Gradient(colors:[.gray,.white,.gray]),startPoint:CGPoint(x:x-69,y:y),endPoint:CGPoint(x:x+69,y:y)))
                let source=CGPoint(x:x-50,y:6), point=CGPoint(x:x,y:y)
                func ball(_ p:CGPoint, _ r:CGFloat, _ c:Color) {
                    g.fill(Path(ellipseIn:CGRect(x:p.x-r,y:p.y-r,width:r*2,height:r*2)),with:.color(c))
                }
                var ray=Path()
                ray.move(to:source);ray.addLine(to:point)
                g.stroke(ray,with:.color(light.opacity(0.42)),style:StrokeStyle(lineWidth:2,dash:[5,6]))
                ball(source,7,light)
                if let emits=active {
                    for i in 1...3 {
                        let f=CGFloat(i)/4
                        let center=CGPoint(x:source.x+f*50,y:6+(y-6)*f)
                        ball(center,10,light.opacity(0.2)); ball(center,4,light)
                    }
                    ball(point,14,color.opacity(0.2));ball(point,5,color)
                    if emits {
                        for i in 0...2 {
                            let head=CGPoint(x:x+26+CGFloat(i)*22,y:y*(0.16+CGFloat(i)*0.20))
                            var trail=Path();trail.move(to:point);trail.addLine(to:head)
                            g.stroke(trail,with:.color(Color.sea.opacity(0.45)),lineWidth:2)
                            ball(head,7,.sea)
                            g.fill(Path(CGRect(x:head.x-3,y:head.y-1,width:6,height:2)),with:.color(.ink))
                        }
                    }
                }
            }.frame(minHeight:92)
            Label(state,systemImage:active == true ? "arrow.up.circle.fill" : active == false ? "xmark.square.fill" : "circle.dotted")
                .bold().foregroundStyle(color)
        }.padding(17).background(Color.surface,in:RoundedRectangle(cornerRadius:18))
            .accessibilityElement(children:.ignore)
            .accessibilityLabel("Plate \(label). \(lab.nm) nanometers. \(state).")
    }
}


private struct PlateChoice: View {
    let label: String
    @Binding var selected: Metal?
    @State private var open = false
    var body: some View {
        Button { open = true } label: {
            HStack {
                Text("Plate " + label).foregroundStyle(Color.secondaryInk)
                Spacer()
                Text(selected?.rawValue ?? "Choose").foregroundStyle(Color.white)
                Image(systemName: "chevron.up.chevron.down").foregroundStyle(Color.sea)
            }.padding(.horizontal, 12)
        }
        .buttonStyle(ChoiceStyle())
        .accessibilityLabel("Plate " + label)
        .accessibilityValue(selected?.rawValue ?? "Choose a metal")
        .popover(isPresented: $open) {
            VStack(alignment: .leading, spacing: 8) {
                Text("Plate " + label).font(.headline)
                ForEach(Twins.metals, id: \.self) { metal in
                    Button {
                        selected = metal
                        open = false
                    } label: {
                        HStack {
                            Text(metal.rawValue)
                            Spacer()
                            Text(String(format: "%.1f nm", metal.cutoff)).monospacedDigit()
                        }.padding(.horizontal, 12)
                    }.buttonStyle(ChoiceStyle(primary: selected == metal))
                }
            }.padding(14).frame(width: 246).background(Color.ink).foregroundStyle(Color.white)
        }
    }
}
