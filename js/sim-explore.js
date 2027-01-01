/* 自學探索。以同一台儀器做條件比較，寫下當時顯示的讀數，最後換一個情境檢驗想法。 */
(function () {
  "use strict";
  const PL = window.PhysicsLab, el = PL.el;
  const say = (tag, cls, parent, text) => {
    const n = el(tag, cls, parent); n.textContent = text; return n;
  };
  const btn = (parent, cls, text, fn) => {
    const b = say("button", cls, parent, text); b.type = "button"; b.addEventListener("click", fn); return b;
  };
  function apply(c, item, samples) {
    PL._hooks.restoreStates(c.states, new Map(c.states.map(s => [s, s.initial])));
    PL.teacherMoments.apply(c, item);
    return PL.teacherMoments.sample(c, samples);
  }

  function snapshot(c, spec) {
    const cells = c.readouts.map(r => {
      const value = String(r.value);
      const unit = r.unit && /^[-−+≈~<>≤≥]?\s?\.?\d/.test(value) ? PL.unitText(r.unit) : "";
      return [String(r.label).slice(0, 240), (PL.minus(value) + unit).slice(0, 240)];
    });
    const extra = c.api?.exploreReadings?.();
    if (extra) cells.splice(0, c.id === "impulse" ? cells.length : 0, ...extra);
    if (spec.kind === "time" && c.loops.length) cells.unshift(["取樣時刻", PL.fmt(PL.teacherMoments.sampleTime(c, spec), 3) + " s"]);
    return cells;
  }

  // 每堂課只在最有辨別力的一對條件停一次。欄位是筆記內的觀察量序號，與語系無關。
  // a、b 是第一排在 A、B 的實測數值，c、d 是第二排，x、y 是兩次儀器設定值。
  // 估算題先用這次讀數計算，再取到估算尺刻度。統計題同樣採學生當次樣本。
  const estimate = (max, step, unit, compute) => ({ max, step, unit, compute });
  const select = (key, ...options) => ({ options, compute: typeof key === "function" ? key : () => key });
  const qualify = key => select(key, "只有 A", "只有 B", "兩次都符合", "兩次都不符合");
  const compare = key => select(key, "A", "B", "差不多");
  const probes = {
    "uniform-accel": [[1, 2], "從 A 到 B，這段的平均速度是多少？",
      "位置差除以這段時間。再比較兩端速度的平均。", estimate(30, 1, "m/s", (a, b, c, d) => (d - c) / (b - a))],
    "freefall": [[1, 2], "從 A 落到 B，每秒的速率增加多少？",
      "速率差要除以時間差。顯示的讀數已經四捨五入。", estimate(16, 1, "m/s²", (a, b, c, d) => (d - c) / (b - a))],
    "projectile": [[4], "回到同一高度，哪個速度分量仍帶著原來的正負號？",
      "兩次速率可以相同。看速度箭頭，想想重力會改變哪一軸的運動。", select(2, "鉛直", "兩者", "水平")],
    "relative-motion": [[1, 2], "船速改變，兩次漂移反推出的水流速度都是多少？",
      "把下游漂移距離除以渡河時間。不要用船對岸的合速率。", estimate(8, 0.25, "m/s", (a, b, c, d) => d / b)],
    "ticker-tape": [[0, 1], "都從靜止出發，打點 5 格共 0.25 秒，A 比 B 多走幾公分？",
      "等加速時，初速和末速的平均就是平均速率。先算兩車的路程，再把公尺換成公分。", estimate(24, 0.25, "cm", (a, b) => (a - b) / 2 * 0.25 * 100)],
    "measurement-error": [[1, 3], "以圖上的兩位小數計算，哪組「平均值 ± u」涵蓋設計圖標示的 100.05 mm？",
      "各組用平均值減去和加上 u 找兩端。剛好落在端點也算，u 表示合成不確定度。", qualify((a, b, c, d) => {
        const left = coversLength(a, c), right = coversLength(b, d);
        return left ? right ? 2 : 0 : right ? 1 : 3;
      })],
    "terminal-velocity": [[0, 1], "同一種外形，終端時的阻力和哪一項近似成正比？",
      "先算兩次阻力的比值，再和速率比、速率比平方相比。", select(2, "v", "1/v", "v²")],
    "motion-sensor": [[1], "終點多移 8 m，從回音多花的時間求聲速，約是多少？",
      "回音要跑一趟來回。用增加的總路程除以兩次時間差，先把毫秒換成秒。", estimate(600, 10, "m/s", (a, b, c, d, x, y) => 2000 * (y - x) / (b - a))],
    "reaction-time": [[0, 1], "扣掉反應距離，A 比 B 多用約多長的煞車距離？",
      "每次各用停車總距離減掉反應距離，再比兩個差值。", estimate(120, 5, "m", (a, b, c, d) => (c - a) - (d - b))],
    "chase-and-meet": [[1, 2], "哪次起跑後，甲、乙之間的距離立刻開始縮短？",
      "甲在後方。看甲車速度減乙車速度的符號，再判斷誰跑得快。", qualify(1)],
    "vernier-micrometer": [[0, 2], "把 A、B 兩段首尾相接，放進長 231.50 mm 的直槽，還剩多少空隙？",
      "每段都要把游標的零頭加回主尺讀數。用槽長減去兩段的總長。", estimate(0.8, 0.02, "mm", (a, b, c, d) => 231.5 - (a + c + b + d))],
    "inertia": [[0, 1], "放手後的 0.3 秒內，兩次小車的減速度大小各約多少？",
      "用推出初速減去 0.3 秒後的速率，再除以 0.3 秒。兩次都算一次。", estimate(2, 0.1, "m/s²", (a, b, c, d, x, y) => ((x - a) + (y - b)) / (2 * 0.3))],
    "newton2": [[0], "只看同一拉力造成的加速度，B 的質量是 A 的幾倍？",
      "拉力等於質量乘以加速度。質量變大時，加速度要怎麼變才能維持同一拉力？", estimate(6, 0.25, "倍", (a, b) => a / b)],
    "incline": [[0, 1], "用兩個坡度下的加速度反推，動摩擦係數約多少？",
      "沿斜面算 g sin θ − a，再除以 g cos θ。取 g = 9.8 m/s²。", estimate(0.5, 0.02, "", (a, b, c, d, x, y) => (Math.sin(y * Math.PI / 180) - b / 9.8) / d)],
    "incline-applied-force": [[0, 1], "哪次正向力較大，實際摩擦力反而較小？",
      "物體若保持靜止，摩擦力只需補足沿斜面的力差，不一定達到上限。", qualify(1)],
    "table-hanger": [[1, 2], "哪次張力剛好被桌面摩擦力抵銷？",
      "桌上物體受到的兩股水平力方向相反。算張力減摩擦力，看是否為零。", qualify(1)],
    "rope-over-edge": [[0, 1], "放手瞬間，B 整條繩的加速度是 A 的幾倍？",
      "拉動整條均勻繩子的是垂落部分的重力。比較這一段的長度比。", estimate(8, 0.25, "倍", (a, b) => b / a)],
    "friction": [[0, 2], "拉力從 9.5 N 增到 10 N，木塊受到的摩擦力反而減少了多少？",
      "看加速度何時離開零，再把滑動前後的摩擦力相比。拉力增加量和摩擦力變化量要分開算。", estimate(8, 0.2, "N", (a, b) => a - b)],
    "wall-friction": [[1, 2], "再掛一個重 2 N 的小鉤碼，哪次仍撐得住？",
      "把最大靜摩擦力減去已用掉的摩擦力，算出還有多少餘裕。", qualify(0)],
    "stacked-block-friction": [[0, 1], "哪次即使用盡靜摩擦力，上下兩塊仍會錯開？",
      "把一起加速所需的摩擦力和接觸面能提供的上限相比。", qualify(0)],
    "two-rope-equilibrium": [[0, 2], "左右繩張力相等。真正用來承重的分量約占兩繩張力大小總和的多少？",
      "鉛直分量合計除以左繩張力的兩倍。水平分量互相抵銷。", estimate(100, 5, "%", (a, b, c, d) => 50 * d / b)],
    "conveyor-friction": [[1, 3], "輸送帶向右。兩次物體剛接觸帶面時，物體相對於帶子的速率各是多少？",
      "加速度乘上同速所需時間，符號表示速度改變的方向。取絕對值比較原來的速差。", estimate(8, 0.5, "m/s", (a, b, c, d) => Math.abs(b) * d)],
    "atwood": [[0, 1], "加速度一樣大。若繩子最多能承受 20 N，哪次會超過上限？",
      "檢查繩張力。兩端質量相差的比例相同，並不保證張力相同。", qualify(1)],
    "newton3": [[0, 1], "兩車受到同樣大的力，右車質量是左車的幾倍？",
      "同一組中，兩車的質量乘加速度大小應相等。兩組都算一次。", estimate(5, 0.25, "倍", (a, b, c, d) => b / d)],
    "torque-equilibrium": [[0, 1], "兩次把左力矩減去右力矩，淨力矩如何比較？",
      "差值的大小決定轉動效果的強弱，符號決定傾斜方向。", select(1, "大小不同", "同大反向", "同大同向")],
    "force-table": [[1, 2], "調大第一股力後，要把平衡力方向轉過多少度？",
      "平衡力與前兩力的合力反向。比較兩次平衡力的角度差。", estimate(80, 1, "°", (a, b, c, d) => Math.abs(d - c))],
    "hookes-law": [[0, 1], "把 A 的砝碼改掛到 B 的彈簧，靜止時會伸長幾公分？",
      "B 彈簧的伸長量與拉力成正比。先算換砝碼後，拉力變為原來的幾倍。", estimate(12, 0.1, "cm", (a, b, c, d) => b * c / d)],
    "apparent-weight": [[0], "兩次加速度大小相同、方向相反。電梯靜止時應讀到多少？",
      "體重計讀數一增一減，取兩數的平均就能消掉加速的影響。", estimate(900, 10, "N", (a, b) => (a + b) / 2)],
    "spring-series-parallel": [[0, 1], "施力相同，哪一組改用串聯後，伸長量相對於並聯增加的倍數較大？",
      "伸長量和等效彈性常數成反比。用並聯常數除以串聯常數。", compare(0)],
    "rolling-motion": [[0, 1], "兩個坡上都從靜止純滾動，位能各減少 35 J 時，平動動能各有多少？",
      "位能減少量分給平動和轉動。從 100% 扣掉轉動占比，看看兩個坡的結果是否相同。", estimate(35, 1, "J", (a, b, c, d) => 35 * (1 - d / 100))],
    "lever-machine": [[0, 1], "負載同樣升高 10 cm，B 的施力端多做多少功？",
      "拿施力差乘以施力端壓下的距離，記得把公分換成公尺。", estimate(100, 2, "J", (a, b, c, d) => (b * d - a * c) / 100)],
    "pulley-system": [[0, 1], "兩次都把重物升高 1 m，手各要拉多少繩？",
      "用輸入功除以實際施力。負載變重，拉繩的長度一定會變嗎？", estimate(7, 0.25, "m", (a, b, c, d) => d / b)],
    "contact-pressure": [[0], "兩次的接觸面積相同，從壓力和垂直力反推約是多少？",
      "垂直力除以壓力。1 kPa 是 1000 Pa，1 m² 是 10000 cm²。", estimate(150, 5, "cm²", (a, b, c, d, x, y) => 10 * y / b)],
    "truss-bridge": [[0, 1], "若桿件最多承受 500 N，哪次只有端部斜桿超載？",
      "逐一找出超過 500 N 的桿件。別漏看上弦中央也可能超過上限。", qualify(0)],
    "incline-friction-coefficient": [[1], "把斜面緩慢升到 30°，哪次的物塊已開始滑動？",
      "看看 30° 超過了哪一組的臨界角。兩次物塊質量相同。", qualify(0)],
    "collision": [[2, 3], "看 B 的碰後速度，兩車剛分開時，間距每秒增加幾公尺？",
      "右車的速度減去左車的速度，保留正負號。再用 A 的速度算碰前接近速率。", estimate(12, 0.5, "m/s", (a, b, c, d) => d - b)],
    "momentum-cons": [[1, 2], "B 中兩車黏在一起後，總動能約剩碰前 A 的百分之幾？",
      "用碰後總動能除以碰前總動能，再換成百分比。另看總動量是否也按這個比例變化。", estimate(100, 5, "%", (a, b, c, d) => 100 * d / c)],
    "impulse": [[1, 2], "只用後半段的衝量和速度變化，能推回多少小車質量？",
      "先各自做 B 減 A，再用增加的衝量除以速度增量。", estimate(6, 0.25, "kg", (a, b, c, d) => (b - a) / (d - c))],
    "collision2d": [[2, 3], "兩球質量相同。碰後同一段時間內，紅球走的路程約是白球的幾倍？",
      "比較碰後兩球從接觸位置走了多遠。上下動量互相抵銷，路程乘散射角正弦的絕對值應相等。", estimate(4, 0.1, "倍", (a, b, c, d) => Math.abs(Math.sin(b * Math.PI / 180) / Math.sin(d * Math.PI / 180)))],
    "recoil": [[0, 2], "砲身質量從 4 kg 換成 16 kg，兩次發射後，砲身的動量大小各是多少？",
      "各用砲身質量乘以後座速率。再用砲彈質量乘以彈速，想想兩者的動量方向。", estimate(40, 1, "kg·m/s", (a, b, c, d, x, y) => y * b)],
    "ballistic-pendulum": [[0, 1], "V 是子彈嵌入木塊後的合體速率。擺高 h 的 B／A 比值最接近下列哪一項的 B／A 比值？",
      "分別用 B 除以 A，算出高度比和速率比。從最低處擺到最高處，合體動能轉成重力位能。", select(1, "√V", "V²", "V")],
    "center-of-mass": [[0, 1], "只加重右側，質心向右移動多少？",
      "兩個質心位置相減。再看距離比是否從小於 1 變成大於 1。", estimate(8, 0.25, "m", (a, b) => b - a)],
    "force-time-profile": [[0, 1], "兩個力與時間圖圍出的面積都是多少？",
      "用平均力乘以接觸時間。再用小車質量乘速度變化量驗算。", estimate(80, 2, "N·s", (a, b, c, d, x, y) => y * b)],
    "rocket-equation": [[0, 1], "燃料占比相同，兩次總增速約為各自噴氣速度的幾倍？",
      "各用速度改變量除以噴氣速度。兩次起飛質量與末質量的比值相同。", estimate(2, 0.05, "倍", (a, b, c, d, x, y) => b / y)],
    "multistage-rocket": [[0, 1], "將讀數換算成 100% 時，模型的繞地速率約是多少？",
      "用兩級總增速除以達成比例。先把百分數換成小數。", estimate(12000, 100, "m/s", (a, b, c, d) => 100 * b / d)],
    "water-rocket": [[0, 1], "哪次要靠底座提供向上的力，火箭才不會下落？",
      "比較推重比和 1 的大小。若推力小於重力，還需要底座補足。", qualify(0)],
    "crumple-zone": [[0, 1], "60 kg 的乘客隨車一起減速，兩次乘客所受的平均水平合力大小各約多少 kN？",
      "把車的緩衝力除以車輛質量，再乘上乘客質量。也可從平均減速度驗算，取 g = 9.8 m/s²。", estimate(6, 0.1, "kN", (a, b, c, d, x, y) => 60 * (a / x + b / y) / 2)],
    "skateboard-push": [[0, 1], "兩人互推，從 60 kg 同學與對方的速率反推，對方約幾公斤？",
      "原本兩人都靜止。60 kg 乘該同學速率，再除以對方速率。", estimate(100, 5, "kg", (a, b, c, d) => 60 * d / b)],
    "work-power": [[1, 2], "增加的功率除以增加的有效分力，反推出的速率約多少？",
      "功率是沿運動方向的分力乘速率。先分別算出兩排的差值。", estimate(4, 0.2, "m/s", (a, b, c, d) => (b - a) / (d - c))],
    "work-energy": [[0, 2], "兩次都從靜止拉動 2 kg 的小車。半秒後，B 的動能比 A 多幾焦耳？",
      "各用半秒後的速率算 ½mv²，再用 B 減 A。把拉力和阻力都算進去，淨功差應該相同。", estimate(24, 1, "J", (a, b, c, d) => d ** 2 - c ** 2)],
    "energy-track": [[0, 3], "兩起點的重力位能差除以高度差，滑板和人的總重量約多少？",
      "位能差等於重量乘高度差。兩個差值記得用同一順序相減。", estimate(800, 10, "N", (a, b, c, d) => (c - d) / (a - b))],
    "potential": [[0], "壓縮量變成 1.5 倍，B 能彈到的高度約是 A 的幾倍？",
      "比的是理論最高點。彈性位能轉成重力位能，壓縮量要先平方。", estimate(4, 0.25, "倍", (a, b) => b / a)],
    "conservative": [[0, 1], "走同一條路，B 的合功比 A 少了多少？",
      "每次先把重力功和帶負號的摩擦功相加。再找出真正改變的是哪一項。", estimate(65, 1, "J", (a, b, c, d) => (a + c) - (b + d))],
    "work-angle": [[0, 1], "都沿水平方向拉動 3 m，A 直拉比 B 斜拉多作多少功？",
      "用每公尺作功的差乘上位移。想一想，斜拉時垂直於位移的分力作了多少功？", estimate(60, 1, "J", (a, b) => 3 * (a - b))],
    "power-lab": [[0, 1], "把兩次功率差互相比對，儀器的一馬力約是幾瓦？",
      "先分別算瓦數差和馬力數差。用瓦數差除以馬力數差。", estimate(1200, 10, "W", (a, b, c, d) => (b - a) / (d - c))],
    "friction-thermal": [[0, 1], "要在同一處停下，B 出發時得多給多少動能？",
      "物體最後靜止，初動能全轉成熱。比較兩次生熱量。", estimate(36, 1, "J", (a, b) => b - a)],
    "energy-forms": [[0, 1], "兩次若都換算成輸入 100 J，有多少比例變成有用輸出？",
      "有用輸出加上損耗才是輸入，拿有用輸出除以兩者的和。", estimate(100, 2, "%", (a, b, c, d) => 100 * b / (b + d))],
    "simple-machine-efficiency": [[0, 1], "大幅增加輸入功後，哪次花在摩擦生熱的比例較高？",
      "把各自的摩擦熱除以輸入功。損失的能量和損失占比要分開看。", compare(2)],
    "hydroelectric-power": [[0, 1], "水流提供的功率中，兩次各約多少比例沒有變成電力？",
      "先算水力和輸出電力的差，再除以水力。", estimate(50, 1, "%", (a, b, c, d) => 100 * (d - b) / d)],
    "wind-turbine": [[0, 1], "風速固定，發電功率跟葉片半徑 r 的哪一項近似成正比？",
      "比較功率比和半徑比。葉片掃過的是圓面，風速在這裡沒有改變。", select(1, "r³", "r²", "r")],
    "loop-track": [[2, 3], "取 g = 9.8 m/s²。到圓環頂端時，軌道向下壓 B 的力比壓 A 多幾牛頓？",
      "臨界時只有重力提供向心力。把實際速率除以臨界速率，平方後減 1，再乘車重，兩次各算一次。", estimate(50, 0.5, "N", (a, b, c, d, x, y) => 9.8 * (y * ((b / d) ** 2 - 1) - x * ((a / c) ** 2 - 1)))],
    "circular": [[1, 2], "兩次線速率相同，向心加速度 a 和週期 T 怎麼組合會得到相同的值？",
      "繞一圈走 2πr，向心加速度是 v²/r。找出能消去半徑的組合。", select(1, "a/T²", "aT", "a/T")],
    "centripetal": [[0, 2], "橡皮塞加重了 10 g，保持原來轉速需要再掛多少克墊圈？",
      "比較兩次所需的墊圈質量，也可以用向心力差除以 g 再換成克。", estimate(35, 1, "g", (a, b, c, d) => d - c)],
    "angular-momentum": [[1, 2], "把半徑放大四倍，哪個量減少的百分比更大？",
      "角動量不變。線速率等於角速度乘半徑，比較兩個量各自剩下的比例。", select(2, "線速率", "比例相同", "角速度")],
    "rotation": [[0, 1], "輪子都從靜止開始，維持各自的力矩 3 秒，B 比 A 多轉幾弧度？",
      "各用角加速度乘時間得到末角速度，取一半就是平均角速度。再乘上時間，算兩次轉角的差。", estimate(12, 0.25, "rad", (a, b, c, d) => (d - c) * 3 ** 2 / 2)],
    "vertical-circle": [[1, 2], "若在最低點時，繩張力只能承受 70 N，哪次會超出限度？",
      "比較底點張力與繩子上限。頂端剛好不鬆弛所需的速率是另一個限制。", qualify(1)],
    "banked-curve": [[0, 1], "半徑增加為十倍，設計速率大約變成原來幾倍？",
      "彎道傾角沒變，所以 v²/r 不變。試算哪個速率比的平方能抵銷半徑比。", select(1, "100", "√10", "10")],
    "rotation-dynamics": [[0, 1], "從靜止轉完第一圈，A 花的時間約為 B 的幾倍？",
      "第一圈的轉角固定，角加速度乘時間的平方也就固定。", estimate(25, 1, "倍", (a, b, c, d) => c / d)],
    "cavendish-balance": [[0, 1], "大鉛球加重後，哪次每 1 nN 引力能讓扭秤轉過較大角度？",
      "把扭轉角除以引力，兩次用的是同一條懸絲。把顯示的末位差異視為取整。", compare(2)],
    "kepler-orbits": [[0, 1], "只看行星 A。軌道從圓變成橢圓，近日距縮短和遠日距增加各是多少 AU？",
      "兩欄是行星 A 的兩次設定。分別算近日距和遠日距的變化量，再看兩端距離的平均值。", estimate(2, 0.02, "AU", (a, b, c, d) => ((a - b) + (d - c)) / 2)],
    "satellite-orbit": [[1, 2], "哪次的砲彈力學能為負，還能繞完一圈？",
      "能量為負只說明未逃離引力。再找有沒有完整的繞行時間。", qualify(1)],
    "conical-pendulum": [[2, 5], "轉得更快時，鉛直高度 h 和繩張力 T 的哪個組合保持不變？",
      "鉛直分力要平衡重力。用 h 除以繩長，就是張力在鉛直方向的比例。", select(1, "h²T", "hT", "h/T")],
    "spring": [[4, 6], "滑車在哪一端會從靜止開始向右加速？",
      "兩端速率都為零。看恢復力的正負，向右定為正。", qualify(1)],
    "pendulum": [[0, 1], "擺錘兩次經過最低點，相隔多久？",
      "先算 B 減 A，再和週期 T 比。留意擺錘經過時的方向。", select(1, "1 T", "½ T", "¼ T")],
    "shm-energy": [[2, 3], "當動能追上位能，位移大小還剩振幅的多少？",
      "彈性位能和位移平方成正比。把位能比開根號。", estimate(100, 5, "%", (a, b, c, d) => 100 * Math.sqrt(d / c))],
    "damped-oscillation": [[0, 1], "初始振幅相差 12 倍，5 秒後各自約剩原來的多少？",
      "分別除以 1 cm 和 12 cm。相同阻尼下要比的是剩餘比例。", estimate(50, 2, "%", (a, b, c, d, x, y) => 100 * b / y)],
    "resonance": [[0, 1], "哪次受迫振動的振幅超過驅動端的 1.5 倍？",
      "自然頻率沒有改變。沿著振幅倍率讀值，看增大阻尼是否削弱放大效果。", qualify(0)],
    "coupled-oscillators": [[0, 1], "A 中只拉開第一台車再放手。第二台車的振幅包絡線第一次達到最大值約要多久？",
      "從第一台車傳到第二台，再傳回來，才算一次完整的交換週期。", estimate(36, 1, "s", (a, b, c) => c / 2)],
    "physical-pendulum": [[0, 2], "把剛體擺換成等效擺長 L 的單擺，兩次哪一項近似相等？",
      "把兩次的週期各自平方，看看它們的比值和擺長比是否相近。", select(1, "T²L", "T²/L", "T/L")],
    "torsion-pendulum": [[0, 1], "轉動慣量變成 6.25 倍，扭擺週期變成幾倍？",
      "同一個扭角下恢復力矩沒變。試著把算出的週期比平方。", estimate(5, 0.25, "倍", (a, b) => b / a)],
    "resonance-phase-lag": [[0, 1], "哪次振動和驅動幾乎相反，而且振幅比驅動端小？",
      "找出相位差靠近 180° 的一組，再看振幅倍率是否小於 1。", qualify(1)],
    "pendulum-measure-g": [[0, 2], "用兩個擺長與週期估算，當地的重力加速度約多少？",
      "先算兩個週期平方的差。用 4π² 乘擺長差，再除以這個差。", estimate(16, 0.5, "m/s²", (a, b, c, d) => 4 * Math.PI ** 2 * (b - a) / (d ** 2 - c ** 2))],
    "spring-measure-k": [[0, 1], "只看砝碼和靜態伸長量，反推彈簧常數約多少？",
      "重量差是 0.9 × 9.8 N。用重量差除以伸長差，先把公分換成公尺。", estimate(45, 1, "N/m", (a, b, c, d, x, y) => 980 * (y - x) / (d - c))],
    "buoyancy": [[1, 2], "哪次物塊的一部分還露在水面，浮力就足以托住它？",
      "同時確認浸入比例小於 100% 和鉛直方向受力平衡。", qualify(0)],
    "spring-scale-buoyancy": [[2, 3], "排開相同體積的液體，酒精密度約是水的多少？",
      "浮力等於排開液體的重量。同體積可直接用 B 的浮力除以 A 的浮力。", estimate(120, 5, "%", (a, b) => 100 * b / a)],
    "bernoulli": [[0, 1], "窄管流速加倍，寬窄管之間的壓力差變成原來的幾倍？",
      "同一條水平管中，壓差和兩處流速平方的差成正比。", estimate(7, 0.25, "倍", (a, b, c, d) => d / c)],
    "gas": [[2, 3], "B 的分子平均動能約為 A 的多少？",
      "比較兩次方均根速率的比值和比值的平方，哪個和動能比吻合？", select(0, "½", "1/√2", "¼")],
    "gas-laws": [[0, 1], "等溫改變體積，兩次壓力乘體積都是多少？",
      "較小的體積配較大的壓力。每組分開相乘，1 kPa·L 等於 1 J。", estimate(1000, 25, "J", (a, b, c, d) => b * d)],
    "heat": [[0, 1], "第二個物體都從 20 °C 開始。兩次平衡溫度較接近誰的初溫，還是剛好居中？",
      "各自算出兩個物體的溫度變化量，再比大小。熱容量越大，溫度改變越少。", select(1, "溫差一樣", "第一個物體", "第二個物體")],
    "thermo1": [[0], "兩次氣體對外作的功相同。由熱量 Q 和內能變化 ΔU 推算，這個功是多少焦耳？",
      "放熱時 Q 為負。保留正負號，分別用兩組讀數計算 Q − ΔU。", estimate(75, 1, "J", (a, b, c, d, x, y) => y - b)],
    "hydrostatic-pressure": [[0, 1], "表壓在水面歸零。從兩個深度的壓力讀數，推算水面氣壓約為多少？",
      "絕對壓力包含水面氣壓和水柱造成的壓力。兩個深度各算一次，結果相符嗎？", estimate(160, 1, "kPa", (a, b, c, d) => d - b)],
    "phase-change": [[0, 1], "從開始熔化到沸騰，哪次熔化所占的時間比例較高？",
      "兩段時間都和質量成正比。用熔化時間除以總時間，比到整數百分比。", compare(2)],
    "heat-transfer": [[0], "牆從 A 換成 B，室內外溫差不變。照這兩個熱流率，10 小時少散失多少熱能？",
      "熱流率是每秒傳過的熱量。先把兩者的差換成 kW，再乘以小時數。", estimate(0.8, 0.05, "kWh", (a, b) => (a - b) * 10 / 1000)],
    "thermal-expansion": [[0, 1], "鋼條長度變為 24 倍，哪個讀數也變成 24 倍？",
      "自由伸長會累積。兩端固定時，熱應力取決於單位長度想伸長的比例。", select(2, "熱應力", "兩者", "伸長量")],
    "viscosity-reynolds": [[0, 1], "哪次管內流速已超過模型的亂流起始值？",
      "把設定流速和模型給的臨界流速相比，雷諾數也會跨過對應範圍。", qualify(1)],
    "continuity-hydraulic": [[0, 1], "小活塞都壓下 10 cm，兩次大活塞對外做的功約多少？",
      "大活塞舉升力乘上它自己移動的距離。面積越大，上升得越少。", estimate(20, 1, "J", (a, b, c, d) => b * d / 100)],
    "heat-engine-principle": [[1, 3], "同樣加熱一秒，哪次氣體已對塞子做功，內能讀數反而較低？",
      "先找塞子有沒有獲得力學能，再比較氣體剩餘的內能。", qualify(1)],
    "density-lab": [[0, 1], "A 漂浮，B 與它同重。B 的浮力能支撐重量的多少？",
      "漂浮時浮力剛好抵銷重量。用 A 的浮力當作共同重量。", estimate(100, 5, "%", (a, b, c, d) => 100 * d / c)],
    "atmospheric-pressure": [[0, 1], "同一海拔開口面積從 A 換到 B，拉開半球要克服的力變為幾倍？",
      "壓差相同時，合力等於壓差乘上開口面積。", estimate(5, 0.25, "倍", (a, b) => b / a)],
    "surface-tension": [[0, 1], "哪支管子的水柱較矮，撐起來的水卻較重？",
      "水量要看截面積乘高度。半徑增大時，面積增加得比高度下降得快。", qualify(1)],
    "calorimetry-mixing": [[0, 1], "忽略容器吸熱，從兩次熱量差和終溫差求出冷水的熱容量，約多少？",
      "冷水的初溫相同，吸熱差等於熱水放熱差。先把 kJ 換成 J 再除以終溫差。", estimate(700, 20, "J/K", (a, b, c, d) => 1000 * (d - c) / (b - a))],
    "u-tube-manometer": [[0, 1], "選任一組壓差，水柱的液面差約是同一壓差下水銀柱的幾倍？",
      "同一組內把水柱高度換成毫米，再和毫米汞柱相比。另一組也能驗算。", estimate(25, 1, "倍", (a, b, c, d) => 10 * b / d)],
    "metal-specific-heat": [[0, 1], "哪次水的終溫較低，金屬放出的熱卻較多？",
      "看水從初溫升高了幾度。只比終溫，會漏掉兩杯水的起點不同。", qualify(0)],
    "heat-conduction": [[0, 1], "兩次導熱功率不同，一小時累計下來，B 約能多融化多少冰？",
      "比較一整小時的融冰量。再用功率差乘 3600 秒估算多傳過去的熱。", estimate(150, 5, "g", (a, b, c, d) => d - c)],
    "newton-cooling": [[1, 2], "經過 43 秒，B 這段降溫的度數是 A 的幾倍？",
      "減半的是與室溫的差。兩次都減半，降溫量的比值就是起初溫差的比值。", estimate(8, 0.25, "倍", (a, b) => b / a)],
    "four-stroke-engine": [[3, 4], "理想效率不變，B 每秒對外做的功是 A 的幾倍？",
      "四行程每兩圈作功一次。轉速改變，每秒完成的循環數也跟著改變。", estimate(7, 0.25, "倍", (a, b, c, d) => d / c)],
    "brownian-diffusion": [[2, 3], "同樣經過十秒，顆粒的方均根位移較接近跟哪一項成正比？",
      "把位移比平方，看看是否和擴散係數 D 的比值相近。", select(1, "D²", "√D", "D")],
    "wave-types": [[0, 1], "兩次都是橫波。A 的質點上下振動一個週期，這段時間 B 的質點振動幾次？",
      "每前進一個波長，質點就振動一次。先求兩次的週期，再比一比。", estimate(5, 0.25, "次", (a, b, c, d) => (c / a) / (d / b))],
    "superposition": [[1], "兩波反相疊加，哪次能斷定它們的振幅相等？",
      "反相波相消後，剩下的是兩振幅差的絕對值。", qualify(0)],
    "standing-wave": [[0, 1], "兩端固定的同長弦，哪次的波長較長？",
      "相鄰節點間隔半個波長。先數出兩端之間有幾段。", compare(0)],
    "doppler": [[0, 1], "音源移動後，迎面和背後兩人聽見的頻率約差多少？",
      "用接近和遠離的讀數相減。音源靜止時，這個差值為零。", estimate(600, 10, "Hz", (a, b, c, d) => b - d)],
    "beats": [[0], "B 的合成振幅達到最大時開始計時，這算第一次。到第三次最大要幾秒？",
      "看包絡線的峰值。拍頻的倒數是相鄰兩個峰的時間差，從第一次到第三次隔了幾拍？", estimate(4, 0.25, "s", (a, b) => 2 / b)],
    "resonance-tube": [[0, 1], "用兩組共鳴資料反推，管中聲速約多少？",
      "每組分別算頻率乘波長。波長取到小數第二位，兩組會稍有出入。", estimate(500, 5, "m/s", (a, b, c, d) => (a * c + b * d) / 2)],
    "reflection-boundary": [[0, 1], "改送一個波谷，A、B 反射回來的各是波峰還是波谷？",
      "反射時相位改變 180°，位移就反向。用兩次端點的最大位移核對。", select(1, "A 谷、B 峰", "A 峰、B 谷", "兩次都是波峰", "兩次都是波谷")],
    "sound-intensity": [[0, 1], "距離連續加倍三次，聲級共下降多少？",
      "聲級是對數刻度。拿兩組分貝值相減，再看看每加倍一次約降多少。", estimate(30, 1, "dB", (a, b, c, d) => c - d)],
    "air-column-resonance": [[1, 2], "用 B 音叉，從管口量起的第二次共鳴長度約多少？",
      "第二列是還要加長的距離。從第一次共鳴長度再多走半個波長。", estimate(60, 2, "cm", (a, b, c, d) => b + d)],
    "string-wave-speed": [[0, 1], "用兩次波速與基頻推算，基頻的波長都是幾公尺？",
      "把波速除以頻率。兩端固定，弦長剛好容納半個波長。", estimate(5, 0.25, "m", (a, b, c, d) => b / d)],
    "sound-properties": [[0, 1], "哪次聲級較低，音調卻較高？",
      "聲級看分貝。在同樣的空氣中，波長越短，頻率越高。", qualify(1)],
    "echo-ultrasound": [[0, 1], "兩次回音往返的總路程差是多少？",
      "面板列出單程的障礙物距離。回音還要走一趟回來。", estimate(90, 2, "m", (a, b) => 2 * (b - a))],
    "seismic-waves": [[0, 1], "地面振幅一樣時，B 的建築振幅約為 A 的幾倍？",
      "用兩次相對反應相除。再看哪個頻率比最接近 1。", estimate(60, 2, "倍", (a, b) => b / a)],
    "seismic-triangulation": [[0, 2], "從地震發生開始算，B 站要過多久才收到 S 波？",
      "P 波先到。把 B 的 P 波走時加上兩波到時差。", estimate(420, 5, "s", (a, b, c, d, x, y) => d + y)],
    "string-harmonic-spectrum": [[0, 1], "B 的哪個諧波會和 A 的基頻重合？",
      "把 A 的基頻除以 B 的基頻，得到 B 必須取的整數倍。", select(1, "第四諧波", "第三諧波", "第二諧波")],
    "noise-barrier": [[0, 1], "模型中屏障的隔音量固定。從 A 移到 B，單靠距離又讓聲級降低多少分貝？",
      "兩次都和沒有屏障、距音源 10 m 時相比。算出兩個降幅的差，就能消去屏障的影響。", estimate(30, 1, "dB", (a, b, c, d) => d - c)],
    "resonance-tube-sound-speed": [[0], "利用兩次共鳴刻度差抵銷管口修正，聲速約為多少？",
      "把刻度差乘四，除以兩次頻率倒數的差。注意刻度有取整。", estimate(500, 10, "m/s", (a, b, c, d, x, y) => 4 * (a - b) / (1 / x - 1 / y))],
    "ripple-tank": [[1, 4], "不管起波有多快，淺水區波速約是深水區的多少？",
      "波跨過邊界時頻率不變，速度比等於波長比。兩組都驗算一次。", estimate(100, 5, "%", (a, b, c, d) => 100 * d / b)],
    "sound-interference": [[0, 5], "兩喇叭同相。麥克風從中央滑到軌道盡頭，路徑差最多約 0.79 m。哪次能遇到相消點？",
      "第一個相消點的路徑差是半個波長。把兩次的半波長各自和軌道能達到的最大路徑差相比。", qualify(1)],
    "sound-vacuum": [[4, 5], "哪次罩內傳出的聲強較大，遠處的分貝計讀數卻較低？",
      "觀察聲源和分貝計之間的距離。聲音傳得更遠，會分散到更大的面積。", qualify(1)],
    "snell": [[0], "兩次入射角都為 30°。光進入玻璃和離開玻璃時，偏離原方向的角度大小約相差幾度？",
      "各自先算折射角與 30° 相差幾度，再比較這兩個偏折角的大小。", estimate(20, 0.5, "°", (a, b) => Math.abs(Math.abs(b - 30) - Math.abs(a - 30)))],
    "mirror": [[0, 1], "鏡子焦距改變，從像距和放大率推回的物距是多少？",
      "用像距除以放大率的絕對值。負號在這裡表示像倒立。", estimate(55, 1, "cm", (a, b, c, d) => b / Math.abs(d))],
    "lens": [[0, 1], "物距與像距交換後，兩次帶正負號的放大率相乘約是多少？",
      "留意兩次的像是否倒立。把兩個帶符號的放大率相乘。", select(2, "−1", "0", "+1")],
    "lens-displacement": [[0, 1], "兩個清晰位置對應同一焦距。焦距是多少？",
      "透鏡到物體的距離是 x，像距是 D − x。將兩者相乘再除以 D。", estimate(80, 1, "cm", (a, b, c, d) => d * (b - d) / b)],
    "double-slit": [[0, 2], "延長光屏，在 B 找到右側第四級亮紋，要離中央多遠？",
      "中央是第零級。從中央到第四級要跨四個相鄰峰距。", estimate(40, 2, "mm", (a, b) => 4 * b)],
    "diffraction": [[0], "中央亮紋左右兩條第一暗紋的距離，B 比 A 多多少？",
      "表上是從中央到單側的半寬。完整寬度要把左右兩側都算進去。", estimate(30, 1, "mm", (a, b) => 2 * (b - a))],
    "polarization": [[0], "A 在 45°，B 在 135°。若把兩次的刻度角各加 15°，哪次透過的光會變亮？",
      "兩次起初一樣亮。再轉後，哪次更接近兩軸垂直的位置？哪次更接近平行？", qualify(1)],
    "dispersion": [[0, 1], "哪次 550 nm 的光在第一面的折射角較小，出射時紅光與紫光反而分得較開？",
      "看紅光和紫光的出射角差。單一波長在第一面的折射角只說明一條光路。", qualify(0)],
    "grating": [[2, 3], "B 的光屏上，把中央零級也算進去，一共看見幾條主亮紋？",
      "光屏容納的最高級次可能比理論少。左右兩側各算一次，再加上中央。", estimate(9, 1, "條", (a, b, c, d) => 2 * d + 1)],
    "critical-angle": [[0, 1], "只更換介質，反射比例下降約幾個百分點？",
      "直接用 A 的反射百分比減 B。哪一次入射角還超過臨界角？", estimate(100, 1, "百分點", (a, b, c, d) => c - d)],
    "refraction-slab": [[0, 1], "平行玻璃板加厚後，B 的側移量約為 A 的幾倍？",
      "折射角沒變，光線在玻璃中走得更長。比較厚度比與側移比。", estimate(5, 0.25, "倍", (a, b) => b / a)],
    "optical-instruments": [[0, 1], "兩支望遠鏡只換物鏡。共用的目鏡焦距是多少？",
      "把鏡筒長度換成毫米，再扣掉物鏡焦距。也能用物鏡焦距除以角放大率。", estimate(40, 1, "mm", (a, b, c, d, x, y) => 10 * d - y)],
    "malus-law": [[0, 1], "從 A 轉到 B，透射光強度剩下 A 的百分之多少？",
      "先用兩次強度相比，再看看是否接近振幅比的平方。", estimate(100, 2, "%", (a, b) => 100 * b / a)],
    "thin-film": [[0, 1], "比較兩次顯示的反射增強波長 λ，哪次更靠近可見光的藍端？",
      "越靠近藍端，波長越短。同一膜厚可以有多個干涉級次，這裡列出其中一個。", qualify(1)],
    "fizeau-light-speed": [[0, 1], "回光時輪齒恰好擋光需要轉過半個齒距。哪次更接近？",
      "分別算兩個轉動量離 0.5 個齒距多遠，再核對剩餘光量。", qualify(0)],
    "shadow-pinhole": [[0, 1], "人走遠了，光屏沒移動。從物距和成像倍率反推，針孔到光屏相距約幾公分？",
      "相似三角形給出倍率等於像距除以物距。先把公尺換成公分。", estimate(80, 1, "cm", (a, b, c, d, x, y) => 100 * y * b)],
    "rgb-color-mixing": [[0, 1], "只把綠光從零開到最強，感知亮度約增加幾個百分點？",
      "比對色碼中間的兩位，再拿 B 的亮度百分比減去 A。", estimate(100, 2, "百分點", (a, b) => b - a)],
    "fiber-optics": [[1, 2], "彎曲損耗不變，增加的光纖每公里衰減多少？",
      "把兩次總損耗的分貝差，除以多出的光纖長度。", estimate(0.4, 0.02, "dB/km", (a, b, c, d, x, y) => (b - a) / (y - x))],
    "human-eye": [[1], "物體從 A 移近到 B，像沿著光軸總共往後移動了多少？",
      "視網膜是零點。位置一前一後，用後來的值減去原來的負值。", estimate(1.5, 0.05, "mm", (a, b) => b - a)],
    "camera-exposure": [[0, 1], "快門時間相同，B 每張相片收到的光約為 A 的幾倍？",
      "比較相對曝光量。EV 每降低一級，曝光量就加倍。", estimate(10, 0.5, "倍", (a, b) => b / a)],
    "lens-combination": [[0, 1], "哪組透鏡讓平行光會聚得比較遠，總屈光度也比較小？",
      "把等效焦距換成公尺再取倒數。焦距短，屈光度就大。", qualify(1)],
    "photometry-inverse-square": [[0, 1], "把光源從 A 移到 B，要把光強加到幾倍才能維持原照度？",
      "先算照度降為幾分之一，再求補償倍數。距離比要平方。", estimate(60, 2, "倍", (a, b) => a / b)],
    "prism-spectrometer": [[0, 1], "光路對稱時，從頂角和入射角反推，兩次的最小偏向角都是幾度？",
      "對稱時，稜鏡內兩個角各等於頂角的一半。算出一面偏折多少，再把兩面的偏折加起來。", estimate(70, 2, "°", (a, b, c, d, x, y) => 2 * d - y)],
    "fresnel-diffraction": [[0, 1], "孔徑半徑從 A 增至 B。對照兩次讀數，B 的菲涅耳數約是 A 的幾倍？",
      "波長和傳播距離都固定。菲涅耳數的比值比較接近半徑比，還是圓孔面積比？", estimate(15, 0.5, "倍", (a, b) => b / a)],
    "lens-focal-measurement": [[0, 1], "兩次都能對焦，同一片透鏡的焦距約幾公分？",
      "用物距和像距的乘積除以兩者的和，再從公尺換成公分。", estimate(28, 1, "cm", (a, b, c, d, x, y) => 100 * y * b / (y + b))],
    "apparent-depth": [[0, 1], "把物體往水裡再放深 10 cm，眼睛看見它往下移多少？",
      "用兩次視深相減。折射讓視深變化比實深變化小。", estimate(15, 0.5, "cm", (a, b, c, d) => d - c)],
    "plane-mirror": [[2, 3], "B 實際用到的鏡面長度，比全身入鏡所需的少多少？",
      "先找到全身鏡的最短長度，再扣掉眼睛實際收到反射光的那一段。", estimate(50, 1, "cm", (a, b, c, d) => b - d)],
    "brewster-angle": [[3, 4], "哪次反射的光較少，反射光的偏振程度卻更高？",
      "分開比較反射率和偏振度，再想哪次入射角靠近布魯斯特角。", qualify(0)],
    "coulomb": [[0], "電荷不變，間距 r 加倍。哪一式在 A、B 最接近定值？",
      "把 B 的力分別乘以 2 和 4，看看哪個較接近 A 的力。", select(0, "Fr²", "Fr", "F/r")],
    "ohms": [[3, 0], "燈泡亮度看功率。B 的燈泡功率約為 A 的幾倍？",
      "分別計算燈泡的分壓乘電流，再把兩次功率相比。", estimate(8, 0.5, "倍", (a, b, c, d) => (b * d) / (a * c))],
    "iv-measurement": [[0, 1], "在電壓對電流圖上連起 A、B，斜率給出幾歐姆？",
      "用伏特計讀值的差除以安培計讀值的差。電源設定並非電阻兩端的讀數。", estimate(15, 0.5, "Ω", (a, b, c, d) => (d - c) / (b - a))],
    "closed-circuit-emf": [[3, 4], "給負載的功率相同，哪次電池內部消耗較少？",
      "把兩個功率分開看。內電阻相同時，內耗隨電流平方改變。", qualify(1)],
    "resistors": [[1, 2], "B 的總電流中，有多少沒有流過圖上標示的支路？",
      "進入接點和離開接點的總電流相同。扣掉已知的支路電流。", estimate(7, 0.25, "A", (a, b, c, d) => b - d)],
    "capacitor": [[0], "更換電阻後，時間常數反映出同一顆電容器的電容量約多少？",
      "用時間常數除以電阻。1 kΩ 是 1000 Ω，1 F 是 10⁶ μF。", estimate(180, 5, "μF", (a, b, c, d, x, y) => 1000 * b / y)],
    "wheatstone": [[0], "R₃ 從 A 的 6 Ω 調到 B 的 12 Ω。從檢流計讀數判斷，電流歸零時 R₃ 落在哪裡？",
      "看兩次電流的正負號。連續調整 R₃ 時，電流要變號，就必須先通過零點。", select(1, "R₃ > 12 Ω", "6 Ω < R₃ < 12 Ω", "R₃ < 6 Ω")],
    "e-deflection": [[0, 1], "把偏轉電壓反號。比較兩次電子束離開極板的位置，高度約差多少？",
      "向上為正。兩個位置在中央線的兩側，相減時保留負號。", estimate(18, 0.5, "mm", (a, b) => b - a)],
    "circuit-sandbox": [[2, 3], "電池電壓升為 1.5 倍，B 的燈泡功率約為 A 的幾倍？",
      "比較燈泡功率比，看看是否符合固定電阻下電壓比的平方。", estimate(4, 0.25, "倍", (a, b, c, d) => d / c)],
    "kirchhoff": [[0, 2], "兩次總電流不同，標示的這一條支路各分走多少比例？",
      "拿支路電流除以總電流，再看看另一支是否分到同樣的量。", estimate(100, 5, "%", (a, b, c, d) => 100 * b / d)],
    "meter-loading": [[0, 1], "真值都是 6 V。哪次接上伏特計後，少讀了超過 1 V？",
      "真值減顯示值。電表並聯時，待測電阻越大，負載效應越明顯。", qualify(1)],
    "electrostatic-shield": [[0, 1], "哪次殼外已有感應電荷，空腔中的電場仍為零？",
      "看兩排讀數。表面電荷會隨外場重新分布，抵銷空腔中的電場。", qualify(2)],
    "rl-transient": [[0, 1], "從通電到電流達最終值的 63%，哪次要等比較久？",
      "一個時間常數後，電流約到最後讀數的 63%。區分最後電流和到達速度。", qualify(1)],
    "diode-rectifier": [[0, 1], "漣波電壓占平均輸出電壓的百分比，四捨五入到整數後，哪次較高？",
      "各自計算漣波占平均電壓的百分比，取到最接近的整數百分比。", select(2, "A", "B", "取整後相同")],
    "semiconductor-led": [[0, 1], "哪次供電已超過發光二極體的導通門檻？",
      "看超過門檻的電壓是否為正。能隙對應波長不保證二極體已發光。", qualify(0)],
    "oscilloscope": [[0, 1], "若把 B 的訊號改用 A 的時間刻度顯示，每格 1 ms，橫向十格約有幾個週期？",
      "示波器會自動換檔。用 A 的一整屏時間除以 B 的週期，別直接數 B 畫面上的波峰。", estimate(22, 1, "週期", (a, b) => 10 / b)],
    "electrostatic-induction": [[0, 1], "感應電量占比相同時，哪次驗電器葉片所帶的電量較大？",
      "相同的百分比乘上不同的帶電棒電量，結果不同。再核對葉片張角。", qualify(1)],
    "electric-heating": [[0, 1], "兩次都用同一段電熱絲，從功率和電流估算電阻約多少？",
      "電熱功率是電流平方乘電阻。先把電流平方再相除。", estimate(80, 2, "Ω", (a, b, c, d) => b / d ** 2)],
    "household-circuit": [[1], "從 A 回到額定電流 B，至少得卸下約多少負載電流？",
      "先用安培數相減。負載率的百分點差和電流差單位不同。", estimate(25, 1, "A", (a, b) => a - b)],
    "rlc-resonance": [[0, 1], "共振時，哪次的共振頻率較低，感抗卻比較大？",
      "感抗取決於頻率和電感的乘積。調大電感的同時，頻率也跟著改變。", qualify(1)],
    "voltage-divider": [[0, 1], "輸入電壓加倍後，輸出仍占輸入的多少？",
      "兩個電阻的電壓相加才是輸入電壓。拿輸出電壓除以總和。", estimate(75, 1, "%", (a, b, c, d) => 100 * b / (b + d))],
    "rc-timer": [[0, 2], "若電容電壓達 8 V 就觸發，哪次取樣時已經觸發？",
      "比較電容電壓和 8 V。越接近充飽，流入電容的電流越小。", qualify(1)],
    "electrolysis": [[0, 1], "平均每流過 10²¹ 個電子，約析出多少毫克的銅？",
      "銅的質量除以電子數欄位中 10²¹ 前面的係數。兩次都可以驗算。", estimate(90, 1, "mg", (a, b, c, d) => b / d)],
    "bode-low-pass": [[1, 2], "哪次訊號只剩不到一成，且相位落後接近四分之一圈？",
      "分別用 10% 和 90° 比對兩排刻度。觀察高頻率的輸出。", qualify(1)],
    "wire-resistivity": [[0, 1], "相同截面積下，導線每多接一公尺，電阻約增加多少？",
      "電阻差除以導線長度差。兩次截面積相同，才可以直接比較。", estimate(9, 0.2, "Ω/m", (a, b, c, d, x, y) => (d - c) / (y - x))],
    "resistance-vs-temperature": [[0, 1], "溫度從 A 升到 B，金屬和熱敏電阻如何反應？",
      "沿每排單獨比較 B 和 A。兩種材料的溫度係數符號可能不同。", select(2, "一起升高", "一起降低", "一升一降")],
    "equipotential-mapping": [[0, 1], "探針位置固定，探針電位占電源電壓的比例哪次較高？",
      "分別把電位除以 6 V 和 12 V。電位變大不一定代表比例變大。", compare(2)],
    "electric-potential": [[0, 1], "保持探測電荷不動，只把 Q₁ 反號，電位能增加多少？",
      "用 B 的電位能減去 A 的負值，別把改變場源和粒子移動做功混在一起。", estimate(75, 1, "mJ", (a, b, c, d) => d - c)],
    "parallel-plate-capacitor": [[1, 4], "電壓加倍，B 儲存的能量約是 A 的幾倍？",
      "電容不變，能量等於電量乘電壓的一半。電壓和電量都會變。", estimate(7, 0.25, "倍", (a, b, c, d) => d / c)],
    "triboelectric": [[0, 1], "哪次摩擦後，布和棒上的電荷加起來仍為零？",
      "把同一次的正電與負電相加。電子從一邊轉移到另一邊。", qualify(2)],
    "current-field": [[0, 1], "哪次通電導線在羅盤處產生的磁場能超過 36 μT 的地磁水平分量？",
      "先找出磁場比值大於 1 的情況。這裡比較大小，方向仍要另外判斷。", qualify(1)],
    "lorentz": [[0, 1], "B 的電子速率約為 A 的幾倍？",
      "兩個軌道周長幾乎相同。用一圈的路程除以週期，就得到速率。", estimate(5, 0.25, "倍", (a, b, c, d) => (b * c) / (a * d))],
    "induction": [[0, 1], "若兩次都改用匝數加倍的線圈，磁鐵仍停在原處，哪次能持續產生感應電動勢？",
      "匝數會放大每匝磁通量變化的效果。先看磁鐵停住後，每匝磁通量是否仍在改變。", qualify(3)],
    "lenz": [[1, 2], "兩次都保留原本朝向線圈的磁極，只把運動方向反過來。哪次指針會偏向負側？",
      "先看原本的偏向。磁極不變時，把靠近改成遠離或反過來，磁通量的變化方向就會反轉。", qualify(2)],
    "ac-generator": [[1, 3], "在 A 的電壓波形重複一次的時間裡，哪次波形恰好重複兩次？",
      "峰值只告訴你曲線有多高。用總時間除以週期算出波形重複幾次。", qualify(1)],
    "transformer": [[0, 1], "副線圈接相同的純電阻負載，A 的輸出功率約為 B 的幾倍？",
      "模型的負載是電阻。把電壓比和電流比相乘，留意分子是 A。", estimate(25, 1, "倍", (a, b, c, d) => (a * c) / (b * d))],
    "mass-spec": [[1, 2], "加強選擇器的電場，底片上的撞擊點移了多少？",
      "走半圈後落點在入口外一個直徑。用半徑的差乘二。", estimate(35, 1, "cm", (a, b, c, d) => d - c)],
    "ampere-force": [[0, 1], "在這個方向下，電流每多 1 A，磁力會增加幾牛頓？",
      "導線方向固定，拿磁力增加量除以電流增加量。", estimate(0.25, 0.01, "N/A", (a, b, c, d, x, y) => (b - a) / (y - x))],
    "motional-emf": [[0, 2], "等速推桿時，B 所需機械功率為 A 的幾倍？",
      "用推力乘桿速。推力和速度都變成三倍，兩項都要算。", estimate(15, 0.5, "倍", (a, b, c, d, x, y) => (y * d) / (x * c))],
    "rail-rods": [[1, 2], "哪次每安培電流對導棒產生的磁力更大？",
      "把力除以電流，剩下磁場和有效棒長的乘積。", qualify(1)],
    "coil-torque": [[0, 1], "固定外磁場與線圈方向，哪一項也跟著電流成比例增加？",
      "電流決定線圈受力。穿過線圈的外加磁通量由磁場、面積和方向決定。", select(0, "力矩", "磁通量", "兩者")],
    "hall-effect": [[0, 1], "載子漂移速率每增加 1 m/s，霍爾電壓增加多少？",
      "電壓差除以漂移速率差。兩次磁場和材料寬度都固定。", estimate(6, 0.25, "mV", (a, b, c, d) => (b - a) / (d - c))],
    "current-balance": [[0, 1], "把 A 的天平歸零後再調到 B，天平約多出幾克？",
      "求出兩次讀值的差。也可用增加的磁力除以 g，再換算成克。", estimate(130, 2, "g", (a, b, c, d) => d - c)],
    "eddy-current": [[0, 1], "磁鐵移得更快，本模型的煞車功率較接近和哪一項成正比？",
      "功率等於煞車力乘速度。確認煞車力本身是否也與速度成正比。", select(2, "v", "√v", "v²")],
    "em-polarization": [[0, 1], "B 的透射強度剩約 72%，電場振幅剩下 A 的多少？",
      "拿 B 的電場振幅除以 A 的，再把比值平方，核對強度比例。", estimate(100, 5, "%", (a, b) => 100 * b / a)],
    "antenna-resonance": [[1], "依 B 的波長做一支四分之一波長天線，需要幾公分？",
      "把 B 的波長除以四，再把公尺換成公分。", estimate(13, 0.5, "cm", (a, b) => 100 * b / 4)],
    "compass-field": [[0, 1], "外加磁場由正西轉向正東，磁針北端從 A 到 B 實際轉了幾度？",
      "磁針指向合磁場。用 B 的正偏角減去 A 的負偏角。", estimate(180, 2, "°", (a, b) => b - a)],
    "electromagnet": [[0, 1], "兩種線圈都插入鐵芯，磁場約增為各自空心時的幾倍？",
      "同一匝數下分別拿有鐵芯和無鐵芯的值相除，注意小讀數的取整。", estimate(35, 1, "倍", (a, b, c, d) => b / d)],
    "dc-motor": [[1, 2], "轉速穩定後，兩次電源電壓扣掉反電動勢都剩多少？",
      "電源分別是 6 V 和 12 V。剩下的電壓推動線圈電流流過電阻。", estimate(5, 0.25, "V", (a, b, c, d, x, y) => y - d)],
    "tangent-galvanometer": [[0, 1], "以 B₁ 表示線圈磁場，θ 表示磁針偏角。哪一式在兩筆通電讀數中近似不變？",
      "線圈磁場與地磁水平分量垂直。在直角三角形中找出對邊和鄰邊的比。", select(1, "B₁ tan θ", "B₁/tan θ", "B₁/θ")],
    "cyclotron-frequency": [[0, 1], "同一動能下，比較迴旋頻率 f 和半徑 r。哪一項近似不變？",
      "同速率下，每圈周長乘上每秒圈數固定。", select(2, "f/r", "f²r", "fr")],
    "mutual-induction": [[0], "用原線圈電流的變化率和副線圈感應電壓的大小估算，兩次的互感都是幾 mH？",
      "拿電壓大小除以每秒改變的安培數，先得到 H，再乘 1000 換成 mH。", estimate(75, 1, "mH", (a, b, c, d, x, y) => 1000 * b / y)],
    "biot-savart-axis": [[0, 1], "哪個探棒位置的磁場已不到線圈中心的 2%？",
      "磁場大小用 μT，和中心相比才用百分比。先確認比較的單位。", qualify(1)],
    "solenoid-field": [[0, 1], "考慮線圈長度有限，哪次探棒的讀值比無限長理論值小？",
      "每次都在同一欄比較兩排的末幾位。導線的匝密度不變。", qualify(2)],
    "em-spectrum": [[2], "在只吸收單一光子的模型中，哪次能跨過 13.6 eV 的游離門檻？",
      "把每顆光子的能量和門檻比較，不能把不同光子的能量相加。", qualify(1)],
    "photoelectric": [[5, 0], "用同頻率的光照鈉，光強由 20% 調到 100%。哪一項也變成原來的五倍？",
      "飽和電流反映每秒收集的電荷。單顆電子能帶走多少能量，要看最大動能。", select(2, "最大動能", "兩者", "飽和時每秒收集的電子數")],
    "halflife": [[0, 2], "都從 144 顆開始，十秒後哪次預期還能留下超過四分之一？",
      "四分之一相當於兩個半衰期。比較 10 秒內各經過多少個半衰期。", qualify(1)],
    "millikan": [[3], "根據 A、B 兩次電力與重力的比值估計，同一滴油在幾伏特時會懸浮？",
      "懸浮時電力與重力之比為 1。電力和電壓成正比，把電壓除以目前比值。", estimate(600, 10, "V", (a, b, c, d, x, y) => y / b)],
    "rutherford": [[0, 1], "比較兩條軌跡，哪次粒子最接近原子核時的距離較大，散射角也較大？",
      "比較最接近時的距離和散射角。更大的核電荷會帶來更強的斥力。", qualify(1)],
    "blackbody": [[0, 1], "以絕對溫度 T 和峰值波長 λ 計算，哪一項近似不變？",
      "高溫讓峰值往短波移動，看看溫度比和波長比能否互相抵銷。", select(0, "λT", "λ/T", "λT²")],
    "radiation-shielding": [[0, 1], "從 A 加厚到 B，多放入了約幾個半值層？",
      "多出的厚度除以一個半值層的厚度。每多一層，平均計數就再減半。", estimate(8, 0.1, "層", (a, b, c, d, x, y) => (y - x) / d)],
    "cathode-ray-em": [[0, 2], "同一磁場中，電子速率改變的倍數最接近哪一項的倍數？",
      "r 是電子束的半徑。把兩次速率的比與兩次半徑的比相比。", select(1, "1/r", "r", "r²")],
    "spectroscopy": [[0, 1], "把能階差從 A 加倍，原來的光譜線約向短波端移動多少？",
      "由 A 的波長扣掉 B 的波長。頻率變兩倍時波長變一半。", estimate(900, 10, "nm", (a, b) => a - b)],
    "solar-cell": [[0, 1], "若各自穩定照射四小時，B 的太陽能板會比 A 多發多少電？",
      "把功率差換成 kW 再乘 4 小時。也可把兩筆電量直接相減。", estimate(1.2, 0.05, "kWh", (a, b, c, d) => d - c)],
    "geiger-statistics": [[2, 4], "比較這兩批樣本顯示的相對標準差，哪個百分比較大？",
      "用標準差除以平均再比百分比。樣本有限時，結果可能和預期次序不同。", select((a, b, c, d) => c > d ? 0 : c < d ? 1 : 2, "A", "B", "顯示值相同")],
    "atom-structure": [[1, 0], "只把質子數 Z 從 6 改成 20。從質量數反推，兩個假想原子核各有幾個中子？",
      "核種符號左上是質量數，左下是質子數。兩者相減可得中子數，不要扣掉電子數。", estimate(12, 1, "個", (a, b, c, d, x, y) => b - y)],
    "bohr-hydrogen": [[0, 1], "氫原子從同一高能階落下，哪次會在 400 至 700 nm 留下可見譜線？",
      "光子能量越低，波長反而越長。用波長欄位檢查是否落在指定範圍。", qualify(1)],
    "matter-wave": [[1, 3], "加速電壓從 A 的 25 V 升到 B 的 400 V，A 的條紋間距約是 B 的幾倍？",
      "動量和電壓平方根成正比，物質波波長和動量成反比。看清楚哪次在分子。", estimate(7, 0.25, "倍", (a, b, c, d) => c / d)],
    "x-ray-tube": [[1, 3], "兩次都用鉬靶（Mo）。哪次加速電壓已超過打出 K 層電子所需的門檻？",
      "電子通過 1 kV 電位差可獲得 1 keV 動能。比較加速電壓與門檻電壓，別只看光譜上的特徵波長標記。", qualify(1)],
    "mass-energy": [[2, 3], "從兩次質量差與能量的變化量估算，每 1 u 質量差約對應多少 MeV？",
      "用兩次能量讀數的差除以兩次質量差讀數的差，留意 u 和 MeV。", estimate(1400, 10, "MeV/u", (a, b, c, d) => (d - c) / (b - a))],
    "nuclear-chain-reaction": [[0], "若不另加中子源，哪次後代的平均中子數會逐代下降？",
      "從一代到下一代，平均中子數要乘上增殖因數。先和 1 比大小。", qualify(1)]
  };

  // 題目指定單位，數字取自讀數的顯示精度。含 ± 的級次表示每一側的級數。
  function amount(value) {
    return parseFloat(String(value).replace(/^±/, "").replace("−", "-"));
  }
  const decimal = n => PL.minus(String(+n.toPrecision(10)));
  const withUnit = (n, unit) => decimal(n) + (unit ? PL.unitText(unit) : "");
  function checkpoint(c, spec, i) {
    const task = probes[c.id], pair = PL.teacherPairs?.[c.id];
    if (!task || !pair || pair[1] !== i + 1 || pair[0] >= pair[1]) return;
    const [fields, question, hint, rule] = task, ref = pair[0] - 1;
    const titles = [ref, i].map((k, j) => {
      const code = (j ? "B" : "A") + " · " + (k + 1);
      if (c.id === "ballistic-pendulum") return code + " · " + withUnit(spec.items[k].value * 1000, "g");
      if (c.id === "kepler-orbits") return code + " · e=" + decimal(spec.items[k].value);
      return spec.kind === "scene" ? code : code + " · " + spec.items[k].label;
    });
    function goal(before, after) {
      const [a, b, v, w] = fields.flatMap(k => [amount(before[k]?.[1]), amount(after[k]?.[1])]);
      const n = rule.compute(a, b, v, w, spec.items[ref].value, spec.items[i].value);
      if (rule.options) return { text: rule.options[n], matches: x => x === n };
      if (!Number.isFinite(n)) return;
      const expected = Math.round(n / rule.step);
      return { text: "≈ " + withUnit(expected * rule.step, rule.unit),
        matches: x => Math.abs(Math.round(x / rule.step) - expected) <= margin(rule) };
    }
    const heading = label => {
      // 紅球上的撞球號碼和物理量的索引不同。只換顯示名，保留筆記原欄位。
      if (c.id === "collision2d" && label === c.readouts[0].label) return "白球散射角";
      if (c.id === "collision2d" && label === c.readouts[1].label) return "紅球散射角";
      const meter = c.readouts.find(r => r.label === label);
      // 比較欄保留觀測量和單位，推導公式留在完整讀數。
      if (meter && c.id === "mass-energy" && meter === c.readouts[3]) return "質量差對應的能量 E";
      if (meter && c.id === "electrostatic-shield" && meter === c.readouts[1]) return "殼外表面的感應電荷面密度";
      return meter && PL.teacherMoments.teachingName ? PL.teacherMoments.teachingName(c, meter) : label;
    };
    return { id: c.id, fields, question, hint, rule, ref, goal, titles, heading };
  }
  // 讀數受取整影響。刻度密集時讓出一格，保留手指操作的餘裕。
  const margin = rule => rule.max / rule.step >= 24 ? 1 : 0;

  // 只有題目中的實際門檻才畫刻線。鍵是實驗，內層按顯示列排列。
  const guides = {
    "incline-friction-coefficient": [30],
    "resonance": [1.5], "resonance-phase-lag": [180, 1],
    "wall-friction": [, 21.6], "atwood": [, 20], "truss-bridge": [500, 500],
    "water-rocket": [, 1], "vertical-circle": [70], "fizeau-light-speed": [, 0.5],
    "em-spectrum": [13.6], "rc-timer": [8], "bode-low-pass": [10, 90],
    "current-field": [36, 1], "biot-savart-axis": [, 2], "halflife": [, 36],
    "nuclear-chain-reaction": [1], "bohr-hydrogen": [, [400, 700]]
  };
  // 用表上的 0.01 mm 為一格，判定和繪圖都包含剛好落在端點的情況。
  const referenceLength = 100.05;
  function lengthBand(mean, u) {
    const centre = Math.round(mean * 100), spread = Math.round(u * 100);
    return [centre - spread, centre + spread];
  }
  function coversLength(mean, u) {
    const [lo, hi] = lengthBand(mean, u), ref = Math.round(referenceLength * 100);
    return lo <= ref && ref <= hi;
  }
  // 粗尺和細尺共用放大的數線。將約 100 mm 的平均值和約 0.04 mm 的 u
  // 各從零畫長條，手機上連最寬的不確定度都可能不到一像素。
  function lengthIntervals(parent, fields, before, after) {
    const [x, u] = fields, ref = Math.round(referenceLength * 100);
    const rows = [before, after].map(cells => {
      if (!cells) return;
      const mean = amount(cells[x]?.[1]), spread = amount(cells[u]?.[1]);
      if (!Number.isFinite(mean) || !Number.isFinite(spread) || spread < 0) return;
      const [lo, hi] = lengthBand(mean, spread);
      return { lo, hi, value: mean.toFixed(2) + " ± " + spread.toFixed(2) };
    });
    const ready = rows.filter(Boolean);
    const min = Math.min(ref, ...ready.map(q => q.lo)), max = Math.max(ref, ...ready.map(q => q.hi));
    const pos = n => 4 + 92 * (n - min) / Math.max(1, max - min);
    const row = el("div", "study-meter", parent);
    const title = el("div", "study-label", row);
    say("b", null, title, "平均值 ± u（mm）");
    say("span", "study-mark-name", title, withUnit(referenceLength, "mm"));
    rows.forEach((q, k) => {
      const line = el("div", "study-line", row);
      say("b", null, line, k ? "B" : "A");
      const track = el("span", "study-track", line);
      track.setAttribute("aria-hidden", "true");
      if (q) {
        track.classList.add("has-reading");
        track.style.setProperty("--study-zero", pos((q.lo + q.hi) / 2) + "%");
        track.style.setProperty("--study-start", pos(q.lo) + "%");
        track.style.setProperty("--study-width", (pos(q.hi) - pos(q.lo)) + "%");
        el("i", "study-mark", track).style.left = pos(ref) + "%";
      }
      say("span", "study-value", line, q ? q.value : k && !after ? "待測" : "—");
    });
  }

  // 一組量的兩次量測必定同尺。若第二組也有相同單位，兩排共用零點和上限，
  // 例如兩車的帶號速度、靜摩擦力與上限、週期與兩次通過時刻。
  function bars(parent, task, before, after) {
    const { fields, id, heading } = task;
    parent.replaceChildren();
    if (id === "measurement-error") return lengthIntervals(parent, fields, before, after);
    const scales = new Map();
    const rows = fields.map((index, j) => {
      const left = before[index], right = after?.[index];
      const values = [amount(left?.[1]), amount(right?.[1])];
      const text = Number.isFinite(values[0]) ? left[1] : right?.[1];
      const suffix = Number.isFinite(amount(text)) ? text.replace(/^[±+−-]?(?:\d+(?:\.\d*)?|\.\d+)/, "").trim() : "";
      const key = suffix || j;
      if (!scales.has(key)) scales.set(key, { size: suffix === "%" ? 100 : 0, signed: false });
      const range = scales.get(key);
      const guide = guides[id]?.[j], marks = guide ? [].concat(guide) : [];
      for (const n of [...values, ...marks]) {
        if (!Number.isFinite(n)) continue;
        range.size = Math.max(range.size, Math.abs(n));
        if (n < 0) range.signed = true;
      }
      return { index, left, right, values, range, marks, suffix };
    });
    for (const { left, right, values, range, marks, suffix } of rows) {
      if (!left) continue;
      const row = el("div", "study-meter", parent);
      const label = right?.[0] || left[0];
      const title = el("div", "study-label", row);
      PL.subscripts?.(say("b", null, title, heading(label)));
      const zero = range.signed ? 50 : 0;
      const pos = n => zero + n / (range.size || 1) * (100 - zero);
      if (marks.length) say("span", "study-mark-name", title, marks.map(decimal).join("–") + PL.unitText(suffix));
      if (!values.some(Number.isFinite) && right) row.classList.add("is-text");
      for (const [k, side] of ["A", "B"].entries()) {
        const cell = k ? right : left, value = values[k];
        const line = el("div", "study-line", row);
        say("b", null, line, side);
        const track = el("span", "study-track", line);
        track.setAttribute("aria-hidden", "true");
        if (Number.isFinite(value)) {
          const end = pos(value);
          track.classList.add("has-reading");
          track.style.setProperty("--study-zero", zero + "%");
          track.style.setProperty("--study-start", Math.min(zero, end) + "%");
          track.style.setProperty("--study-width", Math.abs(end - zero) + "%");
          for (const n of marks) el("i", "study-mark", track).style.left = pos(n) + "%";
        }
        say("span", "study-value", line, cell ? cell[1] : "待測");
      }
    }
  }

  function scale(parent, cls, label, min, max, step, value) {
    const input = el("input", cls, parent);
    input.type = "range"; input.min = String(min); input.max = String(max);
    input.step = String(step); input.value = String(value);
    input.setAttribute("aria-label", label);
    return input;
  }
  // Only the mounted lab holds image data. The saved notebook still has
  // just the measured values, any original random samples and the notes.
  function canInspect() {
    return typeof HTMLDialogElement !== "undefined" && HTMLDialogElement.prototype.showModal;
  }
  function still(c) {
    const view = c.canvases?.find(cv => cv.isStage);
    const image = view?.canvas;
    if (!image?.width || !image.height || !image.isConnected) return null;
    const factor = Math.min(1, 1600 / image.width, 1000 / image.height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * factor));
    canvas.height = Math.max(1, Math.round(image.height * factor));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = getComputedStyle(image).backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return { canvas, key: [view.W, view.H, view.zoom, document.documentElement.dataset.theme, ctx.fillStyle].join("/") };
  }
  function inspectPair(parent, labels, photos, caption) {
    const panel = el("dialog", "study-compare", parent);
    panel.setAttribute("aria-label", "比較兩次畫面");
    const title = el("div", "study-compare-top", panel);
    say("strong", null, title, "平面定格對照");
    const close = btn(title, "study-close", "關閉", () => panel.close());
    close.autofocus = true;
    const body = el("div", "study-compare-content", panel);
    const group = el("div", "study-frame-picks", body);
    const split = photos[0].key === photos[1].key;
    const both = btn(group, "study-frame-pair", "兩張", () => set(null));
    const cut = split && btn(group, "study-frame-split", "分界", () => set(50));
    const blend = split && btn(group, "study-frame-blend", "疊圖", () => set(50, true));
    const tabs = labels.map((label, i) => {
      const b = btn(group, "study-frame-tab", i ? "B" : "A", () => set(i ? 0 : 100));
      b.setAttribute("aria-label", "放大" + " " + label);
      return b;
    });
    const titles = el("div", "study-pair", body);
    const frame = el("div", "study-frame", body);
    const cards = labels.map((label, i) => {
      PL.subscripts?.(say("b", null, titles, label));
      const card = el("div", "study-still", frame);
      PL.subscripts?.(say("b", null, card, label));
      photos[i].canvas.setAttribute("aria-hidden", "true");
      card.appendChild(photos[i].canvas);
      return card;
    });
    const edge = split && el("span", "study-edge", frame);
    if (edge) edge.setAttribute("aria-hidden", "true");
    const ruler = split && scale(frame, "study-curtain", "比較分界，向右看更多 A，向左看更多 B", 0, 100, 1, 50);
    const mix = split && scale(body, "study-fade", "調整兩張圖的透明度，向右讓 A 更清楚", 0, 100, 1, 50);
    const tip = say("p", "study-frame-tip", body, "");
    function set(n, fading = false) {
      const paired = n === null, middle = !paired && n > 0 && n < 100;
      const source = photos[n === 0 ? 1 : 0].canvas;
      frame.style.setProperty("--ratio", source.width / source.height);
      frame.style.setProperty("--split", (n ?? 50) + "%");
      frame.classList.toggle("is-together", paired);
      frame.classList.toggle("is-blend", fading);
      frame.style.setProperty("--opacity", fading ? n / 100 : 1);
      titles.hidden = paired;
      both.setAttribute("aria-pressed", String(paired));
      tabs[0].setAttribute("aria-pressed", String(!fading && n === 100));
      tabs[1].setAttribute("aria-pressed", String(!fading && n === 0));
      cards[0].hidden = n === 0;
      cards[1].hidden = n === 100;
      if (ruler) {
        cut.setAttribute("aria-pressed", String(!fading && middle));
        blend.setAttribute("aria-pressed", String(fading));
        edge.hidden = !middle || fading;
        ruler.hidden = paired || fading;
        mix.hidden = !fading;
        const active = fading ? mix : ruler;
        active.value = String(n ?? 50);
        active.setAttribute("aria-valuetext", "A " + (n ?? 50) + "% · B " + (100 - (n ?? 50)) + "%");
      }
      tip.textContent = fading ? mix.getAttribute("aria-valuetext") :
        paired ? "點 A 或 B 放大單張。" : split ?
        "左右拖動分界，或點 A、B 看整張。" : "畫面比例或配色不同。點 A、B 切換整張。";
    }
    if (ruler) ruler.addEventListener("input", () => set(+ruler.value));
    if (mix) mix.addEventListener("input", () => set(+mix.value, true));
    set(null);
    caption(body);
    panel.addEventListener("close", () => panel.remove(), { once: true });
    panel.showModal();
  }
  function investigation(parent, task, baseline, report, c, firstFrame) {
    const { question, hint, rule, titles } = task;
    const box = el("div", "study-focus", parent);
    const head = el("div", "study-pair", box);
    for (const title of titles) PL.subscripts?.(say("b", null, head, title));
    const axes = el("div", "study-meters", box);
    let currentFrame;
    const inspect = btn(box, "study-open", "比較兩次畫面", () => {
      if (currentFrame) inspectPair(box, task.titles, [currentFrame.origin, currentFrame.image], body => {
        const meters = el("div", "study-meters", body);
        bars(meters, task, baseline.cells, currentFrame.cells);
        PL.subscripts?.(say("p", "study-frame-question", body, task.question));
      });
    });
    inspect.setAttribute("aria-haspopup", "dialog");
    inspect.hidden = true;
    const prompt = say("p", "study-question", box, question);
    PL.subscripts?.(prompt);
    const ask = el("div", "study-ask", box);
    const cue = el("span", null, ask);
    const controls = el("div", "study-controls", box);
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", question);
    let result, response, checked = false;
    function refresh() {
      const ready = response != null, ok = !!(result && ready && checked && result.matches(response));
      box.classList.toggle("is-solved", ok);
      cue.textContent = result ? rule.options ? "比對後選一項" : "讀圖估算" :
        ready ? "預測已選，請量測 B" : "先預測，也可以先量測";
      const msg = !result || !ready || !checked ? "" :
        (ok ? "✓ " + result.text + " · " : "再看一次讀數。") + hint;
      report(ok, msg);
    }
    if (rule.options) {
      controls.classList.add("study-options");
      if (rule.options.length === 4 || rule.options.some(s => s.length > 7)) controls.classList.add("is-wide");
      if (rule.options.some(s => s.length > 12)) controls.classList.add("is-long");
      rule.options.forEach((label, k) => {
        const choice = btn(controls, "study-choice", label, () => {
          response = k; checked = true;
          for (const b of controls.children) b.setAttribute("aria-pressed", String(b === choice));
          refresh();
        });
        choice.setAttribute("aria-pressed", "false");
      });
    } else {
      const { max, step, unit } = rule;
      controls.classList.add("study-slider");
      const out = el("span", "study-estimate-value", ask);
      const nudge = dir => {
        const val = Math.max(0, Math.min(max, +dial.value + dir * step));
        dial.value = decimal(val);
        read(true);
      };
      btn(controls, "study-minus", "−", () => nudge(-1)).setAttribute("aria-label", "估計值減一格");
      const dial = scale(controls, "study-estimate", question, 0, max, step, 0);
      btn(controls, "study-plus", "+", () => nudge(1)).setAttribute("aria-label", "估計值加一格");
      const ticks = el("div", "study-ticks", box);
      say("span", null, ticks, "0");
      say("span", null, ticks, (margin(rule) ? "容許 ±1 格" : "取最接近的刻度") + " · " + withUnit(step, unit));
      say("span", null, ticks, decimal(max));
      function read(commit) {
        response = +dial.value;
        checked = commit;
        out.textContent = withUnit(response, unit);
        dial.setAttribute("aria-valuetext", out.textContent);
        refresh();
      }
      out.textContent = withUnit(0, unit);
      dial.setAttribute("aria-valuetext", out.textContent);
      dial.addEventListener("input", () => read(false));
      dial.addEventListener("change", () => read(true));
    }
    return row => {
      currentFrame = null;
      const origin = firstFrame();
      if (origin && row && canInspect()) {
        const image = still(c);
        if (image) currentFrame = { origin, image, cells: row.cells };
      }
      inspect.hidden = !currentFrame;
      bars(axes, task, baseline.cells, row?.cells);
      result = row && task.goal(baseline.cells, row.cells);
      // 測量前的預測可在第一次讀圖時直接驗算。量完再作答則等放開滑桿才評量。
      checked = true;
      refresh();
    };
  }

  // 同一刻度直接連到模型。可跳到指定值，也可拖到兩次之間；只有教案的目標值能入筆記。
  // 抽樣型不隨每一格重抽，成組改變的條件不插值。時間型只走過模型實作的已解鎖節點。
  function sweep(parent, c, spec, i, move) {
    const { kind, items } = spec;
    if (c.api?.sampleBatch || (!i && kind !== "compare") || c.id === "double-slit") return;
    const scene = kind === "scene", time = kind === "time";
    const item = items[i];
    let key, target = i, min = 0, max = i, step = 1, start = i - 1, title = "已開放的時刻";
    let label = n => items[n].label, trial = n => [n, items[n]];
    if (!time) {
      const prev = items[i - 1];
      const changed = scene && item.values.map((v, k) => v === prev.values[k] ? -1 : k).filter(k => k >= 0);
      if (scene && changed.length !== 1) return;
      key = changed && changed[0];
      const state = scene ? c.states[key] : item.state;
      if (state.kind !== "number") return;
      const instrument = c.sliders[c.states.filter(s => s.kind === "number").indexOf(state)];
      if (!instrument || instrument.named) return;
      const samples = scene ? [prev.values[key], item.values[key]] : items.map(m => m.value);
      min = Math.min(...samples); max = Math.max(...samples); step = instrument.step;
      if (!Number.isFinite(min + max + step) || step <= 0 || max - min <= step) return;
      start = state.get();
      target = scene ? item.values[key] : item.value;
      title = scene ? instrument.label : spec.title;
      label = n => PL.minus(PL.fmt(n, instrument.digits)) + PL.unitText(instrument.unit);
      trial = n => {
        const target = samples.findIndex(v => Math.abs(n - v) < step * 1e-5);
        if (target >= 0) {
          const j = scene ? i - 1 + target : target;
          return [j, items[j]];
        }
        if (!scene) return [-1, { state, value: n }];
        const values = item.values.slice(); values[key] = n;
        return [-1, { values }];
      };
    }
    const block = el("div", "study-sweep", parent);
    const top = el("div", "study-live", block);
    const instruction = time ? "切換時刻" : "拖動試量";
    say("span", null, top, instruction);
    const out = el("b", null, top);
    const track = el("div", "study-sweep-track", block);
    const marker = el("span", "study-destination", track);
    marker.style.left = "calc(12px + " + (target - min) / (max - min) + " * (100% - 24px))";
    marker.setAttribute("aria-hidden", "true");
    const slider = scale(track, "study-range", title, min, max, step, start);
    function update(n) {
      const within = n >= min && n <= max;
      out.textContent = within ? label(n) : "尚未調整";
      block.classList.toggle("at-target", Math.abs(n - target) < step * 1e-5);
      slider.value = String(n);
      slider.setAttribute("aria-valuetext", out.textContent);
    }
    update(start);
    slider.addEventListener("input", () => {
      const n = +slider.value;
      const [j, choice] = trial(n);
      move(j, choice);
    });
    return (j, picked) => {
      if (scene && j === i) block.hidden = true;
      else update(time ? j : scene ? picked.values[key] : picked.value);
    };
  }

  // 雙縫用儀器自己的強度函式和小角近似刻度。四次都固定顯示光屏中央 ±6 mm，
  // 改變屏距或縫距時不跟著縮放。亮紋中心跟主圖右側的藍色刻度對齊。
  function fringeRuler(state, parent, first, onMeasure, reference) {
    const { dx, at, peak, detect, mode } = state;
    const interference = mode === "double" && !detect;
    const x = mm => 150 + 20 * mm, y = mm => 72 - 48 * at(mm) / peak;
    const fmt = mm => PL.minus(String(+mm.toFixed(3)));
    const ruler = el("div", "explore-ruler", parent);
    const label = "光屏位置（mm）";
    say("p", "explore-axis-title", ruler, label);
    const plot = el("div", "explore-profile", ruler);
    plot.setAttribute("role", interference ? "group" : "img");
    plot.setAttribute("aria-label", interference ? "選兩個亮峰量距離，方向鍵可移動。" : "光強度由中央向兩側平滑下降。");
    function svgNode(tag, host, attributes) {
      const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
      for (const [k, v] of Object.entries(attributes)) n.setAttribute(k, v);
      return host.appendChild(n);
    }
    const svg = svgNode("svg", plot, { viewBox: "0 0 300 80", preserveAspectRatio: "none", "aria-hidden": "true" });
    const axis = el("div", "explore-axis", ruler);
    axis.setAttribute("aria-hidden", "true");
    for (let mm = -6; mm <= 6; mm += 3) {
      say("span", null, axis, fmt(mm));
      svgNode("path", svg, { d: "M" + x(mm) + " 16V78", class: "explore-tick" });
    }
    if (reference) {
      const overlay = svgNode("polyline", svg, { points: reference, class: "study-reference" });
      const compare = btn(ruler, "study-overlay", "疊上前一次的峰形（各自歸一）", () => {
        const enabled = compare.getAttribute("aria-pressed") !== "true";
        compare.setAttribute("aria-pressed", String(enabled));
        overlay.setAttribute("visibility", enabled ? "visible" : "hidden");
      });
      compare.setAttribute("aria-pressed", "false");
      overlay.setAttribute("visibility", "hidden");
    }
    const points = Array.from({ length: 241 }, (_, i) => (30 + i) + "," + y((i - 120) / 20).toFixed(2));
    svgNode("polyline", svg, { points: points.join(" "), class: "explore-curve" });
    const spanLabel = "圖上間距（mm）";
    if (!interference) {
      onMeasure([spanLabel, "—"]);  // 開啟路徑偵測後沒有干涉條紋，不能留下上次的游標。
      return;
    }
    const bracket = svgNode("path", svg, { class: "explore-bracket" });
    const hint = el("p", "explore-span", ruler);
    hint.setAttribute("role", "status"); hint.setAttribute("aria-atomic", "true");
    const limit = Math.floor(6 / dx + 1e-8), peaks = [];
    // 第一次自己找兩點，換條件後先框出中央到右鄰的間距，仍可自由改量多個間距。
    let chosen = first ? [] : [0, 1];
    function draw() {
      peaks.forEach((b, j) => b.setAttribute("aria-pressed", String(chosen.includes(j - limit))));
      if (chosen.length < 2) {
        bracket.removeAttribute("d");
        hint.textContent = chosen.length ? "再選一個不同的亮峰。" : "點選兩個亮峰，量出它們的距離。";
        onMeasure(null);
        return;
      }
      const [lo, hi] = chosen.slice().sort((a, b) => a - b);
      const gaps = hi - lo, span = fmt(gaps * dx);
      let d = "M" + x(lo * dx) + " 18V8H" + x(hi * dx) + "V18";
      for (let n = lo + 1; n < hi; n++) d += "M" + x(n * dx) + " 8v5";
      bracket.setAttribute("d", d);
      hint.textContent = fmt(lo * dx) + " → " + fmt(hi * dx) + " mm · " + span + " mm" +
        (gaps > 1 ? " 跨 " + gaps + " 個間距" : "（相鄰亮峰）");
      onMeasure([spanLabel, span + " ÷ " + gaps + " = " + fmt(dx)]);
    }
    function activate(index) {
      peaks.forEach((b, j) => { b.tabIndex = j === index ? 0 : -1; });
    }
    for (let n = -limit; n <= limit; n++) {
      const mm = n * dx;
      const b = btn(plot, "explore-peak", "", () => {
        chosen = chosen.includes(n) ? chosen.filter(k => k !== n) : chosen.slice(-1).concat(n);
        activate(n + limit); draw();
      });
      b.setAttribute("aria-label", "亮峰 " + fmt(mm) + " mm");
      b.style.left = x(mm) / 3 + "%";
      b.style.width = Math.min(20, 20 * dx / 3) + "%";
      b.style.setProperty("--peak-y", y(mm) / 0.8 + "%");
      b.addEventListener("keydown", e => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        const positions = { ArrowLeft: n - 1, ArrowRight: n + 1, Home: -limit, End: limit };
        if (!Object.hasOwn(positions, e.key)) return;
        e.preventDefault(); e.stopPropagation();
        const j = Math.max(-limit, Math.min(limit, positions[e.key])) + limit;
        activate(j); peaks[j].focus();
      });
      peaks.push(b);
    }
    activate(limit); draw();
  }

  function mount(c, spec, ui) {
    const { card, store, bookKey, exit } = ui, { items, kind } = spec;
    const questions = PL.teacherQuestions[c.id], check = PL.exploreChecks[c.id], total = items.length;
    const saved = store.object(bookKey), empty = () => ({ rev: 1, at: 0, solved: false, rows: [] });
    let book = window.PhysicsLabSafe.saveEntryOk(bookKey, JSON.stringify(saved)) && saved.rows.length <= total &&
      (!saved.solved || saved.rows.length === total) ? saved : empty();
    let version = store.raw(bookKey);
    function save() {
      // 舊分頁繼續做時保留本頁內容，但不可覆蓋另一頁剛寫入的觀察。
      if (store.raw(bookKey) !== version) {
        const warning = card.parentNode.querySelector(".path-warning");
        if (!warning.querySelector(".explore-conflict")) {
          warning.textContent = "另一個分頁已更新筆記。本頁暫停儲存，請先複製要保留的內容。";
          btn(warning, "path-link explore-conflict", "載入最新筆記", () => location.reload());
        }
        return;
      }
      ui.write(bookKey, book);
      version = store.raw(bookKey);
    }
    const go = at => { book.at = at; save(); render(true); };
    let current, pair;
    const frames = new WeakMap();
    const pick = (i, item = items[i]) => {
      const samples = apply(c, item, book.rows[i]?.samples);
      current = { i, item, samples };
      return { cells: snapshot(c, spec), samples, note: "" };
    };
    const comparing = kind === "compare";
    function reading(parent, a, b, headings) {
      const table = el("table", "explore-table", parent), head = el("tr", null, el("thead", null, table));
      const titles = headings || (a ? ["前一次", "這一次"] : ["這一次"]);
      for (const label of ["觀察量", ...titles]) say("th", null, head, label).scope = "col";
      const tbody = el("tbody", null, table);
      // 舊筆記可能少了後來新增的觀察量，或在另一個語系寫入。找不到同名欄位就不判定變化。
      const rest = a ? a.slice() : [], same = [];
      let different = 0;
      function line(label, before, value) {
        const tr = el("tr", null, tbody);
        say("th", null, tr, label).scope = "row";
        if (a) say("td", null, tr, before ?? "—");
        const comparable = before != null && value != null;
        const changed = comparable && before !== value;
        if (changed) different++;
        else if (comparable) same.push(tr);
        say("td", changed ? "is-changed" : null, tr, value ?? "—");
      }
      b.forEach(([label, value]) => {
        const index = rest.findIndex(cell => cell[0] === label);
        line(label, index < 0 ? null : rest.splice(index, 1)[0][1], value);
      });
      if (headings) for (const [label, value] of rest) line(label, value, null);
      PL.subscripts?.(table);
      return { same, different };
    }

    // 回看用自己的選取位置。book.at、未記錄的試選、挑戰選項與提示全部留在原處。
    function notes(panel, task, track, tag) {
      const count = book.rows.length;
      if (!count) return;
      const two = count > 1;
      // Compare the student's own records. Never insert a teacher example
      // in place of a measurement the student has not made yet.
      const focus = count===total && PL.teacherPairs?.[c.id];
      const recommended = focus && [focus[0]-1,focus[1]-1];
      if (pair?.count !== count) pair = { count, indices: recommended ? recommended.slice() : two ? [0, count - 1] : [0] };
      const ids = pair.indices;
      const details = el("details", "explore-notes explore-nav");
      panel.insertBefore(details, task);
      const summary = el("summary", null, details);
      say("span", null, summary, "探索筆記" + " · " + count + " / " + total);
      const action = say("span", "explore-summary-action", summary, two ? "比較讀數" : "回看讀數");
      const body = el("div", "explore-evidence", details);
      const lead = focus && el("div","explore-focus",body);
      const question = focus && say("p", null, lead, focus[2]);
      const suggest = focus && btn(lead,"explore-nav","回到建議的兩筆",()=>{
        ids.splice(0,2,...recommended);
        onlyChanges = false;
        refresh();
        if (replay >= 0) show(slots[replay].button.disabled ? -1 : replay);
        slots[0].select.focus({preventScroll:true});
      });
      const controls = el("div", "explore-pair", body);
      const slots = [], model = ["A", "B"];
      const title = tag.textContent, back = book.at === total ? "回到挑戰" : "回到這一步";
      const prompt = panel.querySelector(".path-title"), original = prompt.textContent;
      let replay = -1, onlyChanges = false;
      const label = i => (i + 1) + " · " + items[i].label;
      // 手機的置頂儀器會遮掉近半個畫面。展開時讓選單緊接儀器，收合再回原題。
      function bring(target) {
        const visual = c.root.querySelector(".sim-visual-panel"), style = visual && getComputedStyle(visual);
        if (details.open && style?.position === "sticky" && visual.getBoundingClientRect().right > summary.getBoundingClientRect().left) {
          const top = parseFloat(style.top) + visual.offsetHeight + 8;
          window.scrollBy({ top: summary.getBoundingClientRect().top - top, behavior: "instant" });
        } else ui.turn();
        target.focus({ preventScroll: true });
      }
      function show(side) {
        const i = ids[side];
        replay = side;
        // 重現時沿用當時的樣本。離開回看時，連尚未寫入筆記的抽樣也必須還原。
        if (side >= 0) apply(c, items[i], book.rows[i].samples);
        else if (current) apply(c, current.item, current.samples);
        slots.forEach((s, k) => s.button.setAttribute("aria-pressed", String(k === side)));
        Array.from(track.children).forEach((b, j) => {
          if (j === (side < 0 ? book.at : i)) b.setAttribute("aria-current", "step");
          else b.removeAttribute("aria-current");
        });
        tag.textContent = side < 0 ? title : "模型回看" + " · " + model[side] + " · " + label(i);
        if (book.at !== total) prompt.textContent = side < 0 ? original : questions[i + 1];
        task.hidden = side >= 0 || (two && details.open);
      }
      ids.forEach((_, side) => {
        const group = el("div", "explore-slot", controls);
        const field = el("label", "explore-field", group);
        say("b", null, field, model[side]);
        const name = el("span", null, field);
        let select;
        if (two) {
          select = el("select", "explore-select", field);
          select.setAttribute("aria-label", "選擇觀察紀錄" + " " + model[side]);
          book.rows.forEach((row, i) => { say("option", null, select, label(i)).value = String(i); });
          select.addEventListener("change", () => {
            const i = Number(select.value), other = 1 - side;
            if (i === ids[other]) ids[other] = ids[side];
            ids[side] = i;
            refresh();
            if (replay >= 0) show(slots[replay].button.disabled ? -1 : replay);
          });
        }
        const button = btn(group, "explore-replay", "看模型" + " " + model[side], () => {
          show(side);
          bring(button);
        });
        button.setAttribute("aria-pressed", "false");
        slots.push({ name, select, button });
      });
      // Restore missing diagrams after a reload using only recorded settings
      // and samples. Leave both the live trial and the replay selection intact.
      const inspect = two && canInspect() && btn(body, "explore-frames", "比較兩次畫面", () => {
        const rows = ids.map(i => book.rows[i]);
        if (slots.some(s => s.button.disabled) || !current) return;
        const previous = replay < 0 ? current : { item: items[ids[replay]], samples: rows[replay].samples };
        let restore = false;
        try {
          rows.forEach((row, k) => {
            if (frames.has(row)) return;
            restore = true;
            apply(c, items[ids[k]], row.samples);
            const image = still(c);
            if (image) frames.set(row, { ...image, rebuilt: true });
          });
        } finally {
          if (restore) apply(c, previous.item, previous.samples);
        }
        const photos = rows.map(row => frames.get(row));
        if (!photos.every(Boolean)) { inspect.hidden = true; return; }
        const labels = ids.map((i, k) => model[k] + " · " + label(i));
        inspectPair(body, labels, photos, content => {
          if (photos.some(image => image.rebuilt)) say("p", "study-frame-tip", content, "依筆記中保存的設定重現畫面，表格保留原讀數。");
          reading(content, rows[0].cells, rows[1].cells, ids.map((i, k) => model[k] + " · " + (i + 1)));
        });
      });
      if (inspect) inspect.setAttribute("aria-haspopup", "dialog");
      const status = el("div", "explore-differences", body);
      const result = el("span", null, status); result.setAttribute("role", "status");
      const filter = el("label", "explore-filter", status);
      const check = el("input", null, filter); check.type = "checkbox";
      say("span", null, filter, "只看差異");
      const data = el("div", "explore-evidence-data", body);
      let same = [];
      function refresh() {
        data.replaceChildren();
        if (focus) {
          suggest.hidden = recommended.every(i=>ids.includes(i));
          question.hidden = !suggest.hidden;
        }
        const rows = ids.map(i => book.rows[i]);
        slots.forEach(({ name, select, button }, side) => {
          name.textContent = label(ids[side]);
          if (select) select.value = String(ids[side]);
          button.setAttribute("aria-label", "看模型" + " " + model[side] + " · " + name.textContent);
          button.disabled = !!c.api?.sampleBatch && !rows[side].samples?.length;
        });
        if (inspect) inspect.hidden = slots.some(s => s.button.disabled);
        if (slots.some(s => s.button.disabled)) say("div", "explore-sample-warning", data, "舊筆記沒有原始樣本，僅顯示記錄的讀數。");
        if (kind === "compare") PL.subscripts?.(say("div", "explore-variable", data, spec.title));
        if (kind === "scene") ids.forEach((i, k) => {
          const text = conditions(items[i]);
          if (text) PL.subscripts?.(say("div", "explore-setting", data, model[k] + " · " + text));
        });
        const headers = ids.map((i, k) => model[k] + " · " + (i + 1));
        const table = reading(data, two ? rows[0].cells : null, rows[two ? 1 : 0].cells, headers);
        same = table.same;
        status.hidden = !two;
        result.textContent = table.different + same.length ?
          "讀數不同" + " · " + table.different + " / " + (table.different + same.length) : "沒有同名的觀察量";
        filter.hidden = !same.length || !table.different;
        check.checked = onlyChanges && !filter.hidden;
        same.forEach(tr => { tr.hidden = check.checked; });
        rows.forEach((row, k) => {
          if (!row.note) return;
          const block = el("div", "explore-memo", data);
          say("b", null, block, headers[k]);
          say("p", null, block, row.note);
        });
      }
      check.addEventListener("change", () => {
        onlyChanges = check.checked;
        same.forEach(tr => { tr.hidden = onlyChanges; });
      });
      btn(body, "explore-return", back, () => { details.open = false; });
      details.addEventListener("keydown", e => {
        if (e.key === "Escape" && details.open && !e.isComposing && !e.target.closest("dialog")) {
          e.preventDefault(); details.open = false;
        }
      });
      details.addEventListener("toggle", () => {
        if (card.querySelector(".explore-notes") !== details) return;
        action.textContent = details.open ? back : two ? "比較讀數" : "回看讀數";
        if (details.open) refresh();
        else if (replay >= 0) show(-1);
        task.hidden = two && details.open;
        bring(summary);
      });
    }
    // 情境名稱有時正是答案。只列儀器設定，不列「穩定靜止」等整套預設的名稱。
    function settings(item) {
      let n = 0;
      const rows = [];
      c.states.forEach((state, k) => {
        let label, format;
        if (state.kind === "number") {
          const control = c.sliders[n++];
          if (!control || (control.named && c.id !== "em-spectrum")) return;
          label = control.label;
          format = v => PL.minus(PL.fmt(v, control.digits)) + PL.unitText(control.unit);
        } else if (state.labels) {
          if (state.multi || c.id === "conveyor-friction" || c.id === "wall-friction") return;
          label = state.mode || "";
          format = v => state.labels[state.options.indexOf(String(v))];
        } else {
          label = c.id === "double-slit" ? "路徑偵測器" : c.id === "ohms" ? "保險絲" : state.mode;
          if (!label) return;
          format = v => String(v) === "1" ? "已裝上" : "未裝上";
        }
        const before = format(state.get()), after = format(item.values[k]);
        if (before && after) rows.push({ label, before, after });
      });
      return rows;
    }
    function conditions(item) {
      return settings(item).map(r => (r.label ? r.label + " " : "") + r.after).join(" · ");
    }
    function proposal(area, item) {
      const changes = settings(item).filter(r => r.before !== r.after);
      const plan = el("div", "explore-plan", area);
      let from, to;
      if (changes.length) {
        const table = el("table", "explore-settings", plan);
        const head = el("tr", null, el("thead", null, table));
        say("th", null, head, "條件").scope = "col";
        from = say("th", null, head, "目前"); from.scope = "col";
        to = say("th", null, head, "待套用"); to.scope = "col";
        const body = el("tbody", null, table);
        for (const { label, before, after } of changes) {
          const tr = el("tr", null, body);
          say("th", null, tr, label || "選項").scope = "row";
          say("td", null, tr, before);
          say("td", null, tr, after);
        }
        PL.subscripts?.(table);
      } else {
        say("p", "explore-same", plan, "沿用目前條件");
        PL.subscripts?.(say("p", null, plan, conditions(item)));
      }
      return {
        action: changes.length ? "套用這組條件" : "用目前條件量測",
        applied() {
          const details = el("details", "explore-applied");
          const summary = say("summary", null, details, changes.length ? "已套用這組條件" : "本次量測條件");
          if (from) { from.textContent = "套用前"; to.textContent = "目前"; }
          area.insertBefore(details, plan);
          plan.remove();
          details.appendChild(plan);
          return summary;
        }
      };
    }
    function investigate(panel, i) {
      const item = items[i], row = book.rows[i];
      const area = el("div", "explore-conditions", panel);
      const target = comparing ? spec.title + " → " + item.label :
        kind === "scene" && !row ? "" : item.label;
      if (target) PL.subscripts?.(say("p", "explore-target", area, target));
      if (row) {
        pick(i);
        const task = checkpoint(c, spec, i);
        const ref = task ? book.rows[task.ref] : book.rows[i - 1];
        const aligned = task?.fields.every(k => row.cells[k] && ref?.cells[k]?.[0] === row.cells[k][0]);
        if (aligned) {
          const recap = el("div", "study-recap", area);
          const head = el("div", "study-pair", recap);
          for (const title of task.titles) PL.subscripts?.(say("b", null, head, title));
          say("b", null, recap, task.question);
          const result = task.goal(ref.cells, row.cells);
          say("p", null, recap, (result ? result.text + " · " : "") + task.hint);
        }
        reading(area, ref?.cells, row.cells, task && ["A · " + (task.ref + 1), "B · " + (i + 1)]);
        if (kind !== "compare" && item.note) say("p", "explore-note", panel, item.note);
        const label = el("label", "explore-thought", panel);
        say("span", null, label, "我觀察到…（選填）");
        const note = el("input", null, label); note.type = "text"; note.maxLength = 180; note.value = row.note;
        note.addEventListener("input", () => { row.note = note.value; save(); });
        btn(panel, "btn btn-primary explore-next explore-nav", i + 1 === total ? "挑戰新情境" : "下一步", () => go(i + 1));
        return;
      }
      if (i && current?.i !== i - 1) pick(i - 1);
      const task = checkpoint(c, spec, i);
      let baseline = task && book.rows[task.ref];
      // 跨語系或量表改版，絕不拿同一欄序猜量名。用原設定與原樣本重新顯示 A，舊筆記不動。
      if (task) {
        const schema = snapshot(c, spec);
        if (!task.fields.every(k => schema[k] && baseline?.cells[k]?.[0] === schema[k][0])) {
          baseline = pick(task.ref);
          if (task.ref !== i - 1) pick(i - 1);
          say("p", "study-legacy", area, "舊筆記的欄名不同。這裡用相同設定重現 A，保留原筆記。");
        }
      }
      // A restored page can mount on a wider canvas before the study
      // layout settles. Wait until B is selected before reconstructing A.
      // Save the original recorded samples, never stretch a photograph
      // taken at another size to force the split view to line up.
      const originalFrame = task && frames.get(baseline);
      let firstFrame = originalFrame;
      function recallFirst() {
        if (!task || originalFrame || !canInspect()) return;
        if (current?.i === task.ref && current.item === items[task.ref]) {
          firstFrame = still(c);
          return;
        }
        // The caller immediately applies B. Restore A from the notebook,
        // including any random sample, without editing the saved readings.
        apply(c, items[task.ref], baseline.samples);
        firstFrame = still(c);
      }
      const fringe = () => c.id === "double-slit" && c.canvases?.find(cv => typeof cv.state?.at === "function")?.state;
      // 強度函式直接讀取當下的控制項，所以必須在切換前先取樣。
      const prior = i && fringe();
      const reference = prior && prior.peak > 0 && Array.from({ length: 241 }, (_, k) =>
        (30 + k) + "," + (72 - 48 * prior.at((k - 120) / 20) / prior.peak).toFixed(2)).join(" ");
      const plan = kind === "scene" && proposal(area, item);
      const adjust = sweep(area, c, spec, i, (j, picked) => {
        choose(j, j >= 0 && (j === i || comparing) ? buttons.children[comparing ? j : 0] : null, picked);
      });
      if (plan && adjust) {
        const head = area.querySelector(".explore-settings thead tr");
        if (head) head.children[1].textContent = "起始值";
      }
      const buttons = el("div", "explore-actions", area);
      const status = el("p", "explore-status", area); status.setAttribute("role", "status");
      const gauge = el("div", null, area);
      let trial, proved = !task;
      const record = btn(panel, "btn btn-primary explore-record", "記下讀數", () => {
        if (!trial || !proved || book.rows.length !== i) return;
        const image = canInspect() && still(c);
        if (image) frames.set(trial, image);
        book.rows.push(trial); go(i);
      });
      const ready = () => { record.hidden = !trial; record.disabled = !trial || !proved; };
      ready();
      const proof = task && el("div", "study-proof", area);
      const verdict = task && el("p", "study-verdict", area);
      if (verdict) { verdict.setAttribute("role", "status"); verdict.setAttribute("aria-atomic", "true"); }
      const compare = task && investigation(proof, task, baseline, (ok, msg) => {
        proved = ok;
        verdict.textContent = msg;
        verdict.classList.toggle("is-solved", ok);
        ready();
      }, c, () => firstFrame);
      if (compare) compare(null);
      const preview = el("div", null, area);
      function choose(j, b, picked = items[j]) {
        if (buttons.hidden) return;
        for (const option of buttons.children) option.setAttribute("aria-pressed", String(option === b));
        if (j === i) recallFirst();
        const measured = pick(j, picked);
        adjust?.(j, picked);
        function show(row) {
          preview.replaceChildren();
          trial = j === i ? row : null;
          if (compare) compare(trial);
          if (row) {
            if (trial && task) {
              const more = el("details", "study-full", preview);
              say("summary", null, more, "看完整讀數");
              reading(more, baseline.cells, row.cells, ["A · " + (task.ref + 1), "B · " + (i + 1)]);
            } else reading(preview, book.rows[i - 1]?.cells, row.cells);
          }
          ready();
        }
        if (plan && j === i) {
          buttons.hidden = true;
          const summary = plan.applied();
          ui.turn();
          summary.focus({ preventScroll: true });
        } else if (j === i && !comparing && b) b.classList.remove("btn", "btn-primary");
        const state = fringe();
        if (state && state.dx >= 1.5 && state.dx <= 6) {
          fringeRuler(state, gauge, i === 0, cell => show(cell && { ...measured, cells: [...measured.cells, cell] }), reference);
        } else {
          show(measured);
          const msg = !trial ? "試得好。再試試這一步指定的條件。" :
            task ? "已量到 B，請比對 A 和 B 的數據。" :
            i ? "和前一次比，哪些讀數變了？" : "先看清楚儀器上的讀數，再記下來。";
          if (status.textContent !== msg) status.textContent = msg;
        }
      }
      if (comparing) items.forEach((m, j) => {
        const b = btn(buttons, "explore-pick", m.label, () => choose(j, b));
      });
      else {
        const b = btn(buttons, "btn btn-primary explore-pick", kind === "time" ? "移到這一刻" : plan.action, () => choose(i, b));
      }
    }

    function transfer(panel, help) {
      const [, answer, distractor, hint] = check;
      if (book.solved) {
        say("p", "explore-success", panel, "答對了！" + answer);
        say("p", "explore-note", panel, PL.teacherSummaries[c.id]);
        btn(panel, "btn btn-primary explore-exit", "到練習", () => exit("use"));
        say("a", "path-link explore-exit", panel, "用這個實驗闖關").href = "duo/#" + encodeURIComponent(c.id);
        window.PhysicsWorkspace?.offer?.(panel,c.id);
        const restart = el("details", "explore-restart", panel);
        say("summary", null, restart, "重新探索");
        btn(restart, "path-link explore-nav", "清除這份筆記並重做", () => { book = empty(); pair = current = null; go(0); });
        return;
      }
      const choices = el("div", "explore-check", panel);
      for (const text of Math.random() < 0.5 ? [answer, distractor] : [distractor, answer]) {
        btn(choices, "explore-pick", text, () => {
          if (text !== answer) { help.textContent = hint; return; }
          book.solved = true; go(total);
        });
      }
    }
    function render(user) {
      const i = book.at;
      c.loops.forEach(l => l.stop());
      card.replaceChildren();
      const panel = el("div", "explore-panel", card);
      const tag = say("div", "path-index", panel, i < total ? "分步探索" + " · " + (i + 1) + " / " + total : "挑戰新情境");
      tag.setAttribute("aria-live", "polite");
      const track = el("div", "explore-track", panel);
      items.forEach((m, j) => {
        const b = btn(track, "explore-nav", j < book.rows.length ? "✓ " + (j + 1) : String(j + 1), () => go(j));
        b.disabled = j > book.rows.length; b.setAttribute("aria-label", (j + 1) + " · " + (kind === "scene" && !book.rows[j] ? questions[j + 1] : m.label));
        if (j === i) b.setAttribute("aria-current", "step");
      });
      say("h3", "path-title", panel, i < total ? questions[i + 1] : check[0]);
      const help = i === total && !book.solved && el("p", "explore-status", panel);
      if (help) help.setAttribute("role", "status");
      const task = el("div", "explore-task", panel);
      if (i < total) investigate(task, i);
      else { pick(total - 1); transfer(task, help); }
      notes(panel, task, track, tag);
      const mission = say("a", "path-link path-mission", panel, "專題任務 ↗");
      mission.href = "missions.html#" + c.id + "/studio"; mission.target = "_blank"; mission.rel = "noopener";
      window.PhysicsWorkspace?.bind(mission,c.id,{label:"立體實作 ↗"});
      btn(panel, "path-link explore-exit", "回到自由操作", () => exit("try"));
      if (user) ui.turn();
    }
    render(false);
  }
  PL.explore = { mount };
})();
