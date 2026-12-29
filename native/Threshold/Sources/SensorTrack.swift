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
