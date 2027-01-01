# 物理實驗室

App 使用本機的網頁版物理實驗室，包含 226 個實驗、繁中與日文教材。網站和 App 共用同一份互動、圖像、判定和活動單。進入光電效應後可選 Threshold，也能直接操作原本的光電管。

## 在班上使用

- 右上選單可直達「讀數應用」，「教師演示」可選圖解、讀數應用或光電效應 Threshold。
- 「教師演示」的「雙光電管 · 課堂六問」可從任一問開始，或開啟「六問學習單」列印空白講義。全班畫的兩個位置只保留在這次活動，按上一頁或下一頁仍可核對。離開六問或重新載入就會清除。分享連結只帶題目條件。
- 要讓學生先猜再看，可在「教師演示」選「依實驗選節點」，找到題目後選「兩幕示範」。先停在第一張讀數，等大家預測，再按「看對照」。按任一張圖能放大，切換第一幕和第二幕會沿用相同的圖面位置。兩幕取自示範紀錄，不會改動學生的實作進度。
- 「動手挑戰」可直接從每張實驗卡選擇圖解或讀數應用。「教師演示」中的「依實驗選節點」會列出每次示範的器材設定、要解的圖和三個應用條件。可輸入實驗編號、名稱或設定值尋找。
- 在「量測任務」切到「讀數應用」，可以用自己的測量結果操作下一件器材。教師從「教師節點」選擇具名條件，能直接用示範資料開課。這些操作離線可用。
- 進入一題後，選「深度探究」，開啟自由量測、實作任務或圖解挑戰。圖解挑戰能把讀數保留下來，在記錄第一筆之前也可以寫下自己的預測。
- 教師選「探究節點」，可以直接從第一筆量測、對照或解圖開始。光電效應另有 11 個示範節點，適合投影時逐段講解。
- 從工具列的「⋯」選「開啟課堂連結」，貼上 `https://senior-science.vercel.app/` 的連結。Mac 可用 ⌘L。實驗、課堂節點與作業網址都會先找安裝時附上的教材，離線使用不必另下載。
- 分享鈕送出網站網址，收件者可以用瀏覽器開啟。網址不含本機安裝位置。向外分享自己產生的檔案前，請先檢查是否有姓名或筆記。
- 網站與 App 各自保留資料。在首頁「備份、還原進度」下載學習存檔，在另一台裝置或另一種語言的首頁選擇匯入。這份 JSON 可攜帶主站進度、網頁版 Threshold、實作、量測、圖解、情境任務及關卡紀錄。英文獨立版 Threshold 的資料另存於 Mac。
- 匯入時會先檢查內容，預設只新增本機缺少的紀錄。兩份內容不同時，可逐筆選擇。星星、錯題和關卡地圖一起保留。筆記可能含個人資訊，請將檔案存放在自己的資料夾。
- Mac 版支援列印、存成 PDF 與本機檔案選取。行動版使用系統的列印、分享和檔案面板。以 Mac 測試簽章製作的 App 沒有經 Apple 公證。

## 從原始碼執行

開啟 [PhysicsLab.xcodeproj](PhysicsLab.xcodeproj) 後選擇下列任一方案，按 ⌘R。

| 方案 | 目的裝置 |
| --- | --- |
| PhysicsLab | macOS 14 以上的 Mac |
| PhysicsLabMobile | iOS 17 以上的 iPhone、iPad 或其模擬器 |

iPhone、iPad 實體裝置上執行需要在 Xcode 的 Signing & Capabilities 選擇開發團隊和可用的 Bundle Identifier。模擬器不需要發行簽章。

從 GitHub 原始碼建置時，請使用 Node.js 22 以上。Xcode 會呼叫 `embed.sh` 和 `../PhysicsLabTools/prepare.cjs`，自動從網站產生 `Site/`。無需額外安裝 npm 套件。獨立 Xcode 原始碼壓縮檔已含同一份教材，沒有網站目錄也能建置。

若要改教材，請編輯網站的原始檔並從倉庫根目錄執行下列指令。保留已產生的 `Site/` 會加快下次建置。打包工具檢查雙語目錄、實驗對應、說明頁、學習單與離線資源，也會核對 SHA-256 清單。如果手動修改了 `Site/`，請先保留改動，移到原始檔再重新產生。

```sh
node tools/build-manifest.js
node tools/build-teacher-index.js
node tools/bump-version.js --build
node tools/verify-static.js
node tools/build-ja.js --check
node native/PhysicsLabTools/prepare.cjs
```

加入 Swift 檔案或改變目標設定時，可在本目錄執行 `xcodegen generate` 依 `project.yml` 更新專案。沒有這類改動時，直接使用已提交的 Xcode 專案。

## 驗證

在 Xcode 按 ⌘U。一般測試使用隔離的 WebKit 資料區，驗證雙語選單、圖像、分享連結、檔案下載、教師與學生分流、重開後的紀錄，以及六種模式的操作。測試不動使用者的實驗紀錄。

從本目錄執行完整的 226 題檢查，會逐題開啟教師演示、學生自學、立體器材、關卡挑戰、實作任務和圖解挑戰。完整測試需要較長時間，請讓 Mac 保持喚醒。

```sh
xcodebuild -project PhysicsLab.xcodeproj -scheme PhysicsLab \
  -destination 'platform=macOS' -parallel-testing-enabled NO \
  -default-test-execution-time-allowance 900 -maximum-test-execution-time-allowance 1500 \
  -test-timeouts-enabled YES \
  OTHER_SWIFT_FLAGS='$(inherited) -D PHYSICS_LAB_WHOLE_LIBRARY' test
```

## 教材與資料

- App 以 WKWebView 讀取隨附網頁。教材的網路資源請求會被攔下。使用者點選的外部 HTTPS 連結交給系統瀏覽器。
- 若課堂更新了實驗、頁面或網址格式，App 也需要更新才能取得新內容。
- App 內的實驗記錄在本機保存。移除 App 或清除資料前，請備份要保留的筆記。
- 教材授權見 [網站使用授權](https://senior-science.vercel.app/licensing.html) 和隨附的 LICENSE.md。
