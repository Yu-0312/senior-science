/*
 * search.js — 搜尋框打進來的字，怎麼對到實驗
 *
 * 學生打的字和頁面上的字常常不一樣，以前拿 223 個常見的說法去試，有 51 個什麼都找不到：
 *   1. 公式打不出上下標：頁面是 E = Δmc²、½mv²、v₀，打出來是 e=mc^2、1/2mv^2、v0  → fold()
 *   2. 人名和用詞有別的寫法：都卜勒／多普勒、冷次／楞次、等加速／勻加速              → SPELL
 *   3. 講的是內容，標題沒有寫：平拋、電費、玻璃磚、近視、第一宇宙速度                → WORDS
 *   4. 連著打、多打幾個字：單擺的週期、冷次定律是什麼、雙縫條紋間距                  → TAIL、split()
 *
 * 打開搜尋面板才下載。app.js 給它實驗清單，它回傳命中的實驗（排好順序）和要標起來的字。
 */
(function (root) {
  "use strict";

  /* ---------- 1. 把字變成同一種寫法（頁面和查詢都做一次再比） ---------- */
  const GREEK = { theta: "θ", lambda: "λ", omega: "ω", delta: "δ", alpha: "α", beta: "β", gamma: "γ", sigma: "σ", rho: "ρ", sqrt: "√" };
  // 兩個字一組：前一個當成後一個（臺→台、週→周…），最後是 ℏ、分數線和各種減號
  const SAME = {}; Array.from("函関廻回附付" + "ħh\u2044/\u2215/−-–-—-").forEach((c, i, all) => { if (i % 2) SAME[all[i - 1]] = c; });
  function fold(text) {
    return String(text == null ? "" : text).normalize("NFKD").toLowerCase()      // ²→2、₀→0、½→1/2、全形→半形
      .replace(/[\u0300-\u036f\u20d0-\u20ff\s.^_{}()[\]·⋅・×*'"’‘“”′ー]/g, "")
      .replace(/theta|lambda|omega|delta|alpha|beta|gamma|sigma|rho|sqrt/g, w => GREEK[w]).replace(/(\d)pi/g, "$1π")
      .replace(/[^\x00-\x7f]/g, c => SAME[c] || c)
      .replace(/[\u3041-\u3096]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60))      // 日文版：平假名、片假名當成同一個字
      .replace(/([\u4e00-\u9fff])-([\u4e00-\u9fff])/g, "$1$2")
      .replace(/[，、。；：！？「」『』,;:!?|]+/g, "|");
  }

  /* ---------- 2. 別的寫法（左邊打進來，當成右邊找） ---------- */
  const SPELL = `力学エネルギー 力学的エネルギー|単振子 単振り子|振子 振り子|重力定数 万有引力定数|周波数 振動数|光量子 光子|慣性能率 慣性モーメント|トルク 力のモーメント|電力線 電気力線|ローレンス力 ローレンツ力|レンズの法則 レンツの法則\n    コンデンサー コンデンサ|定在波 定常波|弾性定数 ばね定数|変圧機 変圧器|トランス 変圧器|電動機 モーター|単一スリット 単スリット|ダブルスリット 二重スリット|複スリット 二重スリット|検電機 検電器|限界周波数 限界振動数|停止電圧 阻止電圧|終端速さ 終端速度|円錐振り子 円すい振り子`.split(/[|\n]/).map(p => p.trim().split(" ")).map(p => ({ from: fold(p[0]), to: fold(p[1]), say: p[1] }));

  /* ---------- 3. 標題沒寫、但會這樣找的說法 ---------- */
  const WORDS = {
    "uniform-accel": "加速度 vtグラフ xtグラフ 等加速度運動",
    "freefall": "重力加速度 g=9.8 落下 ピサの斜塔",
    "projectile": "水平投射 斜方投射 放物線 射程 シュート 砲弾",
    "relative-motion": "相対速度 川を渡る船",
    "ticker-tape": "記録テープ 記録タイマー",
    "measurement-error": "測定 誤差 有効数字 平均値 標準偏差 目測",
    "terminal-velocity": "終端速度 雨つぶ パラシュート 空気抵抗",
    "motion-sensor": "xtグラフ 変位と時間のグラフ",
    "reaction-time": "ものさし落とし 制動距離 停止距離",
    "chase-and-meet": "追いかけ 追いつく",
    "vernier-micrometer": "ノギス マイクロメータ 副尺 長さの測定",
    "inertia": "運動の第1法則 慣性の法則 第1法則",
    "newton2": "運動の第2法則 運動方程式 第2法則 合力",
    "newton3": "運動の第3法則 作用反作用の法則 第3法則",
    "incline": "斜面 垂直抗力",
    "table-hanger": "滑車 張力 連結した物体",
    "friction": "摩擦力 摩擦係数 最大摩擦力 最大静止摩擦力",
    "conveyor-friction": "ベルトコンベア",
    "atwood": "アトウッド 滑車 張力",
    "torque-equilibrium": "てこ シーソー モーメントのつりあい 剛体のつりあい",
    "force-table": "合力 分力 ベクトル 平行四辺形",
    "two-rope-equilibrium": "張力 力のつりあい 分力",
    "hookes-law": "弾性力 伸び",
    "apparent-weight": "見かけの重さ 無重力 体重計 垂直抗力",
    "lever-machine": "はさみ 栓抜き 支点 力点 作用点",
    "pulley-system": "組み合わせ滑車 動滑車",
    "contact-pressure": "画びょう かんじき パスカル",
    "truss-bridge": "橋 三角形",
    "incline-friction-coefficient": "摩擦係数 摩擦角",
    "collision": "弾性衝突 非弾性衝突 はね返り係数 反発係数 エアトラック",
    "collision2d": "斜め衝突 ビリヤード",
    "impulse": "キャッチボール ヘルメット",
    "recoil": "反動",
    "ballistic-pendulum": "弾丸 木片",
    "center-of-mass": "重心",
    "crumple-zone": "交通事故 エアバッグ シートベルト クラッシャブルゾーン",
    "work-power": "仕事 ワット 馬力",
    "work-energy": "運動エネルギー 仕事",
    "energy-track": "ジェットコースター エネルギー保存 スケートボード 運動エネルギー 位置エネルギー",
    "potential": "重力による位置エネルギー 弾性エネルギー",
    "power-lab": "馬力 階段をのぼる",
    "friction-thermal": "摩擦熱",
    "energy-forms": "エネルギー資源 エネルギーの変換 エネルギー保存",
    "hydroelectric-power": "ダム 再生可能エネルギー",
    "wind-turbine": "風車 再生可能エネルギー",
    "loop-track": "ジェットコースター ループ",
    "circular": "角速度 回転数 向心加速度",
    "centripetal": "向心加速度 遠心力",
    "angular-momentum": "フィギュアスケート 回転いす こま",
    "rotation": "慣性モーメント",
    "vertical-circle": "ブランコ バケツ",
    "banked-curve": "カーブ レース 遠心力",
    "cavendish-balance": "万有引力定数 引力 万有引力の法則",
    "kepler-orbits": "惑星 太陽系 面積速度 第3法則 万有引力",
    "satellite-orbit": "第一宇宙速度 第二宇宙速度 静止衛星 宇宙ステーション 万有引力",
    "conical-pendulum": "円錐振り子",
    "spring": "単振動 shm ばね振り子 振幅 周期",
    "pendulum": "振り子 糸の長さ 周期 単振動 shm",
    "shm-energy": "shm",
    "damped-oscillation": "ショックアブソーバー 減衰",
    "resonance": "共鳴 つり橋",
    "pendulum-measure-g": "g=9.8 重力加速度の測定",
    "buoyancy": "浮き沈み 船 潜水艦",
    "bernoulli": "飛行機 つばさ 揚力 流速",
    "gas": "二乗平均速度 気体の圧力",
    "gas-laws": "ボイルシャルルの法則 等温 定圧",
    "heat": "カロリー 熱量",
    "thermo1": "内部エネルギー 等温 断熱 定圧 定積",
    "hydrostatic-pressure": "水圧 パスカル 連通管",
    "phase-change": "潜熱 融解熱 蒸発熱 沸点 融点 三態 沸騰",
    "heat-transfer": "魔法びん 水筒",
    "thermal-expansion": "線膨張率 バイメタル",
    "viscosity-reynolds": "粘度 層流 乱流",
    "continuity-hydraulic": "パスカルの原理 ジャッキ 流量",
    "heat-engine-principle": "カルノー 蒸気機関",
    "atmospheric-pressure": "大気圧 トリチェリ 吸盤",
    "surface-tension": "表面張力 毛細管 アメンボ",
    "calorimetry-mixing": "熱平衡 熱量の保存 水熱量計",
    "u-tube-manometer": "マノメーター 水圧",
    "four-stroke-engine": "内燃機関 自動車のエンジン カルノー",
    "brownian-diffusion": "分子の運動",
    "wave-types": "波長 振動数 波の速さ 媒質",
    "superposition": "位相差",
    "standing-wave": "倍音 倍振動 ギター",
    "doppler": "救急車 超音速",
    "beats": "チューニング 調律",
    "resonance-tube": "管楽器",
    "reflection-boundary": "固定端 自由端",
    "sound-intensity": "音量 デシベル",
    "sound-properties": "音の三要素 三要素 大きさ 高さ 音色",
    "echo-ultrasound": "コウモリ ソナー こだま やまびこ",
    "seismic-waves": "p波 s波 免震",
    "seismic-triangulation": "震央 震源",
    "ripple-tank": "ホイヘンス 水面波",
    "string-harmonic-spectrum": "倍音 ギター 音色",
    "sound-vacuum": "宇宙",
    "snell": "屈折の法則 反射の法則 屈折率 スネルの法則",
    "mirror": "凹面鏡 凸面鏡 球面鏡の式",
    "lens": "凸レンズ 凹レンズ レンズの式 焦点距離",
    "double-slit": "ヤングの実験 複スリット 光の干渉 レーザー",
    "diffraction": "単スリット",
    "polarization": "偏光 サングラス",
    "dispersion": "三角プリズム 虹 白色光",
    "critical-angle": "臨界角",
    "refraction-slab": "平行平面ガラス ガラス板",
    "optical-instruments": "虫めがね ルーペ 倍率",
    "thin-film": "ニュートンリング シャボン玉 油膜 反射防止膜",
    "shadow-pinhole": "影 日食 月食 ピンホールカメラ",
    "rgb-color-mixing": "三原色 画面 補色",
    "human-eye": "近視 遠視 老眼 めがね",
    "camera-exposure": "写真機 iso",
    "photometry-inverse-square": "明るさ ルーメン ルクス",
    "apparent-depth": "プールの底 浅く見える",
    "coulomb": "静電気力 点電荷",
    "ohms": "電流 電圧",
    "iv-measurement": "電流計と電圧計のつなぎ方",
    "closed-circuit-emf": "電池 内部抵抗 端子電圧",
    "resistors": "合成抵抗 直列 並列",
    "capacitor": "rc 電気容量 時定数",
    "e-deflection": "平行板 電子線",
    "circuit-sandbox": "豆電球 配線 ショート 回路図",
    "kirchhoff": "第1法則 第2法則 閉回路",
    "diode-rectifier": "ブリッジ整流 充電器",
    "semiconductor-led": "発光ダイオード pn接合 トランジスタ",
    "electrostatic-induction": "静電誘導 箔",
    "electric-heating": "消費電力 電気代 電力量 電気ケトル ジュールの法則",
    "household-circuit": "コンセント ブレーカーが落ちる アース 電気代",
    "rlc-resonance": "交流回路 インピーダンス リアクタンス",
    "electrolysis": "めっき",
    "resistance-vs-temperature": "超伝導 サーミスタ",
    "equipotential-mapping": "電気力線 電場",
    "parallel-plate-capacitor": "誘電率 電気容量",
    "triboelectric": "静電気 毛皮 ガラス棒",
    "current-field": "右ねじの法則 エルステッド",
    "lorentz": "荷電粒子 フレミングの左手の法則 磁場の中の円運動",
    "induction": "磁束 誘導電流 誘導起電力",
    "lenz": "誘導電流",
    "ac-generator": "交流 発電",
    "transformer": "巻数比 高電圧",
    "mass-spec": "同位体",
    "ampere-force": "フレミングの左手の法則",
    "motional-emf": "磁力線を横切る 誘導起電力",
    "eddy-current": "ihクッキングヒーター 電磁調理器 リニアモーターカー",
    "antenna-resonance": "ラジオ",
    "compass-field": "地磁気",
    "dc-motor": "整流子",
    "mutual-induction": "ワイヤレス充電",
    "solenoid-field": "アンペールの法則 ソレノイド",
    "em-spectrum": "マイクロ波 赤外線 紫外線 可視光 x線",
    "photoelectric": "阻止電圧 仕事関数 限界振動数 光子 アインシュタイン 粒子性と波動性 プランク e=hf",
    "halflife": "崩壊 炭素14",
    "millikan": "電気素量",
    "rutherford": "原子核 α粒子",
    "blackbody": "プランク ウィーン 色温度",
    "radiation-shielding": "アルファ線 ベータ線 ガンマ線 放射線 鉛板",
    "cathode-ray-em": "トムソン 比電荷",
    "spectroscopy": "輝線 炎色反応",
    "solar-cell": "ソーラーパネル 再生可能エネルギー",
    "geiger-statistics": "自然放射線",
    "bohr-hydrogen": "エネルギー準位 遷移 バルマー ライマン",
    "matter-wave": "粒子性と波動性 ドブロイ波長",
    "x-ray-tube": "レントゲン ブラッグ",
    "mass-energy": "e=mc2 アインシュタイン 核エネルギー 核融合 質量欠損",
    "nuclear-chain-reaction": "原子力 原子力発電所 原子炉 ウラン 原子爆弾"
  };

  const TAIL = "の の法則 法則 定理 原理 効果 公式 方程式 の式 現象 実験 問題 計算 理論 グラフ とは の求め方 のやり方".split(" ").map(fold).sort((a, b) => b.length - a.length);
  const OF = fold("の");

  function build(items) {
    return items.map((it, order) => ({ f: it.f, order, title: fold(it.title), id: it.id.replace(/-/g, ""), mod: fold(it.mod), body: fold(it.body),
      words: (WORDS[it.id] || "").split(" ").map(fold).join("|") }));
  }
  // 換成站上的寫法；said 記下換了哪幾個詞，畫面上要說
  const respell = (term, said) => SPELL.reduce((t, p) => {
    if (!p.from || t.indexOf(p.from) < 0 || t.indexOf(p.to) >= 0) return t;
    if (said.indexOf(p.say) < 0) said.push(p.say);
    return t.split(p.from).join(p.to);
  }, term);

  /* 一個詞在一個實驗裡值幾分：標題 > 別的說法 > 模組 > 英文名稱 > 內文 */
  function points(item, term) {
    const at = item.title.indexOf(term);
    if (at >= 0) return at === 0 ? 120 : 100;
    if (("|" + item.words + "|").indexOf("|" + term + "|") >= 0) return 80;
    if (item.words.indexOf(term) >= 0) return 60;
    if (item.mod.indexOf(term) >= 0) return 40;
    const en = term.replace(/-/g, "");
    if (en.length > 2 && item.id.indexOf(en) >= 0) return en === item.id ? 90 : 30;
    return item.body.indexOf(term) >= 0 ? 10 : 0;
  }
  const byScore = rows => rows.sort((a, b) => b.score - a.score || a.item.order - b.item.order);
  function match(index, terms) {
    const out = [];
    index.forEach(item => {
      let score = 0;
      for (const t of terms) { const p = points(item, t); if (!p) return; score += p; }      // 每個詞都要命中
      out.push({ item, score });
    });
    return byScore(out);
  }

  /*
   * 連著打：單擺的週期 → 單擺、週期；楊氏雙狹縫 → 楊氏、雙狹縫。
   * 先在「的」切開，再試每一個位置，取總分最高的那一種切法。
   */
  function split(index, t) {
    if (t.length < 4 || /[=∝/]/.test(t)) return null;
    const tries = [], of = t.indexOf(OF);
    if (of > 0 && of < t.length - OF.length) tries.push([t.slice(0, of), t.slice(of + OF.length)]);
    for (let i = 2; i <= t.length - 2; i += 1) tries.push([t.slice(0, i), t.slice(i)]);
    let best = null;
    tries.forEach(pair => { const m = match(index, pair); if (m.length && (!best || m[0].score > best.found[0].score)) best = { found: m, terms: pair }; });
    return best;
  }

  /*
   * 回傳 { hits: [實驗…], terms: [拿去找的詞…], shown: "冷次" 或 null }
   * shown 有值時，畫面上寫一行「顯示「冷次」的結果」：學生才知道這裡用的是哪一個寫法。
   * limit：只要分數到這裡的（教師選單只看標題和別的說法，不看內文）。
   */
  function search(index, query, limit) {
    const raw = String(query || "").split(/[\s，、；,;]+/).map(fold).filter(t => t && t !== "|");
    const done = (found, terms, shown) => ({ hits: found.filter(x => !limit || x.score >= limit).map(x => x.item.f), terms, shown: shown || null });
    if (!raw.length) return done([], []);
    // 打公式時空格不算（PV = nRT、1/2 mv2）
    const joined = raw.join("");
    if (raw.length > 1 && /[=∝/]/.test(joined)) { const r = match(index, [joined]); if (r.length) return done(r, raw); }

    const said = [], spelled = raw.map(t => respell(t, said)), changed = said.join("、") || null;
    // 尾巴多打的字：冷次定律是什麼 → 冷次
    const short = spelled.map(t => { for (let cut = true; cut;) { cut = false; for (const s of TAIL) if (t.length - s.length >= 2 && t.slice(-s.length) === s) { t = t.slice(0, -s.length); cut = true; break; } } return t; });
    for (const [terms, shown] of [[raw, null], [spelled, changed], [short, changed]]) {
      const r = match(index, terms); if (!r.length) continue;
      // 找到的太少（內文剛好有這幾個字連在一起）：切開再找，把標題對得上的補進來
      const more = r.length < 3 && terms.length === 1 ? split(index, terms[0]) : null;
      if (!more) return done(r, terms, shown);
      const rows = new Map(r.map(x => [x.item, x]));
      more.found.forEach(x => { if (x.score >= 120 && (!rows.has(x.item) || rows.get(x.item).score < x.score)) rows.set(x.item, x); });
      return done(byScore(Array.from(rows.values())), terms.concat(more.terms), shown);
    }
    const cut = short.length === 1 ? split(index, short[0]) : null;
    return cut ? done(cut.found, cut.terms, changed) : done([], raw);
  }

  /* 標題裡要標起來的範圍 [起, 迄]。逐字轉換再比，v₀、週期／周期 才對得上原來的位置 */
  function marks(text, terms) {
    const at = []; let flat = "";
    Array.from(text).reduce((pos, ch) => { const f = fold(ch); for (let k = 0; k < f.length; k += 1) at.push([pos, pos + ch.length]); flat += f; return pos + ch.length; }, 0);
    const out = [];
    terms.forEach(t => { if (!t) return; for (let i = flat.indexOf(t); i >= 0; i = flat.indexOf(t, i + t.length)) out.push([at[i][0], at[i + t.length - 1][1]]); });
    return out.sort((a, b) => a[0] - b[0] || b[1] - a[1]).filter((r, i, all) => !all.slice(0, i).some(q => q[1] > r[0]));
  }

  const api = { fold, build, search, marks, WORDS, SPELL };
  root.PhysicsLabSearch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
