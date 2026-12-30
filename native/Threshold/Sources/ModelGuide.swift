import SwiftUI

/// Works without a network connection. Every entry begins on the current
/// experiment, and opening the reference never fires a pulse or advances time.
struct ModelGuide: View {
    let mode: LabView.Mode
    enum Section: String, CaseIterable { case task = "This lab", model = "Physics", controls = "Controls" }
    @State var section: Section = .task
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(alignment: .leading,spacing:13) {
            HStack {
                ThresholdMark().frame(width:37,height:37)
                Text(mode.rawValue).font(.system(size:24,weight:.bold,design:.rounded))
                Spacer()
                Button("Done") { dismiss() }.keyboardShortcut(.defaultAction)
            }
            Picker("Guide",selection:$section) {
                ForEach(Section.allCases,id:\.self) { Text($0.rawValue) }
            }.labelsHidden().pickerStyle(.segmented)
            ScrollView {
                VStack(alignment:.leading,spacing:11) {
                    switch section {
                    case .task: task
                    case .model: theory
                    case .controls: controls
                    }
                }.padding(.trailing,10).frame(maxWidth:.infinity,alignment:.leading)
            }.id(section)
        }
        .padding(24).frame(width:664,height:518).deskBackdrop()
        .font(.system(size:15)).lineSpacing(2).foregroundStyle(.white)
        .preferredColorScheme(.dark)
    }

    private func note(_ title: String,_ detail: String) -> some View {
        VStack(alignment:.leading,spacing:5) {
            Text(title).font(.headline).foregroundStyle(Color.sea).accessibilityAddTraits(.isHeader)
            Text(detail).fixedSize(horizontal:false,vertical:true)
        }.accessibilityElement(children:.combine)
    }

    @ViewBuilder private var task: some View {
        switch mode {
        case .dark:
            note("What does a silent detector mean?",
                 "Only electrons reaching the far end light the meter. Can a silent reading tell you what happened at the source? Inspect a tube to locate its parts.")
            note("Plan a comparison",
                 "Each pulse tests both tubes together. Change one condition at a time. In Explain, press 1 or 2 to replay the two blue pulses with the brake on or off.")
            note("Once the tubes open",
                 "Choose Trace electron. Drag the glowing point toward the mesh. The arrow scales with speed. Near the turn, a separate chevron shows direction. Release to mark a spot. Drag across the time plot and stop at that distance again, or press J.")
            note("Catch a returning electron",
                 "Press S on a recorded pulse and drag the ring. Press L to hear the contacts or R to replay silently. Can you make two clicks merge? Compare here holds the ring in place across two voltages.")
            note("Use your evidence",
                 "Test both blue limits. Subtract the photon energies to predict the change in stopping voltage. Move the dashed band. Save & set moves the dial, then Scan takes a reading. Or measure without predicting and try a midpoint.")
            note("Keep the beacon",
                 "Select any of the eight pulses. Follow its count across scans. A robust setting keeps the same signal at both extremes of the power supply. Open your report to review the log or copy it.")
            note("Send a light picture",
                 "After testing both limits, press D to paint in violet. Press 1–4 to try voltages from your log. Press R to read the picture. Drag across the receiver to stop at a flash or use its arrow keys. Can a brighter blue background change the count without changing which pixels light up?")
        case .mystery:
            note("Find the longest useful wavelength",
                 "Choose a wavelength. You can predict escape or no escape before firing. Tuning clears a pending prediction. Measurements keeps it with the pulse once you fire. Find one outcome of each kind.")
            note("Read the bounds",
                 "An escape sets a lower bound on the cutoff wavelength. A failure gives an upper bound. The gap narrows in 5 nm steps. A midpoint splits the possible interval in two.")
            note("Compare the two scales",
                 "Press E after opposite readings. Drag on the energy map or try the two split buttons. Shorter wavelengths carry more energy per photon. The bars show widths of possible ranges, not probabilities. Set transfers your choice to the lamp without firing.")
            note("Identify the sample",
                 "Once the gap is narrow enough, compare the possible work functions with the reference plates. Use Measurements to revisit earlier evidence without firing another pulse.")
        case .twins:
            note("One beam, two surfaces",
                 "The plates are different. Both receive the same wavelength at once. Each can emit independently. A flash gives one of four patterns.")
            note("Read the forecast",
                 "Every bar counts the possible pairs that would produce that pattern. A setting that predicts the same pattern for every remaining pair cannot distinguish them.")
            note("Explore the pair map",
                 "Press P to preview a wavelength without firing. Select any pair to see its prediction or the flash that ruled it out. After identification, press P again to remove evidence and see which pairs return.")
        case .guided:
            note("Make a prediction",
                 "Four short trials let you vary photon rate, wavelength and metal. Commit to what you think will happen, then adjust the highlighted control.")
            note("Watch three quantities",
                 "The lamp sets the energy in each photon. The middle meter counts relative emission. The last shows the fastest electron’s kinetic energy. A dash means there is no escaping electron to measure.")
            note("Compare and record",
                 "Compare with start brings back the original settings. Return to live measurements to record your evidence, then apply it to a new lamp.")
        }
    }

    private var theory: some View {
        Group {
            Text("E = hc / λ\nKₘₐₓ = E − φ   when E ≥ φ")
                .font(.system(size:19,weight:.medium,design:.monospaced)).foregroundStyle(Color.sea)
                .frame(maxWidth:.infinity,alignment:.leading).padding(14).panel(14)
            note("From light to motion",
                 "One photon supplies E to one electron. Escape requires at least φ, the work function. We use hc ≈ 1239.84 eV·nm and compare unrounded energies.")
            note("Across a uniform field",
                 "Crossing V volts costs V electron volts. A signal requires positive speed at the collector. A returning electron turns halfway through its flight time.")
            note("Model limits",
                 "Above threshold, each absorbed photon launches one electron along the axis at maximum speed. We omit energy spread, losses, heating and multiphoton effects. Paths and colors are illustrative.")
            Text("Work functions vary by surface. Values from Georgia State University, HyperPhysics.")
                .foregroundStyle(Color.secondaryInk).font(.callout)
        }
    }

    private var controls: some View {
        Group {
            note("⌘1–4    Switch labs", "Each lab keeps its own progress while you move between them.")
            note("Tab    Move between controls", "Use arrows on sliders. Return runs the default action. Escape closes a sheet. Enable Keyboard navigation in macOS settings for all buttons.")
            note("P    Pause or resume", "Freezing the particles keeps all readings. Reduce Motion also stops them. In Twin plates, P opens the pair map instead.")
            note("I    Inspect a tube", "Drag a tube to rotate. Double-click to reset. Select a part to learn what it does. After opening the tubes, press S on a recorded pulse to place the sensor.")
            note("U    Check both meters", "After solving the replay, keep the original brake and test a faster photon rate or a shorter wavelength. Both tubes start together. The longer flight sets the clock. You can replay either test without adding a pulse.")
            note("E    Energy map", "In Mystery metal, explore the range between opposite readings.")
            note("B    Energy per photon", "In Guided lab, use 1–5 for the photon rate. Zoom to threshold to inspect the energy near the escape cost. This preview leaves your readings intact.")
            note("F    Trace electron", "Enter or exit a replay without adding a pulse. Stop at a spot inside the gap. Use the plot or press J to find its other pass. Use D for direction or E for kinetic energy. After solving, Command-R reopens your evidence. In Move sensor, G transfers a measured position at full precision.")
            note("T    Closest approach", "Select the small ruler beside the tube to pause the replay at its closest point to the mesh. The ruler magnifies the final 4% of the gap.")
            note("V    Violet prediction", "Switch between predicting a cutoff and changing the voltage. The draft stays separate until you save it. Scan to make a measurement.")
            note("G    Scan map", "In Receiver, drag or use the arrows to move between measured voltages. Check one pulse across scans. Before the supply test, choose Replay to revisit a reading.")
            note("K    Compare flights", "Compare two launches and pin a moment. Inside Move sensor, K compares two pulses at the same sensor position.")
            note("H    Try a third color", "After signal recovery, choose a voltage where the two fitted lines disagree. One green pulse can rule out a line. Use a second pulse to check the other one.")
            note("M    Choose a midpoint", "Available when the experiment offers one. Use ⌘L to compare pulses in Dark meter or open Measurements in Mystery metal.")
        }
    }
}
