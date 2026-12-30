import XCTest
import SwiftUI
@testable import Threshold

/// Exercise the same perspective projection, native pins and detents used
/// during a drag. A valid row index is not enough. It must match the indicated
/// stop and leave the other dial unchanged.
@MainActor final class InstrumentControlTests:XCTestCase {
    func testEveryPhysicalStop() throws {
        let library=try LabCollection.bundled.get()
        let core=try Observatory(library)
        var drags=0, clicks=0, recorders=0
        let views:[(CGSize,RigOrbit)]=[
            (CGSize(width:536,height:215),RigOrbit()),
            (CGSize(width:808,height:407),RigOrbit(yaw:81,pitch:-11,zoom:1.12))
        ]
        for lab in library.entries {
            try autoreleasepool {
                let demo=try core.enter(lab,variant:0,rows:[]).demo
                let cursor=try XCTUnwrap(demo.last)
                let scene=try core.scene(cursor,reference:nil)
                let mesh=RigMesh(scene)
                let n=lab.xs.count
                let nx=cursor%n,ny=cursor/n
                XCTAssertEqual(scene.parts.filter(\.record).count,1,lab.id)
                for (size,camera) in views {
                    let view=RigProjection(mesh,size,orbit:camera)
                    let pins=BenchPin.separate(scene.parts,projection:view)
                    var positions=[CGPoint]()
                    for p in pins {
                        let label=lab.id+" "+p.part.label
                        XCTAssertTrue(positions.allSatisfy{hypot($0.x-p.icon.x,$0.y-p.icon.y)>=32},label)
                        positions.append(p.icon)
                        let key=try XCTUnwrap(p.part.key,label)
                        if p.part.record {
                            recorders+=1
                            XCTAssertEqual(try core.tap(cursor,key),cursor,label)
                        } else if p.part.movable {
                            let guide=try XCTUnwrap(core.begin(p.id,projected:view.track(p.part),
                                width:size.width,height:size.height,start:p.icon),label)
                            let points=try XCTUnwrap(p.part.points)
                            XCTAssertEqual(guide.track.count,points.count,label)
                            XCTAssertEqual(try core.track(cursor,key:key,dx:0,dy:0)?.cursor,cursor,label)
                            for (t,stop) in zip(guide.track,points) {
                                guard stop.count>=5 else{return XCTFail(label)}
                                let dx=t[0]-guide.start[0],dy=t[1]-guide.start[1]
                                let hit=try XCTUnwrap(core.track(cursor,key:key,dx:dx,dy:dy),label)
                                let x=key=="z" ? nx:Int(stop[3])
                                let y=key=="xz" ? Int(stop[4]):(key=="z" ? Int(stop[3]):ny)
                                XCTAssertEqual(hit.cursor,x+n*y,label)
                                drags+=1
                            }
                        } else {
                            let value=try XCTUnwrap(Int(key.dropFirst()),label)
                            let expected=key.first=="z" ? nx+n*value:value+n*ny
                            XCTAssertEqual(try core.tap(cursor,key),expected,label)
                            clicks+=1
                        }
                    }
                }
            }
        }
        print("Apparatus report",drags,"stops",clicks,"setting buttons",recorders,"recorders")
        XCTAssertGreaterThan(drags,2000)
        XCTAssertGreaterThan(clicks,0)
        XCTAssertEqual(recorders,452)
    }
}
