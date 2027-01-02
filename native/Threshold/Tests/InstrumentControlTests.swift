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
        var drags=0, taps=0, recorders=0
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
                            // A tap on the handle steps to the next stop and wraps.
                            let rows=lab.zs?.count ?? 1
                            let next=key=="z" ? nx+n*((ny+1)%rows):(nx+1)%n+n*ny
                            XCTAssertEqual(try core.tap(cursor,key),next,label)
                            taps+=1
                        } else {
                            let value=try XCTUnwrap(Int(key.dropFirst()),label)
                            let expected=key.first=="z" ? nx+n*value:value+n*ny
                            XCTAssertEqual(try core.tap(cursor,key),expected,label)
                            taps+=1
                        }
                    }
                }
            }
        }
        print("Apparatus report",drags,"stops",taps,"taps",recorders,"recorders")
        XCTAssertGreaterThan(drags,2000)
        // Every lab offers at least one setting, as a handle or as separate pegs.
        XCTAssertGreaterThanOrEqual(taps,recorders)
        XCTAssertEqual(recorders,452)
    }
}

/// No window or renderer is needed to test input dispatch, mesh lifetime and
/// monotonic time. The same bundled models execute in the live instrument.
final class PlaybackEnergyTests:XCTestCase {
    private func bench(_ id:String) throws -> Workbench {
        let library=try LabCollection.bundled.get()
        let lab=try XCTUnwrap(library.entries.first{$0.id == id})
        return try Workbench(library:library,spec:lab,role:.challenge,draft:LabProgress(variant:0))
    }

    func testMeasuredPinAndOrbitReleaseKeepReplayRunning() throws {
        let work=try bench("ohms")
        var saves=0
        work.onSave={_ in saves+=1}
        // LiveBench ends both pin taps and orbit drags with finishMotion().
        work.touch(try XCTUnwrap(work.instrument.scene.parts.first(where:\.record)))
        work.finishMotion()
        XCTAssertEqual(work.log.rows,[0])
        XCTAssertEqual(saves,1)
        let reference=work.instrument
        work.touch(try XCTUnwrap(work.instrument.scene.parts.first(where:\.record)))
        work.finishMotion()
        XCTAssertTrue(work.playing)
        XCTAssertEqual(work.elapsed,0)
        XCTAssertTrue(work.timeAnchor === reference)
        XCTAssertTrue(work.instrument.quick)
        work.seek(0.36,continuePlaying:true)
        let moving=work.instrument
        work.finishMotion()
        XCTAssertTrue(work.instrument === moving)
        XCTAssertEqual(work.elapsed,0.36)
        XCTAssertTrue(work.playing)
        work.replay()
        XCTAssertFalse(work.playing)
        XCTAssertFalse(work.instrument.quick)
        XCTAssertEqual(work.elapsed,0.36)
        work.replay()
        XCTAssertTrue(work.playing)
        XCTAssertEqual(work.elapsed,0.36)
        XCTAssertEqual(saves,1)
        XCTAssertNil(work.problem)
    }

    func testRepeatedPlaybackFramesKeepTimeAndRestoreDetail() throws {
        let work=try bench("closed-circuit-emf")
        work.record()
        let initial=work.instrument
        let log=work.log
        work.replay()
        let first=work.instrument
        XCTAssertTrue(first.quick)
        // At this one dial position the instrument is static for the entire run.
        for i in 1..<50 {
            let time=Double(i)/50
            work.seek(time,continuePlaying:true)
            XCTAssertTrue(work.instrument === first)
            XCTAssertTrue(work.timeAnchor === initial)
            XCTAssertEqual(work.elapsed,time)
            XCTAssertTrue(work.playing)
        }
        work.seek(1.01,continuePlaying:true)
        XCTAssertEqual(work.elapsed,1)
        XCTAssertFalse(work.playing)
        XCTAssertFalse(work.instrument.quick)
        XCTAssertNil(work.timeAnchor)
        XCTAssertEqual(work.instrument.scene.display,initial.scene.display)
        XCTAssertEqual(work.log,log)
        work.replay()
        XCTAssertTrue(work.instrument.quick)
        XCTAssertFalse(work.instrument === first)
        XCTAssertNil(work.problem)
    }

    func testMovingFramesAndDialChangesAreNeverSuppressed() throws {
        let work=try bench("ohms")
        work.record()
        work.replay()
        let first=work.instrument
        work.seek(0.02,continuePlaying:true)
        let moved=work.instrument
        XCTAssertFalse(first === moved)
        work.seek(0.02,continuePlaying:true)
        XCTAssertTrue(work.instrument === moved)
        work.choose(1,quick:true)
        XCTAssertFalse(work.playing)
        XCTAssertTrue(work.instrument.quick)
        XCTAssertNil(work.currentReading)
        work.finishMotion()
        XCTAssertEqual(work.log.cursor,1)
        XCTAssertEqual(work.elapsed,1)
        XCTAssertFalse(work.instrument.quick)
        XCTAssertNil(work.currentReading)
        work.choose(0)
        work.replay()
        work.seek(0.02,continuePlaying:true)
        XCTAssertFalse(work.instrument === moved)
        XCTAssertNotNil(work.currentReading)
        work.reset()
        XCTAssertFalse(work.playing)
        XCTAssertNil(work.currentReading)
        XCTAssertNil(work.problem)
    }

    func testOcclusionFreezesBothShuttersAndParticleTime() {
        for emitter in DarkMeter.Channel.allCases {
            var motion=PlaybackClock()
            var flight=FlightPlayback()
            let start=PlaybackClock.Instant.now
            func date(_ ms:Int)->Date {motion.timestamp(at:start.advanced(by:.milliseconds(ms)))}
            func present(_ value:Bool,_ ms:Int){motion.run(value,at:start.advanced(by:.milliseconds(ms)))}
            XCTAssertFalse(motion.hasStarted)
            var lab=DarkMeter(emitter:emitter)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            present(true,0)
            flight.update(.init(lab,playing:true),at:date(0))
            lab.diagnose(emitter)
            let pulse=FlightPlayback.State(lab,playing:true)
            flight.update(pulse,at:date(0))
            present(false,320)
            present(false,410)
            XCTAssertEqual(flight.aperture(pulse,at:date(60000)),0.5,accuracy:1e-10)
            XCTAssertEqual(flight.position(pulse,at:date(60000)),0,accuracy:1e-10)
            present(true,60000)
            present(true,60150)
            XCTAssertEqual(flight.aperture(pulse,at:date(60320)),1,accuracy:1e-10)
            XCTAssertEqual(flight.position(pulse,at:date(60970)),0.25,accuracy:1e-10)
            present(false,60970)
            present(true,160970)
            XCTAssertEqual(flight.position(pulse,at:date(160970)),0.25,accuracy:1e-10)
            XCTAssertEqual(flight.position(pulse,at:date(161620)),0.5,accuracy:1e-10)
            let paused=FlightPlayback.State(lab,playing:false)
            flight.update(paused,at:date(161620))
            present(false,161700)
            present(true,261700)
            XCTAssertEqual(flight.position(paused,at:date(280000)),0.5,accuracy:1e-10)
        }
    }
}
