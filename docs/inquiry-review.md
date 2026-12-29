# 分段探究逐題複核

這份表涵蓋 226 題、501 個階段。每題先取得實驗證據，再解最後的問題。每個實驗可另選量測及器材探索。每列的題名可進入實作。

## 如何讀表

- 操作數比較舊版與新版的教師示範，包含移動器材、點選元件和功能按鈕。保留讀數與換階段不計入。示範不一定是最短解。
- 每題以固定種子各跑 128 輪。在可用工具中等機率選擇，拖曳落點在整張圖上均勻取整數座標。達到階段條件時自動保留讀數並繼續，沒有額外的抽選機率或操作成本。無效操作也計次。
- 8 次與 24 次兩欄顯示在該操作上限內成功的輪數，均按舊 → 新排列。短測試容易偏向較長的題目，因此也採用 24 次觀察。結果只用於尋找容易碰巧過關的設計，無法代替學生試教。
- 同序列只比較拖曳、描線、圖上點按和功能鍵四種輸入順序，沒有把換題名、改按鍵名稱或換顏色視為玩法差異。兩題可以有相同的輸入順序，卻需要不同的物理判斷。僅就示範路徑，輸入順序由 152 種變為 158 種。

- 對準器材的測試只看新版。以標定後的滑軌或操作區抽取座標，最多重試五次沒有造成變化的操作。仍不參照範例答案。表中分別為 8 次和 24 次以內的成功輪數，兩者的全站加總為 17 與 249 輪，各測了 28,928 輪。

[舊版基準](https://github.com/Yu-0312/senior-science/tree/b0f5f6dcbb8ab636c4b02c86d3f613c8c42ba2dd) · [稽核程式](../tools/audit-inquiry.js)

以 Node 在專案目錄執行下列指令。把第一個參數換成舊版資料夾即可重跑基準。

```sh
node tools/audit-inquiry.js js/missions 8
node tools/audit-inquiry.js js/missions 24
node tools/audit-inquiry.js js/missions 24 --aimed
```

## 運動學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [001 畫出試車曲線](https://senior-science.vercel.app/missions.html#uniform-accel/studio) | 最初調整折線與取樣線，後來直接畫出新的速度歷程。逐秒檢查斜率，讓同面積和同加速度分開判斷。 | 2 | 6 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [002 雙塔合奏](https://senior-science.vercel.app/missions.html#freefall/studio) | 保留逐拍釋放的決策，新增每半秒的殘影。球碰地後即凍結落下時間，避免把等待時間當成自由落體。 | 2 | 10 → 10 | 0 → 0 | 1 → 1 | 0／2 |
| [003 穿窗進籃](https://senior-science.vercel.app/missions.html#projectile/studio) | 第一輪量初速造成的阻擋，第二輪直接操縱拋物線頂點，從高度和對稱軸反算可行速度。保留撞牆處與原軌跡供比較。 | 2 | 4 → 3 | 0 → 0 | 1 → 0 | 0／4 |
| [004 繞過沙洲](https://senior-science.vercel.app/missions.html#relative-motion/studio) | 保留受水流影響的兩段航路。第一段到哪裡會改變第二段可選的行進方向，中途還有實際障礙。 | 3 | 8 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [005 紙帶補點師](https://senior-science.vercel.app/missions.html#ticker-tape/studio) | 保留摺紙的中點迷思，任選一段便可進入重建。用速度與加速度控制整組打點位置，從仍可見的摺痕反證中點假設，再把下一拍外推到新光閘。示範操作次數不變。 | 2 | 4 → 3 | 0 → 0 | 0 → 0 | 0／1 |
| [006 校正雙旋鈕](https://senior-science.vercel.app/missions.html#measurement-error/studio) | 保留雙端校驗，每次換設定須重測兩端。它檢查整支量具的校正，與游標卡尺直接登錄讀值不同。 | 2 | 6 → 6 | 0 → 0 | 1 → 1 | 0／0 |
| [007 貨傘接力區](https://senior-science.vercel.app/missions.html#terminal-velocity/studio) | 取消每秒重複選收傘或開傘。先用定高試降估計阻力，再以開傘線分配快慢兩段距離。 | 2 | 8 → 5 | 0 → 0 | 3 → 3 | 1／4 |
| [008 定位舞台上的演員](https://senior-science.vercel.app/missions.html#motion-sensor/studio) | 第二輪不再亮出兩弧交點。學生必須避開等距測站，從推算和實測的來回時間定位。 | 2 | 5 → 4 | 0 → 0 | 0 → 0 | 0／6 |
| [009 提前送出煞車訊號](https://senior-science.vercel.app/missions.html#reaction-time/studio) | 保留發訊和實際減速間隔。學生控制的是駕駛決定的時機，煞車的延遲和減速度都不能直接修改。 | 2 | 7 → 7 | 0 → 0 | 3 → 3 | 0／1 |
| [010 行進間交棒](https://senior-science.vercel.app/missions.html#chase-and-meet/studio) | 在第一次超車時鎖定起跑間距，先找第二次相遇，再把兩次相遇合併成同速交棒。 | 2 | 6 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [011 藏在零點裡的直徑](https://senior-science.vercel.app/missions.html#vernier-micrometer/studio) | 用主尺與游標的刻線重合判讀兩個小數，再將零差從夾軸讀數扣回。不調整校正旋鈕。 | 2 | 7 → 7 | 0 → 0 | 0 → 0 | 0／1 |

## 牛頓運動定律與力

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [012 冰上搬運員](https://senior-science.vercel.app/missions.html#inertia/studio) | 保留前段的水平動量，學生改以冰橇上看到的速度拋球，同時比對球與冰橇的位置。和定點投籃的地面座標不同。 | 2 | 7 → 4 | 0 → 0 | 1 → 0 | 0／0 |
| [013 組裝推進車](https://senior-science.vercel.app/missions.html#newton2/studio) | 上版有輪按路徑。現在空車的推力直接帶到裝貨試驗，最後換成可調噴嘴，需同時滿足總出力與合力。 | 3 | 9 → 5 | 0 → 0 | 9 → 0 | 0／2 |
| [014 斜坡接平地](https://senior-science.vercel.app/missions.html#incline/studio) | 保留光滑斜坡和平地不同材質的分界。先比較墊面，再反推坡頂高度，只有放車後能量到停距。 | 2 | 6 → 6 | 1 → 1 | 1 → 1 | 0／5 |
| [015 不動的拔河](https://senior-science.vercel.app/missions.html#incline-applied-force/studio) | 第一張照片用沿板拉環測最小靜止拉力。第二張固定拉力，讓斜板轉過水平，要求同一大小、相反方向的靜摩擦。 | 2 | 6 → 4 | 0 → 0 | 1 → 0 | 1／2 |
| [016 從車上移砝碼](https://senior-science.vercel.app/missions.html#table-hanger/studio) | 保留系統總質量與起動門檻，換成移動式光電門。光電門只能讓小車提早或延後被量到，質量分配才會影響加速度。 | 2 | 7 → 4 | 2 → 0 | 9 → 0 | 0／1 |
| [017 繩鏈連續快照](https://senior-science.vercel.app/missions.html#rope-over-edge/studio) | 刪除三次拉繩鎖定的重複流程。快門時刻依實際加速度變化求出垂下長度，等長間隔不再等於等時間隔。 | 2 | 8 → 4 | 0 → 0 | 0 → 1 | 0／0 |
| [018 封條先破還是先滑](https://senior-science.vercel.app/missions.html#friction/studio) | 讓箱子保留上一輪的滑動狀態。滑動後把拉力調回靜摩擦上限，學生可直接接續調到等速。 | 3 | 7 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [019 看板承重測試](https://senior-science.vercel.app/missions.html#wall-friction/studio) | 把兩件展品留到下一階段，讓夾力的安全餘裕直接決定能否再掛一件。失手滑落才需重新架設。 | 2 | 7 → 5 | 0 → 0 | 0 → 0 | 0／1 |
| [020 三拍運貨](https://senior-science.vercel.app/missions.html#stacked-block-friction/studio) | 保留打滑和不打滑兩套等總衝量的起步法。學生要為最吃力的一拍作出預測，無法只求平均加速度。 | 3 | 10 → 10 | 0 → 0 | 0 → 0 | 0／0 |
| [021 拉起懸吊燈](https://senior-science.vercel.app/missions.html#two-rope-equilibrium/studio) | 由水平施工轉成垂直吊裝。掛點直接沿用，燈具高度改變兩側索力，無需再對稱移動掛點。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [022 雙段輸送交接](https://senior-science.vercel.app/missions.html#conveyor-friction/studio) | 首段判斷加速所需的摩擦方向和速度變化。第二段滑上慢帶，移動地面光閘觀察同步時刻，再依隨帶移動的原點配置磁貼。同步後仍同速，卻不能把更晚的讀數當作第一次同步。 | 2 | 8 → 5 | 0 → 0 | 0 → 0 | 0／2 |
| [023 換上有慣量的滑輪](https://senior-science.vercel.app/missions.html#atwood/studio) | 保留質量差最大的配置。換上有轉動慣量的滑輪後，學生以兩側受力及轉矩同時檢查預測，無須切換吊盤重試。 | 2 | 11 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [024 雙車互推攝影棚](https://senior-science.vercel.app/missions.html#newton3/studio) | 先用雙鏡頭同步測速，從行程比判斷密封配重。換強彈簧後既要重建同時刻的力，也要調整定距鏡頭架。只配到相同衝量而把力峰放錯時間不能通過，實際車位獨立於學生預測。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [025 鐘樓的三個墜子](https://senior-science.vercel.app/missions.html#torque-equilibrium/studio) | 保留掛出指定力矩的第一段。第二段同一支調節桿的兩個方向分別改變支點位置和支撐力，要求平移及轉動兩種平衡。加寬刻尺，無需額外操作就能分辨合力矩為零和靜力平衡。 | 2 | 5 → 4 | 0 → 0 | 5 → 0 | 0／3 |
| [026 三線定心](https://senior-science.vercel.app/missions.html#force-table/studio) | 從兩支獨立向量調節改為首尾相接的向量作圖。檢查折角對應的力和末端殘差，圓弧上有多個可行解。 | 2 | 4 → 3 | 0 → 0 | 0 → 0 | 0／0 |
| [027 稱出包裹的質量](https://senior-science.vercel.app/missions.html#hookes-law/studio) | 直接保留第一條校正刻線。這裡是以彈簧的伸長量推估未知量，不改變量具的倍率旋鈕。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 0／3 |
| [028 讓電梯停準一層](https://senior-science.vercel.app/missions.html#apparent-weight/studio) | 第一輪的增重與減重訊號帶入時間軸。改變兩段的持續時間，分別檢查末速和樓層位置。 | 2 | 5 → 4 | 0 → 0 | 3 → 0 | 0／2 |
| [029 雙路避震架](https://senior-science.vercel.app/missions.html#spring-series-parallel/studio) | 同一支架依序檢驗剛性旁路、兩列均分與偏載。換掉任一構件都會使舊校準失效。 | 3 | 11 → 11 | 0 → 0 | 0 → 0 | 0／0 |
| [030 三道同步衝線](https://senior-science.vercel.app/missions.html#rolling-motion/studio) | 最初調放行延遲並由終點相機取證，挑戰改為同刻出發，借由滾動距離抵銷轉動慣量的差異。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [031 斜拉艙蓋](https://senior-science.vercel.app/missions.html#lever-machine/studio) | 固定支點，讓學生改繩子的作用線。收繩時逐角檢查拉力和剩餘行程，能起步的配置仍可能卡在半途。 | 2 | 5 → 6 | 0 → 0 | 4 → 0 | 0／1 |
| [032 船塢穿繩工](https://senior-science.vercel.app/missions.html#pulley-system/studio) | 從點架子改成手畫實際穿繩路徑。程式沿線檢查每一輪的入口、外側和出口，承重繩段數須同時符合力與距離限制。 | 2 | 7 → 4 | 0 → 0 | 6 → 0 | 0／0 |
| [033 浮冰上的貨架](https://senior-science.vercel.app/missions.html#contact-pressure/studio) | 先在同厚冰面建立等壓對照，再讓兩腳的壓力上限不同。調整每片底板應落在哪一側，以及貨箱重心如何分配支持力。卡槽加寬，兩側受力和壓力分列。 | 2 | 6 → 5 | 0 → 0 | 3 → 0 | 1／7 |
| [034 淨空下的三角橋](https://senior-science.vercel.app/missions.html#truss-bridge/studio) | 先拆繫桿查看水平推力，再引入方向相反的兩次風載。抬高橋頂會減少繫桿張力，也讓風力的力臂變長。只要改動橋形，就須重新比較兩個風向。 | 2 | 5 → 6 | 1 → 0 | 3 → 0 | 0／0 |
| [035 捕捉第一毫米](https://senior-science.vercel.app/missions.html#incline-friction-coefficient/studio) | 直接保留粗測區間。兩端獨立更新，無須依照固定順序量角，直到相隔一度。 | 2 | 7 → 7 | 0 → 0 | 0 → 0 | 0／3 |

## 動量與碰撞

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [036 頻閃照片裡的碰撞](https://senior-science.vercel.app/missions.html#collision/studio) | 取消輪換三款保險桿的猜法。先從兩張同步底片求分離速率，再改用迎面而來的不等質量車，以動量和恢復係數分別驗證有方向的速度。 | 2 | 7 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [037 無煞車編組場](https://senior-science.vercel.app/missions.html#momentum-cons/studio) | 讓兩車裝貨並預測碰撞後的末速，再把一箱貨移到另一輛車。重新發車後改用同一條底尺預測損失的動能，檢查兩次碰撞的差別。 | 2 | 10 → 8 | 0 → 0 | 0 → 1 | 0／0 |
| [038 接住再回送](https://senior-science.vercel.app/missions.html#impulse/studio) | 先看相同推力能產生的末速。挑戰用定力手套保留一段零施力時間，必須同時檢驗這段的速度與最終速度。 | 2 | 4 → 4 | 0 → 0 | 0 → 1 | 0／1 |
| [039 兩袋一桿](https://senior-science.vercel.app/missions.html#collision2d/studio) | 第一輪操控偏心距和入射速率，挑戰改從實際球桿方向求球心接觸點，偏過頭會完全碰不到。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [040 太空艙分批卸貨](https://senior-science.vercel.app/missions.html#recoil/studio) | 由分別點貨包改為沿線段偵測經過的包裹，依先後計算剩餘動量。途中誤碰另一包也會改變峰值。 | 2 | 6 → 3 | 0 → 0 | 1 → 0 | 0／1 |
| [041 兩道測速閘](https://senior-science.vercel.app/missions.html#ballistic-pendulum/studio) | 第一輪由旗高放擺，第二輪旗高鎖定，改成從盒中挑選入射質量。碰撞的動量守恆和擺升的能量守恆分開用。 | 2 | 6 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [042 無人機吊運板](https://senior-science.vercel.app/missions.html#center-of-mass/studio) | 第一輪留下的偏心配置不重設。只能用外加配重平衡，選 1 kg 或 2 kg 各有一個有效解。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 0／1 |
| [043 重塑推力脈衝](https://senior-science.vercel.app/missions.html#force-time-profile/studio) | 把第一輪的三角脈衝拆成一秒一段，每次在兩根銷釘間轉移推力。比較中段和兩側對前兩秒衝量的不同貢獻，同時保留總衝量與峰值限制。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 0／3 |
| [044 精密交會點火](https://senior-science.vercel.app/missions.html#rocket-equation/studio) | 先在相同的推進劑總量下交換快慢噴嘴順序。再把一噸快排氣當作連續區間，和掉頭時機獨立配置，同時考慮轉向速率與最終殘速。允許多種可行安排。 | 2 | 6 → 6 | 1 → 0 | 6 → 0 | 0／3 |
| [045 空桶也有重量](https://senior-science.vercel.app/missions.html#multistage-rocket/studio) | 保留空桶與提前分離兩種失敗對照。改為設定實際分離時機與二級保留量，以兩段速度增量分辨原因。 | 3 | 7 → 7 | 0 → 0 | 7 → 1 | 0／0 |
| [046 水量與氣室](https://senior-science.vercel.app/missions.html#water-rocket/studio) | 用兩個相鄰水位找淨力轉向，第二段鎖定調壓閥並以噴口實測排空時間。延續首筆量測後，學生必須同時調節水量與調壓閥，對照流量、起始淨力和噴水時間。四組可行設定都必須經過試放，單獨掃水位或表壓無效。 | 3 | 7 → 7 | 0 → 0 | 7 → 0 | 0／0 |
| [047 壓潰試驗台](https://senior-science.vercel.app/missions.html#crumple-zone/studio) | 從更換三塊材料改為控制液壓缸何時切換阻力。壓縮 20 cm 的剩餘動能和完全煞停的深度分別檢查，無法只湊足總容量。 | 3 | 13 → 8 | 0 → 0 | 0 → 0 | 0／2 |
| [048 冰場雙人接力](https://senior-science.vercel.app/missions.html#skateboard-push/studio) | 互推後保留滑手位置和動量，互拉時積分等加速度和滑行位移。除了回程速率還要同時對準交棒點。 | 2 | 4 → 3 | 1 → 0 | 4 → 0 | 0／3 |

## 功與能量

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [049 牽引機換檔](https://senior-science.vercel.app/missions.html#work-power/studio) | 無段變速先找全線最低牽引力，改用三段排檔後，畫線必須逐區依序穿過實際檔位，分辨空檔、失速與超時。 | 2 | 6 → 2 | 0 → 0 | 2 → 0 | 0／0 |
| [050 設置緩停區](https://senior-science.vercel.app/missions.html#work-energy/studio) | 讓兩車從相反方向分次試車，分別記錄中央動能與停車位置。兩端起算的第五片煞車材負責不同停點，原有一路往右刷的配置無法通過。單筆可以完成，也能再刷一格修補，保留四種配置。 | 2 | 5 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [051 發電輪裝在哪裡？](https://senior-science.vercel.app/missions.html#energy-track/studio) | 原來過峰合格就必然通過谷底。改用限速接合的發電輪，選安裝座和回收量。移過光閘可改變谷底讀數而不改變過峰速率。 | 2 | 4 → 5 | 0 → 1 | 1 → 0 | 0／3 |
| [052 彈簧投遞管](https://senior-science.vercel.app/missions.html#potential/studio) | 先將壓縮起點和原長線對照，接著沿用壓縮量，夾住部分彈簧並用光閘取樣。只有到達光閘才記錄當下的動能比例，碰到目標高度本身無法證明能量分配。 | 2 | 5 → 6 | 0 → 0 | 0 → 0 | 0／1 |
| [053 兩條貨運山徑](https://senior-science.vercel.app/missions.html#conservative/studio) | 原先輪點兩條現成路線就能過關。現在量出學生所畫折線的真實弧長，反推需要的路程，無須固定走法。 | 2 | 8 → 4 | 0 → 0 | 10 → 0 | 0／0 |
| [054 抵銷橫移的功](https://senior-science.vercel.app/missions.html#work-angle/studio) | 先讓兩段拉力各自不做功，再改用方向固定的力。翻折軌道交換相鄰兩段的作功次序，終點位移不變，途中累積功卻有不同峰值。 | 2 | 4 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [055 卸貨月台排程](https://senior-science.vercel.app/missions.html#power-lab/studio) | 第一輪把取樣線放在重疊區。挑戰改由功率上限自動排程，過低會有貨物無法起運，過高則兩梯同時工作。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [056 熱變色跑道](https://senior-science.vercel.app/missions.html#friction-thermal/studio) | 轉移貼片時粗糙程度總量守恆，探頭按所在位置回報該段的摩擦功。分配熱量後仍要從部分路程推斷熱量。 | 2 | 9 → 7 | 0 → 0 | 5 → 1 | 0／0 |
| [057 救援燈的分流器](https://senior-science.vercel.app/missions.html#energy-forms/studio) | 從輸入分配改為實際吊重與照明需求的逆推。兩種工作共用同一顆電池，必須兼顧廢熱和供電能力。 | 2 | 4 → 4 | 0 → 0 | 3 → 0 | 0／0 |
| [058 井口捲揚](https://senior-science.vercel.app/missions.html#simple-machine-efficiency/studio) | 不再連按搖柄。用實際指針掃過的角度積分輸入功，沿圓周繞行一次量效率，再決定自動運轉圈數。 | 2 | 10 → 3 | 0 → 0 | 1 → 0 | 0／1 |
| [059 水庫早晚兩班](https://senior-science.vercel.app/missions.html#hydroelectric-power/studio) | 首段要求同水量但早班功率三倍。沿用兩班流量和時長，把晚班淨水頭由 10 m 降到 8 m。學生須改排班與兩閘流量，保住尖峰供電和備用水。三種可行調度分屬兩種班長，帳面超額會顯示缺水。 | 2 | 5 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [060 岬角風機迎風試驗](https://senior-science.vercel.app/missions.html#wind-turbine/studio) | 由單一風向最大輸出改為評估兩種變動風況。只有同一偏航設定的兩筆讀數才能判斷最差輸出。 | 2 | 4 → 5 | 0 → 0 | 0 → 0 | 0／1 |
| [061 最矮的迴圈出發台](https://senior-science.vercel.app/missions.html#loop-track/studio) | 半徑沿用學習階段的設計。從底部到頂部連續掃過六個角度，依各點的速率與重力分量推算支持力。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 0／0 |

## 圓周運動與萬有引力

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [062 替頻閃照補箭頭](https://senior-science.vercel.app/missions.html#circular/studio) | 沿用首次作出的兩支正確切線，平移到相同起點，讓學生從箭頭相減讀出速度變化，沒有再畫反向轉盤。 | 2 | 5 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [063 把墊圈懸在刻線](https://senior-science.vercel.app/missions.html#centripetal/studio) | 重量不足時不加砝碼，保留實驗配置，改調切線速率和初速方向。徑向誤差與向心力不足有各自的回饋。 | 2 | 7 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [064 鬆繩送球](https://senior-science.vercel.app/missions.html#angular-momentum/studio) | 保留首次釋放時的切線與落點，依一秒後的偏差調收繩量。收繩同時改變放球點和離開時速率。 | 2 | 8 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [065 轉盤指針急停](https://senior-science.vercel.app/missions.html#rotation/studio) | 第一輪用逐拍力矩累積轉角。第二輪定位實際觸發角，圖中保留制動距離，便於比較觸發處與停止處。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 1／2 |
| [066 繩索的兩個極限](https://senior-science.vercel.app/missions.html#vertical-circle/studio) | 先找到剛好不鬆的臨界速度，接著導入發射器的速率波動。低端與高端受不同條件限制，須量測兩端。 | 2 | 4 → 4 | 0 → 0 | 0 → 1 | 0／1 |
| [067 相接的兩處彎道](https://senior-science.vercel.app/missions.html#banked-curve/studio) | 兩段坡角校準後固定路面，換成速率與制動距離的工程設計，兩處誤差指出可能的失誤位置。 | 2 | 4 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [068 偏心飛輪的雙滑臂](https://senior-science.vercel.app/missions.html#rotation-dynamics/studio) | 原本移到對徑孔，轉動慣量便自動達標。現在套筒沿槽滑動，另一臂可轉向和伸縮。多組半徑都能消除偏心，通電才能比較實際角速度。 | 3 | 6 → 7 | 1 → 0 | 5 → 0 | 0／0 |
| [069 反向量測微小扭角](https://senior-science.vercel.app/missions.html#cavendish-balance/studio) | 保留雙向扭秤讀值，直接用同一份量測辨認訊號和儀器偏移，省去重複記錄。 | 2 | 8 → 5 | 0 → 0 | 0 → 1 | 0／5 |
| [070 彗星雙閘門](https://senior-science.vercel.app/missions.html#kepler-orbits/studio) | 保留固定時間取點，從調整兩端距離改成鎖住長軸移動焦點。學生沿橢圓剪出另一段曝光，並比較掃過面積、兩端速率和曝光時間，兩段弧形看起來相同並不夠。 | 2 | 4 → 4 | 0 → 0 | 1 → 0 | 0／3 |
| [071 雙脈衝換軌](https://senior-science.vercel.app/missions.html#satellite-orbit/studio) | 把兩次換軌串成一趟飛行，從實測遠地點接續出發。保留滑行到遠地點才准許補速的物理條件。 | 2 | 6 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [072 旋轉傘穿光環](https://senior-science.vercel.app/missions.html#conical-pendulum/studio) | 保留原軌道作參照，馬達轉速改變後，學生分別移動懸點和調節繩長，辨認哪一個因素決定水平半徑。 | 2 | 6 → 5 | 0 → 0 | 5 → 0 | 0／2 |

## 簡諧運動

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [073 磁扣釋放器](https://senior-science.vercel.app/missions.html#spring/studio) | 釋放後能看見台車振動，並保留重車的伸長刻線，換車時可直接試原來的設定。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [074 擺鐘的兩張門票](https://senior-science.vercel.app/missions.html#pendulum/studio) | 保留半週與全週打票節奏。讀數同步本刻方向與票面，分開核對間隔和指定方向，轉到側面也能辨識向左整週錯票。 | 2 | 12 → 13 | 0 → 0 | 0 → 0 | 0／0 |
| [075 縫合相空間軌道](https://senior-science.vercel.app/missions.html#shm-energy/studio) | 現在要求沿圓弧通過中間相位，光跳到終點無法表示守恆的路徑。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [076 阻尼器的兩次制動](https://senior-science.vercel.app/missions.html#damped-oscillation/studio) | 接續前次的制動開關與預測。移動制動時機，不必從空白的時間表重排。 | 3 | 9 → 9 | 0 → 0 | 0 → 0 | 0／0 |
| [077 鞦韆的定向推手](https://senior-science.vercel.app/missions.html#resonance/studio) | 取消左右二選一。由手推幅度與方向決定每次的衝量，要求淨手推衝量與總功呈現不同結果。 | 2 | 5 → 5 | 2 → 0 | 22 → 0 | 0／1 |
| [078 只留下反相模態](https://senior-science.vercel.app/missions.html#coupled-oscillators/studio) | 從兩車各自對數值改為利用機械連動選出模態。釋放後可觀察質心和彈簧長度，畫面以慢動作顯示。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 0／4 |
| [079 可倒轉的擺尺](https://senior-science.vercel.app/missions.html#physical-pendulum/studio) | 保留倒轉刀口與獨立的五次計時，刀口移動只會使相應一側的紀錄失效。 | 2 | 10 → 10 | 0 → 0 | 0 → 0 | 0／0 |
| [080 扭擺配平盤](https://senior-science.vercel.app/missions.html#torsion-pendulum/studio) | 保留兩種不同的質量。靜態平衡只排除一個自由度，還須用轉動慣量選扭絲。 | 2 | 6 → 6 | 0 → 0 | 0 → 0 | 1／2 |
| [081 重組相位箭頭](https://senior-science.vercel.app/missions.html#resonance-phase-lag/studio) | 改用有時間軸的雙訊號盤。兩個樣本給出符號和量值，學生從缺失的相位反推波形。 | 2 | 4 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [082 遮罩裡的球心](https://senior-science.vercel.app/missions.html#pendulum-measure-g/studio) | 自由選擇兩個繩長，由週期平方差求出 g。用同一修正量預測兩次實驗的擺長，再用第三種繩長測試節拍。量尺或繩長移動後須重新計時。 | 2 | 7 → 7 | 0 → 0 | 0 → 0 | 0／5 |
| [083 彈簧回零試驗](https://senior-science.vercel.app/missions.html#spring-measure-k/studio) | 和胡克定律的等距外推分開。新試片逐級加卸載，測得永久伸長後選可逆上限，再用同批雙彈簧核對未知重量。 | 2 | 9 → 6 | 0 → 0 | 0 → 0 | 0／0 |

## 流體與熱學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [084 雙浮筒裝貨](https://senior-science.vercel.app/missions.html#buoyancy/studio) | 用不同截面積的浮筒，兩種偏載都能進入挑戰，但所需的移貨方向及質量不同。把總貨量平分會留下可測的水位差。 | 2 | 8 → 4 | 0 → 0 | 3 → 1 | 0／4 |
| [085 排水杯接力](https://senior-science.vercel.app/missions.html#spring-scale-buoyancy/studio) | 升回方塊後，水杯會因為溢水量而出現較低的液面，秤上的收集歷史仍保留。 | 2 | 5 → 5 | 0 → 0 | 1 → 1 | 0／1 |
| [086 接回流速計](https://senior-science.vercel.app/missions.html#bernoulli/studio) | 讓正負軟管保留在測點上，學生改接測孔並親自設定速度表，區分停滯壓力、靜壓和動壓。 | 3 | 6 → 6 | 0 → 0 | 17 → 0 | 0／0 |
| [087 粒子的壓力預算](https://senior-science.vercel.app/missions.html#gas/studio) | 第一次分配後鎖住閘門，只能改分子熱運動，排除同時換粒子數的干擾。 | 2 | 9 → 5 | 0 → 0 | 1 → 3 | 0／1 |
| [088 兩站活塞行程](https://senior-science.vercel.app/missions.html#gas-laws/studio) | 去除正解才有反應的登記鍵，改用真實插銷位置鎖定體積。插錯仍會記錄當時的壓力，可以退出重試。 | 2 | 5 → 4 | 0 → 0 | 6 → 2 | 0／0 |
| [089 把暖石的餘熱用兩次](https://senior-science.vercel.app/missions.html#heat/studio) | 用熱容量校準、分次接觸與四端交換三種判斷取代兩次相同的同步按鍵。先後順序改變各自末溫，兩條合理交換路徑都能滿足要求。 | 3 | 7 → 8 | 0 → 0 | 1 → 0 | 0／4 |
| [090 氣缸畫出的迴圈](https://senior-science.vercel.app/missions.html#thermo1/studio) | 取消四顆方向鍵。沿軌跡逐段累計有號作功，路徑可一次閉合或分段連接，並容許不同長寬。 | 2 | 8 → 2 | 0 → 0 | 1 → 0 | 0／0 |
| [091 拉索控制的洩洪閘](https://senior-science.vercel.app/missions.html#hydrostatic-pressure/studio) | 水壓與作用高度會一起改變，一端由底鉸鏈固定。以脫扣水深驗證掛點選擇，不再重演兩個力調到平衡。 | 2 | 4 → 5 | 1 → 0 | 1 → 0 | 0／1 |
| [092 熔化到一半](https://senior-science.vercel.app/missions.html#phase-change/studio) | 不預先指定升溫需幾焦耳，學生需辨認首次達到熔點的位置。保留初次熔化量，再依定功率安排後續供熱。 | 2 | 7 → 4 | 0 → 0 | 3 → 0 | 1／3 |
| [093 查漏與窗面結露](https://senior-science.vercel.app/missions.html#heat-transfer/studio) | 以室內窗面熱像找出局部熱橋，再從同溫差校準附加熱阻。寒流時兩窗面臨不同室外溫度，需協調暖氣和隔熱板，僅把熱阻分均無法同時省能與防結露。 | 3 | 9 → 7 | 0 → 0 | 2 → 0 | 0／0 |
| [094 拼接雙材質伸縮梁](https://senior-science.vercel.app/missions.html#thermal-expansion/studio) | 先比較達到同一伸長量所需的兩種溫升，再用兩筆校準數據設計雙材梁。接頭控制總伸長，錨座分配左右伸長，超量只以紅色示意自由伸長投影。 | 2 | 4 → 5 | 2 → 0 | 23 → 0 | 0／1 |
| [095 縮尺水管的相似流](https://senior-science.vercel.app/missions.html#viscosity-reynolds/studio) | 保留 A 管實測作校準。第二步鎖定 B 管，只改流速，避免把換管重新量成另一組條件。 | 2 | 7 → 5 | 0 → 0 | 1 → 1 | 1／6 |
| [096 液壓千斤頂的回程](https://senior-science.vercel.app/missions.html#continuity-hydraulic/studio) | 改為手動推拉。拉回時有實際流量，保留滿行程和隔離補液紀錄，最後一趟須計算部分行程。 | 2 | 7 → 7 | 1 → 0 | 25 → 0 | 0／0 |
| [097 用配重倒轉熱機](https://senior-science.vercel.app/missions.html#heat-engine-principle/studio) | 改用完整理想可逆循環與同一個配重儲能。學生從能量差預測終點，再同時用位能差和熱量比選擇反轉行程與熱庫，替代重複吸熱和排熱按鍵。 | 2 | 8 → 6 | 0 → 0 | 2 → 0 | 0／1 |
| [098 壓住浮起的試片](https://senior-science.vercel.app/missions.html#density-lab/studio) | 保留只放沉子的液面刻度和照片，讓綁上浮片後的排水差有可重現的對照。 | 2 | 8 → 6 | 0 → 0 | 1 → 1 | 0／3 |
| [099 手動抽氣罩](https://senior-science.vercel.app/missions.html#atmospheric-pressure/studio) | 第一輪觀察固定載荷下安全扣是否受力。第二輪不顯示極限值，學生由不同拉力試驗找出承載力與最少抽氣次數。 | 2 | 11 → 9 | 0 → 0 | 4 → 1 | 0／0 |
| [100 肥皂膜的滑桿](https://senior-science.vercel.app/missions.html#surface-tension/studio) | 桿必須達到力平衡才可滑動。保留前次砝碼與膜寬，對照接觸長度和新增面積的作用。 | 2 | 5 → 4 | 0 → 0 | 2 → 1 | 0／0 |
| [101 不能倒掉的水](https://senior-science.vercel.app/missions.html#calorimetry-mixing/studio) | 淘汰交替按冷熱水按鍵。隔板同時限制兩槽可用質量，學生必須在放水前把原杯水算進去。 | 2 | 8 → 4 | 1 → 1 | 15 → 2 | 1／3 |
| [102 讓兩邊的水面復位](https://senior-science.vercel.app/missions.html#u-tube-manometer/studio) | 沿用加入油柱後的真實壓差，不直接告知油密度。平衡只提供一筆壓力證據，還要換算出密度。 | 2 | 4 → 4 | 3 → 0 | 17 → 0 | 0／2 |
| [103 量熱器的公平比較](https://senior-science.vercel.app/missions.html#metal-specific-heat/studio) | 第一次等溫升的兩金屬保留讀數。後續只換 B，讓 A 的加熱紀錄作為對照。 | 2 | 7 → 6 | 0 → 0 | 2 → 3 | 0／3 |
| [104 修復熱接點](https://senior-science.vercel.app/missions.html#heat-conduction/studio) | 原本只能依序填滿，現在可對調相鄰棒段。交換會清除舊測值，兩個接點都要獨立量測。 | 2 | 6 → 8 | 0 → 0 | 3 → 2 | 0／0 |
| [105 冷卻接力賽](https://senior-science.vercel.app/missions.html#newton-cooling/studio) | 保留相同末溫的兩條冷卻曲線。最後要讓樣本進第二浴前已達該浴溫度，這一步沒有熱流。 | 3 | 9 → 9 | 0 → 0 | 1 → 1 | 0／0 |
| [106 四行程配氣正時台](https://senior-science.vercel.app/missions.html#four-stroke-engine/studio) | 舊版錯誤時按鈕無效，可以逐鍵試通。改為機械傳動比與整組正時排程；試車直接停在最早出錯的行程，也能用檢查尺比較兩次上止點。 | 2 | 11 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [107 載玻片上的足跡](https://senior-science.vercel.app/missions.html#brownian-diffusion/studio) | 固定粒子的判定改為逐幀計算殘差。重看同一段錄影時可省略中間影格，兩檔取樣得到不同的最長路程，位移平方和擴散預測卻不變。兩種觀察都能完成挑戰。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 0／1 |

## 波動與聲音

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [108 逐格搬運波峰](https://senior-science.vercel.app/missions.html#wave-types/studio) | 先追一個峰，再由軌跡和固定導軌的交點讀取半格位移。越出振幅會標出失誤，成功後以完整波形對照取樣。 | 2 | 6 → 3 | 0 → 0 | 0 → 1 | 0／0 |
| [109 攔截雙峰脈衝](https://senior-science.vercel.app/missions.html#superposition/studio) | 不再把兩條靜止曲線拖到一處。改成相向運動的雙峰波包，學生設定拍照時刻及有號振幅。 | 2 | 5 → 6 | 0 → 0 | 1 → 0 | 0／0 |
| [110 把兩個頻率分開](https://senior-science.vercel.app/missions.html#standing-wave/studio) | 非接觸探頭能交錯移動，先量波腹到相鄰波節的間隔，再於原位切換兩種頻率。分別檢查兩支探頭的實測振幅，排除兩個模態都太弱的位置。 | 2 | 8 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [111 相鄰波前的間距](https://senior-science.vercel.app/missions.html#doppler/studio) | 保留三個不同發射位置的波前，兩段波距要一致才能證明是等速逼近。 | 2 | 7 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [112 拍音校時器](https://senior-science.vercel.app/missions.html#beats/studio) | 第二段沿用第一個響度峰的位置，只改變另一標記就能交叉驗證拍頻。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [113 風琴管的改裝](https://senior-science.vercel.app/missions.html#resonance-tube/studio) | 從調頻找相容的管蓋改為同時量測位移與壓力模態，選最靠近開口的壓力腹，和調水位測聲速區隔。 | 2 | 6 → 10 | 0 → 0 | 0 → 0 | 0／0 |
| [114 送回一個波谷](https://senior-science.vercel.app/missions.html#reflection-boundary/studio) | 仍以先右後左的兩次反射作為證據。保留中途的符號，光看到最後一個波谷未必符合指定路徑。 | 2 | 7 → 7 | 0 → 0 | 2 → 2 | 0／4 |
| [115 廣場雙擴音機](https://senior-science.vercel.app/missions.html#sound-intensity/studio) | 保留廣場上兩台音箱的位置。移動其中一台只會使該台先前的單獨讀數失效。 | 2 | 7 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [116 量筒裡的兩次轟鳴](https://senior-science.vercel.app/missions.html#air-column-resonance/studio) | 把只在正解才能刻下標記的按鍵改成任意刻線。掃描軌跡決定可見曲線，越過第二峰才有峰後下降的證據。 | 2 | 7 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [117 雙弦脈衝計時台](https://senior-science.vercel.app/missions.html#string-wave-speed/studio) | 保留原本兩弦同步配張力的核心。前段改量同時間傳播的距離，後段用分配桿一次轉移掛碼。兩個視圖按同一時刻顯示峰位，修正到站後燈號不一致。 | 2 | 6 → 6 | 1 → 0 | 20 → 0 | 0／1 |
| [118 重建音色指紋](https://senior-science.vercel.app/missions.html#sound-properties/studio) | 取消輪選諧波，改為三路可同時混合且可反相的推桿。先處理單一誤差，再從多個疊加成分反推音色。 | 2 | 5 → 4 | 0 → 0 | 14 → 0 | 0／0 |
| [119 只接收兩層回聲](https://senior-science.vercel.app/missions.html#echo-ultrasound/studio) | 保留校準聲速和時間窗，從標準層前移到兩個目標層，移動過程同時呈現深度與時間尺度。 | 2 | 8 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [120 雙頻振動台](https://senior-science.vercel.app/missions.html#seismic-waves/studio) | 保留裝好的阻尼器，再改樓板剛度。先後兩個頻率都須通過，不能只消除一個共振峰。 | 3 | 10 → 9 | 0 → 0 | 0 → 1 | 0／0 |
| [121 從初至波找震央](https://senior-science.vercel.app/missions.html#seismic-triangulation/studio) | 捨棄先插錯旗再開站的流程。三份不同波形都有初至判讀，D 站只在預測後提供獨立波形，不能只憑距離解題。 | 2 | 7 → 11 | 0 → 0 | 0 → 0 | 0／0 |
| [122 用拾音器刪掉泛音](https://senior-science.vercel.app/missions.html#string-harmonic-spectrum/studio) | 保留三種獨立頻譜來源。激發和感應位置雖都能消音，須用各自的節點證據來解釋。 | 3 | 7 → 7 | 0 → 0 | 0 → 0 | 0／1 |
| [123 兩個音高的隔音牆](https://senior-science.vercel.app/missions.html#noise-barrier/studio) | 直達線被遮住後還要比較兩個音調的 Δ/λ。先把曲折路徑拉緊，接著保留牆板堆疊機制，依兩方最短繞路調整位置。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [124 共鳴紀錄缺了一峰](https://senior-science.vercel.app/missions.html#resonance-tube-sound-speed/studio) | 把量水柱的位置題改成混頻紀錄重建。用兩個頻率的已知峰距估聲速、反推共同管口修正，再把實際活塞移到漏記長度驗證。 | 2 | 6 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [125 在淺水區畫出下一道波峰](https://senior-science.vercel.app/missions.html#ripple-tank/studio) | 改用惠更斯作圖。先從同一時刻的兩水道取得行程，再由淺水子波與下一個入射點作切線，能分辨畫的是傳播方向或波前。 | 2 | 4 → 3 | 0 → 0 | 0 → 0 | 0／2 |
| [126 在兩喇叭間排座位](https://senior-science.vercel.app/missions.html#sound-interference/studio) | 保留第一次的兩個席位。反相前移走收音器不能證明同一席位的強弱互換，還須找到下一個節點。 | 2 | 5 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [127 找出漏進鐘罩的聲音](https://senior-science.vercel.app/missions.html#sound-vacuum/studio) | 以同一氣壓和同一鐘罩拆裝隔振墊，比較結果後直接繼續抽氣，避免重建相同氣壓。 | 3 | 9 → 8 | 0 → 0 | 0 → 0 | 0／1 |

## 光學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [128 折射接力](https://senior-science.vercel.app/missions.html#snell/studio) | 先在水中追蹤光點，換玻璃後由目標回推。實際檢查折線有沒有通過界面入射點，也要求正向光束回驗。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [129 把虛像描在鏡後](https://senior-science.vercel.app/missions.html#mirror/studio) | 畫線檢查的是鏡後的反向延長。交會容差放寬，同時要求整段延長線與反射方向一致。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [130 投影幕上的倒字](https://senior-science.vercel.app/missions.html#lens/studio) | 屏幕和字卡都可獨立移動。投影清晰時才看見方向，旋轉字卡能觀察不同角度的 F 在幕上如何反轉。 | 2 | 4 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [131 光具座的雙重曝光](https://senior-science.vercel.app/missions.html#lens-displacement/studio) | 第一張清晰照片可直接沿用，第二張完成才出現焦距估測，不再讓程式代算答案。 | 2 | 7 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [132 暗房裡的第三張底片](https://senior-science.vercel.app/missions.html#double-slit/studio) | 舊題與聲音干涉都靠兩支探頭和半週相移。現在先在底片上校距，再分辨平移和縮距，最後在曝光之前預測合成效果。 | 3 | 5 → 6 | 0 → 0 | 0 → 0 | 0／6 |
| [133 圈出完整中央亮帶](https://senior-science.vercel.app/missions.html#diffraction/studio) | 先校準單邊讀數，後半改成一次連續左右掃描。軌跡兩側的最遠位置都要對到暗紋。 | 2 | 4 → 3 | 0 → 0 | 0 → 0 | 0／0 |
| [134 逐片轉動偏振方向](https://senior-science.vercel.app/missions.html#polarization/studio) | 以直接轉軸取代反覆按鍵，保留單片測試後的角度，讓分散方向改變造成的效果更容易比較。 | 3 | 15 → 5 | 0 → 0 | 1 → 0 | 0／0 |
| [135 光譜雙狹縫](https://senior-science.vercel.app/missions.html#dispersion/studio) | 兩塊擋板可分開移動。先在入射譜線可見的條件下辨識邊界，再換稜鏡並遮住入口，只能從出射區取證。 | 2 | 5 → 4 | 0 → 0 | 7 → 0 | 0／0 |
| [136 紅光的界線與紫光的二級譜線](https://senior-science.vercel.app/missions.html#grating/studio) | 沿弧記錄兩色的一級光，再用光程差核對終點的級次。虛線和空心圈區分掠射界線與射向前方的譜線。 | 2 | 5 → 4 | 0 → 0 | 1 → 0 | 0／1 |
| [137 水位警報器的暗與亮](https://senior-science.vercel.app/missions.html#critical-angle/studio) | 由水中轉向與全反射的操作，進入可注水的水位警報器。直接計算非偏振光的反射率，分辨漏接、真正全反射及透射率不足。乾濕測量順序可互換，接受所有達標角度。 | 3 | 4 → 6 | 0 → 0 | 0 → 0 | 0／1 |
| [138 雙板平移補償](https://senior-science.vercel.app/missions.html#refraction-slab/studio) | 讓第二片轉向與前一步的厚度都保留。過度補償後更換玻璃，觀察是方向、厚度還是材料造成剩餘偏移。 | 3 | 7 → 5 | 0 → 0 | 0 → 0 | 0／3 |
| [139 讓望遠鏡對焦星點](https://senior-science.vercel.app/missions.html#optical-instruments/studio) | 對焦後分劃尺會呈現雙星間距，學生須同時驗證平行光和預期角放大，與擴束鏡的光束直徑分開。 | 2 | 5 → 7 | 0 → 0 | 3 → 0 | 0／4 |
| [140 把反光壓到一半](https://senior-science.vercel.app/missions.html#malus-law/studio) | 從第一次的連動狀態拆開兩個檢偏片，在各自不同的入射偏振方向下比較透光率。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 0／1 |
| [141 替兩批鍍膜換色](https://senior-science.vercel.app/missions.html#thin-film/studio) | 保留楔膜和雙色光度計。把只調參考光歸零改成辨認暗紋級次，再用旋轉擋片、鍍膜時間和蒸鍍後的實測反射檢驗推算。 | 2 | 8 → 5 | 0 → 0 | 0 → 2 | 0／3 |
| [142 齒輪的暗與亮](https://senior-science.vercel.app/missions.html#fizeau-light-speed/studio) | 固定轉速，以往返距離和齒距共同決定回光，學生要排除距離不合的齒輪。 | 2 | 7 → 3 | 0 → 0 | 0 → 0 | 0／0 |
| [143 針孔相機的取景框](https://senior-science.vercel.app/missions.html#shadow-pinhole/studio) | 先校正孔高，換物後只顯示箭尾光線，學生必須親自預測另一端的路徑和像距。 | 2 | 4 → 3 | 0 → 0 | 0 → 0 | 0／0 |
| [144 舞台側燈的偏色](https://senior-science.vercel.app/missions.html#rgb-color-mixing/studio) | 先分辨色度與總光量。舞台上的綠光過量時，光靠加法混色無法達標。主燈總閘能單獨測量底光，再以不同濾片實現兩組可驗證的配光。 | 2 | 15 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [145 光纖的角度濾波器](https://senior-science.vercel.app/missions.html#fiber-optics/studio) | 先以兩個相鄰角度夾出接收角上限，依折射率反推待測材質，再改用相隔固定角度的雙光源。端面出射方向和側漏地點由折射、反射次數決定，降低包層折射率並非總能濾雜光。 | 2 | 4 → 6 | 0 → 0 | 0 → 0 | 1／5 |
| [146 雙焦鏡驗配台](https://senior-science.vercel.app/missions.html#human-eye/studio) | 保留可卸鏡架和可調晶狀體，用同一隻眼的遠近極限判讀，再分區選鏡。兩個距離須用同一調節值驗光，允許不同的合理鏡片配對。 | 2 | 8 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [147 追拍湖畔車手](https://senior-science.vercel.app/missions.html#camera-exposure/studio) | 原版後半段只需開光圈。加入等速追拍補償，車手和欄杆的相對位移不同，快門會同時改變車手位移和曝光。可用不同快門與光圈組合交出照片。 | 2 | 7 → 6 | 0 → 0 | 6 → 0 | 0／1 |
| [148 不翻面的擴束器](https://senior-science.vercel.app/missions.html#lens-combination/studio) | 從單點卡尺改成兩組鏡片互換。第一組會在鏡間交叉，第二組要同時保留光束次序與遠近束寬。只有鏡組相同的掃描才能互相比較。 | 2 | 5 → 6 | 0 → 0 | 11 → 0 | 0／0 |
| [149 一燈照兩張圖](https://senior-science.vercel.app/missions.html#photometry-inverse-square/studio) | 取消兩支互相獨立的滑桿。直接搬燈，再按拖曳路徑留下照度對高度的量測曲線。 | 2 | 4 → 2 | 1 → 0 | 4 → 0 | 0／1 |
| [150 分光儀的折返點](https://senior-science.vercel.app/missions.html#prism-spectrometer/studio) | 原來的連動臂自動消除不對稱。改用固定瞄準角找互易光路，追蹤譜線折返；用黃光定基準，切到紫光後讀差值。不同顏色改變對稱位置，不能沿用前一角度。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [151 軸上暗點與五環波帶片](https://senior-science.vercel.app/missions.html#fresnel-diffraction/studio) | 改用圓孔實測軸向光強，近谷位置決定半波帶大小。學生須辨識環帶寬度與相位延遲的差別，修正各環的四分之一波偏移。接受任意共同相位。 | 2 | 8 → 8 | 0 → 0 | 8 → 0 | 0／0 |
| [152 鏡面回光測焦距](https://senior-science.vercel.app/missions.html#lens-focal-measurement/studio) | 由鏡面掃過一段距離檢驗準直，改變光源即重測，取代把尺搬到光源旁的重複操作。 | 2 | 6 → 3 | 0 → 0 | 0 → 0 | 0／3 |
| [153 硬幣的視差反轉](https://senior-science.vercel.app/missions.html#apparent-depth/studio) | 從小角度的視深估算出發，改用兩次相鄰觀察夾出零視差。光點反轉由實際折射光的反向延長線判定，針高一變就不能沿用舊紀錄。可自行選擇有效針深與觀察方向。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 0／3 |
| [154 走廊裡的反射信號](https://senior-science.vercel.app/missions.html#plane-mirror/studio) | 接收器換高度後，學生要找新的反射點並畫出兩段路徑。程式另算反射方向，畫到終點也不保證命中。 | 2 | 4 → 3 | 0 → 0 | 0 → 0 | 0／0 |
| [155 消除反光，保留顯示](https://senior-science.vercel.app/missions.html#brewster-angle/studio) | 將檢偏鏡移到真正觀察反光的位置。先量自然光的兩項反射，再讓偏振顯示光從玻璃內射出。學生要分清擋掉反光和透過有用訊號這兩種效果。 | 2 | 6 → 3 | 0 → 0 | 0 → 1 | 0／3 |

## 電場與電路

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [156 懸在兩球之間](https://senior-science.vercel.app/missions.html#coulomb/studio) | 先固定探球換極，保留位置比較合力。零力點增加沿線與橫向小擾動，讓靜電平衡和兩導線消磁有不同判據。 | 3 | 5 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [157 替燈絲配限流片](https://senior-science.vercel.app/missions.html#ohms/studio) | 每次沿用已接通的電路，直接比較一片和兩片的等效性。最後沿用高電壓設計，換電源時改補償路徑。 | 4 | 13 → 9 | 0 → 0 | 0 → 0 | 0／0 |
| [158 重接量測線](https://senior-science.vercel.app/missions.html#iv-measurement/studio) | 從接錯儀表到換表筆，每步都直接沿用前次接線，指出零值與負值來自不同原因。 | 3 | 6 → 4 | 0 → 0 | 5 → 0 | 0／2 |
| [159 找回縱軸截距](https://senior-science.vercel.app/missions.html#closed-circuit-emf/studio) | 保留近距離取樣，用滾動的最後兩筆重選測量基線。截距由轉動直線得到，和直接調電壓歸零不同。 | 2 | 7 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [160 看分流，重建密封電路](https://senior-science.vercel.app/missions.html#resistors/studio) | 從總路和任選支路的實測電流推算三個未知阻值。學生接通副本後才看到它的分流，排除用選剩的電阻過關，也不再把猜測當成測量值。 | 2 | 6 → 6 | 0 → 0 | 5 → 0 | 0／0 |
| [161 閃光燈預充](https://senior-science.vercel.app/missions.html#capacitor/studio) | 保留三個實體接點，充與放的電阻不同。要決定何時斷開才能保存電壓，與用脈衝設計延時器不同。 | 2 | 10 → 10 | 0 → 0 | 1 → 1 | 0／3 |
| [162 電橋的匿名電阻匣](https://senior-science.vercel.app/missions.html#wheatstone/studio) | 以原橋零點預測單換標準臂時的平衡，接匣後凍結偏差。兩種封裝匣分別保留或改變右下阻值，移動標籤不會移動指針。 | 3 | 6 → 6 | 0 → 0 | 6 → 0 | 0／0 |
| [163 兩段偏轉的電子束](https://senior-science.vercel.app/missions.html#e-deflection/studio) | 保留可以拆掉的狹縫和無場飛行段，需用軌跡切線預測落點，不把通過小孔直接算成成功。 | 2 | 7 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [164 一盞燈熄了，另一盞還剩多少電流？](https://senior-science.vercel.app/missions.html#circuit-sandbox/studio) | 描線後保留故障接法。學生自行隔離短路，再選擇切離哪盞燈。兩條路徑留下不同電流，需選不同備燈才能達到同一總電流。 | 3 | 9 → 4 | 0 → 0 | 2 → 0 | 0／0 |
| [165 兩個節點的電流帳](https://senior-science.vercel.app/missions.html#kirchhoff/studio) | 把兩支調零滑桿換成可反向的並行電流。暫存節點呈現帶正負號的電荷差，重用第一次的支路設定。 | 2 | 4 → 4 | 0 → 1 | 0 → 0 | 0／1 |
| [166 兩表讀數相同，就量準了嗎？](https://senior-science.vercel.app/missions.html#meter-loading/studio) | 以兩支不同內阻的電表單獨量同一電源，利用負載效應估計開路電壓，再權衡量程誤差與偏轉幅度，和電橋的指針歸零分開。 | 2 | 7 → 5 | 0 → 0 | 0 → 0 | 2／6 |
| [167 讓感測器躲進空腔](https://senior-science.vercel.app/missions.html#electrostatic-shield/studio) | 保留幾何包覆、缺口和外部電荷的位置限制。改變外部擾動時必須用同一個空腔驗場，不能只看探針數。 | 3 | 9 → 9 | 0 → 0 | 0 → 0 | 0／0 |
| [168 線圈的反壓與殘流](https://senior-science.vercel.app/missions.html#rl-transient/studio) | 觸發器一次保存斷電瞬間和 0.1 秒後的實測。滑動接點只能預設下一次，保留上次反壓。九組時間與附加電阻同時滿足兩個限制。 | 2 | 8 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [169 封裝整流橋的故障燈](https://senior-science.vercel.app/missions.html#diode-rectifier/studio) | 合併原本兩道可憑朝向拼出的練習。透明橋最後動過的管和測過的極性決定四種故障之一，保留原橋與翻修後兩組實測。 | 2 | 8 → 9 | 0 → 0 | 0 → 0 | 0／0 |
| [170 雙色串燈的方向](https://senior-science.vercel.app/missions.html#semiconductor-led/studio) | 先觀察一顆反接、兩顆順接時的電流，再用冷熱壓降設計電源與限流電阻，兼顧亮度和耗電。 | 3 | 8 → 5 | 0 → 0 | 3 → 0 | 0／0 |
| [171 用延遲線分開兩個音](https://senior-science.vercel.app/missions.html#oscilloscope/studio) | 保留游標和雙向延遲盤，將單一正弦波相消改為分離兩個頻率。學生從雙路波形和各音振幅找出接線方式，反接副本也能成功。 | 2 | 6 → 4 | 0 → 0 | 0 → 0 | 0／2 |
| [172 替未知電荷找另一半](https://senior-science.vercel.app/missions.html#electrostatic-induction/studio) | 讓學生自行選參考開角，持正棒比較原先等開角的兩個樣本。所選樣本決定需要的電棒極性與接地時轉移的電量。斷地移棒後讓兩台接觸，驗證總電荷是否為零。 | 3 | 8 → 8 | 0 → 0 | 17 → 0 | 0／0 |
| [173 三秒熱印章](https://senior-science.vercel.app/missions.html#electric-heating/studio) | 改成能在同一位置重印的空間熱量累積。印刷先後自由，學生選的是能源和落點。 | 2 | 8 → 5 | 0 → 0 | 0 → 1 | 0／0 |
| [174 三格用電排班](https://senior-science.vercel.app/missions.html#household-circuit/studio) | 保留各時段並聯總電流和跨時段最低需求。允許多種輪值安排，超載的時段會被攔下。 | 2 | 9 → 9 | 0 → 0 | 0 → 0 | 0／0 |
| [175 收進側帶，擋住鄰台](https://senior-science.vercel.app/missions.html#rlc-resonance/studio) | 學生先量半功率高度，再用不同頻率實測電流相位。選擇哪一翼會決定後續兩個側帶和鄰台的頻率，有多組可行串阻。只對準固定峰位無法通過。 | 2 | 6 → 4 | 0 → 0 | 0 → 1 | 1／2 |
| [176 夜燈的亮暗邏輯](https://senior-science.vercel.app/missions.html#voltage-divider/studio) | 先看遮光讓燈熄滅的臨界位置。交換分壓臂後，學生必須用實測的臨界相鄰讀數反轉開燈條件。 | 2 | 7 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [177 只在快速連按時亮燈](https://senior-science.vercel.app/missions.html#rc-timer/studio) | 保留雙脈衝圖和兩個調節器，學生先在相鄰空檔留下殘壓證據，再替燈選門檻，用兩組最接近的連按實測。更換元件要重測，不同的時間常數和門檻搭配都能成功。 | 2 | 6 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [178 電鍍轉盤的兩種電量](https://senior-science.vercel.app/missions.html#electrolysis/studio) | 兩件的正負電量與總通過電量分別累計。固定銅的總質量，改用單位面積的銅量比較厚度。多次往返仍能達標，也會顯示多耗的電量。 | 2 | 9 → 9 | 0 → 0 | 2 → 0 | 0／0 |
| [179 替錄音機挑濾波模組](https://senior-science.vercel.app/missions.html#bode-low-pass/studio) | 換模組會清除掃描讀數。能驗收頻帶兩端後，還須在同一條對數頻率軸上尋找新的截止頻率。 | 2 | 7 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [180 一刀剪出分流器](https://senior-science.vercel.app/missions.html#wire-resistivity/studio) | 直接挑選畫面上不同粗細的線捲，帶著原切點換線。能獨立改變總阻值或分流比例，因果清楚。 | 3 | 8 → 7 | 0 → 0 | 3 → 1 | 0／1 |
| [181 冷熱兩端的風扇試車](https://senior-science.vercel.app/missions.html#resistance-vs-temperature/studio) | 替換的探頭有不同的室溫電阻和溫度係數，需按實測電流校正繼電器，再從相反方向回到同一室溫。 | 2 | 7 → 4 | 0 → 0 | 0 → 1 | 0／4 |
| [182 探針畫等位弧](https://senior-science.vercel.app/missions.html#equipotential-mapping/studio) | 保留實際描弧與逐段驗證。B 點新裝對稱雙針測量電位差，兩個反向角度都能找到等位切線。單點歸零不能取代全程驗證。 | 2 | 6 → 3 | 0 → 0 | 0 → 0 | 0／0 |
| [183 繞過高地的搬運帳](https://senior-science.vercel.app/missions.html#electric-potential/studio) | 保留一筆連續走站與兩條路線。山腰的峰值變成下一段的供能上限，動手分電荷給兩趟車，分開檢查每趟峰值與回到等電位時的淨外功。 | 2 | 6 → 3 | 0 → 0 | 8 → 0 | 0／0 |
| [184 為拉開極板的功塗色](https://senior-science.vercel.app/missions.html#parallel-plate-capacitor/studio) | 改為比較兩條吸力曲線，用圖上面積預測儲能改變，避免只切換開關反覆對準板距。 | 2 | 4 → 4 | 0 → 0 | 0 → 0 | 2／3 |
| [185 摩擦出一對相反的電荷](https://senior-science.vercel.app/missions.html#triboelectric/studio) | 改用兩種方向與每趟轉移量都不同的布。學生沿共同橫軌換道，控制接通分流及分離時機。兩種極性分配都可行，繼續反覆摩擦同塊布無法解題。 | 2 | 9 → 5 | 0 → 0 | 7 → 0 | 0／1 |

## 磁場與電磁感應

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [186 把磁針放回零場](https://senior-science.vercel.app/missions.html#current-field/studio) | 保留反向時最弱點的探針位置，切換電流立即觀察轉向。最後以兩個磁場標記包住抵銷點，與力平衡的穩定性試驗不同。 | 3 | 9 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [187 半圓回旋門](https://senior-science.vercel.app/missions.html#lorentz/studio) | 把兩次發射瞄準拆成方向預測與反號離子的磁場設計。發射後才顯示實際軌跡。 | 2 | 6 → 5 | 0 → 0 | 0 → 3 | 0／6 |
| [188 用磁通量寫三拍訊號](https://senior-science.vercel.app/missions.html#induction/studio) | 保留每秒交點平均感應電壓的描線。新增正反接的中段與末端輸出，切換時保留原圖。學生可用不同匝數和反向波形重建同一組訊號。 | 2 | 9 → 3 | 0 → 0 | 0 → 0 | 0／1 |
| [189 只在回程踩煞車](https://senior-science.vercel.app/missions.html#lenz/studio) | 改為直接推拉磁鐵，保留開關與極向。去回兩段都能看到線圈近端磁極，檢驗何時有感應阻力。 | 3 | 10 → 10 | 0 → 0 | 2 → 0 | 0／1 |
| [190 在轉子上裝感測器](https://senior-science.vercel.app/missions.html#ac-generator/studio) | 保留同軸的雙波形與兩個可獨立標記的角位置。重點是零點的斜率和正負峰間的相位。 | 2 | 7 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [191 雙電壓繞組抽頭](https://senior-science.vercel.app/missions.html#transformer/studio) | 將反覆切換改成兩個可獨立拖曳的插頭。電表接上後持續量測，直接標出兩端點之間的繞組。 | 3 | 14 → 7 | 0 → 0 | 2 → 0 | 0／0 |
| [192 從氖光點裡選出稀有同位素](https://senior-science.vercel.app/missions.html#mass-spec/studio) | 允許保留不同速率的參考束。實測 ²⁰Ne 的落點後，學生自行設兩道杯緣。慢束的部分光點重疊，必須改變入射寬度，快束可用另一條途徑分離。 | 2 | 6 → 5 | 0 → 0 | 0 → 0 | 0／2 |
| [193 鬆開夾具也不翻轉的導線](https://senior-science.vercel.app/missions.html#ampere-force/studio) | 加入夾具反力與力矩。原本只看磁力大小，改用兩個獨立接點同時調整合力和作用線。 | 2 | 6 → 5 | 0 → 0 | 1 → 0 | 0／1 |
| [194 往返都替同一端送電](https://senior-science.vercel.app/missions.html#motional-emf/studio) | 保留由速率決定電動勢大小、線序影響送往外部的極性。與移近磁鐵研究阻力的題目分開。 | 2 | 7 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [195 讓磁通量一路保持不變](https://senior-science.vercel.app/missions.html#rail-rods/studio) | 保留機械連動、雙區面積與齒輪，改成整個迴路跨區。用兩處切換點及起終點計算全程最大磁通量偏差，不能只把終點調回初值。 | 2 | 8 → 5 | 0 → 0 | 0 → 0 | 0／0 |
| [196 彈簧指針的 60 度刻線](https://senior-science.vercel.app/missions.html#coil-torque/studio) | 加入放手後的平衡位置，依兩力矩求根畫出角位移。未達平衡時能直接看到會往哪邊偏轉。 | 2 | 9 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [197 消掉霍爾電表的零偏](https://senior-science.vercel.app/missions.html#hall-effect/studio) | 保留兩筆原始電壓。由樣片寬度還原電場，用漂移速度檢驗橫向受力。 | 2 | 9 → 5 | 0 → 0 | 5 → 1 | 0／1 |
| [198 反轉電流秤出未知安培數](https://senior-science.vercel.app/missions.html#current-balance/studio) | 讓天平帶有固定偏差，正反電流的兩次力矩才足夠推回未知電流。與安培力夾具題的靜力設計不同。 | 2 | 5 → 4 | 0 → 0 | 2 → 0 | 1／1 |
| [199 渦電流緩降跑道](https://senior-science.vercel.app/missions.html#eddy-current/studio) | 可以一次滑到出口或分段查讀數。依序從剩餘動能取熱，先後順序會影響最熱位置。 | 2 | 10 → 8 | 0 → 0 | 0 → 1 | 0／2 |
| [200 功率相同，波峰去了哪裡？](https://senior-science.vercel.app/missions.html#em-polarization/studio) | 比較同一接收器的兩個方向。保留第一個實測方向與功率來找反相訊號，最後改變電場方向做盲測，和堆疊偏振片的透射實驗分開。 | 3 | 6 → 4 | 0 → 0 | 0 → 2 | 1／8 |
| [201 在天線上找一個安靜點](https://senior-science.vercel.app/missions.html#antenna-resonance/studio) | 保留不等臂的試架與可移動的饋線，加入巡測電流的感應夾和頻段切換。天線和夾具都能移位，兩側都有合適的測點。 | 2 | 5 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [202 校正偏航的羅盤](https://senior-science.vercel.app/missions.html#compass-field/studio) | 把兩個重複按鈕換成可同時決定東西與南北分量的平面。方向和強度分開驗證。 | 3 | 10 → 4 | 0 → 0 | 0 → 0 | 0／0 |
| [203 吊起鐵片的省電線圈](https://senior-science.vercel.app/missions.html#electromagnet/studio) | 改用可直接移動的繞組接點，沿用空心試吊結果。改匝數時磁場和銅損同時改變。 | 2 | 9 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [204 起動電阻交棒](https://senior-science.vercel.app/missions.html#dc-motor/studio) | 馬達自動運行到電流離開範圍，留下各段起始值。用停轉前後的電流設計只需一次換檔的起動方案。 | 3 | 12 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [205 遮住磁針，預報北端的方位](https://senior-science.vercel.app/missions.html#tangent-galvanometer/studio) | 沿磁針延長線量水平位移，再換電流插孔檢驗正切定律。第三次用反向電流預測新方位，遮片只給左右指示，不能靠兩讀數取平均。 | 3 | 8 → 4 | 0 → 0 | 0 → 5 | 0／8 |
| [206 替離子守住加速相位](https://senior-science.vercel.app/missions.html#cyclotron-frequency/studio) | 一次注入即計算各次通過的相位、能量與半徑。錯相也會畫出減速與部分加速。 | 3 | 8 → 7 | 0 → 0 | 0 → 1 | 0／1 |
| [207 一個電流峰，兩段感應電壓](https://senior-science.vercel.app/missions.html#mutual-induction/studio) | 一次編輯同時決定上升與下降時間，再用線圈耦合補償峰值電流限制。二次波形直接回應兩段斜率。 | 3 | 9 → 4 | 0 → 0 | 0 → 0 | 0／1 |
| [208 兩環夾出的均勻磁區](https://senior-science.vercel.app/missions.html#biot-savart-axis/studio) | 首次對稱定位後改用連動支架。觀察中央的峰谷如何變化，再展開量尺檢查偏差剛超過門檻的位置。 | 4 | 9 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [209 不拆外殼量線圈長度](https://senior-science.vercel.app/missions.html#solenoid-field/studio) | 保留逐公分掃描和伸縮繞組，讓探頭在同一位置分別量總場與斷電背景。任兩個背景值能解出線性漂移，模型比對的是扣除背景後的全軸曲線。 | 2 | 8 → 4 | 0 → 0 | 0 → 0 | 0／2 |
| [210 替觀測站開兩扇頻窗](https://senior-science.vercel.app/missions.html#em-spectrum/studio) | 先用較高的頻道檢查最窄通帶，再改成另一組波長。必須同時考量頻率換算、邊界與帶內干擾。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 0／0 |

## 近代物理與宇宙學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 | 對準 8／24 |
|---|---|---:|---:|---:|---:|---:|
| [211 三束光的雙重截止](https://senior-science.vercel.app/missions.html#photoelectric/studio) | 覆管判讀仍沿用三束光的同步掃描。把光管選擇明列為猜測，直接用該管零偏壓實測電流回應，並在單圖與重播讀數列出每束光子能量與有電流／零電流的電壓界線。 | 3 | 18 → 12 | 0 → 0 | 0 → 0 | 0／0 |
| [212 把衰變曲線摺半](https://senior-science.vercel.app/missions.html#halflife/studio) | 先看總讀數的反例，遮板量出背景後直接套回這兩個時間點，再檢驗較遠的衰變預測。 | 2 | 7 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [213 讀出油滴漏拍的一次變化](https://senior-science.vercel.app/missions.html#millikan/studio) | 保留倒電壓尺、電子計數輪與盲拍快門，改為非等電荷間隔。同步還原漏拍的時點和電壓，再根據有效重量不變推算改變板距後的懸浮電壓。 | 3 | 8 → 5 | 0 → 0 | 0 → 0 | 0／1 |
| [214 把散射束送進側門](https://senior-science.vercel.app/missions.html#rutherford/studio) | 沿用正碰的三倍動能做偏心對照，再以雙曲線的遠端方向判斷是否擊中兩個不同方位的探測器。 | 3 | 11 → 9 | 0 → 0 | 0 → 0 | 0／0 |
| [215 從一束星光還原星體大小](https://senior-science.vercel.app/missions.html#blackbody/studio) | 先用同半徑的校正星建立通量與距離的關係。再以未知星的實測峰值、距離與總通量重建模型，直到比對曝光後才揭示結果。 | 3 | 7 → 5 | 0 → 0 | 0 → 0 | 0／2 |
| [216 分辨兩束穿透訊號](https://senior-science.vercel.app/missions.html#radiation-shielding/studio) | 保留先調整雙楔片的均勻衰減。第二階段把每束展成八條光路，用可移動的狹縫找出漏光。多種錯位和厚度組合都能通過。 | 2 | 7 → 4 | 0 → 0 | 5 → 0 | 0／7 |
| [217 先選速度，再量比荷](https://senior-science.vercel.app/missions.html#cathode-ray-em/studio) | 第二輪自動放大電場刻度並留下前次光點。找到速度後才改用半徑尺，兩次證據分別約束速度和向心力。 | 3 | 7 → 7 | 0 → 0 | 0 → 0 | 0／0 |
| [218 消除混合光譜的殘線](https://senior-science.vercel.app/missions.html#spectroscopy/studio) | 先估儀器的固定偏移，改用遠方光源後要調整波長比率。兩排各自標識未配對的線，能排除誤判。 | 3 | 9 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [219 讓屋頂氣象站撐到日落](https://senior-science.vercel.app/missions.html#solar-cell/studio) | 保留分時旁路和共用負載，加入有限容量的儲電池。五個發報鍵直接改變用電時程，逐時顯示供電不足與剩餘電量，讓多種採能與發報組合都能通過。 | 2 | 5 → 5 | 0 → 0 | 0 → 0 | 1／1 |
| [220 分配計數器的十秒鐘](https://senior-science.vercel.app/missions.html#geiger-statistics/studio) | 移動一條分界會同時增減兩種曝光時間。把量過的標準差畫成曲線，用兩側相鄰估計值檢查最佳分配。 | 2 | 8 → 8 | 0 → 0 | 0 → 0 | 0／1 |
| [221 同位素離子雙胞胎](https://senior-science.vercel.app/missions.html#atom-structure/studio) | 用三排粒子計數珠保存質量數二十四的鈉模型。第一個鎂離子要守住質量數，下一個則要守住電荷與元素。 | 2 | 11 → 8 | 0 → 0 | 0 → 0 | 0／0 |
| [222 一顆氫原子，三色接力](https://senior-science.vercel.app/missions.html#bohr-hydrogen/studio) | 保留直接與兩次躍遷作為比較。最後不再依序點能階，改讓學生用波長反推能量差，錯誤光子會顯示能量過多或不足。 | 3 | 6 → 6 | 0 → 0 | 7 → 0 | 0／0 |
| [223 電子波的雙重接縫](https://senior-science.vercel.app/missions.html#matter-wave/studio) | 電源按整圈半波長數分檔。兩路同掃同一段弧，換電壓保留舊讀數。設有三組解，也能量到弧內同相卻整圈不閉合的反例。 | 2 | 5 → 3 | 0 → 0 | 0 → 0 | 0／0 |
| [224 校對光譜的短波端](https://senior-science.vercel.app/missions.html#x-ray-tube/studio) | 同功率下比較兩條連續譜，再逐點檢查新舊訊號能否分辨，不以對齊指定刻度作結。 | 2 | 6 → 5 | 0 → 0 | 9 → 0 | 0／3 |
| [225 把光鎖進天平盒](https://senior-science.vercel.app/missions.html#mass-energy/studio) | 分光比例改成可直接移動的連續刻度，天平傾斜量隨兩側儲能差改變。兩個脈衝有多種可行分法。 | 2 | 12 → 6 | 0 → 0 | 0 → 0 | 0／0 |
| [226 讓世代接力穩定下來](https://senior-science.vercel.app/missions.html#nuclear-chain-reaction/studio) | 改成每一代都可回頭調整的分枝圖。前段比例改變會即時重算所有後代，避免重開和按順序推進。 | 2 | 14 → 5 | 0 → 0 | 0 → 0 | 0／0 |
