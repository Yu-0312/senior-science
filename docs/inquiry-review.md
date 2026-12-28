# 分段探究逐題複核

這份表涵蓋 226 題、506 個階段。每題先取得實驗證據，再解最後的問題。原本的七種量測任務仍保留。每列的題名可進入實作。

## 如何讀表

- 操作數比較舊版與新版的教師示範，包含移動器材、點選元件和功能按鈕。保留讀數與換階段不計入。示範不一定是最短解。
- 每題以固定種子各跑 128 輪。在可用工具中等機率選擇，拖曳落點在整張圖上均勻取整數座標。達到階段條件時自動保留讀數並繼續，沒有額外的抽選機率或操作成本。無效操作也計次。
- 8 次與 24 次兩欄顯示在該操作上限內成功的輪數，均按舊 → 新排列。短測試容易偏向較長的題目，因此也採用 24 次觀察。結果只用於尋找容易碰巧過關的設計，無法代替學生試教。
- 同序列只比較拖曳、圖上點按和功能鍵三種輸入順序，沒有把換題名、改按鍵名稱或換顏色視為玩法差異。兩題可以有相同的輸入順序，卻需要不同的物理判斷。僅就示範路徑，輸入順序由 83 種變為 152 種。

[舊版基準](https://github.com/Yu-0312/senior-science/tree/d1b9c9316dd071a8b0f44ac89e7247148260c02d) · [稽核程式](../tools/audit-inquiry.js)

以 Node 在專案目錄執行下列指令。把第一個參數換成舊版資料夾即可重跑基準。

```sh
node tools/audit-inquiry.js js/missions 8
node tools/audit-inquiry.js js/missions 24
```

## 運動學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [001 畫出試車曲線](https://senior-science.vercel.app/missions.html#uniform-accel/studio) | 原先只需對齊兩點。新增分時積分取樣，對照兩種同位移卻有不同速度歷程的行程。 | 2 | 2 → 6 | 6 → 0 | 17 → 0 |
| [002 雙塔合奏](https://senior-science.vercel.app/missions.html#freefall/studio) | 原本只求同步，容易亂按過關。加入同時出發基準，要求停在第一次著地。 | 2 | 6 → 10 | 1 → 0 | 7 → 1 |
| [003 穿窗進籃](https://senior-science.vercel.app/missions.html#projectile/studio) | 原先只要瞄準一次。新增理想射程讀值，先證明可達靶心距離仍會撞牆。 | 2 | 2 → 4 | 0 → 0 | 2 → 1 |
| [004 繞過沙洲](https://senior-science.vercel.app/missions.html#relative-motion/studio) | 舊題僅兩次選方向。起航時先鎖定位移預測，再驗證直渡受阻、殘留漂移與反向補償。 | 3 | 2 → 8 | 48 → 0 | 97 → 0 |
| [005 紙帶補點師](https://senior-science.vercel.app/missions.html#ticker-tape/studio) | 局部等距和整段等加速易混淆。先做兩組中點，改用點距增量判斷。 | 2 | 2 → 4 | 0 → 0 | 2 → 0 |
| [006 校正雙旋鈕](https://senior-science.vercel.app/missions.html#measurement-error/studio) | 只看一端可能誤判。先驗證兩誤差抵銷，保存標準件實測差異。 | 2 | 4 → 6 | 1 → 0 | 1 → 1 |
| [007 貨傘接力區](https://senior-science.vercel.app/missions.html#terminal-velocity/studio) | 原本只需排快慢次序。先量最大剩餘高度，修正越過地面時的落地時間顯示。 | 2 | 4 → 8 | 5 → 0 | 34 → 3 |
| [008 定位舞台上的演員](https://senior-science.vercel.app/missions.html#motion-sensor/studio) | 兩弧交點一眼可見。先做只符合左側回音的錯位解，再用第二側排除。 | 2 | 3 → 5 | 5 → 0 | 20 → 0 |
| [009 提前送出煞車訊號](https://senior-science.vercel.app/missions.html#reaction-time/studio) | 舊題試半秒刻度可碰巧停準。新增最短停距對照，要求看反應與減速兩段。 | 2 | 5 → 7 | 1 → 0 | 4 → 3 |
| [010 行進間交棒](https://senior-science.vercel.app/missions.html#chase-and-meet/studio) | 舊題調到讀數歸零即可。先捕捉同一起點兩次異速相遇的時間，再找出只相遇一次的相切情形。 | 2 | 2 → 6 | 0 → 0 | 1 → 0 |
| [011 藏在零點裡的直徑](https://senior-science.vercel.app/missions.html#vernier-micrometer/studio) | 原本閉合只要按一下。改成先讀出偏差，再從夾件讀值扣除。 | 2 | 4 → 7 | 2 → 0 | 1 → 0 |

## 牛頓運動定律與力

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [012 冰上搬運員](https://senior-science.vercel.app/missions.html#inertia/studio) | 原題只追求停點。先讓學生維持運動，再設計使車停下的相反衝量。 | 2 | 5 → 7 | 1 → 0 | 5 → 1 |
| [013 組裝推進車](https://senior-science.vercel.app/missions.html#newton2/studio) | 空車和滿載所需合力不同。要求先抵銷大部分推力，阻止只會開單側。 | 3 | 4 → 9 | 32 → 0 | 71 → 9 |
| [014 斜坡接平地](https://senior-science.vercel.app/missions.html#incline/studio) | 終點距離可碰巧調中。先固定高度辨認墊面作用，再開放雙變因。 | 2 | 3 → 6 | 8 → 1 | 11 → 1 |
| [015 不動的拔河](https://senior-science.vercel.app/missions.html#incline-applied-force/studio) | 原題只需在兩側各拍一次。先找能靜止的下界，再看方向逆轉。 | 2 | 4 → 6 | 15 → 0 | 76 → 1 |
| [016 從車上移砝碼](https://senior-science.vercel.app/missions.html#table-hanger/studio) | 連按移重可猜出配置。先量起動門檻並留下懸掛質量和加速度，再追求指定加速度。 | 2 | 5 → 7 | 2 → 2 | 27 → 9 |
| [017 繩鏈連續快照](https://senior-science.vercel.app/missions.html#rope-over-edge/studio) | 原題只對三個整數分段。新增加速度計，以非整數長度比例測試繩節與慣性的關係。 | 2 | 6 → 8 | 0 → 0 | 0 → 0 |
| [018 封條先破還是先滑](https://senior-science.vercel.app/missions.html#friction/studio) | 原題易把起動值當維持值。先辨認靜止上界，再比較同樣拉力下的滑動摩擦。 | 3 | 3 → 7 | 3 → 0 | 6 → 0 |
| [019 看板承重測試](https://senior-science.vercel.app/missions.html#wall-friction/studio) | 原先只需一次拉滿再掛滿。先量兩件的最小夾力，對照第三件需要的增量。 | 2 | 4 → 7 | 2 → 0 | 4 → 0 |
| [020 三拍運貨](https://senior-science.vercel.app/missions.html#stacked-block-friction/studio) | 原題多種次序可猜中。加入摩擦需求預測尺，先比較相同總衝量下打滑與不打滑的兩個時序，再延長到三拍。 | 3 | 3 → 10 | 27 → 0 | 81 → 0 |
| [021 拉起懸吊燈](https://senior-science.vercel.app/missions.html#two-rope-equilibrium/studio) | 原本也是左右兩點。新增實體配重，改變垂直分力需求，對照卸載後的繩索幾何。 | 2 | 2 → 5 | 1 → 0 | 2 → 0 |
| [022 雙向輸送交接](https://senior-science.vercel.app/missions.html#conveyor-friction/studio) | 舊題只靠左右試探和按鈕亮起。新增帶正負的速度變化尺，交接需同時驗證方向和大小。 | 2 | 4 → 8 | 89 → 0 | 128 → 0 |
| [023 交換下降端](https://senior-science.vercel.app/missions.html#atwood/studio) | 原題靠互換盤重。加入極端質量差與張力讀數作比較，檢查方向和張力是否同步翻轉。 | 2 | 8 → 11 | 0 → 0 | 9 → 0 |
| [024 雙車互推攝影棚](https://senior-science.vercel.app/missions.html#newton3/studio) | 原題按下彈簧後可照抄車心。先擺出等位移假設，實驗時再用不同質量推翻。 | 2 | 3 → 5 | 0 → 0 | 1 → 0 |
| [025 鐘樓的三個墜子](https://senior-science.vercel.app/missions.html#torque-equilibrium/studio) | 不再只拖兩個吊鉤。學生移動支點後，必須重算三個力臂，找出等距卻不平衡的反例。 | 2 | 2 → 5 | 23 → 0 | 66 → 5 |
| [026 三線定心](https://senior-science.vercel.app/missions.html#force-table/studio) | 原先只需關閉向量三角形。加入單方向平衡，要求水平抵銷、鉛直仍有餘量。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [027 稱出包裹的質量](https://senior-science.vercel.app/missions.html#hookes-law/studio) | 原題點完三顆就可猜讀數。先用單點校準，最終再以兩標準件驗證線性外推。 | 2 | 4 → 6 | 1 → 0 | 4 → 0 |
| [028 讓電梯停準一層](https://senior-science.vercel.app/missions.html#apparent-weight/studio) | 從兩拍停穩起步，第三拍搭配等速階段，分辨支持力與速度方向。 | 2 | 3 → 5 | 5 → 0 | 17 → 3 |
| [029 雙路避震架](https://senior-science.vercel.app/missions.html#spring-series-parallel/studio) | 新增載重尺與不換組裝的雙載重校驗。先驗剛列鎖死、對稱分擔，最後同時檢驗承重、伸長和比例。 | 3 | 3 → 11 | 97 → 0 | 127 → 0 |
| [030 三道同步衝線](https://senior-science.vercel.app/missions.html#rolling-motion/studio) | 新增以各物體過線事件為基準的定格照。先使薄環第二名，確認抵達順序再同步。 | 2 | 2 → 6 | 1 → 0 | 2 → 0 |
| [031 撬開船艙蓋](https://senior-science.vercel.app/missions.html#lever-machine/studio) | 新增可換抬升高度的限位。先構造省力卻超出操作空間的反例，最後折衷。 | 2 | 2 → 5 | 31 → 0 | 65 → 4 |
| [032 船塢穿繩工](https://senior-science.vercel.app/missions.html#pulley-system/studio) | 上、下架交替點選容易憑運氣。先量上固定兩段方案，再重新確定繩頭位置。 | 2 | 4 → 7 | 7 → 0 | 27 → 6 |
| [033 浮冰上的貨架](https://senior-science.vercel.app/missions.html#contact-pressure/studio) | 舊題中央平均分配即可通過。最終改為偏心負載，迫使學生按反力比例配板。 | 2 | 3 → 6 | 19 → 0 | 52 → 3 |
| [034 淨空下的三角橋](https://senior-science.vercel.app/missions.html#truss-bridge/studio) | 將繫桿改為可拆式。無繫桿時改由橋台承擔水平力，繫桿復位後再查跨距和強度。 | 2 | 2 → 5 | 17 → 1 | 49 → 3 |
| [035 捕捉第一毫米](https://senior-science.vercel.app/missions.html#incline-friction-coefficient/studio) | 直接找相鄰角缺少區間推理。先量寬界，再收斂到一度內。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 |

## 動量與碰撞

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [036 撞出兩個速度](https://senior-science.vercel.app/missions.html#collision/studio) | 先做速度完全交換，再分配相同總動量，突出恢復係數的作用。 | 2 | 3 → 7 | 4 → 0 | 9 → 0 |
| [037 無煞車編組場](https://senior-science.vercel.app/missions.html#momentum-cons/studio) | 將接合末速預測與裝貨分開。先保留非零末速，最後再平衡兩側動量。 | 2 | 4 → 10 | 26 → 0 | 80 → 0 |
| [038 接住再回送](https://senior-science.vercel.app/missions.html#impulse/studio) | 同一末速可能有不同接球過程。先用恆力回送，再要求分段交界時速度為零。 | 2 | 2 → 4 | 2 → 0 | 9 → 0 |
| [039 兩袋一桿](https://senior-science.vercel.app/missions.html#collision2d/studio) | 原題可直接對齊箭頭。先完成速率正確卻朝錯側的鏡像解，再將兩球送袋。 | 2 | 2 → 4 | 0 → 0 | 2 → 0 |
| [040 太空艙分批卸貨](https://senior-science.vercel.app/missions.html#recoil/studio) | 原本只看卸貨終點很難察覺超限。要求先重現明確峰值和非零餘量，再安排四次卸貨。 | 2 | 4 → 6 | 3 → 0 | 14 → 1 |
| [041 兩道測速閘](https://senior-science.vercel.app/missions.html#ballistic-pendulum/studio) | 把能量換算變成實際逆向放擺校準。接著用黏合試驗辨別何時改用動量守恆。 | 2 | 2 → 6 | 2 → 0 | 2 → 0 |
| [042 無人機吊運板](https://senior-science.vercel.app/missions.html#center-of-mass/studio) | 原本只需消除紅箭頭。先限制水平位置，把質量矩分解成兩個方向。 | 2 | 2 → 4 | 0 → 0 | 1 → 0 |
| [043 重塑推力脈衝](https://senior-science.vercel.app/missions.html#force-time-profile/studio) | 先做時間對稱的推力脈衝，再前移峰值但保留面積。修正可調終點被誤標為 4 秒。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [044 精密交會點火](https://senior-science.vercel.app/missions.html#rocket-equation/studio) | 先把有限的快排氣留到最有效的位置。交會任務改用相同燃料組合卻要縮小末速。 | 2 | 3 → 6 | 22 → 1 | 37 → 6 |
| [045 空桶也有重量](https://senior-science.vercel.app/missions.html#multistage-rocket/studio) | 利用故障模擬比較丟棄空桶與保留空桶，讓分離的作用可直接量化。 | 3 | 3 → 7 | 11 → 0 | 34 → 7 |
| [046 水量與氣室](https://senior-science.vercel.app/missions.html#water-rocket/studio) | 先展示有噴流也可能無法起飛。最後必須協調水量、氣室和向上淨力。 | 3 | 2 → 7 | 9 → 0 | 42 → 7 |
| [047 可壓潰的車鼻](https://senior-science.vercel.app/missions.html#crumple-zone/studio) | 舊題三塊全硬也能過。先辨認容量不足與局部超載，再限制最外層材質和能量餘量。 | 3 | 5 → 13 | 42 → 0 | 88 → 0 |
| [048 冰場雙人接力](https://senior-science.vercel.app/missions.html#skateboard-push/studio) | 先給一人的時間與距離，藉紀錄推回另一人的行程，再用同一比例同時達標。 | 2 | 2 → 4 | 6 → 1 | 27 → 4 |

## 功與能量

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [049 牽引機換檔](https://senior-science.vercel.app/missions.html#work-power/studio) | 先用單檔完成全程，再讓學生衡量調速損失與逐段省時策略。 | 2 | 3 → 6 | 10 → 0 | 25 → 2 |
| [050 設置緩停區](https://senior-science.vercel.app/missions.html#work-energy/studio) | 切換煞車材質製造非零等能平台，再改回弱煞車讓車完全停止，對照作用距離與阻力。 | 2 | 2 → 5 | 22 → 0 | 61 → 0 |
| [051 谷底限速賽](https://senior-science.vercel.app/missions.html#energy-track/studio) | 修正到不了第二峰時的假零速。先出現不可達，再求過頂有餘速的滑道。 | 2 | 2 → 4 | 5 → 0 | 17 → 1 |
| [052 彈簧投遞管](https://senior-science.vercel.app/missions.html#potential/studio) | 同為 80 cm，但先以放手點為零，最後改用彈簧原長為零，檢驗基準理解。 | 2 | 2 → 5 | 2 → 0 | 4 → 0 |
| [053 兩條貨運山徑](https://senior-science.vercel.app/missions.html#conservative/studio) | 先固定路徑且只改阻力，再改路徑。避免靠點完四格就當成理解重力功。 | 2 | 5 → 8 | 24 → 0 | 112 → 10 |
| [054 抵銷橫移的功](https://senior-science.vercel.app/missions.html#work-angle/studio) | 先讓兩段各自零功，再用正負互抵達零，將總功的兩種物理成因並列。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [055 卸貨月台排程](https://senior-science.vercel.app/missions.html#power-lab/studio) | 舊題只要拖到相反兩端。新增功率取樣線，先重現短暫過載，再於無重疊時取樣重貨中點。 | 2 | 2 → 6 | 95 → 0 | 124 → 0 |
| [056 熱變色跑道](https://senior-science.vercel.app/missions.html#friction-thermal/studio) | 舊題點三塊材料就容易通關。新增熱點探針，在總熱量相同下分辨中央過熱與外側安全分散。 | 2 | 4 → 9 | 70 → 0 | 113 → 5 |
| [057 救援燈的分流器](https://senior-science.vercel.app/missions.html#energy-forms/studio) | 原題只需換燈並平分。先以指定輸出比反推不同輸入，再看損耗上限。 | 2 | 2 → 4 | 5 → 0 | 24 → 3 |
| [058 井口捲揚](https://senior-science.vercel.app/missions.html#simple-machine-efficiency/studio) | 用乾式捲揚作對照，讓學生先體驗固定能量預算失敗，再決定何時潤滑。 | 2 | 5 → 10 | 6 → 0 | 27 → 1 |
| [059 水庫早晚兩班](https://senior-science.vercel.app/missions.html#hydroelectric-power/studio) | 新增可調整的長短班。先讓相同水量在不同時長發出不同功率，再改為等長班分配不同水量。 | 2 | 2 → 5 | 6 → 0 | 25 → 0 |
| [060 岬角風機迎風試驗](https://senior-science.vercel.app/missions.html#wind-turbine/studio) | 先以相同半徑製造偏航，凸顯風速減半時功率損失遠大於一半。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [061 最矮的迴圈出發台](https://senior-science.vercel.app/missions.html#loop-track/studio) | 加入側面、頂端兩站壓力計。先確認半高仍貼軌但頂部脫離，再測剛好能過頂的臨界方案。 | 2 | 2 → 6 | 0 → 0 | 0 → 0 |

## 圓周運動與萬有引力

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [062 替頻閃照補箭頭](https://senior-science.vercel.app/missions.html#circular/studio) | 新增轉向開關。先補出反轉時的速度場，再依順時針方向重畫，區分切向與轉速。 | 2 | 2 → 5 | 0 → 0 | 0 → 0 |
| [063 把墊圈懸在刻線](https://senior-science.vercel.app/missions.html#centripetal/studio) | 位置對準與動態平衡容易混同。先造出正確位置卻缺一片墊圈的情境，再校正力。 | 2 | 4 → 7 | 9 → 0 | 13 → 0 |
| [064 鬆繩送球](https://senior-science.vercel.app/missions.html#angular-momentum/studio) | 原先對齊長箭頭即可。改短為方向預覽，實際放球後才顯示完整軌跡與一秒偏差。 | 2 | 3 → 8 | 45 → 0 | 69 → 0 |
| [065 轉盤指針急停](https://senior-science.vercel.app/missions.html#rotation/studio) | 先累積超過整圈且保留末速，再設計靜止煞停，區隔角位移與指針方位。 | 2 | 3 → 6 | 6 → 0 | 12 → 0 |
| [066 繩索的兩個極限](https://senior-science.vercel.app/missions.html#vertical-circle/studio) | 先找繞行極限，修正浮點微差導致零張力誤判脫離，再要求正張力餘裕。 | 2 | 2 → 4 | 3 → 0 | 5 → 0 |
| [067 相接的兩處彎道](https://senior-science.vercel.app/missions.html#banked-curve/studio) | 原本兩角度各自追零。先保留相同傾角，透過半徑差讀出過大向心加速度。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [068 飛輪配重孔](https://senior-science.vercel.app/missions.html#rotation-dynamics/studio) | 原本只要猜對對稱孔。先重心平衡求極速，再重現相同轉動慣量卻偏心的反例。 | 3 | 2 → 6 | 31 → 1 | 67 → 5 |
| [069 反向量測微小扭角](https://senior-science.vercel.app/missions.html#cavendish-balance/studio) | 先量半差所代表的引力，再取平均找零偏。游標改成可辨識兩種量的扭角尺。 | 2 | 4 → 8 | 1 → 0 | 15 → 0 |
| [070 彗星雙閘門](https://senior-science.vercel.app/missions.html#kepler-orbits/studio) | 以不同離心率得到相同週期，對照半長軸和速率比兩種限制。 | 2 | 2 → 4 | 1 → 0 | 2 → 1 |
| [071 雙脈衝換軌](https://senior-science.vercel.app/missions.html#satellite-orbit/studio) | 先定轉移橢圓，滑行至遠地點後才可修正速度。重調第一次脈衝會取消後段設定，避免兩次同地加速的誤解。 | 2 | 2 → 6 | 0 → 0 | 0 → 0 |
| [072 旋轉傘穿光環](https://senior-science.vercel.app/missions.html#conical-pendulum/studio) | 先固定較長繩只對準高度，再改繩長與角速度，區分半徑和高度的控制因素。 | 2 | 3 → 6 | 15 → 0 | 32 → 5 |

## 簡諧運動

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [073 磁扣釋放器](https://senior-science.vercel.app/missions.html#spring/studio) | 原本換車後試拉就能成功，先以同速重車暴露能量超支，再設法節能。 | 2 | 3 → 5 | 0 → 0 | 1 → 0 |
| [074 擺鐘的兩張門票](https://senior-science.vercel.app/missions.html#pendulum/studio) | 先取得反向過閘的假週期，對照同方向的完整週期，避免只背打卡時刻。 | 2 | 7 → 12 | 0 → 0 | 0 → 0 |
| [075 縫合相空間軌道](https://senior-science.vercel.app/missions.html#shm-energy/studio) | 同一能量占比仍可能整體反向，先辨識對蹠相點再預測後續位置。 | 2 | 3 → 4 | 0 → 0 | 0 → 0 |
| [076 阻尼器的兩次制動](https://senior-science.vercel.app/missions.html#damped-oscillation/studio) | 四開關容易猜中，改成三種同終值的制動時機對照，每次另推算第二輪剩餘機械能。 | 3 | 2 → 9 | 54 → 0 | 103 → 0 |
| [077 鞦韆的定向推手](https://senior-science.vercel.app/missions.html#resonance/studio) | 原三次推法僅八種。累積有號推量，先重現同向推的負功，再用同相驅動。 | 2 | 3 → 5 | 10 → 2 | 39 → 22 |
| [078 只留下反相模態](https://senior-science.vercel.app/missions.html#coupled-oscillators/studio) | 先令彈簧不伸縮而質心偏移，再交換兩條件分離兩個正常模態。 | 2 | 3 → 6 | 0 → 0 | 0 → 0 |
| [079 可倒轉的擺尺](https://senior-science.vercel.app/missions.html#physical-pendulum/studio) | 把看兩條曲線改為倒轉實際支點，兩端獨立計時。移動刀口後須重測，先找谷底，再跨谷找同週期。 | 2 | 2 → 10 | 3 → 0 | 13 → 0 |
| [080 扭擺配平盤](https://senior-science.vercel.app/missions.html#torsion-pendulum/studio) | 從緊湊配平改成向外配平，必須選擇扭絲剛度抵銷轉動慣量變化。 | 2 | 2 → 6 | 7 → 0 | 9 → 0 |
| [081 重組相位箭頭](https://senior-science.vercel.app/missions.html#resonance-phase-lag/studio) | 先隔離正交分量，再在固定力幅下調整相位，避免兩個滑鈕盲調。 | 2 | 2 → 4 | 2 → 0 | 13 → 0 |
| [082 擺球半徑的陷阱](https://senior-science.vercel.app/missions.html#pendulum-measure-g/studio) | 保留只量繩長的偏差作對照，讓修正擺長的理由可驗證。 | 2 | 4 → 7 | 0 → 0 | 3 → 0 |
| [083 一把尺量兩段伸長](https://senior-science.vercel.app/missions.html#spring-measure-k/studio) | 把零點誤認為原長的錯誤比例先實測，下一步以斜率外推修正。 | 2 | 6 → 9 | 1 → 0 | 0 → 0 |

## 流體與熱學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [084 雙浮筒裝貨](https://senior-science.vercel.app/missions.html#buoyancy/studio) | 大箱能達標卻有傾斜，透過更換箱型保持總重且配平。 | 2 | 5 → 8 | 3 → 0 | 16 → 3 |
| [085 排水杯接力](https://senior-science.vercel.app/missions.html#spring-scale-buoyancy/studio) | 以半浸沒的排水量先驗證部分浮力，區分當下浸沒量與歷史溢水量。 | 2 | 3 → 5 | 25 → 0 | 80 → 1 |
| [086 接回流速計](https://senior-science.vercel.app/missions.html#bernoulli/studio) | 原本只接兩孔。加入停滯壓與靜壓的跨段比較，避免把靜壓差當動壓。 | 3 | 2 → 6 | 33 → 0 | 90 → 17 |
| [087 粒子的壓力預算](https://senior-science.vercel.app/missions.html#gas/studio) | 將分子數與溫度的聯合作用拆開，先製造確切壓差，再加熱補償。 | 2 | 5 → 9 | 7 → 0 | 23 → 1 |
| [088 兩站活塞行程](https://senior-science.vercel.app/missions.html#gas-laws/studio) | 原流程依亮起的控制項操作即可。先拉出等溫端點，另鎖定已登記的終態。 | 2 | 4 → 5 | 0 → 0 | 15 → 6 |
| [089 分配兩塊暖石](https://senior-science.vercel.app/missions.html#heat/studio) | 原本隨便點兩塊石頭就通過。改成可調樣本熱容量、同時與依次接觸、每石只用一次，三種熱平衡相互比較。 | 3 | 2 → 7 | 127 → 0 | 128 → 1 |
| [090 氣缸畫出的迴圈](https://senior-science.vercel.app/missions.html#thermo1/studio) | 同一迴圈倒轉方向，讀出環路面積相同而功變號的差別。 | 2 | 4 → 8 | 3 → 0 | 9 → 1 |
| [091 閘門的合力作用線](https://senior-science.vercel.app/missions.html#hydrostatic-pressure/studio) | 拆穿支軸置中即可的直覺，先驗證合力歸零仍有力矩。 | 2 | 2 → 4 | 8 → 1 | 22 → 1 |
| [092 熔化到一半](https://senior-science.vercel.app/missions.html#phase-change/studio) | 以相同零度的不同冰水比例作對照，辨識升溫與潛熱。 | 2 | 4 → 7 | 16 → 0 | 14 → 3 |
| [093 修補兩扇保溫窗](https://senior-science.vercel.app/missions.html#heat-transfer/studio) | 原路線只有八種分配，加入單側厚封與非均衡雙窗，逐步辨認熱阻與漏熱率的關係。 | 3 | 3 → 9 | 29 → 0 | 37 → 2 |
| [094 鋼尺往哪裡長](https://senior-science.vercel.app/missions.html#thermal-expansion/studio) | 以固定於端點的碰壁案例，建立總伸長保持不變的分配直覺。 | 2 | 2 → 4 | 22 → 2 | 58 → 23 |
| [095 縮尺水管的相似流](https://senior-science.vercel.app/missions.html#viscosity-reynolds/studio) | 先固定速度驗證雷諾數不同，下一步反過來以雷諾數固定求流速。 | 2 | 4 → 7 | 1 → 0 | 8 → 1 |
| [096 液壓千斤頂的回程](https://senior-science.vercel.app/missions.html#continuity-hydraulic/studio) | 新增倒流記憶，必須觀察真的升過又落下，不能把初態當成回程。 | 2 | 5 → 7 | 9 → 1 | 43 → 25 |
| [097 分配一份熱量](https://senior-science.vercel.app/missions.html#heat-engine-principle/studio) | 先作最小收支表，再對照兩倍輸入與兩倍輸出，分辨內能及活塞位置。 | 2 | 5 → 8 | 17 → 0 | 23 → 2 |
| [098 壓住浮起的試片](https://senior-science.vercel.app/missions.html#density-lab/studio) | 先量輔助沉子體積，密度只在試片資料完整時才顯示，避免讀錯。 | 2 | 5 → 8 | 2 → 0 | 12 → 1 |
| [099 手動抽氣罩](https://senior-science.vercel.app/missions.html#atmospheric-pressure/studio) | 先找 150 N 失敗邊界，再比較下一次抽氣增加的有效拉力。 | 2 | 6 → 11 | 4 → 0 | 60 → 4 |
| [100 肥皂膜的滑桿](https://senior-science.vercel.app/missions.html#surface-tension/studio) | 以單面模型會下沉、雙面反而上拉的條件檢驗方向，再設計平衡。 | 2 | 3 → 5 | 2 → 0 | 17 → 2 |
| [101 不能倒掉的水](https://senior-science.vercel.app/missions.html#calorimetry-mixing/studio) | 等量添加看似對稱，先留下錯開中點的對照，要求辨認原杯水的貢獻。 | 2 | 4 → 8 | 17 → 1 | 39 → 15 |
| [102 讓兩邊的水面復位](https://senior-science.vercel.app/missions.html#u-tube-manometer/studio) | 比較同高水柱和油柱，先測壓力過補償的方向再找零位。 | 2 | 2 → 4 | 17 → 3 | 52 → 17 |
| [103 量熱器的公平比較](https://senior-science.vercel.app/missions.html#metal-specific-heat/studio) | 以不同質量造成相同溫升的反例，排除以單次讀數猜材料。 | 2 | 4 → 7 | 1 → 0 | 9 → 2 |
| [104 修復熱接點](https://senior-science.vercel.app/missions.html#heat-conduction/studio) | 保持中段最大熱阻，對照互換兩端後接點溫度如何偏移。 | 2 | 3 → 6 | 9 → 0 | 21 → 3 |
| [105 冷卻接力賽](https://senior-science.vercel.app/missions.html#newton-cooling/studio) | 原本只有兩種順序。新增停留時間，必須先找同溫異時的路徑，再用零溫差維持終溫。 | 3 | 2 → 9 | 57 → 0 | 58 → 1 |
| [106 汽門排練](https://senior-science.vercel.app/missions.html#four-stroke-engine/studio) | 舊題需記八步，先只處理吸氣末的密封，再進入完整循環。 | 2 | 8 → 11 | 0 → 0 | 4 → 0 |
| [107 扣掉漂移的載玻片](https://senior-science.vercel.app/missions.html#brownian-diffusion/studio) | 先用單顆粒子固定參考，改用群體中心後再以離群程度作選擇。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |

## 波動與聲音

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [108 逐格搬運波峰](https://senior-science.vercel.app/missions.html#wave-types/studio) | 從局部追峰過渡到完整離散波形，分清繩結位移與波的前進方向。 | 2 | 4 → 6 | 1 → 0 | 6 → 0 |
| [109 攔截雙峰脈衝](https://senior-science.vercel.app/missions.html#superposition/studio) | 先強化再相消，以相同位置與振幅鎖定極性的作用，修正取樣使峰值可精確讀到。 | 2 | 3 → 5 | 3 → 0 | 14 → 1 |
| [110 夾住不動的弦](https://senior-science.vercel.app/missions.html#standing-wave/studio) | 夾具位置不固定，先比較第四模態多出的中央節點，再指定第三模態。 | 2 | 4 → 8 | 2 → 0 | 2 → 0 |
| [111 相鄰波前的間距](https://senior-science.vercel.app/missions.html#doppler/studio) | 比較靜止與遠離的兩段間距，再換成靠近的等速波源，限制速度避免負波長。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 |
| [112 拍音校時器](https://senior-science.vercel.app/missions.html#beats/studio) | 用跨兩拍和相鄰兩峰交叉檢查，避免把峰數或高頻波形當成拍頻。 | 2 | 4 → 6 | 0 → 0 | 0 → 0 |
| [113 風琴管的改裝](https://senior-science.vercel.app/missions.html#resonance-tube/studio) | 先定位閉管基頻，再以開閉邊界選出相鄰的不同模態。 | 2 | 5 → 6 | 0 → 0 | 7 → 0 |
| [114 送回一個波谷](https://senior-science.vercel.app/missions.html#reflection-boundary/studio) | 同時追蹤兩次反射的符號，排除只看最終波形的誤判。 | 2 | 4 → 7 | 7 → 0 | 35 → 2 |
| [115 廣場雙擴音機](https://senior-science.vercel.app/missions.html#sound-intensity/studio) | 從聲強比設計距離，再實際單獨靜音取得各台讀值與總分貝，搬動音箱會作廢對應的舊讀值。 | 2 | 2 → 7 | 1 → 0 | 4 → 0 |
| [116 量筒裡的兩次轟鳴](https://senior-science.vercel.app/missions.html#air-column-resonance/studio) | 先用兩倍長度檢驗閉管缺偶次模態，再掃描下一真實共鳴。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 |
| [117 把砝碼分給兩條弦](https://senior-science.vercel.app/missions.html#string-wave-speed/studio) | 釐清速度高與到達早之別，先故意留下同時到達失敗的測量。 | 2 | 4 → 6 | 15 → 1 | 42 → 20 |
| [118 重建音色指紋](https://senior-science.vercel.app/missions.html#sound-properties/studio) | 以偶次諧波製造波形不對稱，讓學生從失配型態重建音色。 | 2 | 2 → 5 | 17 → 0 | 52 → 14 |
| [119 只接收兩層回聲](https://senior-science.vercel.app/missions.html#echo-ultrasound/studio) | 用標準回波校正時深換算器，原始波形不變，對照深度標尺調整後再收雙峰。 | 2 | 2 → 8 | 9 → 0 | 32 → 0 |
| [120 雙頻振動台](https://senior-science.vercel.app/missions.html#seismic-waves/studio) | 將無阻尼器和只裝阻尼器的放大量並列，留存兩個輸入的讀值，最後再改剛度。 | 3 | 5 → 10 | 4 → 0 | 29 → 0 |
| [121 追出震央的交點](https://senior-science.vercel.app/missions.html#seismic-triangulation/studio) | 先用兩站實際保留鏡像解，誤差只計已展開的圈，讓第三站具有判別意義。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 |
| [122 用拾音器刪掉泛音](https://senior-science.vercel.app/missions.html#string-harmonic-spectrum/studio) | 分開顯示激發與拾音的模態振幅，先確認各自造成的零點，再切回聯合頻譜。 | 3 | 2 → 7 | 38 → 0 | 91 → 0 |
| [123 雙向隔音牆](https://senior-science.vercel.app/missions.html#noise-barrier/studio) | 先測偏置牆只擋單向，再交換聲源鏡射比較，最後以共同高度限制解雙向遮蔽。 | 3 | 2 → 4 | 10 → 0 | 27 → 0 |
| [124 滑尺測半波長](https://senior-science.vercel.app/missions.html#resonance-tube-sound-speed/studio) | 讓同數值但缺峰頂定位的量測先成立，再區分可重現的峰值證據。 | 2 | 3 → 6 | 0 → 0 | 0 → 0 |
| [125 把斷掉的水波接回去](https://senior-science.vercel.app/missions.html#ripple-tank/studio) | 改變介質速比，讓學生把邊界相位連續的規則遷移到另一種水深。 | 2 | 2 → 4 | 1 → 0 | 7 → 0 |
| [126 在兩喇叭間排座位](https://senior-science.vercel.app/missions.html#sound-interference/studio) | 舊題任一相鄰峰谷可猜中，加入喇叭相位切換，在同一對位置驗證強弱對調。 | 2 | 2 → 5 | 34 → 0 | 84 → 0 |
| [127 找出漏進鐘罩的聲音](https://senior-science.vercel.app/missions.html#sound-vacuum/studio) | 新增同壓有墊、無墊實測，利用差值推算原底座貢獻，再保留低壓底噪，消除反覆按幫浦即過關的問題。 | 3 | 5 → 9 | 19 → 0 | 103 → 0 |

## 光學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [128 折射接力](https://senior-science.vercel.app/missions.html#snell/studio) | 先在水中從已知入射角追光，換玻璃後由指定落點逆推光源，必須換介質與對光。 | 2 | 2 → 5 | 0 → 0 | 2 → 0 |
| [129 把虛像描在鏡後](https://senior-science.vercel.app/missions.html#mirror/studio) | 先在預測像距實測屏幕無像，再改用反向延長線定位虛像，分清能見與可投影。 | 2 | 2 → 5 | 0 → 0 | 0 → 0 |
| [130 投影幕上的倒字](https://senior-science.vercel.app/missions.html#lens/studio) | 比較互換物距與像距所得的倒像，倍率改變但焦距不變。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [131 光具座的雙重曝光](https://senior-science.vercel.app/missions.html#lens-displacement/studio) | 加入偏焦校驗，先體驗只偏一公分的光斑落差，再取兩次真實成像位置。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 |
| [132 找出亮紋間的暗谷](https://senior-science.vercel.app/missions.html#double-slit/studio) | 先用雙縫夾出兩個週期，遮住第二縫保留原探頭位置，驗證原暗紋恢復亮度。 | 2 | 2 → 5 | 2 → 0 | 2 → 0 |
| [133 把感光片放進第一暗帶](https://senior-science.vercel.app/missions.html#diffraction/studio) | 固定已知狹縫測第一零點，再以全寬反設計狹縫，分清半寬全寬。 | 2 | 2 → 4 | 1 → 0 | 9 → 0 |
| [134 逐片轉動偏振方向](https://senior-science.vercel.app/missions.html#polarization/studio) | 從單片最佳值到兩片同軸反例，再分散轉角優化，加入實際拆裝中間偏振片的操作。 | 3 | 4 → 15 | 49 → 0 | 60 → 1 |
| [135 光譜雙狹縫](https://senior-science.vercel.app/missions.html#dispersion/studio) | 先有意納入單側雜訊，留下偏置光窗的邊界證據，再消除兩側雜訊。 | 2 | 2 → 5 | 26 → 0 | 46 → 7 |
| [136 挑出第二級藍光](https://senior-science.vercel.app/missions.html#grating/studio) | 先找紅光第二級剛好掠射的格距，再比較級次消失後仍存在的藍光。 | 2 | 3 → 5 | 2 → 0 | 8 → 1 |
| [137 不用鍍銀的轉角鏡](https://senior-science.vercel.app/missions.html#critical-angle/studio) | 分開轉向與全反射兩個條件，展示水中直角漏光及剛進全反射的非直角案例。 | 3 | 2 → 4 | 5 → 0 | 14 → 0 |
| [138 雙板平移補償](https://senior-science.vercel.app/missions.html#refraction-slab/studio) | 原本翻面再循環換厚度即可。新增材料選擇和連續拖尺，實測等厚異材殘差與過補償。 | 3 | 3 → 7 | 87 → 0 | 123 → 0 |
| [139 讓望遠鏡對焦星點](https://senior-science.vercel.app/missions.html#optical-instruments/studio) | 用三倍與四倍望遠鏡的鏡筒長度驗證倍率增大時筒長反而縮短。 | 2 | 2 → 5 | 9 → 0 | 25 → 3 |
| [140 把反光壓到一半](https://senior-science.vercel.app/missions.html#malus-law/studio) | 先連動兩片尋找共同角度，再解除機械連桿獨立旋轉，以不同絕對角得到相同相對夾角。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [141 兩批抗反射鍍膜](https://senior-science.vercel.app/missions.html#thin-film/studio) | 要求保留異色照在同一鍍膜時的反射殘差，對照重新鍍膜。 | 2 | 5 → 8 | 0 → 0 | 2 → 0 |
| [142 齒輪的暗與亮](https://senior-science.vercel.app/missions.html#fizeau-light-speed/studio) | 用同樣的半亮狀態在暗點前後辨別相位，強制保留先前暗點證據。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 |
| [143 針孔相機的取景框](https://senior-science.vercel.app/missions.html#shadow-pinhole/studio) | 先取得置中的縮小像，再保持中心把影像放大填滿，區分位置與尺寸兩種控制。 | 2 | 2 → 4 | 0 → 0 | 0 → 0 |
| [144 舞台上的雙燈校色](https://senior-science.vercel.app/missions.html#rgb-color-mixing/studio) | 以半亮度同色度的參考光，對照通道同比放大後總量改變的效果。 | 2 | 7 → 15 | 0 → 0 | 14 → 0 |
| [145 玻璃纖芯的入口](https://senior-science.vercel.app/missions.html#fiber-optics/studio) | 先保留高折射率外層的漏光，再找最大接收角，最後以換外層補救。 | 3 | 2 → 4 | 1 → 0 | 8 → 0 |
| [146 從黑板看到書頁](https://senior-science.vercel.app/missions.html#human-eye/studio) | 記錄視線換近而眼睛尚未調節的失焦量，說明再調焦的理由。 | 2 | 5 → 8 | 0 → 0 | 1 → 0 |
| [147 拍清楚掠過的號碼](https://senior-science.vercel.app/missions.html#camera-exposure/studio) | 分開清晰與曝光兩個目標，以欠曝照片為基準再用光圈補光。 | 2 | 4 → 7 | 19 → 0 | 40 → 6 |
| [148 把雷射束擴寬](https://senior-science.vercel.app/missions.html#lens-combination/studio) | 用四倍的準直條件建立凹凸鏡的間距規則，再轉移到三倍目標。 | 2 | 2 → 5 | 6 → 0 | 26 → 11 |
| [149 一燈照兩張圖](https://senior-science.vercel.app/missions.html#photometry-inverse-square/studio) | 紀錄兩幅畫的實際照度，不再只看差值，對照低燈與指定照度時的高度。 | 2 | 2 → 4 | 3 → 1 | 12 → 4 |
| [150 對稱光路的最小偏向](https://senior-science.vercel.app/missions.html#prism-spectrometer/studio) | 先量非對稱光路的偏向角，其後比較最小偏向狀態兩界面角度。 | 2 | 2 → 4 | 0 → 0 | 1 → 0 |
| [151 五環波帶片](https://senior-science.vercel.app/missions.html#fresnel-diffraction/studio) | 原先隨便關兩區也可能通過，改以同樣開放數量分別產生零與四倍強度，再預測三區焦點。 | 3 | 2 → 8 | 31 → 0 | 67 → 8 |
| [152 鏡面回光測焦距](https://senior-science.vercel.app/missions.html#lens-focal-measurement/studio) | 用尺標正確但回光未重合的假焦距，先排除把任意讀尺值認作焦距。 | 2 | 3 → 6 | 0 → 0 | 0 → 0 |
| [153 從斜視光線找硬幣](https://senior-science.vercel.app/missions.html#apparent-depth/studio) | 先把 5° 的近軸估計和幾何值並列，改以 30° 斜視找出近軸公式的限制。 | 2 | 2 → 5 | 0 → 0 | 1 → 0 |
| [154 走廊裡的反射信號](https://senior-science.vercel.app/missions.html#plane-mirror/studio) | 先設定可量化的瞄準誤差，顯示鏡心與準星座標，再由落點偏差回推修正量。 | 2 | 2 → 4 | 1 → 0 | 6 → 0 |
| [155 消掉櫥窗反光](https://senior-science.vercel.app/missions.html#brewster-angle/studio) | 先用 s 偏振找出幾何上的直角，再做混合與 p 偏振控制比較，避免只掃最小值。 | 3 | 2 → 6 | 3 → 0 | 5 → 0 |

## 電場與電路

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [156 懸在兩球之間](https://senior-science.vercel.app/missions.html#coulomb/studio) | 原題只需換極再拖點。先在中點固定幾何、比較同向與反向合力，區分等距和等力。 | 3 | 2 → 5 | 0 → 0 | 0 → 0 |
| [157 替燈絲配限流片](https://senior-science.vercel.app/missions.html#ohms/studio) | 原開關數有限容易窮舉。先用不同片數重現相同電流，再調電源與固定電源各做一次等功率設計。 | 4 | 3 → 13 | 32 → 0 | 84 → 0 |
| [158 重接量測線](https://senior-science.vercel.app/missions.html#iv-measurement/studio) | 接對一支表筆就容易過關。先測小電阻的反向壓降，讓兩支表筆和極性都不可忽略。 | 3 | 2 → 6 | 32 → 0 | 83 → 5 |
| [159 找回縱軸截距](https://senior-science.vercel.app/missions.html#closed-circuit-emf/studio) | 直線外推容易淪為對點。先以半安培間隔實測端電壓差，再用較寬基線推截距。 | 2 | 4 → 7 | 0 → 0 | 6 → 0 |
| [160 拼出替代電阻](https://senior-science.vercel.app/missions.html#resistors/studio) | 四種總電阻可猜。先尋極值，再新增連續可拖的分流尺，要求用並聯支路電壓相等獨立推算電流比。 | 3 | 2 → 6 | 76 → 0 | 125 → 5 |
| [161 閃光燈預充](https://senior-science.vercel.app/missions.html#capacitor/studio) | 原本按順序充放電即可。先只充一個時間常數，再量同樣一秒的放電，觀察不同路徑的效果。 | 2 | 6 → 10 | 0 → 0 | 7 → 1 |
| [162 電橋的雙重校驗](https://senior-science.vercel.app/missions.html#wheatstone/studio) | 原題兩次都是追零。先改標準臂把原有平衡故意打破，量偏差而非只看指針到中點。 | 3 | 3 → 6 | 5 → 0 | 56 → 6 |
| [163 兩段偏轉的電子束](https://senior-science.vercel.app/missions.html#e-deflection/studio) | 兩個拖點與電流平衡過像。新增可移除的狹縫與無場飛行段，預測打在哪一格，以出射斜率區分零位移和零垂直速度。 | 2 | 2 → 7 | 6 → 0 | 12 → 0 |
| [164 斷路偵修台](https://senior-science.vercel.app/missions.html#circuit-sandbox/studio) | 三個開關容易窮舉。先分開診斷同電流的兩條支路，再新增斷絲故障，需確證平行支路獨立並復原。 | 3 | 3 → 9 | 71 → 0 | 123 → 2 |
| [165 兩個節點的電流帳](https://senior-science.vercel.app/missions.html#kirchhoff/studio) | 原題逐個歸零。先造一個整體守恆但局部失衡的反例，凸顯節點的必要性。 | 2 | 2 → 4 | 0 → 0 | 4 → 0 |
| [166 不抽電流的測壓法](https://senior-science.vercel.app/missions.html#meter-loading/studio) | 原題拔表後只要找零。先嘗試在有負載時精確平衡，辨認刻度解析度造成的殘差。 | 2 | 4 → 7 | 2 → 0 | 6 → 0 |
| [167 讓感測器躲進空腔](https://senior-science.vercel.app/missions.html#electrostatic-shield/studio) | 原儀表只計圈入支數，暴力操作易碰巧達標。改讀有屏蔽保證的探針數，先分區屏蔽，再讓外部電荷左右交換，兩次驗證同一空腔。 | 3 | 2 → 9 | 31 → 0 | 70 → 0 |
| [168 線圈續流接力](https://senior-science.vercel.app/missions.html#rl-transient/studio) | 原續流開關容易連按過關。先測無附加電阻的殘流，再新增可變續流支路和限定電流窗，實際積分每步衰減。 | 2 | 4 → 8 | 32 → 0 | 114 → 0 |
| [169 整流橋的四扇單行門](https://senior-science.vercel.app/missions.html#diode-rectifier/studio) | 翻兩顆容易猜對。先建立無短路的斷流和相反整流，再加入兩個半週獨立驗收，改向須重新取樣。 | 3 | 2 → 8 | 55 → 0 | 90 → 0 |
| [170 雙色串燈的方向](https://senior-science.vercel.app/missions.html#semiconductor-led/studio) | 兩顆串聯燈容易靠翻轉過關。先證明單顆反向就能封鎖整串，分離方向與限流因素。 | 3 | 3 → 8 | 12 → 0 | 47 → 3 |
| [171 量出半週的延遲](https://senior-science.vercel.app/missions.html#oscilloscope/studio) | 原來只需擺兩條游標。新增延遲副本和波形相加模式，實看整週加倍、半週相消，同時檢查兩個過零斜率。 | 2 | 2 → 6 | 3 → 0 | 12 → 0 |
| [172 不用接觸也能帶電](https://senior-science.vercel.app/missions.html#electrostatic-induction/studio) | 只看金箔分開容易誤以為導體帶電。先找出分箔但淨電荷仍為零，再故意先移棒觀察放電。 | 3 | 4 → 8 | 25 → 0 | 86 → 17 |
| [173 三秒熱印章](https://senior-science.vercel.app/missions.html#electric-heating/studio) | 原題只分熱量總和，亂按也可能符合。先比較不同電壓相同時間的放熱，再要求兩次溫和脈衝夾住強脈衝。 | 2 | 5 → 8 | 6 → 0 | 26 → 0 |
| [174 三格用電排班](https://senior-science.vercel.app/missions.html#household-circuit/studio) | 排班已有三格資源約束，保留。先在模擬器找出最小超載組合，辨認哪些設備必須錯開。 | 2 | 7 → 9 | 0 → 0 | 0 → 0 |
| [175 鎖住載波與頻寬](https://senior-science.vercel.app/missions.html#rlc-resonance/studio) | 拖電阻換電容容易只看數字。先做固定峰位、頻寬減半，再刻意把峰調往低頻。 | 3 | 2 → 6 | 4 → 0 | 19 → 0 |
| [176 夜燈的亮暗邏輯](https://senior-science.vercel.app/missions.html#voltage-divider/studio) | 原有兩次試燈能驗收，加入不換臂的反向案例，排除只調門檻就能反轉亮暗的誤解。 | 2 | 5 → 7 | 0 → 0 | 3 → 0 |
| [177 記憶兩次短按](https://senior-science.vercel.app/missions.html#rc-timer/studio) | 時序目標清楚，先設計快速響應的反例，讓學生看見短時間常數為什麼會誤觸。 | 2 | 4 → 6 | 0 → 0 | 0 → 0 |
| [178 電鍍轉盤](https://senior-science.vercel.app/missions.html#electrolysis/studio) | 原題只用析出，沒有逆向證據。新增剝層操作，確認同量反向電量能把鍍層拿回。 | 2 | 5 → 9 | 1 → 0 | 24 → 2 |
| [179 替錄音機挑濾波模組](https://senior-science.vercel.app/missions.html#bode-low-pass/studio) | 原本只看高低兩端能否驗收。先用單級測截止點，觀察半功率時分貝值。 | 2 | 5 → 7 | 0 → 0 | 0 → 0 |
| [180 一刀剪出分流器](https://senior-science.vercel.app/missions.html#wire-resistivity/studio) | 同一滑桿兼顧阻值比和等效值。先以等長、兩種線徑驗證等分不等於固定總阻值。 | 3 | 3 → 8 | 7 → 0 | 18 → 3 |
| [181 冷熱兩端的風扇試車](https://senior-science.vercel.app/missions.html#resistance-vs-temperature/studio) | 原條件鼓勵選負溫係數。先用相反特性的探頭作低溫啟動器，避免只認探頭代號。 | 2 | 5 → 7 | 1 → 0 | 3 → 0 |
| [182 探針畫等位弧](https://senior-science.vercel.app/missions.html#equipotential-mapping/studio) | 原目標只求三個相同電壓。新增直線排列的反例，揭示同一橫座標仍有電位差。 | 2 | 3 → 6 | 0 → 0 | 0 → 0 |
| [183 繞過高地的搬運帳](https://senior-science.vercel.app/missions.html#electric-potential/studio) | 原題只認 C、E 兩站，先繞過最高點再到同電位終點，讓兩條路有可比較的功。 | 2 | 4 → 6 | 3 → 0 | 40 → 8 |
| [184 拉開極板，存下機械功](https://senior-science.vercel.app/missions.html#parallel-plate-capacitor/studio) | 只做定電量拉板容易誤以為拉開就會增能。先在定電壓下拉至同間距，記錄相反結果。 | 2 | 3 → 4 | 2 → 0 | 5 → 0 |
| [185 一塊布，三筆電荷帳](https://senior-science.vercel.app/missions.html#triboelectric/studio) | 多按幾次可能剛好達標。先探索分離後重接造成的分數電量，檢驗電荷守恆。 | 2 | 6 → 9 | 16 → 0 | 14 → 7 |

## 磁場與電磁感應

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [186 把磁針放回零場](https://senior-science.vercel.app/missions.html#current-field/studio) | 原本與庫侖力幾乎同操作。先讓電流反向找最小殘場，再讓學生夾住零場兩側並驗證中心。 | 3 | 2 → 9 | 11 → 0 | 38 → 0 |
| [187 半圓回旋門](https://senior-science.vercel.app/missions.html#lorentz/studio) | 原本可直接瞄準狹縫。先用半徑標定反向偏轉，在發射後再反推目標磁場。 | 2 | 3 → 6 | 5 → 0 | 18 → 0 |
| [188 用磁通量寫三拍訊號](https://senior-science.vercel.app/missions.html#induction/studio) | 原題只有磁通量不停變化的波形。先創造穩定非零磁通而電壓為零的第二拍，避免誤認有磁通就有電壓。 | 2 | 6 → 9 | 0 → 0 | 0 → 0 |
| [189 只在回程踩煞車](https://senior-science.vercel.app/missions.html#lenz/studio) | 原題只需操作開關。加入翻轉磁鐵，比較不同朝向的去回受力與感應磁極，保留兩段力的方向。 | 3 | 4 → 10 | 29 → 0 | 89 → 2 |
| [190 在轉子上裝感測器](https://senior-science.vercel.app/missions.html#ac-generator/studio) | 原題直接找兩個峰谷。新增負電壓峰與零磁通的同位標記，分清正負和相位。 | 2 | 4 → 7 | 0 → 0 | 0 → 0 |
| [191 雙電壓繞組抽頭](https://senior-science.vercel.app/missions.html#transformer/studio) | 只輪流點插頭便能湊出電壓。新增跨抽頭電表，先比較共點零壓與異點差壓，最後在雙燈輸出下驗證。 | 3 | 4 → 14 | 65 → 0 | 117 → 2 |
| [192 分流兩束氖離子](https://senior-science.vercel.app/missions.html#mass-spec/studio) | 原本只是定位兩個收集器。先試同速同電荷是否會共用收集器，觀察同位素分歧。 | 2 | 3 → 6 | 0 → 0 | 1 → 0 |
| [193 讓懸線剛好鬆弛](https://senior-science.vercel.app/missions.html#ampere-force/studio) | 原本只反向再調長。加上過補償試驗，讓學生辨認剪線後的合力與單看磁力的不同。 | 2 | 3 → 6 | 1 → 0 | 8 → 1 |
| [194 往返都替同一端送電](https://senior-science.vercel.app/missions.html#motional-emf/studio) | 去回都同極性容易忘記原始效應。先刻意不換線，對照等速往返的反向電壓。 | 2 | 4 → 7 | 1 → 0 | 4 → 0 |
| [195 磁通量搬家](https://senior-science.vercel.app/missions.html#rail-rods/studio) | 原題移動目標較完整，先讓兩棒縮合，讀出中心不動與面積改變的預報，再執行相反任務。 | 2 | 6 → 8 | 0 → 0 | 4 → 0 |
| [196 彈簧指針的 60 度刻線](https://senior-science.vercel.app/missions.html#coil-torque/studio) | 原來只需對準刻線後循環電流。先讓通電線圈力矩歸零，區分無電流與無力臂。 | 2 | 4 → 9 | 1 → 0 | 8 → 0 |
| [197 消掉霍爾電表的零偏](https://senior-science.vercel.app/missions.html#hall-effect/studio) | 原題與電橋同為歸零。先讓負磁場讀值歸零，觀察這種單點校正如何放大另一端。 | 2 | 4 → 9 | 5 → 0 | 33 → 5 |
| [198 平行電流的天平](https://senior-science.vercel.app/missions.html#current-balance/studio) | 原本只要換向移砝碼。先把砝碼放到與導線相同的力臂，觀察同向電流仍不一定平衡。 | 3 | 2 → 5 | 6 → 0 | 21 → 2 |
| [199 渦電流緩降跑道](https://senior-science.vercel.app/missions.html#eddy-current/studio) | 原流程已有熱分配。先做集中制動，實測第一區過熱的反例，再找分散策略。 | 2 | 7 → 10 | 1 → 0 | 4 → 0 |
| [200 讓交叉偏振片透光](https://senior-science.vercel.app/missions.html#em-polarization/studio) | 原來只放對位置與角度。先用同一轉角換兩種插槽，取得相反的透光結果再做最佳化。 | 3 | 2 → 6 | 11 → 0 | 22 → 0 |
| [201 在屋頂架設對稱偶極](https://senior-science.vercel.app/missions.html#antenna-resonance/studio) | 原來與雙環磁場皆對稱拖點。新增可獨立移動的饋入點，先製造頻率對但電流峰偏移的天線，再配合屋頂位置重新匹配。 | 2 | 2 → 5 | 0 → 0 | 0 → 0 |
| [202 校正偏航的羅盤](https://senior-science.vercel.app/missions.html#compass-field/studio) | 原來兩條線圈各輪流點擊。新增單分量檢查和方位尺，用兩個表面成功的偏差例子作最後雙條件校正。 | 3 | 5 → 10 | 39 → 0 | 95 → 0 |
| [203 吊起鐵片的省電線圈](https://senior-science.vercel.app/missions.html#electromagnet/studio) | 原實驗已有多種條件。先試辨認耗電達標但磁場不足的設計，強調兩者不能混用。 | 2 | 6 → 9 | 1 → 0 | 8 → 0 |
| [204 起動電阻交棒](https://senior-science.vercel.app/missions.html#dc-motor/studio) | 原來只靠輪換電阻與推進。加入細調電阻後驗證兩種不同起動電流，確認起步後電流變小的原因。 | 3 | 7 → 12 | 2 → 0 | 66 → 0 |
| [205 用反向電流找回地磁方向](https://senior-science.vercel.app/missions.html#tangent-galvanometer/studio) | 和霍爾計一樣有反向校正。先移動的是座標零點，量兩針之夾角而非讓其中一筆剛好為零。 | 2 | 4 → 8 | 0 → 0 | 5 → 0 |
| [206 替離子守住加速相位](https://senior-science.vercel.app/missions.html#cyclotron-frequency/studio) | 原題只需連續三次按鍵。先錯設為半週電場週期，揭示第一次成功、第二次卻反向。 | 2 | 5 → 8 | 0 → 0 | 0 → 0 |
| [207 讓第二線圈只響一長一短](https://senior-science.vercel.app/missions.html#mutual-induction/studio) | 原題用給定波形。先用一秒和兩秒的斜坡配出同一電壓，檢驗決定電壓的是變化率。 | 3 | 6 → 9 | 0 → 0 | 1 → 0 |
| [208 兩環夾出的均勻磁區](https://senior-science.vercel.app/missions.html#biot-savart-axis/studio) | 新增線圈反接，看到中央抵銷與兩端反向。再比較同向中央凸起、凹陷，找出平坦磁區。 | 4 | 2 → 9 | 1 → 0 | 3 → 0 |
| [209 不拆外殼量線圈長度](https://senior-science.vercel.app/missions.html#solenoid-field/studio) | 原本只找半高。先測兩側外部漏場有多遠，區分探測得到磁場的位置與線圈實際邊界。 | 2 | 4 → 8 | 0 → 0 | 0 → 0 |
| [210 替觀測站開兩扇頻窗](https://senior-science.vercel.app/missions.html#em-spectrum/studio) | 原本只對頻道數。先用不開陷波的濾波器隔離最窄頻帶，找出夾在目標中間的第三束訊號。 | 2 | 3 → 5 | 3 → 0 | 9 → 0 |

## 近代物理與宇宙學

| 實作 | 複核與調整 | 階段 | 操作數 | 8 次 | 24 次 |
|---|---|---:|---:|---:|---:|
| [211 盲測金屬的兩條截止線](https://senior-science.vercel.app/missions.html#photoelectric/studio) | 原有雙截止線較扎實。新加入固定反向電壓的盲測對照，讓相同儀表條件下的零與非零電流成為推理依據。 | 3 | 9 → 18 | 0 → 0 | 0 → 0 |
| [212 把衰變曲線摺半](https://senior-science.vercel.app/missions.html#halflife/studio) | 直接找兩個半高點易忽略背景。先量未扣背景的假半衰，再觀察相等間隔的兩次讀數。 | 2 | 5 → 7 | 0 → 0 | 0 → 0 |
| [213 看不見的一次跳變](https://senior-science.vercel.app/missions.html#millikan/studio) | 原本追逐兩次零位。先測多一個電子、不變電壓的向上淨力，建立改電壓前的判斷。 | 2 | 5 → 8 | 0 → 0 | 1 → 0 |
| [214 把散射束送進側門](https://senior-science.vercel.app/missions.html#rutherford/studio) | 偏移和動能可混淆。先做正碰，再在同一高動能下比較擦邊射入與偏角。 | 3 | 5 → 11 | 0 → 0 | 0 → 0 |
| [215 小而亮的藍白星](https://senior-science.vercel.app/missions.html#blackbody/studio) | 新增觀測距離，製造接收通量相同但光度不同的反例，再回到光譜與本質光度問題。 | 3 | 2 → 7 | 0 → 0 | 4 → 0 |
| [216 分辨兩束穿透訊號](https://senior-science.vercel.app/missions.html#radiation-shielding/studio) | 原題連點同種濾片容易碰巧答中。先找出兩色同樣削弱到八分之一的組合，再設計選擇性削弱。 | 2 | 5 → 7 | 3 → 0 | 14 → 5 |
| [217 先選速度，再量比荷](https://senior-science.vercel.app/missions.html#cathode-ray-em/studio) | 原本只追零與量半徑。先在束流偏下和偏上各留一筆，把無偏轉條件夾住再測比荷。 | 3 | 3 → 7 | 0 → 0 | 0 → 0 |
| [218 消除混合光譜的殘線](https://senior-science.vercel.app/missions.html#spectroscopy/studio) | 原題對齊混合光譜即可。先鎖定一種成分，再故意加入干擾燈，辨認吻合條數與殘線數的差異。 | 3 | 3 → 9 | 0 → 0 | 6 → 0 |
| [219 屋頂的陰影旁路](https://senior-science.vercel.app/missions.html#solar-cell/studio) | 原本旁路後調負載。先量未旁路時的上限，再用同一負載觀察旁路效果，避免誤認減少面板必定變差。 | 3 | 2 → 5 | 3 → 0 | 10 → 0 |
| [220 分配計數器的十秒鐘](https://senior-science.vercel.app/missions.html#geiger-statistics/studio) | 原計數預算已有條件。先量等時分配的誤差作為基準，區分公平分配和統計精度。 | 2 | 5 → 8 | 3 → 0 | 10 → 0 |
| [221 同位素離子雙胞胎](https://senior-science.vercel.app/missions.html#atom-structure/studio) | 連按粒子可直接湊數。先構造與鎂離子等電子、同質量數但非同元素的反例。 | 2 | 7 → 11 | 0 → 0 | 0 → 0 |
| [222 一顆氫原子，三色接力](https://senior-science.vercel.app/missions.html#bohr-hydrogen/studio) | 依序按三層很容易猜中。比較直接跳到基態和經中間態的光子數、波段與總能量，再做三色接力。 | 3 | 3 → 6 | 7 → 0 | 25 → 7 |
| [223 閉合電子波的接縫](https://senior-science.vercel.app/missions.html#matter-wave/studio) | 原本只按兩次整波。加入接縫近半波相差的反例，先辨認相位不連續。 | 2 | 4 → 5 | 0 → 0 | 0 → 0 |
| [224 校對光譜的短波端](https://senior-science.vercel.app/missions.html#x-ray-tube/studio) | 原題轉到短波端後連按即可。改為先在虛擬光譜上保留同功率、不同截止線的對照資料。 | 2 | 4 → 6 | 15 → 0 | 41 → 9 |
| [225 把光鎖進天平盒](https://senior-science.vercel.app/missions.html#mass-energy/studio) | 原題只調一組能量差。先讓兩盒都增加質量但天平不偏，區分總量與差量。 | 2 | 6 → 12 | 0 → 0 | 34 → 0 |
| [226 讓世代接力穩定下來](https://senior-science.vercel.app/missions.html#nuclear-chain-reaction/studio) | 原抽象世代模型只追固定圖樣。增加非單調反例，要求先減半再恢復原值，辨認總倍率與逐代倍率。 | 2 | 6 → 14 | 0 → 0 | 4 → 0 |
