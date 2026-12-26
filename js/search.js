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
  const SAME = {}; Array.from("臺台裏裡綫線週周迴回盪蕩絃弦佈布煞剎杆桿漲脹" + "ħh\u2044/\u2215/−-–-—-").forEach((c, i, all) => { if (i % 2) SAME[all[i - 1]] = c; });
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
  const SPELL = `楞次 冷次|愣次 冷次|多普勒 都卜勒|都普勒 都卜勒|庫倫 庫侖|伯努利 白努利|柏努利 白努利|斯涅爾 司乃耳|司涅耳 司乃耳|斯乃爾 司乃耳|司乃爾 司乃耳|斯奈爾 司乃耳|胡克 虎克|開普勒 克卜勒|刻卜勒 克卜勒
    卡文迪許 卡文迪西|卡文迪什 卡文迪西|卡文狄西 卡文迪西|盧瑟福 拉塞福|玻爾 波耳|波爾 波耳|玻耳 波耳|惠斯通 惠斯登|基爾霍夫 克希荷夫|基爾霍甫 克希荷夫|克希何夫 克希荷夫|克西荷夫 克希荷夫|洛倫茲 勞侖茲|洛倫茨 勞侖茲
    羅倫茲 勞侖茲|畢奧 必歐|薩伐爾 沙伐|沙伐爾 沙伐|密利根 密立根|密立坎 密立根|馬呂斯 馬呂士|布儒斯特 布魯斯特|菲涅爾 菲涅耳|夫瑞奈 菲涅耳|德布羅依 德布羅意|普郎克 普朗克|玻義耳 波以耳|波義耳 波以耳|法拉弟 法拉第
    歐母 歐姆|勻加速 等加速|勻速 等速|機械能 力學能|動能定理 功能定理|簡諧振動 簡諧運動|諧振 共振|壓強 壓力|勁度 彈性常數|安培力 磁力|電動機 馬達|電場線 電力線|磁感線 磁力線|電流表 安培計|電壓表 伏特計
    電壓計 伏特計|變阻器 可變電阻|逸出功 功函數|遏止電壓 截止電壓|電勢 電位|衍射 繞射|相長 建設性|相消 破壞性|矢量 向量|傳送帶 輸送帶|激光 雷射|二極管 二極體|過山車 雲霄飛車|水平投擲 水平拋射`.split(/[|\n]/).map(p => p.trim().split(" ")).map(p => ({ from: fold(p[0]), to: fold(p[1]), say: p[1] }));

  /* ---------- 3. 標題沒寫、但會這樣找的說法 ---------- */
  const WORDS = {
    "uniform-accel": "加速度 vt圖 xt圖 速度時間圖 位置時間圖",
    "freefall": "重力加速度 g值 測g g=9.8 落體 比薩斜塔",
    "projectile": "水平拋射 斜向拋射 斜拋 拋射 拋物線 射程 投籃 砲彈",
    "relative-motion": "相對速度 渡河 過河",
    "ticker-tape": "紙帶 計時器",
    "measurement-error": "測量 誤差 有效位數 平均值 標準差 估計值",
    "terminal-velocity": "收尾速度 雨滴 降落傘 空氣阻力",
    "motion-sensor": "xt圖 位移時間圖",
    "reaction-time": "接尺 煞車距離 停車距離",
    "chase-and-meet": "追趕 追車",
    "vernier-micrometer": "游標尺 游標卡尺 千分尺 分厘卡 螺旋測微器 測量長度",
    "inertia": "牛一 牛頓第一定律 第一定律",
    "newton2": "牛二 牛頓第二定律 第二定律 合力",
    "newton3": "牛三 牛頓第三定律 第三定律 作用力與反作用力",
    "incline": "斜面 下滑力 正向力",
    "table-hanger": "滑輪 張力 連接體",
    "friction": "摩擦力 摩擦係數 最大靜摩擦力",
    "conveyor-friction": "傳送帶",
    "atwood": "阿特伍德 滑輪 張力",
    "torque-equilibrium": "槓桿 翹翹板 合力矩 轉動平衡",
    "force-table": "合力 分力 向量 平行四邊形 力圖",
    "two-rope-equilibrium": "張力 合力為零 分力",
    "hookes-law": "彈力 伸長量",
    "apparent-weight": "超重 失重 體重計 正向力",
    "lever-machine": "費力 省時 剪刀 開瓶器",
    "pulley-system": "滑輪組 省力",
    "contact-pressure": "圖釘 雪鞋 帕斯卡",
    "truss-bridge": "橋 三角形",
    "incline-friction-coefficient": "摩擦係數 休止角",
    "collision": "彈性碰撞 非彈性碰撞 撞球 氣墊軌",
    "collision2d": "斜向碰撞 撞球",
    "impulse": "接球 安全帽",
    "recoil": "後座力",
    "ballistic-pendulum": "子彈 木塊",
    "center-of-mass": "重心",
    "crumple-zone": "車禍 安全氣囊 安全帶 潰縮區",
    "work-power": "作功 瓦特 馬力",
    "work-energy": "動能 作功",
    "energy-track": "雲霄飛車 能量守恆 滑板 動能 位能",
    "potential": "重力位能 彈力位能",
    "power-lab": "馬力 爬樓梯",
    "friction-thermal": "摩擦生熱",
    "energy-forms": "能源 能量轉換 能量守恆",
    "hydroelectric-power": "水壩 水庫 再生能源",
    "wind-turbine": "風車 再生能源",
    "loop-track": "雲霄飛車 圓環",
    "circular": "角速度 轉速 向心加速度",
    "centripetal": "向心加速度 離心力",
    "angular-momentum": "溜冰 轉椅 陀螺",
    "rotation": "轉動慣量",
    "vertical-circle": "盪鞦韆 水桶",
    "banked-curve": "過彎 賽車 離心力",
    "cavendish-balance": "重力常數 引力 萬有引力定律",
    "kepler-orbits": "行星 太陽系 面積定律 週期定律 萬有引力",
    "satellite-orbit": "第一宇宙速度 第二宇宙速度 環繞速度 逃逸速度 同步衛星 太空站 萬有引力",
    "conical-pendulum": "圓錐擺 錐擺",
    "spring": "簡諧運動 shm 彈簧 振幅 週期",
    "pendulum": "擺 擺長 週期 簡諧運動 shm",
    "shm-energy": "shm",
    "damped-oscillation": "避震器 阻尼",
    "resonance": "共鳴 吊橋",
    "pendulum-measure-g": "g值 測g g=9.8",
    "buoyancy": "沉浮 船 潛水艇",
    "bernoulli": "飛機 機翼 升力 流速",
    "gas": "方均根速率 氣體壓力",
    "gas-laws": "給呂薩克 等溫 等壓",
    "heat": "卡路里 熱量",
    "thermo1": "內能 等溫 絕熱 等壓 等容",
    "hydrostatic-pressure": "水壓 帕斯卡 連通管",
    "phase-change": "潛熱 熔化熱 汽化熱 沸點 熔點 三態 沸騰",
    "heat-transfer": "保溫瓶 熱水瓶",
    "thermal-expansion": "熱脹冷縮 膨脹係數",
    "viscosity-reynolds": "黏度 層流 亂流",
    "continuity-hydraulic": "帕斯卡原理 千斤頂 流量",
    "heat-engine-principle": "卡諾 蒸汽機",
    "atmospheric-pressure": "大氣壓 托里切利 吸盤",
    "surface-tension": "表面張力 毛細管 水黽",
    "calorimetry-mixing": "熱平衡 量熱器",
    "u-tube-manometer": "連通管 水壓",
    "four-stroke-engine": "內燃機 汽車引擎 卡諾",
    "brownian-diffusion": "分子運動",
    "wave-types": "波長 頻率 波速 介質",
    "superposition": "相位差",
    "standing-wave": "泛音 諧音 吉他",
    "doppler": "救護車 超音速",
    "beats": "拍頻 調音",
    "resonance-tube": "管樂器",
    "reflection-boundary": "固定端 自由端",
    "sound-intensity": "音量 分貝",
    "sound-properties": "聲音三要素 三要素 音量 音高",
    "echo-ultrasound": "蝙蝠 聲納 回音",
    "seismic-waves": "p波 s波 隔震",
    "seismic-triangulation": "震央 震源",
    "ripple-tank": "海更士 惠更斯 水波",
    "string-harmonic-spectrum": "泛音 吉他 音色",
    "sound-vacuum": "太空",
    "snell": "折射定律 反射定律 折射率",
    "mirror": "凹面鏡 凸面鏡 面鏡公式",
    "lens": "凸透鏡 凹透鏡 透鏡公式 焦距",
    "double-slit": "楊氏 雙狹縫 光的干涉 雷射",
    "diffraction": "單縫",
    "polarization": "偏光 太陽眼鏡",
    "dispersion": "三稜鏡 彩虹 白光",
    "critical-angle": "臨界角 全內反射",
    "refraction-slab": "玻璃磚 平行板",
    "optical-instruments": "放大鏡 放大率",
    "thin-film": "牛頓環 肥皂泡 油膜 抗反射膜",
    "shadow-pinhole": "影子 日食 月食 針孔相機",
    "rgb-color-mixing": "三原色 螢幕 補色",
    "human-eye": "近視 遠視 老花 眼鏡",
    "camera-exposure": "照相機 iso",
    "photometry-inverse-square": "亮度 流明 勒克斯",
    "apparent-depth": "池底 水變淺",
    "coulomb": "靜電力 點電荷",
    "ohms": "電流 電壓",
    "iv-measurement": "伏安法 電表接法",
    "closed-circuit-emf": "電池 內阻 端電壓",
    "resistors": "等效電阻 串並聯",
    "capacitor": "rc 電容 時間常數",
    "e-deflection": "平行板 電子束",
    "circuit-sandbox": "燈泡 接電路 短路 電路圖",
    "kirchhoff": "節點 迴路",
    "diode-rectifier": "橋式整流 充電器",
    "semiconductor-led": "發光二極體 pn接面 電晶體",
    "electrostatic-induction": "感應起電 箔片",
    "electric-heating": "電功率 電費 度電 電熱水壺 焦耳定律",
    "household-circuit": "插座 跳電 接地 電費",
    "rlc-resonance": "交流電路 阻抗 電抗",
    "electrolysis": "電鍍",
    "resistance-vs-temperature": "超導體 熱敏電阻",
    "equipotential-mapping": "電力線 電場",
    "parallel-plate-capacitor": "介電常數 電容",
    "triboelectric": "靜電 毛皮 玻璃棒",
    "current-field": "安培右手定則 厄斯特 電流磁效應",
    "lorentz": "帶電粒子 右手開掌定則 磁場中的圓周運動",
    "induction": "磁通量 感應電流 感應電動勢",
    "lenz": "感應電流",
    "ac-generator": "交流電 發電",
    "transformer": "匝數比 高壓電",
    "mass-spec": "同位素",
    "ampere-force": "左手定則 右手開掌定則",
    "motional-emf": "切割磁力線 感應電動勢",
    "eddy-current": "電磁爐 磁浮",
    "antenna-resonance": "無線電",
    "compass-field": "地磁",
    "dc-motor": "整流子",
    "mutual-induction": "無線充電",
    "solenoid-field": "安培定律",
    "em-spectrum": "微波 紅外線 紫外線 可見光 x光",
    "photoelectric": "截止電壓 功函數 底限頻率 光子 愛因斯坦 波粒二象性 普朗克 e=hf",
    "halflife": "衰變 碳14 碳十四",
    "millikan": "基本電荷",
    "rutherford": "原子核 α粒子",
    "blackbody": "普朗克 維恩 色溫",
    "radiation-shielding": "阿伐 貝他 加馬 鉛板 游離輻射",
    "cathode-ray-em": "湯姆森 湯木生 荷質比",
    "spectroscopy": "光譜線 焰色",
    "solar-cell": "太陽能板 再生能源",
    "geiger-statistics": "背景輻射",
    "bohr-hydrogen": "能階 躍遷 巴耳末 來曼",
    "matter-wave": "波粒二象性 德布羅意波長",
    "x-ray-tube": "x光 布拉格",
    "mass-energy": "e=mc2 愛因斯坦 核能 核融合 質量虧損",
    "nuclear-chain-reaction": "核能 核電廠 反應爐 鈾 原子彈"
  };

  const TAIL = "的 的定律 定律 定理 原理 效應 公式 方程式 方程 現象 實驗 問題 題目 計算 理論 圖 是什麼 怎麼算 怎麼做".split(" ").map(fold).sort((a, b) => b.length - a.length);
  const OF = fold("的");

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
