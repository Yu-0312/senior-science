import SwiftUI

extension Color {
    static let ink = Color(red: 0.047, green: 0.073, blue: 0.12)
    static let surface = Color(red: 0.085, green: 0.124, blue: 0.18)
    static let sea = Color(red: 0.42, green: 0.94, blue: 0.83)
    static let secondaryInk = Color(red: 0.69, green: 0.75, blue: 0.83)
}

extension Beam {
    var tint: Color {
        switch wavelength {
        case ..<380: Color(red: 0.79, green: 0.57, blue: 1)
        case ..<450: Color(red: 0.61, green: 0.55, blue: 1)
        case ..<495: Color(red: 0.34, green: 0.68, blue: 1)
        case ..<570: Color(red: 0.48, green: 0.94, blue: 0.49)
        case ..<590: .yellow
        case ..<620: .orange
        default: Color(red: 1, green: 0.39, blue: 0.34)
        }
    }
}

struct Chamber: View {
    let beam: Beam
    let frozen: Bool
    var isBlind = false
    var pulse: Mystery.Reading? = nil
    // In the blind trial neither the plate, the particles nor the accessibility
    // tree can reveal a metal before a measurement.
    private var showElectrons: Bool { isBlind ? pulse?.emitted == true : beam.emits }
    private var sourceOn: Bool { !isBlind || pulse != nil }
    private var plateName: String { isBlind ? "Unknown plate" : beam.metal.rawValue + " plate" }
    private var signal: String {
        if !sourceOn { return "Ready to fire" }
        return showElectrons ? "Electrons escaping" : "No electrons escaping"
    }
    @State private var camera = BenchCamera(yaw:-27,elevation:9)
    @State private var start: BenchCamera?
    @State private var reference = Date()
    @State private var elapsed = 1.7
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.scenePhase) private var phase

    var body: some View {
        let stopped = !sourceOn || reduced || frozen || phase != .active
        TimelineView(.animation(minimumInterval: 1.0 / 30, paused: stopped)) { tick in
            GeometryReader { frame in
                let t = elapsed + (stopped ? 0 : max(0,tick.date.timeIntervalSince(reference)))
                EmitterRig(beam:beam,surface:isBlind ? nil : beam.metal,
                           reading:sourceOn ? showElectrons : nil, vertical:false,pose:camera,
                           elapsed:t.truncatingRemainder(dividingBy:100),size:frame.size)
                    .contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance:2).onChanged{ event in
                        if start == nil { start=camera }
                        let pose=(start ?? camera).rotated(by:event.translation,in:frame.size)
                        camera=BenchCamera(yaw:min(0,pose.yaw),elevation:pose.elevation)
                    }.onEnded { _ in start=nil })
                    .help("Drag to turn the lamp and plate together.")
            }
        }
        .onChange(of: stopped) { _, paused in
            let now = Date()
            if paused { elapsed += now.timeIntervalSince(reference) }
            reference = now
        }
        .background(RadialGradient(colors: [beam.tint.opacity(0.12), .clear], center: UnitPoint(x: 0.81, y: 0.51), startRadius: 0, endRadius: 300))
        .background(LinearGradient(colors:[Color(rgb:0x14293d),Color(rgb:0x091523)],startPoint:.top,endPoint:.bottom))
        .overlay(alignment:.topTrailing) {
            Button {
                camera = camera == .section ? BenchCamera(yaw:-27,elevation:9) : .section
            } label:{
                Label(camera == .section ? "Angle" : "Side view",systemImage:"rotate.3d")
            }.buttonStyle(.borderless).foregroundStyle(Color.sea).padding(18)
                .help("Switch between an oblique view and a side view")
        }
        .overlay(alignment: .topLeading) {
            Label("\(Int(beam.wavelength)) nm · " + beam.band + (beam.wavelength < 380 ? " · false color" : " light"), systemImage: "waveform")
                .foregroundStyle(beam.tint).font(.headline).padding(20)
        }
        .overlay(alignment: .bottomLeading) {
            Label(signal,
                  systemImage: showElectrons ? "arrow.up.left.circle.fill" : "circle.dotted")
                .font(.headline).foregroundStyle(showElectrons ? Color.sea : .secondaryInk).padding(20)
        }
        .overlay(alignment: .bottomTrailing) {
            Text(plateName).font(.headline).padding(20)
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Light chamber")

    }

}
