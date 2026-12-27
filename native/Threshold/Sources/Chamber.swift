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
    @State private var reference = Date()
    @State private var elapsed = 1.7
    @Environment(\.accessibilityReduceMotion) private var reduced
    @Environment(\.scenePhase) private var phase

    var body: some View {
        let stopped = !sourceOn || reduced || frozen || phase != .active
        TimelineView(.animation(minimumInterval: 1.0 / 30, paused: stopped)) { tick in
            Canvas { context, size in
                let time = elapsed + (stopped ? 0 : max(0, tick.date.timeIntervalSince(reference)))
                draw(&context, size, time.truncatingRemainder(dividingBy: 100))
            }
        }
        .onChange(of: stopped) { _, paused in
            let now = Date()
            if paused { elapsed += now.timeIntervalSince(reference) }
            reference = now
        }
        .background(RadialGradient(colors: [beam.tint.opacity(0.12), .clear], center: UnitPoint(x: 0.81, y: 0.51), startRadius: 0, endRadius: 300))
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
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Light chamber")
        .accessibilityValue("\(beam.band) light, \(Int(beam.wavelength)) nanometers. \(plateName). " + signal)
    }

    private func draw(_ g: inout GraphicsContext, _ size: CGSize, _ t: Double) {
        let w = size.width, h = size.height, y = h * 0.53
        let source = w * 0.13, target = w * 0.81, distance = target - source
        let light = beam.tint
        func rect(_ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ height: CGFloat, _ r: CGFloat = 0) -> Path {
            Path(roundedRect: CGRect(x: x, y: y, width: width, height: height), cornerRadius: r)
        }
        func point(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> Path {
            Path(ellipseIn: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r))
        }
        var mesh = Path()
        for x in stride(from: 16.0, to: w, by: 22) {
            for row in stride(from: 18.0, to: h, by: 22) { mesh.addPath(point(x, row, 0.8)) }
        }
        g.fill(mesh, with: .color(.white.opacity(0.12)))
        let plateHeight = min(h * 0.56, 205)
        g.fill(rect(target + 10, y - plateHeight/2 + 8, 35, plateHeight - 16, 4), with: .color(.white.opacity(0.18)))
        let metal = !isBlind && beam.metal == .sodium ? Color(red: 0.95, green: 0.85, blue: 0.67) : Color(red: 0.78, green: 0.85, blue: 0.94)
        g.fill(rect(target, y - plateHeight/2, 36, plateHeight, 6), with: .linearGradient(
            Gradient(colors: [.white, metal, metal.opacity(0.44), metal.opacity(0.73)]),
            startPoint: CGPoint(x: target, y: y), endPoint: CGPoint(x: target+36, y: y)))
        for row in stride(from: y - plateHeight/2 + 14, through: y + plateHeight/2 - 10, by: 15) {
            g.fill(point(target + 18, row, 4.5), with: .color(.ink.opacity(0.46)))
            g.fill(rect(target + 16, row - 0.6, 4, 1.2), with: .color(metal))
        }
        g.fill(rect(0, y - 35, source, 70, 6), with: .linearGradient(Gradient(colors: [.gray, .surface, .black]), startPoint: .init(x: 0, y: y-35), endPoint: .init(x: 0, y: y+35)))
        for i in 0..<4 {
            g.fill(rect(source - 21 - CGFloat(i)*7, y - 32, 2.5, 64), with: .color(.white.opacity(0.20)))
        }
        g.fill(rect(source - 9, y - 31, 14, 62, 5), with: .color(light.opacity(0.88)))
        g.fill(rect(source, y - 22, distance, 44), with: .linearGradient(
            Gradient(colors: [light.opacity(0.02), light.opacity(0.035 * beam.flux), light.opacity(0.02)]),
            startPoint: CGPoint(x: 0, y: y-22), endPoint: CGPoint(x: 0, y: y+22)))
        if !sourceOn {
            var aim = Path()
            aim.move(to: CGPoint(x: source, y: y))
            aim.addLine(to: CGPoint(x: target, y: y))
            g.stroke(aim, with: .color(light.opacity(0.6)), style: StrokeStyle(lineWidth: 1.6, dash: [6, 8]))
            g.stroke(point(target, y, 16), with: .color(light), lineWidth: 2)
            g.fill(point(target, y, 5), with: .color(light))
            return
        }
        let count = Int(beam.flux) * 3
        for i in 0..<count {
            let fraction = (t * 0.6 + Double(i) / Double(count)).truncatingRemainder(dividingBy: 1)
            let x = source + distance * fraction
            let cy = y + Double((i * 7) % 5 - 2) * 8
            var wave = Path()
            for j in 0...30 {
                let px = x - Double(j)
                guard px > source else { break }
                let dy = sin(Double(j) * 150 / beam.wavelength) * 5 * (1 - Double(j)/30)
                let p = CGPoint(x: px, y: cy + dy)
                if j == 0 { wave.move(to: p) } else { wave.addLine(to: p) }
            }
            g.stroke(wave, with: .color(light), lineWidth: 1.6)
            g.fill(point(x, cy, 10), with: .color(light.opacity(0.14)))
            g.fill(point(x, cy, 4.3), with: .color(light))
            g.fill(point(x, cy, 2), with: .color(.white))
        }
        guard showElectrons else { return }
        for i in 0..<count {
            let age = (t * 0.6 + Double(i) / Double(count)).truncatingRemainder(dividingBy: 1)
            // In blind mode tracks encode presence only, not kinetic energy.
            let travel = (isBlind ? 0.82 : sqrt(beam.maximumEnergy)) * age
            let dx = min(distance * 0.9, 220) * travel
            let dy = (0.42 + Double(i % 5) * 0.13) * travel * h * 0.56
            let impactY = y + Double((i * 7) % 5 - 2) * 8
            let ex = target - dx, ey = impactY - dy
            if age < 0.14 {
                let f = age / 0.14
                g.stroke(point(target, impactY, 5 + 14 * f), with: .color(light.opacity(1 - f)), lineWidth: 1.5)
            }
            let opacity = min(1, max(0, (1 - age) * 4))
            var trail = Path()
            trail.move(to: CGPoint(x: ex + dx * 0.18, y: ey + dy * 0.18))
            trail.addLine(to: CGPoint(x: ex, y: ey))
            g.stroke(trail, with: .color(.sea.opacity(opacity * 0.45)), lineWidth: 2)
            g.fill(point(ex, ey, 7), with: .color(.sea.opacity(opacity)))
            g.fill(rect(ex - 3, ey - 0.8, 6, 1.6), with: .color(.ink.opacity(opacity)))
        }
    }
}
