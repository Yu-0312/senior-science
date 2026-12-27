import Foundation

/// Ideal one-photon model. Energies in eV, wavelengths in nm.
/// Incident photon flux is controlled independently of wavelength.
enum Metal: String, CaseIterable {
    case sodium = "Sodium"
    case zinc = "Zinc"

    case magnesium = "Magnesium"
    case copper = "Copper"

    // Representative surface values in eV. Actual samples vary.
    var workFunction: Double {
        switch self {
        case .sodium: 2.30
        case .zinc: 4.30
        case .magnesium: 3.68
        case .copper: 4.70
        }
    }
    var cutoff: Double { Beam.hc / workFunction }
}

struct Beam: Equatable {
    static let hc = 1239.841984
    var wavelength: Double = 650
    var flux: Double = 1
    var metal: Metal = .sodium

    var energy: Double { Self.hc / wavelength }
    // At 540 nm, two decimals would round the energy up to sodium's 2.30 eV.
    var photonLabel: String { String(format: "%.3f eV", energy) }
    var maximumEnergy: Double { max(0, energy - metal.workFunction) }
    var emits: Bool { energy >= metal.workFunction && flux > 0 }
    var yield: Double { emits ? flux : 0 }
    var band: String {
        switch wavelength {
        case ..<380: "Ultraviolet"
        case ..<450: "Violet"
        case ..<495: "Blue"
        case ..<570: "Green"
        case ..<590: "Yellow"
        case ..<620: "Orange"
        default: "Red"
        }
    }
}

enum Trial: Int, CaseIterable {
    case brightness, color, flux, material, conclusion

    var name: String {
        switch self {
        case .brightness: "Brightness"
        case .color: "Wavelength"
        case .flux: "Photon rate"
        case .material: "New metal"
        case .conclusion: "Your evidence"
        }
    }

    var initial: Beam {
        switch self {
        case .brightness: Beam()
        case .color: Beam(flux: 5)
        case .flux: Beam(wavelength: 460, flux: 1)
        case .material: Beam(wavelength: 460, flux: 5, metal: .zinc)
        case .conclusion: Beam(wavelength: 260, flux: 5, metal: .zinc)
        }
    }

    var question: String {
        switch self {
        case .brightness: "Can brighter red light free an electron?"
        case .color: "What if each photon carries more energy?"
        case .flux: "Do more blue photons make electrons faster?"
        case .material: "Blue worked on sodium. Can you free electrons from zinc?"
        case .conclusion: "One photon at a time."
        }
    }

    var prompt: String {
        switch self {
        case .brightness: "A beam hits a sodium plate. Predict what will happen if five times as many red photons arrive each second."
        case .color: "Keep the photon rate fixed. Slide toward shorter wavelengths until electrons leave the plate."
        case .flux: "Keep the light at 460 nm. Turn up the photon rate to 5× and compare both readings."
        case .material: "Zinc needs more energy. Find a wavelength that works, keeping the photon rate at 5×."
        case .conclusion: "First, the photon must free an electron. The remaining energy sets its maximum kinetic energy."
        }
    }

    func success(_ beam: Beam) -> Bool {
        switch self {
        case .brightness, .flux: beam.flux == 5
        case .color, .material: beam.emits
        case .conclusion: true
        }
    }

    var observation: String {
        switch self {
        case .brightness: "Each red photon still carries 1.907 eV. The plate needs 2.30 eV. More arrivals cannot close that gap."
        case .color: "Shorter waves carry more energy per photon. The first electrons escape near 539 nm on this plate."
        case .flux: "Five times the emission rate. The same maximum energy. More light at one wavelength changes the count."
        case .material: "Zinc needs 4.30 eV, so its cutoff is about 288 nm. Ultraviolet light does the job."
        case .conclusion: "Maximum kinetic energy = photon energy − work function."
        }
    }
}

struct Experiment {
    var trial: Trial = .brightness
    var beam = Beam()
    var prediction: Bool?
    var captures: [Beam] = []
    var answer: Metal?
    var selected = 3
    static let mystery = Beam(wavelength: 400, flux: 5)

    mutating func choose(_ candidate: Metal) {
        guard trial == .conclusion, candidate == .sodium || candidate == .zinc else { return }
        var test = Self.mystery
        test.metal = candidate
        answer = candidate
        beam = test
        if test.emits { selected = -1 }
    }
    var canRecord: Bool { prediction != nil && trial != .conclusion && trial.success(beam) }

    mutating func record() {
        guard canRecord, let next = Trial(rawValue: trial.rawValue + 1) else { return }
        captures.append(beam)
        trial = next
        if next != .conclusion { beam = next.initial }
    }

    mutating func back() {
        guard let previous = Trial(rawValue: trial.rawValue - 1), let capture = captures.popLast() else { return }
        answer = nil
        selected = 3
        trial = previous
        beam = capture
    }

    mutating func revisit(_ index: Int) {
        guard trial == .conclusion, answer == .sodium, captures.indices.contains(index) else { return }
        selected = index
        beam = captures[index]
    }
}
