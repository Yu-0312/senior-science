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
        var clock=SensorTrack.Clock([])
        var id: Int { ticks }
        var voltage: String { DarkMeter.volts(ticks) }
        var meter: String { collected ? "Meter on" : "Meter dark" }
        func indicator(at time: Double) -> DarkMeter.Indicator {
            .reading(collected:collected,progress:time/duration)
        }
        var times: [Double] { reading.times.map { $0*duration } }
        func direction(_ i: Int) -> String {
            reading == .tangent ? "Turn" : (i==0 ? "Outward" : "Return")
        }
        var instants: String {
            times.enumerated().map { i,t in direction(i)+" "+clock.label(t) }.joined(separator:", ")
        }
        var label: String { voltage+" · "+meter+" · "+reading.headline+(times.isEmpty ? "" : " · "+instants) }
    }
    var sensor: FlightProbe { FlightProbe(flight:pair.returning,position:position) }
    var rows: [Row] {
        var first=Row(ticks:pair.low,reading:FlightProbe(flight:pair.passing,position:position).reading,
                      duration:pair.arrival,collected:true)
        var second=Row(ticks:pair.high,reading:sensor.reading,duration:1,collected:false)
        // A common number of places also makes close first arrivals
        // distinguishable near the source, including 0.39 vs 0.40 V.
        let clock=SensorTrack.Clock(first.times+second.times)
        first.clock=clock
        second.clock=clock
        return [first,second]
    }
    /// Delay from the first pulse's sensor contact to the other pulse's
    /// first contact. Normalize both against the same return flight.
    var comparison: String {
        let entries=rows
        guard let t=entries[1].times.first,let a=entries[0].times.first else {
            return "Only "+entries[0].voltage+" reaches the sensor"
        }
        let delta=SensorTrack.Clock.spacing(t-a)
        return "First contacts · "+delta+" of return time apart"
    }
    var finding: String {
        let voltage=DarkMeter.volts(pair.high)
        switch sensor.reading {
        case let .pair(out,back):
            let spacing=SensorTrack.Clock.spacing(back-out)
            return "At "+voltage+" the crossings are about "+spacing+" of the return time apart. The same electron passes twice and the meter stays dark."
        case .tangent:
            return "At "+voltage+" the electron stops for an instant at the sensor. It turns back without crossing."
        case .beyond:
            return "At "+voltage+" the electron turns back before reaching the sensor. The other electron crosses once."
        case .passage: return ""
        }
    }
    var heading: String { "Fixed sensor · "+sensor.location }
    var summary: String {
        let settings="Sodium, 460 nm, 1×. Meter readings are for the complete pulses."
        let reference="Model contact times as a percentage of the "+DarkMeter.volts(pair.high)+" return flight."
        return ([heading,settings,reference] + rows.map(\.label) + [comparison,finding]).joined(separator:"\n")
    }
}

struct SensorEvidence: View {
    let note: GateComparison
    var body: some View {
        VStack(alignment:.leading,spacing:7) {
            HStack {
                Label("Fixed sensor · "+note.sensor.positionText+" of gap",systemImage:"scope").font(.headline)
                Spacer()
                Text("Model · shared clock").font(.callout).foregroundStyle(Color.secondaryInk)
            }
            TurnGauge(probe:note.sensor)
            ForEach(note.rows) { row in
                HStack(spacing:9) {
                    Text(row.voltage).fontWeight(.semibold).frame(width:55,alignment:.leading)
                    Text(row.meter).frame(width:85,alignment:.leading).foregroundStyle(row.collected ? Color.sea : Color.amber)
                    ContactScale(reading:row.reading,duration:row.duration)
                    VStack(alignment:.trailing,spacing:3) {
                        if row.times.isEmpty { Text("No contact") }
                        ForEach(Array(row.times.enumerated()),id:\.offset) { i,t in
                            Text(row.direction(i)+" "+row.clock.label(t))
                        }
                    }.font(.callout).frame(width:142,alignment:.trailing)
                }
            }
            Text(note.comparison+". Scale ends when the "+DarkMeter.volts(note.pair.high)+" electron returns.")
                .font(.caption).foregroundStyle(Color.secondaryInk)
            Text(note.finding).font(.callout).fixedSize(horizontal:false,vertical:true)
        }.monospacedDigit().padding(14).background(Color.surface,in:RoundedRectangle(cornerRadius:17))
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
    var trace: FlightProbe.Trace?
    var traceDuration=1.0
    private var note: GateComparison { GateComparison(pair:pair,position:position) }
    private var cursor: FlightPair.Note { FlightPair.Note(pair:pair,time:time) }

    var body: some View {
        let rows=note.rows
        return VStack(spacing:9) {
            SensorPositionBar(probe:note.sensor,position:$position,trace:trace,traceDuration:traceDuration,arrival:pair.arrival,
                contactSummary:rows.map { $0.voltage+". "+$0.reading.headline }.joined(separator:". ")) { x,t in
                position=x
                if let t { time=t }
            }
            HStack {
                TurnGauge(probe:note.sensor)
                Spacer(minLength:6)
                Text(note.comparison).font(.callout).foregroundStyle(Color.secondaryInk)
            }
            ForEach(rows) { row in
                HStack(spacing:12) {
                    detector(row)
                    VStack(alignment:.leading,spacing:3) {
                        HStack {
                            Text(row.voltage).fontWeight(.bold)
                            Spacer()
                            Text("Recorded · "+row.meter.lowercased())
                                .foregroundStyle(row.collected ? Color.sea : Color.amber)
                        }
                        Text(cursorReading(row)).font(.callout).foregroundStyle(Color.secondaryInk)
                        ContactScale(reading:row.reading,duration:row.duration,cursor:time,
                                     selected:row.times.firstIndex { abs(time-$0)<1e-12 })
                        HStack(spacing:5) {
                            if row.times.isEmpty {
                                Text("Out of reach").foregroundStyle(Color.amber)
                                Spacer()
                                Button("Show turn") { time=0.5 }
                                    .accessibilityLabel("Show the turn at "+note.sensor.turnText+" of the gap")
                            }
                            ForEach(Array(row.times.enumerated()),id:\.offset) { i,t in
                                contact(row,index:i,instant:t)
                            }
                        }.controlSize(.regular).font(.callout).frame(height:24)
                    }.frame(width:254)
                }.padding(.horizontal,12).padding(.vertical,7).panel(14)
            }
            HStack {
                Text("Shared clock").fontWeight(.medium)
                Text(rows[0].clock.label(time)).frame(minWidth:77,alignment:.trailing)
                let voices=rows.map { $0.voltage+". "+cursorReading($0) }.joined(separator:". ")
                Slider(value:Binding(get:{time},set:{time=($0*1000).rounded()/1000}),in:0...1)
                    .accessibilityLabel("Model time in both flights")
                    .accessibilityValue(rows[0].clock.label(time)+" of the return flight. "+voices)
                Text("of "+rows[1].voltage+" return time").foregroundStyle(Color.secondaryInk)
            }
            HStack(spacing:14) {
                Button("Single pulse",action:close).buttonStyle(.borderless)
                Text(note.finding).font(.callout).fixedSize(horizontal:false,vertical:true)
                    .frame(maxWidth:.infinity,alignment:.leading)
                Button { pin(position) } label: {
                    Label("Pin sensor",systemImage:"pin.fill")
                }.buttonStyle(ChoiceStyle(primary:true)).frame(width:140)
                    .accessibilityHint("Save both measured pulses and model contact times at this sensor position.")
            }.frame(minHeight:48)
        }.monospacedDigit()
    }

    private func cursorReading(_ row: GateComparison.Row) -> String {
        let reading=cursor.reading
        let direction=row.collected ? reading.status : reading.direction
        let gap=row.collected ? cursor.firstPositionText : cursor.secondPositionText
        return direction+" · "+gap+" of gap"
    }

    private func contact(_ row: GateComparison.Row,index: Int,instant: Double) -> some View {
        let selected=abs(time-instant)<1e-12
        let title=row.reading == .tangent ? "Turn" : (index==0 ? "Out" : "Back")
        let when=row.clock.label(instant)
        let color:Color=index==1 || row.reading == .tangent ? .amber : .sea
        return Button { time=instant } label: {
            Text(title+" "+when)
                .font(.callout.weight(.medium)).lineLimit(1).minimumScaleFactor(0.92)
                .frame(maxWidth:124,minHeight:25)
                .foregroundStyle(selected ? Color.ink : color)
                .background(selected ? color : color.opacity(0.12),in:.capsule)
                .overlay(Capsule().strokeBorder(color.opacity(0.6)))
                .contentShape(Capsule())
        }.buttonStyle(.plain)
            .accessibilityLabel(row.voltage+" · "+row.direction(index)+" at "+when+" of the return flight")
            .accessibilityAddTraits(selected ? .isSelected : [])
            .help("Show "+row.direction(index).lowercased()+" at "+when+" on the shared clock.")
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
                position=note.sensor.dragged(from:action.startLocation.x,to:action.location.x,in:view)
            })
        }.frame(minHeight:94)
            .accessibilityElement(children:.ignore)
            .accessibilityLabel(row.label+". Model now: "+cursorReading(row)+".")
            .accessibilityHint("Use the sensor position control to move the detector in both tubes.")
    }
}
