# js/vendor

放別人寫的程式。這裡的檔案不要手動修改，要更新就照下面的步驟重新打包。

| 檔案 | 來源 | 授權 |
|---|---|---|
| `three-lab.min.js` | [three.js](https://threejs.org/) 0.188.0（r188），只打包本站用得到的類別，掛成全域 `THREE` | MIT，全文在 `three.LICENSE.txt` |

場景用到新的 three.js 類別時，先加進 `tools/three-lab.entry.mjs`，再重新打包（在任意資料夾）：

```bash
npm init -y && npm i three@0.188.0 esbuild
cp <專案>/tools/three-lab.entry.mjs entry.js
npx esbuild entry.js --bundle --minify --format=iife --global-name=THREE --target=es2020 --legal-comments=none --outfile=three-lab.min.js
# 檔頭補一行授權說明：/*! three.js r188 (tree-shaken) | Copyright (c) 2010-2026 three.js authors | MIT License, see js/vendor/three.LICENSE.txt */
```

第一次打開有立體器材的實驗才會下載（約 155 KB，壓縮後），首頁與其他實驗不受影響。
