# Threshold 18

Two meters read zero. Does that prove no electrons escaped? Change one condition, pulse both tubes, then use the readings to explain how two different events could leave a meter dark.

Threshold is an English-language, offline Mac app with 226 interactive physics experiments across 12 topics. Its featured story opens four connected investigations of the photoelectric effect. No sign-in or internet connection is needed.

## Run locally

Open `Threshold.xcodeproj`, choose the **Threshold** scheme and **My Mac**, and press Command-R. Run the tests with Command-U. The icon, source and tests are included. The project has no package dependencies and requires no account, external assets, network connection or project generator. The deployment target is macOS 14. The local reference build used Xcode 26.6. The repository also includes a manual Xcode 27 validation job.

## Explore the library

All 226 instruments are available from the first screen. The three-minute story is a separate entry into the photoelectric effect. You can leave it for the library and return without losing the live session.

1. Press **Command-F** and search for **002**. Choose **Free fall**. In **Explore** measurements preview as you move the apparatus. In **Challenge** a new setting stays hidden until you ask for a reading.
2. Make a prediction before the first measurement if you wish. Try heights of 1 m and 4 m. Move the mint handle or use the controls below the model. Use **Record** or the amber switch. A second click on a measured switch replays the schematic motion.
3. Pin a reading as a baseline. When the readings answer the comparison question, choose **Use these readings**. On the drawing, calibrate both squares using the same distance scale. Then set the stopwatch to predict a third fall. Select **Check**. A revision explains which measurement the model missed. Compare an earlier attempt or return to the instrument.
4. After verification, compare the prediction with your measurements. Explain which reading changed your mind. Follow the related question to the pendulum. The link back returns to the original proof.
5. In **Teach**, each card has three starting points. **First** shows one observation, **Compare** shows a sufficient set and **Draw** starts a class discussion with an ungraded diagram. Switching stations resets the demonstration, leaving the personal notebook untouched.

Search by a topic, name, apparatus term or three-digit number. Select a star for quick access or pick a guided path. Drag the background to orbit, pinch or use the zoom buttons, and use the plus and minus controls for precise changes. Screens, timers and replay rates are schematic. Use the numerical readings for calculations. In identification tasks, the sample stays the same across all observations in a run.

### Local notebooks

**My work** and **Verified** on the library screen belong to the current Mac account. The app stores settings, observations, drawing choices, optional written notes and stars locally. It reconstructs readings from the simulation and rechecks saved solutions. Anyone who uses this account may see those notes. Avoid identifying information on a shared device.

Press **Command-S** in a lab to save a PDF. An unfinished observation stays marked as a draft. A classroom export uses a fresh example with no answers or private notes. Longer records continue on extra pages. **Start over** clears that experiment's run and may select another sample. Previously exported files remain separate.

Fourteen instruments now pose a different question on the drawing. If you recorded a solution or a draft on an earlier drawing, open the lab to continue with that instrument. Save a PDF before choosing **Start over** to try the new version. A fresh class demonstration uses the current drawing.

The featured investigation keeps its own session in memory. Use **My evidence** to save or copy the Dark meter report before quitting. The four investigations within that feature share a different control scheme, described below.

## Try the featured story

Choose **Start Threshold** on the library screen.

**Optional prediction** — Before making a second observation, press **Command-J**. Mark the farthest point an electron might have reached in each tube. If you think nothing moved, choose **At plate**. Vary the test voltage and compare the two predicted signals. Keeping a prediction sets the voltage for the next trial. Only a pulse records a measurement. You can edit your prediction until that next pulse.

**Compare** groups the 0% to 100% marks by the signal each would predict in the proposed test. Hold a voltage, move the slider and compare how many pairs of drawings each setting can distinguish. A drawing has one mark per tube. This comparison counts drawings without treating them as a probability distribution of actual materials. The hint only gives a direction. Once all remaining drawings predict the same pair of signals at every dial position, a finer instrument would be needed to tell them apart. For example, 49% and 50% both predict a signal at 0.39 V and no signal at 0.40 V.

Reopen the drawing to try other positions alongside your first marks. It compares only 460 nm, 1× pulses so that you can test the effect of brightness separately. A lit meter rules out a limit at or below its voltage. A dark meter includes the limiting case. A narrow band can still fit several positions. The marks represent your hypothesis.

Choose the range beside A or B to see the ruler and the recorded pulses that set its limits. The view magnifies narrow intervals up to 10×. On the original 460 nm setting, a signal at 0.39 V puts the farthest point above 48.75% of the gap. A zero at 0.40 V includes 50% as a possible endpoint. The open and filled ends keep this distinction visible when the ruler zooms in.

Read the silver zero as a measured absence of signal. A dashed ring with three dots marks an unmeasured setting, a clock marks a flight in progress, and the illuminated face indicates collection. While the sleeves are closed the two housings look alike. After opening them, follow the gold electron and use the meter to check whether it arrived.

1. In **Dark meter**, the opening pulse has already been recorded. Keep blue at 1×. Drag either brass slider all the way left to set both brakes to 0 V. Press Return to pulse both tubes. Once you have both readings, slide the handle back and forth to replay them. You can also use **1** and **2**. Which meter saw an electron only after you removed the brake? If you try 5× first, measure it with and without the brake. Then return to 1× at zero volts.
2. Choose the tube that released electrons. The sleeves open on the original pulse. Grab the glow, drag on the plot, or press **F**. The meter shows the recorded outcome and the model shows what is happening inside. Release between the plate and the turn. The plot holds this first frame. Drag across the turn on the time plot and release at the same distance, or use **J** to find the other pass. Try holding 28% and looking again at 72%. The circle and square refer to two instants in one electron’s flight. Select either time on the tube or in the comparison. What changed? Compare the arrows and both kinetic energies, then choose a finding.
3. Open **My evidence**. The graph marks your two instants, and the table shows which meter lit up at zero volts. Explain how both meters could go dark for different reasons. This completes the short investigation. Use **Command-R** to reopen the report during the extended investigation.

After the finding, slide to a new position. The plot gives you a second pair of times for comparison. At the turn, the two crossings merge. Select a saved time to return to your original pair. The report always keeps those original instants.

## Take your evidence with you

- **Copy** puts an image and the full text log on the clipboard.
- **Save PDF…** opens a system dialog. Choose a local destination to save a printable report. It pairs your recorded observations with the predicted path. The solid and dashed sections distinguish the directions in monochrome. The axis shows a fraction of the flight’s duration, so you can compare runs without measuring an absolute time.
- If you have saved a light message, compare its pattern with the receiver at four measured voltages on the last page. The diamond grid shows the violet pulses. Dark squares show where the receiver lit up.
- Previewing the report creates no file. Only an explicit save writes a report to the selected location.

## Test the explanation

- Inside **Faulty meter?**, choose **Test with leads**. Which meter should respond if the detector works but the tube emits nothing? Keep blue light fixed at 460 nm and 1×. Drag the plug on the right to the other socket or choose **Swap the leads**, then pulse. Try the same wiring at 0 V. Compare the two rows at each voltage. If the signal moves to the other meter, that meter can respond. Two dark readings alone are inconclusive.
- The swap tests only the output leads. Each tube keeps its material and voltage. The table compares the crossed reading with the original control at that voltage. A repeated setting recalls the stored reading. The report lists lead tests separately from the original pulses.
- **Test with light** keeps the brake at 0.80 V. Compare 5× blue with the original blue pulse. Then test 260 nm light at the original photon rate. Does the quiet meter ever respond? If you already recorded the pulse, **U** recalls it. Pull the time slider back to halfway. Both tubes start together, and 100% marks the end of the longer flight. The meter keeps the recorded outcome while the model shows the moving electron. Can you catch a moment when just one has arrived? Use **Pin frame** to save that model observation with your evidence. The voltage search still uses only 1× blue.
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

Tap a recorded reading on an instrument to replay it. You can rotate the instrument during playback. A window that is completely covered pauses the animation. Bring it back into view to continue from the same point. When the two tubes are playing, the shutters and electrons share a clock so that a hidden interval never counts as flight time.

Drag the instruments to turn them, or use the labelled views. **Model** opens an offline guide for the current lab with the assumptions and controls. The app uses text and symbols in addition to color, offers VoiceOver descriptions and respects Reduce Motion. Turn on Keyboard navigation in macOS settings to reach all controls with Tab.

| Key | Action |
| --- | --- |
| Command-1 through Command-4 | Switch labs |
| Command-J | Sketch a prediction before the second pulse in Dark meter, then test it against recorded readings |
| Arrow keys, Return, Escape | Adjust the focused scale, run the main action, dismiss a sheet |
| P | Pause motion, or open the pair map in Twin plates |
| 1, 2 | In Explain, replay the original blue pulse or the same lamp without the brake |
| B, then 1 through 5 | Open the photon budget in Guided lab and change the photon rate |
| F | Trace an electron, preview an unmeasured flight or exit the replay |
| J | Compare the two passes at this spot. From the turn or a plate, return to the held spot or move inside |
| D or E | In the replay decision, choose direction or kinetic energy |
| U | After solving the replay, check the two meters or revisit the result |
| Command-K | In the meter check, switch between light and lead tests |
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
| Command-S | Save a printable PDF from the report preview |
| E | Open the energy map after opposite readings in Mystery metal |
| M | Select a midpoint when offered |
| Command-L | Compare pulses in Dark meter or review measurements in the blind labs |

The split collar marks the measuring plane. Slide it across the tube using the ridged tab. Follow the circle on the way out and the square on the way back. A diamond means the flight touches the plane exactly at the turn. During replay each outline fills when the electron reaches the sensor. At very close contacts, compare the time labels and the two rows of marks.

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
| DetectorView, MeterWiring, TurnSketch, PulseComparison, VoltageWindow, ReceiverView, ReceiverScope, ReportGraphic, ReportPDF | Measurements, scope, adjustable scales and export |
| LightMessage, MessageView | Pixel editor, shutter, receiver predictions and pinned picture evidence |
| CutoffFit, ScanMap, PhotonBudget | Slope constraints, measured scan history and rate comparisons |
| Investigation, EnergyMap, Notebook, TwinView, HypothesisMap, Spectrum | Blind tests, competing predictions and evidence review |
| ThresholdApp, LabTheme, ThresholdMark, ModelGuide | App shell, guided experiment, controls and offline reference |
| LibraryHome, LibraryGuide, LabInvitation | Search, paths, optional predictions and related experiments |
| StudyRoom, Workbench, BenchControls, BenchJournal | Observations, comparison, classroom stations and save state |
| Observatory, Library/Inventory.json, Library/Observatory.js | Native JavaScriptCore model boundary, readable equations and individual instrument definitions |
| RigProjection, RigMesh, BenchRenderer, LiveBench | Projected stop positions, 3D geometry, Metal lighting, shadows and fallback rendering |
| EvidenceArt, LabPaper | Interactive vector diagrams, accessible controls and printable records |
| Tests/LibraryTests, RigTests, InstrumentControlTests, ShelfTests, NotebookTests, PaperTests | Coverage of instruments, judgment, controls, progress and export |
| Tests/ThresholdTests.swift | Physical boundaries, hidden-state isolation, predictions, evidence, replay and window captures |

## Local resources and credits

The educational content is an English adaptation of [Physics Lab, Taiwan Secondary Physics by Yu-0312](https://github.com/Yu-0312/senior-science). English text, interactive models, drawings and offline lessons were adapted for the native workspace. The project's original educational texts, activities and visual material are shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The project reserves rights to its code, name and marks. See the [project licensing notes](https://github.com/Yu-0312/senior-science/blob/main/LICENSE.md).

The native interface, notebook, gestures, mesh builder, renderer and PDF layout use Swift and Apple frameworks. A local JavaScriptCore context runs the same models and grading rules as the classroom version. It receives numerical settings and normalized coordinates. It has no web view, file access, network bridge or access to the learner's written notes. Rendering uses Metal with a software path when Metal is unavailable. Preview images were rendered from the included 3D geometry. The original physics source references for the featured story are listed above.

## Authorship and use

This study prototype was developed with extensive AI assistance. Codex generated the SwiftUI implementation, experiment logic, diagrams, icon, interface text and tests, and prepared the project. Claude Code reviewed keyboard input, readouts, the prediction model and classroom images. It edited the Swift drawing code for the instrument finishes, voltage carriage, part layering, sensor collar and contact markers, and the Metal shader for the instrument library. Codex adjusted the fill light and reflections for dark supports and pale gauge faces, corrected the collar edges at grazing angles, checked the sleeve and meter states, and compared the rendered frames for all 226 instruments. Antigravity proposed the scoring method for comparing two voltages. WorkBuddy contributed ideas for classroom questions in the companion web lab. It uses system fonts and symbols. No submission has been made to Apple.

The [2027 Swift Student Challenge rules](https://developer.apple.com/swift-student-challenge/policy/) require Xcode 27 or later for an Xcode app. The repository's manual workflow tests the archived project on a Mac with Xcode 27 or later. Check its result for the exact commit being considered. An applicant must satisfy the individual-work requirement, make significant personal technical contributions, understand and disclose the use of AI, and write their own responses. Do not represent this prototype as work completed solely by the applicant.
