import SwiftUI

/// A cutaway of the current observation. The two snapshots are the only
/// inputs. Neither changing channels nor moving the camera runs a new test.
struct TubeInspector: View {
    typealias Tube = DarkMeter.Tube
    let a: Tube
    let b: Tube
    @State var channel: DarkMeter.Channel
    @State var camera: BenchCamera
    @State var percent: Int
    @State var probeActive = false
    @State var part: Part = .lamp
    var pair: FlightPair?
    var pin: ((Double) -> Void)?
    var initialPosition = 1.0
    // The parts inspector also has a default pose. Only carry a real
    // measured trace from the bench into the sensor's G shortcut.
    var hasTrace = false
    @State private var start: BenchCamera?
    @Environment(\.dismiss) private var dismiss
    private var tube: Tube { channel == .a ? a : b }

    enum Part: String, CaseIterable {
        case lamp = "Lamp"
        case plate = "Surface"
        case brake = "Electric field"
        case meter = "Meter"
        var anchor: InstrumentPoint {
            switch self {
            case .lamp: InstrumentPoint(-208,12)
            case .plate: InstrumentPoint(-110,16)
            case .brake: InstrumentPoint(24)
            case .meter: InstrumentPoint(222,18,23)
            }
        }

        func caption(_ tube: Tube) -> String {
            switch self {
            case .lamp:
                let energy = tube.beam.photonLabel
                return "The lamp sends \(tube.setting.lamp.wavelength) nm light toward the surface. Each photon carries \(energy). The rate is \(tube.setting.lamp.rate)×."
            case .plate:
                guard let metal = tube.metal else {
                    return "Light hits a metal disk behind the cover. To escape, an electron needs enough energy from one photon. Can the meter tell you if that happened?"
                }
                return String(format:"%@ needs %.2f eV to release an electron. Compare that cost with the %@ supplied by one photon.",metal.rawValue,metal.workFunction,tube.beam.photonLabel)
            case .brake:
                if tube.setting.ticks == 0 {
                    return "With the brake off, the field does no work. Any electron that escapes toward the collector keeps its speed across the gap."
                }
                return String(format:"The electric force points back toward the surface. At %@, it takes %.2f eV of kinetic energy to travel the full gap.",tube.setting.voltage,tube.setting.volts)
            case .meter:
                if !tube.ready {
                    return "This setting has no recorded pulse. Return to the bench and fire to read the meter. The three dots mean no measurement yet."
                }
                if tube.active {
                    return "A signal means an electron arrived with kinetic energy left. It had to escape the surface and then cross the gap."
                }
                return "No electron reached the collector with energy left. A dark meter alone cannot distinguish an electron held at the surface from one that turned back."
            }
        }
    }

    var body: some View {
        VStack(alignment:.leading,spacing:14) {
            HStack {
                Text("Inside the detector").font(.system(size:24,weight:.bold,design:.rounded))
                Spacer()
                if tube.flight != nil {
                    Button {
                        probeActive.toggle()
                    } label: {
                        Label(probeActive ? "Parts" : "Move sensor",systemImage:probeActive ? "list.number" : "scope")
                    }.keyboardShortcut("s",modifiers:[])
                        .help("Measure crossings along the flight path (S)")
                }
                Picker("Tube",selection:$channel) {
                    Text("Tube A").tag(DarkMeter.Channel.a)
                    Text("Tube B").tag(DarkMeter.Channel.b)
                }.labelsHidden().pickerStyle(.segmented).frame(width:166)
                    .onChange(of:channel) { _,_ in probeActive=false }
                Button("Done") { dismiss() }.keyboardShortcut(.defaultAction).padding(.leading,8)
            }
            if probeActive,let flight=tube.flight {
                let when = hasTrace && tube.measured != nil ? Double(percent) / 100 : nil
                SensorView(tube:tube,flight:flight,camera:$camera,position:initialPosition,pair:pair,pin:pin,
                           tracePosition:when.map { flight.position($0) },traceTime:when)
            } else {
                components
            }
        }
        .padding(24).frame(width:796,height:536).deskBackdrop()
        .font(.system(size:15)).foregroundStyle(.white).tint(.sea).preferredColorScheme(.dark)
    }

    @ViewBuilder private var components: some View {
        VStack(spacing:6) {
            HStack {
                Label(tube.metal?.rawValue ?? "Sealed tube",systemImage:tube.metal == nil ? "lock.fill" : "lock.open")
                Spacer()
                Text(tube.setting.label).foregroundStyle(Color.secondaryInk)
                Spacer()
                let lamp = tube.indicator(at:Double(percent)/100)
                Text(tube.flight == nil ? tube.meter : tube.meter+"  /  Model · " + lamp.rawValue)
                    .foregroundStyle(lamp == .lit ? Color.sea : .white)
            }.font(.headline.monospacedDigit())
            diagram
            HStack {
                Label("Drag to turn",systemImage:"rotate.3d").foregroundStyle(Color.secondaryInk)
                    .accessibilityValue(camera.description)
                Spacer()
                Button("Angle") { camera = BenchCamera() }
                Button("Section") { camera = .section }
                Button("Reverse") { camera = .detail }
            }.buttonStyle(.borderless).foregroundStyle(Color.sea)
        }.padding(16).panel(18)
        Picker("Component",selection:$part) {
            ForEach(Array(Part.allCases.enumerated()),id:\.offset) { i,item in
                Text("\(i+1)   " + item.rawValue).tag(item)
            }
        }.labelsHidden().pickerStyle(.segmented).controlSize(.large)
        Text(part.caption(tube)).lineSpacing(2).fixedSize(horizontal:false,vertical:true)
            .frame(maxWidth:.infinity,minHeight:38,alignment:.topLeading)
        Spacer(minLength:0)
        if let flight = tube.flight {
            VStack(spacing:8) {
                EnergyExchange(flight:flight,percent:percent)
                HStack {
                    Text("Flight time   \(percent)%").fontWeight(.semibold)
                    Spacer()
                    Text(flight.annotation(percent)).foregroundStyle(Color.secondaryInk)
                }.monospacedDigit()
                Slider(value:Binding(get:{Double(percent)},set:{percent=Int($0.rounded())}),in:0...100,step:1)
                    .accessibilityLabel("Replay time")
                    .accessibilityValue("\(percent) percent. " + flight.annotation(percent))
            }
        } else {
            Label(footer,systemImage:"info.circle").foregroundStyle(Color.secondaryInk)
                .frame(minHeight:48)
        }
    }

    private var footer: String {
        if !tube.ready { return "No pulse at this setting. Inspecting the tube keeps the log unchanged." }
        if tube.metal == nil { return "The surface stays hidden until you explain a controlled comparison." }
        return tube.budget(at:nil)
    }

    private var diagram: some View {
        GeometryReader { proxy in
            let height = proxy.size.height-40
            let size = CGSize(width:proxy.size.width,height:height)
            let view = BenchProjection(size,camera)
            VacuumTube(tube:tube,phase:Double(percent)/128,scrub:percent,camera:camera,viewSize:size)
                .frame(width:size.width,height:size.height)
                .contentShape(Rectangle()).offset(y:40)
                .gesture(DragGesture(minimumDistance:2).onChanged { drag in
                    if start == nil { start = camera }
                    camera = (start ?? camera).rotated(by:drag.translation,in:size)
                }.onEnded { _ in start=nil })
                .onTapGesture(count:2) { camera = BenchCamera() }
            ForEach(Array(Part.allCases.enumerated()),id:\.offset) { i,item in
                let q = view.screen(item.anchor)
                let selected = item == part
                let tint = selected ? Color.sea : Color.secondaryInk
                let x = CGFloat(2*i+1)*size.width/8
                Path { p in
                    p.move(to:CGPoint(x:x,y:31))
                    p.addLine(to:CGPoint(x:q.x,y:q.y+40))
                }.stroke(tint.opacity(selected ? 1 : 0.55),style:StrokeStyle(lineWidth:selected ? 1.6 : 1,dash:selected ? [] : [3,4]))
                    .allowsHitTesting(false)
                Circle().fill(tint).stroke(Color.ink,lineWidth:1.5)
                    .frame(width:selected ? 10 : 7,height:selected ? 10 : 7)
                    .position(x:q.x,y:q.y+40).allowsHitTesting(false)
                Button { part=item } label: {
                    Text("\(i+1)").font(.headline)
                        .foregroundStyle(selected ? Color.ink : .white)
                        .frame(width:28,height:28).background(selected ? Color.sea : Color.ink,in:Circle())
                        .overlay(Circle().stroke(tint))
                }.buttonStyle(.plain).position(x:x,y:16)
                    .accessibilityLabel(item.rawValue).accessibilityAddTraits(selected ? .isSelected : [])
                    .help(item.rawValue)
            }
        }.frame(height:183)
    }
}

/// The field stores energy on the way out and gives it back on the way in.
/// Using only the post-emission energy as the scale makes the return visible.
struct EnergyExchange: View {
    let flight: Flight
    let percent: Int
    private var kinetic: Double { flight.kineticEnergy(Double(percent)/100) }
    private var stored: Double { max(0,flight.energy-kinetic) }
    private var left: String { "Kinetic   "+Flight.energyText(kinetic) }
    private var right: String { "Potential energy gain   "+Flight.energyText(stored) }
    var body: some View {
        VStack(spacing:5) {
            HStack {
                Text(left).foregroundStyle(Color.sea)
                Spacer()
                Text(right).foregroundStyle(Color.amber)
            }.font(.callout.monospacedDigit().weight(.semibold))
            GeometryReader { proxy in
                let length = proxy.size.width * kinetic/max(1e-12,flight.energy)
                ZStack(alignment:.leading) {
                    Rectangle().fill(Color.amber)
                    Rectangle().fill(Color.sea).frame(width:length)
                    Rectangle().fill(Color.ink).frame(width:2).offset(x:length-1)
                }.clipShape(Capsule())
            }.frame(height:8)
        }
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Energy since release")
        .accessibilityValue(left + ". " + right)
    }
}
