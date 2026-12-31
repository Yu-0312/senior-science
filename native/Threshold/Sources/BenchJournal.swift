import SwiftUI

struct BenchJournal:View {
    let work:Workbench
    let shelf:LabShelf
    @FocusState private var writing:Bool
    @State private var predicting=false
    @State private var showPrediction=false
    var jump:(LabSpec)->Void
    let next:LabSpec?
    var featured:()->Void
    @State private var details=false
    @State private var showTip=false
    @State private var showPrevious=false
    private var log:LabProgress{work.log}
    private var lab:LabSpec{work.spec}
    private var from:[Int]{work.brief.keys ?? []}
    private var status:String {
        if work.teaching {return "DEMONSTRATION"}
        if log.verified {return "EVIDENCE VERIFIED"}
        if work.showingDiagram {return "03    TEST A MODEL"}
        return log.rows.isEmpty ? "01    FIRST READING":"02    COMPARE"
    }

    private func intro(_ text:String,_ tint:Color = .sea)->some View {
        Text(text).font(.system(size:11.5,weight:.bold)).tracking(1.15).foregroundStyle(tint)
    }

    @ViewBuilder private var navigation:some View {
        if work.teaching {
            TeachingStations(lab:lab,active:work.stage,visit:work.station)
        } else {
            HStack(spacing:5){
                ForEach(0..<3,id:\.self){i in
                    let passed=i==0 ? !log.rows.isEmpty:i==1 ? work.ready:log.verified
                    Capsule().fill(passed ? Color.sea:.white.opacity(0.12)).frame(height:3)
                }
            }.accessibilityHidden(true)
        }
    }
    private func question(_ text:String,system:String,tint:Color)->some View {
        HStack(alignment:.top,spacing:9) {
            Image(systemName:system)
                .font(.system(size:15,weight:.semibold)).foregroundStyle(tint)
            Text(text).font(.system(size:14,weight:.medium)).foregroundStyle(.white)
                .fixedSize(horizontal:false,vertical:true)
            Spacer(minLength:0)
        }.padding(11).frame(maxWidth:.infinity,alignment:.leading)
            .background(tint.opacity(0.095),in:RoundedRectangle(cornerRadius:10))
            .overlay(RoundedRectangle(cornerRadius:10).stroke(tint.opacity(0.21)))
    }
    private func supplementary(_ text:String)->some View {
        Text(text).foregroundStyle(Color.secondaryInk)
            .font(.system(size:13.5))
            .fixedSize(horizontal:false,vertical:true)
    }
    @ViewBuilder private var forecast:some View {
        if let prediction=lab.predictionPrompt {
            if work.teaching && work.stage<=1 {
                question(prediction,system:"bubble.left.and.bubble.right",tint:.amber)
                    .accessibilityLabel("Ask the class. "+prediction)
            } else if !work.teaching && log.rows.isEmpty {
                VStack(alignment:.leading,spacing:8) {
                    intro("BEFORE YOU MEASURE",.amber)
                    Text(prediction).font(.system(size:14,weight:.medium))
                        .fixedSize(horizontal:false,vertical:true)
                    if predicting || log.prediction != nil {
                        TextField("My prediction",text:Binding(get:{work.log.prediction ?? ""},set:work.predict),axis:.vertical)
                            .focused($writing)
                            .textFieldStyle(.plain).lineLimit(1...7)
                            .font(.system(size:14))
                            .padding(9).background(.black.opacity(0.22),in:RoundedRectangle(cornerRadius:8))
                            .overlay(RoundedRectangle(cornerRadius:8).stroke(writing ? Color.amber:.white.opacity(0.18)))
                        HStack{
                            Text("Locks on first reading  ·  \(log.prediction?.count ?? 0)/160")
                                .font(.caption).foregroundStyle(Color.secondaryInk)
                            Spacer(minLength:4)
                            if writing {Button("Done"){writing=false}.buttonStyle(.plain).foregroundStyle(Color.amber)}
                        }
                    }else{
                        Button {
                            predicting=true
                        } label:{
                            Label("Write a prediction (optional)",systemImage:"pencil")
                        }.buttonStyle(BenchButtonStyle(tint:.amber,small:true))
                    }
                }.padding(11).frame(maxWidth:.infinity,alignment:.leading)
                    .background(Color.amber.opacity(0.055),in:RoundedRectangle(cornerRadius:10))
                    .onChange(of:predicting){_,yes in if yes {writing=true}}
            } else if !work.teaching,let prior=log.prediction,!prior.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty {
                DisclosureGroup("Your prediction",isExpanded:$showPrediction){
                    VStack(alignment:.leading,spacing:6) {
                        supplementary(prediction)
                        Text(prior).font(.system(size:14)).fixedSize(horizontal:false,vertical:true)
                            .textSelection(.enabled)
                    }.padding(.top,5).frame(maxWidth:.infinity,alignment:.leading)
                }.font(.system(size:14,weight:.semibold)).tint(.amber)
            }
        }
    }
    @ViewBuilder private var extensionQuestion:some View {
        if let link=lab.invitation,let dest=shelf.library.entries.first(where:{$0.id==link.to}) {
            VStack(alignment:.leading,spacing:9) {
                intro("TRY THE IDEA ELSEWHERE",dest.tone)
                Text(link.bridge).fixedSize(horizontal:false,vertical:true)
                Button {shelf.followFrom(lab)} label:{
                    HStack(spacing:7) {
                        BenchThumbnail(lab:dest).frame(width:65,height:45)
                        Text(dest.title).multilineTextAlignment(.leading).fixedSize(horizontal:false,vertical:true)
                        Spacer(minLength:0)
                        Image(systemName:"arrow.up.right")
                    }.padding(.vertical,5)
                }.buttonStyle(BenchButtonStyle(tint:dest.tone,small:true))
                    .accessibilityLabel("Test this idea in "+dest.title)
                    .help("Open the related challenge. Keep this notebook.")
            }
        }
    }
    @ViewBuilder private var backReference:some View {
        if let parent=shelf.origin,let link=parent.invitation,link.to==lab.id,!work.teaching {
            VStack(alignment:.leading,spacing:7) {
                Button {shelf.backToOrigin()} label:{
                    Label("Back to "+parent.title,systemImage:"chevron.left")
                        .fixedSize(horizontal:false,vertical:true)
                        .multilineTextAlignment(.leading)
                }.buttonStyle(BenchButtonStyle(tint:parent.tone,small:true))
                supplementary(link.bridge)
            }
            Divider()
        }
    }
    @ViewBuilder private var verdict:some View {
        if let result=work.review {
            question(result.note,system:result.ok ? "checkmark.circle.fill":"arrow.triangle.2.circlepath",
                     tint:result.ok ? .sea:.amber)
            .accessibilityLabel((result.ok ? "Verified. ":"Revise. ")+result.note)
        }
    }
    @ViewBuilder private var assignment:some View {
        if work.showingDiagram {
            if let ask=work.brief.ask,!log.verified {
                Text(ask).fixedSize(horizontal:false,vertical:true)
            }
            if work.hint,let hint=work.brief.hint {
                question(hint,system:"lightbulb",tint:.amber)
            }
            if let d=work.diagram {
                supplementary(d.live).monospacedDigit()
            }
            verdict
            if log.verified {
                forecast
                if !work.teaching {
                    VStack(alignment:.leading,spacing:7){
                        Text(log.tried != nil ? "Which reading changed your mind?":"Which reading supports your model?")
                            .font(.system(size:14,weight:.semibold)).fixedSize(horizontal:false,vertical:true)
                        TextField("Optional explanation",text:Binding(get:{work.log.reason},set:{work.explain($0)}),axis:.vertical)
                            .textFieldStyle(.plain).lineLimit(2...8).font(.system(size:14))
                            .padding(10).background(.black.opacity(0.24),in:RoundedRectangle(cornerRadius:8))
                            .overlay(RoundedRectangle(cornerRadius:8).stroke(.white.opacity(0.18)))
                        Text("On this Mac  ·  \(log.reason.count)/220")
                            .font(.caption).foregroundStyle(Color.secondaryInk)
                    }
                }
                if lab.id=="photoelectric" {
                    Button {featured()} label:{
                        Label("Open Threshold",systemImage:"bolt.fill").frame(maxWidth:.infinity)
                    }.buttonStyle(BenchButtonStyle(primary:true))
                }
                if let next,!work.teaching,(shelf.trail != nil || lab.invitation == nil) {
                    Button {jump(next)} label:{
                        HStack {
                            Text("Next  ·  "+next.title).lineLimit(2).multilineTextAlignment(.leading)
                            Spacer()
                            Image(systemName:"arrow.right")
                        }.padding(.vertical,6)
                    }.buttonStyle(BenchButtonStyle())
                }
                if !work.teaching {extensionQuestion}
            }
            if log.tried != nil {
                DisclosureGroup("Compare last attempt",isExpanded:$showPrevious) {
                    if let last=work.lastDiagram {
                        EvidenceArt(drawing:last,grips:false).aspectRatio(2,contentMode:.fit)
                            .clipShape(RoundedRectangle(cornerRadius:8))
                        supplementary(last.live)
                        if let previous=work.lastReview {supplementary(previous.note)}
                        if !log.verified {
                            Button("Restore last attempt"){work.restoreAttempt()}
                                .buttonStyle(BenchButtonStyle(small:true)).disabled(log.answer==log.tried)
                        }
                    }
                }.font(.system(size:14,weight:.semibold)).tint(Color.sea)
            }
        }else{
            if !log.verified {
                Text(work.brief.previousLead ?? lab.lead).fixedSize(horizontal:false,vertical:true)
            }
            if work.ready {
                Button{work.setDrawing(true)}label:{
                    Label(log.verified ? "See verified drawing":"Use these readings",systemImage:"pencil.and.ruler")
                        .frame(maxWidth:.infinity)
                }.buttonStyle(BenchButtonStyle(primary:true))
            }else if let need=work.brief.need {
                if !log.rows.isEmpty {question(need,system:"scope",tint:.sea)}
                if let key=work.brief.next,!work.teaching {
                    DisclosureGroup("Show a possible setting",isExpanded:$showTip) {
                        VStack(alignment:.leading,spacing:6) {
                            supplementary(need)
                            Button{work.choose(key)}label:{
                                Text(lab.dials(key)).lineLimit(3).padding(.vertical,6)
                            }.buttonStyle(BenchButtonStyle(small:true))
                        }.padding(.vertical,6)
                    }.font(.system(size:13.5,weight:.medium))
                }
            }
        }
    }

    private func reading(_ index:Int,_ cursor:Int)->some View {
        let pin=log.reference==cursor,focus=cursor==log.cursor,chosen=from.contains(cursor)
        return HStack(alignment:.center,spacing:8){
            Button {
                if work.showingDiagram {work.setDrawing(false)}
                work.choose(cursor)
            } label:{
                HStack(alignment:.top,spacing:9) {
                    Text("#\(index+1)").foregroundStyle(chosen ? Color.sea:.secondaryInk)
                        .font(.system(size:12,weight:.semibold,design:.monospaced))
                    VStack(alignment:.leading,spacing:4) {
                        Text(lab.dials(cursor)).foregroundStyle(Color.secondaryInk)
                            .font(.system(size:12.5))
                        Text(lab.output(work.brief.samples[index]))
                            .font(.system(size:13.5,weight:.semibold))
                        if let delta=work.difference(cursor) {
                            Text(delta).font(.system(size:12,weight:.medium)).foregroundStyle(Color.amber)
                        }
                    }.fixedSize(horizontal:false,vertical:true).multilineTextAlignment(.leading)
                    Spacer(minLength:0)
                }.contentShape(Rectangle())
            }.buttonStyle(.plain)
             .help("Revisit reading \(index+1)")
            Button{work.pin(cursor)}label:{
                Image(systemName:pin ? "pin.fill":"pin")
                    .font(.system(size:14)).foregroundStyle(pin ? Color.amber:.secondaryInk)
                    .frame(width:25,height:31)
                    .contentShape(Rectangle())
            }.buttonStyle(.plain)
                .accessibilityLabel((pin ? "Unpin":"Compare with")+" reading \(index+1)")
                .accessibilityAddTraits(pin ? .isSelected:[]).help("Set the baseline for differences")
        }.monospacedDigit().padding(.horizontal,9).padding(.vertical,10)
            .background(Color.sea.opacity(focus ? 0.085:0.022),in:RoundedRectangle(cornerRadius:9))
            .overlay(RoundedRectangle(cornerRadius:9).stroke(focus ? Color.sea.opacity(0.32):.white.opacity(0.075)))
    }
    private var context:some View {
        DisclosureGroup("Experiment setup",isExpanded:$details) {
            VStack(alignment:.leading,spacing:7){
                supplementary(lab.story)
                if lab.sealed {supplementary("The sample stays the same throughout this run.")}
                if log.verified {supplementary(lab.principle)}
                if work.teaching {supplementary("Demonstration only. Your own readings are preserved.")}
            }.padding(.top,5)
        }.font(.system(size:14,weight:.semibold))
    }
    var body:some View {
        ScrollViewReader {reader in
            ScrollView {
                VStack(alignment:.leading,spacing:12) {
                    navigation.id("top")
                    backReference
                    intro(status)
                    if work.brief.boardVersion == 1 {
                        supplementary("Original task. Save your work before resetting to the new question.")
                    }
                    Text(work.brief.previousTitle ?? lab.task).font(.system(size:21,weight:.bold,design:.rounded))
                        .lineLimit(nil).fixedSize(horizontal:false,vertical:true)
                    if log.rows.isEmpty && !work.showingDiagram {
                        supplementary(lab.story)
                    }
                    assignment
                    if !work.showingDiagram && log.rows.isEmpty {forecast}
                    if !log.rows.isEmpty {
                        if !log.verified || !work.showingDiagram {forecast}
                        Divider()
                        HStack {
                            intro("READINGS   \(log.rows.count)",.secondaryInk)
                            Spacer()
                            if log.reference != nil {
                                Label("Baseline",systemImage:"pin.fill").font(.caption).foregroundStyle(Color.amber)
                            }
                        }
                        ForEach(Array(log.rows.enumerated().reversed()),id:\.element) {index,cursor in
                            reading(index,cursor)
                        }
                        context
                    }
                }.padding(16).frame(maxWidth:.infinity,alignment:.leading)
            }
            .onAppear {showPrediction=work.log.verified && work.log.prediction != nil}
            .onChange(of:work.log.verified){_,verified in
                showPrediction=verified
                reader.scrollTo("top",anchor:.top)
            }
            .onChange(of:work.log.rows.count){_,n in
                if n<=1 {writing=false;predicting=false;showPrediction=false;reader.scrollTo("top",anchor:.top)}
            }
            .onChange(of:work.log.opened){_,_ in reader.scrollTo("top",anchor:.top)}
            .onChange(of:work.stage){_,_ in reader.scrollTo("top",anchor:.top)}
            .onChange(of:work.hint){_,_ in reader.scrollTo("top",anchor:.top)}
            .onChange(of:work.log.tried){_,_ in reader.scrollTo("top",anchor:.top)}
        }
        .font(.system(size:14.5)).lineSpacing(2)
        .background(Color(rgb:0x111f2e),in:RoundedRectangle(cornerRadius:15))
        .overlay(RoundedRectangle(cornerRadius:15).stroke(.white.opacity(0.09)))
    }
}
