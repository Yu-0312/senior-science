import SwiftUI
import UniformTypeIdentifiers

struct StudyRoom:View {
    let shelf:LabShelf
    @Bindable var work:Workbench
    var featured:()->Void
    @State private var orbit=RigOrbit()
    @State private var markers=true
    @State private var enlarge=false
    @State private var confirm=false
    @State private var export=false
    @State private var document:ReportPDF?
    @State private var result:String?
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.scenePhase) private var phase
    @Environment(\.benchPrint) private var printing
    @Environment(\.playbackVisible) private var visible
    private var advancing:Bool {
        work.playing && visible && phase == .active && !printing && !confirm && !export &&
            work.problem == nil && shelf.problem == nil
    }
    private var lab:LabSpec {work.spec}
    private var next:LabSpec? {
        if let i=shelf.trail {
            let ids=LabTrail.all[i].ids
            if let j=ids.firstIndex(of:lab.id),ids.indices.contains(j+1) {
                return shelf.library.entries.first{$0.id==ids[j+1]}
            }
            return nil
        }
        let entries=shelf.library.entries
        return (Array(entries.dropFirst(lab.number))+Array(entries.prefix(lab.number-1))).first {
            shelf.saved[$0.id]?.verified != true
        }
    }
    private func header(_ narrow:Bool)->some View {
        HStack(spacing:narrow ? 10:16) {
            Button {
                if enlarge {enlarge=false}else{shelf.close()}
            } label:{
                Label(enlarge ? "Back":"Library",systemImage:"chevron.left")
            }
            .buttonStyle(BenchButtonStyle(small:narrow))
            .keyboardShortcut("[",modifiers:.command)
            VStack(alignment:.leading,spacing:2) {
                Text(lab.serial+"  /  "+lab.topic)
                    .foregroundStyle(lab.tone).font(.system(size:12,weight:.semibold))
                Text(lab.title).font(.system(size:narrow ? 17:19,weight:.bold,design:.rounded))
                    .lineLimit(2).minimumScaleFactor(0.78).help(lab.title)
            }
            Spacer(minLength:3)
            LabRoles(current:work.role,change:{r in
                if r != work.role {shelf.open(lab,as:r,step:r == .teach ? 1:0)}
            },compact:narrow)
            HStack(spacing:5) {
                Button {
                    shelf.toggleStar(lab)
                } label:{
                    Image(systemName:shelf.starred.contains(lab.id) ? "star.fill":"star").frame(width:15)
                }.buttonStyle(BenchButtonStyle(tint:.amber,small:true))
                    .accessibilityLabel(shelf.starred.contains(lab.id) ? "Remove from Starred":"Add to Starred")
                    .help(shelf.starred.contains(lab.id) ? "Remove from Starred":"Add to Starred")
                Button {
                    if let bytes=LabPaper.data(work) {document=ReportPDF(data:bytes);export=true}
                    else {work.problem="The PDF could not be prepared. Your observations are still here."}
                }label:{
                    if narrow {Image(systemName:"square.and.arrow.up")}
                    else {Label("PDF",systemImage:"square.and.arrow.up")}
                }.buttonStyle(BenchButtonStyle(tint:Color.white,small:true))
                    .keyboardShortcut("s")
                    .accessibilityLabel(work.teaching ? "Save a blank worksheet as PDF":"Save lab notebook as PDF")
                    .help(work.teaching ? "Save a blank worksheet":"Save readings and your diagram")
                    .disabled(!work.teaching && work.log.rows.isEmpty)
                Button { if work.teaching || !work.log.hasNotes {work.reset()}else{confirm=true} }
                    label:{Image(systemName:"arrow.counterclockwise")}
                    .buttonStyle(BenchButtonStyle(tint:.white,small:true))
                    .help("Start over").accessibilityLabel("Start over")
            }
        }
    }

    private func tool(_ title:String,symbol:String,selected:Bool=false,action:@escaping ()->Void)->some View {
        Button(action:action) {
            Image(systemName:symbol).font(.system(size:14,weight:.medium))
                .foregroundStyle(selected ? Color.sea:Color.secondaryInk)
                .frame(width:32,height:30)
                .background(.white.opacity(0.055),in:RoundedRectangle(cornerRadius:7))
                .contentShape(Rectangle())
        }.buttonStyle(.plain).help(title).accessibilityLabel(title)
    }
    private var tools:some View {
        HStack(spacing:6){
            Label(work.showingDiagram ? "Evidence drawing":"3D instrument",
                  systemImage:work.showingDiagram ? "pencil.and.ruler":"cube")
                .font(.system(size:13,weight:.semibold))
                .foregroundStyle(Color.secondaryInk)
            Spacer(minLength:0)
            if !work.showingDiagram {
                tool("Rotate left",symbol:"rotate.left"){orbit.yaw-=15}
                tool("Rotate right",symbol:"rotate.right"){orbit.yaw+=15}
                tool("Zoom out",symbol:"minus.magnifyingglass"){orbit=orbit.scaled(0.85)}
                tool("Zoom in",symbol:"plus.magnifyingglass"){orbit=orbit.scaled(1.16)}
                tool("Reset view",symbol:"scope"){orbit=RigOrbit()}
                tool(markers ? "Hide handles":"Show handles",symbol:"hand.draw",selected:markers){markers.toggle()}
            }
            tool(enlarge ? "Show notebook":"Expand workspace",symbol:enlarge ?
                "arrow.down.right.and.arrow.up.left":"arrow.up.left.and.arrow.down.right"){enlarge.toggle()}
        }.frame(minHeight:31)
        .padding(.horizontal,12).padding(.vertical,7)
        .background(Color(rgb:0x111f2e))
    }

    @ViewBuilder private var replay:some View {
        if work.currentReading != nil {
            HStack(spacing:10){
                Button {work.replay()}label:{
                    Label(work.playing ? "Pause":work.elapsed>=1 ? "Replay":"Play",
                          systemImage:work.playing ? "pause.fill":"play.fill")
                        .frame(minWidth:65)
                }.buttonStyle(BenchButtonStyle(small:true))
                Slider(value:Binding(get:{work.elapsed},set:{work.seek($0)}),in:0...1)
                    .accessibilityLabel("Replay position")
                    .accessibilityValue("\(Int((100*work.elapsed).rounded())) percent")
                Text("\(Int((work.elapsed*100).rounded()))%")
                    .monospacedDigit().font(.system(size:12,weight:.medium))
                    .foregroundStyle(Color.secondaryInk).frame(width:37,alignment:.trailing)
            }.padding(.horizontal,12).padding(.vertical,6)
             .background(Color(rgb:0x101e2e))
        }
    }
    private func surface(_ compact:Bool)->some View {
        VStack(spacing:compact ? 10:14) {
            if enlarge {
                Text((work.showingDiagram ? work.brief.ask : nil) ?? work.brief.previousLead ?? lab.lead)
                    .font(.system(size:16,weight:.semibold))
                    .frame(maxWidth:.infinity,alignment:.leading)
                    .fixedSize(horizontal:false,vertical:true)
            }
            VStack(spacing:0){
                tools
                if let diagram=work.diagram,work.showingDiagram {
                    DrawingWorkspace(work:work,diagram:diagram)
                    if enlarge {
                        Text(work.review?.note ?? (work.hint ? work.brief.hint:nil) ?? diagram.live)
                            .foregroundStyle(work.review?.ok==false ? Color.amber:Color.sea)
                            .font(.system(size:14,weight:.medium))
                            .padding(.vertical,6).padding(.horizontal,12)
                            .frame(maxWidth:.infinity,alignment:.leading)
                    }
                } else {
                    LiveBench(work:work,orbit:$orbit,markers:$markers)
                    replay
                }
            }
            .frame(maxWidth:.infinity,maxHeight:.infinity)
            .background(Color(rgb:0x0b1624))
            .clipShape(RoundedRectangle(cornerRadius:15))
            .overlay(RoundedRectangle(cornerRadius:15).stroke(.white.opacity(0.1)).allowsHitTesting(false))
            .layoutPriority(0)
            BenchControls(work:work,compact:compact)
                .fixedSize(horizontal:false,vertical:true).layoutPriority(1)
        }
    }
    private func panel(_ tight:Bool)->some View {
        BenchJournal(work:work,shelf:shelf,jump:{shelf.open($0)},next:next,featured:featured)
            .frame(minWidth:tight ? 295:327,idealWidth:tight ? 312:352,maxWidth:tight ? 334:400)
    }
    var body:some View {
        GeometryReader {g in
            let tight=g.size.width<1070
            let compact=g.size.height<700 || g.size.width<990
            VStack(spacing:compact ? 12:16){
                header(tight)
                HStack(alignment:.top,spacing:compact ? 12:16){
                    surface(compact)
                    if !enlarge {panel(tight).frame(width:min(420,max(294,g.size.width*0.318)))}
                }
                if let result {
                    HStack{
                        Text(result).font(.system(size:13)).foregroundStyle(Color.sea).lineLimit(1)
                        Spacer()
                        Button("Done"){self.result=nil}.buttonStyle(.plain)
                    }
                }
            }.padding(compact ? 14:20)
        }.deskBackdrop()
        .font(.system(size:14)).tint(Color.sea).foregroundStyle(Color.white)
        .task(id:advancing) {
            guard advancing else {return}
            let offset=work.elapsed
            var clock=PlaybackClock()
            clock.run(true)
            while !Task.isCancelled && work.playing {
                do {try await Task.sleep(for:.milliseconds(45))} catch {return}
                guard !Task.isCancelled,advancing else {return}
                work.seek(offset+clock.seconds()/2.25,continuePlaying:true)
            }
        }
        .onExitCommand{
            if enlarge {enlarge=false}
            else if work.showingDiagram {work.setDrawing(false)}
            else {shelf.close()}
        }
        .confirmationDialog("Start this experiment over?",isPresented:$confirm) {
            Button("Clear this run",role:.destructive){work.reset();orbit=RigOrbit()}
        }message:{Text("Your readings, drawing and notes for this experiment will be cleared. Other experiments are unaffected.")}
        .fileExporter(isPresented:$export,document:document,contentType:.pdf,
                      defaultFilename:lab.serial+"-"+lab.id+(work.teaching ? "-worksheet":"-notebook")) { written in
            switch written {
            case .success(let url):result="Saved "+url.lastPathComponent
            case .failure(let e):
                if !(e is CancellationError) {work.problem=e.localizedDescription}
            }
            document=nil
        }
        .alert("Experiment",isPresented:Binding(get:{work.problem != nil},set:{if !$0 {work.problem=nil}})){
            Button("OK",role:.cancel){}
        }message:{Text(work.problem ?? "")}
    }
}
