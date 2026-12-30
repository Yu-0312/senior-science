import XCTest
import SwiftUI
@testable import Threshold

extension ShelfTests {
    func testQuestionForEachInstrumentAndReachableConnections() throws {
        let library=try LabCollection.bundled.get()
        let prompts=LabInvitation.questions
        XCTAssertEqual(Set(prompts.keys),Set(library.entries.map(\.id)))
        XCTAssertEqual(Set(prompts.values.map(\.predict)).count,226)
        XCTAssertEqual(Set(prompts.values.map(\.bridge)).count,226)
        var crossTopic=0
        for lab in library.entries {
            let link=try XCTUnwrap(lab.invitation)
            let other=try XCTUnwrap(library.entries.first{$0.id==link.to})
            XCTAssertNotEqual(lab,other,lab.id)
            XCTAssertTrue(link.predict.hasSuffix("?") && link.bridge.hasSuffix("?"))
            XCTAssertLessThanOrEqual(link.predict.count,132)
            XCTAssertLessThanOrEqual(link.bridge.count,166)
            if other.unit != lab.unit {crossTopic+=1}
        }
        print("Connections",prompts.count,"experiments",crossTopic,"cross-topic")
    }

    func testAnIdeaBeforeTakingReadingsAndAfterReturning() throws {
        let suite="ThresholdTests."+UUID().uuidString
        let prefs=try XCTUnwrap(UserDefaults(suiteName:suite))
        defer {prefs.removePersistentDomain(forName:suite)}
        let library=try LabCollection.bundled.get()
        let shelf=LabShelf(library,defaults:prefs)
        let spec=try XCTUnwrap(library.entries.first{$0.id=="freefall"})
        let other=try XCTUnwrap(spec.invitation).to
        shelf.open(spec,as:.challenge)
        let lab=try XCTUnwrap(shelf.current)
        shelf.followFrom(spec)
        XCTAssertTrue(shelf.current===lab,"A guess does not count as a verified result")
        lab.predict("     ")
        XCTAssertEqual(shelf.started,0)
        lab.predict(String(repeating:"🛰️",count:181))
        XCTAssertEqual(lab.log.prediction?.count,160)
        lab.predict("I would give the probe four times as long for a drop four times as high.")
        let before=lab.log
        XCTAssertEqual(shelf.started,1)
        XCTAssertEqual(shelf.solved,0)
        let restored=LabShelf(library,defaults:prefs)
        restored.apply(.started)
        XCTAssertEqual(restored.visible,[spec])
        restored.open(spec,as:.teach,step:1)
        let teach=try XCTUnwrap(restored.current)
        XCTAssertNil(teach.log.prediction)
        teach.predict("Demonstration only")
        teach.station(3)
        XCTAssertNil(teach.log.prediction)
        XCTAssertEqual(restored.saved[spec.id],before)
        restored.open(spec,as:.challenge)
        let work=try XCTUnwrap(restored.current)
        XCTAssertEqual(work.log,before)
        func room()->some View {
            LabView(shelf:restored,libraryActive:true).environment(\.benchPrint,true)
        }
        try capture(room(),"Prediction")
        try capture(room(),width:900,height:610,"Prediction-small")
        for row in work.brief.demo {work.choose(row);work.record()}
        work.predict("Change after seeing the results")
        XCTAssertEqual(work.log.prediction,before.prediction)
        work.setDrawing(true)
        work.verify()
        work.update(try solution(work))
        work.verify()
        XCTAssertTrue(work.log.verified)
        work.explain("A graph of distance against the square of time is a straight line.")
        let proof=work.log
        try capture(room(),"Verified-connection")
        XCTAssertEqual(restored.solved,1)
        restored.followFrom(spec)
        XCTAssertEqual(restored.origin,spec)
        XCTAssertEqual(restored.current?.spec.id,other)
        XCTAssertEqual(restored.current?.role,.challenge)
        XCTAssertNil(restored.current?.log.prediction)
        try capture(room(),"Related-instrument")
        let second=try XCTUnwrap(restored.current)
        second.record()
        restored.backToOrigin()
        XCTAssertNil(restored.origin)
        XCTAssertEqual(restored.current?.log,proof)
        XCTAssertEqual(restored.saved[other],second.log)
        let again=LabShelf(library,defaults:prefs)
        XCTAssertEqual(again.solved,1)
        XCTAssertEqual(again.started,2)
        XCTAssertEqual(again.lastSelection,spec.id)
        again.open(spec,as:.explore)
        let revisit=try XCTUnwrap(again.current)
        XCTAssertNotNil(revisit.currentReading)
        XCTAssertEqual(revisit.log.reason,proof.reason)
        revisit.reset()
        XCTAssertEqual(again.started,1)
        XCTAssertEqual(again.solved,0)
        XCTAssertNil(revisit.log.prediction)
        XCTAssertEqual(again.saved[other],second.log)
    }
}

extension ShelfTests {
    func testClassroomStationsAndSmallLibrary() throws {
        let library=try LabCollection.bundled.get()
        let shelf=LabShelf(library,defaults:nil)
        let any=try XCTUnwrap(library.entries.first)
        shelf.open(any,as:.challenge)
        shelf.current?.predict("Private notebook")
        shelf.current?.record()
        shelf.close()
        shelf.apply(.started)
        let snapshot=shelf.saved
        XCTAssertEqual(snapshot.count,1)
        shelf.role = .teach
        XCTAssertEqual(shelf.visible.count,226)
        try capture(LibraryHome(shelf:shelf,hasBegun:false,start:{}),"Teaching-stations")
        try capture(LibraryHome(shelf:shelf,hasBegun:false,start:{}),width:900,height:610,"Teaching-small")
        var visits=0
        for lab in library.entries {
            try autoreleasepool {
                shelf.open(lab,as:.teach,step:3)
                let work=try XCTUnwrap(shelf.current)
                XCTAssertTrue(work.showingDiagram)
                XCTAssertEqual(work.stage,3)
                XCTAssertFalse(work.log.verified)
                XCTAssertNil(work.log.prediction)
                XCTAssertNotNil(work.diagram)
                work.verify()
                work.station(1)
                XCTAssertEqual(work.log.rows.count,1)
                XCTAssertFalse(work.showingDiagram)
                XCTAssertNil(work.log.tried)
                work.station(2)
                XCTAssertTrue(work.ready)
                XCTAssertEqual(work.log.rows,work.brief.demo)
                XCTAssertFalse(work.showingDiagram)
                XCTAssertEqual(snapshot,shelf.saved)
                XCTAssertEqual(shelf.lastSelection,any.id)
                shelf.close()
                visits+=3
            }
        }
        XCTAssertEqual(visits,678)
    }
}

extension ShelfTests {
    func testSearchPrefersNamesAndUnderstandsNumbers() throws {
        let shelf=LabShelf(try LabCollection.bundled.get(),defaults:nil)
        for spec in shelf.library.entries {
            for name in [spec.id,spec.serial,"#\(spec.number)"]{
                shelf.query=name
                XCTAssertEqual(shelf.visible.first?.id,spec.id,name)
            }
        }
        shelf.query="LIGHT"
        let matches=shelf.visible
        XCTAssertFalse(matches.isEmpty)
        XCTAssertTrue(matches.contains{$0.id=="projectile"},"The second launch uses a light gate")
        XCTAssertFalse(matches.contains{$0.id=="multistage-rocket"},"A flight is not a match for light")
        XCTAssertTrue(matches.contains{$0.id=="photoelectric"})
        shelf.query="Ω"
        XCTAssertTrue(shelf.visible.contains{$0.id=="ohms"})
        shelf.query="photoelectric"
        XCTAssertEqual(shelf.visible.first?.id,"photoelectric")
        shelf.query="2"
        XCTAssertEqual(shelf.visible.map(\.id),["freefall"])
        try capture(LibraryGuide(),width:592,height:506,"How-to")
    }
}
