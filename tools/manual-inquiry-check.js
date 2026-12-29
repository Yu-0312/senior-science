// node tools/manual-inquiry-check.js URL chromium [--phone] [--dark] [--motion] [--only=id,id]
// Exercise the 11 authored, non-slider inquiries excluded by observations-check.js.
// MANUAL_SHOTS=dir saves a screenshot of each step and a JSON transcript.
// Use an isolated profile. Playwright operates the actual controls, never the model.
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const args = process.argv.slice(2), flag = name => args.includes("--" + name);
const [site = "http://127.0.0.1:49455/", browser = "chromium"] = args.filter(v => !v.startsWith("--"));
const base = new URL("index.html", site);
const japanese = /\/ja\/$/.test(new URL(".", base).pathname);
const labels = japanese ? require("../i18n/ja.json") : null;
function ui(text) {
  if (!labels) return text;
  assert.ok(labels[text], "Missing Japanese control or message for " + text);
  return labels[text];
}
// The old automatic lens controls and answer-bearing labels must stay
// absent. Check the Japanese phrases used by those views as well.
const lens = japanese ? {
  focus: new RegExp("(?:近い|遠い)ほうの像に合わせる|自動(?:で)?(?:位置|焦"+ui("點")+"|ピント)"),
  count: new RegExp("[2２二]\\s*(?:か所|カ所|ヶ所|つの位置|"+ui("點")+")"),
  badge: /[2２二]\s*つの位置のうちの\s*[1１一]\s*つ/
} : {focus:"定位", count:"兩位置", badge:"其中一個位置"};
const phone = flag("phone"), dark = flag("dark");
const only = args.find(s => s.startsWith("--only="))?.slice(7).split(",");
const dir = process.env.MANUAL_SHOTS;
if (dir) fs.mkdirSync(dir, {recursive:true});

// Wait for a real change to the screen, not an assumed length of animation.
// A partial trial always waits through at least two observation polls.
function scenarios({button, set, play, stopped, choose, partial, samples, read, wait, q}) {
  return {
    async "measurement-error"() {
      await button("未校零 +2mm");
      await button("量測一次");
      await button("揭曉真值");
      await partial("one");
      assert.equal(await read(4), "—", "One measurement revealed the true value");
      await button("一次補滿到建議次數");
      await partial("partial");
      assert.match(await read(0), /^8\b/);
      await button("揭曉真值");
      return values => {
        assert.equal(values.length, 2);
        assert.ok(Math.abs(parseFloat(values[0]) - parseFloat(values[1]) - 100) < .02, "Wrong mean or bias");
      };
    },
    async inertia() {
      await button("推一下");
      await wait(340);
      await set("摩擦係數 μ", 0);
      await partial("partial", 1050);
      assert.ok(parseFloat(await read(0)) < 8, "No friction in the control");
      await button("推一下");
      return values => assert.deepEqual(values.map(parseFloat), [8, 8]);
    },
    async collision2d() {
      await button("發射");
      await samples(1);
      await partial("one");
      await set("瞄準參數 b", .6);
      await button("發射");
      await samples(2);
      await set("質量比 m₂/m₁", 2);
      await partial("partial");
      await set("瞄準參數 b", .8);
      await button("發射");
      await q(".readout-value").nth(2).filter({hasText:"°"}).waitFor();
      await partial("unmatched");
      await set("瞄準參數 b", .6);
      await button("發射");
      return values => {
        assert.deepEqual(values.slice(0, 2).map(parseFloat), [90, 90]);
        assert.ok(Math.abs(parseFloat(values[2]) - 90) > 3);
      };
    },
    async recoil() {
      await button("發射");
      await samples(1);
      await set("砲身質量 M", 30);
      await partial("partial");
      assert.equal(parseFloat(await read(0)), 0, "A parameter alone counts as a launch");
      await button("全部重設");
      await samples(0);
      await set("砲身質量 M", 30);
      await button("發射");
      await samples(1);
      await partial("reset");
      await set("砲身質量 M", 16);
      await button("發射");
      return values => assert.deepEqual(values.map(parseFloat), [1.5, .8]);
    },
    async "ballistic-pendulum"() {
      await button("發射");
      await samples(1);
      await partial("partial");
      await set("子彈質量 m", .02);
      await button("發射");
      await wait(120);
      assert.equal(await q(".path-verdict").count(), 0, "Graded before the block rose");
      return values => {
        assert.equal(values.length, 2);
        assert.ok(Math.abs(parseFloat(values[0]) - .5) <= .01 && Math.abs(parseFloat(values[1]) - .99) <= .01);
      };
    },
    async "work-energy"() {
      // Reversing the suggested order used to permit 320 J at 20 N to be
      // accepted as a second 16 m run by simply reducing the slider to 5 N.
      await button("阻力設為 0");
      await set("施力 F", 20);
      await button("施力");
      await samples(1);
      await set("施力 F", 5);
      await partial("partial");
      assert.equal(parseFloat(await read(0)), 320);
      await button("施力");
      return values => assert.deepEqual(values.map(parseFloat), [8.94, 17.89]);
    },
    async "heat-engine-principle"() {
      await play();
      await partial("partial");
      assert.ok(parseFloat(await read(1)) > 0, "The gas is not heating");
      return values => {
        const [before, after] = values.map(parseFloat);
        assert.ok(before > after && after > 0);
      };
    },
    async "lens-displacement"() {
      assert.equal(await q(".sim-controls button:visible").filter({hasText:lens.focus}).count(), 0, "Automatic focus buttons disclose the answer");
      assert.equal(await q(".readout-label:visible").filter({hasText:lens.count}).count(), 0, "Focus count in the readout heading");
      await button("記錄清晰像位置");
      await partial("blur");
      assert.equal(parseFloat(await read(4)), 0);
      await set("透鏡位置 x/D", .215);
      await button("向左微調");
      await button("記錄清晰像位置");
      await samples(1);
      await button("記錄清晰像位置");
      await partial("partial");
      assert.equal(parseFloat(await read(4)), 1, "Duplicate focus");
      assert.equal(await q(".sim-verdict:visible").filter({hasText:lens.badge}).count(), 0, "Badge disclosed a second position");
      await set("透鏡位置 x/D", .785);
      await button("向右微調");
      await button("記錄清晰像位置");
      return values => assert.deepEqual(values.map(parseFloat), [50.4,189.6]);
    },
    async lenz() {
      await play(); await stopped(); await samples(1);
      if (phone) {
        await choose(1, "leave");
        await play(); await stopped(); await samples(2);
        await partial("half");
        await choose(0, "S");
        await play(); await stopped(); await samples(3);
        await choose(1, "approach");
        await partial("partial");
        await play();
      } else {
        // The desktop's native select menu isn't keyboard-navigable in
        // headless macOS. Manipulate the bar magnet itself with arrow keys.
        const grip = q('.sim-handle[aria-label*="' + ui("磁鐵") + '"]').first();
        const move = async dir => { await grip.press("Shift+Arrow" + dir); await grip.press("Enter"); };
        await move("Left"); await samples(2);
        await partial("half");
        await choose(0, "S");
        await move("Left"); await samples(3);
        await partial("partial");
        await move("Right");
      }
      return values => {
        const repel = ui(" 極 · 排斥"), attract = ui(" 極 · 吸引");
        assert.deepEqual(values, ["N" + repel, "S" + attract, "S" + repel, "N" + attract]);
      };
    },
    async "em-spectrum"() {
      assert.equal(await read(4), "—", "Default wave disclosed the ionization result");
      await button("X 光 0.05 nm");
      await partial("x");
      await button("FM 廣播 100 MHz");
      await partial("partial");
      await button("綠光 550 nm");
      return values => {
        assert.match(values[0], /10⁻⁷/);
        assert.equal(parseFloat(values[1]), 2.26);
        assert.ok(parseFloat(values[2]) > 24000);
      };
    },
    async "geiger-statistics"() {
      await button("計數一次"); await button("計數一次");
      await set("每次量測時間窗", 60);
      await button("計數一次"); await button("計數一次");
      await partial("short");
      await button("清除紀錄");
      await button("連續計數 8 次");
      await samples(1);
      const long = await read(4);
      await set("每次量測時間窗", 59);
      await button("連續計數 8 次");
      await partial("wrong-window");
      await set("每次量測時間窗", 10);
      await partial("partial");
      await button("連續計數 8 次");
      // Sample variances fluctuate; compare with the actual readings, not an expected ordering.
      return async values => assert.deepEqual(values.map(parseFloat), [parseFloat(await read(4)), parseFloat(long)]);
    }
  };
}

async function run(b) {
  const context = await b.newContext({
    viewport: phone ? {width:360,height:780} : {width:1366,height:850},
    isMobile: phone && browser !== "firefox", hasTouch: phone, deviceScaleFactor: 1,
    reducedMotion: flag("motion") ? "no-preference" : "reduce", serviceWorkers: "block", colorScheme: dark ? "dark" : "light"
  });
  try {
    const p = await context.newPage(), report = {browser, phone, dark, tested:[], issues:[], errors:[]};
    p.setDefaultTimeout(8500);
    if (base.protocol === "file:") await context.setOffline(true);
    await p.addInitScript(d => {
      localStorage.setItem("pl-view3d", "2d");
      localStorage.setItem("pl-theme", JSON.stringify(d ? "dark" : "light"));
    }, dark);
    let id, log;
    p.on("pageerror", e => report.errors.push({id, message:e.message}));
    const q = selector => p.locator("#sim-root " + selector), wait = ms => p.waitForTimeout(ms);
    const shot = async name => {
      const screen = await p.evaluate(() => {
        const root = document.querySelector("#sim-root");
        const overflow = [...root.querySelectorAll(".path-side,.path-manual,.path-sample,.path-now,.path-verdict,.path-title,.sim-controls button")]
          .filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2).map(el => el.className);
        if (document.documentElement.scrollWidth > innerWidth + 2) overflow.push("document");
        return {step:root.dataset.step, overflow,
          reads:[...root.querySelectorAll(".readout-value")].map(el => el.innerText.trim()),
          observed:root.querySelector(".path-manual")?.innerText || "",
          feedback:root.querySelector(".path-verdict")?.innerText || ""};
      });
      log[name] = screen;
      if (dir) await p.screenshot({path:path.join(dir,id+"-"+name+".png")});
      assert.deepEqual(screen.overflow, [], name + " overflows");
    };
    const activate = async loc => {
      await loc.waitFor({state:"visible"});
      if (phone) await loc.tap(); else await loc.click();
    };
    const button = name => activate(name === "全部重設" ? q(".sim-transport-reset") : q(".sim-controls").getByText(ui(name), {exact:true}));
    const play = () => activate(q(".sim-transport-play"));
    const stopped = () => q('.sim-transport-play[aria-pressed="false"]').waitFor({state:"attached"});
    const read = async i => (await q(".readout-value").nth(i).innerText()).trim();
    const choose = async (index, wanted) => {
      const select = q(".sim-controls select").nth(index);
      // Home/End do not select an option in mobile WebKit. Operate the
      // native select and verify both the selected value and the later trial.
      await select.waitFor({state:"visible"});
      assert.deepEqual(await select.selectOption({value:wanted}), [wanted]);
      assert.equal(await select.inputValue(), wanted);
    };
    const set = async (label, target) => {
      const input = q('.sim-controls input[type="range"][aria-label="' + ui(label) + '"]');
      await input.waitFor({state:"visible"});
      const [min,max,step,current] = await input.evaluate(el => [el.min, el.max, el.step, el.value].map(Number));
      // Use native keyboard steps, even in touch mode. Fine adjustment and all
      // other actions still require real taps to reach the intended control.
      const from = [current,min,max].sort((a,b) => Math.abs(target-a) - Math.abs(target-b))[0];
      if (from !== current) await input.press(from === min ? "Home" : "End");
      const ticks = Math.round(Math.abs(target - from) / step);
      for (let n = 0; n < ticks; ++n) await input.press(target > from ? "ArrowRight" : "ArrowLeft");
      assert.equal(Number(await input.inputValue()), target, label);
    };
    const samples = n => p.waitForFunction(n =>
      [...document.querySelectorAll("#sim-root .path-manual .path-sample b")].filter(x => x.textContent !== "—").length === n, n);
    const partial = async (name, ms = 710) => {
      await wait(ms);
      await shot(name);
      assert.equal(await q(".path-verdict").count(), 0, "Premature verdict at " + name);
      assert.equal(await q(".path-acts .path-go").count(), 0, "Graded before evidence");
      assert.equal(await p.locator("#sim-root.is-tried").count(), 0, "Premature completion");
    };
    const tests = scenarios({button, set, play, stopped, choose, partial, samples, read, wait, q});
    const ids = only || Object.keys(tests);
    for (id of ids) {
      assert.ok(tests[id], "Unknown manual scenario " + id);
      log = {};
      try {
        await p.goto(new URL("#" + id + "?step=guess", base).href, {waitUntil:"domcontentloaded"});
        await p.locator('#sim-root[data-sim-id="' + id + '"][data-step="guess"] .path-choice').first().waitFor();
        await wait(200);
        assert.equal(await q(".path-choice").count(), 3);
        assert.equal(await q(".path-verdict,.path-manual").count(), 0);
        if (id === "lens-displacement") assert.equal(await q(".readout-label:visible").filter({hasText:lens.count}).count(), 0);
        await shot("guess");
        await activate(q(".path-choice").first());
        await activate(q(".path-acts .path-go"));
        await p.locator('#sim-root[data-step="try"]').waitFor({state:"attached"});
        await partial("try");
        assert.equal(await q(".path-end").count(), 0, "Not a manual lab");
        const check = await tests[id]();
        await q(".path-verdict").waitFor();
        await wait(250);
        await shot("done");
        const values = await q(".path-manual .path-sample b").allTextContents();
        assert.ok(values.length >= 2 && !values.includes("—"), "Missing evidence");
        const verdict = q(".path-verdict");
        const correct = await verdict.evaluate(el => el.classList.contains("is-ok"));
        assert.equal(await verdict.locator("strong").first().innerText(), ui(correct ? "猜對了" : "和你猜的不一樣"));
        await check(values);
        await activate(q(".path-acts .path-go"));
        await p.locator('#sim-root[data-step="why"] .path-acts .path-go').waitFor();
        await wait(200);
        await shot("why");
        await activate(q(".path-acts .path-go"));
        await p.locator('#sim-root[data-step="use"] .path-index').waitFor();
        await shot("use");
        report.tested.push({id, log});
        console.log("✓", id, values.join(" · "));
      } catch (error) {
        try { await shot("error"); } catch (_) {}
        report.issues.push({id, error:error.message, log});
        console.error("×", id, error.message.slice(0,350));
      }
    }
    if (dir) fs.writeFileSync(path.join(dir, "report.json"), JSON.stringify(report, null, 2));
    console.log(browser, phone ? "phone" : "desktop", report.tested.length + "/" + ids.length, "page errors", report.errors);
    if (report.issues.length || report.errors.length) process.exitCode = 1;
  } finally { await context.close(); }
}
(async () => {
  const b = await require("playwright")[browser].launch();
  try { await run(b); } finally { await b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
