# js/vendor

放別人寫的程式。這裡的檔案不要手動修改，要更新就照下面的步驟重新打包。

| 檔案 | 來源 | 授權 |
|---|---|---|
| `three-lab.min.js` | [three.js](https://threejs.org/) 0.188.0（r188），只打包本站用得到的類別，掛成全域 `THREE` | MIT，全文在 `three.LICENSE.txt` |

場景用到新的 three.js 類別時，先加進 `tools/three-lab.entry.mjs`，再重新打包（在任意資料夾）：

```bash
npm init -y && npm i three@0.188.0 esbuild@0.28.2
cp <專案>/tools/three-lab.entry.mjs entry.js
npx esbuild entry.js --bundle --minify --format=iife --global-name=THREE --target=es2020 --legal-comments=none --outfile=three-lab.min.js
# 檔頭補一行授權說明：/*! three.js r188 (tree-shaken) | Copyright (c) 2010-2026 three.js authors | MIT License, see js/vendor/three.LICENSE.txt */
```

第一次打開立體器材時載入 three.js（gzip 約 156 KB）。課堂、實作台和 Threshold 各有一份預先計算的環境光。頁面只請求當前場景的光照檔，離線安裝則會快取三份。瀏覽器無法解壓縮或光照檔讀取失敗時，改用場景本身的燈光重新計算。

修改燈具、three.js 版本或光照資料格式後，請在已安裝 Playwright 和 Chromium 的專案根目錄執行以下指令。把生成的三份 `js/lab3d/light-*.js` 一起提交。

```bash
node tools/build-lights.cjs
node tools/tests/studio-light-test.js
```
