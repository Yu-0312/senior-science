import Foundation

/// Keep a small term index. Matching whole word starts prevents "light"
/// from finding "flight". Serial numbers work with or without zero padding.
struct LabSearch {
    private let title:[String]
    private let detail:[String]
    private let heading:String
    private let number:Int

    private static let aliases:[String:String]=[
        "Ω":"ohm","λ":"wavelength","ν":"frequency",
        "θ":"angle","π":"pi","Δ":"change"
    ]

    static func tokens(_ string:String)->[String] {
        string.components(separatedBy:CharacterSet.alphanumerics.inverted)
            .filter{!$0.isEmpty}
            .map {aliases[$0] ?? $0.folding(options:[.diacriticInsensitive,.caseInsensitive,.widthInsensitive],
                                             locale:Locale(identifier:"en_US_POSIX")).lowercased()}
    }

    init(_ spec:LabSpec) {
        number=spec.number
        let keyword=Self.tokens(spec.id)
        heading=keyword.joined(separator:" ")
        var subjects=keyword+Self.tokens(spec.title+" "+spec.task)
        if spec.unit==8 || ["em-spectrum","photoelectric","solar-cell","spectroscopy"].contains(spec.id) {
            subjects+=["light"]
        }
        title=subjects
        let secondary=spec.secondary.isEmpty ? "":(spec.z ?? "")
        let units=spec.y.joined(separator:" ")
        detail=Self.tokens([spec.topic,spec.story,spec.lead,spec.x,secondary,units].joined(separator:" "))
    }

    func relevance(_ words:[String])->Int? {
        if words.count==1,let first=words.first,let serial=Int(first) {
            return serial==number ? 0:nil
        }
        if heading==words.joined(separator:" ") {return 0}
        var cost=1
        for word in words {
            if title.contains(word) {continue}
            if title.contains(where:{$0.hasPrefix(word)}) {cost+=1;continue}
            if detail.contains(word) {cost+=2;continue}
            if detail.contains(where:{$0.hasPrefix(word)}) {cost+=3;continue}
            return nil
        }
        return cost
    }
}
