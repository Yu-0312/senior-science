// node tools/predict-access-check.js http://127.0.0.1:49455/ [--phone|--desktop]
// Isolated Chromium profiles. Use real controls and inspect the computed accessibility
// tree, including the description of the visible model when the diagram is hidden.
"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const args = process.argv.slice(2);
const base = new URL(args.find(a => !a.startsWith("--")) || "http://127.0.0.1:49455/");
const manual = [
  "measurement-error", "inertia", "collision2d", "recoil", "ballistic-pendulum", "work-energy",
  "heat-engine-principle", "lens-displacement", "lenz", "em-spectrum", "geiger-statistics"
];
const formula = [
  "impulse", "circular", "four-stroke-engine", "wave-types", "ripple-tank", "sound-interference",
  "lens-focal-measurement", "capacitor", "ac-generator", "mass-spec", "antenna-resonance",
  "bohr-hydrogen", "matter-wave", "x-ray-tube", "nuclear-chain-reaction"
];
const short = text => text.replace(/\s+/g, "");
const forbidden = /調高「[^」]+」時，|」不受「[^」]+」影響|兩位置距離 d|定位近端像|定位遠端像|拍頻\s*\|f₁−f₂\||放大率\s*\|q\/p\||強火快噴/;

async function verify(browser, phone) {
  const size = phone ? "phone" : "desktop";
  const context = await browser.newContext({
    viewport: phone ? { width: 360, height: 780 } : { width: 1366, height: 850 },
    isMobile: phone, hasTouch: phone, reducedMotion: "reduce", serviceWorkers: "block"
  });
  try {
    const page = await context.newPage(), errors = [];
    page.setDefaultTimeout(9000);
    page.on("pageerror", e => errors.push(e.message));
    page.on("console", msg => {
      if (msg.type() === "warning" && /建置收尾失敗|步驟.*失敗|掛載失敗/.test(msg.text())) errors.push(msg.text());
    });
    await page.addInitScript(() => localStorage.setItem("pl-view3d", "2d"));
    const ax = await context.newCDPSession(page);
    const sim = page.locator("#sim-root");
    const q = s => sim.locator(s);
    const activate = target => phone ? target.tap() : target.press("Enter");
    let id = "", concept = "", model = false;
    const note = tag => size + " / " + id + " / " + tag;
    async function open(next, step = "guess") {
      id = next;
      model = false;
      await page.goto(new URL("#" + id + "?step=" + step, base).href, { waitUntil: "domcontentloaded" });
      await page.locator('#sim-root[data-sim-id="' + id + '"][data-step="' + step + '"] .path-title').waitFor();
      concept = await page.evaluate(key => window.PhysicsLabCurriculum.modules
        .flatMap(m => m.experiments).find(e => e.id === key).concept, id);
      assert.ok(concept, note("missing concept"));
    }
    async function spoken() {
      const { root } = await ax.send("DOM.getDocument", { depth: 0 });
      const selector = model
        ? "#sim-root.is-3d .lab3d-canvas, #sim-root.is-3d .board-volume canvas[role=img]"
        : "#sim-root .sim-canvas";
      const { nodeId } = await ax.send("DOM.querySelector", { nodeId: root.nodeId, selector });
      assert.ok(nodeId, note("missing canvas"));
      const { nodes: [node] } = await ax.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
      assert.equal(node.ignored, false, note("ignored image"));
      assert.equal(node.role.value, "image", note("role"));
      const result = node.name.value + " " + (node.description?.value || "");
      if (model) {
        assert.match(result, /立體器材/, note("model name"));
        assert.match(result, /旋轉/, note("camera instructions"));
      }
      return result;
    }
    function blind(text, tag) {
      assert.ok(!short(text).includes(short(concept).slice(0, 14)), note(tag + " gave away the concept"));
      assert.doesNotMatch(text, forbidden, note(tag));
    }
    async function concealed(tag) {
      const label = await spoken();
      blind(label, tag);
      blind(await q(".sim-a11y").textContent(), tag + " details and live message");
      return label;
    }
    async function revealed(tag) {
      const text = await spoken();
      assert.ok(short(text).includes(short(concept)), note(tag + " missing concept") + " " + text.slice(0, 190));
      assert.match(text, /目前讀數/, note(tag));
      if (id === "pendulum") assert.match(text, /調高「擺長 L」時，「週期 T」會變大/, note(tag + " trend"));
    }
    async function switchView(on) {
      // The phone places its model switch on the work and explanation cards.
      const returnToGuess = phone && await sim.getAttribute("data-step") === "guess";
      if (returnToGuess) await activate(q(".path-step").nth(1));
      await activate(q(".view3d-seg button").filter({ hasText: on ? "立體器材" : "平面圖" }));
      await q(on ? ".sim-canvas-wrap canvas[role=img][aria-describedby*='-diagram']" : ".sim-canvas").first()
        .waitFor({ state: "visible", timeout: 20000 });
      model = on;
      if (returnToGuess) await activate(q(".path-step").first());
    }
    async function predict() {
      await activate(q(".path-choice").first());
      await concealed("choice made");
      await activate(q(".path-acts .path-go"));
      await page.locator('#sim-root[data-step="try"] .path-title').waitFor();
      assert.match(await concealed("before evidence"), /目前讀數/, note("operable readings"));
    }
    async function finish() {
      await q(".path-verdict").waitFor();
      await revealed("evidence");
      await activate(q(".path-acts .path-go"));
      await page.locator('#sim-root[data-step="why"]').waitFor();
      await revealed("why");
      await activate(q(".path-step").first());
      await page.locator('#sim-root[data-step="guess"]').waitFor();
      assert.match(await concealed("back to guess"), /預測/, note("step guide"));
      assert.equal(await q(".sim-a11y-live").textContent(), "", note("old message"));
    }

    const fresh = [...manual, ...formula, "pendulum", "beats", "polarization", "photoelectric"];
    for (const next of fresh) {
      await open(next);
      const label = await concealed("initial");
      assert.match(label, /先選一個預測/, note("prediction instruction"));
      assert.doesNotMatch(label, /按鈕：|目前參數：|目前讀數：/, note("hidden controls"));
      if (formula.includes(id)) {
        assert.doesNotMatch(label, /[=＝∝]/, note("formula in question"));
        assert.doesNotMatch(await q(".path-title").innerText(), /[=＝∝]/, note("visible question"));
        assert.equal(await q(".readout-law:visible").count(), 0, note("visible formula in meters"));
        assert.match(label, /「.+」.*「.+」/, note("lost variables"));
      } else {
        const title = await q(".path-title").textContent();
        assert.ok(short(label).includes(short(title)), note("question missing"));
      }
      if (id === "lens-displacement") assert.match(await q(".sim-a11y-list").textContent(), /位移 d/);
      if (id === "beats") assert.match(label, /f₂ = 9 Hz/, note("given condition"));
    }
    console.log(size, fresh.length, "initial questions without answers");

    // Three's native model and the independently loaded classroom board use
    // different renderers and keep their own camera descriptions.
    await open("pendulum");
    await switchView(true);
    await predict();
    await activate(q(".path-end").first());
    await q(".sim-a11y-live").filter({ hasText: "0.25 m" }).waitFor({ state: "attached" });
    assert.match(await concealed("one reading"), /週期 T 1 s/, note("first reading"));
    assert.match(await q(".sim-a11y-live").textContent(), /週期 T 1 s/);
    await activate(q(".path-end").last());
    await finish();
    await switchView(false);
    await concealed("diagram restored");
    await switchView(true);
    await concealed("model reopened");
    const ref = await q(".lab3d-canvas").getAttribute("aria-describedby");
    assert.equal(ref.split(/\s+/).filter(x => x.endsWith("-diagram")).length, 1, note("duplicate reference"));
    await switchView(false);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator('#sim-root[data-step="guess"] .path-choice').first().waitFor();
    await concealed("saved attempt");
    await activate(q(".path-step").nth(1));
    await q(".path-verdict").waitFor();
    await revealed("restored evidence");

    await open("inertia");
    await switchView(true);
    assert.match(await concealed("board"), /方向鍵旋轉/, note("original instructions"));
    await predict();
    assert.match(await spoken(), /推一下/, note("manual action"));
    const friction = q('[aria-label="摩擦係數 μ"]');
    if (phone) await friction.tap({ position: { x: 2, y: 10 } });
    else await friction.press("Home");
    assert.equal(await friction.inputValue(), "0");
    await q(".sim-a11y-live").filter({ hasText: "摩擦係數" }).waitFor({ state: "attached" });
    await concealed("setting alone");
    await activate(q(".sim-controls [data-trigger]").first());
    await finish();
    await switchView(false);
    console.log(size, "3D, comparison, manual evidence, restoration");

    await open("polarization");
    await predict();
    await activate(q(".path-end").first());
    await activate(q(".path-end").last());
    await q(".path-flat").waitFor();
    await concealed("endpoints alone");
    await activate(q(".path-end").nth(1));
    await finish();

    // The exploration card is replaced in place without changing data-step.
    await open("pendulum", "try");
    await activate(q(".path-explore-entry"));
    await q(".explore-panel .path-title").waitFor();
    const prompt = await q(".explore-panel .path-title").textContent();
    assert.ok((await concealed("exploration")).includes(prompt), note("exploration prompt"));
    await activate(q(".explore-exit").filter({ hasText: "回到自由操作" }));
    await q(".path-explore-entry").waitFor();

    // Full layout has a separate prediction card. The teacher can open an
    // entirely unanswered lab and still hear its complete explanation.
    await open("lens-displacement");
    await activate(q(".path-tools summary"));
    await activate(q(".path-all"));
    await page.locator("#sim-root:not(.is-path) .sim-predict-choice").first().waitFor();
    assert.match(await concealed("all before"), /清楚的像/);
    await activate(q(".sim-predict-choice").first());
    await revealed("all answered");
    id = "heat-engine-principle";
    await page.goto(new URL("#" + id, base).href, { waitUntil: "domcontentloaded" });
    await page.locator('#sim-root[data-sim-id="' + id + '"] .sim-predict-choice').first().waitFor();
    concept = await page.evaluate(key => window.PhysicsLabCurriculum.modules
      .flatMap(m => m.experiments).find(e => e.id === key).concept, id);
    await concealed("before teacher");
    await activate(page.locator("#exp-present"));
    await page.locator("body.stage-only #sim-root .sim-a11y").waitFor({ state: "attached" });
    await revealed("teacher");
    await switchView(true);
    await revealed("teacher model");
    await page.goto(new URL("duo/embed.html?id=heat-engine-principle&preview=teacher", base).href,
      { waitUntil: "domcontentloaded" });
    model = false;
    await q(".sim-canvas[role=img]").first().waitFor();
    await revealed("teacher preview");
    console.log(size, "turning point, guided exploration, full layout and teacher");

    // Duo only exposes the frame in the experiment step. Complete the task
    // from the displayed period using T = 2π√(L/g), without reading solution state.
    id = "pendulum";
    await page.goto(new URL("duo/#pendulum", base).href, { waitUntil: "domcontentloaded" });
    const lesson = page.locator("#lesson"), check = lesson.locator("#btn-check");
    const frame = page.frameLocator("#lab-frame");
    await lesson.locator(".choice").first().waitFor();
    assert.ok(!(await lesson.locator("#lab-frame").isVisible()), note("frame visible while guessing"));
    await activate(lesson.locator(".choice").first());
    await activate(check);
    await activate(check);
    const slider = frame.locator(".duo-aim input[type=range]");
    await slider.waitFor();
    const image = frame.locator(".sim-canvas").first();
    const scene = await image.ariaSnapshot();
    assert.match(scene, /依題目調整「擺長 L」/);
    assert.doesNotMatch(scene, /週期只與|週期 T」會變大|不受「|調高「/);
    const target = await lesson.locator(".task-goal").textContent();
    const duration = Number(target.match(/([\d.]+) s/)[1]);
    const length = 9.8 * (duration / (2 * Math.PI)) ** 2;
    const { width, height } = await slider.boundingBox();
    const min = Number(await slider.getAttribute("min")), max = Number(await slider.getAttribute("max"));
    const position = { x: 11 + (width - 22) * (length - min) / (max - min), y: height / 2 };
    if (phone) await slider.tap({ position });
    else await slider.click({ position });
    await check.waitFor();
    assert.match(await lesson.ariaSnapshot(), /剛才的預測.*週期 T」會變大/, note("Duo feedback"));
    assert.deepEqual(errors, [], note("runtime errors"));
    console.log(size, "Duo prediction, live instrument and result");
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    if (!args.includes("--phone")) await verify(browser, false);
    if (!args.includes("--desktop")) await verify(browser, true);
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
