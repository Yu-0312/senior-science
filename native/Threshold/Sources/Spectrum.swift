import SwiftUI

/// The same scale is used in guided and blind trials. Five nanometers per tick.
struct Spectrum: View {
    @Binding var nm: Int
    var readings: [Mystery.Reading] = []
    var yes: Int?
    var no: Int?
    @FocusState private var focused: Bool
    private var limits: ClosedRange<Int> { Mystery.limits }
    private func fraction(_ position: Int) -> CGFloat {
        CGFloat(position - limits.lowerBound) / CGFloat(limits.upperBound - limits.lowerBound)
    }
    private func adjust(_ step: Int) {
        nm = min(limits.upperBound, max(limits.lowerBound, nm + step * Mystery.step))
    }

    var body: some View {
        VStack(spacing: 3) {
            GeometryReader { geo in
                let w = geo.size.width - 24
                let x = fraction(nm) * w + 12
                let a = fraction(yes ?? limits.lowerBound) * w + 12
                let b = fraction(no ?? limits.upperBound) * w + 12
                ZStack(alignment: .topLeading) {
                    Capsule()
                        .fill(LinearGradient(stops: [
                            .init(color: Color.purple.opacity(0.6), location: 0),
                            .init(color: .purple, location: fraction(380)),
                            .init(color: .blue, location: fraction(450)),
                            .init(color: .cyan, location: fraction(490)),
                            .init(color: .green, location: fraction(540)),
                            .init(color: .yellow, location: fraction(585)),
                            .init(color: .orange, location: fraction(615)),
                            .init(color: Color(red: 0.98, green: 0.25, blue: 0.25), location: 1)
                        ], startPoint: .leading, endPoint: .trailing))
                        .frame(width: w, height: 10).offset(x: 12, y: 28)
                    if !readings.isEmpty {
                        Capsule().fill(Color.sea).frame(width: max(1, b - a), height: 3).offset(x: a, y: 49)
                    }
                    ForEach(readings) { r in
                        if r.nm == yes || r.nm == no {
                            Image(systemName: r.emitted ? "arrow.up.circle.fill" : "xmark.square.fill")
                                .font(.system(size: 13, weight: .bold))
                                .foregroundStyle(r.emitted ? Color.sea : Color.orange)
                                .background(Color.ink)
                                .offset(x: 5 + fraction(r.nm) * w, y: 3)
                        } else {
                            Rectangle().fill(.white.opacity(0.64))
                                .frame(width: 1.5, height: 7).offset(x: 11 + fraction(r.nm) * w, y: 19)
                        }
                    }
                    Capsule().fill(Color.ink).frame(width: 10, height: 26)
                        .overlay(Capsule().stroke(.white, lineWidth: 2.5))
                        .offset(x: x - 5, y: 20)
                }.frame(width: geo.size.width, height: 54, alignment: .topLeading)
                    .contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance: 0).onChanged { value in
                        let f = min(1, max(0, (value.location.x - 12) / max(1, w)))
                        let ticks = (limits.upperBound - limits.lowerBound) / Mystery.step
                        nm = limits.lowerBound + Int((f * CGFloat(ticks)).rounded()) * Mystery.step
                        focused = true
                    })
            }.frame(height: 54)
            HStack {
                Text("240 · UV")
                Spacer()
                Text("Wavelength (nm)")
                Spacer()
                Text("700 · Red")
            }.font(.system(size: 12, weight: .medium)).foregroundStyle(Color.secondaryInk)
        }
        .padding(3).focusable().focused($focused)
        .onMoveCommand { direction in
            switch direction {
            case .left, .down: adjust(-1)
            case .right, .up: adjust(1)
            default: break
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Wavelength")
        .accessibilityValue("\(nm) nanometers")
        .accessibilityHint("Adjust in five nanometer steps, from 240 to 700.")
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: adjust(1)
            case .decrement: adjust(-1)
            @unknown default: break
            }
        }
    }
}
