import Foundation
import JavaScriptCore

/// The inventory has one entry for each experiment. Equations, hand controls
/// and assessment functions are included as local, inspectable source files.
/// A blind experiment has a second list of samples, never a second dial.
struct LabSpec: Decodable, Identifiable, Hashable {
    struct Stop: Decodable {
        let n: Double
        let text: String
    }
    let id, title, topic, story, principle, task, lead: String
    let unit, number, variants: Int
    let kind, x: String
    let xs: [Stop]
    let z: String?
    let zs: [Stop]?
    let y: [String]
    var secondary: [Stop] { (kind == "R" || kind == "D") ? zs ?? [] : [] }
    var count: Int { xs.count * max(1, secondary.count) }
    var serial: String { String(format: "%03d", number) }
    var sealed: Bool { kind == "B" }
    func dials(_ cursor: Int, names: Bool = true) -> String {
        let first = (names ? x + "  " : "") + xs[cursor % xs.count].text
        guard !secondary.isEmpty, let z else { return first }
        return first + "  ·  " + (names ? z + "  " : "") + secondary[cursor / xs.count].text
    }
    func output(_ samples: [String]) -> String {
        zip(y, samples).map { $0 + "  " + $1 }.joined(separator: "  ·  ")
    }
    static func ==(l:Self,r:Self) -> Bool { l.id == r.id }
    func hash(into h: inout Hasher) { h.combine(id) }
}

struct LabBrief: Decodable {
    struct Axis: Decodable {
        let name: String
        let start: Int
        let steps: [String]
    }
    let samples: [[String]]
    let demo: [Int]
    let next: Int?
    let keys: [Int]?
    let need, ask, hint: String?
    let boardVersion: Int?
    let previousTitle, previousLead: String?
    let axes: [Axis]?
    var start: [Int] { axes?.map(\.start) ?? [] }
    func accepts(_ a: [Int]) -> Bool {
        guard let axes, !axes.isEmpty, axes.count == a.count else { return false }
        return zip(axes,a).allSatisfy { $0.steps.indices.contains($1) }
    }
}

struct InstrumentScene: Decodable {
    struct Pose: Decodable {
        let az, el, span: Float
        let at: [Float]
    }
    struct Component: Decodable {
        let kind, mat: String
        let at, a, b, normal: [Float]?
        let w, h, d, r, ry, rz, end, z, t, n: Float?
        let roll, pitch, yaw: Float?
        let points, profile, xy: [[Float]]?
        let pixels: [Int]?
    }
    struct Part: Decodable {
        let at: [Float]
        let label: String
        let key, kind: String?
        let points: [[Float]]?
        var movable: Bool { kind == "slide" || kind == "pad" }
        var record: Bool { key == "read" }
    }
    let camera: Pose
    let forms: [Component]
    let parts: [Part]
    let display: [String]?
}

struct MotionGuide: Decodable {
    let track: [[Double]]
    let ticks: [[Double]]?
    let start: [Double]
    let pad, precision: Bool
}
struct MotionHit: Decodable {
    let point: [Double]
    let cursor: Int
}
struct EvidenceDiagram: Decodable {
    struct Trace: Decodable {
        let p: [Double]
        let c: String
        let w: Double
        let fill, text: String?
        let dash, closed: Bool?
    }
    struct Grip: Decodable {
        let indices: [Int]
        let x, y, radius: Double
        let color, name, type: String
        let tap, mark, port: Bool
    }
    let marks: [Trace]
    let grips: [Grip]
    let live: String
    let values: [String]
}
struct EvidenceReview: Decodable {
    let ok: Bool
    let note: String
}

enum InstrumentError: LocalizedError {
    case resources
    case invalidSession
    case computation(String)
    var errorDescription: String? {
        switch self {
        case .resources: "The local experiment library could not be opened. Check that the Library folder is in the app bundle."
        case .invalidSession: "This observation is outside the instrument's range. Reopen the lab to restore the saved readings."
        case .computation(let detail): "The local simulation stopped. " + detail
        }
    }
}

struct LabCollection {
    static let bundled = Result { try LabCollection() }
    let entries: [LabSpec]
    let catalog: String
    let program: String
    init(bundle: Bundle = .main) throws {
        guard let folder = bundle.resourceURL?.appendingPathComponent("Library", isDirectory:true) else {
            throw InstrumentError.resources
        }
        let json = try Data(contentsOf: folder.appendingPathComponent("Inventory.json"))
        let list = try JSONDecoder().decode([LabSpec].self, from:json)
        guard list.count == 226, Set(list.map(\.id)).count == list.count,
              list.enumerated().allSatisfy({ index, lab in
                  index + 1 == lab.number && !lab.xs.isEmpty && lab.variants > 0 && (0..<12).contains(lab.unit)
              }) else { throw InstrumentError.resources }
        entries = list
        catalog = String(decoding: json, as:UTF8.self)
        program = try String(contentsOf:folder.appendingPathComponent("Observatory.js"),encoding:.utf8)
    }
}

/// One isolated context per open experiment. Native Swift controls the
/// workflow and all file access. Only numbers, keys and geometry cross this
/// boundary. No WebView, URL loading, JS exports or learner text in scripts.
final class Observatory {
    private let context: JSContext
    private let methods: JSValue
    private let decoder = JSONDecoder()
    init(_ library: LabCollection) throws {
        guard let js = JSContext() else { throw InstrumentError.resources }
        js.setObject(JSValue(object: library.catalog, in:js), forKeyedSubscript:"catalogJSON" as NSString)
        js.evaluateScript("const inventory = JSON.parse(catalogJSON);")
        js.evaluateScript(library.program)
        if let error=js.exception { throw InstrumentError.computation(error.toString()) }
        guard let bridge=js.objectForKeyedSubscript("laboratory"),bridge.isObject else { throw InstrumentError.resources }
        context=js
        methods=bridge
    }

    private func run(_ fn: String, _ args: [Any]) throws -> JSValue {
        context.exception=nil
        let value=methods.invokeMethod(fn,withArguments:args)
        if let error=context.exception { throw InstrumentError.computation(error.toString()) }
        guard let value,!value.isUndefined else { throw InstrumentError.computation(fn) }
        return value
    }
    private func payload(_ fn:String,_ args:[Any]) throws -> Data {
        let value=try run(fn,args)
        guard value.isString, let data=value.toString().data(using:.utf8) else { throw InstrumentError.invalidSession }
        return data
    }
    private func call<T: Decodable>(_ fn:String,_ args:[Any]) throws -> T {
        try decoder.decode(T.self,from:payload(fn,args))
    }
    func enter(_ lab:LabSpec, variant:Int, rows:[Int], restoring draft:LabProgress? = nil) throws -> LabBrief {
        guard (0..<lab.variants).contains(variant), rows.count <= lab.count,
              rows.allSatisfy({(0..<lab.count).contains($0)}),Set(rows).count == rows.count else {
            throw InstrumentError.invalidSession
        }
        return try call("select",[lab.id,variant,rows,draft?.boardVersion ?? 0,
                                   draft?.evidence ?? [],draft?.answer ?? []])
    }
    func scene(_ cursor:Int, reference:Int?, time:Double = 1, preview:Bool = false) throws -> InstrumentScene {
        try call("instrument",[cursor,reference ?? -1,time,preview])
    }
    // The bridge still updates its current instrument for hit testing. Compare the
    // entire response, including handles, camera and readings, before decoding.
    func replayScene(_ cursor:Int,reference:Int?,time:Double,preview:Bool,
                     previous:inout Data?) throws -> InstrumentScene? {
        let bytes=try payload("instrument",[cursor,reference ?? -1,time,preview])
        guard bytes != previous else {return nil}
        let scene=try decoder.decode(InstrumentScene.self,from:bytes)
        previous=bytes
        return scene
    }
    func tap(_ cursor:Int, _ key:String) throws -> Int {
        Int(try run("pick",[cursor,key]).toInt32())
    }
    func begin(_ part:Int, projected:[[Double]], width:Double,height:Double, start:CGPoint?=nil) throws -> MotionGuide? {
        let room=start.map{pt in [pt.x,pt.y,width-pt.x,height-pt.y].map{max(1,$0-3)}} ?? []
        return try call("begin",[part,projected,width,height,room])
    }
    func track(_ cursor:Int, key:String, dx:Double,dy:Double) throws -> MotionHit? {
        try call("move",[cursor,key,dx,dy])
    }
    func diagram(_ indices:[Int]) throws -> EvidenceDiagram? {
        try call("describe",[indices])
    }
    func locate(_ a:[Int],at p:CGPoint) throws -> Int {
        Int(try run("locate",[a,Double(p.x),Double(p.y)]).toInt32())
    }
    func move(_ a:[Int], grip:Int, from:CGPoint, to:CGPoint) throws -> [Int]? {
        try call("moveGrip",[a,grip,Double(from.x),Double(from.y),Double(to.x),Double(to.y)])
    }
    func review(_ a:[Int]) throws -> EvidenceReview? {
        try call("check",[a])
    }
}
