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
| 2027-01-03 | `b1d099786`（PR #17 `task/missions-default-light`） | #12 獨立覆核：Node 測試、建置與 Chromium 320/390 px、鍵盤 | `mission-access-test.js`、`contrast-test.js`、`build-consistency.js`、`a11y-test.js`、`layout-test.js`、建置四支；深色系統首開與 `pl-theme` 持久化、`#tone` Tab/Enter/Space | 功能與 320/390 px 無捲動、可見 focus 皆通過；`ja-test.js` 失敗（`ja/missions.html` 未重建），CI 53314912010 失敗 | 未跑完整 `run-all.js`、Xcode、App 套件、實機 WebKit |
| 2027-01-03 | `0810427b1`（PR #18 `task/cards-beige-bg`） | #12 獨立覆核：Node 測試、建置與 Chromium 320/390 px、對比、鍵盤 | 同上 Node 與建置；10 頁 320/390 px；米色底文字對比（最暗停點 `#d8cfbf`）與深色主題比對 main | 卡片底色、深色不回歸、無水平捲動、`contrast-test.js` 5/5 與鍵盤 focus 皆通過；`.meter-channels` 7.92:1、`.meter-channels strong` 5.60:1、`.catalog-art-link:after` 7.97:1；`ja-test.js` 失敗（三個 CSS 的 `ja/` 過期），CI 53315223290 失敗 | 未跑完整 `run-all.js`、Xcode、App 套件、實機 WebKit |
| 2027-01-03 | `5c023599f`（PR #21 `task/mobile-problem-collapse`） | #12 獨立覆核：Node 測試、建置與 Chromium 320/390 px、對比、鍵盤 | 同上 Node 與建置；10 頁 320/390 px 與 1280 px；三類題目頁「說明」按鈕 Tab/Enter/Space、`aria-*`、`lang="ja"` | 收合、無水平捲動、無 console 錯誤、可見 focus、對比 8.81–13.9:1 皆通過；`ja-test.js` 失敗（缺「説明」日文翻譯 1 種且四個檔案的 `ja/` 過期），CI 53315670644 失敗 | 未跑完整 `run-all.js`、Xcode、App 套件、實機 WebKit |
