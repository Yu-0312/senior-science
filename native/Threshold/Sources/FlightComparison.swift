import SwiftUI

/// The student can move either the playhead on the plot or the time slider.
/// The same setting controls both electrons and both rows of the close-up.
struct FlightComparison: View {
    let pair: FlightPair
    @State var time = 0.5
    @State var closeUp = true
    let save: (Double) -> Void
    let close: () -> Void
    private var note: FlightPair.Note { FlightPair.Note(pair:pair,time:time) }
    private var point: FlightPair.Sample { note.reading }

    var body: some View {
        VStack(alignment:.leading,spacing:13) {
            HStack(alignment:.center) {
                VStack(alignment:.leading,spacing:4) {
                    Text("SODIUM    /    460 nm    /    ONE CLOCK")
                        .font(.system(size:11,weight:.bold,design:.monospaced)).tracking(1.1).foregroundStyle(Color.sea)
                    Text("How close did it get?").font(.system(size:26,weight:.bold,design:.rounded))
                }
                Spacer()
                Button {close()} label: {Image(systemName:"xmark.circle.fill").font(.title2)}
                    .accessibilityLabel("Close without pinning").buttonStyle(.plain).keyboardShortcut(.cancelAction)
            }
            Text("Both tests start at the same instant. Drag the white line to follow the two electrons.")
                .foregroundStyle(Color.secondaryInk)
            HStack(alignment:.top,spacing:12) {
                VStack(alignment:.leading,spacing:5) {
                    HStack {
                        Text("Distance across the gap").fontWeight(.semibold)
                        Spacer()
                        Text("Turn at " + FlightProbe.gapText(pair.turn,fine:true))
                            .font(.callout.monospacedDigit()).foregroundStyle(Color.amber)
                    }
                    FlightPlot(pair:pair,time:$time)
                    HStack {
                        Text("Release")
                        Spacer()
                        Text("Time →")
                        Spacer()
                        Text("Return")
                    }.padding(.leading,36).font(.callout).foregroundStyle(Color.secondaryInk)
                }.padding(14).background(Color.black.opacity(0.24),in:RoundedRectangle(cornerRadius:16))
                VStack(alignment:.leading,spacing:10){
                    HStack {
                        Text("Collector").fontWeight(.semibold)
                        Spacer()
                        Button { closeUp.toggle() } label: {
                            Label(closeUp ? "Full gap" : "Zoom",systemImage:closeUp ? "minus.magnifyingglass" : "plus.magnifyingglass")
                        }.font(.callout).buttonStyle(.borderless).disabled(pair.window == 1)
                    }
                    CollectorCloseUp(pair:pair,time:time,span:closeUp ? pair.window : 1)
                    Text("At the turn, the electron is still **\(pair.gapText)** short.")
                        .font(.callout).foregroundStyle(Color.secondaryInk).fixedSize(horizontal:false,vertical:true)
                        .accessibilityLabel("At the turn, the electron is still \(pair.gapText) short.")
                }.padding(14).frame(width:215).background(Color.black.opacity(0.24),in:RoundedRectangle(cornerRadius:16))
            }.frame(height:218)
            HStack(spacing:12) {
                row(ticks:pair.low,symbol:"circle.fill",label:point.status,
                    position:note.firstPositionText,energy:point.firstKinetic,arrived:point.collected,tint:.sea)
                row(ticks:pair.high,symbol:"diamond.fill",label:point.direction,
                    position:note.secondPositionText,energy:point.secondKinetic,arrived:false,tint:.amber)
            }
            HStack {
                Text(note.timeText).monospacedDigit().frame(minWidth:72,alignment:.leading)
                Slider(value:$time,in:0...1)
                    .accessibilityLabel("Shared time as a fraction of the return flight")
                    .accessibilityValue(FlightPair.Note(pair:pair,time:time).summary)
                Button("Arrival"){time=pair.arrival}.help("When the first electron reaches the collector")
                Button("Turn"){time=0.5}.help("Where the second electron reverses")
            }.controlSize(.large)
            Divider()
            HStack(spacing:12){
                Text(explanation).font(.callout).lineSpacing(2).foregroundStyle(Color.secondaryInk)
                    .fixedSize(horizontal:false,vertical:true).frame(maxWidth:.infinity,alignment:.leading)
                Button { save(time) } label: { Label("Pin this instant",systemImage:"pin.fill") }
                    .buttonStyle(ChoiceStyle(primary:true)).frame(width:173).keyboardShortcut(.defaultAction)
            }
        }.padding(22).frame(width:780).font(.system(size:15)).foregroundStyle(.white)
            .tint(.sea).background(Color.surface).preferredColorScheme(.dark)
    }
    private var explanation: String {
        if point.turning {
            return "At \(DarkMeter.volts(pair.high)) the electron has used all its kinetic energy. Advance the clock and watch the field pull it back."
        }
        if time > 0.5 {
            return "After the turn, the electric force speeds the electron up on its way back. The collector still reads zero."
        }
        if point.collected {
            return "At \(DarkMeter.volts(pair.low)) the electron reached the collector with kinetic energy left. The other electron is still moving."
        }
        return "The same photon energy gave both electrons the same launch speed. The stronger brake slows one of them faster."
    }

    private func row(ticks:Int,symbol:String,label:String,position:String,energy:Double,arrived:Bool,tint:Color) -> some View {
        VStack(alignment:.leading,spacing:6) {
            HStack{
                Label(DarkMeter.volts(ticks),systemImage:symbol).fontWeight(.bold)
                Spacer()
                Text(label).fontWeight(.semibold)
            }.foregroundStyle(tint)
            HStack {
                Text(position+" of gap")
                Spacer()
                Text(Flight.energyText(energy)+(arrived ? " at arrival" : " kinetic"))
            }.font(.callout).foregroundStyle(Color.secondaryInk)
        }.monospacedDigit().padding(13).background(tint.opacity(0.068),in:RoundedRectangle(cornerRadius:12))
            .accessibilityElement(children:.combine)
    }
}

struct FlightPlot: View {
    let pair:FlightPair
    @Binding var time:Double
    private let margin=38.0
    private let trailing=10.0
    var body: some View {
        GeometryReader{ size in
            let w=max(1,size.size.width-margin-trailing)
            Canvas { g,s in
                let h=s.height-16
                func p(_ x: Double,_ y: Double) -> CGPoint {
                    CGPoint(x:margin+x*w,y:8+(1-y)*h)
                }
                func draw(_ points:[CGPoint],_ color:Color,_ weight:Double,_ dash:[CGFloat]=[]) {
                    var q=Path();q.addLines(points)
                    g.stroke(q,with:.color(color),style:StrokeStyle(lineWidth:weight,lineCap:.round,lineJoin:.round,dash:dash))
                }
                for i in 0...4 {
                    let y=Double(i)/4
                    draw([p(0,y),p(1,y)],.white.opacity(i==4 ? 0.32:0.11),1)
                    g.draw(Text("\(i*25)%").font(.system(size:11,design:.monospaced))
                        .foregroundColor(.secondaryInk),at:CGPoint(x:margin-6,y:p(0,y).y),anchor:.trailing)
                }
                let green=(0...96).map { i -> CGPoint in
                    let t=Double(i)/96;return p(t*pair.arrival,pair.passing.position(t))
                }
                let orange=(0...120).map { i -> CGPoint in
                    let t=Double(i)/120;return p(t,pair.returning.position(t))
                }
                draw(green,.sea,2.5)
                draw([p(pair.arrival,1),p(1,1)],Color.sea.opacity(0.58),1.5,[2,4])
                draw(orange,.amber,2.5,[7,4])
                draw([p(time,0),p(time,1)],.white.opacity(0.82),1.4)
                let a=pair.sample(time),x=p(time,a.firstPosition),y=p(time,a.secondPosition)
                // Keep each measured centre exact near the turnaround.
                // Nest a smaller diamond inside an open ring at coincidence.
                let close=abs(x.y-y.y)<10, radius:CGFloat=close ? 6.6 : 5.4
                let greenMarker=Path(ellipseIn:CGRect(x:x.x-radius,y:x.y-radius,width:2*radius,height:2*radius))
                g.fill(greenMarker,with:.color(close ? .ink : .sea))
                g.stroke(greenMarker,with:.color(close ? .sea : .ink),lineWidth:close ? 2.2 : 1.3)
                var amber=Path()
                let d:CGFloat=close ? 3.8 : 6
                amber.addLines([CGPoint(x:y.x-d,y:y.y),CGPoint(x:y.x,y:y.y-d),CGPoint(x:y.x+d,y:y.y),CGPoint(x:y.x,y:y.y+d)])
                amber.closeSubpath()
                g.fill(amber,with:.color(.amber));g.stroke(amber,with:.color(.ink),lineWidth:1)
            }
            .contentShape(Rectangle()).gesture(DragGesture(minimumDistance:0).onChanged{ value in
                time=min(1,max(0,(value.location.x-margin)/w))
            })
        }.accessibilityHidden(true)
    }
}

private struct CollectorCloseUp: View {
    let pair:FlightPair
    let time:Double
    let span:Double
    var body: some View {
        Canvas { g,s in
            let left=10.0,right=s.width-11
            let width=right-left
            let a=pair.sample(time)
            let low=1-span
            func x(_ distance:Double)->Double{left+width*(distance-low)/span}
            let tint=Color(rgb:0x92b6c9)
            let collector=CGRect(x:right,y:12,width:7,height:s.height-17)
            g.fill(Path(roundedRect:collector,cornerRadius:3),with:.linearGradient(
                Gradient(colors:[.white,tint,Color(rgb:0x43556a)]),startPoint:collector.origin,endPoint:CGPoint(x:s.width,y:12)))
            for j in 0...8 {
                let pos=left+width*Double(j)/8
                g.fill(Path(CGRect(x:pos,y:17,width:0.8,height:s.height-27)),with:.color(.white.opacity(0.12)))
            }
            for (distance,side) in [(low,UnitPoint.leading),(1.0,UnitPoint.trailing)] {
                let lab=String(format:"%.0f%%",distance*100)
                g.draw(Text(lab).font(.system(size:11,design:.monospaced)).foregroundColor(.secondaryInk),
                       at:CGPoint(x:x(distance),y:7),anchor:side)
            }
            for (i,d) in [a.firstPosition,a.secondPosition].enumerated() {
                let mid=15+(s.height-14)*(i==0 ? 0.27 : 0.75)
                let color:Color=i==0 ? .sea : .amber
                g.fill(Path(CGRect(x:left,y:mid,width:width,height:1.2)),with:.color(color.opacity(0.37)))
                if i==1 {
                    let pos=x(pair.turn)
                    g.fill(Path(CGRect(x:pos-1,y:mid-12,width:2,height:24)),with:.color(color.opacity(0.63)))
                    g.fill(Path(CGRect(x:pos,y:mid-8,width:max(0,right-pos),height:16)),with:.color(color.opacity(0.15)))
                }
                if d>=low {
                    let q=CGPoint(x:x(d),y:mid)
                    let dot=Path(ellipseIn:CGRect(x:q.x-6,y:q.y-6,width:12,height:12))
                    g.fill(dot,with:.color(color));g.stroke(dot,with:.color(.ink),lineWidth:1.4)
                    g.fill(Path(CGRect(x:q.x-3,y:q.y-1,width:6,height:2)),with:.color(.ink))
                } else {
                    g.draw(Text("← Outside view").font(.caption.bold()).foregroundColor(color),at:CGPoint(x:left+3,y:mid-7),anchor:.leading)
                }
            }
        }.accessibilityHidden(true)
    }
}
