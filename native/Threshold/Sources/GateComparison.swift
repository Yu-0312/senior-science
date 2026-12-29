import SwiftUI

/// Two recorded 1× pulses. Each contact is located on the same physical
/// clock. In particular, an electron cannot keep moving after collection.
struct GateComparison: Equatable {
    let pair: FlightPair
    let position: Double

    struct Row: Identifiable {
        let ticks: Int
        let reading: FlightProbe.Reading
        let duration: Double
        let collected: Bool
        var id: Int { ticks }
        var voltage: String { DarkMeter.volts(ticks) }
        var meter: String { collected ? "Meter on" : "Meter dark" }
        func indicator(at time: Double) -> DarkMeter.Indicator {
            .reading(collected:collected,progress:time/duration)
        }
        var times: [Double] { reading.times.map { $0*duration } }
        var instants: String { times.map(Flight.positionText).joined(separator:"  •  ") }
        var label: String { voltage+" · "+meter+" · "+reading.headline+(times.isEmpty ? "" : " · "+instants) }
    }
    var rows: [Row] {
        [Row(ticks:pair.low,reading:FlightProbe(flight:pair.passing,position:position).reading,
             duration:pair.arrival,collected:true),
         Row(ticks:pair.high,reading:FlightProbe(flight:pair.returning,position:position).reading,
             duration:1,collected:false)]
    }
    var finding: String {
        switch rows[1].reading {
        case .pair: "The electron that crosses twice leaves the meter dark. The one that crosses once reaches the collector."
        case .tangent: "One electron stops at the sensor for an instant and turns back. It touches the plane without crossing."
        case .beyond: "The electron turns back before it reaches the sensor. The same sensor still detects the other pulse."
        case .passage: ""
        }
    }
    var heading: String { "Fixed sensor · "+Flight.positionText(position)+" of the gap" }
    var summary: String {
        ([heading+" · sodium, 460 nm · Model time relative to the return flight"] + rows.map(\.label) + [finding]).joined(separator:"\n")
    }
}

/// A solid mark is an outward contact. A return is hollow. The vertical
/// cap is the end of the flight, even if the other electron is still moving.
private struct ContactTrace: View {
    let row: GateComparison.Row
    var time: Double?
    var body: some View {
        Canvas { g,size in
            let x:(Double)->Double = { 6+(size.width-12)*$0 }
            let mid=size.height/2
            let ink:Color = row.collected ? .sea : .amber
            let base=CGRect(x:6,y:mid-1,width:x(row.duration)-6,height:2)
            g.fill(Path(base),with:.color(ink.opacity(0.72)))
            for i in 0...10 {
                let p=x(Double(i)/10)
                g.fill(Path(CGRect(x:p-0.5,y:mid-5,width:1,height:10)),with:.color(.white.opacity(0.29)))
            }
            g.fill(Path(CGRect(x:x(row.duration)-1,y:mid-6,width:2,height:12)),with:.color(ink))
            for (i,t) in row.times.enumerated() {
                let dot=Path(ellipseIn:CGRect(x:x(t)-4.5,y:mid-4.5,width:9,height:9))
                g.fill(dot,with:.color(i == 0 ? ink : .ink))
                g.stroke(dot,with:.color(ink),lineWidth:1.8)
            }
            if let time {
                g.fill(Path(CGRect(x:x(time)-1,y:1,width:2,height:size.height-2)),with:.color(.white))
            }
        }.frame(height:22).accessibilityHidden(true)
    }
}

struct SensorEvidence: View {
    let note: GateComparison
    var body: some View {
        VStack(alignment:.leading,spacing:6) {
            HStack {
                Label(note.heading,systemImage:"scope").font(.headline)
                Spacer()
                Text("Shared flight clock").font(.callout).foregroundStyle(Color.secondaryInk)
            }
            ForEach(note.rows) { row in
                HStack(spacing:9) {
                    Text(row.voltage).fontWeight(.semibold).frame(width:57,alignment:.leading)
                    Text(row.meter).frame(width:85,alignment:.leading).foregroundStyle(row.collected ? Color.sea : Color.amber)
                    ContactTrace(row:row)
                    Text(row.instants.isEmpty ? "No contact" : row.instants).frame(width:143,alignment:.trailing)
                }
            }
            Text(note.finding).font(.callout).fixedSize(horizontal:false,vertical:true)
        }.padding(14).background(Color.surface,in:RoundedRectangle(cornerRadius:17))
            .accessibilityElement(children:.ignore).accessibilityLabel(note.summary)
    }
}

struct CompareSensor: View {
    let pair: FlightPair
    let channel: DarkMeter.Channel
    @Binding var position: Double
    @State var time = 0.5
    let close: () -> Void
    let pin: (Double) -> Void
    private var note: GateComparison { GateComparison(pair:pair,position:position) }

    var body: some View {
        VStack(spacing:10) {
            HStack {
                Label("Fixed sensor",systemImage:"scope").fontWeight(.semibold)
                Text(Flight.positionText(position)).foregroundStyle(Color.sea).frame(minWidth:76,alignment:.leading)
                Slider(value:$position,in:0.01...1,step:0.001).accessibilityLabel("Shared sensor across both gaps")
                    .accessibilityValue(Flight.positionText(position)+". "+note.finding)
                Button("At turn") { position=pair.turn;time=0.5 }
                Button("At collector") { position=1;time=pair.arrival }
            }.controlSize(.large)
            ForEach(note.rows) { row in
                let lamp = row.indicator(at: time)
                HStack(spacing:12) {
                    detector(row)
                    VStack(alignment:.leading,spacing:4) {
                        HStack {
                            Text(row.voltage).fontWeight(.bold)
                            Spacer()
                            Label(lamp.rawValue,systemImage:lamp == .lit ? "bolt.fill" : lamp == .travel ? "clock" : "minus.circle")
                                .foregroundStyle(lamp == .lit ? Color.sea : lamp == .travel ? Color.secondaryInk : Color.amber)
                        }
                        ContactTrace(row:row,time:time)
                        Text(row.reading.headline).font(.callout.weight(.medium))
                        HStack(spacing:5) {
                            if row.times.isEmpty {
                                Text("Turns at "+Flight.positionText(pair.turn)).foregroundStyle(Color.secondaryInk)
                            }
                            ForEach(Array(row.times.enumerated()),id:\.offset) { i,t in
                                Button { time=t } label: {
                                    Label(Flight.positionText(t),systemImage:i==0 ? "circle.fill" : "circle")
                                }.tint(time==t ? .sea : nil)
                                    .accessibilityLabel("Show contact \(i+1) at "+Flight.positionText(t))
                            }
                        }.controlSize(.regular).font(.callout).frame(height:23)
                    }.frame(width:223)
                }.padding(.horizontal,12).padding(.vertical,8).panel(14)
            }
            HStack {
                Text("Shared clock").fontWeight(.medium)
                Text(Flight.positionText(time)).frame(width:74,alignment:.trailing)
                Slider(value:$time,in:0...1,step:0.001)
                    .accessibilityLabel("Time in both flights").accessibilityValue(Flight.positionText(time)+" of the return flight")
                Text("of return time").foregroundStyle(Color.secondaryInk)
            }
            HStack(spacing:16) {
                Button("Single pulse",action:close).buttonStyle(.borderless)
                Text(note.finding).font(.callout).fixedSize(horizontal:false,vertical:true)
                    .frame(maxWidth:.infinity,alignment:.leading)
                Button { pin(position) } label: {
                    Label("Pin sensor",systemImage:"pin.fill")
                }.buttonStyle(ChoiceStyle(primary:true)).frame(width:143)
            }.frame(minHeight:48)
        }.monospacedDigit()
    }

    private func detector(_ row: GateComparison.Row) -> some View {
        GeometryReader { proxy in
            let size=proxy.size
            let view=BenchProjection(size,.section)
            let progress=min(1,time/row.duration)
            let tube=DarkMeter.Tube(channel:channel,setting:.init(ticks:row.ticks),metal:.sodium,measured:row.collected,preview:false)
            ZStack {
                VacuumTube(tube:tube,phase:progress/1.28,scrub:nil,camera:.section,viewSize:size,probeTime:progress)
                Canvas { g,_ in
                    SensorGate.draw(&g,view:view,size:size,position:position,tint:.sea)
                }
            }.contentShape(Rectangle()).gesture(DragGesture(minimumDistance:0).onChanged { action in
                position=(1000*FlightProbe.position(at:action.location.x,in:view)).rounded()/1000
            })
        }.frame(minHeight:94)
            .accessibilityElement(children:.ignore)
            .accessibilityLabel(row.voltage + ". " + row.indicator(at: time).rawValue + ". Electron at " + Flight.positionText(row.collected
                ? pair.sample(time).firstPosition : pair.sample(time).secondPosition) + " of the gap.")
    }
}
