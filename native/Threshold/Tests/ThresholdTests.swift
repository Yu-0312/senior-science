import XCTest
import SwiftUI
import AVFoundation
import PDFKit
@testable import Threshold

final class ThresholdTests: XCTestCase {
    /// Render just the detector. Its physical mounting may cross the tube
    /// in projection, but a measured electron must stay visible at the gate.
    @MainActor
    func testGateApertureLeavesTheContactVisible() throws {
        let energy=DarkMeter.beam(.sodium,.blue).maximumEnergy
        let middle=Flight(energy:energy,barrier:0.80).reach
        let end=Flight(energy:energy,barrier:0.40).reach
        let cameras: [BenchCamera] = [.section, .detail, .init(),
            .init(yaw:-4.3,elevation:6), .init(yaw:4.3,elevation:6),
            .init(yaw:-42,elevation:-15), .init(yaw:42,elevation:-15),
            .init(yaw:-42,elevation:24), .init(yaw:42,elevation:24)]
        for size in [CGSize(width:310,height:94),CGSize(width:748,height:190)] {
            for camera in cameras {
                let view=BenchProjection(size,camera)
                for position in [0.01,0.35,middle,end,1.0] {
                    try autoreleasepool {
                        let center=view.screen(InstrumentPoint(FlightProbe.coordinate(position)))
                        let image=ImageRenderer(content:Canvas { canvas,s in
                            SensorGate.draw(&canvas,view:view,size:s,position:position,tint:.sea)
                        }.frame(width:size.width,height:size.height))
                        image.scale=2
                        let cg=try XCTUnwrap(image.cgImage)
                        let w=cg.width,h=cg.height
                        let alpha=try XCTUnwrap(CGContext(data:nil,width:w,height:h,bitsPerComponent:8,
                            bytesPerRow:w*4,space:CGColorSpaceCreateDeviceRGB(),
                            bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue | CGBitmapInfo.byteOrder32Big.rawValue))
                        alpha.draw(cg,in:CGRect(x:0,y:0,width:w,height:h))
                        let pixels=try XCTUnwrap(alpha.data).assumingMemoryBound(to:UInt8.self)
                        let x=Int(2*center.x),y=Int(2*center.y)
                        let label="\(size), \(camera), \(position)"
                        let r=max(2,Int(2*view.scale*3.5))
                        guard x>=r,x+r<w,y>=r,y+r<h,h>22 else {
                            return XCTFail("Gate projects outside of \(label)")
                        }
                        // The drag handle must be opaque. A completely empty
                        // render cannot pass the transmission check below.
                        XCTAssertGreaterThan(pixels[4*(22*w+x)+3],220,label)
                        var peak: UInt8=0
                        for i in -r...r {
                            for j in -r...r where i*i+j*j<=r*r {
                                peak=max(peak,pixels[4*((y+j)*w+x+i)+3])
                            }
                        }
                        XCTAssertLessThan(peak,64,label)
                    }
                }
            }
        }
    }
    func testMeterFaceStaysInsideTheBenchAtAllCameraExtremes() {
        let sizes=[CGSize(width:310,height:96),CGSize(width:640,height:106),CGSize(width:758,height:190)]
        for size in sizes {
            for yaw in -42...42 {
                for elevation in -15...24 {
                    let view=BenchProjection(size,BenchCamera(yaw:Double(yaw),elevation:Double(elevation)))
                    let p=view.meterCenter
                    let margin=min(p.x,size.width-p.x,p.y,size.height-p.y)/view.scale
                    XCTAssertGreaterThanOrEqual(margin,BenchProjection.meterRadius+8)
                }
            }
        }
    }
    func testNextActionFollowsSelectedVoltage() throws {
        for source in DarkMeter.Channel.allCases {
            var lab=DarkMeter(emitter:source)
            lab.setLamp(.bright)
            XCTAssertTrue(lab.pulse())
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            XCTAssertNil(lab.measurement)
            lab.setLamp(.blue)
            XCTAssertTrue(lab.pulse())
            lab.diagnose(source == .a ? .b : .a)
            XCTAssertTrue(lab.corrected)
            XCTAssertTrue(lab.replayTip.contains("lightning"))
            XCTAssertTrue(lab.replay(lab.controlPair[0]))
            XCTAssertTrue(lab.replayTip.contains("Replay 0.00 V"))
            lab.diagnose(source)
            let initial=try XCTUnwrap(lab.measurement)
            XCTAssertEqual(initial.ticks,40)
            XCTAssertFalse(initial.record)
            XCTAssertTrue(lab.inviteSensor)
            let shots=lab.shots
            lab.setVoltage(initial.ticks)
            XCTAssertTrue(try XCTUnwrap(lab.measurement).record)
            XCTAssertNil(lab.tube(source).flight?.collectorWindow)
            lab.inspect(at:50)
            XCTAssertNotNil(lab.tube(source).flight?.collectorWindow)
            XCTAssertEqual(lab.shots,shots)
            XCTAssertTrue(lab.pulse())
            lab.inspect(at:nil)
            XCTAssertEqual(lab.high,40)
            for t in 0...80 {
                lab.setVoltage(t)
                let plan=try XCTUnwrap(lab.measurement)
                let inside=(1...39).contains(t)
                XCTAssertEqual(plan.record,inside)
                XCTAssertEqual(plan.ticks,inside ? t : 39)
                XCTAssertTrue(plan.cue.contains(plan.voltage))
                if inside { XCTAssertTrue(plan.reason.contains(lab.dial.voltage)) }
                if t==20 { XCTAssertFalse(plan.oneBelow) }
                if t==60 { XCTAssertTrue(plan.reason.contains("outside")) }
            }
            lab.setVoltage(20)
            XCTAssertTrue(lab.pulse())
            XCTAssertEqual(lab.low,20)
            XCTAssertEqual(lab.measurement?.ticks,39)
            lab.setVoltage(39)
            XCTAssertTrue(lab.pulse())
            XCTAssertEqual(lab.stage,.complete)
            XCTAssertNil(lab.measurement)
        }
    }

    func testMeshGaugeUsesRealClosestApproach() throws {
        let initial=DarkMeter.beam(.sodium,.blue).maximumEnergy
        for t in 0...80 {
            let flight=Flight(energy:initial,barrier:Double(t)/100)
            if !(38...41).contains(t) {
                XCTAssertNil(flight.collectorWindow)
                continue
            }
            let detail=try XCTUnwrap(flight.collectorWindow)
            XCTAssertEqual(detail.arrived,t<=39)
            XCTAssertEqual(flight.closestTime,t<=39 ? 100 : 50)
            XCTAssertEqual(detail.reach,flight.position(Double(flight.closestTime)/100),accuracy:1e-12)
            XCTAssertEqual(detail.scaled(0.96),0,accuracy:1e-12)
            XCTAssertEqual(detail.scaled(1),1)
            for frame in 0...100 {
                XCTAssertLessThanOrEqual(flight.position(Double(frame)/100),detail.reach+1e-12)
            }
            if t==40 {
                XCTAssertTrue(detail.description.contains("98.83%"))
                XCTAssertTrue(detail.description.contains("1.17%"))
                XCTAssertGreaterThan(100*(1-detail.scaled(detail.reach)),28)
                XCTAssertEqual(flight.kineticEnergy(0.5),0)
            }
        }
    }

    func testForecastRulerAndVoltageAreIndependent() throws {
        for nm in Beacon.wavelengths {
            for a in Beacon.singleSlots {
                for b in Beacon.singleSlots where a<b {
                    for order in [[39,40],[40,39]] {
                        var r=Beacon(wavelength:nm,slots:[a,b])
                        r.draft(12)
                        XCTAssertNil(r.draftShift)
                        XCTAssertNil(r.blueFinding)
                        for t in order { r.move(t);XCTAssertTrue(r.scan()) }
                        XCTAssertTrue(r.forecasting)
                        let finding=try XCTUnwrap(r.blueFinding)
                        XCTAssertTrue(finding.contains("At 0.40 V only pulses \(a+1) & \(b+1)"))
                        let readings=r.scans
                        for t in -1...41 {
                            r.draft(t)
                            XCTAssertEqual(r.draftLower,39+min(40,max(0,t)))
                            XCTAssertEqual(r.ticks,order.last)
                            XCTAssertNil(r.estimate)
                            XCTAssertEqual(r.scans,readings)
                        }
                        r.draft(33)
                        r.move(80)
                        XCTAssertFalse(r.forecasting)
                        r.draft(1)
                        XCTAssertEqual(r.draftShift,33)
                        r.showForecast(true)
                        XCTAssertEqual(r.draftLower,72)
                        XCTAssertFalse(r.scan())
                        XCTAssertEqual(r.scans,readings)
                        r.showForecast(false)
                        XCTAssertTrue(r.scan())
                        XCTAssertEqual(r.current?.signal,.dark)
                        XCTAssertEqual(r.blueFinding,finding)
                        r.showForecast(true)
                        r.draft(nil)
                        XCTAssertNil(r.draftLower)
                        r.draft(33)
                        XCTAssertTrue(r.predictViolet(try XCTUnwrap(r.draftLower)))
                        XCTAssertEqual(r.ticks,72)
                        XCTAssertNil(r.current)
                        XCTAssertFalse(r.canForecast)
                        XCTAssertNil(r.draftShift)
                        XCTAssertEqual(r.scans.count,3)
                        XCTAssertTrue(r.scan())
                        if nm==430 { XCTAssertEqual(r.current?.signal,.dark) }
                    }
                }
            }
        }
    }

    private func measuredColors(_ nm: Int) throws -> Beacon {
        var r=Beacon(wavelength:nm)
        XCTAssertNil(CutoffFit(r))
        let v=Int((Beam(wavelength:Double(nm)).maximumEnergy*100).rounded(.down))
        for k in [39,40,v,v+1] {
            r.move(k)
            XCTAssertTrue(r.scan())
            XCTAssertNil(CutoffFit(r))
        }
        let span=try XCTUnwrap(r.span)
        r.move((span.lowerBound+span.upperBound)/2)
        XCTAssertTrue(r.test())
        XCTAssertEqual(r.step,.finished)
        return r
    }

    func testThirdColorRejectsBothPlausibleLines() throws {
        for nm in Beacon.wavelengths {
            let receiver=try measuredColors(nm)
            let initial=try XCTUnwrap(CutoffFit(receiver))
            XCTAssertTrue(initial.notes.isEmpty)
            for line in initial.lines {
                for bracket in [initial.blue,initial.violet] {
                    let v=line.voltage(at:bracket.f)
                    XCTAssertGreaterThan(v,Double(bracket.hit)/100)
                    XCTAssertLessThanOrEqual(v,Double(bracket.miss)/100)
                }
                XCTAssertTrue(line.predictsHit(17) == line.predictsHit(18))
            }
            for order in [[17,18],[18,17]] {
                var f=initial
                XCTAssertFalse(f.test(11))
                XCTAssertFalse(f.test(25))
                let t=order[0]
                XCTAssertTrue(f.test(t))
                XCTAssertEqual(f.at(t)?.hit,t == 17)
                XCTAssertFalse(f.test(t))
                XCTAssertEqual(f.remaining.count,1)
                XCTAssertNil(f.green)
                XCTAssertTrue(f.test(order[1]))
                XCTAssertEqual(f.green?.hit,17)
                XCTAssertEqual(f.green?.miss,18)
                XCTAssertTrue(f.remaining.isEmpty)
                XCTAssertEqual(f.examples.count,2)
                for l in f.examples {
                    for window in [f.blue,f.violet,try XCTUnwrap(f.green)] {
                        let v=l.voltage(at:window.f)
                        XCTAssertGreaterThan(v,Double(window.hit)/100)
                        XCTAssertLessThanOrEqual(v,Double(window.miss)/100)
                    }
                }
                XCTAssertFalse(f.test(13))
                XCTAssertEqual(f.log.count,2)
                XCTAssertEqual(f.notes.filter { $0.contains("ruled out") }.count,2)
            }
        }
    }

    func testThirdColorBoundsForEverySubsetOfDialReadings() throws {
        let h=Beam.hc*1000/299_792.458
        for nm in Beacon.wavelengths {
            let source=try XCTUnwrap(CutoffFit(measuredColors(nm)))
            let start=source.bounds(includingGreen:false)
            for mask in 0..<(1<<CutoffFit.ticks.count) {
                var fit=source
                for (i,v) in CutoffFit.ticks.enumerated() where mask & (1<<i) != 0 {
                    if fit.green != nil { break }
                    XCTAssertTrue(fit.test(v))
                    XCTAssertEqual(fit.at(v)?.hit,v <= 17)
                }
                let s=fit.bounds(includingGreen:true)
                XCTAssertLessThan(s.low,h)
                XCTAssertGreaterThan(s.high,h)
                XCTAssertGreaterThanOrEqual(s.low,start.low)
                XCTAssertLessThanOrEqual(s.high,start.high)
                if fit.green != nil {
                    XCTAssertLessThan(s.high-s.low,start.high-start.low)
                    XCTAssertTrue(fit.remaining.isEmpty)
                }
            }
        }
    }

    @MainActor func testGreenScreens() throws {
        for nm in Beacon.wavelengths {
            var f=try XCTUnwrap(CutoffFit(measuredColors(nm)))
            for (i,v) in [0,12,17,18].enumerated() {
                if i>0 { XCTAssertTrue(f.test(v)) }
                let view=GreenTest(fit:.constant(f),announce:{_ in},close:{})
                try capture(view,size:CGSize(width:820,height:525),name:"Green-\(nm)-\(i)")
            }
        }
    }

    func testNoEmissionBelowThreshold() {
        for flux in 1...5 {
            let red = Beam(wavelength: 650, flux: Double(flux))
            XCTAssertEqual(red.energy, 1.90745, accuracy: 0.0001)
            XCTAssertFalse(red.emits)
            XCTAssertEqual(red.yield, 0)
        }
    }

    func testPhotonRateAndMaximumEnergyAreIndependent() {
        let dim = Beam(wavelength: 460)
        let bright = Beam(wavelength: 460, flux: 5)
        XCTAssertEqual(dim.maximumEnergy, 0.3953, accuracy: 0.0001)
        XCTAssertEqual(dim.maximumEnergy, bright.maximumEnergy)
        XCTAssertEqual(bright.yield, 5 * dim.yield)
        XCTAssertFalse(Beam(wavelength: 460, flux: 0).emits)
    }

    func testMaterialBoundary() {
        XCTAssertEqual(Metal.sodium.cutoff, 539.06, accuracy: 0.02)
        XCTAssertEqual(Metal.zinc.cutoff, 288.34, accuracy: 0.02)
        for metal in Metal.allCases {
            for nm in stride(from: 240, through: 700, by: 5) {
                let beam = Beam(wavelength: Double(nm), metal: metal)
                XCTAssertEqual(beam.emits, Double(nm) <= metal.cutoff)
                if beam.emits {
                    XCTAssertEqual(beam.maximumEnergy + metal.workFunction, beam.energy, accuracy: 1e-10)
                }
            }
        }
    }

    func testPredictionThroughReplay() {
        for guess in [true, false] {
            var lab = Experiment()
            lab.record()
            XCTAssertTrue(lab.captures.isEmpty)
            lab.prediction = guess
            for trial in Trial.allCases.dropLast() {
                XCTAssertEqual(lab.trial, trial)
                XCTAssertFalse(lab.canRecord)
                switch trial {
                case .brightness, .flux: lab.beam.flux = 5
                case .color: lab.beam.wavelength = 460
                case .material: lab.beam.wavelength = 260
                default: break
                }
                XCTAssertTrue(lab.canRecord)
                lab.record()
            }
            XCTAssertEqual(lab.trial, .conclusion)
            XCTAssertEqual(lab.captures.map(\.yield), [0,5,5,5])
            lab.record()
            XCTAssertEqual(lab.captures.count, 4)
            lab.choose(.zinc)
            XCTAssertFalse(lab.beam.emits)
            lab.choose(.sodium)
            XCTAssertTrue(lab.beam.emits)
            XCTAssertEqual(lab.beam.maximumEnergy, 0.7996, accuracy: 0.0001)
            lab.revisit(0)
            XCTAssertEqual(lab.beam.wavelength, 650)
            lab.revisit(3)
            XCTAssertEqual(lab.beam.metal, .zinc)
            lab.back()
            XCTAssertEqual(lab.trial, .material)
            XCTAssertEqual(lab.captures.count, 3)
        }
    }

    func testOnePhotonBalanceAtEveryWavelength() {
        for metal in Metal.allCases {
            for nm in stride(from:240,through:700,by:5) {
                let base=Beam(wavelength:Double(nm),metal:metal)
                for rate in 1...5 {
                    var beam=base
                    beam.flux=Double(rate)
                    let graph=PhotonBudget(beam:beam)
                    XCTAssertEqual(graph.absorbed+graph.shortfall,metal.workFunction,accuracy:1e-10)
                    XCTAssertEqual(graph.absorbed+graph.surplus,base.energy,accuracy:1e-10)
                    XCTAssertEqual(graph.shortfall>0,!beam.emits)
                    XCTAssertEqual(beam.yield,base.emits ? Double(rate):0)
                    for detail in [true,false] {
                        let limits=graph.range(detail:detail)
                        XCTAssertTrue(limits.contains(base.energy))
                        XCTAssertTrue(limits.contains(metal.workFunction))
                    }
                }
            }
        }
    }

    @MainActor
    func testPhotonBudgetSheets() throws {
        for (i,beam) in [
            Beam(), Beam(flux:5), Beam(wavelength:540,flux:4),
            Beam(wavelength:535,flux:5), Beam(wavelength:460,flux:5),
            Beam(wavelength:260,flux:5,metal:.zinc)
        ].enumerated() {
            try capture(BudgetSheet(beam:beam),size:CGSize(width:688,height:508),name:"Budget-\(i)")
        }
    }

    @MainActor
    func testWindows() throws {
        var lab = Experiment()
        for i in 0...7 {
            switch i {
            case 1: lab.prediction = false; lab.beam.flux = 5
            case 2: lab.record(); lab.beam.wavelength = 460
            case 3: lab.record(); lab.beam.flux = 5
            case 4: lab.record(); lab.beam.wavelength = 260
            case 5: lab.record()
            case 6: lab.choose(.zinc)
            case 7: lab.choose(.sodium)
            default: break
            }
            let size = i == 3 ? CGSize(width: 900, height: 610) : CGSize(width: 1130, height: 730)
            let view = LabView(experiment: lab, mode: .guided)
                .frame(width: size.width, height: size.height)
                .preferredColorScheme(.dark)
            try capture(view, size: size, name: "Lab-\(i)")
        }
    }

    @MainActor
    private func capture<V: View>(_ view: V, size: CGSize, name: String) throws {
        let host = NSHostingView(rootView: view)
        let window = NSWindow(contentRect: CGRect(origin: .zero, size: size), styleMask: .borderless, backing: .buffered, defer: false)
        window.isReleasedWhenClosed = false
        window.contentView = host
        host.layoutSubtreeIfNeeded()
        window.displayIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(0.15))
        XCTAssertEqual(host.bounds.size, size)
        let bitmap = try XCTUnwrap(host.bitmapImageRepForCachingDisplay(in: host.bounds))
        host.cacheDisplay(in: host.bounds, to: bitmap)
        let png = try XCTUnwrap(bitmap.representation(using: .png, properties: [:]))
        XCTAssertGreaterThan(png.count, 5000)
        let attachment = XCTAttachment(data: png, uniformTypeIdentifier: "public.png")
        attachment.name = name + ".png"
        attachment.lifetime = .keepAlways
        add(attachment)
        window.close()
    }

    func testEveryWavelengthAndEverySample() throws {
        for sample in Metal.allCases {
            for nm in stride(from: 240, through: 700, by: 5) {
                var trial = Mystery(sample: sample)
                trial.tune(nm)
                XCTAssertNil(trial.current)
                XCTAssertNil(trial.revealed)
                XCTAssertFalse(trial.report.contains(sample.rawValue))
                trial.identify(sample)
                XCTAssertNil(trial.guess)
                XCTAssertTrue(trial.measure())
                let reading = try XCTUnwrap(trial.current)
                XCTAssertEqual(reading.emitted, Double(nm) <= sample.cutoff)
                XCTAssertFalse(trial.measure(), "Repeating the same reading must not count")
                XCTAssertEqual(trial.readings.count, 1)
                XCTAssertNil(trial.span)
                XCTAssertNil(trial.energyBounds)
            }
        }
    }

    func testBlindSearchAlwaysConverges() throws {
        for sample in Metal.allCases {
            for seed in stride(from: 240, through: 700, by: 5) {
                var test = Mystery(sample: sample)
                test.tune(seed)
                var lastWidth = 461
                for _ in 0..<10 {
                    XCTAssertTrue(test.measure())
                    if let width = test.span {
                        XCTAssertLessThan(width, lastWidth)
                        lastWidth = width
                    }
                    if test.canIdentify { break }
                    test.suggest()
                    XCTAssertNil(test.current, "A suggestion must be a new test")
                }
                let lower = try XCTUnwrap(test.longestYes)
                let upper = try XCTUnwrap(test.shortestNo)
                XCTAssertLessThanOrEqual(Double(lower), sample.cutoff)
                XCTAssertLessThan(sample.cutoff, Double(upper))
                XCTAssertLessThanOrEqual(upper - lower, Mystery.precision)
                XCTAssertNotNil(test.energyBounds)
                XCTAssertNil(test.nextSetting)
                XCTAssertFalse(test.measure())
                let matching = Metal.allCases.filter { Double(lower) <= $0.cutoff && $0.cutoff < Double(upper) }
                XCTAssertEqual(matching, [sample])
                for wrong in Metal.allCases where wrong != sample {
                    test.identify(wrong)
                    XCTAssertNil(test.revealed)
                    XCTAssertTrue(test.advice.contains("opposite"))
                }
                test.identify(sample)
                XCTAssertEqual(test.revealed, sample)
                XCTAssertTrue(test.report.contains(sample.rawValue))
                let saved = test.readings
                test.tune(seed)
                XCTAssertEqual(test.current, saved.first)
                XCTAssertEqual(test.readings, saved)
                test.another()
                XCTAssertFalse(test.isSolved)
                XCTAssertTrue(test.readings.isEmpty)
                XCTAssertNil(test.guess)
                XCTAssertFalse(test.hintUsed)
            }
        }
    }

    func testOnlyTightestOppositeOutcomesCount() {
        var test = Mystery(sample: .magnesium)
        test.tune(-100)
        XCTAssertEqual(test.setting, 240)
        test.tune(350); test.measure()
        test.tune(670); test.measure()
        test.tune(320); test.measure()
        test.tune(300); test.measure()
        XCTAssertEqual(test.longestYes, 320)
        XCTAssertEqual(test.shortestNo, 350)
        XCTAssertEqual(test.span, 30)
        XCTAssertFalse(test.canIdentify)
        test.tune(334)
        XCTAssertEqual(test.setting, 335)
        test.measure()
        XCTAssertEqual(test.bracket, "335 ≤ λ₀ < 350 nm")
        XCTAssertEqual(test.energyBounds, "3.54 < φ ≤ 3.71 eV")
        XCTAssertTrue(test.canIdentify)
        test.tune(800)
        XCTAssertEqual(test.setting, 700)
    }

    func testMysteryPredictionsPreserveTheBlindTrial() throws {
        for nm in stride(from: 240, through: 700, by: Mystery.step) {
            for choice in Mystery.Prediction.allCases {
                let empty = Mystery(sample: .magnesium).report
                for sample in Metal.allCases {
                    var lab = Mystery(sample: sample)
                    lab.tune(nm)
                    lab.predict(choice)
                    XCTAssertEqual(lab.report, empty)
                    XCTAssertTrue(lab.readings.isEmpty)
                    XCTAssertNil(lab.revealed)
                    lab.tune(nm+1)
                    XCTAssertEqual(lab.prediction, choice)
                    lab.predict(choice)
                    XCTAssertNil(lab.prediction)
                    lab.predict(choice)
                    lab.tune(nm == 700 ? 695 : nm+5)
                    XCTAssertNil(lab.prediction)
                    lab.tune(nm)
                    lab.predict(choice)
                    XCTAssertTrue(lab.measure())
                    XCTAssertNil(lab.prediction)
                    let shot = try XCTUnwrap(lab.current)
                    XCTAssertEqual(shot.prediction, choice)
                    XCTAssertEqual(shot.emitted, Double(nm) <= sample.cutoff)
                    XCTAssertEqual(shot.matches, (choice == .escape) == shot.emitted)
                    XCTAssertTrue(lab.report.contains(try XCTUnwrap(shot.review)))
                    lab.predict(choice)
                    XCTAssertNil(lab.prediction)
                    XCTAssertFalse(lab.measure())
                    XCTAssertEqual(lab.snapshots.first?.reading,shot)
                    lab.another()
                    XCTAssertTrue(lab.readings.isEmpty)
                    XCTAssertNil(lab.prediction)
                }
            }
        }
    }

    @MainActor
    func testPredictionAndEvidenceWindows() throws {
        var trial = Mystery(sample: .magnesium)
        let size = CGSize(width: 900, height: 610)
        for i in 0...4 {
            switch i {
            case 1: trial.predict(.escape)
            case 2: trial.measure()
            case 3: trial.tune(295); trial.predict(.escape)
            case 4: trial.measure()
            default: break
            }
            let view = LabView(mystery: trial, mode: .mystery)
                .frame(width: size.width, height: size.height)
                .preferredColorScheme(.dark)
            try capture(view, size: size, name: "Predict-\(i)")
        }
        let page = Notebook(lab: trial, copied: false, copy: {}, close: { _ in })
            .preferredColorScheme(.dark)
        try capture(page, size: CGSize(width: 606, height: 490), name: "Predict-Notes")
    }

    @MainActor
    func testMysteryWindows() throws {
        var trial = Mystery(sample: .magnesium)
        for i in 0...6 {
            switch i {
            case 1: trial.measure()
            case 2: trial.tune(310); trial.measure()
            case 3: trial.tune(340); trial.measure()
            case 4: trial.tune(330); trial.measure()
            case 5: trial.identify(.zinc)
            case 6: trial.identify(.magnesium)
            default: break
            }
            let size = i == 2 || i == 5 ? CGSize(width: 900, height: 610) : CGSize(width: 1130, height: 730)
            let view = LabView(mystery: trial, mode: .mystery)
                .frame(width: size.width, height: size.height)
                .preferredColorScheme(.dark)
            try capture(view, size: size, name: "Mystery-\(i)")
        }
    }

    func testEveryEnergyMapRangeAndDrag() throws {
        XCTAssertNil(EnergyPlan(lower: 250, upper: nil, setting: 250))
        XCTAssertNil(EnergyPlan(lower: nil, upper: 700, setting: 250))
        XCTAssertNil(EnergyPlan(lower: 260, upper: 260, setting: 250))
        XCTAssertNil(EnergyPlan(lower: 243, upper: 300, setting: 260))
        for a in stride(from: 240, to: 700, by: 5) {
            for b in stride(from: a + 5, through: 700, by: 5) {
                var plan = try XCTUnwrap(EnergyPlan(lower: a, upper: b, setting: a))
                let mid = plan.best(inEnergy: false), energyMid = plan.best(inEnergy: true)
                let range = stride(from: a, through: b, by: 5)
                func worst(_ nm: Int) -> Double {
                    let value = Beam.hc / Double(nm)
                    return max(Beam.hc / Double(a) - value, value - Beam.hc / Double(b))
                }
                let smallest = worst(energyMid)
                var previous = -1.0
                for nm in range {
                    plan.drag(Double(nm - a) / Double(b - a))
                    XCTAssertEqual(plan.nm, nm)
                    XCTAssertEqual(plan.canUse, b - a > 15 && a < nm && nm < b)
                    XCTAssertGreaterThan(plan.energyPosition, previous)
                    XCTAssertEqual(plan.energyPosition, plan.coordinate(at: plan.lambdaPosition), accuracy: 1e-12)
                    XCTAssertGreaterThanOrEqual(plan.energyPosition + 1e-12, plan.lambdaPosition)
                    XCTAssertLessThanOrEqual(smallest, worst(nm) + 1e-12)
                    XCTAssertLessThanOrEqual(max(mid - a, b - mid), max(nm - a, b - nm))
                    previous = plan.energyPosition
                }
                XCTAssertEqual(plan.energyPosition, 1)
                plan.move(a - 10)
                XCTAssertEqual(plan.nm, a)
                plan.drag(2)
                XCTAssertEqual(plan.nm, b)
            }
        }
        var sample = Mystery(sample: .zinc)
        sample.tune(240); sample.measure()
        sample.tune(700); sample.measure()
        let before = sample.report
        var plan = try XCTUnwrap(EnergyPlan(lower: sample.longestYes, upper: sample.shortestNo, setting: sample.setting))
        XCTAssertEqual(plan.best(inEnergy: false), 470)
        XCTAssertNotEqual(plan.best(inEnergy: true), 470)
        plan.move(plan.best(inEnergy: true))
        sample.tune(plan.nm)
        XCTAssertNil(sample.current)
        XCTAssertEqual(sample.report, before)
    }

    @MainActor
    func testEnergyMaps() throws {
        for (i, t) in [(240, 700, 355), (240, 700, 470), (300, 400, 300), (335, 340, 340),
                       (240, 700, 700), (280, 290, 285), (325, 345, 330)].enumerated() {
            let plan = try XCTUnwrap(EnergyPlan(lower: t.0, upper: t.1, setting: t.2))
            let view = EnergyMap(plan: plan) { _ in }.preferredColorScheme(.dark)
            try capture(view, size: CGSize(width: 806, height: 528), name: "Map-\(i)")
        }
    }

    func testReadableEnergyAtThreshold() {
        let red = Beam(wavelength: 540)
        XCTAssertEqual(red.photonLabel, "2.296 eV")
        XCTAssertFalse(red.emits)
        for metal in Metal.allCases {
            for nm in stride(from: 240, through: 700, by: 5) {
                let beam = Beam(wavelength: Double(nm), metal: metal)
                let displayed = (beam.energy * 1000).rounded() / 1000
                XCTAssertEqual(displayed >= metal.workFunction, beam.emits)
                XCTAssertEqual(beam.photonLabel, Beam(wavelength: Double(nm)).photonLabel)
            }
        }
    }

    func testNotebookReconstructsEachStep() {
        var lab = Mystery(sample: .magnesium)
        for nm in [470, 310, 295, 340, 330] {
            lab.tune(nm)
            XCTAssertTrue(lab.measure())
        }
        XCTAssertEqual(lab.snapshots.map(\.lower), [nil,310,310,310,330])
        XCTAssertEqual(lab.snapshots.map(\.upper), [470,470,470,340,340])
        XCTAssertEqual(lab.snapshots.map(\.moved), [true,true,false,true,true])
        let original = lab.report
        XCTAssertFalse(original.contains("Magnesium"))
        XCTAssertTrue(original.contains("No change to the range"))
        lab.tune(470)
        XCTAssertEqual(lab.report, original)
        lab.identify(.magnesium)
        XCTAssertNotEqual(lab.report, original)
        XCTAssertTrue(lab.report.contains("Magnesium"))
    }

    @MainActor
    func testMeasurementSheet() throws {
        var lab = Mystery(sample: .magnesium)
        for nm in [470, 310, 295, 340, 330] {
            lab.tune(nm)
            lab.measure()
        }
        let size = CGSize(width: 606, height: 490)
        let sheet = Notebook(lab: lab, copied: false, copy: {}, close: { _ in })
            .frame(width: size.width, height: size.height)
            .preferredColorScheme(.dark)
        try capture(sheet, size: size, name: "Notebook")
    }

    @MainActor
    func testLaunchAndReferenceWindows() throws {
        let size = CGSize(width: 900, height: 610)
        let launch = LabView().preferredColorScheme(.dark)
            .frame(width: size.width, height: size.height)
        try capture(launch, size: size, name: "Launch")
        var lab = Experiment()
        lab.prediction = true
        lab.beam.flux = 5
        lab.record()
        lab.beam.wavelength = 540
        let edge = LabView(experiment: lab, mode: .guided)
            .frame(width: size.width, height: size.height).preferredColorScheme(.dark)
        try capture(edge, size: size, name: "Boundary")
        let reference = LabView(experiment: lab, mode: .guided, comparing: true)
            .frame(width: size.width, height: size.height).preferredColorScheme(.dark)
        try capture(reference, size: size, name: "Compare")
    }

    func testAllTwelvePairsAndBlindForecast() throws {
        XCTAssertEqual(Twins.pairs.count,12)
        for pair in Twins.pairs {
            var lab = Twins(sample:pair)
            XCTAssertNil(lab.revealed)
            for nm in stride(from:240,through:700,by:5) {
                lab.tune(nm)
                let count=Twins.metals.filter { Double(nm) <= $0.cutoff }.count
                let other=4-count
                XCTAssertEqual(lab.forecast,[other*(other-1),count*other,count*other,count*(count-1)])
                XCTAssertNil(lab.current)
            }
            lab.tune(700); XCTAssertTrue(lab.fire())
            XCTAssertEqual(lab.possible.count,12)
            XCTAssertFalse(lab.fire())
            lab.a=pair.a;lab.b=pair.b;lab.identify();XCTAssertFalse(lab.solved)
            for nm in [310,275,430] where !lab.unique {
                lab.tune(nm)
                let before=lab.forecast
                XCTAssertTrue(lab.fire())
                let shot=try XCTUnwrap(lab.current)
                XCTAssertEqual(before[shot.outcome],lab.possible.count)
                XCTAssertTrue(lab.possible.contains(pair))
            }
            XCTAssertTrue(lab.unique)
            XCTAssertFalse(lab.fire())
            lab.a=pair.b;lab.b=pair.a;lab.identify()
            XCTAssertNotNil(lab.wrong)
            XCTAssertNil(lab.revealed)
            lab.a=pair.a;lab.b=pair.b;lab.identify()
            XCTAssertEqual(lab.revealed,pair)
            let text=lab.report
            lab.tune(700);XCTAssertEqual(lab.report,text)
            lab.next();XCTAssertEqual(lab.shots.count,0)
            XCTAssertNil(lab.a);XCTAssertNil(lab.b)
        }
    }

    @MainActor
    func testTwinWindows() throws {
        var pair=Twins(sample:.init(a:.magnesium,b:.zinc))
        for i in 0...4 {
            switch i {
            case 1: pair.fire()
            case 2: pair.tune(275);pair.fire();pair.tune(430);pair.fire()
            case 3: pair.a = .zinc;pair.b = .magnesium;pair.identify()
            case 4: pair.a = .magnesium;pair.b = .zinc;pair.identify()
            default: break
            }
            let size = i == 0 || i == 3 ? CGSize(width:900,height:610) : CGSize(width:1130,height:730)
            let view=LabView(mode:.twins,twins:pair).frame(width:size.width,height:size.height).preferredColorScheme(.dark)
            try capture(view,size:size,name:"Twins-\(i)")
        }
    }

    func testFlashMapUsesPublicEvidenceOnly() {
        for pair in Twins.pairs {
            var lab=Twins(sample:pair)
            let recipe=[690,310,280,435]
            for nm in recipe where !lab.unique {
                let shots=lab.shots
                var plan=FlashMap(history:shots,nm:lab.nm,rebuilding:false)
                for n in stride(from:240,through:700,by:5) {
                    lab.tune(n)
                    plan.tune(n)
                    XCTAssertEqual(plan.remaining,lab.possible)
                    XCTAssertEqual(plan.counts,lab.forecast)
                    XCTAssertEqual(plan.tested,lab.current != nil)
                    XCTAssertEqual(plan.useful,lab.useful)
                }
                plan.useAll(false)
                plan.toggle(690)
                XCTAssertEqual(plan.kept.count,shots.count)
                XCTAssertEqual(lab.shots,shots)
                lab.tune(nm)
                XCTAssertTrue(lab.fire())
            }
            XCTAssertTrue(lab.unique)
            var review=FlashMap(history:lab.shots,nm:lab.nm,rebuilding:true)
            XCTAssertFalse(review.irreducible)
            XCTAssertEqual(review.remaining,[pair])
            review.useAll(false)
            XCTAssertEqual(review.remaining,Twins.pairs)
            review.toggle(530)
            XCTAssertTrue(review.kept.isEmpty)
            for s in lab.proof { review.toggle(s.nm) }
            XCTAssertTrue(review.irreducible)
            for rival in Twins.pairs where pair != rival {
                review.focus=rival
                guard let shot=review.mismatch(rival) else { XCTFail("Missing counterexample");continue }
                XCTAssertNotEqual(rival.response(shot.nm),shot.outcome)
                XCTAssertTrue(review.explanation.contains("\(shot.nm) nm"))
            }
            review.tune(700)
            XCTAssertEqual(review.nm,lab.nm)
            XCTAssertFalse(lab.solved)
        }
    }

    @MainActor
    func testPairMapWindows() throws {
        var pair=Twins(sample:.init(a:.magnesium,b:.zinc))
        let size=CGSize(width:806,height:528)
        for i in 0...5 {
            if i==1 { pair.tune(690);pair.fire();pair.tune(310);pair.fire() }
            if i==3 { pair.tune(275);pair.fire();pair.tune(430);pair.fire() }
            var map=FlashMap(history:pair.shots,nm:i==0 ? 310 : 430,rebuilding:i>=3)
            if i==1 { map.focus = .init(a:.copper,b:.zinc) }
            if i==2 { map.focus = .init(a:.magnesium,b:.zinc) }
            if i>=4 { map.toggle(690) }
            if i==5 { map.toggle(430) }
            let view=HypothesisMap(map:map) { _ in }.preferredColorScheme(.dark)
            try capture(view,size:size,name:"PairMap-\(i)")
        }
    }

    func testMinimalWitnessForEveryPairAndOrder() throws {
        for pair in Twins.pairs {
            for order in [[275,310,430],[275,430,310],[310,275,430],[310,430,275],[430,275,310],[430,310,275]] {
                var trial = Twins(sample:pair)
                trial.tune(240);trial.fire()
                XCTAssertTrue(trial.proof.isEmpty)
                for nm in order where !trial.unique {
                    trial.tune(nm);trial.fire()
                }
                let proof=trial.proof
                XCTAssertFalse(proof.contains { $0.nm == 240 })
                let survivors=Twins.pairs.filter { p in proof.allSatisfy { p.response($0.nm) == $0.outcome } }
                XCTAssertEqual(survivors,[pair])
                for shot in proof {
                    let other = proof.filter { $0.nm != shot.nm }
                    XCTAssertGreaterThan(Twins.pairs.filter { p in other.allSatisfy { p.response($0.nm) == $0.outcome } }.count,1)
                }
            }
        }
    }
}

extension ThresholdTests {
    func testBothHiddenArrangementsAndControlledComparison() throws {
        for emitter in DarkMeter.Channel.allCases {
            var lab = DarkMeter(emitter:emitter)
            lab.inspect(at:70)
            XCTAssertNil(lab.scrub)
            XCTAssertNil(lab.metal(.a))
            XCTAssertNil(lab.metal(.b))
            XCTAssertNil(lab.source)
            XCTAssertFalse(lab.report.contains("Sodium"))
            XCTAssertEqual(lab.shots.count,1)
            XCTAssertEqual(lab.current?.a,false)
            XCTAssertEqual(lab.current?.b,false)
            XCTAssertFalse(lab.pulse())
            lab.diagnose(emitter)
            XCTAssertFalse(lab.opened)
            lab.setLamp(.bright)
            XCTAssertTrue(lab.pulse())
            XCTAssertFalse(lab.current!.a || lab.current!.b)
            lab.setLamp(.ultraviolet)
            XCTAssertTrue(lab.pulse())
            XCTAssertTrue(lab.current!.a && lab.current!.b)
            lab.setVoltage(-10)
            lab.pulse()
            XCTAssertEqual(lab.stage,.investigate)
            lab.setLamp(.blue)
            XCTAssertNil(lab.current)
            XCTAssertTrue(lab.pulse())
            XCTAssertEqual(lab.stage,.explain)
            lab.setVoltage(10)
            lab.setLamp(.bright)
            XCTAssertEqual(lab.dial,.init(ticks:0))
            XCTAssertFalse(lab.pulse())
            lab.diagnose(emitter == .a ? .b : .a)
            XCTAssertTrue(lab.corrected)
            XCTAssertNil(lab.source)
            lab.diagnose(emitter)
            XCTAssertEqual(lab.stage,.measure)
            XCTAssertEqual(lab.metal(emitter),.sodium)
            XCTAssertEqual(lab.interval,"0.00 V < Vₛ ≤ 0.80 V")
            lab.predict(true)
            XCTAssertNil(lab.prediction)
            for _ in 0..<7 where lab.stage == .measure {
                let gap=lab.high-lab.low
                lab.midpoint()
                XCTAssertTrue(lab.useful)
                XCTAssertTrue(lab.pulse())
                XCTAssertFalse(lab.pulse())
                XCTAssertLessThan(lab.high-lab.low,gap)
            }
            XCTAssertEqual(lab.stage,.complete)
            XCTAssertEqual(lab.low,39)
            XCTAssertEqual(lab.high,40)
            lab.predict(false)
            lab.predict(true)
            XCTAssertEqual(lab.prediction,false)
            let end=lab.report
            lab.inspect(at:42)
            XCTAssertEqual(lab.scrub,42)
            lab.setVoltage(255)
            XCTAssertEqual(lab.dial.ticks,80)
            lab.setVoltage(37)
            XCTAssertFalse(lab.pulse())
            XCTAssertEqual(lab.report,end)
        }
    }

    func testReplayDescriptionsTrackTheActualBrake() {
        var lab = DarkMeter(emitter:.a)
        XCTAssertTrue(lab.flightTip.isEmpty)
        lab.setVoltage(0)
        lab.pulse()
        lab.diagnose(.a)
        lab.inspect(at:50)
        lab.setVoltage(0)
        XCTAssertTrue(lab.flightTip.contains("constant speed"))
        lab.setVoltage(39)
        XCTAssertTrue(lab.flightTip.contains("energy left"))
        lab.setVoltage(40)
        XCTAssertTrue(lab.flightTip.contains("accelerates back"))
        XCTAssertEqual(lab.shots.count,2)
    }

    func testTraceUsesProjectionAndNeverCrossesTheTurningPoint() throws {
        let energy=DarkMeter.beam(.sodium,.blue).maximumEnergy
        for camera in [BenchCamera(),.section,.detail,
                       BenchCamera(yaw:42,elevation:24),BenchCamera(yaw:-42,elevation:-15)] {
            let view=BenchProjection(CGSize(width:465,height:85),camera)
            for ticks in [0,7,39,40,60,80] {
                let flight=Flight(energy:energy,barrier:Double(ticks)/100)
                func point(_ step:Int)->CGPoint {
                    let q=FlightDrag.head(step,flight,view)
                    return CGPoint(x:q.x+4,y:q.y-7)
                }
                XCTAssertNil(FlightDrag(CGPoint(x:0,y:0),percent:0,flight:flight,projection:view))
                var drag=try XCTUnwrap(FlightDrag(point(0),percent:0,flight:flight,projection:view))
                for step in 0...100 {
                    let instant=drag.seek(point(step))
                    XCTAssertEqual(instant,step)
                    let v=flight.velocityFraction(at:step)
                    XCTAssertEqual(energy*v*v,flight.kineticEnergy(Double(step)/100),accuracy:1e-12)
                    if let other=flight.otherPass(at:step) {
                        XCTAssertEqual(flight.otherPass(at:other),step)
                        XCTAssertEqual(v,-flight.velocityFraction(at:other),accuracy:1e-12)
                        XCTAssertEqual(flight.position(Double(step)/100),flight.position(Double(other)/100),accuracy:1e-12)
                    } else {
                        XCTAssertTrue(step==50 || ticks<40)
                    }
                }
                if ticks>=40 {
                    var reverse=try XCTUnwrap(FlightDrag(point(92),percent:92,flight:flight,projection:view))
                    for n in (0...92).reversed() { XCTAssertEqual(reverse.seek(point(n)),n) }
                    var stop=try XCTUnwrap(FlightDrag(point(25),percent:25,flight:flight,projection:view))
                    let far=view.screen(InstrumentPoint(235))
                    XCTAssertEqual(stop.seek(far),50)
                    XCTAssertEqual(stop.seek(far),50)
                    XCTAssertEqual(stop.seek(point(75)),75)
                }
            }
        }
    }

    @MainActor
    func testTracingOnePositionInBothDirections() throws {
        var lab=DarkMeter(emitter:.b)
        lab.setVoltage(0)
        XCTAssertTrue(lab.pulse())
        lab.diagnose(.b)
        let shots=lab.shots
        let size=CGSize(width:900,height:610)
        for tick in [80,40,39] {
            lab.setVoltage(tick)
            for p in [25,50,75] {
                lab.inspect(at:p)
                XCTAssertEqual(lab.shots,shots)
                XCTAssertEqual(lab.tube(.b).preview,tick != 80)
                let view=LabView(mode:.dark,detector:lab).frame(width:size.width,height:size.height).preferredColorScheme(.dark)
                try capture(view,size:size,name:"Trace-\(tick)-\(p)")
            }
        }
    }

    func testRepeatedPassChangesUseTheLatestTime() {
        var lab = DarkMeter(emitter: .a)
        XCTAssertNil(lab.swapPass())
        lab.setVoltage(0)
        XCTAssertTrue(lab.pulse())
        lab.diagnose(.a)
        let shots = lab.shots
        for tick in [80, 40, 39, 0] {
            lab.inspect(at: nil)
            lab.setVoltage(tick)
            XCTAssertNil(lab.swapPass())
            for step in 0...100 {
                lab.inspect(at: step)
                if tick < 40 {
                    XCTAssertNil(lab.swapPass())
                    XCTAssertEqual(lab.scrub, step)
                } else {
                    let next = step == 50 ? 25 : 100 - step
                    XCTAssertTrue(lab.swapPass()?.hasPrefix("\(next) percent.") == true)
                    XCTAssertEqual(lab.scrub, next)
                    XCTAssertNotNil(lab.swapPass())
                    XCTAssertEqual(lab.scrub, 100 - next)
                }
                XCTAssertEqual(lab.shots, shots)
            }
        }
    }

    func testFlightEnergyIsConserved() {
        let k=DarkMeter.beam(.sodium,.blue).maximumEnergy
        for i in 0...80 {
            let v=Double(i)/100
            let motion=Flight(energy:k,barrier:v)
            for j in 0...100 {
                let t=Double(j)/100
                XCTAssertEqual(motion.kineticEnergy(t)+v*motion.position(t),k,accuracy:1e-10)
            }
            if v>k {
                XCTAssertEqual(motion.kineticEnergy(0.5),0,accuracy:1e-10)
                XCTAssertEqual(motion.kineticEnergy(1),k,accuracy:1e-10)
            }
        }
    }

    func testDetectorBoundaryForEverySettingAndFlight() {
        for lamp in DarkMeter.Lamp.allCases {
            for i in 0...80 {
                let setting = DarkMeter.Setting(lamp:lamp,ticks:i)
                for metal in [Metal.sodium,.magnesium] {
                    let beam=DarkMeter.beam(metal,lamp)
                    let outcome=DarkMeter.outcome(metal,at:setting)
                    if lamp == .ultraviolet { XCTAssertEqual(outcome,.crossed) }
                    else if metal == .magnesium { XCTAssertEqual(outcome,.bound) }
                    else { XCTAssertEqual(outcome,i<40 ? .crossed : .returned) }
                    let flight=Flight(energy:beam.maximumEnergy,barrier:setting.volts)
                    XCTAssertEqual(flight.position(0),0)
                    XCTAssertEqual(flight.position(1),outcome == .crossed ? 1 : 0,accuracy:1e-10)
                    if outcome == .returned {
                        XCTAssertEqual(flight.position(0.5),beam.maximumEnergy/setting.volts,accuracy:1e-10)
                        XCTAssertEqual(flight.position(0.3),flight.position(0.7),accuracy:1e-10)
                    }
                }
            }
        }
    }

    func testSealedReplaysHoldTheLampFixedWithoutRecordingMoreData() throws {
        for c in DarkMeter.Channel.allCases {
            var meter=DarkMeter(emitter:c)
            XCTAssertTrue(meter.controlPair.isEmpty)
            XCTAssertFalse(meter.replay(meter.shots[0]))
            meter.setLamp(.ultraviolet);meter.pulse()
            meter.setLamp(.bright);meter.setVoltage(0);meter.pulse()
            meter.setLamp(.blue);meter.pulse()
            XCTAssertEqual(meter.controlPair.map(\.setting),[.init(),.init(ticks:0)])
            let log=meter.report
            for i in 0..<8 {
                let shot=meter.controlPair[i%2]
                XCTAssertTrue(meter.replay(shot))
                XCTAssertEqual(meter.current,shot)
                XCTAssertEqual(meter.replayCount,i+1)
                XCTAssertEqual(meter.tube(c).active,i%2==1)
                XCTAssertNil(meter.tube(c).metal)
                XCTAssertFalse(meter.replay(meter.shots[1]))
                XCTAssertFalse(meter.replay(meter.shots[2]))
                XCTAssertFalse(meter.pulse())
                XCTAssertEqual(meter.report,log)
            }
            meter.diagnose(c)
            XCTAssertFalse(meter.replay(meter.controlPair[1]))
            XCTAssertEqual(meter.dial,.init())
        }
    }

    @MainActor
    func testUnsealingRevealsBothTubesBeforeFirstFlight() throws {
        let now=Date(timeIntervalSinceReferenceDate:3000)
        for source in DarkMeter.Channel.allCases {
            var clock=FlightPlayback()
            var lab=DarkMeter(emitter:source)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            let sealed=FlightPlayback.State(lab,playing:true)
            clock.update(sealed,at:now)
            lab.diagnose(source == .a ? .b : .a)
            XCTAssertNil(lab.tube(source).metal)
            XCTAssertEqual(clock.aperture(.init(lab,playing:true),at:now),0)
            lab.diagnose(source)
            let exposed=FlightPlayback.State(lab,playing:true)
            var quiet=clock
            let reduced=FlightPlayback.State(lab,playing:false)
            quiet.update(reduced,at:now)
            XCTAssertEqual(quiet.aperture(reduced,at:now),1)
            XCTAssertEqual(quiet.position(reduced,at:now),50.0/128,accuracy:1e-12)
            clock.update(exposed,at:now)
            var last=0.0
            for frame in 0...32 {
                let date=now.addingTimeInterval(Double(frame)*FlightPlayback.lift/32)
                let value=clock.aperture(exposed,at:date)
                XCTAssertGreaterThanOrEqual(value,last)
                XCTAssertEqual(clock.position(exposed,at:date),0,accuracy:1e-10)
                last=value
                clock.update(exposed,at:date)
                if [0,8,16,24,32].contains(frame) {
                    let size=CGSize(width:634,height:158)
                    let view=VacuumTube(tube:lab.tube(.a),phase:0,scrub:nil,
                        camera:source == .a ? .detail : BenchCamera(),viewSize:size,aperture:value)
                        .frame(width:size.width,height:size.height).background(Color.ink)
                    try capture(view,size:size,name:"Sleeve-\(source.rawValue)-\(frame)")
                }
            }
            XCTAssertEqual(last,1,accuracy:1e-10)
            let later=now.addingTimeInterval(FlightPlayback.lift+0.65)
            XCTAssertEqual(clock.position(exposed,at:later),0.25,accuracy:1e-10)
            lab.setVoltage(40)
            XCTAssertEqual(clock.aperture(.init(lab,playing:true),at:later),1)
        }
    }

    func testFlightPlaybackSyncAndFreshPulses() {
        var clock=FlightPlayback(),meter=DarkMeter(emitter:.b)
        func sample(_ t: Double, playing: Bool=true) -> Double {
            let state=FlightPlayback.State(meter,playing:playing)
            let date=Date(timeIntervalSinceReferenceDate:t)
            let pos=clock.position(state,at:date)
            clock.update(state,at:date)
            XCTAssertEqual(clock.position(state,at:date),pos,accuracy:1e-10)
            return pos
        }
        XCTAssertEqual(sample(0),0)
        XCTAssertEqual(sample(1.3,playing:false),0.5,accuracy:1e-10)
        XCTAssertEqual(sample(100),0.5,accuracy:1e-10)
        XCTAssertEqual(sample(100.65),0.75,accuracy:1e-10)
        meter.setVoltage(0)
        XCTAssertFalse(FlightPlayback.State(meter,playing:true).active)
        meter.pulse()
        XCTAssertEqual(sample(101),0)
        XCTAssertEqual(sample(101.65),0.25,accuracy:1e-10)
        meter.replay(meter.controlPair[1])
        XCTAssertEqual(sample(102),0)
        meter.replay(meter.controlPair[0])
        XCTAssertEqual(sample(103),0)
        meter.diagnose(.b)
        XCTAssertEqual(sample(104),0)
        meter.inspect(at:88)
        XCTAssertEqual(sample(105),88.0/128)
        meter.inspect(at:nil)
        XCTAssertEqual(sample(110),88.0/128)
        meter.setVoltage(39)
        _=sample(111)
        XCTAssertTrue(meter.pulse())
        XCTAssertEqual(sample(112),0)
        meter.setVoltage(40);meter.pulse()
        XCTAssertEqual(sample(113,playing:false),50.0/128)
        XCTAssertEqual(sample(130,playing:false),50.0/128)
    }

    @MainActor
    func testDarkMeterScreens() throws {
        var lab=DarkMeter(emitter:.b)
        for i in 0...12 {
            switch i {
            case 1: lab.setLamp(.bright); lab.pulse()
            case 2: lab.setLamp(.blue); lab.setVoltage(0); lab.pulse()
            case 3: lab.replay(lab.controlPair[0]);lab.diagnose(.a)
            case 4: lab.diagnose(.b)
            case 5:
                lab.inspect(at:25); _=lab.swapPass()
                XCTAssertTrue(lab.identifyChange(.direction)); XCTAssertTrue(lab.extendStudy())
                lab.midpoint();lab.pulse();lab.midpoint()
            case 6: lab.setVoltage(39);lab.pulse()
            case 7: lab.predict(true); lab.tuning=false
            case 8: lab.setVoltage(80)
            case 9: lab.inspect(at:50)
            case 10: lab.setVoltage(40)
            case 11: lab.setVoltage(39); lab.inspect(at:100)
            case 12: lab.setVoltage(0)
            default: break
            }
            let size = [1,3,5,7,10,11].contains(i) ? CGSize(width:900,height:610) : CGSize(width:1130,height:730)
            let view=LabView(mode:.dark,detector:lab).frame(width:size.width,height:size.height).preferredColorScheme(.dark)
            try capture(view,size:size,name:"Dark-\(i)")
        }
        try captureReport(lab,"FieldNote")
    }

    @MainActor
    private func captureReport(_ lab:DarkMeter,_ name:String) throws {
        let report=FieldNote(lab:lab)
        let image=try XCTUnwrap(report.copyImage())
        XCTAssertEqual(image.size.width,600)
        XCTAssertEqual(image.representations.map(\.pixelsWide),[1200])
        let exported=try XCTUnwrap(NSBitmapImageRep(data:XCTUnwrap(image.tiffRepresentation)))
        XCTAssertEqual(exported.pixelsWide,1200)
        XCTAssertEqual(CGFloat(exported.pixelsHigh),2*image.size.height)
        XCTAssertEqual(exported.size.width,600,accuracy:0.1)
        print("Rendered notebook",name,image.size.height)
        XCTAssertLessThan(image.size.height,1450)
        // NSWindow rounds to integral points. ImageRenderer retains fractional heights.
        let paper = CGSize(width:image.size.width,height:ceil(image.size.height))
        try capture(report.frame(width:paper.width,height:paper.height,alignment:.top),
                    size:paper,name:name)
    }

    func testAllSignalArrangementsAndPowerMargins() throws {
        for color in Beacon.wavelengths {
            let options = Beacon.singleSlots
            for left in options {
                for right in options where right > left {
                    var receiver = Beacon(wavelength:color,slots:[left,right])
                    let threshold = (Beam.hc/Double(color)-2.30)*100
                    let upper = Int(threshold.rounded(.down))
                    XCTAssertFalse(receiver.test())
                    for t in 0...80 {
                        let row=receiver.sample(t)
                        XCTAssertEqual(row.ticks,t)
                        XCTAssertEqual(row.counts.count,8)
                        XCTAssertEqual(row.signal,t<40 ? .noise : t<=upper ? .clear : .dark)
                        for i in 0..<8 {
                            let expected = (i == left || i == right) ? (t<=upper ? 1 : 0) :
                                (t>=40 ? 0 : options.contains(i) ? 1 : 5)
                            XCTAssertEqual(row.counts[i],expected)
                        }
                    }
                    XCTAssertTrue(receiver.scans.isEmpty)
                    for t in [upper+1,upper,40,39] {
                        receiver.move(t)
                        XCTAssertTrue(receiver.scan())
                        if receiver.step != .balance {
                            XCTAssertFalse(receiver.scan())
                            XCTAssertFalse(receiver.test())
                        }
                    }
                    XCTAssertEqual(receiver.channelList,"\(left+1) & \(right+1)")
                    XCTAssertEqual(receiver.step,.balance)
                    XCTAssertEqual(receiver.span,40...upper)
                    let drift=try XCTUnwrap(receiver.drift)
                    var successes=0
                    for nominal in drift...(80-drift) {
                        var copy=receiver
                        copy.move(nominal)
                        XCTAssertTrue(copy.test())
                        let expected=(nominal-drift...nominal+drift).allSatisfy { copy.sample($0).signal == .clear }
                        let result=try XCTUnwrap(copy.stress)
                        XCTAssertEqual(result.passed,expected)
                        XCTAssertFalse(copy.scan())
                        XCTAssertFalse(copy.test())
                        copy.move(1)
                        if expected {
                            successes+=1
                            XCTAssertEqual(copy.ticks,nominal)
                            XCTAssertEqual(copy.step,.finished)
                            XCTAssertNotNil(copy.stress)
                        } else if nominal != drift {
                            XCTAssertNil(copy.stress)
                        }
                    }
                    XCTAssertEqual(successes,(upper-40)%2+1)
                }
            }
        }
    }

    func testPredictionRequiresNewEvidence() {
        for predictedHigher in [true,false] {
            var lab=DarkMeter(emitter:.a)
            for t in [39,40,0] { lab.setVoltage(t);lab.pulse() }
            lab.diagnose(.a)
            lab.predict(predictedHigher)
            XCTAssertTrue(lab.tuning)
            XCTAssertFalse(lab.report.contains("Both blue rates stop"))
            XCTAssertFalse(lab.receiver.test())
            XCTAssertNil(lab.receiver.current)
            for t in [40,39,80] {
                lab.receiver.move(t)
                XCTAssertTrue(lab.receiver.scan())
            }
            XCTAssertEqual(lab.receiver.step,.ceiling)
            XCTAssertTrue(lab.report.contains("Both blue rates stop"))
            for _ in 0..<7 {
                guard let m=lab.receiver.midpoint else { break }
                lab.receiver.move(m)
                XCTAssertTrue(lab.receiver.scan())
            }
            XCTAssertEqual(lab.receiver.step,.balance)
            XCTAssertTrue(lab.receiver.test())
            XCTAssertEqual(lab.receiver.stress?.passed,false)
            XCTAssertFalse(lab.report.contains("Stable:"))
            if let span=lab.receiver.span { lab.receiver.move((span.lowerBound+span.upperBound)/2) }
            XCTAssertTrue(lab.receiver.test())
            XCTAssertEqual(lab.receiver.step,.finished)
            XCTAssertTrue(lab.report.contains("Stable:"))
            XCTAssertEqual(lab.prediction,predictedHigher)
        }
    }

    @MainActor
    func testReceiverAtBothWindowSizes() throws {
        var lab=DarkMeter(emitter:.b)
        lab.receiver=Beacon(wavelength:410,slots:[2,6])
        lab.setVoltage(0);lab.pulse();lab.diagnose(.b)
        for t in [40,39] { lab.setVoltage(t);lab.pulse() }
        lab.predict(true)
        for i in 0..<9 {
            switch i {
            case 1,2,3,4,5:
                lab.receiver.move([0,39,40,80,72,73][i])
                XCTAssertTrue(lab.receiver.scan())
            case 6: XCTAssertTrue(lab.receiver.test())
            case 7: lab.receiver.move(56);XCTAssertTrue(lab.receiver.test())
            case 8: lab.tuning=false
            default: break
            }
            for width in [900,1130] {
                let size=CGSize(width:width,height:width==900 ? 610 : 730)
                let view=LabView(mode:.dark,detector:lab).frame(width:size.width,height:size.height).preferredColorScheme(.dark)
                try capture(view,size:size,name:"Receiver-\(width)-\(i)")
            }
        }
        let image=try XCTUnwrap(FieldNote(lab:lab).copyImage())
        let bitmap=try XCTUnwrap(NSBitmapImageRep(data:XCTUnwrap(image.tiffRepresentation)))
        XCTAssertEqual(bitmap.pixelsWide,1200)
        let png=try XCTUnwrap(bitmap.representation(using:.png,properties:[:]))
        let attachment=XCTAttachment(data:png,uniformTypeIdentifier:"public.png")
        attachment.name="ReceiverCard.png"
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    func testSharedClockCoversAllRecordedBrackets() throws {
        for low in 0...39 {
            for high in 40...80 {
                var meter=DarkMeter(emitter:.b)
                XCTAssertNil(meter.pair)
                meter.pinFlights(at:0.5)
                XCTAssertNil(meter.pinned)
                if low>0 {meter.setVoltage(low);meter.pulse()}
                if high<80 {meter.setVoltage(high);meter.pulse()}
                meter.setVoltage(0);meter.pulse()
                XCTAssertNil(meter.pair)
                meter.diagnose(.b)
                let pair=try XCTUnwrap(meter.pair)
                XCTAssertEqual(pair.low,low)
                XCTAssertEqual(pair.high,high)
                XCTAssertGreaterThan(pair.arrival,0)
                XCTAssertLessThanOrEqual(pair.arrival,1)
                XCTAssertGreaterThan(pair.turn,1-pair.window)
                XCTAssertLessThan(pair.turn,1)
                for position in [0.01,0.15,0.35,pair.turn,0.99,1] {
                    let note=GateComparison(pair:pair,position:position)
                    let rows=note.rows
                    XCTAssertEqual(rows[0].times.count,1)
                    XCTAssertEqual(rows[1].times.count,position == pair.turn ? 1 : position>pair.turn ? 0 : 2)
                    for t in rows[0].times {
                        XCTAssertEqual(pair.sample(t).firstPosition,position,accuracy:1e-10)
                    }
                    for t in rows[1].times {
                        XCTAssertEqual(pair.sample(t).secondPosition,position,accuracy:1e-10)
                    }
                }
                XCTAssertEqual(pair.sample(0.5).secondKinetic,0,accuracy:1e-10)
                XCTAssertEqual(pair.sample(1).secondPosition,0,accuracy:1e-10)
                XCTAssertEqual(pair.sample(pair.arrival).firstPosition,1,accuracy:1e-10)
                XCTAssertTrue(pair.sample(pair.arrival).collected)
                XCTAssertFalse(pair.sample(pair.arrival - 0.001).collected)
                for t in stride(from:0.0,through:1.0,by:0.04) {
                    let a=pair.sample(t)
                    let elapsed=t*pair.returning.end
                    let reference=min(elapsed,pair.passing.end)
                    let k=FlightPair.kinetic
                    XCTAssertEqual(a.firstPosition,2*sqrt(k)*reference-Double(low)/100*reference*reference,accuracy:1e-10)
                    XCTAssertEqual(a.secondPosition,2*sqrt(k)*elapsed-Double(high)/100*elapsed*elapsed,accuracy:1e-10)
                    XCTAssertGreaterThanOrEqual(a.firstPosition+1e-10,a.secondPosition)
                    XCTAssertEqual(a.firstPosition*pair.passing.barrier+a.firstKinetic,k,accuracy:1e-10)
                    XCTAssertEqual(a.secondPosition*pair.returning.barrier+a.secondKinetic,k,accuracy:1e-10)
                }
            }
        }
    }

    func testTimePinsRetainOriginalWitness() throws {
        var meter=DarkMeter(emitter:.a)
        meter.setLamp(.ultraviolet);meter.setVoltage(32);meter.pulse()
        meter.setLamp(.blue);meter.setVoltage(0);meter.pulse();meter.diagnose(.a)
        meter.pinFlights(at:.infinity)
        XCTAssertNil(meter.pinned)
        meter.pinFlights(at:0.5)
        let old=try XCTUnwrap(meter.pinned)
        XCTAssertEqual(old.pair.low,0)
        XCTAssertEqual(old.pair.high,80)
        XCTAssertTrue(old.reading.turning)
        XCTAssertEqual(meter.shots.count,3)
        for v in [39,40] {meter.setVoltage(v);meter.pulse()}
        XCTAssertEqual(meter.pinned,old)
        XCTAssertTrue(meter.report.contains(old.summary))
        meter.pinFlights(at:2)
        let last=try XCTUnwrap(meter.pinned)
        XCTAssertEqual(last.time,1)
        XCTAssertEqual(last.pair.low,39)
        XCTAssertEqual(last.pair.high,40)
        XCTAssertEqual(last.pair.window,0.04)
        XCTAssertEqual(meter.shots.count,5)
        XCTAssertTrue(meter.report.contains(last.summary))
        XCTAssertFalse(meter.report.contains(old.summary))
    }

    func testOrbitUsesDepthAndKeepsOpticalAxisOrdered() {
        let insets=[CGSize(width:440,height:74),CGSize(width:624,height:180),CGSize(width:780,height:225)]
        for size in insets {
            for yaw in stride(from:-42.0,through:42,by:6) {
                for elev in [-15.0,0,12,24] {
                    let camera=BenchCamera(yaw:yaw,elevation:elev)
                    let p=BenchProjection(size,camera)
                    XCTAssertLessThan(p.screen(InstrumentPoint(-110)).x,p.screen(InstrumentPoint(110)).x)
                    if yaw != 0 {
                        XCTAssertNotEqual(p.screen(InstrumentPoint(0,0,-30)).x,p.screen(InstrumentPoint(0,0,30)).x)
                    }
                    for (x,r) in [(-252.0,11.0),(-210,22),(-140,37),(140,37),(226,21),(246,10)] {
                        for a in stride(from:0.0,through:6.28,by:0.11) {
                            let pt=p.rim(x,r,a)
                            XCTAssertTrue(pt.x >= -0.2 && pt.y >= -0.2 && pt.x <= size.width+0.2 && pt.y <= size.height+0.2)
                        }
                    }
                }
            }
        }
    }

    func testInspectorDoesNotPredictAReading() throws {
        var left = DarkMeter(emitter:.a)
        var right = DarkMeter(emitter:.b)
        for i in 0...80 {
            left.setVoltage(i)
            right.setVoltage(i)
            for channel in DarkMeter.Channel.allCases {
                let sealed = left.tube(channel)
                XCTAssertEqual(sealed,right.tube(channel))
                XCTAssertNil(sealed.outcome)
                XCTAssertNil(sealed.flight)
                XCTAssertNil(sealed.metal)
                XCTAssertFalse(sealed.preview)
                XCTAssertEqual(sealed.budget(at:50),"")
                for part in TubeInspector.Part.allCases {
                    XCTAssertFalse(part.caption(sealed).contains("Sodium"))
                    XCTAssertFalse(part.caption(sealed).contains("Magnesium"))
                }
            }
        }
        left.setVoltage(0)
        left.pulse()
        left.diagnose(.a)
        let log = left.shots
        for i in 1..<80 {
            left.setVoltage(i)
            for channel in DarkMeter.Channel.allCases {
                let pending = left.tube(channel)
                XCTAssertEqual(pending.state,"Unmeasured")
                XCTAssertFalse(pending.ready)
                XCTAssertFalse(pending.active)
                XCTAssertNil(pending.outcome)
                XCTAssertNil(pending.flight)
            }
            left.inspect(at:50)
            XCTAssertTrue(left.tube(.a).preview)
            XCTAssertTrue(left.tube(.a).state.hasPrefix("Model"))
            XCTAssertNil(left.tube(.a).measured)
            XCTAssertNotNil(left.tube(.a).flight)
            XCTAssertEqual(left.tube(.a).active,i<40)
            left.inspect(at:nil)
            XCTAssertEqual(left.shots,log)
        }
        XCTAssertTrue(left.pulse())
        XCTAssertFalse(left.tube(.a).preview)
        XCTAssertEqual(left.tube(.a).outcome,.returned)
        XCTAssertEqual(left.tube(.b).outcome,.bound)
        XCTAssertEqual(left.shots.count,3)
    }

    @MainActor
    func testInstrumentAndReferenceSheets() throws {
        var lab = DarkMeter(emitter:.b)
        let parts: [TubeInspector.Part] = [.lamp,.plate,.brake,.meter,.brake,.plate]
        let poses: [BenchCamera] = [BenchCamera(),.detail,.section,.detail,.section,BenchCamera(yaw:42,elevation:24)]
        let size = CGSize(width:796,height:536)
        for i in parts.indices {
            switch i {
            case 1: lab.setVoltage(0); lab.pulse()
            case 2: lab.diagnose(.b); lab.setVoltage(40)
            case 3: lab.setVoltage(39); lab.pulse()
            case 4: lab.setVoltage(40); lab.pulse()
            default: break
            }
            let sheet = TubeInspector(a:lab.tube(.a),b:lab.tube(.b),channel:i==5 ? .a : .b,
                                      camera:poses[i],percent:50,part:parts[i])
            try capture(sheet,size:size,name:"Inspect-\(i)")
        }
        let page = CGSize(width:664,height:518)
        for mode in LabView.Mode.allCases {
            try capture(ModelGuide(mode:mode),size:page,name:"Guide-"+mode.rawValue.replacingOccurrences(of:" ",with:"-"))
        }
        for section in [ModelGuide.Section.controls,.model] {
            try capture(ModelGuide(mode:.dark,section:section),size:page,name:"Guide-"+section.rawValue)
        }
    }

    @MainActor
    func testCameraAndClockScreens() throws {
        var m=DarkMeter(emitter:.b)
        m.setVoltage(0);m.pulse();m.diagnose(.b)
        for i in 0..<4 {
            if i==1 { m.setVoltage(39);m.pulse();m.setVoltage(40);m.pulse() }
            let pair=try XCTUnwrap(m.pair)
            let size=CGSize(width:780,height:535)
            let v=FlightComparison(pair:pair,time:[0.5,0.5,0.68,pair.arrival][i],closeUp:i != 2,save:{_ in},close:{})
            try capture(v.frame(width:size.width,height:size.height),size:size,name:"Clock-\(i)")
        }
        m.pinFlights(at:0.5)
        m.inspect(at:50)
        for (i,c) in [BenchCamera.section,.detail,BenchCamera(yaw:42,elevation:24)].enumerated() {
            let size=CGSize(width:852,height:520)
            let v=DetectorView(lab:.constant(m),paused:true,camera:c)
                .font(.system(size:15)).foregroundStyle(.white).tint(.sea)
                .frame(width:size.width,height:size.height).background(Color.ink).preferredColorScheme(.dark)
            try capture(v,size:size,name:"Orbit-\(i)")
        }
    }

    func testOnlyRecordedPulsesIdentifyTheBeacon() throws {
        for color in Beacon.wavelengths {
            let singles=Beacon.singleSlots
            for i in singles {
                for j in singles where j>i {
                    var r=Beacon(wavelength:color,slots:[i,j])
                    XCTAssertTrue(r.pulses.allSatisfy { $0.detectedThrough == nil && $0.silentFrom == nil })
                    r.inspect(-1)
                    XCTAssertNil(r.selectedPulse)
                    for t in [39,80] {
                        r.move(t)
                        XCTAssertTrue(r.scan())
                        for pulse in r.pulses {
                            let unknown=singles.contains(pulse.id)
                            XCTAssertEqual(pulse.source,unknown ? .unknown : .blue)
                            XCTAssertEqual(pulse.photons,unknown ? 1 : 5)
                            XCTAssertEqual(pulse.detectedThrough,39)
                            XCTAssertEqual(pulse.silentFrom,t == 80 ? 80 : nil)
                        }
                    }
                    r.move(40)
                    XCTAssertNil(r.current)
                    XCTAssertTrue(r.pulses.filter { $0.photons == 1 }.allSatisfy { $0.source == .unknown })
                    XCTAssertTrue(r.scan())
                    let prior=r.scans
                    for p in r.pulses {
                        let genuine=p.id == i || p.id == j
                        XCTAssertEqual(p.source,genuine ? .violet : .blue)
                        XCTAssertEqual(p.detectedThrough,genuine ? 40 : 39)
                        XCTAssertEqual(p.silentFrom,genuine ? 80 : 40)
                        r.inspect(p.id)
                        XCTAssertEqual(r.selectedPulse,p.id)
                        r.inspect(p.id)
                        XCTAssertNil(r.selectedPulse)
                    }
                    XCTAssertEqual(prior,r.scans)
                    XCTAssertEqual(r.ticks,40)
                    XCTAssertEqual(r.step,.ceiling)
                }
            }
        }
    }

    @MainActor
    func testPulseSelectionAndPinnedReport() throws {
        var lab=DarkMeter(emitter:.a)
        lab.receiver=Beacon(wavelength:410,slots:[2,6])
        lab.setVoltage(0)
        lab.pulse()
        lab.diagnose(.a)
        lab.setVoltage(40)
        lab.pulse()
        lab.pinFlights(at:0.53)
        lab.setVoltage(39)
        lab.pulse()
        lab.predict(false)
        for t in [39,40,72,73] {
            lab.receiver.move(t)
            XCTAssertTrue(lab.receiver.scan())
        }
        lab.receiver.inspect(2)
        lab.receiver.move(56)
        XCTAssertTrue(lab.receiver.test())
        XCTAssertEqual(lab.receiver.selectedPulse,2)
        XCTAssertEqual(lab.receiver.pulses[2].detectedThrough,72)
        XCTAssertEqual(lab.receiver.pulses[2].silentFrom,73)
        XCTAssertEqual(lab.pinned?.pair.low,0)
        XCTAssertTrue(lab.report.contains("53.0%"))
        XCTAssertTrue(lab.report.contains("0.39 V"))
        let size=CGSize(width:900,height:610)
        let screen=LabView(mode:.dark,detector:lab).frame(width:size.width,height:size.height).preferredColorScheme(.dark)
        try capture(screen,size:size,name:"SelectedPulse")
        try captureReport(lab,"PinnedReport")
    }
}

extension ThresholdTests {
    func testOnlyMeasuredControlledPairsCanBePinned() throws {
        for emitter in DarkMeter.Channel.allCases {
            var lab=DarkMeter(emitter:emitter)
            XCTAssertNil(lab.comparePulses(0,0))
            XCTAssertFalse(lab.pinPulses(0,1))
            XCTAssertFalse(lab.pinPulses(-1,0))
            lab.setLamp(.bright)
            XCTAssertFalse(lab.pinPulses(0,1))
            XCTAssertTrue(lab.pulse())
            XCTAssertTrue(lab.pinPulses(0,1))
            let original=try XCTUnwrap(lab.recordedPair)
            XCTAssertEqual(original.changes,[.rate])
            XCTAssertEqual(original.observed,"Both readings stayed the same.")
            lab.setLamp(.ultraviolet)
            lab.setVoltage(32)
            XCTAssertTrue(lab.pulse())
            XCTAssertEqual(lab.comparePulses(1,2)?.changes,[.wavelength,.rate,.voltage])
            XCTAssertFalse(lab.pinPulses(1,2))
            XCTAssertEqual(lab.recordedPair,original)
            lab.setVoltage(80)
            XCTAssertTrue(lab.pulse())
            XCTAssertTrue(lab.pinPulses(0,3))
            XCTAssertEqual(lab.recordedPair?.changes,[.wavelength])
            XCTAssertFalse(lab.report.contains("Sodium"))
            XCTAssertFalse(lab.report.contains("Magnesium"))
            lab.setLamp(.blue);lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            let before=lab.shots
            let observation=try XCTUnwrap(lab.comparePulses(0,4))
            XCTAssertEqual(observation.changes,[.voltage])
            XCTAssertTrue(observation.observed.contains("meter \(emitter.rawValue) changed"))
            XCTAssertTrue(lab.pinPulses(4,0))
            XCTAssertTrue(lab.recordedPair!.observed.contains("went dark"))
            XCTAssertTrue(lab.pinPulses(0,4))
            XCTAssertEqual(lab.shots,before)
            XCTAssertEqual(lab.stage,.explain)
            XCTAssertNil(lab.source)
            lab.diagnose(emitter)
            lab.setVoltage(39);lab.pulse()
            lab.setVoltage(40);lab.pulse()
            XCTAssertEqual(lab.recordedPair,observation)
            XCTAssertTrue(lab.report.contains(observation.summary))
            XCTAssertFalse(lab.report.contains(original.summary))
            XCTAssertEqual(lab.interval,"0.39 V < Vₛ ≤ 0.40 V")
        }
    }

    func testMovingSensorAgreement() {
        for ticks in 0...80 {
            let flight=Flight(energy:FlightPair.kinetic,barrier:Double(ticks)/100)
            let limit=min(1,flight.energy/flight.barrier)
            if ticks>=40 {
                XCTAssertEqual(FlightProbe(flight:flight,position:limit).reading,.tangent)
            }
            for n in 1...100 {
                let x=Double(n)/100
                let result=FlightProbe(flight:flight,position:x).reading
                XCTAssertEqual(result.times.count,x>limit ? 0 : ticks>=40 ? 2 : 1)
                for t in result.times {
                    XCTAssertEqual(flight.position(t),x,accuracy:1e-11)
                    XCTAssertEqual(flight.kineticEnergy(t),flight.energy-x*flight.barrier,accuracy:1e-11)
                }
                if result.times.count==2 {
                    XCTAssertEqual(result.times[0]+result.times[1],1,accuracy:1e-11)
                }
            }
        }
        for pose in [BenchCamera(),.section,.detail,BenchCamera(yaw:42,elevation:24)] {
            let layout=BenchProjection(CGSize(width:710,height:130),pose)
            let out=FlightProbe.axis(in:layout,returning:false)
            let back=FlightProbe.axis(in:layout,returning:true)
            XCTAssertEqual(out.dx,-back.dx)
            XCTAssertEqual(out.dy,-back.dy)
            XCTAssertEqual(hypot(out.dx,out.dy),1,accuracy:1e-12)
            for n in 1...100 {
                let x=Double(n)/100
                let pixel=layout.screen(InstrumentPoint(220*x-110))
                XCTAssertEqual(FlightProbe.position(at:pixel.x,in:layout),x,accuracy:1e-9)
                let upper=layout.screen(InstrumentPoint(220*x-109))
                XCTAssertEqual((upper.y-pixel.y)*out.dx,(upper.x-pixel.x)*out.dy,accuracy:1e-10)
            }
        }
    }

    @MainActor
    func testSensorPanels() throws {
        var lab=DarkMeter(emitter:.b)
        lab.setVoltage(0)
        lab.pulse()
        lab.diagnose(.b)
        let size=CGSize(width:796,height:536)
        for tick in [0,39,40,80] {
            lab.setVoltage(tick)
            _=lab.pulse()
            let sheet=TubeInspector(a:lab.tube(.a),b:lab.tube(.b),channel:.b,camera:tick==40 ? .detail : .section,percent:50,probeActive:true)
            try capture(sheet,size:size,name:"Probe-\(tick)")
        }
        let tube=lab.tube(.b)
        let flight=try XCTUnwrap(tube.flight)
        for (tag,x) in [("back",0.24),("out-of-reach",0.87),("at-turn",flight.position(0.5))] {
            let sensor=SensorView(tube:tube,flight:flight,camera:.constant(.detail),position:x,returning:true)
                .padding(24).deskBackdrop()
                .font(.system(size:15)).foregroundStyle(.white).tint(.sea).preferredColorScheme(.dark)
            try capture(sensor,size:size,name:"Probe-"+tag)
        }
        for (n,t) in [0.0,0.95,2.21,2.4].enumerated() {
            let sensor=SensorView(tube:tube,flight:flight,camera:.constant(.section),
                                  position:0.30,playback:SensorPlayback(at:t))
                .padding(24).deskBackdrop()
                .font(.system(size:15)).foregroundStyle(.white).tint(.sea).preferredColorScheme(.dark)
            try capture(sensor,size:size,name:"Listen-\(n)")
        }
    }

    func testSensorTrackMarksAnalyticContactsAndPlaysOffline() throws {
        let quiet=SensorTrack(reading:.beyond).pcm()
        let rate=Double(SensorTrack.rate)
        let start=Int(SensorTrack.lead*rate)
        XCTAssertEqual(quiet.count,Int(SensorTrack.duration*rate))
        XCTAssertTrue(quiet[..<start].contains { $0 != 0 })
        XCTAssertTrue(quiet[start..<(quiet.count-start)].allSatisfy { $0==0 })
        XCTAssertTrue(quiet.suffix(start).contains { $0 != 0 })
        for r in [FlightProbe.Reading.pair(0.121,0.879), .pair(0.499999,0.500001),
                  .passage(0.56),.passage(1),.tangent,.beyond] {
            let t=SensorTrack(reading:r)
            let player=try AVAudioPlayer(data:t.wave)
            XCTAssertEqual(player.numberOfChannels,1)
            XCTAssertEqual(player.duration,SensorTrack.duration,accuracy:1/rate)
            let samples=t.pcm()
            XCTAssertEqual(samples.count,quiet.count)
            XCTAssertEqual(t.events(at:0),0)
            XCTAssertEqual(t.events(at:player.duration),r.times.count)
            XCTAssertEqual(t.positionInTime(at:0.15,reduceMotion:true),0)
            XCTAssertEqual(t.positionInTime(at:player.duration,reduceMotion:true),r.times.last ?? 0)
            for (i,second) in t.onsets.enumerated() {
                XCTAssertEqual(SensorTrack.fraction(at:second),r.times[i],accuracy:1e-12)
                XCTAssertEqual(t.events(at:second),i+1)
                XCTAssertEqual(t.positionInTime(at:second,reduceMotion:true),r.times[i])
                let index=Int((second*rate).rounded())
                XCTAssertTrue(samples[index..<(index+100)].contains{abs(Int($0))>3000})
            }
            let peak=samples.lazy.map { abs(Int($0)) }.max()!
            XCTAssertLessThan(peak,28_000)
            XCTAssertEqual(samples.last,0)
            if case .pair(let a,let b)=r {
                XCTAssertEqual(t.onsets[1]-t.onsets[0],SensorTrack.span*(b-a),accuracy:1e-12)
            }
        }
    }

    @MainActor
    func testSilentSensorReplayCanStopAndRestart() async throws {
        let control=SensorPlayback()
        let track=SensorTrack(reading:.pair(0.01,0.99))
        control.start(track,audible:false)
        XCTAssertTrue(control.active)
        try await Task.sleep(for:.milliseconds(160))
        XCTAssertGreaterThan(try XCTUnwrap(control.elapsed),0)
        control.stop()
        XCTAssertNil(control.elapsed)
        control.start(track,audible:false)
        try await Task.sleep(for:.seconds(3))
        XCTAssertFalse(control.active)
        XCTAssertFalse(control.unavailable)
    }

    func testEveryVoltageRulerTickAndEndpoint() {
        for low in 0..<80 {
            for high in (low+1)...80 {
                let scale=BrakeScale(low:low,high:high)
                XCTAssertEqual(scale.remaining,high-low-1)
                XCTAssertEqual(scale.tick(at:-3),low)
                XCTAssertEqual(scale.tick(at:4),high)
                XCTAssertEqual(scale.adjacent(to:low-1,increasing:false),low-1)
                XCTAssertEqual(scale.adjacent(to:high+1,increasing:true),high+1)
                XCTAssertEqual(scale.adjacent(to:low-1,increasing:true),low)
                XCTAssertEqual(scale.adjacent(to:high+1,increasing:false),high)
                for tick in 0...80 {
                    XCTAssertGreaterThanOrEqual(scale.adjacent(to:tick,increasing:true),tick)
                    XCTAssertLessThanOrEqual(scale.adjacent(to:tick,increasing:false),tick)
                }
                for tick in low...high {
                    XCTAssertEqual(scale.tick(at:scale.fraction(tick)),tick)
                    XCTAssertEqual(scale.adjacent(to:tick,increasing:true),min(high,tick+1))
                    XCTAssertEqual(scale.adjacent(to:tick,increasing:false),max(low,tick-1))
                }
            }
        }
    }

    func testLampAndReplayShareAnArrival() throws {
        for channel in DarkMeter.Channel.allCases {
            var lab=DarkMeter(emitter:channel)
            XCTAssertEqual(lab.tube(channel).indicator(at:0),.dark)
            XCTAssertFalse(lab.inviteSensor)
            lab.setVoltage(0)
            XCTAssertEqual(lab.tube(channel).indicator(at:1),.idle)
            lab.pulse()
            XCTAssertEqual(lab.tube(channel).indicator(at:0),.lit)
            lab.diagnose(channel)
            XCTAssertTrue(lab.inviteSensor)
            let pair=try XCTUnwrap(lab.sensorPair)
            let note=GateComparison(pair:pair,position:lab.initialSensorPosition)
            XCTAssertEqual(note.position,1)
            let passes=try XCTUnwrap(note.rows.first(where: { $0.collected }))
            let turns=try XCTUnwrap(note.rows.first(where: { !$0.collected }))
            XCTAssertEqual(passes.indicator(at:pair.arrival.nextDown),.travel)
            XCTAssertEqual(passes.indicator(at:pair.arrival),.lit)
            XCTAssertEqual(turns.indicator(at:0.5),.travel)
            XCTAssertEqual(turns.indicator(at:1),.dark)
            XCTAssertEqual(turns.reading,.beyond)
            let shots=lab.shots
            lab.visitSensor()
            XCTAssertFalse(lab.inviteSensor)
            XCTAssertTrue(lab.pinSensor(at:0.35))
            XCTAssertEqual(lab.initialSensorPosition,0.35)
            XCTAssertEqual(lab.shots,shots)
            for tick in 0...80 {
                let tube=DarkMeter.Tube(channel:channel,setting:.init(ticks:tick),metal:.sodium,
                                        measured:tick<40,preview:false)
                XCTAssertEqual(tube.indicator(at:0),.travel)
                XCTAssertEqual(tube.indicator(at:Double(1).nextDown),.travel)
                XCTAssertEqual(tube.indicator(at:1),tick<40 ? .lit : .dark)
                XCTAssertEqual(tube.active,tick<40)
            }
        }
    }

    func testFlightDoesNotShowArrivalOrZeroEnergyEarly() {
        for brake in 0...80 {
            let flight=Flight(energy:DarkMeter.beam(.sodium,.blue).maximumEnergy,barrier:Double(brake)/100)
            for step in 0...100 {
                let label=flight.annotation(step)
                if brake <= 39 && step == 100 {
                    XCTAssertTrue(label.hasPrefix("Arrived · 100.00%"))
                } else {
                    XCTAssertFalse(label.contains("100.00%"))
                }
                XCTAssertEqual(label.hasSuffix(" · 0.000 eV kinetic"),brake >= 40 && step == 50)
            }
        }
    }

    func testProbeAndMatchedBrightnessConditions() {
        for emitter in DarkMeter.Channel.allCases {
            var lab=DarkMeter(emitter:emitter)
            XCTAssertFalse(lab.pinSensor(at:0.2))
            lab.setLamp(.bright)
            XCTAssertTrue(lab.pulse())
            XCTAssertFalse(lab.canProbe)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            XCTAssertTrue(lab.current?.hit(emitter) == true)
            XCTAssertEqual(lab.stage,.investigate)
            lab.setLamp(.blue)
            XCTAssertNil(lab.current)
            XCTAssertTrue(lab.pulse())
            lab.diagnose(emitter)
            XCTAssertTrue(lab.canProbe)
            XCTAssertFalse(lab.pinSensor(at:Double.nan))
            XCTAssertFalse(lab.pinSensor(at:0))
            XCTAssertTrue(lab.pinSensor(at:0.35))
            let first=lab.sensorNote
            XCTAssertEqual(first?.pair.low,0)
            XCTAssertEqual(first?.pair.high,80)
            XCTAssertFalse(lab.nearTurn)
            lab.midpoint()
            XCTAssertFalse(lab.canProbe)
            lab.inspect(at:50)
            XCTAssertTrue(lab.tube(emitter).preview)
            XCTAssertFalse(lab.canProbe)
            XCTAssertFalse(lab.pinSensor(at:0.75))
            XCTAssertNil(FlightPair(measured:lab,holding:40))
            XCTAssertTrue(lab.pulse())
            XCTAssertTrue(lab.canProbe)
            XCTAssertTrue(lab.nearTurn)
            lab.setVoltage(lab.high-1)
            XCTAssertEqual(lab.stage,.measure)
            XCTAssertTrue(lab.pulse())
            XCTAssertEqual(lab.stage,.complete)
            XCTAssertEqual(lab.sensorNote,first)
            XCTAssertEqual(lab.sensorPair?.high,40)
            lab.setVoltage(80)
            XCTAssertEqual(lab.sensorPair?.high,80)
            XCTAssertEqual(lab.sensorPair?.low,39)
            XCTAssertEqual(lab.sensorNote,first)
            lab.setVoltage(0)
            XCTAssertEqual(lab.sensorPair?.low,0)
            XCTAssertEqual(lab.sensorPair?.high,40)
            lab.predict(false)
            XCTAssertEqual(lab.receiver.ticks,lab.low)
            XCTAssertNil(lab.receiver.current)
            XCTAssertTrue(lab.receiver.scans.isEmpty)
        }
    }

    func testVioletDraftCannotContradictKnownEvidence() throws {
        for color in Beacon.wavelengths {
            var seed=Beacon(wavelength:color,slots:[0,6])
            XCTAssertTrue(seed.blueEvidence.isEmpty)
            for tick in [40,39,80,45] {
                seed.move(tick)
                XCTAssertTrue(seed.scan())
            }
            XCTAssertTrue(seed.hasVioletBounds)
            XCTAssertEqual(seed.step,.ceiling)
            for mark in 39...79 {
                var r=seed
                let next=r.trial(for:mark)
                if mark < 45 {
                    XCTAssertNotNil(r.conflict(at:mark))
                    XCTAssertNil(next)
                    XCTAssertFalse(r.predictViolet(mark))
                    XCTAssertNil(r.estimate)
                    XCTAssertEqual(r.ticks,45)
                } else {
                    XCTAssertNil(r.conflict(at:mark))
                    XCTAssertTrue(r.predictViolet(mark))
                    XCTAssertEqual(r.ticks,next)
                    XCTAssertTrue((mark...mark+1).contains(r.ticks))
                    XCTAssertNil(r.current)
                }
                XCTAssertEqual(r.scans,seed.scans)
            }
            seed.move(77)
            XCTAssertTrue(seed.scan())
            for mark in 77...79 {
                XCTAssertNotNil(seed.conflict(at:mark))
                XCTAssertFalse(seed.predictViolet(mark))
                XCTAssertNil(seed.estimate)
                XCTAssertEqual(seed.ticks,77)
            }
        }
    }

    func testAllVioletPredictionsNeedFreshEvidence() throws {
        for color in Beacon.wavelengths {
            for left in Beacon.singleSlots {
                for right in Beacon.singleSlots where right>left {
                    var seed=Beacon(wavelength:color,slots:[left,right])
                    XCTAssertFalse(seed.predictViolet(70))
                    XCTAssertNil(seed.projectedLower)
                    for t in [40,39] { seed.move(t);XCTAssertTrue(seed.scan()) }
                    let projected=try XCTUnwrap(seed.projectedLower)
                    XCTAssertEqual(projected,39+Int((100*Beam.hc*(1/Double(color)-1/460.0)).rounded()))
                    XCTAssertFalse(seed.predictViolet(38))
                    XCTAssertFalse(seed.predictViolet(80))
                    XCTAssertFalse(seed.predictViolet(39))
                    XCTAssertEqual(seed.blueEvidence,[
                        .init(ticks:39,faint:1,bright:5,violet:1),
                        .init(ticks:40,faint:0,bright:0,violet:1)
                    ])
                    XCTAssertFalse(seed.hasVioletBounds)
                    for mark in 40...79 {
                        var r=seed
                        XCTAssertTrue(r.predictViolet(mark))
                        XCTAssertTrue((mark...mark+1).contains(r.ticks))
                        XCTAssertNil(r.current)
                        XCTAssertEqual(r.scans,seed.scans)
                        XCTAssertFalse(r.predictViolet(45))
                        XCTAssertNil(r.violetInterval)
                        XCTAssertNil(r.forecastResult)
                        XCTAssertNil(r.span)
                        XCTAssertFalse(r.test())
                        XCTAssertEqual(r.estimate,mark)
                        for _ in 0...3 where r.step == .ceiling {
                            XCTAssertTrue(r.scan())
                            if let next=r.nextSetting(blueLow:39,blueHigh:40) { r.move(next) }
                        }
                        XCTAssertEqual(r.step,.balance)
                        XCTAssertNotNil(r.violetInterval)
                        XCTAssertNotNil(r.forecastResult)
                        XCTAssertEqual(r.lastClear!+1,r.firstDark)
                        XCTAssertEqual(r.lastClear == mark,r.forecastResult?.contains("matches") == true)
                        XCTAssertEqual(r.estimate,mark)
                        if mark == projected { XCTAssertLessThanOrEqual(r.scans.count,5) }
                    }
                }
            }
        }
    }

    func testUnmeasuredAdviceUsesPreviousEvidence() {
        var plate = Mystery(sample:.magnesium)
        XCTAssertTrue(plate.measure())
        plate.tune(295)
        XCTAssertNil(plate.current)
        XCTAssertTrue(plate.advice.contains("470 nm"))
        plate.tune(640)
        XCTAssertTrue(plate.advice.contains("shorter"))
        plate.tune(295)
        XCTAssertTrue(plate.measure())
        plate.tune(275)
        XCTAssertTrue(plate.advice.contains("longer"))
        plate.tune(380)
        XCTAssertTrue(plate.advice.contains("inside"))
        XCTAssertEqual(plate.readings.count,2)
    }

    func testReceiverGuidanceUsesOnlyMeasuredLimits() {
        for color in Beacon.wavelengths {
            for start in 0...80 {
                var receiver=Beacon(wavelength:color,slots:[2,3])
                receiver.move(start)
                for _ in 0..<13 {
                    XCTAssertNil(receiver.nextSetting(blueLow:39,blueHigh:40))
                    XCTAssertTrue(receiver.scan())
                    if receiver.step == .balance { break }
                    guard let next=receiver.nextSetting(blueLow:39,blueHigh:40) else {
                        return XCTFail("Expected a fresh dial setting")
                    }
                    XCTAssertFalse(receiver.scans.contains { $0.ticks == next })
                    if receiver.step == .ceiling {
                        XCTAssertNil(receiver.estimate)
                        if let low=receiver.lastClear,let high=receiver.firstDark {
                            XCTAssertEqual(next,(low+high)/2)
                        } else {
                            XCTAssertEqual(next,80)
                        }
                    }
                    let prior=receiver.scans
                    receiver.move(next)
                    XCTAssertEqual(receiver.scans,prior)
                }
                XCTAssertEqual(receiver.step,.balance)
                XCTAssertNil(receiver.nextSetting(blueLow:39,blueHigh:40))
            }
        }
    }

    @MainActor
    func testMagnifiedVoltageAndReplay() throws {
        var lab=DarkMeter(emitter:.a)
        lab.setVoltage(0)
        lab.pulse()
        lab.diagnose(.a)
        for v in [40,34,38,39] {
            let scale=BrakeScale(low:lab.low,high:lab.high)
            XCTAssertEqual(scale.interval,lab.interval)
            let before=lab.shots
            lab.setVoltage(scale.tick(at:scale.fraction(v)))
            XCTAssertEqual(lab.shots,before)
            XCTAssertTrue(lab.useful)
            XCTAssertTrue(lab.pulse())
            let size=CGSize(width:900,height:610)
            try capture(LabView(mode:.dark,detector:lab).frame(width:size.width,height:size.height)
                .preferredColorScheme(.dark),size:size,name:"Ruler-\(v)")
        }
        XCTAssertEqual(lab.stage,.complete)
        for v in [lab.low,lab.high] {
            lab.setVoltage(v)
            XCTAssertEqual(lab.current?.hit(.a), v == lab.low)
            XCTAssertFalse(lab.canMeasure)
        }
    }

    @MainActor
    func testOneGateOnTwoPulses() throws {
        var lab=DarkMeter(emitter:.a)
        lab.setVoltage(0);lab.pulse();lab.diagnose(.a)
        let pair=try XCTUnwrap(lab.sensorPair)
        for (i,x) in [lab.initialSensorPosition,pair.turn,0.35].enumerated() {
            let sample=TubeInspector(a:lab.tube(.a),b:lab.tube(.b),channel:.a,camera:.section,
                percent:50,probeActive:true,pair:pair,pin:{_ in XCTFail("Preview must not pin")},initialPosition:x)
            if i==0 { try capture(sample,size:CGSize(width:796,height:536),name:"Gate-Entry") }
            let view=SensorView(tube:lab.tube(.a),flight:pair.returning,camera:.constant(.section),
                position:x,pair:pair,pin:{_ in XCTFail("Preview must not pin")},comparing:true)
            try capture(view.frame(width:748,height:442).padding(20).deskBackdrop().font(.system(size:15))
                .foregroundStyle(.white).tint(.sea).preferredColorScheme(.dark),
                size:CGSize(width:788,height:482),name:"Gate-Match-\(i)")
        }
    }

    @MainActor
    func testVioletRulerAndReportSheets() throws {
        var lab=DarkMeter(emitter:.a)
        lab.receiver=Beacon(wavelength:430,slots:[0,6])
        let compact=CGSize(width:900,height:610)
        func room(_ name:String) throws {
            try capture(LabView(mode:.dark,detector:lab).frame(width:900,height:610)
                .preferredColorScheme(.dark),size:compact,name:name)
        }
        lab.setLamp(.bright)
        lab.pulse()
        lab.setVoltage(0)
        lab.pulse()
        try room("Bright-Control")
        lab.setLamp(.blue)
        lab.pulse()
        lab.diagnose(.a)
        try room("Sensor-Entry")
        lab.midpoint()
        lab.pulse()
        try room("Sensor-Turn")
        lab.setVoltage(39)
        lab.pulse()
        lab.predict(false)
        for v in [39,40] { lab.receiver.move(v);lab.receiver.scan() }
        try room("Shift-Ruler")
        for tag in [0,10,33] {
            var preview=lab
            preview.receiver.draft(tag)
            let draft=ReceiverView(lab:.constant(preview),report:{},announce:{_ in})
            try capture(draft.frame(width:856,height:524).padding(22).deskBackdrop()
                .font(.system(size:15)).foregroundStyle(.white).tint(.sea).preferredColorScheme(.dark),
                size:CGSize(width:900,height:568),name:"Shift-Draft-\(tag)")
        }
        XCTAssertTrue(lab.receiver.predictViolet(72))
        try room("Shift-Trial")
        for _ in 0..<4 where lab.receiver.step == .ceiling {
            XCTAssertTrue(lab.receiver.scan())
            if let next=lab.receiver.nextSetting(blueLow:39,blueHigh:40) { lab.receiver.move(next) }
        }
        try room("Shift-Result")
        let span=try XCTUnwrap(lab.receiver.span)
        lab.receiver.move((span.lowerBound+span.upperBound)/2)
        XCTAssertTrue(lab.receiver.test())
        XCTAssertEqual(lab.receiver.step,.finished)
        for mask in 0...3 {
            var version=lab
            if mask & 1 > 0 { XCTAssertTrue(version.pinPulses(0,1)) }
            if mask & 2 > 0 { version.pinFlights(at:0.5) }
            if mask==3 {
                XCTAssertTrue(version.pinSensor(at:0.35))
                var f=try XCTUnwrap(CutoffFit(version.receiver))
                XCTAssertTrue(f.test(18))
                XCTAssertTrue(f.test(17))
                version.thirdLamp=f
                XCTAssertTrue(version.report.contains("Third lamp"))
            }
            let read=FieldReportSheet(lab:version,copied:mask==1,copy:{ XCTFail("Preview cannot copy") },log:mask==2)
            try capture(read,size:CGSize(width:650,height:520),name:"Summary-\(mask)")
            try captureReport(version,"Violet-Report-\(mask)")
        }
    }

    @MainActor
    func testPulseNotebookWindows() throws {
        var lab=DarkMeter(emitter:.a)
        for (i,light) in [DarkMeter.Lamp.bright,.ultraviolet,.blue].enumerated() {
            lab.setLamp(light)
            lab.setVoltage([80,20,0][i])
            lab.pulse()
            let page=PulseNotebook(lab:lab,selected:i+1,pin:{_,_ in},close:{})
            try capture(page,size:CGSize(width:806,height:544),name:"Pulse-Comparison-\(i)")
        }
        XCTAssertTrue(lab.pinPulses(0,3))
        lab.diagnose(.a)
        for v in 1...39 { lab.setVoltage(v); lab.pulse() }
        lab.setVoltage(40);lab.pulse()
        try capture(PulseNotebook(lab:lab,selected:3,pin:{_,_ in},close:{}),
                    size:CGSize(width:806,height:544),name:"Pulse-Long-History")
        try captureReport(lab,"Pulse-Report")
    }

    func testScanLedgerOnlyUsesMeasuredRows() throws {
        for wavelength in Beacon.wavelengths {
            for a in Beacon.singleSlots {
                for b in Beacon.singleSlots where b>a {
                    var receiver=Beacon(wavelength:wavelength,slots:[a,b])
                    for t in [80,39,40,50,55] {
                        receiver.move(t)
                        XCTAssertTrue(receiver.scan())
                        let map=ScanLedger(receiver)
                        XCTAssertEqual(map.active,t)
                        XCTAssertEqual(map.rows,receiver.scans.sorted { $0.ticks < $1.ticks })
                        XCTAssertTrue(map.canReplay)
                        for column in map.columns {
                            let i=column.id
                            let low=receiver.scans.filter { $0.counts[i] != 0 }.map(\.ticks).max()
                            let high=receiver.scans.filter { $0.counts[i] == 0 }.map(\.ticks).min()
                            XCTAssertEqual(map.bounds(of:i),[low,high].compactMap { $0 })
                            if map.rows.count < 3 && column.photons==1 {
                                XCTAssertEqual(column.source,.unknown)
                            }
                        }
                        XCTAssertTrue(map.bounds(of:-1).isEmpty)
                        XCTAssertTrue(map.bounds(of:8).isEmpty)
                    }
                    let map=ScanLedger(receiver)
                    XCTAssertEqual(map.transition(a),"24 untested ticks inside")
                    XCTAssertEqual(map.transition(1),"One tick apart")
                }
            }
        }
    }
    func testVoltageTraceNeverInventsASample() {
        var receiver=Beacon(wavelength:430,slots:[0,6])
        let empty=ScanLedger(receiver)
        XCTAssertNil(empty.nearest(to:0))
        XCTAssertNil(empty.adjacent(to:nil,forward:true))
        var tested=Set<Int>()
        for setting in [39,75,56,10,38,80,0,65,40,41,59,58] {
            receiver.move(setting)
            XCTAssertTrue(receiver.scan())
            tested.insert(setting)
            let ledger=ScanLedger(receiver)
            XCTAssertEqual(ledger.adjacent(to:nil,forward:true),tested.min())
            XCTAssertEqual(ledger.adjacent(to:nil,forward:false),tested.max())
            XCTAssertNil(ledger.nearest(to:.nan))
            for i in -4...84 {
                let high=tested.filter { $0>i }.min() ?? tested.max()
                let low=tested.filter { $0<i }.max() ?? tested.min()
                XCTAssertEqual(ledger.adjacent(to:i,forward:true),high)
                XCTAssertEqual(ledger.adjacent(to:i,forward:false),low)
                for f in [0.0,0.25,0.5,0.75] {
                    let p=Double(i)+f
                    let nearest=tested.sorted {
                        (abs(Double($0)-p),$0) < (abs(Double($1)-p),$1)
                    }.first
                    XCTAssertEqual(ledger.nearest(to:p),nearest)
                }
            }
        }
    }

    @MainActor
    func testScanMapUsesMeasuredLimits() throws {
        var receiver=Beacon(wavelength:430,slots:[0,6])
        receiver.inspect(6)
        func check(_ name:String) throws {
            let map=ScanMap(receiver:receiver,close:{ _ in XCTFail("Replay needs a click") })
            try capture(map,size:CGSize(width:682,height:536),name:"ScanMap-"+name)
        }
        for t in [39,80] { receiver.move(t);receiver.scan() }
        try check("Unknown")
        for t in [40,72,48,56] { receiver.move(t);receiver.scan() }
        try check("Measured")
        for t in 0...80 where t != 59 { receiver.move(t);receiver.scan() }
        XCTAssertEqual(receiver.scans.count,80)
        try check("Dense")
        receiver.move(59)
        XCTAssertTrue(receiver.scan())
        let ledger=ScanLedger(receiver)
        XCTAssertFalse(ledger.canReplay)
        XCTAssertEqual(ledger.bounds(of:0),[58,59])
        XCTAssertEqual(ledger.rows.count,81)
        try check("Completed")
    }
}

extension ThresholdTests {
    func testMessageUsesOnlyConfirmedResponses() throws {
        for color in Beacon.wavelengths {
            let ceiling=Int((Beam.hc/Double(color)-2.30)*100)
            for left in Beacon.singleSlots {
                for right in Beacon.singleSlots where right>left {
                    var r=Beacon(wavelength:color,slots:[left,right])
                    XCTAssertNil(LightMessage.Calibration(r))
                    for v in [39,40,ceiling,ceiling+1] {
                        r.move(v)
                        XCTAssertTrue(r.scan())
                        XCTAssertNil(LightMessage.Calibration(r))
                    }
                    XCTAssertTrue(r.test())
                    XCTAssertNil(LightMessage.Calibration(r))
                    r.move((40+ceiling)/2)
                    XCTAssertTrue(r.test())
                    let scans=r.scans
                    let cal=try XCTUnwrap(LightMessage.Calibration(r))
                    XCTAssertEqual(cal[.low].ticks,r.stress?.lower.ticks)
                    XCTAssertEqual(cal[.high].ticks,r.stress?.upper.ticks)
                    XCTAssertEqual(cal[.blue].ticks,39)
                    XCTAssertEqual(cal[.dark].ticks,ceiling+1)
                    var draft=LightMessage()
                    for amount in [false,true] {
                        draft.bright=amount
                        for i in 0..<64 {
                            draft.replace(with:1<<i)
                            let leak=draft.frame(cal,at:.blue)
                            XCTAssertEqual(leak.received,.max)
                            XCTAssertEqual(leak.electrons,amount ? 316 : 64)
                            for stop in [LightMessage.Stop.low,.high] {
                                let view=draft.frame(cal,at:stop)
                                XCTAssertEqual(view.received,UInt64(1)<<i)
                                XCTAssertEqual(view.electrons,1)
                            }
                            XCTAssertEqual(draft.frame(cal,at:.dark).received,0)
                        }
                    }
                    XCTAssertEqual(r.scans,scans)
                }
            }
        }
    }

    func testMessageStrokesAndEdges() throws {
        var d=LightMessage()
        d.replace(with:0)
        var stroke=try XCTUnwrap(d.begin(0))
        d.drag(&stroke,to:63)
        XCTAssertEqual(d.ink,0x8040201008040201)
        d.drag(&stroke,to:0)
        XCTAssertEqual(d.ink.nonzeroBitCount,8)
        d.drag(&stroke,to:74)
        XCTAssertEqual(d.cursor,0)
        stroke=try XCTUnwrap(d.begin(63))
        d.drag(&stroke,to:0)
        XCTAssertEqual(d.ink,0)
        d.restore()
        XCTAssertEqual(d.ink,0x8040201008040201)
        d.restore()
        XCTAssertEqual(d.ink,0)
        d.restore()
        XCTAssertEqual(d.ink,LightMessage.heart)
        XCTAssertNil(d.begin(-1))
        XCTAssertNil(d.begin(64))
        d.select(63);d.move(1,1)
        XCTAssertEqual(d.cursor,63)
        d.move(-1,-1)
        XCTAssertEqual(d.cursor,54)
        for i in 0..<64 {
            XCTAssertEqual(LightMessage.cell(x:Double(i%8)*30.75,y:Double(i/8)*30.75,size:246),i)
        }
        XCTAssertNil(LightMessage.cell(x:246,y:0,size:246))
        XCTAssertNil(LightMessage.cell(x:1,y:-1,size:246))
        XCTAssertNil(LightMessage.cell(x:.nan,y:0,size:246))
    }

    @MainActor
    func testMessageSheetAndPinnedReport() throws {
        var lab=DarkMeter(emitter:.b)
        lab.receiver=Beacon(wavelength:410,slots:[2,6])
        lab.setVoltage(0);lab.pulse();lab.diagnose(.b)
        for t in [40,39] { lab.setVoltage(t);lab.pulse() }
        XCTAssertFalse(lab.pinMessage())
        lab.predict(false)
        for t in [39,40,72,73] { lab.receiver.move(t);XCTAssertTrue(lab.receiver.scan()) }
        lab.receiver.move(56)
        XCTAssertTrue(lab.receiver.test())
        let calibration=try XCTUnwrap(LightMessage.Calibration(lab.receiver))
        for stage in LightMessage.Stop.allCases {
            lab.message.stop=stage
            lab.message.bright=stage == .high
            let view=MessageView(draft:.constant(lab.message),data:calibration,pinned:lab.messageNote,pin:{},close:{})
            try capture(view,size:CGSize(width:792,height:532),name:"Picture-\(stage.rawValue)")
            XCTAssertEqual(lab.pinMessage(),stage == .low || stage == .high)
        }
        let record=try XCTUnwrap(lab.messageNote)
        XCTAssertEqual(record.frames.map(\.lit),[64,lab.message.ink.nonzeroBitCount,lab.message.ink.nonzeroBitCount,0])
        let saved=lab.report
        XCTAssertTrue(saved.contains(record.summary))
        XCTAssertEqual(record.pixels.count,8)
        lab.message.stop = .low
        for ink in [UInt64(0),.max,LightMessage.wave] {
            lab.message.replace(with:ink)
            XCTAssertEqual(lab.report,saved)
            let view=MessageView(draft:.constant(lab.message),data:calibration,pinned:lab.messageNote,pin:{},close:{})
            try capture(view,size:CGSize(width:792,height:532),name:"Paint-\(ink.nonzeroBitCount)")
            if !lab.message.mixed { XCTAssertFalse(lab.pinMessage()) }
        }
        try captureReport(lab,"MessageCard")
        XCTAssertTrue(lab.pinMessage())
        XCTAssertNotEqual(lab.report,saved)
    }
}

extension ThresholdTests {
    @MainActor
    func testLightRasterStartsStopsAndTracesIndividualPixels() throws {
        var r=Beacon(wavelength:410,slots:[2,6])
        for t in [39,40,72,73] { r.move(t);XCTAssertTrue(r.scan()) }
        r.move(56)
        XCTAssertTrue(r.test())
        let data=try XCTUnwrap(LightMessage.Calibration(r))
        var d=LightMessage()
        d.bright=true
        for stop in LightMessage.Stop.allCases {
            d.stop=stop
            let f=d.frame(data)
            var sweep=LightMessage.Sweep()
            XCTAssertEqual(sweep.mask,UInt64.max)
            XCTAssertEqual(f.electrons(through:sweep),f.electrons)
            sweep.toggle(manual:false)
            var total=0
            for i in 0...63 {
                let n=d.painted(i) ? f.row.violet : f.row.bright
                total+=n
                XCTAssertTrue(f.probe(i).hasSuffix("→ \(n) e⁻"))
                XCTAssertEqual(sweep.cursor,i)
                XCTAssertEqual(sweep.mask.nonzeroBitCount,i+1)
                if i==25 {
                    sweep.toggle(manual:false)
                    sweep.advance()
                    XCTAssertEqual(sweep.cursor,i)
                    XCTAssertFalse(sweep.running)
                    let v=MessageView(draft:.constant(d),data:data,pinned:nil,pin:{},close:{},sweep:sweep)
                    try capture(v,size:CGSize(width:792,height:532),name:"Raster-\(stop.rawValue)")
                    sweep.toggle(manual:false)
                }
                XCTAssertEqual(f.electrons(through:sweep),total)
                sweep.advance()
            }
            XCTAssertNil(sweep.cursor)
            XCTAssertFalse(sweep.running)
            XCTAssertEqual(f.electrons,total)
            for row in 1...8 {
                sweep.toggle(manual:true)
                XCTAssertFalse(sweep.running)
                XCTAssertEqual(sweep.shown,8*row)
            }
            sweep.toggle(manual:true)
            XCTAssertNil(sweep.cursor)
        }
    }
}

extension ThresholdTests {
    func testReceiverCursorCanSeekBackAndResumeWithoutAddingElectrons() throws {
        var beacon=Beacon(wavelength:410,slots:[2,6])
        for t in [39,40,72,73] { beacon.move(t);XCTAssertTrue(beacon.scan()) }
        beacon.move(56)
        XCTAssertTrue(beacon.test())
        let data=try XCTUnwrap(LightMessage.Calibration(beacon))
        var draft=LightMessage()
        draft.bright=true
        draft.replace(with:LightMessage.wave)
        let frame=draft.frame(data)
        XCTAssertEqual(frame.spokenProbe(0),"Column A, row 1. Blue, five photons. Lit. 5 electrons collected.")
        XCTAssertTrue(frame.spokenProbe(9).hasSuffix("Violet, one photon. Lit. One electron collected."))
        XCTAssertTrue(draft.frame(data,at:.dark).spokenProbe(63).hasSuffix("Dark. No electrons collected."))
        XCTAssertEqual(frame.spokenProbe(64),"")
        var shutter=LightMessage.Sweep()
        shutter.inspect(22)
        XCTAssertNil(shutter.cursor)
        shutter.toggle(manual:false)
        for i in (0...63).reversed() {
            shutter.inspect(i)
            XCTAssertEqual(shutter.cursor,i)
            XCTAssertFalse(shutter.running)
            XCTAssertEqual(shutter.complete,i==63)
            let expected=(0...i).reduce(0) { $0 + (draft.painted($1) ? 1 : 5) }
            XCTAssertEqual(frame.electrons(through:shutter),expected)
            shutter.inspect(-1)
            shutter.inspect(64)
            shutter.advance()
            XCTAssertEqual(shutter.cursor,i)
            shutter.toggle(manual:false)
            XCTAssertTrue(shutter.running)
            shutter.advance()
            XCTAssertEqual(shutter.cursor,i==63 ? 1 : i+1)
        }
        shutter.inspect(37)
        shutter.toggle(manual:true)
        XCTAssertEqual(shutter.cursor,47)
        shutter.inspect(62)
        shutter.toggle(manual:true)
        XCTAssertTrue(shutter.complete)
        XCTAssertEqual(frame.electrons(through:shutter),frame.electrons)
    }
}

extension ThresholdTests {
    func testSupplyBandTracksBothLimitsWithoutShiftingTheGrabPoint() throws {
        var tested=0
        for wave in Beacon.wavelengths {
            var r=Beacon(wavelength:wave,slots:[0,5])
            let top=Int((Beam.hc/Double(wave)-2.30)*100)
            for tick in [39,40,top,top+1] {
                XCTAssertNil(r.supply)
                r.move(tick)
                XCTAssertTrue(r.scan())
            }
            let d=(top-40)/2
            let saved=r.scans
            for center in d...(80-d) {
                var attempt=r
                attempt.move(center)
                let band=try XCTUnwrap(attempt.supply)
                XCTAssertEqual(band.span,40...top)
                XCTAssertEqual(band.low,center-d)
                XCTAssertEqual(band.high,center+d)
                XCTAssertTrue(band.reading.contains(DarkMeter.volts(center)))
                XCTAssertTrue(band.reading.contains(band.endpoints))
                for point in [band.low,center,band.high] {
                    let x=Double(point)
                    for delta in [-110,-6,0,1,21,110] {
                        XCTAssertEqual(band.shifted(start:x,now:x+Double(delta)),min(80-d,max(d,center+delta)))
                    }
                }
                XCTAssertEqual(band.shifted(start:.nan,now:50),center)
                XCTAssertEqual(band.shifted(start:20,now:.infinity),center)
                for stop in [0,80] where stop<band.low || stop>band.high {
                    XCTAssertEqual(band.shifted(start:Double(stop),now:Double(stop)),stop==0 ? d : 80-d)
                }
                XCTAssertNil(attempt.stress)
                XCTAssertEqual(saved,attempt.scans)
                XCTAssertTrue(attempt.test())
                XCTAssertEqual(attempt.stress?.lower.ticks,band.low)
                XCTAssertEqual(attempt.stress?.upper.ticks,band.high)
                XCTAssertEqual(attempt.step == .finished,band.low>=40 && band.high<=top)
                tested+=1
            }
        }
        XCTAssertGreaterThan(tested,140)
    }

    func testOnePixelAndOneElectronRemainSingular() throws {
        var r=Beacon(wavelength:410,slots:[2,6])
        for tick in [39,40,72,73] { r.move(tick);XCTAssertTrue(r.scan()) }
        r.move(56)
        XCTAssertTrue(r.test())
        let data=try XCTUnwrap(LightMessage.Calibration(r))
        var source=LightMessage()
        source.stop = .low
        source.replace(with:1)
        var read=LightMessage.Sweep()
        read.toggle(manual:false)
        XCTAssertEqual(source.frame(data).spokenProgress(read),"1 of 1 pixel lit. 1 electron.")
        read.advance()
        XCTAssertEqual(source.frame(data).spokenProgress(read),"1 of 2 pixels lit. 1 electron.")
        let lines=try XCTUnwrap(source.snapshot(data)).summary
        XCTAssertTrue(lines.contains("1 violet pixel at 410 nm"))
        XCTAssertTrue(lines.contains("1 lit · 1 electron\n"))
        XCTAssertTrue(lines.contains("0 lit · 0 electrons"))
        source.replace(with:UInt64.max-1)
        XCTAssertTrue(try XCTUnwrap(source.snapshot(data)).summary.contains("1 blue pixel at 460 nm"))
    }
}


extension ThresholdTests {
    func testBrassHandlesStayOnAllVoltageDetents() throws {
        let cameras:[BenchCamera]=[BenchCamera(),.section,.detail,
            .init(yaw:-42,elevation:-15),.init(yaw:42,elevation:24)]
        for size in [CGSize(width:390,height:74),CGSize(width:625,height:145),CGSize(width:820,height:224)] {
            for camera in cameras {
                let rail=BrakeRail(view:.init(size,camera))
                XCTAssertNil(rail.grab(CGPoint(x:0,y:0),at:40))
                let start=rail.contact(34)
                let grip=try XCTUnwrap(rail.grab(CGPoint(x:start.x-5,y:start.y+6),at:34))
                for tick in 0...80 {
                    let q=rail.contact(tick)
                    XCTAssertTrue(CGRect(origin:.zero,size:size).contains(q))
                    XCTAssertEqual(grip.tick(CGPoint(x:q.x-5,y:q.y+6)),tick)
                    if tick>0 { XCTAssertLessThan(rail.contact(tick-1).x,q.x) }
                }
                let jump=try XCTUnwrap(rail.grab(rail.contact(0),at:80))
                XCTAssertEqual(jump.tick(rail.contact(0)),0)
                XCTAssertEqual(jump.tick(rail.contact(80)),80)
                XCTAssertEqual(rail.contact(-1),rail.contact(0))
                XCTAssertEqual(rail.contact(82),rail.contact(80))
            }
        }
    }

    func testCarriageDoesNotFireOrIdentifyAnUnknownSample() {
        for source in DarkMeter.Channel.allCases {
            for lamp in DarkMeter.Lamp.allCases {
                var lab=DarkMeter(emitter:source)
                lab.setLamp(lamp)
                let sealed=lab.shots
                for tick in -2...82 {
                    lab.slideBrake(to:tick)
                    XCTAssertEqual(lab.dial.ticks,min(80,max(0,tick)))
                    XCTAssertEqual(lab.dial.lamp,lamp)
                    XCTAssertEqual(lab.shots,sealed)
                    for c in DarkMeter.Channel.allCases {
                        let tube=lab.tube(c)
                        XCTAssertNil(tube.metal)
                        XCTAssertNil(tube.outcome)
                        XCTAssertNil(tube.flight)
                        if tube.setting != .init() {
                            XCTAssertNil(tube.measured)
                            XCTAssertFalse(tube.active)
                            XCTAssertEqual(tube.state,"Unmeasured")
                        }
                    }
                }
            }
        }
    }

    func testReplayDetentsUseOnlyTheRecordedPair() {
        for source in DarkMeter.Channel.allCases {
            var lab=DarkMeter(emitter:source)
            lab.setLamp(.ultraviolet)
            lab.slideBrake(to:48)
            XCTAssertTrue(lab.pulse())
            lab.setLamp(.bright)
            lab.slideBrake(to:0)
            XCTAssertTrue(lab.pulse())
            XCTAssertEqual(lab.stage,.investigate)
            lab.setLamp(.blue)
            XCTAssertTrue(lab.pulse())
            let history=lab.shots
            XCTAssertEqual(lab.stage,.explain)
            XCTAssertEqual(lab.dial.ticks,0)
            for tick in [0,36,40,42,38,41] { lab.slideBrake(to:tick) }
            XCTAssertEqual(lab.replayCount,0)
            for tick in [43,45,80,80,79,46,41,39,38] { lab.slideBrake(to:tick) }
            XCTAssertEqual(lab.replayCount,1)
            XCTAssertEqual(lab.current,history.first)
            XCTAssertEqual(lab.dial,.init())
            lab.slideBrake(to:37)
            XCTAssertEqual(lab.replayCount,2)
            XCTAssertEqual(lab.current,history.last)
            XCTAssertEqual(lab.shots,history)
            lab.diagnose(source == .a ? .b:.a)
            XCTAssertFalse(lab.opened)
            lab.slideBrake(to:80)
            XCTAssertEqual(lab.replayCount,3)
            lab.diagnose(source)
            XCTAssertTrue(lab.opened)
            lab.slideBrake(to:0)
            XCTAssertEqual(lab.dial,.init())
            XCTAssertEqual(lab.replayCount,3)
            XCTAssertEqual(lab.shots,history)
        }
    }

    @MainActor
    func testBrakeReelAtNarrowAndDefaultSize() throws {
        var lab=DarkMeter(emitter:.b)
        for index in 0...4 {
            switch index {
            case 1: lab.slideBrake(to:23)
            case 2: lab.slideBrake(to:0); _=lab.pulse()
            case 3: lab.slideBrake(to:80)
            case 4: lab.diagnose(.a)
            default: break
            }
            for size in [CGSize(width:900,height:610),CGSize(width:1130,height:730)] {
                let screen=LabView(mode:.dark,detector:lab)
                    .frame(width:size.width,height:size.height).preferredColorScheme(.dark)
                try capture(screen,size:size,name:"Brake-\(index)-\(Int(size.width))")
            }
        }
    }
}

extension ThresholdTests {
    @MainActor
    func testStaticHousingDoesNotDependOnPulseOrBrakePosition() throws {
        let size=CGSize(width:615,height:127)
        func key(_ lab:DarkMeter,_ channel:DarkMeter.Channel) -> VacuumTube.Housing {
            VacuumTube.Housing(tube:lab.tube(channel),camera:.section,size:size)
        }
        for emitter in DarkMeter.Channel.allCases {
            var lab=DarkMeter(emitter:emitter)
            let sealed=key(lab,.a)
            XCTAssertEqual(sealed,key(lab,.b))
            for tick in 0...80 {
                lab.slideBrake(to:tick)
                for channel in DarkMeter.Channel.allCases { XCTAssertEqual(sealed,key(lab,channel)) }
            }
            lab.setLamp(.bright)
            XCTAssertEqual(sealed,key(lab,.a))
            lab.setLamp(.ultraviolet)
            XCTAssertNotEqual(sealed,key(lab,.a))
            lab.setLamp(.blue)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            XCTAssertEqual(sealed,key(lab,emitter))
            lab.diagnose(emitter)
            let open=key(lab,emitter)
            XCTAssertNotEqual(open,sealed)
            XCTAssertNotEqual(key(lab,.a),key(lab,.b))
            for tick in 0...80 {
                lab.setVoltage(tick)
                XCTAssertEqual(open,key(lab,emitter))
                lab.inspect(at:tick)
                XCTAssertEqual(open,key(lab,emitter))
            }
            XCTAssertNotEqual(open,VacuumTube.Housing(tube:lab.tube(emitter),camera:.detail,size:size))
            XCTAssertNotEqual(open,VacuumTube.Housing(tube:lab.tube(emitter),camera:.section,size:.init(width:640,height:130)))
        }
    }
}

extension ThresholdTests {
    func testGrabARecordedElectronWithoutOpeningTheTimeline() throws {
        for emitter in [DarkMeter.Channel.a,.b] {
            let other:DarkMeter.Channel=emitter == .a ? .b : .a
            var lab=DarkMeter(emitter:emitter)
            let angle=BenchProjection(CGSize(width:630,height:132),BenchCamera())
            let p=angle.screen(InstrumentPoint(0))
            func denied(_ tube: DarkMeter.Tube) {
                XCTAssertNil(FlightDrag.catchFlight(at:p,tube:tube,phase:0.2,aperture:1,cursor:nil,view:angle))
            }
            denied(lab.tube(emitter))
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            denied(lab.tube(emitter))
            lab.diagnose(other)
            denied(lab.tube(emitter))
            lab.diagnose(emitter)
            denied(lab.tube(other))
            lab.setVoltage(42)
            denied(lab.tube(emitter))
            for ticks in [80,0] {
                lab.setVoltage(ticks)
                let tube=lab.tube(emitter)
                let flight=try XCTUnwrap(tube.flight)
                for camera in [BenchCamera(),.section,.detail,
                               BenchCamera(yaw:42,elevation:24),BenchCamera(yaw:-42,elevation:-15)] {
                    let view=BenchProjection(CGSize(width:465,height:85),camera)
                    func point(_ n:Int) -> CGPoint { FlightDrag.head(n,flight,view) }
                    func grab(_ q:CGPoint,_ phase:Double,_ aperture:Double=1) -> FlightDrag? {
                        FlightDrag.catchFlight(at:q,tube:tube,phase:phase,aperture:aperture,cursor:nil,view:view)
                    }
                    XCTAssertNil(grab(point(0),0,0.90))
                    XCTAssertNil(grab(point(0),.nan))
                    XCTAssertNil(grab(CGPoint(x:1,y:1),0))
                    for step in 0...100 {
                        let q=point(step)
                        var catching=try XCTUnwrap(grab(q,Double(step)/128))
                        let frame=catching.seek(q)
                        XCTAssertEqual(frame,step)
                        lab.inspect(at:frame)
                        XCTAssertEqual(lab.shots.count,2)
                        XCTAssertEqual(lab.dial.ticks,ticks)
                    }
                    let q=point(24)
                    var click=try XCTUnwrap(grab(q,0))
                    XCTAssertEqual(click.seek(q),24)
                    var back=try XCTUnwrap(grab(q,0.98))
                    XCTAssertEqual(back.seek(q),ticks==0 ? 24:76)
                    var parked=try XCTUnwrap(grab(point(100),0.97))
                    XCTAssertEqual(parked.seek(point(100)),100)
                    lab.inspect(at:nil)
                }
            }
        }
    }
}

// The sensing plane is a model probe, not a new exposure. Verify the
// measured pair, the independent roots and the words a reader relies on.
extension ThresholdTests {
    private func sensorRig(_ high: Int, low: Int = 0, emitter: DarkMeter.Channel = .a) -> DarkMeter {
        var lab=DarkMeter(emitter:emitter)
        if low>0 { lab.setVoltage(low);lab.pulse() }
        if high<80 { lab.setVoltage(high);lab.pulse() }
        lab.setVoltage(0)
        lab.pulse()
        lab.diagnose(emitter)
        lab.setVoltage(high)
        return lab
    }

    func testSensorDetentsStraddleAllFortyOneTurns() throws {
        let energy=1239.841984/460-2.30
        let examples=[59:"67.0015%",61:"64.8047%",66:"59.8953%",67:"59.0013%",72:"54.9040%"]
        var crossings=0,misses=0,ties=[Int]()
        for ticks in 40...80 {
            let lab=sensorRig(ticks)
            let pair=try XCTUnwrap(lab.sensorPair)
            let turn=energy/(Double(ticks)/100)
            XCTAssertEqual(pair.turn,turn,accuracy:1e-14)
            let exact=FlightProbe(flight:pair.returning,position:turn)
            XCTAssertEqual(exact.reading,.tangent)
            XCTAssertTrue(exact.location.contains("at the turn"))
            XCTAssertEqual(exact.positionText,exact.turnText)
            let left=exact.adjacent(forward:false),right=exact.adjacent(forward:true)
            XCTAssertLessThan(left,turn)
            XCTAssertGreaterThan(right,turn)
            XCTAssertEqual(right-left,0.001,accuracy:1e-13)
            let nearest=Int((turn*1000).rounded())
            for j in (nearest-1)...(nearest+1) {
                let x=Double(j)/1000
                let probe=FlightProbe(flight:pair.returning,position:x)
                let note=GateComparison(pair:pair,position:x)
                XCTAssertNotEqual(probe.positionText,probe.turnText)
                XCTAssertEqual(note.sensor.location,probe.location)
                XCTAssertTrue(note.summary.contains(probe.location))
                XCTAssertTrue(note.heading.contains(probe.positionText))
                XCTAssertEqual(note.rows[1].reading,probe.reading)
                XCTAssertEqual(probe.adjacent(forward:true),Double(j+1)/1000)
                XCTAssertEqual(probe.adjacent(forward:false),Double(j-1)/1000)
                if j==nearest {
                    if x<turn { crossings+=1 } else { misses+=1 }
                    if Flight.positionText(x)==Flight.positionText(turn) { ties.append(ticks) }
                    if let printed=examples[ticks] {
                        XCTAssertEqual(probe.turnText,printed)
                        XCTAssertTrue(note.summary.contains(printed))
                    }
                }
                if x>turn {
                    XCTAssertEqual(probe.reading,.beyond)
                    XCTAssertTrue(probe.location.contains("beyond"))
                    XCTAssertTrue(note.rows[1].times.isEmpty)
                } else {
                    guard case let .pair(a,b)=probe.reading else { return XCTFail("Missing contacts at \(ticks), \(x)") }
                    let span=sqrt(1-x/turn)
                    XCTAssertEqual(a,(1-span)/2,accuracy:2e-13)
                    XCTAssertEqual(b,(1+span)/2,accuracy:2e-13)
                    XCTAssertTrue(probe.location.contains("before"))
                    XCTAssertTrue(note.summary.contains("Outward"))
                    XCTAssertTrue(note.summary.contains("Return"))
                    let track=SensorTrack(reading:probe.reading)
                    XCTAssertEqual(try XCTUnwrap(track.interval),span,accuracy:2e-13)
                    XCTAssertNotEqual(track.clock.label(a),track.clock.label(b))
                    XCTAssertEqual(track.events(at:track.onsets[0]),1)
                    XCTAssertEqual(track.events(at:track.onsets[1]),2)
                    XCTAssertEqual(track.positionInTime(at:track.onsets[1],reduceMotion:true),b)
                    if examples[ticks] != nil && j==nearest {
                        XCTAssertTrue(track.playbackHint.contains("Out and Back"))
                    }
                }
            }
            XCTAssertEqual(FlightProbe(flight:pair.returning,position:turn+1e-10).reading,.beyond)
            XCTAssertEqual(FlightProbe(flight:pair.returning,position:turn-1e-10).reading.times.count,2)
        }
        XCTAssertEqual(crossings,24)
        XCTAssertEqual(misses,17)
        XCTAssertEqual(ties,examples.keys.sorted())
    }

    func testSensorKeepsCapturedPositionsAndPasses() throws {
        for high in 40...80 {
            let flight=Flight(energy:FlightPair.kinetic,barrier:Double(high)/100)
            for percent in 1...49 {
                let t=Double(percent)/100,index=flight.position(t)
                let out=try XCTUnwrap(FlightProbe.Trace(flight:flight,position:index,time:t))
                let back=try XCTUnwrap(FlightProbe.Trace(flight:flight,position:index,time:1-t))
                XCTAssertEqual(out.position,index)
                XCTAssertEqual(back.position,index)
                let times=FlightProbe(flight:flight,position:index).reading.times
                XCTAssertEqual(times[0],out.time,accuracy:1e-12)
                XCTAssertEqual(times[1],back.time,accuracy:1e-12)
            }
        }
        var lab=sensorRig(80,emitter:.b)
        let pair=try XCTUnwrap(lab.sensorPair),flight=pair.returning
        XCTAssertTrue(lab.pinSensor(at:0.35))
        let original=lab.sensorNote,shots=lab.shots
        let x=flight.position(0.75)
        let exact=try XCTUnwrap(FlightProbe.Trace(flight:flight,position:x,time:0.75))
        let probe=FlightProbe(flight:flight,position:exact.position)
        XCTAssertEqual(probe.positionText,"37.0602%")
        XCTAssertEqual(probe.reading.times[0],0.25,accuracy:1e-13)
        XCTAssertEqual(probe.reading.times[1],0.75,accuracy:1e-13)
        XCTAssertEqual(probe.adjacent(forward:false),0.370)
        XCTAssertEqual(probe.adjacent(forward:true),0.371)
        XCTAssertNil(FlightProbe.Trace(flight:flight,position:0.371,time:0.75))
        XCTAssertNil(FlightProbe.Trace(flight:flight,position:x,time:.nan))
        XCTAssertNil(FlightProbe.Trace(flight:flight,position:nil))
        XCTAssertNil(FlightProbe.Trace(flight:flight,position:0))
        XCTAssertNil(FlightProbe.Trace(flight:flight,position:.infinity))
        XCTAssertNil(FlightProbe.Trace(flight:flight,position:pair.turn+1e-8))
        for camera in [BenchCamera(),.section,.detail] {
            let view=BenchProjection(CGSize(width:715,height:150),camera)
            let p=view.screen(InstrumentPoint(FlightProbe.coordinate(x))).x
            XCTAssertEqual(probe.dragged(from:p,to:p,in:view),x)
            let q=view.screen(InstrumentPoint(FlightProbe.coordinate(0.4))).x
            XCTAssertEqual(probe.dragged(from:p,to:q,in:view),0.4)
        }
        XCTAssertEqual(lab.sensorNote,original)
        XCTAssertTrue(lab.pinSensor(at:x))
        let pinned=try XCTUnwrap(lab.sensorNote)
        XCTAssertEqual(pinned.position,x)
        XCTAssertTrue(lab.report.contains(pinned.summary))
        XCTAssertTrue(pinned.summary.contains("Outward 25.00%"))
        XCTAssertTrue(pinned.summary.contains("Return 75.00%"))
        XCTAssertEqual(lab.shots,shots)
    }

    func testSharedSensorSeparatesNearSimultaneousContacts() throws {
        for low in 0...39 {
            for high in 40...80 {
                let lab=sensorRig(high,low:low)
                let pair=try XCTUnwrap(lab.sensorPair)
                let note=GateComparison(pair:pair,position:0.01)
                let rows=note.rows
                let first=rows[0].times[0],next=rows[1].times[0]
                XCTAssertLessThan(first,next)
                XCTAssertNotEqual(rows[0].clock.label(first),rows[1].clock.label(next))
                XCTAssertTrue(note.comparison.contains(SensorTrack.Clock.spacing(next-first)))
                XCTAssertEqual(pair.sample(first).firstPosition,0.01,accuracy:1e-12)
                XCTAssertEqual(pair.sample(next).secondPosition,0.01,accuracy:1e-12)
                let a=FlightPair.Note(pair:pair,time:0.499)
                let b=FlightPair.Note(pair:pair,time:0.5)
                let c=FlightPair.Note(pair:pair,time:0.501)
                XCTAssertEqual(a.secondPositionText,c.secondPositionText)
                XCTAssertNotEqual(a.secondPositionText,b.secondPositionText)
                XCTAssertTrue(a.summary.contains("Outward"))
                XCTAssertTrue(b.summary.contains("Turning"))
                XCTAssertTrue(c.summary.contains("Returning"))
                if high==40 && low==39 {
                    XCTAssertEqual(rows[0].clock.label(first),"0.25359%")
                    XCTAssertEqual(rows[1].clock.label(next),"0.25361%")
                }
            }
        }
    }

    /// Exercise real SwiftUI shortcuts inside this private, unordered
    /// window. Reusing a captured initial coordinate would skip the
    /// nearest mark after T or undo subsequent presses of the same key.
    @MainActor
    func testSensorShortcutsStepFromTheLiveLocation() throws {
        struct Rig: View {
            let flight: Flight
            let trace: FlightProbe.Trace
            let didPlace: (Double,Double?) -> Void
            @State private var position=1.0
            var body: some View {
                let probe=FlightProbe(flight:flight,position:position)
                SensorPositionBar(probe:probe,position:$position,trace:trace) { x,time in
                    position=x
                    didPlace(x,time)
                }
            }
        }
        let pair=try XCTUnwrap(sensorRig(66).sensorPair)
        let flight=pair.returning,x=flight.position(0.75)
        let trace=try XCTUnwrap(FlightProbe.Trace(flight:flight,position:x,time:0.75))
        var observations=[(Double,Double?)]()
        let view=Rig(flight:flight,trace:trace) { observations.append(($0,$1)) }
        _=NSApplication.shared
        let host=NSHostingView(rootView:view.frame(width:748,height:48))
        let window=NSWindow(contentRect:CGRect(x:0,y:0,width:748,height:48),styleMask:.borderless,backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false
        window.contentView=host
        defer { window.close() }
        func update() {
            host.layoutSubtreeIfNeeded()
            window.displayIfNeeded()
            RunLoop.main.run(until:Date().addingTimeInterval(0.05))
        }
        update()
        let steps:[(String,UInt16,Double,Double?)]=[
            ("[",33,0.999,nil),("[",33,0.998,nil),("t",17,pair.turn,0.5),
            ("]",30,0.599,nil),("]",30,0.6,nil),("t",17,pair.turn,0.5),
            ("[",33,0.598,nil),("g",5,x,0.75)
        ]
        for (key,code,expected,time) in steps {
            let event=try XCTUnwrap(NSEvent.keyEvent(with:.keyDown,location:.zero,modifierFlags:[],
                timestamp:0,windowNumber:window.windowNumber,context:nil,characters:key,
                charactersIgnoringModifiers:key,isARepeat:false,keyCode:code))
            XCTAssertTrue(window.performKeyEquivalent(with:event))
            update()
            XCTAssertEqual(observations.last?.0,expected)
            XCTAssertEqual(observations.last?.1,time)
        }
        XCTAssertEqual(observations.count,steps.count)
    }
}

// The decision is about the model, not about collecting another pulse.
// Both emitter assignments and even an early cutoff must tell the same story.
extension ThresholdTests {
    private func unseal(_ source:DarkMeter.Channel = .b, early:Bool = false) -> DarkMeter {
        var lab=DarkMeter(emitter:source)
        if early {
            for n in [39,40] { lab.setVoltage(n); XCTAssertTrue(lab.pulse()) }
        }
        lab.setVoltage(0)
        XCTAssertTrue(lab.pulse())
        XCTAssertNil(lab.turnStep)
        XCTAssertFalse(lab.extendStudy())
        XCTAssertFalse(lab.identifyChange(.direction))
        lab.diagnose(source == .a ? .b : .a)
        XCTAssertNil(lab.turnStep)
        XCTAssertFalse(lab.report.contains("magnesium"))
        lab.diagnose(source)
        XCTAssertEqual(lab.turnStep,.catchGlow)
        XCTAssertEqual(lab.dial,DarkMeter.Setting())
        return lab
    }

    @MainActor
    func testShortCaseCopiesBothFormsWithoutTheReceiver() throws {
        let board = NSPasteboard.withUniqueName()
        defer { board.releaseGlobally() }
        for source in DarkMeter.Channel.allCases {
            var lab = unseal(source)
            board.clearContents()
            XCTAssertTrue(board.setString("Unrelated note", forType:.string))
            let previous = board.changeCount
            XCTAssertFalse(lab.reportAvailable)
            XCTAssertFalse(FieldNote(lab:lab).copy(to:board))
            XCTAssertEqual(board.changeCount, previous)
            XCTAssertEqual(board.string(forType:.string), "Unrelated note")
            lab.inspect(at:25)
            XCTAssertNotNil(lab.swapPass())
            XCTAssertFalse(lab.reportAvailable)
            XCTAssertTrue(lab.identifyChange(.direction))
            XCTAssertEqual(lab.shots.count, 2)
            XCTAssertTrue(lab.reportAvailable)
            XCTAssertTrue(FieldNote(lab:lab).copy(to:board))
            XCTAssertEqual(board.pasteboardItems?.count, 1)
            XCTAssertEqual(board.string(forType:.string),lab.report)
            let image=try XCTUnwrap(NSImage(data:try XCTUnwrap(board.data(forType:.tiff))))
            XCTAssertGreaterThan(image.size.width,500)
            XCTAssertGreaterThan(image.size.height,300)
            let initial=try XCTUnwrap(lab.evidence?.finding)
            XCTAssertTrue(lab.extendStudy())
            XCTAssertTrue(lab.reportAvailable)
            XCTAssertNotNil(lab.checkMeters(with:.ultraviolet))
            XCTAssertTrue(lab.checkedBoth)
            XCTAssertTrue(FieldNote(lab:lab).copy(to:board))
            XCTAssertTrue(lab.report.contains(initial))
            XCTAssertEqual(board.string(forType:.string),lab.report)
        }
    }

    /// The held frame is a stop, not every point reported by a drag.
    func testStoppedTracesMatchOnEitherLeg() throws {
        for source in DarkMeter.Channel.allCases {
            for early in [false,true] {
                let initial=unseal(source,early:early)
                let log=initial.report
                for first in 1...99 where first != 50 {
                    var lab=initial
                    let second=100-first, wrong=second < 99 ? second+1 : 98
                    lab.previewTrace(at:first)
                    XCTAssertTrue(lab.isSeekingPass)
                    XCTAssertNil(lab.passAnchor)
                    lab.finishTrace()
                    XCTAssertEqual(lab.passAnchor,first)
                    XCTAssertNil(lab.comparing)
                    lab.previewTrace(at:second)
                    XCTAssertEqual(lab.scrub,second)
                    XCTAssertNil(lab.comparing)
                    XCTAssertFalse(lab.holdPassHere())
                    XCTAssertNil(lab.replayJump())
                    XCTAssertFalse(lab.identifyChange(.direction))
                    lab.finishTrace(at:wrong)
                    XCTAssertNil(lab.comparing)
                    XCTAssertEqual(lab.passAnchor,first)
                    lab.previewTrace(at:wrong)
                    lab.finishTrace(at:second)
                    let pair=try XCTUnwrap(lab.comparing)
                    XCTAssertEqual(pair.source,source)
                    XCTAssertEqual(pair.out,min(first,second))
                    XCTAssertEqual(pair.back,max(first,second))
                    XCTAssertEqual(lab.turnStep,.decide)
                    XCTAssertEqual(lab.report,log)
                    XCTAssertFalse(lab.identifyChange(.kineticEnergy))
                    lab.previewTrace(at:50)
                    XCTAssertNil(lab.comparing)
                    XCTAssertEqual(lab.passAnchor,first)
                    XCTAssertFalse(lab.identifyChange(.direction))
                    lab.cancelTrace()
                    XCTAssertTrue(lab.reconsider)
                    XCTAssertEqual(lab.comparing,pair)
                    XCTAssertEqual(lab.scrub,second)
                    XCTAssertTrue(lab.identifyChange(.direction))
                    let saved=lab.report
                    lab.inspect(at:63)
                    _=lab.replayJump()
                    XCTAssertEqual(lab.scrub,37)
                    XCTAssertEqual(lab.evidence,pair)
                    XCTAssertNil(lab.passAnchor)
                    XCTAssertFalse(lab.holdPassHere())
                    XCTAssertEqual(lab.report,saved)
                    XCTAssertEqual(lab.interval,initial.interval)
                    XCTAssertEqual(lab.shots,initial.shots)
                }
            }
        }
    }

    func testPhysicalDragAndDiscreteControlsFindTheSameSpot() throws {
        for source in DarkMeter.Channel.allCases {
            let initial=unseal(source)
            let flight=try XCTUnwrap(initial.tube(source).flight)
            for camera in [BenchCamera(),.section,.detail] {
                let view=BenchProjection(CGSize(width:458,height:85),camera)
                func head(_ t:Int) -> CGPoint { FlightDrag.head(t,flight,view) }
                for first in [1,25,37,49,51,63,75,99] {
                    var lab=initial
                    let other=100-first, strideBy=first<50 ? 1 : -1
                    lab.inspect(at:first)
                    var drag=try XCTUnwrap(FlightDrag(head(first),percent:first,flight:flight,projection:view))
                    for t in stride(from:first,through:other,by:strideBy) {
                        lab.previewTrace(at:drag.seek(head(t)))
                        XCTAssertEqual(lab.scrub,t)
                        XCTAssertNil(lab.comparing)
                    }
                    lab.finishTrace()
                    let pair=try XCTUnwrap(lab.comparing)
                    var keys=initial
                    for t in stride(from:first,through:other,by:strideBy) {
                        keys.inspect(at:t)
                        XCTAssertEqual(keys.passAnchor,first)
                        if t != other { XCTAssertNil(keys.comparing) }
                    }
                    XCTAssertEqual(keys.comparing,pair)
                    XCTAssertNotNil(keys.replayJump())
                    XCTAssertEqual(keys.scrub,first)
                    XCTAssertEqual(keys.comparing,pair)
                    XCTAssertEqual(keys.report,initial.report)
                }
            }
        }
    }

    func testHeldPointCanMoveWithoutChangingTheSavedAnswer() throws {
        var lab=unseal(.a)
        let original=lab.shots
        for t in 1...99 { lab.inspect(at:t) }
        XCTAssertEqual(lab.comparing?.out,1)
        for t in stride(from:98,through:25,by:-1) { lab.inspect(at:t) }
        XCTAssertNil(lab.comparing)
        XCTAssertEqual(lab.passAnchor,1)
        XCTAssertTrue(lab.canHoldPassHere)
        XCTAssertTrue(lab.holdPassHere())
        XCTAssertEqual(lab.passAnchor,25)
        lab.inspect(at:75)
        XCTAssertEqual(lab.comparing?.out,25)
        lab.inspect(at:74)
        XCTAssertNil(lab.comparing)
        XCTAssertFalse(lab.identifyChange(.direction))
        lab.inspect(at:37)
        XCTAssertNotNil(lab.replayJump())
        XCTAssertEqual(lab.scrub,63)
        XCTAssertEqual(lab.comparing?.out,37)
        XCTAssertTrue(lab.identifyChange(.direction))
        let receipt=lab.report
        lab.inspect(at:25)
        lab.inspect(at:75)
        XCTAssertEqual(lab.evidence?.out,37)
        XCTAssertEqual(lab.shots,original)
        XCTAssertEqual(lab.report,receipt)
    }

    func testLessonJMovesInsideAndIgnoresUncommittedGestures() throws {
        for edge in [0,50,100] {
            var lab=unseal()
            lab.inspect(at:edge)
            XCTAssertNil(lab.passAnchor)
            XCTAssertNotNil(lab.replayJump())
            XCTAssertEqual(lab.scrub,25)
            XCTAssertNil(lab.comparing)
            XCTAssertNotNil(lab.replayJump())
            XCTAssertEqual(lab.comparing?.out,25)
            lab.inspect(at:edge)
            XCTAssertNil(lab.comparing)
            XCTAssertNotNil(lab.replayJump())
            XCTAssertEqual(lab.scrub,25)
            XCTAssertNil(lab.comparing)
            lab.previewTrace(at:75)
            lab.setVoltage(79)
            lab.setVoltage(80)
            lab.finishTrace(at:75)
            XCTAssertFalse(lab.isSeekingPass)
            XCTAssertNil(lab.passAnchor)
            XCTAssertNil(lab.comparing)
            lab.inspect(at:37)
            lab.previewTrace(at:63)
            lab.inspect(at:nil)
            lab.finishTrace()
            XCTAssertNil(lab.scrub)
            XCTAssertNil(lab.passAnchor)
            XCTAssertNil(lab.comparing)
            XCTAssertNil(lab.evidence)
        }
    }

    func testLampTimeRequiresTheRecordedControlAtTheOriginalBrake() throws {
        for source in DarkMeter.Channel.allCases {
            var lab=DarkMeter(emitter:source)
            XCTAssertNil(lab.lampPlayback(.blue,at:50))
            lab.setLamp(.ultraviolet)
            lab.setVoltage(25)
            XCTAssertTrue(lab.pulse())
            lab.setLamp(.blue)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            lab.diagnose(source)
            XCTAssertNil(lab.lampPlayback(.ultraviolet,at:50))
            XCTAssertNil(lab.lampPlayback(.bright,at:50))
            let other:DarkMeter.Channel=source == .a ? .b : .a
            lab.inspect(at:25)
            lab.inspect(at:75)
            XCTAssertTrue(lab.identifyChange(.direction))
            XCTAssertNotNil(lab.checkMeters(with:.bright))
            let report=lab.report
            for lamp in [DarkMeter.Lamp.blue,.bright] {
                for step in 0...100 {
                    let frame=try XCTUnwrap(lab.lampPlayback(lamp,at:step))
                    let p=Double(step)/100
                    XCTAssertEqual(frame[source].progress,p,accuracy:1e-12)
                    XCTAssertEqual(try XCTUnwrap(frame[source].position),4*p*(1-p)*(1239.841984/460-2.30)/0.8,accuracy:1e-12)
                    XCTAssertFalse(frame[source].arrived)
                    XCTAssertEqual(frame[other].progress,0)
                    XCTAssertNil(frame[other].position)
                    XCTAssertNil(frame[other].kinetic)
                    XCTAssertFalse(frame[other].arrived)
                    XCTAssertTrue(frame[other].summary.contains("No electron"))
                }
            }
            XCTAssertEqual(lab.report,report)
        }
    }

    func testUVTubesShareElapsedTimeAndDoNotRoundBeforeArrival() throws {
        for sodium in DarkMeter.Channel.allCases {
            let magnesium:DarkMeter.Channel=sodium == .a ? .b : .a
            var lab=unseal(sodium)
            lab.inspect(at:49)
            lab.inspect(at:51)
            XCTAssertTrue(lab.identifyChange(.direction))
            XCTAssertNotNil(lab.checkMeters(with:.ultraviolet))
            let log=lab.report,voltage=0.8
            let fast=1239.841984/260-2.30,slow=1239.841984/260-3.68
            func duration(_ k:Double) -> Double { (sqrt(k)-sqrt(k-voltage))/voltage }
            for tick in -1...101 {
                let frame=try XCTUnwrap(lab.lampPlayback(.ultraviolet,at:tick))
                let elapsed=Double(min(100,max(0,tick)))/100*duration(slow)
                XCTAssertEqual(frame.time,elapsed,accuracy:1e-12)
                XCTAssertEqual(frame.duration,duration(slow),accuracy:1e-12)
                for channel in DarkMeter.Channel.allCases {
                    let k=channel==sodium ? fast : slow, sample=frame[channel]
                    let t=min(elapsed,duration(k))
                    let x=2*sqrt(k)*t-voltage*t*t
                    XCTAssertEqual(try XCTUnwrap(sample.position),x,accuracy:1e-12)
                    XCTAssertEqual(try XCTUnwrap(sample.kinetic),k-voltage*x,accuracy:1e-12)
                    XCTAssertEqual(sample.progress,t/duration(k),accuracy:1e-12)
                    XCTAssertEqual(sample.arrived,tick >= (channel==sodium ? 56 : 100))
                    XCTAssertEqual(sample.summary.hasPrefix("Arrived"),sample.arrived)
                    XCTAssertTrue(frame.accessibilityValue.contains(sample.summary))
                }
                if (1...99).contains(tick) {
                    let na=try XCTUnwrap(frame[sodium].position), mg=try XCTUnwrap(frame[magnesium].position)
                    XCTAssertGreaterThan(na,mg)
                }
            }
            let mid=try XCTUnwrap(lab.lampPlayback(.ultraviolet,at:50))
            XCTAssertEqual(try XCTUnwrap(mid[sodium].position),0.9139850612814754,accuracy:1e-12)
            XCTAssertEqual(try XCTUnwrap(mid[magnesium].position),0.5800537992267326,accuracy:1e-12)
            XCTAssertEqual(lab.report,log)
        }
    }

    func testTraceRequiresTwoMeasuredInteriorPasses() throws {
        for source in DarkMeter.Channel.allCases {
            for early in [true,false] {
                let initial=unseal(source,early:early)
                XCTAssertEqual(initial.stage,early ? .complete : .measure)
                for i in 0...100 {
                    var lab=initial
                    lab.inspect(at:i)
                    XCTAssertEqual(lab.turnStep,.otherPass)
                    XCTAssertFalse(lab.identifyChange(.direction))
                    XCTAssertNotNil(lab.swapPass())
                    XCTAssertEqual(lab.report,initial.report)
                    guard ![0,50,100].contains(i) else {
                        XCTAssertNil(lab.comparing)
                        XCTAssertEqual(lab.turnStep,.otherPass)
                        XCTAssertFalse(lab.identifyChange(.direction))
                        continue
                    }
                    XCTAssertEqual(lab.turnStep,.decide)
                    let pair=try XCTUnwrap(lab.comparing)
                    XCTAssertEqual(pair.source,source)
                    XCTAssertEqual(pair.out,min(i,100-i))
                    XCTAssertEqual(pair.back,max(i,100-i))
                    let kinetic=DarkMeter.beam(.sodium,.blue).maximumEnergy
                    let t=Double(i)/100
                    XCTAssertEqual(pair.position,4*t*(1-t)*kinetic/0.8,accuracy:1e-12)
                    XCTAssertEqual(pair.kinetic+pair.position*0.8,kinetic,accuracy:1e-12)
                    XCTAssertFalse(lab.extendStudy())
                    XCTAssertFalse(lab.identifyChange(.kineticEnergy))
                    XCTAssertTrue(lab.reconsider)
                    XCTAssertNil(lab.evidence)
                    XCTAssertEqual(lab.report,initial.report)
                    XCTAssertNotNil(lab.swapPass())
                    XCTAssertEqual(lab.comparing,pair)
                    XCTAssertTrue(lab.identifyChange(.direction))
                    XCTAssertEqual(lab.turnStep,.found)
                    XCTAssertFalse(lab.identifyChange(.kineticEnergy))
                    XCTAssertFalse(lab.reconsider)
                    XCTAssertEqual(lab.evidence,pair)
                    XCTAssertTrue(lab.report.contains(pair.finding))
                    XCTAssertTrue(lab.report.contains(lab.controlFinding))
                    XCTAssertTrue(lab.report.contains(lab.inference))
                    XCTAssertEqual(lab.low,initial.low)
                    XCTAssertEqual(lab.high,initial.high)
                    XCTAssertEqual(lab.shots,initial.shots)
                    let receipt=lab.report
                    XCTAssertTrue(lab.extendStudy())
                    XCTAssertFalse(lab.extendStudy())
                    XCTAssertNil(lab.turnStep)
                    XCTAssertNil(lab.scrub)
                    lab.setVoltage(40)
                    lab.inspect(at:31)
                    _=lab.swapPass()
                    XCTAssertEqual(lab.evidence,pair)
                    XCTAssertEqual(lab.report,receipt)
                }
            }
        }
    }

    func testUnmeasuredOrNonmatchingFlightsCannotReplaceEvidence() throws {
        var lab=unseal()
        let book=lab.report
        for i in 0..<80 {
            lab.setVoltage(i)
            lab.inspect(at:35)
            _=lab.swapPass()
            XCTAssertNil(lab.comparing)
            XCTAssertFalse(lab.identifyChange(.direction))
            XCTAssertFalse(lab.extendStudy())
            XCTAssertEqual(lab.turnStep,.restore)
            XCTAssertEqual(lab.report,book)
        }
        lab.setVoltage(80)
        lab.inspect(at:20)
        _=lab.swapPass()
        XCTAssertEqual(lab.turnStep,.decide)
        lab.inspect(at:80)
        XCTAssertNotNil(lab.comparing)
        lab.inspect(at:81)
        XCTAssertNil(lab.comparing)
        XCTAssertFalse(lab.identifyChange(.direction))
        _=lab.swapPass()
        lab.inspect(at:nil)
        XCTAssertEqual(lab.turnStep,.catchGlow)
        XCTAssertNil(lab.comparing)
        lab.inspect(at:12);_=lab.swapPass()
        lab.setVoltage(79);lab.setVoltage(80)
        XCTAssertNil(lab.comparing)
        XCTAssertFalse(lab.identifyChange(.direction))
        XCTAssertEqual(lab.report,book)
    }

    func testDetectorSeparatesMeasurementFromFlightAndPreview() throws {
        var lab=unseal()
        for channel in DarkMeter.Channel.allCases {
            let tube=lab.tube(channel)
            XCTAssertEqual(tube.meter,"Meter off")
            for t in 0...100 {
                XCTAssertTrue(tube.modelDescription(at:t).hasPrefix("Model · "))
                XCTAssertEqual(tube.meter,"Meter off")
            }
        }
        lab.inspect(at:37)
        lab.setVoltage(41)
        XCTAssertEqual(lab.tube(.b).meter,"Unmeasured")
        XCTAssertTrue(lab.tube(.b).modelDescription(at:37).hasPrefix("Preview"))
        lab.prepareMeasurement(40)
        XCTAssertNil(lab.scrub)
        XCTAssertNil(lab.tube(.b).flight)
        XCTAssertEqual(lab.tube(.b).meter,"Unmeasured")
        XCTAssertTrue(lab.pulse())
        lab.prepareMeasurement(39)
        XCTAssertNil(lab.tube(.b).flight)
        XCTAssertTrue(lab.pulse())
        XCTAssertEqual(lab.tube(.b).meter,"Meter on")
        XCTAssertEqual(lab.tube(.b).indicator(at:0.2),.travel)
        XCTAssertEqual(lab.tube(.b).indicator(at:1),.lit)
    }

    @MainActor
    func testTurnInvestigationScreens() throws {
        for width in [900,1130] {
            var lab=unseal(width==900 ? .a : .b,early:width==1130)
            let size=CGSize(width:width,height:width==900 ? 610:730)
            for step in 0...8 {
                switch step {
                case 1:lab.inspect(at:50)
                case 2:lab.inspect(at:25)
                case 3:_=lab.swapPass()
                case 4:_=lab.identifyChange(.kineticEnergy)
                case 5:
                    XCTAssertTrue(lab.identifyChange(.direction))
                    try captureReport(lab,"Passes-report-\(width)")
                case 6:
                    lab.inspect(at:63)
                    XCTAssertEqual(lab.turnStep,.found)
                case 7:XCTAssertTrue(lab.extendStudy())
                case 8:lab.prepareMeasurement(40)
                default:break
                }
                let view=LabView(mode:.dark,detector:lab).frame(width:size.width,height:size.height).preferredColorScheme(.dark)
                try capture(view,size:size,name:"Passes-\(step)-\(width)")
            }
        }
    }
}


extension ThresholdTests {
    func testLampControlUsesOnlyTheOpeningBrake() throws {
        for source in DarkMeter.Channel.allCases {
            for preflight in [false,true] {
                var lab=DarkMeter(emitter:source)
                XCTAssertNil(lab.checkMeters(with:.ultraviolet))
                XCTAssertNil(lab.lampFinding)
                if preflight {
                    lab.setLamp(.ultraviolet)
                    XCTAssertTrue(lab.pulse())
                    lab.setLamp(.blue)
                }
                lab.setVoltage(0);lab.pulse();lab.diagnose(source)
                XCTAssertNil(lab.checkMeters(with:.bright))
                lab.inspect(at:75);_=lab.swapPass()
                XCTAssertTrue(lab.identifyChange(.direction))
                let n=lab.shots.count,passes=lab.evidence,cursor=lab.scrub,dial=lab.dial,interval=lab.interval
                let opening=try XCTUnwrap(lab.checkMeters(with:.blue))
                XCTAssertEqual(lab.shots.count,n)
                XCTAssertEqual(opening,lab.shots.first)
                let bright=try XCTUnwrap(lab.checkMeters(with:.bright))
                XCTAssertFalse(bright.a || bright.b)
                XCTAssertEqual(PulseComparison(reference:opening,test:bright).changes,[.rate])
                let uv=try XCTUnwrap(lab.checkMeters(with:.ultraviolet))
                XCTAssertTrue(uv.a && uv.b)
                XCTAssertTrue(lab.checkedBoth)
                XCTAssertTrue(lab.report.contains(try XCTUnwrap(lab.lampFinding)))
                XCTAssertEqual(PulseComparison(reference:opening,test:uv).changes,[.wavelength])
                XCTAssertEqual(lab.shots.count,n + (preflight ? 1 : 2))
                let log=lab.report
                for lamp in DarkMeter.Lamp.allCases {
                    let check=try XCTUnwrap(lab.checkMeters(with:lamp))
                    XCTAssertEqual(check.setting.ticks,80)
                    XCTAssertEqual(lab.shots.filter{$0.setting == check.setting}.count,1)
                    XCTAssertEqual(lab.report,log)
                }
                XCTAssertEqual(passes,lab.evidence)
                XCTAssertEqual(cursor,lab.scrub)
                XCTAssertEqual(dial,lab.dial)
                XCTAssertEqual(interval,lab.interval)
                XCTAssertTrue(lab.extendStudy())
                lab.setVoltage(40);lab.pulse()
                lab.setVoltage(39);lab.pulse()
                XCTAssertEqual(lab.stage,.complete)
                XCTAssertEqual(lab.checkMeters(with:.ultraviolet),uv)
                XCTAssertEqual(lab.dial.ticks,39)
                XCTAssertEqual(lab.low,39)
                XCTAssertEqual(lab.high,40)
            }
        }
    }

    func testBrightControlAdviceMatchesTheLog() {
        for first in [0,20,80] {
            var lab=DarkMeter()
            lab.setLamp(.bright);lab.setVoltage(first);lab.pulse()
            XCTAssertEqual(lab.needsBrightControl,first != 0)
            if first != 0 { XCTAssertTrue(lab.brightTip.contains("5×")) }
            lab.setVoltage(0);lab.pulse()
            for tick in [0,20,80] {
                lab.setVoltage(tick);lab.pulse()
                XCTAssertFalse(lab.needsBrightControl)
                XCTAssertTrue(lab.brightTip.contains("1× at 0 V"))
            }
        }
    }

    @MainActor
    func testLampControlScreens() throws {
        var lab=unseal()
        lab.inspect(at:25);_=lab.swapPass()
        XCTAssertTrue(lab.identifyChange(.direction))
        for i in 0...3 {
            let lamp:DarkMeter.Lamp=i<2 ? .bright:.ultraviolet
            if i%2==1 { _=lab.checkMeters(with:lamp) }
            let view=LampBench(lab:.constant(lab),announce:{ _ in },lamp:lamp)
            try capture(view,size:CGSize(width:802,height:536),name:"Check-\(i)")
        }
        try captureReport(lab,"Checked-passes")
    }

    @MainActor
    func testReplayKeysStayInTheLearnersOwnRecording() throws {
        struct Session: View {
            @State var lab:DarkMeter
            let changed:(DarkMeter) -> Void
            var body: some View {
                DetectorView(lab:Binding(get:{lab},set:{lab=$0;changed($0)}),paused:true)
            }
        }
        let initial=unseal(.b,early:true)
        var read=initial
        _=NSApplication.shared
        let panel=NSHostingView(rootView:Session(lab:initial,changed:{read=$0}).frame(width:852,height:520))
        let window=NSWindow(contentRect:CGRect(x:0,y:0,width:852,height:520),styleMask:.borderless,backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false
        window.contentView=panel
        defer { window.close() }
        func update() {
            panel.layoutSubtreeIfNeeded()
            window.displayIfNeeded()
            RunLoop.main.run(until:Date().addingTimeInterval(0.08))
        }
        update()
        func key(_ s:String,_ code:UInt16) throws {
            let e=try XCTUnwrap(NSEvent.keyEvent(with:.keyDown,location:.zero,modifierFlags:[],
                timestamp:0,windowNumber:window.windowNumber,context:nil,characters:s,
                charactersIgnoringModifiers:s,isARepeat:false,keyCode:code))
            XCTAssertTrue(window.performKeyEquivalent(with:e),s)
            update()
            XCTAssertEqual(read.shots,initial.shots)
            XCTAssertEqual(read.interval,initial.interval)
        }
        try key("f",3)
        XCTAssertEqual(read.turnStep,.otherPass)
        XCTAssertEqual(read.scrub,25)
        try key("j",38)
        XCTAssertEqual(read.turnStep,.decide)
        XCTAssertEqual(read.scrub,75)
        try key("e",14)
        XCTAssertTrue(read.reconsider)
        XCTAssertNil(read.evidence)
        try key("j",38)
        XCTAssertEqual(read.scrub,25)
        try key("d",2)
        XCTAssertEqual(read.turnStep,.found)
        XCTAssertEqual(read.evidence?.out,25)
        XCTAssertEqual(read.evidence?.source,.b)
    }
}

extension ThresholdTests {
    @MainActor
    func testFullyPinnedReport() throws {
        var lab=DarkMeter(emitter:.b)
        XCTAssertTrue(lab.recordSketch(70,50))
        lab.setVoltage(0)
        XCTAssertTrue(lab.pulse())
        lab.diagnose(.b)
        XCTAssertEqual(lab.turnStep,.catchGlow)
        lab.receiver=Beacon(wavelength:410,slots:[2,6])
        lab.inspect(at:25)
        _=lab.swapPass()
        XCTAssertTrue(lab.identifyChange(.direction))
        _=lab.checkMeters(with:.bright)
        _=lab.checkMeters(with:.ultraviolet)
        XCTAssertTrue(lab.pinArrival(at:64))
        XCTAssertTrue(lab.extendStudy())
        XCTAssertTrue(lab.pinPulses(0,2))
        for t in [40,39] { lab.setVoltage(t); lab.pulse() }
        lab.pinFlights(at:0.53)
        XCTAssertTrue(lab.pinSensor(at:0.35))
        lab.predict(false)
        for t in [39,40] { lab.receiver.move(t); XCTAssertTrue(lab.receiver.scan()) }
        XCTAssertTrue(lab.receiver.predictViolet(41))
        for t in [72,73] { lab.receiver.move(t); XCTAssertTrue(lab.receiver.scan()) }
        lab.receiver.move(56)
        XCTAssertTrue(lab.receiver.test())
        var fit=try XCTUnwrap(CutoffFit(lab.receiver))
        _=fit.test(18)
        _=fit.test(17)
        lab.thirdLamp=fit
        lab.message.stop = .high
        XCTAssertTrue(lab.pinMessage())
        _=try XCTUnwrap(lab.crossLeads(at:.off))
        _=try XCTUnwrap(lab.crossLeads(at:.on))
        try captureReport(lab,"All-evidence")
        let pdf=try printReport(lab,"Flight-full")
        let last=try XCTUnwrap(pdf.page(at:pdf.pageCount-1)?.string)
        XCTAssertTrue(last.contains("Light message"))
        XCTAssertTrue(last.contains("Sent"))
        XCTAssertTrue(last.contains("Dark square"))
        let turn=try XCTUnwrap(lab.pair).returning.reach
        for (i,p) in [turn,turn-0.000001,turn+0.000001].enumerated() {
            XCTAssertTrue(lab.pinSensor(at:p))
            try captureReport(lab,"All-near-\(i)")
        }
    }
}

extension ThresholdTests {
    @MainActor
    func testTrackReadsTheCurrentTimeWithoutGivingAwayTheFinding() throws {
        let flight=Flight(energy:DarkMeter.beam(.sodium,.blue).maximumEnergy,barrier:0.80)
        for source in DarkMeter.Channel.allCases {
            for time in [1,25,49,51,75,99] {
                var lab=unseal(source)
                lab.inspect(at:time)
                let first=TurnTrack(flight:flight,cursor:54,pair:nil,anchor:time)
                XCTAssertTrue(first.spokenReading.hasPrefix("54 percent"))
                XCTAssertTrue(first.spokenReading.contains("Holding \(time) percent"))
                _=lab.replayJump()
                let pair=try XCTUnwrap(lab.comparing)
                let reading=TurnTrack(flight:flight,cursor:lab.scrub,pair:pair)
                XCTAssertTrue(reading.spokenReading.hasPrefix("\(100-time) percent"))
                for t in [time,100-time] {
                    XCTAssertTrue(reading.spokenReading.contains(flight.annotation(t)))
                }
                XCTAssertFalse(reading.spokenReading.contains("direction reversed"))
                XCTAssertFalse(reading.spokenReading.contains(pair.finding))
                XCTAssertTrue(lab.identifyChange(.direction))
                lab.inspect(at:63)
                let replay=TurnTrack(flight:flight,cursor:lab.scrub,pair:lab.evidence,resolved:true)
                XCTAssertTrue(replay.spokenReading.hasPrefix("63 percent"))
                XCTAssertTrue(replay.spokenReading.contains(flight.annotation(63)))
                XCTAssertTrue(replay.spokenReading.contains(pair.finding))
            }
        }
    }

    @MainActor
    func testTightTurnAndSharedLightScreens() throws {
        for source in DarkMeter.Channel.allCases {
            let reverse=source == .b
            let size=CGSize(width:reverse ? 1060:852,height:reverse ? 640:520)
            var lab=unseal(source)
            lab.inspect(at:49)
            for (i,time) in [49,50,67,51,49].enumerated() {
                lab.inspect(at:time)
                let view=DetectorView(lab:.constant(lab),paused:true,camera:reverse ? .detail:.section)
                    .frame(width:size.width,height:size.height).preferredColorScheme(.dark)
                try capture(view,size:size,name:"Near-\(source.rawValue)-\(i)")
            }
            XCTAssertTrue(lab.identifyChange(.direction))
            XCTAssertNotNil(lab.checkMeters(with:.ultraviolet))
            for t in [50,58] {
                let view=LampBench(lab:.constant(lab),announce:{ _ in },lamp:.ultraviolet,replay:t)
                try capture(view,size:CGSize(width:802,height:536),name:"Shared-\(source.rawValue)-\(t)")
            }
        }
    }
}


extension ThresholdTests {
    @MainActor
    func testOnlyMeasuredUVCanPinAModelArrival() throws {
        for source in DarkMeter.Channel.allCases {
            var lab=unseal(source)
            XCTAssertNil(lab.singleArrival(at:62))
            lab.inspect(at:31)
            _=lab.replayJump()
            XCTAssertTrue(lab.identifyChange(.direction))
            let pair=try XCTUnwrap(lab.evidence)
            XCTAssertNotNil(lab.checkMeters(with:.bright))
            XCTAssertFalse(lab.pinArrival(at:62))
            XCTAssertNil(lab.arrivalNote)
            XCTAssertNotNil(lab.checkMeters(with:.ultraviolet))
            let measured=lab.shots
            XCTAssertNil(lab.arrivalNote)
            for t in -1...101 {
                let frame=try XCTUnwrap(lab.lampPlayback(.ultraviolet,at:t))
                let note=lab.singleArrival(at:t)
                XCTAssertEqual(note != nil,(0...100).contains(t) && frame[.a].arrived != frame[.b].arrived)
                if let note {
                    XCTAssertEqual(note.first,source)
                    XCTAssertNotEqual(note.first,note.other)
                    XCTAssertEqual(note.distance,Flight.positionText(try XCTUnwrap(frame[note.other].position)))
                }
            }
            XCTAssertNil(lab.arrivalNote)
            XCTAssertFalse(lab.pinArrival(at:55))
            XCTAssertTrue(lab.pinArrival(at:56))
            let old=try XCTUnwrap(lab.arrivalNote)
            XCTAssertTrue(lab.report.contains(old.finding))
            XCTAssertFalse(lab.pinArrival(at:100))
            XCTAssertFalse(lab.pinArrival(at:Int.max))
            XCTAssertEqual(lab.arrivalNote,old)
            XCTAssertTrue(lab.pinArrival(at:64))
            let selected=try XCTUnwrap(lab.arrivalNote)
            XCTAssertNotEqual(old,selected)
            XCTAssertFalse(lab.report.contains(old.finding))
            XCTAssertTrue(lab.report.contains(selected.finding))
            _=lab.checkMeters(with:.bright)
            XCTAssertTrue(lab.extendStudy())
            XCTAssertEqual(lab.arrivalNote,selected)
            XCTAssertEqual(lab.shots,measured)
            XCTAssertEqual(lab.evidence,pair)
        }
    }

    @MainActor
    func testOneArrivalScreens() throws {
        var lab=unseal(.a)
        lab.inspect(at:25)
        _=lab.replayJump()
        XCTAssertTrue(lab.identifyChange(.direction))
        _=lab.checkMeters(with:.ultraviolet)
        for (i,t) in [100,63,63,92,20].enumerated() {
            if i == 2 { XCTAssertTrue(lab.pinArrival(at:t)) }
            let view=LampBench(lab:.constant(lab),announce:{ _ in },lamp:.ultraviolet,replay:t)
            try capture(view,size:CGSize(width:802,height:536),name:"Arrival-\(i)")
        }
        try captureReport(lab,"UV-clock")
    }
}

extension ThresholdTests {
    func testOnePositionTwoInstantsNoExtraMeasurement() throws {
        for source in DarkMeter.Channel.allCases {
            let original=unseal(source)
            XCTAssertNil(original.passOverlay)
            for t in 1...49 {
                var lab=original
                lab.inspect(at:t)
                XCTAssertNil(lab.passOverlay)
                lab.previewTrace(at:100-t)
                XCTAssertNil(lab.passOverlay)
                lab.cancelTrace()
                XCTAssertNil(lab.passOverlay)
                let pulses=lab.shots
                lab.inspect(at:100-t)
                let overlay=try XCTUnwrap(lab.passOverlay)
                XCTAssertEqual(overlay.pair.source,source)
                XCTAssertEqual(overlay.companion,t)
                XCTAssertEqual(overlay.selected,100-t)
                XCTAssertFalse(overlay.spoken.contains("direction reversed"))
                XCTAssertTrue(overlay.spoken.contains(overlay.pair.energy))
                XCTAssertNil(lab.evidence)
                XCTAssertTrue(lab.identifyChange(.direction))
                let report=lab.report
                for frame in [0,1,23,49,50,51,68,99,100] {
                    lab.previewTrace(at:frame)
                    let display=lab.passOverlay
                    if [0,50,100].contains(frame) {
                        XCTAssertNil(display)
                    } else {
                        let live=try XCTUnwrap(display)
                        XCTAssertEqual(live.selected,frame)
                        XCTAssertEqual(live.companion,100-frame)
                        XCTAssertEqual(live.pair.source,source)
                        let flight=try XCTUnwrap(lab.tube(source).flight)
                        let u=Double(frame)/100
                        XCTAssertEqual(live.pair.position,flight.position(u),accuracy:1e-12)
                        XCTAssertEqual(live.pair.kinetic,flight.kineticEnergy(u),accuracy:1e-12)
                        XCTAssertEqual(flight.velocityFraction(at:frame),-flight.velocityFraction(at:100-frame),accuracy:1e-12)
                    }
                    lab.finishTrace(at:frame)
                    XCTAssertEqual(lab.passOverlay,display)
                    XCTAssertEqual(lab.evidence,overlay.pair)
                }
                XCTAssertEqual(lab.report,report)
                XCTAssertEqual(lab.shots,pulses)
                lab.inspect(at:t)
                XCTAssertEqual(lab.passOverlay?.companion,100-t)
                lab.setVoltage(79)
                XCTAssertNil(lab.passOverlay)
                lab.setVoltage(80);lab.inspect(at:t)
                XCTAssertTrue(lab.extendStudy())
                lab.inspect(at:t)
                XCTAssertNil(lab.passOverlay)
            }
        }
    }
    @MainActor
    func testLiveOverlayAndSavedPairScreens() throws {
        for emitter in DarkMeter.Channel.allCases {
            var lab=unseal(emitter)
            lab.inspect(at:25)
            lab.inspect(at:75)
            XCTAssertTrue(lab.identifyChange(.direction))
            for (k,t) in [1,26,49,50,51,75,98].enumerated() {
                lab.inspect(at:t)
                let camera=[BenchCamera.section,BenchCamera(),BenchCamera(yaw:-42,elevation:24),
                            BenchCamera(yaw:42,elevation:-15)][k % 4]
                let size=emitter == .a ? CGSize(width:852,height:520) : CGSize(width:1130,height:730)
                let view=DetectorView(lab:.constant(lab),paused:true,camera:camera)
                    .frame(width:size.width,height:size.height).preferredColorScheme(.dark)
                try capture(view,size:size,name:"TwoPass-\(emitter.rawValue)-\(t)")
            }
        }
    }
}

extension ThresholdTests {
    func testTubeTimeButtonsStayClearAndNeverReplaceEvidence() throws {
        for source in DarkMeter.Channel.allCases {
            var lab=unseal(source)
            lab.inspect(at:26);lab.inspect(at:74)
            let saved=try XCTUnwrap(lab.comparing)
            let runs=lab.shots
            XCTAssertFalse(lab.selectPass(25,in:saved))
            XCTAssertTrue(lab.selectPass(26,in:saved))
            XCTAssertTrue(lab.selectPass(74,in:saved))
            XCTAssertEqual(lab.turnStep,.decide)
            XCTAssertTrue(lab.identifyChange(.direction))
            let report=lab.report
            let flight=try XCTUnwrap(lab.tube(source).flight)
            for t in 1...49 {
                lab.inspect(at:t)
                let overlay=try XCTUnwrap(lab.passOverlay)
                for size in [CGSize(width:365,height:74),CGSize(width:645,height:216)] {
                    for yaw in [-42.0,0.0,19.0,42.0] {
                        for el in [-15.0,0.0,24.0] {
                            let projection=BenchProjection(size,BenchCamera(yaw:yaw,elevation:el))
                            let tags=PassBadge.place(overlay,on:flight,in:projection)
                            XCTAssertEqual(tags.map(\.id),[t,100-t])
                            let head=FlightDrag.head(t,flight,projection)
                            XCTAssertFalse(tags[0].rect.intersects(tags[1].rect))
                            for tag in tags {
                                XCTAssertTrue(CGRect(origin:.zero,size:size).contains(tag.rect))
                                XCTAssertFalse(tag.rect.insetBy(dx:-10,dy:-10).contains(head))
                            }
                        }
                    }
                }
                lab.previewTrace(at:88)
                XCTAssertFalse(lab.selectPass(t,in:overlay.pair))
                lab.cancelTrace()
                XCTAssertTrue(lab.selectPass(100-t,in:overlay.pair))
                XCTAssertEqual(lab.scrub,100-t)
                XCTAssertTrue(lab.selectPass(saved.out,in:saved))
                XCTAssertEqual(lab.scrub,saved.out)
                if t != 26 { XCTAssertFalse(lab.selectPass(t,in:overlay.pair)) }
                XCTAssertEqual(lab.evidence,saved)
            }
            XCTAssertEqual(lab.report,report)
            XCTAssertEqual(lab.shots,runs)
            XCTAssertTrue(lab.extendStudy())
            XCTAssertFalse(lab.selectPass(saved.out,in:saved))
        }
    }
}

extension ThresholdTests {
    @MainActor
    private func printReport(_ lab:DarkMeter,_ name:String) throws -> PDFDocument {
        let before=lab.report
        let bytes=try XCTUnwrap(ReportPDF(lab:lab)?.data)
        let pdf=try XCTUnwrap(PDFDocument(data:bytes))
        XCTAssertFalse(pdf.isEncrypted)
        XCTAssertEqual(before,lab.report)
        for n in 0..<pdf.pageCount {
            let sheet=try XCTUnwrap(pdf.page(at:n))
            XCTAssertEqual(sheet.bounds(for:.mediaBox),CGRect(x:0,y:0,width:595,height:842))
            XCTAssertTrue(sheet.string?.contains("THRESHOLD") == true)
            XCTAssertTrue(sheet.string?.contains("Simulated readings") == true)
        }
        let record=XCTAttachment(data:bytes,uniformTypeIdentifier:"com.adobe.pdf")
        record.name=name
        record.lifetime = .keepAlways
        add(record)
        return pdf
    }

    @MainActor
    func testPrintableRecordFollowsSavedEvidenceAndGrowsWithRealReadings() throws {
        XCTAssertNil(ReportPDF(lab:DarkMeter(emitter:.a)))
        for (first,source) in [(1,DarkMeter.Channel.a),(25,.b),(49,.a)] {
            var lab=unseal(source)
            XCTAssertNil(ReportPDF(lab:lab))
            lab.inspect(at:first)
            _=lab.swapPass()
            XCTAssertNil(ReportPDF(lab:lab))
            XCTAssertTrue(lab.identifyChange(.direction))
            let saved=try XCTUnwrap(lab.evidence)
            lab.inspect(at:33)
            let page=try printReport(lab,"Flight-\(first)")
            let text=try XCTUnwrap(page.string)
            XCTAssertEqual(page.pageCount,1)
            XCTAssertTrue(text.contains("Tube \(source.rawValue)"))
            XCTAssertTrue(text.contains("\(first)%"))
            XCTAssertTrue(text.contains("\(100-first)%"))
            XCTAssertTrue(text.contains(saved.energy))
            XCTAssertTrue(text.contains(saved.distance))
            XCTAssertTrue(text.contains("Stopping potential"))
            XCTAssertFalse(text.contains("At 33%"))
            if first==25 {
                XCTAssertTrue(lab.extendStudy())
                for tick in (1...37) {
                    lab.setVoltage(tick)
                    XCTAssertTrue(lab.pulse())
                }
                let pdf=try printReport(lab,"Flight-long")
                let log=try XCTUnwrap(pdf.string)
                XCTAssertGreaterThan(pdf.pageCount,1)
                for shot in lab.shots { XCTAssertTrue(log.contains(shot.setting.voltage)) }
                XCTAssertTrue(log.contains("Stopping potential"))
            }
        }
    }
}

extension ThresholdTests {
    func testSketchCanNeverSeeThroughTheSleeves() throws {
        for mark in 0...100 {
            XCTAssertEqual(TurnSketch.location(CGFloat(mark)*4,width:400),mark)
            for tick in 0...80 {
                let expected = Double(mark)/100 > Double(tick)/80
                XCTAssertEqual(TurnSketch.signal(at:mark,brake:tick),expected)
            }
        }
        XCTAssertNil(TurnSketch.move(nil,by:-1))
        XCTAssertNil(TurnSketch.move(nil,by:0))
        XCTAssertEqual(TurnSketch.move(nil,by:1),1)
        XCTAssertEqual(TurnSketch.move(1,by:-1),0)
        XCTAssertEqual(TurnSketch.move(0,by:-1),0)
        XCTAssertEqual(TurnSketch.move(100,by:1),100)
        XCTAssertEqual(TurnSketch.location(4,width:0),0)
        XCTAssertEqual(TurnSketch.location(.nan,width:440),0)
        XCTAssertEqual(TurnSketch.location(-45,width:100),0)
        XCTAssertEqual(TurnSketch.location(140,width:100),100)
        let a = DarkMeter(emitter:.a)
        let b = DarkMeter(emitter:.b)
        for c in DarkMeter.Channel.allCases {
            let evidence = TurnSketch.Evidence(a.shots,c)
            XCTAssertEqual(evidence,TurnSketch.Evidence(b.shots,c))
            XCTAssertNil(evidence.lower)
            XCTAssertNil(evidence.seen(at:0))
            XCTAssertEqual(evidence.seen(at:80),false)
            XCTAssertNil(evidence.conflict(100))
            XCTAssertEqual(evidence.upper,100)
        }
        for channel in DarkMeter.Channel.allCases {
            let other: DarkMeter.Channel = channel == .a ? .b : .a
            var lab = DarkMeter(emitter:channel)
            XCTAssertTrue(lab.canSketch)
            XCTAssertFalse(lab.recordSketch(-1,0))
            XCTAssertFalse(lab.recordSketch(20,101))
            XCTAssertNil(lab.sketch)
            XCTAssertTrue(lab.recordSketch(0,0))
            XCTAssertFalse(lab.recordSketch(0,0))
            XCTAssertTrue(lab.recordSketch(50,50))
            XCTAssertEqual(lab.shots.count,1)
            XCTAssertNil(lab.source)
            XCTAssertEqual(lab.shots,a.shots)
            XCTAssertFalse(lab.reportAvailable)
            lab.setLamp(.ultraviolet)
            lab.setVoltage(15)
            XCTAssertTrue(lab.pulse())
            XCTAssertFalse(lab.canSketch)
            XCTAssertFalse(lab.recordSketch(41,72))
            XCTAssertEqual(TurnSketch.Evidence(a.shots,channel),TurnSketch.Evidence(lab.shots,channel))
            lab.setLamp(.bright)
            lab.setVoltage(39)
            XCTAssertTrue(lab.pulse())
            let afterBright = TurnSketch.Evidence(lab.shots,channel)
            XCTAssertEqual(afterBright,TurnSketch.Evidence(a.shots,channel))
            XCTAssertNil(afterBright.seen(at:39))
            XCTAssertNil(afterBright.lower)
            lab.setLamp(.blue)
            lab.setVoltage(39)
            XCTAssertTrue(lab.pulse())
            lab.setVoltage(40)
            XCTAssertTrue(lab.pulse())
            let reach = TurnSketch.Evidence(lab.shots,channel)
            XCTAssertEqual(reach.range,"48.75% < x ≤ 50%")
            XCTAssertEqual(reach.lower,48.75)
            XCTAssertEqual(reach.upper,50)
            XCTAssertEqual(reach.conflict(48),4)
            XCTAssertNil(reach.conflict(49))
            XCTAssertNil(reach.conflict(50))
            XCTAssertEqual(reach.conflict(51),5)
            XCTAssertEqual(reach.seen(at:39),true)
            XCTAssertEqual(TurnSketch.Evidence(lab.shots,other).conflict(50),4)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            let plate = TurnSketch.Evidence(lab.shots,other)
            XCTAssertNil(plate.lower)
            XCTAssertEqual(plate.upper,0)
            XCTAssertEqual(plate.range,TurnSketch.distance(0))
            XCTAssertNil(plate.conflict(0))
            lab.diagnose(channel)
            XCTAssertTrue(lab.opened)
            XCTAssertFalse(lab.recordSketch(0,0))
            XCTAssertEqual(lab.sketch,TurnSketch(50,50))
        }
    }

    func testPlanUsesOnlyRecordedReadingsAcrossEveryDialPosition() throws {
        typealias Plan = TurnSketch.Plan
        for emitter in DarkMeter.Channel.allCases {
            var lab = DarkMeter(emitter:emitter)
            let initial=lab
            lab.setLamp(.ultraviolet)
            lab.setVoltage(19)
            XCTAssertTrue(lab.pulse())
            lab.setLamp(.bright)
            lab.setVoltage(39)
            XCTAssertTrue(lab.pulse())
            let bright=lab
            lab.setLamp(.blue)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            let zero=lab
            lab = bright
            lab.setLamp(.blue)
            lab.setVoltage(40)
            XCTAssertTrue(lab.pulse())
            let upper=lab
            lab.setVoltage(39)
            XCTAssertTrue(lab.pulse())
            let window=lab
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            for trial in [initial,bright,zero,upper,window,lab] {
                let left=TurnSketch.Evidence(trial.shots,.a)
                let right=TurnSketch.Evidence(trial.shots,.b)
                XCTAssertNil(Plan(left,right,a:-1,b:1,brake:0))
                XCTAssertNil(Plan(left,right,a:1,b:101,brake:0))
                XCTAssertNil(Plan(left,right,a:0,b:nil,brake:81))
                XCTAssertNil(Plan(left,right,a:nil,b:nil,brake:80,held:-1))
                func positions(_ channel: DarkMeter.Channel) -> [Int] {
                    (0...100).filter { mark in
                        trial.shots.allSatisfy { pulse in
                            pulse.setting.lamp != .blue ||
                            pulse.hit(channel) == (Double(mark)/100 > Double(pulse.setting.ticks)/80)
                        }
                    }
                }
                let a=positions(.a), b=positions(.b)
                // Independent oracle. Enumerate every drawing in the four
                // possible outcome groups for each position of the dial.
                var scores:[Int]=[], useful:[Bool]=[]
                for tick in 0...80 {
                    var bins=[0,0,0,0]
                    for x in a {
                        for y in b {
                            let i = Double(x)/100 > Double(tick)/80 ? 1 : 0
                            let j = Double(y)/100 > Double(tick)/80 ? 2 : 0
                            bins[i+j] += 1
                        }
                    }
                    scores.append(bins.reduce(0) { $0 + $1 * $1 })
                    useful.append(bins.filter { $0 > 0 }.count > 1)
                }
                let best=try XCTUnwrap(scores.min())
                for tick in 0...80 {
                    let hold=(tick+33)%81
                    let result=try XCTUnwrap(Plan(left,right,a:81,b:nil,brake:tick,held:hold))
                    XCTAssertEqual(result.a.on,a.filter { Double($0)/100 > Double(tick)/80 }.count)
                    XCTAssertEqual(result.b.on,b.filter { Double($0)/100 > Double(tick)/80 }.count)
                    XCTAssertEqual(result.a.on+result.a.off,a.count)
                    XCTAssertEqual(result.b.on+result.b.off,b.count)
                    XCTAssertEqual(result.comparison,(scores[hold]-scores[tick]).signum())
                    XCTAssertEqual(result.useful,useful[tick])
                    XCTAssertEqual(result.resolved,!useful.contains(true))
                    XCTAssertEqual(result.optimal,!result.resolved && best==scores[tick])
                    XCTAssertEqual(result.measured,trial.shots.contains { $0.setting.lamp == .blue && $0.setting.ticks == tick })
                    if result.measured { XCTAssertFalse(result.useful) }
                    if result.optimal || result.resolved { XCTAssertEqual(result.direction,0) }
                    else if result.direction > 0 { XCTAssertTrue(scores.suffix(from:tick+1).contains(best)) }
                    else { XCTAssertEqual(result.direction,-1); XCTAssertTrue(scores.prefix(tick).contains(best)) }
                }
            }
            let src=TurnSketch.Evidence(lab.shots,emitter)
            let same=try XCTUnwrap(Plan(src,src,a:49,b:50,brake:40))
            XCTAssertEqual(same.a.on+same.a.off,2)
            XCTAssertTrue(same.resolved)
            XCTAssertNil(same.comparison)
        }
    }

    func testPositionRulerKeepsTheMeasuredIntervalAtAll81Stops() throws {
        for left in 0...80 {
            for right in left...80 {
                let low=Double(left)*1.25,high=Double(right)*1.25
                let ruler=TurnSketch.Evidence.Ruler(lower:low,upper:high)
                XCTAssertGreaterThanOrEqual(ruler.start,0)
                XCTAssertLessThanOrEqual(ruler.end,100)
                XCTAssertGreaterThanOrEqual(ruler.fraction(low),0)
                XCTAssertLessThanOrEqual(ruler.fraction(high),1)
                XCTAssertEqual((ruler.fraction(high)-ruler.fraction(low))*Double(ruler.span),high-low,accuracy:1e-9)
            }
        }
        let first = TurnSketch.Evidence([], .a)
        XCTAssertNil(first.leftTest)
        XCTAssertNil(first.rightTest)
        XCTAssertEqual(first.ruler.magnification,1)
        for emitter in [DarkMeter.Channel.a,.b] {
            var lab=DarkMeter(emitter:emitter)
            lab.setVoltage(0)
            XCTAssertTrue(lab.pulse())
            lab.diagnose(emitter)
            lab.inspect(at:28)
            _ = lab.swapPass()
            XCTAssertTrue(lab.identifyChange(.direction))
            XCTAssertTrue(lab.extendStudy())
            for n in [40,39] {
                lab.prepareMeasurement(n)
                XCTAssertTrue(lab.pulse())
            }
            let result=TurnSketch.Evidence(lab.shots,emitter)
            let silent=TurnSketch.Evidence(lab.shots,emitter == .a ? .b : .a)
            XCTAssertEqual(result.leftTest?.brake,39)
            XCTAssertEqual(result.rightTest?.brake,40)
            XCTAssertEqual(result.ruler.magnification,10)
            XCTAssertEqual(result.lower,48.75)
            XCTAssertEqual(result.upper,50)
            XCTAssertNil(silent.leftTest)
            XCTAssertEqual(silent.rightTest?.brake,0)
            XCTAssertEqual(silent.upper,0)
        }
    }

    @MainActor
    func testSketchAndObservationScreens() throws {
        var lab = DarkMeter(emitter:.b)
        func record(_ suffix:String, planning:Bool=false) throws {
            let sheet = SketchSheet(lab:.constant(lab),planning:planning)
            let size = NSHostingView(rootView:sheet).fittingSize
            XCTAssertLessThanOrEqual(size.height,590)
            XCTAssertLessThanOrEqual(size.width,600)
            // The borderless test window uses whole points. SwiftUI's
            // intrinsic height can land between points on a Retina screen.
            let window=CGSize(width:ceil(size.width),height:ceil(size.height))
            print("Sketch dimensions",suffix,size,window)
            try capture(sheet.frame(width:window.width,height:window.height),size:window,name:"Sketch-"+suffix)
        }
        try record("Start")
        try record("Compare",planning:true)
        XCTAssertTrue(lab.recordSketch(70,50))
        try record("Plan")
        let compact = CGSize(width:900,height:610)
        let view = LabView(mode:.dark,detector:lab).frame(width:compact.width,height:compact.height).preferredColorScheme(.dark)
        try capture(view,size:compact,name:"Sketch-Opening")
        lab.setVoltage(0)
        XCTAssertTrue(lab.pulse())
        try record("Test")
        lab.diagnose(.b)
        lab.inspect(at:28)
        _ = lab.swapPass()
        XCTAssertTrue(lab.identifyChange(.direction))
        XCTAssertTrue(lab.extendStudy())
        for n in [40,39] {
            lab.prepareMeasurement(n)
            XCTAssertTrue(lab.pulse())
        }
        try record("Bounds")
        for channel in [DarkMeter.Channel.a,.b] {
            let evidence=TurnSketch.Evidence(lab.shots,channel)
            let detail=PositionDetail(channel:channel,evidence:evidence,guess:lab.sketch?[channel])
            let size=NSHostingView(rootView:detail).fittingSize
            XCTAssertLessThanOrEqual(size.width,370)
            XCTAssertLessThanOrEqual(size.height,380)
            let window=CGSize(width:ceil(size.width),height:ceil(size.height))
            try capture(detail.frame(width:window.width,height:window.height),size:window,name:"Ruler-"+channel.rawValue)
        }
        try record("Resolution",planning:true)
        XCTAssertEqual(lab.sketch,TurnSketch(70,50))
        XCTAssertTrue(lab.report.contains("Ruled out by pulse 2"))
        XCTAssertTrue(lab.report.contains("Fits so far"))
        let pdf = try printReport(lab,"Sketch-Proof")
        let text = try XCTUnwrap(pdf.string)
        XCTAssertTrue(text.contains("Before pulse 2"))
        XCTAssertTrue(text.contains("Ruled out by pulse 2"))
        XCTAssertTrue(text.contains("Fits so far"))
        try captureReport(lab,"Sketch-Evidence")
    }
}

// A weak source and an unresponsive meter can both leave a display dark.
// After the switch, only detector traffic changes destination.
extension ThresholdTests {
    func testLeadsRequireTwoRecordedControlsAndAnExplainedTurn() throws {
        var lab=DarkMeter(emitter:.b)
        XCTAssertNil(lab.quietMeter)
        XCTAssertNil(lab.crossLeads(at:.on))
        lab.setVoltage(0)
        XCTAssertTrue(lab.pulse())
        XCTAssertNil(lab.crossLeads(at:.off))
        lab=unseal()
        XCTAssertNil(lab.quietMeter)
        XCTAssertNil(lab.crossLeads(at:.off))
        XCTAssertTrue(lab.leadTests.isEmpty)
        XCTAssertNil(lab.leadFinding)
        XCTAssertFalse(lab.report.contains("Leads crossed"))
    }

    func testLeadRoutingChangesOnlyWhereCurrentIsRead() throws {
        for source in DarkMeter.Channel.allCases {
            for order in [[DarkMeter.LeadTest.Brake.on,.off],[.off,.on]] {
                var lab=unseal(source,early:true)
                lab.inspect(at:25)
                _=lab.replayJump()
                XCTAssertTrue(lab.identifyChange(.direction))
                let quiet:DarkMeter.Channel=source == .a ? .b:.a
                XCTAssertEqual(lab.quietMeter,quiet)
                let shots=lab.shots,mark=lab.evidence,interval=lab.interval,dial=lab.dial
                for brake in order {
                    XCTAssertNil(lab.leadResult(brake))
                    let reading=try XCTUnwrap(lab.crossLeads(at:brake))
                    XCTAssertEqual(reading.direct.setting.lamp,.blue)
                    XCTAssertEqual(reading.direct.setting.ticks,brake.rawValue)
                    XCTAssertEqual(reading.direct.hit(source),brake == .off)
                    XCTAssertFalse(reading.direct.hit(quiet))
                    XCTAssertEqual(reading.hit(quiet),brake == .off)
                    XCTAssertFalse(reading.hit(source))
                    XCTAssertEqual(lab.crossLeads(at:brake),reading)
                    XCTAssertEqual(lab.leadResult(brake),reading)
                    if lab.leadResult(.off) == nil {
                        XCTAssertTrue(lab.leadFinding?.contains("cannot rule out") == true)
                    } else {
                        XCTAssertTrue(lab.leadFinding?.contains("meter \(quiet.rawValue) after the swap") == true)
                    }
                    XCTAssertTrue(lab.report.contains(reading.summary))
                    XCTAssertTrue(lab.report.contains(try XCTUnwrap(lab.leadFinding)))
                    XCTAssertEqual(lab.shots,shots)
                    XCTAssertEqual(lab.evidence,mark)
                    XCTAssertEqual(lab.interval,interval)
                    XCTAssertEqual(lab.dial,dial)
                    XCTAssertFalse(lab.checkedBoth)
                    XCTAssertNil(lab.lampFinding)
                }
                XCTAssertEqual(lab.leadTests.map(\.brake),order)
                let readings=lab.leadTests
                _=lab.checkMeters(with:.ultraviolet)
                _=lab.checkMeters(with:.bright)
                XCTAssertTrue(lab.checkedBoth)
                XCTAssertEqual(lab.leadTests,readings)
                XCTAssertTrue(lab.extendStudy())
                XCTAssertEqual(lab.leadTests,readings)
                XCTAssertEqual(lab.report.components(separatedBy:"Leads crossed").count,3)
                XCTAssertTrue(DarkMeter(emitter:source).leadTests.isEmpty)
            }
        }
    }

    func testMeterSwitchAcceptsOnlyTheOtherSocket() {
        for width:CGFloat in [316,352,410] {
            let r=MeterSwitch(size:CGSize(width:width,height:214))
            for i in 0...1 {
                let p=r.position(i),q=r.position(1-i)
                XCTAssertTrue(r.shouldSwap(from:p,to:q))
                XCTAssertTrue(r.shouldSwap(from:CGPoint(x:p.x+16,y:p.y-6),to:CGPoint(x:q.x-22,y:q.y+6)))
                XCTAssertFalse(r.shouldSwap(from:p,to:p))
                XCTAssertFalse(r.shouldSwap(from:.zero,to:q))
                XCTAssertFalse(r.shouldSwap(from:p,to:CGPoint(x:q.x-50,y:q.y)))
                XCTAssertFalse(r.shouldSwap(from:p,to:CGPoint(x:q.x,y:107)))
            }
        }
    }

    @MainActor
    func testCopiedAndPrintedLeadEvidenceTracksTheActualMeter() throws {
        for source in DarkMeter.Channel.allCases {
            var lab=unseal(source)
            lab.inspect(at:25)
            _=lab.replayJump()
            XCTAssertTrue(lab.identifyChange(.direction))
            XCTAssertFalse(lab.report.contains("Leads crossed"))
            _=try XCTUnwrap(lab.crossLeads(at:.on))
            let first=try XCTUnwrap(lab.leadFinding)
            XCTAssertTrue(first.contains("cannot rule out"))
            XCTAssertFalse(lab.report.contains("Leads crossed · 0.00 V"))
            if source == .a { try captureReport(lab,"Leads-NoSignal") }
            let zero=try XCTUnwrap(lab.crossLeads(at:.off))
            XCTAssertTrue(zero.direct.hit(source))
            XCTAssertFalse(zero.hit(source))
            let quiet=try XCTUnwrap(lab.quietMeter)
            XCTAssertTrue(zero.hit(quiet))
            let pdf=try printReport(lab,"Leads-Report-\(source.rawValue)")
            let log=try XCTUnwrap(pdf.string).split(whereSeparator:\.isWhitespace).joined(separator:" ")
            XCTAssertTrue(log.contains("Leads crossed · 0.80 V"))
            XCTAssertTrue(log.contains("Leads crossed · 0.00 V"))
            XCTAssertTrue(log.contains("tube \(source.rawValue) lit meter \(quiet.rawValue)"))
            XCTAssertFalse(log.contains(first))
            try captureReport(lab,"Leads-Recorded-\(source.rawValue)")
        }
    }

    @MainActor
    func testMeterSwitchScreens() throws {
        for source in DarkMeter.Channel.allCases {
            var lab=unseal(source)
            lab.inspect(at:25)
            _=lab.replayJump()
            XCTAssertTrue(lab.identifyChange(.direction))
            for (i,brake) in [DarkMeter.LeadTest.Brake.on,.on,.on,.off,.off,.on].enumerated() {
                if i == 2 || i == 4 { XCTAssertNotNil(lab.crossLeads(at:brake)) }
                let view=MeterWiring(lab:.constant(lab),announce:{ _ in },brake:brake,crossed:i != 0)
                let sample=VStack(spacing:16) { view }
                    .frame(width:754,height:442).padding(24).deskBackdrop()
                    .font(.system(size:15)).monospacedDigit().foregroundStyle(Color.white)
                    .preferredColorScheme(.dark).tint(.sea)
                try capture(sample,size:CGSize(width:802,height:490),name:"Switch-\(source.rawValue)-\(i)")
            }
            try capture(LampBench(lab:.constant(lab),announce:{ _ in },wiring:true),
                        size:CGSize(width:802,height:536),name:"Leads-\(source.rawValue)")
        }
    }
}
