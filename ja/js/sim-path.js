/*
 * sim-path.js — 自學版：左邊實驗台，右邊一張卡，一次只做一件事
 *
 * 量到的問題（2026-12，226 個實驗的中位數，1366×768）：自學版一頁有 6 個畫面長，
 * 第一個畫面就有 54 個可以按的東西，同一段說明重複三次；猜答案的題目排在讀數後面，
 * 再往下捲就先看到答案。東西都有用，但是同時攤開，學生不知道從哪裡開始。
 *
 * 這裡沒有拿掉任何功能，只是換成四步，一次看一步：
 *   先猜   只有一個問題
 *   動手   只留要動的那個參數，拉過一段之後才公布猜得對不對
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
    const X = () => quote(rel.slider.label), Y = () => quote(PL.quantity(rel.readout.label));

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
      if (!store.set(key, data)) warning.textContent = "進み具合を保存できません。再読み込みの前に、入力した答えを控えてください。";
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
      const eye = rel ? rel.readout.label : own ? own.see : "";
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
    let changedOther=false;
    const sameSettings = () => {
      if (!rel) return "";
      const n=context.sliders.indexOf(rel.slider);
      let i=0;
      return JSON.stringify((context.states||[]).map(s=>s.kind==="number" && i++===n ? null : s.get()));
    };
    const inputText = v => PL.fmt(v,rel.slider.digits)+PL.unitText(rel.slider.unit);
    const outputText = p => p.text + (/^[-−+≈~<>≤≥]?\s?\.?\d/.test(p.text) ? PL.unitText(p.unit) : "");
    function measure() {
      const x=Number(rel.slider.read()), {number,value,unit}=rel.readout;
      const text=String(value??"").trim();
      const parsed=text.replace(/,/g,"").replace(/−/g,"-").match(/^[≈~<>≤≥]?\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/);
      const y=Number.isFinite(number)?number:parsed?Number(parsed[1]):NaN;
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
    const pairOfReadings=()=>({
      slider:rel.slider.label,readout:rel.readout.label,from:rel.from,to:rel.to,
      lo,hi,left,right,middle,conditions
    });
    function readPair(pair) {
      const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p.y)&&typeof p.text==="string"&&
        p.text.length>0&&p.text.length<=90&&p.unit===(rel.readout.unit||"");
      return pair?.slider===rel.slider.label && pair.readout===rel.readout.label &&
        pair.from===rel.from && pair.to===rel.to && pair.lo>=rel.slider.min && pair.hi<=rel.slider.max &&
        pair.lo<pair.hi && valid(pair.left) && valid(pair.right) && pair.left.x===pair.lo &&
        pair.right.x===pair.hi && pair.conditions===sameSettings() &&
        (!pair.middle || (valid(pair.middle) && pair.middle.x>=pair.lo && pair.middle.x<=pair.hi));
    }
    const observedRange = () => left&&right ? {
      from:outputText(left), to:outputText(right),
      standard:direction()===rel.direction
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
    const law = () => (PL.tour && PL.tour.lawOf && rel ? PL.tour.lawOf(rel,tried&&direction()?observedRange():null) : "");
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
      say("span","path-result",box,rel.slider.label+" → "+rel.readout.label);
      evidence(box);
      if (rel.direction==="peak") say("span",null,box,law());
      else if (change==="flat" && rel.direction!=="flat")
        say("span",null,box,"2回の測定値は同じ。ほかの条件を変えると、どこで変化が現れるだろう。");
      else say("span",null,box,(g?"あなたの予想は「"+WORD[g]+"。":"")+"2回の測定を比べると、"+Y()+WORD[change]+"。");
      return box;
    }

    /* 手機上剛長出來的答案和按鈕常在畫面外面：row 是按鈕那一列，out 是它上面的答案 */
    const bring = (row, out) => {
      const r = row.getBoundingClientRect(), lack = Math.max(r.bottom - innerHeight, out ? out.getBoundingClientRect().bottom - r.top : 0);
      if (lack > 0) scrollBy({ top: lack + 10, behavior: glide });
    };

    const again = () => { if (rel && rel !== base) para(context.modes.say() + "です。関係を測り直しました。", "path-text path-mode"); };
    const CARD = {
      guess() {
        head(own ? own.q : q(".sim-predict-question").textContent);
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
          const task=head("変える量 " + X());
          say("span","path-interval",task,"、" + PL.fmt(rel.from, rel.slider.digits) + " から " + PL.fmt(rel.to, rel.slider.digits) + PL.unitText(rel.slider.unit));
          say("span",null,task,"、見る量 " + Y()); again();
          const live=el("div","path-now",card);
          const liveLabel=say("span",null,live,PL.quantity(rel.readout.label));
          const liveValue=el("b",null,live);
          liveLabel.title=PL.quantity(rel.readout.label);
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
          // 手指不容易停在指定刻度時，也能直接點兩端做比較，讀數仍由原來的實驗台更新。
          const range = el("div", "path-range", card), s = rel.slider;
          const end = value => {
            const title = PL.fmt(value, s.digits) + PL.unitText(s.unit);
            const b = button("path-end", range, title, () => {
              if (s.el.classList.contains("stepper-box")) s.write(value);
              else {
                s.el.value = String(value);
                s.el.dispatchEvent(new Event("input", { bubbles: true }));
              }
              s.el.dispatchEvent(new Event("change", { bubbles: true }));
            });
            b.setAttribute("aria-label", s.label + " " + title);
            return b;
          };
          const low = end(rel.from), meter = el("div", "path-meter", range);
          const label = say("span", null, meter, "両端を押して比較"), i = el("i", null, meter);
          const high = end(rel.to);
          let inner;
          if(turning()){
            range.classList.add("with-turn");
            inner=end(id==="beats"?9:90);
            range.insertBefore(inner,high);
          }
          meter.setAttribute("role", "progressbar"); meter.setAttribute("aria-label", "比較の進み具合");
          const show = () => {
            const pct = tried ? 100 : Math.min(99, Math.floor(used / 0.6 * 100));
            meter.setAttribute("aria-valuenow", String(pct));
            i.style.width = pct + "%";
            observe();
            label.textContent = tried ? (priorPair?"前回比較済み":"比較済み") :
              turning()?"3か所で比較": !pct ? "両端を押して比較" :
              onPlateau()?"反対の端も測る":(lo-rel.from>rel.to-hi?"もっと左で測る":"もっと右で測る");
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
          if (tried) { const v = verdict(); if (v) out.appendChild(v); else if (law()) say("p", "path-verdict is-ok", out, "モデルの予測"+" · "+law()); }
          else if(otherFork()){
            say("p","path-flat",out,"最初の予想を確かめるには、2本目の音さを9 Hzに戻そう。");
            button("path-link",out,"9 Hz に戻す",()=>{
              const slider=context.sliders[1];
              slider.write(9);
              slider.el.dispatchEvent(new Event("change",{bubbles:true}));
              card.querySelector(".path-end")?.focus();
            });
          }
          else if(changedOther) say("p","path-flat",out,coupled()?
            "上のエネルギー準位も変わった。今の準位に固定して、反対側をもう一度測ろう。":"ほかの条件が変わった。今の設定のまま、もう一度比較しよう。");
          else if(turning()&&used>=.6&&!valley())say("p","path-flat",out,"両端の間で何が起きた？ 途中の値も測ろう。");
          else if(onPlateau()) say("p","path-flat",out,"2回の測定値が同じなので、まだ傾向が分からない。");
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
      if (at==="try" && getComputedStyle(side).display==="contents") {
        const gap=bar.getBoundingClientRect().top-header;
        if(Math.abs(gap)>7)scrollBy({top:gap-6,behavior:glide});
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
    const benchSize = window.ResizeObserver && visual && new ResizeObserver(measureBench);
    benchSize?.observe(visual);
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

    /* 拉過六成的範圍就算看過，這時才公布答案 */
    if (rel) {
      // 只記住主選項已比較過的區間；重新整理或收到參數連結時，不擅自改動實驗台。
      const span=store.object(spanKey), completed=store.object(pairKey);
      let shown=false;
      // An edited secondary variable starts a new comparison. A fresh link
      // is a starting value and cannot add an observation to a saved range.
      const mine=e=>rel&&!PL.probing&&!context.applyingLink&&(keyBox||rel.slider.el).contains(e.target);
      const resetInterval=()=>{
        left=right=middle=null;
        changedOther=false;
        lo=Infinity; hi=-Infinity;
        used=0; tried=shown=priorPair=localChange=false;
        conditions=sameSettings();
      };
      const spanWidth=()=>Math.max(0,(hi-lo)/(rel.to-rel.from||1));
      const recordPoint=p=>{
        if(!p)return false;
        let better=false;
        if(turning()&&(!middle||p.y<middle.y)){middle=p;better=true;}
        if(p.x<=lo){lo=p.x;left=p;}
        else if(p.x<hi)return better;
        if(p.x>=hi){hi=p.x;right=p;}
        used=spanWidth();
        return true;
      };
      const savePair=()=>{
        if(rel!==base || !localChange || !(used>0) || !left || !right)return;
        if(tried){
          write(pairKey,pairOfReadings());
          store.remove(spanKey);
        }else write(spanKey,pairOfReadings());
      };
      // The paused transport normally repaints on the next animation
      // frame. Flush this input now, before another input can overwrite it.
      const refresh=()=>{
        if(context.loops.length)context.loops.forEach(l=>l.render());
        else api?.rerender?.();
      };
      const initialReading=()=>{
        refresh();
        const p=measure();
        // Never pre-fill a turning point or a default outside the guided
        // interval. The two comparison keys must describe their own samples.
        if(!turning() && p && p.x>=rel.from && p.x<=rel.to)recordPoint(p);
      };
      const seen=()=>{
        if(!rel||at!=="try"||context.applyingLink||context.tourInput||PL.probing)return;
        const old=tried, flat=onPlateau();
        refresh();
        const changed=conditions!==sameSettings();
        if(priorPair || changed){
          resetInterval();
          changedOther=changed;
          if(rel===base){store.remove(spanKey);store.remove(pairKey);}
        }
        localChange=true;
        const entered=recordPoint(measure());
        if(!tried && used>=.6 && direction() && !onPlateau() && (!turning()||valley())){
          tried=true;
          if(rel===base){done.add("try");keep();savePair();}
        }
        if(old!==tried)CARD.try.paint();
        else if((tried&&entered)||flat!==onPlateau()||changed||turning())CARD.try.update();
        CARD.try.show?.();
      };
      const reveal=()=>{
        if(at!=="try"||!rel)return;
        savePair();
        const row=card.querySelector(".path-acts"),out=card.querySelector(".path-out");
        if(!tried||shown||!row||!out)return;
        shown=true; bring(row,out);
      };
      function acceptStart(){
        if(!rel)return;
        const was=tried;
        resetInterval();
        const saved=rel===base && (readPair(span)?span:done.has("try")&&readPair(completed)?completed:null);
        if(saved){
          left=saved.left;right=saved.right;middle=saved.middle;lo=left.x;hi=right.x;
          used=spanWidth();
          shown=tried=priorPair=saved===completed&&used>=.6&&!onPlateau()&&(!turning()||valley());
        }else initialReading();
        if(at==="try"){
          if(was!==tried)CARD.try.paint?.();
          else CARD.try.update?.();
          CARD.try.show?.();
        }
      }
      context.onLinkedSettings=acceptStart;
      acceptStart();
      const checkOther=()=>{
        if(!rel||at!=="try"||context.applyingLink||context.tourInput||PL.probing||sameSettings()===conditions)return;
        resetInterval();
        changedOther=true;
        if(rel===base){store.remove(spanKey);store.remove(pairKey);}
        initialReading();
        CARD.try.paint();
        CARD.try.show?.();
      };
      side.addEventListener("input",e=>{if(mine(e))seen();else checkOther();});
      side.addEventListener("change",e=>{if(mine(e))reveal();else checkOther();});
      side.addEventListener("click",e=>{if(mine(e)&&e.target.closest(".stepper-btn"))reveal();});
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
