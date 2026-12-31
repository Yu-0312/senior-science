import XCTest
import SwiftUI
@testable import Threshold

@MainActor final class ShelfTests:XCTestCase {
    func capture<V:View>(_ view:V, width:CGFloat=1160,height:CGFloat=760,_ name:String) throws {
        let size=CGSize(width:width,height:height)
        let host=NSHostingView(rootView:view.frame(width:width,height:height).preferredColorScheme(.dark))
        let win=NSWindow(contentRect:CGRect(origin:.zero,size:size),styleMask:.borderless,backing:.buffered,defer:false)
        win.isReleasedWhenClosed=false
        defer {win.close()}
        win.contentView=host
        host.layoutSubtreeIfNeeded()
        win.displayIfNeeded()
        RunLoop.main.run(until:Date().addingTimeInterval(0.18))
        XCTAssertEqual(host.bounds.size,size)
        let rep=try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in:host.bounds))
        host.cacheDisplay(in:host.bounds,to:rep)
        let png=try XCTUnwrap(rep.representation(using:.png,properties:[:]))
        XCTAssertGreaterThan(png.count,9000)
        let image=XCTAttachment(data:png,uniformTypeIdentifier:"public.png")
        image.name=name+".png";image.lifetime = .keepAlways;add(image)
    }
    func testRevisedDiagramsRestoreTheCorrectInstrument() throws {
        // Each pair was solved separately on the two sets of physical axes.
        // A coordinate may happen to fit both but have a different meaning.
        typealias Pair = (String, [Int], [Int], [Int], [Int], [Int], [Int])
        let cases: [Pair] = [
            ("rope-over-edge", [0,1], [0,1], [5], [0,1], [0,1], [22,27]),
            ("truss-bridge", [5,6], [5,6], [25], [0,6], [0,6], [1,3]),
            ("rocket-equation", [5,6], [5,6], [44], [0,6], [0,6], [21,38]),
            ("energy-forms", [5,37], [37,5], [100], [5,37], [37,5], [22,9]),
            ("loop-track", [3,4], [3,4], [8,1], [0,4], [0,4], [10,13]),
            ("spring-scale-buoyancy", [0,1], [0,1], [22], [0,1], [0,1], [0,23]),
            ("sound-properties", [1,2], [1,2], [8,4], [1,2], [1,2], [2,14]),
            ("sound-vacuum", [0,1], [0,1], [40], [0,1], [0,1], [1,4]),
            ("polarization", [3,5], [3,5], [7], [3,5], [3,5], [58,28]),
            ("iv-measurement", [0,3], [0,3], [6,11], [0,3], [0,3], [87,47]),
            ("voltage-divider", [0,1], [0,1], [48], [0,1], [0,1], [1,1]),
            ("induction", [0,4], [0,4], [10], [0,4], [0,4], [2,20]),
            ("em-spectrum", [0,1], [1,0], [18,6,1], [0,1], [1,0], [26,18]),
            ("millikan", [0,20], [20,0], [30], [0,20], [0,20], [37,60])
        ]
        let library = try LabCollection.bundled.get()
        let machine = try Observatory(library)
        XCTAssertEqual(cases.count, 14)
        for (id, oldRows, oldKeys, oldAnswer, rows, keys, answer) in cases {
            let lab = try XCTUnwrap(library.entries.first { $0.id == id })
            var previous = LabProgress(variant: 0)
            previous.rows = oldRows
            previous.evidence = oldKeys
            previous.answer = oldAnswer
            previous.opened = true
            previous.verified = true
            previous.reason = "The old observation"
            let before = try Workbench(library: library, spec: lab, role: .challenge, draft: previous)
            XCTAssertTrue(before.log.verified, id)
            XCTAssertEqual(before.log.boardVersion, 1, id)
            XCTAssertNotNil(before.brief.previousTitle, id)
            XCTAssertNotEqual(before.brief.previousTitle, lab.task, id)
            XCTAssertEqual(before.log.answer, oldAnswer)
            XCTAssertEqual(before.log.reason, previous.reason)
            previous.validateResult(lab, in: machine)
            XCTAssertTrue(previous.verified, id)
            XCTAssertEqual(previous.boardVersion, 1, id)
            before.reset()
            XCTAssertFalse(before.log.verified, id)
            XCTAssertNil(before.brief.previousTitle, id)
            XCTAssertEqual(before.log.boardVersion, 2, id)
            let teacher = try Workbench(library: library, spec: lab, role: .teach, draft: previous, step: 3)
            XCTAssertNil(teacher.brief.previousTitle, id)
            XCTAssertEqual(teacher.log.boardVersion, 2, id)
            XCTAssertTrue(teacher.log.reason.isEmpty)
            var current = previous
            current.rows = rows
            current.evidence = keys
            current.answer = answer
            current.boardVersion = 2
            current.reason = "The new observation"
            current.validateResult(lab, in: machine)
            XCTAssertTrue(current.verified, id)
            let after = try Workbench(library: library, spec: lab, role: .challenge, draft: current)
            XCTAssertEqual(after.log.boardVersion, 2, id)
            XCTAssertNil(after.brief.previousTitle, id)
            XCTAssertEqual(after.log.answer, answer)
            XCTAssertEqual(after.log.reason, current.reason)
            current.answer = [-1]
            current.validateResult(lab, in: machine)
            XCTAssertFalse(current.verified, id)
            XCTAssertTrue(current.reason.isEmpty)
        }
    }

    func testLibraryLayouts() throws {
        let shelf=LabShelf(try LabCollection.bundled.get(),defaults:nil)
        func home()->some View { LibraryHome(shelf:shelf,hasBegun:false,start:{}) }
        try capture(home(),"Library-large")
        try capture(home(),width:900,height:610,"Library-small")
        shelf.query="light"
        try capture(home(),width:1100,height:704,"Search")
        shelf.apply(trail:0)
        shelf.role = .teach
        try capture(home(),width:1280,height:786,"Path")
    }
    func testNoMissingCardsOrBrokenPaths() throws {
        let shelf=LabShelf(try LabCollection.bundled.get(),defaults:nil)
        XCTAssertEqual(shelf.visible.count,226)
        for item in shelf.library.entries {
            XCTAssertNotNil(BenchThumbnail.image(for:item),item.id)
            XCTAssertNotNil(NSImage(systemSymbolName:item.icon,accessibilityDescription:nil),item.icon)
            shelf.query=item.serial
            XCTAssertTrue(shelf.visible.contains(item))
        }
        for (i,path) in LabTrail.all.enumerated(){
            shelf.apply(trail:i)
            XCTAssertEqual(shelf.visible.map(\.id),path.ids)
            XCTAssertNotNil(NSImage(systemSymbolName:path.symbol,accessibilityDescription:nil),path.name)
        }
        shelf.apply()
        shelf.query="photoelectric"
        XCTAssertTrue(shelf.visible.contains{$0.id=="photoelectric"})
    }
    func testTeacherDoesNotEraseStudentWork() throws {
        let shelf=LabShelf(try LabCollection.bundled.get(),defaults:nil)
        for lab in shelf.library.entries {
            let work=try Workbench(library:shelf.library,spec:lab,role:.challenge)
            work.onSave={shelf.save(lab,$0)}
            XCTAssertNil(work.currentReading,lab.id)
            work.setDrawing(true)
            XCTAssertFalse(work.showingDiagram)
            let example=work.brief.demo
            for i in example {
                work.choose(i);work.record();work.record()
                XCTAssertTrue(work.measured)
            }
            XCTAssertEqual(work.log.rows,example)
            work.setDrawing(true)
            XCTAssertTrue(work.showingDiagram,lab.id)
            work.verify()
            XCTAssertEqual(work.review?.ok,false,lab.id)
            XCTAssertEqual(work.log.tried,work.brief.start)
            let run=work.log
            work.dial(0,index:-1)
            XCTAssertEqual(run,work.log)
            if lab.number % 17==1 {
                shelf.open(lab,as:.teach,step:1)
                let show=try XCTUnwrap(shelf.current)
                XCTAssertEqual(show.log.rows.count,1)
                show.station(2);XCTAssertTrue(show.ready)
                XCTAssertFalse(show.showingDiagram)
                show.station(3);XCTAssertTrue(show.showingDiagram)
                show.verify();show.reset();shelf.close()
                XCTAssertEqual(shelf.saved[lab.id],run)
                shelf.open(lab,as:.challenge)
                XCTAssertEqual(shelf.current?.log,run)
            }
        }
        XCTAssertEqual(shelf.started,226)
        XCTAssertEqual(shelf.solved,0)
    }
}
extension ShelfTests {
    func solution(_ w:Workbench) throws -> [Int] {
        guard let axes=w.brief.axes else {throw InstrumentError.invalidSession}
        let runtime=try Observatory(LabCollection.bundled.get())
        _=try runtime.enter(w.spec,variant:w.log.variant,rows:w.log.rows)
        let count=axes.reduce(1){$0*$1.steps.count}
        var values=w.brief.start
        for index in 0..<count {
            var n=index
            for i in axes.indices {values[i]=n%axes[i].steps.count;n/=axes[i].steps.count}
            if try runtime.review(values)?.ok == true {return values}
        }
        throw InstrumentError.invalidSession
    }
    func testWorkspaceLayouts() throws {
        let shelf=LabShelf(try LabCollection.bundled.get(),defaults:nil)
        func open(_ id:String,_ role:LabRole,_ step:Int=0) throws -> Workbench {
            let lab=try XCTUnwrap(shelf.library.entries.first{$0.id==id})
            shelf.open(lab,as:role,step:step)
            return try XCTUnwrap(shelf.current)
        }
        func screen()->some View {
            LabView(shelf:shelf,libraryActive:true).environment(\.benchPrint,true)
        }
        for id in ["freefall","projectile","prism-spectrometer","diode-rectifier","photoelectric"] {
            let work=try open(id,.explore)
            work.choose(work.brief.demo.last ?? 0)
            try capture(screen(),"Instrument-"+id)
            try capture(screen(),width:900,height:610,"Narrow-"+id)
        }
        for id in ["uniform-accel","gas","rgb-color-mixing","atom-structure","photoelectric"] {
            let sample=try open(id,.teach,3)
            XCTAssertNotNil(sample.diagram)
            try capture(screen(),"Drawing-"+id)
            try capture(screen(),width:900,height:610,"Drawing-small-"+id)
        }
        let intro=try open("freefall",.challenge)
        for k in intro.brief.demo {intro.choose(k);intro.record()}
        try capture(screen(),"Ready")
        intro.setDrawing(true)
        intro.verify()
        intro.hint=true
        try capture(screen(),"Revise")
        intro.update(try solution(intro))
        intro.verify()
        XCTAssertTrue(intro.log.verified)
        intro.explain("The time squared grows in proportion to the drop distance. Both trials give the same acceleration.")
        try capture(screen(),"Proof")
        let result=intro.log
        shelf.close()
        try capture(screen(),"Resume")
        let restored=try open("freefall",.challenge)
        XCTAssertEqual(restored.log,result)
        XCTAssertNotNil(restored.lastDiagram)
        XCTAssertTrue(restored.log.verified)
    }
}

extension ShelfTests {
    func testStressLayouts() throws {
        let shelf=LabShelf(try LabCollection.bundled.get(),defaults:nil)
        for id in ["diode-rectifier","contact-pressure","work-angle","current-balance","stacked-block-friction",
                    "rail-rods","lens-combination","matter-wave","critical-angle","incline-friction-coefficient","measurement-error","force-time-profile","solar-cell","compass-field","em-spectrum"]{
            let entry=try XCTUnwrap(shelf.library.entries.first{$0.id==id})
            let drawing=["diode-rectifier","contact-pressure","work-angle","current-balance","stacked-block-friction","rail-rods","lens-combination","matter-wave"].contains(id)
            shelf.open(entry,as:drawing ? .teach:.explore,step:drawing ? 3:0)
            let screen=LabView(shelf:shelf,libraryActive:true).environment(\.benchPrint,true)
            try capture(screen,width:900,height:610,"Stress-"+id)
            if ["diode-rectifier","stacked-block-friction","critical-angle"].contains(id){
                try capture(screen,width:1400,height:850,"Wide-"+id)
            }
        }
    }
    func testReopenLocalDraftAndRejectForgedResult() throws {
        let suite="ThresholdTests."+UUID().uuidString
        let prefs=try XCTUnwrap(UserDefaults(suiteName:suite))
        defer {prefs.removePersistentDomain(forName:suite)}
        let library=try LabCollection.bundled.get()
        let source=LabShelf(library,defaults:prefs)
        let spec=try XCTUnwrap(library.entries.first{$0.id=="uniform-accel"})
        source.open(spec,as:.challenge)
        source.toggleStar(spec)
        let bench=try XCTUnwrap(source.current)
        for row in bench.brief.demo {bench.choose(row);bench.record()}
        bench.setDrawing(true)
        bench.verify()
        let prior=bench.log
        XCTAssertFalse(prior.verified)
        var tampered=prior;tampered.verified=true;tampered.reason="Not verified."
        source.save(spec,tampered)
        let restored=LabShelf(library,defaults:prefs)
        XCTAssertEqual(restored.solved,0,"Do not trust the saved score on the library screen")
        XCTAssertTrue(restored.starred.contains(spec.id))
        restored.open(spec,as:.challenge)
        let session=try XCTUnwrap(restored.current)
        XCTAssertEqual(session.log,prior)
        XCTAssertEqual(restored.solved,0)
        session.update(try solution(session))
        session.verify();XCTAssertTrue(session.log.verified)
        session.explain(String(repeating:"α",count:250))
        XCTAssertEqual(session.log.reason.count,220)
        let saved=LabShelf(library,defaults:prefs)
        saved.open(spec,as:.challenge)
        XCTAssertEqual(saved.current?.log,session.log)
        XCTAssertTrue(saved.current?.review?.ok == true)
        saved.current?.reset()
        XCTAssertTrue(saved.saved.isEmpty)
    }
}
