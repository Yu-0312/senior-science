# 測試紀錄（手動與瀏覽器檢查）

`run-all.js` 內的測試由 [test-ledger.json](test-ledger.json) 自動記錄。這裡只記**不在 run-all 內**的檢查：瀏覽器操作、Xcode、正式站。規則見 [AGENTS.md](../AGENTS.md)：相同提交與條件已通過就引用，不重跑；改過相關檔案才重測。

| 日期 | 提交／版本 | 檢查 | 範圍 | 結果 | 未測條件 |
|---|---|---|---|---|---|
| 2027-01-02 | `879eea672`（`20270101-2004`） | GitHub Threshold on Xcode 27 | 人工觸發工作流程 [53294661596](https://github.com/Yu-0312/senior-science/actions/runs/53294661596) | 通過 | 只代表該提交；後續提交未重跑 |
| 2027-01-02 | `879eea672` | GitHub Build and test | [失敗](https://github.com/Yu-0312/senior-science/actions/runs/53294429526)：產物檢查。`p/*.html` 等生成檔過期，且 CI 改寫了測試紀錄簿 | 已於 `3a1fd48b5` 修正 | — |
| 2027-01-02 | `3a1fd48b5`（`20270102-2017`） | GitHub Build and test | [53297588739](https://github.com/Yu-0312/senior-science/actions/runs/53297588739) 全測、不寫紀錄簿 | 通過 | — |
| 2027-01-02 | `3a1fd48b5` | 正式站版本 | `site-config.js` 讀到 `20270102-2017` | 已上線 | 未做瀏覽器操作、手機、離線重開、日文版實機檢查 |
| 2027-01-02 | 本機工作樹 = `3a1fd48b5` | `run-all.js` | 209 支 Node 單元測試 | 通過 | 不含 Playwright 瀏覽器套件、Xcode、App 套件 |
