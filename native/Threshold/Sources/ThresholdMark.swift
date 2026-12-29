import SwiftUI

/// A blue light wave meets a work-function barrier. One electron leaves it.
/// All strokes scale from the same 100-unit square, including the Dock icon.
struct ThresholdMark: View {
    var tile = false

    var body: some View {
        Canvas { g, size in
            let scale = min(size.width, size.height) / 100
            let small = scale < 0.44
            g.scaleBy(x: scale, y: scale)
            let navy = Color(red: 0.024, green: 0.069, blue: 0.136)
            let aqua = Color(red: 0.2, green: 0.97, blue: 0.82)
            let violet = Color(red: 0.46, green: 0.49, blue: 1)
            let blue = Color(red: 0.16, green: 0.88, blue: 1)
            let warm = Color(red: 1, green: 0.65, blue: 0.29)
            func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: x, y: y) }
            func line(_ path: Path, _ ink: GraphicsContext.Shading, _ width: CGFloat) {
                g.stroke(path, with: ink, style: .init(lineWidth: width, lineCap: .round, lineJoin: .round))
            }
            if tile {
                let base = Path(roundedRect: CGRect(x: 9, y: 9, width: 82, height: 82),
                                cornerSize: CGSize(width: 19, height: 19), style: .continuous)
                g.fill(base, with: .linearGradient(Gradient(colors: [
                    Color(red: 0.12, green: 0.3, blue: 0.43), navy,
                    Color(red: 0.055, green: 0.108, blue: 0.206)
                ]), startPoint: pt(12, 5), endPoint: pt(76, 96)))
                g.fill(base, with: .radialGradient(Gradient(colors: [aqua.opacity(0.23),.clear]),
                                                  center: pt(44, 34), startRadius: 0, endRadius: 35))
                line(base,.linearGradient(Gradient(colors: [.white.opacity(0.46), blue.opacity(0.15), .white.opacity(0.24)]),
                                          startPoint: pt(28,10), endPoint: pt(72,91)),0.7)
                g.translateBy(x: 7.5, y: 7.5)
                g.scaleBy(x: 0.85, y: 0.85)
            }
            var plate = Path()
            plate.move(to: pt(80, 22))
            plate.addLine(to: pt(80, 78))
            line(plate, .linearGradient(Gradient(colors: [.white, warm, Color(red: 1,green: 0.83,blue: 0.58)]),
                                        startPoint: pt(80,17), endPoint: pt(80,82)), small ? 11.5 : 9)
            var wave = Path()
            wave.move(to: pt(15, 64))
            wave.addCurve(to: pt(43, 64), control1: pt(24, 37), control2: pt(34, 91))
            wave.addCurve(to: pt(75, 61), control1: pt(52, 37), control2: pt(66, 91))
            line(wave,.linearGradient(Gradient(colors: [violet, blue]),startPoint: pt(15,64), endPoint: pt(67,60)),
                 small ? 9 : 7)
            var ray = Path()
            ray.move(to: pt(75, 61))
            ray.addLine(to: pt(40, 31))
            line(ray, .linearGradient(Gradient(colors: [aqua, aqua.opacity(0.9)]),
                                      startPoint: pt(40, 31), endPoint: pt(75, 61)), small ? 7 : 5.4)
            let radius: CGFloat = small ? 13.2 : 11.7
            let electron = Path(ellipseIn: CGRect(x: 38-radius, y: 31-radius, width: 2*radius, height: 2*radius))
            g.fill(electron,with:.radialGradient(Gradient(colors: [.white, aqua, blue]),
                   center:pt(35,24), startRadius:0, endRadius:22))
            var charge = Path()
            charge.move(to: pt(32,31))
            charge.addLine(to: pt(44,31))
            line(charge,.color(navy),small ? 5.2 : 3.75)
        }
        .accessibilityHidden(true)
    }
}
