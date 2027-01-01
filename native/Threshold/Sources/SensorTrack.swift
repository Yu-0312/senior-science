import AVFoundation
import SwiftUI

/// Optional sonification of a single flight. The low taps outside the
/// interval tell a listener even an empty reading has played. Each sensor
/// contact is placed at its analytic time, including the single touch at a
/// double root. No microphone, network, or audio files are needed.
struct SensorTrack {
    static let rate = 44_100
    static let lead = 0.30
    static let span = 2.0
    static let duration = lead * 2 + span
    let reading: FlightProbe.Reading


    /// A comparison uses one scale for both rows. Two near-simultaneous
    /// contacts can have different times even when both print as 0.25%.
    struct Clock {
        let places: Int
        init(_ instants: [Double]) {
            let times=Set(instants)
            let nearTurn=times.contains { $0 != 0.5 && abs($0-0.5)<0.01 }
            for precision in (nearTurn ? 3 : 2)...5 {
                let scale=pow(10.0,Double(precision+2))
                if Set(times.map { ($0*scale).rounded() }).count == times.count {
                    places=precision
                    return
                }
            }
            places=6
        }
        /// Intervals are calculated from the roots, never from printed
        /// times. Keep at least two significant digits for very short gaps.
        static func spacing(_ fraction: Double) -> String {
            guard fraction > 0 else { return "0%" }
            if fraction<1e-8 { return "<0.000001%" }
            let digits=min(6,max(2,Int(ceil(-log10(fraction)))-1))
            return String(format:"%.*f%%",digits,fraction*100)
        }
        func label(_ fraction: Double) -> String {
            String(format:"%.*f%%",places,fraction*100)
        }
    }
    var clock: Clock { Clock(reading.times) }
    var interval: Double? {
        guard case let .pair(out,back)=reading else { return nil }
        return back-out
    }
    var intervalLabel: String? {
        interval.map { Clock.spacing($0) }
    }
    var playbackHint: String {
        if let interval, interval*Self.span < 0.04 {
            let gap=interval*Self.span<0.0001 ? "<0.1 ms" : String(format:"%.1f ms",1000*interval*Self.span)
            return "Clicks are "+gap+" apart in replay. Use Out and Back to inspect each pass."
        }
        return "Each click marks a contact between two soft taps."
    }

    var onsets: [Double] {
        reading.times.map { Self.lead + Self.span * $0 }
    }
    static func fraction(at seconds: Double) -> Double {
        min(1,max(0,(seconds-lead)/span))
    }
    func events(at seconds: Double) -> Int {
        onsets.filter { seconds >= $0 }.count
    }
    func positionInTime(at seconds: Double, reduceMotion: Bool) -> Double {
        guard reduceMotion else { return Self.fraction(at:seconds) }
        let count=events(at:seconds)
        return count>0 ? reading.times[count-1] : 0
    }

    /// Mono PCM. A dull marker and a brief bright click are distinguishable
    /// without stereo hearing. Two overlapping clicks stay below full scale.
    func pcm() -> [Int16] {
        let rate=Double(Self.rate)
        var samples=[Double](repeating:0,count:Int(Self.duration*rate))
        func impulse(_ start: Double, marker: Bool) {
            let first=Int((start*rate).rounded())
            let count=Int((marker ? 0.085 : 0.055)*rate)
            for i in 0..<count {
                let x=Double(i)/rate
                let t=x*2*Double.pi
                let attack=min(1,x*1600)
                let decay=exp(-(marker ? 78 : 137)*x)
                let impact = marker
                    ? 0.13*(sin(175*t)+0.2*sin(401*t))
                    : 0.28*(sin(1320*t)+0.45*sin(3137*t)+0.13*sin(428*t))
                samples[first+i] += attack*decay*impact
            }
        }
        impulse(0.04,marker:true)
        for t in onsets { impulse(t,marker:false) }
        impulse(Self.duration-0.19,marker:true)
        return samples.map { Int16((max(-1,min(1,$0))*32767).rounded()) }
    }

    var wave: Data {
        let buffer=pcm()
        let bytes=buffer.count*2
        var data=Data(capacity:44+bytes)
        func int<T: FixedWidthInteger>(_ value: T) {
            var le=value.littleEndian
            withUnsafeBytes(of:&le) { data.append(contentsOf:$0) }
        }
        func label(_ tag:String) { data.append(contentsOf:tag.utf8) }
        label("RIFF"); int(UInt32(36+bytes)); label("WAVE")
        label("fmt "); int(UInt32(16)); int(UInt16(1)); int(UInt16(1))
        int(UInt32(Self.rate)); int(UInt32(2*Self.rate)); int(UInt16(2)); int(UInt16(16))
        label("data"); int(UInt32(bytes))
        #if _endian(little)
        buffer.withUnsafeBytes { data.append(contentsOf:$0) }
        #else
        for value in buffer { int(value) }
        #endif
        return data
    }
}

/// Marks stay at their analytic times. Separate vertical lanes keep the
/// outbound dot and hollow return leg legible even one pixel apart.
struct ContactScale: View {
    let reading: FlightProbe.Reading
    var duration=1.0
    var cursor: Double?
    var selected: Int?
    var seen: Int?
    var body: some View {
        Canvas { g,size in
            let x:(Double)->Double = { 8+(size.width-16)*$0 }
            let mid=size.height/2
            let base=Path(CGRect(x:8,y:mid-1,width:x(duration)-8,height:2))
            g.fill(base,with:.color(.secondaryInk.opacity(0.7)))
            for i in 0...10 {
                let p=x(Double(i)/10),half=i==5 ? mid-1 : 5.0
                let stroke=Path(CGRect(x:p-0.5,y:mid-half,width:1,height:2*half))
                g.fill(stroke,with:.color(.white.opacity(i==5 ? 0.42 : 0.25)))
            }
            let cap=Path(CGRect(x:x(duration)-1,y:mid-6,width:2,height:12))
            g.fill(cap,with:.color(.white.opacity(0.85)))
            if let cursor {
                let line=Path(CGRect(x:x(cursor)-1,y:1,width:2,height:size.height-2))
                g.fill(line,with:.color(.white))
            }
            let times=reading.times
            // A lone contact is the one on display, even if Back is still
            // selected from an earlier pair.
            let shown=selected.map { min($0,times.count-1) }
            for (i,t) in times.enumerated() {
                let instant=t*duration
                let p=x(instant)
                let y=mid+(times.count==2 ? (i==0 ? -5.5 : 5.5) : 0)
                let ink:Color=i==1 || reading == .tangent ? .amber : .sea
                // Fill is the contact state, shape is the direction. A replay
                // count decides first, then the clock, then the contact on
                // display. A pinned record has none of these and is complete.
                let meets=cursor.map { abs($0-instant)<1e-12 } ?? (seen==nil && shown==i)
                let passed=cursor.map { $0>instant } ?? shown.map { i<$0 } ?? true
                let reached=seen.map { i<$0 } ?? (meets || passed)
                let aligned=reached && meets
                let stem=Path(CGRect(x:p-0.8,y:min(mid,y),width:1.6,height:abs(mid-y)))
                g.fill(stem,with:.color(ink))
                func mark(_ r: Double) -> Path {
                    if reading == .tangent {
                        let d=r*1.3
                        return Path { m in
                            m.addLines([CGPoint(x:p-d,y:y),CGPoint(x:p,y:y-d),
                                        CGPoint(x:p+d,y:y),CGPoint(x:p,y:y+d)])
                            m.closeSubpath()
                        }
                    }
                    let box=CGRect(x:p-r,y:y-r,width:2*r,height:2*r)
                    return i==1 ? Path(roundedRect:box.insetBy(dx:0.4,dy:0.4),cornerRadius:1) : Path(ellipseIn:box)
                }
                if aligned {
                    g.fill(mark(6.4),with:.color(.white))
                    g.fill(mark(5),with:.color(.ink))
                }
                g.fill(mark(aligned ? 4 : 4.5),with:.color(ink))
                if !reached { g.fill(mark(2.6),with:.color(.ink)) }
            }
        }.frame(height:26).accessibilityHidden(true)
    }
}

@MainActor
final class SensorPlayback: ObservableObject {
    @Published private(set) var elapsed: Double?
    @Published private(set) var unavailable=false
    private var player: AVAudioPlayer?
    private var timer: Task<Void,Never>?
    var active: Bool { elapsed != nil }

    init(at seconds: Double? = nil) { elapsed=seconds }

    func stop() {
        timer?.cancel()
        timer=nil
        player?.stop()
        player=nil
        elapsed=nil
    }

    func start(_ track: SensorTrack, audible: Bool) {
        stop()
        unavailable=false
        if audible {
            if let audio=try? AVAudioPlayer(data:track.wave), audio.prepareToPlay(), audio.play() {
                player=audio
            } else {
                unavailable=true
            }
        }
        let began=ProcessInfo.processInfo.systemUptime
        elapsed=0
        timer=Task { [weak self] in
            while !Task.isCancelled {
                try? await Task.sleep(for:.milliseconds(25))
                guard !Task.isCancelled, let self else { return }
                let age=ProcessInfo.processInfo.systemUptime-began
                if age>=SensorTrack.duration+0.4 || (player.map { !$0.isPlaying } ?? (age>=SensorTrack.duration)) {
                    stop()
                    return
                }
                elapsed=player?.currentTime ?? age
            }
        }
    }
}
