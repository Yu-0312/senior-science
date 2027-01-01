/*
 * site-config.js — 站台設定
 *
 * 站台完全公開，沒有密碼閘門。這裡只保留部署網址與版本號；
 * 靜態頁面產生器（tools/build-static.js）也讀這個設定。
 */
(function () {
  "use strict";

  // Keep the unit with its value (and its uncertainty, if present).
  // Group existing text, leaving the readings, copied text and grading intact.
  const measureToken=/[+−-]?\d+(?:\.\d+)?(?:\s*±\s*\d+(?:\.\d+)?)?[ \u00a0]+(?:[fpnµμmkMGTc]?(?:Hz|Pa|mol|cd|rad|lx|lm|eV|dB|Wb|Ω|Ohm|s|m|g|K|J|N|W|V|A|F|H|T|L|C)(?:[²³]|\^\d)?(?:[·/](?:[cmunµμk]?(?:s|m|g|L|K|A|C|V|rad))(?:[²³]|\^\d)?)*|[℃℉%]|°[CF]?|rpm|atm|bar|cal)(?![A-Za-z])[。，、！；？]?/gu;
  function typeset(target,text){
    target.textContent=text;
    if(!document.createTextNode||!text)return;
    let last=0;
    for(const match of String(text).matchAll(measureToken)){
      if(!last)target.replaceChildren();
      if(match.index>last)target.append(document.createTextNode(text.slice(last,match.index)));
      const unit=document.createElement("span");
      unit.className="inquiry-unit";unit.textContent=match[0];
      target.append(unit);
      last=match.index+match[0].length;
    }
    if(last&&last<text.length)target.append(document.createTextNode(text.slice(last)));
  }

  window.PhysicsLabSite = {
    typesetReading: typeset,
    /*
     * 部署網址，供 sitemap 與 canonical 使用。
     *
     * 這裡只是「本機建置」的預設值。實際部署時 tools/build-static.js 會優先採用
     * SITE_URL 或 VERCEL_PROJECT_PRODUCTION_URL 環境變數（見 DEPLOY.md），
     * 所以接上自訂網域時不必回來改這一行——在 Vercel 後台設 SITE_URL 即可。
     *
     * 結尾的斜線要保留：canonical 是直接字串相接的。
     */
    siteUrl: "https://senior-science.vercel.app/ja/",

    /* 版本號：同時用於快取破壞與 Service Worker */
    build: "20270101-1753",

    // zh and ja use the same unlabelled, offline-capable camera renders.
    artwork(id, root = "", field = false) {
      return root + (document.documentElement.lang === "ja" ? "../" : "") +
        (field ? "icons/field/" : "icons/benches/") + encodeURIComponent(id) + ".webp?v=" + this.build;
    }
  };

  /*
   * 建置版本標記
   *
   * 由來：修好一個畫面問題之後，使用者重新整理仍然看到舊畫面，
   * 於是回報「沒修好」——實際上瀏覽器給的是快取的舊版。
   * 沒有辦法分辨「修正無效」和「看到的是舊版」，會浪費雙方很多時間。
   *
   * 因此把版本號印在頁尾，並在 console 印一行。
   * 回報畫面問題時附上這個字串，就能立刻判斷是不是同一份程式。
   */
  try {
    console.info("%c物理実験室", "font-weight:700",
      "ビルド " + window.PhysicsLabSite.build +
      "（表示の不具合を報告するときは、この行も添えてください）");
  } catch (e) { /* 沒有 console 也不該讓網站掛掉 */ }

  /*
   * 這支設定檔也會被 tools/build-static.js 在沙箱裡執行以取得站台設定，
   * 那個環境沒有完整的 document。任何 DOM 操作都必須是可有可無的，
   * 否則會讓靜態頁建置整個失敗。
   */
  try {
    if (document && typeof document.addEventListener === "function") {
      document.addEventListener("DOMContentLoaded", function () {
        var host = document.querySelector && document.querySelector(".disclaimer");
        if (!host) return;
        var stamp = document.createElement("p");
        stamp.className = "build-stamp";
        stamp.textContent = "ビルド " + window.PhysicsLabSite.build;
        stamp.title = "表示の不具合を報告するときは、このバージョン番号を添えてください。ブラウザに残った古い版を見ていないか確認できます";
        host.appendChild(stamp);
      });
    }
  } catch (e) { /* 沒有 DOM 的環境（建置工具沙箱）直接略過 */ }

})();
