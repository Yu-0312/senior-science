import XCTest
import SwiftUI
@testable import Threshold

final class LibraryTests: XCTestCase {
    func testEveryLabOpensInTheBundledEngine() throws {
        let library=try LabCollection.bundled.get()
        let core=try Observatory(library)
        XCTAssertEqual(Set(library.entries.map(\.unit)).count,12)
        var variants=0, readings=0, controlled=0
        for spec in library.entries {
            for variant in 0..<spec.variants {
                do {
                    let empty=try core.enter(spec,variant:variant,rows:[])
                    XCTAssertNotNil(empty.need,spec.id)
                    XCTAssertTrue(empty.samples.isEmpty)
                    XCTAssertNil(empty.ask)
                    let sealed=try core.scene(0,reference:nil)
                    XCTAssertNil(sealed.display)
                    XCTAssertFalse(sealed.forms.isEmpty)
                    XCTAssertTrue(sealed.parts.contains(where:\.record),spec.id)
                    XCTAssertTrue(sealed.parts.contains(where:{ $0.key?.first == "x" }),spec.id)
                    if spec.sealed {
                        XCTAssertTrue(spec.secondary.isEmpty)
                        XCTAssertFalse(sealed.parts.contains(where:{ $0.key == "z" || $0.key == "xz" }))
                    }
                    XCTAssertTrue(empty.demo.count >= 2)
                    let one=try core.enter(spec,variant:variant,rows:[empty.demo[0]])
                    XCTAssertNotNil(one.need)
                    XCTAssertEqual(one.samples.count,1)
                    let complete=try core.enter(spec,variant:variant,rows:empty.demo)
                    let focus=try XCTUnwrap(empty.demo.last)
                    let scene=try core.scene(focus,reference:empty.demo.first,time:0.5)
                    XCTAssertEqual(scene.display,complete.samples.last,spec.id)
                    XCTAssertNotNil(complete.ask)
                    XCTAssertNil(complete.need)
                    XCTAssertTrue(complete.accepts(complete.start))
                    XCTAssertNotEqual(try core.review(complete.start)?.ok,true)
                    XCTAssertNil(try core.review([]))
                    let drawing=try XCTUnwrap(core.diagram(complete.start))
                    XCTAssertFalse(drawing.marks.isEmpty)
                    XCTAssertFalse(drawing.live.isEmpty)
                    XCTAssertFalse(drawing.grips.isEmpty)
                    for (index,g) in drawing.grips.enumerated() {
                        let p=CGPoint(x:g.x,y:g.y)
                        let answer=try XCTUnwrap(core.move(complete.start,grip:index,from:p,to:CGPoint(x:p.x+4,y:p.y-12)))
                        XCTAssertTrue(complete.accepts(answer),spec.id)
                        controlled+=1
                    }
                    let every=try core.enter(spec,variant:variant,rows:Array(0..<spec.count))
                    for row in every.samples {
                        XCTAssertEqual(row.count,spec.y.count)
                        XCTAssertTrue(row.allSatisfy { Double($0)?.isFinite == true })
                        readings+=1
                    }
                    variants+=1
                } catch {
                    XCTFail("Lab \(spec.serial) \(spec.id), variant \(variant). \(error)")
                    throw error
                }
            }
        }
        XCTAssertEqual(variants,535)
        XCTAssertEqual(readings,8088)
        XCTAssertGreaterThan(controlled,535)
    }

    func testRejectsDuplicateAndOutOfBoundsObservations() throws {
        let library=try LabCollection.bundled.get()
        let core=try Observatory(library)
        for spec in library.entries {
            XCTAssertThrowsError(try core.enter(spec,variant:-1,rows:[]))
            XCTAssertThrowsError(try core.enter(spec,variant:spec.variants,rows:[]))
            XCTAssertThrowsError(try core.enter(spec,variant:0,rows:[0,0]))
            XCTAssertThrowsError(try core.enter(spec,variant:0,rows:[0,spec.count]))
        }
    }
}

extension LibraryTests {
    func testAllEvidenceGripsAndGradingSpaces() throws {
        let collection=try LabCollection.bundled.get()
        let runtime=try Observatory(collection)
        var stateCount=0,gripCount=0
        for spec in collection.entries {
            for v in 0..<spec.variants {
                let demo=try runtime.enter(spec,variant:v,rows:[]).demo
                let ready=try runtime.enter(spec,variant:v,rows:demo)
                let axes=try XCTUnwrap(ready.axes)
                let diagram=try XCTUnwrap(runtime.diagram(ready.start))
                for (i,grip) in diagram.grips.enumerated() {
                    let pt=CGPoint(x:grip.x,y:grip.y)
                    let hit=try runtime.locate(ready.start,at:pt)
                    XCTAssertEqual(hit,i,"\(spec.id) \(v) handle \(i)")
                    gripCount+=1
                }
                let n=axes.reduce(1){$0*$1.steps.count}
                var answer=ready.start,count=0
                for index in 0..<n {
                    var number=index
                    for i in axes.indices {
                        answer[i]=number%axes[i].steps.count
                        number/=axes[i].steps.count
                    }
                    let check=try XCTUnwrap(runtime.review(answer),spec.id)
                    if check.ok {
                        if count==0 {
                            let final=try XCTUnwrap(runtime.diagram(answer))
                            XCTAssertFalse(final.marks.isEmpty)
                            XCTAssertFalse(final.values.isEmpty)
                            XCTAssertFalse(check.note.isEmpty)
                        }
                        let distance=zip(ready.start,answer).reduce(0){$0+abs($1.0-$1.1)}
                        XCTAssertGreaterThan(distance,1,spec.id)
                        count+=1
                    }
                    stateCount+=1
                }
                XCTAssertGreaterThan(count,0,spec.id)
                XCTAssertLessThan(20*count,n,spec.id)
            }
        }
        print("Challenge report",stateCount,"reachable settings,",gripCount,"grips")
        XCTAssertGreaterThan(stateCount,400000)
        XCTAssertGreaterThan(gripCount,900)
    }
}
