import SwiftUI

/// A voltage-ordered view of the scans the learner actually made.
/// An unresolved single photon stays neutral until a violet-only scan.
struct ScanLedger {
    let rows: [Beacon.Scan]
    let columns: [Beacon.Pulse]
    let active: Int?
    let canReplay: Bool

    init(_ receiver: Beacon) {
        rows=receiver.scans.sorted { $0.ticks < $1.ticks }
        columns=receiver.pulses
        active=(receiver.current ?? receiver.scans.last)?.ticks
        canReplay=receiver.drift == nil
    }

    func bounds(of index: Int) -> [Int] {
        guard columns.indices.contains(index) else { return [] }
        return [rows.last { $0.counts[index] > 0 }?.ticks,
                rows.first { $0.counts[index] == 0 }?.ticks].compactMap { $0 }
    }

    func transition(_ index: Int) -> String {
        let ends=bounds(of:index)
        if ends.isEmpty { return "No scans yet" }
        guard ends.count==2 else { return "One limit measured" }
        let gap=ends[1]-ends[0]
        return gap==1 ? "One tick apart" : "\(gap-1) untested " + (gap==2 ? "tick" : "ticks") + " inside"
    }

    /// Snap to an actual measurement, even when the visible gap spans
    /// dozens of ticks. Equal distances select the lower voltage.
    func nearest(to tick:Double) -> Int? {
        guard tick.isFinite else { return nil }
        return rows.min { abs(Double($0.ticks)-tick) < abs(Double($1.ticks)-tick) }?.ticks
    }

    func adjacent(to tick:Int?, forward:Bool) -> Int? {
        guard let tick else { return forward ? rows.first?.ticks : rows.last?.ticks }
        if forward { return rows.first { $0.ticks>tick }?.ticks ?? rows.last?.ticks }
        return rows.last { $0.ticks<tick }?.ticks ?? rows.first?.ticks
    }
}

/// Rows in the table are equally spaced. This overview is proportional to
/// voltage. A gap at the detector has a hollow mark. Untested settings are
/// left empty. Inspecting the trace cannot change the receiver.
private struct ScanTrace: View {
    let ledger: ScanLedger
    let column: Int
    let focus: Int?
    let select: (Int) -> Void
    @FocusState private var focused: Bool

    private func step(_ forward:Bool) {
        if let next=ledger.adjacent(to:focus,forward:forward), next != focus { select(next) }
    }

    private var reading:String {
        guard let row=ledger.rows.first(where:{$0.ticks==focus}) else { return "No scans yet" }
        let count=row.counts[column]
        return row.voltage+" · "+(count==0 ? "Miss" : count==1 ? "1 electron" : "\(count) electrons")
    }

    var body: some View {
        let tint=ledger.columns[column].source.ink
        HStack(alignment:.top,spacing:8) {
            VStack(alignment:.trailing,spacing:1) {
                Text("Hit").foregroundStyle(tint)
                Text("Miss").foregroundStyle(Color.secondaryInk)
            }.frame(width:36,height:34)
            VStack(spacing:0) {
                GeometryReader { proxy in
                    let dx=(proxy.size.width-16)/80
                    Canvas { ctx,size in
                        let upper=CGFloat(9), lower=CGFloat(25)
                        for i in 0...8 {
                            let x=8+CGFloat(10*i)*dx
                            ctx.fill(Path(CGRect(x:x-0.5,y:3,width:1,height:28)),with:.color(.white.opacity(0.15)))
                        }
                        for scan in ledger.rows {
                            let x=8+CGFloat(scan.ticks)*dx
                            let hit=scan.counts[column]>0
                            if scan.ticks==focus {
                                let pin=Path(roundedRect:CGRect(x:x-4,y:0,width:8,height:34),cornerRadius:4)
                                ctx.fill(pin,with:.color(.white.opacity(0.22)))
                                ctx.stroke(pin,with:.color(.white),lineWidth:1)
                            }
                            let r=min(3.5,dx*0.38)
                            let dot=Path(ellipseIn:CGRect(x:x-r,y:(hit ? upper:lower)-r,width:2*r,height:2*r))
                            if hit { ctx.fill(dot,with:.color(tint)) }
                            else { ctx.stroke(dot,with:.color(.white),lineWidth:1.3) }
                        }
                    }
                    .contentShape(Rectangle())
                    .gesture(DragGesture(minimumDistance:0).onChanged { p in
                        focused=true
                        if let v=ledger.nearest(to:Double((p.location.x-8)/dx)), v != focus { select(v) }
                    })
                }.frame(height:34)
                HStack {
                    Text("0 V")
                    Spacer()
                    Text(reading).fontWeight(.bold).foregroundStyle(Color.sea)
                    Spacer()
                    Text("0.80 V")
                }.foregroundStyle(Color.secondaryInk)
            }
        }
        .font(.caption.monospacedDigit())
        .padding(.horizontal,7).padding(.vertical,3)
        .background(Color.ink,in:RoundedRectangle(cornerRadius:10))
        .overlay { RoundedRectangle(cornerRadius:10).stroke(Color.sea.opacity(focused ? 1 : 0)) }
        .focusable().focused($focused).focusEffectDisabled()
        .onMoveCommand { key in
            if key == .left || key == .right { step(key == .right) }
        }
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Recorded voltages for pulse \(column+1)")
        .accessibilityValue(reading)
        .accessibilityAdjustableAction { direction in step(direction == .increment) }
        .accessibilityHint("Move between measured voltages. This does not set the dial.")
        .help("Drag or use the arrow keys to inspect measured voltages. Blank positions have no scan.")
    }
}

/// The column anchors stay visible while scrolling the history. Only the
/// replay button can move the dial. Inspecting a column never fires a flash.
struct ScanMap: View {
    let ledger: ScanLedger
    let close: (Int?) -> Void
    @State private var column: Int
    @State private var focus: Int?
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    init(receiver: Beacon, close: @escaping (Int?) -> Void) {
        let record=ScanLedger(receiver)
        ledger=record
        self.close=close
        let slot=receiver.selectedPulse ?? 0
        _focus=State(initialValue:record.canReplay ? record.active : record.bounds(of:slot).first)
        _column=State(initialValue:slot)
    }

    var body: some View {
        VStack(spacing:12) {
            HStack {
                Text("Scan map").font(.system(size:25,weight:.bold,design:.rounded))
                Spacer()
                Text("Electrons collected per pulse").foregroundStyle(Color.secondaryInk)
                Button("Done") { close(nil) }.controlSize(.large).keyboardShortcut(.cancelAction)
            }
            ScrollViewReader { proxy in
                VStack(spacing:5) {
                    HStack(spacing:5) {
                        Text("Brake").frame(width:80)
                        ForEach(ledger.columns) { pulse in
                            Button {
                                column=pulse.id
                                if let edge=ledger.bounds(of:column).first {
                                    show(edge,in:proxy)
                                }
                            } label: {
                                PacketLens(pulse:pulse,selected:pulse.id==column)
                                    .contentShape(Rectangle())
                            }.buttonStyle(.plain)
                                .accessibilityLabel(pulse.label)
                                .accessibilityValue(pulse.finding)
                                .accessibilityAddTraits(pulse.id==column ? .isSelected : [])
                                .help(pulse.label+"\nShow its measured limits")
                        }
                        Text("Observation").frame(width:121)
                    }.padding(.horizontal,8).font(.callout.weight(.semibold))
                    ScrollView {
                        LazyVStack(spacing:4) {
                            ForEach(ledger.rows) { scan in row(scan).id(scan.ticks) }
                            if ledger.rows.count < 4 {
                                VStack(spacing:6) {
                                    Label("Choose another pulse above to compare limits.",systemImage:"scope")
                                        .foregroundStyle(Color.sea).fontWeight(.medium)
                                    Text("The outlines mark the highest voltage with a hit and the lowest without.")
                                    if ledger.columns.contains(where:{ $0.source == .unknown }) {
                                        Text("Gray photons could still be blue or violet.")
                                    }
                                }.font(.callout).foregroundStyle(Color.secondaryInk).padding(.top,18)
                            }
                        }.padding(.vertical,4)
                    }.onAppear {
                        if let focus { proxy.scrollTo(focus,anchor:.center) }
                    }
                    ScanTrace(ledger:ledger,column:column,focus:focus) { tick in
                        focus=tick
                        proxy.scrollTo(tick,anchor:.center)
                    }
                    limits(proxy)
                }
            }
        }
        .font(.system(size:15)).monospacedDigit().foregroundStyle(Color.white).tint(.sea)
        .padding(20).frame(width:682,height:536).deskBackdrop().preferredColorScheme(.dark)
    }

    private func show(_ tick:Int, in proxy:ScrollViewProxy) {
        focus=tick
        withAnimation(reduceMotion ? nil : .easeInOut(duration:0.22)) {
            proxy.scrollTo(tick,anchor:.center)
        }
    }

    private func row(_ scan:Beacon.Scan) -> some View {
        let chosen=scan.ticks==focus
        let edge=ledger.bounds(of:column).contains(scan.ticks)
        return Button { focus=scan.ticks } label: {
            HStack(spacing:5) {
                Text(scan.voltage).frame(width:80)
                    .foregroundStyle(chosen ? Color.sea : Color.white)
                ForEach(ledger.columns) { pulse in
                    let n=scan.counts[pulse.id]
                    let tint=pulse.source.ink
                    let ring=edge && column==pulse.id
                    Text(String(n)).font(.system(size:15,weight:.bold,design:.monospaced))
                        .frame(maxWidth:.infinity,minHeight:29)
                        .foregroundStyle(n==0 ? Color.secondaryInk : Color.ink)
                        .background(n==0 ? Color.white.opacity(0.055) : tint.opacity(n==5 ? 1:0.76),
                                    in:RoundedRectangle(cornerRadius:6))
                        .overlay(RoundedRectangle(cornerRadius:6)
                            .strokeBorder(ring ? Color.white : Color.clear,lineWidth:2))
                }
                Text(scan.signal.rawValue).font(.callout.weight(.medium)).frame(width:121)
            }.padding(.horizontal,8).padding(.vertical,4)
                .background(chosen ? Color.sea.opacity(0.14) : Color.clear,in:RoundedRectangle(cornerRadius:8))
                .contentShape(Rectangle())
        }.buttonStyle(.plain).accessibilityLabel(scan.summary)
            .accessibilityAddTraits(chosen ? .isSelected : [])
            .help(scan.summary)
    }

    private func limits(_ proxy:ScrollViewProxy) -> some View {
        let pulse=ledger.columns[column]
        return VStack(alignment:.leading,spacing:10) {
            HStack {
                Text(pulse.label).foregroundStyle(pulse.source.ink)
                Spacer()
                Text(pulse.finding).fontWeight(.semibold)
            }
            HStack {
                ForEach(ledger.bounds(of:column),id:\.self) { tick in
                    Button { show(tick,in:proxy) } label: {
                        Label(DarkMeter.volts(tick),systemImage:tick==pulse.detectedThrough ? "bolt.fill" : "circle.dashed")
                    }.help(tick==pulse.detectedThrough ? "Highest detected voltage" : "Lowest silent voltage")
                }
                Text(ledger.transition(column)).font(.callout).foregroundStyle(Color.secondaryInk)
                Spacer()
                if ledger.canReplay,let focus {
                    Button("Replay "+DarkMeter.volts(focus)) { close(focus) }
                        .buttonStyle(.borderedProminent).keyboardShortcut(.defaultAction)
                } else {
                    Text("Recorded scans").foregroundStyle(Color.secondaryInk)
                }
            }.controlSize(.large)
        }.padding(14).panel(16)
    }
}
