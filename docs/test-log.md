# 測試紀錄（手動與瀏覽器檢查）

`run-all.js` 內的測試由 [test-ledger.json](test-ledger.json) 自動記錄。這裡只記**不在 run-all 內**的檢查：瀏覽器操作、Xcode、正式站。規則見 [AGENTS.md](../AGENTS.md)：相同提交與條件已通過就引用，不重跑；改過相關檔案才重測。

| 日期 | 提交／版本 | 檢查 | 範圍 | 結果 | 未測條件 |
|---|---|---|---|---|---|
| 2027-01-02 | `879eea672`（`20270101-2004`） | GitHub Threshold on Xcode 27 | 人工觸發工作流程 [53294661596](https://github.com/Yu-0312/senior-science/actions/runs/53294661596) | 通過 | 只代表該提交；後續提交未重跑 |
| 2027-01-02 | `879eea672` | GitHub Build and test | [失敗](https://github.com/Yu-0312/senior-science/actions/runs/53294429526)：產物檢查。`p/*.html` 等生成檔過期，且 CI 改寫了測試紀錄簿 | 已於 `3a1fd48b5` 修正 | — |
| 2027-01-02 | `3a1fd48b5`（`20270102-2017`） | GitHub Build and test | [53297588739](https://github.com/Yu-0312/senior-science/actions/runs/53297588739) 全測、不寫紀錄簿 | 通過 | — |
| 2027-01-02 | `3a1fd48b5` | 正式站版本 | `site-config.js` 讀到 `20270102-2017` | 已上線 | 未做瀏覽器操作、手機、離線重開、日文版實機檢查 |
| 2027-01-02 | 本機工作樹 = `3a1fd48b5` | `run-all.js` | 209 支 Node 單元測試 | 通過 | 不含 Playwright 瀏覽器套件、Xcode、App 套件 |
| 2027-01-02 | `879eea672` 的內容 | #192「B」字位置 | 320 px 寬、中日文、第二段三個畫面，Chromium 平面圖 | 通過，沒碰到速率、滑塊和右側狹縫 | 立體畫面、WebKit、實機 |
| 2027-01-02 | `879eea672` 的內容 | 器材縮圖和目前模型比對 | 226 題的幾何、部件和鏡位 | 220 題相符。#028、#077、#112、#113、#118、#226 的縮圖過期，要重畫 | 沒比對材質和顏色 |
| 2027-01-02 | `879eea672` 的內容 | 亂按過關率重抽 | 226 題各 1,024 輪（種子 1123），前 20 名和原名單各 4,096 輪（種子 208973） | #174 4.8%、#074 4.7%、#181 4.0%、#031 3.3%、#187 3.3%、#092 3.3%、#088 3.2%、#140 3.2% | 工具亂按，不代表學生正確率 |
| 2027-01-02 | `3a1fd48b5` 加上測試紀錄簿補丁和六張重畫的縮圖 | `run-all.js` | Linux，210 支 Node 單元測試 | 通過 | 縮圖還沒進 main；不含瀏覽器、Xcode、App 套件 |
| 2027-01-02 | `95d79d846`（`task/094-constrained-vs-buckling`） | #094 縫閉合後的鋼軌 | Chromium 960 px：2D 受壓／開縫、3D 受壓與開縫，日文頁 `ja/p/thermal-expansion.html` 320／390 px 截圖 | 通過：軌道筆直、受壓標籤與軸向箭頭正確，3D 左右軌不互穿 | 不含 WebKit、實機 |
| 2027-01-02 | PR #16 `d871aeb63`（#14 統一綠色） | CI 等價檢查（#12 獨立覆核） | `build-manifest.js` → `build-teacher-index.js` → `build-static.js` → `verify-static.js` 全過、建置後工作樹乾淨；本機 `CI=1 node tools/tests/run-all.js` 209 支通過、`ja-test.js` 失敗，與 [GitHub 53313059607](https://github.com/Yu-0312/senior-science/actions/runs/53313059607) 一致 | **失敗**：`ja/` 的 `css/field.css`、`css/missions.css` 過期（需 `node tools/build-ja.js`）；#14 指示不重建 `ja/`，與 CI 要求衝突，已回報 PR #16，由 #11 整合時處理 | 不含 Xcode、App 套件、正式站 |
| 2027-01-02 | PR #16 `d871aeb63`（對照 main `944c49319`） | 320 px 寬、文字對比、鍵盤操作（#12 獨立覆核） | Chromium：`missions.html#list`、`#field`、`?view=2d#pendulum/challenge`，320×720 與 1280×820，淺／深色共 12 組 | 12/12 無水平捲動、無 console／page error，Tab 12 步焦點皆移動且有可見 outline；`--sea` 淺色 `#0b6e40`、深色 `#5ccf8b`（main 為 `#006b5b`／`#75efcf`）；PR 改動的按鈕與選取態對比 ≥ 4.5；`#list`、`#field` 淺色 `.intro` 標題／`.muted`／`.kicker` 等 4 組低對比（1.04–1.8:1）與 main 相同，非 PR #16 造成，已回報 #14 | WebKit／Firefox、實機觸控、日文版；#13 尚無 PR 可查 |
| 2027-01-03 | #074 單擺（`20270103-0009`，已合併 Cowork 的 main） | `run-all.js` | 211 支 Node 單元測試；`audit-inquiry.js --aimed --stages` 亂按過關 128 輪 8→2（原型：`--seed=208973 --trials=1024` 第二階段 6 輪） | 通過 | 未做瀏覽器、手機、離線重開檢查（由 #12 負責） |
| 2027-01-03 | #174 家庭電路（`20270103-0034`） | 相關 Node 測試 16 支（em-decisions、em-appearance、em-observation、em-measure、em-projection、inquiry-em、teaching-notes、truth、slide-em、teacher-presets、studio、studio-observation、ja、wording、em-exchanges、em-inquiry）；亂按過關 128 輪 5→0、1,024 輪 52→3 | 通過 | 完整 run-all 由 CI 負責；未做瀏覽器、3D 量測標記目視 |
| 2027-01-03 | #181 溫度與電阻（`20270103-0037`） | 相關 Node 測試 16 支（em-thermal-memory、em-decisions、em-observation、studio、studio-observation、ja、wording、em-/mech-/wave- 的 inquiry 與 exchanges、em-measure、em-projection、consequence-em、inquiry-em、teaching-notes）；亂按過關 128 輪 6→1、1,024 輪 45→11 | 通過 | 完整 run-all 由 CI 負責；未做瀏覽器檢查。剩下的通過路徑是有效解法（兩條路徑各記一次） |
| 2027-01-03 | #092 相變（`20270103-0048`） | 相關 Node 測試 20 支（wave-decisions、studio、studio-observation、ja、wording、wave-系列 inquiry／exchanges／measure／projection／art／geometry／evidence／edge／discovery、slide-wave、consequence-anchor-wave、inquiry-wave、spatial、focus-hardware、bench-inquiry）；亂按過關 4,096 輪 134→5（3.3%→0.12%） | 通過 | 完整 run-all 由 CI 負責；新滑桿 y=231 的位置與手機觸控未在瀏覽器檢查 |
| 2027-01-03 | #088 氣體定律（`20270103-0054`） | 相關 Node 測試 17 支（wave-decisions、-appearance、-projection、-measure、-inquiry、-exchanges、-art、-geometry、-edge、teacher-guide、workshop-exchanges、consequence-anchor-wave、explore、studio、studio-observation、ja、wording）；亂按過關 4,096 輪 133→4（3.2%→0.10%） | 通過 | 完整 run-all 由 CI 負責；溫度刻度 y=106 的手機觸控與 3D 未在瀏覽器檢查 |
| 2027-01-03 | #140 馬呂士定律（`20270103-0058`） | 相關 Node 測試 16 支（wave-exchanges、-decisions、-measure、-projection、-inquiry、-appearance、-art、-geometry、-edge、studio、studio-observation、ja、wording、slide-wave、spatial、focus-hardware）；亂按過關 4,096 輪 131→32（3.2%→0.78%） | 通過 | 完整 run-all 由 CI 負責；3D「確認配光」按鈕位置未在瀏覽器檢查 |
