import SwiftUI

/// Only public observations enter the map. No access to the sealed plates.
struct FlashMap {
    let history: [Twins.Shot]
    let rebuilding: Bool
    private(set) var kept: Set<Int>
    private(set) var nm: Int
    var focus: Twins.Pair?

    init(history: [Twins.Shot], nm: Int, rebuilding: Bool) {
        self.history = history
        self.kept = Set(history.map(\.nm))
        self.nm = nm
        self.rebuilding = rebuilding
    }

    func mismatch(_ pair: Twins.Pair) -> Twins.Shot? {
        history.first { kept.contains($0.nm) && pair.response($0.nm) != $0.outcome }
    }
    var remaining: [Twins.Pair] { Twins.pairs.filter { mismatch($0) == nil } }
    var counts: [Int] {
        remaining.reduce(into: [0, 0, 0, 0]) { $0[$1.response(nm)] += 1 }
    }
    var useful: Bool { counts.filter { $0 > 0 }.count > 1 }
    var tested: Bool { history.contains { $0.nm == nm } }

    // Just three gaps between cutoff wavelengths can split hypotheses.
    // Flashes from the same gap give identical evidence.
    var irreducible: Bool {
        guard rebuilding, remaining.count == 1, kept.count < Twins.metals.count else { return false }
        return kept.allSatisfy { wavelength in
            var copy = self
            copy.toggle(wavelength)
            return copy.remaining.count > 1
        }
    }
    mutating func tune(_ position: Int) {
        guard !rebuilding else { return }
        nm = min(700, max(240, Int((Double(position) / 5).rounded()) * 5))
    }
    mutating func toggle(_ wavelength: Int) {
        guard rebuilding, history.contains(where: { $0.nm == wavelength }) else { return }
        if !kept.insert(wavelength).inserted { kept.remove(wavelength) }
    }
    mutating func useAll(_ active: Bool) {
        guard rebuilding else { return }
        kept = active ? Set(history.map(\.nm)) : []
    }

    var explanation: String {
        if let pair = focus {
            if let shot = mismatch(pair) {
                return "At \(shot.nm) nm this pair predicts “\(Twins.labels[pair.response(shot.nm)])”. The detectors recorded “\(Twins.labels[shot.outcome])”."
            }
            if rebuilding { return "This pair fits every selected flash. Which observation could rule out another pair?" }
            let result = pair.response(nm)
            return "At \(nm) nm this pair predicts “\(Twins.labels[result])”. " +
                (counts[result] == 1 ? "No other remaining pair predicts that outcome." : "\(counts[result]) pairs would give that reading.")
        }
        if rebuilding {
            if kept.isEmpty { return "Without a measurement, all 12 pairs fit. Bring back one flash at a time." }
            if irreducible { return "One pair fits. Each selected flash is essential. Remove any one to see a rival return." }
            if remaining.count == 1 { return "One pair fits, but you can still remove evidence. Can you find a smaller proof?" }
            return "Several pairs fit. Choose one to inspect it, or add a flash that separates them."
        }
        return "Read A down the side and B across the top. Select a pair to test its prediction. Crosses mark conflicts with recorded flashes."
    }
}

struct HypothesisMap: View {
    @State var map: FlashMap
    let finish: (Int?) -> Void
    private let columns = Array(repeating:GridItem(.flexible(),spacing:6),count:5)
    private var title: String { map.rebuilding ? "Which flashes do you need?" : "Which pairs could you separate?" }
    private var left: String {
        let n = map.remaining.count
        return n == 1 ? "1 pair fits" : "\(n) pairs fit"
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(map.rebuilding ? "TWIN PLATES    /    REBUILD THE PROOF" : "TWIN PLATES    /    BEFORE THE FLASH")
                        .font(.system(size: 12, weight: .bold, design: .monospaced))
                        .tracking(1).foregroundStyle(Color.sea)
                    Text(title).font(.system(size: 25, weight: .bold, design: .rounded))
                }
                Spacer()
                Button { finish(nil) } label: { Image(systemName: "xmark.circle.fill").font(.title2) }
                    .accessibilityLabel("Close without changing the investigation")
                    .buttonStyle(.plain).keyboardShortcut(.cancelAction)
            }
            HStack(alignment: .top, spacing: 16) {
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        Text(left).font(.headline).monospacedDigit().foregroundStyle(Color.sea)
                        Spacer()
                        Text(map.rebuilding ? "Ruled out by" : "Predictions at \(map.nm) nm")
                            .foregroundStyle(Color.secondaryInk).monospacedDigit()
                    }
                    matrix
                }.padding(15).frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.top).panel(17)
                Group {
                    if map.rebuilding { evidence } else { preview }
                }.padding(15).frame(width:286).frame(maxHeight:.infinity,alignment:.top).panel(17)
            }
            HStack(alignment:.center, spacing:18) {
                VStack(alignment:.leading,spacing:5) {
                    if let focus=map.focus {
                        Button { map.focus=nil } label: {
                            Label(focus.description,systemImage:"xmark.circle").font(.headline)
                        }.buttonStyle(.plain).foregroundStyle(Color.sea)
                        .accessibilityLabel("Clear selection. " + focus.description)
                    }
                    Text(map.explanation).font(.system(size:14)).lineSpacing(1)
                        .fixedSize(horizontal:false,vertical:true)
                }.frame(maxWidth:.infinity,alignment:.leading)
                Button(map.rebuilding ? "Back to results" : "Set \(map.nm) nm") {
                    finish(map.rebuilding ? nil : map.nm)
                }.buttonStyle(ChoiceStyle(primary:true)).frame(width:160)
                    .disabled(!map.rebuilding && map.tested)
                    .keyboardShortcut(.defaultAction)
            }.frame(height:76)
        }.padding(22).frame(width:806,height:528).font(.system(size:14))
            .deskBackdrop().foregroundStyle(Color.white).tint(Color.sea)
    }

    private var matrix: some View {
        LazyVGrid(columns:columns,spacing:6) {
            Text("A ↓  B →").foregroundStyle(Color.secondaryInk).accessibilityHidden(true)
            ForEach(Twins.metals.indices,id:\.self) { i in heading(i) }
            ForEach(Twins.metals.indices,id:\.self) { i in
                heading(i)
                ForEach(Twins.metals.indices,id:\.self) { j in
                    if i == j {
                        Image(systemName:"minus").frame(maxWidth:.infinity,minHeight:47)
                            .foregroundStyle(.white.opacity(0.26)).accessibilityHidden(true)
                    } else {
                        tile(Twins.Pair(a:Twins.metals[i],b:Twins.metals[j]))
                    }
                }
            }
        }
    }
    private func heading(_ i:Int) -> some View {
        let metal=Twins.metals[i]
        return VStack(spacing:2) {
            Text(metal.rawValue).font(.system(size:13,weight:.semibold)).lineLimit(1).minimumScaleFactor(0.88)
            Text(String(format:"%.1f nm",metal.cutoff)).font(.caption).monospacedDigit().foregroundStyle(Color.secondaryInk)
        }.frame(height:38).accessibilityElement(children:.combine)
    }
    private func hue(_ code:Int) -> Color { [Color.secondaryInk,.orange,.cyan,.sea][code] }
    private func tile(_ pair:Twins.Pair) -> some View {
        let blocked=map.mismatch(pair)
        let code=pair.response(map.nm)
        let active = map.focus == pair
        let tint:Color = blocked != nil ? Color.secondaryInk : map.rebuilding ? Color.sea : hue(code)
        let name=blocked.map { map.rebuilding ? "\($0.nm) nm" : "Out" } ?? (map.rebuilding ? "Fits" : Twins.labels[code])
        let icon=blocked != nil ? "xmark" : map.rebuilding ? "checkmark" : ["circle.dashed","arrow.right","arrow.left","arrow.left.and.right"][code]
        return Button {
            map.focus=active ? nil : pair
        } label:{
            VStack(spacing:3) {
                Image(systemName:icon).font(.system(size:12,weight:.bold))
                Text(name).font(.system(size:12,weight:.semibold)).monospacedDigit()
            }.frame(maxWidth:.infinity,minHeight:47)
                .foregroundStyle(tint)
                .background(tint.opacity(blocked == nil ? 0.14 : 0.045),in:RoundedRectangle(cornerRadius:8))
                .overlay(RoundedRectangle(cornerRadius:8).stroke(active ? Color.white : .clear,lineWidth:2))
        }.buttonStyle(.plain)
            .accessibilityLabel(pair.description + ". " + (blocked.map { "Ruled out by \($0.nm) nanometers" } ?? name))
            .accessibilityAddTraits(active ? .isSelected : [])
    }

    private var preview: some View {
        let bins = map.counts
        let worst = bins.max() ?? 0
        return VStack(alignment:.leading,spacing:9) {
            HStack {
                Text("Trial wavelength").font(.headline)
                Spacer()
                Text("\(map.nm) nm").bold().monospacedDigit().foregroundStyle(Color.sea)
            }
            Spectrum(nm:Binding(get:{map.nm},set:{map.tune($0)}))
            Text("Pairs by prediction").font(.headline)
            ForEach([3,2,1,0],id:\.self) { index in
                HStack(spacing:8) {
                    Text(Twins.labels[index]).frame(width:62,alignment:.leading)
                    GeometryReader { g in
                        Capsule().fill(Color.white.opacity(0.1))
                        Capsule().fill(hue(index)).frame(width:g.size.width*CGFloat(bins[index])/CGFloat(max(1,map.remaining.count)))
                    }.frame(height:8)
                    Text("\(bins[index])").frame(width:21,alignment:.trailing).monospacedDigit()
                }.accessibilityElement(children:.combine)
            }
            Text(map.tested ? "Already recorded. Try a wavelength between two cutoffs." :
                map.useful ? "Any reading leaves at most \(worst) " + (worst == 1 ? "pair." : "pairs.") : "All pairs predict the same result. Move the wavelength to split them.")
                .font(.callout).foregroundStyle(Color.secondaryInk).fixedSize(horizontal:false,vertical:true)
        }
    }

    private var evidence: some View {
        VStack(alignment:.leading,spacing:11) {
            Text("Keep \(map.kept.count) of \(map.history.count) flashes").font(.headline).monospacedDigit()
            Text("Uncheck a flash and see which hypotheses return. The original log stays intact.")
                .font(.callout).foregroundStyle(Color.secondaryInk).fixedSize(horizontal:false,vertical:true)
            ScrollView {
                VStack(alignment:.leading,spacing:6) {
                    ForEach(map.history) { shot in
                        Toggle(isOn:Binding(get:{map.kept.contains(shot.nm)},set:{value in
                            if value != map.kept.contains(shot.nm) { map.toggle(shot.nm) }
                        })) {
                            HStack {
                                Text("\(shot.nm) nm").monospacedDigit().bold()
                                Spacer()
                                Text(Twins.labels[shot.outcome]).foregroundStyle(Color.secondaryInk)
                            }.padding(.vertical,5)
                        }.toggleStyle(.checkbox)
                    }
                }.padding(.horizontal,5)
            }
            HStack {
                Button("Use all") { map.useAll(true) }.disabled(map.kept.count == map.history.count)
                Button("Clear selection") { map.useAll(false) }.disabled(map.kept.isEmpty)
            }
        }
    }
}
