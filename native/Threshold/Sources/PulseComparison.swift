import SwiftUI

/// A comparison reads two observations. It never needs the identity of a
/// sealed source, a predicted trajectory, or any unmeasured lamp setting.
struct PulseComparison: Equatable {
    typealias Row = DarkMeter.Observation
    enum Factor: String, CaseIterable {
        case wavelength = "Wavelength", rate = "Photon rate", voltage = "Brake"
        func value(_ shot: Row) -> String {
            switch self {
            case .wavelength: "\(shot.setting.lamp.wavelength) nm"
            case .rate: "\(shot.setting.lamp.rate)×"
            case .voltage: shot.setting.voltage
            }
        }
    }
    let reference: Row
    let test: Row

    var changes: [Factor] {
        Factor.allCases.filter { $0.value(reference) != $0.value(test) }
    }
    var controlled: Bool { changes.count == 1 }
    var difference: String {
        switch changes.count {
        case 0: "Same settings"
        case 1: "Only the " + changes[0].rawValue.lowercased() + " changed"
        default: "\(changes.count) settings changed"
        }
    }
    var observed: String {
        let gains = DarkMeter.Channel.allCases.filter { !reference.hit($0) && test.hit($0) }
        let losses = DarkMeter.Channel.allCases.filter { reference.hit($0) && !test.hit($0) }
        if gains.count == 2 { return "Both meters lit up." }
        if losses.count == 2 { return "Both meters went dark." }
        if let first = gains.first, let second = losses.first {
            return "\(first.rawValue) lit up and \(second.rawValue) went dark."
        }
        if let c = gains.first { return "Only meter \(c.rawValue) changed. It lit up." }
        if let c = losses.first { return "Only meter \(c.rawValue) changed. It went dark." }
        return "Both readings stayed the same."
    }
    var prompt: String {
        if !controlled {
            return "Several settings changed together. Choose a pair with just one change to isolate its effect."
        }
        switch changes[0] {
        case .rate:
            return "The light has the same wavelength. Does an on/off meter tell you how many electrons arrived?"
        case .voltage:
            return "The lamp stayed the same. What could stop an electron after it left the surface?"
        case .wavelength:
            return "The brake and photon rate stayed the same. How did the energy of each photon change?"
        }
    }
    var summary: String {
        ["My comparison", "Reference  " + reference.summary, "Test  " + test.summary,
         difference + ". " + observed].joined(separator:"\n")
    }
}

extension DarkMeter {
    func comparePulses(_ first: Int, _ second: Int) -> PulseComparison? {
        guard first != second, shots.indices.contains(first), shots.indices.contains(second) else { return nil }
        return PulseComparison(reference:shots[first], test:shots[second])
    }

    @discardableResult
    mutating func pinPulses(_ first: Int, _ second: Int) -> Bool {
        guard let pair = comparePulses(first,second), pair.controlled else { return false }
        recordedPair = pair
        return true
    }
}

/// The report and the notebook share this view. A shape and text convey each
/// reading even if the viewer cannot distinguish colors.
struct RecordedSignals: View {
    let pair: PulseComparison
    var body: some View {
        VStack(alignment:.leading,spacing:10) {
            HStack {
                Text("Setting").frame(maxWidth:.infinity,alignment:.leading)
                Text("Reference").frame(width:112)
                Text("Test").frame(width:112)
            }.foregroundStyle(Color.secondaryInk).font(.headline)
            ForEach(PulseComparison.Factor.allCases, id:\.self) { factor in
                let changed = pair.changes.contains(factor)
                HStack {
                    Text(factor.rawValue)
                        .frame(maxWidth:.infinity,alignment:.leading)
                    Text(factor.value(pair.reference)).frame(width:112)
                    Text(factor.value(pair.test)).frame(width:112)
                }
                .foregroundStyle(changed ? Color.amber : .white)
                .fontWeight(changed ? .semibold : .regular)
                .overlay(alignment:.trailing) {
                    if changed {
                        Image(systemName:"arrow.right").font(.caption.bold())
                            .foregroundStyle(Color.amber).padding(.trailing,108)
                            .accessibilityHidden(true)
                    }
                }
                .accessibilityElement(children:.ignore)
                .accessibilityLabel(factor.rawValue + " from " + factor.value(pair.reference) + " to " + factor.value(pair.test))
            }
            Divider()
            ForEach(DarkMeter.Channel.allCases,id:\.self) { channel in
                let label = "Meter " + channel.rawValue
                HStack {
                    Text(label).fontWeight(.semibold).frame(maxWidth:.infinity,alignment:.leading)
                    signal(pair.reference.hit(channel))
                    signal(pair.test.hit(channel))
                }.accessibilityElement(children:.combine)
            }
        }
        .monospacedDigit()
    }
    private func signal(_ on: Bool) -> some View {
        Label(on ? "Signal" : "Dark",systemImage:on ? "bolt.fill" : "minus.circle")
            .foregroundStyle(on ? Color.sea : Color.secondaryInk)
            .frame(width:112)
    }
}

struct PulseNotebook: View {
    let lab: DarkMeter
    let pin: (Int,Int) -> Void
    let close: () -> Void
    @State private var reference: Int
    @State private var test: Int

    init(lab: DarkMeter, selected: Int, pin: @escaping (Int,Int) -> Void, close: @escaping () -> Void) {
        self.lab=lab
        self.pin=pin
        self.close=close
        _reference=State(initialValue:selected == 0 ? lab.shots.count-1 : 0)
        _test=State(initialValue:selected)
    }

    var body: some View {
        VStack(alignment:.leading,spacing:16) {
            HStack {
                Text("Compare pulses").font(.system(size:25,weight:.bold,design:.rounded))
                Spacer()
                Button("Done",action:close).keyboardShortcut(.cancelAction)
            }
            HStack(alignment:.top,spacing:16) {
                selection
                if let pair=lab.comparePulses(reference,test) {
                    VStack(alignment:.leading,spacing:12) {
                        RecordedSignals(pair:pair).padding(16).panel(14)
                        Text(pair.difference).font(.title3.bold())
                            .foregroundStyle(pair.controlled ? Color.sea : Color.amber)
                        Text(pair.observed)
                        Text(pair.prompt).foregroundStyle(Color.secondaryInk)
                            .fixedSize(horizontal:false,vertical:true)
                        Spacer(minLength:0)
                        let saved = pair == lab.recordedPair
                        Button {
                            pin(reference,test)
                        } label: {
                            Label(saved ? "Pinned to my report" : "Pin this comparison",
                                  systemImage:saved ? "checkmark" : "pin.fill")
                        }
                        .buttonStyle(ChoiceStyle(primary:true))
                        .disabled(saved || !pair.controlled)
                        .keyboardShortcut(.defaultAction)
                    }.frame(maxWidth:.infinity,alignment:.leading)
                }
            }
        }
        .font(.system(size:15)).padding(24).frame(width:806,height:544)
        .deskBackdrop().foregroundStyle(Color.white).preferredColorScheme(.dark)
    }

    private var selection: some View {
        VStack(alignment:.leading,spacing:12) {
            Text("Recorded pulses").font(.headline)
            Text("Select a row to make it the test. Use the flag to set the reference.")
                .foregroundStyle(Color.secondaryInk).fixedSize(horizontal:false,vertical:true)
            Divider()
            ScrollViewReader { proxy in
                ScrollView {
                    LazyVStack(spacing:8) {
                        ForEach(lab.shots.indices.reversed(),id:\.self) { i in
                            let row=lab.shots[i]
                            HStack(spacing:8) {
                                Button {
                                    if test == i { test=reference }
                                    reference=i
                                } label: {
                                    Image(systemName:i == reference ? "flag.fill" : "flag")
                                        .frame(width:32,height:38).contentShape(Rectangle())
                                }
                                .foregroundStyle(i == reference ? Color.sea : Color.secondaryInk)
                                .help("Use pulse \(i+1) as the reference")
                                .accessibilityLabel("Reference pulse \(i+1)")
                                .accessibilityAddTraits(i == reference ? .isSelected : [])
                                Button {
                                    if reference == i { reference=test }
                                    test=i
                                } label: {
                                    VStack(alignment:.leading,spacing:4) {
                                        HStack {
                                            Text("Pulse \(i+1)").font(.callout.weight(.semibold))
                                            Spacer()
                                            if i == reference { Text("Reference") }
                                            if i == test { Label("Test",systemImage:"checkmark") }
                                        }.font(.caption).foregroundStyle(i == reference || i == test ? Color.sea : Color.secondaryInk)
                                        Text(row.setting.label).font(.callout.monospacedDigit())
                                    }
                                    .padding(10)
                                    .background(Color.white.opacity(i == test ? 0.12 : 0.045),in:RoundedRectangle(cornerRadius:10))
                                    .overlay(RoundedRectangle(cornerRadius:10).stroke(i == test ? Color.sea : Color.clear))
                                    .contentShape(Rectangle())
                                }
                                .accessibilityLabel("Test pulse \(i+1). " + row.summary)
                                .accessibilityAddTraits(i == test ? .isSelected : [])
                            }
                            .buttonStyle(.plain).padding(.trailing,9).id(i)
                        }
                    }.padding(3)
                }
                .onAppear { proxy.scrollTo(test,anchor:.center) }
            }
            Button {
                let previous=reference;reference=test;test=previous
            } label: {
                Label("Swap pulses",systemImage:"arrow.up.arrow.down")
            }
            .buttonStyle(.borderless).controlSize(.large)
        }.padding(15).frame(width:322).panel(14)
    }
}
