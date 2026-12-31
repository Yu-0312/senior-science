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
| `#freefall/challenge` | 量測天體的重力加速度，再設定接樣車的接球條件 |
| `#measurements/apply` | 在[讀數應用館](reading-applications.md)找任務，查看通過兩階段的紀錄 |
| `#measurements/teach/apply` | 依器材、單元或條件搜尋教師示範 |
| `#freefall/teach/apply/2` | 直接投影接樣車第二組條件，保留可操作的圖面 |
| `#chase-and-meet/challenge/board/from-uniform-accel` | 帶著滑車實驗提出的問題，改用兩車的距離驗證 |

## 先預測，再對照

自由探索、讀數驗證與圖解挑戰都可直接操作。也可以在記錄第一筆前展開「先預測」，寫下想法。記錄後，原先的預測會保留在上方。學生能查看自己量過的條件，將最初的猜想和新的發現並排比對。建議條件以外的測量仍留在完整紀錄中。兩欄均可留白，不計分。

完成驗證後，點選延伸提問可打開另一個實驗。教師在「解圖」節點能開啟下一題的課堂演示。連結與 QR 只帶題號、模式和教學節點。學生筆記與作答資料不會透過網址傳給其他人。教師投影和空白活動單也不顯示同一台裝置上學生寫過的內容。

個人筆記和本輪紀錄一起保存在瀏覽器。若兩個分頁同時編輯，較舊的分頁會停止覆寫，可以下載自己的版本。重新開始前先下載想保留的紀錄。另存的圖文檔和文字檔會包含自己寫過的筆記，分享前可先檢查。

## 如何增加或修改一道題

1. 依照 `js/missions/catalog.js` 的順序，在 `inquiry-分組-編號.js` 中註冊情境、起手提示和產生圖解的方法。分組為 mech、wave 或 em。同步更新 `inquiry-index.js` 的標題和提示。瀏覽清單時只會讀索引，打開單題才載入該組的圖解程式。
2. 設計需用到的實測條件。還缺資料時回傳 `need`，湊齊後列出 `keys`。樣本鑑定題不能讀到隱藏身分，圖解只使用畫面精度下可觀察的數值。
3. 設定 `axes`、`grips`、`draw`、`live` 與 `judge`。沒有滑鼠也能用鍵盤精調。繪圖座標為 480 × 240，傳給折線的每個頂點只可含 x 和 y。提供怎麼繼續思考的回饋，避免起始狀態碰巧答對。
4. 進度重載時，讀數、判定、圖形與提示會重新計算。圖解進度獨立於舊挑戰，保存在對應的 `:board-v1` 鍵。變更任務的證據或可用範圍時，測試舊資料是否安全降級。不要以學生自填的解釋判定物理正誤。
5. 在 `js/missions/inquiry-paths.js` 中填入本題的預測問題與比較條件，以及另一題可實測的延伸問題與比較條件。條件填旋鈕的實際值，雙軸填 `[x,z]`。樣本鑑定只放可見的 x。每題最多接受兩個來源。已有的來源和目標若要調整，須先檢查原筆記是否仍適用。
6. 同步新字串至 `i18n/ja.json`，更新清單縮圖後生成日文版。縮圖由各題實際起始畫面繪製，每張圖集包含至多 20 題。

## 逐題檢查

先執行本機伺服器，例如 `python3 -m http.server 8040`。瀏覽器測試須在本機可載入 Playwright 及對應瀏覽器。測試使用新建的獨立瀏覽器環境。

```sh
node tools/build-inquiry-art.js http://127.0.0.1:8040/
node tools/build-ja.js
node tools/tests/inquiry-coverage-test.js
node tools/tests/inquiry-ideas-test.js
node tools/tests/inquiry-mech-test.js
node tools/tests/inquiry-wave-test.js
node tools/tests/inquiry-em-test.js
node tools/inquiry-check.js http://127.0.0.1:8040/ chromium --width=320 --all --variants
node tools/inquiry-check.js http://127.0.0.1:8040/ja/ webkit --all --teach
node tools/inquiry-touch-check.js http://127.0.0.1:8040/ chromium --width=375 --all --taps --expanded
node tools/inquiry-flow-check.js http://127.0.0.1:8040/ firefox --width=375
node tools/inquiry-journal-check.js http://127.0.0.1:8040/ chromium --width=320
node tools/inquiry-ideas-check.js http://127.0.0.1:8040/ chromium --width=390 --view=3d
node tools/inquiry-ideas-check.js http://127.0.0.1:8040/ja/ webkit --width=320 --theme=dark
```

覆蓋測試檢查任選第一筆之後還能不能繼續、過少讀數、重複紀錄、起始位置、一步誤中、越界輸入與重載判定。示範讀數的狀態空間另做完整列舉。這些結果只能用來發現程式或題目設計問題。實際難度仍需由學生試作觀察。
