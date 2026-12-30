import XCTest
import AppKit
import MetalKit
@testable import Threshold

final class RigTests:XCTestCase {
    func testMetalRendersEveryApparatus() throws {
        let library=try LabCollection.bundled.get()
        let core=try Observatory(library)
        guard MTLCreateSystemDefaultDevice() != nil else {throw XCTSkip("This host has no Metal device.")}
        let renderer=try BenchRenderer()
        var shapes=Set<String>()
        var railCount=0,padCount=0,visible=0,most=0
        for entry in library.entries {
            try autoreleasepool {
                let empty=try core.enter(entry,variant:0,rows:[])
                let demo=try core.enter(entry,variant:0,rows:empty.demo)
                let index=try XCTUnwrap(demo.demo.last)
                let model=try core.scene(index,reference:nil,time:1,preview:true)
                let mesh=RigMesh(model)
                most=max(most,mesh.indices.count)
                shapes.formUnion(model.forms.map(\.kind))
                XCTAssertFalse(mesh.vertices.isEmpty,entry.id)
                XCTAssertLessThan(Int(try XCTUnwrap(mesh.indices.max())),mesh.vertices.count,entry.id)
                for vertex in mesh.vertices {
                    let v=vertex.position,n=vertex.normal
                    if ![v.x,v.y,v.z,n.x,n.y,n.z].allSatisfy(\.isFinite) {
                        return XCTFail("Nonfinite vertex in \(entry.id)")
                    }
                }
                let camera=RigProjection(mesh,CGSize(width:680,height:380))
                for (i,part) in model.parts.enumerated() {
                    let pos=camera.project(part.at.onBench)
                    XCTAssertTrue((0...1).contains(pos.x) && (0...1).contains(pos.y),entry.id)
                    if part.movable,let key=part.key {
                        let points=camera.track(part)
                        if let guide=try core.begin(i,projected:points,width:680,height:380){
                            guard let first=guide.track.first else {return XCTFail("Empty guide "+entry.id)}
                            let h=try XCTUnwrap(core.track(index,key:key,dx:first[0]-guide.start[0],dy:first[1]-guide.start[1]))
                            XCTAssertTrue((0..<entry.count).contains(h.cursor))
                            if guide.pad { padCount+=1 } else {railCount+=1}
                        }
                    }
                }
                let image=try XCTUnwrap(renderer.picture(mesh,width:544,height:288),entry.id)
                let pixels=try XCTUnwrap(image.dataProvider?.data)
                let base=try XCTUnwrap(CFDataGetBytePtr(pixels))
                var count=0
                for y in 0..<image.height {
                    for x in 0..<image.width where base[y*image.bytesPerRow+x*4+3] > 0 {count+=1}
                }
                XCTAssertGreaterThan(count,384,entry.id)
                if count>384 {visible+=1}
                let shot=XCTAttachment(data:try XCTUnwrap(NSBitmapImageRep(cgImage:image).representation(using:.png,properties:[:])),
                                       uniformTypeIdentifier:"public.png")
                shot.name="rig-"+entry.serial+".png"
                shot.lifetime = .keepAlways
                add(shot)
            }
        }
        print("Rig report",shapes,railCount,padCount,visible,most)
        XCTAssertEqual(shapes.count,10)
        XCTAssertEqual(visible,226)
    }
}
