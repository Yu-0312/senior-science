<div align="center">

<img src="icons/icon-192.png" width="88" alt="物理實驗室圖示">

# 物理實驗室 · 台灣中學互動物理

**課本上的物理，自己動手做一次**

國中自然到 108 課綱高中物理的互動模擬網站，有些實驗延伸到大學入門

[![線上網站](https://img.shields.io/badge/%E7%B7%9A%E4%B8%8A%E7%B6%B2%E7%AB%99-senior--science.vercel.app-0f766e?style=flat-square&logo=vercel&logoColor=white)](https://senior-science.vercel.app/)
[![實驗](https://img.shields.io/badge/%E4%BA%92%E5%8B%95%E5%AF%A6%E9%A9%97-226%20%E5%80%8B-2563eb?style=flat-square)](https://senior-science.vercel.app/experiments.html)
[![模組](https://img.shields.io/badge/%E5%AD%B8%E7%BF%92%E6%A8%A1%E7%B5%84-12%20%E5%80%8B-7c3aed?style=flat-square)](#curriculum)
[![課綱](https://img.shields.io/badge/108%20%E8%AA%B2%E7%B6%B1-%E5%9C%8B%E4%B8%AD%20%E2%86%92%20%E9%AB%98%E4%B8%AD%20%E2%86%92%20%E5%A4%A7%E5%AD%B8-db2777?style=flat-square)](#curriculum)
<br>
[![Build and test](https://github.com/Yu-0312/senior-science/actions/workflows/deploy.yml/badge.svg)](https://github.com/Yu-0312/senior-science/actions/workflows/deploy.yml)
[![Vanilla JS](https://img.shields.io/badge/Vanilla%20JS-%E7%84%A1%E6%A1%86%E6%9E%B6%E3%80%81%E5%85%8D%E5%BB%BA%E7%BD%AE-f7df1e?style=flat-square&logo=javascript&logoColor=black)](#architecture)
[![PWA](https://img.shields.io/badge/PWA-%E5%8F%AF%E9%9B%A2%E7%B7%9A-5a0fc8?style=flat-square&logo=pwa&logoColor=white)](#features)
[![授權](https://img.shields.io/badge/%E6%8E%88%E6%AC%8A-CC%20BY--NC--SA%204.0-ef9421?style=flat-square&logo=creativecommons&logoColor=white)](#license)

[**線上使用**](https://senior-science.vercel.app/) ·
[教師演示版](#teacher) ·
[自學完整版](#student) ·
[關卡挑戰版](#duo) ·
[自訂實驗室](#lab) ·
[立體器材](#lab3d) ·
[考題站起來](#exam) ·
[實驗一覽](#gallery) ·
[開發者](#architecture)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/hero-dark.webp">
  <img src="docs/images/hero-light.webp" alt="物理實驗室首頁展示可調擺長的單擺與教師、自學、闖關、自訂實驗室入口" width="100%">
</picture>

</div>

繁中與日文兩版涵蓋國中基礎、必修物理和選修物理，共有 **12 個模組、226 個實驗**。每個實驗都有互動模擬、[可轉動的立體器材](#lab3d)、分步探索和獨立的實作題，其中 16 個另有[考題講解](#exam)。網站是純靜態的，免帳號即可使用。

| | |
| --- | --- |
| **線上網站** | [https://senior-science.vercel.app/](https://senior-science.vercel.app/) |
| **動手挑戰** | [選一個實驗，看兩種題目](https://senior-science.vercel.app/experiments.html#challenge) |
| **教師示範** | [先看器材設定，直接跳到對應的量測、解圖與應用情境](https://senior-science.vercel.app/experiments.html#teach) |
| **全部實驗索引** | [experiments.html](https://senior-science.vercel.app/experiments.html)（每個實驗都有說明頁與可列印學習單） |
| **使用授權** | [免費教育使用與推廣授權](https://senior-science.vercel.app/licensing.html) |

---

<a id="missions"></a>

## 專題任務與 Threshold

### 從原本的物理實驗室進入

打開任一實驗，從「深度探究」選自由量測、實作任務或圖解挑戰。想先試心裡的猜想，可以在第一筆量測前寫下預測。看見數據後，對照原本的想法，還能帶著新問題去另一題實驗。226 題都有自己的提問與延伸路線。[看教師與學生的操作說明](docs/inquiry.md)

[讀數應用](https://senior-science.vercel.app/missions.html#measurements/apply)涵蓋全館 226 個實驗。學生先辨認樣本、找出極值、夾出臨界區間、選擇一對觀測，或調整儀器取得合格讀數，再把量測結果用在另一件器材上。例如從自由落體反推重力加速度，再讓接樣車按時接到球，還要控制撞擊速率。老師可以從[示範索引](https://senior-science.vercel.app/missions.html#measurements/teach/apply)或[逐題講解表](docs/reading-applications.md)直接選 678 個示範條件。原有 30 題的數值預測仍可選做，能比較上次預測，學生也能直接用自己的讀數開始操作。

解圖或操作第二台器材時，按一次「驗證我的方法」，再修改設定，就能用「疊圖比較」拖動分隔線，對照前後兩次的圖面與讀數。動態示意可暫停、逐格前後移動或拖到指定進度。兩邊會停在相同的示意進度，實際時間仍以器材讀數為準。通關後也能回看上一次嘗試，不會改動答案。

換裝置時可在首頁選「備份、還原進度」。網頁和物理實驗室 App 可互相搬移學習進度、網頁版 Threshold、量測、圖解、實作、情境任務和關卡紀錄。匯入前可先看分類和數量，選擇保留本機或逐筆取代。預設保留同一筆的本機版本。

| 起點 | 學生可以做什麼 |
| --- | --- |
| [原本的光電效應](https://senior-science.vercel.app/#photoelectric) | 調入射光的頻率和金屬的功函數，再打開 Threshold，找出電表指零的兩種原因 |
| [雙光電管](https://senior-science.vercel.app/#photoelectric?threshold=dark) | 只看得到電表時，先改一個條件。打開管子後，找出電子通過同一位置的兩個時刻 |
| [八個脈衝](https://senior-science.vercel.app/#photoelectric?threshold=receiver) | 用電壓篩選訊號，測試電源波動，再把剛才的讀數用在光畫和第三種顏色上 |
| [未知金屬](https://senior-science.vercel.app/#photoelectric?threshold=mystery) | 用波長縮小逸出功的範圍，再到雙板鑑定，試著刪掉不必要的量測 |
| [從渦電流到彈道擺](https://senior-science.vercel.app/missions.html?view=3d#ballistic-pendulum/challenge/board/from-eddy-current) | 先推測換重一點的黏土會不會改變擺升高的高度，再取兩筆讀數比對 |

教師演示版點「探究節點」即可選擇第一筆、對照或解圖。光電效應還有 11 個可直接進入的講解節點，例如[雙向飛行](https://senior-science.vercel.app/#photoelectric?threshold=trace&teach=1)、[移動感測器](https://senior-science.vercel.app/#photoelectric?threshold=sensor&teach=1)和[用光傳畫](https://senior-science.vercel.app/#photoelectric?threshold=message&teach=1)。教師節點帶入事先量過的示範資料，學生的想法和筆記留在原裝置上。[三分鐘引起動機與 11 個教師節點](docs/threshold.md)

在[感測器示範](https://senior-science.vercel.app/#photoelectric?threshold=sensor&teach=1)中，先請學生預測同一個探頭能記到幾個時刻。A 與 B 共用一把時間尺，空心標記會在讀頭經過後變實心。把探頭對準 B 的折返點，再往兩側各挪一格，觀察兩次通過、恰好接觸和未抵達的差別。下方「電子位置」的百分比是極板間的距離比例。

[物理實驗室 App](native/PhysicsLab/) 將同一套繁中與日文教材打包，支援 Mac、iPhone 和 iPad。教室沒有網路時，也能在 App 選「開啟課堂連結」進入已收錄的課堂。網站原始碼更新後，重新建置即可同步 App 內的教材。

### 同一個概念，換個現場還能用嗎？

[情境應用](https://senior-science.vercel.app/missions.html#field)有 226 個實驗，每個實驗有三種情境。可以直接進入其中一題，也能從自學、關卡、實作及演示接過來。先依據圖和條件預測，再動手測一次。按「保留對照」後改動條件，就能將兩次結果放在同一條時間軸上比較。教室示範和學生筆記分開，分享學生連結時只帶題號和情境。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/field-dark.webp">
  <img src="docs/images/field-light.webp" alt="自由落體的第三個情境，老師選到只改一項，讓學生判斷兩次等時曝光之間的落差" width="100%">
</picture>

| 進入教室 | 可以讓學生先想的問題 |
| --- | --- |
| [修復落球底片](https://senior-science.vercel.app/missions.html?view=3d#freefall/teach-field/3/change) | 兩次曝光的間隔相同，球走過的距離也相同嗎？ |
| [逆流裡停住的球](https://senior-science.vercel.app/missions.html?view=3d#terminal-velocity/teach-field/1/start) | 中間的球停在原處，液體還會對它施加阻力嗎？ |
| [依秤重紀錄彎出滑車軌道](https://senior-science.vercel.app/missions.html?view=3d#apparent-weight/teach-field/2/change) | 坡頂和谷底一樣彎，減重和增重的量會一樣嗎？ |
| [畫一列能抹去回波的脈衝](https://senior-science.vercel.app/missions.html#reflection-boundary/teach-field/3/near) | 回波的大小剛好相等，接收器就會安靜嗎？ |
| [剪一段推力紀錄](https://senior-science.vercel.app/missions.html?view=3d#force-time-profile/teach-field/2/near) | 倒著播放同一段施力紀錄，哪一個讀數會變？ |
| [讓電橋分清彎曲和溫升](https://senior-science.vercel.app/missions.html?view=3d#wheatstone/teach-field/1/start) | 怎麼配線，才會看出材料彎曲、又不受均勻升溫影響？ |
| [分派四束光子脈衝](https://senior-science.vercel.app/missions.html?view=3d#photoelectric/teach-field/1/pass) | 每束光的光子數加倍，電子的最大動能也加倍嗎？ |

每個情境都有「先預測、初測、只改一項、再驗證」四個可跳選的節點。初測和再驗證只差一個刻度。老師可在任一步接手操作，或用學生碼讓全班從原始條件動手。226 題、678 個情境都可以操作立體器材。拖動標示時，箭頭會跟著滑軌與視角轉向。選「雙圖」就能一邊動手、一邊對照平面上的刻度和推理。

可以先到[立體專題館](https://senior-science.vercel.app/missions.html)看三支光電管。沒有進行中的實作時，封面讓學生預測哪個改變會讓指針動。光量乘五或反向電壓減半，兩個選項都是從同一個初始狀態出發。再按一次還原。封面的讀數不會帶入實作，回訪時會優先顯示「接著做」。

想把抽象關係帶回器材，可以用[定功率負載框](https://senior-science.vercel.app/missions.html?view=3d#ohms/transfer/1)觀察面積，用[電壓向量](https://senior-science.vercel.app/missions.html?view=3d#rlc-resonance/transfer/1)比較相位，也可以比較[兩道示波器訊號](https://senior-science.vercel.app/missions.html?view=3d#bode-low-pass/transfer/1)、[脈衝符合窗](https://senior-science.vercel.app/missions.html?view=3d#geiger-statistics/transfer/2)或[釘盤上的分支機率](https://senior-science.vercel.app/missions.html?view=3d#nuclear-chain-reaction/transfer/3)。

另一種教法是讓同學先遮住讀數預測。[扭擺](https://senior-science.vercel.app/missions.html#torsion-pendulum/transfer/1)的兩個指針指向同一位置，轉向一定相同嗎？在[真空艙的艙板](https://senior-science.vercel.app/missions.html#sound-vacuum/transfer/1)上，能用兩條觀測弧找到撞點嗎？再把一部分線圈匝數移到另一側，看看[互感線圈](https://senior-science.vercel.app/missions.html#mutual-induction/transfer/1)怎麼區分兩種訊號。

#### 離線備課與學生題卡

學生的實測存放在本機瀏覽器。題目換用不同的物理量時，舊紀錄會留在該情境的「舊版實測條件」。展開後可以看原本的題目名稱、設定值、單位、保留對照與達標標記，新題另計進度。老師跳到示範節點時不會讀寫這些記錄。

用 `node tools/build-fieldbook.js 備課簿.html` 產生繁體中文單檔備課簿。搜尋題名、單元或題號，選好情境後加入清單。可移動順序、另存整堂課，或將題卡印成一張 A4 兩題。學生題卡只印出起始條件、讀圖方法、問題和作答區。QR 碼與連結需連網才能開啟網站。

投影時按 `1` 到 `4` 切換節點、`V` 切換器材、`F` 進出投影。備課頁下方可比較兩題的操作差異和判斷依據，並查看隨機操作誤觸達標的抽樣。這些數字無法推估學生答對率。

- `node tools/tests/field-test.js` 驗證兩種語言的物理條件、圖、講解對照和操作紀錄。
- 加上 `--rounding` 可用 15 種圖寬與 36 組起點偏移，重現拖曳座標取整後的手勢。
- `node tools/replay-check.js https://senior-science.vercel.app/ chromium --all --width=360` 檢查每一道圖解挑戰與讀數應用的疊圖、縮放和動態播放，確認示範沒有更改學生存檔。
- `node tools/explore-pair-check.js https://senior-science.vercel.app/ chromium --all --tiny` 檢查 226 份自學對照圖、分界與疊圖，核對回看前後的儀表與筆記。
- `node tools/field-diagram-check.js --sweep` 用瀏覽器量測兩種語言的圖面文字與線條。可加 `--webkit`、`--out=檢查資料夾` 或指定實驗 ID 來檢視特定畫面。
- `node tools/field-archive-check.js https://senior-science.vercel.app/ chromium --all` 用獨立的測試環境重開改版前的學生筆記，核對實測和示範互不干擾。
- `node tools/fieldbook-check.js 備課簿.html chromium` 使用 Playwright 斷網重開另存的課程，檢查清單、學生題卡和 320 像素版面。
- `node tools/field-input-check.js https://senior-science.vercel.app/ chromium --all --tiny --touch` 逐一重現 678 個情境的手勢。
- `node tools/field-space-check.js https://senior-science.vercel.app/ chromium --grips --tiny --touch --teacher --all --variants` 檢查 678 個立體情境的控制位置與教師講解。

### 分段探究與立體實作

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/studio-dark.webp">
  <img src="docs/images/studio-light.webp" alt="三束光的雙重截止，同步調整三支光電管的反向電壓，找出零讀數背後的原因" width="100%">
</picture>

[動手實作](https://senior-science.vercel.app/missions.html) 涵蓋 12 單元的 226 個實驗。拖動圖上的圓點、點方點，或先選工具再點圖。也可在立體器材上直接操作有標記的部件。鍵盤可用方向鍵微調，按住 Shift 移動十格，按 Enter 放下。操作時會即時預覽，放手才算一步。窄螢幕上拖動平面圖的細刻度可看放大鏡。若兩件器材重疊，可以先點工具，再點圖面放置。過關之後可繼續嘗試並回放先前的成功紀錄。

想先問再量，可以從[教師示範](https://senior-science.vercel.app/experiments.html#teach)找一題，按「兩幕示範」。226 題各有一個預測問題和兩個指定的實驗時刻。

以[雙塔自由落體](https://senior-science.vercel.app/missions.html?view=2d#freefall/demo/chapter-1-step-3)為例，第一幕只給頭半秒的落距。請大家估算接下來半秒會落多遠，說說看是怎麼想的。等學生提出理由，再按「看對照」。點任一張圖放大，可以在同一位置切換第一幕、第二幕，或用大螢幕並排核對。關閉放大圖，仍可回到第一幕、選其他節點或轉動立體器材。示範不會改寫學生進度。

上課前可在[立體器材備課表](docs/apparatus.md)用編號或單元找實驗。每題有實作台、情境應用、量測器材三個入口，附觀察問題。老師按「示範」選節點，學生按「自己試」操作同一台器材。

在清單搜尋器材名或觀察重點，按「看任務」可先看這題怎麼動手。找到特定部位時，按「看部位」可直接辨認它在立體器材上的位置。

每題先探究，再完成實作挑戰。例如「穿窗進籃」先找一條射程夠遠卻撞牆的軌跡，再沿原方向改變初速，或保持射程調整頂點。取得證據後按「保留讀數」，畫面會提示哪些設定將沿用，哪些會回到起點。「並排比較」可檢查前一階段或指定紀錄的圖和讀數。「重試本階段」保留前段證據。舊版實作紀錄可在該題下載，分段探究會另外儲存。

[逐題複核](docs/inquiry-review.md) 列出各題的操作、判斷依據、階段連結與抽樣結果。`node tools/audit-inquiry.js js/missions 24 --aimed` 可在各器材的軌道上抽樣，`node tools/audit-motion.js js/missions` 可檢查每段的移動方向和手勢落點敏感度。傳入舊版的 `js/missions` 資料夾即可比對。

要從一段任務起點開始，直接分享階段連結，例如[繩波的半格取樣](https://senior-science.vercel.app/missions.html?view=3d#wave-types/demo/chapter-2)。即使前一段的操作數改變，連結仍會對準第二段。點擊示範工具列的節點編號，可看各段的起始畫面、每一步的動作，或直接選一段的結果。分享時會記住平面或立體顯示。舊數字若仍在範圍內，會對應目前的步數。已調整過的舊示範若較長，超出範圍的已知編號會改至對應的章節節點。

以屋頂振動為例，先投影[滑塊還沒調諧的初始狀態](https://senior-science.vercel.app/missions.html?view=3d#seismic-waves/demo/chapter-3)，請全班預測樓板位移變小時，屋頂滑塊的行程會怎樣。再開啟[試驗結果](https://senior-science.vercel.app/missions.html?view=3d#seismic-waves/demo/chapter-3-end)，比對振幅最高處的位置。分享連結只包含示範狀態。

| 實作 | 可以怎麼做 |
| --- | --- |
| [擺鐘的兩張門票](https://senior-science.vercel.app/missions.html?view=3d#pendulum/studio) | 轉動節拍輪，在光電閘記下兩次穿越。再移動底片讀頭，轉動雙曝光輪，分辨同一位置的兩種方向 |
| [雙塔合奏](https://senior-science.vercel.app/missions.html#freefall/studio) | 分別決定兩球的放手時機，讓不同高度的球同拍觸地 |
| [穿窗進籃](https://senior-science.vercel.app/missions.html#projectile/studio) | 拖出初速向量並試投，讓球穿過窗口落在靶心 |
| [繞過沙洲](https://senior-science.vercel.app/missions.html#relative-motion/studio) | 分兩段決定船的航向，同時避障和抵銷水流 |
| [磁扣釋放器](https://senior-science.vercel.app/missions.html#spring/studio) | 裝配台車、拉伸彈簧再解鎖，兼顧速度與儲能 |
| [只洗出一條亮帶](https://senior-science.vercel.app/missions.html?view=3d#double-slit/studio) | 比較底片，沿毫米尺滾動遮光輪，讓兩邊的暗紋框住一道亮紋 |
| [溢出的水去哪了？](https://senior-science.vercel.app/missions.html?view=3d#spring-scale-buoyancy/studio) | 比對提起前後的秤重和溢水量。將量杯傾斜，讓留下的水重恰好代表此刻浮力 |
| [用兩塊面積倒轉熱機](https://senior-science.vercel.app/missions.html?view=3d#heat-engine-principle/studio) | 在溫度與熵的圖上找出吸放熱的面積，讓配重反過來帶動熱泵 |
| [遮住半片鏡，還看得到整個字嗎？](https://senior-science.vercel.app/missions.html?view=3d#lens/studio) | 交換光源和屏幕的位置後對焦。再移動遮片，辨別影像變暗和影像缺角 |
| [分一半熱流給導熱帶](https://senior-science.vercel.app/missions.html?view=3d#heat-conduction/studio) | 移動螺旋導熱帶的兩個接點，壓下開關，比較兩條支路分流時的溫度與總功率 |
| [只在回程踩煞車](https://senior-science.vercel.app/missions.html?view=3d#lenz/studio) | 在去程和回程改變開關狀態，對照感應電壓與電流，讓磁鐵只有退開時才受阻 |
| [從三束光預測第四束](https://senior-science.vercel.app/missions.html#photoelectric/studio) | 分辨三個零讀數的兩種成因。用 B、C 兩管夾住截止電壓，預測 D 管第一格零電流的位置 |
| [兩小時的海風](https://senior-science.vercel.app/missions.html?view=3d#wind-turbine/studio) | 固定一個機鼻方向實測兩股風，讓每個時段都能供應基本負載，再分配淡化用電 |
| [重建火箭的分離紀錄](https://senior-science.vercel.app/missions.html?view=3d#multistage-rocket/demo/chapter-2) | 沿圖移動兩支記錄筆，找出分離時質量下降、增速不變的一段 |
| [在兩個喇叭之間掃描](https://senior-science.vercel.app/missions.html?view=3d#sound-interference/studio) | 掃到下一個波節，再回到波腹。調整對稱座位與 U 管，讓兩座一強一弱 |
| [隔天的讀數](https://senior-science.vercel.app/missions.html#halflife/demo/chapter-2) | 比較兩組都能說明前四筆資料的半衰期模型。先預測，再揭開第 24 小時的讀數 |

老師可從[示範節點](https://senior-science.vercel.app/missions.html#projectile/demo/chapter-1-step-1)選擇任一步，接著自由操作。網址會跟著所選節點更新，學生 QR 一律指向自己的實作。執行 `node tools/build-studio-guide.js guide.html` 產生單檔離線備課索引，內含 501 個階段、1,787 個講解節點和每一步的模擬讀數。按 `F` 投影顯示，`V` 切換平面和立體，`Page Up`、`Page Down` 逐步翻頁。在「兩幕示範」按 `1`、`2` 可用同一鏡位對照實驗，按「所有節點」會回到先前的步驟。將目前的本機檔案網址加入書籤可記下這一幕。「在這一步接手」會在線上教室開啟相同節點與視圖。

可使用 `node tools/tests/studio-test.js` 驗證所有操作紀錄，以及 `node tools/studio-check.js https://senior-science.vercel.app/ chromium` 在有 Playwright 的環境測試實際控制項。`tools/demo-map-check.js` 檢查節點、連結與師生紀錄隔離。`tools/recorded-workshop-check.js` 檢查舊紀錄接續和重播。執行 `node tools/placement-check.js http://localhost:8000/ chromium --width=320 --drag` 可在本機網站以觸控拖曳重做逐題示範。

可先從[器材圖鑑](https://senior-science.vercel.app/missions.html#parts)選一個部位，用「找位置」在立體器材上辨認。226 組器材共 820 個標示。以[單擺](https://senior-science.vercel.app/missions.html#pendulum/parts/3)為例，調整視角、近看部件後，能直接進入實作。切換平面和立體會保留同一份操作紀錄。手機上用「視角」選擇斜視、正視、側視或俯視，切換視角不會計入操作。部件網址沿用圖鑑編號，例如 [單擺的光電閘](https://senior-science.vercel.app/missions.html#pendulum/parts/3) 和 [節拍輪](https://senior-science.vercel.app/missions.html#pendulum/parts/5) 有各自的連結。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/parts-dark.webp">
  <img src="docs/images/parts-light.webp" alt="單擺的立體器材、部位標示與觀察提示" width="100%">
</picture>

### 用實測讀數解圖

[十四個課堂例子，直接開啟原題與教師解圖節點](docs/inquiry-classroom.md)。試試切料分給兩座橋、反向接上一顆電池、或從聲音的兩條路徑推斷取樣比例。舊題已記下的作答能用原題檢視，重新開始可換成新題。

[從 226 題中挑一題](https://senior-science.vercel.app/missions.html#measurements) · [教師備課](https://senior-science.vercel.app/missions.html#measurements/teach) · [日本語](https://senior-science.vercel.app/ja/missions.html#measurements)

先操控儀器，留下兩筆以上符合題意的讀數。圖上的光閘、砝碼、夾具或探頭會依照剛才量到的值改變。你可以先試一個做法，再對照上一次的圖和讀數，決定下一個要調整的地方。每題也有可用鍵盤精調的控制項。

| 想試什麼 | 學生解圖 | 教師切入點 |
| --- | --- | --- |
| 一輛車在兩次曝光之間是否折返 | [補回遺失的車影](https://senior-science.vercel.app/missions.html?view=3d#uniform-accel/challenge/board) | [先看第一筆位置](https://senior-science.vercel.app/missions.html#uniform-accel/teach/board/1) |
| 改變氣路如何平衡壓床 | [分配膜片](https://senior-science.vercel.app/missions.html?view=3d#gas/challenge/board) | [對照兩筆讀數](https://senior-science.vercel.app/missions.html#gas/teach/board/2) |
| 不同曝光時間如何改變色彩 | [調整兩色快門](https://senior-science.vercel.app/missions.html?view=3d#rgb-color-mixing/challenge/board) | [直接進入配色](https://senior-science.vercel.app/missions.html#rgb-color-mixing/teach/board/3) |
| 粒子如何決定原子和離子的性質 | [移動粒子](https://senior-science.vercel.app/missions.html?view=3d#atom-structure/challenge/board) | [操作原子模型](https://senior-science.vercel.app/missions.html#atom-structure/teach/board/3) |

* **學生**　解圖後開啟「我的圖解紀錄」，可以補上理由，列印或下載為單獨的 HTML。檔案保留你選用的讀數、上次嘗試和通過驗證的圖，不會執行程式。自己的文字只寫入這台裝置，下載時也會一併收進檔案。
* **老師**　從「第一筆」「對照」「解圖」任選切入點，隨時切換。點「圖解活動單」會得到空白作答區和起始圖。學生 QR 一律開啟學生關卡，不會帶出教師的答題狀態。投影操作不寫入學生進度，切換節點會重建示範。
* **繼續舊進度**　原有的量測挑戰和作答紀錄仍可回看。解圖有獨立的進度，符合條件時可以引用已有的量測。未知樣本使用同一次實驗的讀數，避免把兩種材料當成同一種。

詳見 [教材、路由與圖解回歸測試](docs/inquiry.md)。

### 用器材取得證據

[量測任務](https://senior-science.vercel.app/missions.html#measurements)的 226 題都能在立體器材、平面示意和數據比較之間切換。三個畫面共用目前的設定與量測紀錄。圖中運動速度、比例與顏色為教學示意，計算時請用讀數欄的數值。

| [自由落體 · 自由探索](https://senior-science.vercel.app/missions.html?view=3d#freefall/try) | [兩支音叉 · 課堂演示](https://senior-science.vercel.app/missions.html?view=3d#beats/teach) |
| --- | --- |
| [![在真空管調整落距、放球和讀秒](docs/images/meter-freefall.webp)](docs/images/meter-freefall.webp) | [![調整音叉、量拍頻與回看波形](docs/images/meter-beats.webp)](docs/images/meter-beats.webp) |

* **自由探索**　拖動菱形標示，觀察讀數如何變化。按金色標示記錄這次測量，設為基準後，換一個條件觀察差值。也可以用下方的按鈕逐格調整。
* **任務挑戰**　先決定要量哪一筆，操作器材後才能看到讀數。同一設定可以重播、倒帶或停在中間觀察，不會多算一筆。探索與挑戰的進度各自保存。
* **課堂演示**　量到可比較的證據時，老師會看到這題專屬的追問。演示不寫入學生紀錄。若要直接跳到某個實作步驟，請切換到「示範節點」。

拖背景轉動器材，雙指可以縮放。從「視角」可切換正視、側視、俯視，或按「斜視」回到原位。標示太密時可以暫時隱藏。遇到側看重疊的刻度，拖動時會暫時展開刻度。

| 玩法 | 例子 | 過關依據 |
| --- | --- | --- |
| 未知量鑑定 | [反向電壓下的光電效應](https://senior-science.vercel.app/missions.html#photoelectric/challenge) | 至少兩筆量測，排除其餘所有候選 |
| 證據配對 | [兩條送球路線](https://senior-science.vercel.app/missions.html#projectile/challenge) | 選出同時滿足射程及仰角差要求的兩次試射 |
| 雙條件設計 | [渡輪靠岸窗](https://senior-science.vercel.app/missions.html#relative-motion/challenge) | 比較至少兩組配置，再選擇同時符合時限與靠岸範圍的一組 |
| 尋找極值 | [倒帶的滑車](https://senior-science.vercel.app/missions.html#uniform-accel/challenge) | 提交極值及兩側相鄰的讀數 |
| 讀數復原 | [紙帶缺一格](https://senior-science.vercel.app/missions.html#ticker-tape/challenge) | 改變雙控制項，重現每輪指定的讀數 |
| 臨界點 | [紅燈前的白線](https://senior-science.vercel.app/missions.html#reaction-time/challenge) | 找到結果相反且相鄰的兩個刻度 |
| 換條件預測 | [洛倫茲力](https://senior-science.vercel.app/missions.html#lorentz/challenge) | 用半圓直徑和飛行時間反推離子質量、電荷與速率，兩項誤差各在 1% 內 |

專題可從實驗的分步探索、課堂歸納、關卡操作直接開啟。教師可用 [投影演示](https://senior-science.vercel.app/missions.html#spring/teach) 操作，離開就清除當次紀錄。學生的設定與證據存在目前瀏覽器，切換語言會共用進度。可下載文字紀錄。完成專題不會自動改變原有關卡的分數。

### Threshold 18

在「哪顆先到」選「不換光源，試著交換訊號線」。先看 0.80 V，再把電壓降到 0 V。藍光和光子率維持不變，只將右側插頭拖到另一支電表，觀察原本不亮的電表能否接到另一管的訊號。交換前後的紀錄分開保留。Mac 版在 **Faulty meter?** 裡按 **Test with leads**，也能按 Command-K 切換。這是可選的追問，不影響原有的六個教師節點。

在 Mac 上點已量過的讀頭就能重播。可以邊看邊旋轉器材。視窗完全被蓋住時，雙管揭板、電子飛行和實驗回播會停在原處，重新顯示後繼續。

#### 教師投影的六個節點

把下列連結放進投影片，可以從任一題直接開始。老師也能在課堂六問中切換題目、畫下全班預測、重播兩次讀數和列印學習單。這一輪的畫記只留在教師示範中，學生的探究進度會保留。繁中與日文版都可以操作。

| 直接投影 | 先問學生 | 請學生用什麼作證 |
| --- | --- | --- |
| [01　兩個零](https://senior-science.vercel.app/#photoelectric?threshold=dark&teach=1&ask=meters) | 兩支表都讀零，兩管裡發生的事一定一樣嗎？ | 先說出兩種可能的原因 |
| [02　畫位置](https://senior-science.vercel.app/#photoelectric?threshold=dark&teach=1&ask=draw) | 電子可能走多遠？ | 分別標記兩管最遠的位置 |
| [03　關電壓](https://senior-science.vercel.app/#photoelectric?threshold=dark&teach=1&ask=zero) | 只撤去電壓，哪一種解釋還成立？ | 比較 0.80 V 與 0 V 的讀數 |
| [04　找回程](https://senior-science.vercel.app/#photoelectric?threshold=trace&teach=1&ask=passes) | 同一位置，兩次的速度相同嗎？ | 比對速度方向、動能與時間 |
| [05　加亮](https://senior-science.vercel.app/#photoelectric?threshold=arrival&teach=1&ask=rate) | 藍光亮五倍，電表會怎麼變？ | 固定波長與電壓，比較 1× 與 5× 藍光 |
| [06　換波長](https://senior-science.vercel.app/#photoelectric?threshold=arrival&teach=1&ask=uv) | 換成紫外光，兩管會有相同的反應嗎？ | 回到相同的光子率，比較抵達時刻 |

#### 英文 Mac 版

[Mac 版原始碼與英文操作指南](native/Threshold/) 包含 12 個單元的 226 個實驗，以及一段可以直接開始的光電效應探究。用 Xcode 開啟 [Threshold.xcodeproj](native/Threshold/Threshold.xcodeproj)，選 **My Mac** 後按 ⌘R。支援 macOS 14 以上。課程、圖像、計算與作圖都在本機運作。

| 選一項實驗 | 從教師卡片直接跳到示範 |
| --- | --- |
| [![全部 226 項實驗的 Mac 版首頁](docs/images/threshold-library.png)](docs/images/threshold-library.png) | [![每題可選第一筆、比較和作圖](docs/images/threshold-stations.png)](docs/images/threshold-stations.png) |
| **用閥門分配兩組氣壓** | **移動電子驗證兩個原子的電荷量** |
| [![啟閉氣壓閥，讓兩側合力接近](docs/images/threshold-valves.png)](docs/images/threshold-valves.png) | [![在氧、鈉與電子庫之間移動電子](docs/images/threshold-electrons.png)](docs/images/threshold-electrons.png) |

- **Explore** 可轉動立體設備、移動把手，觀察設定與讀值的關係。以 ⌘F 搜尋 `002`，先試 1 m 和 4 m 的自由落體。
- **Challenge** 要先量測才會顯示新讀數。第一筆之前可寫下預測，選一筆固定為基準，再根據觀察作圖。可回看上次作答、解釋修正，完成後帶著新問題跳到另一題。個人筆記會存於這個 Mac 帳號。
- **Teach** 每題有 **First**、**Compare** 和 **Draw** 三個入口。上課能直接選到想用的情境，共 678 個節點。示範資料與個人筆記分開。按 ⌘S 可存成一頁 A4 空白活動單，學生模式則會印出實際進度。
- [同步工具](native/LibraryTools/) 會核對網頁和英文版 8,088 個量測條件的讀值，並檢查操作與判定。Xcode 專案使用 SwiftUI、Metal 和 JavaScriptCore，完整原始碼與英文資源都放在專案內。

#### 三分鐘光電效應探究

在首頁按 **Start Threshold** 進入 **Dark meter**。兩支管的電表都指零，能斷定兩邊都沒有電子逸出嗎？

做第二次量測前，按 **⌘J** 在兩支管標下預測。用 **Compare** 比較不同電壓能排除哪些猜想。再按 A 或 B 旁邊的區間，查看哪些量測決定了上下界。例如，同樣使用 460 nm、1× 藍光，0.39 V 還有訊號，0.40 V 剛好讀零，就能把原本 0.80 V 下電子最遠的位置限在 **大於 48.75%、至多 50%**。[看放大尺的開、閉端點](docs/images/threshold-position-ruler.png)。

1. 保持 460 nm、1×，關閉反向電壓再量一次。用這兩筆證據選管，找出有電子逸出的一側。
2. 解封後回到原本的 0.80 V 紀錄。拖動電子或時間圖，放開後會留下第一個停點。越過轉折，再找一次相同位置，也可用 **F** 進入回放，按 **J** 對照另一個時刻。比較兩次的箭頭和動能，選出改變的量。
3. 選 **My evidence** 即可複製報告圖和文字紀錄，或選 **Save PDF** 匯出報告。延伸實驗時也可以用 **⌘R** 再次開啟報告。光電專題會把探索進度留在記憶體中，結束 App 前請另存報告。
4. 按 **U** 檢驗另一支電表。固定反向電壓，先試五倍藍光，再試 260 nm 紫外光。兩個電表都有訊號，就代表兩顆電子同時到達嗎？倒轉共用時鐘，在只有一顆電子到達的時刻按 **Pin frame**。這筆模型觀察會和電表的實測結果分開列在報告裡。

| 用兩次讀數解釋零訊號 | 比較兩顆電子到達的先後 |
| --- | --- |
| [![兩次讀數與模型證據](docs/images/threshold-evidence.webp)](docs/images/threshold-evidence.webp) | [![兩個電表最終都有訊號，時鐘停在 63% 時只有第一管的電子先到](docs/images/threshold-lamp.webp)](docs/images/threshold-lamp.webp) |

想繼續量測可選 **Find the stopping voltage**。移動固定感測器，觀察同一個電子通過一次、兩次或在感測器處折返。按 **G** 把探頭移到目前重播的電子位置。以相鄰的實測讀數夾出截止電壓，預測把光子率提高五倍的結果。預覽與實測分開記錄。

在 **Receiver** 的八個脈衝裡找出兩個紫光訊號。按 **V** 切換預測尺和量測鈕，檢查電源波動的兩端能否都保留訊號。通過電源測試後按 **D**，畫一張 8 × 8 的光訊息，從四個實測電壓選一個接收。按 **R** 逐格傳送，拖動接收端回看任一個脈衝。還可用第三種顏色推翻兩條符合前兩組讀數的直線，估算普朗克常數的上下限。

**Mystery metal** 由臨界值辨識試板，**Twin plates** 用同一束光辨識兩塊不同的金屬，**Guided lab** 探究光強、波長與逸出功。原型含大量 AI 輔助設計與程式，已在 Xcode 26.6 測試。競賽要求的 Xcode 27 尚待驗證，未報名或送件。

| 比較電子經過同一點時的兩種速度 | 在藍光干擾中還原自己的圖案 |
| --- | --- |
| [![拖動電子，速度箭頭朝回程方向](docs/images/threshold-trace.webp)](docs/images/threshold-trace.webp) | [![讓接收器保留紫光像素](docs/images/threshold-picture.webp)](docs/images/threshold-picture.webp) |

| 同一位置的兩次發射 | 同一塊金屬的三種光 |
| --- | --- |
| [![兩次發射共用感測器位置與時鐘](docs/images/threshold-sensor.webp)](docs/images/threshold-sensor.webp) | [![綠光推翻兩個預測並縮小斜率範圍](docs/images/threshold-green.webp)](docs/images/threshold-green.webp) |

<a id="principles"></a>

## 設計原則

226 個實驗都照同一個標準做：

**每一根滑桿都必須讓學生看見一個他能解釋的改變。**

如果拉了滑桿只有數字在跳，或是畫面在動但學生說不出為什麼，那個實驗就還沒做完，只是一段看不懂的動畫。所以有幾條具體的做法：

- **參數推到極端時，模擬要照物理規則失敗**。雲霄飛車高度不夠，就在 N = 0 的位置脫軌，不會硬滑過去；電流超過額定時燈泡會燒斷，裝了保險絲的話保險絲先斷。
- **看不見的量要畫出來**。槓桿的力臂用標註線從支點量到懸掛點，重量用長度跟 W 成正比的箭頭表示；打點計時器的點是小車跑的時候一顆一顆打出來的，不是一開始就畫好。
- **先預測再操作**。進入實驗會先問一題預測，作答後才用模型實際算出的數據公布答案。先選過答案，操作時才是在檢查自己想得對不對。
- **物理關係是程式量出來的，不是寫死的**。探測引擎掃過每個實驗的滑桿和讀數，用對數迴歸求冪次，單擺會自己得出 T ∝ √L 和「振幅不影響週期」。

---

<a id="modes"></a>

## 三種使用方式

首頁的三張入口卡進入的是同一批實驗、同一套模擬，差別在畫面給誰用。

```mermaid
flowchart LR
    H(["首頁<br/>index.html"]) --> T["教師演示版<br/>一頁式實驗台"]
    H --> S["自學完整版<br/>實驗台＋教學鷹架"]
    H --> D["關卡挑戰版<br/>duo/"]
    T --> E[("226 個互動實驗<br/>同一套 sim-core 引擎")]
    S --> E
    D -->|"embed.html 嵌入"| E
```

| | 教師演示版 | 自學完整版 | 關卡挑戰版 |
| --- | --- | --- | --- |
| 給誰 | 老師上台投影 | 學生自己讀 | 學生闖關、課堂練習 |
| 畫面 | 一頁式實驗台，整頁與右欄都不捲動 | 實驗台＋完整教學鷹架 | 多鄰國式地圖，一個實驗一關 |
| 入口 | 首頁「教師演示版」 | 首頁「自學完整版」 | `duo/` |

### 讓學生一步步探索

- [自學版，以光電效應為例](https://senior-science.vercel.app/#photoelectric?step=try&explore=1) 開啟「分步探索」。每個實驗先動手，讀取當次的數字或現象，再和上一次比較。可試別的條件，選中本步指定條件才能記錄。第二次對照時，130 題依實測值估算目標，96 題請學生判斷方向、狀態或關係。720 個節點中，609 個可拖動刻度或切換取樣時刻。打開「探索筆記」，任選兩筆、只看不同的讀數或重現模型，回到挑戰仍會保留原本的作答提示。
- 在[斜面實驗](https://senior-science.vercel.app/#incline?step=try&explore=1)量完 B，按「比較兩次畫面」看兩張平面定格。選「分界」可左右拖動，選「疊圖」可調整透明度，看清兩個木塊的位置。畫面尺寸或配色不同時，改用並排或單張。探索筆記也能任選兩筆比圖。圖只留在當次頁面，重開後會用筆記中的設定和樣本重畫。抽樣實驗若缺原始樣本，只顯示讀數。
- [闖關版，以單擺為例](https://senior-science.vercel.app/duo/#pendulum) 可從「分步探索」試讀兩到三組條件，再自己調到目標。213 關有試讀數值，另外 13 關用各自的操作提示。遇到讀數題，可以點選基準列或試填缺少的數值。210 個情境題可把選項放回實驗台逐項測量，學生自己選擇要帶回哪一組。達標後展開實驗證據，對照自己的預測、試讀和最後的設定。
- 每個實驗可從「先猜」「動手」「看懂」進入探索，也可直接分享 `#實驗代號?step=try&explore=1`。自學版的 226 本探索筆記和原本練習成績分開儲存在此瀏覽器，網址不會夾帶學生筆記。達標後的闖關證據會隨本機這一關的進度暫存。

<a id="teacher"></a>

### 教師演示版：一頁式實驗台

在首頁選「教師演示版」，或在任一實驗按「教師演示」。點畫布上方的節點，實驗會暫停並顯示一句講解。可直接從最後一個節點往回講，按播放或單步就能繼續觀察。

手機直放或橫放時，可以先點數字切換節點，再打開提問與講解。試試[平面鏡](https://senior-science.vercel.app/#plane-mirror?teach=1)的物件與鏡面，或[布魯斯特角](https://senior-science.vercel.app/#brewster-angle?teach=1)的雷射與檢偏器。按住其中一個把手，畫面會留在原位，方便學生跟著觀察。

**[對照自由落體的兩個時刻](https://senior-science.vercel.app/#prepare?pair=freefall.2.3.both)**

在備課清單點「看分鏡」，選兩個節點並排或用分隔線來回比對。點「放大」同步查看同一位置，方向鍵移動，`Home` 置中。可複製連結保留範圍和倍率，也可以把全圖下載成 PNG。掃碼的學生會從自己的練習開始。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/pair-dark.webp">
  <img src="docs/images/pair-light.webp" alt="教師投影自由落體的兩個講解節點" width="100%">
</picture>

**[分步講解，從光電效應的提問開始](https://senior-science.vercel.app/#photoelectric?guide=start&teach=1)**

在畫布上方按「分步講解」。揭曉後按「釘選」，跳到另一個步驟讓全班先預測，再按「看比較」。使用「換讀數」或鍵盤選擇觀察量，取消釘選即可回到原本的儀表。已經選好節點時，直接從那一步開始。也可以按 `P`，在備課清單裡從任一實驗的「分步講解」開始上課。繁中、日文各有 226 個核心提問、720 個觀察問題與 226 則歸納。

1. **先提問**。請學生預測頻率或光強度改變會有什麼影響。按「開始觀察」進入第一步。
2. **每次談一個問題**。點數字可以任選步驟，按「看講解」再揭曉。也可直接投影[固定頻率加強光照](https://senior-science.vercel.app/#photoelectric?guide=step&teach=3)，對照飽和電流和截止電壓。改過參數或播放後，按「回到本步」重現示範。
3. **回到原問題**。在[歸納](https://senior-science.vercel.app/#photoelectric?guide=end&teach=4)按「看重點」，再讓學生掃描同一實驗的自學或闖關 QR 碼。學生從自己的練習開始。
4. **用鍵盤或連結接著講**。在分步區用 `←`、`→` 跳步，主按鈕有焦點時按 `Enter` 揭曉或繼續。選定步驟後按 `P` 加入目前節點，或複製網址。重開會先顯示問題。「回到節點」可恢復原本的直接講解。

| 上課時想做的事 | 可直接投影的例子 |
|---|---|
| 停在特定時刻。10 個實驗有 41 個時刻，依當下參數計算 | [拋體最高點](https://senior-science.vercel.app/#projectile?teach=3) 看速度分量、[單擺向左通過最低點](https://senior-science.vercel.app/#pendulum?teach=2) 看張力、[二維碰撞](https://senior-science.vercel.app/#collision2d?teach=3) 比較交換衝量前後的速度箭頭 |
| 切換整組條件。47 個實驗有 172 組教學情境 | [透鏡成像](https://senior-science.vercel.app/#lens?teach=3) 從放大實像跳到虛像、[波的反射](https://senior-science.vercel.app/#reflection-boundary?teach=1) 對照固定端與自由端 |
| 一次改一個變因。其餘 169 個實驗依各自的量測關係提供 507 個比較點 | [終端速度](https://senior-science.vercel.app/#terminal-velocity?teach=1) 改變物體質量，保留老師調好的阻力係數 |

**[12 單元示範課](https://senior-science.vercel.app/lessons.html)** 每個單元有一個可直接投影的提問，先讓學生猜，再按「開啟這 4 幕」或「開啟這 5 幕」依序驗證。講解提示預設收合，列印時會自動展開。

**[開啟備課清單](https://senior-science.vercel.app/#prepare)**，或在教師演示版按 `P`。226 個實驗共有 720 個節點，可以跨實驗排成一堂課。

1. 搜尋「拋體運動 最高點」之類的關鍵字。點名稱直接演示，按旁邊的 `＋` 加入清單。清單空白時也可以直接選「從自由落體到拋體」「折射與全反射」或「單擺與彈簧的能量轉換」。
2. 到「演示順序」調整順序，按「開始演示」或直接選其中一項。用 `Page Up`、`Page Down` 或頁碼兩側的按鈕翻頁。若要比較兩種初速，先調好初速再點「最高點」，按 `P` 選「加入目前節點」，換另一種初速再做一次。
3. 個人清單自動存在此瀏覽器。換電腦上課時，用「複製清單連結」把整堂課帶走。打開別人的連結會先預覽，保留自己的清單。若修改分享清單，請重新複製連結。
4. 教室網路不穩時，先在上課用的裝置按「下載全部實驗」，等下載完成後再斷網。繁中版連同 12 單元示範課一起存下來。教師演示不會改動學生的自學進度。工具列的前後實驗鍵沿用目錄範圍，清單翻頁則依照老師排好的順序。

選好節點後，複製網址貼入簡報，下次會直接開在同一節點。按 `K` 收合或展開，焦點在節點上時用 `←`、`→` 切換，`Home`、`End` 跳到首尾。調整控制項或繼續播放會收起這句講解。若要讓學生自己操作，按 `Q` 提供自學版的 QR code。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/teacher-dark.webp">
  <img src="docs/images/teacher-light.webp" alt="教師演示版：左邊是實驗台畫布與下方一列量測讀數，右邊是播放控制、參數分頁、示範重點與課堂提問" width="100%">
</picture>

- **整頁、右欄都不捲動**：1280×720、1366×768、1920×1080 下，226 個實驗都用 `node tools/stage-fit-check.js` 在瀏覽器裡逐一確認過：整頁不捲、右欄每個分頁都放得下。畫布高度由 `js/teacher-stage.js` 的 `fitStage()` 依扣掉讀數列後的實際空間計算，不是用 CSS 壓扁。
- **量測讀數在畫布正下方**：橫排一列、字放大給後排看。畫布多半是寬的，下面本來就空一截。
- **右欄**：播放控制 → 情境預設 → 參數 → 圖表 → 示範重點 → 課堂提問（把「先預測」題改成讓全班舉手）。放得下就全部攤開；放不下依序縮小圖表、分成「參數｜圖表｜提問」分頁、收緊間距與字級，參數特別多的實驗右欄加寬、參數排兩欄。
- **整台放大**：畫布比設計寬度大的時候，器材、箭頭、字、量測工具一起放大，比例和自學版相同。以前只有畫布變大、東西沒有變大，1920 寬的投影幕上最小的字只有 9.5 px，後排看不到。
- **帶著講一遍**（`N`）：每個實驗都排好一套順序：先問全班猜、看它動一次、換個角度看、只拉最關鍵的那根滑桿、找出沒有影響的那一根、最後把結論講出來。第一下示範，第二下往下講，上台只要一直按同一顆鍵。
- **給學生掃**（`Q`）：把現在這組參數變成 QR code 投在幕上，學生手機打開就是同一個實驗、同一組參數、同一個角度。
- **演示列**：可搜尋的實驗選單（顯示在模組中的第幾個）、上一個／下一個、深淺色切換（投影機偏暗時用淺色）、全螢幕、離開。換實驗不必回首頁。
- **鍵盤**：`空白` 播放／暫停（要先發射、釋放的實驗就是按那一顆）、`S` 單步、`R` 全部重設、`N` 講下一步（`Shift+N` 退回）、`V` 立體／平面、`Q` QR code、`←` `→` 換實驗、`1` `2` `3` 切右欄分頁、`/` 開選單、`F` 全螢幕、`Esc` 離開。
- 老師切換實驗時不會跳出學生用的章節檢核。

右欄怎麼決定要不要分頁（`js/teacher-stage.js` 的 `fitStage()`）：每一步都會先試「收緊間距」、再試「收緊字級」，取第一個每個分頁都放得下的方案。

```mermaid
flowchart LR
    A["量出可用空間<br/>畫布高度＝左欄扣掉讀數列"] --> B{"右欄全部攤開<br/>放得下？"}
    B -- 是 --> OK(["不分頁"])
    B -- 否 --> C{"把圖表縮小<br/>放得下？"}
    C -- 是 --> OK
    C -- 否 --> D{"分兩頁<br/>參數・提問｜圖表"}
    D -- 是 --> OK2(["分頁"])
    D -- 否 --> E{"分三頁<br/>參數｜圖表｜提問"}
    E -- 是 --> OK2
    E -- 否 --> F["右欄加寬<br/>參數排兩欄"] --> OK2
```

<a id="student"></a>

### 自學完整版

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/student-dark.webp">
  <img src="docs/images/student-light.webp" alt="雙縫干涉的自學實驗台，右邊顯示觀察任務、量測目標與目前讀數" width="100%">
</picture>

一次只做一步。左邊是實驗台，右邊一張卡，照著四步走：

```mermaid
flowchart LR
    P["1 先猜<br/>只有一個問題"] --> O["2 動手<br/>只留要動的那一根滑桿"]
    O -->|"拉過一段才公布猜得對不對"| W["3 看懂<br/>量到的規律、公式、重點"]
    W --> U["4 練習<br/>一次一題"]
    U --> N["下一個實驗"]
    U -.->|"答錯：明天、再 3 天、再 7 天"| U
```

試試 [單擺的自學練習](https://senior-science.vercel.app/#pendulum?step=use)。中途關閉後，在同一瀏覽器重開可接著原題和計算草稿。從首頁「今天的複習」進入時，優先顯示到期題目。

- 手機上可以點選兩個端點比較讀數。練習題號可直接跳選，未作答的題目能從結算畫面補做。跳過整組練習不會標記完成。
- 看過提示再答對，會計入分數並在隔天安排複習。章節檢核保留首次成績，可從首頁只重練還沒答對的題目。
- 完成後選「用這個實驗闖關」，會直接進入同一個實驗的關卡。自學匯出與重設只處理自學資料。

以前把任務導讀、預測、挑戰、記錄表、觀念、題目、課本銜接一次全部攤開。東西都有用，但是學生不知道從哪裡開始。226 個實驗逐一量過，取中位數：

| 打開一個實驗看到的 | 以前 | 現在 |
| --- | --- | --- |
| 筆電 1366×768，頁面有多長 | 6.1 個畫面 | 1.3 個畫面 |
| 筆電，第一個畫面上可以按的東西 | 54 個 | 19 個 |
| 手機 390×844，頁面有多長 | 7.3 個畫面 | 1.3 個畫面 |
| 手機，第一個畫面上可以按的東西 | 25 個 | 17 個 |

「先猜」那一題大多是量出來的：拉一根滑桿，問某個讀數變大還是變小。有 13 個實驗量不到這種關係（要按發射、要記錄好幾筆、要換磁極），問題、做法和答案寫在 `teaching-notes.js` 的 `ASK`；`ask-test` 會照著做法在實驗台上做一遍，確認答案是對的、而且做完才公布。

功能都還在，收在用得到的地方（`sim-path.js` 只搬動和收合現有的區塊，不重做它們）：

- **工具**：碼錶、量角器、單步、慢動作、分享、匯出、記錄表。
- **其他設定**：這一步不用動的參數。
- **記錄表、課本銜接、學習單**：頁尾一顆按鈕打開。
- **一次看全部**：在「工具」裡，回到原本全部攤開的版面，會記住。那個版面的預測、觀察進度、總結題、`arrangeStage` 的版面平衡都照舊。

練習的內容：

- **題目全部是逐題寫的**（`js/questions/<模組>.js`，493 題）：每個實驗至少兩題，一題問觀念、一題要動手算；選項對應真的迷思或常見的計算失誤，解析說明那個選項為什麼會吸引人。`bank-test` 把 214 題計算題照題目重新算一遍，也檢查答案不能靠位置或長短猜到。
- **量測題**（`sim-quiz.js`）：只有兩題的實驗，中間夾一題由實驗台自己出的：X 變 2 倍 Y 變幾倍、哪一個改了不會變、一路調上去會不會先變大再變小。答案是模型量出來的，不呼叫 AI，可以按「在實驗台上試」。`practice-test` 會換一組取樣點把每一題重新量一次。
- **答錯的題目會回來**（`practice.js`）：隔天、再 3 天、再 7 天，首頁的學習中心列出今天該複習的，點了直接到那一題。
- **考題站起來**：有考題的實驗排在最後一題。
- **帶我做一遍**（`sim-tour.js`）：打開一個實驗，兩三根滑桿、五六個讀數，常常不知道先動哪一個。按下去就照著「這個實驗自己」一步一步走：先猜、看它動、只拉一根滑桿並盯住一個讀數、換另一根、最後說出結論。每一步可以自己拉，也可以按「示範一次」。句子裡的「成正比」「和平方成反比」都來自探測引擎實際量到的數字，`tour-test` 會逐條把滑桿拉大再量一次，對不上就不能發佈。它取代了以前只有 8 種通用文字的「實驗流程」。
- **觀察題在實驗進行中彈出**（`sim-observe.js`）：播放到一個段落（或這一輪自己跑完）時停下來，問「剛才某個讀數是怎麼變的」。答案來自當下量到的讀數，不是套樣板。四步的版面裡它排在右邊那張卡，等「動手」那一件事做完、再播放一次才問，不蓋掉剛公布的答案；另外有 18 個實驗加了手寫的觀察點。

網址後面加 `?step=try`、`?step=why`、`?step=use`，可以直接打開某一步，例如 `#pendulum?step=use`。

<a id="search"></a>

### 搜尋（`js/search.js`）

任何畫面按 `/`（或 `Ctrl+K`）。打的字不必和標題一樣：

| 打進來的 | 找到的 | 怎麼對上 |
| --- | --- | --- |
| `e=mc2`、`1/2mv^2`、`v0`、`T=2π√(L/g)` | E = Δmc²、½mv²、v₀ | 上下標、括號、空格先去掉再比 |
| 多普勒、楞次、伯努利、勻加速 | 都卜勒、冷次、白努利、等加速 | 別的寫法換成台灣課本的寫法，畫面上說一聲「顯示「冷次」的結果」 |
| 平拋、電費、玻璃磚、近視、第一宇宙速度 | 拋體運動、焦耳熱、平行玻璃板… | 每個實驗可以掛幾個「標題沒寫、但會這樣找」的說法 |
| 單擺的週期、楊氏雙狹縫 | 單擺、雙縫干涉 | 連著打的字自己切開 |

教師演示版的實驗選單用同一套。新增說法改 `js/search.js` 的 `WORDS` 和 `SPELL`，`search-test` 會檢查找不找得到。

<a id="homework"></a>

### 老師派作業（`js/homework.js`）

首頁的「給老師」按「出一份作業」，從目錄點選實驗，就得到一個連結和 QR code，貼到班上的群組就好：

```mermaid
flowchart LR
    T["老師從目錄<br/>點幾個實驗"] --> L["一個連結<br/>#hw?l=pendulum.newton2"]
    L --> S["學生打開：清單、大約幾分鐘、<br/>做到第幾個"]
    S --> D["照順序做完<br/>（下一個實驗跟著作業走）"]
    D --> C["複製結果<br/>座號姓名、每個實驗做完沒、題目對幾題"]
    C --> T
```

- 沒有帳號，也沒有後端：作業內容全部寫在網址裡，學生的進度只存在自己的瀏覽器。老師看到的是學生貼回來的那段文字。
- 一份最多 30 個實驗；網址裡認不得的實驗會略過。
- **每個實驗有自己的學習單**（`p/worksheet-<實驗>.html`）：正反兩面 A4，照「先猜、量、畫圖、找規律、用公式驗算、想一想」排。要動哪一根滑桿、調哪幾個值、看哪個讀數，都是 `tools/build-lab-data.js` 把那個實驗真的做一次量出來的（`tools/lab-data.json`，210 個實驗）；右上角的 QR code 掃了直接開實驗，網頁最下面有老師用的答案，不會印出來。

<a id="duo"></a>

### 關卡挑戰版（`duo/`）

![關卡挑戰版：學習地圖、情境預測題，以及在嵌入的實驗台上把讀數調到目標值的調整實驗題](docs/images/duo.webp)

```mermaid
flowchart LR
    L["嵌入的實驗台<br/>embed.html"] -->|"sim-insight 探測"| R["量到的關係<br/>單調・極值・冪次・不變量"]
    R --> Q1["情境預測"]
    R --> Q2["調整實驗"]
    R --> Q3["數據判讀"]
    R --> Q4["比例推理"]
    R --> Q5["控制變因"]
    B["js/questions/<br/>question-bank.js"] --> Q6["情境題・計算題"]
    Q1 & Q2 & Q3 & Q4 & Q5 & Q6 --> K{"答對？"}
    K -- 否 --> W["排到最後再出一次<br/>收進錯題本"] --> K
    K -- 是 --> P(["過關・解鎖下一關"])
```

每個實驗是一關。從[學習地圖](https://senior-science.vercel.app/duo/)搜尋實驗名稱、單元或代碼，也可篩選進行中、未通過、未滿三星與已通過的關卡。老師可分享單關網址，例如 [單擺](https://senior-science.vercel.app/duo/#pendulum)。

出題結合題庫與當關實驗台實際量得的關係。`sim-insight` 的探測結果經 `duo/embed.html` 的 `window.DuoLab` 交給外層。

| 題型 | 做什麼 | 來源 |
| --- | --- | --- |
| 情境預測 | 先猜「把 X 從 a 調到 b，Y 會怎樣」，猜錯不扣分，做完實驗再揭曉 | 探測到的主關係 |
| 調整實驗 | 在嵌入的實驗台上把讀數調到目標值（例如「把週期 T 調到 5.5 s」），即時判定；有三層提示 | 探測到的單調或有極值的關係 |
| 數據判讀 | 表格數字由模型算出；判斷正比／反比／平方關係，或推估中間值 | 探測掃描的取樣點 |
| 比例推理 | 「X 變 4 倍，Y 變幾倍？」 | 擬合出的冪次（R² > 0.995 才出題） |
| 控制變因 | 找出完全不影響 Y 的那個參數 | 多工作點複驗過的不變量 |
| 情境題 | 把關係放進需要做決定的情境；以及題庫逐題撰寫的題目 | 探測結果、`js/questions/` |
| 計算題 | 每次數值都不同 | `question-bank.js` 的 numericBank |

**續玩**　在這台裝置用同一個瀏覽器繼續。選項順序、數字草稿、答題回饋與待補題都會保留。進到實驗操作題時，會重新建立實驗台。若實驗台無法載入，可按重試或先做暖身練習，原進度會保留，暖身不計星星與 XP。

**計分與複習**　預測不扣分。答錯的題目會排到最後補答，首次答對率只計第一次作答。進入[錯題本](https://senior-science.vercel.app/duo/#review)可看解答、單題重答或一次練最多五題。在錯題本獨立答對後才會移出，補答不計，複習不重複發放 XP。舊版只存題幹和解答的紀錄，可手動標記已複習。

**本機資料**　通關紀錄在 `localStorage` 的 `duo2-state`，續玩依語言和實驗分開存在 `duo-run-v1-<lang>-<id>`。清除瀏覽器的網站資料會清除這些紀錄。若裝置無法儲存，畫面會提醒，之後的操作暫時只保留在該分頁。

關卡版是原生 JS，不需要建置，直接使用主站的 `js/` 與 `css/`。以前 `duo/lab/` 裡的整份複本已經移除，改主站的實驗就等於改了關卡版。

<a id="lab"></a>

### 自訂實驗室（`lab.html`）

前三種方式用的都是設計好的實驗；自訂實驗室則是把器材盒交給學生，自己搭。

| 分類 | 器材 | 背後的計算 |
| --- | --- | --- |
| 力學 | 小球、木塊、力學車、砝碼、斜面、木板／牆、吊鉤、彈簧、細繩、定滑輪、定力 | 剛體引擎：SAT 碰撞、循序衝量、庫侖摩擦、繩與滑輪只拉不推（`js/lab/lab-engine.js`） |
| 電學 | 電池（含內阻）、小燈泡、電阻、可變電阻、開關、安培計、伏特計 | 節點電壓法，導線也有電阻，所以算得出每條導線的電流與短路電流（`lab-circuit.js`） |
| 光學 | 雷射筆、平行光源、點光源、凸／凹透鏡、平面鏡、凹／凸面鏡、三稜鏡、玻璃磚、半圓玻璃磚、屏幕 | 光線追蹤：薄透鏡、面鏡、司乃耳＋菲涅耳部分反射、全反射、白光色散（`lab-optics.js`） |
| 量測工具 | 尺、量角器、碼錶、運動感測器（x–t／v–t／a–t）、測力計、能量計 | 量的是模擬時間與模擬世界，慢動作時也準 |

操作：從器材盒拖到實驗台（或點一下放到中央）。細繩、彈簧、測力計、尺可以點一下器材，再在實驗台上依序點起點、終點畫出來，點在物體或吊鉤上就會接住；靠近水平、鉛直會自動吸附，長度取到 0.5 cm（按住 Shift 不吸附）；畫出來的彈簧長度就當作它的自然長度。點一下端點可以拿起來換位置，選取端點後用方向鍵微調（Alt 0.1 cm、Shift 10 cm），右邊面板也能直接輸入長度和方向，或一鍵拉成水平、鉛直。從接線柱拖到另一個接線柱就是一條導線；按「播放」開始、「重設」回到起點。擺設會自動存在瀏覽器裡，也可以下載成 `.json` 或複製分享連結（整個實驗編碼在網址裡，不需要伺服器）。內建 11 個範例：斜面、單擺、彈簧振子、阿特午機、拋體、碰撞、F = ma、串並聯電路、透鏡焦點、稜鏡色散、全反射。

引擎的正確性用 `tools/tests/lab-test.js` 對照課本公式檢查（40 項：自由落體、斜面、靜摩擦、實心球滾動 5/7·g sinθ、單擺與彈簧週期、阿特午機、碰撞、能量守恆、歐姆定律、並聯、電表、短路、透鏡與面鏡焦點、司乃耳、全反射、色散，以及擺放時的吸附）。

---

<a id="lab3d"></a>

## 立體器材

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/lab3d-dark.webp">
  <img src="docs/images/lab3d-light.webp" alt="六個實驗的立體器材：亥姆霍茲線圈裡的圓周運動、交流發電機、水波槽、電位地形、克卜勒軌道、電磁波的電場與磁場" width="100%">
</picture>

226 個實驗都能切換平面與立體。課堂裡的 16 個專用場景和 210 個立體模型都跟著實驗數據更新。切換視角時保留時間和參數。動手實作另有各題專用的器材，支援在模型上選部件、移動和比對讀數。立體視圖用來理解相對位置，精確作圖與取值請依平面上的刻度及數字。

在「動手」或教師演示切到立體器材，試著用以下方式控制它。

- [單擺](https://senior-science.vercel.app/#pendulum?step=try&model=3d)能沿擺線移動長度標示，也能沿圓弧改變起擺角。按住時，金色菱形留在原位，綠色圓點顯示候選位置。放開才變更設定，按 Esc 可放棄。從空白處拖曳可轉動視角。
- [變壓器](https://senior-science.vercel.app/#transformer?step=try&model=3d)能調整兩側線圈匝數，也能點負載開關切換狀態。點擊可調的標示可微調、套用或取消。用 Tab 聚焦數值標示後，方向鍵調一格，搭配 Shift 調十格，Home 和 End 移到兩端。
- 老師可以從[光電效應關鍵節點](https://senior-science.vercel.app/#photoelectric?teach=1&model=3d)選一幕，直接拖動光源或調整光圈。先猜、讀取固定的觀察紀錄和考題推演期間鎖住器材設定，避免意外改變題目。若某個方向看不清滑軌，可點標示或切換視角。

以下是 16 個專用場景的例子。

- **換個角度，看到的就是考卷上的圖**。這些場景有三到四個鏡位，按一下鏡頭就轉過去，並說一句「從這裡要看什麼」。例如勞侖茲力轉到正面，就是「× × ×」裡繞圈的那張圖；馬達沿著轉軸看，左邊往上、右邊往下；錐動擺可以跟著擺錘一起轉，三支力的箭頭就停住不動。
- **一個問題、一個大讀數、一句解說**。畫面上只留這三樣。問題例如「一次只放一顆光子，它要跟誰干涉？」，解說跟著參數改：把銅棒轉到和磁場平行，它就說「電流再大也不受力」。
- **器材上的刻度與螢幕都是真的**：特斯拉計、光電計時器、電子秤顯示的就是這一刻算出來的值；量角轉盤、直尺照比例刻。
- **同一套模擬，不是另外做的動畫**。滑桿、播放、讀數、圖表、導覽、分享連結全部共用；按 `V` 隨時換回平面圖。
- **不拖慢其他實驗**：three.js 只打包用得到的部分（gzip 約 155 KB），第一次打開有立體器材的實驗才下載。省流量模式、記憶體很小或不支援 WebGL 的裝置直接用平面圖。只有畫面真的有變才重畫，顯示卡太慢會先降解析度。

專用場景包括單擺、錐動擺、連接體與張力、克卜勒定律、氣體動力論、水波槽、透鏡成像、雙縫干涉、馬呂士定律、電磁波偏振、勞侖茲力、螺線管、交流發電機、直流馬達、磁力、電位地形。其餘 210 題由 `js/sim-board.js` 讀取目前模擬的狀態，各題的幾何與對應關係在 `js/lab3d/board-*.js`。

---

<a id="exam"></a>

## 考題站起來

<img src="docs/images/exam.webp" alt="左邊是一張印著交流發電機線條圖的考卷；右邊是同一張圖立起來之後的立體器材，旁邊列出四個選項的對錯，黑板上寫著算式" width="100%">

先看到一張考卷，自己選答案；按下「讓圖站起來」，題目裡的圖就從紙上長出來，變成可以轉的器材。接著一個選項一個選項試：選項說「速率變成 2 倍，半徑也變成 2 倍」，就真的把滑桿拉過去，數字當場跳給你看，黑板跟著寫，最後對答案。

- **從哪裡打開**：實驗台上的「考題站起來」、教師版上方的「考題」，或首頁目錄的「考題站起來」。在考題畫面按「給學生掃」，學生掃到的是還沒解的考卷。
- **考卷上的圖是立體器材自己的樣子**：程式從正面拍下器材、描成線條，所以每一張圖都真的站得起來。
- **對錯不靠人說**：測試程式把每個選項的滑桿真的拉一次，量到的倍數和答案不一致就擋下來。
- **一題只要一小段資料**（約 800 字元），全程不呼叫 AI，離線也能用。想自己加題目，或請 AI 用最少的 token 幫你出，照 [`docs/exam-cards.md`](docs/exam-cards.md) 做。

目前 16 題，有立體器材的實驗各一題：勞侖茲力、交流發電機、磁力、螺線管磁場、直流馬達、電磁波偏振、電位與電位能、單擺、錐動擺、阿特午機、克卜勒定律、氣體分子運動、雙縫干涉、水波槽、透鏡成像、偏振片。日文版不放這個功能，因為題目照台灣的考卷和課綱出。

---

<a id="gallery"></a>

## 實驗一覽

每個實驗都用認得出來的器材和情境；淺色主題是白天、深色主題是夜晚（GitHub 會依你的系統主題顯示對應的截圖）。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/gallery-dark.webp">
  <img src="docs/images/gallery-light.webp" alt="九個實驗的畫面：拋體運動、雲霄飛車圓環、打點計時器、單光子雙狹縫、水波槽、透鏡成像、電磁感應、氣體分子運動、拉塞福散射" width="100%">
</picture>

### 手機也能用

![手機上的首頁、自學單擺與立體實作穿窗進籃](docs/images/mobile.webp)

---

<a id="features"></a>

## 特色

### 教學設計

- **每個實驗都有配合它內容的教學鷹架**：判定徽章（現在這個狀態代表什麼）、衍生量卡（介於參數與答案之間的中間量）、因果面板（為什麼會這樣）、實驗流程與注意事項、情境預設（一鍵跳到值得看的設定）。不是每個實驗都套同一組：量具實驗需要讀數規則，力學實驗需要受力分析。
- **實驗的標準流程與注意事項**：16 個實體實驗附上實際的操作順序，以及最容易讓整組數據作廢的那一步。例如打點計時器的「先啟動計時器、再放開小車」，單擺的「擺長要量到球心不是球頂」，槓桿的「沒先空桿調平，每一組數據都會偏向同一邊」。
- **量測—作圖—求斜率的必做實驗**：單擺測 g、彈簧測 k、斜面測 μs、導線電阻率、溫度對電阻、牛頓冷卻、透鏡焦距、共鳴管測聲速，全部採「改變變因 → 記錄資料點 → 線性擬合 → 由斜率求物理量 → 比對誤差」的動線，也可以打開量測誤差，看最小平方法怎麼處理散開的資料點。
- **挑戰任務**：自動產生具體目標（例如「讓條紋間距達到 4.10 mm」），達成時馬上判定，實驗有明確的終點。
- **章節檢核與隨機化計算題**：跨模組時以 3 題整理上一章；計算題每個學生、每一天拿到的數值都不同，必須實際算出來作答。

### 幾個代表實驗

- **可以瞄準的拋體**：四種發射物（保齡球到氣球，質量差 140 倍）、可移動的靶與命中回饋。打開空氣阻力後軌跡不再對稱、最遠角度從 45° 降到 40°，而且質量開始有影響，這在真空的版本看不到。
- **打點計時器**：計時器固定在桌上，小車拉著紙帶前進，每個週期打點錘落下閃一次。下方是取下攤平的紙帶，點逐一出現並標註點距。開始前紙帶上有一排淡色的預測點。
- **雲霄飛車圓環**：h ≥ 2.5R 很多學生都背得出來，但說不出為什麼不是 2R。「爬得上去」和「過得去」是兩個不同條件，模擬把動能裕度 ΔEk = mg(h − 2.5R) 直接攤出來，不足時在真正的脫軌角度離開軌道。
- **追及與相遇**：「後車比前車快，遲早追上」只對了一半。前車煞停後你遲早追得上；前車在加速，速度相等的那一刻若還沒追上就永遠追不上了。x−t／v−t／Δx−t 三張圖分頁呈現，間距的極值就落在 v 相等的那一刻。
- **游標卡尺與螺旋測微器**：游標不估讀、測微器必估讀，以及螺旋測微器的半毫米線，這三條讀數規則是實驗課最常被扣分的地方。
- **電磁感應：變化才會發電**：磁鐵停在線圈正中央時磁通量最大，但電動勢是零。Φ 與 ε 並列，山頂的斜率為零這件事用看的就懂。
- **氣體壓力是分子撞出來的**：壓力讀數不是用 PV = nRT 算的，是統計分子實際撞擊活塞的動量變化。等溫壓縮時 P×V 守恆，升溫時速率分布自己長成馬克士威分布。
- **單光子的雙狹縫**：把每秒光子數調到 1，前 20 顆完全隨機；累積幾百顆後就出現干涉條紋。在縫上裝偵測器，一知道光子走哪一條，條紋馬上消失。
- **都卜勒與音爆**：把速度推過 340 m/s，波前來不及散開，疊成馬赫錐；超音速時，飛機經過之前前方完全聽不到聲音。

### 介面與可用性

- **完整實驗工作台**：實驗參數、即時量測、專題化 Canvas 場景與立體器材、資料／圖表與一步一步的導覽。
- **標註讀得到、不打架**：字和底色的對比至少 4.5，木桌、草地、水面這些中間調的底色也算在內，再描一圈淡淡的邊；兩個標籤撞在一起，後寫的會讓開，快被畫布切掉的會拉回來；`v_max` 會畫成真的下標（`label-test` 把關）。
- **分享「現在這個畫面」**：參數、選項、立體視角都寫進網址，打開就是同一個畫面。QR code 在瀏覽器裡自己算，網址不會傳到任何網站；`share-test` 另外寫了一個解碼器，確認每一種大小都掃得出來。網址是別人給的，所以每個值都夾在滑桿自己的範圍內，看不懂的直接忽略。
- **可拖曳的量測工具**：碼錶、量角器與（已校準比例尺的實驗才提供的）尺。碼錶量的是模擬時間，慢動作與單步都會正確計入，學生能自己量出單擺週期再和公式對照。
- **進場就在動，滑鼠直接在實驗台上操作**：光在走、電流在流、波在傳、指針在擺這類「穩態」畫面（約 120 個實驗）進場就自動播放；拋射、碰撞、釋放等一次性事件仍等學生按開始，保留「先預測再觀察」。全站 225 個實驗都有畫布把手，而且不必點中圓圈，在實驗台上任何地方按下，會抓起附近最近的把手，滑鼠靠近時游標變成手掌並亮起將被抓的物件。系統設定「減少動態」時不自動播放。
- **每個實驗都會動，而且能直接動手**：按下播放後，光點沿光路前進（進入玻璃後變慢、間距變短）、電荷沿導線流動（速率與電流成正比，惠斯登電橋平衡時檢流計支路停住）、彈簧與天平先晃一陣才停在平衡、電表指針阻尼擺到讀數。畫面上的圓形把手可以直接拖：轉雷射筆改入射角、推蠟燭改物距、移動滑片、把砝碼往下拉再放手。把手背後就是原本的滑桿，讀數、圖表、關卡判定全部同步，也可以用鍵盤方向鍵操作。
- **一次性的運動跑完就停，拖回起點重來**：小車到終點、鋼球落地、砲彈落地、木塊滑到斜面底、火箭落回發射架……一律停在結局畫面，不會自己從頭再跑一遍。結局時物體上會出現把手：沿著剛才的軌跡往回拖就是倒帶（讀數、圖表一起回到那一刻），拖回起點放手就能重新開始；直接再按播放（或發射、釋放）也會從頭跑。共用元件是 `sim-apparatus.js` 的 `PL.motion.replay`，模板實驗用 `k.once(秒)` 取代 `t % 週期`。光在走、電流在流、波在傳這類穩態現象與週期運動（單擺、彈簧）照常持續。
- **時間控制列**：播放／暫停、單步前進 1/60 秒、0.25×～2× 慢動作、一鍵全部重設。碰撞瞬間與波的相位用單步逐格檢查最清楚。實驗本身不另外做播放鍵，不然兩個開關要同時打開，學生會看不出為什麼按了沒反應。
- **進場不自動播放**：依 PhET 訪談結論停在第一格並提示播放鍵，讓學生先觀察再動手。暫停時調整滑桿一樣會即時重繪。
- **深色／淺色主題**：兩種主題的文字與圖形色彩皆通過 WCAG AA 對比檢查。
- **主題感知的繪圖層**：模擬畫布依背景亮度自動決定線條顏色：寫死的白色線條在淺色主題自動轉為深墨，主題本身選定的表面色則原封不動放行，半透明色會依合成後的實際對比調整。
- **步進器與選項晶片也會即時重繪**：「− 數值 +」步進器與選項晶片是按鈕，原本不會觸發引擎的暫停重繪；現在數值改變時補發 `input` 事件，暫停狀態下按一下就看得到變化（`control-response-test` 同時檢查滑桿、步進器與晶片）。
- **手機優先**：以 `pointer: coarse` 判斷觸控裝置，滑桿、按鈕與清單項目均達 WCAG 2.5.5 的 44px；量角器與尺在觸控時命中範圍加倍。實驗頁在窄螢幕改為「預測 → 播放 → 模擬台 → 讀數」，畫布前的內容高度減少 71%。
- **螢幕報讀器可用**：每個模擬的畫布都有隨狀態更新的文字描述，另附「文字版讀數」對照表與 `aria-live` 播報。
- **延遲載入**　搜尋或閱讀實驗時才載入公式排版，打開實驗才載入模擬引擎與教學工具。繁中首頁的 HTML、主樣式與啟動腳本合計 gzip 約 **181 KiB**，由 `perf-test` 守住 184 KiB 上限。部署時 `tools/minify.js` 移除註解與縮排後約 137 KiB。另有 26 個實驗檔共約 595 KiB，其中最大的一個約 40 KiB。
- **換實驗不留東西**：每次建置實驗有一個 `AbortController`（`context.signal`／`context.dispose`），掛在實驗台上的監聽器、ResizeObserver 與輪詢計時器都登記在上面，離開實驗或重建時一併收掉；主站每開一個實驗也換一個新的 `#sim-root`。連開幾十個實驗，節點數與監聽器數不會增加（`lifecycle-test` 與 `shell-check` 把關）。
- **PWA 與離線**　首頁先快取 25 個項目，開過的實驗會另外存起來。出門前可到學習中心按「下載全部實驗」，斷線後重試只補缺少的檔案。中日文各自檢查下載進度，切換語言會保留另一版的離線資料。已下載整套時，網站升級也會一併更新。
- **實驗記錄與存檔**　記錄表可還原滑桿、模式與勾選項，暫停時也會更新讀數。中日文分開存表，舊表保留有記下的欄位。匯入學習存檔只更新有效的資料項目，未提供的自訂實驗和進度會保留。
- **可被搜尋引擎索引的靜態層**：`tools/build-static.js` 由課程資料自動產生 226 個實驗說明頁、226 份可列印學習單、總索引頁、`sitemap.xml` 與 `robots.txt`，並附結構化資料（schema.org LearningResource）。
- **每個實驗自己的學習單**：正反兩面 A4，表格裡的值、要看的讀數、找規律的問法都照那個實驗量到的結果出，附老師用的答案。見[老師派作業](#homework)。
- **公式不靠外面的程式**：`js/formula.js`（壓縮後約 5 KB）把課程裡的 LaTeX 排成 HTML，分數、根號、上下標、向量箭頭都有，報讀器念的是純文字版本。以前第一次看到公式要從 CDN 下載 660 KB 的 MathJax，學校擋掉那個網域時就排不出來。

---

<a id="curriculum"></a>

## 課程內容

| 編號 | 模組 | 實驗數 | 代表實驗 |
| --- | --- | ---: | --- |
| 一 | 運動學 | 11 | 等加速度直線運動、拋體運動、打點計時器、追及與相遇、終端速度、游標卡尺與螺旋測微器 |
| 二 | 牛頓運動定律與力 | 24 | F = ma、斜面外力與摩擦、桌面—懸掛連接體、輸送帶、阿特午機、力矩平衡、滑輪、桁架橋、斜面法測 μs |
| 三 | 動量與碰撞 | 13 | 一維與二維碰撞、衝量、彈道擺、質心、火箭與多級火箭、水火箭、緩衝區 |
| 四 | 功與能量 | 13 | 功能定理、力學能守恆、保守力、功率與效率、水力與風力發電、雲霄飛車圓環 |
| 五 | 圓周運動與萬有引力 | 11 | 向心力、錐動擺、角動量守恆、轉動慣量、鉛直圓周、克卜勒定律、人造衛星、卡文迪西扭秤 |
| 六 | 簡諧運動 | 11 | 彈簧振子、單擺、阻尼、共振、耦合振子、物理擺與扭擺、單擺測 g、彈簧測 k |
| 七 | 流體與熱學 | 24 | 浮力、白努利、理想氣體、熱力學第一定律、相變、熱傳導、四行程引擎、布朗運動、U 形管、比熱 |
| 八 | 波動與聲音 | 20 | 水波槽、疊加與干涉、聲波干涉、駐波、都卜勒、拍、共鳴管、真空鐘罩、地震波定位 |
| 九 | 光學 | 28 | 司乃耳定律、平面鏡、視深、透鏡成像、雙縫干涉、單狹縫繞射、布魯斯特角、光纖、菲涅耳繞射 |
| 十 | 電場與電路 | 30 | 摩擦起電、庫侖定律、等位線描繪、電位、平行板電容器、伏特計＋安培計、電動勢與內電阻、RC 充放電、惠斯登電橋、自由接線電路工坊、RLC 共振、電阻率 |
| 十一 | 磁場與電磁感應 | 25 | 螺線管磁場、電磁波譜、勞侖茲力、法拉第與冷次定律、發電機與變壓器、質譜儀、霍爾效應、渦電流、直流馬達、迴旋加速器 |
| 十二 | 近代物理與宇宙學 | 16 | 原子結構、波耳氫原子、物質波、X 射線管、質能守恆、連鎖反應、光電效應、半衰期、密立根油滴、拉塞福散射、黑體輻射、陰極射線、光譜、蓋革計數 |
| | **合計** | **226** | |

### 銜接式學習設計

```mermaid
flowchart LR
    J["國中打底<br/>反應時間・超音波測距・自由落體"] --> S["高中建模<br/>等加速度運動・F = ma・力學能守恆"] --> U["大學延伸<br/>轉動動力學・物理擺・耦合振子"]
```

首頁提供五條可直接操作的主題路徑。每條都保留「國中打底 → 高中建模 → 大學延伸」三個固定階段，並在路徑中的實驗頁顯示前一步與下一步。大學內容不是額外跳關，而是建立在同一路徑的既有觀察、量測與公式之上。

| 主題路徑 | 國中打底 | 高中建模 | 大學延伸 |
| --- | --- | --- | --- |
| 運動與力 | 反應時間、超音波測距、自由落體 | 等加速度運動、F = ma、力學能守恆、錐動擺、人造衛星 | 轉動動力學、物理擺、耦合振子 |
| 熱與能量 | 比熱、熱傳遞、熱量計、相變、熱機原理、四行程引擎 | 熱功當量、熱力學第一定律、氣體動力論、理想氣體 | 導熱棒與熱傳導率、牛頓冷卻定律 |
| 波動與光 | 橫波與縱波、聲音三要素、真空鐘罩、針孔成像、平面鏡 | 疊加與干涉、駐波、水波槽、視深、雙縫干涉、單狹縫繞射 | 拍、光柵、菲涅耳繞射 |
| 電與磁 | 摩擦起電、歐姆定律、串並聯、載流導線的磁場、螺線管 | 庫侖定律、等位線、平行板電容、電磁感應、交流發電機 | 電容充放電、RLC 共振、RC 低通頻率響應 |
| 光、原子與量子 | 色光三原色、色散、原子結構 | 拉塞福散射、光電效應、發射光譜、密立根油滴、波耳氫原子、物質波、質能守恆 | 分光計、蓋革計數、半導體與 LED |

<a id="scope"></a>

### 學測範圍、分科範圍

每個實驗都標了範圍，寫在標題上方：學測範圍 40 個、分科範圍 148 個（含學測那 40 個）、國中自然教過的 73 個，課綱沒有的 44 個標「課外延伸」。

目錄右上角選了範圍，目錄、「下一個實驗」、鍵盤的 ← →、每日計劃都只走這個範圍；每日計劃會先算出一天要做幾個、大約幾分鐘。日文版不標（那是台灣的考試）。

分法照 108 課綱自然領域的學習內容條目，寫在 `js/exam-curriculum.js` 的 `SCOPES`，每個實驗歸到「國中、必修、選修Ⅰ到Ⅴ、課外」。各家課本的章節順序不同，所以只標到冊。覺得歸錯了改那張表就好，其他地方都會跟著變；`scope-test` 會檢查沒有漏掉或重複，也檢查上面五條路徑的學段和這張表一致。

同一個檔案裡另外有 23 個實驗帶 `exam.how`，是「考題怎麼問」，顯示在教材區。

### 內容擴充歷程

| 批次 | 焦點 |
| --- | --- |
| 一、二 | 課綱主要內容 120 個實驗 |
| 三 | 實驗方法（最小平方法、殘差、變因控制、不確定度傳遞、量綱分析）與工程應用 |
| 四 | 國中銜接與完整實驗鏈：從日常現象建立模型，每個新主題都有自己的互動場景 |
| 五 | 開放式量測台與無預設數量上限的目錄 API |
| 六 | 大學先修：拉格朗日量、相空間、熵增加、傅立葉頻譜、菲涅耳繞射、量子位阱 |
| 七 | 教學鷹架全面補齊、旗艦實驗改版、21 支自動化稽核 |
| 八 | 實物場景改版：每個實驗都換成認得出來的器材與情境（平拋用大砲、壓力用雪地腳印、回聲用蝙蝠），淺色主題是白天、深色主題是夜晚；移除 49 個無法在實驗室動手做的純概念主題 |
| 八之二 | 逐一檢查剩下偏空的畫面：勞侖茲力改成亥姆霍茲線圈＋發光球管（並修正轉向）、質譜儀修正落點與偏轉方向、冷次定律加檢流計、電容器接成實物 RC 電路、拉塞福散射改成暗色放大視窗、共鳴管畫出空氣分子縱向振動（並修正開管的節腹）、向心力改成課本的向心力實驗器、甩水桶、打點計時器、繞射光具座、串並聯接上電表；並檢查側邊控制列的窄畫面版面 |
| 九 | 介面改版與三種使用方式：首頁「實驗筆記本」設計、教師版一頁式實驗台與演示列、移除重複按鈕、關卡挑戰版以原生 JS 重寫並由實驗台量到的關係出題 |
| 九之二 | 深度除錯：步進器暫停時不重繪（16 個）、關卡調整題有 52 題調不到、學習單在手機上橫向溢出、教師版在直式畫面擠壞、等加速度實驗的圖表在手機被裁切、畫布讀數小卡寬度寫死 |
| 十之二 | 學測／分科與國中銜接：新增 23 個實驗（克卜勒定律、人造衛星、錐動擺、水波槽、聲波干涉、真空鐘罩、視深、平面鏡、布魯斯特角、四行程引擎、布朗運動、電磁波譜、等位線描繪、電位地形、平行板電容器、摩擦起電、螺線管磁場、原子結構、波耳氫原子、物質波、X 射線管、質能守恆、連鎖反應），每個附課本出處標籤、「考題怎麼問」與 3 題學測風格題目；穩態動畫進場自動播放；畫布任意處拖曳就近抓把手 |
| 十 | 全站動態化：盤點出 62 個按播放後畫面不動的實驗（光學只有一張光路圖、電路只有指針、靜力平衡只有受力圖），逐一補上有物理意義的動態，並加上畫布拖曳把手。順手修正：色散角讀數原本寫死 14.3°（改用 F2 火石玻璃的真實色散）、雙凸透鏡位移法光路畫錯、迴圈軌道按「釋放」不會動、摩擦力實驗每 20 m 瞬移回原點、桁架橋撓度方向相反。沒有實驗需要移除 |

---

## 快速開始

### 線上使用

[https://senior-science.vercel.app/](https://senior-science.vercel.app/)

本站完全公開，不需要密碼；它是純靜態網站，沒有後端，也沒有任何存取控制。

### 本機使用

互動模擬本身可在 `file://` 執行，但離線快取（PWA）需要 `http://`：

```bash
python3 -m http.server 8080   # 然後開 http://localhost:8080
```

### 教室電腦免伺服器版

先在有網路的開發機執行以下指令。前兩步只需 Node.js，後兩步使用 Playwright 與 Chromium 在斷網狀態檢查入口、語言、畫面寬度與 226 個關卡。

```bash
node tools/minify.js --out ../web-build
node tools/offline-site.js ../web-build ../display
node tools/offline-entry-check.js ../display
node tools/offline-navigation-check.js ../display chromium --all
```

把整個 `display` 資料夾複製到教室電腦，開啟其中的 `index.html` 或 `ja/index.html`。資料夾須保留原來的層次。這份副本使用裝置字型，教室示範課 `lessons.html` 目前提供繁中版。

關卡地圖會從副本內的 `embed.html` 內容建立實驗台，實驗題沿用線上的模型和讀值。自學、關卡和教師版的立體專題在獨立分頁開啟。離線檔案的儲存方式由瀏覽器決定，切換檔案或搬動資料夾時，先前的進度可能無法接續。分享網址、QR 碼目的地與外部參考連結需要網路。若要重新打包，請為第二步指定新的目的資料夾。

---

## 測試

在**專案根目錄**執行：

```bash
node tools/tests/run-all.js          # 全部（幾分鐘，慢的電腦約 10 分鐘）
node tools/tests/run-all.js --fast   # 略過兩支耗時稽核
```

自動稽核涵蓋 226 個實驗在兩種主題下的建置與重繪、教師節點、主要實驗與解析解的比對、每根滑桿的作用（**動畫跑著時與暫停時分開量**）、圖表與底板的對比、量具讀數、觸控目標尺寸、首頁大小、全站版本、中日文連結與離線更新。詳見 [`tools/tests/README.md`](tools/tests/README.md)。

教師演示版的「一頁不捲動」用真的瀏覽器逐一檢查 226 個實驗（需要 Playwright，不在 run-all 之列）：

```bash
node tools/stage-fit-check.js          # 1280×720、1366×768、1920×1080
```

在專案根目錄啟動本機站台，並先用 `node tools/build-ja.js` 產生日文版。下面的檢查涵蓋手機上的實際可見範圍、拖曳時的畫布位移、光電管的遮罩和共用時鐘上的相鄰時刻。

```bash
node tools/stage-instrument-check.cjs http://127.0.0.1:8080/ chromium
node tools/stage-instrument-check.cjs http://127.0.0.1:8080/ webkit
node tools/threshold-visibility-check.cjs http://127.0.0.1:8080/ 390 dark
node tools/threshold-ui-test.cjs --base http://127.0.0.1:8080/ --width 320 --core
```

應用外殼（路由、存檔、搜尋、離線、鍵盤操作）同樣要真的瀏覽器才驗得到：

```bash
node tools/shell-check.js              # 壞掉的網址與存檔、載入失敗後重試、搜尋面板、重設進度、離線退路、換實驗不留監聽器、快捷鍵、自學版四步走完 226 個實驗
```

關卡的模型與刻度由 `duo-lab-test.js` 逐關檢查。啟動本機伺服器後，可用 Playwright 驗證續玩、計分、錯題重練、跨頁操作和儲存空間不足。將網址換成 `http://localhost:8000/ja/` 可驗日文版。

```bash
node tools/duo-check.js http://localhost:8000/
node tools/duo-storage-check.js http://localhost:8000/
```

**但這些測試驗不到畫面對不對。** 它們量的是繪圖指令與程式邏輯，不是學生看到什麼。本專案至今每一個嚴重的顯示問題都是使用者截圖才發現的：深色主題的白方塊、淺色主題的黑底板、左右不等高、滑桿拉了沒反應、小車浮在半空。**發佈前請實際打開瀏覽器看過，深色與淺色各一次。**

`tools/tests/README.md` 裡另有一份「測試自己出過的錯」清單。最重要的一條是：

> 一個回報 0 筆問題的稽核，和一個根本沒在測的稽核，輸出長得一模一樣。

---

<a id="architecture"></a>

## 技術架構

純前端靜態網站，不使用框架。HTML / CSS / JavaScript / Canvas 2D / Service Worker / Web App Manifest。

```mermaid
flowchart LR
    subgraph eager["首次載入"]
        direction TB
        SAFE["safe.js<br/>網址・存檔的防線"]
        CUR["*-curriculum.js<br/>教材資料"]
        APP["app.js<br/>導覽・搜尋，按需載入 teacher-stage.js"]
    end
    subgraph lazy["打開實驗才載入"]
        direction TB
        CORE["sim-core.js<br/>模擬引擎"]
        HOOK["教學掛鉤<br/>teaching-notes・sim-insight<br/>sim-tools・sim-a11y・sim-record"]
        APPA["sim-apparatus.js<br/>sim-observe.js"]
        EXP["js/experiments/*.js<br/>26 檔・226 個實驗"]
    end
    SAFE --> APP
    CUR --> APP
    APP -->|"ensureEngine"| CORE
    APP -->|"ensureExperiment"| APPA --> EXP
    EXP -->|"register"| CORE
    CORE -->|"onBuilt"| HOOK
```

繁中首頁啟動資源 gzip 約 181 KiB（部署時拿掉註解後約 137 KiB）。模擬引擎與實驗程式在打開實驗時才載入，Service Worker（`sw.js`）也會等到需要時才快取這些檔案。

### 檔案結構

```text
senior-science/
├─ index.html            網站入口（首頁、自學版、教師演示版）
├─ lessons.html          繁中教師示範課，連到可直接投影的備課清單
├─ duo/                  關卡挑戰版：index.html、duo.js、duo.css、embed.html（嵌入的實驗台）
├─ lab.html              自訂實驗室（拖器材自己搭實驗）
├─ experiments.html      全部實驗索引（自動產生）
├─ vercel.json           部署設定與快取標頭
├─ DEPLOY.md             部署說明
├─ sw.js                 Service Worker
├─ manifest.json
├─ sitemap.xml / robots.txt      （自動產生）
├─ p/                    226 個實驗說明頁 + 226 份學習單（自動產生）
├─ ja/                   日文版（由 tools/build-ja.js 自動產生，不要手改）
├─ i18n/ja.json          日文對照表：中文字串 → 日文
├─ css/                  style.css 首頁就載；bench、formula、homework、sheet 用到才載
├─ icons/
├─ docs/images/          README 用的截圖
├─ docs/exam-cards.md    考題講解的出題說明（含給 AI 用的提示詞）
├─ .github/workflows/deploy.yml  建置與測試檢查（不部署）
├─ tools/
│  ├─ build-manifest.js   產生實驗 → 檔案的對照表
│  ├─ build-teacher-index.js 由實驗模型產生教師備課索引
│  ├─ build-static.js     產生靜態說明頁、學習單、sitemap、robots
│  ├─ build-lab-data.js   把每個實驗做一次，量出學習單要用的值（lab-data.json）
│  ├─ verify-static.js    驗證靜態頁產出
│  ├─ build-ja.js         依 i18n/ja.json 產生日文版 ja/
│  ├─ bump-version.js     一個指令換掉全站版本號（--build 順便重建產生的頁面）
│  ├─ stage-fit-check.js  教師版一頁不捲動的瀏覽器實測
│  ├─ shell-check.js      應用外殼（路由、存檔、搜尋、離線）的瀏覽器實測
│  ├─ exam-brief.js       出考題講解前，把一個實驗可用的滑桿、讀數、鏡位印成幾行
│  ├─ lesson-grip-check.js  課堂器材拖曳、觸控、微調與取消測試
│  ├─ scene3d-check.js    立體器材在投影機、筆電、手機上的瀏覽器實測
│  ├─ minify.js           部署時拿掉 JS／CSS 的註解與縮排（只在 Vercel 建置時改寫，版控裡的檔案不動）
│  └─ tests/              63 支自動化稽核
└─ js/
   ├─ site-config.js      正式網址、版本號
   ├─ safe.js             外部輸入的防線：網址片段、localStorage、匯入的存檔
   ├─ formula.js          公式排版：LaTeX → HTML 與純文字（實驗頁、題目、說明頁、學習單共用）
   ├─ app.js              導覽、搜尋、進度、主題、PWA
   ├─ teacher-stage.js    教師演示畫布、讀數列與右欄分頁
   ├─ search.js           搜尋：公式打不出上下標、人名的別種寫法、標題沒寫的說法（打開搜尋才下載）
   ├─ homework.js         老師派作業：選實驗、做連結、學生的作業清單（按了才下載）
   ├─ sim-core.js         模擬引擎：UI、canvas、繪圖、graph、動畫迴圈、墨色層
   ├─ sim-bench.js        模板式量測台：105 個實驗共用的外殼，和每個實驗的第二個物理量
   ├─ sim-insight.js      模型探測：量出實際的物理關係
   ├─ sim-tools.js        碼錶、量角器、尺
   ├─ sim-a11y.js         畫布的文字替代與 aria-live
   ├─ sim-3d.js           「立體器材／平面圖」切換：什麼時候下載、鏡位、解說、大讀數
   ├─ sim-path.js         自學版的四步：先猜、動手、看懂、練習，一次只看一步
   ├─ sim-quiz.js         量測題：把量到的關係變成題目
   ├─ practice.js         題目練習、答錯的題目幾天後回來、章節檢核（和題庫一起延遲載入）
   ├─ sim-tour.js         帶我做一遍：從探測結果排出這個實驗的步驟
   ├─ teacher-moments.js  教師節點、講解、鍵盤操作與簡報連結
   ├─ teacher-lesson.js   跨實驗備課、演示順序、分享與本機儲存
   ├─ teacher-index.js    備課清單開啟時才讀取的節點索引
   ├─ teacher-presets.js  能獨立套用的情境參數與講解
   ├─ sim-share.js        分享連結
   ├─ qr.js               QR code（分享、作業、學習單共用）
   ├─ sim-exam.js         考題站起來：考卷、黑板、逐項試給學生看（按下去才下載）
   ├─ exam-cards.js       考題講解的題目
   ├─ teaching-notes.js   各實驗的判讀、實驗流程與注意事項
   ├─ experiment-manifest.js       實驗 → 檔案對照（自動產生）
   ├─ *-curriculum.js     教材資料（概念、公式、學習重點）
   ├─ question-bank.js    題庫的共用部分：登記題目、每次數值都不同的計算題
   ├─ questions/          逐題寫的練習題，一個模組一個檔案（打開那個模組的實驗才下載）
   ├─ experiments/        26 個互動模擬註冊檔（226 個實驗分佈其中）
   ├─ lab3d/              立體器材：攝影棚（stage）、零件庫（parts）、16 個專用場景（scenes-*）、210 個連動模型（board-*）
   ├─ vendor/             別人寫的程式：three.js（只打包用得到的部分）
   └─ lab/                自訂實驗室：力學引擎、電路求解、光線追蹤、器材清單、介面
```

### 主要檔案

| 檔案 | 說明 |
| --- | --- |
| `js/site-config.js` | 正式網址、版本號。**改了 js/css 一定要更新版本號** |
| `js/sim-core.js` | 模擬引擎。UI 元件、canvas、繪圖、graph、動畫迴圈、時間控制列、主題感知的墨色層 |
| `js/sim-bench.js` | 105 個模板式量測台共用的外殼（`PL.bench`），以及它們的第二個物理量（`PL.second`，一行一個實驗：名稱、單位、公式、小數位） |
| `js/sim-insight.js` | 探測引擎。掃描滑桿與讀數，用對數迴歸求出冪次關係並以中文陳述 |
| `js/teaching-notes.js` | 各實驗的判讀文字、實體實驗流程與注意事項 |
| `js/questions/*.js` | 練習題。每題是 `[題目, [正解, 誘答, 誘答, 誘答], 解析, 提示, 種類, 公式]`，正解固定寫第一個，顯示時會換位置；改完跑 `bank-test` |
| `js/exam-cards.js` | 考題講解的題目。格式見 `docs/exam-cards.md`；改完跑 `build-manifest` 和 `exam-test` |
| `js/lab3d/scenes-*.js` | 立體場景。`scene("實驗 id", { question, answer, views, build })`；標籤與目錄由 `build-manifest` 自動掃描 |
| `js/formula.js` | 公式排版。`rich(latex)` 是畫面上的 HTML，`plain(latex)` 是純文字。課程用到新的 LaTeX 指令時在這裡補，`formula-text-test` 會告訴你缺哪一個 |
| `css/bench.css` | 立體器材、導覽、分享的樣式，和引擎一起載入，首頁不必先下載 |
| `js/experiments/*.js` | 互動模擬註冊檔。以 `PhysicsLab.register(id, def)` 註冊，id 必須與教材資料一致 |
| `tools/build-static.js` | 由課程資料產生靜態說明頁、學習單、sitemap 與 robots |
| `tools/build-lab-data.js` | 真的操作每個實驗，挑出最能說明規律的滑桿和讀數，記下取樣點與規律，給學習單用。**改了實驗的滑桿範圍或公式要重跑**，`worksheet-test` 會檢查有沒有過期 |
| `tools/build-ja.js` | 產生日文版 `ja/`。原始碼維持中文，依 `i18n/ja.json` 把看得到的字串換成日文 |
| `vercel.json` | 建置指令與快取標頭。`sw.js` 不快取、帶版本號的 js/css 快取一年 |
| `.github/workflows/deploy.yml` | 建置與測試檢查。**部署由 Vercel 負責，這裡不部署** |

---

## 模擬引擎概念

```mermaid
sequenceDiagram
    participant App as app.js
    participant Exp as 實驗檔
    participant Core as sim-core
    participant Hooks as 掛鉤
    App->>Exp: 延遲載入 js/experiments/*.js
    Exp->>Core: PhysicsLab.register(id, def)
    App->>Core: PL.get(id).build(root)
    Core->>Exp: def.build(root)
    Exp-->>Core: { stop, rerender }
    Core->>Hooks: onBuilt(context, api)
    Note over Hooks: 判讀・情境預設・觀察題・文字替代
    App->>App: 教師版 arrangeStage → fitStage
```

互動實驗透過 `PhysicsLab.register(id, definition)` 註冊：

```js
PhysicsLab.register("your-id", {
  build(root) {
    const L = PhysicsLab.ui.layout(root);
    const cv = PhysicsLab.canvas.create(L.canvasWrap, 0.6);

    const slider = PhysicsLab.ui.slider(L.controls, {
      label: "參數", min: 0, max: 10, value: 5, onInput: draw
    });
    const output = PhysicsLab.ui.readout(L.readouts, { label: "輸出", unit: "" });

    function draw() {
      cv.clear();
      PhysicsLab.draw.bg(cv);
      output.set(slider.get());
    }

    cv.onResize(draw);
    draw();
    return { stop() { cv.destroy(); }, rerender: draw };
  }
});
```

動態與直接操作（`sim-apparatus.js`）：

- `PhysicsLab.motion.clock(draw)`：給原本沒有時間軸的實驗一個時鐘，播放時每格呼叫 `draw(dt, t)`。
- `PhysicsLab.motion.flow(ctx, 折線, 已走距離, 選項)`：沿光路或導線流動的光點／電荷；`front: true` 只畫到波前。
- `PhysicsLab.motion.follower(初值, { omega, zeta })`：阻尼追隨器。參數改變後系統晃一晃再停在新平衡；暫停時直接跳到目標。
- `PhysicsLab.ui.handle(cv, { slider, label, toValue })`：畫布上的拖曳把手，在 `draw()` 裡呼叫 `handle.place(x, y)`。也可改傳 `onDrag`／`onRelease` 做「拉開再放手」。按下去數值不變（從把手現在的位置加上手指移動的量），圖上範圍太短的會自動放慢，`toValue` 只要照圖上的座標換算就好，不能有副作用；同一個動作要順便改另一根滑桿時用 `also: { slider, toValue }`。
- `PhysicsLab.motion.replay(cv, { loop, snapshot, restore, reset, redraw })`：一次性運動的「跑完就停、拖回起點重來」。`draw()` 裡呼叫 `rp.mark(x, y)` 回報物體位置，跑到終點時 `rp.end()`，重設時 `rp.clear()`。模板實驗的場景函式則用 `k.once(秒)` 與 `k.obj(x, y)`。

注意：`onInput: draw` 會把滑桿值當第一個參數傳進去，`draw` 若有 `dt` 參數，要寫成 `onInput: () => draw()`。`transport-test` 會檢查全站沒有靜態實驗。

可用的教學元件：`ui.verdict`（判定徽章）、`ui.derived`（衍生量卡）、`ui.causality`（因果面板）、`ui.procedure`（實驗流程與注意事項）、`ui.presets`（情境預設）、`ui.chartTabs`、`ui.magnifier`。

### 兩條容易踩的引擎規則

**不要自己做播放／暫停按鈕。** 引擎的時間控制列已經有播放、單步和速度，控制的就是你的 `PhysicsLab.loop`。實驗如果再維護自己的 `running` 旗標，就變成兩個開關要同時打開，時間控制列按了沒反應，學生也看不出問題在哪。單向觸發（「釋放」「開始」「發射」）則沒有問題。

**要被看見的東西用 `theme.pale()`，不要用 `theme.shade()`。** 這兩個是相反的：`pale()` 是與目前表面對比的墨色（深色主題給亮的、淺色給暗的），`shade()` 是比面板再凹一層的**表面**。拿 `shade()` 畫軌道、輪子、路面這類物件，跟實驗台底板的對比只有 1.01，等於沒畫。

---

## 新增實驗流程

```mermaid
flowchart LR
    A["課程資料<br/>新增一筆"] --> B["experiments/*.js<br/>同一個 id 註冊"]
    B --> C["build-manifest"]
    C --> D["bump-version --build"]
    D --> E["run-all"]
    E --> F["瀏覽器實際看過<br/>深色・淺色各一次"]
```

1. 在對應的課程資料檔新增一筆實驗資料，或呼叫 `PhysicsLabCurriculum.extendCatalog("來源名稱", { 模組ID: [實驗資料] })`。
2. 設定 `id`、`title`、`interactive`、`concept`、`formula`、`points`，並在 `js/exam-curriculum.js` 的 `SCOPES` 歸到一個考試範圍。
3. 在 `js/experiments/*.js` 用**同一個 id** 註冊模擬。
4. 在 `js/questions/<模組>.js` 用同一個 id 寫至少兩題（一題觀念、一題計算）；計算題在 `bank-test.js` 的 `CALC` 補一行算式。
5. 執行 `node tools/build-manifest.js` 更新對照表（關卡挑戰版會自動多出這一關）；新增 JS 檔要在 `index.html` 加 `<script>`，離線用的要同步更新 `sw.js` 的清單。
6. `node tools/bump-version.js --build`：換掉全站版本號（`site-config.js`、`sw.js`、每一頁的 `?v=`），並重建說明頁與日文版。
7. `node tools/tests/run-all.js`，然後**打開瀏覽器實際看過**。

### 幫實驗加立體器材

依各題建立的控制項順序，用同一個索引連結立體標示。專用場景的 `label` 選項接受 `axis: [index, position]`，其中 `position(value, state, world, original)` 回傳世界座標。一般器材呼叫 `k.adjust(label, at, index, stops)`，以 `[x, y, z, value]` 描述實際刻度。離散選項使用 `k.choose(label, at, index)`。共同設定與鎖定邏輯見 `PL.lessonParts`，不要從繪圖函式改變量測值。修改後可執行以下測試。

```sh
node tools/tests/lesson-board-test.js
node tools/lesson-grip-check.js http://127.0.0.1:8080/ chromium --all --phone --every --touch --cancel
node tools/lesson-grip-check.js http://127.0.0.1:8080/ja/ webkit --boards --cpu --phone --every --drag
node tools/lesson-grip-check.js http://127.0.0.1:8080/ chromium --teacher --all --drag
```

以下示範把模擬狀態交給專用場景的做法。

1. 在實驗的 `draw()` 最後加一行 `cv.state = { … }`，把場景需要的量（角度、位置、參數）交出來。
2. 在 `js/lab3d/scenes-*.js` 登記場景：

```js
scene("pendulum", {
  question: "擺長變成 4 倍，週期會變成幾倍？",      // 一進來先問的問題
  answer: "變成 2 倍。……",                          // 導覽最後一步揭曉
  views: [                                            // 鏡位；say 是切過去時說的那一句
    { id: "main", label: "全景", az: 30, el: 11, r: 90, at: [0, 19.5, 0] },
    { id: "side", label: "側面", az: 86, el: 4, r: 82, say: "從側面看，……" }
  ],
  build(k) {
    const { P, M, V, world, label, part } = k;        // P 零件、M 材質；零件庫裡有鐵架、導線、電源、電表、指南針……
    const bob = P.ball(1.55, M.steel()); world.add(bob);
    return {
      update(s) { bob.position.set(…); },             // s 就是 cv.state
      hero: s => ({ label: "週期 T", value: s.T, unit: "s" }),
      caption: s => (s.g < 2.6 ? "像在月球上：……" : "週期只看擺長和重力。……")
    };
  }
});
```

3. `node tools/build-manifest.js` 更新場景表，目錄、搜尋、說明頁的「立體」標籤就會出現。
4. `node tools/tests/scene3d-test.js`（把每根滑桿推到底，檢查位置有沒有算壞）、`node tools/scene3d-check.js`（在瀏覽器裡看標籤有沒有疊在一起）。

---

## 日文版（`ja/`）

網站右上角的「日本語」連到 `/ja/`。日文版不是另一份程式，而是 `tools/build-ja.js` 從中文原始碼產生的：
JS 的字串、HTML 的文字與 title／aria-label 等屬性，依 `i18n/ja.json` 換成日文，程式邏輯完全不動。
用語照日本高中教科書（物理基礎／物理），章節架構維持 108 課綱。

改了中文之後：

```bash
node tools/build-ja.js --todo    # 列出還沒翻的字串（含檔名、行號、那一行原始碼）→ i18n/ja-todo.json
# 把翻譯補進 i18n/ja.json（鍵是中文字串本身）
node tools/build-ja.js           # 重新產生 ja/
```

一句話被拆成好幾段接起來時（`"「" + label + "」調大"`），每一段各自翻，翻的時候要看那一行原始碼，讓接起來的日文語序是通的。
`ja-test.js` 會擋住三件事：有字串沒翻、`ja/` 沒有重新產生、日文寫成機器味（「〜しましょう」「ぜひ」「——」等）。

---

## 部署

```mermaid
flowchart LR
    push(["git push main"]) --> V["▲ Vercel<br/>build-manifest<br/>build-static<br/>build-ja<br/>verify-static<br/>minify"] --> L(["上線"])
    push --> GA["GitHub Actions<br/>重新建置＋全部測試<br/>檢查產物已提交"]
```

正式站在 **Vercel**，push 到 `main` 即自動部署。GitHub Pages 已停用。

快取策略、正式網址判定與自訂網域接法見 [DEPLOY.md](DEPLOY.md)。最重要的一條：`sw.js` 一定要設成不快取。Service Worker 本身就負責快取，它如果被快取住，新版就永遠裝不上去，使用者會一直卡在舊版，自己也沒辦法解決。

---

<a id="license"></a>

## 使用授權

原創教學內容與視覺素材採用 **CC BY-NC-SA 4.0**：可用於非商業教學、分享與改編，但須標示來源、連結授權並以相同方式分享。另提供科普推廣特別許可，老師、學生社團與創作者可以在公開文章、社群或含廣告分潤的平台中，以截圖、錄影與連結介紹本網站；不得把本站內容、鏡像站或改作包裝成付費服務。

完整條款見 [免費教育使用與推廣授權](https://senior-science.vercel.app/licensing.html) 與 [LICENSE.md](LICENSE.md)。

---

## 教學聲明

這是配合 108 課綱自己做的教學工具，模擬程式和文字都是原創。物理模型有經過簡化，部分數值主要用來說明概念，適合拿來理解現象、看趨勢、輔助學習，不能當作精密工程或正式科學計算的依據。
