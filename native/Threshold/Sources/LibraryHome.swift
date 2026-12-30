import SwiftUI

extension LabSpec {
    static let symbols=[
        "figure.run","arrow.up.and.down.and.arrow.left.and.right","arrow.left.and.right.circle","bolt.fill",
        "globe.americas.fill","metronome.fill","thermometer.medium","waveform","camera.aperture",
        "bolt.horizontal.circle","dot.radiowaves.left.and.right","atom"
    ]
    static let colors=[0x74e7d1,0x8bbef9,0xf5b47e,0xf4d17b,0xa9a3ff,0x63d9ec,
                       0xf59884,0x70dfc7,0xd5affb,0xf9c371,0x83caff,0xa6b6ff]
    var icon:String {Self.symbols[unit]}
    var tone:Color {Color(rgb:Self.colors[unit])}
    var previewURL:URL? {Bundle.main.resourceURL?.appendingPathComponent("Library/Previews/rig-"+serial+".png")}
}

struct BenchThumbnail:View {
    let lab:LabSpec
    private static let cache:NSCache<NSString,NSImage> = {
        let list=NSCache<NSString,NSImage>()
        list.countLimit=40
        return list
    }()
    static func image(for lab:LabSpec)->NSImage? {
        if let image=cache.object(forKey:lab.id as NSString) {return image}
        if let url=lab.previewURL,let artwork=NSImage(contentsOf:url) {
            cache.setObject(artwork,forKey:lab.id as NSString)
            return artwork
        }
        return nil
    }
    var body:some View {
        if let image=Self.image(for:lab) {
            Image(nsImage:image).resizable().interpolation(.high).scaledToFit().accessibilityHidden(true)
        }else{
            Image(systemName:lab.icon).font(.largeTitle).foregroundStyle(lab.tone)
        }
    }
}

struct BenchButtonStyle:ButtonStyle {
    var tint=Color.sea
    var primary=false
    var small=false
    func makeBody(configuration:Configuration)->some View {
        Face(configuration:configuration,tint:tint,primary:primary,small:small)
    }
    struct Face:View {
        let configuration:ButtonStyle.Configuration
        let tint:Color
        let primary,small:Bool
        @State private var over=false
        @Environment(\.isEnabled) private var enabled
        func makeBackground()->Color {
            primary ? (over ? tint.opacity(0.87):tint) : tint.opacity(over ? 0.17:0.085)
        }
        var body:some View {
            configuration.label
                .font(.system(size:small ? 12.5:14,weight:.semibold))
                .foregroundStyle(primary ? Color.ink:tint)
                .padding(.horizontal,small ? 10:14)
                .frame(minHeight:small ? 30:37)
                .background(makeBackground(),in:RoundedRectangle(cornerRadius:small ? 8:10))
                .overlay(RoundedRectangle(cornerRadius:small ? 8:10).stroke(tint.opacity(primary ? 0:0.25)))
                .contentShape(Rectangle())
                .opacity(enabled ? (configuration.isPressed ? 0.72:1):0.44)
                .onHover {over=$0}
        }
    }
}

struct LabRoles:View {
    let current:LabRole
    var change:(LabRole)->Void
    var compact=false
    var body:some View {
        HStack(spacing:2) {
            ForEach(LabRole.allCases,id:\.self) { mode in
                let chosen=current==mode
                Button {change(mode)} label:{
                    HStack(spacing:6) {
                        if !compact {Image(systemName:mode.icon).font(.system(size:12,weight:.medium))}
                        Text(mode.rawValue).lineLimit(1)
                    }.font(.system(size:13,weight:chosen ? .semibold:.medium))
                    .foregroundStyle(chosen ? Color.ink:Color.secondaryInk)
                    .padding(.horizontal,compact ? 10:13)
                    .frame(height:31)
                    .background(chosen ? Color.sea:Color.clear,in:RoundedRectangle(cornerRadius:7))
                    .contentShape(Rectangle())
                }.buttonStyle(.plain)
                 .accessibilityAddTraits(chosen ? .isSelected:[])
                 .accessibilityLabel(mode.rawValue)
                 .help(mode.summary)
            }
        }.padding(3)
         .background(Color.black.opacity(0.25),in:RoundedRectangle(cornerRadius:10))
         .overlay(RoundedRectangle(cornerRadius:10).stroke(.white.opacity(0.09)))
    }
}

/// The same buttons open a specific station from the library or replace the
/// current classroom setup. Every tap rebuilds the example from scratch.
struct TeachingStations:View {
    let lab:LabSpec
    var active:Int?
    let visit:(Int)->Void
    static let names=["First","Compare","Draw"]
    static let purpose=["A single observation","A sufficient set of readings","An ungraded starting diagram"]
    var body:some View {
        HStack(spacing:5) {
            ForEach(1...3,id:\.self){number in
                let selected=active==number
                let tint=active == nil ? lab.tone:Color.sea
                let title=Self.names[number-1]
                Button {visit(number)} label:{
                    Text(title).font(.system(size:active == nil ? 12:13,weight:.semibold))
                        .lineLimit(1).minimumScaleFactor(0.82)
                        .frame(maxWidth:.infinity,minHeight:31)
                        .foregroundStyle(selected ? Color.ink:tint)
                        .background(selected ? tint:tint.opacity(0.095),in:RoundedRectangle(cornerRadius:8))
                        .contentShape(Rectangle())
                }.buttonStyle(.plain)
                    .accessibilityLabel(active == nil ? title+" · "+lab.title:title)
                    .accessibilityAddTraits(selected ? .isSelected:[])
                    .help(Self.purpose[number-1])
            }
        }
    }
}

struct LabCard:View {
    let shelf:LabShelf
    let lab:LabSpec
    let height:CGFloat
    @State private var hover=false
    private var progress:LabProgress? {shelf.saved[lab.id]}
    private var starred:Bool {shelf.starred.contains(lab.id)}
    var body:some View {
        ZStack(alignment:.topTrailing) {
            Button {shelf.open(lab,step:shelf.role == .teach ? 1:0)} label:{
                VStack(alignment:.leading,spacing:0) {
                    ZStack(alignment:.bottom) {
                        LinearGradient(colors:[lab.tone.opacity(0.035),lab.tone.opacity(hover ? 0.14:0.065)],
                           startPoint:.topLeading,endPoint:.bottomTrailing)
                        BenchThumbnail(lab:lab)
                            .padding(.top,15).padding(.bottom,3).padding(.horizontal,8)
                            .frame(maxWidth:.infinity,maxHeight:.infinity)
                    }.frame(height:height)
                     .overlay(alignment:.topLeading){
                        Text(lab.serial)
                            .font(.system(size:11,weight:.semibold,design:.monospaced))
                            .foregroundStyle(lab.tone)
                            .padding(.leading,12).padding(.top,10)
                     }
                    VStack(alignment:.leading,spacing:6){
                        Text(lab.title)
                            .font(.system(size:16,weight:.semibold))
                            .foregroundStyle(.white).lineLimit(2).minimumScaleFactor(0.84)
                            .frame(maxWidth:.infinity,alignment:.leading)
                        Text(lab.task).font(.system(size:13))
                            .foregroundStyle(Color.secondaryInk).lineLimit(2)
                        Spacer(minLength:0)
                        if shelf.role == .teach {
                            Color.clear.frame(height:31)
                        } else {
                          HStack(spacing:4) {
                            if let p=progress {
                                if p.verified {Label("Verified",systemImage:"checkmark.seal.fill")}
                                else if p.opened {Label("Resume drawing",systemImage:"pencil.and.outline")}
                                else if p.rows.isEmpty {Label("Prediction saved",systemImage:"lightbulb")}
                                else {Label(p.rows.count==1 ? "1 reading":"\(p.rows.count) readings",systemImage:"bookmark.fill")}
                            } else {
                                Label(lab.topic,systemImage:lab.icon)
                            }
                            Spacer(minLength:0)
                            Image(systemName:"arrow.up.right").accessibilityHidden(true)
                          }.font(.system(size:12,weight:.medium)).foregroundStyle(lab.tone)
                        }
                    }.padding(.horizontal,15).padding(.top,13).padding(.bottom,14)
                     .frame(height:shelf.role == .teach ? 146:130,alignment:.top)
                }.contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .help(lab.title+"\n"+lab.lead)
            .accessibilityLabel(lab.title+". "+lab.task)
            .accessibilityHint(shelf.role.summary)
            Button {shelf.toggleStar(lab)} label:{
                Image(systemName:starred ? "star.fill":"star")
                    .font(.system(size:14,weight:.medium))
                    .foregroundStyle(starred ? Color.amber:Color.secondaryInk)
                    .frame(width:34,height:34)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel((starred ? "Unstar ":"Star ")+lab.title)
            .help(starred ? "Remove from Starred":"Add to Starred")
            .padding(2)
        }
        .overlay(alignment:.bottom) {
            if shelf.role == .teach {
                TeachingStations(lab:lab,active:nil){shelf.open(lab,as:.teach,step:$0)}
                    .padding(.horizontal,12).padding(.bottom,11)
            }
        }
        .background(Color(rgb:0x121f31))
        .clipShape(RoundedRectangle(cornerRadius:15))
        .overlay(RoundedRectangle(cornerRadius:15).stroke(hover ? lab.tone.opacity(0.8):.white.opacity(0.095),lineWidth:hover ? 1.4:1)
            .allowsHitTesting(false))
        .onHover{hover=$0}
        .contextMenu {
            ForEach(LabRole.allCases,id:\.self) { r in Button(r.rawValue){shelf.open(lab,as:r)} }
            Divider()
            Button(starred ? "Remove from Starred":"Add to Starred"){shelf.toggleStar(lab)}
        }
    }
}
struct ThresholdFeature:View {
    var resume:Bool
    var start:()->Void
    @State private var sample=DarkMeter()
    @State private var hovered=false
    @Environment(\.accessibilityReduceMotion) var reduceMotion
    var body:some View {
        Button(action:start) {
            HStack(spacing:0) {
                VStack(alignment:.leading,spacing:9) {
                    HStack(spacing:7) {
                        Image(systemName:"timer")
                        Text("3-MINUTE INVESTIGATION").tracking(1.1)
                    }.font(.system(size:11.5,weight:.semibold)).foregroundStyle(Color.sea)
                    Text("Two dark meters.")
                        .font(.system(size:29,weight:.bold,design:.rounded))
                        .lineLimit(1).minimumScaleFactor(0.83)
                    Text("The same pulse. Two silent tubes.\nDid either metal release electrons?")
                        .font(.system(size:14)).foregroundStyle(Color(rgb:0xc6dbe7))
                        .lineSpacing(1).fixedSize(horizontal:false,vertical:true)
                    HStack(spacing:7){
                        Text(resume ? "Return to Threshold":"Start Threshold")
                        Image(systemName:"arrow.right")
                    }.font(.system(size:14,weight:.semibold)).foregroundStyle(Color.ink)
                        .padding(.horizontal,12).frame(height:32)
                        .background(Color.sea,in:RoundedRectangle(cornerRadius:9))
                        .padding(.top,3)
                }.padding(.leading,23).frame(minWidth:295,alignment:.leading)
                Spacer(minLength:0)
                GeometryReader { r in
                    let pose=BenchCamera(yaw:hovered && !reduceMotion ? -14:19,elevation:14)
                    VacuumTube(tube:sample.tube(.a),phase:0.41,scrub:nil,camera:pose,viewSize:r.size)
                        .frame(width:r.size.width,height:r.size.height)
                        .accessibilityHidden(true)
                }.padding(.trailing,6)
            }
            .frame(maxWidth:.infinity).frame(height:194)
            .background{
                ZStack {
                    LinearGradient(colors:[Color(rgb:0x113744),Color(rgb:0x13293f),Color(rgb:0x1c2344)],
                        startPoint:.leading,endPoint:.trailing)
                    RadialGradient(colors:[Color.sea.opacity(0.17),.clear],
                                   center:UnitPoint(x:0.76,y:0.35),startRadius:0,endRadius:240)
                    BenchGrid().opacity(0.36).mask(LinearGradient(colors:[.clear,.white],startPoint:.leading,endPoint:.trailing))
                }
            }
            .clipShape(RoundedRectangle(cornerRadius:19))
            .overlay(RoundedRectangle(cornerRadius:19).stroke(Color.sea.opacity(hovered ? 0.65:0.22)))
            .contentShape(Rectangle())
        }.buttonStyle(.plain)
        .accessibilityLabel((resume ? "Return to":"Start")+" Threshold. Two dark meters. A three-minute investigation.")
        .onHover{hovered=$0}
        .help("Open the photoelectric effect investigation")
    }
}

struct BenchGrid:View {
    var body:some View {
        Canvas {g,s in
            var path=Path()
            for x in stride(from:CGFloat(0),through:s.width,by:26) {
                path.move(to:CGPoint(x:x,y:0));path.addLine(to:CGPoint(x:x,y:s.height))
            }
            for y in stride(from:CGFloat(0),through:s.height,by:26) {
                path.move(to:CGPoint(x:0,y:y));path.addLine(to:CGPoint(x:s.width,y:y))
            }
            g.stroke(path,with:.color(.white.opacity(0.065)),lineWidth:0.65)
        }.allowsHitTesting(false).accessibilityHidden(true)
    }
}

struct ShelfEntry:View {
    let label,symbol:String
    var selected:Bool
    var count:Int?=nil
    var color:Color = .sea
    let action:()->Void
    @State private var over=false
    var body:some View {
        Button(action:action) {
            HStack(spacing:9) {
                Image(systemName:symbol).font(.system(size:14)).frame(width:18)
                    .foregroundStyle(color)
                Text(label).lineLimit(1).minimumScaleFactor(0.82)
                Spacer(minLength:0)
                if let count {
                    Text("\(count)").monospacedDigit()
                        .font(.system(size:12,weight:.medium))
                        .foregroundStyle(selected ? color:Color.secondaryInk)
                }
            }
            .font(.system(size:13.5,weight:selected ? .semibold:.regular))
            .foregroundStyle(selected ? .white:Color(rgb:0xc4d1df))
            .padding(.horizontal,10).frame(height:32)
            .background(selected ? color.opacity(0.14):.white.opacity(over ? 0.06:0),in:RoundedRectangle(cornerRadius:8))
            .contentShape(Rectangle())
        }.buttonStyle(.plain).onHover{over=$0}
        .accessibilityAddTraits(selected ? .isSelected:[])
    }
}

struct LibraryHome:View {
    @Bindable var shelf:LabShelf
    var hasBegun:Bool
    var start:()->Void
    @FocusState private var typing:Bool
    @State private var guide=false
    private var all:Bool {shelf.filter == .all && shelf.topic==nil && shelf.trail==nil}
    private var featured:Bool {all && shelf.query.isEmpty && shelf.role != .teach}
    private func header(_ text:String)->some View {
        Text(text.uppercased()).font(.system(size:11,weight:.bold)).tracking(1.25)
            .foregroundStyle(Color.secondaryInk)
            .padding(.horizontal,10).padding(.top,16).padding(.bottom,5)
    }
    private var navigation:some View {
        VStack(alignment:.leading,spacing:0) {
            HStack(spacing:6){
                ThresholdMark().frame(width:36,height:36)
                VStack(alignment:.leading,spacing:0){
                    Text("Threshold").font(.system(size:20,weight:.bold,design:.rounded))
                        .lineLimit(1).minimumScaleFactor(0.83)
                    Text("Physics lab").font(.system(size:13)).foregroundStyle(Color.secondaryInk)
                }
                Spacer(minLength:0)
                Button {guide=true} label:{
                    Image(systemName:"questionmark.circle")
                        .font(.system(size:16,weight:.medium))
                        .foregroundStyle(Color.secondaryInk)
                        .frame(width:30,height:32).contentShape(Rectangle())
                }.buttonStyle(.plain)
                    .keyboardShortcut("/",modifiers:[.command,.shift])
                    .accessibilityLabel("How to use the lab").help("How to use the lab")
                    .padding(.trailing,10)
            }.padding(.top,18).padding(.bottom,19).padding(.leading,14)
            Divider()
            ScrollView {
                VStack(alignment:.leading,spacing:2) {
                    ShelfEntry(label:"All experiments",symbol:"square.grid.2x2",selected:all,count:shelf.library.entries.count){shelf.apply()}
                    if shelf.role != .teach {
                        ShelfEntry(label:"My work",symbol:"book.closed",selected:shelf.filter == .started,count:shelf.started){shelf.apply(.started)}
                    }
                    ShelfEntry(label:"Starred",symbol:"star",selected:shelf.filter == .stars,count:shelf.starred.count,color:.amber){shelf.apply(.stars)}
                    header("Topics")
                    ForEach(0..<12,id:\.self) { index in
                        let labs=shelf.library.entries.filter{$0.unit == index}
                        if let first=labs.first {
                            ShelfEntry(label:first.topic,symbol:first.icon,selected:shelf.topic==index,
                                    count:labs.count,color:first.tone){ shelf.apply(topic:index) }
                        }
                    }
                    header("Guided paths")
                    ForEach(Array(LabTrail.all.enumerated()),id:\.offset){index,path in
                        ShelfEntry(label:path.name,symbol:path.symbol,selected:shelf.trail==index,color:Color(rgb:0x9dbbff)){
                            shelf.apply(trail:index)
                        }.help(path.question)
                    }
                }.padding(.vertical,12).padding(.horizontal,10)
            }
            Divider()
            if shelf.role == .teach {
                Label("678 key moments",systemImage:"person.and.background.dotted")
                    .foregroundStyle(Color.sea).font(.system(size:13,weight:.semibold))
                    .padding(.horizontal,18).padding(.vertical,17)
            } else {
            Button {shelf.apply(.solved)} label:{
                VStack(alignment:.leading,spacing:7) {
                    HStack {
                        Image(systemName:"checkmark.seal")
                        Text("Verified")
                        Spacer()
                        Text("\(shelf.solved) / \(shelf.library.entries.count)").monospacedDigit()
                    }.font(.system(size:12.5,weight:.medium))
                     .foregroundStyle(Color.secondaryInk)
                    GeometryReader { g in
                        ZStack(alignment:.leading){
                            Capsule().fill(.white.opacity(0.11))
                            Capsule().fill(Color.sea).frame(width:g.size.width*CGFloat(shelf.solved)/CGFloat(shelf.library.entries.count))
                        }
                    }.frame(height:4)
                }.padding(.horizontal,18).padding(.vertical,15).contentShape(Rectangle())
            }.buttonStyle(.plain).help("Show verified challenges")
            }
        }.frame(width:214).background(Color(rgb:0x0d1928))
    }
    private var subtitle:String {
        if let index=shelf.topic {return shelf.library.entries.first{$0.unit==index}?.topic ?? "Experiments"}
        if let t=shelf.trail {return LabTrail.all[t].name}
        switch shelf.filter {
        case .all:return shelf.query.isEmpty ? "All experiments":"Search results"
        case .started:return "My work"
        case .stars:return "Starred"
        case .solved:return "Verified challenges"
        }
    }
    private func top(_ compact:Bool)->some View {
        HStack(spacing:13) {
            HStack(spacing:8) {
                Image(systemName:"magnifyingglass").foregroundStyle(Color.secondaryInk)
                TextField("Search 226 experiments",text:$shelf.query)
                    .textFieldStyle(.plain).focused($typing)
                    .font(.system(size:14)).accessibilityLabel("Search experiments")
                if !shelf.query.isEmpty {
                    Button {shelf.query=""} label:{Image(systemName:"xmark.circle.fill")}
                        .buttonStyle(.plain).accessibilityLabel("Clear search").foregroundStyle(Color.secondaryInk)
                }else{
                    Button {typing=true} label:{Text("⌘F").font(.system(size:12))}
                        .keyboardShortcut("f").buttonStyle(.plain).foregroundStyle(Color.secondaryInk)
                }
            }.padding(.horizontal,12).frame(minWidth:206,maxWidth:440,minHeight:37)
                .background(.white.opacity(0.065),in:RoundedRectangle(cornerRadius:10))
                .overlay(RoundedRectangle(cornerRadius:10).stroke(typing ? Color.sea:.white.opacity(0.1)))
            Spacer(minLength:0)
            LabRoles(current:shelf.role,change:{shelf.role=$0},compact:compact)
        }
    }
    @ViewBuilder private var empty:some View {
        let text=shelf.query.isEmpty ?
            (shelf.filter == .stars ? "Click the star on an experiment to save it here." :
             shelf.filter == .solved ? "Check a drawing against your observations to verify a challenge." :
             "Write a prediction or record a reading to see your work here.") :
            "Try another term or search all 12 topics."
        VStack(spacing:12) {
            Image(systemName:shelf.query.isEmpty ? "books.vertical":"magnifyingglass")
                .font(.system(size:37)).foregroundStyle(Color.sea)
            Text(shelf.query.isEmpty ? "Nothing here yet":"No matches")
                .font(.title2.bold())
            Text(text).foregroundStyle(Color.secondaryInk)
            Button("Browse all experiments"){shelf.apply()}.buttonStyle(BenchButtonStyle())
            if !all && !shelf.query.isEmpty {
                Button("Search all topics"){let q=shelf.query;shelf.apply();shelf.query=q}
                    .buttonStyle(BenchButtonStyle(primary:true))
            }
        }.frame(maxWidth:.infinity,minHeight:270)
    }
    private var resume:some View {
        HStack(spacing:8){
            if let id=shelf.lastSelection,let item=shelf.library.entries.first(where:{$0.id==id}),shelf.role != .teach {
                Button {shelf.open(item,as:shelf.saved[id]?.opened == true ? .challenge:.explore)} label:{
                    Label("Resume "+item.title,systemImage:"play.fill")
                        .font(.system(size:13,weight:.semibold))
                        .lineLimit(1).foregroundStyle(Color.sea)
                }.buttonStyle(.plain)
            }else{
                Text(shelf.role.summary).font(.system(size:13)).foregroundStyle(Color.secondaryInk)
            }
        }
    }
    private func catalog(_ width:CGFloat)->some View {
        let items=shelf.visible,columns=max(2,min(5,Int((width-28)/243)))
        let h=min(155,max(118,(width-36)/CGFloat(columns)*0.489))
        return VStack(alignment:.leading,spacing:0){
            top(width<742).padding(.horizontal,23).padding(.vertical,17)
            Divider()
            ScrollViewReader {reader in
                ScrollView {
                    VStack(alignment:.leading,spacing:14) {
                        if featured {ThresholdFeature(resume:hasBegun,start:start)}
                        HStack(spacing:10) {
                            Text(subtitle).font(.system(size:22,weight:.bold,design:.rounded))
                                .lineLimit(1).minimumScaleFactor(0.8)
                            Text("\(items.count)").foregroundStyle(Color.secondaryInk).monospacedDigit()
                            Spacer(minLength:4)
                            if !featured {
                                Button("Threshold",systemImage:"timer",action:start)
                                    .buttonStyle(BenchButtonStyle(small:true))
                            }
                        }.padding(.top,featured ? 6:0)
                        if let t=shelf.trail {
                            Text(LabTrail.all[t].question).foregroundStyle(Color.secondaryInk)
                        } else {resume.padding(.top,-7)}
                        if items.isEmpty {empty}
                        else {
                            LazyVGrid(columns:Array(repeating:GridItem(.flexible(minimum:140),spacing:15),count:columns),
                                      alignment:.leading,spacing:15) {
                                ForEach(items){lab in
                                    LabCard(shelf:shelf,lab:lab,height:h)
                                        .id(lab.id)
                                }
                            }
                        }
                    }
                    .padding(.horizontal,23).padding(.top,20).padding(.bottom,28).id("shelf-top")
                }
                .onChange(of:subtitle){_,_ in reader.scrollTo("shelf-top",anchor:.top)}
                .onChange(of:shelf.query){_,_ in reader.scrollTo("shelf-top",anchor:.top)}
                .onAppear {
                    if let target=shelf.scrollTarget {reader.scrollTo(target,anchor:.center);shelf.scrollTarget=nil}
                }
            }
        }
    }
    var body:some View {
        GeometryReader { g in
            HStack(spacing:0) {
                navigation
                Divider()
                catalog(g.size.width-215)
            }
        }.font(.system(size:14))
        .foregroundStyle(.white)
        .tint(Color.sea)
        .background(Color(rgb:0x0a1220))
        .sheet(isPresented:$guide){LibraryGuide()}
    }
}
