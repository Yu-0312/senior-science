import Foundation
import Observation
import SwiftUI

enum LabRole: String, CaseIterable {
    case explore="Explore"
    case challenge="Challenge"
    case teach="Teach"
    var icon: String {
        switch self {
        case .explore:"viewfinder"
        case .challenge:"pencil.and.ruler"
        case .teach:"person.and.background.dotted"
        }
    }
    var summary:String {
        switch self {
        case .explore:"See the instrument respond before recording a reading."
        case .challenge:"Take measurements, then test a new idea using your evidence."
        case .teach:"Jump to a demonstration. The learner’s readings stay untouched."
        }
    }
}

/// Save only discrete choices and the learner's optional explanation. The
/// renderer, displayed readings and verdict are reconstructed on every open.
struct LabProgress:Codable, Equatable {
    var variant:Int
    var cursor=0
    var rows=[Int]()
    var reference:Int?
    var boardVersion:Int?
    var evidence=[Int]()
    var answer=[Int]()
    var tried:[Int]?
    var previous:[Int]?
    var verified=false
    var opened=false
    var reason=""
    var prediction:String?
    mutating func sanitize(_ lab:LabSpec) {
        if !(0..<lab.variants).contains(variant) {self=Self(variant:0);return}
        var seen=Set<Int>()
        rows=rows.prefix(lab.count).filter{ (0..<lab.count).contains($0) && seen.insert($0).inserted }
        if !(0..<lab.count).contains(cursor){cursor=0}
        if let ref=reference,!rows.contains(ref){reference=nil}
        reason=String(reason.prefix(220))
        if let prediction {self.prediction=String(prediction.prefix(160))}
        if rows.isEmpty || (boardVersion != nil && boardVersion != 1 && boardVersion != 2) {
            boardVersion=nil
            verified=false;opened=false;reason="";evidence=[];answer=[];tried=nil;previous=nil
        }
    }
}

@Observable final class LabShelf {
    let library:LabCollection
    private let defaults:UserDefaults?
    private let prefix="Threshold.labs.v1."
    private let search:[LabSearch]
    private(set) var saved=[String:LabProgress]()
    private(set) var starred=Set<String>()
    private(set) var current:Workbench?
    var role=LabRole.explore {
        didSet {if role == .teach && (filter == .started || filter == .solved){filter = .all}}
    }
    var topic:Int?
    var filter=ShelfFilter.all
    var query=""
    var problem:String?
    var trail:Int?
    var scrollTarget:String?
    private(set) var origin:LabSpec?
    var lastSelection:String?
    enum ShelfFilter:String {case all,started,stars,solved}
    init(_ library:LabCollection,defaults:UserDefaults? = .standard){
        self.library=library;self.defaults=defaults
        search=library.entries.map(LabSearch.init)
        let valid=Set(library.entries.map(\.id))
        starred=Set(defaults?.stringArray(forKey:prefix+"stars") ?? []).intersection(valid)
        let decoder=JSONDecoder()
        // One shared verifier at launch, only when a saved solution claims credit.
        var verifier:Observatory?
        for lab in library.entries {
            guard let bytes=defaults?.data(forKey:prefix+lab.id),bytes.count<32768,
                  var work=try? decoder.decode(LabProgress.self,from:bytes) else{continue}
            work.sanitize(lab)
            guard work.hasNotes else {continue}
            if work.verified {
                if verifier == nil {verifier=try? Observatory(library)}
                work.validateResult(lab,in:verifier)
            }
            saved[lab.id]=work
        }
        if let id=defaults?.string(forKey:prefix+"resume"),saved[id] != nil {lastSelection=id}
    }
    var started:Int {saved.count}
    var solved:Int {saved.values.filter(\.verified).count}
    var visible:[LabSpec] {
        let words=LabSearch.tokens(query)
        let pathway=trail.flatMap { LabTrail.all.indices.contains($0) ? LabTrail.all[$0]:nil }
        let pool=pathway?.ids.compactMap{key in library.entries.first{$0.id == key}} ?? library.entries
        let entries=pool.filter { lab in
            if let topic,lab.unit != topic {return false}
            switch filter {
            case .started: if saved[lab.id] == nil {return false}
            case .solved: if saved[lab.id]?.verified != true {return false}
            case .stars: if !starred.contains(lab.id){return false}
            case .all: break
            }
            return true
        }
        if words.isEmpty {return entries}
        let scored=entries.compactMap { lab -> (LabSpec,Int)? in
            guard let relevance=search[lab.number-1].relevance(words) else{return nil}
            return (lab,relevance)
        }
        if pathway != nil {return scored.map(\.0)}
        return scored.sorted{$0.1 == $1.1 ? $0.0.number<$1.0.number:$0.1<$1.1}.map(\.0)
    }
    func apply(_ filter:ShelfFilter = .all, topic:Int?=nil, trail:Int?=nil){
        self.filter=filter;self.topic=topic;self.trail=trail
        query=""
    }
    func toggleStar(_ lab:LabSpec) {
        if starred.contains(lab.id){starred.remove(lab.id)}else{starred.insert(lab.id)}
        defaults?.set(Array(starred).sorted(),forKey:prefix+"stars")
    }
    func open(_ lab:LabSpec,as change:LabRole?=nil,step:Int=0) {
        let next=change ?? role
        do {
            let work=try Workbench(library:library,spec:lab,role:next,draft:saved[lab.id],step:step)
            work.onSave={ [weak self] in self?.save(lab,$0) }
            if current?.spec.id != lab.id || next == .teach {origin=nil}
            current=work;role=next;problem=nil;scrollTarget=lab.id
            if next != .teach && work.log.hasNotes {save(lab,work.log)}
        }catch{problem=error.localizedDescription}
    }
    func followFrom(_ source:LabSpec) {
        guard let id=source.invitation?.to,source.id != id,saved[source.id]?.verified == true,
              let lab=library.entries.first(where:{$0.id==id}) else{return}
        open(lab,as:.challenge)
        if current?.spec==lab {origin=source}
    }
    func backToOrigin(){
        guard let source=origin else{return}
        open(source,as:.challenge)
        if current?.spec==source {current?.setDrawing(true)}
    }
    func close(){current=nil;origin=nil}
    func save(_ lab:LabSpec,_ log:LabProgress){
        if !log.hasNotes {
            saved.removeValue(forKey:lab.id)
            defaults?.removeObject(forKey:prefix+lab.id)
            if lastSelection==lab.id {lastSelection=nil;defaults?.removeObject(forKey:prefix+"resume")}
            return
        }
        saved[lab.id]=log
        lastSelection=lab.id
        defaults?.set(lab.id,forKey:prefix+"resume")
        if let bytes=try? JSONEncoder().encode(log){defaults?.set(bytes,forKey:prefix+lab.id)}
    }
}

/// Short paths use a common question as a bridge across different physics.
struct LabTrail:Identifiable {
    let name,question,symbol:String
    let ids:[String]
    var id:String{name}
    static let all=[
        LabTrail(name:"Follow the light",question:"When does light stop behaving like a ray?",symbol:"light.beacon.max",
                 ids:["prism-spectrometer","double-slit","spectroscopy","photoelectric","solar-cell"]),
        LabTrail(name:"Measure the invisible",question:"Which readings reveal something you cannot see?",symbol:"scope",
                 ids:["freefall","pendulum-measure-g","millikan","cathode-ray-em","rutherford"]),
        LabTrail(name:"Find the turning point",question:"What survives when motion changes direction?",symbol:"arrow.triangle.swap",
                 ids:["uniform-accel","projectile","spring","pendulum","shm-energy"]),
        LabTrail(name:"Signals in the noise",question:"How do you isolate one signal from many?",symbol:"waveform.path.ecg",
                 ids:["beats","sound-interference","string-harmonic-spectrum","oscilloscope","rlc-resonance"])
    ]
}

@Observable final class Workbench {
    let spec:LabSpec
    let role:LabRole
    private let core:Observatory
    private(set) var log:LabProgress
    private(set) var brief:LabBrief
    private(set) var instrument:RigMesh
    private(set) var timeAnchor:RigMesh?
    private(set) var diagram:EvidenceDiagram?
    private(set) var review:EvidenceReview?
    private(set) var stage:Int
    private(set) var elapsed:Double=1
    private(set) var playing=false
    @ObservationIgnored private var lastReplayFrame:Data?
    @ObservationIgnored var onSave:((LabProgress)->Void)?
    var problem:String?
    var hint=false
    var compare=false
    var flash:String?
    var preview:Bool {role == .explore || log.verified}
    var teaching:Bool {role == .teach}
    var measured:Bool {log.rows.contains(log.cursor)}
    var ready:Bool {brief.need == nil}
    var showingDiagram:Bool {log.opened && ready}
    var changeable:Bool {!log.verified}
    var condition:String {spec.dials(log.cursor)}
    var currentReading:String? {instrument.scene.display.map{spec.output($0)}}
    var canRecord:Bool {!measured && !log.verified}
    var lastReview:EvidenceReview? {
        guard let tried=log.tried else{return nil}
        return try? core.review(tried)
    }
    var lastDiagram:EvidenceDiagram? {
        guard let tried=log.tried else{return nil}
        return try? core.diagram(tried)
    }
    init(library:LabCollection,spec:LabSpec,role:LabRole,draft:LabProgress?=nil,step:Int=0) throws {
        self.spec=spec;self.role=role
        let machine=try Observatory(library)
        core=machine
        var run=draft ?? LabProgress(variant:Int.random(in:0..<spec.variants))
        run.sanitize(spec)
        if role == .teach {run=LabProgress(variant:0)}
        if role == .explore {run.opened=false}
        stage=0
        log=run
        brief=try machine.enter(spec,variant:run.variant,rows:run.rows,restoring:run)
        instrument=RigMesh(try machine.scene(run.cursor,reference:run.reference,preview:role == .explore))
        try reconcile()
        if role == .teach {try demonstrate(step)}
        else if log.verified && !showingDiagram {try pose()}
    }

    private func reconcile() throws {
        log.boardVersion=brief.boardVersion
        let keys=brief.keys ?? []
        if keys != log.evidence || !brief.accepts(log.answer) {
            log.evidence=keys; log.answer=brief.start
            log.tried=nil;log.previous=nil;log.reason="";log.verified=false
        }
        if !ready {log.opened=false}
        if let previous=log.previous,!brief.accepts(previous) || previous == log.answer {log.previous=nil}
        if let tried=log.tried {
            if !brief.accepts(tried) {log.tried=nil}
            else {
                let failure=try core.review(tried)
                if failure?.ok != false {log.tried=nil}
            }
        }
        if log.verified {
            let grade=try core.review(log.answer)
            log.verified=grade?.ok == true
            if log.verified {log.previous=nil}
        }
        if !log.verified {log.reason=""}
        try redraw()
    }
    private func redraw() throws {
        diagram=showingDiagram ? try core.diagram(log.answer):nil
        review=(log.verified || log.answer==log.tried) ? try core.review(log.answer):nil
    }
    private func persist(){
        if !teaching {onSave?(log)}
    }
    private func refresh() throws {
        brief=try core.enter(spec,variant:log.variant,rows:log.rows,restoring:log)
        try reconcile()
        try pose()
    }
    private func pose(_ t:Double=1,quick:Bool=false) throws {
        let frame:InstrumentScene?
        if quick && playing {
            frame=try core.replayScene(log.cursor,reference:log.reference,time:t,preview:preview,
                                       previous:&lastReplayFrame)
        } else {
            lastReplayFrame=nil
            frame=try core.scene(log.cursor,reference:log.reference,time:t,preview:preview)
        }
        if t<1 && timeAnchor==nil {timeAnchor=instrument}
        if t==1 {timeAnchor=nil}
        if let frame {instrument=RigMesh(frame,quick:quick)}
        elapsed=t
    }
    private func demonstrate(_ node:Int) throws {
        stage=max(0,min(3,node))
        let sample=brief.demo
        log=LabProgress(variant:0)
        if stage>0 {
            log.rows=stage == 1 ? Array(sample.prefix(1)):sample
            log.cursor=log.rows.last ?? 0
            log.reference=stage>1 ? sample.first:nil
            log.opened=stage == 3
        }
        hint=false;compare=false;flash=nil;playing=false
        try refresh()
    }
    private func handle(_ changes:() throws -> Void){
        do {try changes();problem=nil;persist()}
        catch {problem=error.localizedDescription}
    }
    func station(_ node:Int){
        guard teaching else{return}
        handle { try demonstrate(node) }
    }
    func reset(){
        if teaching {station(0);return}
        handle {
            let v=spec.variants==1 ? 0:(log.variant+Int.random(in:1..<spec.variants))%spec.variants
            log=LabProgress(variant:v);hint=false;compare=false;flash=nil;playing=false
            try refresh()
        }
    }

    func choose(_ cursor:Int,quick:Bool=false) {
        guard cursor != log.cursor,(0..<spec.count).contains(cursor) else{return}
        playing=false;flash=nil
        handle {
            log.cursor=cursor
            try pose(quick:quick)
        }
    }
    func adjust(_ axis:Int,_ stop:Int,quick:Bool=false) {
        let nx=spec.xs.count
        if axis==0 && spec.xs.indices.contains(stop) {choose(stop+nx*(log.cursor/nx),quick:quick)}
        if axis==1 && spec.secondary.indices.contains(stop) {choose(log.cursor%nx+nx*stop,quick:quick)}
    }
    func finishMotion(){
        // The same gesture can end a dial drag, release an orbit, or start a replay.
        guard instrument.quick, !playing else {return}
        handle{try pose(elapsed)}
    }
    func record() {
        guard canRecord else {return}
        handle {
            playing=false;log.rows.append(log.cursor);log.opened=false
            if log.rows.count==1 {log.reference=log.cursor}
            try refresh()
            flash="Reading \(log.rows.count) recorded"
        }
    }
    func pin(_ row:Int){
        guard log.rows.contains(row) else {return}
        handle {
            log.reference=(log.reference == row ? nil:row)
            playing=false
            try pose()
        }
    }
    func difference(_ cursor:Int) -> String? {
        guard let ref=log.reference,let i=log.rows.firstIndex(of:ref),let j=log.rows.firstIndex(of:cursor),i != j else {return nil}
        let diff=zip(brief.samples[j],brief.samples[i]).compactMap { a,b -> String? in
            guard let u=Double(a),let v=Double(b) else{return nil}
            let d=u-v
            return String(format:d>0 ? "+%.4g":"%.4g",d)
        }
        return "Δ vs. #\(i+1)   "+diff.joined(separator:"  ·  ")
    }
    func setDrawing(_ opened:Bool) {
        if opened && !ready {return}
        handle {
            playing=false;flash=nil;compare=false
            log.opened=opened
            try redraw()
            if !opened && log.verified {try pose()}
        }
    }
    func dial(_ axis:Int,index:Int) {
        guard showingDiagram,changeable,log.answer.indices.contains(axis) else{return}
        var copy=log.answer
        copy[axis]=index
        update(copy)
    }
    func update(_ a:[Int],since previous:[Int]?=nil) {
        guard changeable,showingDiagram,a != log.answer,brief.accepts(a) else{return}
        handle {
            log.previous=previous ?? log.answer
            log.answer=a
            try redraw()
        }
    }
    func undo(){if let prior=log.previous {update(prior)}}
    func restoreAttempt(){if let tried=log.tried {update(tried)}}
    func tryAgain(){
        guard teaching else{return}
        handle{
            log.verified=false;log.tried=nil;log.previous=nil;log.answer=brief.start
            hint=false;compare=false
            try redraw()
        }
    }
    func verify() {
        guard showingDiagram,changeable,brief.accepts(log.answer) else{return}
        handle {
            guard let result=try core.review(log.answer) else {throw InstrumentError.invalidSession}
            if result.ok {
                log.verified=true;log.previous=nil;hint=false
            } else {log.tried=log.answer}
            review=result
        }
    }
    func predict(_ text:String) {
        guard log.rows.isEmpty,!teaching else{return}
        let value=String(text.prefix(160))
        log.prediction=value.isEmpty ? nil:value
        persist()
    }
    func explain(_ text:String) {
        guard log.verified,!teaching else{return}
        log.reason=String(text.prefix(220));persist()
    }
    func locate(_ pt:CGPoint)->Int? {
        guard changeable,showingDiagram,let i=try? core.locate(log.answer,at:pt),i >= 0 else {return nil}
        return i
    }
    func grip(_ index:Int,since original:[Int],start:CGPoint,end:CGPoint) {
        guard showingDiagram,changeable,start.x.isFinite,start.y.isFinite,end.x.isFinite,end.y.isFinite else{return}
        do {
            if let proposal=try core.move(original,grip:index,from:start,to:end) {
                update(proposal,since:original)
            }
        }catch{problem=error.localizedDescription}
    }
    func seek(_ phase:Double,continuePlaying:Bool=false) {
        guard phase.isFinite,currentReading != nil else{return}
        let t=min(1,max(0,phase))
        playing=continuePlaying && t<1
        do { try pose(t,quick:playing) }catch{playing=false;problem=error.localizedDescription}
    }
    func replay(){
        if playing {seek(elapsed)}
        else {seek(elapsed>=0.999 ? 0:elapsed,continuePlaying:true)}
    }
    func touch(_ part:InstrumentScene.Part) {
        guard let key=part.key else{return}
        if part.record {if canRecord {record()} else if measured {replay()};return}
        do { choose(try core.tap(log.cursor,key)) }catch{problem=error.localizedDescription}
    }
    func startDrag(_ index:Int,_ projection:RigProjection,start:CGPoint?=nil) -> MotionGuide? {
        let parts=instrument.scene.parts
        guard parts.indices.contains(index),parts[index].movable else{return nil}
        playing=false
        do {
            return try core.begin(index,projected:projection.track(parts[index]),
                                  width:projection.size.width,height:projection.size.height,start:start)
        }catch{problem=error.localizedDescription;return nil}
    }
    func follow(_ key:String,origin:Int,by d:CGSize) -> MotionHit? {
        do {
            if let h=try core.track(origin,key:key,dx:d.width,dy:d.height) {
                choose(h.cursor,quick:true)
                return h
            }
        }catch{problem=error.localizedDescription}
        return nil
    }
}
