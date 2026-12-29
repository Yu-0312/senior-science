/* 自學探索。兩語題庫逐一對照實驗，使用實際模型和存檔把代表性課程從頭做到尾。
 * node tools/tests/explore-test.js --all 也對其餘實驗逐步取樣。 */
"use strict";
const assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { ROOT } = require("./harness.js");
const { allIds, reporter } = require("./_lib.js");
const safe = require("../../js/safe.js");
for (const file of ["teacher-index", "teacher-presets", "teacher-moments", "teacher-questions", "explore-checks", "sim-explore"]) {
  require("../../js/" + file + ".js");
}
const PL = window.PhysicsLab, ids = allIds(PL), R = reporter(), ja = {};
for (const file of ["teacher-questions", "explore-checks"]) {
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "ja/js/" + file + ".js"), "utf8"), { window: { PhysicsLab: ja } });
}
for (const lang of [PL, ja]) {
  R.section((lang === PL ? "繁中" : "日文") + "探索題與觀察步驟");
  const seen = new Set(), checks = lang.exploreChecks;
  R.ok(Object.keys(checks).length === ids.length && ids.every(id => Object.hasOwn(checks, id)), "每個實驗恰有一題");
  for (const id of ids) {
    const check = checks[id], meta = PL.teacherIndex[id], questions = lang.teacherQuestions[id];
    const steps = meta?.kind === "scene" ? PL.teacherPresets[id] : meta?.steps;
    const problems = [];
    if (!(steps?.length >= 2 && steps.length <= 12 && questions?.length === steps.length + 1 &&
          lang.teacherSummaries[id]?.trim())) problems.push("缺少觀察問題、步驟或歸納");
    if (!Array.isArray(check) || check.length !== 4 || !check.every(t => typeof t === "string" && t.trim())) {
      problems.push("題目、正解、誤解、提示須齊全");
    } else {
      const [question, right, wrong, hint] = check;
      if (!question.endsWith("？") || question.length < 10 || seen.has(question) || questions?.includes(question)) problems.push("題幹過短、重複或沿用原題");
      if (right.trim() === wrong.trim() || hint.length < 8 || hint.includes(right)) problems.push("選項相同或提示直接給答案");
      if (lang === ja && check.some((t, i) => t === PL.exploreChecks[id]?.[i])) problems.push("未翻譯");
      seen.add(question);
    }
    R.ok(!problems.length, id, problems.join("、"));
  }
}

R.section("探索筆記的匯入界線");
const key = id => "pl-path-explore-" + id;
const empty = { rev: 1, at: 0, solved: false, rows: [] };
const row = { cells: [["速率", "2 m/s"]], note: "速度變了" };
const valid = patch => safe.saveEntryOk(key("uniform-accel"), JSON.stringify({ ...empty, ...patch }));
const validRow = patch => valid({ rows: [{ ...row, ...patch }] });
R.ok(valid({}) && valid({ at: 1, rows: [row] }) && valid({ at: 12, rows: Array(12).fill(row), solved: true }), "新筆記、下一步與完成紀錄");
R.ok(validRow({ note: "字".repeat(180), cells: Array(32).fill(["量", "值".repeat(240)]), samples: Array(20).fill(0) }), "邊界長度與零計數");
R.ok(!safe.saveEntryOk(key("lens"), "{") && [
  { rev: 2 }, { at: -1 }, { at: 0.5 }, { at: 2, rows: [row] }, { solved: "false" },
  { rows: {} }, { rows: [null] }, { rows: Array(13).fill(row) }
].every(v => !valid(v)), "拒絕損壞版本、越過已記錄步驟或超過列數");
R.ok([{ note: 1 }, { note: "字".repeat(181) }, { cells: [] }, { cells: Array(33).fill(["量", "值"]) },
  { cells: [["少一欄"]] }, { cells: [[1, "值"]] }, { cells: [["量", "值".repeat(241)]] },
  { samples: "5" }, { samples: [-1] }, { samples: [null] }, { samples: [1000001] }, { samples: Array(21).fill(1) }
].every(v => !validRow(v)), "拒絕殘缺或過長的讀數、筆記與非法取樣");

R.section("實際操作、重讀筆記、挑戰新情境");
const store = safe.makeStore(() => localStorage);
let context;
PL._hooks.onBuilt(c => { context = c; });
function run(id) {
  const root = PL.el("div"), bookKey = key(id);
  root.dataset.simId = id;
  // harness 的選擇器只支援標籤與類別。保留模型真正的發射按鈕和事件。
  const query = root.querySelector.bind(root);
  root.querySelector = sel => sel === "[data-trigger]" ?
    root.querySelectorAll("button").find(b => b.dataset.trigger) || null : query(sel);
  const api = PL.get(id).build(root);
  try {
    const spec = PL.teacherMoments.plan(context), total = spec.items.length;
    assert.equal(spec.kind, PL.teacherIndex[id].kind);
    assert.equal(total + 1, PL.teacherQuestions[id].length);
    const panel = PL.el("div"), card = PL.el("div", "path-card", panel);
    PL.el("p", "path-warning", panel);
    const book = () => store.object(bookKey);
    const one = s => card.querySelector(s), all = s => card.querySelectorAll(s);
    const live = () => context.readouts.map(r => r.value);
    function toggleNotes(open) {
      const details = one(".explore-notes");
      details.open = open; details.dispatch("toggle");
    }
    function select(side, i) {
      const field = all(".explore-select")[side];
      field.value = String(i); field.dispatch("change");
    }
    const mount = () => PL.explore.mount(context, spec, { card, bookKey, store, write: store.set, turn() {}, exit() {} });
    if (id === "uniform-accel") {
      // 容器驗證不知道每一課有幾步。課內還要擋下偽造的完成狀態與過期筆記。
      for (const rows of [[row], Array(total + 1).fill(row)]) {
        store.set(bookKey, { ...empty, rows, at: rows.length, solved: true });
        mount();
        assert.ok(one(".explore-record")?.disabled && !one(".explore-success"));
      }
      store.remove(bookKey);
    }
    mount();
    for (let i = 0; i < total; i++) {
      assert.equal(one(".path-title").textContent, PL.teacherQuestions[id][i + 1]);
      const choices = all(".explore-actions button"), record = one(".explore-record");
      assert.ok(record.disabled && all(".explore-track button").every((b, j) => b.disabled === (j > i)));
      assert.ok(record.hidden, "沒有量測結果時，只強調可執行的操作");
      if (spec.kind === "scene") {
        assert.ok(one(".explore-plan") && choices[0].classList.contains("btn-primary"));
        const changes = all(".explore-settings tbody tr").map(r => r.children.map(td => td.textContent));
        assert.ok(changes.every(([, from, to]) => from && to && from !== to), "只列出要改的條件");
        if (id === "double-slit") {
          assert.equal(changes.length, [5, 1, 2, 2][i]);
          if (!i) assert.deepEqual(changes[0].slice(1), ["550 nm", "600 nm"]);
          if (i === 3) assert.deepEqual(changes.at(-1), ["路徑偵測器", "未裝上", "已裝上"]);
        }
        if (id === "newton2" && i === 1) assert.deepEqual(changes[0].slice(1), ["6 N", "12 N"]);
      }
      if (spec.kind === "compare") {
        choices[(i + 1) % total].click();
        assert.ok(record.disabled && one(".explore-table"), "可以試別的條件，還不能記下來");
      } else assert.equal(choices.length, 1);
      choices[spec.kind === "compare" ? i : 0].click();
      if (spec.kind === "scene") assert.ok(one(".explore-actions").hidden && one(".explore-applied"));
      if (id === "double-slit") {
        const peaks = all(".explore-peak");
        const bracket = all(".explore-profile path").find(n => n.getAttribute("class") === "explore-bracket");
        assert.equal(peaks.length, [5, 9, 3, 0][i], "固定刻度下的亮峰數目應隨條件改變");
        if (!i) {
          assert.ok(record.disabled && !one(".explore-table"));
          peaks[1].click(); peaks[1].click();
          assert.ok(record.disabled && !one(".explore-table"), "重選同一亮峰不能當作兩點");
          peaks[1].click(); peaks[4].click();
          assert.match(one(".explore-span").textContent, /9 mm 跨 3 個間距/);
          assert.ok(bracket.getAttribute("d"));
          peaks[4].click();
          assert.ok(record.disabled && !one(".explore-table"), "撤銷其中一個游標後，舊讀數不得寫入");
          peaks[4].click();
        }
        if (i === 3) assert.ok(!bracket, "記錄路徑後不再標出干涉峰距");
      }
      const checkpoint = PL.teacherPairs[id][1] === i + 1;
      assert.equal(!!one(".study-focus"), checkpoint, "建議對照的第二次必須用證據判斷");
      if (checkpoint) {
        const trial = book();
        assert.ok(record.disabled, "單按量測還不能寫入");
        record.click();
        assert.deepEqual(book(), trial);
        const estimate = one(".study-estimate"), answers = all(".study-choice"), solutions = [];
        const respond = x => {
          if (estimate) {
            estimate.value = String(x); estimate.dispatch("input");
            assert.ok(record.disabled, "拖曳途中不採認");
            estimate.dispatch("change");
          } else answers[x].click();
        };
        assert.ok(one(".study-meter") && (estimate || answers.length >= 3));
        const count = estimate ? Math.round(+estimate.max / +estimate.step) + 1 : answers.length;
        for (let n = 0; n < count; n++) {
          const x = estimate ? n * +estimate.step : n;
          respond(x);
          assert.ok(one(".study-verdict").textContent);
          if (!record.disabled) solutions.push(x);
        }
        assert.ok(solutions.length > 0 && solutions.length <= (estimate ? 3 : 1), "判斷要可解，不能全對");
        assert.deepEqual(book(), trial, "預測與修正不改變進度");
        respond(solutions[0]);
        if (spec.kind === "compare") {
          choices[i - 1].click();
          assert.ok(record.disabled, "條件不符，先前的判斷不能放行");
          choices[i].click();
          // 重新抽樣時，標準差的大小順序可能改變。
          if (context.api.sampleBatch && record.disabled) {
            for (const [k] of answers.entries()) { respond(k); if (!record.disabled) break; }
          }
        }
      }
      assert.ok(!record.disabled && context.loops.every(l => !l.running));
      assert.ok(!record.hidden);
      const preview = all(".explore-conditions .explore-table tbody tr").map(tr => tr.children.at(-1).textContent);
      const readings = live();
      if (i === 1) {
        const original = book();
        toggleNotes(true);
        assert.equal(one(".explore-memo p").textContent, original.rows[0].note);
        one(".explore-replay").click();
        assert.equal(one(".path-title").textContent, PL.teacherQuestions[id][1]);
        toggleNotes(false);
        assert.deepEqual(live(), readings, "回到尚未記錄的試選，包含原本那批樣本");
        assert.deepEqual(book(), original);
        assert.equal(one(".path-title").textContent, PL.teacherQuestions[id][i + 1]);
        assert.ok(!record.disabled);
      }
      record.click();
      const saved = book(), measured = saved.rows[i];
      assert.ok(safe.saveEntryOk(bookKey, store.raw(bookKey)) && saved.rows.length === i + 1 && !saved.solved);
      assert.deepEqual(measured.cells.map(pair => pair[1]), preview, "讀數與畫面相同");
      assert.doesNotMatch(JSON.stringify(measured.cells), /NaN|undefined|Infinity/);
      if (i === 0) {
        const input = one(".explore-thought input");
        input.value = "觀察 < 3 & 4"; input.dispatch("input");
        mount();
        assert.equal(one(".explore-thought input").value, input.value);
        assert.deepEqual(book().rows[0].cells, measured.cells);
      }
      if (context.api.sampleBatch) {
        assert.ok(measured.samples?.length);
        assert.deepEqual(live(), readings, "回顧時儀器必須顯示同一批抽樣結果");
        const mean = measured.samples.reduce((a, b) => a + b, 0) / measured.samples.length;
        assert.ok(Math.abs(parseFloat(measured.cells[1][1]) - mean) <= 0.051, "筆記平均值與抽樣資料相符");
      }
      one(".explore-next").click();
    }
    const { rows } = book();
    const column = i => rows.map(r => parseFloat(r.cells[i][1].replace("−", "-")));
    if (id === "uniform-accel") {
      assert.deepEqual(column(0), [0, 3, 4, 8], "取樣時刻");
      assert.deepEqual(column(2), [0, 27, 40, 112], "位移");
    }
    if (id === "impulse") assert.deepEqual(column(1), [0, 4.8, 9.6, 9.6], "施力過程的累積衝量");
    if (id === "collision2d") assert.equal(column(1)[2], 1, "接觸時兩球球心距離等於半徑和");
    if (id === "collision") {
      assert.deepEqual(column(2), [5, 5, -3.4]);
      assert.deepEqual(column(3), [-2, -2, 3.6]);
    }
    if (id === "ballistic-pendulum") assert.ok(column(1).every(h => h > 0 && h < 2));
    if (id === "gas-laws") assert.deepEqual(column(0), [750, 300, 188], "等溫壓力");
    if (id === "lens") assert.deepEqual(column(0), [24, 30, 40, -30], "實像與虛像");
    if (id === "double-slit") {
      assert.deepEqual(rows.map(r => r.cells.at(-1)[1]), ["9 ÷ 3 = 3", "1.5 ÷ 1 = 1.5", "6 ÷ 1 = 6", "—"]);
      assert.deepEqual(column(0).slice(0, 3), [3, 1.5, 6]);
    }
    if (id === "work-energy") {
      assert.deepEqual(column(0), column(1), "相同的能量不能顯示兩種四捨五入結果");
      assert.deepEqual(column(2), [0, 2.5, 4.5], "每次從靜止施力半秒，不累加上次的速度");
      assert.ok(column(0).every((w, i) => Math.abs(w - column(2)[i] ** 2) <= 0.051), "質量 2 kg，淨功等於動能變化");
    }
    if (id === "lenz") {
      assert.deepEqual(rows.map(r => r.cells[0][1][0]), ["N", "S", "S", "N"], "在磁鐵運動時取樣");
      assert.deepEqual(rows.map(r => r.cells[2][1].includes("+")), [true, false, false, true]);
    }
    const [question, right, wrong, hint] = PL.exploreChecks[id];
    assert.equal(one(".path-title").textContent, question);
    const answer = text => all(".explore-check button").find(b => b.textContent === text).click();
    answer(wrong);
    assert.ok(!book().solved && !one(".explore-success") && one(".explore-status").textContent === hint);
    const retry = book(), last = live();
    toggleNotes(true);
    const indices = () => all(".explore-select").map(s => +s.value);
    const cells = () => all(".explore-evidence-data tbody tr").map(tr => tr.children.map(td => td.textContent));
    const [a,b,prompt]=PL.teacherPairs[id],suggested=[a-1,b-1];
    assert.deepEqual(indices(),suggested,"完成量測後，以推薦的兩筆資料回答指定問題");
    const suggestion=one(".explore-focus button");
    assert.equal(one(".explore-focus p").textContent,prompt);
    for(const [k,i] of suggested.entries()) {
      assert.deepEqual(cells().map(row=>row[k+1]),rows[i].cells.map(x=>x[1]));
    }
    const third=rows.findIndex((r,i)=>!suggested.includes(i));
    if(third>=0){
      select(0,third);
      assert.ok(!suggestion.hidden && one(".explore-focus p").hidden);
      suggestion.click();
      assert.deepEqual(indices(),suggested);
      assert.ok(suggestion.hidden && !one(".explore-focus p").hidden);
    }
    select(0,0);select(1,total-1);
    assert.deepEqual(indices(), [0, total - 1], "仍然能自行選第一筆和最後一筆");
    assert.deepEqual(cells().map(x => x[2]), rows[total - 1].cells.map(x => x[1]));
    if (id === "gas-laws") {
      const filter = one(".explore-filter input");
      filter.checked = true; filter.dispatch("change");
      const visible = all(".explore-evidence-data tbody tr").filter(tr => !tr.hidden);
      assert.ok(visible.length > 0 && visible.length < cells().length && visible.every(tr => tr.querySelector(".is-changed")));
    }
    one(".explore-replay").click();
    assert.equal(one(".explore-track button").getAttribute("aria-current"), "step");
    select(1, 1); select(0, 1);
    assert.deepEqual(indices(), [1, 0], "選擇另一欄時交換，不能自己跟自己比");
    assert.equal(all(".explore-track button")[1].getAttribute("aria-current"), "step");
    assert.equal(one(".explore-memo p").textContent, rows[0].note);
    toggleNotes(false);
    assert.deepEqual(book(), retry, "回看不改寫進度或筆記");
    assert.deepEqual(live(), last);
    assert.equal(one(".explore-status").textContent, hint);
    answer(right); mount();
    assert.ok(book().solved && one(".explore-success").textContent.includes(right));
    assert.equal(one(".explore-note").textContent, PL.teacherSummaries[id]);
    assert.equal(one("a").href, "duo/#" + id);
    toggleNotes(true);
    all(".explore-replay")[1].click(); toggleNotes(false);
    assert.deepEqual(book().rows, rows);
    assert.ok(book().solved && one(".explore-success"));
    if (id === "uniform-accel") {
      const old = book();
      old.rows[0].cells = [["原有欄位", "以前的值"], ...rows[0].cells.slice(1).reverse()];
      store.set(bookKey, old);
      mount(); toggleNotes(true);
      select(0,0);select(1,total-1);
      assert.equal(cells()[0][1], "—", "新增欄位不可沿用舊資料");
      assert.equal(cells()[2][1], rows[0].cells[2][1], "欄位重排仍依同名觀察量對齊");
      assert.deepEqual(cells().at(-1), ["原有欄位", "以前的值", "—"]);
      toggleNotes(false);
    }
    one(".explore-restart button").click();
    assert.deepEqual(book(), empty);
  } finally { api.stop?.(); }
}
const sample = ["collision", "collision2d", "impulse", "ballistic-pendulum", "uniform-accel", "gas-laws", "work-energy", "lens", "lenz", "measurement-error", "geiger-statistics", "double-slit", "newton2"];
for (const id of process.argv.includes("--all") ? ids : sample) {
  try { run(id); R.ok(true, id); } catch (e) { R.ok(false, id, e.stack); }
}
R.done();
