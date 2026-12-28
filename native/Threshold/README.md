# Threshold 5

Two meters read zero. Does that prove that no electrons escaped? Change one condition, test both detectors and use the result to explain the two dark meters. This offline macOS experiment starts with a measurement that has two different physical explanations.

Switch between four investigations without losing your measurements. Your work lives in this window. Use Copy lab card or Copy lab notes before closing it to keep your results.

## Try it

Open Threshold.xcodeproj, choose the Threshold scheme and My Mac, and press Command-R. Run the tests with Command-U. This project includes its icon, code and tests. No dependency download, account, network connection or XcodeGen installation is required. The deployment target is macOS 14. The reference build used Xcode 26.6. An Xcode app for the 2027 Swift Student Challenge requires Xcode 27 or later.

- Dark meter. Change only the photon rate or turn off the electrical brake. Pulse both tubes. Compare the original blue-light reading with blue at 1× and 0 V. Choose which tube released electrons in the original pulse. The cutaway opens after your explanation agrees with the evidence. Scrub one flight or change the opposing voltage. Mark two readings 0.01 V apart on opposite sides of the stopping voltage. Make a prediction about five times the blue photon rate. Your answer is retained until you test it on a different detector.
- Receiver. Two violet pulses hide among six blue pulses. The wavelength and pulse positions change between investigations. Set the two ends of the bracket you just found and record a scan at each. Compare the counts. Measure the violet limit using a high brake, then narrow that interval one measurement at a time. Fit the fluctuating supply inside your measured range and test both extremes. The final field report includes your original prediction, the actual pair of readings, the clean interval and the operating margin. Copy field report places an image and plain text on the clipboard. Back to the tubes keeps both experiments intact.
- Mystery metal. Fire once. If electrons escape, a longer wavelength may still work. If they stay bound, try a shorter wavelength. Aim for one outcome of each kind, then move between them. Set a midpoint moves the dial without firing. Measurements shows how every pulse changed the possible range. A white tick marks your wavelength on each row. Replay an earlier test without adding a pulse. When the gap is 15 nm or less, identify the plate, check the work function, and copy your notes.
- Twin plates. A single flash tests two distinct plates. Before firing, use the spectrum to preview four counts. Each number tells how many remaining pairs predict that detector result. Compare the largest group at different wavelengths. Try to find an informative test, then fire. Identify both plates from your history and the four cutoffs. A wrong assignment points to a conflicting measurement. After solving, the app shows which recorded flashes suffice to establish the result. Use Evidence to replay them or copy your notes.
- Guided lab. Predict whether five times as many red photons will release electrons. Change the photon rate, shorten the wavelength, vary the rate at 460 nm, then replace sodium with zinc. Use the starting readings for comparison. Test your explanation at 400 nm and replay your four experiments.
- Accessibility. Use the spectrum or the arrow keys with focus on the scale. Press Return for the primary measurement action. In Mystery metal, M selects a midpoint and Command-L opens Measurements. P pauses moving diagrams. Twin plates uses a still detector display. Reduce Motion keeps a static illustration. Outcomes have text and shape cues. The detector can announce results with VoiceOver. Enable keyboard navigation in System Settings to focus all controls with Tab.

## Model

Dark meter measures collection, while Mystery metal and Twin plates measure emission. The two tubes use sodium and magnesium in random order. Light is normally incident in this simplified comparison. Motion in the cutaway follows the fastest electron along the normal. An electron crosses the collector with positive energy only if the initial kinetic energy in electron volts exceeds the retarding voltage in volts. The gap has a uniform field. Each flight is normalized to its own duration, so its duration on screen is not a time measurement. A reversing particle initially travels forward, loses kinetic energy to the field, and returns to the same plate.

At 460 nm, the model gives about 2.695 eV per photon, leaving 0.395 eV for a sodium photoelectron. The 0.39 V and 0.40 V observations bracket its stopping voltage. Magnesium stays below threshold. The UV lamp can check that both meters work, but changing wavelength alone does not isolate the original electric field.

The receiver applies the same sodium model to eight consecutive pulses of equal duration. The blue pulses contain 1 or 5 photons each. Two of the five single-photon slots instead use violet light at 410, 420 or 430 nm. The displayed counts assume ideal conversion and normal emission at the maximum speed. Actual electron energies have a distribution. A clear scan retains both violet pulses and removes the entire blue background. At fixed wavelength the collected count cannot increase with the opposing voltage, so testing both extremes is sufficient for every setting between them. Only observed adjacent readings count as evidence for each cutoff. The clean interval is reported on the 0.01 V grid.

Photon energy is hc divided by wavelength. Here hc is approximately 1239.84 eV nm. The detector compares unrounded energy with the work function. An emission at wavelength A and no emission at B imply A ≤ cutoff < B. In energy units, hc/B < work function ≤ hc/A. Bounds shown in eV are rounded outwards. A result outside the current interval may confirm existing evidence without narrowing it.

Work functions are representative sample values. Real surfaces vary. The rate assumes one escaping electron per absorbed photon at or above threshold. No multiphoton effect, surface losses or heating are modeled. The animation is illustrative. The blind detector conceals kinetic energy.

- OpenStax, University Physics Volume 3, section 6.2, The Photoelectric Effect. https://openstax.org/books/university-physics-volume-3/pages/6-2-photoelectric-effect
- Georgia State University, HyperPhysics, Work Functions for Photoelectric Effect. https://hyperphysics.phy-astr.gsu.edu/hbase/Tables/photoelec.html

## Code map

- DarkMeter.swift models the controlled comparison, voltage interval and motion. DetectorView.swift presents the experiment and its evidence card. FlightView.swift draws both instruments using SwiftUI Canvas and a shared clock.
- Beacon.swift evaluates the receiver, measured windows and stability at both limits. ReceiverView.swift draws the paired traces, reads back scans and guides the supply test.
- Experiment.swift contains the one-photon energy balance and guided state machine.
- Mystery.swift manages the blind detector, bounds, hint, evidence history and report.
- ThresholdApp.swift, Investigation.swift and Notebook.swift implement the guided and blind labs and the notebook.
- Twins.swift implements elimination over the twelve ordered pairs and identifies redundant measurements. TwinView.swift renders the two detectors and prediction chart.
- Chamber.swift and Spectrum.swift draw the chamber and the adjustable spectral scale.
- Tests/ThresholdTests.swift checks physical edges, replay, report freshness, search convergence, paired-plate forecasts, minimal evidence, and rendering. Screenshots are stored in the test result bundle.

## Authorship and use

This is a study prototype developed with extensive AI assistance. Codex generated the SwiftUI implementation, experiment logic, diagram, icon, interface text and tests, and prepared the project. The app uses system fonts and symbols. No submission has been made to Apple. Do not present this code as solely your own. An applicant must satisfy the current rules for individual work, substantial personal technical contributions, disclosure and personally written answers.
