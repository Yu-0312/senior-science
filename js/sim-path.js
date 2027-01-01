/*
 * sim-path.js — 自學版：左邊實驗台，右邊一張卡，一次只做一件事
 *
 * 量到的問題（2026-12，226 個實驗的中位數，1366×768）：自學版一頁有 6 個畫面長，
 * 第一個畫面就有 54 個可以按的東西，同一段說明重複三次；猜答案的題目排在讀數後面，
 * 再往下捲就先看到答案。東西都有用，但是同時攤開，學生不知道從哪裡開始。
 *
 * 這裡沒有拿掉任何功能，只是換成四步，一次看一步：
 *   先猜   只有一個問題
 *   動手   只留要動的那個參數，用自己選的條件量出一組對照
 *   看懂   結果圖、量到的規律、公式、重點
 *   練習   挑戰與題目，一次一題
 * 碼錶、單步、匯出這些收進「工具」；記錄表、課本銜接、學習單收進頁尾的「更多」。
 * 想一次看全部的人按「一次看全部」，就回到原本的版面（記在 pl-layout）。
 *
 * 只搬動和收合現有的區塊，不重做它們：預測、挑戰、題目、結果圖都還是原本的模組在管。
 * 教師演示版、關卡挑戰版、自訂實驗室都不套用。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;
  const el = PL.el, STEPS = [["guess", "先猜"], ["try", "動手"], ["why", "看懂"], ["use", "練習"]];
  const glide = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const say = (tag, cls, parent, text) => { const n = el(tag, cls, parent); n.textContent = text; if (PL.subscripts) PL.subscripts(n); return n; };
  const button = (cls, parent, text, fn) => { const b = say("button", cls, parent, text); b.type = "button"; b.addEventListener("click", fn); return b; };
  const quote = t => "「" + t + "」";

  // 依原實驗的主控制項與讀值設計。x、y 是以畫面單位表示的設定或讀值分界，
  // still 對照零與非零，first 保留基準，per 和 over 從實測數字算 y/x 或 x/y。
  // wide 的探究重點在另一個可見現象，讀值仍要有足夠的比較範圍。
  const COMPARISONS={
    "ticker-tape": ["y",0.5,"調整小車質量，讓第 5 點速度分別低於和達到 0.5 m/s"],
    "motion-sensor": ["over",1,"移動時間不變，試兩段距離。能用平均速度算回時間嗎？","距離 ÷ 平均速度（s）"],
    "reaction-time": ["y",10,"前方 10 m 有一道線。換車速，試反應距離不到和達到 10 m 的情況"],
    "incline": ["still",0,"從靜止開始，換兩種傾角，讓木塊一次不滑、一次有下滑加速度"],
    "incline-applied-force": ["per",1,"斜面角度不變，換兩種質量，比較每公斤的正向力","每公斤的正向力（N/kg）"],
    "table-hanger": ["still",0,"改變桌上物體的質量，找出系統加速和不加速的兩種情況"],
    "rope-over-edge": ["x",0.5,"繩子垂下不到一半和至少一半，瞬時加速度有什麼不同？"],
    "wall-friction": ["per",1,"換兩種向牆推的力，算算最大靜摩擦力是推力的幾倍","最大靜摩擦力 ÷ 推力"],
    "stacked-block-friction": ["y",10,"上方木塊要多重，接觸面才能提供 10 N 靜摩擦力？找出不足和足夠的兩例"],
    "two-rope-equilibrium": ["y",50,"假設左繩張力達 50 N 就警示。調整重物，找出警示前後的負載"],
    "atwood": ["wide",0,"右邊砝碼不動。把左側質量換成一輕一重，比較兩次繩張力"],
    "newton3": ["over",1,"改變兩車互推的力，用左車的加速度大小估算左車質量","力 ÷ 加速度大小（kg）"],
    "torque-equilibrium": ["per",1,"力臂不動，換左邊砝碼。每公斤能提供多少力矩？","左力矩 ÷ 左側質量（N·m/kg）"],
    "force-table": ["wide",0,"固定兩力的夾角，改變第一個力。比較合力箭頭的長度與方向"],
    "apparent-weight": ["y",500,"改變乘客質量，讓體重計讀數一次不到、一次至少有 500 N"],
    "spring-series-parallel": ["wide",0,"保持第二根彈簧不變，換上較軟和較硬的第一根，量串聯等效彈性常數"],
    "rolling-motion": ["x",30,"用小於 30° 和至少 30° 的斜面，比較物體滾下時的加速度"],
    "lever-machine": ["over",1,"支點不動，掛上兩種負載。各需要多少力才能平衡？","負載 ÷ 所需施力"],
    "pulley-system": ["y",200,"以 200 N 為參考。換兩種負載，讓實際施力分別低於和達到這個值"],
    "contact-pressure": ["y",101.3,"接觸面積不變，改變垂直力，讓壓力跨過一大氣壓的近似值 101.3 kPa"],
    "truss-bridge": ["y",1000,"若上弦中央受力達 1 kN 就須檢查，試一座未達和一座達標的橋跨"],
    "incline-friction-coefficient": ["wide",0,"保持接觸材質不變，在同一木板上換輕、重木塊，比較臨界角"],
    "impulse": ["per",1,"改變作用力，讀兩次衝量。能反推施力持續多久嗎？","衝量 ÷ 作用力（s）"],
    "center-of-mass": ["y",5,"調整右側質量，找出質心落在 5 m 刻度左邊和到達或超過該刻度的兩種配置"],
    "rocket-equation": ["per",1,"燃料比例不變。用兩種噴氣速度，算出速度改變是噴氣速度的幾倍","速度改變 ÷ 噴氣速度"],
    "multistage-rocket": ["y",5000,"假設任務需要 5 km/s 的速度改變。調排氣速度，找出兩級合計不足及足夠的設定"],
    "water-rocket": ["still",0,"逐次改變噴射推力，比較火箭仍在架上和開始向上加速的情況"],
    "crumple-zone": ["y",50,"假設平均緩衝力達 50 kN 就亮燈。換車輛質量，找會亮和不會亮的例子"],
    "skateboard-push": ["per",1,"保持推力，試兩段不同的作用時間。比較每秒能讓對方增加多少速度","對方速度 ÷ 時間（m/s²）"],
    "work-power": ["per",1,"速度與角度不變，試兩種施力，看看每牛頓能提供多少功率","功率 ÷ 施力（W/N）"],
    "energy-track": ["y",2,"換起始位置，在軌道上找一處低於 2 m 和一處至少 2 m 高的地方"],
    "power-lab": ["over",1,"用相同時間完成不同的功。從作功和平均功率能還原時間嗎？","作功 ÷ 平均功率（s）"],
    "friction-thermal": ["wide",0,"讓木塊在同一處停下，改變摩擦係數，對照初速和產生的熱量"],
    "energy-forms": ["per",100,"調整兩次輸入能量。每次有多少百分比轉成有用的輸出？","有用輸出占比（%）"],
    "simple-machine-efficiency": ["y",1000,"機器要完成 1 kJ 的有用功。試一種輸入功不足、另一種足夠的設定"],
    "hydroelectric-power": ["y",1000,"改變流量，讓水力發電的輸出功率一次不到 1 MW、一次至少有 1 MW"],
    "loop-track": ["per",1,"由同一高度出發，改變小車質量，對照每公斤的總力學能","總力學能 ÷ 質量（J/kg）"],
    "circular": ["per",1,"同一轉盤上選兩種半徑，量線速率。用這兩筆分別求角速度","線速率 ÷ 半徑（rad/s）"],
    "centripetal": ["y",0.5,"保持轉速，改變橡皮塞質量，讓向心力分別低於和達到 0.5 N"],
    "vertical-circle": ["wide",0,"換兩種最低點速率，比較底點張力，再看繩子能否全程拉緊"],
    "rotation-dynamics": ["over",1,"保持轉動慣量，試兩種力矩。量角加速度，反推轉動慣量","力矩 ÷ 角加速度（kg·m²）"],
    "cavendish-balance": ["y",100,"假設儀器只能分辨 100 μrad 以上的扭轉角。換大鉛球質量，找能分辨和不能分辨的兩例"],
    "conical-pendulum": ["y",45,"改變轉速，讓擺線與鉛直線的張角分別小於和達到 45°"],
    "damped-oscillation": ["per",100,"保持阻尼，先後用不同振幅起振。5 秒後各剩原來的百分之多少？","剩餘振幅占起始振幅（%）"],
    "resonance": ["wide",0,"改用弱阻尼和強阻尼，觀察振幅是驅動端的幾倍"],
    "coupled-oscillators": ["y",0.2,"改變耦合彈簧，讓交換頻率分別低於和達到 0.2 Hz"],
    "physical-pendulum": ["y",2,"只改繞質心的轉動慣量，找一次擺動不到 2 秒和至少 2 秒的設定"],
    "resonance-phase-lag": ["y",90,"慢慢改變驅動頻率，在相位差不到 90° 和至少 90° 時各量一次"],
    "pendulum-measure-g": ["y",2,"想做每秒走半個週期的鐘。試兩種擺長，讓週期分別不到和達到 2 秒"],
    "spring-measure-k": ["per",1,"掛上兩種砝碼，對照每公斤的砝碼會讓彈簧伸長幾公分","靜態伸長 ÷ 質量（cm/kg）"],
    "buoyancy": ["y",100,"改變物體密度，讓它一次部分露出，一次完全沒入。讀出沒入比例"],
    "spring-scale-buoyancy": ["y",10,"換兩種密度，讓物體在空氣中的重量分別不到和達到 10 N"],
    "gas": ["y",101.3,"體積和溫度不變，調分子數，讓壓力跨過約一大氣壓的 101.3 kPa"],
    "heat": ["wide",0,"保留第二個物體的溫度，讓第一個物體變冷或變熱。比較熱平衡溫度"],
    "phase-change": ["y",60,"加熱功率不變，調整質量。找出一分鐘內能熔完和需要至少一分鐘的兩例"],
    "thermal-expansion": ["y",1,"接縫留了 1 mm。試兩種原長，讓伸長量一次用不完、一次用盡這道縫"],
    "viscosity-reynolds": ["y",2300,"管徑固定，找出雷諾數小於 2300 和至少 2300 的兩種流速"],
    "continuity-hydraulic": ["y",1000,"要舉起 1000 N 的負載。調整活塞面積比，找出舉升力不足和足夠的設定"],
    "density-lab": ["y",1,"體積不動，改變物體質量。讓密度分別低於和達到水的近似密度 1 g/cm³"],
    "atmospheric-pressure": ["per",1,"內外壓力不變，換兩種開口面積，用合力估算半球內外的壓差","壓差合力 ÷ 面積（kPa）"],
    "calorimetry-mixing": ["y",40,"混合後想得到 40 °C 的水。只調熱水溫度，找出未達和達到目標的兩次結果"],
    "u-tube-manometer": ["y",100,"換兩種壓力差，讓兩側液面高度差一次不到、一次至少有 1 m"],
    "metal-specific-heat": ["wide",0,"熱金屬條件不變，換兩種水的初溫，觀察平衡溫度"],
    "heat-conduction": ["per",1,"銅棒長度不變，改變兩端溫差。每相差 1 °C 會傳多少熱功率？","導熱功率 ÷ 溫差（W/°C）"],
    "newton-cooling": ["y",30,"室溫不變，改變熱水初溫，讓溫差一次小於 30 °C、一次至少有 30 °C"],
    "four-stroke-engine": ["x",3000,"低於每分鐘 3000 轉和至少每分鐘 3000 轉時，分別量出引擎的輸出功率"],
    "brownian-diffusion": ["wide",0,"用冷水和熱水各試一次，從顆粒擴散係數比較熱運動"],
    "superposition": ["wide",0,"波 2 的設定不變。放大和縮小波 1 的振幅，觀察合成振幅"],
    "standing-wave": ["first",1,"先試基頻，再任選一個較高的諧波，比較頻率與波腹的數目"],
    "resonance-tube": ["first",1,"找基音和另一個共鳴模式，沿管長方向比較波長"],
    "sound-properties": ["x",1,"把相對振幅調到小於 1 和至少 1，分別量出聲級"],
    "echo-ultrasound": ["y",10,"改變回波時間，找出障礙物距離不到 10 m 和至少 10 m 的情況"],
    "seismic-waves": ["y",1,"改變地面振動頻率，觀察相對反應何時不到 1 倍、何時達到 1 倍"],
    "seismic-triangulation": ["y",100,"調 P、S 波到時差。找出震源距測站不到 100 km 和至少 100 km 的例子"],
    "resonance-tube-sound-speed": ["x",512,"選低於 512 Hz 和至少 512 Hz 的音叉，對照第一共鳴長"],
    "sound-vacuum": ["x",50.65,"把罩內氣壓調到小於半個大氣壓和至少半個大氣壓（50.65 kPa），比較空氣密度"],
    "mirror": ["wide",0,"物距固定，改變鏡子的焦距。沿主軸對照兩次的像距"],
    "lens": ["wide",0,"蠟燭不動，換長、短焦距的透鏡，比較清晰成像的位置"],
    "dispersion": ["x",45,"用小於 45° 和至少 45° 的入射角，追蹤綠光在第一面的折射角"],
    "critical-angle": ["y",45,"假設入射角為 45°。調折射率，讓臨界角一次小於 45°、一次至少 45°"],
    "refraction-slab": ["per",1,"換兩片厚度不同的平行玻璃，對照每毫米厚度造成的側向位移","側向位移 ÷ 厚度"],
    "optical-instruments": ["y",10,"目鏡不變，替換物鏡。讓角放大率一次不到、一次至少 10 倍"],
    "thin-film": ["y",400,"改變膜厚，讓儀器選出的反射增強波長一筆短於 400 nm、一筆至少 400 nm"],
    "fizeau-light-speed": ["y",0.5,"換齒數，讓光來回時齒輪轉過的量一次不到、一次至少有半個齒距"],
    "fiber-optics": ["y",50,"換光纖長度，找出傳輸強度不到和達到原來一半的情況"],
    "human-eye": ["wide",0,"物體位置不變，調水晶體焦距，比較兩次像的位置和視網膜的距離"],
    "lens-combination": ["wide",0,"保持第二片透鏡不動，更換第一片的焦距。比較組合後的等效焦距"],
    "prism-spectrometer": ["x",60,"以正三角形為參考。選小於 60° 和至少 60° 的頂角，讀出折射率"],
    "lens-focal-measurement": ["y",1,"鏡片不動，換物距，找出像比物體小和不小於物體的兩種放大率"],
    "apparent-depth": ["per",1,"換兩種水深，在每個位置比較視深占實際深度的比例","視深 ÷ 實際深度"],
    "plane-mirror": ["wide",0,"把鏡子移高和移低，對照視線實際用到多少鏡面"],
    "brewster-angle": ["x",45,"改變入射角，讓它一次小於 45°、一次至少有 45°，比較折射角"],
    "ohms": ["over",1,"不換電阻，調兩種電壓。由電流回推電阻值","電壓 ÷ 電流（Ω）"],
    "iv-measurement": ["y",0.5,"假設電表在 0.5 A 處有條紅線。調電源電壓，讓安培計分別低於和達到這條線"],
    "closed-circuit-emf": ["over",1,"保持負載不變，換兩種電動勢。用電流估算含內電阻的總電阻","電動勢 ÷ 電流（Ω）"],
    "resistors": ["wide",0,"只更換 R₁，保留原來的接法。比較兩次電路的等效電阻"],
    "capacitor": ["y",0.5,"想要半秒的時間常數。換電阻，讓時間常數分別低於和達到 0.5 s"],
    "circuit-sandbox": ["wide",0,"接線保持原狀，換用不同電動勢的電池，觀察電池電流"],
    "kirchhoff": ["y",0.5,"調整電源電壓，讓同一支路一次流不到 0.5 A、一次至少流過 0.5 A"],
    "meter-loading": ["y",5,"伏特計不變，換待測電阻，找出並聯量測誤差不到和達到 5% 的例子"],
    "electrostatic-shield": ["per",1,"只改外加電場，讀出殼外表面感應的面電荷密度。比較兩次的比值","面電荷密度 ÷ 電場（pF/m）"],
    "rl-transient": ["over",1,"只換電感，測兩次時間常數，反推迴路的電阻","電感 ÷ 時間常數（Ω）"],
    "diode-rectifier": ["y",5,"整流後想得到平均 5 V。調輸入振幅，找出平均輸出不足和足夠的兩例"],
    "semiconductor-led": ["y",500,"調整能隙，在發光波長短於和不短於 500 nm 時各取一筆"],
    "electrostatic-induction": ["y",30,"改變帶電棒電量，讓驗電器葉片的平衡張角一次不到 30°、一次至少 30°"],
    "household-circuit": ["y",100,"用總功率模擬增減電器，量出負載率未達和達到額定 100% 的兩種情況"],
    "voltage-divider": ["y",3,"要取出 3 V，電阻不換。調輸入電壓，讓輸出電壓分別低於和達到目標"],
    "electrolysis": ["per",1,"通電時間相同，換兩種電流，算每安培能析出多少銅","析出銅質量 ÷ 電流（mg/A）"],
    "bode-low-pass": ["y",-3,"掃過訊號頻率，讓電壓增益一次低於 −3 dB、一次至少達到 −3 dB"],
    "wire-resistivity": ["y",5,"同一種線材能接多長？換導線長度，讓歐姆計讀數分別低於和達到 5 Ω"],
    "resistance-vs-temperature": ["x",25,"在低於 25 °C 和至少 25 °C 的環境，分別量一次熱敏電阻"],
    "equipotential-mapping": ["y",5,"探針固定，改變電源電壓，找出探針電位不到和達到 5 V 的兩組設定"],
    "parallel-plate-capacitor": ["per",1,"極板不動，換兩種電池電壓，從儲存的電量估算電容量","電量 ÷ 電壓（nF）"],
    "current-field": ["per",1,"羅盤不動，改變電流，比較每安培在羅盤處產生的磁場","磁場 ÷ 電流（μT/A）"],
    "lorentz": ["y",3,"磁場不變，改變速率，讓迴轉半徑一次不到 3 cm、一次至少 3 cm"],
    "induction": ["wide",0,"把磁鐵放在同一位置，換一強一弱的磁鐵，比較穿過一匝的磁通量"],
    "ac-generator": ["per",1,"轉速不變，換兩種匝數，求每匝能貢獻多少感應電動勢峰值","峰值 ÷ 匝數（V/匝）"],
    "mass-spec": ["y",1,"調整選擇器電場，找出選擇速率低於和達到 10⁵ m/s 的兩種條件"],
    "ampere-force": ["y",0.5,"固定導線和磁場，改變電流，讓磁力分別低於和達到 0.5 N"],
    "motional-emf": ["per",1,"同一根導棒用兩種速率推動，算每 1 m/s 能感應出多少電動勢","感應電動勢 ÷ 速率（V·s/m）"],
    "rail-rods": ["y",1.5,"改變磁場，讓軌道上的導棒感應出低於和達到 1.5 V 的電動勢"],
    "coil-torque": ["per",1,"線圈方向固定，換兩種電流，算每安培產生的力矩","力矩 ÷ 電流（N·m/A）"],
    "hall-effect": ["per",1,"同一試片和磁場下，改變電流，從霍爾電壓算出電壓與電流的比值","霍爾電壓 ÷ 電流（mΩ）"],
    "current-balance": ["y",0.98,"把 100 g 砝碼的重量約 0.98 N 當參考，換電流，讓天平受力分別低於和達到它"],
    "eddy-current": ["per",1,"試兩種磁鐵速度，用煞車力和速度的比值比較阻尼","煞車力 ÷ 速率（N·s/m）"],
    "electromagnet": ["per",1,"固定電流和鐵芯條件，換兩種匝數，從鐵芯端的磁場估算每匝的平均貢獻","鐵芯端磁場 ÷ 匝數（mT/匝）"],
    "dc-motor": ["still",0,"調整電源電壓，讓馬達先後呈現靜止和轉動兩種狀態。比較轉速"],
    "cyclotron-frequency": ["per",1,"用同一種粒子，換兩種磁場，算每特斯拉對應的迴旋頻率","迴旋頻率 ÷ 磁場（MHz/T）"],
    "mutual-induction": ["y",1,"改變原線圈的電流變化率，讓副線圈感應電壓大小分別低於和達到 1 V"],
    "halflife": ["y",10,"改變半衰期，讓 10 秒後平均剩下的原子核一次少於 10 個、一次至少 10 個"],
    "rutherford": ["y",30,"入射條件不變，改變核電荷，讓粒子散射角一次小於 30°、一次至少 30°"],
    "solar-cell": ["y",100,"面板條件不變，換兩種輻照度，讓電力輸出分別低於和達到 100 W"],
    "bohr-hydrogen": ["wide",0,"保留同一個起始高能階，改變落回的能階，比較放出光子的能量"]
  };

  function wanted(root) {
    const view = document.getElementById("exp-view"), body = document.body.classList;
    return !!(view && view.contains(root) && view.classList.contains("is-path") && !body.contains("stage-only") && !body.contains("demo-mode"));
  }

  function build(context, api) {
    const root = context.root, view = document.getElementById("exp-view"), id = context.id;
    const q = s => root.querySelector(s), all = s => Array.from(root.querySelectorAll(s));
    const stage = q(".sim-stage"), visual = q(".sim-visual-panel"), deck = q(".sim-control-deck"), controls = q(".sim-controls");
    const transport = q(".sim-transport"), practice = document.getElementById("practice-list"), finish = document.getElementById("finish-card");
    const lesson = PL.lesson(id) || {}, ins = context.insight || null;
    const lead = i => (i && i.primary && !i.primary.slider.named && /^(up|down|flat|peak)$/.test(i.primary.direction) ? i.primary : null);
    const base = lead(ins); let rel = base;             // rel 會跟著選項換（凸透鏡 → 凹透鏡），見 pl-rule
    const own = PL.ask ? PL.ask(context) : null;       // 量不到規律的 13 個實驗：問題和做法是自己寫的（teaching-notes.js 的 ASK）
    const canGuess = !!(own || (rel && rel.direction !== "peak" && q(".sim-predict")));
    const steps = STEPS.filter(s => s[0] !== "guess" || canGuess);
    const guessKey = "pl-guess-" + id, WORD = { up: "變大", down: "變小", flat: "幾乎不變" };
    // 儀表上的顯示名稱可能註明「大小」。儲存仍沿用原量名，避免舊筆記斷開。
    const caption = r => r.readout.displayLabel || r.readout.label;
    const X = () => quote(rel.slider.label), Y = () => quote(PL.quantity(caption(rel)));

    /* ---------- 進度：每個實驗記住做到哪一步 ---------- */
    const store = window.PhysicsLabSafe.makeStore(() => localStorage);
    const saved = store.object("pl-path")[id] || {}, done = new Set(saved.d || []);
    const asked = (/[?&]step=(\w+)/.exec(location.hash) || [])[1];
    let linked=window.PhysicsLabSafe.questionLink(location.hash,id);
    function replaceStepHash(hash){
      if(location.hash!==hash)history.replaceState(history.state,"",hash);
      const language=document.querySelector(".lang-link");
      if(language)language.hash=hash;
    }
    function replaceQuestion(target){
      if(!linked)return;
      const hash=target || "#"+id+"?step=use";
      replaceStepHash(hash);
      linked=target?window.PhysicsLabSafe.questionLink(hash,id):null;
    }
    const useKey = "pl-path-use-" + id, numberKey = "pl-path-number-" + id, spanKey = "pl-path-try-" + id;
    const write = (key, data) => {
      const ok=store.set(key,data);
      if (!ok) warning.textContent = "無法儲存進度，重新整理前請先記下作答內容。";
      return ok;
    };
    let prediction = store.get(guessKey, null);
    let at = "", used = 0, lo = Infinity, hi = -Infinity, tried = done.has("try");      // tried：動手這一步夠了，可以看懂為什麼
    const keep = score => {
      // 另一個分頁可能剛交完作業。換步驟不能撤銷已做過的題目，也不能用舊成績蓋掉新成績。
      const m = store.object("pl-path"), latest = m[id] || {};
      (latest.d || []).forEach(k => done.add(k));
      // 複習和回頭補題不會降低已交的同一份成績。
      if (score && latest.n === score.n && latest.r > score.r) score.r = latest.r;
      m[id] = Object.assign(latest, { s: at, d: Array.from(done) }, score);
      write("pl-path", m);
    };

    root.classList.add("is-path"); root.classList.toggle("is-free", !rel); root.classList.toggle("has-ask", !!own);
    const charts = q(".sim-charts-reveal"); if (charts) charts.click();       // 結果圖到「看懂」才出現，不必再蓋一層
    const wrap = q(".sim-canvas-wrap");

    /* ---------- 上面一列：四個步驟＋工具 ---------- */
    const bar = el("div", "path-bar"); root.insertBefore(bar, root.firstChild);
    const nav = el("nav", "path-steps", bar); nav.setAttribute("aria-label", "學習步驟");
    const row = el("ol", null, nav), tabs = {};
    steps.forEach((s, i) => {
      const b = tabs[s[0]] = button("path-step", el("li", null, row), "", () => go(s[0], true));
      b.textContent = "";
      const n = el("span", "path-step-n", b); n.textContent = String(i + 1); n.setAttribute("aria-hidden", "true");
      const t = el("span", "path-step-name", b); t.textContent = s[1];
      el("span", "sr-only", b);                                      // 做過了：念給報讀器聽，畫面上是打勾
    });
    const helpGrip = say("div", "path-grip-hint", bar, "拖動畫面上的圓點調整");
    helpGrip.setAttribute("aria-hidden","true");
    const orbit = el("div","path-orbit-hint",bar);
    orbit.setAttribute("aria-hidden","true");
    say("span","orbit-default",orbit,"拖曳旋轉 · 雙指縮放");
    say("span","orbit-control",orbit,"點標示操作 · 拖背景旋轉");
    const tools = el("details", "path-tools", bar);
    say("summary", null, tools, "工具").setAttribute("aria-label", "工具：碼錶、慢動作、分享、匯出");
    const box = el("div", "path-tools-box", tools);
    const group = (title, nodes) => {
      nodes = nodes.filter(Boolean); if (!nodes.length) return;
      const g = el("div", "path-tools-group", box); say("p", null, g, title);
      const r = el("div", "path-tools-row", g); nodes.forEach(n => r.appendChild(n));
    };
    group("量一量", all(".sim-tool-btn"));
    if (transport && !transport.hidden) group("放慢看", [transport.querySelector(".sim-transport-btn"), transport.querySelector(".sim-speed")]);
    const recordBtn = PL.canRecord && PL.canRecord(context) && button("sim-command", null, "記錄表", () => { more(true); shut(); const r = q(".sim-record"); if (r) r.scrollIntoView({ block: "center", behavior: glide }); });
    group("記下來", [recordBtn].concat(all(".sim-command-tools .sim-command:not(.sim-command-tour):not(.sim-command-exam):not(.sim-command-demo)")));
    group("版面", [button("sim-command path-all", null, "一次看全部", () => { replaceQuestion(null); write("pl-layout", "all"); window.dispatchEvent(new CustomEvent("pl-layout")); })]);
    const shut = () => { tools.open = false; };
    const outside = e => { if (tools.open && !tools.contains(e.target)) shut(); };
    const esc = e => { if (e.key === "Escape" && tools.open) { shut(); tools.firstChild.focus(); e.stopPropagation(); } };
    document.addEventListener("click", outside); bar.addEventListener("keydown", esc);
    box.addEventListener("click", e => { if (e.target.closest(".sim-tool-btn, .sim-command")) shut(); });

    /* ---------- 右邊：一張卡＋這一步用得到的控制項 ---------- */
    const side = el("section", "path-side", stage), card = el("div", "path-card", side);
    const warning = el("p", "path-warning", side); warning.setAttribute("role", "status");
    side.setAttribute("aria-label", "現在這一步");
    if (transport) { side.appendChild(transport); transport.classList.toggle("is-extra", !!(own && own.run && !own.play)); }      // 做法裡沒提到播放：主要按鈕不是它
    if (deck) side.appendChild(deck);
    const kids = controls ? Array.from(controls.children) : [];
    const goBtn = q("[data-trigger]"), goRow = goBtn && kids.find(n => n.contains(goBtn));
    let keyBox = null, open = null;
    /* 標出現在要動的那一個參數、要盯的那一個讀數 */
    function point() {
      const next = (rel && kids.find(n => n.contains(rel.slider.el))) || null;
      if (keyBox && keyBox !== next) { keyBox.classList.remove("is-key"); if (open) keyBox.classList.add("is-rest"); }
      if (next) { next.classList.add("is-key"); next.classList.remove("is-rest"); }
      keyBox = next;
      const eye = rel ? caption(rel) : own ? own.see : "";
      all(".readout").forEach(b => { const l = b.querySelector(".readout-label"); b.classList.toggle("is-key", !!(eye && l && l.textContent === eye)); });
      if (!next || !next.classList.contains("ctrl-stepper") || next.querySelector("input")) return;
      const s = rel.slider, bar = el("input", null, next); bar.type = "range"; bar.min = s.min; bar.max = s.max; bar.step = s.step; bar.value = s.read();      // 和加減鍵使用同一個刻度，滑桿讀值才會和實際設定相同
      bar.setAttribute("aria-label", s.label);
      bar.addEventListener("input", () => { s.write(Number(bar.value)); });
      next.addEventListener("input", e => { if (e.target !== bar) bar.value = s.read(); });
    }
    point();
    if (goRow) goRow.classList.add("is-go");
    const stay = n => !!own && !rel && own.show.some(t => n.textContent.indexOf(t) >= 0);
    // Follow the first action in the instructions. Some trials need a
    // source preset or a parameter change before the first launch.
    if(own&&!rel){
      const preferred=own.first==null?goRow:kids.find(n=>n.textContent.includes(own.show[own.first]));
      const first=own.play?transport:preferred||kids.find(stay);
      first?.classList.add("path-first");
    }
    const rest = kids.filter(n => n !== keyBox && n !== goRow && !n.hidden && !stay(n));
    const spare = rest.filter(n => !/ctrl-section|ctrl-note|sim-presets/.test(n.className)).length;
    const foot = deck && el("div", "path-foot", deck);
    if (deck && (rel || own ? spare : spare > 2)) {
      rest.forEach(n => n.classList.add("is-rest")); deck.classList.toggle("is-many", spare > 2);
      open = button("path-link path-rest", foot, "其他設定（" + spare + "）", () => {
        const on = deck.classList.toggle("show-rest"); open.setAttribute("aria-expanded", String(on));
        open.textContent = on ? "收起其他設定" : "其他設定（" + spare + "）";
      });
      open.setAttribute("aria-expanded", "false");
    }
    const reset = transport && transport.querySelector(".sim-transport-reset");
    if (reset && foot) { reset.classList.add("path-link"); foot.appendChild(reset); }
    const readouts = q(".sim-readout-panel"); if (readouts && visual && !visual.contains(readouts)) visual.appendChild(readouts);
    // A timing strip needs the full width, even when numeric readouts move
    // onto the narrow rail next to the apparatus.
    const timing=readouts?.querySelector(".gate-log");
    if(timing&&visual)visual.appendChild(timing);
    const magnifier=visual?.querySelector(".sim-magnifier");
    const meters=readouts?.querySelector(".sim-readouts");
    if(meters && meters.querySelectorAll(".readout").length>1) {
      const showMeters=button("path-readings",meters,"其他讀值",()=>{
        const on=meters.classList.toggle("all-readings");
        showMeters.setAttribute("aria-expanded",String(on));
        showMeters.textContent=on?"收起讀值":"其他讀值";
        fit();
      });
      showMeters.setAttribute("aria-expanded","false");
    }

    /* ---------- 頁尾：記錄表、課本銜接、學習單 ---------- */
    const moreBtn = button("path-more", root, "記錄表、課本銜接、學習單", () => more(!view.classList.contains("show-more")));
    function more(on) { view.classList.toggle("show-more", on); moreBtn.setAttribute("aria-expanded", String(on)); }
    more(false);

    /* ---------- 四張卡 ---------- */
    const head = text => { const h = say("h2", "path-title", card, text); h.tabIndex = -1; return h; };
    const para = (text, cls) => say("p", cls || "path-text", card, text);
    const acts = () => el("div", "path-acts", card);
    // Keep the actual observations separate from the model's probe. The
    // latter sweeps a slider on mount and may include values never visited.
    const pairKey="pl-path-pair-"+id;
    let left=null, right=null, middle=null, conditions=null, priorPair=false, localChange=false, observeMeter=null;
    const turning=()=>!!rel && rel===base && (id==="beats" || id==="polarization");
    const otherFork=()=>turning() && id==="beats" && Number(context.sliders[1].read())!==9;
    const valley=()=>middle&&left&&right&&middle.x>lo&&middle.x<hi&&
      !otherFork()&&middle.y<Math.min(left.y,right.y)&&middle.unit===left.unit&&
      (id==="beats"?Math.abs(middle.x-9)<.21:Math.abs(middle.x-90)<=5);
    const coupled=()=>id==="bohr-hydrogen"&&rel===base;
    let changedOther=false, takingMark=false, unavailable=false, beforeTrial=null;
    const sameSettings = () => {
      if (!rel) return "";
      const n=context.sliders.indexOf(rel.slider);
      let i=0;
      return JSON.stringify((context.states||[]).map(s=>s.kind==="number" && i++===n ? null : s.get()));
    };
    const standard=sameSettings();
    // 自由改變其他設定後，原來的量程可能已無法跨過指定分界。保留
    // 新條件，在同一組設定下做開放式對照，避免要求學生復原整台儀器。
    const design=()=>rel===base&&(conditions===null||conditions===standard||coupled())?COMPARISONS[id]:null;
    const inputText = v => PL.fmt(v,rel.slider.digits)+PL.unitText(rel.slider.unit);
    const outputText = p => p.text + (/^[-−+≈~<>≤≥]?\s?\.?\d/.test(p.text) ? PL.unitText(p.unit) : "");
    function visibleNumber(text) {
      const parsed=text.replace(/,/g,"").replace(/−/g,"-").match(/^[≈~<>≤≥]?\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/);
      return parsed?Number(parsed[1]):NaN;
    }
    function reading(p){
      const n=visibleNumber(p.text);
      return Number.isFinite(n)?n:p.y;
    }
    function measure() {
      const x=Number(rel.slider.read()), {number,value,unit}=rel.readout;
      const text=String(value??"").trim();
      const y=Number.isFinite(number)?number:visibleNumber(text);
      return Number.isFinite(x)&&Number.isFinite(y)&&text&&text!=="—"?{x,y,text,unit:unit||""}:null;
    }
    function direction() {
      if (!left||!right||left.x>=right.x || left.unit!==right.unit) return null;
      const diff=right.y-left.y;
      const scale=Math.max(Math.abs(left.y),Math.abs(right.y));
      if (Math.abs(diff)<=scale*1e-6 || left.text===right.text ||
          (rel.direction==="flat"&&Math.abs(diff)<scale*.015))return "flat";
      return diff>0?"up":"down";
    }
    const onPlateau=()=>direction()==="flat" && (rel.direction==="up"||rel.direction==="down") &&
      (lo>rel.from || hi<rel.to);
    // 每一種對照都能從自己的量測值判定。模型資料只用於出題，不取代學生的讀數。
    function contrast(r) {
      if(!r||r!==base)return "wide";
      if(turning())return "valley";
      if(design())return design()[0];
      if(r.from<0&&r.to>0)return "sign";
      if(r.first*r.last<0&&conditions===standard)return "balance";
      if(r.from===0&&r.to===1&&r.slider.step===1)return "either";
      if(r.from===0&&r.to>0&&!["heat","metal-specific-heat","brownian-diffusion","resistance-vs-temperature"].includes(id))return "zero";
      // 平方根關係適合把設定變成四倍。倍率只用在可由零開始計數的量。
      if(r.from>0&&r.to>=3*r.from&&Number.isFinite(r.exponent)){
        const n=r.exponent;
        if(Math.abs(Math.abs(n)-.5)<.001&&r.to>=6*r.from)return "four";
        if(Math.abs(Math.abs(n)-2)<.001||Math.abs(n+1)<.001)return "twice";
      }
      return "wide";
    }
    const goal=()=>contrast(rel);
    const across=()=>left&&right&&reading(left)*reading(right)<0;
    const below=p=>(goal()==="x"?p.x:reading(p))<design()[1];
    // 其他變因可以改變零點，甚至把原轉折移出可量範圍。學生實際量過
    // 整段仍在同一側時，兩端的結果本身就是一組有效的反例。
    function enough(){
      if(!direction()||onPlateau())return false;
      switch(goal()){
        case "first":return lo===rel.from;
        case "x":case "y":return below(left)!==below(right);
        case "still":return (reading(left)===0)!==(reading(right)===0);
        case "valley":return !!valley()&&used>=.6;
        case "sign":return lo<0&&hi>0;
        case "balance":return across()||lo<=rel.from&&hi>=rel.to;
        case "either":return true;
        case "zero":return lo===0&&hi>0;
        case "per":case "over":case "twice":return lo>0&&hi>=2*lo-1e-8*rel.slider.step;
        case "four":return lo>0&&hi>=4*lo-1e-8*rel.slider.step;
        default:return used>=.6;
      }
    }
    // 不替學生指定一組答案。舊版先猜直接點名兩個刻度，卻允許用其他數字驗證。
    const describe=(s,r)=>s.replace("@1",quote(r.slider.label)).replace("@2",quote(PL.quantity(caption(r))));
    function prompt(){
      if(own)return own.q;
      if(id==="thin-film")return "選兩種膜厚。從薄的換成厚的，儀器選出的反射增強波長會怎麼變？";
      if(id==="seismic-waves")return "地面原本搖得很慢。當振動頻率遠高於建築的自然頻率，「相對反應」會怎麼變？";
      const text={
        sign:"@1 從負值換成正值，@2 會怎麼變？",
        either:"從固定端換成自由端，@2 會怎麼變？",
        zero:"@1 從零開始增加，@2 會怎麼變？",
        twice:"把 @1 調到原來的兩倍以上，@2 會怎麼變？",
        four:"把 @1 調到原來的四倍以上，@2 會怎麼變？"
      };
      const ask=contrast(base);
      return describe(text[ask==="per"||ask==="over"?"twice":ask]||"其他條件不變，調高 @1，@2 會怎麼變？",base);
    }
    function instruction(){
      if(design())return design()[2];
      const text={
        sign:"@1 正負各量一次，比較 @2",
        balance:"調整 @1，找出 @2 正負兩側的讀數",
        either:"切換固定端和自由端，比較 @2",
        zero:"把 @1 設為零和一個正值，比較 @2",
        twice:"改變 @1，較大值至少是較小值的兩倍。比較 @2",
        four:"改變 @1，較大值至少是較小值的四倍。比較 @2",
        valley:"調整 @1，比較兩側和中間的 @2"
      };
      return describe(text[goal()]||"調整 @1，選兩個相隔較遠的位置比較 @2",rel);
    }
    function nextReading(){
      if(tried)return priorPair?"上次已比較":"已比較";
      if(otherFork())return "先校正音叉";
      if(unavailable)return "換個位置";
      if(!left){
        if(turning())return "比較三個位置";
        return goal()==="per"||goal()==="over"?"至少兩倍":"先量一筆";
      }
      if(onPlateau())return "換個位置";
      switch(goal()){
        case "first":return lo===rel.from?"換個模式":"先量基音";
        case "x":case "y":return below(left)?"達到界線":"低於界線";
        case "still":return reading(left)===0?"找非零讀數":"找零讀數";
        case "valley":return !middle||middle.x===lo||middle.x===hi?"找中間低點":"拉開兩側";
        case "sign":return lo>=0?"再量負值":"再量正值";
        case "balance":return left.y===0&&right.y===0?"找零點兩側":"找異號讀數";
        case "either":return "換另一端";
        case "zero":return lo>0?"再量零點":"再量正值";
        case "per":case "over":case "twice":case "four":{
          const scale=goal()==="four"?4:2;
          if(lo*scale<=rel.to+1e-8*rel.slider.step)return scale===4?"至少四倍":"至少兩倍";
          if(hi<rel.from*scale-1e-8*rel.slider.step)return "先量較小值";
          return scale===4?"最多四分之一":"最多一半";
        }
        default:return used>0?"拉開間距":"換個位置";
      }
    }
    // 舊檔可能包含剛進實驗的預設讀數。新檔只記下親手選定的點，
    // lo===hi 代表已選好第一筆，重開後可以接著量。
    const pairOfReadings=()=>({
      slider:rel.slider.label,readout:rel.readout.label,from:rel.from,to:rel.to,
      lo,hi,left,right,middle,conditions,selected:true
    });
    function readPair(pair) {
      const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p.y)&&typeof p.text==="string"&&
        p.text.length>0&&p.text.length<=90&&p.unit===(rel.readout.unit||"");
      // 名稱校訂前的讀數，物理量和單位均未改變。仍須通過原本的條件核對。
      const matches=pair?.readout===rel.readout.label || rel===base&&(
        id==="thin-film"&&pair?.readout==="反射最強的波長 λ" ||
        id==="four-stroke-engine"&&pair?.readout==="輸出功率 P = W × (rpm/2) / 60");
      return pair?.slider===rel.slider.label && matches &&
        pair.from===rel.from && pair.to===rel.to && pair.lo>=rel.slider.min && pair.hi<=rel.slider.max &&
        (pair.lo<pair.hi || (pair.lo===pair.hi && pair.selected===true)) &&
        valid(pair.left) && valid(pair.right) && pair.left.x===pair.lo &&
        pair.right.x===pair.hi && pair.conditions===sameSettings() &&
        (!pair.middle || (valid(pair.middle) && pair.middle.x>=pair.lo && pair.middle.x<=pair.hi));
    }
    const observedRange = () => left&&right ? {
      from:outputText(left), to:outputText(right),
      standard:conditions===standard&&direction()===rel.direction
    } : null;
    function evidence(parent) {
      const sheet=el("div","path-pair",parent);
      if(turning())sheet.classList.add("three");
      for(const p of turning()?[left,middle,right]:[left,right]) {
        const item=el("div","path-sample",sheet);
        say("span",null,item,inputText(p.x));
        say("b",null,item,outputText(p));
      }
      return sheet;
    }
    const law = () => {
      if(id==="thin-film")return "一層膜可同時增強多種波長。模型從 360 到 780 nm 的增強波長中選最接近 550 nm 的一個。若沒有，就顯示最長的增強波長。膜變厚時，讀值不一定變大。";
      if(id==="seismic-waves")return "接近共振時，建築的反應可能放大。地面振動頻率超過建築自然頻率的 √2 倍，相對反應才會低於 1 倍。";
      const model=rel?.readout.displayLabel?{...rel,readout:{...rel.readout,label:caption(rel)}}:rel;
      return PL.tour && PL.tour.lawOf && model ? PL.tour.lawOf(model,tried&&direction()?observedRange():null) : "";
    };
    const choices = own ? own.a.map((t, i) => ["a" + i, t]) : Object.keys(WORD).map(k => [k, WORD[k]]);
    const guessed = () => choices.some(c => c[0] === prediction) ? prediction : null;
    function verdict() {
      if (own) {
        const g = guessed(), ok = !g || g === "a" + own.ok, box = el("div", "path-verdict" + (ok ? " is-ok" : ""), card);
        if (g) say("strong", null, box, ok ? "猜對了" : "和你猜的不一樣");
        if(turning()&&valley())evidence(box);
        say("span", null, box, (g && ok ? "" : "答案是" + quote(own.a[own.ok]) + "。") + own.why);
        return box;
      }
      const g = canGuess && rel === base && guessed();
      const change = direction();
      if (!rel || !change) return null;
      const ok = g === change;
      const box=el("div","path-verdict"+(!g||ok?" is-ok":""),card);
      const heading=priorPair?"上次的兩筆讀數":!g?"你的兩筆讀數":ok?"猜對了":"和你猜的不一樣";
      say("strong",null,box,heading);
      say("span","path-result",box,rel.slider.label+" → "+caption(rel));
      evidence(box);
      if (rel.direction==="peak") say("span",null,box,law());
      else if (change==="flat" && rel.direction!=="flat")
        say("span",null,box,"這兩筆讀數相同。試著改變其他條件，看看變化何時出現。");
      else {
        const guess=g&&!ok?"你預測「@1」。".replace("@1",WORD[g]):"";
        const observed="比較這兩筆，@1 較大時，@2 @3。"
          .replace("@1",X()).replace("@2",Y()).replace("@3",WORD[change]);
        say("span",null,box,guess+observed);
      }
      if((goal()==="twice"||goal()==="four")&&lo>0&&reading(left)>0&&reading(right)>0){
        const factor=n=>" × "+Number(n.toPrecision(3));
        say("span","path-scale",box,rel.slider.label+factor(hi/lo)+" · "+PL.quantity(caption(rel))+factor(reading(right)/reading(left)));
      }
      if(goal()==="per"||goal()==="over"){
        const [,factor,,caption]=design();
        const derive=p=>factor*(goal()==="per"?reading(p)/p.x:p.x/reading(p));
        const a=derive(left),b=derive(right);
        if(Number.isFinite(a)&&Number.isFinite(b))
          say("span","path-scale",box,caption+" ≈ "+Number(a.toPrecision(3))+" → "+Number(b.toPrecision(3)));
      }
      return box;
    }

    /* 手機上剛長出來的答案和按鈕常在畫面外面：row 是按鈕那一列，out 是它上面的答案 */
    const bring = (row, out) => {
      const r=(out&&row.querySelector(".path-go")||row).getBoundingClientRect();
      const lack=Math.max(r.bottom-innerHeight,out?out.getBoundingClientRect().bottom-r.top:0);
      if (lack > 0) scrollBy({ top: lack + 10, behavior: glide });
    };

    const again = () => { if (rel && rel !== base) para(context.modes.say() + "，規律重新量過。", "path-text path-mode"); };
    const CARD = {
      guess() {
        head(prompt());
        const list = el("div", "path-choices", card), row = acts(); let picked = guessed();
        const paint = () => {
          list.querySelectorAll("button").forEach(b => { const on = b.dataset.key === picked; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
          row.innerHTML = "";
          if (picked) button("btn btn-primary path-go", row, "動手看看對不對", () => { done.add("guess"); go("try", true); });
          else button("path-link", row, "先不猜，直接動手", () => go("try", true));
        };
        list.classList.toggle("is-long", choices.some(c => c[1].length > 5));
        choices.forEach(c => {
          const k = c[0], b = button("path-choice", list, c[1], () => {
            picked = prediction = k; write(guessKey, k); done.add("guess"); keep(); marks();
            const old = q('.sim-predict-choice[data-key="' + k + '"]'); if (old && !old.disabled) old.click();
            paint(); bring(row);
          });
          b.dataset.key = k;
        });
        paint();
      },
      try() {
        const go1 = goBtn ? goBtn.textContent.trim() : transport && !transport.hidden && !transport.querySelector(".sim-transport-play").hidden ? "播放" : "";
        if (rel) {
          let taskPlan=instruction();
          const task=head(taskPlan);
          again();
          const live=el("div","path-now",card);
          const liveLabel=say("span",null,live,PL.quantity(caption(rel)));
          const liveValue=el("b",null,live);
          const cue=el("span","path-cue",live);
          cue.setAttribute("aria-hidden","true"); // 矮螢幕補在控制項旁，進度條已經朗讀
          liveLabel.title=PL.quantity(caption(rel));
          const observe=()=>{
            if(!rel||at!=="try"||PL.probing)return;
            const v=measure();
            const text=v?outputText(v):String(rel.readout.value||"—");
            if(liveValue.textContent!==text)liveValue.textContent=text;
          };
          const target=root.querySelector(".readout.is-key .readout-value");
          if(target&&window.MutationObserver){
            observeMeter=new MutationObserver(observe);
            observeMeter.observe(target,{childList:true,subtree:true,characterData:true});
          }
          // 不方便拖曳時可直接選刻度。按下當前刻度也是明確選點，單純載入則不記。
          const range = el("div", "path-range", card), s = rel.slider;
          const end = value => {
            const title = PL.fmt(value, s.digits) + PL.unitText(s.unit);
            const b = button("path-end", range, title, () => {
              takingMark=true;
              try{
                if (s.el.classList.contains("stepper-box")) s.write(value);
                else {
                  s.el.value = String(value);
                  s.el.dispatchEvent(new Event("input", { bubbles: true }));
                }
                s.el.dispatchEvent(new Event("change", { bubbles: true }));
              }finally{takingMark=false;}
            });
            b.setAttribute("aria-label", s.label + " " + title);
            return b;
          };
          const low = end(rel.from), meter = el("div", "path-meter", range);
          const label = el("span", null, meter), i = el("i", null, meter);
          const high = end(rel.to);
          let inner;
          if(turning()){
            range.classList.add("with-turn");
            inner=end(id==="beats"?9:90);
            range.insertBefore(inner,high);
          }
          meter.setAttribute("role", "progressbar"); meter.setAttribute("aria-label", "比較進度");
          const show = () => {
            const current=instruction();
            if(taskPlan!==current){
              taskPlan=current;
              task.textContent=current; PL.subscripts?.(task);
            }
            const pct = tried ? 100 : !left ? 0 : turning() ? (lo===hi?33:67) : 50;
            meter.setAttribute("aria-valuenow", String(pct));
            i.style.width = pct + "%";
            observe();
            label.textContent = nextReading();
            cue.textContent=left&&!tried?"已量"+" "+inputText(lo)+(lo!==hi?" ～ "+inputText(hi):"")+" · "+label.textContent:"";
            meter.setAttribute("aria-valuetext",label.textContent);
            if(inner)inner.setAttribute("aria-pressed",String(Number(s.read())===(id==="beats"?9:90)));
            low.setAttribute("aria-pressed", String(Number(s.read()) === rel.from));
            high.setAttribute("aria-pressed", String(Number(s.read()) === rel.to));
          };
          show(); CARD.try.show = show;
        } else if (own) {
          head("觀察" + quote(own.see)); para(own.run);
        } else if (base) {                              // 這個選項底下沒有「一個量帶著一個量變」（變壓器接直流電、直接看核分裂）
          head("換了選項，看看哪裡不一樣"); para(context.modes.say() + "。對照畫面和讀數，再換回來比較。");
        } else {
          const b = root.querySelectorAll(".sim-learning-step dd");
          head("動手試試看"); para((go1 ? "按" + quote(go1) + "開始。" : "") + (b[0] ? b[0].textContent : "一次只改一個參數，看讀數和畫面怎麼變。"));
          if (b[1]) para("看這裡：" + b[1].textContent);
        }
        const out = el("div", "path-out", card), row = acts(); out.setAttribute("role", "status");
        CARD.try.update = () => {
          out.innerHTML = "";
          if (tried) { const v = verdict(); if (v) out.appendChild(v); else if (law()) say("p", "path-verdict is-ok", out, "模型預測"+" · "+law()); return; }
          if(!rel)return;
          if(left){
            const prior=el("p","path-reference",out);
            say("span",null,prior,"已量");
            for(const p of lo===hi?[left]:[left,right])say("b",null,prior,inputText(p.x)+" → "+outputText(p));
          }
          if(otherFork()){
            say("p","path-flat",out,"把第二支音叉調回 9 Hz，才能檢查原來的預測。");
            button("path-link",out,"調回 9 Hz",()=>{
              const slider=context.sliders[1];
              slider.write(9);
              slider.el.dispatchEvent(new Event("change",{bubbles:true}));
              card.querySelector(".path-end")?.focus();
            });
          }
          else if(unavailable)say("p","path-flat",out,"這筆不在可比較的範圍。試試 "+inputText(rel.from)+" ～ "+inputText(rel.to)+"。");
          else if(changedOther) say("p","path-flat",out,coupled()&&left?
            "高能階也跟著改了。保持新的高能階，再量一次另一端。":"其他條件已改變。保持這組設定，再比較一次。");
          else if(turning()&&used>=.6&&!valley())say("p","path-flat",out,"兩端之間還發生了什麼？量一個中間的位置。");
          else if(onPlateau()) say("p","path-flat",out,"兩次讀數相同，還分不出趨勢。");
          else if(goal()==="balance"&&used>0)say("p","path-flat",out,"換到零點的另一側。如果找不到，測兩端看看。");
          else if(left)say("span","sr-only",out,nextReading());
        };
        const paint = () => {
          row.innerHTML = ""; root.classList.toggle("is-tried", tried);
          CARD.try.update();
          button(tried ? "btn btn-primary path-go" : "path-link", row, tried ? "看懂為什麼" : "先跳過", () => go("why", true));
          const lead = root._labTourBtn; if (lead) { lead.classList.add("path-link"); row.appendChild(lead); }
        };
        CARD.try.paint = paint; paint();
      },
      why() {
        head(rel && law() ? (tried&&direction()?"量到的規律":"模型預測") : "這個實驗在講什麼"); again();
        if (rel && law()) para(law(), "path-law");
        if (lesson.formula) window.dispatchEvent(new CustomEvent("pl-formula", { detail: { box: el("div", "path-formula", card), src: lesson.formula } }));
        if (lesson.concept) para(lesson.concept);
        if (Array.isArray(lesson.points) && lesson.points.length) { const ul = el("ul", "path-points", card); lesson.points.forEach(p => say("li", null, ul, p)); }
        if (lesson.exam && lesson.exam.how) { const d = el("details", "path-exam", card); say("summary", null, d, "考題怎麼問"); say("p", null, d, lesson.exam.how); }
        button("btn btn-primary path-go", acts(), "做幾題確認", () => { done.add("why"); go("use", true); });
        if (!tried) button("path-link", card.querySelector(".path-acts"), "回去動手試", () => go("try", true));
      },
      use() { useCard(); }
    };

    /* ---------- 練習：挑戰、題目、考題，一次一個 ---------- */
    const challenge = q(".sim-challenge") || q(".sim-puzzle");
    let item = -1;
    let updateQuestionAction = null;
    const solved = n => n.classList.contains("is-cleared") || n.classList.contains("is-solved") || n.dataset.solved === "true";
    const keyOf = n => !n ? "exam" : n === challenge ? "challenge" : n.dataset.practiceId;
    const flip = index => { item = index; useCard(); turn(); };
    // 只保留正在計算的數值。同一個實驗隔天或「換一題」的數字不同，不可沿用。
    const draftValue = window.PhysicsLabSafe.numericDraft;
    card.addEventListener("input", e => {
      const input = e.target;
      if (!input.classList.contains("numeric-input")) return;
      const seed = input.closest(".practice-numeric").dataset.practiceSeed;
      if (seed && draftValue(input.value)) write(numberKey, { seed, value: input.value });
      else store.remove(numberKey);
    });
    function useCard(submit) {
      updateQuestionAction = null;
      context.practiceTarget=null;
      const quiz = practice ? Array.from(practice.querySelectorAll(".practice-item")) : [], list = (challenge ? [challenge] : []).concat(quiz);
      const pending = practice && practice.dataset.state !== "ready";
      const exam = q(".sim-command-exam"), total = list.length + (!pending && exam && !exam.hidden ? 1 : 0);
      if (item < 0 && !pending && total) {
        // 分享指定的題目優先，其餘沿用今日複習與上次位置。增減題目不影響代號。
        const due = list.findIndex(n => n.classList.contains("is-due"));
        const find=key=>key==="exam" && total>list.length ? list.length : list.findIndex(n=>key && keyOf(n)===key);
        const target=find(linked?.key), last=find(store.get(useKey,null));
        if(linked&&target<0){
          warning.textContent="連結裡的題目已更新，請從目前的題目繼續。";
          replaceQuestion(null);
        }
        item = target>=0 ? target : due >= 0 ? due : last >= 0 ? last : Math.max(0, list.findIndex(n => !solved(n)));
      }
      const now = Math.max(0, Math.min(item, total));
      card.innerHTML = "";
      root.classList.toggle("is-adjusting", !!challenge?._labUpdate && list[now] === challenge);
      // 只要讀的題目和最後的「做完了」：控制項先收起來，手機上實驗台也不必一直黏在上面；挑戰和量測題要用到實驗台，照舊
      root.classList.toggle("is-reading", !list[now] || (list[now] !== challenge && !list[now].querySelector(".practice-run")));
      // 挑戰和量測題可以先做，但不能用不完整的題庫計分。題目清單要留在 DOM 供重試時填入。
      if (!total || (pending && (now >= list.length || linked))) {
        if (practice && finish) finish.appendChild(practice);
        const retry = practice && practice.querySelector(".practice-empty button");
        head(retry ? "題目還沒下載好" : "題目下載中").setAttribute("role", "status");
        if (retry) {
          const row = acts();
          button("btn btn-primary path-go", row, "重試", () => { item = -1; retry.click(); });
          button("path-link", row, "回去看規律", () => go("why", true));
        }
        return;
      }
      const dots = [];
      const paintDot = i => {
        const b = dots[i], ok = list[i] && solved(list[i]);
        b.classList.toggle("is-done", !!ok);
        b.setAttribute("aria-label", !list[i] ? "延伸考題（不計分）" : "第 " + (i + 1) + " 題" + " · " + (ok ? "答對" : "待作答"));
      };
      function jumpButtons(parent, count) {
        const jumps = el("div", "path-dots", parent);
        jumps.setAttribute("role", "group"); jumps.setAttribute("aria-label", "跳到指定題目");
        for (let i = 0; i < count; i += 1) {
          const b = dots[i] = button("path-jump", jumps, list[i] ? String(i + 1) : "考題", () => flip(i));
          if (i === now) b.setAttribute("aria-current", "step");
          paintDot(i);
        }
        return jumps;
      }
      if (now < total) {
        const key = keyOf(list[now]);
        if (!pending && key && key !== store.get(useKey, null)) write(useKey, key);
        const top = el("div", "path-count", card);
        say("span", "path-index", top, list[now] ? "第 " + (now + 1) + " 題，共 " + list.length + " 題" : "延伸考題（不計分）");
        if(!pending&&key&&PL.share?.open){
          const seed=list[now]?.dataset.practiceSeed;
          context.practiceTarget="#"+id+"?step=use&q="+encodeURIComponent(key)+(seed?"&seed="+seed:"");
          replaceQuestion(context.practiceTarget);
          button("path-link path-share-item",top,"分享這一題",()=>PL.share.open("question"));
        }
        jumpButtons(top, total);
        if (list[now]?.classList.contains("practice-numeric")) {
          const input = list[now].querySelector(".numeric-input"), draft = store.object(numberKey);
          if (input && !input.value && !solved(list[now]) && draft.seed === list[now].dataset.practiceSeed && draft.seed && draftValue(draft.value)) input.value = draft.value;
        }
      }
      if(!pending&&now===total)replaceQuestion(null);
      const host = el("div", "path-use", card);
      if (challenge) host.appendChild(challenge);
      if (practice) host.appendChild(practice);
      list.forEach((n, i) => n.classList.toggle("is-off", i !== now));
      challenge?._labUpdate?.();
      const row = acts();
      if (now < list.length) {
        const next = button("", row, "", () => flip(now + 1));
        updateQuestionAction = () => {
          const ok = solved(list[now]);
          next.className = ok ? "btn btn-primary path-go" : "path-link";
          next.textContent = pending || now + 1 < total ? (ok ? "下一題" : "先跳過這題") : "查看結果";
          paintDot(now);
        };
        updateQuestionAction();
        if (now) button("path-link", row, "上一題", () => flip(now - 1));
        return;
      }
      const right = list.filter(solved).length, full = right === list.length;
      const complete = () => {
        done.add("use"); marks(); keep({ r: right, n: list.length });
        store.remove(useKey);
      };
      if (now < total) {
        head("用考題再練一次"); card.insertBefore(card.lastChild, row);
        const p = para("考卷上的圖會立起來變成現在這組器材，一個選項一個選項試給你看。"); card.insertBefore(p, row);
        const b = button("btn btn-primary path-go", row, "打開考題", () => { if (full) complete(); exam.click(); });
        b.setAttribute("aria-label", "打開考題站起來");
        button("path-link", row, "先跳過", () => flip(now + 1));
        if (now) button("path-link", row, "上一題", () => flip(now - 1));
        return;
      }
      const next = document.getElementById("nav-next");
      // 略過不是作答。讓學生看見還缺哪幾題，回去補做，或明確選擇以已答的成績結束。
      const left = list.findIndex(n => !solved(n)), finished = full || (submit && right > 0);
      if (finished) complete(); else write(useKey, keyOf(list[left]));
      host.hidden = true;
      const h = head(finished ? "這個實驗做完了" : "還有題目可以補做"); card.insertBefore(h, row);
      if (list.length) card.insertBefore(para(full ? "題目全部答對。" : list.length + " 題答對 " + right + " 題，沒答對的可以回頭再試。"), row);
      if (!full) card.insertBefore(jumpButtons(card, list.length), row);
      if (!finished) {
        button("btn btn-primary path-go", row, "回去做沒答對的", () => flip(left));
        if (right) button("path-link", row, "以目前成績完成", () => { useCard(true); turn(); });
        if (!tried) button("path-link", row, "回去動手試", () => go("try", true));
      }
      if (next && next.getAttribute("href")) {
        const a = el("a", finished ? "btn btn-primary path-go" : "path-link", row); a.href = next.getAttribute("href");
        a.textContent = (next.classList.contains("is-back") ? "" : "下一個：") + next.querySelector(".nav-title").textContent;
      }
      if (finished && !full) button("path-link", row, "回去做沒答對的", () => flip(left));
      if (finished) {
        const duo = say("a", "path-link path-duo", row, "用這個實驗闖關");
        duo.href = "duo/#" + encodeURIComponent(id);
        window.PhysicsWorkspace?.offer?.(card,id);
      }
      button("path-link", row, "寫一句結論、印學習單", () => { more(true); const o = document.getElementById("learning-output"); if (o) o.scrollIntoView({ block: "start", behavior: glide }); });
    }
    /* 換到下一題：題目要從頭看得到，不能停在上一題捲到的位置 */
    function turn() {
      // .path-card 是 display:contents，沒有可供聚焦、量位置的實體方框。
      const anchor = focusCard(), y = anchor.getBoundingClientRect().top;
      const top = document.querySelector(".topbar"), style = visual && getComputedStyle(visual);
      const header = top ? top.getBoundingClientRect().bottom : 0;
      // In the single-column trial the task sits above the instrument.
      if ((at==="try" || at==="guess") && getComputedStyle(side).display==="contents") {
        const gap=bar.getBoundingClientRect().top-header;
        if(Math.abs(gap)>7&&(scrollY>0||gap<0))scrollBy({top:gap-6,behavior:glide});
        return;
      }
      const beside = visual && visual.getBoundingClientRect().right <= side.getBoundingClientRect().left;
      const lid = beside ? header : style?.position === "sticky" ? parseFloat(style.top) + visual.offsetHeight :
        header + (root.classList.contains("no-stick") && at === "try" ? 80 : 0);
      if (y < lid + 6 || y > Math.max(lid + 30, innerHeight * 0.35)) scrollBy({ top: y - lid - 14, behavior: glide });
    }
    const home = () => { if (practice && finish && !finish.contains(practice)) finish.appendChild(practice); if (challenge) { challenge.classList.remove("is-off"); root.appendChild(challenge); } };

    /* ---------- 換步驟 ---------- */
    function marks() {
      steps.forEach((s, i) => {
        const b = tabs[s[0]], ok = done.has(s[0]) && s[0] !== at;
        b.classList.toggle("is-now", s[0] === at); b.classList.toggle("is-done", ok);
        if (s[0] === at) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        b.firstChild.textContent = ok ? "✓" : String(i + 1);
        b.lastChild.textContent = done.has(s[0]) ? "（做過了）" : "";
      });
    }
    function focusCard() {
      const h = card.querySelector(".path-index") || card.querySelector(".path-title") || side;
      h.tabIndex = -1; h.focus({ preventScroll: true });
      return h;
    }
    const quiet = () => {
      const on = at === "why" || (at === "try" && innerWidth > 760), v = context.view3d;
      root.classList.toggle("is-quiet", !on); if (v && v.captions && !root.classList.contains("is-touring")) v.captions(on);
    };
    // 探索用獨立的實驗台，避免套用預設值時誤判一般操作任務。
    const exploring = /[?&]explore=1(?:&|$)/.test(location.hash);
    const bookKey = "pl-path-explore-" + id, returnKey = "pl-explore-return-" + id;
    const session = window.PhysicsLabSafe.makeStore(() => sessionStorage);
    function enterExplore() {
      session.set(returnKey, PL.share?.encode(context).split("?")[1] || "");
      location.hash = id + "?step=try&explore=1";
    }
    function exitExplore(step) {
      const back = String(session.get(returnKey, "")).split("&").filter(p => /^[sv]=/.test(p));
      location.hash = id + "?step=" + step + (back.length ? "&" + back.join("&") : "");
    }
    // Reuse the map's replay worker. A stale key or a saved practice answer
    // is never proof for the separate instrument.
    let missionState = null, benchWorker, lastRecord, sessionWin = false;
    function paintMission() {
      const a = card.querySelector(".path-mission");
      if (!a) return;
      const done = sessionWin || missionState?.complete;
      a.classList.toggle("has-proof", !!done);
      a.textContent = done ? "✓ 實作完成" : missionState ? "續做實作" : "立體實作";
      const note = missionState && !done ?
        "另計 · " + missionState.phase + "/" + missionState.count : "進度另計";
      say("small", null, a, note);
    }
    function refreshMission() {
      if (!window.PhysicsWorkspace?.workLog) return;
      const current = store.raw("probe-studio-v3-" + id);
      const raw = current ?? store.raw("probe-studio-v2-" + id);
      const record = raw && (current == null ? "2" : "3") + raw;
      if (record === lastRecord) return;
      lastRecord = record;
      benchWorker?.terminate(); benchWorker = null;
      missionState = null; paintMission();
      if (!raw) return;
      try {
        const job = benchWorker = window.PhysicsWorkspace.workLog("js/missions/work-log.js?v=" + window.PhysicsLabSite.build);
        job.onmessage = e => {
          if (benchWorker !== job) return;
          missionState = new Map(e.data).get(id);
          paintMission();
          job.terminate(); benchWorker = null;
        };
        job.onerror = () => { job.terminate(); if (job === benchWorker) lastRecord = undefined; };
        job.postMessage([[id, current == null ? 2 : 3, raw]]);
      } catch { lastRecord = undefined; }
    }
    const options = context.signal ? { signal: context.signal } : false;
    addEventListener("instrument-finished", e => {
      if (e.detail.id !== id) return;
      // Offline links open a sibling page, never an embedded verifier.
      if (location.protocol === "file:") { refreshMission(); return; }
      sessionWin = true; paintMission();
    }, options);
    addEventListener("instrument-closed", e => {
      if (e.detail.id === id) refreshMission();
    }, options);
    addEventListener("storage", e => {
      if (e.key && e.key !== "probe-studio-v3-" + id && e.key !== "probe-studio-v2-" + id) return;
      if (document.querySelector(".instrument-dialog")) return;
      sessionWin = false;
      refreshMission(); paintMission();
    }, options);
    addEventListener("pageshow", e => {
      if (e.persisted) refreshMission();
    }, options);
    context.dispose?.(() => benchWorker?.terminate());
    let guided = false;
    function shortcutsFor(step) {
      if (step === "use") return;
      const book = store.object(bookKey);
      const label = book.solved ? "回顧探索" : book.rows?.length ? "繼續探索" : "分步探索";
      const shortcuts=el("div","path-shortcuts",card);
      button("path-link path-explore-entry", shortcuts, label, enterExplore);
      if(window.PhysicsLabVolumes?.has(id)&&window.PhysicsWorkspace){
        const parts=el("a","path-link path-parts",shortcuts);
        window.PhysicsWorkspace.bind(parts,id,{parts:true,label:"認識器材"});
      }
      const mission = document.createElement("a");
      mission.className = "path-link path-mission"; mission.textContent = "專題任務 ↗";
      mission.href = "missions.html#" + id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
      window.PhysicsWorkspace?.bind(mission,id);
      shortcuts.appendChild(mission);
      if(window.PhysicsWorkspace){
        const sketch=el("a","path-link path-inquiry",shortcuts);
        window.PhysicsWorkspace.bind(sketch,id,{board:true,label:"圖解挑戰"});
      }
      paintMission();
      refreshMission();
    }
    function go(step, user) {
      observeMeter?.disconnect(); observeMeter=null;
      if(step!=="use"){context.practiceTarget=null;replaceQuestion(null);}
      if (guided) return exitExplore(step);
      if (at === "use" && step !== "use") home();
      if (step === "use" && context.modes && context.modes.away()) context.modes.home();      // 題目都是照一打開的選項量的
      if(step==="try")beforeTrial?.();
      at = step; root.dataset.step = step; root.classList.remove("is-reading"); card.innerHTML = ""; CARD[step]();
      root.classList.toggle("direct-try",step==="try"&&!!(rel||own));
      if (step !== "use") { root.classList.remove("is-adjusting"); challenge?._labUpdate?.(); }
      shortcutsFor(step);
      keep(); marks(); quiet();
      if (!user) return;
      (context.canvases || []).forEach(cv => { if (cv.sync) cv.sync(); });
      // 從指定步驟的連結進來，改步驟後重整仍回到自己剛選的那一步。
      if (asked) replaceStepHash(location.hash.replace(/([?&]step=)\w+/, "$1" + step));
      fit();
      if (innerWidth < 760 || step === "use") turn();
      else {
        focusCard();
        const y = bar.getBoundingClientRect().top;
        if (y < 0 || y > innerHeight * 0.5) bar.scrollIntoView({ block: "start", behavior: glide });
      }
      if (api && api.rerender) requestAnimationFrame(() => { try { api.rerender(); } catch (e) {} });
    }

    // Keep the experiment in view while a student changes the inputs.
    // On a narrow screen let the evidence sheet push it away as a unit.
    // Only the visual moves. The controls stay in the normal tab order.
    function followEvidence() {
      if (!visual) return () => {};
      let raf = 0, shifted = 0;
      const topbar = document.querySelector(".topbar");
      function move() {
        raf = 0;
        const proof = side.querySelector(".study-proof");
        let dy = 0;
        if (proof && !root.classList.contains("no-stick") &&
            getComputedStyle(visual).position === "sticky" &&
            visual.getBoundingClientRect().right > side.getBoundingClientRect().left) {
          const sheet = proof.getBoundingClientRect();
          if (sheet.height > 0) {
            const top = topbar?.getBoundingClientRect().bottom || 0;
            dy = Math.min(visual.offsetHeight + 12,
              Math.max(0, Math.ceil(top + visual.offsetHeight + 12 - sheet.top)));
          }
        }
        if (dy === shifted) return;
        shifted = dy;
        if (dy) visual.style.setProperty("--evidence-lift", -dy + "px");
        else visual.style.removeProperty("--evidence-lift");
      }
      function schedule() { if (!raf) raf = requestAnimationFrame(move); }
      const watch = window.ResizeObserver && new ResizeObserver(schedule);
      watch?.observe(side);
      watch?.observe(visual);
      addEventListener("scroll", schedule, { passive: true });
      addEventListener("resize", schedule);
      // The student may tab back to the plot while the comparison is open.
      function reveal(e) {
        if (shifted && e.target.matches(":focus-visible")) turn();
      }
      visual.addEventListener("focusin", reveal);
      schedule();
      return () => {
        removeEventListener("scroll", schedule);
        removeEventListener("resize", schedule);
        visual.removeEventListener("focusin", reveal);
        watch?.disconnect();
        cancelAnimationFrame(raf);
        visual.style.removeProperty("--evidence-lift");
      };
    }

    // The exploration path mounts its own controls and returns early.
    // Observe the visual panel in both paths, including a later 3D mount.
    let benchFrame=0;
    const benchSize = window.ResizeObserver && visual && new ResizeObserver(()=>{
      // A layout switch can also change the observed panel's height.
      // Finish the resize cycle first, especially in mobile WebKit.
      if(!benchFrame)benchFrame=requestAnimationFrame(()=>{benchFrame=0;measureBench();});
    });
    benchSize?.observe(visual);
    context.dispose?.(()=>cancelAnimationFrame(benchFrame));
    let timer = 0;
    if (exploring) {
      const spec = PL.teacherPresets && PL.teacherMoments?.plan(context);
      if (spec?.items.length && PL.teacherQuestions?.[id] && PL.exploreChecks?.[id] && PL.explore) {
        guided = true; at = "try"; root.dataset.step = at; marks();
        root.classList.add("is-exploring", "is-quiet");
        context.view3d?.captions?.(false);
        PL.path = { go: s => { if (tabs[s]) exitExplore(s); }, step: at, steps: steps.map(s => s[0]), more };
        PL.explore.mount(context, spec, { card, store, write, bookKey, exit: exitExplore, turn });
        fit();
        const stopFollowing = followEvidence();
        const resize = () => { clearTimeout(timer); timer = setTimeout(fit, 140); };
        addEventListener("resize", resize);
        context.dispose?.(() => {
          stopFollowing();
          benchSize?.disconnect();
          clearTimeout(timer); removeEventListener("resize", resize); document.removeEventListener("click", outside);
          view.classList.remove("show-more");
        });
        return;
      }
      warning.textContent = "探索教材尚未載入。可先自由操作，再重新整理。";
    }

    /* 滑過的數字只供預覽。親手選的兩筆須同條件、可比較，才公布答案。 */
    if (rel) {
      let shown=false,drag=null,resetting=false,last=Number(rel.slider.read());
      // 換條件時只清目前這一組草稿。另一分頁的量測、已完成的對照都要保留。
      let draft=null;
      const dropDraft=()=>{
        if(draft!==null&&draft===store.raw(spanKey))store.remove(spanKey);
        draft=null;
      };
      // An edited secondary variable starts a new comparison. A fresh link
      // is a starting value and cannot add an observation to a saved range.
      const active=()=>rel&&at==="try"&&!PL.probing&&!context.applyingLink&&!context.tourInput&&
        !root.classList.contains("is-touring")&&!root.classList.contains("is-exam")&&!resetting;
      const mine=e=>rel&&(keyBox||rel.slider.el).contains(e.target);
      const resetInterval=()=>{
        left=right=middle=null;
        changedOther=unavailable=false;
        lo=Infinity; hi=-Infinity;
        used=0; tried=shown=priorPair=localChange=false;
        conditions=sameSettings();
      };
      const spanWidth=()=>Math.max(0,(hi-lo)/(rel.to-rel.from||1));
      const recordPoint=p=>{
        if(!p)return false;
        // 讀數不一定單調。例如薄膜會換到另一階的增強波長。
        // 若相隔最遠的兩次都在界線同側，仍要能用中間的反例完成對照。
        if(left&&goal()==="y"){
          const candidates=[left,right].filter(q=>below(q)!==below(p));
          if(candidates.length){
            const other=candidates.sort((a,b)=>Math.abs(b.x-p.x)-Math.abs(a.x-p.x))[0];
            [left,right]=p.x<other.x?[p,other]:[other,p];
            lo=left.x; hi=right.x; used=spanWidth();
            return true;
          }
        }
        let better=false;
        if(turning()&&(!middle||p.y<middle.y)){middle=p;better=true;}
        if(p.x<=lo){lo=p.x;left=p;}
        else if(p.x<hi)return better;
        if(p.x>=hi){hi=p.x;right=p;}
        used=spanWidth();
        return true;
      };
      const savePair=()=>{
        if(rel!==base || !localChange || !left || !right)return;
        if(tried){
          if(write(pairKey,pairOfReadings()))dropDraft();
        }else if(done.has("try")||!store.object("pl-path")[id]?.d?.includes("try")){
          if(write(spanKey,pairOfReadings()))draft=store.raw(spanKey);
        }
      };
      // The paused transport normally repaints on the next animation
      // frame. Flush this input now, before another input can overwrite it.
      const refresh=()=>{
        if(context.loops.length)context.loops.forEach(l=>l.render());
        else api?.rerender?.();
      };
      const seen=(mark=false)=>{
        if(!active()||(!mark&&last===Number(rel.slider.read())))return;
        const old=tried;
        refresh();
        last=Number(rel.slider.read());
        const p=measure();
        unavailable=!p || p.x<rel.from || p.x>rel.to;
        if(unavailable){
          CARD.try.update(); CARD.try.show?.();
          return;
        }
        const changed=conditions!==sameSettings();
        if(priorPair || changed){
          if(changed)dropDraft();
          resetInterval();
          changedOther=changed;
        }
        localChange=true;
        recordPoint(p);
        if(used>0)changedOther=false;
        if(!tried && enough()){
          tried=true;
          if(rel===base){done.add("try");keep();}
        }
        savePair();
        if(old!==tried)CARD.try.paint();
        else CARD.try.update();
        CARD.try.show?.();
      };
      const reveal=()=>{
        if(!active()||drag)return;
        const row=card.querySelector(".path-acts"),out=card.querySelector(".path-out");
        if(!tried||shown||!row||!out)return;
        shown=true; bring(row,out);
      };
      function acceptStart(){
        if(!rel)return;
        const was=tried;
        drag=null;
        last=Number(rel.slider.read());
        resetInterval();
        const span=store.object(spanKey),completed=store.object(pairKey);
        const saved=rel===base && (span.selected===true&&readPair(span)?span:done.has("try")&&readPair(completed)?completed:null);
        draft=saved===span?store.raw(spanKey):null;
        if(saved){
          left=saved.left;right=saved.right;middle=saved.middle;lo=left.x;hi=right.x;
          used=spanWidth();
          const prior=saved.selected===true?enough():used>=.6&&!onPlateau()&&(!turning()||valley());
          shown=tried=priorPair=saved===completed&&!!prior;
          if(saved===completed&&!prior)resetInterval();
        }
        if(at==="try"){
          if(was!==tried)CARD.try.paint?.();
          else CARD.try.update?.();
          CARD.try.show?.();
        }
      }
      context.onLinkedSettings=acceptStart;
      beforeTrial=()=>{
        drag=null;
        if(!rel)return;
        last=Number(rel.slider.read());
        if(conditions!==sameSettings()){dropDraft();resetInterval();changedOther=true;}
      };
      acceptStart();
      const checkOther=()=>{
        if(!active()||sameSettings()===conditions)return;
        last=Number(rel.slider.read());
        dropDraft();
        resetInterval();
        changedOther=true;
        CARD.try.paint();
        CARD.try.show?.();
      };
      // 2D 拖曳只發 input，立體微調在確認時發 input，原生滑桿則在放手後
      // 另發 change。把同一手勢合成一次選點，捲頁或取消時不留下中途讀數。
      root.addEventListener("pointerdown",e=>{
        if(active()&&(mine(e)||visual?.contains(e.target)))drag={id:e.pointerId,start:Number(rel.slider.read()),moved:false};
      },true);
      root.addEventListener("keydown",e=>{
        if(!active()||e.repeat||!/^((Arrow|Page)(Left|Right|Up|Down)|Home|End)$/.test(e.key))return;
        if(mine(e)||e.target.closest(".sim-handle"))drag={id:e.key,start:Number(rel.slider.read()),moved:false};
      },true);
      const release=(e,cancel)=>{
        if(!drag||drag.id!==(e.key||e.pointerId))return;
        const d=drag;drag=null;
        if(!active())return;
        if(cancel||!d.moved||d.start===Number(rel.slider.read())){
          if(d.other)checkOther();
          if(d.moved){last=Number(rel.slider.read());CARD.try.show?.();}
          return;
        }
        seen();reveal();
      };
      for(const type of ["pointerup","pointercancel","keyup"]){
        const finish=e=>release(e,type==="pointercancel");
        root.addEventListener(type,finish);
        addEventListener(type,finish);
        context.dispose?.(()=>removeEventListener(type,finish));
      }
      const blur=()=>{drag=null;if(rel)last=Number(rel.slider.read());};
      addEventListener("blur",blur);
      context.dispose?.(()=>removeEventListener("blur",blur));
      side.addEventListener("input",e=>{
        if(!active())return;
        if(!mine(e)){
          // 同一把手可能同時改兩個量，例如磁鐵方位與距離。
          // 等放手再核對條件，取消時器材會把兩個量都還原。
          if(drag)drag.other=true;
          else checkOther();
          return;
        }
        if(drag){drag.moved=true;CARD.try.show?.();return;}
        if(!takingMark)seen();
      });
      side.addEventListener("change",e=>{
        if(!active()||drag)return;
        if(mine(e)){seen(takingMark);reveal();}else checkOther();
      });
      const supplied=e=>e.target.closest(".sim-transport-reset,.sim-preset");
      side.addEventListener("click",e=>{if(supplied(e))resetting=true;},true);
      side.addEventListener("click",e=>{
        if(supplied(e)){
          resetting=false;
          if(active()){last=Number(rel.slider.read());checkOther();CARD.try.show?.();}
        }else if(mine(e)&&e.target.closest(".stepper-btn"))reveal();
      });
      /* 換了會改變規律的選項：要動的參數、要看的讀數、量到的規律整組換過，重新拉一次 */
      root.addEventListener("pl-rule", () => {
        const now = context.insight, off = context.modes.away();
        const was = r => ins.relations.find(o => o.slider === r.slider && o.readout === r.readout), moves = r => /^(up|down|peak)$/.test(r.direction) && !r.slider.named;
        const twin = now.relations.find(r => r.slider === base.slider && r.readout === base.readout && moves(r)), main = lead(now);
        // 同一組還看得到變化就沿用；不然挑「換了選項才跟著變」的那一組（拔掉電池，板距才會帶動電壓）
        rel = !off ? base : twin || now.relations.find(r => moves(r) && (!was(r) || was(r).direction !== r.direction)) || (main && moves(main) ? main : null);
        observeMeter?.disconnect(); observeMeter=null;
        point();
        root.classList.toggle("direct-try",at==="try"&&!!(rel||own));
        if(rel)acceptStart();else {resetInterval();tried=shown=true;}
        if (at === "try" || at === "why") { card.innerHTML = ""; CARD[at](); shortcutsFor(at); }
      }, context.signal ? { signal: context.signal } : false);
    } else if (own) {
      /* 自己寫的問題：做到看得出答案（兩門砲都發射過、兩個位置都記下來了）才公布。手還按著就先等，不打斷 */
      let held = false; const up = () => { held = false; };
      side.addEventListener("pointerdown", () => { held = true; }); addEventListener("pointerup", up); addEventListener("pointercancel", up);
      const look = () => {
        if (tried || at !== "try" || PL.probing || !own.got() || held) return;
        tried = true; done.add("try"); keep(); CARD.try.paint();
        const row = card.querySelector(".path-acts"), out = card.querySelector(".path-out"); if (row && out) bring(row, out);
      };
      const peek = setInterval(look, 300); side.addEventListener("click", () => setTimeout(look, 0));      // 按得很快的人也要記到每一次
      root.classList.toggle("is-tried", tried);
      if (context.dispose) context.dispose(() => { clearInterval(peek); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); });
    } else {                                          // 沒有「一個量帶著一個量變」的實驗：動過任何一樣東西就算
      const any = e => { if (tried || at !== "try" || !e.isTrusted || e.target.closest(".path-card")) return; tried = true; done.add("try"); keep(); CARD.try.paint(); };
      root.classList.toggle("is-tried", tried); side.addEventListener("click", any); side.addEventListener("input", any); if (visual) visual.addEventListener("pointerdown", any);
    }

    /* 畫布不要高過一個畫面：題目、讀數、畫布要同時看得到 */
    // Recheck the sticky footprint when readings wrap, when a model is
    // loaded, and on rotation. Keyboard focus must clear the entire bench.
    function measureBench() {
      if (!visual) return;
      const h = visual.offsetHeight;
      // 操作項需要留出頁首、題幹、圖面和可觸控的滑桿。高圖也可能在
      // 直向手機用盡空間，此時先放操作項，保留儀器原來的刻度大小。
      if(!meters?.classList.contains("all-readings")&&!visual.querySelector(".show-views"))
        root.classList.toggle("path-control-first",innerHeight<=735||innerHeight-h<375||!!own&&innerHeight<900);
      const paired = guided && getComputedStyle(stage).display === "contents";
      const header = document.querySelector(".topbar")?.offsetHeight || 0;
      root.classList.toggle("no-stick", paired ? h + header + 24 > innerHeight :
        innerWidth < 1000 && h > Math.min(innerHeight * 0.55, innerHeight - 270));
      root.style.setProperty("--bench-block", h + "px");
    }
    function fit() {
      const cv = q(".sim-canvas"); if (!cv || !wrap || !visual) return;
      if(timing||magnifier){
        const after=at==="try"&&getComputedStyle(side).display==="contents";
        const target=after?stage:visual;
        if(timing&&timing.parentElement!==target)target.appendChild(timing);
        if(magnifier&&magnifier.parentElement!==target){
          if(after||!readouts)target.appendChild(magnifier);
          else visual.insertBefore(magnifier,readouts);
        }
      }
      const ratio = cv.clientHeight / (cv.clientWidth || 1); if (!ratio) return;
      if (guided) measureBench();
      if(innerWidth<1000||innerHeight<560)visual.classList.remove("rail-readings");
      if (innerWidth < 1000) {                        // 直拿的手機：實驗台黏在上面，不能佔掉半個螢幕；縮了還是太高就不黏
        // 儀器的刻度與錶盤有固定間距。窄螢幕寧可取消置頂，也不把整台再壓縮到畫不下。
        const part = innerWidth < 600 ? 0.29 : 0.36;
        wrap.style.maxWidth = innerHeight > innerWidth ? Math.max(300, Math.round(innerHeight * part / ratio)) + "px" : "";
        measureBench(); return;
      }
      if (innerHeight < 560) { wrap.style.maxWidth = ""; return; }
      const cap = q(".sim-caption"), rd = q(".sim-readout-panel");
      const origin = guided && getComputedStyle(stage).display === "contents" ? side : visual;
      const room = innerHeight - (origin.getBoundingClientRect().top + scrollY) - (cap ? cap.offsetHeight : 0) - Math.min(64,timing?.offsetHeight||0) - 32;
      const metrics=rd?rd.querySelectorAll(".readout").length:0;
      // A tall plot needs vertical room. Readouts may sit beside it if the
      // panel can fit both at their natural size without reducing type.
      const rail=metrics>0&&metrics<=6&&visual.clientWidth>=645&&room>Math.max(335,metrics*65)&&
        (room-82)/ratio+20<visual.clientWidth*.86;
      visual.classList.toggle("rail-readings",rail);
      const other=visual.querySelector(".view3d-bar")?.offsetHeight||0;
      const available=room-(rd&&!rail?Math.min(150,rd.offsetHeight):0)-other;
      wrap.style.maxWidth=Math.round(Math.max(rail?visual.clientWidth*.75:460,available/ratio+20))+"px";
    }
    const resized = () => { clearTimeout(timer); timer = setTimeout(() => { fit(); quiet(); if (api && api.rerender) { try { api.rerender(); } catch (e) {} } }, 140); };
    addEventListener("resize", resized);

    /* 題庫比實驗台晚到；答對一題時主要按鈕要跟著換 */
    const watch = practice && new MutationObserver(() => { if (at === "use") useCard(); });
    if (watch) watch.observe(practice, { childList: true });
    const answered = e => {
      if (at !== "use" || !e.target.closest(".practice-option, .numeric-submit, .sim-puzzle-choice")) return;
      // 只改下一題按鈕。重建整張卡會讓手機的輸入框失焦，連點進欄位也會收起鍵盤。
      updateQuestionAction?.();
      const box = e.target.closest(".practice-item");
      if (!box) return;
      if (box.classList.contains("practice-numeric") && solved(box)) store.remove(numberKey);
      setTimeout(() => {
        if (at !== "use" || !box.isConnected || box.classList.contains("is-off")) return;
        /* 答完的解析（答錯是提示）要看得到，不能停在畫面外面；鍵盤和螢幕閱讀器也從解析接著往下 */
        const feedback = box.querySelector(".practice-feedback"), ok = feedback.classList.contains("is-correct");
        const out = ok ? box.querySelector(".practice-why, .numeric-steps") : feedback;
        if (ok) { out.tabIndex = -1; out.focus({ preventScroll: true }); }
        bring(ok ? card.querySelector(".path-acts") : out, ok ? out : null);
      }, 0);
    };
    card.addEventListener("click", answered);
    if (challenge) challenge.addEventListener("pl-cleared", () => { if (at === "use" && !challenge.classList.contains("is-off")) updateQuestionAction?.(); });

    if (context.dispose) context.dispose(() => {
      if (watch) watch.disconnect();
      observeMeter?.disconnect();
      benchSize?.disconnect();
      home(); clearTimeout(timer); removeEventListener("resize", resized); document.removeEventListener("click", outside);
      view.classList.remove("show-more");
    });
    const resume = saved.s && tabs[saved.s] && (!done.has("use") || (saved.s === "use" && store.get(useKey, null)));
    const first = Object.prototype.hasOwnProperty.call(tabs, asked) ? asked : resume ? saved.s : done.has("use") ? "try" : steps[0][0];
    go(first, false); fit();
    PL.path = { go: s => { if (tabs[s]) go(s, true); }, get step() { return at; }, steps: steps.map(s => s[0]), more };
    if (api && api.rerender) { try { api.rerender(); } catch (e) {} }
  }

  PL._hooks.onBuilt((context, api) => {
    PL.path = null;
    if (!wanted(context.root)) return;
    try { build(context, api); }
    catch (e) {                                     // 排不出來就用原本的版面，不能讓學生看到一半的頁面
      console.warn("自學版排不出來，改用原本的版面", e);
      const v = document.getElementById("exp-view"); if (v) v.classList.remove("is-path");
      context.root.classList.remove("is-path");
    }
  });
})();
