import Foundation

/// A short, optional prediction precedes the first measurement. A second
/// question invites an experiment in a different context once the evidence
/// is verified. Keeping the questions out of the simulation protects the
/// separation between a learner's own words and the numerical assessment.
struct LabInvitation:Decodable {
    let id, predict, to, bridge:String
    static let questions:[String:Self] = {
        guard let url=Bundle.main.resourceURL?.appendingPathComponent("Library/Connections.json"),
              let data=try? Data(contentsOf:url),
              let list=try? JSONDecoder().decode([Self].self,from:data) else {return [:]}
        return Dictionary(list.map{($0.id,$0)},uniquingKeysWith:{a,_ in a})
    }()
}

extension LabSpec {
    var invitation:LabInvitation? {LabInvitation.questions[id]}
    var predictionPrompt:String? {invitation?.predict}
}

extension LabProgress {
    var hasNotes:Bool {
        !rows.isEmpty || !(prediction ?? "").trimmingCharacters(in:.whitespacesAndNewlines).isEmpty
    }
    mutating func validateResult(_ lab:LabSpec,in machine:Observatory?) {
        guard verified else{return}
        if let machine,
           let brief=try? machine.enter(lab,variant:variant,rows:rows,restoring:self),
           let keys=brief.keys, !keys.isEmpty, keys==evidence, brief.accepts(answer),
           let result=try? machine.review(answer),result.ok {
            boardVersion=brief.boardVersion
            return
        }
        verified=false
        reason=""
    }
}
