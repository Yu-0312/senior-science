import SwiftUI

/// A row keeps its original bounds, even when a later measurement improves them.
struct Notebook: View {
    let lab: Mystery
    let copied: Bool
    let copy: () -> Void
    let close: (Int?) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 13) {
            HStack {
                Text("Measurements").font(.title.bold())
                Spacer()
                Text(lab.bracket).font(.headline.monospacedDigit())
                    .foregroundStyle(Color.sea).accessibilityLabel(lab.spokenRange)
            }
            Text("Each bar shows where the cutoff could still be after that pulse. Select a row to replay it without firing again.")
                .lineSpacing(3).fixedSize(horizontal: false, vertical: true)
            HStack {
                Text("Pulse").frame(width: 180, alignment: .leading)
                Text("240")
                Spacer()
                Text("700 nm")
                Text("After this pulse").frame(width: 166, alignment: .trailing)
                Spacer().frame(width: 20)
            }.font(.callout).foregroundStyle(Color.secondaryInk).padding(.horizontal, 16)
            ScrollView {
                VStack(spacing: 7) {
                    ForEach(lab.snapshots) { shot in
                        row(shot)
                    }
                }.padding(4)
            }
            HStack {
                Button(copied ? "Copied" : "Copy lab notes", action: copy)
                Spacer()
                Button("Done") { close(nil) }.keyboardShortcut(.defaultAction)
            }
        }.frame(width: 558, height: 442).padding(24)
            .background(Color.ink)
    }

    private func row(_ shot: Mystery.Snapshot) -> some View {
        let reading = shot.reading
        let summary = "Pulse \(shot.index). \(reading.fullText). \(reading.review ?? "") \(shot.explanation)"
        return Button { close(reading.nm) } label: {
            HStack(spacing: 8) {
                HStack(spacing: 8) {
                    Text(String(format: "%02d", shot.index)).foregroundStyle(Color.secondaryInk)
                    Image(systemName: reading.emitted ? "arrow.up.circle.fill" : "xmark.square.fill")
                        .foregroundStyle(reading.emitted ? Color.sea : Color.orange)
                    VStack(alignment: .leading, spacing: 3) {
                        Text("\(reading.nm) nm · \(reading.outcome)").font(.callout.bold())
                        if let p = reading.prediction {
                            Text("Predicted \(p.rawValue.lowercased())")
                                .font(.caption).foregroundStyle(Color.secondaryInk)
                        }
                    }
                }.frame(width: 180, alignment: .leading)
                interval(shot)
                Text(shot.change).frame(width: 166, alignment: .trailing)
                    .font(.callout.monospacedDigit())
                Image(systemName: "arrow.uturn.backward").frame(width: 20)
                    .foregroundStyle(Color.secondaryInk)
            }.padding(.horizontal, 12)
        }.buttonStyle(ChoiceStyle())
        .accessibilityLabel(summary)
        .accessibilityHint("Replay this measurement.")
        .help(shot.explanation)
    }

    private func interval(_ shot: Mystery.Snapshot) -> some View {
        GeometryReader { geo in
            let domain = Mystery.limits
            let scale = max(0, geo.size.width - 4) / CGFloat(domain.upperBound - domain.lowerBound)
            let left = CGFloat((shot.lower ?? domain.lowerBound) - domain.lowerBound) * scale
            let right = CGFloat((shot.upper ?? domain.upperBound) - domain.lowerBound) * scale
            ZStack(alignment: .leading) {
                Capsule().fill(.white.opacity(0.13)).frame(height: 6)
                Capsule().fill(shot.moved ? Color.sea : Color.secondaryInk)
                    .frame(width: max(3, right - left), height: 6).offset(x: left + 2)
                Rectangle().fill(.white).frame(width: 2, height: 15)
                    .offset(x: CGFloat(shot.reading.nm - domain.lowerBound) * scale + 1)
            }
        }.frame(height: 15).accessibilityHidden(true)
    }
}
