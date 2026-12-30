import SwiftUI

extension Color {
    static func evidence(_ css:String?) -> Color {
        guard let css,css != "none" else{return .clear}
        if css.first == "#",let number=Int(css.dropFirst(),radix:16) {
            if css.count == 7 {return Color(rgb:number)}
            if css.count == 9 {return Color(rgb:number>>8).opacity(Double(number&255)/255)}
            if css.count == 4 {
                let r=number>>8,g=(number>>4)&15,b=number&15
                return Color(rgb:17*(r*65536+g*256+b))
            }
        }
        if css.hasPrefix("rgb"), let begin=css.firstIndex(of:"(") {
            let v=css[css.index(after:begin)...].dropLast().split(separator:",")
                .compactMap{Double($0.trimmingCharacters(in:.whitespaces))}
            if v.count>=3 {return Color(red:v[0]/255,green:v[1]/255,blue:v[2]/255,opacity:v.count>=4 ? v[3]:1)}
        }
        return .white
    }
}
struct DrawingSpace {
    let scale,dx,dy:CGFloat
    init(_ size:CGSize){
        scale=max(0.01,min(size.width/480,size.height/240))
        dx=(size.width-480*scale)/2;dy=(size.height-240*scale)/2
    }
    func point(_ p:CGPoint)->CGPoint{CGPoint(x:(p.x-dx)/scale,y:(p.y-dy)/scale)}
}

struct EvidenceArt:View {
    let drawing:EvidenceDiagram
    var grips=true
    var selected:Int?
    var transfer:CGPoint?
    static func paint(_ trace:EvidenceDiagram.Trace,_ c:inout GraphicsContext) {
        let p=trace.p
        if let label=trace.text {
            let value=Text(label).font(.system(size:max(5,trace.w),weight:.medium))
                .foregroundColor(Color.evidence(trace.c))
            c.draw(value,at:CGPoint(x:p[0],y:p[1]))
            return
        }
        var line=Path()
        if p.count==3 {
            line.addEllipse(in:CGRect(x:p[0]-p[2],y:p[1]-p[2],width:2*p[2],height:2*p[2]))
        } else if p.count==5 {
            let area=CGRect(x:p[0],y:p[1],width:p[2],height:p[3])
            line.addRoundedRect(in:area,cornerSize:CGSize(width:p[4],height:p[4]))
        } else if p.count>=4 {
            line.move(to:CGPoint(x:p[0],y:p[1]))
            for i in stride(from:2,to:p.count-1,by:2){
                line.addLine(to:CGPoint(x:p[i],y:p[i+1]))
            }
            if trace.closed==true {line.closeSubpath()}
        }
        if let fill=trace.fill,fill != "none" {c.fill(line,with:.color(Color.evidence(fill)))}
        if trace.c != "none" && trace.w>0 {
            c.stroke(line,with:.color(Color.evidence(trace.c)),
                     style:StrokeStyle(lineWidth:trace.w,lineCap:.round,lineJoin:.round,dash:trace.dash==true ? [5,5]:[]))
        }
    }
    var body:some View {
        Canvas { c,size in
            let area=DrawingSpace(size)
            c.translateBy(x:area.dx,y:area.dy)
            c.scaleBy(x:area.scale,y:area.scale)
            c.clip(to:Path(CGRect(x:0,y:0,width:480,height:240)))
            for t in drawing.marks {Self.paint(t,&c)}
            if !grips {return}
            for (i,g) in drawing.grips.enumerated() {
                let active=i==selected
                if !g.mark && !active {continue}
                let color=Color.evidence(g.color)
                let ring=Path(ellipseIn:CGRect(x:g.x-9,y:g.y-9,width:18,height:18))
                c.fill(ring,with:.color(.ink))
                c.stroke(ring,with:.color(color),lineWidth:2.6)
                let inner=Path(ellipseIn:CGRect(x:g.x-3,y:g.y-3,width:6,height:6))
                if g.tap {
                    var plus=Path()
                    plus.move(to:CGPoint(x:g.x-4,y:g.y));plus.addLine(to:CGPoint(x:g.x+4,y:g.y))
                    plus.move(to:CGPoint(x:g.x,y:g.y-4));plus.addLine(to:CGPoint(x:g.x,y:g.y+4))
                    c.stroke(plus,with:.color(color),lineWidth:2)
                }else{c.fill(inner,with:.color(color))}
                if active {
                    let halo=Path(ellipseIn:CGRect(x:g.x-15,y:g.y-15,width:30,height:30))
                    c.stroke(halo,with:.color(.white),style:StrokeStyle(lineWidth:2,dash:[4,3]))
                    if g.port,let transfer {
                        var cord=Path()
                        cord.move(to:CGPoint(x:g.x,y:g.y));cord.addLine(to:transfer)
                        c.stroke(cord,with:.color(color),style:StrokeStyle(lineWidth:3,dash:[5,5]))
                        let tip=Path(ellipseIn:CGRect(x:transfer.x-7,y:transfer.y-7,width:14,height:14))
                        c.fill(tip,with:.color(color))
                    }
                }
            }
        }
        .background(Color(rgb:0x0b1624))
        .accessibilityElement(children:.ignore)
        .accessibilityLabel("Evidence drawing")
        .accessibilityValue(drawing.live)
    }
}

struct DrawingWorkspace:View {
    let work:Workbench
    let diagram:EvidenceDiagram
    @State private var gesture:GripMove?
    @State private var highlighted:Int?
    @State private var focus:Int?
    @State private var source:Int?
    @State private var pointer:CGPoint?
    @State private var warning:String?
    private struct GripMove {
        let index:Int
        let base:[Int]
        let origin:CGPoint
        let point:CGPoint
        let handle:EvidenceDiagram.Grip
    }
    private var active:Int? {gesture?.index ?? source ?? highlighted ?? focus}
    private func position(_ handle:EvidenceDiagram.Grip)->CGPoint{CGPoint(x:handle.x,y:handle.y)}
    private func move(_ space:DrawingSpace)->some Gesture {
        DragGesture(minimumDistance:0,coordinateSpace:.local).onChanged{v in
            guard work.changeable else{return}
            let first=space.point(v.startLocation),pt=space.point(v.location)
            if gesture==nil,let i=work.locate(first),diagram.grips.indices.contains(i){
                let g=diagram.grips[i]
                let far=hypot(g.x-first.x,g.y-first.y)>max(14,g.radius)
                let from=far ? position(g):first
                gesture=GripMove(index:i,base:work.log.answer,origin:from,point:first,handle:g)
                focus=nil;warning=nil
            }
            guard let drag=gesture,!drag.handle.tap else{return}
            if drag.handle.port {
                pointer=pt
            } else if hypot(v.translation.width,v.translation.height)>1 {
                work.grip(drag.index,since:drag.base,start:drag.origin,end:pt)
            }
        }.onEnded{v in
            defer {gesture=nil;pointer=nil;highlighted=nil}
            guard let drag=gesture,work.changeable else{return}
            let g=drag.handle
            let pt=space.point(v.location),d=hypot(v.translation.width,v.translation.height)
            let short=d<5
            if g.port && short {
                if let initial=source,diagram.grips.indices.contains(initial) {
                    source=nil
                    if initial == drag.index {return}
                    let start=position(diagram.grips[initial])
                    work.grip(initial,since:drag.base,start:start,end:position(g))
                    if work.log.answer==drag.base {warning="That transfer is outside the allowed range."}
                } else {source=drag.index}
                return
            }
            source=nil
            if (g.tap && d>16) || (!g.tap && g.type=="handle" && d<0.5) {return}
            let begin=short && g.type != "handle" ? position(g):drag.origin
            work.grip(drag.index,since:drag.base,start:begin,end:pt)
        }
    }
    private func caption(_ g:EvidenceDiagram.Grip)->String {
        if !g.name.isEmpty {return g.name}
        guard let axes=work.brief.axes else{return "Adjust"}
        return g.indices.filter(axes.indices.contains).map{axes[$0].name}.joined(separator:" + ")
    }
    var body:some View {
        VStack(spacing:0) {
            GeometryReader {g in
                let space=DrawingSpace(g.size)
                EvidenceArt(drawing:diagram,grips:work.changeable,selected:active,transfer:pointer)
                    .contentShape(Rectangle()).gesture(move(space))
                    .onContinuousHover { phase in
                        if case .active(let p)=phase,gesture == nil,work.changeable {
                            let i=work.locate(space.point(p))
                            if highlighted != i {highlighted=i}
                        }else if highlighted != nil {highlighted=nil}
                    }
                    .accessibilityHint("Use the adjustment controls beneath the drawing to place each handle.")
            }
            if work.changeable {
                ScrollView(.horizontal,showsIndicators:false){
                    HStack(spacing:9) {
                        if source != nil {
                            Button("Choose another ring or cancel"){source=nil}.buttonStyle(.plain)
                                .foregroundStyle(Color.sea)
                        }else if let warning {Text(warning).foregroundStyle(Color.amber)}
                        else {
                            ForEach(Array(diagram.grips.enumerated()),id:\.offset){i,g in
                                Button{focus=focus==i ? nil:i}label:{
                                    Label(caption(g),systemImage:g.tap ? "hand.tap":"hand.draw")
                                        .lineLimit(1).padding(.vertical,5).padding(.horizontal,8)
                                        .background(Color.evidence(g.color).opacity(active==i ? 0.22:0.045),
                                                    in:RoundedRectangle(cornerRadius:7))
                                }.buttonStyle(.plain).foregroundStyle(Color.evidence(g.color)).help("Locate "+caption(g))
                            }
                        }
                    }.padding(.horizontal,10).font(.system(size:12.5,weight:.semibold))
                }.frame(height:35)
            }
        }.background(Color(rgb:0x0b1624))
    }
}
