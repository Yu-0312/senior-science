import SwiftUI

/// Count independent absorption events in equal time windows. Every lane is
/// one photon and has its own energy balance, regardless of the chosen rate.
struct PhotonBudget {
    let beam: Beam
    var cost: Double { beam.metal.workFunction }
    var shortfall: Double { max(0,cost-beam.energy) }
    var surplus: Double { beam.maximumEnergy }
    var absorbed: Double { min(cost,beam.energy) }
    var nearEdge: Bool { abs(beam.energy-cost) < 0.22 }
    var result: String {
        beam.emits ? "Up to \(energy(surplus)) per electron" : "\(energy(shortfall)) short per photon"
    }
    func energy(_ value: Double) -> String {
        String(format: "%.3f eV", value)
    }
    func range(detail: Bool) -> ClosedRange<Double> {
        guard detail else { return 0...5.5 }
        let margin=max(0.025,ceil(abs(beam.energy-cost)*150)/100)
        return (cost-margin)...(cost+margin)
    }
    func response(_ count:Int) -> String {
        guard beam.emits else { return "No electrons escape" }
        return count == 1 ? "1 electron escapes" : "\(count) electrons escape"
    }
    var description: String {
        "Each photon carries \(beam.photonLabel). \(beam.metal.rawValue) needs \(energy(cost)). " + result + "."
    }
}

/// Render the contribution and surplus on one calibrated scale. The
/// dashed gap is missing energy and never a negative kinetic energy.
struct PhotonTrack: View {
    let budget: PhotonBudget
    var detail=false
    var rows=1
    var slots=1
    var body: some View {
        Canvas { g,size in
            let domain=budget.range(detail:detail)
            func x(_ e:Double)->CGFloat {
                size.width * (e-domain.lowerBound)/(domain.upperBound-domain.lowerBound)
            }
            let edge=x(budget.cost), end=x(budget.beam.energy)
            let spacing=size.height/Double(slots), h=min(18,spacing*0.52)
            let tint=budget.beam.tint
            for index in 0..<slots {
                let y=spacing*(Double(index)+0.5)
                let lane=CGRect(x:0,y:y-h/2,width:size.width,height:h)
                let mask=Path(roundedRect:lane,cornerRadius:h/3)
                g.fill(mask,with:.color(.white.opacity(index < rows ? 0.09:0.032)))
                if index >= rows { continue }
                g.drawLayer { layer in
                    layer.clip(to:mask)
                    let spent=CGRect(x:0,y:lane.minY,width:x(budget.absorbed),height:h)
                    layer.fill(Path(spent),with:.linearGradient(Gradient(colors:[tint.opacity(0.68),tint]),
                               startPoint:.zero,endPoint:CGPoint(x:spent.width,y:0)))
                    if end>edge {
                        let surplus=CGRect(x:edge,y:lane.minY,width:end-edge,height:h)
                        layer.clip(to:Path(surplus))
                        layer.fill(Path(surplus),with:.color(.sea))
                        for a in stride(from:edge-h,through:end,by:7) {
                            var slash=Path()
                            slash.move(to:CGPoint(x:a,y:lane.maxY))
                            slash.addLine(to:CGPoint(x:a+h*0.6,y:lane.minY))
                            layer.stroke(slash,with:.color(.ink.opacity(0.65)),lineWidth:1.8)
                        }
                    } else if end<edge {
                        let gap=CGRect(x:end,y:lane.minY+1,width:edge-end,height:h-2)
                        layer.stroke(Path(gap),with:.color(.amber),style:StrokeStyle(lineWidth:1.8,dash:[5,3]))
                    }
                }
            }
            let marker=CGRect(x:edge-1,y:0,width:2,height:size.height)
            g.fill(Path(marker),with:.color(.white))
        }
        .accessibilityHidden(true)
    }
}

/// A reversible rate comparison isolated from the current trial and notebook.
struct BudgetSheet: View {
    let budget: PhotonBudget
    @State private var rate: Int
    @State private var detail: Bool
    @Environment(\.dismiss) private var dismiss

    init(beam: Beam) {
        let reading=PhotonBudget(beam:beam)
        budget=reading
        _rate=State(initialValue:max(1,min(5,Int(beam.flux))))
        _detail=State(initialValue:reading.nearEdge)
    }

    private var axis: some View {
        let range=budget.range(detail:detail)
        let position=(budget.cost-range.lowerBound)/(range.upperBound-range.lowerBound)
        return GeometryReader { frame in
            HStack {
                Text(budget.energy(range.lowerBound))
                Spacer()
                Text(budget.energy(range.upperBound))
            }.foregroundStyle(Color.secondaryInk)
            Text("φ  " + budget.energy(budget.cost)).fontWeight(.semibold)
                .position(x:frame.size.width * position,y:8)
        }.font(.callout.monospacedDigit()).frame(height:16)
    }

    private var lanes: some View {
        HStack(spacing:12) {
            VStack(spacing:0) {
                ForEach(1...5, id:\.self) { i in
                    HStack(spacing:6) {
                        Image(systemName:"waveform")
                        Text("\(i)").monospacedDigit()
                    }.foregroundStyle(i<=rate ? budget.beam.tint : Color.secondaryInk.opacity(0.4))
                        .frame(height:34)
                }
                Color.clear.frame(width:1,height:24)
            }.frame(width:42)
            VStack(spacing:8) {
                PhotonTrack(budget:budget,detail:detail,rows:rate,slots:5).frame(height:170)
                axis
            }
            VStack(spacing:0) {
                ForEach(1...5, id:\.self) { i in
                    Image(systemName:i>rate ? "minus" : budget.beam.emits ? "arrow.up.right.circle.fill" : "lock.fill")
                        .foregroundStyle(i>rate ? Color.secondaryInk.opacity(0.4) :
                                         budget.beam.emits ? .sea : .amber)
                        .frame(width:24,height:34)
                }
                Color.clear.frame(width:1,height:24)
            }.frame(width:28)
        }.accessibilityElement(children:.ignore)
            .accessibilityLabel("Energy per photon")
            .accessibilityValue(budget.description + " " + budget.response(rate))
    }

    private var controls: some View {
        HStack(spacing:6) {
            Text("Photon rate").fontWeight(.medium).padding(.trailing,4)
            ForEach(1...5,id:\.self) { i in
                Button { rate=i } label: {
                    Text("\(i)×").fontWeight(.semibold).frame(width:42,height:32)
                        .foregroundStyle(i==rate ? Color.ink:.white)
                        .background(i==rate ? Color.sea:.white.opacity(0.08),in:RoundedRectangle(cornerRadius:8))
                        .contentShape(Rectangle())
                }.buttonStyle(.plain).keyboardShortcut(KeyEquivalent(Character(String(i))),modifiers:[])
                    .accessibilityLabel("\(i) times the photon rate")
                    .accessibilityValue(budget.response(i)+". "+budget.result)
                    .accessibilityAddTraits(i==rate ? .isSelected:[])
            }
            Spacer()
            if budget.nearEdge {
                Button { detail.toggle() } label: {
                    Label(detail ? "Full scale" : "Zoom to threshold",
                          systemImage:detail ? "minus.magnifyingglass" : "plus.magnifyingglass")
                }.controlSize(.large)
            }
        }
    }
    var body: some View {
        VStack(alignment:.leading,spacing:14) {
            HStack {
                VStack(alignment:.leading,spacing:5) {
                    Text("One photon per electron").font(.system(size:24,weight:.bold,design:.rounded))
                    Text("\(Int(budget.beam.wavelength)) nm  ·  \(budget.beam.metal.rawValue)  ·  \(budget.beam.photonLabel) per photon")
                        .foregroundStyle(Color.secondaryInk).monospacedDigit()
                }
                Spacer()
                Button("Done") { dismiss() }.controlSize(.large).keyboardShortcut(.cancelAction)
            }
            controls
            VStack(alignment:.leading,spacing:6) {
                HStack {
                    Text(detail ? "Close-up near the escape threshold" : "Each row is one photon")
                        .foregroundStyle(Color.secondaryInk)
                    Spacer()
                    Text("White line  ·  escape energy φ").fontWeight(.semibold)
                }.font(.callout)
                lanes
            }.padding(14).panel(14)
            HStack {
                Text(budget.response(rate)).fontWeight(.heavy)
                Spacer()
                Text(budget.result).monospacedDigit().fontWeight(.semibold)
            }.foregroundStyle(budget.beam.emits ? Color.sea:.amber)
            Text(budget.beam.emits
                 ? "The striped part can become kinetic energy. More photons release more electrons, each with the same maximum energy."
                 : "The dashed gap is energy each photon lacks. More photons arrive in the same time, each still below the escape threshold.")
                .lineSpacing(2).fixedSize(horizontal:false,vertical:true)
            Label("Model preview only. Your lab settings and recorded trials stay the same.",systemImage:"info.circle")
                .font(.callout).foregroundStyle(Color.secondaryInk)
        }
        .padding(22).frame(width:688,height:508).font(.system(size:15))
        .deskBackdrop().foregroundStyle(Color.white).tint(Color.sea).preferredColorScheme(.dark)
    }
}
