# #12 檢查與技術：獨立覆核 #13 的六個 PR

覆核範圍：PR #19、#20、#27、#28、#30、#31（任務 #13 拆出的 PR）。
執行方式：在 `/tmp/wb2-b` 獨立 clone， 每個 PR 以 `git worktree add /tmp/wb2-b-prXX origin/<branch>` 取出 branch HEAD；所有 Node 測試與建置指令均在各自 worktree 根目錄執行，未改動任何 PR 原始碼，也未跑完整 `run-all.js`。
覆核時點：2027-01-03；PR #19、#20 已於 2027-01-02T16:03:28Z 合併入 main；#27、#28、#30、#31 仍為 OPEN。main 已有 `d454b0352` 讓 PR 的 CI 先跑 `node tools/build-ja.js` 再測，但各 branch HEAD 本身未更新 `ja/`。

## 共通測試指令（每個 PR 皆實際執行）

```
node tools/tests/scene3d-test.js
node tools/tests/lab3d-parts-test.js
node tools/tests/lab3d-scale-test.js
node tools/tests/contrast-test.js
node tools/tests/build-consistency.js
node tools/tests/a11y-test.js
node tools/tests/lesson-board-test.js
node tools/tests/ja-test.js
node tools/build-ja.js --check
node tools/build-manifest.js
node tools/build-teacher-index.js
node tools/build-static.js
node tools/verify-static.js
```

共通結果（六個 branch 一致）：`scene3d-test.js` 14/14、`contrast-test.js` 5/5、`build-consistency.js` 8/8、`a11y-test.js` 12/12、`ja-test.js` **11/12 失敗**、四支建置／驗證指令全部 rc=0 且工作樹除 `ja/`（見下）外無建置產物差異；`build-ja.js --check` 翻譯覆盖率全數 100%（0 缺翻譯）。

## 各 PR 覆核明細

### PR #19 — 統一立體專題館 3D 背景、引線與可拖曳標籤樣式

| 項目 | 內容 |
| --- | --- |
| 分支 | `task/volume-3d-backdrop`（`2e76fb40a`，已合併入 main） |
| 跑過的測試指令 | 共通全部；另跑 `node tools/tests/mission-test.js`、`node tools/tests/studio-test.js`、`node tools/tests/duo-lab-test.js`、`node tools/tests/theme-audit.js` |
| 結果 | **CI 等價失敗（僅 `ja-test.js`）**；其餘 12 支 Node 測試＋4 支建置＋`build-ja.js --check` 全過。GitHub CI [`53315458728`](https://github.com/Yu-0312/senior-science/actions/runs/53315458728) 亦為 `ja-test.js` 失敗，與本機一致 |
| 失敗詳情 | `✗ ja/ 的 730 個檔案都和重跑的結果相同；過期：css/volume.css（跑 node tools/build-ja.js）` |
| 320 px／console 抽檢 | Chromium 320×640、SwiftShader、`localStorage.pl-theme` 存 JSON 字串：`missions.html?view=3d#pendulum/studio` 淺／深色、`missions.html?view=3d#pendulum/challenge` 淺色共 3 組，0 console error／0 pageerror、`scrollWidth=320` 無水平捲動；3D studio 淺色 5 個標籤對比 7.97–14.60:1、深色 8.41–15.20:1（可拖曳標籤最低 7.97:1，≥ WCAG AA 4.5:1） |
| 未測條件 | 未跑完整 `run-all.js`；未測 WebKit／Firefox、實機觸控、日文頁渲染、所有 38 題 3D 場景 |

### PR #20 — 3D 場景預設不畫底部書本並調整接影地面高度

| 項目 | 內容 |
| --- | --- |
| 分支 | `task/stage-remove-sheet`（`4d922f881`，已合併入 main） |
| 跑過的測試指令 | 共通全部；另跑 `node tools/tests/studio-test.js`、`node tools/tests/exam-test.js`、`node tools/tests/studio-light-test.js`、`node tools/tests/theme-audit.js` |
| 結果 | **CI 等價失敗（僅 `ja-test.js`）**；其餘 12 支 Node 測試＋4 支建置＋`build-ja.js --check` 全過。GitHub CI [`53315460628`](https://github.com/Yu-0312/senior-science/actions/runs/53315460628) 亦為 `ja-test.js` 失敗 |
| 失敗詳情 | `✗ ja/ 的 730 個檔案都和重跑的結果相同；過期：js/lab3d/stage.js（跑 node tools/build-ja.js）` |
| 320 px／console 抽檢 | Chromium 320×640：`index.html#pendulum?step=try` 淺／深色、`index.html#ripple-tank?step=try` 淺色共 3 組，0 console error／0 pageerror、`scrollWidth=320`、`deck.children.length=1`（書本幾何未建立）；陰影貼合與 `floor.position.y` 數值僅依 PR 敘述與程式碼覆核，未以 WebGL 像素量測 |
| 未測條件 | 未跑完整 `run-all.js`；未測 WebKit／Firefox、實機、日文頁、其他 13 個場景的陰影縫隙目視 |

### PR #27 — 補齊力學、天體與氣體 3D 器材直接調參互動

| 項目 | 內容 |
| --- | --- |
| 分支 | `task/lab3d-params-mech`（`accf0c551`，OPEN） |
| 跑過的測試指令 | 共通全部；另跑 `node tools/tests/mission-test.js`、`node tools/tests/duo-lab-test.js`、`node tools/tests/studio-test.js`、`node tools/tests/theme-audit.js` |
| 結果 | **CI 等價失敗（僅 `ja-test.js`）**；其餘 12 支 Node 測試＋4 支建置＋`build-ja.js --check`（52266/52266）全過。GitHub CI [`53318962541`](https://github.com/Yu-0312/senior-science/actions/runs/53318962541) 亦為 `ja-test.js` 失敗 |
| 失敗詳情 | `✗ ja/ 的 730 個檔案都和重跑的結果相同；過期：js/lab3d/scenes-mech.js（跑 node tools/build-ja.js）` |
| 320 px／console 抽檢 | Chromium 320×640：`#pendulum`、`#conical-pendulum`、`#kepler-orbits`、`#gas` 的 `?step=try` 共 4 組，0 console error／0 pageerror、`scrollWidth=320`；新增標籤鍵盤 `ArrowRight` 實測 `#pendulum`「mg · g = 9.8→9.9 m/s²」與 `#gas`「N = 90→100」皆同步更新對應滑桿 |
| 未測條件 | 未跑完整 `run-all.js`；未逐一實測 `conical-pendulum`／`kepler-orbits` 新增標籤的拖曳與俯視鏡位、未測深色與日文頁、WebKit／Firefox、實機 |

### PR #28 — 補齊電磁學 5 個自學頁 3D 器材直接調參

| 項目 | 內容 |
| --- | --- |
| 分支 | `task/lab3d-params-em`（`6d490c3c3`，OPEN） |
| 跑過的測試指令 | 共通全部；另跑 `node tools/tests/mission-test.js`、`node tools/tests/duo-lab-test.js`、`node tools/tests/studio-test.js`、`node tools/tests/theme-audit.js` |
| 結果 | **CI 等價失敗（僅 `ja-test.js`）**；其餘 12 支 Node 測試＋4 支建置＋`build-ja.js --check`（52276/52276）全過。GitHub CI 執行中（`53320051169`），但本機已可確定 `ja-test.js` 會失敗 |
| 失敗詳情 | `✗ ja/ 的 730 個檔案都和重跑的結果相同；過期：js/lab3d/scenes-em.js（跑 node tools/build-ja.js）` |
| 320 px／console 抽檢 | Chromium 320×640：`#solenoid-field`、`#ac-generator`、`#dc-motor`、`#ampere-force`、`#electric-potential` 的 `?step=try` 共 5 組，0 console error／0 pageerror、`scrollWidth=320`；新增標籤鍵盤 `ArrowRight` 實測 `#ac-generator`「匝數 N 50→60」與 `#electric-potential`「兩球距離 d 50→51 cm」皆同步更新對應滑桿 |
| 未測條件 | 未跑完整 `run-all.js`；未逐一實測五個場景所有新增標籤的拖曳、深色與日文頁、WebKit／Firefox、實機 |

### PR #30 — 補齊水波槽、雙狹縫與馬呂士定律 3D 器材直接調參標籤

| 項目 | 內容 |
| --- | --- |
| 分支 | `task/lab3d-params-wave`（`49a090926`，OPEN） |
| 跑過的測試指令 | 共通全部；另跑 `node tools/tests/mission-test.js`、`node tools/tests/duo-lab-test.js`、`node tools/tests/studio-test.js`、`node tools/tests/theme-audit.js` |
| 結果 | **CI 等價失敗（僅 `ja-test.js`）**；其餘 12 支 Node 測試＋4 支建置＋`build-ja.js --check`（52268/52268）全過。GitHub CI [`53320493559`](https://github.com/Yu-0312/senior-science/actions/runs/53320493559) 亦為 `ja-test.js` 失敗 |
| 失敗詳情 | `✗ ja/ 的 730 個檔案都和重跑的結果相同；過期：js/lab3d/scenes-wave.js（跑 node tools/build-ja.js）` |
| 320 px／console 抽檢 | Chromium 320×640：`#ripple-tank`、`#double-slit`、`#malus-law` 的 `?step=try` 共 3 組，0 console error／0 pageerror、`scrollWidth=320`；新增標籤鍵盤 `ArrowRight` 實測 `#double-slit`「d = 0.24→0.26 mm」與 `#malus-law`「I₀ = 72→73」（SwiftShader 下 DOM 文字更新較慢，約 1 s 後同步，非缺陷）皆同步更新對應滑桿 |
| 未測條件 | 未跑完整 `run-all.js`；未逐一實測 `ripple-tank` 四種模式與 `double-slit` 單縫模式的標籤顯示切換與拖曳、深色與日文頁、WebKit／Firefox、實機 |

### PR #31 — 立體專題館自由探索支援於 3D 器材直接切換 38 題樣本變項

| 項目 | 內容 |
| --- | --- |
| 分支 | `task/missions-free-explore-v`（`62b3a0dcf`，OPEN） |
| 跑過的測試指令 | 共通全部；另跑 `node tools/tests/mission-test.js`、`node tools/tests/mission-access-test.js`、`node tools/tests/free-explore-v-test.js`、`node tools/tests/spatial-test.js`、`node tools/tests/studio-test.js`、`node tools/tests/duo-lab-test.js`、`node tools/tests/theme-audit.js` |
| 結果 | **CI 等價失敗（僅 `ja-test.js`）**；其餘 18 支 Node 測試＋4 支建置＋`build-ja.js --check`（52266/52266）全過。GitHub CI 執行中（`53320618690`），但本機已可確定 `ja-test.js` 會失敗 |
| 失敗詳情 | `✗ ja/ 的 730 個檔案都和重跑的結果相同；過期：css/measure.css、js/missions/measure-space.js、js/missions/measure.js、js/missions/spatial.js、js/missions/ui.js（跑 node tools/build-ja.js）` |
| 320 px／console 抽檢 | Chromium 320×640、`localStorage.pl-theme='"light"'`：`#freefall/try`、`#freefall/challenge`、`#incline-friction-coefficient/try`、`#malus-law/try`、`#photoelectric/try` 共 5 組，0 console error／0 pageerror、`scrollWidth=320`；4 個自由探索頁皆有 `[data-tool="variant"]`，鍵盤 `ArrowRight` 皆切換樣本並保留焦點（如 freefall 月球 1.62→火星 3.71、malus-law 15°→45°）；`#freefall/challenge` 無任何 `v` 控制項，挑戰模式零洩漏 |
| 未測條件 | 未跑完整 `run-all.js`；未以瀏覽器逐一實測 38 題、拖曳手勢、深色主題、日文頁、WebKit／Firefox、實機觸控 |

## 共有風險與結論

1. **六個 PR 全部命中同一個 CI 失敗點：`ja-test.js` 過期（與 PR #16 相同）**。`tools/build-ja.js` 會把 `css/`、`js/` 複製進 `ja/`，但只要 PR 改了原始 CSS/JS 而沒重跑 `node tools/build-ja.js`，`ja-test.js`（與 CI 的 `run-all.js`）就會紅燈。六個 branch 皆為此因；`build-ja.js --check` 翻譯覆蓋率本身皆為 0 缺漏，代表不是翻譯缺字而是產物未同步。已於各 PR 留言回報。main 的 `d454b0352` 已讓 PR 的 CI 先重建 `ja/` 再測，可緩解新 PR 的 CI，但 branch HEAD 本身與 `ja/` 仍不一致；若#13 要求跨分支合併前 `ja/` 乾淨，須由整合者統一重建。
2. **未執行完整 `run-all.js` 與兩支耗時稽核（`meaning-audit.js`、`theme-audit.js` 全量對 226 題）**，故不能宣稱 CI 全綠；本報告僅涵蓋上表列出的针对性 Node 測試、四支建置腳本與 320 px 瀏覽器抽檢。
3. **320 px／console／鍵盤抽檢全部通過**：共 23 組有效頁面載入（18 組初檢＋PR #31 以正確 mission hash 重跑 5 組）皆 0 console error／0 pageerror／無水平捲動；PR #19 標籤對比最低 7.97:1；PR #27/#28/#30/#31 新增調參或樣本切換的鍵盤操作皆實測生效；未涵蓋 WebKit、Firefox、實機觸控與日文介面視覺。
4. **PR 的原始碼本身沒有在本輪抽檢中發現功能缺陷**；唯一實際阻塞是上述 `ja/` 同步問題。
