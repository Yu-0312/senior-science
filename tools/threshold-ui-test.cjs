#!/usr/bin/env node
/* Site-level Threshold regression. No writes to the site or an existing
 * browser profile. All observations come from clicks, taps and keyboard
 * actions. Replay is read only and checked against what was displayed.
 *
 * node threshold-ui-test.cjs --base http://127.0.0.1:49664/ --width 390
 * node threshold-ui-test.cjs --base https://senior-science.vercel.app/ --ja --browser webkit
 * Optional --out <dir> --shots --solid --lang zh|ja --height 844 --timeout 9000
 * Use --core to exercise the dark-meter and receiver sequence plus
 * report/teacher isolation. --solid requests WebGL on three benches.
 * --restricted simulates a full quota in an extra, isolated profile.
 * --motion checks keyboard and motion preference changes while scanning.
 * --receiver-first checks a different valid activity order.
 * --pdf saves Chromium PDFs only with --out. --json emits one JSON record.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const playwright = require('playwright');
const cli = process.argv.slice(2);
const has = flag => cli.includes('--' + flag);
function option(name, fallback) {
  const prefix = '--' + name + '=';
  const pair = cli.find(x => x.startsWith(prefix));
  if (pair) return pair.slice(prefix.length);
  const i = cli.indexOf('--' + name);
  return i >= 0 && cli[i + 1] ? cli[i + 1] : fallback;
}
const base = new URL(option('base', process.env.THRESHOLD_URL || 'http://127.0.0.1:49664/'));
base.hash = '';
const lang = has('ja') ? 'ja' : option('lang', /\/ja\/(?:index\.html)?$/.test(base.pathname) ? 'ja' : 'zh');
if (lang === 'ja' && !/\/ja\/(?:index\.html)?$/.test(base.pathname)) {
  base.pathname = base.pathname.replace(/(?:index\.html)?$/, '').replace(/\/?$/, '/') + 'ja/';
}
const engine = option('browser', 'chromium');
const width = Number(option('width', 390)), height = Number(option('height', width > 880 ? 900 : 844));
const timeout = Number(option('timeout', 9500));
const directory = option('out', has('shots') ? 'threshold-ui-results' : '');
if (directory) fs.mkdirSync(directory, { recursive: true });
const storageKey = 'pl-threshold-v1';
const modeNames = ['dark', 'trace', 'arrival', 'stop', 'sensor', 'receiver', 'message', 'fit', 'guided', 'mystery', 'twins'];
const tag = 'LAB-UI-' + Date.now().toString(36).toUpperCase();
const endTag = tag + '-END';
const note = tag + '-BEGIN\n' + ('Light and metal. Measured under one lamp.\n').repeat(37) + endTag;
const printToken = 'TEACHER-DEMO-ONLY';
const result = {
  base: base.href, engine, lang, width, height,
  steps: [], routes: [], checks: 0, findings: [], warnings: [], evidence: {}, screenshots: []
};
const filePrefix = [engine, lang, width].join('-');
const file = name => path.join(directory, filePrefix + '-' + name);
const start = Date.now();
let page, browser, context, phase = 'launch';
const $ = selector => page.locator(selector);
const key = id => $('[data-th="' + id + '"]');
const visible = id => key(id).isVisible();
const rawStore = () => page.evaluate(k => localStorage.getItem(k), storageKey);
const root = '#threshold-view';
function log(name) {
  phase = name;
  result.steps.push(name);
  if (has('verbose') && !has('json')) console.log('•', name);
}
function report(id, detail, warning = false) {
  const target = warning ? result.warnings : result.findings;
  const issue = { id, phase, route: page ? new URL(page.url()).hash : '', detail };
  if (!target.some(x => x.id === id && x.route === issue.route && x.detail === detail)) {
    target.push(issue);
    console.error(warning ? 'NOTE' : 'FAIL', id, phase, detail);
  }
}
function check(test, id, detail = '') {
  result.checks++;
  if (!test) report(id, String(detail));
  return !!test;
}
function requireCheck(test, id, detail = '') {
  if (!check(test, id, detail)) throw new Error(id + ': ' + detail);
}
const near = (x, y, eps = 1e-10) => Math.abs(x - y) < eps;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const status = () => $('.th-status').innerText();
const stats = () => $('.th-below .th-stat strong').allInnerTexts();
const input = async id => Number(await key(id).inputValue());
// Exercise the clock through normal student controls. A pair can share a
// screen pixel without being simultaneous. Compare both the precise time
// and the visible position instead of spreading points to improve spacing.
async function verifyClock(kind, fraction, expected) {
  const read = await $('.th-pass-clock').evaluate(clock => {
    const axis = clock.querySelector('.th-pass-axis').getBoundingClientRect();
    const inspect = node => {
      const box = node.getBoundingClientRect();
      const value = parseFloat(node.style.getPropertyValue('--pass')) / 100;
      return { value, done: node.classList.contains('done'), touch: node.classList.contains('touch'),
        visible: box.width > 0 && box.height > 0, top: box.top, bottom: box.bottom,
        offset: box.x + box.width / 2 - axis.x - axis.width * value };
    };
    return { hand: inspect(clock.querySelector('.th-pass-hand')),
      lanes: Array.from(clock.querySelectorAll('.th-pass-lane'), lane =>
        Array.from(lane.querySelectorAll('.th-pass-mark:not([hidden])'), inspect)) };
  });
  const [a, b] = read.lanes, marks = [...a, ...b];
  if (!check(a.length === 1 && b.length === expected, 'sensor-contact-count', kind)) return;
  check(near(read.hand.value, fraction, 1e-9), 'sensor-hand-time', kind);
  check([read.hand, ...marks].every(m => m.visible && Math.abs(m.offset) < 1.1), 'sensor-clock-shifted', kind);
  check(marks.every(m => m.done === (fraction >= m.value - 1e-9)), 'sensor-clock-fill', kind);
  check(!a[0].touch && b.every(m => m.touch === (kind === 'turn')), 'sensor-touch-shape', kind);
  if (b.length === 2) {
    check(b[0].value < b[1].value && near(b[0].value + b[1].value, 1), 'sensor-out-and-back', kind + ' ' + JSON.stringify(b.map(m => m.value)));
    check(b[0].bottom < b[1].top, 'sensor-clock-overlap', kind);
  }
  if (kind === 'near') {
    check(near(a[0].value, 0.0025359, 5e-8) && near(b[0].value, 0.0025361, 5e-8),
      'sensor-clock-precision', JSON.stringify([a[0].value, b[0].value]));
  }
  if (kind === 'return') {
    check(near(b[1].value, fraction) && b[1].done, 'sensor-exact-return', b[1].value);
  }
}

async function shot(name) {
  if (!has('shots')) return;
  if (await $('.th-stage').isVisible() && !(await $('dialog[open]').count())) {
    await $('.th-stage').evaluate(e => {
      const y = scrollY + e.getBoundingClientRect().top;
      scrollTo({top: y - (innerWidth >= 900 ? 195 : 76), behavior: 'instant'});
    });
  }
  const where = file(name + '.png');
  await page.screenshot({ path: where, fullPage: false, animations: 'disabled' });
  result.screenshots.push(where);
}

async function freshPage() {
  if (context) await context.close();
  context = await browser.newContext({
    viewport: { width, height }, locale: lang === 'ja' ? 'ja-JP' : 'zh-TW',
    hasTouch: width <= 620, isMobile: width <= 620, deviceScaleFactor: 1,
    reducedMotion: 'reduce', acceptDownloads: true, serviceWorkers: 'block'
  });
  // Count the real button's print call. Exercise the print stylesheet and
  // Chromium's actual PDF renderer separately, without an OS print dialog.
  await context.addInitScript(() => {
    try { localStorage.setItem('pl-view3d','2d'); } catch (e) {}
    window.__thresholdPrintCalls = 0;
    window.print = () => { window.__thresholdPrintCalls++; };
  });
  page = await context.newPage();
  page.setDefaultTimeout(timeout);
  page.setDefaultNavigationTimeout(Math.max(20000, timeout));
  page.on('pageerror', err => report('pageerror', err.stack?.slice(0, 560) || err.message));
  page.on('request', request => {
    if (request.url().includes(tag) || request.postData()?.includes(tag)) report('private-note-in-request', 'Sentinel in network request');
  });
  page.on('response', response => {
    if (/\/(?:js\/threshold|css\/threshold)/.test(response.url()) && response.status() >= 400) {
      report('module-http', new URL(response.url()).pathname + ' ' + response.status());
    }
  });
  page.on('console', message => {
    if (message.type() === 'error' && !/favicon|WebGL:/.test(message.text())) {
      report('console-error', message.text().slice(0, 280), true);
    }
  });
}
async function click(id) {
  const target = key(id);
  await target.waitFor({ state: 'visible' });
  if (width <= 620) await target.tap();
  else await target.click();
}
async function route(mode, teacher = false, expected = mode) {
  const n = String(modeNames.indexOf(expected) + 1).padStart(2, '0');
  await page.waitForFunction(({ mode, teacher, n }) => {
    const p = new URLSearchParams(location.hash.split('?')[1]);
    // A same-document navigation can update text before WebKit resolves
    // display on the remounted section. Require an actual layout box and
    // the new heading, then check Playwright visibility independently.
    const stage = document.querySelector('#threshold-view');
    return p.get('threshold') === mode && (p.get('teach') === '1') === teacher &&
      stage?.querySelector('.th-kicker')?.textContent.includes(n) &&
      !!stage.querySelector('h1')?.textContent && stage.getBoundingClientRect().height > 0;
  }, { mode, teacher, n });
  const hash = new URL(page.url()).hash;
  result.routes.push(hash);
  check(hash === '#photoelectric?threshold=' + mode + (teacher ? '&teach=1' : ''), 'route-leak', hash);
  check(!page.url().includes(tag), 'private-note-in-link');
  check(await $(root).isVisible(), 'stage-hidden', hash);
  check((await $(root + ' h1').count()) === 1, 'heading-count');
}
async function visit(mode, teacher = false, expected = mode) {
  await page.goto(base.href + '#photoelectric?threshold=' + mode + (teacher ? '&teach=1' : ''), { waitUntil: 'domcontentloaded' });
  await route(mode, teacher, expected);
}
async function book(keyToRead = 'dark') {
  const restored = await page.evaluate(({ k, mode }) => {
    const raw = localStorage.getItem(k);
    const data = raw && JSON.parse(raw);
    const valid = !!raw && window.ThresholdLab.validBackup(raw);
    const s = data?.records?.[mode] ? window.ThresholdPhysics.restore(data.records[mode]) : null;
    return { valid, s };
  }, { k: storageKey, mode: keyToRead });
  requireCheck(restored.valid && restored.s?.mode === keyToRead, 'invalid-persisted-record', keyToRead);
  return restored.s;
}

async function layout(name) {
  const result = await page.evaluate(() => {
    const scope = document.querySelector('dialog.th-pop[open]') || document.querySelector('#threshold-view');
    const bounds = scope.getBoundingClientRect();
    const failures = [];
    if (document.documentElement.scrollWidth > innerWidth + 2) failures.push('page ' + document.documentElement.scrollWidth + ' > ' + innerWidth);
    if (scope.scrollWidth > scope.clientWidth + 2) failures.push('pane ' + scope.scrollWidth + ' > ' + scope.clientWidth);
    if (bounds.left < -2 || bounds.right > innerWidth + 2) failures.push('pane outside viewport');
    if (/\b(?:undefined|NaN|Infinity)\b/.test(scope.innerText)) failures.push('invalid numeric or text label');
    for (const el of scope.querySelectorAll('button,a,input,summary,output,.th-stat strong,.th-range,.th-stamp,textarea')) {
      if (!el.getClientRects().length || !el.checkVisibility?.() && el.checkVisibility) continue;
      const b = el.getBoundingClientRect();
      const name = el.dataset.th || el.className || el.tagName;
      if (el.closest('details:not([open])') && el.tagName !== 'SUMMARY') continue;
      if (b.left < bounds.left - 2 || b.right > bounds.right + 2) failures.push(name + ' outside panel');
      if (el.tagName === 'BUTTON' && !el.textContent.trim() && !el.getAttribute('aria-label')) failures.push(name + ' unlabeled');
      if (el.tagName === 'INPUT' && el.type === 'range' && (!el.getAttribute('aria-label') || !el.getAttribute('aria-valuetext'))) failures.push(name + ' missing range label');
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 3 && el.tagName !== 'TEXTAREA') failures.push(name + ' clipped by ' + (el.scrollWidth - el.clientWidth));
    }
    return Array.from(new Set(failures)).slice(0, 12);
  });
  check(!result.length, 'layout-' + name, result.join(', '));
}
async function setRange(id, wanted) {
  const slider = key(id);
  const { lo, hi, current, step, w, h, thumb } = await slider.evaluate(input => ({
    lo: Number(input.min), hi: Number(input.max), current: input.valueAsNumber,
    step: Number(input.step) || 1, w: input.clientWidth, h: input.clientHeight,
    thumb: parseFloat(getComputedStyle(input, '::-webkit-slider-thumb').width) || 23
  }));
  requireCheck(wanted >= lo && wanted <= hi, 'range-outside', id + ' ' + wanted + ' in ' + lo + '..' + hi);
  if (current === wanted) return;
  if (wanted === lo || wanted === hi) await slider.press(wanted === lo ? 'Home' : 'End');
  else if (Math.abs(wanted - current) <= step) await slider.press(wanted < current ? 'ArrowLeft' : 'ArrowRight');
  else {
    // The native thumb center stops one radius short of each end.
    const radius = (thumb > 10 && thumb < 46 ? thumb : 23) / 2;
    const x = radius + (w - 2 * radius) * (wanted - lo) / (hi - lo);
    await slider.click({ position: { x, y: h * 0.5 } });
  }
  let value = await input(id);
  for (let i = 0; value !== wanted && i < 10; i++) {
    await slider.press(value < wanted ? 'ArrowRight' : 'ArrowLeft');
    const next = await input(id);
    if (next === value) break;
    value = next;
  }
  requireCheck(value === wanted, 'range-target', id + ' aimed ' + wanted + ', read ' + value);
}
async function closeDialog() {
  await click('close');
  await $('dialog.th-pop[open]').waitFor({ state: 'detached' });
}
async function openReport() {
  await click('report');
  await $('dialog.th-report[open] .th-paper').waitFor();
}
async function choose(mode, teacher = false) {
  await click(teacher && !page.url().includes('teach=1') ? 'switch' : 'library');
  await click('go-' + mode);
  await route(mode, teacher);
}
async function graphPoint(percent) {
  const chart = $('.th-plot svg');
  await chart.scrollIntoViewIfNeeded();
  const pt = await chart.evaluate((svg, percent) => {
    const p = new DOMPoint(42 + 3.12 * percent, 101 - 84 * ((1239.841984 / 460 - 2.3) / 0.8) * 4 *
      (percent / 100) * (1 - percent / 100)).matrixTransform(svg.getScreenCTM());
    return { x: p.x, y: p.y, w: svg.clientWidth, h: svg.clientHeight };
  }, percent);
  await page.mouse.click(pt.x, pt.y);
  const actual = await input('clock');
  return check(actual === percent, 'graph-hit-testing', 'SVG ' + pt.w + '×' + pt.h + ' aimed ' + percent + '%, read ' + actual + '%');
}
async function solid(stage = 'opening') {
  if (!has('solid')) return;
  const before = await rawStore();
  await click('solid');
  await page.waitForFunction(() => !document.querySelector('[data-th="solid"]').disabled);
  const canvas = $('.th-space canvas').first();
  if (await canvas.isVisible()) {
    const dimensions = await canvas.evaluate(c => [c.width, c.height, c.clientWidth, c.clientHeight]);
    check(dimensions.every(x => x > 20), '3d-size', dimensions);
    check((await canvas.getAttribute('aria-label'))?.length > 8, '3d-no-description', stage);
    if (stage === 'sensor') {
      const caption = await $('.th-space .tr-volts').innerText();
      check(caption.includes('A 0.39 V') && caption.includes('B 0.40 V'), '3d-sensor-volts', caption);
      check(await $('.th-space [data-handle=probe]').isEnabled(), '3d-probe-missing');
    }
    if (stage === 'opening') {
      check(!/鈉|鎂|ナトリウム|マグネシウム|Sodium|Magnesium/i.test(await canvas.getAttribute('aria-label')), '3d-disclosed-sample');
    }
    await shot('solid-' + stage);
    await click('flat');
    check(await $('.th-glass').isVisible(), '2d-not-restored');
    check((await $('.th-space canvas').count()) === 0, '3d-not-disposed');
    (result.evidence.webgl ??= {})[stage] = dimensions;
  } else {
    check(await $('.th-glass').isVisible(), 'no-fallback');
    report('3d-unavailable', await status(), true);
    (result.evidence.webgl ??= {})[stage] = 'fallback';
  }
  check(before === await rawStore(), 'view-toggle-recorded');
}

async function studentEntry() {
  log('original lesson and sealed tubes');
  await page.goto(base.href + '#photoelectric', { waitUntil: 'domcontentloaded' });
  await $('#exp-threshold').waitFor();
  check(await page.evaluate(l => document.documentElement.lang.startsWith(l), lang), 'wrong-language', lang);
  {
    const initial = await rawStore();
    check(initial === null, 'already-has-progress');
  }
  const entry = $('#exp-threshold');
  check((await entry.getAttribute('href')) === '#photoelectric?threshold=dark', 'entry-link');
  check(await entry.isVisible(), 'entry-inaccessible');
  await entry.click();
  await route('dark');
  await key('pulse').waitFor();
  check(await page.evaluate(() => document.activeElement === document.querySelector('#threshold-view h1')), 'entry-focus');
  check(!await $('#exp-threshold').isVisible(), 'original-lesson-not-hidden');
  check(await key('pulse').isDisabled(), 'duplicate-enabled');
  check(await $('.th-shot').count() === 1, 'opening-row-count');
  const sealed = await $(root).innerText();
  check(!/鈉|鎂|ナトリウム|マグネシウム|Sodium|Magnesium/i.test(sealed), 'sealed-sample-disclosed');
  check((await $('.th-glass [data-tube]').count()) === 2, 'tube-count');
  await layout('opening');
  await shot('dark');
  await solid();

  await click('library');
  for (const blocked of ['trace', 'arrival', 'sensor', 'stop', 'fit', 'message']) {
    check(await key('go-' + blocked).isDisabled(), 'early-unlock', blocked);
  }
  for (const open of ['dark', 'receiver', 'guided', 'mystery', 'twins']) {
    check(await key('go-' + open).isEnabled(), 'missing-independent-route', open);
  }
  await layout('library');
  await page.keyboard.press('Escape');
  await $('dialog.th-pop[open]').waitFor({ state: 'detached' });
  check(new URL(page.url()).hash === '#photoelectric?threshold=dark', 'escape-navigated');
  await openReport();
  check(!/鈉|鎂|ナトリウム|マグネシウム|Sodium|Magnesium/i.test(await $('.th-paper').innerText()), 'sealed-report-disclosed');
  await closeDialog();

  log('photon rate and zero-voltage controls');
  await click('lamp-bright');
  const empty = await stats();
  check(empty.slice(-2).every(x => x === '—'), 'unmeasured-signal', empty);
  await click('pulse');
  {
    const pair = await stats();
    check(pair.slice(-2).every(x => x === '0'), 'bright-filter', pair);
  }
  await setRange('brake', 0);
  check(await key('pulse').isEnabled(), 'zero-flash-disabled');
  await click('pulse');
  check(!await visible('diagnose-A'), 'fivefold-unlocked');
  await click('lamp-blue');
  check((await stats()).slice(-2).every(x => x === '—'), 'copied-fivefold');
  await click('pulse');
  await key('diagnose-A').waitFor();
  const zero = (await stats()).slice(-2);
  requireCheck(zero.filter(x => x === '0').length === 1 && !zero.includes('—'), 'ambiguous-control', zero);
  // Infer the source from the visible meter, never from a stored seed.
  const source = zero[0] === '0' ? 'B' : 'A', wrong = source === 'A' ? 'B' : 'A';
  await click('diagnose-' + wrong);
  check(await $('.th-status.warn').isVisible(), 'missing-diagnosis-feedback');
  const rejected = await book();
  check(!rejected.opened && rejected.corrected && rejected.shots.length === 4, 'incorrect-diagnosis-revealed');
  await click('replay-80');
  check((await stats()).slice(-2).every(x => x === '0'), 'wrong-replay-80');
  await click('replay-0');
  check(same((await stats()).slice(-2), zero), 'wrong-replay-0');
  const played = await book();
  check(played.replayCount === 2 && played.shots.length === 4, 'replay-created-shot');
  await $('.th-log summary').click();
  await click('shot-0');
  await click('shot-2');
  check(!await visible('pin-pair'), 'multifactor-pair-accepted');
  await click('shot-2');
  await click('shot-3');
  await click('pin-pair');
  const selected = (await book()).recordedPair;
  check(same(selected?.changes, ['voltage']) && same(selected?.gains, [source]), 'wrong-comparison');
  await layout('ledger');
  await click('diagnose-' + source);
  await route('trace');
  const open = await book();
  check(open.source === source && open.shots.length === 4 && open.evidence === null, 'wrong-opened-source');
}

async function studentTrace() {
  log('two interior stops and reversible evidence');
  await layout('trace');
  await setRange('clock', 49);
  await key('clock').press('ArrowRight');
  check((await input('clock')) === 50, 'turn-key-snapped');
  check(!await visible('direction'), 'turn-counted-as-pair');
  check(await page.evaluate(() => document.activeElement.dataset.th === 'clock'), 'range-lost-focus');
  await click('unpin');
  const aimed = await graphPoint(24);
  if (!aimed) {
    if (await visible('unpin')) await click('unpin');
    await click('outward');
  }
  await setRange('clock', 75);
  check(!await visible('direction'), 'near-miss-counted');
  await setRange('clock', 76);
  await key('direction').waitFor();
  await click('energy');
  check(await $('.th-status.warn').isVisible(), 'missing-kinetic-feedback');
  check(!(await book()).evidence, 'wrong-claim-recorded');
  await click('instant-24');
  const outward = await stats();
  await click('instant-76');
  const backward = await stats();
  check(outward[0] === backward[0] && outward[2] === backward[2] && outward[1] !== backward[1], 'pass-values', [outward, backward]);
  await shot('trace');
  await click('direction');
  const solved = await book();
  {
    const evidence = solved.evidence;
    requireCheck(evidence?.out === 24 && evidence?.back === 76, 'missing-pass-witness');
    check(near(evidence.kinetic + 0.8 * evidence.position, 1239.841984 / 460 - 2.3), 'kinetic-violation');
  }
  check(solved.shots.length === 4, 'trace-created-shot');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('trace');
  check(await visible('next-arrival'), 'missing-persisted-trace');
  check(same((await book()).evidence, solved.evidence), 'changed-on-reload');
  await click('next-arrival');
  await route('arrival');
}
async function studentLeads() {
  log('signal swap with both brake settings');
  const before = await book();
  requireCheck(before.evidence && before.quietMeter, 'lead-test-unavailable');
  await click('wire-open');
  await key('wire-plug-0').waitFor();
  const board = page.locator('svg.th-wire-board');
  const table = page.locator('.th-wire-values tbody');
  const crossed = () => table.locator('tr').nth(1).evaluate(t => t.classList.contains('th-wire-on'));
  await layout('leads-straight');
  check(!await crossed(), 'premature-swap');
  // A release away from a socket and Escape must never change a route.
  const drag = async (dy, cancel = false) => {
    await board.scrollIntoViewIfNeeded();
    const p = await board.boundingBox();
    const x = p.x + p.width * 316 / 436;
    const y = p.y + p.height * 92 / 262;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + p.height * dy / 262, {steps: 5});
    if (cancel) await page.keyboard.press('Escape');
    await page.mouse.up();
  };
  if (engine === 'chromium' && width <= 620) {
    const cdp = await context.newCDPSession(page);
    try {
      const touchWire = async (from, cancel) => {
        await board.evaluate(e => e.scrollIntoView({behavior: 'instant', block: 'center'}));
        const b = await board.boundingBox();
        const point = y => ({x: b.x + b.width * 316 / 436, y: b.y + b.height * y / 262, id: 2});
        const send = (type, pts) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: pts});
        await send('touchStart', [point(from)]);
        for (let step = 1; step <= 6; step++)
          await send('touchMove', [point(from + (from === 92 ? 1 : -1)*19*step)]);
        check((await board.getAttribute('data-dragging')) !== null, 'wire-touch-lost-before-release');
        await send(cancel ? 'touchCancel' : 'touchEnd', []);
        check((await board.getAttribute('data-dragging')) === null, 'wire-touch-still-held');
      };
      await touchWire(92, true);
      check(!await crossed() && !(await book()).leadTests.length, 'touch-cancel-changed-leads');
      await touchWire(92, false);
      check(await crossed(), 'touch-cross');
      await touchWire(206, false);
      check(!await crossed() && !(await book()).leadTests.length, 'touch-return');
    } finally { await cdp.detach(); }
  }
  await drag(43);
  check(!await crossed(), 'unseated-plug');
  await key('wire-plug-0').focus();
  await drag(114, true);
  check(!await crossed(), 'cancelled-swap');
  await drag(114);
  check(await crossed(), 'physical-swap');
  check(!(await book()).leadTests.length, 'swap-without-pulse');
  check(await page.locator('.th-stamp').getAttribute('data-reading') === 'pending', 'unmeasured-leads');
  await layout('leads-unmeasured');
  await click('wire-pulse');
  const dark = await book();
  check(dark.leadTests.length === 1 && !dark.leadTests[0].a && !dark.leadTests[0].b, 'braked-leads');
  await click('wire-0');
  await key('wire-plug-1').press('Enter');
  check(!await crossed(), 'keyboard-rewire');
  await key('wire-plug-1').press('Space');
  check(await crossed(), 'keyboard-swap');
  await key('wire-pulse').press('Enter');
  const after = await book(), test = after.leadTests.find(t => t.ticks === 0);
  requireCheck(after.leadTests.length === 2 && !!test, 'missing-rerouted-signal');
  check(test.a !== test.b && test[after.quietMeter.toLowerCase()], 'illuminated-wrong-meter');
  check(same(before.shots, after.shots) && same(before.evidence, after.evidence), 'changed-collector-data');
  check(!after.checkedBoth && !after.arrivalNote, 'swapping-was-counted-as-uv');
  check(await table.locator('[aria-current=true]').count() === 1, 'unclear-routing-row');
  await layout('leads-energized');
  await shot('switch');
  await page.reload({waitUntil: 'domcontentloaded'});
  await route('arrival');
  check(same(after.leadTests, (await book()).leadTests), 'lost-cross-check');
  await click('wire-open');
  await click('wire-0');
  await click('wire-pulse');
  check(await crossed() && await page.locator('.th-stamp').getAttribute('data-reading') === 'measured', 'lost-crossed-reading');
  await click('wire-open');
}
async function studentArrival() {
  await studentLeads();
  log('UV shared clock and unrounded first arrival');
  check(await key('flash-ultraviolet').isEnabled(), 'missing-bright-control');
  await click('flash-bright');
  check(!await visible('pin-arrival'), 'blue-arrival-enabled');
  const before = (await book()).shots.length;
  await click('flash-ultraviolet');
  await key('shared').waitFor();
  {
    const s = await book();
    check(s.shots.length === before + 1 && s.checkedBoth && !s.arrivalNote, 'uv-not-a-measurement');
  }
  await click('pin-arrival');
  check(!(await book()).arrivalNote && await $('.th-status.warn').isVisible(), 'two-arrivals-accepted');
  await setRange('shared', 55);
  await click('pin-arrival');
  check(!(await book()).arrivalNote, 'early-arrival-accepted');
  await key('shared').press('ArrowRight');
  requireCheck(await input('shared') === 56, 'shared-clock-step');
  await click('pin-arrival');
  const pinned = await book();
  check(pinned.arrivalNote?.percent === 56 && pinned.arrivalNote.first === pinned.source, 'single-arrival-rejected');
  check(pinned.shots.length === before + 1, 'uv-replay-created-shot');
  await layout('arrival');
  await shot('arrival');
  await click('next-stop');
  await route('stop');
}
async function studentStop() {
  log('stopping-voltage bracket and sensor contact times');
  await click('middle');
  check(await input('brake') === 40, 'initial-midpoint');
  const pending = await book();
  check(!pending.current && !pending.a.flight && !pending.b.flight && pending.high === 80, 'cutoff-premature-reading');
  await click('pulse');
  check((await book()).high === 40, 'miss-not-recorded');
  await key('brake').press('ArrowLeft');
  check(await input('brake') === 39, 'brake-key-step');
  await click('pulse');
  const measured = await book();
  requireCheck(measured.low === 39 && measured.high === 40 && measured.stage === 'complete', 'cutoff-bracket');
  check((await $('.th-formula').innerText()).includes('0.39 V') && (await $('.th-formula').innerText()).includes('0.40 V'), 'cutoff-formula');
  await layout('stop');
  await click('next-sensor');
  await route('sensor');
  await setRange('probe', 10);
  await setRange('flight-time', 0);
  await verifyClock('near', 0, 2);
  const close = await stats();
  check(close[0]?.includes('0.25359%') && close[1]?.includes('0.25361%'), 'sensor-times-rounded', close);
  await click('tangent');
  const position = (1239.841984 / 460 - 2.30) / 0.40;
  await setRange('flight-time', 500);
  await verifyClock('turn', 0.5, 1);
  const tangent = (await key('probe').getAttribute('aria-valuetext')) || '';
  check(tangent.includes((position * 100).toFixed(4)), 'tangent-rounded', tangent);
  check((await stats())[1]?.includes('50.00%'), 'missing-tangent', await stats());
  await key('probe').press('ArrowLeft');
  const left = await input('probe');
  await verifyClock('before', 0.5, 2);
  await click('tangent');
  await key('probe').press('ArrowRight');
  const right = await input('probe');
  await verifyClock('beyond', 0.5, 0);
  check(left === Math.floor(position * 1000) && right === Math.ceil(position * 1000), 'vernier-off-grid',
    'expected ' + Math.floor(position * 1000) + '/' + Math.ceil(position * 1000) + ', got ' + left + '/' + right);
  await setRange('flight-time', 627);
  await click('follow-electron');
  await verifyClock('return', 0.627, 2);
  const times = await stats();
  check(times[1]?.includes('37.30%') && times[1]?.includes('62.70%'), 'wrong-contact-times', times);
  await click('pin-time');
  const recorded = await book();
  requireCheck(near(recorded.pinned?.time, 0.627), 'shared-time-not-pinned');
  check(same(recorded.pinned.pair, recorded.sensorNote?.pair), 'mismatched-flight-record');
  check(recorded.shots.length === measured.shots.length, 'sensor-created-shot');
  await layout('sensor');
  await shot('sensor');
  await solid('sensor');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('sensor');
  const after = await input('flight-time');
  check(after === 627, 'sensor-time-not-restored', 'pinned 62.7%, reloaded ' + (after / 10) + '%');
  check(same((await book()).sensorNote, recorded.sensorNote), 'sensor-lost');
  await click('back-stop');
  await route('stop');
  await click('larger');
  check((await book()).prediction === true, 'prediction-missing');
  check(!/截止電壓也不變|預測符合模型/.test(await status()), 'prediction-answered-before-test');
  await click('next-receiver');
  await route('receiver');
}
async function studentReceiver() {
  log('eight-pulse receiver, forecast and both supply extremes');
  await key('scan').waitFor();
  const pulseValues = () => $('.th-pulse strong').allInnerTexts();
  const testExtremes = async r => {
    for (const k of ['lower','upper','lower']) {
      const row = r.stress[k];
      await click('scan-' + k);
      check(await active('scan-' + k) && same(await pulseValues(), row.counts.map(String)) &&
        (await $('.th-scope').innerText()).includes((row.ticks / 100).toFixed(2) + ' V'), 'wrong-extreme-readout', k);
    }
    const unchanged = await book('receiver');
    check(unchanged.attempts === r.attempts && same(unchanged.scans, r.scans), 'preview-added-scan');
  };
  const pins = () => $('.th-pulse.violet').evaluateAll(nodes => nodes.map(b => Number(b.dataset.th.split('-')[1])));
  const label = await $('.th-stamp').innerText();
  const wavelength = Number(label.match(/\b(410|420|430)\s*nm/)?.[1]);
  requireCheck(!!wavelength, 'receiver-color', label);
  const top = Math.floor(100 * (1239.841984 / wavelength - 2.30));
  const center = Math.floor((40 + top) / 2);
  check((await input('receiver-voltage')) === 39, 'receiver-ignored-bracket');
  check(await $('.th-pulse.unknown').count() === 5 && !(await pins()).length, 'hidden-pulses-revealed');
  check((await pulseValues()).every(n => n === '—'), 'unmeasured-pulse-counts');
  await click('scan');
  check(same(await pulseValues(), ['1','5','1','1','5','1','1','5']), 'wrong-bright-counts');
  check((await pins()).length === 0, 'violet-before-clear');
  await click('pulse-0');
  check(await key('pulse-0').getAttribute('aria-pressed') === 'true', 'inspect-pulse');
  await setRange('receiver-voltage', 40);
  check((await pulseValues()).every(n => n === '—'), 'new-setting-old-counts');
  await click('scan');
  const channels = await pins();
  check(channels.length === 2 && channels.every(i => [0, 2, 3, 5, 6].includes(i)), 'wrong-violet-pulses', channels);
  const clear = await pulseValues();
  check(clear.every((n, i) => n === (channels.includes(i) ? '1' : '0')), 'wrong-violet-counts', clear);
  const findings = await $('.th-below .th-evidence').innerText();
  check(['1×', '5×', '0.39 V', '0.40 V'].every(t => findings.includes(t)), 'missing-rate-evidence', findings);
  await setRange('forecast', 39);
  await click('estimate');
  check(await $('.th-status.warn').isVisible(), 'bad-forecast-accepted');
  const r = await book('receiver');
  check(r.estimate === null && r.scans.length === 2, 'forecast-invented-scan');
  await click('skip-forecast');
  await click('read-39');
  const replay = await book('receiver');
  check(replay.scans.length === 2 && replay.ticks === 39, 'scan-replay-created-data');
  await click('forecast-mode');
  check(await input('forecast') === 39, 'lost-forecast-draft');
  await setRange('forecast', top + 1);
  await click('estimate');
  const proposed = await book('receiver');
  check(proposed.estimate === top + 1 && !proposed.current && proposed.scans.length === 2, 'forecast-counted-as-evidence');
  check((await pulseValues()).every(n => n === '—'), 'forecast-shows-reading');
  await click('scan');
  check((await pulseValues()).every(n => n === '0'), 'upper-bound-not-dark');
  await setRange('receiver-voltage', top);
  await click('scan');
  await key('stress').waitFor();
  const ready = await book('receiver');
  check(ready.firstClear === 40 && ready.lastClear === top && ready.forecastDifference === -1, 'violet-bracket');
  await click('stress');
  const failed = await book('receiver');
  check(!failed.finished && failed.attempts === 1 && failed.stress.lower.signal === 'noise', 'weak-supply-accepted');
  await testExtremes(failed);
  check(!await visible('next-message') && await key('stress').isDisabled(), 'premature-message');
  await setRange('receiver-voltage', 80 - ready.drift);
  await click('stress');
  const tooHigh = await book('receiver');
  check(!tooHigh.finished && tooHigh.stress.upper.signal === 'dark', 'overvoltage-accepted');
  await testExtremes(tooHigh);
  await setRange('receiver-voltage', center);
  await click('stress');
  await key('next-message').waitFor();
  const passed = await book('receiver');
  requireCheck(passed.finished && passed.scans.length === 4 && passed.attempts === 3, 'receiver-not-calibrated');
  check(passed.stress.lower.ticks === center - ready.drift && passed.stress.upper.ticks === center + ready.drift, 'wrong-stress-voltage');
  check(same(passed.stress.lower.counts, passed.stress.upper.counts), 'changed-violet-at-extremes');
  await testExtremes(passed);
  result.evidence.receiver = { wavelength, channels, top, center, drift: passed.drift };
  await layout('receiver');
  await shot('receiver');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('receiver');
  check(same((await book('receiver')).stress, passed.stress), 'stress-lost');
  const selected = channels.find(index => index !== passed.selectedPulse);
  await click('pulse-' + selected);
  check(await key('pulse-' + selected).getAttribute('aria-pressed') === 'true', 'completed-pulse-selection');
}

async function dragPixels() {
  const pen = $('.th-pen');
  await pen.evaluate(node => node.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.waitForFunction(() => {
    const b = document.querySelector('[data-th="ink-0"]');
    const r = b.getBoundingClientRect();
    return b === document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
  });
  const centers = await pen.locator('button').evaluateAll(cells => [0, 9, 36, 54, 63].map(i => {
    const r = cells[i].getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, width: r.width, height: r.height };
  }));
  const { width: cellWidth, height: cellHeight } = centers[0];
  result.evidence.paintTarget = [Number(cellWidth.toFixed(1)), Number(cellHeight.toFixed(1))];
  if (engine === 'chromium' && width <= 620) {
    const cdp = await context.newCDPSession(page);
    try {
      const point = p => ({ x: p.x, y: p.y, radiusX: 2, radiusY: 2, id: 7 });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point(centers[0])] });
      for (const p of centers.slice(1)) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point(p)] });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      result.evidence.drag = 'touch';
    } finally {
      await cdp.detach();
    }
  } else {
    await page.mouse.move(centers[0].x, centers[0].y);
    await page.mouse.down();
    for (const p of centers.slice(1)) await page.mouse.move(p.x, p.y);
    await page.mouse.up();
    result.evidence.drag = 'mouse';
  }
  await page.waitForFunction(() => !document.querySelector('[data-th="undo"]')?.disabled);
}
const pixels = () => $('.th-pen .th-cell').evaluateAll(nodes => nodes.map(el => el.getAttribute('aria-pressed') === 'true'));
const powers = () => $('.th-lamp .th-cell').evaluateAll(nodes => nodes.map(el => el.dataset.power));
const count = a => a.filter(Boolean).length;
async function studentMessage() {
  log('8×8 sender, filters, touch stroke and keyboard');
  await click('next-message');
  await route('message');
  await key('filter-low').waitFor();
  const r = await book('receiver');
  const voltageRows = [r.lastNoise, r.stress.lower.ticks, r.stress.upper.ticks, r.firstDark];
  for (const [i, k] of ['blue','low','high','dark'].entries()) {
    check((await key('filter-' + k).innerText()).includes((voltageRows[i] / 100).toFixed(2)), 'wrong-message-voltage', k);
  }
  const heart = await pixels();
  requireCheck(heart.length === 64 && count(heart) > 0 && count(heart) < 64, 'missing-initial-picture');
  check((await powers()).every(v => v === '1') && await key('pin-message').isDisabled(), 'initial-noise-signal');
  await click('bright');
  const bright = await powers();
  check(bright.every((n, i) => n === (heart[i] ? '1' : '5')), 'bright-changes-violet');
  check((await stats()).some(t => t.includes(String(320 - 4 * count(heart)))), 'wrong-raster-count');
  await click('filter-dark');
  check((await powers()).every(n => n === '0') && await key('pin-message').isDisabled(), 'dark-still-visible');
  await click('filter-low');
  check((await powers()).every((n, i) => n === String(+heart[i])), 'low-supply-scrambles-picture');
  await click('faint');
  await click('filter-high');
  check((await powers()).every((n, i) => n === String(+heart[i])), 'high-supply-scrambles-picture');
  if (has('motion')) await sweepMotion();
  await click('draw-wave');
  check(!same(await pixels(), heart), 'pattern-did-not-change');
  await click('undo');
  check(same(await pixels(), heart), 'restore-pattern');
  await click('draw-empty');
  check(count(await pixels()) === 0 && await key('pin-message').isDisabled(), 'blank-pin');
  if (width <= 620) {
    const small = (await key('ink-0').boundingBox()).width;
    await click('zoom-ink');
    check(await key('zoom-ink').getAttribute('aria-pressed') === 'true', 'zoom-state');
    const enlarged = (await key('ink-0').boundingBox()).width;
    check(enlarged > 1.65 * small && enlarged >= 24, 'small-expanded-drawing', small + ' → ' + enlarged);
    await layout('zoom');
    await shot('zoom');
  }
  await dragPixels();
  const diagonal = await pixels();
  check(diagonal.every((on, i) => on === (i % 9 === 0)), 'skipped-diagonal', diagonal.map((v,i) => v ? i : null).filter(v => v !== null));
  await click('undo');
  check(count(await pixels()) === 0, 'stroke-needs-multiple-undo');
  if (width <= 620) await click('zoom-ink');
  await key('ink-0').focus();
  await page.keyboard.press('ArrowRight');
  check(await page.evaluate(() => document.activeElement.dataset.th === 'ink-1'), 'sender-arrow-focus');
  await page.keyboard.press('Space');
  check((await pixels())[1] && count(await pixels()) === 1, 'keyboard-double-toggle');
  await page.keyboard.press('ArrowDown');
  check(await page.evaluate(() => document.activeElement.dataset.th === 'ink-9'), 'sender-next-row');
  await page.keyboard.press('Space');
  await click('ink-63');
  check(count(await pixels()) === 3 && (await pixels())[63], 'tap-toggle');
  await click('one-row');
  const row = await powers();
  check(row.slice(0, 8).every(n => n !== 'off') && row.slice(8).every(n => n === 'off'), 'sweep-mask');
  check(!await visible('sweep') && await key('pin-message').isDisabled(), 'early-read-pin-or-motion');
  await click('see-3');
  check((await powers()).filter(n => n !== 'off').length === 4, 'seek-to-fourth-pulse');
  await key('see-3').press('ArrowRight');
  const seek = await page.evaluate(() => ({
    active: document.activeElement.dataset.th, hot: document.querySelector('.th-lamp .hot')?.dataset.th,
    reading: document.querySelector('.th-probe-text')?.innerText,
    shown: document.querySelectorAll('.th-lamp button:not([data-power="off"])').length
  }));
  check(seek.active === 'see-4' && seek.hot === 'see-4' && seek.reading.includes('E1') && seek.shown === 5,
    'receiver-keyboard-stale', JSON.stringify(seek));
  await click('show-all');
  await click('bright');
  const edited = await pixels();
  check((await powers()).every((n, i) => n === String(+edited[i])), 'filtered-brightness');
  await click('pin-message');
  const pinned = await book('message');
  requireCheck(!!pinned.note && pinned.note.frames.length === 4, 'lost-picture-note');
  check(same(pinned.note.frames[1].violet, edited), 'wrong-ink-saved');
  check(same(pinned.note.frames.map(f => f.electrons), [320 - 4 * count(edited), count(edited), count(edited), 0]), 'wrong-photo-counts');
  check(await key('pin-message').isDisabled(), 'duplicate-pin');
  await layout('message');
  await shot('message');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('message');
  check(same(await pixels(), edited) && same((await book('message')).note, pinned.note), 'picture-not-restored');
  check(same((await book('receiver')).scans, r.scans), 'message-invented-scan');
}
const HC = 1239.841984;
const materials = { sodium: 2.30, magnesium: 3.68, zinc: 4.30, copper: 4.70 };
const metals = Object.keys(materials);
const allPairs = metals.flatMap(a => metals.filter(x => x !== a).map(b => ({ a, b })));
const emits = (id, nm) => HC / nm > materials[id];
const measured = (p, nm) => 2 * emits(p.a, nm) + Number(emits(p.b, nm));
const filterPairs = shots => allPairs.filter(p => shots.every(r => measured(p, r.nm) === r.outcome));
const compact = text => text.replace(/\s+/g, ' ').trim();
const active = async id => (await key(id).getAttribute('aria-pressed')) === 'true';
async function chartCheck(id) {
  const svg = $('.th-chart');
  const state = await svg.evaluate(s => {
    const b = s.viewBox.baseVal;
    const outside = [];
    const labels = Array.from(s.querySelectorAll('text'));
    for (const x of labels) {
      const r = x.getBBox();
      if (r.x < b.x - 0.5 || r.y < b.y - 0.5 || r.x + r.width > b.x + b.width + 0.5 || r.y + r.height > b.y + b.height + 0.5) outside.push(x.textContent);
    }
    const collisions = [];
    for (let i = 0; i < labels.length; i++) for (let j = 0; j < i; j++) {
      const a = labels[i].getBBox(), c = labels[j].getBBox();
      if (Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x) > 1 &&
          Math.min(a.y + a.height, c.y + c.height) - Math.max(a.y, c.y) > 2) {
        collisions.push([labels[i].textContent, labels[j].textContent]);
      }
    }
    return { outside, collisions, name: s.getAttribute('aria-label'), marks: labels.length };
  });
  check(state.marks > 3 && !!state.name, 'chart-unlabeled', id);
  check(!state.outside.length && !state.collisions.length, 'chart-labels-' + id, JSON.stringify(state));
}

async function studentFit() {
  log('green-light brackets, rejected predictions and a surviving slope range');
  await click('next-fit');
  await route('fit');
  const { wavelength, top } = result.evidence.receiver;
  await key('fit-test').waitFor();
  const glass = await $('.th-chart').textContent();
  check(['460 nm', '500 nm', wavelength + ' nm', 'THz'].every(s => glass.includes(s)), 'wrong-fit-source');
  for (const tick of [12, 24]) {
    await setRange('fit-voltage', tick);
    check(!await key('fit-test').isDisabled(), 'new-green-test-disabled', tick);
    await click('fit-test');
    const s = await book('fit');
    check(s.current?.tick === tick && s.current.hit === (tick === 12), 'green-extreme', tick);
    check(s.remaining.length === 2 && !s.finished, 'green-excluded-by-common-result', tick);
    check(await key('fit-test').isDisabled(), 'duplicate-green-test-enabled');
  }
  await click('fit-12');
  check(await input('fit-voltage') === 12 && (await book('fit')).log.length === 2, 'green-recall-mutated');
  await setRange('fit-voltage', 17);
  const labels = await $('.th-prediction .th-line-note span').allInnerTexts();
  check(labels.length === 2 && labels[0] !== labels[1], 'discriminating-predictions');
  await click('fit-test');
  const partial = await book('fit');
  check(partial.current.hit && partial.remaining.length === 1 && partial.remaining[0].id === 'A', 'wrong-rejected-line');
  check(partial.violet.hit === top && partial.violet.miss === top + 1 && partial.blue.hit === 39, 'prior-data-fit-mismatch');
  check(!partial.finished && !partial.examples.length && !await visible('fit-report'), 'single-point-proof');
  await layout('fit-open');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('fit');
  check(await input('fit-voltage') === 17 && same((await book('fit')).log, partial.log), 'green-lost-readings');
  await key('fit-voltage').press('ArrowRight');
  await click('fit-test');
  const complete = await book('fit');
  const { before, after, examples } = complete;
  const h = 1239.841984 / 299.792458;
  check(complete.finished && complete.hit === 17 && complete.miss === 18 && !complete.remaining.length, 'green-bracket');
  check(after.high < before.high || after.low > before.low, 'third-color-no-tightening');
  check(after.low < h && h < after.high && after.low >= before.low && after.high <= before.high, 'h-out-of-bounds');
  check(examples.length === 2 && examples.every(l => !l.contradiction && l.slope > after.low && l.slope < after.high), 'examples-incompatible');
  check((await status()).includes('0.17 V') && (await status()).includes('0.18 V') && !await visible('fit-test'), 'green-verdict');
  check((await $('.th-slope').innerText()).includes('C') && (await $('.th-slope').innerText()).includes('D'), 'missing-example-label');
  check(await $('.th-mark-voltage').evaluateAll(el => el.every(m => {
    const range = document.createRange();
    range.selectNodeContents(m);
    return range.getClientRects().length === 1;
  })), 'split-voltage-scale');
  await layout('fit');
  await chartCheck('fit');
  await shot('fit');
  {
    await click('fit-12');
    check((await active('fit-12')) && (await $('.th-controls .th-evidence strong').innerText()).includes('0.12 V'),
      'fit-completed-recall-inert', 'Enabled measurement button failed to recall 0.12 V');
    check(same((await book('fit')).log, complete.log), 'fit-recall-created-data');
  }
  await click('fit-report');
  check((await $('.th-paper').innerText()).includes('0.17 V') && (await $('.th-paper').innerText()).includes('0.18 V'), 'green-evidence-not-exported');
  await closeDialog();
  result.evidence.fit = { wavelength, top, h: [after.roundedLow, after.roundedHigh] };
}

async function studentGuided() {
  log('metal work functions, changing rate, revisiting captured observations');
  await choose('guided');
  check(!await visible('flux') && !await visible('record'), 'prediction-shortcut');
  await click('guide-guess-true');
  const initial = await book('guided');
  check(initial.prediction && !initial.beam.emits && !initial.canRecord && await key('record').isDisabled(), 'guided-guessed-through');
  await setRange('flux', 5);
  const red = await book('guided');
  check(red.beam.energy === initial.beam.energy && red.beam.yield === 0 && red.canRecord, 'red-flux-adds-energy');
  check(await $('.th-chart polyline').count() === 5 && (await stats())[0].includes('0'), 'red-flux-graphic');
  await click('record');
  check(await input('guide-wavelength') === 650 && await key('record').isDisabled(), 'color-trial-start');
  await setRange('guide-wavelength', 540);
  check(await key('record').isDisabled(), 'sodium-540-false-emission');
  await key('guide-wavelength').press('ArrowLeft');
  check(await input('guide-wavelength') === 535 && await key('record').isEnabled(), 'sodium-535-missed');
  await setRange('guide-wavelength', 460);
  await click('record');
  const one = await book('guided');
  check(one.trial === 'flux' && one.beam.yield === 1 && await input('flux') === 1, 'flux-trial-baseline');
  await setRange('flux', 5);
  const five = await book('guided');
  check(five.beam.yield === 5 && near(five.beam.maximumEnergy, one.beam.maximumEnergy), 'flux-changed-speed');
  check((await stats())[1].includes('0.40 eV'), 'kinetic-energy-units', await stats());
  await click('record');
  check(await key('record').isDisabled() && (await book('guided')).beam.metal === 'zinc', 'zinc-blue-false-emission');
  await setRange('guide-wavelength', 290);
  check(await key('record').isDisabled(), 'zinc-290-false-emission');
  await key('guide-wavelength').press('ArrowLeft');
  check(await key('record').isEnabled(), 'zinc-285-missed');
  await setRange('guide-wavelength', 240);
  await chartCheck('guided');
  await shot('guided');
  await click('record');
  await click('guide-back');
  check(await input('guide-wavelength') === 240 && (await book('guided')).captures.length === 3, 'guided-back-lost-observation');
  await click('record');
  await click('guide-zinc');
  check(!(await book('guided')).solved && !await visible('next-mystery') && await $('.th-status.warn').isVisible(), 'wrong-plate-accepted');
  await click('guide-sodium');
  const solved = await book('guided');
  check(solved.solved && solved.captures.length === 4 && solved.answer === 'sodium' && solved.beam.nm === 400, 'material-conclusion');
  await click('revisit-0');
  const first = await book('guided');
  check(first.solved && first.answer === 'sodium' && first.beam.nm === 650 && !first.beam.emits && first.selected === 0 &&
    (await $('.th-chart').textContent()).includes('650 nm'), 'guided-revisit-disagrees');
  await layout('guided');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('guided');
  check((await book('guided')).selected === 0 && await active('revisit-0'), 'guided-revisit-lost');
  await click('guide-sodium');
  check((await book('guided')).beam.nm === 400, 'guided-conclusion-not-restored');
  await click('next-mystery');
  await route('mystery');
}
async function studentMystery() {
  log('blind sample, testable prediction, midpoint hint and counterexample');
  const answerShown = async () => /鈉|鎂|鋅|銅|ナトリウム|マグネシウム|亜鉛|Sodium|Magnesium|Zinc|Copper/i.test(await $(root).innerText());
  check(!await answerShown(), 'hidden-sample-disclosed');
  await setRange('mystery-nm', 240);
  await click('guess-stay');
  check(await active('guess-stay') && !await visible('identify-sodium'), 'premature-identification');
  await click('mystery-test');
  let state = await book('mystery');
  check(state.current?.matches === false && state.current.emitted && !state.energyBounds, 'failed-mystery-prediction');
  check(await key('mystery-test').isDisabled(), 'repeat-mystery-measurement');
  await setRange('mystery-nm', 700);
  check(!(await active('guess-stay')) && !await active('guess-escape'), 'prediction-carried');
  await click('mystery-test');
  state = await book('mystery');
  check(state.longestYes === 240 && state.shortestNo === 700 && state.span === 460 && state.current.matches === null, 'initial-cutoff-interval');
  await click('suggest');
  state = await book('mystery');
  check(await input('mystery-nm') === 470 && state.hintUsed && state.readings.length === 2, 'hint-created-reading');
  const energyMidpoint = 2 / (1 / 240 + 1 / 700);
  check(Math.abs(energyMidpoint - state.plan.bestEnergy) < 3 && (await status()).includes('470 nm'), 'harmonic-midpoint-missing');
  await layout('mystery-hint');
  await chartCheck('mystery');
  await shot('mystery');
  await click('shot-240');
  check((await book('mystery')).setting === 240 && await key('mystery-test').isDisabled(), 'reading-not-recalled');
  let lo = 240, hi = 700, steps = 0;
  while (hi - lo > 15 && steps < 8) {
    const mid = Math.round((lo + hi) / 10) * 5;
    await setRange('mystery-nm', mid);
    check(await key('mystery-test').isEnabled() && !await visible('identify-sodium'), 'premature-grading');
    check(!await answerShown(), 'early-name-leak', mid);
    await click('mystery-test');
    state = await book('mystery');
    const physical = await key('shot-' + mid).innerText();
    requireCheck(/[○×]/.test(physical), 'undecodable-response', physical);
    if (physical.includes('○')) lo = mid;
    else hi = mid;
    steps++;
    check(state.longestYes === lo && state.shortestNo === hi && state.span === hi - lo &&
      state.readings.length === 2 + steps, 'wrong-interval-after-reading', physical);
    check(state.energyBounds.low === Math.floor(100 * HC / hi) / 100 && state.energyBounds.high === Math.ceil(100 * HC / lo) / 100,
      'inverse-energy-rounding');
    if (steps === 2) {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await route('mystery');
      check(same((await book('mystery')).readings, state.readings), 'lost-blind-observation');
    }
  }
  const possible = metals.filter(m => emits(m, lo) && !emits(m, hi));
  requireCheck(possible.length === 1 && state.canIdentify && !state.revealed, 'non-unique-sample');
  const answer = possible[0], wrong = metals.find(k => k !== answer);
  await click('identify-' + wrong);
  const conflict = await book('mystery');
  check(!conflict.isSolved && !!conflict.conflict && !conflict.revealed && !await visible('next-twins'), 'wrong-sample-accepted');
  check((await status()).includes(conflict.conflict.nm + ' nm') && await $('.th-status.warn').isVisible(), 'conflict-without-data');
  await click('identify-' + answer);
  const proof = await book('mystery');
  check(proof.isSolved && proof.revealed === answer && (await status()).includes(materials[answer].toFixed(2) + ' eV'), 'unsupported-identification');
  await layout('mystery-solved');
  await shot('mystery-solved');
  await click('shot-240');
  check(await active('shot-240') && (await book('mystery')).isSolved, 'blind-recall-after-solve');
  result.evidence.mystery = { lo, hi, answer, count: proof.readings.length };
  await click('next-twins');
  await route('twins');
}

async function studentTwins() {
  log('two independent metal plates, elimination and minimal evidence');
  const forecast = () => $('.th-future b').allInnerTexts().then(a => a.map(Number));
  const shots = [];
  let candidates = allPairs;
  check(same(await forecast(), [2, 4, 4, 2]), 'initial-partition', await forecast());
  await solid('twins');
  // Include a real but uninformative flash. It must leave all 12 pairs possible.
  for (const wavelength of [700, 310, 275, 400]) {
    if (candidates.length === 1) break;
    await setRange('twins-nm', wavelength);
    const expected = Array(4).fill(0);
    for (const p of candidates) expected[measured(p, wavelength)]++;
    check(same(await forecast(), expected), 'forecast-counts', wavelength + ' ' + (await forecast()).join('/'));
    check(!await visible('A-sodium') && !await visible('pair-test'), 'early-pair-guess');
    check((await stats())[0].includes(candidates.length + ' / 12'), 'candidate-count');
    await click('fire');
    const state = await book('twins');
    const observed = await key('twins-' + wavelength).innerText();
    const readout = observed.split('·')[1]?.trim() || '';
    const code = (readout.includes('A') ? 2 : 0) + (readout.includes('B') ? 1 : 0);
    requireCheck(state.current?.outcome === code && state.current.before === candidates.length, 'twins-result', observed);
    shots.push({ nm: wavelength, outcome: code });
    candidates = filterPairs(shots);
    check(state.current.after === candidates.length && candidates.length === state.possible.length &&
      state.shots.length === shots.length && !state.revealed, 'twins-pruning', observed);
    if (wavelength === 700) check(code === 0 && candidates.length === 12 && !state.useful, 'uninformative-flash-pruned');
    if (candidates.length > 1) check(await key('fire').isDisabled(), 'duplicate-twins-shot');
    if (wavelength === 310) {
      await layout('twins');
      await shot('twins');
      await page.reload({ waitUntil: 'domcontentloaded' });
      await route('twins');
      check(same((await book('twins')).shots, state.shots), 'pair-observations-lost');
      await click('twins-700');
      check(await active('twins-700') && await input('twins-nm') === 700 && await key('fire').isDisabled(), 'pair-recall');
    }
  }
  requireCheck(candidates.length === 1, 'ambiguous-pair');
  const pair = candidates[0];
  await click('A-' + pair.b);
  check(await key('pair-test').isDisabled(), 'single-choice-pair');
  await click('B-' + pair.b);
  await click('pair-test');
  check((await book('twins')).wrong?.reason === 'same' && await $('.th-status.warn').isVisible(), 'identical-plates-accepted');
  await click('B-' + pair.a);
  await click('pair-test');
  const rejected = await book('twins');
  check(rejected.wrong?.reason === 'conflict' && !rejected.solved && !rejected.revealed, 'swapped-pair-accepted');
  check((await status()).includes(rejected.wrong.shot.nm + ' nm'), 'missing-counterexample');
  await click('A-' + pair.a);
  await click('B-' + pair.b);
  await click('pair-test');
  const solved = await book('twins');
  check(same(solved.revealed, pair) && solved.solved && !solved.proof.some(row => row.nm === 700), 'insufficient-proof');
  const minimal = solved.proof.map(row => row.nm);
  for (const row of shots) if (!minimal.includes(row.nm)) await click('keep-' + row.nm);
  check(await $('.th-status.good').isVisible() && (await stats())[0].includes('1 / 12'), 'minimal-evidence-unrecognized');
  for (const nm of minimal) {
    const alternatives = filterPairs(shots.filter(s => minimal.includes(s.nm) && s.nm !== nm));
    await click('keep-' + nm);
    check(alternatives.length > 1 && (await stats())[0].includes(alternatives.length + ' / 12') &&
      await $('.th-status.warn').isVisible(), 'removing-evidence', nm);
    await click('keep-' + nm);
  }
  await layout('twins-proof');
  await shot('twins-proof');
  await click('twins-700');
  check(await active('twins-700') && same((await book('twins')).shots, solved.shots), 'pair-recall-created-observation');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('twins');
  check((await book('twins')).solved && await visible('pair-report'), 'pair-proof-lost');
  result.evidence.twins = { pair, shots: shots.length, minimal };
}
const reportArea = () => $('.th-paper textarea');
async function reportRows() {
  return $('.th-table tbody tr').evaluateAll(trs => trs.map(tr => Array.from(tr.cells).map(cell => cell.textContent.trim())));
}

async function exportText() {
  const [download] = await Promise.all([page.waitForEvent('download'), click('export')]);
  check(download.suggestedFilename() === 'Threshold.txt', 'download-name');
  const text = fs.readFileSync(await download.path(), 'utf8');
  await download.delete();
  check(text.includes('Threshold') && !/undefined|NaN|"(?:events|records|seed|emitter|slots)"\s*:/.test(text), 'raw-export');
  for (const row of await reportRows()) check(text.includes(row.join('\t')), 'export-omitted-data', row);
  return text;
}

async function printPaper(teacher = false) {
  const visibleToken = teacher ? printToken : endTag;
  const absentToken = teacher ? tag : printToken;
  const count = await page.evaluate(() => window.__thresholdPrintCalls);
  await click('print');
  check(await page.evaluate(() => window.__thresholdPrintCalls) === count + 1, 'print-call');
  await page.emulateMedia({ media: 'print' });
  try {
    check(!await reportArea().isVisible() && await $('.th-print-note').isVisible() && !await key('print').isVisible(), 'print-form-controls');
    check(!await $(root).isVisible() && await $('.th-paper').isVisible(), 'print-main-content-visible');
    const visible = await page.locator('body').innerText();
    check(visible.includes(visibleToken) && !visible.includes(absentToken), 'printed-note-not-isolated');
    if (engine === 'chromium') {
      const pdf = await page.pdf({ format: 'A4' });
      check(pdf.toString('ascii', 0, 4) === '%PDF' && pdf.length > 10000, 'empty-pdf');
      const child = spawnSync('pdftotext', ['-', '-'], { input: pdf, maxBuffer: 1024 * 1024 });
      if (child.error?.code === 'ENOENT') {
        report('no-pdftotext', 'Install Poppler for optional PDF text coverage', true);
      } else {
        const text = child.stdout.toString('utf8');
        const flat = text.replace(/\s/g, '');
        check(child.status === 0 && flat.includes('Threshold'), 'pdf-not-readable', child.stderr.toString().slice(0, 150));
        check(flat.includes(visibleToken) && !flat.includes(absentToken), 'pdf-truncated-or-mixed');
        if (!teacher) {
          check(flat.includes(tag + '-BEGIN') && flat.includes('0.39V') && flat.includes('0.40V'), 'pdf-missing-opening');
          check((text.match(/Light and metal\./g) || []).length === 37, 'pdf-missing-note-lines');
        }
        const n = (text.match(/\f/g) || []).length;
        (result.evidence.print ??= {})[teacher ? 'teacher' : 'student'] = { pages: n, bytes: pdf.length };
        if (has('pdf') && directory) fs.writeFileSync(file((teacher ? 'teacher':'student') + '.pdf'), pdf);
      }
    }
  } finally {
    await page.emulateMedia({ media:'screen' });
  }
}
async function studentReport() {
  log('measured data, editable evidence, TXT and print media');
  const dark = await book(), receiver = await book('receiver');
  await openReport();
  await layout('report');
  await shot('evidence');
  const rows = await reportRows();
  check(rows.length === dark.shots.length && rows.length === 7, 'incorrect-record-length', rows.length);
  for (const [i, shot] of dark.shots.entries()) {
    const { nm, rate, ticks } = shot.setting, row = rows[i] || [];
    check(row[0] === nm + ' nm' && row[1] === rate + '×' && row[2] === (ticks / 100).toFixed(2) + ' V', 'report-controls', row);
    check((row[3] !== '0') === shot.a && (row[4] !== '0') === shot.b, 'report-meter-values', i);
  }
  const content = compact(await $('.th-paper').innerText());
  const required = ['24%', '76%', '56%', '62.70%', '0.39 V', '0.40 V', '460 nm', '5×', receiver.wavelength + ' nm'];
  for (const scan of receiver.scans) required.push(scan.counts.join(' '));
  for (const value of required) check(content.includes(value), 'evidence-missing', value);
  let bitmap;
  if (!has('core')) {
    const message = await book('message');
    bitmap = message.note.pixels.join('\n');
    check(await $('.th-bitmap').textContent() === bitmap && message.note.pixels.length === 8, 'evidence-image');
    for (const frame of message.note.frames) check(content.includes(frame.lit + ' / 64') && content.includes(frame.electrons + ' e⁻'), 'evidence-frames');
    for (const value of ['0.17 V', '0.18 V', '500 nm', '650 nm', '400 nm', '240 nm', '700 nm',
      result.evidence.fit.h[0].toFixed(3), result.evidence.fit.h[1].toFixed(3), result.evidence.mystery.lo + ' nm',
      result.evidence.mystery.hi + ' nm', materials[result.evidence.mystery.answer].toFixed(2) + ' eV']) {
      check(content.includes(value), 'extension-evidence-missing', value);
    }
    check(await $('.th-paper h3').count() >= 8, 'missing-sections');
  }
  check(!await $('.th-print-note').isVisible(), 'double-reflection');
  check(await reportArea().inputValue() === '', 'unexpected-student-note');
  await reportArea().fill(note);
  check(JSON.parse(await rawStore()).note === note && note.length <= 1800, 'student-note-not-saved');
  check((await $('.th-print-note').textContent()) === note, 'printed-and-typed-differ');
  const text = await exportText();
  check(text.includes(note) && !text.includes(printToken) && text.split(tag + '-BEGIN').length === 2, 'reflection-text-export');
  if (bitmap) check(text.includes(bitmap) && text.includes('500 nm'), 'physical-record-export');
  await printPaper();
  await closeDialog();
  const original = await rawStore();
  const current = has('core') ? 'receiver' : 'twins';
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route(current);
  await openReport();
  check(await reportArea().inputValue() === note && same(await reportRows(), rows), 'evidence-lost-reload');
  await closeDialog();
  check(original === await rawStore(), 'report-replay-wrote-progress');
  const footer = await $('.th-footer .th-parent').getAttribute('href');
  check(footer.endsWith('missions.html?view=3d#photoelectric/challenge/board') && !footer.includes(tag), 'challenge-link', footer);
  result.evidence.export = { chars: text.length, observations: rows.length, reflection: note.length };
}
async function teacherIntegrity(store, name) {
  check(store === await rawStore(), 'teacher-modified-student-record', name);
  const data = await page.evaluate(() => {
    const content = [...document.querySelectorAll('#threshold-view,dialog.th-pop')];
    return content.map(el => el.textContent + '\n' + Array.from(el.querySelectorAll('textarea')).map(t => t.value).join('\n')).join('\n');
  });
  check(!data.includes(tag) && !page.url().includes(tag), 'student-sentinel-on-projector', name);
}
async function teachingRoutes() {
  log('teacher demonstration preset and private notebook isolation');
  const prior = await rawStore();
  await choose('arrival', true);
  await teacherIntegrity(prior, 'opening');
  check(await input('shared') === 100, 'teacher-clock-has-student-time');
  await openReport();
  const demo = await reportRows();
  check(demo.length === 4 && demo[1][3] !== '0' && demo[1][4] === '0' && demo[3][0] === '260 nm', 'teacher-rows', JSON.stringify(demo));
  check(await reportArea().inputValue() === '' && !await $('.th-bitmap').count(), 'teacher-report-inherits-notes');
  await reportArea().fill(printToken);
  await teacherIntegrity(prior, 'typed teacher note');
  const text = await exportText();
  check(!text.includes(tag) && text.includes(printToken) && !text.includes('0.39 V'), 'teacher-export-inherits-observations');
  await layout('teacher-report');
  await shot('teacher-report');
  await printPaper(true);
  await closeDialog();
  await setRange('shared', 56);
  await click('pin-arrival');
  check((await status()).includes('56%') && await visible('next-stop'), 'teacher-arrival-disabled');
  await teacherIntegrity(prior, 'teacher arrival');
  await click('library');
  for (const m of modeNames) check(await key('go-' + m).isEnabled(), 'locked-teacher-node', m);
  await layout('teacher-chooser');
  await shot('teacher-chooser');
  await closeDialog();

  log('teacher node jumps and evidence on each apparatus');
  await choose('trace', true);
  check(await input('clock') === 24, 'teacher-no-trace-preset');
  if (!(await graphPoint(76))) await setRange('clock', 76);
  await click('energy');
  check(await $('.th-status.warn').isVisible() && !await visible('next-arrival'), 'teacher-wrong-direction');
  await click('direction');
  check(await visible('next-arrival'), 'teacher-velocity-locked');
  await choose('sensor', true);
  await key('tangent').waitFor();
  await click('tangent');
  check((await stats())[1]?.includes('50.00%'), 'teacher-no-tangent');
  await click('pin-time');
  await teacherIntegrity(prior, 'teacher sensor');
  await choose('stop', true);
  await openReport();
  const readings = (await reportRows()).map(row => row[2]);
  check(readings.includes('0.35 V') && readings.includes('0.40 V') && !readings.includes('0.39 V'), 'teacher-bracket', readings);
  check(await reportArea().inputValue() === '', 'teacher-node-copied-text');
  await closeDialog();
  await choose('receiver', true);
  check((await $('.th-stamp').innerText()).includes('420 nm') && await $('.th-pulse').count() === 8, 'teacher-receiver-preset');
  check(await key('scan').isDisabled(), 'teacher-no-first-pulse');
  await teacherIntegrity(prior, 'teacher receiver');
  if (!has('core')) {
    await choose('message', true);
    await click('filter-low');
    const template = await pixels();
    check(count(template) > 3 && (await powers()).every((n, i) => n === String(+template[i])), 'teacher-inherited-picture');
    await click('draw-empty');
    await click('undo');
    await choose('fit', true);
    check(await input('fit-voltage') === 12 && !await visible('fit-17'), 'teacher-inherited-fit');
    await setRange('fit-voltage', 17);
    await click('fit-test');
    check(await visible('fit-17'), 'teacher-locked-fit');
    await choose('guided', true);
    check(await visible('guide-guess-true') && !await visible('guide-sodium'), 'teacher-inherited-material');
    await click('guide-guess-false');
    await choose('mystery', true);
    check(await input('mystery-nm') === 470 && !await visible('another'), 'teacher-inherited-mystery');
    await click('mystery-test');
    await choose('twins', true);
    check(await input('twins-nm') === 310 && !await visible('pair-report'), 'teacher-inherited-pair');
    await click('fire');
    check((await stats())[0].includes('2 / 12'), 'teacher-twin-alloys');
    await click('reset');
    await click('reset-ok');
    await $('dialog.th-pop[open]').waitFor({ state: 'detached' });
    check(await key('fire').isEnabled() && await input('twins-nm') === 310, 'teacher-twins-reset');
    await click('fire');
    const result = await key('twins-310').innerText();
    check((await stats())[0].includes('2 / 12') && !/[AB]/.test(result), 'teacher-twins-reset-changed-materials', result);
    await teacherIntegrity(prior, 'teacher five extensions');
  }

  await choose('dark', true);
  check(await $('.th-shot').count() === 1 && (await input('brake')) === 80, 'teacher-dark-initial');
  await setRange('brake', 0);
  await click('pulse');
  const baseline = (await stats()).slice(-2);
  check(baseline[0] !== '0' && baseline[1] === '0', 'teacher-wrong-source');
  await click('reset');
  await click('reset-ok');
  await $('dialog.th-pop[open]').waitFor({ state: 'detached' });
  check(await $('.th-shot').count() === 1 && (await input('brake')) === 80, 'teacher-reset');
  await setRange('brake', 0);
  await click('pulse');
  check(same((await stats()).slice(-2), baseline), 'teacher-source-randomized-on-reset');
  await teacherIntegrity(prior, 'teacher reset');
  await click('switch');
  await route('dark', false, 'stop');
  check(prior === await rawStore(), 'teacher-switch-mutated-progress');
  await openReport();
  check(await reportArea().inputValue() === note && (await reportRows()).length === 7, 'teacher-overwrote-student-note');
  check(!(await $('.th-paper').innerText()).includes(printToken), 'teacher-note-in-student');
  await closeDialog();
  await $('.th-top .th-parent').click();
  await $('#exp-threshold').waitFor();
  check(new URL(page.url()).hash === '#photoelectric' && !await $(root).isVisible(), 'lesson-route-not-restored');
  check(prior === await rawStore(), 'return-to-lesson-mutated-progress');
}
async function guestRoutes() {
  log('shared URLs in a second, empty profile');
  await freshPage();
  await visit('arrival',true);
  await teacherIntegrity(null, 'guest demo');
  await openReport();
  check(await reportArea().inputValue() === '' && (await reportRows()).length === 4, 'shared-teacher-has-notes');
  await closeDialog();
  await setRange('shared', 56);
  await click('pin-arrival');
  await teacherIntegrity(null, 'guest pin');
  await $('.th-top .th-parent').click();
  await page.waitForFunction(() => location.hash === '#photoelectric?teach=1' && document.body.classList.contains('stage-only'));
  check((await $('#exp-threshold').getAttribute('href')) === '#photoelectric?threshold=dark&teach=1', 'classic-teacher-link');
  check(await rawStore() === null, 'teacher-stage-wrote-record');
  await visit('arrival', false, 'dark');
  check(await $('.th-shot').count() === 1 && !await visible('pin-arrival'), 'shared-student-unlocked-arrival');
  await openReport();
  check(await reportArea().inputValue() === '' && (await reportRows()).length === 1, 'shared-student-private-data');
  await closeDialog();
  for (const name of ['fit','message']) {
    await visit(name, false, 'receiver');
    check(await visible('scan') && !await visible('next-' + name), 'visitor-bypassed-calibration', name);
  }
  check(await rawStore() === null, 'share-open-wrote-progress');
}
async function limitedStorage() {
  log('restricted local storage, temporary progress and teacher privacy');
  await freshPage();
  await page.addInitScript(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new DOMException('QA restricted storage', 'QuotaExceededError');
      return original.call(this, k, v);
    };
  }, storageKey);
  await visit('dark');
  await click('off');
  await click('pulse');
  const source = (await stats()).slice(-2)[0] === '0' ? 'B' : 'A';
  check(await $('.th-notice').isVisible(), 'no-storage-warning');
  await openReport();
  await reportArea().fill(tag);
  await closeDialog();
  await click('diagnose-' + source);
  await route('trace');
  check(await rawStore() === null && await $('.th-notice').isVisible(), 'quota-warning-lost');
  await choose('receiver',true);
  await openReport();
  await teacherIntegrity(null,'quota');
  check(await reportArea().inputValue() === '', 'private-draft-on-teacher-node');
  await closeDialog();
  await click('switch');
  await route('dark',false,'trace');
  await openReport();
  check(await reportArea().inputValue() === tag && (await reportRows()).length === 2, 'temporary-record-not-restored');
  const text = await exportText();
  check(text.includes(tag) && await rawStore() === null, 'quota-export-missing');
  await closeDialog();
}

async function main() {
  try {
    if (!['chromium','webkit'].includes(engine) || !['zh','ja'].includes(lang) || !(width > 0 && height > 0)) {
      throw new Error('Expected --browser chromium|webkit, --lang zh|ja and positive integer viewport dimensions');
    }
    browser = await playwright[engine].launch({ headless: true });
    await freshPage();
    await studentEntry();
    await studentTrace();
    await studentArrival();
    await studentStop();
    await studentReceiver();
    if (!has('core')) {
      await studentMessage();
      await studentFit();
      await studentGuided();
      await studentMystery();
      await studentTwins();
    }
    await studentReport();
    await teachingRoutes();
    await guestRoutes();
    if (has('restricted')) await limitedStorage();
    if (has('receiver-first')) await alternateOrder();
  } catch (err) {
    report('stopped', err.stack?.slice(0, 1250) || String(err));
    if (page && !page.isClosed()) await shot('failure').catch(() => {});
  } finally {
    if (browser) await browser.close();
    result.elapsedMs = Date.now() - start;
    if (directory) fs.writeFileSync(file('results.json'), JSON.stringify(result,null,2) + '\n');
    if (has('json')) console.log(JSON.stringify(result));
    else {
      console.log(filePrefix + ' · ' + result.checks + ' checks · ' + result.routes.length + ' routes · ' +
        result.findings.length + ' findings · ' + result.warnings.length + ' notes · ' + (result.elapsedMs/1000).toFixed(1) + 's');
      if (has('verbose')) console.log(JSON.stringify(result.evidence));
    }
    if (result.findings.length) process.exitCode = 1;
  }
}
async function sweepMotion() {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await click('filter-low');
  await click('sweep');
  await page.waitForFunction(() => document.querySelectorAll('.th-lamp [data-power="off"]').length <= 60);
  await click('sweep');
  const partial = await powers();
  const shown = partial.filter(x => x !== 'off').length;
  check(shown >= 4 && shown < 64 && await key('pin-message').isDisabled(), 'sweep-pause');
  await key('see-1').press('ArrowRight');
  check((await powers()).filter(x => x !== 'off').length === 3, 'sweep-inspect-after-pause');
  await click('show-all');
  await click('sweep');
  await page.waitForFunction(() => document.querySelectorAll('.th-lamp [data-power="off"]').length <= 60);
  await page.emulateMedia({ reducedMotion:'reduce' });
  const stopped = await key('sweep').waitFor({state:'hidden',timeout:1000}).then(() => true, () => false);
  check(stopped && !(await book('message')).sweep.running, 'motion-continues-under-reduced-motion');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await route('message');
  const held = (await book('message')).sweep;
  check(!held.running && !await visible('sweep'), 'motion-resumed-under-reduced-motion');
  if (await visible('show-all')) await click('show-all');
  await click('filter-high');
}

async function alternateOrder() {
  log('calibration first, then dark-meter prediction, revisiting the picture');
  await freshPage();
  await visit('receiver');
  const wavelength = Number((await $('.th-stamp').innerText()).match(/\b(410|420|430)\s*nm/)?.[1]);
  requireCheck(wavelength > 0 && await input('receiver-voltage') === 0, 'imported-standalone-threshold');
  const top = Math.floor(100 * (HC / wavelength - materials.sodium));
  for (const tick of [39, 40, top, top + 1]) {
    if (await visible('skip-forecast')) await click('skip-forecast');
    await setRange('receiver-voltage', tick);
    await click('scan');
  }
  await setRange('receiver-voltage', Math.floor((40 + top) / 2));
  await click('stress');
  await click('next-message');
  await route('message');
  await click('filter-high');
  await click('bright');
  await click('pin-message');
  const prior = await book('message'), before = await book('receiver');
  check(prior.saved && before.finished && before.prediction === null, 'standalone-message');
  await choose('dark');
  await click('off');
  await click('pulse');
  const channel = (await stats()).slice(-2)[0] === '0' ? 'B' : 'A';
  await click('diagnose-' + channel);
  await route('trace');
  if (await visible('unpin')) await click('unpin');
  await setRange('clock', 24);
  await setRange('clock', 76);
  await click('direction');
  await choose('stop');
  await setRange('brake', 40);
  await click('pulse');
  await setRange('brake', 39);
  await click('pulse');
  await click('larger');
  await click('next-receiver');
  await route('receiver');
  check(same(await book('receiver'), before), 'reseeded-solved-receiver');
  check((await book()).prediction && await visible('next-message'), 'lost-prediction-after-receiver');
  await click('next-message');
  await route('message');
  check(same((await book('message')).note, prior.note) && same(await pixels(), prior.ink), 'lost-standalone-picture');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
