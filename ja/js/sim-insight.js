/*
 * sim-insight.js — 自動探測引擎與學習鷹架
 *
 * 要解決的問題：
 *   學生打開一個實驗、把滑桿拉一拉，畫面確實會動，但他不知道「應該看什麼」，
 *   也不知道「怎樣算做完了」。原本的任務導讀與實驗流程只有 8 種版本在服務
 *   245 個實驗，同一個模組裡看到的文字一模一樣，等於沒有指引。
 *
 * 解法的關鍵觀察：
 *   模擬本身就知道答案。每個實驗都有滑桿（自變量）與讀數（應變量），
 *   只要程式化地掃描滑桿並記錄讀數，就能量出這個實驗真正的物理關係——
 *   包括「哪個變因影響最大」「是幾次方關係」「哪個變因根本沒有影響」。
 *   這些全部由模型自己算出來，不需要為 245 個實驗逐一撰寫答案。
 *
 * 建立在探測結果上的三個功能：
 *   1. 先預測再操作（POE）：先問學生方向，再用真實數據揭曉。
 *      「先承諾一個預測」是物理教育研究中證據最強的介入之一。
 *   2. 可驗證的挑戰：自動產生具體目標並自動判定達成。
 *   3. 關係摘要：直接列出 T ∝ √L 這類冪次關係與「不影響」的變因。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;

  const el = PL.el;

  /* =======================================================================
     探測引擎
     ======================================================================= */

  const SAMPLES = 5;                 // 每個滑桿取樣點數
  const FLAT_THRESHOLD = 0.015;      // 相對變化小於 1.5% 視為「沒有影響」
  const MAX_SLIDERS = 6;             // 超過就只測前幾個，避免建置變慢

  // 讀數存的是格式化字串（"1.42"、"—"、"超量程"），取出可用的數值
  function numeric(text) {
    if (typeof text === "number") return isFinite(text) ? text : null;
    if (typeof text !== "string") return null;
    const m = text.replace(/,/g, "").match(/-?\d+(\.\d+)?([eE][+-]?\d+)?/);
    if (!m) return null;
    const v = Number(m[0]);
    return isFinite(v) ? v : null;
  }

  /*
   * 以 log–log 迴歸求冪次律指數：y ∝ x^n。
   * 只有在兩軸都為正、且擬合度極高時才回報，避免把巧合當成定律。
   */
  function powerLaw(points) {
    const usable = points.filter(p => p.x > 1e-9 && p.y > 1e-9);
    if (usable.length < 3) return null;
    const n = usable.length;
    let sx = 0, sy = 0, sxy = 0, sxx = 0, syy = 0;
    usable.forEach(p => {
      const lx = Math.log(p.x), ly = Math.log(p.y);
      sx += lx; sy += ly; sxy += lx * ly; sxx += lx * lx; syy += ly * ly;
    });
    const denom = n * sxx - sx * sx;
    if (Math.abs(denom) < 1e-12) return null;
    const slope = (n * sxy - sx * sy) / denom;
    const varY = n * syy - sy * sy;
    if (varY <= 1e-12) return null;
    const r2 = Math.pow(n * sxy - sx * sy, 2) / (denom * varY);
    return { exponent: slope, r2 };
  }

  // 「y」與「x」的平方根成正比：主詞、受詞的語序各語言不同，所以「」」也算在片語裡（日文版整段替換）
  function relPhrase(n) {
    const table = [[1, "」に比例"], [2, "」の 2 乗に比例"], [3, "」の 3 乗に比例"], [0.5, "」の平方根に比例"],
      [-1, "」に反比例"], [-2, "」の 2 乗に反比例"], [-0.5, "」の平方根に反比例"]];
    for (const [value, text] of table) if (n != null && Math.abs(n - value) < 0.06) return text;
    return null;
  }

  // 把 0.5、-0.5、1、2、-1、-2、3 這些常見指數說成人話
  function describeExponent(n) {
    const named = [
      [1, "比例"], [2, "2 乗に比例"], [3, "3 乗に比例"],
      [0.5, "平方根に比例"], [-1, "反比例"], [-2, "2 乗に反比例"], [-0.5, "平方根に反比例"]
    ];
    for (const [value, text] of named) {
      if (Math.abs(n - value) < 0.06) return text;
    }
    return null;
  }

  function formatExponent(n) {
    const rounded = [1, 2, 3, 0.5, -1, -2, -0.5, -3].find(v => Math.abs(n - v) < 0.06);
    if (rounded === 0.5) return "√";
    if (rounded === -0.5) return "1/√";
    if (rounded != null) return rounded === 1 ? "" : "^" + rounded;
    return "^" + n.toFixed(2);
  }

  /*
   * 掃描一個實驗，量出每個滑桿對每個讀數的影響。
   * 注意：探測會暫時改動滑桿，結束後一定要還原，否則學生一進來看到的
   * 就不是實驗設計者安排的初始狀態。
   */
  /*
   * 把一組滑桿寫回指定值。
   *
   * 為什麼要跑兩輪
   * --------------
   * 由來：氣體實驗的「分子數」滑桿在 onInput 裡重新灑點，而灑點的範圍
   * 由「活塞位置」滑桿決定。單輪還原是照滑桿順序寫回去的，分子數若排在
   * 活塞前面，重新灑點時活塞還停在掃描的最後一個值（0.98），分子就被灑到
   * 活塞右側；接著活塞才被還原成 0.78，那些分子便落在活塞外面。
   *
   * 這不是氣體實驗特有的問題：只要有任何一支滑桿的 onInput 讀取另一支
   * 滑桿的狀態，還原順序就會決定結果對不對，而探測引擎會掃過每一支滑桿，
   * 等於必定會踩到。第二輪重寫時所有滑桿都已在原位，任何跨滑桿的重算
   * 都會拿到一致的狀態。
   *
   * write() 每次都會觸發 onInput（即使值沒變），所以第二輪確實會重算。
   */
  function restoreSliders(sliders, values, rerender) {
    for (let pass = 0; pass < 2; pass += 1) {
      sliders.forEach((s, i) => { try { s.write(values[i]); } catch (err) {} });
    }
    if (rerender) { try { rerender(); } catch (e) {} }
  }

  /*
   * 探測時實驗停在 t = 0，有些「沒差」只是因為還沒開始跑：碰撞前的總動能當然和恢復係數無關，碰撞後就不是了。
   * 這些組合不能說「沒有關係」。tools/tests/still-test.js 會把每一條「沒有關係」放著跑 6 秒，漏登記就會失敗。
   */
  const TIMED = {
    "chase-and-meet": ["A の初速度 v₀>いまの間隔 Δx", "A の加速度 a>いまの間隔 Δx", "A の加速度 a>速さの差 vA − vB", "B の初速度 v₀>いまの間隔 Δx", "B の初速度 v₀>B の位置", "B の加速度 a>いまの間隔 Δx", "B の加速度 a>速さの差 vA − vB", "B の加速度 a>B の位置"],
    "rope-over-edge": ["鎖全体の長さ L>瞬間の加速度 a"],
    "conveyor-friction": ["物体の初速度 v₀>摩擦力の大きさ"],
    "collision": ["はね返り係数 e>運動エネルギーの合計 K"],
    "energy-track": ["質量 m>高さ h", "摩擦係数 μ>高さ h", "摩擦係数 μ>位置エネルギー U"],
    "spring": ["質量 m>復元力 F"],
    "newton-cooling": ["冷えやすさ k（保温の具合）>室温との温度差"],
    "four-stroke-engine": ["回転数（アクセル）>クランク軸の角度（1 サイクル 720°）", "回転数（アクセル）>シリンダーの中の圧力", "圧縮比 r = V最大 / V最小>クランク軸の角度（1 サイクル 720°）", "圧縮比 r = V最大 / V最小>シリンダーの中の圧力"],
    "capacitor": ["抵抗 R>電流 I", "電気容量 C>電流 I"],
    "ac-generator": ["角速度 ω>磁束 Φ（1 巻き）"],
    "rail-rods": ["回路の抵抗 R>誘導起電力 ε"],
    "halflife": ["半減期 T½>残っている原子核の数"]
  };
  PL._timed = TIMED;
  /* 預設狀態下還沒作用的滑桿（變阻器還沒接進電路）：量到的「沒差」同樣不算數 */
  const IDLE = { "circuit-sandbox": ["可変抵抗"] };

  function probe(context, api) {
    const sliders = context.sliders.filter(s => !s.off).slice(0, MAX_SLIDERS);
    /*
     * 「模型判讀」「成像」這類讀數寫的是一句話，只是句子裡剛好有數字。
     * 以前會從句子裡挖出數字當成讀數，結果有一批實驗的預測題變成
     * 「把張力調大，這時『模型判讀』會怎麼變？」——學生根本看不懂在問什麼。只留真正的數值讀數。
     */
    const readouts = context.readouts.filter(r => r.number != null || (/^\s*[-−+]?\d/.test(String(r.value)) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(String(r.value))));
    if (!sliders.length || !readouts.length) return null;
    const rerender = api && typeof api.rerender === "function" ? api.rerender : null;
    if (!rerender) return null;

    // 優先用未格式化的原始數值，讀不到才退回解析顯示字串
    const snapshot = () => readouts.map(r => (r.number != null ? r.number : numeric(r.value)));
    const relations = [];

    // 先記住每個滑桿的原始值，最後整批還原
    const originals = sliders.map(s => s.read());

    function readAt(slider, value) {
      slider.write(value);
      rerender();
      // 回讀實際值：滑桿有 step，寫入 475 可能被吸附成 480。
      return { x: slider.read(), values: snapshot() };
    }

    try {
      // 基準：確認哪些讀數是「同樣輸入會得到同樣輸出」的（排除隨時間變動的讀數）
      const baseA = snapshot();
      rerender();
      const baseB = snapshot();
      const deterministic = readouts.map((r, i) =>
        baseA[i] != null && baseB[i] != null &&
        (baseA[i] === baseB[i] || Math.abs(baseA[i] - baseB[i]) <= Math.abs(baseA[i]) * 1e-6));

      sliders.forEach((slider, si) => {
        if (!isFinite(slider.min) || !isFinite(slider.max) || slider.max <= slider.min) return;
        const sweep = (from, to) => {
          const sx = [], sy = readouts.map(() => []);
          for (let i = 0; i < SAMPLES; i += 1) {
            const sample = readAt(slider, from + (to - from) * (i / (SAMPLES - 1)));
            sx.push(sample.x);
            sample.values.forEach((v, ri) => sy[ri].push(v));
          }
          return { xs: sx, series: sy };
        };
        const full = sweep(slider.min, slider.max);
        /*
         * 有些讀數只在一段範圍內有值：電子撞上極板就沒有偏轉量、超音速時前方聽不到聲音。
         * 以前只要有一點沒有值，整組關係就丟掉；現在改在有值的那一段重新量一次，
         * from／to 記下這一段，提問和導覽都用它，不會叫學生拉到沒有數字的地方。
         */
        const parts = new Map(), pick = ri => {
          const s = full.series[ri];
          if (!s.some(v => v == null)) return { xs: full.xs, ys: s, from: slider.min, to: slider.max };
          let a = -1, best = null;
          for (let i = 0; i <= s.length; i += 1) {
            if (i < s.length && s[i] != null) { if (a < 0) a = i; }
            else if (a >= 0) { if (!best || i - 1 - a > best[1] - best[0]) best = [a, i - 1]; a = -1; }
          }
          if (!best || best[1] - best[0] < 2) return null;            // 有值的不到三點，看不出趨勢
          const from = full.xs[best[0]], to = full.xs[best[1]], key = from + ":" + to;
          if (!parts.has(key)) parts.set(key, sweep(from, to));
          const p = parts.get(key);
          return p.series[ri].some(v => v == null) ? null : { xs: p.xs, ys: p.series[ri], from, to };
        };
        const picked = readouts.map((r, ri) => (deterministic[ri] ? pick(ri) : null));
        // 掃完就把這支滑桿放回原位。否則下一支滑桿會在「上一支停在最大值」的
        // 狀態下量測，等於每次的工作點都不同，量出來的關係會受掃描順序影響。
        slider.write(originals[si]);

        readouts.forEach((readout, ri) => {
          const got = picked[ri];
          if (!got) return;
          const xs = got.xs, ys = got.ys;
          const first = ys[0], last = ys[ys.length - 1];
          const span = Math.max(...ys) - Math.min(...ys);
          const scale = Math.max(...ys.map(Math.abs));
          if (scale < 1e-12) return;
          const relative = span / scale;

          // 單調性：相鄰差值是否維持同一個方向
          let up = 0, down = 0;
          for (let i = 1; i < ys.length; i += 1) {
            const d = ys[i] - ys[i - 1];
            if (d > Math.abs(ys[i - 1]) * 1e-6) up += 1;
            else if (d < -Math.abs(ys[i - 1]) * 1e-6) down += 1;
          }
          let direction;
          if (relative < FLAT_THRESHOLD) direction = "flat";
          else if (down === 0 && up > 0) direction = "up";
          else if (up === 0 && down > 0) direction = "down";
          else direction = "peak";                   // 非單調：有極大或極小值

          const fit = direction === "up" || direction === "down"
            ? powerLaw(xs.map((x, i) => ({ x, y: ys[i] }))) : null;

          relations.push({
            slider, readout, direction, relative,
            from: got.from, to: got.to, first, last,
            min: Math.min(...ys), max: Math.max(...ys),
            xs: xs.slice(), ys: ys.slice(),
            // 只有擬合極好才敢說是幾次方關係
            exponent: fit && fit.r2 > 0.995 ? fit.exponent : null,
            r2: fit ? fit.r2 : null
          });
        });
      });
    } catch (e) {
      console.warn("モデルの調査に失敗", e);
    } finally {
      /*
       * 還原要跑兩輪，不是一輪。
       *
       * 由來：氣體實驗的「分子數」滑桿在 onInput 裡重新灑點，而灑點的範圍
       * 由「活塞位置」滑桿決定。單輪還原是照滑桿順序寫回去的，分子數排在
       * 活塞前面——所以重新灑點時活塞還停在掃描的最後一個值（0.98），
       * 分子被灑到活塞右側；接著活塞才被還原成 0.78，那些分子就落在活塞外面。
       *
       * 這不是氣體實驗特有的問題：只要有任何一支滑桿的 onInput 讀取另一支
       * 滑桿的狀態，還原順序就會決定結果對不對。第二輪重寫時所有滑桿都已
       * 在原位，任何跨滑桿的重算都會拿到一致的狀態。
       *
       * write() 每次都會觸發 onInput（即使值沒變），所以第二輪確實會重算。
       */
      restoreSliders(sliders, originals, rerender);
    }

    if (!relations.length) return null;

    /*
     * 過濾一：讀數只是把滑桿數值原樣顯示出來
     * 例如「低溫 T𝚌」滑桿配上「低溫 T𝚌」讀數，會產生
     * 「低溫 T𝚌 增加時 低溫 T𝚌 變大」這種毫無資訊的敘述。
     */
    const word = t => String(t).replace(/<[^>]*>/g, "").replace(/[^\u4e00-\u9fff]/g, "");
    const same = r => r.xs.every((x, i) => Math.abs(r.ys[i] - x) <= Math.abs(x) * 1e-6 + 1e-9);
    // 換了單位的同一件事：「透鏡位置 x/D」對「目前透鏡位置 x」
    const twin = r => r.exponent != null && Math.abs(r.exponent - 1) < 0.01 && word(r.slider.label).length > 2 && word(r.readout.label).endsWith(word(r.slider.label));
    // 抄滑桿、而且別的滑桿都動不了的讀數是設定值，不是結果：拿別的滑桿去比，只會得到「屏蔽厚度和外加場強沒有關係」這種廢話
    const settings = new Set(relations.filter(r => twin(r) || (same(r) && relations.every(q => q === r || q.readout !== r.readout || q.direction === "flat"))).map(r => r.readout));
    const useful = relations.filter(r => !r.readout.setting && !same(r) && !settings.has(r.readout));
    if (!useful.length) return null;

    /*
     * 過濾二：把「夾在上下限」誤判成物理定律
     *
     * 探測時其他滑桿都停在預設值。如果模型在這個工作點剛好飽和
     * （例如浮力實驗裡物體已經完全沒入，沒入比例卡在 100%），
     * 掃描另一個滑桿就會看到「完全沒有變化」，於是被當成
     * 「這個變因不影響結果」——但那其實是被夾住，不是物理無關。
     *
     * 因此對每一個「沒有變化」的組合，換一個工作點再驗證一次：
     * 把其他滑桿移到行程的 35% 與 70% 各重測，三個工作點都平坦
     * 才承認它是真正的不變性。
     */
    const flats = useful.filter(r => r.direction === "flat");
    if (flats.length) {
      const originalsNow = sliders.map(s => s.read());
      try {
        [0.35, 0.7].forEach(fraction => {
          sliders.forEach(s => s.write(s.min + (s.max - s.min) * fraction));
          flats.forEach(r => {
            if (r.confirmedFlat === false) return;
            const ys = [];
            for (let i = 0; i < SAMPLES; i += 1) {
              const x = r.slider.min + (r.slider.max - r.slider.min) * (i / (SAMPLES - 1));
              ys.push(readAt(r.slider, x).values[readouts.indexOf(r.readout)]);
            }
            if (ys.some(v => v == null)) { r.confirmedFlat = false; return; }
            const scale = Math.max(...ys.map(Math.abs));
            const rel = scale < 1e-12 ? 0 : (Math.max(...ys) - Math.min(...ys)) / scale;
            if (rel >= FLAT_THRESHOLD) r.confirmedFlat = false;
            else if (r.confirmedFlat !== false) r.confirmedFlat = true;
          });
        });
      } catch (e) {
        flats.forEach(r => { r.confirmedFlat = false; });
      } finally {
        restoreSliders(sliders, originalsNow, rerender);
      }
      // 沒通過複驗的、跑起來其實有差的，降級成「在目前設定下沒有變化」，不當成定律陳述
      const timed = TIMED[context.id] || [];
      flats.forEach(r => { r.timed = timed.includes(r.slider.label + ">" + r.readout.label); if (!r.confirmedFlat || r.timed || (IDLE[context.id] || []).includes(r.slider.label)) r.direction = "clamped"; });
    }

    /*
     * 主關係：拿來出「先猜」、挑戰與導覽的那一組，要單調、變化明顯，而且是這個實驗的主角。
     * 以前只挑變化幅度最大的，單擺因此變成「只動重力 g」、拋體變成「發射角對最大高度」。
     * 排在前面的滑桿與讀數通常就是主角（單擺的擺長對週期、拋體的初速對射程），
     * 所以越後面的分數越低；前面的沒什麼影響時，後面影響大的還是會勝出。
     */
    const monotonic = useful.filter(r => r.direction === "up" || r.direction === "down");
    const lead = r => r.relative * Math.max(0.3, 1 - 0.2 * sliders.indexOf(r.slider)) * Math.max(0.5, 1 - 0.08 * readouts.indexOf(r.readout)) + (r.exponent != null ? 0.05 : 0);
    const star = monotonic.filter(r => !r.readout.second);      // 第二個物理量只在主讀數沒有單調關係時才當主角
    const pool = star.length ? star : monotonic.length ? monotonic : useful.filter(r => r.direction !== "clamped"), scaled = pool.filter(r => !r.slider.named);      // 刻度是名稱的（選哪一種原子核）不能說「從 0 拉到 16」
    const primary = (scaled.length ? scaled : pool).slice().sort((a, b) => lead(b) - lead(a))[0];

    /*
     * 有教學價值的不變性：這個讀數對「別的」變因有明顯反應，卻獨獨對這一個沒有。
     * 若某個讀數對所有變因都沒反應，多半只是常數顯示，講出來反而干擾。
     */
    const strength = new Map();
    useful.forEach(r => {
      if (r.direction !== "up" && r.direction !== "down") return;
      strength.set(r.readout, Math.max(strength.get(r.readout) || 0, r.relative));
    });
    const invariants = useful
      .filter(r => r.direction === "flat" && (strength.get(r.readout) || 0) > 0.25)
      // 該讀數對別的變因反應越強，「唯獨這一個沒有影響」就越值得指出
      .sort((a, b) => (strength.get(b.readout) || 0) - (strength.get(a.readout) || 0))
      .slice(0, 2);

    return { relations: useful, primary, invariants, sliders, readouts };
  }

  /* =======================================================================
     介面
     ======================================================================= */

  const fmtValue = (v, digits) => PL.fmt(v, digits == null ? 2 : digits);

  function describeRelation(r) {
    const x = r.slider.label, y = r.readout.label;
    const unit = PL.unitText(r.readout.unit);
    if (r.direction === "flat") {
      return y + " は " + x + " の影響をほとんど受けません（ずっと " + fmtValue(r.first) + unit + "）";
    }
    if (r.direction === "clamped") {
      return y + " は、いまのほかの設定では変化しません（" + fmtValue(r.first) + unit +
        " のまま。条件を変えれば変わるので、範囲による制限で、物理的に無関係なわけではありません）";
    }
    if (r.direction === "peak") {
      return y + " は " + x + " を大きくすると途中で増減が入れかわり、極値があります（最大 " + fmtValue(r.max) + unit + "）";
    }
    const word = r.direction === "up" ? " は大きくなる" : " は小さくなる";
    const named = r.exponent != null ? describeExponent(r.exponent) : null;
    const tail = named ? "（" + named + "）" : "";
    return x + " を大きくすると " + y + word +
      "：" + fmtValue(r.first) + unit + " → " + fmtValue(r.last) + unit + tail;
  }

  /* ---------------- 1. 先預測再操作（POE） ---------------- */
  function buildPredictPanel(context, insight) {
    const own = PL.ask ? PL.ask(context) : null;     // 量不到規律的實驗，問題是自己寫的（teaching-notes.js 的 ASK）
    const r = insight && insight.primary;
    if (!own && (!r || r.direction === "peak" || r.direction === "clamped")) return null;
    const answer = own ? "a" + own.ok : r.direction;

    const storeKey = "pl-guess-" + context.id;       // 2026-12 換過挑題的方式，舊的 pl-predict- 答的是別的問題
    let answered = null;
    try { answered = JSON.parse(localStorage.getItem(storeKey)); } catch (e) {}

    const panel = el("section", "sim-predict");
    const head = el("div", "sim-predict-head", panel);
    const kicker = el("span", "sim-predict-kicker", head);
    kicker.textContent = "やる前に予想";
    const note = el("span", "sim-predict-note", head);
    note.textContent = "先に答えを決めておくと、操作するときに本当に「確かめる」ことになります";

    const question = el("p", "sim-predict-question", panel);
    question.textContent = own ? own.q : "「" + r.slider.label + "」を " +
      fmtValue(r.from, r.slider.digits) + " から " + fmtValue(r.to, r.slider.digits) +
      PL.unitText(r.slider.unit) +
      " にすると、「" + PL.quantity(r.readout.label) + "」はどう変わりますか？";

    const options = own ? own.a.map((text, i) => ({ key: "a" + i, text })) : [
      { key: "up", text: "大きくなる" },
      { key: "down", text: "小さくなる" },
      { key: "flat", text: "ほとんど変わらない" }
    ];
    const choices = el("div", "sim-predict-choices", panel);
    const result = el("div", "sim-predict-result", panel);
    result.hidden = true;

    function reveal(picked) {
      const correct = picked === answer;
      result.hidden = false;
      result.innerHTML = "";
      result.classList.toggle("is-correct", correct);
      const verdict = el("strong", null, result);
      verdict.textContent = correct ? "予想どおりです。" : "実際とは違いました。";
      const detail = el("span", null, result);
      Array.from(choices.children).forEach(b => {
        b.disabled = true;
        if (b.dataset.key === answer) b.classList.add("is-correct");
        else if (b.dataset.key === picked) b.classList.add("is-wrong");
      });
      if (own) {
        detail.textContent = (correct ? "" : "答えは「" + own.a[own.ok] + "」。") + own.why;
        if (own.run) el("p", "sim-predict-cta", result).textContent = "自分でやって確かめましょう：" + own.run;
        return;
      }
      const unit = PL.unitText(r.readout.unit);
      const change = r.first !== 0 ? Math.abs((r.last - r.first) / r.first) * 100 : null;
      detail.textContent = "実際には " + r.readout.label + " は " + fmtValue(r.first) + unit +
        " → " + fmtValue(r.last) + unit +
        (change != null && isFinite(change) && r.direction !== "flat"
          ? "（" + (r.direction === "up" ? "増やす" : "減らす") + " " + change.toFixed(0) + "%）" : "") + "。";
      if (r.exponent != null) {
        const law = el("span", "sim-predict-law", result);
        const phrase = relPhrase(r.exponent);
        law.textContent = phrase
          ? "「" + r.readout.label + "」は「" + r.slider.label + phrase +
            "（" + r.readout.label + " ∝ " + formatExponent(r.exponent) + r.slider.label + "）"
          : r.readout.label + " ∝ " + r.slider.label + formatExponent(r.exponent);
      }
      const cta = el("p", "sim-predict-cta", result);
      if (correct) {
        cta.textContent = "自分でもスライダーを動かして、画面の変化がこの数字と合っているか確かめてください。";
      } else {
        // 猜錯時不要只說「你錯了」，給一條可執行的檢查路徑
        cta.textContent = "考えを変える前に：「" + r.slider.label + "」だけを動かして、「" +
          r.readout.label + "」の値が上がるのか下がるのかをよく見てください。測定値はうそをつきません。";
      }
    }

    options.forEach(opt => {
      const b = el("button", "sim-predict-choice", choices);
      b.type = "button";
      b.textContent = opt.text;
      b.dataset.key = opt.key;
      b.addEventListener("click", () => {
        if (b.disabled) return;
        try { localStorage.setItem(storeKey, JSON.stringify(opt.key)); } catch (e) {}
        reveal(opt.key);
      });
    });

    // 已經預測過就直接顯示結果，不用再問一次
    if (options.some(o => o.key === answered)) reveal(answered);

    return panel;
  }

  /*
   * 結果圖先蓋起來，等預測作答再揭開。
   *
   * 結果圖改排在實驗台正下方之後，學生一進來就會先看到曲線——「動手前先預測」問的答案
   * 就攤在眼前，預測變成照抄。圖還在、只是模糊，作答（或按「直接顯示」）就揭開；
   * 已經預測過的實驗、教師演示版都不蓋。
   */
  function veilCharts(root, predict, context) {
    const charts = root.querySelector(":scope > .sim-charts");
    const body = document.body;
    if (!charts || !body || !body.classList) return;
    if (body.classList.contains("stage-only") || body.classList.contains("demo-mode")) return;
    const result = predict.querySelector(".sim-predict-result");
    if (result && !result.hidden) return;
    const wraps = Array.from(charts.querySelectorAll(":scope > .sim-chart"));
    /*
     * 沒有任何結果圖（下方圖表區是空的）就不蓋：
     * 空容器高度是 0，絕對定位的遮罩會浮出來壓在下一個區塊上。
     */
    if (!wraps.length) return;
    charts.classList.add("is-veiled");
    wraps.forEach(w => { w.inert = true; });          // 模糊中的圖表分頁鈕不該還能用 Tab 進去
    const veil = el("div", "sim-charts-veil", charts);
    const msg = el("p", null, veil);
    msg.textContent = "先に「やる前に予想」で答えを選んでから、結果のグラフを見ます。予想してから見ると、グラフを見ることが答え合わせになります。";
    const btn = el("button", "btn sim-charts-reveal", veil);
    btn.type = "button";
    btn.textContent = "すぐに結果のグラフを見る";
    /*
     * 遮罩只擋「第一眼就看到答案」。學生一旦開始操作（拉滑桿、按鈕、在畫布上拖曳）就揭開：
     * 測量型實驗（例如單擺測 g）要把自己記錄的資料點畫進圖裡，蓋著反而妨礙實驗。
     */
    const offs = [];
    const on = (node, type, fn) => { node.addEventListener(type, fn, true); offs.push(() => node.removeEventListener(type, fn, true)); };
    // 遮罩沒被揭開就離開實驗時，掛在 root 上的這幾個監聽器也要收掉
    if (context && context.dispose) context.dispose(() => offs.splice(0).forEach(off => off()));
    const lift = () => {
      charts.classList.remove("is-veiled");
      wraps.forEach(w => { w.inert = false; });
      if (veil.parentNode) veil.parentNode.removeChild(veil);
      offs.splice(0).forEach(off => off());
    };
    btn.addEventListener("click", lift);
    on(predict, "click", e => { if (e.target && e.target.closest && e.target.closest(".sim-predict-choice")) lift(); });
    on(root, "input", e => { if (!charts.contains(e.target)) lift(); });
    on(root, "click", e => {
      const b = e.target && e.target.closest && e.target.closest("button");
      if (b && !charts.contains(b) && !predict.contains(b)) lift();
    });
    const stage = root.querySelector(".sim-canvas-wrap");
    if (stage) on(stage, "pointerdown", lift);
  }

  /* ---------------- 2. 可驗證的挑戰任務 ---------------- */
  // Pick an actual stop. A nice-looking interpolation can fall between
  // two legal ticks or across a discontinuity. Recheck at the original
  // settings: a coupled input may otherwise quietly move another control.
  function taskFor(context, api, r) {
    if (!r || !["up", "down", "peak"].includes(r.direction)) return null;
    const s = r.slider, scales = context.sliders, before = scales.map(q => q.read());
    const read = () => r.readout.number ?? numeric(r.readout.value);
    const x0 = s.read(), y0 = read(), span = r.to - r.from;
    const accepts = (v, t) => Number.isFinite(v) && Math.abs(v - t) <= Math.abs(t) * .03;
    const fixed = () => scales.every((q, i) => q === s || q.read() === before[i]);
    const options = new Set([.62,.34,.79,.18].map(f => r.from + span * f).concat(r.xs));
    const stops = [];
    try {
      for (const value of options) {
        if (!fixed()) restoreSliders(scales, before, api.rerender);
        s.write(value);
        api.rerender();
        const x = s.read(), y = read();
        if (!fixed() || !Number.isFinite(y) || accepts(y0, Number(y.toPrecision(3))) || x === x0 || stops.some(v => v.x === x)) continue;
        const dx = Math.abs(x - x0) / span;
        // Use local contrast for logarithmic and inverse-square scales.
        // Normalising by the full output range would favour their end stops.
        const dy = Math.abs(y - y0) / Math.max(Math.abs(y), Math.abs(y0));
        const edge = x === r.from || x === r.to;
        const score = (dx < .17 ? .9 : 0) + (dy < .13 ? .6 : 0) +
          (edge ? 1.3 : 0) + (x === 0 || y === 0 ? .7 : 0) +
          Math.abs((x - r.from) / span - .55) - .35 * Math.min(dx, .5);
        stops.push({ x, y, score });
      }
    } finally {
      restoreSliders(scales, before, api.rerender);
    }
    const best = stops.sort((a,b) => a.score - b.score)[0];
    if (!best) return null;
    // Match the printed goal, keeping enough significant figures even for
    // small voltages. A zero goal is only used for an exact zero reading.
    const target = Number(best.y.toPrecision(3));
    return { x: best.x, target, read, test: value => accepts(value, target) };
  }

  // A fixed, linear scale of the measured quantity. Fit the first visible
  // reading and the goal, never the probe's extrema or the solution setting.
  // Leave some room at the ends, except when the axis begins or ends at 0.
  function goalAxis(target, first) {
    const tolerance = Math.abs(target) * .03;
    const low = Math.min(first, target - tolerance), high = Math.max(first, target + tolerance);
    const raw = Math.max((high - low) / 8, tolerance) || .2;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 4, 5, 10].find(n => n * power >= raw) * power;
    let start = Math.round((low / 2 + high / 2) / step) - 5;
    if (low >= 0 && high > 0) start = Math.max(start, 0);
    if (high <= 0 && low < 0) start = Math.min(start, -10);
    const tick = i => Number(((start + i) * step).toPrecision(12));
    const left = tick(0), right = tick(10);
    if (!Number.isFinite(right - left) || right <= left) return null;
    return { ticks: [left, tick(5), right], tolerance,
      position: value => 100 * ((value - left) / (right - left)) };
  }

  function goalScale(panel, target, unit, format) {
    const meter = el("div", "sim-goal-scale", panel);
    meter.setAttribute("role", "img");
    const track = el("div", "sim-goal-track", meter);
    for (let i = 0; i <= 10; i++) el("span", "sim-goal-tick", track);
    const zone = el("span", "sim-goal-zone", track);
    const pin = el("span", "sim-goal-pin", track);
    const labels = el("div", "sim-goal-labels", meter);
    const ticks = [0, 5, 10].map(() => el("span", null, labels));
    let axis = null, settle = 0;
    meter.hidden = true;
    const amount = v => format(v) + unit;
    function paint(measured) {
      if (!Number.isFinite(measured)) {
        if (meter.hidden) return;
        meter.hidden = true;
        meter.removeAttribute("aria-label");
        axis = null;
        return;
      }
      if (!axis) {
        axis = goalAxis(target, measured);
        if (!axis) return;
        ticks.forEach((node, i) => { node.textContent = amount(axis.ticks[i]); });
        zone.style.left = axis.position(target - axis.tolerance) + "%";
        zone.style.width = (axis.position(target + axis.tolerance) - axis.position(target - axis.tolerance)) + "%";
        zone.classList.toggle("is-exact", !axis.tolerance);
      }
      const p = axis.position(measured), below = measured < axis.ticks[0], above = measured > axis.ticks[2];
      pin.style.left = Math.max(0, Math.min(100, p)) + "%";
      pin.classList.toggle("is-low", below);
      pin.classList.toggle("is-high", above);
      const caption = "目盛り " + amount(axis.ticks[0]) + " ～ " + amount(axis.ticks[2]) +
        "、目標値 " + amount(target) + (axis.tolerance ? "、許容誤差 ±3%" : "") +
        "、測定値 " + amount(measured) + (below || above ? "（目盛りの範囲外）" : "");
      meter.setAttribute("aria-label", caption);
      meter.hidden = false;
    }
    // Continuous slider input, including a drag on the apparatus, is one
    // observation. Don't give the learner a cursor to chase while sweeping.
    function moving() {
      pin.hidden = true;
      clearTimeout(settle);
      settle = setTimeout(() => { pin.hidden = false; }, 200);
    }
    return { paint, moving, stop: () => clearTimeout(settle) };
  }

  function buildChallenge(context, insight) {
    const r = insight.primary, task = insight.task;
    if (!r || !task) return null;
    const {x, target, read: reading, test} = task, slider = r.slider;
    const unit = PL.unitText(r.readout.unit);
    const pick = context.modes ? context.modes.pick() : "";
    // Round the pair before subtracting, so a student can check the gap
    // from the screen. Near a tolerance edge keep the extra digits needed
    // to tell which side of that edge the measurement belongs to.
    const shown = v => {
      const accept = test(v);
      for (let digits = 3; digits <= 15; digits++) {
        const n = Number(v.toPrecision(digits));
        if (test(n) === accept) return n;
      }
      return v;
    };
    const format = v => {
      const a = Math.abs(v);
      if (!a) return "0";
      const digits = Math.max(3, v.toExponential().split("e")[0].replace(/[-.]/g,"").length);
      return (a >= 1e5 || a < 1e-3 ? PL.sci(v,digits-1) : String(v)).replace(/^-/, "−");
    };
    const describe = pick + "他の条件は変えずに「" + slider.label + "」を調整して、「" + r.readout.label +
      (target === 0 ? "」をゼロにします。" : "」を " + format(target) + unit + " にします（許容誤差 ±3%）");
    // A circuit diagram and the physical view show the same experiment.
    // Keep display choices when restoring the actual conditions.
    const scales = context.sliders, settings = (context.states || []).filter(q => !q.viewOnly);
    const before = scales.map(q => q.read());
    const base = new Map(settings.map(q => [q, q.get()]));
    const different = () => scales.find((q, i) => q !== slider && q.read() !== before[i]);
    const changed = () => !!different() || settings.some(q => q.kind !== "number" && q.get() !== base.get(q));

    const storeKey = "pl-challenge-" + context.id;
    let cleared = false;
    try { cleared = !!JSON.parse(localStorage.getItem(storeKey)); } catch (e) {}

    const panel = el("section", "sim-challenge" + (cleared ? " is-cleared" : ""));
    const head = el("div", "sim-challenge-head", panel);
    const kicker = el("span", "sim-challenge-kicker", head);
    kicker.textContent = "チャレンジ";
    const state = el("span", "sim-challenge-state", head);
    state.textContent = cleared ? "達成" : "未達成";

    const text = el("p", "sim-challenge-text", panel);
    text.textContent = describe;

    const bench = el("div", "sim-goal", panel);
    bench.classList.toggle("is-exact", target === 0);
    const metric = label => {
      const group = el("div", "sim-goal-data", bench);
      el("span", null, group).textContent = label;
      return el("b", null, group);
    };
    metric("目標").textContent = format(target) + unit;
    const current = metric("実測"), delta = metric("差");
    const scale = goalScale(panel, target, unit, format);
    const live = el("p", "sim-challenge-live", panel);
    live.setAttribute("role", "status");
    const restore = el("button", "sim-goal-reset", panel);
    restore.type = "button";
    restore.textContent = "この問題の初期設定にする";

    const hintBtn = el("button", "sim-hint-btn", panel);
    hintBtn.type = "button";
    hintBtn.textContent = "わからないときはヒント";
    hintBtn.setAttribute("aria-expanded", "false");
    const hintBody = el("div", "sim-hint-body", panel);
    hintBody.hidden = true;
    const lines = [], name = "「" + slider.label + "」";
    function hints(match) {
      if (!lines.length) return;
      const gap = x - slider.read();
      const tips = [
        "" + name + "だけを一目盛りずつ動かし、目標との差を比べます。",
        match ? "値が目標範囲に入りました。" : gap > 0 ? "" + name + "を大きくし、差を見ます。" : gap < 0 ?
          "" + name + "を小さくし、差を見ます。" : "他の条件を確かめ、もう一度測ります。",
        "目安は" + name + " = " + fmtValue(x, slider.digits) + PL.unitText(slider.unit) + " です。値を確かめてください。"
      ];
      lines.forEach((line,i) => {
        const value = "ヒント " + (i+1) + "：" + tips[i];
        if (line.textContent !== value) line.textContent = value;
      });
    }
    hintBtn.addEventListener("click", () => {
      if (lines.length === 3) return;
      lines.push(el("p", "sim-hint-line", hintBody));
      hintBody.hidden = false;
      hintBtn.setAttribute("aria-expanded", "true");
      hintBtn.disabled = lines.length === 3;
      hintBtn.textContent = hintBtn.disabled ? "ヒントはこれで全部です" : "次のヒント（" + lines.length + "/3）";
      update();
    });

    // A result belongs to the visible task and to a change the learner
    // made here. Entering with a good reading, a tour, or restoring a row
    // cannot count. Moving off the target cancels the entire dwell.
    let hold = 0, attempted = false, last = slider.read(), frame = 0, disposed = false;
    const busy = () => PL.probing || context.applyingLink || context.tourInput ||
      context.root.classList.contains("is-touring") || context.root.classList.contains("is-exam");
    const visible = () => !disposed && panel.isConnected !== false && !panel.classList.contains("is-off") &&
      (!context.root.classList.contains("is-path") || context.root.dataset.step === "use");
    const cancel = () => { clearTimeout(hold); hold = 0; };
    function clear() {
      hold = 0;
      if (cleared || !attempted || busy() || !visible() || changed() || last !== slider.read() || !test(reading())) return;
      cleared = true;
      panel.classList.add("is-cleared");
      state.textContent = "達成";
      try { localStorage.setItem(storeKey, JSON.stringify(true)); } catch (e) {}
      update();
      panel.dispatchEvent(new Event("pl-cleared"));
    }
    let drawn = "";
    function update() {
      const away = changed(), value = reading(), active = visible();
      if (!active || away || busy() || last !== slider.read()) {
        attempted = false;
        last = slider.read();
      }
      if (!active) { drawn = ""; cancel(); scale.paint(null); return; }
      const altered = away && different();
      const token = [last,value,altered?.label,altered && altered.read(),away,busy(),attempted,cleared,lines.length].join("|");
      if (drawn === token) return;
      drawn = token;
      const valid = Number.isFinite(value), match = test(value), ok = match && !away && (cleared || attempted);
      const measured = valid ? shown(value) : 0;
      current.textContent = valid ? format(measured) + unit : "—";
      delta.textContent = valid && !away ? format(Number(Math.abs(measured-target).toPrecision(4))) + unit : "—";
      // A handoff from the cover or a shared link can legitimately start
      // elsewhere. Keep that setup until the student opts into this task.
      const matchSetup = () => {
        if (!altered || altered.named) return "この問題では別の条件を使います。準備ができたら切り替えましょう。";
        const display = n => PL.fmt(n, altered.digits) + PL.unitText(altered.unit);
        return altered.label + " " + display(altered.read()) + " → " +
          display(before[scales.indexOf(altered)]) + "（この問題の固定値）";
      };
      const message = away ? matchSetup() :
        !valid ? "現在は測定できません。別の目盛りを試してください。" :
        match ? cleared ? "✓ 達成" : attempted ? "範囲内です。0.5秒そのままで。" : "すでに範囲内です。一度外してから合わせてください。" :
        value > target ? "目標より高い" : "目標より低い";
      if (live.textContent !== message) live.textContent = message;
      restore.hidden = !away;
      hintBtn.hidden = away || cleared;
      hintBody.hidden = away || !lines.length;
      if (!away) hints(match);
      panel.classList.toggle("is-hit", !!ok);
      scale.paint(valid && !away && !busy() ? measured : null);
      if (!ok || cleared || !active || busy()) cancel();
      else if (!hold) hold = setTimeout(clear, 500);
    }
    restore.addEventListener("click", () => {
      cancel();
      attempted = false;
      const previous = context.applyingLink;
      context.applyingLink = true;
      try {
        PL._hooks.restoreStates(settings, base);
        if (different()) PL._hooks.restoreStates(settings, base);
      } finally { context.applyingLink = previous; }
      context.api?.rerender?.();
      update();
      const knob = slider.el;
      (knob.tagName === "INPUT" ? knob : knob.closest(".ctrl-stepper")?.querySelector("input,button"))?.focus();
    });
    function onInput(event) {
      if (PL.probing || disposed) return;
      if (panel.contains(event.target) || event.target.closest?.(".practice-item, .sim-observe-card")) return;
      const v = slider.read(), mine = event.target === slider.el;
      if (!visible() || busy() || changed() || (!mine && v !== last)) {
        attempted = false;
        cancel();
      } else if (mine && v !== last) {
        attempted = true;
        scale.moving();
        cancel();
      }
      last = v;
      drawn = "";
      if (!visible()) return;
      // Let the instrument finish painting before reading it.
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        if (!disposed) { context.api?.rerender?.(); update(); }
      });
    }
    const opts = context.signal ? { signal: context.signal } : false;
    context.root.addEventListener("input", onInput, opts);
    context.root.addEventListener("change", onInput, opts);
    panel._labUpdate = update;
    if (context.dispose) context.dispose(() => {
      disposed = true;
      cancel();
      scale.stop();
      if (frame) cancelAnimationFrame(frame);
    });
    update();
    return panel;
  }

  /* ---------------- 3.「找出無關變因」謎題 ----------------
     PhET 的設計文件說：學生遇到看不懂的小機關，會一直玩到自己弄懂為止。
     探測引擎已經知道「哪一個變因對某個讀數完全沒有影響」，
     那正是一個有標準答案、又需要真的動手試才答得出來的謎題，
     同時它練的就是控制變因——只改一個、其他固定。
     ---------------------------------------------------------- */
  function buildPuzzle(context, insight) {
    const invariant = insight.invariants[0];
    if (!invariant) return null;
    // 只有兩個選項的話不算謎題
    if (insight.sliders.length < 3) return null;

    const storeKey = "pl-puzzle-" + context.id;
    let solved = false;
    try { solved = !!JSON.parse(localStorage.getItem(storeKey)); } catch (e) {}

    const panel = el("section", "sim-puzzle" + (solved ? " is-solved" : ""));
    const head = el("div", "sim-puzzle-head", panel);
    const kicker = el("span", "sim-puzzle-kicker", head);
    kicker.textContent = "なぞなぞ";
    const state = el("span", "sim-puzzle-state", head);
    state.textContent = solved ? "解けた" : "まだ";

    const question = el("p", "sim-puzzle-question", panel);
    question.textContent = "このパラメータの中に、どう動かしても「" + invariant.readout.label +
      "」がまったく変わらないものが 1 つあります。どれですか？";

    const choices = el("div", "sim-puzzle-choices", panel);
    const result = el("p", "sim-puzzle-result", panel);
    result.hidden = !solved;
    if (solved) {
      result.classList.add("is-correct");
      result.textContent = "答えは「" + invariant.slider.label + "」。" + explain(invariant);
    }

    function explain(rel) {
      const others = insight.relations
        .filter(r => r.readout === rel.readout && (r.direction === "up" || r.direction === "down"))
        .slice(0, 2)
        .map(r => "「" + r.slider.label + "」");
      return others.length
        ? "同じ測定値が " + others.join("、") + " にははっきり反応するのに、これにだけは反応しません。この関係には入っていないということです。"
        : "このモデルでは、これとその測定値は関係がありません。";
    }

    insight.sliders.forEach(slider => {
      const b = el("button", "sim-puzzle-choice", choices);
      b.type = "button";
      b.textContent = slider.label;
      if (solved) {
        b.disabled = true;
        if (slider === invariant.slider) b.classList.add("is-correct");
      }
      b.addEventListener("click", () => {
        if (b.disabled) return;
        const right = slider === invariant.slider;
        result.hidden = false;
        result.classList.toggle("is-correct", right);
        if (right) {
          solved = true;
          try { localStorage.setItem(storeKey, JSON.stringify(true)); } catch (e) {}
          panel.classList.add("is-solved");
          state.textContent = "解けた";
          result.textContent = "正解です。" + explain(invariant);
          Array.from(choices.children).forEach(x => {
            x.disabled = true;
            if (x.textContent === invariant.slider.label) x.classList.add("is-correct");
          });
          // 解開後才把答案併入關係摘要
          if (context.revealInvariant) context.revealInvariant();
        } else {
          b.classList.add("is-wrong");
          b.disabled = true;
          result.textContent = "「" + slider.label + "」は「" + invariant.readout.label +
            "」に影響します。実際に最小から最大まで動かして、測定値が変わるか見てから、もう一度選んでください。";
        }
      });
    });

    context.puzzleAnswer = invariant;
    context.puzzleSolved = () => solved;
    return panel;
  }

  /* ---------------- 4. 關係摘要 ---------------- */
  function buildSummary(context, insight) {
    const panel = el("section", "sim-relations");
    const head = el("details", "sim-relations-details", panel);
    const summary = el("summary", null, head);
    summary.textContent = "この実験で測った関係（モデルで実際に測定）";
    const list = el("ul", "sim-relations-list", head);

    // 依影響幅度排序，最重要的放最前面
    // 排序：先真正的不變性（最有教學價值），再依影響幅度，最後才是被夾住的組合
    const rank = r => r.direction === "flat" ? 3 : r.direction === "clamped" ? 0 : 2;
    const shown = insight.relations
      .slice()
      .filter(r => r.direction !== "flat" || insight.invariants.indexOf(r) >= 0)
      .sort((a, b) => (rank(b) - rank(a)) || (b.relative - a.relative))
      .slice(0, 6);

    /*
     * 謎題的答案就藏在這份摘要裡，因此在解開之前先把那一行遮住，
     * 否則學生只要展開摘要就能直接看到答案，謎題就沒有意義了。
     */
    const secret = context.puzzleAnswer;
    const rows = [];
    shown.forEach(r => {
      const li = el("li", "sim-relation" + (r.direction === "flat" ? " is-flat" : r.direction === "clamped" ? " is-clamped" : ""), list);
      if (secret && r === secret && !(context.puzzleSolved && context.puzzleSolved())) {
        li.classList.add("is-hidden-answer");
        li.textContent = "（「" + r.readout.label + "」に影響しない変数が 1 つあります。まず自分で探してみてください。上のなぞなぞを解くと表示されます）";
      } else {
        li.textContent = describeRelation(r);
      }
      rows.push({ li, rel: r });
    });
    context.revealInvariant = () => {
      rows.forEach(({ li, rel }) => {
        if (secret && rel === secret) {
          li.classList.remove("is-hidden-answer");
          li.textContent = describeRelation(rel);
        }
      });
    };

    if (insight.invariants.length) {
      const foot = el("p", "sim-relations-foot", head);
      foot.textContent = "「ほとんど影響しない」となっている組み合わせに注目してください。その変数は、このモデルでは測定値と関係がありません。";
    }
    return panel;
  }

  /* ---------------- 具體化的任務導讀 ---------------- */
  function refineBrief(context, insight) {
    const root = context.root;
    const r = insight.primary;
    if (!r) return;
    // 「怎麼做」原本是依模組產生的通則，換成點名該動哪一個滑桿
    const steps = root.querySelectorAll(".sim-learning-step dd");
    if (steps && steps.length >= 1) {
      steps[0].textContent = "まず「" + r.slider.label + "」のスライダーだけを " +
        fmtValue(r.from, r.slider.digits) + " から " + fmtValue(r.to, r.slider.digits) +
        PL.unitText(r.slider.unit) + " まで動かします。ほかはさわりません。";
    }
    if (steps && steps.length >= 2) {
      steps[1].textContent = "測定値「" + r.readout.label + "」を見て、どちらにどれくらい（何倍）変わるかを確かめます。";
    }
  }

  /* =======================================================================
     掛載
     ======================================================================= */
  /* =======================================================================
     因果面板（自動生成）

     全站盤點發現有 88 個實驗的課綱條目明確在講因果與依賴關係
     （「與質量無關」「與√高度成正比」「由負載決定」），
     但畫面上完全沒有呈現這件事——學生只能自己從讀數猜。

     這裡不套模板寫空話，而是直接用探測引擎**實測出來的**關係生成：
     哪根滑桿讓這個讀數變大、變小、是幾次方、以及哪一根完全不影響。
     實測結果是這個模擬自己的行為，因此每一句都具體且為真。

     只有「話值得說」才會出現：至少要有兩條有效關係，
     或者有一個值得指出的不變性（該讀數明明對別的變因很敏感，唯獨這一個沒反應）。
     ======================================================================= */
  function buildCausality(context, insight) {
    /*
     * insight.primary 是「影響最大的那一條關係」，不是讀數本身。
     * 第一版把它當成讀數，filter 全部落空，面板一列都沒生成——
     * 而且不會報錯，只是安靜地什麼都不做。
     */
    /*
     * 實驗自己已經寫了因果面板就不要再加一個。
     * 手寫的那幾個（變壓器的「誰決定誰」、圓環的「兩個條件要分開看」）
     * 講的是自動探測看不出來的東西——例如電流的因果是副邊決定原邊，
     * 這不是量滑桿量得出來的。兩個面板並排只會互相稀釋。
     */
    if (context.root && context.root.querySelector &&
        context.root.querySelector(".sim-causality")) return null;

    const primary = insight.primary && insight.primary.readout;
    if (!primary) return null;

    const related = (insight.relations || []).filter(r => r.readout === primary);
    const drivers = related.filter(r => r.direction === "up" || r.direction === "down");
    const flats = related.filter(r => r.direction === "flat");
    const peaks = related.filter(r => r.direction === "peak");
    if (drivers.length + flats.length + peaks.length < 2) return null;
    if (drivers.length === 0) return null;

    // 影響最大的排前面：學生該先知道「主要由誰決定」
    drivers.sort((a, b) => b.relative - a.relative);

    const rows = [];
    drivers.slice(0, 3).forEach((r, i) => {
      rows.push({
        name: r.slider.label,
        tone: i === 0 ? "a" : "",
        note: (i === 0 ? "影響がいちばん大きい：" : "") +
          "「" + r.slider.label + "」を大きくすると、「" + primary.label + "」" +
          (r.direction === "up" ? "は大きくなる" : "は逆に小さくなる") +
          (r.exponent != null ? "（" + describeExponent(r.exponent) + "）" : "") + "。"
      });
    });
    peaks.slice(0, 1).forEach(r => {
      rows.push({
        name: r.slider.label,
        tone: "c",
        note: "単調でない：「" + primary.label + "」は途中に極値があり、ずっと増える・ずっと減るわけではありません。" +
          "こういう変数では、極値がどこにあるかを探します。"
      });
    });
    flats.slice(0, 2).forEach(r => {
      rows.push({
        name: r.slider.label,
        tone: "b",
        note: "まったく影響しない：どう動かしても「" + primary.label + "」は変わりません。" +
          "「関係がない」こと自体が結論で、実験の失敗ではありません。"
      });
    });
    if (rows.length < 2) return null;

    const wrap = el("div", "sim-insight-block");
    const api = PL.ui.causality(wrap, {
      title: "「" + primary.label + "」を決めているもの（シミュレーションで測定）",
      rows
    });
    // 把量測到的數值填進去，讓面板不只有文字還有實際範圍
    let k = 0;
    drivers.slice(0, 3).forEach(r => {
      api.set(k++, r.slider.label + " " + PL.fmt(r.from, 2) + " → " + PL.fmt(r.to, 2) +
        "　のとき " + primary.label + " " + PL.fmt(r.first, 3) + " → " + PL.fmt(r.last, 3));
    });
    peaks.slice(0, 1).forEach(r => {
      api.set(k++, "範囲内で " + primary.label + " は " + PL.fmt(r.min, 3) + " ～ " + PL.fmt(r.max, 3));
    });
    flats.slice(0, 2).forEach(r => {
      api.set(k++, r.slider.label + " を全範囲で動かしても　" + primary.label + " は一定で " + PL.fmt(r.first, 3));
    });
    return wrap;
  }

  /* =======================================================================
     情境預設（自動生成）

     學生面對五根滑桿時最常見的行為是亂拉一通，然後什麼結論都沒得到。
     這裡用探測結果挑出「值得一看的操作點」，每一個都對應一個具體問題：

       主要變因拉到兩端 → 看清楚趨勢的兩個極端
       只換一個條件 → 指明要對照的讀數，讓全班自己判讀
       回到預設 → 隨時能回到設計者安排的起點

     同一個變因可能改變甲讀數，卻不改變乙讀數。不能省略在問哪個量，
     也不能在切換時順便把老師已經調好的其他滑桿拉回預設。
     ======================================================================= */
  function buildPresets(context, insight) {
    // 實驗自己已經安排了預設就不要再加，設計者的選擇優先
    if (context.root && context.root.querySelector &&
        context.root.querySelector(".sim-presets")) return null;

    const primary = insight.primary;
    if (!primary || !primary.slider) return null;
    const sliders = insight.sliders || [];
    if (sliders.length < 2) return null;

    const originals = sliders.map(s => (isFinite(s.initial) ? s.initial : s.read()));      // 換選項之後會重建，那時滑桿不一定在原位
    const opts = [];

    const numbers = context.states.filter(s => s.kind === "number");
    const stateOf = slider => numbers[context.sliders.indexOf(slider)];
    const setOnly = (slider, value) => {
      stateOf(slider).set(value);
      context.api?.rerender?.();
    };
    // 投影上方已經有相同控制項、相同數值的節點時，不再佔用右欄。
    const plan = document.body.classList.contains("stage-only") && PL.teacherMoments?.plan(context);
    const hasMoment = v => plan?.kind === "compare" && plan.items.some(m =>
      m.state === stateOf(primary.slider) && m.value === v);
    if (!hasMoment(primary.from)) opts.push({
      label: primary.slider.label + " 最小",
      hint: "影響のいちばん大きい変数を下限にして、変化の一方の端を見ます",
      apply: () => setOnly(primary.slider, primary.from)
    });
    if (!hasMoment(primary.to)) opts.push({
      label: primary.slider.label + " 最大",
      hint: "影響のいちばん大きい変数を上限にして、ひとつ前と比べます",
      apply: () => setOnly(primary.slider, primary.to)
    });

    const inv = (insight.invariants || [])[0];
    const wrap = el("div", "sim-insight-block");
    const report = inv?.slider ? el("span", "sr-only") : null;
    if (report) {
      const slider = inv.slider, readings = [...new Set([inv.readout, primary.readout])];
      report.setAttribute("role", "status");
      report.setAttribute("aria-atomic", "true");
      let previous = slider.initial === inv.to ? inv.from : slider.initial;
      opts.push({
        compare: true,
        label: "「" + slider.label + "」を変えると「" + inv.readout.label + "」は変わる？",
        hint: "もう一度押すと元の値に戻ります。前後の測定値を比べてみます。",
        apply() {
          const old = slider.read(), before = readings.map(r => r.value);
          if (old !== inv.to) previous = old;
          setOnly(slider, old === inv.to ? previous : inv.to);
          const boxes = context.root.querySelectorAll(".sim-readouts .readout");
          report.textContent = readings.map((r, i) => {
            // 直接框出儀器上的讀數，不移動焦點，也不改寫儀器文字或尺寸。
            const box = boxes[context.readouts.indexOf(r)];
            box?.animate?.([{ outline: "2px solid var(--accent)", outlineOffset: "-2px" },
              { outline: "2px solid var(--accent)", outlineOffset: "-2px" }], 3600);
            return r.label + " " + before[i] + " → " + r.value + PL.unitText(r.unit);
          }).join("、");
        }
      });
    }

    opts.push({
      label: "最初の状態に戻す",
      hint: "作者が用意した最初の状態に戻します",
      apply: () => { restoreSliders(sliders, originals, context.api?.rerender); }
    });

    const controls = PL.ui.presets(wrap, { label: hasMoment(primary.from) ? "" : "見ておきたい設定", options: opts });
    if (report) controls.appendChild(report);  // 投影模式只顯示預設列裡的內容
    controls.querySelectorAll(".sim-preset").forEach((b, i) => {
      b.style.whiteSpace = "normal"; b.style.maxWidth = "100%"; b.style.overflowWrap = "anywhere";
      if (opts[i].compare) {
        b.style.wordBreak = "keep-all";
        b.style.fontSize = "13px"; b.style.minHeight = "40px"; b.style.lineHeight = "1.45";
      }
    });
    return wrap;
  }

  /*
   * 探測期間不必真的上色。
   * 探測把每根滑桿從頭掃到尾、每一步都整張重畫（一個實驗數十次），這些畫面學生從來看不到，
   * 最後還原時還會再畫一次。把實驗自己的畫布「上色」動作暫時換成空函式：路徑、量字、漸層照常，
   * 讀數照算。只動這個實驗登記過的畫布（離屏快取的畫布照常畫，快取才不會存成空白）。
   * 物理版「色光三原色」的發光光點（shadowBlur）光探測就要 3 秒，整頁 load 事件拖到 20 秒。
   */
  const MUTE = ["fill", "stroke", "fillRect", "strokeRect", "fillText", "strokeText", "drawImage", "putImageData"];
  function muteCanvases(context) {
    const Ctx = window.CanvasRenderingContext2D;
    if (typeof Ctx !== "function") return null;               // 測試替身的畫布是假物件，不動
    // 沒有滑桿就不會探測（probe 直接回傳），也就不必靜音、不必事後重畫
    if (!(context.sliders || []).length || !(context.readouts || []).length) return null;
    const ctxs = (context.canvases || []).map(cv => cv && cv.ctx).filter(c => c instanceof Ctx);
    if (!ctxs.length) return null;
    const noop = function () {};
    // 引擎自己也包了幾個（fillText 放大過小的字、fill 登記底色）：還原成原本那一個，不是一律刪掉
    const own = ctxs.map(c => MUTE.map(m => Object.prototype.hasOwnProperty.call(c, m) ? c[m] : null));
    ctxs.forEach(c => { c._muted = true; MUTE.forEach(m => { c[m] = noop; }); });      // _muted：引擎的繪圖函式看到就直接返回，不必排標籤、算對比
    return () => ctxs.forEach((c, i) => { c._muted = false; MUTE.forEach((m, j) => { if (own[i][j]) c[m] = own[i][j]; else delete c[m]; }); });
  }

  /*
   * 會改變規律的選項
   * ----------------
   * 凸透鏡換成凹透鏡、電池接著改成拔掉、等溫改成等壓：同一根滑桿帶出來的規律可能整個反過來。
   * 以前只在一打開時量一次，選了凹透鏡，畫面旁邊還是寫著凸透鏡的規律。
   * 現在標了 mode 的選項一換就重新量，引用規律的句子、面板、導覽都跟著換；
   * 題目是用一打開的選項量的，題目裡會寫明是哪一個。
   * 哪些選項該標，由 tools/tests/mode-test.js 逐一換過來比對。
   */
  function modesOf(context) {
    const list = (context.states || []).filter(s => s.mode), away = s => s.get() !== s.initial;
    const label = s => "「" + s.labels[s.options.indexOf(s.get())] + "」";
    return {
      list, key: () => list.map(s => s.get()).join("|"), away: () => list.some(away),
      home: () => list.forEach(s => { if (away(s)) s.set(s.initial); }),
      pick: () => { const own = list.filter(s => s.labels); return own.length ? "" + own.map(label).join("、") + "のとき、" : ""; },
      say: () => "いまは" + list.filter(away).map(s => (s.labels ? "" + label(s) : (s.get() === "1" ? "オン：" : "オフ：") + "「" + s.mode + "」")).join("、")
    };
  }

  PL._hooks.onBuilt((context, api) => {
    // 測試用：關掉探測，量「沒被探測過」的初始狀態（tools/tests/probe-pollution-test.js）
    if (window.PhysicsLabNoProbe) return;
    const modes = context.modes = modesOf(context);
    let insight = null;
    /*
     * PL.probing：探測期間為 true。
     * 探測會把每根滑桿從最小掃到最大，實驗裡「一旦發生就記住」的狀態（酵素變性、保險絲燒斷、
     * 物種滅絕…）會在學生什麼都還沒碰之前就被觸發，打開實驗看到的是一個已經壞掉的初始畫面。
     * 這類狀態在記住之前先檢查 PL.probing，探測時只算當下的值、不要記住。
     */
    const measure = extra => {
      PL.probing = true;
      const unmute = muteCanvases(context);
      try {
        const got = probe(context, api);
        if (got && extra) extra(got);
        return got;
      } catch (e) {
        console.warn("学習のサポート部分の作成に失敗", e);
        return null;
      } finally {
        PL.probing = false;
        if (unmute) {
          unmute();
          // 探測最後的還原是在靜音時畫的；真正畫一次，暫停中的實驗才不會停在空白畫布
          if (api && typeof api.rerender === "function") { try { api.rerender(); } catch (e) {} }
        }
      }
    };
    // 趁模型還在探測、畫面不上色的時候，順便把題目需要的那幾個點量好（sim-quiz.js）
    insight = measure(got => {
      if (PL._quiz) got.quiz = PL._quiz(context, api, got);
      got.task = taskFor(context, api, got.primary);
    });
    if (!insight) {                                  // 沒有滑桿可以探測（冷次定律只有兩個選單），還是有自己寫的問題
      const ask = buildPredictPanel(context, null), at = context.root.querySelector(".sim-readout-panel") || context.root.querySelector(".sim-stage");
      if (ask && at && at.parentNode) { at.parentNode.insertBefore(ask, at); veilCharts(context.root, ask, context); }
      return;
    }
    context.insight = insight;

    const host = el("div", "sim-insight");
    const predict = buildPredictPanel(context, insight);
    if (predict) host.appendChild(predict);
    const challenge = buildChallenge(context, insight);
    if (challenge) host.appendChild(challenge);
    /*
     * 「誰決定 Y」因果面板會逐一列出每個變因的影響——包含「完全不影響」的那一個，
     * 等於把下面「找出無關變因」小謎題的答案先講完了。兩個同時出現時只留因果面板。
     */
    const causal = buildCausality(context, insight);
    const puzzle = causal ? null : buildPuzzle(context, insight);
    if (puzzle) host.appendChild(puzzle);
    /* 這三塊寫的都是量到的規律：換了選項要重建，所以各留一個記號記住位置 */
    const slots = [buildSummary, buildCausality, buildPresets].map(make => {
      const mark = el("span", null, host), node = make === buildCausality ? causal : make(context, insight); mark.hidden = true;
      if (node) host.appendChild(node);
      return { make, mark, node };
    });
    if (modes.list.length) {
      const base = insight, first = modes.key(); let now = first;
      const again = e => {
        // 選單和核取方塊先發 input、後發 change，實驗自己要等到 change 才換過去：等它換完再量
        if (e.type === "input" && /^(SELECT|INPUT)$/.test(e.target.tagName)) return;
        const key = modes.key(); if (PL.probing || key === now) return;      // 探測時步進器也會發 input
        now = key;
        if (api && api.rerender) { try { api.rerender(); } catch (e) {} }        // 暫停時選項的新讀數要下一格才會寫上去；不先重畫，探測會以為讀數自己在變
        const got = key === first ? base : measure();
        context.insight = insight = Object.assign({ relations: [], invariants: [], primary: null, sliders: base.sliders, readouts: base.readouts }, got, { quiz: base.quiz });
        slots.forEach(s => { if (s.node) s.node.remove(); s.node = s.make(context, insight); if (s.node && s.mark.parentNode) s.mark.parentNode.insertBefore(s.node, s.mark.nextSibling); });
        refineBrief(context, insight);
        context.root.dispatchEvent(new CustomEvent("pl-rule"));
      };
      const lopt = context.signal ? { signal: context.signal } : false;
      context.root.addEventListener("input", again, lopt); context.root.addEventListener("change", again, lopt);
    }

    /*
     * 桌面版面比例：實驗台是主角，教學鷹架是配角。
     *
     * 舊版把整個 host 插在任務導讀之後、實驗台之前，結果在大多數實驗上，
     * 學生要捲過 530～800px 的預測＋挑戰＋謎題＋因果面板才看得到模擬——
     * 實驗模型與說明結果的比例整個倒過來了。
     *
     * 這裡拆兩半：「先預測」是操作前的承諾，留在實驗台前面；
     * 其餘（挑戰／謎題／關係摘要／因果／情境預設）移到實驗台與讀數之後，
     * 學生先看到實驗跑起來，再往下看解說。手機版的 CSS order 已經是這個順序，
     * 桌面版直接用相同的 DOM 順序，兩邊就一致了。
     */
    const stage = context.root.querySelector(".sim-stage");
    const readoutPanel = context.root.querySelector(".sim-readout-panel");
    const anchor = readoutPanel || stage;
    const brief = context.root.querySelector(".sim-learning-brief");
    if (anchor && anchor.parentNode) {
      // 先搬「先預測」到實驗台前，其餘面板搬到實驗台後。
      // 用陣列複本逐筆插入，不依賴 live HTMLCollection 的 shift 語意。
      const rest = Array.prototype.slice.call(host.children);
      host.innerHTML = "";
      if (predict) {
        const pi = rest.indexOf(predict);
        if (pi >= 0) rest.splice(pi, 1);
        anchor.parentNode.insertBefore(predict, anchor);
      }
      const ref = anchor;
      rest.forEach(node => { ref.parentNode.insertBefore(node, ref.nextSibling); });
    } else if (brief && brief.parentNode) {
      brief.parentNode.insertBefore(host, brief.nextSibling);
    } else {
      context.root.appendChild(host);
    }

    refineBrief(context, insight);
    if (challenge) challenge._labUpdate();
    if (predict) veilCharts(context.root, predict, context);

    // 動畫每一格也更新挑戰判定（有些讀數會隨模擬時間改變）
    const previousTick = context.onTick;
    let acc = 0;
    context.onTick = (dt, t) => {
      if (previousTick) previousTick(dt, t);
      acc += dt;
      if (acc >= 0.2) { acc = 0; if (challenge && challenge._labUpdate) challenge._labUpdate(); }
    };
  });

  // 對外公開，方便測試與除錯
  window.PhysicsLabInsight = { probe, powerLaw, describeExponent, numeric };
})();
