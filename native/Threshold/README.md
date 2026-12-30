# Threshold 12

Two meters read zero. Does that prove no electrons escaped? Change one condition, pulse both tubes, then use the readings to explain how two different events could leave a meter dark.

Threshold is an English-language, offline Mac app with four connected investigations. Switch labs to keep exploring with your observations intact. Copy your lab notes or field report before closing the window. No data is sent anywhere.

## Run locally

Open `Threshold.xcodeproj`, choose the **Threshold** scheme and **My Mac**, and press Command-R. Run the tests with Command-U. The icon, source and tests are included. The project has no package dependencies and requires no account, external assets, network connection or project generator. The deployment target is macOS 14. The reference build used Xcode 26.6.

## Try a short experiment

1. In **Dark meter**, the opening pulse has already been recorded. Keep blue at 1×. Drag either brass slider all the way left to set both brakes to 0 V. Press Return to pulse both tubes. Once you have both readings, slide the handle back and forth to replay them. You can also use **1** and **2**. Which meter saw an electron only after you removed the brake? If you try 5× first, measure it with and without the brake. Then return to 1× at zero volts.
2. Choose the tube that released electrons. The sleeves open on the original pulse. Grab the glow, drag on the plot, or press **F**. The meter shows the recorded outcome and the model shows what is happening inside. Release between the plate and the turn. The plot holds this first frame. Drag across the turn on the time plot and release at the same distance, or use **J** to find the other pass. For example, try holding 28% and looking again at 72%. What changed? Compare the arrows and both kinetic energies, then choose a finding.
3. Open **My evidence**. The graph marks your two instants, and the table shows which meter lit up at zero volts. Explain how both meters could go dark for different reasons. This completes the short investigation. **Copy** puts an image and your full text log on the clipboard. Use **Command-R** to reopen the report during the extended investigation.

## Test the explanation

- **Faulty meter?** keeps the brake at 0.80 V. Compare 5× blue with the original blue pulse. Then test 260 nm light at the original photon rate. Does the quiet meter ever respond? If you already recorded the pulse, **U** recalls it. Pull the time slider back to halfway. Both tubes start together, and 100% marks the end of the longer flight. The meter keeps the recorded outcome while the model shows the moving electron. Can you catch a moment when just one has arrived? Use **Pin frame** to save that model observation with your evidence. The voltage search still uses only 1× blue.
- **Sensor** opens the measured tube. From a traced frame use **G** to put the probe at that exact position. Try the next graduation, or choose **At turn** to test the difference between touching the plane once and crossing it twice.

## Measure the cutoff and build a receiver

1. Choose **Find the stopping voltage**. Try the midpoint and record. At 0.40 V, compare the electron’s kinetic energy with the electrical barrier. Would one tick less let the electron through? Take a second reading. Choosing a suggested voltage prepares a new test. **Preview flight** lets you explore the model before firing a pulse. Use **T** to see the closest approach and **K** to put two measured launches on one clock. If you already measured the bracket, you can proceed directly to the prediction.
2. Predict whether a fivefold photon rate changes the stopping voltage. In **Receiver**, scan the two ends of your blue interval. At which voltage do just two pulses survive? Use the extra energy per photon to shift the dashed band on **Predict only**. The voltage stays fixed while you make a prediction. Press **V** to switch between the two tools without losing your draft. **Save & set** moves the dial. Scan to take a reading and check a neighboring tick. Or choose **Measure without a prediction** to try a midpoint. Press **G** and drag across the voltage scale or use the arrow keys to compare measured scans. Empty positions have no reading.
3. Drag the supply bracket over the measured violet window. Use the arrow keys for fine adjustments. Can both ends stay in range while the supply drifts? **Test both extremes** checks the setting. Choose **View my report** to see your findings or read the full log. **Copy** writes a graphic and text to the clipboard only when pressed.

## Follow the signal

- Choose **Send a light picture** in Receiver. Draw a symbol or select **Wave**. Turn up the blue background. Can you increase the number of electrons while keeping the same number of lit pixels? Watch the picture at all four recorded voltages. Use **Read** to send the pixels in order. Drag across the receiver to stop at one flash. Pin an intact picture to compare the four predictions in your report.
- Choose **Try a third color** in Receiver. Two lines fit the blue and violet readings. Move the green dial until they predict different outcomes for a 500 nm pulse. Test the pulse. Does a neighboring measurement support the remaining line? Look at the range of slopes still allowed by your data.

## Other investigations

- **Mystery metal** gives a yes or no answer to each pulse. Before a pulse you can predict **Escape** or **Stay bound** and compare the outcome with your guess in the log. Find one wavelength that releases electrons and another that leaves them bound. Open **Energy map** to drag along the photon energy curve. The bars compare how much of each range would remain after either possible outcome. Try balancing the wavelength ranges, then the energy ranges. Send a setting back to the lamp without firing. Narrow the wavelength interval to 15 nm or less, identify your sample and use **Measurements** to replay the evidence.
- **Twin plates** tests two distinct metals with one flash. Open **Pair map** to see all twelve ordered possibilities. Move the spectrum to forecast the four possible detector patterns. Select a cell to inspect that hypothesis or the first flash that ruled it out. After identifying both plates, remove flashes from your proof one at a time. See which alternatives return. This leaves your original log untouched.
- **Guided lab** starts with a prediction about brighter red light. Change the photon rate, shorten the wavelength, vary the rate at 460 nm, then replace sodium with zinc. Press **B** and try one to five photons. Zoom in on the escape energy to see how much energy one photon can deliver. The preview leaves your readings intact. Compare each trial with its starting readings. Apply your explanation at 400 nm and replay your four experiments.

## Input and accessibility

Drag the instruments to turn them, or use the labelled views. **Model** opens an offline guide for the current lab with the assumptions and controls. The app uses text and symbols in addition to color, offers VoiceOver descriptions and respects Reduce Motion. Turn on Keyboard navigation in macOS settings to reach all controls with Tab.

| Key | Action |
| --- | --- |
| Command-1 through Command-4 | Switch labs |
| Arrow keys, Return, Escape | Adjust the focused scale, run the main action, dismiss a sheet |
| P | Pause motion, or open the pair map in Twin plates |
| 1, 2 | In Explain, replay the original blue pulse or the same lamp without the brake |
| B, then 1 through 5 | Open the photon budget in Guided lab and change the photon rate |
| F | Trace an electron, preview an unmeasured flight or exit the replay |
| J | Compare the two passes at this spot. From the turn or a plate, return to the held spot or move inside |
| D or E | In the replay decision, choose direction or kinetic energy |
| U | After solving the replay, check the two meters or revisit the result |
| T | Show the closest approach on a near-threshold flight |
| V | Switch between the prediction ruler and the dial until a prediction is saved in Receiver |
| G | In Move sensor, use the traced position. In Receiver, open the scan map |
| D | Send a light picture after the supply test |
| 1 through 4 | In the picture editor, compare four measured voltages |
| R | In the editor, read, pause or resume the picture. With Reduce Motion, advance by one row |
| Arrow keys, Space | Move and paint on the sender. On the receiver, trace a pulse or toggle playback |
| Command-Z | Undo a stroke or pattern change |
| H | Test a third color after both extremes pass in Receiver |
| I, S | Inspect a tube or jump to the sensor on a measured pulse |
| L, R | Listen to the sensor, replay silently or stop an active replay |
| K | Compare flights, or compare two pulses with the sensor fixed in place |
| Command-R | Reopen the evidence after solving the replay |
| Shift-Command-C | Copy the field report from its preview |
| E | Open the energy map after opposite readings in Mystery metal |
| M | Select a midpoint when offered |
| Command-L | Compare pulses in Dark meter or review measurements in the blind labs |

**Listen** is opt-in. The app generates the sound locally, with no recording or microphone access. Two low taps surround a two-second replay of one flight. A sharper click marks each encounter with the sensor. At the turn there is just one contact. Near the turn two clicks can be too close to hear separately. The count and the exact timeline positions stay visible. Reduce Motion shows the individual contacts without sweeping the playhead across the graph.

## Model

Photon energy is hc divided by wavelength, with hc ≈ 1239.84 eV·nm. Emission requires energy at least equal to the work function. The detector uses unrounded energies. Emission at A and no emission at B imply A ≤ λ₀ < B. Thus hc/B < φ ≤ hc/A. The reported work function limits are rounded outwards. In Energy map the bars show widths in nm and eV. They do not assign probabilities to hidden metals. The split controls minimize the larger remaining width on a 5 nm grid.

Dark meter measures collection. Mystery metal and Twin plates measure emission. Dark meter uses sodium and magnesium in random order. The fastest electron travels normal to the plate through a uniform field. Reaching the collector with positive energy requires an initial kinetic energy in electron volts greater than the opposing voltage in volts. At 460 nm each photon carries about 2.695 eV, leaving about 0.395 eV after escape from sodium. Readings at 0.39 V and 0.40 V bracket the stopping voltage. Magnesium stays below its emission threshold.

Each single-flight view uses a fraction of that flight’s total duration. In **Compare flights** and **Compare here**, both trajectories use the return flight as the unit of time. The collected particle stays at the detector once it arrives. The sensor calculates both crossing times at positions short of the turn. At the turn they coincide. Beyond it neither crossing exists. Times and positions are normalized. No absolute tube dimensions or measured flight times are implied.

The receiver applies the sodium model to eight equal-duration pulses. Blue pulses contain 1 or 5 photons. Two of the five single-photon slots use violet light at 410, 420 or 430 nm. A clean scan keeps both violet pulses and rejects the blue background. At fixed wavelength the collected count cannot increase with opposing voltage, so testing both extremes suffices for every setting in between. Only observed adjacent readings establish each cutoff. The clean interval is reported on the 0.01 V grid.

Each light picture uses the three pulse responses already recorded at each of four voltages. It predicts a sequence of 64 independent flashes. Each output pixel can display only dark or lit. A single arrival and five arrivals look identical. The count below the display can distinguish them. A partial read includes only the pulses through the current cursor. Drawing, replaying and pinning a picture leave the measured scan log unchanged.

On the same sodium plate the escape cost cancels when subtracting the two energy balances. The difference in electron volts per photon predicts the change in stopping voltage in volts. A shift of a measured blue bracket is still an estimate. Its rounded limits can be a tick away from the adjacent readings that actually bracket the violet cutoff. The dashed prediction leaves the scan history untouched.

In the third-color experiment, a hit means the true stopping voltage exceeds the brake setting. A miss sets an inclusive upper limit. Each trial thus places one bound on the intercept of a line through stopping voltage versus frequency. The work function is unknown but common to the plate. For a slope to work, every lower intercept bound must lie below every upper bound. Eliminating the shared intercept gives an open interval of slopes, displayed with endpoints rounded outward. In mV/THz the slope has the same numerical value as Planck’s constant in units of 10⁻¹⁵ eV·s. This interval describes the model and dial resolution. The accepted value is about 4.13567 in these units.

Work functions are representative. Real surfaces vary. The ideal detector assumes one escaping electron at maximum speed per absorbed photon above threshold. Energy spread, surface losses, heating and multiphoton effects are omitted. Colors, apparatus proportions and moving particles illustrate the model.

- [OpenStax, University Physics Volume 3, §6.2, The Photoelectric Effect](https://openstax.org/books/university-physics-volume-3/pages/6-2-photoelectric-effect)
- [NIST CODATA, Planck constant in eV/Hz](https://physics.nist.gov/cgi-bin/cuu/Value?hev%7Csearch_for=planck+contant)
- [Georgia State University, HyperPhysics, Work Functions for Photoelectric Effect](https://hyperphysics.phy-astr.gsu.edu/hbase/Tables/photoelec.html)

## Code map

| Files | Responsibility |
| --- | --- |
| Experiment, DarkMeter, Mystery, Twins, Beacon | Physical model, observations, progression and evidence |
| InstrumentArt, VacuumTube, EmitterRig, Chamber | Locally drawn perspectives, optical bench, vacuum tubes and plates |
| FlightView, FlightProbe, SensorTrack, GateComparison, FlightPair, FlightComparison, TubeInspector | Inspection, virtual sensor, optional timed clicks and aligned flight replay |
| DetectorView, PulseComparison, VoltageWindow, ReceiverView, ReceiverScope, ReportGraphic | Measurements, scope, adjustable scales and export |
| LightMessage, MessageView | Pixel editor, shutter, receiver predictions and pinned picture evidence |
| CutoffFit, ScanMap, PhotonBudget | Slope constraints, measured scan history and rate comparisons |
| Investigation, EnergyMap, Notebook, TwinView, HypothesisMap, Spectrum | Blind tests, competing predictions and evidence review |
| ThresholdApp, LabTheme, ThresholdMark, ModelGuide | App shell, guided experiment, controls and offline reference |
| Tests/ThresholdTests.swift | Physical boundaries, hidden-state isolation, predictions, evidence, replay and window captures |

## Authorship and use

This study prototype was developed with extensive AI assistance. Codex generated the SwiftUI implementation, experiment logic, diagrams, icon, interface text and tests, and prepared the project. It uses system fonts and symbols. No submission has been made to Apple.

The [2027 Swift Student Challenge rules](https://developer.apple.com/swift-student-challenge/policy/) require Xcode 27 or later for an Xcode app. This reference build has not been validated with that toolchain. An applicant must satisfy the individual-work requirement, make significant personal technical contributions, understand and disclose the use of AI, and write their own responses. Do not represent this prototype as work completed solely by the applicant.
