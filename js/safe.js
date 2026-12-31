/*
 * safe.js — 外部輸入的防線（網址、localStorage、匯入的存檔）
 *
 * 由來（2026-11 code review）：應用外殼把三種「不是自己寫的資料」直接拿來用，
 * 任何一種壞掉都會讓整個網站停在空白頁，而且使用者沒有任何辦法自救：
 *
 *   1. 網址的 #實驗 id：decodeURIComponent("%E0%A4%A") 會丟 URIError，
 *      而且發生在初始化之前，首頁與實驗頁都不會畫出來。
 *   2. 以 id 查一般物件：byId["constructor"] 查到的是 Object 本身，不是 undefined，
 *      後面當成實驗使用就壞了。
 *   3. localStorage：new Set(5)、plan.schedule.flatMap 這類寫法假設存檔的形狀永遠正確；
 *      匯入一份壞掉的存檔（或別的分頁寫壞）之後，每次開站都在同一行丟例外。
 *
 * 這支把三件事各包成一個小函式，app.js、duo.js 共用，也讓 Node 測試可以直接驗
 * （tools/tests/safe-test.js）。不碰 DOM、沒有相依。
 */
(function (root) {
  "use strict";

  /* 沒有原型的查表物件：dict()["constructor"] 是 undefined */
  function dict() { return Object.create(null); }

  /* 網址 # 後面的 id；格式壞掉就當成沒有 */
  function hashId(hash) {
    const raw = String(hash == null ? "" : hash).replace(/^#/, "");
    if (!raw) return "";
    // 「?」後面是分享連結帶的參數（sim-share.js），不屬於 id
    try { return decodeURIComponent(raw.split("?")[0]); } catch (e) { return ""; }
  }

  const isPlain = v => !!v && typeof v === "object" && !Array.isArray(v);

  /*
   * 包住一個 Storage。傳函式而不是物件：Safari 封鎖儲存空間時，
   * 光是「讀取 window.localStorage」就會丟 SecurityError，所以每次用到才取。
   */
  function makeStore(getStorage) {
    const raw = k => { try { return getStorage().getItem(k); } catch (e) { return null; } };
    const store = {
      raw,
      get(k, d) {
        const text = raw(k);
        if (text == null) return d;
        try { const v = JSON.parse(text); return v == null ? d : v; } catch (e) { return d; }
      },
      set(k, v) { try { getStorage().setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
      setRaw(k, text) { try { getStorage().setItem(k, String(text)); return true; } catch (e) { return false; } },
      remove(k) { try { getStorage().removeItem(k); } catch (e) {} },
      keys(prefix) {
        const out = [];
        try {
          const s = getStorage();
          for (let i = 0; i < s.length; i += 1) {
            const key = s.key(i);
            if (key && (!prefix || key.indexOf(prefix) === 0)) out.push(key);
          }
        } catch (e) {}
        return out;
      },
      /* 一定回傳「字串陣列」：存檔被寫成數字、物件時回空陣列，而不是讓 new Set() 丟例外 */
      strings(k) {
        const v = store.get(k, []);
        return Array.isArray(v) ? v.filter(x => typeof x === "string") : [];
      },
      /* 一定回傳一般物件 */
      object(k) {
        const v = store.get(k, null);
        if (k === "pl-path") return cleanPaths(v);
        return isPlain(v) ? v : {};
      }
    };
    return store;
  }

  /* 每個實驗獨立驗證。老存檔可以只有步驟或完成清單，壞掉的一列不能拖累整份作業。 */
  const steps = ["guess", "try", "why", "use"];
  function cleanPaths(value) {
    const paths = dict();
    if (!isPlain(value)) return paths;
    for (const [id, p] of Object.entries(value)) {
      if (!isPlain(p) || !/^[a-z0-9-]+$/.test(id)) continue;
      const s = steps.includes(p.s) ? p.s : "";
      const d = Array.isArray(p.d) ? steps.filter(k => p.d.includes(k)) : [];
      if (!s && !d.length) continue;
      const row = paths[id] = { s, d };
      if (Number.isInteger(p.r) && Number.isInteger(p.n) && p.n > 0 && p.r >= 0 && p.r <= p.n) {
        row.n = p.n; row.r = p.r;
      }
    }
    return paths;
  }

  /*
   * 學習計劃：形狀不對就當成沒有計劃，欄位超出範圍就夾回去。
   * knownId(id) 用來濾掉已經下架的實驗（改版後 id 可能消失）。
   */
  function cleanPlan(plan, knownId) {
    if (!isPlain(plan) || !Array.isArray(plan.schedule) || !plan.schedule.length) return null;
    if (typeof plan.startDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(plan.startDate)) return null;
    const start = new Date(plan.startDate);
    if (!Number.isFinite(start.getTime()) || start.toISOString().slice(0, 10) !== plan.startDate) return null;
    const num = (v, lo, hi, d) => (typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d);
    const schedule = plan.schedule.slice(0, 366).map((day, i) => ({
      day: i + 1,
      ids: (isPlain(day) && Array.isArray(day.ids) ? day.ids : [])
        .filter(id => typeof id === "string" && (!knownId || knownId(id)))
    }));
    const totalTasks = schedule.reduce((n, day) => n + day.ids.length, 0);
    return {
      version: 1,
      createdAt: typeof plan.createdAt === "string" ? plan.createdAt : "",
      startDate: plan.startDate,
      days: num(plan.days, 1, 366, schedule.length),
      minutes: num(plan.minutes, 10, 180, 35),
      totalTasks,
      schedule
    };
  }

  /*
   * 匯入存檔時逐筆檢查：回傳 true 才寫進 localStorage。
   * 值是「localStorage 裡的原始字串」（多半是 JSON 文字）。
   */
  const MAX_VALUE = 512 * 1024;
  // 尚未輸完的「-」或「1.5×10^」也可以暫存。送出時才判斷是否為完整的數值。
  const numericDraft = value => typeof value === "string" && value.length <= 64 && /^[+−.,eExX×*^\d\s-]+$/.test(value.normalize("NFKC"));
  function checkpointOk(v) {
    if (v === null) return true;
    if (!isPlain(v)) return false;
    if (v.skipped === true) return v.score == null;
    const score = n => Number.isSafeInteger(n) && n >= 0 && n <= v.total;
    if (!Number.isSafeInteger(v.total) || v.total < 1 || !score(v.score)) return false;
    if (v.firstScore !== undefined && !score(v.firstScore)) return false;
    // 舊存檔沒有逐題索引。新存檔的錯題不能重複，也不能與總分矛盾。
    return v.missed === undefined || (Array.isArray(v.missed) && v.missed.length === v.total - v.score &&
      new Set(v.missed).size === v.missed.length && v.missed.every(i => score(i) && i < v.total));
  }
  function reviewOk(v) {
    if (!isPlain(v) || typeof v.d !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.d)) return false;
    const day = new Date(v.d);
    return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === v.d &&
      (v.n === undefined || (Number.isSafeInteger(v.n) && v.n >= 0));
  }
  function questionKey(id,v) {
    return v==="exam" || v==="challenge" ||
      (typeof v==="string" && v.startsWith(id) && /^-(?:[qmw]\d{1,3}|num)$/.test(v.slice(id.length)));
  }
  // A link carries only the stable item ID and, for calculation problems,
  // the public problem variant. Never import progress or answers from it.
  function questionLink(hash,id) {
    if(!hash||hash.length>1500||hashId(hash)!==id||!hash.includes("?"))return null;
    const params=new URLSearchParams(hash.slice(hash.indexOf("?")+1));
    const key=params.get("q"), raw=params.get("seed");
    if(params.get("step")!=="use"||!questionKey(id,key)||params.getAll("q").length!==1)return null;
    if(key!==id+"-num")return {key};
    if(!/^\d{1,10}$/.test(raw)||+raw>0xffffffff||params.getAll("seed").length!==1)return null;
    return {key,seed:Number(raw)};
  }
  // The ID must be found in the current catalogue before a notebook can
  // participate in a backup. Storage for devices, caches and teacher UI
  // preferences never becomes an arbitrary application key on restore.
  function notebookKey(key, known) {
    if (typeof key !== "string" || key.length > 120) return null;
    if (key === "duo2-state") return { type:"map" };
    let m;
    if ((m = /^duo-run-v1-(zh-Hant|ja)-([a-z0-9-]+)$/.exec(key)) && known(m[2]))
      return { type:"run", id:m[2], lang:m[1] };
    if ((m = /^probe-studio-v([123])-([a-z0-9-]+)$/.exec(key)) && known(m[2]))
      return { type:"studio", id:m[2], version:+m[1] };
    if ((m = /^probe-v([12])-(try|run)-([a-z0-9-]+)(:board-v1)?$/.exec(key)) && known(m[3]) && (!m[4] || m[2] === "run"))
      return { type:m[4] ? "board" : "meter", id:m[3], free:m[2] === "try", version:+m[1] };
    if ((m = /^field-v([12])-([a-z0-9-]+)-([012])$/.exec(key)) && known(m[2]))
      return { type:"field", id:m[2], version:+m[1], index:+m[3] };
    return null;
  }
  function saveEntryOk(key, value) {
    if (typeof key !== "string" || !/^pl-[A-Za-z0-9_.:-]{1,80}$/.test(key)) return false;
    if (typeof value !== "string" || value.length > (key === "pl-threshold-v1" ? 2000000 : MAX_VALUE)) return false;
    // 顯示偏好直接存原始字串，和其餘 JSON 格式的進度分開檢查。
    if (key === "pl-demo-mode" || key === "pl-view3d-slow") return value === "0" || value === "1";
    if (key === "pl-view3d") return value === "2d" || value === "3d";
    let v;
    try { v = JSON.parse(value); } catch (e) { return false; }
    const strings = a => Array.isArray(a) && a.every(x => typeof x === "string");
    if (key === "pl-progress" || key === "pl-practice-done") return strings(v);
    if (key === "pl-hw") return isPlain(v) && strings(v.ids);
    if (key === "pl-threshold-v1") return !!globalThis.ThresholdLab?.validBackup?.(value);
    // 匯入學習進度也可能帶著自訂實驗或整張記錄表。先驗證容器，避免把原本可讀的作品蓋掉。
    if (key === "pl-lab-v1") return isPlain(v) && Array.isArray(v.items) &&
      v.items.every(it => isPlain(it) && typeof it.type === "string" && typeof it.id === "string") &&
      (v.wires === undefined || Array.isArray(v.wires));
    if (key.startsWith("pl-record-")) return Array.isArray(v) &&
      v.every(row => isPlain(row) && typeof row.sig === "string" && Array.isArray(row.s) && Array.isArray(row.r));
    if (key.startsWith("pl-numeric-")) return Number.isSafeInteger(v) && v >= 0;
    if (key === "pl-path") return isPlain(v) && (!Object.keys(v).length || !!Object.keys(cleanPaths(v)).length);
    // 練到哪一題、數字草稿與操作區間各自存檔，一筆格式錯誤不能覆蓋有效的進度。
    if (key.startsWith("pl-path-explore-")) return isPlain(v) && v.rev === 1 &&
      Number.isInteger(v.at) && v.at >= 0 && typeof v.solved === "boolean" &&
      Array.isArray(v.rows) && v.rows.length <= 12 && v.at <= v.rows.length &&
      v.rows.every(r => isPlain(r) && typeof r.note === "string" && r.note.length <= 180 &&
        (r.samples === undefined || (Array.isArray(r.samples) && r.samples.length <= 20 &&
          r.samples.every(n => Number.isFinite(n) && n >= 0 && n <= 1000000))) &&
        Array.isArray(r.cells) && r.cells.length > 0 && r.cells.length <= 32 && r.cells.every(pair =>
          Array.isArray(pair) && pair.length === 2 && pair.every(t => typeof t === "string" && t.length <= 240)));
    if (key.startsWith("pl-path-use-")) {
      const id = key.slice("pl-path-use-".length);
      return questionKey(id,v);
    }
    if (key.startsWith("pl-path-number-")) return isPlain(v) && typeof v.seed === "string" && /^\d{1,10}$/.test(v.seed) &&
      Number(v.seed) <= 0xffffffff && numericDraft(v.value);
    if (key.startsWith("pl-path-try-") || key.startsWith("pl-path-pair-")) {
      if(!isPlain(v)||typeof v.slider!=="string"||![v.from,v.to,v.lo,v.hi].every(Number.isFinite)||v.lo>v.hi)return false;
      if(!("left" in v || "right" in v))return key.startsWith("pl-path-try-"); // previous span-only records
      const point=p=>isPlain(p)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
        typeof p.text==="string"&&p.text.length>0&&p.text.length<=90&&typeof p.unit==="string"&&p.unit.length<=75;
      return typeof v.readout==="string"&&typeof v.conditions==="string"&&point(v.left)&&point(v.right)&&
        v.left.x===v.lo&&v.right.x===v.hi&&(!v.middle||point(v.middle)&&v.middle.x>=v.lo&&v.middle.x<=v.hi);
    }
    if (key === "pl-practice-answers") return isPlain(v);
    if (key === "pl-review") return isPlain(v) && Object.values(v).every(reviewOk);
    if (key === "pl-study-plan") return !!cleanPlan(v);
    if (key === "pl-theme") return v === "light" || v === "dark";
    if (key === "pl-seed") return typeof v === "number" && isFinite(v);
    if (key === "pl-last-viewed") return typeof v === "string";
    if (key.indexOf("pl-reflection-") === 0) return typeof v === "string";
    if (key.indexOf("pl-checkpoint-") === 0) return checkpointOk(v);
    return true;   // 其他鍵只要求是合法 JSON；讀的那一端各自有預設值
  }

  // A comparison is just a local catalogue id, two one-based indices and
  // a viewing position. It carries no saved lesson, state or destination.
  function frameLink(hash) {
    if (typeof hash !== "string" || hash.length>150) return null;
    const m=/^#prepare\?pair=([a-z0-9-]+)\.([1-9]\d?)\.([1-9]\d?)(?:\.(both|100|[1-9]?\d)(?:\.z([2-5])\.(1000|[1-9]\d{0,2}|0)\.(1000|[1-9]\d{0,2}|0))?)?$/.exec(hash);
    if (!m || m[2]===m[3]) return null;
    const pair = { id:m[1], first:Number(m[2])-1, second:Number(m[3])-1,
      both:m[4]==="both", split:m[4] && m[4]!=="both" ? Number(m[4]) : 50 };
    if (m[5]) pair.focus = {zoom:Number(m[5]),x:Number(m[6])/1000,y:Number(m[7])/1000};
    return pair;
  }
  const api = { dict, hashId, isPlain, makeStore, cleanPlan, numericDraft, questionLink, frameLink, saveEntryOk, notebookKey };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.PhysicsLabSafe = api;
})(typeof window !== "undefined" ? window : null);
