/* Disposable browser checks for the actual 082 worksheet, including restoration.
   PENDULUM_SHOTS=/tmp/pendulum node tools/pendulum-fit-check.js http://127.0.0.1:49455/ chromium */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const engine = process.argv[3] || "chromium";
const base = new URL("index.html", process.argv[2] || "http://127.0.0.1:49455/");
const id = "pendulum-measure-g", oldKey = "pl-record-" + id;
const output = process.env.PENDULUM_SHOTS;
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + " ≠ " + b);
const phone = { width: 360, height: 780 };

async function run(browser, blocked) {
  const ctx = await browser.newContext({
    viewport: phone, hasTouch: true, deviceScaleFactor: 1, isMobile: engine !== "firefox",
    colorScheme: "light", reducedMotion: "reduce", acceptDownloads: true, serviceWorkers: "block"
  });
  await ctx.addInitScript(({ blocked, oldKey }) => {
    window.PhysicsLabNoAutoplay = true;
    window.fitAccess = [];
    if (blocked) {
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });
      return;
    }
    // Inspect all accesses, including reads made while rendering a hidden frame.
    for (const action of ["getItem", "setItem", "removeItem"]) {
      const original = Storage.prototype[action];
      Storage.prototype[action] = function (key, ...args) {
        if (String(key).startsWith(oldKey)) window.fitAccess.push([action, key]);
        return original.call(this, key, ...args);
      };
    }
  }, { blocked, oldKey });
  const p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(8000);
  p.on("pageerror", e => errors.push(e.message));
  p.on("console", message => {
    if (message.text().includes("實驗記錄表建立失敗")) errors.push(message.text());
  });
  const q = sel => p.locator(sel).first();
  const settle = () => p.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok(true)))));
  const snap = async (name, node) => {
    if (!output) return;
    if (node) await node.evaluate(el => el.scrollIntoView({ block: "center" }));
    await settle();
    await p.screenshot({ path: path.join(output, name + ".png"), animations: "disabled" });
  };
  const graph = q(".pendulum-plot"), button = q(".pendulum-fit .btn-primary");
  const table = q(".pendulum-ledger"), openTable = q(".pendulum-fit .btn:not(.btn-primary)");
  const slider = q(".sim-controls input[type=range]"), numbers = p.locator(".sim-readouts .readout-value");
  const action = i => p.locator(".pendulum-ledger .sim-record-actions button").nth(i);
  const go = async index => { await p.locator(".path-step").nth(index).click(); await settle(); };
  const count = async n => {
    assert.equal(await p.locator(".pendulum-ledger tbody tr").count(), n);
    assert.equal(await action(3).isDisabled(), !n);
  };
  const checkWidth = async () => assert.deepEqual(await p.evaluate(() =>
    [...document.querySelectorAll(".pendulum-fit, .pendulum-plot, .pendulum-math, .pendulum-ledger, .pendulum-ledger .sim-record-table")]
      .filter(e => e.clientWidth && e.scrollWidth - e.clientWidth > 2).map(e => e.className)), []);
  const csv = async () => {
    const download = p.waitForEvent("download");
    await action(3).click();
    const file = await download;
    const text = fs.readFileSync(await file.path(), "utf8").trim();
    await file.delete();
    assert.match(text.split("\n")[0], /"L \(m\)","T \(s\)","T² \(s²\)","n"/);
    return text.split("\n");
  };
  const privateAccess = () => p.evaluate(() => window.fitAccess);
  const target = new URL("#" + id + "?step=" + (blocked ? "try" : "guess"), base);
  await p.goto(target.href, { waitUntil: "domcontentloaded" });
  await table.waitFor({ state: "attached" });
  if (blocked) {
    await button.tap(); await slider.press("End"); await button.tap();
    await count(2);
    assert.match(await graph.innerText(), /g ≈ 9\.90/);
    assert.equal(await q(".pendulum-warning").isVisible(), true);
    await snap("07-memory", graph);
    await openTable.tap();
    assert.equal((await csv()).length, 3);
    await action(2).tap(); await count(0);
    await action(4).tap(); await count(2);
    assert.deepEqual(errors, []);
    console.log("✓ storage disabled from first load, measurement, graph, CSV, undo clear");
    await ctx.close();
    return;
  }

  // The current simulation and a saved measurement remain independent until Record.
  const key = oldKey + ":" + await p.locator("html").getAttribute("lang");
  const saved = () => p.evaluate(k => JSON.parse(localStorage.getItem(k) || "[]"), key);
  const reload = async () => {
    await p.reload({ waitUntil: "domcontentloaded" });
    await table.waitFor({ state: "attached" });
    await settle();
  };
  assert.deepEqual(await privateAccess(), [], "prediction must not load the personal plot");
  await q('.path-choice[data-key="up"]').tap();
  await q(".path-acts .path-go").tap();
  await button.waitFor(); await settle();
  const rect = await button.boundingBox();
  assert.ok(rect.y > 60 && rect.y + rect.height < phone.height, "record action visible immediately after prediction");
  assert.equal(await q(".path-rest").getAttribute("aria-expanded"), "false");
  await snap("01-entry");
  await button.tap();
  await count(1); await graph.locator("canvas").waitFor();
  const [first] = await saved();
  assert.deepEqual(first.s, [0.4, 20]);
  assert.deepEqual(first.r.slice(1), [null, null]);
  assert.equal(await button.getAttribute("aria-disabled"), "true");
  await button.evaluate(b => b.click()); await count(1);
  await snap("02-first", button);
  await slider.press("End");
  assert.equal(await button.getAttribute("aria-disabled"), "false");
  assert.deepEqual(await saved(), [first], "moving the preview cannot record a new length");
  await openTable.tap(); await table.waitFor();
  await action(0).tap(); await count(2);
  const two = await saved();
  const k = (two[1].r[0] ** 2 - first.r[0] ** 2) / 1.2, g = 4 * Math.PI ** 2 / k;
  near(two[1].r[1], k); near(two[1].r[2], Math.abs(g - 9.8) / 9.8 * 100);
  assert.ok((await numbers.nth(2).textContent()).includes(g.toFixed(2)));
  assert.equal(await q(".pendulum-result").textContent(), await graph.locator("canvas").getAttribute("aria-label"));
  await snap("03-table", table); await checkWidth();
  const file = await csv();
  assert.equal(file.length, 3);
  near(+file[1].replaceAll('"', "").split(",")[3], first.r[0] ** 2);
  near(+file[2].replaceAll('"', "").split(",")[9], g);
  await q(".pendulum-return").press("Enter");
  await settle();
  assert.ok(await slider.evaluate(el => document.activeElement === el));
  await snap("04-slope", graph);
  console.log("✓ phone prediction → slider → one shared plot/table; full precision CSV and physical slope");

  // Repeat at the same length with a different timer setting. Only its latest period enters the fit.
  await q(".path-rest").tap();
  await p.locator(".ctrl-stepper button").last().tap();
  await button.tap(); await count(3);
  const repeated = await saved();
  assert.deepEqual(repeated[2].s, [1.6, 25]);
  near(repeated[2].r[1], (repeated[2].r[0] ** 2 - first.r[0] ** 2) / 1.2);
  assert.equal(await p.locator(".pendulum-replaced").count(), 1);
  await action(1).tap(); await count(2);
  assert.deepEqual(await saved(), two);
  await q(".pendulum-ledger tbody tr").press("Enter"); await settle();
  assert.equal(await slider.inputValue(), "0.4");
  assert.equal(await q(".ctrl-stepper .stepper-val").textContent(), "20");
  await reload(); await count(2);
  assert.equal(await slider.inputValue(), "0.4", "loading data cannot overwrite the slider");
  assert.ok((await graph.innerText()).includes(g.toFixed(2)));
  assert.equal((await privateAccess()).filter(a => a[0] !== "getItem").length, 0);
  await slider.press("Home"); await button.press("Enter");
  const three = await saved();
  const meanX = three.reduce((n, r) => n + r.s[0], 0) / 3;
  const fit = three.reduce((n, r) => n + (r.s[0] - meanX) * r.r[0] ** 2, 0) /
    three.reduce((n, r) => n + (r.s[0] - meanX) ** 2, 0);
  near(three[2].r[1], fit);
  await q("#theme-toggle").tap(); await settle();
  await snap("05-dark", graph);
  await p.setViewportSize({ width: 320, height: 720 });
  await graph.evaluate(e => e.scrollIntoView({ block: "center" }));
  await settle(); await checkWidth();
  assert.ok(await graph.locator("canvas").evaluate(e => {
    const box = e.getBoundingClientRect();
    return document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === e;
  }), "the sticky stage must not obscure the graph on small phones");
  await snap("08-compact");
  await p.setViewportSize(phone);
  await p.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await openTable.tap(); await settle(); await checkWidth();
  await snap("09-enlarged", q(".pendulum-ledger .sim-record-table"));
  await p.evaluate(() => { document.documentElement.style.fontSize = ""; });
  await p.setViewportSize({ width: 1366, height: 900 });
  await go(2);
  assert.ok(await graph.evaluate(el => el.parentElement.id === "sim-root"));
  await snap("06-why");
  await go(3);
  assert.equal(await graph.isVisible(), false);
  assert.equal((await numbers.nth(1).textContent()).trim(), "—");
  await action(2).evaluate(b => b.click());
  assert.deepEqual(await saved(), three);
  await go(1); await count(3);
  // An independent same-origin document should update both views, with no echo write.
  const replaceElsewhere = async data => p.evaluate(({ key, data }) => {
    const helper = document.createElement("iframe");
    helper.hidden = true;
    document.body.appendChild(helper);
    helper.contentWindow.localStorage.setItem(key, JSON.stringify(data));
    helper.remove();
  }, { key, data });
  await replaceElsewhere(two);
  await p.waitForFunction(() => document.querySelectorAll(".pendulum-ledger tbody tr").length === 2);
  assert.ok((await graph.innerText()).includes(g.toFixed(2)));
  await replaceElsewhere(three);
  await p.waitForFunction(() => document.querySelectorAll(".pendulum-ledger tbody tr").length === 3);
  console.log("✓ retiming, row replay, undo, reload, linear regression, large text, dark desktop and isolated practice");

  // Keep the oldest four-field signature. Migration happens only upon an explicit write.
  const old = { ...first, sig: first.sig.split("|").slice(0, -2).join("|"), r: [first.r[0]] };
  await p.evaluate(({ key, oldKey, old, second }) => {
    localStorage.removeItem(key);
    localStorage.setItem(oldKey, JSON.stringify([old, second, { ...old, s: [99, 20] }, { ...old, r: [null] }]));
  }, { key, oldKey, old, second: two[1] });
  await reload(); await count(2);
  assert.ok((await graph.innerText()).includes(g.toFixed(2)));
  assert.equal((await saved()).length, 0);
  await slider.press("Home"); await button.click();
  assert.equal(await p.evaluate(k => localStorage.getItem(k), oldKey), null);
  assert.deepEqual((await saved())[0], old);
  await openTable.click(); await action(2).click(); await count(0);
  assert.equal((await numbers.nth(1).textContent()).trim(), "—");
  await action(4).click(); await count(3);

  // A legitimate near-neighbour pair reverses slope under simulated reaction error.
  await action(2).click(); await q(".path-rest").click();
  for (let i = 0; i < 3; i++) await q(".ctrl-stepper button").click();
  await slider.press("End");
  for (let i = 0; i < 7; i++) await slider.press("ArrowLeft");
  await button.click(); await slider.press("ArrowRight"); await button.click();
  assert.ok((await saved())[1].r[1] < 0);
  assert.equal(await q(".pendulum-math").isVisible(), false, "non-physical slope cannot produce g");
  await slider.press("Home"); await button.click();
  assert.equal(await q(".pendulum-math").isVisible(), true);
  await openTable.click(); await action(2).click();
  await q(".ctrl-check input").uncheck();
  await button.click(); await slider.press("End"); await button.click();
  near((await saved())[1].r[1], 4 * Math.PI ** 2 / 9.8);
  assert.equal((await saved())[1].r[2], 0);
  const personal = await saved();
  console.log("✓ compatibility, invalid data, reversible deletion, negative slope recovery, and zero-error limit");

  // In full-view mode the original prediction veil protects the stored fit.
  await p.evaluate(() => {
    localStorage.setItem("pl-layout", JSON.stringify("all"));
    for (const k of Object.keys(localStorage)) if (/^pl-(predict|guess)-/.test(k)) localStorage.removeItem(k);
  });
  await reload();
  await q(".pendulum-begin").waitFor();
  assert.deepEqual(await privateAccess(), []);
  await q(".pendulum-begin").click(); await button.waitFor(); await count(2);
  await p.evaluate(() => {
    localStorage.removeItem("pl-layout");
    localStorage.removeItem("pl-path");
    window.fitAccess.length = 0;
  });
  await p.goto(new URL("#" + id + "?step=try&explore=1", base).href, { waitUntil: "domcontentloaded" });
  await q("#sim-root.is-exploring").waitFor(); await settle();
  assert.deepEqual(await privateAccess(), []);
  await p.evaluate(id => {
    localStorage.setItem("pl-hw", JSON.stringify({ ids: [id, "ohms"] }));
    history.replaceState(null, "", "#" + id + "?step=try");
  }, id);
  await reload();
  await q('#exp-crumb a[href="#hw"]').waitFor({ state: "attached" });
  await count(0); await button.click(); await count(1);
  assert.deepEqual(await privateAccess(), []);
  assert.deepEqual(await saved(), personal);

  await p.evaluate(() => { localStorage.removeItem("pl-hw"); sessionStorage.setItem("pl-teacher-stage", "1"); });
  await p.reload({ waitUntil: "domcontentloaded" });
  await q("body.stage-only .sim-controls .btn-row .btn-primary").waitFor({ state: "attached" });
  await settle();
  assert.equal(await p.locator(".pendulum-ledger").count(), 0);
  assert.deepEqual(await privateAccess(), []);
  await p.evaluate(() => sessionStorage.removeItem("pl-teacher-stage"));
  await p.goto(new URL("#ohms?step=try", base).href, { waitUntil: "domcontentloaded" });
  await q('#sim-root[data-sim-id="ohms"] .sim-record-btn.primary').waitFor({ state: "attached" });
  assert.equal(await p.locator(".pendulum-fit").count(), 0);
  await p.evaluate(src => {
    const f = document.createElement("iframe");
    f.hidden = true; f.src = src; document.body.appendChild(f);
  }, new URL("#" + id + "?step=try", base).href);
  const frame = p.frameLocator("iframe[hidden]").last();
  const local = frame.locator(".sim-controls .btn-row .btn-primary").first();
  await local.waitFor({ state: "attached" });
  await local.evaluate(b => b.click()); await settle();
  assert.deepEqual(await local.evaluate(() => window.fitAccess), []);
  assert.deepEqual(await saved(), personal);
  assert.deepEqual(errors, []);
  console.log("✓ full view, homework, teacher, unrelated experiment and hidden iframe");
  await ctx.close();
}

(async () => {
  if (output) fs.mkdirSync(output, { recursive: true });
  const browser = await require("playwright")[engine].launch();
  try { await run(browser, false); await run(browser, true); }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
