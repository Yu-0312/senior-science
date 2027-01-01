/* Exercise optional typefaces without public network access. A disconnected
 * worker must not start a revalidation. A failed connection or a login page
 * must not replace a good font stylesheet in the shared cache. */
"use strict";
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const { strip } = require("../minify.js");
const { localPage } = require("../offline-site.js");
const { reporter } = require("./_lib.js");
const R = reporter();
const sheet = "https://fonts.googleapis.com/css2?family=Test";
const font = "https://fonts.gstatic.com/test.woff2";

async function check(prefix) {
  const read = file => fs.readFileSync(prefix + file, "utf8");
  const html = read("index.html");
  const optional = /<template id="optional-fonts">[\s\S]*?<\/template>/.exec(html)?.[0];
  assert(optional && /media="print"/.test(optional));
  assert(!/fonts\.(?:googleapis|gstatic)\.com/.test(html.replace(optional, "")));
  assert(!/fonts\.(?:googleapis|gstatic)\.com/.test(localPage(html)));
  const origin = "https://school.test";
  const handlers = {}, saved = new Map(), calls = [];
  const self = {
    registration: { scope: origin + "/" + prefix },
    navigator: { onLine: false },
    addEventListener: (name, callback) => { handlers[name] = callback; }
  };
  const store = {
    keys: async () => Array.from(saved.keys(), url => ({ url })),
    put: async (req, res) => saved.set(req.url, res)
  };
  const caches = {
    open: async () => store,
    match: async req => saved.get(req.url)?.clone()
  };
  let reply;
  const fetch = async req => {
    calls.push(req.url);
    if (!reply) throw new TypeError("Disconnected");
    return reply();
  };
  const src = strip("js", read("sw.js"), prefix + "sw.js");
  assert(src.ok);
  vm.runInNewContext(src.out, { self, location: { origin }, URL, Response, caches, fetch, console });
  const request = async url => {
    const pending = [];
    let response;
    handlers.fetch({
      request: { method: "GET", url },
      respondWith: p => { response = p; }, waitUntil: p => pending.push(p)
    });
    const result = await response;
    await Promise.all(pending);
    return result;
  };
  async function blank() {
    const res = await request(sheet);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("Content-Type"), "text/css; charset=utf-8");
    assert.equal(res.headers.get("Cache-Control"), "no-store");
    assert.equal(await res.text(), "");
    assert(!saved.has(sheet));
  }

  await blank();
  assert.equal(calls.length, 0);
  self.navigator.onLine = true;
  await blank();
  reply = () => new Response("", { status: 503 });
  await blank();
  reply = () => new Response("<h1>Sign in</h1>", { headers: { "Content-Type": "text/html" } });
  await blank();
  reply = () => new Response(".ok{}", { headers: { "Content-Type": "text/css" } });
  assert.equal(await (await request(sheet)).text(), ".ok{}");
  reply = () => new Response("font", { headers: { "Content-Type": "font/woff2" } });
  assert.equal(await (await request(font)).text(), "font");
  const count = calls.length;
  self.navigator.onLine = false;
  assert.equal(await (await request(sheet)).text(), ".ok{}");
  assert.equal(await (await request(font)).text(), "font");
  assert.equal(calls.length, count);
  self.navigator.onLine = true;
  reply = null;
  assert.equal(await (await request(sheet)).text(), ".ok{}");
  assert.equal(await (await request(font)).text(), "font");
  assert.equal(calls.length, count + 1);
  reply = () => new Response(".fresh{}", { headers: { "Content-Type": "text/css; charset=utf-8" } });
  assert.equal(await (await request(sheet)).text(), ".ok{}");
  assert.equal(await saved.get(sheet).text(), ".fresh{}");
  assert.equal(await request("https://outside.test/logo"), undefined);
  R.ok(true, prefix + "index.html 與 sw.js 離線不連外，線上故障時保留快取與正確 CSS 格式");
}
/* Directory and index bookmarks must remain independent cache keys even on
 * a nested deployment. Never save a redirected response under both URLs. */
async function checkEntries(prefix, redirected) {
  const origin = "https://school.test", scope = origin + "/course/" + prefix;
  const entries = new Map(), requests = [], handlers = {};
  const self = {
    registration: { scope }, addEventListener: (type, fn) => { handlers[type] = fn; },
    skipWaiting: async () => {}
  };
  const cache = {
    async add(path) {
      const url = new URL(path, scope).href;
      requests.push(url);
      const landing = url === scope + "index.html";
      const response = new Response(landing ? "index" : "directory", { headers: {
        "Content-Type": "text/html", "Content-Encoding": "gzip", "Content-Length": "36"
      } });
      Object.defineProperties(response, {
        url: { value: landing && redirected ? scope + "elsewhere" : url },
        redirected: { value: landing && redirected }
      });
      entries.set(url, response);
    },
    async addAll(paths) { for (const path of paths) await this.add(path); },
    async match(url) {
      // Cache.match hands out an independent body for each request.
      const original = entries.get(url);
      if (!original) return;
      return Object.defineProperties(original.clone(), {
        url: { value: original.url }, redirected: { value: original.redirected }
      });
    },
    async put(url, response) { entries.set(url, response); }
  };
  const caches = {
    open: async () => cache, keys: async () => [],
    match: async key => entries.get(key)?.clone()
  };
  const fetch = async () => { throw new TypeError("Disconnected"); };
  const src = strip("js", fs.readFileSync(prefix + "sw.js", "utf8"), prefix + "sw.js");
  assert(src.ok);
  vm.runInNewContext(src.out, { self, location: { origin }, URL, Response, caches, fetch, console });
  let install;
  handlers.install({ waitUntil: work => { install = work; } });
  await install;
  assert.equal(requests.includes(scope), redirected);
  assert.equal(requests.filter(path => path === scope + "index.html").length, 1);
  assert(requests.some(path => path.startsWith(scope + "js/missions/instruments.js?v=")));
  for (const path of ["", "index.html"]) {
    const pending = [];
    let response;
    handlers.fetch({
      request: { mode: "navigate", method: "GET", url: scope + path + "?from=class" },
      respondWith: p => { response = p; }, waitUntil: p => pending.push(p)
    });
    const page = await response;
    await Promise.all(pending);
    assert.equal(page.headers.get("Server-Timing"), "pl-offline");
    assert.equal(page.headers.get("Content-Type"), "text/html");
    assert(!page.headers.has("Content-Encoding") && !page.headers.has("Content-Length"));
    assert.equal(await page.text(), redirected && path === "" ? "directory" : "index");
    assert.equal(entries.get(scope + path).headers.get("Server-Timing"), null);
  }
  R.ok(true, scope + (redirected ? " 重新導向時分開快取" : " 只下載一份首頁，兩種網址均可離線使用"));
}

(async () => {
  for (const locale of ["", "ja/"]) {
    await check(locale);
    await checkEntries(locale, false);
    await checkEntries(locale, true);
  }
  R.done();
})().catch(error => { console.error(error); process.exitCode = 1; });
