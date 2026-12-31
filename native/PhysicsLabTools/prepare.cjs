#!/usr/bin/env node
// Build the same file: site as the classroom archive. Never run minify --out
// on the entire repository here. It would include native/ and its build output.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createHash } = require("node:crypto");
const { strict: assert } = require("node:assert");

const root = path.resolve(__dirname, "../..");
const marker = "PhysicsLab.sha256";
const header = "# PhysicsLab Site v1 ";
const minifier = require("../../tools/minify.js");
const offline = require("../../tools/offline-site.js");
// This is the public input list in offline-site.js. The converter checks for
// missing entries. Keep personal files, Xcode output and the rest of the repo out.
const entries = [
  "css", "duo", "icons", "ja", "js", "p", "manifest.json", "sw.js",
  "experiments.html", "index.html", "lab.html", "lessons.html",
  "licensing.html", "missions.html", "LICENSE.md"
];
const read = (dir, file) => fs.readFileSync(path.join(dir, file));
const sha = bytes => createHash("sha256").update(bytes).digest("hex");
const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });
const portable = name => name.split("/").every(part => /^[a-z0-9_][a-z0-9_.-]*$/i.test(part));

function destination(args) {
  if (args.length && (args.length !== 2 || args[0] !== "--out" || !args[1].trim() || args[1].startsWith("-"))) {
    throw Error("Usage: node native/PhysicsLabTools/prepare.cjs [--out <empty directory>]");
  }
  const out = args.length ? path.resolve(args[1]) : path.join(root, "native/PhysicsLab/Site");
  // Resolve an existing parent even when the final directory doesn't exist.
  // A symlinked --out itself is never accepted, including dangling links.
  let parent = path.dirname(out);
  while (!stat(parent)) {
    assert.notEqual(parent, path.dirname(parent), "Output volume is not available.");
    parent = path.dirname(parent);
  }
  const physical = path.join(fs.realpathSync(parent), path.relative(parent, out));
  const local = path.relative(root, physical).split(path.sep)[0].toLowerCase();
  assert(!entries.some(item => item.toLowerCase() === local) && !["", "tools", ".git"].includes(local),
    "Choose output outside website sources.");
  return physical;
}

// Take a snapshot so the fingerprint and the bytes passed to strip() agree.
// All paths in the receipt are portable, relative and safe for shasum.
function snapshot() {
  const inputs = new Map();
  function add(name) {
    const file = path.join(root, name), info = fs.lstatSync(file);
    if (info.isDirectory()) {
      for (const child of fs.readdirSync(file).sort()) {
        if (!child.startsWith(".") && !/^(?:Thumbs\.db|desktop\.ini|node_modules)$/i.test(child)) add(name + "/" + child);
      }
    } else {
      assert(info.isFile(), "Refusing a symlink or special file: " + name);
      if (!/\.(?:js|css|html|json|png|webp|svg|txt|md|xml)$/i.test(name)) return;
      assert(portable(name), "Unsupported asset name: " + name);
      inputs.set(name, fs.readFileSync(file));
    }
  }
  entries.forEach(add);
  const hash = createHash("sha256");
  for (const file of [__filename, require.resolve("../../tools/minify.js"), require.resolve("../../tools/offline-site.js"), require.resolve("../../tools/verify-bilingual.cjs")]) {
    hash.update(sha(fs.readFileSync(file)));
  }
  for (const [name, bytes] of inputs) hash.update(name + "\0" + sha(bytes));
  return { inputs, fingerprint: hash.digest("hex") };
}

function validate(files) {
  // The website already maintains a list of dynamic resources per language.
  // Consult that list without registering the service worker or fetching a URL.
  let first;
  for (const prefix of ["", "ja/"]) {
    const script = rel => files.get(prefix + rel).toString("utf8");
    const scope = "https://lab.invalid/" + prefix;
    const urls = vm.runInNewContext(script("sw.js") + "\n;OFFLINE_ASSETS",
      { URL, self: { registration: { scope }, addEventListener() {} } }, { timeout: 3000 });
    for (const href of urls) {
      const name = new URL(href).pathname.slice(1).replace(/(^|\/)$/, "$1index.html");
      assert(files.has(name), "Missing offline asset: " + name);
    }
    const ids = JSON.parse(script("js/missions/catalog.js").match(/\.catalog\s*=\s*(\[[\s\S]*?\]);/)[1]).map(row => row[0]);
    const models = JSON.parse(script("js/experiment-manifest.js").match(/\.PhysicsLabExperimentFiles\s*=\s*(\{[\s\S]*?\});/)[1]);
    assert.equal(new Set(ids).size, 226, "Expected 226 experiments in " + prefix + "js/missions/catalog.js");
    assert.deepEqual(ids.slice().sort(), Object.keys(models).sort(), "Catalog does not match the experiment manifest.");
    if (first) assert.deepEqual(ids, first, "Chinese and Japanese catalogs differ.");
    first = ids;
    for (const id of ids) {
      for (const file of ["p/" + id + ".html", "p/worksheet-" + id + ".html", "js/experiments/" + models[id]]) {
        assert(files.has(prefix + file), "Missing experiment asset: " + prefix + file);
      }
    }
  }
}

// A nonempty directory is replaceable only if *all* remaining files still
// match our receipt. Missing generated files can be rebuilt. Edited files,
// extra files, unrecognized directories and symlinks are left untouched.
function inspect(out, preserveIn) {
  const info = stat(out);
  if (!info) return null;
  assert(info.isDirectory(), "Output must be a directory, not a file or symlink.");
  if (!fs.readdirSync(out).length) return null;
  const unsafe = "Unrecognized or modified output. Preserve it and choose a new empty directory.";
  assert(stat(path.join(out, marker))?.isFile(), unsafe);
  const receipt = read(out, marker).toString("utf8");
  const body = receipt.slice(receipt.indexOf("\n") + 1);
  const fingerprint = receipt.slice(header.length, header.length + 64);
  assert(/^[0-9a-f]{64}$/.test(fingerprint) && receipt === header + fingerprint + " " + sha(body) + "\n" + body, unsafe);
  const expected = new Map(), dirs = new Set();
  for (const line of body.trimEnd().split("\n")) {
    const [, digest, name] = /^([a-f0-9]{64})  ([a-zA-Z0-9_./-]+)$/.exec(line) || [];
    assert(name && portable(name) && !expected.has(name), unsafe);
    expected.set(name, digest);
    for (let dir = path.posix.dirname(name); dir !== "."; dir = path.posix.dirname(dir)) dirs.add(dir);
  }
  function check(dir) {
    for (const entry of fs.readdirSync(path.join(out, dir), { withFileTypes: true })) {
      const name = dir ? dir + "/" + entry.name : entry.name;
      if (name === marker) continue;
      if (entry.name === ".DS_Store" && entry.isFile()) {
        // Finder may create these while inspecting the prepared resources.
        if (preserveIn) fs.copyFileSync(path.join(out, name), path.join(preserveIn, name), fs.constants.COPYFILE_EXCL);
        continue;
      }
      if (entry.isDirectory()) {
        assert(dirs.has(name), unsafe + " " + name);
        check(name);
      } else {
        assert(entry.isFile() && expected.get(name) === sha(read(out, name)), unsafe + " " + name);
        expected.delete(name);
      }
    }
  }
  check("");
  return expected.size ? null : fingerprint;
}

function build(out) {
  const previous = inspect(out);
  const { inputs, fingerprint } = snapshot();
  if (previous === fingerprint) {
    console.log("PhysicsLab Site verified, unchanged.");
    return;
  }
  validate(inputs);
  const parent = path.dirname(out);
  fs.mkdirSync(parent, { recursive: true });
  // All intermediate files live in a private sibling directory on the same
  // volume. A failed conversion never publishes a partially written Site.
  const temp = fs.mkdtempSync(path.join(parent, ".PhysicsLab-build-"));
  const src = path.join(temp, "src"), next = path.join(temp, "next"), old = path.join(temp, "previous");
  let keep = false;
  try {
    const targets = new Set(minifier.targets(root));
    for (const [name, bytes] of inputs) {
      let data = bytes;
      if (targets.has(name)) {
        const result = minifier.strip(name.endsWith(".js") ? "js" : "css", bytes.toString("utf8"), name);
        assert(result.ok, "Cannot minify " + name + ": " + result.reason);
        data = result.out;
      }
      const file = path.join(src, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, data);
    }
    const { pages } = offline.stage(src, next);
    const body = [...inputs.keys()].sort().map(name => sha(read(next, name)) + "  " + name + "\n").join("");
    fs.writeFileSync(path.join(next, marker), header + fingerprint + " " + sha(body) + "\n" + body);
    if (stat(out)) fs.renameSync(out, old);
    try {
      // Recheck the actual directory that would be retired. If another
      // process wrote to it during conversion, preserve it and stop.
      assert.equal(inspect(old, next), previous, "Output changed while preparing the site. Retry.");
      fs.renameSync(next, out);
    } catch (error) {
      if (stat(old)) {
        keep = true;
        fs.renameSync(old, out);
        keep = false;
      }
      throw error;
    }
    console.log("PhysicsLab Site prepared: 226 experiments, zh-Hant + ja, " + pages + " pages, " + inputs.size + " files.");
  } finally {
    if (keep) console.error("Previous build preserved in " + old);
    else fs.rmSync(temp, { recursive: true, force: true });
  }
}

try { build(destination(process.argv.slice(2))); }
catch (error) { console.error("error: PhysicsLab Site: " + error.message); process.exitCode = 1; }
