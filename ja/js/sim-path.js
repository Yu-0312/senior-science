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
  const el = PL.el, STEPS = [["guess", "予想"], ["try", "操作"], ["why", "理解"], ["use", "練習"]];
  const glide = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const say = (tag, cls, parent, text) => { const n = el(tag, cls, parent); n.textContent = text; if (PL.subscripts) PL.subscripts(n); return n; };
  const button = (cls, parent, text, fn) => { const b = say("button", cls, parent, text); b.type = "button"; b.addEventListener("click", fn); return b; };
  const quote = t => "「" + t + "」";

  // 依原實驗的主控制項與讀值設計。x、y 是以畫面單位表示的設定或讀值分界，
  // still 對照零與非零，first 保留基準，per 和 over 從實測數字算 y/x 或 x/y。
  // wide 的探究重點在另一個可見現象，讀值仍要有足夠的比較範圍。
  const COMPARISONS={
    "ticker-tape": ["y",0.5,"台車の質量を変え、5点目の速さが0.5 m/s未満とそれ以上になる条件を探す"],
    "motion-sensor": ["over",1,"移動時間を固定して距離を2通り試す。平均の速さから時間を求められますか？","距離 ÷ 平均の速さ（s）"],
    "reaction-time": ["y",10,"10 m先に線を引く。車速を変え、反応中の走行距離が10 m未満とそれ以上になる条件を探す"],
    "incline": ["still",0,"静止状態から傾きを変え、滑らない場合と斜面を加速して下る場合を比べる"],
    "incline-applied-force": ["per",1,"傾斜角はそのまま、質量を2通りに変え、1 kgあたりの垂直抗力を比較","質量あたりの垂直抗力（N/kg）"],
    "table-hanger": ["still",0,"机の上の物体の質量を変え、系全体が加速する場合としない場合を探す"],
    "rope-over-edge": ["x",0.5,"垂らす長さがロープの半分未満と半分以上のとき、瞬間の加速度はどう違いますか？"],
    "wall-friction": ["per",1,"壁に押しつける力を変え、最大静止摩擦力が押す力の何倍か比べる","最大静止摩擦力 ÷ 押す力"],
    "stacked-block-friction": ["y",10,"上の物体の質量を変え、静止摩擦力が10 Nに届かない場合と届く場合を探す"],
    "two-rope-equilibrium": ["y",50,"左の糸の張力が50 N以上で警報が出るとしたら、どの荷重で鳴り、どの荷重で鳴りませんか？"],
    "atwood": ["wide",0,"右のおもりは固定し、左を軽いおもりと重いおもりに替えて糸の張力を比べる"],
    "newton3": ["over",1,"2台が押し合う力を変えて2回測り、左の台車の加速度の大きさから質量を求める","力 ÷ 加速度の大きさ（kg）"],
    "torque-equilibrium": ["per",1,"腕の長さを固定して左のおもりを替える。1 kgあたりの力のモーメントは？","左のモーメント ÷ 左の質量（N·m/kg）"],
    "force-table": ["wide",0,"2力のなす角を保って1つ目の力を変え、合力の矢印の長さと向きを比べる"],
    "apparent-weight": ["y",500,"乗客の質量を変え、体重計の値が500 N未満とそれ以上になる場合を測る"],
    "spring-series-parallel": ["wide",0,"2本目を固定し、1本目を軟らかいばねと硬いばねに替えて直列の合成ばね定数を測る"],
    "rolling-motion": ["x",30,"30°未満と30°以上の斜面で、転がり落ちるときの加速度を比較"],
    "lever-machine": ["over",1,"支点は動かさず荷重を2通りに変える。つり合わせるのに必要な力は？","荷重 ÷ 加えた力"],
    "pulley-system": ["y",200,"引く力の目安は200 N。荷重を変え、実際に必要な力が200 N未満とそれ以上になる場合を測る"],
    "contact-pressure": ["y",101.3,"接触面積を固定し、垂直な力を変えて圧力が約1気圧の101.3 kPaをまたぐ2点を探す"],
    "truss-bridge": ["y",1000,"上弦材中央の力が1 kN以上で点検するとしたら、どの支間長で点検が必要になりますか？境目の両側で測る"],
    "incline-friction-coefficient": ["wide",0,"接触面の材質はそのまま、同じ板に軽い物体と重い物体を載せて限界角を比べる"],
    "impulse": ["per",1,"力を変えて力積を2回読む。力が働いた時間を求められますか？","力積 ÷ 力（s）"],
    "center-of-mass": ["y",5,"右の質量を変え、重心が5 mの目盛りの左にある場合と、目盛り上か右にある場合を探す"],
    "rocket-equation": ["per",1,"燃料の割合はそのままで噴射速度を変え、速度変化が噴射速度の何倍かを調べる","速度変化 ÷ 噴射速度"],
    "multistage-rocket": ["y",5000,"必要な速度変化を5 km/sとする。排気速度を変え、2段の合計で届く場合と届かない場合を探す"],
    "water-rocket": ["still",0,"噴射の推力を変え、ロケットが発射台にとどまる場合と上向きに加速し始める場合を比べる"],
    "crumple-zone": ["y",50,"平均の緩衝力が50 kN以上でランプが点灯するとしたら、どの車両質量で点灯し、どこで消えますか？"],
    "skateboard-push": ["per",1,"押す力はそのままで時間を変える。相手の速度が1秒あたりどれだけ変わるか比べる","相手の速度 ÷ 時間（m/s²）"],
    "work-power": ["per",1,"速さと角度を固定し、力を2通り変える。1 Nあたりの仕事率は？","仕事率 ÷ 力（W/N）"],
    "energy-track": ["y",2,"出発位置を変え、コース上で高さが2 m未満と2 m以上の地点を探す"],
    "power-lab": ["over",1,"同じ時間で行う仕事の量を変える。仕事と平均の仕事率から時間を求められますか？","仕事 ÷ 平均の仕事率（s）"],
    "friction-thermal": ["wide",0,"停止位置を同じにし、摩擦係数を変えたときの初速度と停止までの発熱量を比べる"],
    "energy-forms": ["per",100,"入力エネルギーを変えて2回測る。有効な出力に変わる割合は何％ですか？","有効な出力の割合（%）"],
    "simple-machine-efficiency": ["y",1000,"有効な仕事として1 kJを得たい。入力した仕事が不足する場合と足りる場合を探す"],
    "hydroelectric-power": ["y",1000,"流量を変え、水力発電の出力が1 MW未満と1 MW以上になる条件を探す"],
    "loop-track": ["per",1,"同じ高さから出発し、台車の質量を変えて1 kgあたりの力学的エネルギーを比べる","力学的エネルギー ÷ 質量（J/kg）"],
    "circular": ["per",1,"同じ回転台で半径を2通り選んで速さを測り、それぞれ角速度を求める","速さ ÷ 半径（rad/s）"],
    "centripetal": ["y",0.5,"回転数は一定にしてゴム栓の質量を変え、向心力が0.5 N未満とそれ以上になる条件を探す"],
    "vertical-circle": ["wide",0,"最下点の速さを変えてそこでの張力を比べ、糸が途中でたるまないか観察する"],
    "rotation-dynamics": ["over",1,"慣性モーメントを固定してトルクを変え、測った角加速度から慣性モーメントを求める","トルク ÷ 角加速度（kg·m²）"],
    "cavendish-balance": ["y",100,"100 μrad以上のねじれ角を読み取れる装置を想定し、大きい鉛球の質量を変えて測定できる場合とできない場合を比べる"],
    "conical-pendulum": ["y",45,"回転の速さを変え、糸と鉛直線のなす角が45°未満とそれ以上になる場合を探す"],
    "damped-oscillation": ["per",100,"減衰の強さを固定し、初めの振幅を変える。5秒後に何％残りますか？","初めの振幅に対する割合（%）"],
    "resonance": ["wide",0,"減衰が弱い場合と強い場合で、振幅が駆動側の何倍になるか比べる"],
    "coupled-oscillators": ["y",0.2,"連結ばねを替え、エネルギー交換の周波数が0.2 Hz未満とそれ以上になる条件を探す"],
    "physical-pendulum": ["y",2,"重心まわりの慣性モーメントだけを変え、1往復が2秒未満と2秒以上の場合を探す"],
    "resonance-phase-lag": ["y",90,"駆動周波数を少しずつ変え、位相差が90°未満とそれ以上のときに1回ずつ測る"],
    "pendulum-measure-g": ["y",2,"半周期が1秒の時計を作りたい。振り子の長さを変え、周期が2秒未満と2秒以上の場合を測る"],
    "spring-measure-k": ["per",1,"異なるおもりをつるし、1 kgあたり何cmばねが伸びるか比べる","静止時の伸び ÷ 質量（cm/kg）"],
    "buoyancy": ["y",100,"物体の密度を変え、一部が水面から出る場合と全体が水中にある場合で、水中に入った割合を読む"],
    "spring-scale-buoyancy": ["y",10,"密度を変え、空気中の重さが10 N未満とそれ以上の場合を測る"],
    "gas": ["y",101.3,"体積と温度を固定し、分子数を変えて圧力が約1気圧の101.3 kPaをまたぐ2点を探す"],
    "heat": ["wide",0,"物体2は同じ温度のまま、物体1の初めの温度を変えて熱平衡の温度を比べる"],
    "phase-change": ["y",60,"加熱の強さを固定して質量を変え、溶け終わるまで1分未満と1分以上の例を探す"],
    "thermal-expansion": ["y",1,"継ぎ目のすき間は1 mm。もとの長さを変え、伸びですき間が埋まる場合と残る場合を探す"],
    "viscosity-reynolds": ["y",2300,"管の内径はそのままで、レイノルズ数が2300未満と2300以上になる流速を探す"],
    "continuity-hydraulic": ["y",1000,"1000 Nの荷重を持ち上げたい。ピストンの面積比を変え、力が足りる場合と不足する場合を探す"],
    "density-lab": ["y",1,"体積を固定して質量を変え、密度が水の近似値1 g/cm³未満とそれ以上の場合を探す"],
    "atmospheric-pressure": ["per",1,"内外の圧力は一定にして開口面積を変え、合力から内外の圧力差を見積もる","圧力差による力 ÷ 面積（kPa）"],
    "calorimetry-mixing": ["y",40,"混合後の目標は40 °C。お湯の温度だけを変え、目標未満とそれ以上の例を探す"],
    "u-tube-manometer": ["y",100,"圧力差を変え、両側の液面の高さの差が1 m未満と1 m以上の場合を測る"],
    "metal-specific-heat": ["wide",0,"熱した金属は同じ条件で、水の初めの温度を変えて平衡温度を比べる"],
    "heat-conduction": ["per",1,"銅棒の長さを固定して両端の温度差を変える。温度差1 °Cあたりの熱流率は？","熱流率 ÷ 温度差（W/°C）"],
    "newton-cooling": ["y",30,"室温は変えずにお湯の初めの温度を変え、室温との差が30 °C未満とそれ以上になる条件を探す"],
    "four-stroke-engine": ["x",3000,"エンジンの回転数を毎分3000回転未満とそれ以上にして、出力を比べる"],
    "brownian-diffusion": ["wide",0,"冷水と温水で試し、粒子の拡散係数から熱運動を比べる"],
    "superposition": ["wide",0,"波2の設定を保ち、波1の振幅を変えて合成波の振幅を比べる"],
    "standing-wave": ["first",1,"基本振動と好きな高次の振動で、周波数と腹の数を比べる"],
    "resonance-tube": ["first",1,"基本音と別の共鳴モードで、管に沿って波長を比べる"],
    "sound-properties": ["x",1,"相対振幅1を基準に、それより小さい場合と1以上の場合の音のレベルを測る"],
    "echo-ultrasound": ["y",10,"反射音が戻るまでの時間を変え、障害物までが10 m未満と10 m以上の場合を探す"],
    "seismic-waves": ["y",1,"地面の振動数を変え、応答（相対値）が1倍未満と1倍以上になる条件を探す"],
    "seismic-triangulation": ["y",100,"P波とS波の到着時刻の差を変え、震源距離が100 km未満とそれ以上の例を探す"],
    "resonance-tube-sound-speed": ["x",512,"512 Hz未満と512 Hz以上の音叉を使い、最初に共鳴する長さを比べる"],
    "sound-vacuum": ["x",50.65,"容器内の気圧が0.5気圧（50.65 kPa）未満とそれ以上のとき、空気の密度を比較"],
    "mirror": ["wide",0,"物体の位置を固定して鏡の焦点距離を変え、光軸に沿って像の距離を比べる"],
    "lens": ["wide",0,"ろうそくは動かさず、焦点距離の長いレンズと短いレンズで像が鮮明に映る位置を比べる"],
    "dispersion": ["x",45,"入射角が45°未満とそれ以上のとき、緑の光が第1面で屈折する角度を追う"],
    "critical-angle": ["y",45,"入射角を45°と仮定し、屈折率を変えて臨界角が45°未満と45°以上になる例を探す"],
    "refraction-slab": ["per",1,"厚さの異なる平行ガラス板を使い、厚さ1 mmあたりの横ずれを比べる","横ずれ ÷ 厚さ"],
    "optical-instruments": ["y",10,"接眼レンズを固定して対物レンズを替え、角倍率が10倍未満とそれ以上の例を探す"],
    "thin-film": ["y",400,"膜の厚さを変え、装置が示す反射の強まる波長が400 nm未満とそれ以上の例を探す"],
    "fizeau-light-speed": ["y",0.5,"歯数を変え、光が往復する間に歯車が回転する量が半ピッチ未満とそれ以上の例を探す"],
    "fiber-optics": ["y",50,"光ファイバーの長さを変え、伝わる光の強さが元の半分未満とそれ以上になる例を探す"],
    "human-eye": ["wide",0,"物体は動かさず水晶体の焦点距離を変え、像が網膜からどれだけ離れるか比べる"],
    "lens-combination": ["wide",0,"2枚目を固定して1枚目の焦点距離を変え、組み合わせたときの合成焦点距離を比べる"],
    "prism-spectrometer": ["x",60,"正三角形を目安に、頂角が60°未満と60°以上の場合の屈折率を読む"],
    "lens-focal-measurement": ["y",1,"レンズは動かさず物体の距離を変え、像が実物より小さい場合と同じか大きい場合の倍率を測る"],
    "apparent-depth": ["per",1,"水中の物体の深さを変え、見かけの深さと実際の深さの比を比べる","見かけの深さ ÷ 実際の深さ"],
    "plane-mirror": ["wide",0,"鏡を上下させ、実際に使われる鏡の長さを比べる"],
    "brewster-angle": ["x",45,"入射角を45°未満とそれ以上に変え、屈折角を比べる"],
    "ohms": ["over",1,"抵抗器を替えずに電圧を2通り設定し、電流から抵抗値を求める","電圧 ÷ 電流（Ω）"],
    "iv-measurement": ["y",0.5,"電流計の0.5 Aに赤線があると仮定し、電源電圧を変えて赤線の手前と赤線以上で測る"],
    "closed-circuit-emf": ["over",1,"負荷はそのままで起電力を変える。電流から内部抵抗を含む全抵抗を求める","起電力 ÷ 電流（Ω）"],
    "resistors": ["wide",0,"接続を変えずにR₁だけを取り替え、回路の合成抵抗を比べる"],
    "capacitor": ["y",0.5,"時定数を0.5秒にしたい。抵抗を替え、時定数が0.5秒未満とそれ以上の例を探す"],
    "circuit-sandbox": ["wide",0,"配線はそのままで電池の起電力を変え、電池を流れる電流を比べる"],
    "kirchhoff": ["y",0.5,"電源電圧を変え、同じ枝の電流が0.5 A未満とそれ以上になる条件を探す"],
    "meter-loading": ["y",5,"電圧計を固定して測る抵抗を替え、並列接続による測定誤差が5％未満とそれ以上になる例を探す"],
    "electrostatic-shield": ["per",1,"外部電場を変えて殻の外面の誘導電荷の面密度を読み、電場との比を比べる","面電荷密度 ÷ 電場（pF/m）"],
    "rl-transient": ["over",1,"インダクタンスだけを変えて時定数を2回測り、回路の抵抗を求める","インダクタンス ÷ 時定数（Ω）"],
    "diode-rectifier": ["y",5,"整流後の目標は平均5 V。入力振幅を変え、平均出力が目標に届く場合と届かない場合を探す"],
    "semiconductor-led": ["y",500,"バンドギャップを変え、発光波長が500 nm未満とそれ以上のときに1点ずつ測る"],
    "electrostatic-induction": ["y",30,"帯電棒の電荷量を変え、検電器の箔の開きが30°未満とそれ以上になる条件を探す"],
    "household-circuit": ["y",100,"機器の合計電力を変え、負荷率が定格の100％未満とそれ以上になる場合を比べる"],
    "voltage-divider": ["y",3,"出力の目標は3 V。抵抗を替えず入力電圧を変え、目標に届かない場合と届く場合を探す"],
    "electrolysis": ["per",1,"電流を流す時間を固定し、電流を変えて1 Aあたりの銅の析出量を比べる","銅の析出質量 ÷ 電流（mg/A）"],
    "bode-low-pass": ["y",-3,"信号の周波数を変え、電圧利得が−3 dB未満とそれ以上になる点を測る"],
    "wire-resistivity": ["y",5,"同じ材質の導線で長さを変え、抵抗計の値が5 Ω未満とそれ以上になる条件を探す"],
    "resistance-vs-temperature": ["x",25,"気温が25 °C未満と25 °C以上の場合に、サーミスターの抵抗を測る"],
    "equipotential-mapping": ["y",5,"プローブを固定し、電源電圧を変えてプローブの電位が5 V未満とそれ以上になる例を探す"],
    "parallel-plate-capacitor": ["per",1,"極板の位置を固定し、電池の電圧を変えて蓄えた電荷量から静電容量を求める","電荷量 ÷ 電圧（nF）"],
    "current-field": ["per",1,"方位磁針の位置を固定して電流を変え、その位置で1 Aあたりに生じる磁場を比べる","磁場 ÷ 電流（μT/A）"],
    "lorentz": ["y",3,"磁場は固定して速さを変え、円運動の半径が3 cm未満とそれ以上になる場合を探す"],
    "induction": ["wide",0,"同じ位置で強い磁石と弱い磁石を使い、コイル1巻きを貫く磁束を比べる"],
    "ac-generator": ["per",1,"回転数を保って巻数を変え、1巻きあたりの誘導起電力の最大値を求める","最大値 ÷ 巻数（V/巻）"],
    "mass-spec": ["y",1,"速度選別器の電場を変え、選ばれる速さが10⁵ m/s未満とそれ以上になる条件を探す"],
    "ampere-force": ["y",0.5,"導線と磁場はそのままで電流を変え、磁力が0.5 N未満とそれ以上の例を探す"],
    "motional-emf": ["per",1,"同じ導体棒を異なる速さで動かし、速さ1 m/sあたりの誘導起電力を求める","誘導起電力 ÷ 速さ（V·s/m）"],
    "rail-rods": ["y",1.5,"磁場を変え、レール上の導体棒の誘導起電力が1.5 V未満とそれ以上の例を探す"],
    "coil-torque": ["per",1,"コイルの向きはそのままで電流を変え、1 Aあたりの力のモーメントを求める","力のモーメント ÷ 電流（N·m/A）"],
    "hall-effect": ["per",1,"同じ試料と磁場で電流を変え、ホール電圧と電流の比を求める","ホール電圧 ÷ 電流（mΩ）"],
    "current-balance": ["y",0.98,"100 gのおもりの重さ約0.98 Nを基準に、電流を変えて天びんにかかる力がそれ未満とそれ以上になる条件を探す"],
    "eddy-current": ["per",1,"磁石を異なる速さで動かし、制動力と速さの比から減衰を比べる","制動力 ÷ 速さ（N·s/m）"],
    "electromagnet": ["per",1,"電流と鉄心の条件を固定し、巻数を変えて鉄心の端の磁場から1巻きあたりの平均を求める","鉄心端の磁場 ÷ 巻数（mT/巻）"],
    "dc-motor": ["still",0,"電源電圧を変え、モーターが停止している場合と回転している場合の回転数を比べる"],
    "cyclotron-frequency": ["per",1,"粒子の種類を固定して磁場を変え、1 Tあたりのサイクロトロン周波数を求める","サイクロトロン周波数 ÷ 磁場（MHz/T）"],
    "mutual-induction": ["y",1,"1次コイルの電流の変化率を変え、2次コイルの誘導電圧の大きさが1 V未満とそれ以上になる条件を探す"],
    "halflife": ["y",10,"半減期を変え、10秒後に残る原子核の平均が10個未満と10個以上の場合を探す"],
    "rutherford": ["y",30,"入射条件を固定し、核電荷を変えて散乱角が30°未満とそれ以上になる例を探す"],
    "solar-cell": ["y",100,"パネルの条件を固定し、放射照度を変えて出力が100 W未満とそれ以上になる場合を探す"],
    "bohr-hydrogen": ["wide",0,"初めの高い準位は一定にして、遷移先を変え、放出される光子のエネルギーを比べる"]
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
    const guessKey = "pl-guess-" + id, WORD = { up: "大きくなる", down: "小さくなる", flat: "ほとんど変わらない" };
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
      if (!ok) warning.textContent = "進み具合を保存できません。再読み込みの前に、入力した答えを控えてください。";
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
    const nav = el("nav", "path-steps", bar); nav.setAttribute("aria-label", "学習の手順");
    const row = el("ol", null, nav), tabs = {};
    steps.forEach((s, i) => {
      const b = tabs[s[0]] = button("path-step", el("li", null, row), "", () => go(s[0], true));
      b.textContent = "";
      const n = el("span", "path-step-n", b); n.textContent = String(i + 1); n.setAttribute("aria-hidden", "true");
      const t = el("span", "path-step-name", b); t.textContent = s[1];
      el("span", "sr-only", b);                                      // 做過了：念給報讀器聽，畫面上是打勾
    });
    const helpGrip = say("div", "path-grip-hint", bar, "画面の丸い点をドラッグして調整");
    helpGrip.setAttribute("aria-hidden","true");
    const orbit = el("div","path-orbit-hint",bar);
    orbit.setAttribute("aria-hidden","true");
    say("span","orbit-default",orbit,"ドラッグで回転・2本指で拡大縮小");
    say("span","orbit-control",orbit,"ラベルで操作・背景で回転");
    const tools = el("details", "path-tools", bar);
    say("summary", null, tools, "ツール").setAttribute("aria-label", "ツール：ストップウォッチ、スロー、共有、書き出し");
    const box = el("div", "path-tools-box", tools);
    const group = (title, nodes) => {
      nodes = nodes.filter(Boolean); if (!nodes.length) return;
      const g = el("div", "path-tools-group", box); say("p", null, g, title);
      const r = el("div", "path-tools-row", g); nodes.forEach(n => r.appendChild(n));
    };
    group("測る", all(".sim-tool-btn"));
    if (transport && !transport.hidden) group("ゆっくり見る", [transport.querySelector(".sim-transport-btn"), transport.querySelector(".sim-speed")]);
    const recordBtn = PL.canRecord && PL.canRecord(context) && button("sim-command", null, "記録表", () => { more(true); shut(); const r = q(".sim-record"); if (r) r.scrollIntoView({ block: "center", behavior: glide }); });
    group("記録する", [recordBtn].concat(all(".sim-command-tools .sim-command:not(.sim-command-tour):not(.sim-command-exam):not(.sim-command-demo)")));
    group("レイアウト", [button("sim-command path-all", null, "全部をまとめて見る", () => { replaceQuestion(null); write("pl-layout", "all"); window.dispatchEvent(new CustomEvent("pl-layout")); })]);
    const shut = () => { tools.open = false; };
    const outside = e => { if (tools.open && !tools.contains(e.target)) shut(); };
    const esc = e => { if (e.key === "Escape" && tools.open) { shut(); tools.firstChild.focus(); e.stopPropagation(); } };
    document.addEventListener("click", outside); bar.addEventListener("keydown", esc);
    box.addEventListener("click", e => { if (e.target.closest(".sim-tool-btn, .sim-command")) shut(); });

    /* ---------- 右邊：一張卡＋這一步用得到的控制項 ---------- */
    const side = el("section", "path-side", stage), card = el("div", "path-card", side);
    const warning = el("p", "path-warning", side); warning.setAttribute("role", "status");
    side.setAttribute("aria-label", "いまのステップ");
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
      open = button("path-link path-rest", foot, "ほかの設定（" + spare + "）", () => {
        const on = deck.classList.toggle("show-rest"); open.setAttribute("aria-expanded", String(on));
        open.textContent = on ? "ほかの設定を閉じる" : "ほかの設定（" + spare + "）";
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
      const showMeters=button("path-readings",meters,"他の値",()=>{
        const on=meters.classList.toggle("all-readings");
        showMeters.setAttribute("aria-expanded",String(on));
        showMeters.textContent=on?"閉じる":"他の値";
        fit();
      });
      showMeters.setAttribute("aria-expanded","false");
    }

    /* ---------- 頁尾：記錄表、課本銜接、學習單 ---------- */
    const moreBtn = button("path-more", root, "記録表・教科書とのつながり・ワークシート", () => more(!view.classList.contains("show-more")));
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
      if(id==="thin-film")return "厚さの異なる膜を2枚選びます。薄い膜から厚い膜に替えると、反射が強まる波長の表示はどう変わりますか？";
      if(id==="seismic-waves")return "地面がゆっくり揺れるときと比べ、建物の固有振動数よりずっと速く揺れると「応答（相対値）」はどう変わりますか？";
      const text={
        sign:"@1を負の値から正の値に変えると、@2はどう変わりますか？",
        either:"固定端から自由端に変えると、@2はどう変わりますか？",
        zero:"@1をゼロから大きくすると、@2はどう変わりますか？",
        twice:"@1を元の2倍以上にすると、@2はどう変わりますか？",
        four:"@1を元の4倍以上にすると、@2はどう変わりますか？"
      };
      const ask=contrast(base);
      return describe(text[ask==="per"||ask==="over"?"twice":ask]||"他の条件はそのままで@1を大きくすると、@2はどう変わりますか？",base);
    }
    function instruction(){
      if(design())return design()[2];
      const text={
        sign:"@1を正と負に設定し、@2を比較",
        balance:"@1を調整し、@2が正になる点と負になる点を探す",
        either:"固定端と自由端で@2を比較",
        zero:"@1がゼロのときと正のときの@2を比較",
        twice:"@1を一方が他方の2倍以上になるように設定し、@2を比較",
        four:"@1を一方が他方の4倍以上になるように設定し、@2を比較",
        valley:"@1を調整し、中央とその両側で@2を比較"
      };
      return describe(text[goal()]||"@1を調整し、離れた2点で@2を比較",rel);
    }
    function nextReading(){
      if(tried)return priorPair?"前回比較済み":"比較済み";
      if(otherFork())return "音叉を調整";
      if(unavailable)return "別の点で測る";
      if(!left){
        if(turning())return "3か所で比較";
        return goal()==="per"||goal()==="over"?"2倍以上":"まず1点";
      }
      if(onPlateau())return "別の点で測る";
      switch(goal()){
        case "first":return lo===rel.from?"別の振動へ":"基本音を測る";
        case "x":case "y":return below(left)?"境界値以上":"境界値未満";
        case "still":return reading(left)===0?"ゼロ以外":"ゼロを探す";
        case "valley":return !middle||middle.x===lo||middle.x===hi?"谷を探す":"両側を離す";
        case "sign":return lo>=0?"負の値で測る":"正の値で測る";
        case "balance":return left.y===0&&right.y===0?"ゼロの両側":"逆の符号を探す";
        case "either":return "反対側で測る";
        case "zero":return lo>0?"ゼロで測る":"正の値で測る";
        case "per":case "over":case "twice":case "four":{
          const scale=goal()==="four"?4:2;
          if(lo*scale<=rel.to+1e-8*rel.slider.step)return scale===4?"4倍以上":"2倍以上";
          if(hi<rel.from*scale-1e-8*rel.slider.step)return "小さい値で測る";
          return scale===4?"4分の1以下":"半分以下";
        }
        default:return used>0?"間隔を広げる":"別の点で測る";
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
        id==="thin-film"&&pair?.readout==="強め合う波長 λ" ||
        id==="four-stroke-engine"&&pair?.readout==="出力 P = W × (rpm/2) / 60");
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
      if(id==="thin-film")return "1枚の膜で複数の波長の反射が強まります。モデルは360〜780 nmで反射が強まる波長のうち、550 nmに最も近いものを表示します。範囲内になければ最も長いものを示します。膜が厚くなると表示値が必ず大きくなるわけではありません。";
      if(id==="seismic-waves")return "共振に近づくと建物の揺れが大きくなることがあります。地面の振動数が建物の固有振動数の√2倍を超えて初めて、応答（相対値）は1倍未満になります。";
      const model=rel?.readout.displayLabel?{...rel,readout:{...rel.readout,label:caption(rel)}}:rel;
      return PL.tour && PL.tour.lawOf && model ? PL.tour.lawOf(model,tried&&direction()?observedRange():null) : "";
    };
    const choices = own ? own.a.map((t, i) => ["a" + i, t]) : Object.keys(WORD).map(k => [k, WORD[k]]);
    const guessed = () => choices.some(c => c[0] === prediction) ? prediction : null;
    function verdict() {
      if (own) {
        const g = guessed(), ok = !g || g === "a" + own.ok, box = el("div", "path-verdict" + (ok ? " is-ok" : ""), card);
        if (g) say("strong", null, box, ok ? "予想どおり" : "予想とちがいました");
        if(turning()&&valley())evidence(box);
        say("span", null, box, (g && ok ? "" : "答えは" + quote(own.a[own.ok]) + "。") + own.why);
        return box;
      }
      const g = canGuess && rel === base && guessed();
      const change = direction();
      if (!rel || !change) return null;
      const ok = g === change;
      const box=el("div","path-verdict"+(!g||ok?" is-ok":""),card);
      const heading=priorPair?"前回の測定値":!g?"今回の測定値":ok?"予想どおり":"予想とちがいました";
      say("strong",null,box,heading);
      say("span","path-result",box,rel.slider.label+" → "+caption(rel));
      evidence(box);
      if (rel.direction==="peak") say("span",null,box,law());
      else if (change==="flat" && rel.direction!=="flat")
        say("span",null,box,"2回の測定値は同じ。ほかの条件を変えると、どこで変化が現れるだろう。");
      else {
        const guess=g&&!ok?"予想は「@1」でした。".replace("@1",WORD[g]):"";
        const observed="測った2点のうち、@1が大きい方では、@2は@3。"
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

    const again = () => { if (rel && rel !== base) para(context.modes.say() + "です。関係を測り直しました。", "path-text path-mode"); };
    const CARD = {
      guess() {
        head(prompt());
        const list = el("div", "path-choices", card), row = acts(); let picked = guessed();
        const paint = () => {
          list.querySelectorAll("button").forEach(b => { const on = b.dataset.key === picked; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", String(on)); });
          row.innerHTML = "";
          if (picked) button("btn btn-primary path-go", row, "動かして確かめる", () => { done.add("guess"); go("try", true); });
          else button("path-link", row, "予想せずに動かす", () => go("try", true));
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
        const go1 = goBtn ? goBtn.textContent.trim() : transport && !transport.hidden && !transport.querySelector(".sim-transport-play").hidden ? "再生" : "";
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
          meter.setAttribute("role", "progressbar"); meter.setAttribute("aria-label", "比較の進み具合");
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
            cue.textContent=left&&!tried?"測定済み"+" "+inputText(lo)+(lo!==hi?" ～ "+inputText(hi):"")+" · "+label.textContent:"";
            meter.setAttribute("aria-valuetext",label.textContent);
            if(inner)inner.setAttribute("aria-pressed",String(Number(s.read())===(id==="beats"?9:90)));
            low.setAttribute("aria-pressed", String(Number(s.read()) === rel.from));
            high.setAttribute("aria-pressed", String(Number(s.read()) === rel.to));
          };
          show(); CARD.try.show = show;
        } else if (own) {
          head("見る量 " + quote(own.see)); para(own.run);
        } else if (base) {                              // 這個選項底下沒有「一個量帶著一個量變」（變壓器接直流電、直接看核分裂）
          head("選択肢を変えました。どこがちがうか見てみよう"); para(context.modes.say() + "です。画面と値を見て、元にもどして比べます。");
        } else {
          const b = root.querySelectorAll(".sim-learning-step dd");
          head("動かしてみよう"); para((go1 ? "" + quote(go1) + "で始めます。" : "") + (b[0] ? b[0].textContent : "一度に変えるのは 1 つだけ。値と画面がどう変わるかを見ます。"));
          if (b[1]) para("ここを見る：" + b[1].textContent);
        }
        const out = el("div", "path-out", card), row = acts(); out.setAttribute("role", "status");
        CARD.try.update = () => {
          out.innerHTML = "";
          if (tried) { const v = verdict(); if (v) out.appendChild(v); else if (law()) say("p", "path-verdict is-ok", out, "モデルの予測"+" · "+law()); return; }
          if(!rel)return;
          if(left){
            const prior=el("p","path-reference",out);
            say("span",null,prior,"測定済み");
            for(const p of lo===hi?[left]:[left,right])say("b",null,prior,inputText(p.x)+" → "+outputText(p));
          }
          if(otherFork()){
            say("p","path-flat",out,"最初の予想を確かめるには、2本目の音さを9 Hzに戻そう。");
            button("path-link",out,"9 Hz に戻す",()=>{
              const slider=context.sliders[1];
              slider.write(9);
              slider.el.dispatchEvent(new Event("change",{bubbles:true}));
              card.querySelector(".path-end")?.focus();
            });
          }
          else if(unavailable)say("p","path-flat",out,"比較できる範囲外です。測定範囲は "+inputText(rel.from)+" ～ "+inputText(rel.to)+"。");
          else if(changedOther) say("p","path-flat",out,coupled()&&left?
            "上のエネルギー準位も変わった。今の準位に固定して、反対側をもう一度測ろう。":"ほかの条件が変わった。今の設定のまま、もう一度比較しよう。");
          else if(turning()&&used>=.6&&!valley())say("p","path-flat",out,"両端の間で何が起きた？ 途中の値も測ろう。");
          else if(onPlateau()) say("p","path-flat",out,"2回の測定値が同じなので、まだ傾向が分からない。");
          else if(goal()==="balance"&&used>0)say("p","path-flat",out,"ゼロを挟んで逆側の値を探します。見つからなければ両端で測ります。");
          else if(left)say("span","sr-only",out,nextReading());
        };
        const paint = () => {
          row.innerHTML = ""; root.classList.toggle("is-tried", tried);
          CARD.try.update();
          button(tried ? "btn btn-primary path-go" : "path-link", row, tried ? "なぜかを理解する" : "あとにする", () => go("why", true));
          const lead = root._labTourBtn; if (lead) { lead.classList.add("path-link"); row.appendChild(lead); }
        };
        CARD.try.paint = paint; paint();
      },
      why() {
        head(rel && law() ? (tried&&direction()?"測ってわかったこと":"モデルの予測") : "この実験で扱うこと"); again();
        if (rel && law()) para(law(), "path-law");
        if (lesson.formula) window.dispatchEvent(new CustomEvent("pl-formula", { detail: { box: el("div", "path-formula", card), src: lesson.formula } }));
        if (lesson.concept) para(lesson.concept);
        if (Array.isArray(lesson.points) && lesson.points.length) { const ul = el("ul", "path-points", card); lesson.points.forEach(p => say("li", null, ul, p)); }
        if (lesson.exam && lesson.exam.how) { const d = el("details", "path-exam", card); say("summary", null, d, "テストでの問われ方"); say("p", null, d, lesson.exam.how); }
        button("btn btn-primary path-go", acts(), "問題で確かめる", () => { done.add("why"); go("use", true); });
        if (!tried) button("path-link", card.querySelector(".path-acts"), "操作に戻る", () => go("try", true));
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
          warning.textContent="リンク先の問題は更新されました。今ある問題から選んでください。";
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
        head(retry ? "問題がまだ届いていません" : "問題を読み込んでいます").setAttribute("role", "status");
        if (retry) {
          const row = acts();
          button("btn btn-primary path-go", row, "もう一度試す", () => { item = -1; retry.click(); });
          button("path-link", row, "「理解」にもどる", () => go("why", true));
        }
        return;
      }
      const dots = [];
      const paintDot = i => {
        const b = dots[i], ok = list[i] && solved(list[i]);
        b.classList.toggle("is-done", !!ok);
        b.setAttribute("aria-label", !list[i] ? "発展問題（採点対象外）" : "第 " + (i + 1) + " 問" + " · " + (ok ? "正解" : "未回答"));
      };
      function jumpButtons(parent, count) {
        const jumps = el("div", "path-dots", parent);
        jumps.setAttribute("role", "group"); jumps.setAttribute("aria-label", "問題を選ぶ");
        for (let i = 0; i < count; i += 1) {
          const b = dots[i] = button("path-jump", jumps, list[i] ? String(i + 1) : "問題", () => flip(i));
          if (i === now) b.setAttribute("aria-current", "step");
          paintDot(i);
        }
        return jumps;
      }
      if (now < total) {
        const key = keyOf(list[now]);
        if (!pending && key && key !== store.get(useKey, null)) write(useKey, key);
        const top = el("div", "path-count", card);
        say("span", "path-index", top, list[now] ? "第 " + (now + 1) + " 問目／全 " + list.length + " 問" : "発展問題（採点対象外）");
        if(!pending&&key&&PL.share?.open){
          const seed=list[now]?.dataset.practiceSeed;
          context.practiceTarget="#"+id+"?step=use&q="+encodeURIComponent(key)+(seed?"&seed="+seed:"");
          replaceQuestion(context.practiceTarget);
          button("path-link path-share-item",top,"この問題を共有",()=>PL.share.open("question"));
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
          next.textContent = pending || now + 1 < total ? (ok ? "次の問題" : "この問題はあとで") : "結果を見る";
          paintDot(now);
        };
        updateQuestionAction();
        if (now) button("path-link", row, "前の問題", () => flip(now - 1));
        return;
      }
      const right = list.filter(solved).length, full = right === list.length;
      const complete = () => {
        done.add("use"); marks(); keep({ r: right, n: list.length });
        store.remove(useKey);
      };
      if (now < total) {
        head("テストの問題でもう一度"); card.insertBefore(card.lastChild, row);
        const p = para("問題の図が立ち上がって、いまの器具になります。選択肢を一つずつ確かめます。"); card.insertBefore(p, row);
        const b = button("btn btn-primary path-go", row, "問題を開く", () => { if (full) complete(); exam.click(); });
        b.setAttribute("aria-label", "立体で見る問題を開く");
        button("path-link", row, "あとにする", () => flip(now + 1));
        if (now) button("path-link", row, "前の問題", () => flip(now - 1));
        return;
      }
      const next = document.getElementById("nav-next");
      // 略過不是作答。讓學生看見還缺哪幾題，回去補做，或明確選擇以已答的成績結束。
      const left = list.findIndex(n => !solved(n)), finished = full || (submit && right > 0);
      if (finished) complete(); else write(useKey, keyOf(list[left]));
      host.hidden = true;
      const h = head(finished ? "この実験は終わりです" : "もう一度試せる問題があります"); card.insertBefore(h, row);
      if (list.length) card.insertBefore(para(full ? "すべて正解です。" : list.length + " 問中 " + right + " 問正解。まちがえた問題はもう一度できます。"), row);
      if (!full) card.insertBefore(jumpButtons(card, list.length), row);
      if (!finished) {
        button("btn btn-primary path-go", row, "まちがえた問題に戻る", () => flip(left));
        if (right) button("path-link", row, "今の得点で終了", () => { useCard(true); turn(); });
        if (!tried) button("path-link", row, "操作に戻る", () => go("try", true));
      }
      if (next && next.getAttribute("href")) {
        const a = el("a", finished ? "btn btn-primary path-go" : "path-link", row); a.href = next.getAttribute("href");
        a.textContent = (next.classList.contains("is-back") ? "" : "次：") + next.querySelector(".nav-title").textContent;
      }
      if (finished && !full) button("path-link", row, "まちがえた問題に戻る", () => flip(left));
      if (finished) {
        const duo = say("a", "path-link path-duo", row, "この実験のステージに挑戦");
        duo.href = "duo/#" + encodeURIComponent(id);
        window.PhysicsWorkspace?.offer?.(card,id);
      }
      button("path-link", row, "結論を書く・ワークシートを印刷", () => { more(true); const o = document.getElementById("learning-output"); if (o) o.scrollIntoView({ block: "start", behavior: glide }); });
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
        b.lastChild.textContent = done.has(s[0]) ? "（済み）" : "";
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
      a.textContent = done ? "✓ 実習済み" : missionState ? "実習の続き" : "立体実習";
      const note = missionState && !done ?
        "別記録 · " + missionState.phase + "/" + missionState.count : "進捗は別記録";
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
      const label = book.solved ? "探究を振り返る" : book.rows?.length ? "探究の続きから" : "ステップ探究";
      const shortcuts=el("div","path-shortcuts",card);
      button("path-link path-explore-entry", shortcuts, label, enterExplore);
      if(window.PhysicsLabVolumes?.has(id)&&window.PhysicsWorkspace){
        const parts=el("a","path-link path-parts",shortcuts);
        window.PhysicsWorkspace.bind(parts,id,{parts:true,label:"装置を知る"});
      }
      const mission = document.createElement("a");
      mission.className = "path-link path-mission"; mission.textContent = "探究ミッション ↗";
      mission.href = "missions.html#" + id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
      window.PhysicsWorkspace?.bind(mission,id);
      shortcuts.appendChild(mission);
      if(window.PhysicsWorkspace){
        const sketch=el("a","path-link path-inquiry",shortcuts);
        window.PhysicsWorkspace.bind(sketch,id,{board:true,label:"図で解く"});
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
      warning.textContent = "探究教材が未読込みです。自由に操作したあと、ページを再読込みしてください。";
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
      console.warn("自習のレイアウトを作れないので、元のレイアウトを使います", e);
      const v = document.getElementById("exp-view"); if (v) v.classList.remove("is-path");
      context.root.classList.remove("is-path");
    }
  });
})();
