# 同步 Threshold 與網頁版實驗

Xcode 專案位在 [Threshold](../Threshold/)。開啟 App 或建置時只使用專案內的資源。這裡的工具是維護用的，可以用 Node.js 22 直接執行。

在儲存庫根目錄執行 `node native/LibraryTools/build.cjs`，會核對 226 項實驗的順序、英文資料、跨題連結、預覽圖尺寸和完整讀數，並抽查不同設定下的幾何、作圖、操作與判定。預設只讀。GitHub 的 Node 測試也會執行這項比對。

## 更新課程

1. 在 `js/missions` 修改課程的公式、量具與圖解，執行網站的測試。若修改了學習引導，在此目錄相應的 `mech.json`、`wave.json` 或 `em.json` 更新中英對照。保留單位、變數和替換位置。
2. 執行 `node native/LibraryTools/build.cjs --write`，更新 `Threshold/Sources/Library` 的 `Inventory.json` 與 `Observatory.js`。前者包含儀器設定、操作標籤與說明，後者包含模型、量測結果、器材和圖解操作。工具會檢查網頁來源段落的界線和缺少的英文。新增題型時也要檢查橋接程式需要的資料。
3. 另行編輯 `Connections.json` 的預測與延伸問題。逐項確認問題提及的條件在對應儀器上可以選取，並且盲測不會提前揭露樣本。
4. 在 Mac 執行 `ThresholdTests`。器材幾何變動時，取 `RigTests` 的 `rig-001.png` 至 `rig-226.png` 附件，檢視後同步到 `Sources/Library/Previews`。印刷測試會保留每份課堂學習單的 PDF 附件。
5. 提交前再執行一次只讀比對。英文版 Xcode 專案的 ZIP 只需包含 `native/Threshold/`。

`kernel.js` 提供本機繪圖與數值函式，`bridge.js` 僅轉接離散設定、幾何與判定。學生自填文字存於 Swift 工作區。列印和分享由 App 處理。
