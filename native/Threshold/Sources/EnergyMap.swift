import SwiftUI

/// A pair of *observed* limits. Does not know the identity of the plate.
/// Wavelength is closed on the short end, energy is closed on the high end.
struct EnergyPlan: Equatable {
    let short: Int
    let long: Int
    private(set) var nm: Int
    init?(lower: Int?, upper: Int?, setting: Int) {
        guard let a = lower, let b = upper, a < b,
              Mystery.limits.contains(a), Mystery.limits.contains(b),
              a.isMultiple(of: Mystery.step), b.isMultiple(of: Mystery.step) else { return nil }
        short = a
        long = b
        nm = a
        move(setting)
    }

    var lambdaGap: Int { long - short }
    var high: Double { Beam.hc / Double(short) }
    var low: Double { Beam.hc / Double(long) }
    var energy: Double { Beam.hc / Double(nm) }
    var lambdaPosition: Double { Double(nm - short) / Double(lambdaGap) }
    var energyPosition: Double { (high - energy) / (high - low) }
    var edge: Bool { nm == short || nm == long }
    var canUse: Bool { lambdaGap > Mystery.precision && !edge }

    func coordinate(at f: Double) -> Double {
        let lambda = Double(short) + f * Double(lambdaGap)
        return (high - Beam.hc / lambda) / (high - low)
    }

    mutating func move(_ value: Int) {
        let clipped = min(long, max(short, value))
        nm = Int((Double(clipped) / Double(Mystery.step)).rounded()) * Mystery.step
    }
    mutating func drag(_ position: Double) {
        let fraction = min(1, max(0, position))
        let steps = Double(lambdaGap / Mystery.step)
        nm = short + Int((fraction * steps).rounded()) * Mystery.step
    }

    /// Minimize the wider *remaining* interval after either outcome. Equal
    /// splits in energy and wavelength can require different lamp settings.
    func best(inEnergy: Bool) -> Int {
        let grid = stride(from: short, through: long, by: Mystery.step)
        func width(_ value: Int) -> Double {
            let fraction = Double(value - short) / Double(lambdaGap)
            let part = inEnergy ? coordinate(at: fraction) : fraction
            return max(part, 1 - part)
        }
        return grid.min {
            let delta = width($0) - width($1)
            return abs(delta) < 1e-12 ? $0 < $1 : delta < 0
        } ?? short
    }

    var message: String {
        if lambdaGap == Mystery.step {
            return "These two readings are one lamp tick apart. Compare their energies. The lamp cannot test between them."
        }
        if edge {
            return nm == short
                ? "This pulse released electrons. Its photon energy sets the highest work function still possible. Move right to try a longer wavelength."
                : "This pulse left electrons bound. The work function must be above this photon energy. Move left to try a shorter wavelength."
        }
        if best(inEnergy: false) == best(inEnergy: true) {
            return "At this 5 nm resolution the same setting can balance either scale. The bars show how much of each range would remain."
        }
        return "Try both splits. Equal steps in wavelength change the energy more at the short end. Which setting balances the two possible energy ranges?"
    }
}

struct EnergyMap: View {
    @State var plan: EnergyPlan
    let finish: (Int?) -> Void
    @FocusState private var focused: Bool
    private var reviewing: Bool { plan.lambdaGap <= Mystery.precision }
    private var detail: String {
        String(format: "%d nm  ·  %.3f eV", plan.nm, plan.energy)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 5) {
                    Text("MYSTERY METAL    /    ENERGY MAP")
                        .font(.system(size: 12, weight: .bold, design: .monospaced))
                        .tracking(1).foregroundStyle(Color.sea)
                    Text(reviewing ? "Which limit sets the higher energy?" : "Where would you split the range?")
                        .font(.system(size: 24, weight: .bold, design: .rounded))
                }
                Spacer()
                Button { finish(nil) } label: { Image(systemName: "xmark.circle.fill").font(.title2) }
                    .accessibilityLabel("Close without adjusting the lamp")
                    .buttonStyle(.plain).keyboardShortcut(.cancelAction)
            }
            HStack(spacing: 16) {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Text(detail).font(.title3.bold().monospacedDigit())
                        Spacer()
                        ForEach([-1, 1], id: \.self) { by in
                            Button { plan.move(plan.nm + by * Mystery.step) } label: {
                                Image(systemName: by < 0 ? "minus" : "plus").frame(width: 30, height: 25)
                            }.disabled(by < 0 ? plan.nm == plan.short : plan.nm == plan.long)
                                .accessibilityLabel(by < 0 ? "Decrease by 5 nanometers" : "Increase by 5 nanometers")
                        }
                    }
                    chart
                    HStack {
                        Label("Escaped", systemImage: "circle.fill").foregroundStyle(Color.sea)
                        Label("Stayed", systemImage: "circle").foregroundStyle(.orange)
                        Spacer()
                        Text("Drag to explore").foregroundStyle(Color.secondaryInk)
                    }.font(.callout)
                }.padding(16).frame(maxWidth: .infinity, maxHeight: .infinity).panel(17)
                VStack(alignment: .leading, spacing: 12) {
                    Text(plan.edge ? "At this limit" : "Range left after a test")
                        .font(.headline)
                    if plan.edge {
                        Text(plan.nm == plan.short ? "Electrons escaped." : "No electrons escaped.")
                            .fontWeight(.semibold).foregroundStyle(plan.nm == plan.short ? Color.sea : .orange)
                        Text(plan.nm == plan.short ? "φ ≤ hc / (\(plan.short) nm)" : "φ > hc / (\(plan.long) nm)")
                            .font(.system(size: 18, weight: .medium, design: .monospaced))
                        Text("No change to either range. You already measured this end of the interval.")
                            .foregroundStyle(Color.secondaryInk).fixedSize(horizontal: false, vertical: true)
                    } else {
                        remaining(true)
                        Divider()
                        remaining(false)
                    }
                    Spacer(minLength: 1)
                    if plan.lambdaGap > Mystery.step {
                        Text("Balance the split in").font(.callout).foregroundStyle(Color.secondaryInk)
                        HStack {
                            Button("Wavelength") { plan.move(plan.best(inEnergy: false)) }
                            Button("Energy") { plan.move(plan.best(inEnergy: true)) }
                        }.controlSize(.large)
                    } else {
                        Button(plan.nm == plan.short ? "Compare longer pulse" : "Compare shorter pulse") {
                            plan.move(plan.nm == plan.short ? plan.long : plan.short)
                        }.controlSize(.large)
                    }
                }.padding(16).frame(width: 286).frame(maxHeight: .infinity, alignment: .leading).panel(17)
            }
            HStack(spacing: 16) {
                Text(plan.message).lineSpacing(2).frame(maxWidth: .infinity, alignment: .leading)
                    .fixedSize(horizontal: false, vertical: true)
                Button(reviewing ? "Done" : "Set \(plan.nm) nm") { finish(plan.canUse ? plan.nm : nil) }
                    .buttonStyle(ChoiceStyle(primary: true)).frame(width: 162)
                    .disabled(!reviewing && !plan.canUse).keyboardShortcut(.defaultAction)
                    .help(reviewing ? "Return to your measurement" : "Move the lamp without firing")
            }.frame(height: 72)
        }.padding(22).frame(width: 806, height: 528).font(.system(size: 14))
            .deskBackdrop().foregroundStyle(Color.white).tint(Color.sea)
    }

    private func remaining(_ yes: Bool) -> some View {
        let nm = yes ? plan.long - plan.nm : plan.nm - plan.short
        let eV = yes ? plan.energy - plan.low : plan.high - plan.energy
        let color: Color = yes ? .sea : .orange
        return VStack(alignment: .leading, spacing: 5) {
            Label(yes ? "If electrons escape" : "If they stay bound",
                  systemImage: yes ? "arrow.up.circle.fill" : "xmark.square.fill")
                .foregroundStyle(color).font(.headline)
            bar(Double(nm) / Double(plan.lambdaGap), text: "\(nm) nm", color: color)
            bar(eV / (plan.high - plan.low), text: String(format: "%.3f eV", eV), color: color)
        }.accessibilityElement(children: .combine)
    }

    private func bar(_ part: Double, text: String, color: Color) -> some View {
        HStack {
            GeometryReader { g in
                Capsule().fill(Color.white.opacity(0.11))
                    .overlay(alignment: .leading) {
                        Capsule().fill(color).frame(width: g.size.width * part)
                    }
            }.frame(height: 8)
            Text(text).monospacedDigit().frame(width: 82, alignment: .trailing)
        }
    }

    private var chart: some View {
        GeometryReader { geo in
            let x0: CGFloat = 64, y0: CGFloat = 39
            let width = max(1, geo.size.width - x0 - 23)
            let height = max(1, geo.size.height - y0 - 35)
            Canvas { context, _ in
                let start = CGPoint(x: x0, y: y0)
                let end = CGPoint(x: x0 + width, y: y0 + height)
                func point(_ f: Double) -> CGPoint {
                    CGPoint(x: x0 + width * f, y: y0 + height * plan.coordinate(at: f))
                }
                func line(_ a: CGPoint, _ b: CGPoint, color: Color, style: StrokeStyle = StrokeStyle(lineWidth: 1)) {
                    var path = Path()
                    path.move(to: a)
                    path.addLine(to: b)
                    context.stroke(path, with: .color(color), style: style)
                }
                func tag(_ text: String, _ p: CGPoint, _ anchor: UnitPoint = .center, _ color: Color = .secondaryInk) {
                    context.draw(Text(text).font(.system(size: 13, weight: .medium)).monospacedDigit()
                        .foregroundColor(color), at: p, anchor: anchor)
                }
                tag("Photon energy (eV)", CGPoint(x: 1, y: 10), .leading)
                tag("E = hc / λ", CGPoint(x: end.x, y: 10), .trailing, .sea)
                for i in 0...4 {
                    let f = Double(i) / 4
                    let x = x0 + width * f, y = y0 + height * f
                    line(CGPoint(x: x, y: y0), CGPoint(x: x, y: end.y), color: .white.opacity(0.14))
                    line(CGPoint(x: x0, y: y), CGPoint(x: end.x, y: y), color: .white.opacity(0.14))
                    if i.isMultiple(of: 2) {
                        let e = plan.high - f * (plan.high - plan.low)
                        tag(String(format: "%.3f", e), CGPoint(x: x0 - 10, y: y), .trailing)
                    }
                }
                tag("\(plan.short)", CGPoint(x: x0, y: end.y + 19))
                tag("\(plan.long)", CGPoint(x: end.x, y: end.y + 19))
                tag("Wavelength (nm)", CGPoint(x: x0 + width / 2, y: end.y + 19))
                let selection = point(plan.lambdaPosition)
                let dash = StrokeStyle(lineWidth: 1.25, dash: [4, 3])
                line(CGPoint(x: selection.x, y: end.y), selection, color: .white, style: dash)
                line(CGPoint(x: x0, y: selection.y), selection, color: .white, style: dash)
                var curve = Path()
                curve.move(to: start)
                for i in 1...128 { curve.addLine(to: point(Double(i) / 128)) }
                context.stroke(curve, with: .linearGradient(Gradient(colors: [.sea, .cyan, .orange]),
                               startPoint: start, endPoint: end), lineWidth: 3.5)
                func dot(_ p: CGPoint, _ radius: CGFloat) -> Path {
                    Path(ellipseIn: CGRect(x: p.x - radius, y: p.y - radius, width: 2 * radius, height: 2 * radius))
                }
                context.fill(dot(start, 6), with: .color(.sea))
                context.fill(dot(end, 6), with: .color(.ink))
                context.stroke(dot(end, 6), with: .color(.orange), lineWidth: 2.5)
                if !plan.edge {
                    context.fill(dot(selection, 7), with: .color(.white))
                }
                context.stroke(dot(selection, 11), with: .color(.white), lineWidth: 2)
            }
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0).onChanged { value in
                plan.drag((value.location.x - x0) / width)
                focused = true
            })
        }.focusable().focused($focused)
        .onMoveCommand { direction in
            switch direction {
            case .left, .up: plan.move(plan.nm - Mystery.step)
            case .right, .down: plan.move(plan.nm + Mystery.step)
            default: break
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Energy map. \(plan.short) nanometers released electrons. \(plan.long) nanometers did not.")
        .accessibilityValue(detail)
        .accessibilityHint("Left goes to a shorter wavelength and higher energy. Right goes to a longer wavelength and lower energy.")
        .accessibilityAdjustableAction { direction in
            if direction == .increment { plan.move(plan.nm + Mystery.step) }
            if direction == .decrement { plan.move(plan.nm - Mystery.step) }
        }
    }
}
