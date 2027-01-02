# 物理實驗室開發指引

從 [開發計劃](docs/PLAN.md)、[專案說明](README.md)、[部署說明](DEPLOY.md) 和 [測試說明](tools/tests/README.md) 開始。修改前查看 `git status --short --branch`、`git log -3 --oneline` 和 `git diff`。保留其他人的工作，確認正在用的版本、實驗 ID 和語言。

## 找到對應的原始碼

| 需要調整的內容 | 入口 |
|---|---|
| 課堂、自學、教師提問 | `index.html`、`js/app.js`、`js/teacher-questions.js`，用實驗 ID 查找相關模擬器 |
| 關卡與實作 | `duo/`、`missions.html`、`js/missions/catalog.js`、`js/missions/studio.js` |
| 分段探究、量測與判定 | `js/missions/mech-studio.js`、`wave-studio.js`、`em-studio.js` 內對應的 `lab` 和 `inquire` |
| 立體模型與動作 | 同目錄的 `mech-solids.js`、`wave-solids.js`、`em-solids.js`，以及 `spatial.js`、`hardware.js`、`volume.js` |
| 老師節點、器材圖鑑和備課 | `js/missions/instruments.js`、`js/missions/part-notes.js`、`tools/apparatus-notes.json`、[逐題檢核表](docs/inquiry-review.md) |
| Threshold | `js/threshold/`、`css/threshold.css`、[Swift 原生專案](native/Threshold/README.md) |
| 全站離線 App | [PhysicsLab](native/PhysicsLab/README.md)、`native/PhysicsLabTools/prepare.cjs` |
| 語言及快取 | `i18n/ja.json`、`tools/build-ja.js`、`js/site-config.js`、`sw.js` |

## 一次改一個可驗證的物理問題

1. 重現原題，記下學生及教師連結、第一次可能的誤判和舊操作紀錄。先由物理式與單位獨立算出成功值、邊界、反例。測試不可直接把待測程式的答案當成預期值。
2. 讓學生親手改變器材，觀察結果並修正。相近題目可共用基本控制，關鍵的判斷要不同。保留有效的多種解法。避免從預覽、重播、提示、教師節點取得未量過的分數。
3. 讓平面、立體、觸控與鍵盤指向同一組狀態。檢查器材旋轉、縮放、拖曳取消、色彩以外的狀態標示和小螢幕讀值。圖表適合精確判讀時保留平面選擇。
4. 改動控制項、回放或判定時，測舊答案、半途存檔、失敗後重試、兩個教師節點與學生進度隔離。舊錄影中退役的操作可播放，新操作不得用舊指令跳關。
5. 使用繁體中文和自然日文。更新 `i18n/ja.json` 與來源，再生成 `ja/`。生成的頁面與圖鑑不要當成手寫來源。若由多人協作，讓各人負責不同實驗區塊，交付基線、補丁、詞條和測試。由整合者統一更新共用產物。

## 建置與測試

下列命令以儲存庫根目錄為工作目錄。CI 使用 Node.js 22。瀏覽器測試另需 Playwright、Chromium 和 WebKit。先跑受影響的測試，例如修改羅盤可執行 `node tools/tests/em-compass-test.js` 和 `node tools/tests/em-decisions-test.js`。

依修改範圍選擇重建項目。圖鑑命令最後一個參數換成實際變更的 ID。更新環境光或 three.js 時，先讀 [vendor 建置說明](js/vendor/README.md)。

```sh
node tools/render-instruments.js compass-field
node tools/tests/apparatus-guide-test.js --write
node tools/board-stations.js --write
node tools/application-guide.js
node native/LibraryTools/build.cjs
```

發布涉及網頁快取的修改時，在下一段建置前執行一次 `node tools/bump-version.js`，並確認新版本沒有撞到前一次發布。單純閱讀或驗證時保留版號。

```sh
node tools/build-manifest.js
node tools/build-teacher-index.js
node tools/build-static.js
node tools/build-ja.js
node tools/verify-static.js
node tools/verify-bilingual.cjs
node tools/board-stations.js --ja
node tools/application-guide.js --check
node tools/tests/run-all.js
git diff --check
```

使用 `python3 -m http.server 8080 --bind 127.0.0.1` 啟動本機預覽，再於另一個終端執行所需流程。下列檢查補足數值測試沒有實際操作畫面的部分。

```sh
BASE=http://127.0.0.1:8080/
node tools/studio-pair-check.js "$BASE" chromium --width=320 --count=226
node tools/spatial-check.js "$BASE" chromium --phone
node tools/spatial-check.js "${BASE}ja/" chromium --demo --cpu
node tools/threshold-ui-test.cjs --base "$BASE" --width 320 --lang zh --browser chromium --core
node tools/threshold-ui-test.cjs --base "$BASE" --width 390 --lang ja --browser webkit --core
node tools/offline-browser-check.js "$BASE"
```

檢查 `native/PhysicsLab` 時，先用 `node native/PhysicsLabTools/prepare.cjs` 重新嵌入完成建置的網站。依其 README 跑一般 App 測試和全館測試。Threshold 用 [Xcode 工作流程](.github/workflows/threshold-xcode.yml) 相同的專案和 scheme，從解壓縮後的來源再跑一次，避免只在已有快取的工作樹成功。

## 測試紀錄規則：測過的不重測

**測試過的內容要做紀錄。除非那個內容又被修改，否則不要重測。**

- 紀錄放在 [docs/test-ledger.json](docs/test-ledger.json)，由 `tools/tests/ledger.js` 維護。每支測試通過時，自動存下它實際用到的檔案、雜湊、日期與提交。`node tools/tests/run-all.js` 預設略過雜湊沒變的已通過測試，輸出 `≡`。提交後面有 `+` 表示當時還有未提交的修改。
- 只記錄通過。失敗不會被快取，修好後一定重跑。換 Node 主版本會自動重測。要強制全測（例如發布前）才加 `--force`，並在交接紀錄寫明原因。GitHub Actions（`CI` 環境變數）一律全測且不寫紀錄簿，避免「產物未提交」檢查被紀錄簿的變動觸發。
- 用到哪些檔案由 `tools/tests/track.js` 自動記錄，包含子程序讀到的檔案和列過的資料夾，不用手寫清單。測試進行中檔案被別人改過，那一次不記錄。
- 瀏覽器、Xcode、正式站等不在 `run-all.js` 內的檢查，通過後在 [docs/test-log.md](docs/test-log.md) 加一列：日期、提交或網站版本、範圍（語言、寬度、瀏覽器）、結果、未測條件。相同提交與相同條件已有通過紀錄就引用，不再重跑；改過相關檔案才重測，並註明改了什麼。
- 各測試的結果不能互相代替：網站測試、GitHub 工作流程、App 套件和正式站實測分開記。沒有紀錄的視為沒測過。

## 發布與回報

- 分工、進度和認領以 GitHub issue #11–#14 為準，在 issue 留言。PR 只放來源檔、詞條和測試；`ja/`、`p/`、`experiments.html`、版號和測試紀錄簿由整合者重建。PR 的 CI 會先重建日文版再測，main 則要求產物已提交。
- 只有在維護者已授權時才發布。核對遠端專案與最新 main，檢查預期檔案、`git diff --cached --check` 和工作樹。若遠端前進，先整合與重測，保留其他提交，避免強制推送。
- main 更新後，檢查 [Build and test](.github/workflows/deploy.yml) 對應 SHA 的結果。需要驗證 Swift 時，`gh workflow run threshold-xcode.yml --ref main` 會另啟動 Xcode 測試。這兩個結果和 Vercel 部署分開記錄。
- 確認正式站實際版本、中文與日文連結、代表性實驗、離線重開與瀏覽器錯誤。報告中附上 SHA、站址、測試範圍及待確認現象。區分本機、模擬器與實體裝置。請勿把個人資料、服務憑證、本機診斷及二進位建置目錄放入公開原始碼。
