/*
 * teaching-notes.js — 逐題的教學補充
 *
 * 為什麼集中在一個檔案：
 * 全站盤點發現 57 個實驗缺少「它自己的內容該有的教學鷹架」——
 * 有臨界條件卻沒有判定、是學生必做實驗卻沒有操作流程、
 * 多步計算卻沒把中間量攤開。這些內容需要逐題的專業判斷，
 * 自動生成只會產出空話。
 *
 * 但如果分散寫進 40 幾個實驗檔，就沒有人能一眼看完、也很難維持一致的用語。
 * 集中在這裡，等於把「這個站在教什麼」變成一份可以審閱的文件。
 *
 * 兩個原則（來自使用者這位物理教師的決定）：
 *
 *  1. 學生必做實驗的步驟寫「實體實驗室怎麼做」，不是「模擬裡怎麼拉滑桿」。
 *     模擬因此成為實驗課的預習工具：學生進實驗室前已經知道要量幾次、
 *     要作什麼圖、要從斜率求什麼。
 *
 *  2. 每一個都要寫誤差來源與注意事項。實驗課的重點本來就在這裡，
 *     學測的實驗題也幾乎都考這個——量到球心還是球頂、安培計內接還是外接。
 *
 * 方法類實驗（單位換算、實驗設計、誤差傳遞…）沒有自然的「成功／失敗」，
 * 因此改成自我檢核式：不判對錯，而是提示該檢查什麼。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;

  /* 讀數存取：回傳數值與顯示字串；讀數裡沒有這一項就找同名的滑桿，都沒有才給 null */
  function reader(ctx) {
    return function (label) {
      const r = (ctx.readouts || []).find(x => x.label === label);
      if (!r) { const s = sliderOf(ctx, label); return s ? { n: s.read(), s: String(s.read()) } : { n: null, s: "" }; }
      return { n: r.number, s: String(r.value == null ? "" : r.value) };
    };
  }
  function sliderOf(ctx, label) {
    return (ctx.sliders || []).find(x => x.label === label) || null;
  }
  const val = (ctx, label, dflt) => {
    const s = sliderOf(ctx, label);
    return s ? s.read() : dflt;
  };

  /* =====================================================================
     判定徽章
     每一條都是這個實驗在物理上真正的成敗分野，不是硬湊的狀態列。
     ===================================================================== */
  const VERDICT = {
    /* --- 摩擦：靜止 vs 滑動，是這一整組實驗的核心判準 --- */
    "friction": r => {
      const s = r("状態").s;
      if (s === "すべる") return ["滑っている間は動摩擦力が働きます。引く力を弱め、いつ木片が止まるか観察します。", "bad"];
      return ["木片は静止しています。静止摩擦力は引く力と同じ大きさで逆向きに働き、最大静止摩擦力を超えません。", "ok"];
    },
    /*
     * 滑動之後讀到的是動摩擦，它本來就比最大靜摩擦小：拿「實際摩擦力 ≤ 上限」當判準，
     * 物體已經在滑了還會說撐得住。所以先看實驗自己判定的狀態。
     */
    "wall-friction": (r, ctx) => {
      const f = r("実際の摩擦力 f").n, max = r("最大摩擦力").n;
      if (f == null || max == null) return null;
      return r("判断の結果").s === "すべり落ちる"
        ? ["支えきれず、すべり落ちる：重さ " + PL.fmt(val(ctx, "物体の質量 m", 0) * 9.8, 1) + " N が最大摩擦力 " + PL.fmt(max, 1) + " N を超え、いまの動摩擦力は " + PL.fmt(f, 1) + " N", "bad"]
        : ["支えきれる：必要な摩擦力 " + PL.fmt(f, 1) + " N ≤ 最大摩擦力 " + PL.fmt(max, 1) + " N", "ok"];
    },
    "table-hanger": r => {
      const a = r("全体の加速度 a").n;
      if (a == null) return null;
      return Math.abs(a) < 1e-6
        ? ["静止：最大摩擦力でおもりの重さを支えきれている", "ok"]
        : ["動き出した：加速度 " + PL.fmt(a, 2) + " m/s²。摩擦力ではもう支えきれない", "warn"];
    },
    "stacked-block-friction": r => {
      const need = r("必要な摩擦力").n, max = r("最大摩擦力").n;
      if (need == null || max == null) return null;
      return need <= max + 1e-9
        ? ["上下がいっしょに動く：必要な力 " + PL.fmt(need, 1) + " N ≤ 上限 " + PL.fmt(max, 1) + " N", "ok"]
        : ["上の物体がすべる：必要な力 " + PL.fmt(need, 1) + " N が上限をこえている " + PL.fmt(max, 1) + " N", "bad"];
    },
    "incline-friction-coefficient": r => {
      const th = r("いまの傾きの角 θ").n, tc = r("臨界角 θ_c").n;
      if (th == null || tc == null) return null;
      if (Math.abs(th - tc) < 1e-8) return ["斜面が限界の角度に達しました。滑り始める角度を記録し、質量を変えて測り直します。", "warn"];
      if (th < tc && PL.fmt(th, 1) === PL.fmt(tc, 1)) return ["角度の表示は 0.1° 刻みです。木片はまだ滑っていません。板の端をもう少し上げます。", "info"];
      return th < tc
        ? ["まだすべらない：いまは " + PL.fmt(th, 1) + "° で摩擦角より小さい" + PL.fmt(tc, 1) + "°", "ok"]
        : ["すべっている：摩擦角をこえている " + PL.fmt(tc, 1) + "°", "bad"];
    },
    "incline-applied-force": r => {
      const f = r("実際の摩擦力").n, max = r("最大摩擦力").n, s = r("力の判断").s;
      if (f == null || max == null) return null;
      return s === "すべり落ちる" || s === "上へすべる"
        ? [s + "。動摩擦力は滑る向きと反対で、大きさは " + PL.fmt(f, 1) + " N", "warn"]
        : ["木片は静止し、必要な静止摩擦力は " + PL.fmt(f, 1) + " N、最大静止摩擦力は " + PL.fmt(max, 1) + " N", "ok"];
    },
    /* 讀數列出平衡所需的張力，主圖在振盪時另顯示瞬時張力。 */
    "two-rope-equilibrium": r => {
      const sum = r("鉛直成分の合計").n, top = Math.max(r("左の糸の張力 Tₗ").n, r("右の糸の張力 Tᵣ").n);
      if (!(sum > 0) || !isFinite(top)) return null;
      return top > sum
        ? ["つり合うために、強く引く方の糸に必要な張力は " + PL.fmt(top, 1) + " N、重さの " + PL.fmt(top / sum, 1) + " 倍", "warn"]
        : ["つり合うとき、2 本の糸の張力の鉛直成分の合計は " + PL.fmt(sum, 1) + " N で、ちょうど重さと同じ", "ok"];
    },
    /* --- 彈性限度：課本一定會提醒，但模擬常常忽略 --- */
    "hookes-law": r => {
      const x = r("のび x").n;
      if (x == null) return null;
      return x === 0
        ? ["おもりを外し、ばねの自然長を記録します。次に F–x グラフの傾きからばね定数 k を求めます。", "info"]
        : ["理想的なばねがつり合うときの伸びは " + PL.fmt(x, 1) + " cm。実物が自然長に戻るかどうかは、荷重を外して弾性限界を確かめます。", "info"];
    },
    /* --- 能量：摩擦有沒有把力學能吃掉 --- */
    "energy-track": (r, ctx) => {
      const q = r("熱").n, tot = r("エネルギーの合計").n;
      if (q == null || tot == null || tot <= 0) return null;
      const mu = val(ctx, "摩擦係数 μ", 0);
      if (q <= 1e-9) return mu > 0
        ? ["摩擦係数は 0 より大きく、まだ熱は発生していません。まずスケートボードに乗った人が動くか観察します。", "info"]
        : ["力学的エネルギーは保存されます。運動エネルギーと位置エネルギーの和を比べます。", "ok"];
      return ["これまでに生じた熱は " + PL.fmt(q, 2) + " J。" +
        (mu > 0 ? "運動エネルギー、位置エネルギー、熱の合計は一定です。" : "摩擦を 0 にしても、それまでに生じた熱は残ります。"), "warn"];
    },
    "vertical-circle": (r, ctx) => {
      const v = r("最高点での速さ").n, vm = r("最高点を通る最小の速さ").n, v0 = val(ctx, "最下点での速さ v₀", 0);
      if (vm == null) return null;
      // v₀² ≤ 2gr：升不到圓心的高度，繩子一直是緊的，只會來回擺，不會脫離圓周
      if (v0 * v0 <= 2 * vm * vm) return ["バケツは円の中心と同じ高さか、それより下で折り返します。糸の向きを観察します。", "info"];
      if (v != null && Math.abs(v - vm) < 1e-8) return ["ちょうどぎりぎり：てっぺんで糸の張力がちょうど 0", "warn"];
      return v > vm
        ? ["てっぺんを通過：てっぺんでの速さ " + PL.fmt(v, 2) + " > ぎりぎりの値 " + PL.fmt(vm, 2) + " m/s", "ok"]
        : ["てっぺんを通れない：速さが √(gr) に足りず、糸がたるんで物体が円からはずれる", "bad"];
    },
    "simple-machine-efficiency": r => {
      const eff = r("役に立つ仕事").n, loss = r("摩擦で出た熱").n;
      if (eff == null || loss == null) return null;
      const ratio = eff / Math.max(1e-9, eff + loss);
      return ratio > 0.7
        ? ["効率 " + PL.fmt(ratio * 100, 0) + "%：仕事のほとんどが役に立つ出力に使われている", "ok"]
        : ["効率はたったの " + PL.fmt(ratio * 100, 0) + "%：仕事 100 J のうち " + PL.fmt(100 - ratio * 100, 0) + " J が摩擦の熱になる", "warn"];
    },
    /* --- 光學：折射 vs 全反射 --- */
    "snell": r => {
      const t2 = r("屈折角 θ₂").n, tc = r("臨界角 θ_c").n;
      if (t2 == null) return ["全反射：光はまったく外に出られない", "bad"];
      if (tc != null && !isFinite(t2)) return ["全反射：入射角が臨界角をこえている " + PL.fmt(tc, 1) + "°", "bad"];
      return ["屈折光がある：屈折角 " + PL.fmt(t2, 1) + "°", "ok"];
    },
    "critical-angle": r => {
      const th = r("入射角 θ").n, tc = r("臨界角").n;
      if (th == null || tc == null) return null;
      if (Math.abs(th - tc) < 1e-8) return ["ちょうど臨界角：屈折光が境界面にそって進む", "warn"];
      return th < tc
        ? ["入射角は臨界角より小さく、屈折光が見えます。屈折光と境界面のなす角を観察します。", "ok"]
        : ["全反射：入射角が臨界角をこえている " + PL.fmt(tc, 1) + "°。光はまったく外に出られない", "bad"];
    },
    "lens-displacement": (r, ctx) => {
      const img = r("スクリーンの像").s;
      if (ctx?.root?.dataset?.step === "try" && r("記録した位置").n < 2) {
        return ["スクリーンの像" + " · " + img, img === "はっきり" ? "ok" : "warn"];
      }
      if (img === "D ≤ 4f") return r("物体からスクリーンまでの距離 D").n === 4 * r("実際の焦点距離 f").n
        ? ["D = 4f では鮮明な像が得られる位置は一つだけです。物体とスクリーンの間隔を広げ、二つの位置を探します。", "warn"]
        : ["D < 4f ではレンズをどこに置いてもスクリーンにピントが合いません。まず物体とスクリーンの間隔を広げます。", "warn"];
      if (img === "はっきり") return ["はっきり映った：共役法の 2 つの位置のうちの 1 つ", "ok"];
      return ["まだ像ができていない：スクリーンにはっきりした像が出るまでレンズを動かす", "warn"];
    },
    "prism-spectrometer": r => {
      const dm = r("最小偏角 Dₘ").n;
      if (dm == null) return null;
      return ["光路が対称のときの最小偏角 Dₘ = " + PL.fmt(dm, 2) + "°。頂角 A を固定し、Dₘ を変えて屈折率を調べます。", "info"];
    },
    /* --- 電：過載與量測 --- */
    "household-circuit": r => {
      const load = r("負荷率").n;
      if (load == null) return null;
      if (load > 100) return ["必要な電流が定格の 100% を超えています。モデルのブレーカーが作動すると、実際の電流は 0 になります。", "bad"];
      if (load > 80) return ["定格に対する電流の割合は " + PL.fmt(load, 0) + "% です。消費電力があとどれだけ増えると定格電流を超えるか見積もります。", "warn"];
      return ["定格電流の範囲内です。負荷率は " + PL.fmt(load, 0) + "%", "ok"];
    },
    "wire-resistivity": r => {
      const err = r("理論値とのずれ").n;
      // 還沒記錄任何資料時 err 是 null——這時要給下一步的指示，不是一個破折號
      if (err == null) return ["まず長さの違うデータをいくつか記録すると、傾きから抵抗率を求められる", "info"];
      return Math.abs(err) < 5
        ? ["よく測れている：理論値との差 " + PL.fmt(Math.abs(err), 1) + "%", "ok"]
        : ["誤差が大きめ（" + PL.fmt(Math.abs(err), 1) + "%）：長さの違うデータをもっと記録して、傾きから ρ を求める", "warn"];
    },
    "iv-measurement": r => {
      const n = r("記録したデータ").n;
      if (n == null) return null;
      if (r("グラフの傾き R").n == null) return ["測定する抵抗を固定し、異なる電流で少なくとも 2 点記録すると傾きが求められます。", "warn"];
      if (n < 6) return ["記録 " + n + " 組：もう少し増やすと傾きの信頼性が上がる", "warn"];
      return ["記録 " + n + " 組：V–I グラフが描ける。傾きが抵抗", "ok"];
    },
    "seismic-triangulation": r => {
      const n = r("測定の記録").n;
      if (n == null) return null;
      return n >= 3
        ? ["観測点が 3 つ以上：円の交わる所から震央の位置が決まる", "ok"]
        : ["観測点が " + n + " つだけ：円の交点が 1 つに決まらない。少なくとも 3 つの観測点が必要", "warn"];
    },
    "damped-oscillation": r => {
      const q = r("減衰比 β ÷ ω₀").n;
      if (q == null) return null;
      if (Math.abs(q - 1) < 1e-8) return ["臨界減衰：いちばん早くつり合いの位置にもどり、行きすぎない", "warn"];
      return q < 1
        ? ["減衰振動：まだ往復し、振幅はだんだん小さくなる", "ok"]
        : ["過減衰：もう振動せず、ゆっくりつり合いの位置にもどる", "bad"];
    },
    "photoelectric": (r, ctx) => {
      if (val(ctx, "光の強さ", 0) === 0) return ["光源がオフのため光電子は出ません。光の強さを上げ、振動数と限界振動数を比べます。", "info"];
      const k = r("最大の運動エネルギー Kmax").n, f0 = r("限界振動数 f₀").n;
      if (k == null || k <= 1e-9) {
        return ["光電子は出ない：光の振動数が限界振動数より低い" +
          (f0 != null ? "（" + PL.fmt(f0, 2) + "×10¹⁴ Hz）" : "") + "。いくら明るくしてもだめ", "bad"];
      }
      return ["光電子が出ている：最大の運動エネルギー " + PL.fmt(k, 2) + " eV。光を強くしても電子の数が増えるだけで、運動エネルギーは増えない", "ok"];
    },
    "e-deflection": r => r("板の間でのずれ（上向きが正）").n == null
      ? ["極板に当たる：ずれが板の間隔の半分を超えた。電圧を下げるか、電子を速くする", "bad"]
      : ["偏向板を通りぬけた：板を出ると力を受けず、まっすぐ蛍光板に当たる", "ok"],
    /* --- 方法類：不判對錯，提示該檢查什麼 --- */
    "energy-forms": r => {
      const eff = r("変換効率").n;
      if (eff == null) return null;
      return ["セルフチェック：変換効率 " + PL.fmt(eff, 0) + "%。残りは消えたのではなく、" +
        "熱になって逃げている。エネルギーは保存されるが、使えるエネルギーは減る", "info"];
    }
  };

  /* 情境預設：這兩個實驗的關鍵操作點需要特別指出 */
  const PRESETS = {
    "work-energy": ctx => [
      { label: "抵抗を 0 にする", hint: "合力のした仕事がすべて運動エネルギーになる。仕事とエネルギーの関係がいちばんすっきり見える場合",
        apply: () => { const s = sliderOf(ctx, "抵抗 f"); if (s) s.write(0); } },
      { label: "抵抗が加える力と等しい", hint: "合力のした仕事が 0 になり、速さが変わらなくなる",
        apply: () => {
          const f = sliderOf(ctx, "加える力 F"), fr = sliderOf(ctx, "抵抗 f");
          // 阻力最多調到 10 N：施力比它大的話先把施力降下來，兩個才真的一樣大
          if (f && fr) { f.write(Math.min(fr.max, f.read())); fr.write(f.read()); }
        } }
    ],
    // 斜板由上端把手抬起，沒有角度滑桿。兩個預設都沿用實驗本身的抬升與記錄流程。
    "incline-friction-coefficient": ctx => {
      const m = sliderOf(ctx, "木片の質量 m");
      const lift = Array.from(ctx.root.querySelectorAll("button")).find(b => b.dataset?.trigger === "1");
      if (!m || !lift) return [];
      return [m.min, m.max].map(mass => ({
        label: PL.fmt(mass, 1) + " kg",
        hint: "接触面は同じまま、質量を替えてゆっくり持ち上げます。滑り始める角度を 2 回記録して比べます。",
        apply() { m.write(mass); lift.click(); }
      }));
    }
  };

  /* =====================================================================
     自己寫的第一個問題（先猜）
     大部分實驗的「先猜」是量出來的：拉一根滑桿，問某個讀數變大還是變小。
     下面這 13 個量不到這種關係（要按發射、要記錄好幾筆、要換磁極，或是先降後升），
     自學版本來一打開只有一句「先調整一個初始條件」，學生不知道要看什麼，所以各寫一題：
       q 問題　a 三個答案　ok 對的是第幾個（從 0 數）　why 為什麼
       run 動手怎麼做　see 盯著哪個讀數　show 留在畫面上的控制項（其餘收進「其他設定」）
       got 做到什麼程度才公布答案；r(讀數) 讀現在的值，m 記做過哪幾種　play 做法要按播放
     沒有 run 的（拍、偏振）就照原本的做法，把滑桿從頭拉到尾。
     答案都用實驗台驗過，見 tools/tests/ask-test.js。
     ===================================================================== */
  // 只保留當次操作量到的證據。條件不同的兩輪（例如換了砲彈）不可湊成一組。
  function trials(m, ...conditions) {
    const key = conditions.join();
    if (key !== m.condition) { m.condition = key; m.samples = new Map(); }
    return m.samples;
  }
  const speed = v => PL.fmt(v, 2) + " m/s";
  const ASK = {
    "measurement-error": {
      q: "ものさしのゼロ点が 2 mm ずれています。何回も測って平均すると、平均値は本当の長さに近づくでしょうか？",
      a: ["近づく。回数が多いほど正確", "近づかない。約 2 mm ずれたまま", "かえってずれが大きくなる"], ok: 1,
      run: "「ゼロ点未校正 +2mm」を選び、「すすめる回数まで一度に測る」で 8 回測ります。平均値を見てから「本当の値を見る」を押して差を求めましょう。", see: "平均値と本当の値の差",
      show: ["測定の場面", "1 回測る"],
      got(r, m, s) {
        const n = s.readings.length, bias = r("ゼロ点のずれ b（系統誤差）").n;
        const ok = bias === 2 && r("ものさしの目盛りの細かさ r").n === 1;
        const diff = r("平均値と本当の値の差").n, ready = ok && n >= 8 && s.revealed && diff != null;
        if (!ok && (n || bias)) m.note = "まず「ゼロ点未校正 +2mm」を選び、この定規で測り直そう。";
        else if (ok && !ready) m.note = n < 8 ? "あと " + (8 - n) + " 回で 8 回になります。" : "「本当の値を見る」を押して差を確かめましょう。";
        if (n) m.rows = [[n + " 回の平均", PL.fmt(r("平均値 x̄").n, 2) + " mm"],
          ["平均値と本当の値の差", ready ? (diff > 0 ? "+" : "") + PL.fmt(diff, 2) + " mm" : "—"]];
        return ready;
      },
      why: "この定規はゼロ点が +2 mm ずれています。何度も測ると偶然誤差が平均値に及ぼす影響は小さくなりますが、ゼロ点のずれは残ります。先にゼロ点を合わせるか、読み取った値からずれを差し引きます。"
    },
    "inertia": {
      q: "床にまったく摩擦がありません。一度押して手をはなすと、木箱はどうなるでしょうか？",
      a: ["だんだん遅くなって止まる", "同じ速さで進みつづける", "どんどん速くなる"], ok: 1,
      run: "「摩擦係数 μ」を 0 にして「押す」を選びます。床の状態は変えず、手を離した直後と 8 m 滑った後の速さを比べましょう。", see: "速さ v",
      show: ["押し出す初速度", "摩擦係数 μ"], first: 1,
      got(r, m, s) {
        if (!(s.launch > 0)) return false;
        const free = r("摩擦係数 μ").n === 0 && s.v === s.launch;
        if (!free) m.note = "途中で摩擦が働きました。μ を 0 にしてもう一度押そう。";
        if (free && s.x >= 8) {
          m.rows = [["手を離した直後", speed(s.launch)], [PL.fmt(s.x, 1) + " m", speed(s.v)]];
          return true;
        }
        m.live = [PL.fmt(s.x, 1) + " m", speed(s.v)];
        return false;
      },
      why: "速度を変える力がなければ、速度は変わりません。これが慣性です。ふだんの物が止まるのは、摩擦力がはたらいているからです。"
    },
    "collision2d": {
      q: "白い球が、静止している同じ質量の球と斜めに弾性衝突します。衝突後、2 球の速度の向きがなす角は何度ですか？",
      a: ["90° より小さい", "ちょうど 90°", "90° より大きい"], ok: 1,
      run: "「発射」を押し、「衝突パラメータ b」の大きさを変えてもう一度斜めに衝突させます。次は b を変えずに「質量比 m₂/m₁」を 2 にして発射し、比べましょう。", see: "なす角",
      show: ["衝突パラメータ b", "質量比"],
      got(r, m, s) {
        const b = Math.abs(r("衝突パラメータ b").n), ratio = r("質量比 m₂/m₁").n, angle = r("なす角").n;
        const hits = trials(m), valid = b > 0 && b < 1;
        if (s.done && valid && angle > 0 && (ratio === 1 || ratio === 2)) {
          const pair = hits.get(b) || {};
          pair[ratio] = PL.fmt(angle, 1) + "°";
          hits.set(b, pair);
        }
        const equal = [...hits.keys()].filter(x => hits.get(x)[1]);
        const match = equal.find(x => hits.get(x)[2]);
        const last = match || (hits.get(b)?.[1] ? b : equal.at(-1));
        const first = equal.find(x => x !== last);
        const sample = (x, k) => [(k === 1 ? "同じ質量" : "質量比 2") + (x ? " · |b|=" + x : ""), hits.get(x)?.[k] || "—"];
        if (equal.length) m.rows = [sample(first || last, 1), sample(first && last, 1), sample(first && last, 2)];
        if (first && match) return true;
        if (!valid) m.note = "正面衝突やかすめるだけの衝突では、斜めに飛び出す二つの速度を観察できません。|b| を 0 より大きく、1 より小さくしよう。";
        else if (equal.length < 2 && ratio !== 1) m.note = "まず質量比を 1 に戻し、ずれの大きさを 2 通り試そう。";
        else if (equal.length === 1) m.note = "質量は同じまま、|b| を変えてもう一度発射しよう。";
        else if (last) m.note = "|b| = " + last + "、質量比 2 で発射して、ずれが同じときの結果と比べましょう。";
        return false;
      },
      why: "質量が同じで一方が静止しているとき、斜めの弾性衝突では運動量と運動エネルギーの保存から、二つの球は直角に飛び出します。重い球に替えると角度が変わります。"
    },
    "recoil": {
      q: "砲弾はそのままで、もっと重い大砲にかえます。発射したとき、砲身がうしろに下がる速さはどうなるでしょうか？",
      a: ["速くなる", "遅くなる", "同じ速さ"], ok: 1,
      run: "「発射」を押し、反動で後退する速さを記録します。「砲身の質量 M」だけを変えてもう一度発射し、速さを比べましょう。", see: "砲身の反動 V",
      show: ["砲身の質量 M"],
      got(r, m, s) {
        const M = r("砲身の質量 M").n, v = r("爆発で出す（砲弾の速さ）").n;
        const shots = trials(m, r("砲弾の質量 m").n, v);
        if (s.fired && s.v2 === v && s.v1 < 0) shots.set(M, speed(-s.v1));
        if (shots.size) {
          m.rows = [...shots].sort(([a], [b]) => a - b).map(([mass, u]) => [mass + " kg", u]);
          if (shots.size === 1) m.rows.push(["別の砲身", "—"]);
        }
        return shots.size >= 2;
      },
      why: "発射前の運動量の合計は 0 で、発射後も 0 です。だから砲身と砲弾の運動量は、大きさが同じで向きが逆になります。砲身が重いほど、速さは小さくなります。"
    },
    "ballistic-pendulum": {
      q: "弾丸が木片に入って止まり、いっしょに振れて上がります。弾丸がもっていた運動エネルギーのうち、どれくらいが高さのエネルギーになるでしょうか？",
      a: ["ほとんど全部", "だいたい半分", "1 割もない"], ok: 2,
      run: "初期値の 0.010 kg の弾丸で「発射」を押し、振り子が止まったときの高さを読み取ります。「弾丸の質量 m」を増やしてもう一度発射し、元の運動エネルギーの何％が位置エネルギーになったか比べましょう。", see: "上がる高さ h",
      show: ["弾丸の質量 m"],
      got(r, m, s) {
        const mass = r("弾丸の質量 m").n, M = r("木片の質量 M").n, v = r("弾丸の初速度 v").n;
        const base = mass === .01 && M === 2 && v === 300;
        const end = s.phase === "swing" && Math.abs(s.thD - s.limit) < 1e-7;
        const h = r("上がる高さ h").n;
        if (end && h > 0) {
          const fraction = (mass + M) * 9.8 * h / (.5 * mass * v * v);
          const row = [PL.fmt(mass * 1000, 0) + " g · " + PL.fmt(h, 3) + " m", PL.fmt(100 * fraction, 2) + "%"];
          if (base) m.base = row;
          else if (mass > .01) m.more = row;
        }
        if (m.base || m.more) m.rows = [m.base || ["10 g", "—"], m.more || ["重い弾丸", "—"]];
        if (!m.base && !base) m.note = "初期条件での測定が必要です。弾丸 0.010 kg、木片 2 kg、初速 300 m/s で発射しよう。";
        else if (!end && s.phase !== "ready") m.live = ["上がる高さ h", PL.fmt(h, 3) + " m"];
        else if (m.base && !m.more) m.note = "0.010 kg より重い弾丸でもう一度発射しよう。";
        return m.base && m.more;
      },
      why: "弾丸がめり込むと、運動エネルギーの大部分は変形や熱に使われます。初期条件では 450 J のうち、位置エネルギーに変わるのは約 2.2 J です。"
    },
    "work-energy": {
      q: "台車を静止の状態から、同じ距離だけ引きます。合力を 4 倍にすると、最後の速さは何倍になるでしょうか？",
      a: ["2 倍", "4 倍", "16 倍"], ok: 0,
      run: "「抵抗を 0 にする」を押し、「加える力 F」を 5 N に合わせ、「加える力」を押して 16 m 走らせます。次は 20 N で同じ台車を最後まで走らせましょう。", see: "速さ v",
      show: ["加える力", "操作のポイント"], first: 1,
      got(r, m, s) {
        const f = r("加える力 F").n, drag = r("抵抗 f").n, runs = trials(m, r("質量 m").n);
        const reached = s.x >= 16;
        if (!drag && reached && (f === 5 || f === 20) && Math.abs(s.Wnet - 16 * f) < 1e-6) runs.set(f, speed(s.v));
        if (runs.size) m.rows = [5, 20].map(force => [force + " N · 16 m", runs.get(force) || "—"]);
        if (drag) m.note = "まだ抵抗があります。「抵抗を 0 にする」を押そう。";
        else if (reached && !runs.has(f)) m.note = "力を設定したら「加える力」を押し、スタート位置から走らせましょう。";
        else if (!reached && s.x) m.live = [PL.fmt(s.x, 1) + " / 16 m", speed(s.v)];
        return runs.size === 2;
      },
      why: "合力のした仕事が 4 倍なら、運動エネルギーも 4 倍です。運動エネルギーは速さの 2 乗に比例するので、速さは 2 倍にしかなりません。"
    },
    "heat-engine-principle": {
      q: "栓が飛び出す瞬間、試験管の中の気体の内部エネルギーはどうなるでしょうか？",
      a: ["大きくなる", "小さくなる", "変わらない"], ok: 1,
      play: 1, run: "「再生」を押して加熱します。圧力がいっぱいになりそうなとき、栓が飛び出す瞬間に内部エネルギーが上がるか下がるかに注目してください。", see: "管の中の気体の内部エネルギー（相対値）",
      show: ["アルコールランプの加熱の強さ"],
      got(r, m, s) {
        if (!s.release) { m.live = ["管の中の気体の内部エネルギー（相対値）", r("管の中の気体の内部エネルギー（相対値）").s]; return false; }
        m.rows = [["栓が飛ぶ直前の内部エネルギー", PL.fmt(s.release.before, 1)], ["栓が飛んだ直後の内部エネルギー", PL.fmt(s.release.after, 1)]];
        return true;
      },
      why: "気体は栓を押し出すとき、外に仕事をします。使うのは自分の内部エネルギーなので、温度も下がります。管の口の白い霧は、水蒸気が冷えてできた小さな水滴です。"
    },
    "beats": {
      q: "f₂ を 9 Hz に固定し、f₁ を 4 Hz から 12 Hz までゆっくり上げます。オシロスコープ上で 1 秒間に強弱を繰り返す回数はどう変わりますか。",
      a: ["ずっと増える", "いったん減って、また増える", "ずっと減る"], ok: 1,
      why: "うなりの振動数は振動数の差の絶対値です。9 Hz に近づくと包絡線の変化は遅くなり、同じ振動数で 0 になります。さらに上げると再び増えます。"
    },
    "lens-displacement": {
      q: "物体とスクリーンの間隔は 240 cm、凸レンズの焦点距離は 40 cm です。レンズを左から右にゆっくり動かすと、鮮明な像は何回現れますか。",
      a: ["1 回", "2 回", "ずっとはっきり見える"], ok: 1,
      run: "「レンズの位置 x/D」を端から端までゆっくり動かします。鮮明度がピークに近づいたら左右に微調整し、像がはっきりしたら「はっきりした像の位置を記録」を押そう。", see: "スクリーンの像",
      show: ["レンズの位置 x/D", "はっきりした像の位置を記録"],
      got(r, m, s) {
        const D = r("物体からスクリーンまでの距離 D").n, f = r("実際の焦点距離 f").n;
        if (D !== 240 || f !== 40) { m.note = "物体からスクリーンまでの距離を 240 cm、焦点距離を 40 cm に戻して探そう。"; return false; }
        const sharp = s.clarityNow === 1, x = r("いまのレンズの位置 x").n;
        const recorded = s.recorded.some(pos => (pos - D / 2) * (x - D / 2) > 0);
        if (s.recorded.length) m.rows = s.recorded.map(pos => ["記録した位置", PL.fmt(pos, 1) + " cm"]);
        if (s.recorded.length === 2) return true;
        if (sharp) m.note = recorded ? "この位置は記録済みです。レールの残りの部分も調べましょう。" : "像がはっきりしました。記録できます。";
        else if (s.clarityNow > .6) m.note = "もう少しでピントが合います。1 目盛りずつ動かして、より鮮明になるか確かめましょう。";
        return false;
      },
      why: "二つの位置では物体距離と像距離が入れ替わります。レンズがろうそくに近いと拡大像、スクリーンに近いと縮小像ができます。"
    },
    "polarization": {
      q: "2 枚の偏光板は、はじめ同じ向きです。片方を 0° から 180° までゆっくり回します。通りぬける光はどう変わるでしょうか？",
      a: ["ずっと暗くなる", "暗くなって真っ暗、また明るく", "明るさは変わらない"], ok: 1,
      why: "2 枚目は、自分と同じ向きの振動だけを通します。90° ではまったく通らず、さらに回すとまた明るくなります。"
    },
    "lenz": {
      q: "磁石の N 極をコイルに近づけます。コイルは磁石を押し返すでしょうか、それとも引きこむでしょうか？",
      a: ["押し返す", "引きこむ", "どちらでもない"], ok: 0,
      play: 1, run: "「再生」で N 極の接近を観察します。「磁石の動き」を遠ざかる向きに変えて再生します。「コイルに向けた磁極」を S に替え、同じ二つの動きを試そう。", see: "磁石とコイル",
      show: ["コイルに向けた磁極", "磁石の動き"],
      got(r, m, s) {
        const cases = ["N1", "N0", "S1", "S0"];
        m.rows = cases.map(key => {
          const side = s.seen[key], label = key[0] + (key[1] === "1" ? " 極が近づく" : " 極が遠ざかる");
          return [label, side ? side + (side === key[0] ? " 極・反発" : " 極・引力") : "—"];
        });
        return cases.every(key => s.seen[key]);
      },
      why: "コイルはいつも変化をさまたげます。近づくと押し返し、遠ざかると引きもどします。S 極でも同じです。だから磁石を動かすには力がいり、その力のした仕事が電気エネルギーになります。"
    },
    "em-spectrum": {
      q: "原子の中の電子をたたき出す電磁波（電離放射線）はどれでしょうか？",
      a: ["波長がとても長い電波", "目に見える光", "波長がとても短い X 線"], ok: 2,
      run: "「FM ラジオ 100 MHz」「緑の光 550 nm」「X 線 0.05 nm」を選び、光子 1 個のエネルギーを比べます。モデルのしきい値 10 eV に達する波を探そう。", see: "電離放射線？",
      show: ["波長 log₁₀(λ / m)", "身のまわりの例"], first: 1,
      got(r, m, s) {
        const cases = [["fm", "FM"], ["green", "緑"], ["x", "X 線"]];
        m.rows = cases.map(([id, title]) => [title + " (eV)", s.samples[id] ? PL.fmt(s.samples[id], 2) : "—"]);
        if (cases.every(([id]) => s.samples[id])) return true;
        if (s.chosen) m.live = ["電離放射線？", r("電離放射線？").s];
        return false;
      },
      why: "波長が短く振動数が高いほど、光子 1 個のエネルギーは大きくなります。X 線の光子は、電子を原子からたたき出せます。電波はどれだけ強くしても、光子 1 個のエネルギーが小さすぎます。"
    },
    "geiger-statistics": {
      q: "1 回に数える時間を 10 秒から 60 秒にのばします。カウント数のばらつき（平均の何 % か）はどうなるでしょうか？",
      a: ["大きくなる", "小さくなる", "変わらない"], ok: 1,
      run: "10 秒の測定時間で「続けて 8 回数える」を押します。「1 回の測定時間」を 60 秒にしてもう一度押し、二つの相対標準偏差を比べましょう。", see: "相対標準偏差 s/N̄",
      show: ["1 回の測定時間", "1 回数える"], first: 1,
      got(r, m, s) {
        const win = r("1 回の測定時間").n, sets = s.comparison, n = s.trials.length;
        if (win !== 10 && win !== 60) m.note = "計数率を同じにして、測定時間が 10 秒と 60 秒の場合を比べましょう。";
        else if (n && n < 8) m.note = "この組はあと " + (8 - n) + " 回です。";
        else if (n && sets[win] == null) m.note = "まだ計数が 0 です。計数を続けて相対標準偏差を比べましょう。";
        m.rows = [10, 60].map(t => [t + " s", sets[t] == null ? "—" : PL.fmt(sets[t], 1) + "%"]);
        return sets[10] != null && sets[60] != null;
      },
      why: "計数にはランダムな変動があります。1 回の平均計数が N のとき、理論上の相対標準偏差は約 1/√N です。計数率が同じなら測定時間が長いほど小さくなります。8 回で傾向が見えない場合は、何組か測ってみましょう。"
    }
  };
  // 小螢幕的儀器可能已捲出畫面。把這一輪真正量到的數值留在操作區下方，
  // 與滑桿題共用讀數卡。連續變化的即時值不進入報讀器的通知區。
  function showTrial(root, m) {
    if (root.id !== "sim-root" || root.dataset.step !== "try" || !root.classList.contains("is-path")) return;
    const out = root.querySelector(".path-card > .path-out");
    if (!out) return;
    if (m.out !== out) {
      m.out = out;
      const panel = document.createElement("div");
      panel.className = "path-manual";
      panel.style.order = "5";
      out.before(panel);
      m.liveBox = document.createElement("div");
      m.summary = document.createElement("div");
      m.summary.setAttribute("role", "status");
      panel.append(m.liveBox, m.summary);
      m.last = m.lastLive = null;
    }
    function item(host, style, label, value) {
      const box = document.createElement("div"), name = document.createElement("span"), text = document.createElement("b");
      box.className = style;
      name.textContent = label;
      text.textContent = value;
      box.append(name, text);
      host.append(box);
    }
    const live = JSON.stringify(m.live);
    if (m.lastLive !== live) {
      m.lastLive = live;
      m.liveBox.replaceChildren();
      if (m.live) item(m.liveBox, "path-now", ...m.live);
    }
    const key = JSON.stringify([m.rows, m.note]);
    if (key === m.last) return;
    m.last = key;
    m.summary.replaceChildren();
    if (m.rows?.length) {
      const sheet = document.createElement("div");
      sheet.className = m.rows.length === 3 ? "path-pair three" : "path-pair";
      for (const row of m.rows) item(sheet, "path-sample", ...row);
      m.summary.append(sheet);
    }
    if (m.note) {
      const hint = document.createElement("p");
      hint.className = "path-flat";
      hint.textContent = m.note;
      m.summary.append(hint);
    }
  }
  /* 給自學版的「先猜」、預測面板和關卡版用。每次呼叫都是新的一份（m 從空白開始） */
  PL.ask = ctx => {
    const a = ASK[ctx.id], r = reader(ctx), knobs = () => (ctx.sliders || []).map(s => s.read()).join();
    let m = {}, was = a && knobs(), listening = false;
    /* 滑桿剛動過的那一刻，讀數可能還是上一組的（畫面晚一格才更新）：等滑桿停住再看 */
    const got = () => {
      if (!a.got || PL.probing) return false;
      const now = knobs(), still = now === was;
      was = now;
      if (!still && ctx.id !== "lens-displacement") return false;
      const scene = ctx.canvases?.find(c => c.isStage)?.state;
      if (!scene) return false;
      if (!listening && ctx.controls) {
        listening = true;
        ctx.controls.push(() => {
          m.liveBox?.parentNode?.remove();
          m = {};
        });
      }
      m.rows = m.note = m.live = null;
      const ready = !!a.got(r, m, scene);
      showTrial(ctx.root, m);
      return ready;
    };
    return a ? Object.assign({}, a, { got, trial: () => ({
      rows: m.rows?.map(row => row.slice()), note: m.note, live: m.live?.slice()
    }) }) : null;
  };
  PL.ask.ids = Object.keys(ASK);
  // 逐步自學和闖關先讓學生親手操作。自由探索、教師操作與獨立建置保留預測及定位工具。
  PL.ask.guided = root => root.dataset?.duoGuide === "1" ||
    (root.id === "sim-root" && !!document.getElementById("exp-view")?.classList.contains("is-path")
      && !/[?&]explore=1(?:&|$)/.test(location.hash));

  /* =====================================================================
     掛載
     ===================================================================== */
  /*
   * 演示模式只加一行「示範重點」。
   * 上台要的是：畫面乾淨、讀數大、知道下一句要問什麼——不是一整包備課資料。
   */
  function attachDemoTip(ctx) {
    if (!document.body.classList.contains("demo-mode")) return;
    const C = window.PhysicsLabCurriculum;
    if (!C || !C.modules) return;
    let exp = null;
    for (const m of C.modules) {
      exp = m.experiments.find(x => x.id === ctx.id);
      if (exp) break;
    }
    if (!exp) return;
    const tipText = (exp.points && exp.points[0]) || exp.concept || "";
    if (!tipText) return;
    const host = ctx.root.querySelector(".sim-readout-panel") || ctx.root;
    const tip = PL.el("p", "sim-demo-tip");
    tip.textContent = "演示のポイント：" + tipText;
    if (host.parentNode) host.parentNode.insertBefore(tip, host);
    else ctx.root.appendChild(tip);
  }

  function attach(ctx, api) {
    const id = ctx.id;
    const r = reader(ctx);
    let vd = null, poll = 0;

    try { attachDemoTip(ctx); } catch (e) {}

    const cz = PL.teachingCards?.CAUSALITY[id];
    if (cz && !(ctx.root.querySelector && ctx.root.querySelector(".sim-causality"))) {
      const host = ctx.root.querySelector(".sim-readout-panel") || ctx.root;
      PL.ui.causality(host, cz);
    }

    const pf = PRESETS[id];
    if (pf && !(ctx.root.querySelector && ctx.root.querySelector(".sim-presets"))) {
      const host = ctx.root.querySelector(".sim-controls") || ctx.root;
      let opts = [];
      try { opts = pf(ctx) || []; } catch (e) { opts = []; }
      if (opts.length) PL.ui.presets(host, { label: "操作のポイント", options: opts });
    }

    const proc = PL.teachingCards?.PROCEDURE[id];
    if (proc && !(ctx.root.querySelector && ctx.root.querySelector(".sim-procedure-card"))) {
      const host = ctx.root.querySelector(".sim-controls") || ctx.root;
      PL.ui.procedure(host, proc);
    }

    const vfn = VERDICT[id];
    if (vfn && !(ctx.root.querySelector && ctx.root.querySelector(".sim-verdict"))) {
      const host = ctx.root.querySelector(".sim-readout-panel") || ctx.root;
      vd = PL.ui.verdict(host, { label: "—" });
      const refresh = () => {
        let out = null;
        try { out = vfn(r, ctx); } catch (e) { out = null; }
        if (out) vd.set(out[0], out[1]);
      };
      refresh();
      /*
       * 判定必須跟著讀數更新，但實驗「進場不自動播放」時動畫迴圈不會跑，
       * 因此不能只靠 onTick。改用輕量輪詢：只讀幾個已經算好的數字，
       * 每 250 ms 一次，成本可以忽略，而且暫停時照樣正確。
       */
      poll = setInterval(refresh, 250);
      if (api && typeof api.stop === "function") {
        const orig = api.stop;
        api.stop = function () { clearInterval(poll); return orig.apply(this, arguments); };
      }
      // 同一個 root 被重建（載入失敗後重試）時沒有人會呼叫舊的 api.stop，也要停
      if (ctx.dispose) ctx.dispose(() => clearInterval(poll));
    }
  }

  PL._hooks.onBuilt((ctx, api) => {
    try { attach(ctx, api); } catch (e) { console.warn("授業用の補足を読み込めませんでした：" + ctx.id, e); }
  });
})();
