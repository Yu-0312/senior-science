import SwiftUI

/// The two limits come from recorded pulses. Always magnify the part of the
/// scale where another measurement might narrow the interval. One tick is
/// 0.01 V even when the full width of the scale is only a few hundredths.
struct BrakeScale: Equatable {
    let low: Int
    let high: Int

    init(low: Int, high: Int) {
        precondition(low >= 0 && low < high && high <= 80)
        self.low = low
        self.high = high
    }

    var remaining: Int { high - low - 1 }
    var interval: String { "\(DarkMeter.volts(low)) < Vₛ ≤ \(DarkMeter.volts(high))" }

    func fraction(_ tick: Int) -> Double {
        Double(min(high, max(low, tick)) - low) / Double(high - low)
    }

    func tick(at position: Double) -> Int {
        guard position.isFinite else { return low }
        return low + Int((min(1,max(0,position)) * Double(high-low)).rounded())
    }

    func adjacent(to value: Int, increasing: Bool) -> Int {
        if value < low { return increasing ? low : value }
        if value > high { return increasing ? value : high }
        return min(high, max(low, value + (increasing ? 1 : -1)))
    }
}

struct VoltageWindow: View {
    let scale: BrakeScale
    let value: Int
    let move: (Int) -> Void
    @State private var hover: Int?
    @FocusState private var focused: Bool
    private let edge: CGFloat = 12

    private var inRange: Bool { value >= scale.low && value <= scale.high }
    private var note: String {
        if let hover { return DarkMeter.volts(hover) }
        if scale.remaining == 0 { return "Replay" }
        if value > scale.low && value < scale.high { return DarkMeter.volts(value) }
        return "Choose"
    }

    var body: some View {
        VStack(spacing:6) {
            HStack {
                Text(scale.interval).font(.body.bold().monospacedDigit())
                Spacer()
                Text(scale.remaining == 0 ? "Gap 0.01 V" : "Step 0.01 V")
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(Color.secondaryInk)
                    .accessibilityLabel("Graduations every 0.01 volts")
            }
            VStack(spacing:0) {
                HStack {
                    endpoint(low:true)
                    Spacer()
                    Text(note).font(.callout.weight(.bold).monospacedDigit())
                        .foregroundStyle(hover == nil ? Color.secondaryInk : .white)
                        .accessibilityHidden(true)
                    Spacer()
                    endpoint(low:false)
                }.padding(.horizontal,8)
                if scale.remaining > 0 {
                    track
                }
            }
            .padding(.vertical,3)
            .background(.black.opacity(0.22), in:RoundedRectangle(cornerRadius:11))
            .overlay { RoundedRectangle(cornerRadius:11).stroke(focused ? Color.sea : Color.white.opacity(0.10)) }
            .accessibilityElement(children:.contain)
        }
        .onChange(of:scale) { _,_ in hover=nil }
    }

    private func endpoint(low: Bool) -> some View {
        let number = low ? scale.low : scale.high
        let label = low ? "Signal" : "Dark"
        let ink = low ? Color.sea : Color.orange
        return Button { move(number) } label: {
            HStack(spacing:4) {
                Image(systemName:low ? "bolt.fill" : "minus.circle")
                Text(label)
                Text(String(format:"%.2f",Double(number)/100)).monospacedDigit()
            }
            .font(.callout.weight(.semibold))
            .foregroundStyle(ink)
            .frame(height:27)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .help("Recall \(label.lowercased()) at \(DarkMeter.volts(number))")
        .accessibilityLabel("Recall \(label.lowercased()) at \(DarkMeter.volts(number))")
        .accessibilityAddTraits(value == number ? .isSelected : [])
    }

    private var track: some View {
        GeometryReader { geo in
            let width=max(1,geo.size.width-2*edge)
            let tick: (CGFloat)->Int = { x in scale.tick(at:(x-edge)/width) }
            Canvas { ctx, _ in
                func x(_ n:Int) -> CGFloat { edge + width * scale.fraction(n) }
                let rail=CGRect(x:edge,y:12,width:width,height:2)
                ctx.fill(Path(rail),with:.color(.secondaryInk.opacity(0.52)))
                for i in (scale.low+1)..<scale.high {
                    let h: CGFloat = i%5 == 0 ? 13 : 7
                    let mark=CGRect(x:x(i)-0.55,y:13-h/2,width:1.1,height:h)
                    ctx.fill(Path(mark),with:.color(.secondaryInk.opacity(0.85)))
                }
                let circle=CGRect(x:x(scale.low)-4,y:9,width:8,height:8)
                ctx.fill(Path(ellipseIn:circle),with:.color(.sea))
                let stop=CGRect(x:x(scale.high)-4,y:9,width:8,height:8)
                ctx.stroke(Path(stop),with:.color(.orange),lineWidth:2)
                if inRange {
                    let px=x(value)
                    var pointer=Path()
                    pointer.move(to:CGPoint(x:px-5,y:27))
                    pointer.addLine(to:CGPoint(x:px,y:20))
                    pointer.addLine(to:CGPoint(x:px+5,y:27))
                    pointer.closeSubpath()
                    ctx.fill(pointer,with:.color(.white))
                    if value != scale.low && value != scale.high {
                        ctx.fill(Path(CGRect(x:px-1.4,y:2,width:2.8,height:17)),with:.color(.white))
                    }
                }
                if let hover, hover != value {
                    let rect=CGRect(x:x(hover)-4,y:5,width:8,height:16)
                    ctx.stroke(Path(roundedRect:rect,cornerRadius:4),with:.color(.white),lineWidth:1.4)
                }
            }
            .contentShape(Rectangle())
            .onContinuousHover { phase in
                if case let .active(p)=phase { hover=tick(p.x) } else { hover=nil }
            }
            .gesture(DragGesture(minimumDistance:0).onChanged { drag in
                focused=true
                move(tick(drag.location.x))
            }.onEnded { _ in hover=nil })
        }
        .frame(height:31)
        .focusable()
        .focused($focused)
        .focusEffectDisabled()
        .onMoveCommand { direction in
            if direction == .left || direction == .right {
                hover=nil
                move(scale.adjacent(to:value,increasing:direction == .right))
            }
        }
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Voltage between your two closest readings")
        .accessibilityValue(DarkMeter.volts(value) + (inRange ? "" : ", outside the enlarged interval."))
        .accessibilityHint(inRange
            ? "Adjust by one hundredth of a volt. This does not record a pulse."
            : (value < scale.low ? "Increase to reach " + DarkMeter.volts(scale.low)
                                 : "Decrease to reach " + DarkMeter.volts(scale.high)))
        .accessibilityAdjustableAction { direction in
            move(scale.adjacent(to:value,increasing:direction == .increment))
        }
        .help("Choose a brake setting. The scale expands as the gap narrows.")
    }
}
