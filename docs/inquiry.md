# 量測與圖解

課堂上可以直接分享網址，網路不穩時也能事先備好完整的離線包。教師 QR 會連到公開網站，學生第一次掃描仍需連線。

## 課堂與學生路徑

| 網址片段 | 做什麼 |
| --- | --- |
| `#measurements` | 依單元與題目找量測任務 |
| `#measurements/teach` | 選實驗及切入步驟 |
| `#freefall/try` | 預覽儀器、記錄及比較條件 |
| `#freefall/challenge/board` | 量測、選擇作圖方式並驗證 |
| `#freefall/teach/board/1` | 從第一筆開始討論 |
| `#freefall/teach/board/2` | 看足夠的對照資料 |
| `#freefall/teach/board/3` | 操作圖面並示範修正方法 |
| `#freefall/challenge` | 保留原量測題及進度 |

## 如何增加或修改一道題

1. 依照 `js/missions/catalog.js` 的順序，在 `inquiry-分組-編號.js` 中註冊情境、起手提示和產生圖解的方法。分組為 mech、wave 或 em。同步更新 `inquiry-index.js` 的標題和提示。瀏覽清單時只會讀索引，打開單題才載入該組的圖解程式。
2. 設計需用到的實測條件。還缺資料時回傳 `need`，湊齊後列出 `keys`。樣本鑑定題不能讀到隱藏身分，圖解只使用畫面精度下可觀察的數值。
3. 設定 `axes`、`grips`、`draw`、`live` 與 `judge`。沒有滑鼠也能用鍵盤精調。繪圖座標為 480 × 240，傳給折線的每個頂點只可含 x 和 y。提供怎麼繼續思考的回饋，避免起始狀態碰巧答對。
4. 進度重載時，讀數、判定、圖形與提示會重新計算。圖解進度獨立於舊挑戰，保存在對應的 `:board-v1` 鍵。變更任務的證據或可用範圍時，測試舊資料是否安全降級。不要以學生自填的解釋判定物理正誤。
5. 同步新字串至 `i18n/ja.json`，更新清單縮圖後生成日文版。縮圖由各題實際起始畫面繪製，每張圖集包含至多 20 題。

## 逐題檢查

先執行本機伺服器，例如 `python3 -m http.server 8040`。瀏覽器測試須在本機可載入 Playwright 及對應瀏覽器。測試使用新建的獨立瀏覽器環境。

```sh
node tools/build-inquiry-art.js http://127.0.0.1:8040/
node tools/build-ja.js
node tools/tests/inquiry-coverage-test.js
node tools/tests/inquiry-mech-test.js
node tools/tests/inquiry-wave-test.js
node tools/tests/inquiry-em-test.js
node tools/inquiry-check.js http://127.0.0.1:8040/ chromium --width=320 --all --variants
node tools/inquiry-check.js http://127.0.0.1:8040/ja/ webkit --all --teach
node tools/inquiry-touch-check.js http://127.0.0.1:8040/ chromium --width=375 --all --taps --expanded
node tools/inquiry-flow-check.js http://127.0.0.1:8040/ firefox --width=375
node tools/inquiry-journal-check.js http://127.0.0.1:8040/ chromium --width=320
```

覆蓋測試檢查任選第一筆之後還能不能繼續、過少讀數、重複紀錄、起始位置、一步誤中、越界輸入與重載判定。示範讀數的狀態空間另做完整列舉。這些結果只能用來發現程式或題目設計問題。實際難度仍需由學生試作觀察。
