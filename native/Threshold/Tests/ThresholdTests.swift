import XCTest
import SwiftUI
@testable import Threshold

final class ThresholdTests: XCTestCase {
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

    @MainActor
    func testDarkMeterScreens() throws {
        var lab=DarkMeter(emitter:.b)
        for i in 0...12 {
            switch i {
            case 1: lab.setLamp(.bright); lab.pulse()
            case 2: lab.setLamp(.blue); lab.setVoltage(0); lab.pulse()
            case 3: lab.diagnose(.a)
            case 4: lab.diagnose(.b)
            case 5: lab.midpoint();lab.pulse();lab.midpoint()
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
        let renderer=ImageRenderer(content:FieldNote(lab:lab))
        let image=try XCTUnwrap(renderer.nsImage)
        XCTAssertEqual(image.size.width,600)
        try capture(FieldNote(lab:lab),size:image.size,name:"FieldNote")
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
}
