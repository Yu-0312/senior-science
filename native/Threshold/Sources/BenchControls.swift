import SwiftUI

struct DetentControl:View {
    let name:String
    let stops:[String]
    let value:Int
    var tint=Color.sea
    var locked=false
    var quick=false
    var endEditing:()->Void = {}
    let change:(Int,Bool)->Void
    @State private var dragging=false
    private var singleRow:Bool {
        stops.count<=4 && stops.reduce(0){$0+$1.count}<37 && !quick
    }
    private var selection:Binding<Double>{
        Binding(get:{Double(value)},set:{change(Int($0.rounded()),dragging)})
    }
    var body:some View {
        VStack(alignment:.leading,spacing:quick ? 2:6) {
            HStack(alignment:.firstTextBaseline,spacing:10){
                Text(name)
                    .font(.system(size:quick ? 13:14,weight:.medium))
                    .foregroundStyle(Color.secondaryInk)
                    .fixedSize(horizontal:false,vertical:true)
                Spacer(minLength:0)
                Text(stops[value])
                    .font(.system(size:quick ? 14:15,weight:.semibold))
                    .monospacedDigit().foregroundStyle(tint)
                    .multilineTextAlignment(.trailing)
                    .fixedSize(horizontal:false,vertical:true)
                    .accessibilityLabel(name+", "+stops[value])
            }
            if !locked && stops.count>1 {
                if singleRow {
                    HStack(spacing:6){
                        ForEach(stops.indices,id:\.self){ i in
                            Button{change(i,false)}label:{
                                Text(stops[i])
                                    .font(.system(size:13,weight:i == value ? .semibold:.regular))
                                    .lineLimit(2).minimumScaleFactor(0.82)
                                    .frame(maxWidth:.infinity,minHeight:31)
                                    .background(i == value ? tint.opacity(0.17):.white.opacity(0.035),
                                                in:RoundedRectangle(cornerRadius:8))
                                    .overlay(RoundedRectangle(cornerRadius:8).stroke(i == value ? tint:.white.opacity(0.15)))
                                    .contentShape(Rectangle())
                            }.buttonStyle(.plain).accessibilityAddTraits(i == value ? .isSelected:[])
                        }
                    }
                }else{
                    HStack(spacing:10) {
                        step(-1)
                        Slider(value:selection,in:0...Double(stops.count-1),step:1){Text(name)}
                            minimumValueLabel:{EmptyView()} maximumValueLabel:{EmptyView()}
                            onEditingChanged:{ active in
                                dragging=active
                                if !active {endEditing()}
                            }
                            .labelsHidden().tint(tint)
                            .accessibilityLabel(name).accessibilityValue(stops[value])
                        step(1)
                    }
                }
            }
        }
    }
    private func step(_ amount:Int)->some View {
        Button {change(value+amount,false)} label:{
            Image(systemName:amount<0 ? "minus":"plus")
                .font(.system(size:12,weight:.bold))
                .frame(width:quick ? 27:31,height:quick ? 24:28)
                .background(.white.opacity(0.068),in:RoundedRectangle(cornerRadius:7))
                .contentShape(Rectangle())
        }.buttonStyle(.plain)
            .disabled(!stops.indices.contains(value+amount))
            .accessibilityLabel((amount<0 ? "Decrease ":"Increase ")+name)
            .help(amount<0 ? "Previous setting":"Next setting")
    }
}

struct BenchControls:View {
    let work:Workbench
    let compact:Bool
    @Environment(\.accessibilityReduceMotion) var reduceMotion
    private var lab:LabSpec {work.spec}
    private var keys:[Int] {work.brief.keys ?? []}
    var body:some View {
        VStack(alignment:.leading,spacing:compact ? 7:10) {
            if work.showingDiagram {
                board
            }else{
                dials
                record
            }
        }.padding(.horizontal,compact ? 14:18).padding(.vertical,compact ? 10:14)
            .background(Color(rgb:0x111f2e),in:RoundedRectangle(cornerRadius:15))
            .overlay(RoundedRectangle(cornerRadius:15).stroke(.white.opacity(0.09)))
    }
    private func control(_ i:Int)->some View {
        let primary=i==0
        let options=primary ? lab.xs:lab.secondary
        return DetentControl(name:primary ? lab.x:(lab.z ?? "Second setting"),stops:options.map(\.text),
                             value:primary ? work.log.cursor%lab.xs.count:work.log.cursor/lab.xs.count,
                             tint:primary ? Color.sea:Color(rgb:0x9bcaff),quick:compact,endEditing:work.finishMotion) {k,drag in
            work.adjust(i,k,quick:drag)
            if !drag {work.finishMotion()}
        }
    }
    @ViewBuilder private var dials:some View {
        if lab.secondary.isEmpty {control(0)}
        else if compact {
            VStack(spacing:7){control(0);control(1)}
        }else{
            HStack(alignment:.top,spacing:21){control(0);control(1)}
        }
    }
    private var record:some View {
        HStack(spacing:10) {
            VStack(alignment:.leading,spacing:3) {
                if let reading=work.currentReading {
                    Text(work.measured ? "RECORDED":"LIVE PREVIEW")
                        .font(.system(size:10.5,weight:.bold)).tracking(1.1)
                        .foregroundStyle(Color.secondaryInk)
                    Text(reading).font(.system(size:15,weight:.semibold)).monospacedDigit()
                        .foregroundStyle(Color.sea).fixedSize(horizontal:false,vertical:true)
                }else{
                    Text("Record to reveal the reading")
                        .font(.system(size:14,weight:.medium)).foregroundStyle(Color.secondaryInk)
                }
            }
            Spacer(minLength:0)
            if work.measured || work.log.verified {
                if work.ready && !work.showingDiagram {
                    Button {work.setDrawing(true)} label:{Label(work.log.verified ? "View proof":"Draw",systemImage:"pencil")}
                        .buttonStyle(BenchButtonStyle(primary:true))
                } else if let next=work.brief.next {
                    Button {work.choose(next)} label:{Label("Try a setting",systemImage:"scope")}
                        .buttonStyle(BenchButtonStyle())
                        .help("Move the dial to a useful comparison. You still choose when to record.")
                }
            }else if work.changeable {
                Button {
                    work.record()
                    if !reduceMotion {work.replay()}
                } label:{
                    Label("Record",systemImage:"circle.fill")
                }.buttonStyle(BenchButtonStyle(tint:.amber,primary:true))
                    .keyboardShortcut(.return,modifiers:[])
                    .help("Take a reading at these settings")
            }
        }.frame(minHeight:37)
    }
    @ViewBuilder private var board:some View {
        let axes=work.brief.axes ?? []
        let columns=axes.count<=1 || (axes.count<=2 && compact) ? 1:2
        LazyVGrid(columns:Array(repeating:GridItem(.flexible(),spacing:17),count:columns),
                  alignment:.leading,spacing:compact ? 6:10) {
            ForEach(axes.indices,id:\.self){i in
                let axis=axes[i]
                DetentControl(name:axis.name,stops:axis.steps,value:work.log.answer[i],
                              tint:Color.sea,locked:work.log.verified,quick:compact || axes.count>2){value,_ in
                    work.dial(i,index:value)
                }
            }
        }
        Divider()
        HStack(spacing:8) {
            Button{work.setDrawing(false)}label:{Label("Instrument",systemImage:"chevron.left")}
                .buttonStyle(BenchButtonStyle(small:true))
            if work.changeable {
                Button{work.undo()}label:{Image(systemName:"arrow.uturn.backward")}
                    .buttonStyle(BenchButtonStyle(tint:.white,small:true))
                    .disabled(work.log.previous==nil)
                    .keyboardShortcut("z")
                    .accessibilityLabel("Undo last change").help("Undo last change")
                Button{work.hint.toggle()}label:{Label(work.hint ? "Hide hint":"Hint",systemImage:"lightbulb")}
                    .buttonStyle(BenchButtonStyle(tint:.amber,small:true))
            }
            Spacer(minLength:0)
            if work.log.verified {
                if work.teaching {
                    Button("Reset drawing"){work.tryAgain()}
                        .buttonStyle(BenchButtonStyle(small:true))
                } else {
                    Label("Verified",systemImage:"checkmark.seal.fill").foregroundStyle(Color.sea)
                        .font(.system(size:14,weight:.semibold))
                }
            }else{
                Button{work.verify()}label:{Label("Check",systemImage:"checkmark")}
                    .buttonStyle(BenchButtonStyle(primary:true))
                    .keyboardShortcut(.return,modifiers:[])
            }
        }
    }
}
