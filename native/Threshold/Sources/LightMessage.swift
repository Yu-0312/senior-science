import Foundation

/// A raster is 64 equal-duration pulses, read from left to right and top
/// to bottom. Its one-bit display lights for any nonzero electron count.
/// Use the observations from the eight-pulse run as the transfer function.
/// No extra scans or unmeasured voltages enter the student's record.
struct LightMessage {
    enum Stop: Int, CaseIterable {
        case blue, low, high, dark
        var name: String {
            switch self {
            case .blue: "Below"
            case .low: "Low supply"
            case .high: "High supply"
            case .dark: "Above"
            }
        }
    }
    struct Calibration: Equatable {
        let wavelength: Int
        private let readings: [Beacon.RateRow]
        subscript(_ stop: Stop) -> Beacon.RateRow { readings[stop.rawValue] }

        init?(_ receiver: Beacon) {
            guard receiver.step == .finished,
                  let stress=receiver.stress, stress.passed,
                  let first=receiver.blueEvidence.first,
                  let high=receiver.firstDark,
                  let dark=receiver.scans.first(where:{ $0.ticks == high }),
                  let lower=receiver.rates(in:stress.lower),
                  let upper=receiver.rates(in:stress.upper),
                  let last=receiver.rates(in:dark) else { return nil }
            let limits = [first,lower,upper,last]
            guard zip(limits,limits.dropFirst()).allSatisfy({ $0.ticks < $1.ticks }) else { return nil }
            readings=limits
            wavelength=receiver.wavelength
        }
    }

    // The least significant bit in each byte is the leftmost column.
    static let heart: UInt64 = 0x00183C7EFFFF6624
    static let wave: UInt64 = 0x0060524989040600
    static let side=8
    static func electronCount(_ n:Int) -> String {
        "\(n) " + (n == 1 ? "electron" : "electrons")
    }
    static func pixelCount(_ n:Int,_ color:String) -> String {
        "\(n) \(color) " + (n == 1 ? "pixel" : "pixels")
    }
    private(set) var ink=heart
    private(set) var undo: [UInt64]=[]
    private(set) var cursor=27
    var stop=Stop.blue
    var bright=false
    var mixed: Bool { ink != 0 && ink != .max }
    func painted(_ i:Int) -> Bool {
        (0..<64).contains(i) && ink & (UInt64(1) << i) != 0
    }
    mutating func select(_ i:Int) {
        if (0..<64).contains(i) { cursor=i }
    }
    mutating func move(_ dx:Int,_ dy:Int) {
        cursor=Self.side*min(7,max(0,cursor/Self.side+dy))+min(7,max(0,cursor%Self.side+dx))
    }
    static func cell(x:Double,y:Double,size:Double) -> Int? {
        guard size.isFinite,size>0,x>=0,y>=0,x<size,y<size else { return nil }
        return min(7,Int(y/size*8))*8 + min(7,Int(x/size*8))
    }
    mutating func replace(with pattern:UInt64) {
        guard ink != pattern else { return }
        if undo.count>=32 { undo.removeFirst() }
        undo.append(ink)
        ink=pattern
    }
    mutating func restore() {
        if let previous=undo.popLast() { ink=previous }
    }
    /// One drag paints with a fixed brush (set or erase) and is one undo,
    /// even if the pointer doubles back or skips cells between events.
    struct Stroke {
        let draw: Bool
        var previous: Int
    }
    mutating func begin(_ i:Int) -> Stroke? {
        guard (0..<64).contains(i) else { return nil }
        let draw = !painted(i)
        replace(with:ink ^ (UInt64(1)<<i))
        select(i)
        return Stroke(draw:draw,previous:i)
    }
    mutating func drag(_ stroke:inout Stroke,to i:Int) {
        guard (0..<64).contains(i),i != stroke.previous else { return }
        let x=stroke.previous%8, y=stroke.previous/8
        let dx=i%8-x,dy=i/8-y,n=max(abs(dx),abs(dy))
        for j in 1...n {
            let col=x+Int((Double(j*dx)/Double(n)).rounded())
            let row=y+Int((Double(j*dy)/Double(n)).rounded())
            let mask=UInt64(1)<<(row*8+col)
            if stroke.draw { ink |= mask } else { ink &= ~mask }
        }
        stroke.previous=i
        select(i)
    }
    /// The shutter runs across the raster once. Stepping by a row uses
    /// the same readout when the system requests reduced motion.
    struct Sweep: Equatable {
        private(set) var cursor:Int?
        private(set) var running=false
        var shown:Int { (cursor ?? 63)+1 }
        var mask:UInt64 { UInt64.max >> (64-shown) }
        var complete:Bool { shown == 64 }

        // The idle screen already shows the entire picture. During a read,
        // picking a pixel rewinds or advances the shutter to that instant.
        mutating func inspect(_ i:Int) {
            guard cursor != nil, (0..<64).contains(i) else { return }
            cursor=i
            running=false
        }
        mutating func toggle(manual:Bool) {
            if manual {
                running=false
                if let i=cursor {
                    cursor = i == 63 ? nil : min(63, (i/8+2)*8-1)
                } else { cursor=7 }
            } else if running {
                running=false
            } else {
                if cursor == nil || cursor==63 { cursor=0 }
                running=true
            }
        }
        mutating func advance() {
            guard running,let i=cursor else { return }
            if i == 63 { self=Self() }
            else { cursor=i+1 }
        }
    }
    struct Frame: Equatable {
        let row: Beacon.RateRow
        let violet: UInt64
        let bright: Bool
        var background: Int { bright ? row.bright : row.faint }
        var received: UInt64 {
            (background>0 ? ~violet : 0) | (row.violet>0 ? violet : 0)
        }
        var lit: Int { received.nonzeroBitCount }
        var electrons: Int {
            row.violet*violet.nonzeroBitCount+background*(64-violet.nonzeroBitCount)
        }
        func electrons(through sweep:Sweep) -> Int {
            let count=(violet & sweep.mask).nonzeroBitCount
            return row.violet*count+background*(sweep.shown-count)
        }
        func spokenProgress(_ sweep:Sweep) -> String {
            let n=(received & sweep.mask).nonzeroBitCount
            let noun=sweep.shown==1 ? "pixel" : "pixels"
            return "\(n) of \(sweep.shown) \(noun) lit. " +
                LightMessage.electronCount(electrons(through:sweep)) + "."
        }
        func probe(_ i:Int) -> String {
            guard (0..<64).contains(i) else { return "" }
            let address=String(Array("ABCDEFGH")[i%8])+String(i/8+1)
            let marked=(violet & (UInt64(1)<<i)) != 0
            return address + (marked ? " · Violet 1×" : bright ? " · Blue 5×" : " · Blue 1×")
                + " → \(marked ? row.violet : background) e⁻"
        }
        func spokenProbe(_ i:Int) -> String {
            guard (0..<64).contains(i) else { return "" }
            let marked=(violet & (UInt64(1)<<i)) != 0
            let light=marked ? "Violet, one photon" : bright ? "Blue, five photons" : "Blue, one photon"
            let n=marked ? row.violet : background
            let count=n == 0 ? "Dark. No electrons collected." : n == 1
                ? "Lit. One electron collected." : "Lit. \(n) electrons collected."
            return "Column \(Array("ABCDEFGH")[i%8]), row \(i/8+1). " + light + ". " + count
        }
        var caption: String {
            if violet == 0 { return "No violet pixels. Draw a mark on the left." }
            if violet == .max { return "Every pixel is violet. Erase a few for contrast." }
            if received == violet { return "Only violet flashes register. The picture survives." }
            if background>0 { return "Blue and violet both register. The picture washes out." }
            return "No electrons arrive. The picture disappears."
        }
    }
    func frame(_ data:Calibration,at position:Stop?=nil) -> Frame {
        Frame(row:data[position ?? stop],violet:ink,bright:bright)
    }
    struct Note: Equatable {
        let frames: [Frame]
        let wavelength: Int
        var summary: String {
            let n=frames[0].violet.nonzeroBitCount
            return "Light message · 8 × 8 model from my readings\n" +
                LightMessage.pixelCount(n,"violet") + " at \(wavelength) nm · " +
                LightMessage.pixelCount(64-n,"blue") + " at 460 nm, \(frames[0].bright ? 5 : 1)×\n" +
                frames.map { "\($0.row.voltage) · \($0.lit) lit · " +
                    LightMessage.electronCount($0.electrons) }.joined(separator:"\n")
        }
        var pixels: [String] {
            (0..<8).map { y in
                (0..<8).map { x in
                    (frames[0].violet & (UInt64(1)<<(8*y+x))) == 0 ? "·" : "◆"
                }.joined()
            }
        }
    }
    func snapshot(_ data:Calibration) -> Note? {
        guard mixed,frame(data).received == ink else { return nil }
        let frames=Stop.allCases.map { frame(data,at:$0) }
        guard frames[1].received==ink,frames[2].received==ink else { return nil }
        return Note(frames:frames,wavelength:data.wavelength)
    }
}
