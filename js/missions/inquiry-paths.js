/* Questions for the instrument, including the one a student visits next.
   Each example is a public setting value or [x,z], never a reading or a
   solution. On a sealed instrument only the visible control is named. */
window.ProbeLab.inquiry.paths=new Map([
  ["uniform-accel",{
    predict:"滑車在 1 到 2 s 之間走的路程，跟 0 到 1 s 之間一樣長嗎？", settings:[0,1,2],
    to:"chase-and-meet", bridge:"改追蹤兩車相距多遠。從 0 到 2 s，車距每秒縮短的量會相同嗎？", compare:[0,1,2]
  }],
  ["freefall",{
    predict:"把放球高度從 1 m 提到 4 m，落地時間會變成四倍，還是不到四倍？", settings:[1,4],
    to:"pendulum-measure-g", bridge:"改用每次都晚停的碼錶量單擺。擺動十個週期的讀值，會剛好是一個週期的十倍嗎？", compare:[1,10]
  }],
  ["projectile",{
    predict:"同樣把仰角調高 5°，從 10° 還是從 40° 起調，射程增加得比較多？", settings:[10,15,40,45],
    to:"e-deflection", bridge:"換成水平射入的電子。速率從 4 × 10⁷ m/s 加倍，板間電壓從 20 V 調到 80 V，能在不同的時間到達同一個出口位置嗎？", compare:[[4,20],[8,80]]
  }],
  ["relative-motion",{
    predict:"對水船速維持 6 m/s，船頭朝上游偏 25°，會比直指對岸花更多時間嗎？", settings:[[6,0],[6,25]],
    to:"motional-emf", bridge:"漂移有正負之分。固定磁場，讓導棒以相同速率反向滑動，兩端電壓怎麼變？", compare:[[-2,1],[2,1]]
  }],
  ["ticker-tape",{
    predict:"打點週期變成兩倍，和加速度變成四倍，會讓第 4、5 點的間距增加一樣多嗎？", settings:[[1,20],[4,20],[1,40]],
    to:"oscilloscope", bridge:"換看示波器。橫軸每格的時間加倍，畫面上的週期數、波形高度，哪一個會變，還是兩個都變？", compare:[[0.5,1],[1,1]]
  }],
  ["measurement-error",{
    predict:"換成長度兩倍的量塊，這把可疑量尺的讀值也會變成兩倍嗎？", settings:[25,50],
    to:"meter-loading", bridge:"換內電阻較大的伏特計。從 5 換成 10 kΩ，或從 15 換成 20 kΩ，哪一次能讓誤差降低較多個百分點？", compare:[5,10,15,20]
  }],
  ["terminal-velocity",{
    predict:"信件比相機輕，配的傘卻有較小的阻力係數。哪一件會降得比較快？", settings:[0,1],
    to:"eddy-current", bridge:"煞車後 0.25 s，比較 b 為 0.3 和 0.8 kg/s 的兩塊板。用 P = bv² 反推，發熱功率較大的那一次，滑車也比較快嗎？", compare:[0.3,0.8]
  }],
  ["motion-sensor",{
    predict:"反射板遠離時，從 1 到 2 s 和從 2 到 3 s，聲波往返時間增加得一樣多嗎？", settings:[1,2,3],
    to:"echo-ultrasound", bridge:"把反射板從 36 cm 移到 45 cm。用移動的 9 cm 除以兩次回波的到時差，會得到聲速，還是得再乘上一個係數？", compare:[36,45]
  }],
  ["reaction-time",{
    predict:"初速從 8 m/s 或 20 m/s 各提高 2 m/s，哪一次的總停車距離增加得比較多？", settings:[8,10,20,22],
    to:"crumple-zone", bridge:"先不計反應時間。同一輛測試車把緩衝時間拉長為兩倍，能減少平均力又不多占空間嗎？", compare:[[1200,0.2],[1200,0.4]]
  }],
  ["chase-and-meet",{
    predict:"後車起初的速率較大，位置卻落後 16 m。經過 1 s 和 3 s 時，各是哪輛車領先？", settings:[1,3],
    to:"rail-rods", bridge:"讓兩根導棒在軌道上滑行。若兩棒的速率都提高 1 m/s，只看最後的間距和電流，能察覺這個改變嗎？", compare:[[1,2],[2,3]]
  }],
  ["vernier-micrometer",{
    predict:"主尺的整毫米讀數是 7 mm，游標第 46 格重合。厚度比較接近 7 mm 還是 8 mm？", settings:[[7,0],[7,46],[8,0]],
    to:"measurement-error", bridge:"刻度細也可能量不準。用可疑的尺量 10 mm 和 100 mm 量塊，較長的量塊會有較大的毫米誤差嗎？", compare:[10,100]
  }],
  ["inertia",{
    predict:"放手後的第一秒和第五秒，哪一秒內兩輛車拉開的距離比較大？", settings:[0,1,4,5],
    to:"uniform-accel", bridge:"只看一輛會折返的滑車。計時範圍內的第一秒和最後一秒，滑車走的距離會相同、方向卻相反嗎？", compare:[0,1,7,8]
  }],
  ["newton2",{
    predict:"阻力不變，拉力從 4 N 加到 8 N，箱子的加速度也會加倍嗎？", settings:[4,8],
    to:"table-hanger", bridge:"吊籃從 1.8 kg 加到 2.4 kg，吊籃重量扣掉木塊受到的動摩擦力後，差值加倍。整組的加速度也會加倍嗎？", compare:[1.8,2.4]
  }],
  ["incline",{
    predict:"不換襯墊，只把坡角從 20° 加大到 40°，下滑加速度和正向力都會增加嗎？", settings:[[20,0.1],[40,0.1]],
    to:"banked-curve", bridge:"把斜面彎成車道。若每公斤車體質量可用的靜摩擦力最多為 1 N，傾角 20°、30°、40° 中哪些能讓車子不打滑？", compare:[20,30,40]
  }],
  ["incline-applied-force",{
    predict:"沿斜面上拉，拉力從 3 N 加到 5 N 和從 15 N 加到 17 N，摩擦力大小的變化一樣嗎？", settings:[3,5,15,17],
    to:"friction", bridge:"換到水平面推木塊。推力從 11 N 增至 15 N，增加的 4 N 會全部反映在合力上，還是有一部分被摩擦力抵銷？", compare:[11,15]
  }],
  ["table-hanger",{
    predict:"吊籃含砂質量從 1.2 kg 或 1.6 kg 起算，各加 0.2 kg 的砂，哪一次對加速度的影響較大？", settings:[1.2,1.4,1.6,1.8],
    to:"atwood", bridge:"把砝碼從右盤搬到左盤。左盤原有 1 kg 或 4 kg，各搬來 1 kg，哪一次使繩張力改變較多？", compare:[1,2,4,5]
  }],
  ["rope-over-edge",{
    predict:"兩條繩子都垂下 1 m。放手瞬間，總長 8 m 的繩子和 4 m 的繩子，繩結的加速度相同嗎？", settings:[[4,1],[8,1]],
    to:"newton2", bridge:"這次用測力計拉動箱子。箱子滑行時有阻力，拉力設為 0、2 或 4 N，哪一檔能讓加速度為零？", compare:[0,2,4]
  }],
  ["friction",{
    predict:"用 11 N 推木塊，木塊受到的摩擦力會比用 9 N 推時大嗎？", settings:[4,9,11],
    to:"conveyor-friction", bridge:"輸送帶以 3 m/s 前進。把果箱的送入速率從 2 m/s 降到 1 m/s，最初的相對速率加倍，摩擦生熱也會加倍嗎？", compare:[2,1]
  }],
  ["wall-friction",{
    predict:"水平夾力從 25 N 或 45 N 起，各加 15 N，摩擦力的餘量會增加一樣多嗎？", settings:[25,40,45,60],
    to:"atmospheric-pressure", bridge:"改用氣壓把兩個半球壓緊。開口面積變成兩倍後，每邊得多用多少拉力？", compare:[5,10,15]
  }],
  ["stacked-block-friction",{
    predict:"推底板的力固定在 12 N。貨物變重後，即使同步加速度變小，所需的摩擦力也會變大嗎？", settings:[[1,12],[4,12]],
    to:"skateboard-push", bridge:"換兩人踩滑板互推。推的時間相同，同伴的質量變成兩倍，兩人的分離速率會減半嗎？", compare:[[0.4,30],[0.4,60]]
  }],
  ["two-rope-equilibrium",{
    predict:"左吊索的仰角固定在 30°，右吊索從 20° 調到 80°，哪邊的張力變化較大？", settings:[[30,20],[30,80]],
    to:"truss-bridge", bridge:"橋的形狀也會影響桿件受力。橋上的載重不變，只把兩座橋墩拉開，能讓上弦桿受到的壓力加倍嗎？", compare:[4,8,16]
  }],
  ["conveyor-friction",{
    predict:"果箱以 0、2.5 或 5 m/s 送上輸送帶，從接觸到同速，哪一次產生的熱最多？", settings:[0,2.5,5],
    to:"momentum-cons", bridge:"現在讓兩輛車碰撞後扣在一起。空車以兩倍的速率撞上靜止車，損失的動能會增加多少？", compare:[[0,2.5],[0,5]]
  }],
  ["atwood",{
    predict:"把 10 kg 砝碼分裝兩盤，一邊 1 kg、另一邊 9 kg，或各放 5 kg，哪種分法的繩張力較大？", settings:[1,5,9],
    to:"pulley-system", bridge:"用滑輪把月亮和城堡布景各升高 1 m。拉力較小的那一次，拉繩子做的功也比較少嗎？", compare:[0,1]
  }],
  ["newton3",{
    predict:"比較兩次冰上互推。藍衣選手受到的推力較大，黃衣選手卻比較輕。誰的加速度計讀值較大？", settings:[1,2],
    to:"current-balance", bridge:"導線對秤上的磁鐵施力。電流從 1 A 調到 2 A，變成兩倍的是秤的讀值，還是讀值與未通電時的差？", compare:[0,1,2]
  }],
  ["torque-equilibrium",{
    predict:"右掛鉤從 0.25 m 分兩次等距移到 0.75 m，淨力矩每次改變一樣多嗎？", settings:[0.25,0.5,0.75],
    to:"center-of-mass", bridge:"讓砝碼留在兩端，右端分別掛 2 kg 和 6 kg。平衡時左右兩力臂的長度比，會接近左右質量比，還是它的倒數？", compare:[2,6]
  }],
  ["force-table",{
    predict:"第三條繩的張力設為 3 N。向西拉和向南拉，哪一種的合力比較小？", settings:[[0,3],[1,3]],
    to:"compass-field", bridge:"試著像合成拉力那樣合成磁場。向東分量固定為 10 μT，只改南北分量，能讓指南針偏過正東嗎？", compare:[2,5]
  }],
  ["hookes-law",{
    predict:"掛鉤本身也有重量。最先和最後加上的 1 N 砝碼，會讓指針各移動一樣遠嗎？", settings:[0,1,4,5],
    to:"spring-measure-k", bridge:"另一把尺在沒掛砝碼時，指針就偏離了零點。砝碼從 25 g 換成 50 g，指針讀值會加倍嗎？", compare:[25,50]
  }],
  ["apparent-weight",{
    predict:"電梯上行時，加速、等速、減速，哪一段秤的讀值最小？", settings:[0,3,4],
    to:"spring-scale-buoyancy", bridge:"把重 6 N 的柱體浸入液體。排液量從 50 mL 增到 100 mL，會加倍的是浮力、彈簧秤讀值，還是兩者都會？", compare:[50,100]
  }],
  ["spring-series-parallel",{
    predict:"用一根彈簧常數為 60 N/m 的彈簧吊住 6 N 的重物。再並聯一根相同的彈簧，總伸長怎麼變？", settings:[[1,60],[2,60]],
    to:"resistors", bridge:"讓電流也能分流。三個電阻全並聯，或先把兩個串聯再跟第三個並聯，哪種接法的等效電阻較大？", compare:[2,3]
  }],
  ["rolling-motion",{
    predict:"把坡角從 10° 加大到 20°，滾完 2 m 所需的時間會減半嗎？", settings:[10,20],
    to:"physical-pendulum", bridge:"換個方式，讓物體繞支點擺動。支點離質心越遠，物體就一定擺得越快嗎？", compare:[0.1,0.4,1]
  }],
  ["lever-machine",{
    predict:"同樣要把床板抬高 8 cm，力臂比從 2 調到 4，手的施力和移動距離各會怎麼變？", settings:[[2,8],[4,8]],
    to:"continuity-hydraulic", bridge:"試試液壓機。面積比 4、輸入力 160 N 和面積比 8、輸入力 80 N，能得到相同的輸出力，卻有不同的空載上升量嗎？", compare:[[4,160],[8,80]]
  }],
  ["pulley-system",{
    predict:"一段繩子支撐較輕的雲，四段繩子支撐較重的海浪。升起哪個布景比較省力？", settings:[3,4],
    to:"lever-machine", bridge:"槓桿的力臂比設為 4。把床板升高到兩倍，會加倍的是手的施力、移動距離，還是兩者都會？", compare:[[4,6],[4,12]]
  }],
  ["contact-pressure",{
    predict:"用 80 N 壓 4 × 5 cm 的窄端，和用 160 N 壓 4 × 10 cm 的側面，平均壓力可能一樣嗎？", settings:[[20,80],[40,160]],
    to:"heat-engine-principle", bridge:"讓氣體推動活塞。B 的阻力較小，面積卻只有 A 的一半，起動所需的表壓會比 A 高嗎？", compare:[0,1]
  }],
  ["truss-bridge",{
    predict:"橋跨原本是 4 m 或 14 m，各加長 2 m，上弦桿受到的壓力增加得一樣多嗎？", settings:[4,6,14,16],
    to:"torque-equilibrium", bridge:"橋樑和輕桿都要平衡。把右掛鉤放在 0.1、0.5、1.25 m，從力矩的正負看，平衡點在 0.5 m 的內側、外側，還是就在那裡？", compare:[0.1,0.5,1.25]
  }],
  ["incline-friction-coefficient",{
    predict:"坡角調到 10° 和 25° 時各放手一次，木塊的滑動訊號會改變嗎？", settings:[10,25],
    to:"water-rocket", bridge:"改看水火箭的發射台。逐步加上配重，讓總質量從最輕變成最重，離台訊號會怎麼切換？", compare:[1,2,3.25]
  }],
  ["collision",{
    predict:"把緩衝墊的恢復係數從 e = 1 降到 e = 0.5，碰撞後會剩下一半的動能嗎？", settings:[0.5,1],
    to:"collision2d", bridge:"維持彈性碰撞，改把球桿往旁邊移。正面撞上或偏開球直徑的 0.7 倍，哪一次兩球的速率差較大？", compare:[0,0.7]
  }],
  ["momentum-cons",{
    predict:"撞上前的速率相同。多載 4 kg 的貨物，兩車扣合後的共同速率和損失的動能都會增加嗎？", settings:[[0,4],[4,4]],
    to:"ballistic-pendulum", bridge:"讓黏土撞上擺錘並黏住。撞上前的動能相同，最重的黏土一定讓擺錘升得最高嗎？", compare:[50,200,600]
  }],
  ["impulse",{
    predict:"兩個三角形脈衝，一個峰值 8 N、歷時 2 s，另一個峰值 16 N、歷時 1 s，能讓小車減速一樣多嗎？", settings:[[8,2],[16,1]],
    to:"force-time-profile", bridge:"兩種護墊都給出三角形的力脈衝，歷時 0.6 s 或 1 s。若峰值力不可超過 80 N，兩種都合格嗎？", compare:[1,3]
  }],
  ["collision2d",{
    predict:"瞄準線離紅球球心越遠，碰撞後兩球的速率差就越小嗎？", settings:[0.2,0.5,0.7,0.9],
    to:"rutherford", bridge:"讓 α 粒子掠過金原子核。垂距 b 從 8 fm 調到 16 fm，再到 24 fm，散射角每次的變化量相同嗎？", compare:[8,16,24]
  }],
  ["recoil",{
    predict:"把道具速率從 2 m/s 調到 3 m/s，再調到 4 m/s，攝影台的後退速率每次增加一樣多嗎？", settings:[2,3,4],
    to:"newton3", bridge:"比較兩次冰上互推的紀錄，一次追蹤紅衣選手，一次追蹤藍衣選手。受到較大推力的選手，加速度反而可能較小嗎？", compare:[0,1]
  }],
  ["ballistic-pendulum",{
    predict:"黏土質量從 50 g 和 200 g 各自加倍，對擺錘上升高度的影響會一樣嗎？", settings:[50,100,200,400],
    to:"energy-track", bridge:"換小車滑上山頭。分別從 4 m 和 5 m 放車，抵達山頭時的能量餘量，占出發時重力位能的比例會一樣嗎？", compare:[4,5]
  }],
  ["center-of-mass",{
    predict:"右端質量先變成原來的三倍，再變成上一次的三倍。為了重新平衡，支點兩次要移動一樣遠嗎？", settings:[1,3,9],
    to:"rope-over-edge", bridge:"讓兩條繩都垂下全長的四分之一。總長 4 m 和 8 m 的繩子，放手瞬間的加速度能相同嗎？", compare:[[4,1],[8,2]]
  }],
  ["force-time-profile",{
    predict:"護墊的受力波形，一個是 1 s 的三角形，另一個是 0.8 s 的梯形，哪一個的峰值力較小？", settings:[2,3],
    to:"induction", bridge:"把線圈中的磁通量變化拉長到兩倍時間。變化量相同，感應電壓的大小會加倍還是減半？", compare:[[2,10],[2,20]]
  }],
  ["rocket-equation",{
    predict:"燃料占比從 40% 提高到 60%，再從 60% 提高到 80%，哪一次讓探測船的增速提高得比較多？", settings:[40,60,80],
    to:"multistage-rocket", bridge:"換成兩級火箭，讓兩級的質量比相同。同時調高兩級的質量比，兩級的增速差會變大嗎？", compare:[[1.8,1.8],[3,3]]
  }],
  ["multistage-rocket",{
    predict:"第 2 級不變，只提高第 1 級的質量比。總增速和「後級減前級」的讀值都會增加嗎？", settings:[[1.5,3],[3,3]],
    to:"satellite-orbit", bridge:"火箭能讓衛星飛得更快或更高。速率最快和離地心最遠的衛星，哪一顆的比力學能比較接近零？", compare:[0,4]
  }],
  ["water-rocket",{
    predict:"總質量 2 kg 的火箭，離台訊號會和最輕的相同，還是跟最重的相同？", settings:[0.5,2,3.25],
    to:"photoelectric", bridge:"光電管也只回報有或沒有。光的頻率調到高頻端還是低頻端，能測到越過柵網的電子？", compare:[5,8,12]
  }],
  ["crumple-zone",{
    predict:"把緩衝時間固定在 0.25 s。較重的車需要較大的平均力、較長的停止距離，還是兩者都需要？", settings:[[900,0.25],[1600,0.25]],
    to:"impulse", bridge:"比較兩個歷時 2 s 的三角形煞車脈衝，峰值力分別是 8 N 和 20 N。哪一個能讓小車倒退，還是都不行？", compare:[[8,2],[20,2]]
  }],
  ["skateboard-push",{
    predict:"和 30 kg 的同伴互推 0.2 s，或和 60 kg 的同伴互推 0.4 s，哪一次兩人分開得比較快？", settings:[[0.2,30],[0.4,60]],
    to:"recoil", bridge:"讓道具從能自由滑動的攝影台上射出。道具對地速率加倍，後退速率與道具速率的比值怎麼變？", compare:[2,4]
  }],
  ["work-power",{
    predict:"以 2.5 m/s、仰角 45° 拉行李箱，或以 3 m/s、仰角 60° 拉，哪一次拉力的功率較大？", settings:[4,5],
    to:"dc-motor", bridge:"換成轉動的馬達軸，改看力矩。供電電壓固定時，力矩最大就能輸出最大的功率嗎？", compare:[0.05,0.15,0.3]
  }],
  ["work-energy",{
    predict:"小車走完第一公尺和第六公尺的過程中，動能的變化量會一樣嗎？", settings:[0,1,5,6],
    to:"electric-potential", bridge:"改看單位電荷的電位能。在兩個正電荷附近各把探針向右移 1 cm，電位的變化方向會一樣嗎？", compare:[1,2,10,11]
  }],
  ["energy-track",{
    predict:"放車處比山頭低或比山頭高時，各把起點提高 0.5 m，能量餘量會改變一樣多嗎？", settings:[2.5,3,3.5,4],
    to:"loop-track", bridge:"換成環形軌道。釋放高度從 1.00 m 調到 1.05 m，再到 1.10 m，頂端所需支持力每次都改變一樣多嗎？", compare:[1,1.05,1.1]
  }],
  ["potential",{
    predict:"彈簧常數加倍，或把壓縮量加倍，哪一種能讓球彈得更高？", settings:[[98,0.25],[196,0.25],[98,0.5]],
    to:"shm-energy", bridge:"這次物體不離開彈簧。起始振幅變成兩倍，物體往平衡位置走到一半時，動能怎麼變？", compare:[[2,50],[4,50]]
  }],
  ["conservative",{
    predict:"兩條山徑都通到同一高度。走 3 m 和走 10 m 搬上去，做的功有可能相同嗎？", settings:[3,10],
    to:"friction-thermal", bridge:"改沿水平滑道追蹤累積熱量。讀值會一路增加，還是只在某些路段增加？", compare:[0,2,4,6,9]
  }],
  ["work-angle",{
    predict:"拉力從前進方向轉開 60°，做的功就會減半，還是得再轉大一點？", settings:[0,60,90],
    to:"ampere-force", bridge:"通電導線也能轉個角度。導線與磁場的夾角為 0°、90°、180° 時，哪一個角度受到的磁力最大？", compare:[0,90,180]
  }],
  ["power-lab",{
    predict:"4 s 搬八箱、每箱增加 60 J 位能，和 2 s 搬四箱、每箱增加 80 J 位能，哪一組的平均功率較大？", settings:[0,3],
    to:"mass-energy", bridge:"容器以 3 W 儲能 20 分鐘，連做兩次。兩次增加的靜質量合計，會和一次存入 2 Wh 時一樣嗎？", compare:[3,1]
  }],
  ["friction-thermal",{
    predict:"滑到 5 m 處時，累積熱量會超過全程的一半，還是不到一半？", settings:[0,5,9],
    to:"electric-heating", bridge:"改讓電阻線發熱。每次通電 2 s，電壓從 3 V 提高到 6 V，再到 9 V，每次多產生的熱量相同嗎？", compare:[3,6,9]
  }],
  ["energy-forms",{
    predict:"用電 600 J、發光效率 80% 和用電 900 J、發光效率 55% 的兩盞燈，哪盞產生的光能較多？", settings:[[600,80],[900,55]],
    to:"semiconductor-led", bridge:"紅、藍兩顆 LED 通過相同的電流。若每個電子都產生一個光子，兩束光的功率會一樣嗎？", compare:[[2,5],[2.8,5]]
  }],
  ["simple-machine-efficiency",{
    predict:"轆轤的損耗率從 10% 升到 20%，水桶能提升的高度會剩一半，還是多於一半？", settings:[0,10,20],
    to:"energy-forms", bridge:"觀察燈的兩項讀值。輸入電能不變，提高發光效率後，多出的光能正好等於少掉的熱量嗎？", compare:[[1000,65],[1000,75]]
  }],
  ["hydroelectric-power",{
    predict:"落差固定為 20 m，流量每增加 0.5 m³/s，電功率增加的量都一樣嗎？", settings:[[0.5,20],[1,20],[1.5,20]],
    to:"solar-cell", bridge:"換成太陽能發電。十片面板日照兩小時，能供應和五片面板日照四小時一樣多的電能嗎？", compare:[[5,4],[10,2]]
  }],
  ["wind-turbine",{
    predict:"平原風機的葉片半徑是海角的兩倍，風速卻只有一半。哪裡的風機輸出功率較大？", settings:[0,1],
    to:"blackbody", bridge:"風機的掃掠面積會影響輸出。比起半徑 1、6000 K 的星，半徑 2、4500 K 的星雖然較冷，總光度也一定較小嗎？", compare:[[4500,2],[6000,1]]
  }],
  ["loop-track",{
    predict:"環形軌道高 0.8 m。分別從 0.85 m 和 1.2 m 高處釋放滑塊，兩次都能一路貼著軌道到頂端嗎？", settings:[0.85,1.2],
    to:"vertical-circle", bridge:"改用繩子繫球，最低點的速率都是 8 m/s。半徑 0.8 m 和 1 m 的圓，哪一個在最低點的繩張力較大？", compare:[0,3]
  }],
  ["circular",{
    predict:"小車轉半圈，速度變化量的大小會是轉四分之一圈時的兩倍嗎？", settings:[90,180],
    to:"superposition", bridge:"剛才求速度箭頭的差，現在改求相量的和。兩個振幅都是 5 mm 的波，相位差為 0° 或 180°，哪種合振幅較大？", compare:[[5,0],[5,180]]
  }],
  ["centripetal",{
    predict:"把圓周半徑加倍，或把角速度加倍，哪一種能讓橡皮塞懸起更重的砝碼？", settings:[[0.2,3],[0.4,3],[0.2,6]],
    to:"lorentz", bridge:"磁場也能讓離子轉彎。兩顆質量都是 4 u 的離子中，飛得比較快的那顆電量也較大，它的轉彎半徑會較大嗎？", compare:[1,4]
  }],
  ["angular-momentum",{
    predict:"把繩子往內拉，讓半徑從 3 m 縮到 1.5 m。球的角速度會變成兩倍，還是更多？", settings:[3,1.5],
    to:"kepler-orbits", bridge:"行星軌道的半長軸固定為 1 AU。只改離心率，能讓近日距減半，公轉週期卻不變嗎？", compare:[[1,0],[1,0.5]]
  }],
  ["rotation",{
    predict:"施加 6 N·m 的力矩 1 s，或 12 N·m 的力矩 0.5 s。斷電時，末角速度和轉角哪些相同，哪些不同？", settings:[[6,1],[12,0.5]],
    to:"rotation-dynamics", bridge:"下一台飛輪看不到轉速。從靜止開始，把力矩加大到四倍，轉完第一圈的時間會縮成四分之一嗎？", compare:[1,4]
  }],
  ["vertical-circle",{
    predict:"球以 10 m/s 通過最低點、繩長 2 m 時，張力會比球速 8 m/s、繩長 1 m 時大嗎？", settings:[0,4],
    to:"apparent-weight", bridge:"圓周最低點的加速度向上。電梯下行減速和上行加速時，兩次的秤讀數都會比等速時大嗎？", compare:[1,3,4]
  }],
  ["banked-curve",{
    predict:"每次都把彎道外側再墊高一些，輪胎所需的摩擦力就一定會越來越小嗎？", settings:[10,20,26,35],
    to:"conical-pendulum", bridge:"這次讓擺繩自由傾斜。只要角速度不為零，就一定能看到擺繩偏離鉛直方向嗎？", compare:[2,3.2,5]
  }],
  ["rotation-dynamics",{
    predict:"同樣多加 2 N·m 力矩，原本是 1 N·m 或 6 N·m，哪一次讓轉完第一圈的時間縮短得比較多？", settings:[1,3,6,8],
    to:"torsion-pendulum", bridge:"把飛輪換成扭擺，先用質量和半徑算出珠串 B、C 的轉動慣量比。它比較接近兩串的週期比，還是週期平方比？", compare:[1,2]
  }],
  ["cavendish-balance",{
    predict:"兩球球心距離固定為 0.4 m，大球質量分別為 30 kg 和 40 kg，扭角會差多少？", settings:[2,3],
    to:"coulomb", bridge:"換成電荷間的作用力，還要留意正負號。把正電探針從相距 3 cm 移到 6 cm，力的正負號可能改變嗎？", compare:[3,6]
  }],
  ["kepler-orbits",{
    predict:"把圓軌道和橢圓軌道的半長軸設成一樣。哪一條軌道能讓探測器更靠近太陽？", settings:[[1,0],[1,0.6]],
    to:"cavendish-balance", bridge:"桌上的扭秤也能測量萬有引力。相距 0.4 m 的 30 kg 大球，能比相距 0.2 m 的 10 kg 大球造成更大的扭角嗎？", compare:[0,2]
  }],
  ["satellite-orbit",{
    predict:"離地心最近的三顆衛星，速率都超過 6 km/s。哪一顆的比力學能最低？", settings:[0,1,2],
    to:"cathode-ray-em", bridge:"電子在磁場中也會轉彎。磁場保持 1 mT，電子經 100 V 加速後的軌道半徑，會比經 50 V 加速後大嗎？", compare:[1,2]
  }],
  ["conical-pendulum",{
    predict:"角速度從 3 調到 4 rad/s，再從 4 調到 5 rad/s，擺繩的張角增加得一樣多嗎？", settings:[3,4,5],
    to:"centripetal", bridge:"這次固定角速度，只改半徑。橡皮塞繞的圈越大，能夠懸停的質量會變大還是變小？", compare:[[0.4,4],[0.8,4]]
  }],
  ["spring",{
    predict:"原本沒加掛砝碼的台車和已加掛 1.5 kg 的台車，各再掛 0.5 kg，週期的變化會一樣大嗎？", settings:[0,0.5,1.5,2],
    to:"hookes-law", bridge:"把 2 N 和 3 N 的砝碼合掛成 5 N。可以直接相加來預測的是指針位置，還是指針相對於空鉤的位移？", compare:[0,2,3,5]
  }],
  ["pendulum",{
    predict:"擺長 80 cm 的單擺來回一次，擺長 20 cm 的單擺能來回幾次？", settings:[20,80],
    to:"spring", bridge:"改用加掛砝碼調整彈簧振動。橫軸取加掛質量，縱軸畫週期或週期的平方，哪一張圖比較接近直線？", compare:[0,0.5,1]
  }],
  ["shm-energy",{
    predict:"物體的位移量只剩起初的一半時，彈簧釋出的能量是原來的一半、多於一半，還是不到一半？", settings:[[4,0],[4,50]],
    to:"capacitor", bridge:"只有 2 s 可以替閃光燈充電。充一顆電容 2 s，或把兩顆相同的電容各充 1 s，哪種方法儲存的總能量較多？", compare:[1,2]
  }],
  ["damped-oscillation",{
    predict:"吊燈在第八秒內減少的振幅，和第一秒內減少的振幅一樣多嗎？", settings:[0,1,7,8],
    to:"halflife", bridge:"吊燈的振幅會衰減，計數率也是。扣除固定背景後，0 到 6 s 和 6 到 12 s 兩段，減少的量和比例哪一項較穩定？", compare:[0,6,12]
  }],
  ["resonance",{
    predict:"驅動頻率比琴箱的自然頻率高 20 Hz 或低 20 Hz，振幅倍率會一樣嗎？", settings:[80,100,120],
    to:"seismic-waves", bridge:"建築物也會共振。振動臺的振幅固定，頻率設為 1、2、4 Hz 時，哪一檔讓屋頂搖晃得最小？", compare:[1,2,4]
  }],
  ["coupled-oscillators",{
    predict:"每輛車的質量都是 1 kg。換上較硬的耦合彈簧，能量交棒和反相振動都會變快嗎？", settings:[[8,1],[16,1]],
    to:"beats", bridge:"換音叉讓聲音交替變強變弱。試 434、440、442 Hz，哪兩次相鄰兩個強音之間的時間相同？", compare:[434,440,442]
  }],
  ["physical-pendulum",{
    predict:"支點距離質心 0.1、0.3 或 1 m，哪個位置的擺動週期最短？", settings:[0.1,0.3,1],
    to:"pendulum", bridge:"換成細繩吊小球。擺長設為 20、40、80 cm，哪一種的週期最短？", compare:[20,40,80]
  }],
  ["torsion-pendulum",{
    predict:"珠串 D 的質量是 A 的兩倍，卻更靠近轉軸。哪一串扭擺一次花的時間較長？", settings:[0,3],
    to:"angular-momentum", bridge:"讓球繞桌上的孔轉動，半徑從 2 m 縮到 1 m。用半徑乘角速度算出速率，結果是原來的幾倍？", compare:[1,2]
  }],
  ["resonance-phase-lag",{
    predict:"驅動頻率從 1 提高到 1.5 Hz，或從 1.8 提高到 2.3 Hz，哪一次讓相位落後增加得比較多？", settings:[1,1.5,1.8,2.3],
    to:"rlc-resonance", bridge:"換成調諧電路。電源維持 1 V，試 800 Hz 和 2200 Hz。用電壓除以電流推算阻抗大小，哪一次更接近電阻的 10 Ω？", compare:[800,2200]
  }],
  ["pendulum-measure-g",{
    predict:"碼錶每次都稍晚停下。分別量 1、5、20 個完整週期，哪一次算出的平均週期最長？", settings:[1,5,20],
    to:"geiger-statistics", bridge:"把碼錶換成計數器。計數時間從 10 延長到 20 s，或從 30 延長到 40 s，哪一次讓相對標準差降低較多個百分點？", compare:[10,20,30,40]
  }],
  ["spring-measure-k",{
    predict:"砝碼從 50 g 換成 80 g，指針移動的距離會和從 120 g 換成 150 g 時一樣嗎？", settings:[50,80,120,150],
    to:"spring-series-parallel", bridge:"接上第二根彈簧。把其中一根從 40 N/m 換成 120 N/m，串聯或並聯，哪一種的總伸長變化較大？", compare:[[0,40],[0,120],[1,40],[1,120]]
  }],
  ["buoyancy",{
    predict:"多載一臺儀器，或多放兩塊配重，哪一種會讓方箱的吃水更深？", settings:[[2,0],[3,0],[2,2]],
    to:"hydrostatic-pressure", bridge:"把壓力計往水下移。從水面往下 2 m，再往下 2 m，兩次讀值增加的量相同嗎？", compare:[0,2,4]
  }],
  ["spring-scale-buoyancy",{
    predict:"最先和最後排開的 50 mL 液體，會讓彈簧秤的讀值改變一樣多嗎？", settings:[0,50,200,250],
    to:"buoyancy", bridge:"讓方箱自由漂浮，只放一塊配重。儀器從兩臺加到四臺，吃水會變成兩倍嗎？", compare:[[2,1],[4,1]]
  }],
  ["bernoulli",{
    predict:"入口流速同樣提高 1 m/s，從 1 m/s 或從 3 m/s 開始，哪一次讓喉部表壓改變得比較多？", settings:[1,2,3,4],
    to:"u-tube-manometer", bridge:"用裝水的 U 形管測壓差。壓差從 100 Pa 增至 500 Pa，每多 200 Pa，右管水面就升高一樣多嗎？", compare:[100,300,500]
  }],
  ["gas",{
    predict:"鋼瓶 B 的氣體莫耳數和體積都是 A 的兩倍，溫度卻比較低。兩瓶的壓力會一樣嗎？", settings:[0,1],
    to:"gas-laws", bridge:"把氣體密封在同一個汽缸。體積從 4 L 膨脹到 8 L 時，從 300 K 加熱到 450 K，能完全抵銷壓力的變化嗎？", compare:[[4,300],[8,450]]
  }],
  ["gas-laws",{
    predict:"保持 300 K，體積從 3 L 變成 5 L，壓力會比從 5 L 變成 8 L 時降得更多嗎？", settings:[[3,300],[5,300],[8,300]],
    to:"parallel-plate-capacitor", bridge:"把活塞換成帶電極板。斷開電池後，把空氣間隙加大到兩倍，電容和電壓哪一項會下降？", compare:[[2,1],[4,1]]
  }],
  ["heat",{
    predict:"把 25、50、100 g 的熱水分別倒入冷杯，哪一份水的溫度降得最多？", settings:[25,50,100],
    to:"metal-specific-heat", bridge:"把同一塊金屬每次都加熱到 90°C，分別放入 75 g 和 150 g 的水。升溫較多的那杯水，吸收的熱量也比較多嗎？", compare:[75,150]
  }],
  ["thermo1",{
    predict:"比較操作 B 和 D。氣體放出較多熱量的那一次，內能減少的量反而可能比較小嗎？", settings:[1,3],
    to:"power-lab", bridge:"改看提升貨物時做的功。兩批貨都搬 2 s，每箱做功較多的那批，平均功率一定較大嗎？", compare:[1,3]
  }],
  ["hydrostatic-pressure",{
    predict:"不知道壓力計的零點偏了多少。水深 2 m 時的讀值，會是 1 m 時的兩倍嗎？", settings:[0,1,2],
    to:"apparent-depth", bridge:"改用光來量深度。把刻度板從水深 6 cm 降到 12 cm，視深也會增加 6 cm 嗎？", compare:[6,12]
  }],
  ["phase-change",{
    predict:"用 100 W 加熱 240 s，融化的冰會和用 200 W 加熱 120 s 一樣多嗎？", settings:[[100,240],[200,120]],
    to:"electrolysis", bridge:"換到鍍銅槽。比較 1 A 通電 300 s 和 0.8 A 通電 600 s，電流較小的那一槽析出的銅也較少嗎？", compare:[1,4]
  }],
  ["heat-transfer",{
    predict:"固定牆板，保溫層的單位面積熱阻從 0.5 增至 1 或從 2.5 增至 3 m²K/W，哪一次讓散熱率降得更多？", settings:[[0.5,0.5],[0.5,1],[0.5,2.5],[0.5,3]],
    to:"heat-conduction", bridge:"把兩段導熱棒接在一起。要讓導熱功率降得更多，該把 k = 400 還是 k = 100 的那一段加長 10 cm？", compare:[[10,5],[20,5],[10,15]]
  }],
  ["thermal-expansion",{
    predict:"把升溫幅度從 10 K 調到 20 K，再調到 30 K，兩次橋縫縮小的寬度相同嗎？", settings:[10,20,30],
    to:"resistance-vs-temperature", bridge:"有些探頭的電阻也會隨溫度改變。依序放進 10、30、60°C 的水浴，這支探頭的電阻會上升、下降，還是不變？", compare:[10,30,60]
  }],
  ["viscosity-reynolds",{
    predict:"流速維持 2 m/s。改用運動黏度不同的液體，會影響流量、雷諾數，還是兩者都變？", settings:[[2,0.6],[2,1.4]],
    to:"bernoulli", bridge:"換到有縮口的水管，把入口流速從 2 m/s 調到 4 m/s，喉部的壓力會降到大氣壓力以下嗎？", compare:[2,4]
  }],
  ["continuity-hydraulic",{
    predict:"輸入力固定為 100 N，面積比分別設為 4 和 8。輸出力較大的活塞，空載時也能升得比較高嗎？", settings:[[4,100],[8,100]],
    to:"electromagnet", bridge:"把液壓升降臺換成電磁起重機。比較 50 匝通 4 A 和 200 匝通 2 A，每瓦發熱功率能換到的安匝數一樣嗎？", compare:[[50,4],[200,2]]
  }],
  ["heat-engine-principle",{
    predict:"活塞 C 受到的阻力比 A 大，受壓面積也比較大。慢慢升壓時，哪個活塞先動？", settings:[0,2],
    to:"four-stroke-engine", bridge:"讓活塞引擎維持 1800 rpm。每循環做的功從 90 J 提高到 180 J，哪些讀值會改變？", compare:[[1800,90],[1800,180]]
  }],
  ["density-lab",{
    predict:"岩樣 C 比 B 輕，排開的水也較少。你預測哪一塊的密度比較大？", settings:[1,2],
    to:"brownian-diffusion", bridge:"顯微鏡下的粒子大小和拍攝時間都會影響位移分布。最小的粒子拍攝時間最短，方均根位移還會是最大的嗎？", compare:[0,1,2,3]
  }],
  ["atmospheric-pressure",{
    predict:"半球的開口面積從 5 調到 15，再到 25 cm²。每次所需的單側拉力會增加一樣多嗎？", settings:[5,15,25],
    to:"contact-pressure", bridge:"這次把垂直力固定在 120 N。方塊從窄端著地改成側面著地，平均壓力怎麼變？", compare:[[20,120],[40,120]]
  }],
  ["surface-tension",{
    predict:"毛細管半徑從 0.3 增至 0.5 mm，或從 0.7 增至 0.9 mm，哪一次讓水位改變得比較多？", settings:[0.3,0.5,0.7,0.9],
    to:"diffraction", bridge:"把狹縫從 80 加寬到 160 μm，光屏也從 1 m 移到 2 m。中央亮紋能維持原來的寬度，卻讓更多光通過嗎？", compare:[[80,1],[160,2]]
  }],
  ["calorimetry-mixing",{
    predict:"取 100 g 的 80°C 熱水和 300 g 的 40°C 熱水，分別用 20°C 的水補到 500 g，兩杯終溫能相同嗎？", settings:[[100,80],[300,40]],
    to:"heat", bridge:"把 100 g 熱水全倒進一個冷杯，或分成兩份 50 g 倒進兩個相同的冷杯。熱水總共放出的熱量一樣嗎？", compare:[50,100]
  }],
  ["u-tube-manometer",{
    predict:"壓差分別調到 300 Pa 和 600 Pa，右管水面兩次都能升到原水面與管口之間的中點以上嗎？", settings:[300,600],
    to:"surface-tension", bridge:"撤掉外加的壓差，換成水能潤濕的玻璃管。半徑 0.3 mm 和 0.9 mm 的兩支管子，哪一支的水柱會升得比較高？", compare:[0.3,0.9]
  }],
  ["metal-specific-heat",{
    predict:"水量從 50 g 開始連續加倍兩次，水溫上升的幅度會一次次減半嗎？", settings:[50,100,200],
    to:"phase-change", bridge:"讓 200 W 的加熱器融冰。把時間從 120 s 延長到 180 s，融化的冰會多出 50% 嗎？", compare:[[200,120],[200,180]]
  }],
  ["heat-conduction",{
    predict:"導熱較差的棒維持 10 cm，另一根從 10 cm 加長到 40 cm，導熱功率會減半嗎？", settings:[[10,10],[40,10]],
    to:"wire-resistivity", bridge:"導熱棒可以串接，銅線也可以。把 1 m 和 8 m 兩捲銅線串聯，總電阻會比單用 2 m 那捲更大嗎？", compare:[3,4,1]
  }],
  ["newton-cooling",{
    predict:"茶溫在剛開始的五分鐘，還是第 15 分鐘到第 20 分鐘之間，下降得比較多？", settings:[0,5,15,20],
    to:"damped-oscillation", bridge:"換看逐漸停下的吊燈。每隔兩秒，振幅減少的公分數差不多，還是減少的比例差不多？", compare:[0,2,4]
  }],
  ["four-stroke-engine",{
    predict:"轉速 1200 rpm、每循環做功 180 J，能和 2400 rpm、每循環做功 90 J 有相同的功率嗎？", settings:[[1200,180],[2400,90]],
    to:"ac-generator", bridge:"接上發電機，維持 240 rpm。線圈匝數加倍，會提高峰值電壓、頻率，還是兩者都提高？", compare:[[30,240],[60,240]]
  }],
  ["brownian-diffusion",{
    predict:"影片 D 的拍攝時間是 A 的兩倍，但追蹤的粒子也較大。位移分布會寬到兩倍嗎？", settings:[0,3],
    to:"ticker-tape", bridge:"紙帶也能調整取樣時間。小車以 3 m/s² 加速，打點週期由 20 增到 30 ms 或由 40 增到 50 ms，哪次更能拉開第 4、5 點？", compare:[[3,20],[3,30],[3,40],[3,50]]
  }],
  ["wave-types",{
    predict:"在這一瞬間，0.5 m 和 2.5 m 處的繩結，鉛直位移會相同，還是正負號相反？", settings:[0.5,2.5],
    to:"string-harmonic-spectrum", bridge:"把點感測器固定在距左端三分之一弦長處，逐一切換振動模態。從基頻開始的前四個諧波都測得到嗎？", compare:[100,200,300,400]
  }],
  ["superposition",{
    predict:"兩個驅動器相差半個週期。把第二個的振幅調大，合振幅一定跟著變大嗎？", settings:[[2,180],[5,180],[7,180]],
    to:"sound-interference", bridge:"讓一路聲波多繞 15 cm。原本的路程差為 0 cm 或 25 cm 時，聲強表下降的百分點會一樣多嗎？", compare:[0,15,25,40]
  }],
  ["standing-wave",{
    predict:"照片 B 的弦最短，照片 C 的內部節點最多。哪一張的振動頻率較高？", settings:[1,2],
    to:"string-wave-speed", bridge:"換弦時同時調整張力。線密度 1 g/m、張力 10 N 的弦，換成 5 g/m、50 N 的弦，波走完同樣距離會更快嗎？", compare:[[1,10],[5,50]]
  }],
  ["doppler",{
    predict:"移動中的音箱分別發出 200 Hz 和 800 Hz 的聲音，接收頻率偏離原頻率的赫茲數會一樣嗎？", settings:[200,800],
    to:"em-spectrum", bridge:"從聲波換到無線電波。頻率從 100 MHz 調到 1.5 GHz，波長會變長還是變短，變成原來的多少倍？", compare:[1,5]
  }],
  ["beats",{
    predict:"可調音叉的頻率從 432 Hz 逐漸提高到 444 Hz，拍頻會一路升高嗎？", settings:[432,436,440,444],
    to:"resonance", bridge:"找出琴箱反應較強的頻率。以 100 Hz 驅動時，振幅倍率會比低 12 Hz 或高 8 Hz 時都大嗎？", compare:[88,100,108]
  }],
  ["resonance-tube",{
    predict:"兩支長 40 cm 的管子原本兩端都開著。封住其中一支的一端，基音頻率會怎麼變？", settings:[0,4],
    to:"air-column-resonance", bridge:"改用水封住管子一端。音叉固定在 340 Hz，氣柱長度從 15 cm 增到 30 cm，管口的波腹符合度會一路提高嗎？", compare:[15,25,30]
  }],
  ["reflection-boundary",{
    predict:"繩波分別走 F F 和 O F 兩條路徑，回波位移的正負號會一樣嗎？", settings:[0,1],
    to:"lenz", bridge:"換成磁鐵和線圈。N 極靠近與 S 極遠離時，指針會往同一邊偏嗎？", compare:[1,6]
  }],
  ["sound-intensity",{
    predict:"10 m 外有 4 個喇叭，和 5 m 外的 1 個喇叭相比，聲級的 dB 讀值較高、較低，還是相同？", settings:[[4,10],[1,5]],
    to:"photometry-inverse-square", bridge:"把展板正前方 2 m 的 800 cd 燈上移 1.5 m，距離變成 2.5 m。只按距離平方反比估算，會高估還是低估照度？", compare:[[0,800],[1.5,800]]
  }],
  ["air-column-resonance",{
    predict:"用 340 Hz 的音叉，氣柱長 25 cm 和 50 cm 時，管口的波腹符合度會一樣嗎？", settings:[25,50],
    to:"antenna-resonance", bridge:"天線也會共振。把 20 cm 的底桿再延伸 20 cm，共振頻率會怎麼變？", compare:[[20,0],[20,20]]
  }],
  ["string-wave-speed",{
    predict:"張力維持 40 N，把線密度 1 g/m 的弦換成 4 g/m 的弦，波速會是原來的幾倍？", settings:[[1,40],[4,40]],
    to:"centripetal", bridge:"橡皮塞沿半徑 0.4 m 的圓周運動。角速度從 3 增至 6 rad/s，繩子能懸住的砝碼質量怎麼變？", compare:[[0.4,3],[0.4,6]]
  }],
  ["sound-properties",{
    predict:"這個未知音的第 2 和第 5 次諧波，會兩個都測得到、只測到一個，還是都測不到？", settings:[2,5],
    to:"string-harmonic-spectrum", bridge:"在弦長三分之一處觀察振幅。把 500 Hz 和 700 Hz 的局部振幅比取平均，能預測 600 Hz 的讀值嗎？", compare:[500,700,600]
  }],
  ["echo-ultrasound",{
    predict:"發射後 2 ms 接收器才開始運作。反射板放在 30 cm 和 40 cm 處，哪些回波會在這之後抵達？", settings:[30,40],
    to:"fizeau-light-speed", bridge:"改用齒輪測光的往返時間。轉速 10 和 13 rev/s，哪一種讓輪齒中心更靠近回程光束？", compare:[10,13]
  }],
  ["seismic-waves",{
    predict:"振動臺設成 1.95、2、2.1 Hz。哪個頻率下，屋頂和臺面的位移振幅比最大？", settings:[1.95,2,2.1],
    to:"rlc-resonance", bridge:"再把調諧電路的頻率調成 1500、1590、1700 Hz。電流也會像屋頂的振幅一樣出現峰值嗎？", compare:[1500,1590,1700]
  }],
  ["seismic-triangulation",{
    predict:"固定 y 為 3 km，x 從 2 改成 4 km。A−B 差值和 C 站到時差，哪一項會變號？", settings:[[2,3],[4,3]],
    to:"echo-ultrasound", bridge:"換成單站發射脈衝、接收回波。板距從 15 cm 和 30 cm 各增加 15 cm，往返時間增加得一樣多嗎？", compare:[15,30,45]
  }],
  ["string-harmonic-spectrum",{
    predict:"感測器固定在同一處，100 Hz 和 500 Hz 兩個模態會測出不同的振幅嗎？", settings:[100,500],
    to:"em-spectrum", bridge:"量過 1.5 GHz 和 21 cm 兩個頻道後，在導波管內移動探頭。哪個頻道的電場在正中央有波節？", compare:[1,2]
  }],
  ["noise-barrier",{
    predict:"同樣的預算，距離 30 m 配 8 dB 隔音牆，或距離 10 m 配 18 dB 隔音牆，哪邊比較安靜？", settings:[[30,8],[10,18]],
    to:"bode-low-pass", bridge:"用兩級濾波器處理兩個音。把截止頻率從 400 Hz 拉高到 1500 Hz，200 Hz 和 4 kHz 的增益哪一個改變較多 dB？", compare:[[400,2],[1500,2]]
  }],
  ["resonance-tube-sound-speed",{
    predict:"把 250 Hz 的音叉換成 500 Hz 的音叉，尺上的讀值會剛好減半嗎？", settings:[250,500],
    to:"iv-measurement", bridge:"電流計的零點也可能偏移。從 1 V 升到 3 V 和從 3 V 升到 5 V，電流變化量一樣嗎？", compare:[1,3,5]
  }],
  ["ripple-tank",{
    predict:"入射角 34° 和 40° 所需的 sin θ₂，兩個都在可行範圍、只有一個，還是都不在？", settings:[34,40],
    to:"critical-angle", bridge:"外側液體的折射率從 1.24 調到 1.27，或從 1.33 調到 1.36。兩次調整會讓臨界角增加相同的度數嗎？", compare:[1.24,1.27,1.33,1.36]
  }],
  ["sound-interference",{
    predict:"兩路聲波的路程差分別是 25、50、75 cm 時，聲強會有什麼差別？", settings:[25,50,75],
    to:"thin-film", bridge:"讓光也走兩條路，分別測 20 nm 和 120 nm 薄膜的反射光強。兩次的讀值相加，會接近峰值的 100% 嗎？", compare:[20,120]
  }],
  ["sound-vacuum",{
    predict:"紀錄 C 的氣壓是 0 kPa，總讀值會比 A 和 B 都低嗎？", settings:[2,0,1],
    to:"halflife", bridge:"偵測器也會收到背景訊號。分別保留和扣除背景，6 s 時的計數率各是 3 s 時的幾倍？", compare:[3,6]
  }],
  ["snell",{
    predict:"光從空氣以 30° 射入玻璃。換成從玻璃以 19.47° 反向入射，出射角和最初的入射角相差幾度？", settings:[0,4],
    to:"refraction-slab", bridge:"想讓雷射穿過平行板後側移至少 3 mm。用同一種材料做成 8 mm 和 15 mm 的板，哪一片能做到，還是兩片都能？", compare:[8,15]
  }],
  ["mirror",{
    predict:"物距從 3 增到 5 cm，或從 12 增到 14 cm，哪一次凹面鏡的正立倍率變化較大？", settings:[3,5,12,14],
    to:"lens", bridge:"換焦距 20 cm 的透鏡。物距從 21 到 23 cm 和從 26 到 28 cm，哪一次放大率的變化較大？", compare:[[20,21],[20,23],[20,26],[20,28]]
  }],
  ["lens",{
    predict:"用焦距 10 cm 的透鏡，將字卡從距透鏡 21 cm 移到 27 cm，兩項讀值各會增大還是減小？", settings:[[10,21],[10,27]],
    to:"lens-displacement", bridge:"字卡和光屏相距 64 cm。透鏡到字卡的距離從 32 cm 增至 36 cm，像面會更接近光屏嗎？", compare:[32,36]
  }],
  ["lens-displacement",{
    predict:"透鏡從正中央往兩邊各移 8 cm，兩次的像面偏移會一樣嗎？", settings:[24,40],
    to:"lens-focal-measurement", bridge:"紀錄 C 和 D 的物距加像距都是 72 cm。只知道物體與光屏的距離，能確定用的是同一個焦距嗎？", compare:[2,3]
  }],
  ["double-slit",{
    predict:"光屏距離固定在 2 m，雙狹縫的縫距從 0.2 mm 增至 0.4 mm，亮紋間距會怎麼變？", settings:[[0.2,2],[0.4,2]],
    to:"matter-wave", bridge:"用 100 V 加速電子。屏距從 0.5 m 增至 1 m，條紋間距和電子波長會按相同比例改變嗎？", compare:[[100,0.5],[100,1]]
  }],
  ["diffraction",{
    predict:"屏距 2 m，縫寬從 80 μm 增至 160 μm，中央亮紋的全寬和總透光量都會增加嗎？", settings:[[80,2],[160,2]],
    to:"camera-exposure", bridge:"相機開大光圈、縮短曝光時間。f/2 拍 2 ms 和 f/8 拍 16 ms，哪次進光量較多？", compare:[0,2]
  }],
  ["polarization",{
    predict:"兩片偏光片的透光軸互相垂直。中間那片和第一片夾 15°、45° 或 75°，哪個角度最亮？", settings:[15,45,75],
    to:"em-polarization", bridge:"把檢偏片換成天線。天線和電場的夾角分別為 30° 和 60°，兩次量到的接收功率加起來，會等於最大功率嗎？", compare:[30,60]
  }],
  ["dispersion",{
    predict:"光束 A 和 D 進入同一種玻璃，哪一道折射光比較靠近法線？", settings:[0,3],
    to:"prism-spectrometer", bridge:"固定光的顏色，比較同一種玻璃做成的兩個稜鏡。頂角 60° 的最小偏向角是頂角 30° 的兩倍嗎？", compare:[30,60]
  }],
  ["grating",{
    predict:"觀察 675 nm 的譜線，第 2 級亮紋的角度會是第 1 級的兩倍嗎？", settings:[4,5],
    to:"spectroscopy", bridge:"原子從 −1 eV 經 −3 eV 降到 −6.1 eV。用 1240 除以各譜線波長的奈米數，再把兩筆能量相加，和總能階落差有多接近？", compare:[1,2]
  }],
  ["critical-angle",{
    predict:"入射角固定在 60°，光能從玻璃射入折射率 1.27 和 1.36 的兩種液體、其中一種，還是都不能？", settings:[1.27,1.36],
    to:"fiber-optics", bridge:"光沿光纖前進也會損失功率。直線段依序為 5、10、15 km，每次多走一樣遠，損失的量相同，還是比例相同？", compare:[5,10,15]
  }],
  ["refraction-slab",{
    predict:"板厚從 5 mm 增加到 10 mm，出射光的側移會接近原來的兩倍嗎？", settings:[5,10],
    to:"shadow-pinhole", bridge:"改看針孔成像。物距固定在 36 cm，卡片到針孔的距離從 9 增至 18 cm，像高會怎麼變？", compare:[[36,9],[36,18]]
  }],
  ["optical-instruments",{
    predict:"比較物鏡和目鏡焦距為 200/20 mm 與 400/40 mm 的望遠鏡。角放大率、鏡間距，哪些會相同？", settings:[[200,20],[400,40]],
    to:"lens-combination", bridge:"兩片透鏡緊貼，固定 +20 cm 這片。把另一片從 −10 cm 換成 −50 cm，組合的屈光度怎麼變？", compare:[[20,-10],[20,-50]]
  }],
  ["malus-law",{
    predict:"檢偏片從 30° 轉到 120°，兩次量到的透射率相加會接近 100% 嗎？", settings:[30,120],
    to:"polarization", bridge:"在兩片互相垂直的偏光片之間加一片。只看透射光強，能分辨中間片和第一片的透光軸夾角是 30° 還是 60° 嗎？", compare:[30,60]
  }],
  ["thin-film",{
    predict:"薄膜厚度分別為 20 nm 和 180 nm，反射光強占峰值的百分比可能一樣嗎？", settings:[20,180],
    to:"reflection-boundary", bridge:"F O O 和 F O F 兩條路徑都反射三次，哪一道脈衝最後的位移為正？", compare:[2,4]
  }],
  ["fizeau-light-speed",{
    predict:"齒輪轉速從 4 增至 12 rev/s，每加快 4 rev/s，光往返期間多轉過的齒距數都差不多嗎？", settings:[4,8,12],
    to:"motion-sensor", bridge:"這次讓反射板在 4 s 時折返。比較 1 到 3 s 和 5 到 7 s，聲波往返時間的變化有何不同？", compare:[1,3,5,7]
  }],
  ["shadow-pinhole",{
    predict:"物距 24 cm，針孔到卡片 6 cm。分別改成 48 cm 和 12 cm，像會變大嗎？", settings:[[24,6],[48,12]],
    to:"plane-mirror", bridge:"改看平面鏡的視線。下緣固定在 82 cm 高，鏡長從 85 cm 增到 95 cm，腳尖和頭頂的餘量都會變嗎？", compare:[[82,85],[82,95]]
  }],
  ["rgb-color-mixing",{
    predict:"轉成灰階後，40% 純綠的色塊比全紅的色塊亮、暗，還是一樣亮？", settings:[1,0],
    to:"semiconductor-led", bridge:"讓紅光 LED 通 2 mA，藍光 LED 通 4 mA。總電流和一顆綠光 LED 通 6 mA 一樣，兩顆合計的光功率也會一樣嗎？", compare:[[2,2],[2.8,4],[2.4,6]]
  }],
  ["fiber-optics",{
    predict:"光纖直線段從 1 km 換成 10 km，接收功率會高於還是低於原來的一半？", settings:[1,10],
    to:"radiation-shielding", bridge:"每次把遮板加厚 2 cm。扣掉背景後，厚度為 0、2、4 cm 的計數率，每次減少的量相同，還是比例相同？", compare:[0,2,4]
  }],
  ["human-eye",{
    predict:"焦距調到 19.1 mm 和 19.3 mm，儀表顯示的離焦距離會不會一樣？", settings:[19.1,19.3],
    to:"mirror", bridge:"換焦距 15 cm 的凹面鏡。物距從 5 cm 增到 10 cm，物體到焦點的距離減半，正立像的倍率會正好加倍嗎？", compare:[5,10]
  }],
  ["camera-exposure",{
    predict:"快門時間固定在 4 ms，以 f/2 和 f/4 拍攝，兩次的曝光量比是多少？", settings:[3,4],
    to:"solar-cell", bridge:"屋頂有 3 片面板，每天日照 4 h。多裝 1 片，或換到每天多曬 1 h 的地點，哪種做法能讓發電量增加較多？", compare:[[3,4],[4,4],[3,5]]
  }],
  ["lens-combination",{
    predict:"把 +25 cm 的透鏡和 −20 cm 或 −50 cm 的透鏡緊貼，哪個組合的屈光度絕對值較小？", settings:[[25,-20],[25,-50]],
    to:"spring-series-parallel", bridge:"兩條彈簧的彈力常數都是 60 N/m，掛上 6 N 的重物。串聯和並聯的總伸長各是單條的幾倍？", compare:[[0,60],[1,60],[2,60]]
  }],
  ["photometry-inverse-square",{
    predict:"把 800 cd 的燈升高 2 m，展板中心會和 400 cd 的燈從正前方照射時一樣亮嗎？", settings:[[2,800],[0,400]],
    to:"coulomb", bridge:"把探球從 2 cm 移到 4 cm，再移到 6 cm。每次都退後 2 cm，電力大小減少的牛頓數會一樣嗎？", compare:[2,4,6]
  }],
  ["prism-spectrometer",{
    predict:"稜鏡頂角從 30° 改為 40° 再到 50°，最小偏向角會怎麼變？", settings:[30,40,50],
    to:"snell", bridge:"只看一個界面。光從空氣進入玻璃，入射角從 30° 增為 60°，折射角也會變成兩倍嗎？", compare:[0,2]
  }],
  ["fresnel-diffraction",{
    predict:"光屏從 1 m 移到 4 m，菲涅耳數會變成原來的幾倍？", settings:[1,4],
    to:"diffraction", bridge:"把圓孔換成寬 100 μm 的狹縫。屏距從 1 m 增至 2 m，中央亮紋全寬和總透光量都會改變嗎？", compare:[[100,1],[100,2]]
  }],
  ["lens-focal-measurement",{
    predict:"物距和像距分別是 24/40 cm 的 A 與 30/20 cm 的 B，哪一顆透鏡的焦距較長？", settings:[0,1],
    to:"optical-instruments", bridge:"用焦距 300 mm 的物鏡組望遠鏡。目鏡焦距從 20 mm 換成 30 mm，角放大率和鏡間距各怎麼變？", compare:[[300,20],[300,30]]
  }],
  ["apparent-depth",{
    predict:"實深從 3 cm 增至 9 cm，再增至 15 cm，視深兩次增加的量會接近嗎？", settings:[3,9,15],
    to:"resonance-tube-sound-speed", bridge:"改用氣柱量長度。音叉從 250 換成 300 Hz，或從 500 換成 600 Hz，頻率都提高 20%，共鳴長度會縮短一樣多嗎？", compare:[250,300,500,600]
  }],
  ["plane-mirror",{
    predict:"鏡長 90 cm，下緣從 80 cm 升到 84 cm，腳尖和頭頂的餘量能同時增加嗎？", settings:[[80,90],[84,90]],
    to:"human-eye", bridge:"光進入眼睛後要聚焦在視網膜上。看 480 mm 外的書，焦距 19 mm 和 20 mm，哪一種的離焦距離較小？", compare:[19,20]
  }],
  ["brewster-angle",{
    predict:"p 偏振光照到水面，入射角為 52° 時，反射率會比 45° 和 60° 都低嗎？", settings:[45,52,60],
    to:"malus-law", bridge:"把檢偏片轉到 0°、45°、90°。哪些角度讓這束光的透射率最低？", compare:[0,45,90]
  }],
  ["coulomb",{
    predict:"把探球從 4 cm 移到 8 cm，受到的斥力或引力會剩下原來的幾分之幾？", settings:[4,8],
    to:"cavendish-balance", bridge:"用扭秤測重力。試 10 kg、0.2 m 和 60 kg、0.5 m，將每公斤的扭角乘以距離，或乘以距離平方，哪一種結果較接近固定值？", compare:[0,4]
  }],
  ["ohms",{
    predict:"接上同一顆電池，3 Ω 和 12 Ω 的負載哪個消耗的功率較大，還是兩者相同？", settings:[3,12],
    to:"dc-motor", bridge:"馬達負載力矩設為 0.05 和 0.25 N·m。要分辨兩次操作，只看軸功率就夠了，還是得把功率除以力矩，比較角速度？", compare:[0.05,0.25]
  }],
  ["iv-measurement",{
    predict:"電壓從 3 V 增到 6 V，安培計的讀值也會剛好變成兩倍嗎？", settings:[3,6],
    to:"hall-effect", bridge:"霍爾探頭的電表零點有偏移。磁場為 +0.5 T 和 −0.5 T 時的電壓平均值，會等於零磁場時的讀值嗎？", compare:[-0.5,0.5,0]
  }],
  ["closed-circuit-emf",{
    predict:"電流從 0 增到 0.4 A，再從 0.4 增到 0.8 A，兩次端電壓下降的量有什麼差別？", settings:[0,0.4,0.8],
    to:"ohms", bridge:"換成內電阻 6 Ω 的電池。負載電阻從 2 增至 6 再到 18 Ω，負載消耗的功率會一直增加嗎？", compare:[2,6,18]
  }],
  ["resistors",{
    predict:"兩顆電阻先並聯，再跟剩下那顆串聯。留下 3 Ω 或 12 Ω 來串聯，哪種接法的總電阻較大？", settings:[1,4],
    to:"heat-transfer", bridge:"熱依序穿過牆板和保溫層。兩層的熱阻從 0.5 和 2 改成 1.5 和 1，散熱率會改變嗎？", compare:[[0.5,2],[1.5,1]]
  }],
  ["capacitor",{
    predict:"充電的 0 到 0.5 s 和 0.5 到 1 s，哪一段電容器儲存的能量增加較多？", settings:[0,0.5,1],
    to:"rl-transient", bridge:"線圈能把能量儲存在磁場中。剛接通、接通後 60 ms 和 250 ms，哪一刻儲能增加得最快？", compare:[0,60,250]
  }],
  ["wheatstone",{
    predict:"電橋左上接 3 Ω、右上接 12 Ω。對調這兩顆電阻後，電壓表的讀值會怎麼變？", settings:[[3,12],[12,3]],
    to:"equipotential-mapping", bridge:"把探針從導電紙的 A 點移到 F 點，中途經過 B 或 C。將兩段的電位變化連同正負號相加，結果會和路線有關嗎？", compare:[1,2,3,6]
  }],
  ["e-deflection",{
    predict:"板間電壓 60 V，電子的入射速率從 4 × 10⁷ m/s 加倍，飛行時間和偏移量會怎麼變？", settings:[[4,60],[8,60]],
    to:"ticker-tape", bridge:"小車從靜止以 2 m/s² 加速。打點週期從 20 ms 改為 40 ms，第 4、5 點的間距會怎麼變？", compare:[[2,20],[2,40]]
  }],
  ["circuit-sandbox",{
    predict:"一顆燈泡串聯 3 Ω 電阻，再把第二顆燈泡和第一顆並聯，總電流和每顆燈泡的電壓都會升高嗎？", settings:[[1,3],[3,3]],
    to:"household-circuit", bridge:"兩條支路共用電源。200 W 的保溫盤接乙，300 W 的燈箱從甲移到乙，兩路電流的總和會變嗎？", compare:[[300,-200],[-300,-200]]
  }],
  ["kirchhoff",{
    predict:"R₂ 從 6 Ω 換成 12 Ω，再換成 24 Ω，總電流每次變化的量都一樣嗎？", settings:[6,12,24],
    to:"resistors", bridge:"換個分流點。電壓相同時，3 + (6 ∥ 12) 和 (3 + 6) ∥ 12 哪一種接法的總電阻較小？", compare:[1,2]
  }],
  ["meter-loading",{
    predict:"把內電阻 10 kΩ 的伏特計換成 20 kΩ 的，誤差百分比會剛好減半嗎？", settings:[10,20],
    to:"voltage-divider", bridge:"感測器也會成為分壓器的負載。輸入從 6 V 增到 12 V，輸出占輸入的比例會維持不變嗎？", compare:[6,12]
  }],
  ["electrostatic-shield",{
    predict:"離球心 1、6、10 cm 的三處，哪裡的電場最強？", settings:[1,6,10],
    to:"solenoid-field", bridge:"沿空心螺線管的軸線量磁場。在 −10、0、+10 cm 三處，中間的讀值會介於另外兩個之間嗎？", compare:[-10,0,10]
  }],
  ["rl-transient",{
    predict:"接通電源後 20 ms 和 150 ms，哪一刻線圈的磁場能量增加得較快？", settings:[20,150],
    to:"shm-energy", bridge:"彈簧也能儲能。振幅分別設為 4 cm 和 8 cm，快門都在離平衡點 2 cm 處曝光，第二次的動能是第一次的幾倍？", compare:[[4,50],[8,25]]
  }],
  ["diode-rectifier",{
    predict:"峰值固定為 5 V，把 100 μF 的電容器換成 400 μF，漣波電壓和谷值會怎麼變？", settings:[[5,100],[5,400]],
    to:"rc-timer", bridge:"只靠電容放電維持供電，電路至少需要 4.5 V。從 9 V 開始放電，等 1 s 或 1.5 s，電路各能不能繼續工作？", compare:[1,1.5]
  }],
  ["semiconductor-led",{
    predict:"紅光 LED 通 6 mA，綠光 LED 通 5 mA。哪一顆的光功率比較大，還是兩顆一樣？", settings:[[2,6],[2.4,5]],
    to:"photoelectric", bridge:"用 7 × 10¹⁴ 和 10 × 10¹⁴ Hz 的光照射光電管。考慮 0.50 V 的反向電壓，兩次越網訊號能替功函數訂出哪些上限或下限？", compare:[7,10]
  }],
  ["oscilloscope",{
    predict:"垂直軸設 1 V/div，時基選 0.5、0.8 或 1 ms/div，哪一個能讓畫面橫向剛好放下兩個週期？", settings:[[0.5,1],[0.8,1],[1,1]],
    to:"beats", bridge:"再看聲音的強弱變化。把可調音叉分別設為 436 Hz 和 444 Hz，每秒的拍數會一樣嗎？", compare:[436,444]
  }],
  ["electrostatic-induction",{
    predict:"驗電器前方放一根 6 μC 的棒，相距 18 cm。金箔會比放 3 μC 的棒、相距 3 cm 時張得更開嗎？", settings:[2,1],
    to:"triboelectric", bridge:"用摩擦讓尺帶電。已經摩擦 20 次後再摩擦一次，轉移的電量會和全新的尺第一次摩擦時一樣多嗎？", compare:[20,0]
  }],
  ["electric-heating",{
    predict:"通電時間相同，8 V 脈衝產生的熱量是 4 V 脈衝的幾倍？", settings:[4,8],
    to:"phase-change", bridge:"用 180 W 和 200 W 的加熱器分別融冰 210 s。遮住能量表，只看剩下的冰，能分辨哪次輸入的能量較多嗎？", compare:[[180,210],[200,210]]
  }],
  ["household-circuit",{
    predict:"400 W 燈箱接在甲。要讓兩路電流中較大的那個盡量小，500 W 保溫盤該接哪一路？", settings:[[400,500],[400,-500]],
    to:"kirchhoff", bridge:"三條支路中有一條看不見。把 R₂ 設成 4、8、48 Ω，分別從總電流扣掉第二支路的電流，剩下的部分會改變嗎？", compare:[4,8,48]
  }],
  ["rlc-resonance",{
    predict:"讓 1500 Hz 和 1700 Hz 的訊號分別通過電路，哪一次的電流較大？", settings:[1500,1700],
    to:"resonance", bridge:"把電路的選頻改成琴箱的共鳴。試 70、88、108、120 Hz，哪些頻率能讓振幅倍率至少達到 2？", compare:[70,88,108,120]
  }],
  ["voltage-divider",{
    predict:"輸入 6 V 和 9 V 時，輸出電壓各會低於、等於，還是高於輸入的 1/3？", settings:[6,9],
    to:"wheatstone", bridge:"用兩個分壓器組成電橋。右上固定接 6 Ω，左上分別接 3 Ω 和 12 Ω，電位差的正負號各是什麼？", compare:[[3,6],[12,6]]
  }],
  ["rc-timer",{
    predict:"比較 0 到 1 s 和 1 到 2 s。電壓每次下降的量相同、比例相同，還是兩者都不同？", settings:[0,1,2],
    to:"newton-cooling", bridge:"茶放在 22°C 的房間裡。比較 0、5、10 min 的讀值，用攝氏茶溫或茶溫高於室溫的差值來算，哪個前後比值較穩定？", compare:[0,5,10]
  }],
  ["electrolysis",{
    predict:"用 3 A 通電 300 s 和用 1.5 A 通電 600 s，析出的銅有多少差別？", settings:[3,6],
    to:"electric-heating", bridge:"同一條電熱絲每次通電 2 s。先給 5 V 再給 11 V，和連給兩次 8 V，通過的總電量相同，總發熱量也一樣嗎？", compare:[5,11,8]
  }],
  ["bode-low-pass",{
    predict:"截止頻率設在 600 Hz，每多接一級濾波器，4 kHz 的訊號大約再減弱幾 dB？", settings:[[600,1],[600,2],[600,3]],
    to:"sound-intensity", bridge:"聲級也用 dB 表示。距離 10 m，喇叭從 1 個增到 2 個，再從 2 個增到 4 個，兩次增加的分貝數相同嗎？", compare:[[1,10],[2,10],[4,10]]
  }],
  ["wire-resistivity",{
    predict:"長 8 m、直徑 0.8 mm 的銅線，電阻會比長 2 m、直徑 0.2 mm 的大嗎？", settings:[4,1],
    to:"heat-conduction", bridge:"把 k = 400 的棒從 40 cm 縮到 20 cm，另把 k = 100 的棒從 5 cm 加長到 10 cm，導熱功率會改變嗎？", compare:[[40,5],[20,10]]
  }],
  ["resistance-vs-temperature",{
    predict:"把探頭從 20°C 加熱到 25°C，再到 30°C。兩次電阻的變化一樣大，還是有一次變化較大？", settings:[20,25,30],
    to:"thermal-expansion", bridge:"溫度也會影響鋼梁。升溫 40 K 和 50 K 時，橋縫原本各要多留幾毫米，才不會讓鋼梁互相擠壓？", compare:[40,50]
  }],
  ["equipotential-mapping",{
    predict:"都從 A 出發，向右 2 cm 到 B 和向上 1 cm 到 E，電位改變得一樣多嗎？", settings:[1,2,5],
    to:"electric-potential", bridge:"把導電紙換成兩個點電荷。在 x = 2、4、6 cm 處量電位，每移動一樣遠，電位還會改變一樣多嗎？", compare:[2,4,6]
  }],
  ["electric-potential",{
    predict:"在兩點電荷之間，比較中點和離較小電荷 3 cm 處，哪裡的電位較低？", settings:[6,3],
    to:"energy-track", bridge:"小車通過煞車段再爬坡。分別從 3.25 m 和 3.75 m 高處放車，坡頂的能量餘量會同號嗎？", compare:[3.25,3.75]
  }],
  ["parallel-plate-capacitor",{
    predict:"板距從 2 mm 增到 4 mm，同時把 εᵣ 從 1 改成 2，電容和電壓會怎麼變？", settings:[[2,1],[4,2]],
    to:"millikan", bridge:"現在固定板間電壓 200 V。板距為 1 mm 和 2 mm 時，油滴能靠相同數目的額外電子維持懸浮嗎？", compare:[[1,200],[2,200]]
  }],
  ["triboelectric",{
    predict:"分別摩擦 30 次和 10 次，再各摩擦一次。前者新增加的電量，會比後者的一半多還是少？", settings:[30,10],
    to:"atom-structure", bridge:"數一數離子裡的電子。O 和 Mg 各有 10 個電子時，電荷的正負和大小有何不同？", compare:[[8,10],[12,10]]
  }],
  ["current-field",{
    predict:"離導線的距離從 1 cm 增到 2 cm 再到 4 cm，儀表的讀值會每次減半嗎？", settings:[1,2,4],
    to:"compass-field", bridge:"換張磁場卡。從 (15, 0) 換成 (20, 30) μT，向東的分量變大，指針偏離正北的角度也一定變大嗎？", compare:[1,3]
  }],
  ["lorentz",{
    predict:"4 u、帶 2e、速率 80 km/s 的離子和 2 u、帶 e、速率 120 km/s 的離子，哪個軌跡的半徑較小？", settings:[1,3],
    to:"cyclotron-frequency", bridge:"用接收器數離子每秒繞幾圈。同一批離子，磁場從 0.2 T 增至 0.4 T，迴旋頻率會怎麼變？", compare:[0.2,0.4]
  }],
  ["induction",{
    predict:"磁通量在 10 ms 內改變 +2 mWb，或在 20 ms 內改變 −4 mWb，感應電壓會有什麼差別？", settings:[[2,10],[-4,20]],
    to:"mutual-induction", bridge:"在另一個線圈感應出脈衝。電流在 10 ms 內改變 +1 A，或在 60 ms 內改變 +3 A，哪次感應電壓的絕對值較大？", compare:[2,5]
  }],
  ["lenz",{
    predict:"讓 N 極靠近線圈、停住，再遠離。指針的偏轉符號依序會是什麼？", settings:[1,2,3],
    to:"motional-emf", bridge:"換成滑動導體棒，從 +2 m/s、+0.5 T 開始。先把棒的運動方向反轉，再把磁場也反轉，電壓會怎麼變？", compare:[[2,0.5],[-2,0.5],[-2,-0.5]]
  }],
  ["ac-generator",{
    predict:"40 匝、480 rpm 和 80 匝、240 rpm 兩組設定，峰值電壓和頻率中，哪些會一樣？", settings:[[40,480],[80,240]],
    to:"four-stroke-engine", bridge:"用引擎帶動發電機，每循環作功 120 J。轉速從 1200 增到 2400 rpm，平均每秒作功次數和輸出功率怎麼變？", compare:[[1200,120],[2400,120]]
  }],
  ["transformer",{
    predict:"變壓器一次側固定 100 匝，二次側從 50 匝改成 100 匝，一次側電流會變成兩倍嗎？", settings:[[100,50],[100,100]],
    to:"circuit-sandbox", bridge:"把變壓器換成燈泡電路，串聯電阻固定為 6 Ω。兩顆燈泡串聯或並聯，哪種接法從電池取得的電流較大？", compare:[[2,6],[3,6]]
  }],
  ["mass-spec",{
    predict:"同一種同位素通過選速器，電場為 30 kV/m 時，入射縫到落點的距離約是 15 kV/m 時的兩倍嗎？", settings:[15,30],
    to:"cathode-ray-em", bridge:"把磁場從 1 mT 增到 3 mT，同時把電子的加速電壓從 100 V 提高到 250 V，電子繞行的半徑會變大嗎？", compare:[2,5]
  }],
  ["ampere-force",{
    predict:"導線和磁場夾 60° 時受到的磁力，比較接近 90° 還是 120° 時的磁力？", settings:[60,90,120],
    to:"work-angle", bridge:"拉力與位移的夾角分別為 60° 和 120°。兩次作功的大小和正負號，哪些會相同？", compare:[60,120]
  }],
  ["motional-emf",{
    predict:"導體棒以 +4 m/s 在 +0.5 T 中移動，和以 −2 m/s 在 −1 T 中移動，感應電壓可能一樣嗎？", settings:[[4,0.5],[-2,-1]],
    to:"rail-rods", bridge:"兩根導棒都在磁場中滑動。前棒維持 2 m/s，後棒從 1 m/s 改成與前棒同速，回路電流會怎麼變？", compare:[[1,2],[2,2]]
  }],
  ["rail-rods",{
    predict:"後棒速率固定為 1.5 m/s，前棒分別以 1 和 2 m/s 滑動。兩棒間距和電流大小，哪些會相同？", settings:[[1.5,1],[1.5,2]],
    to:"conveyor-friction", bridge:"輸送帶以 3 m/s 前進。箱子以 2 或 4 m/s 送上去，哪次摩擦生熱較多，還是一樣多？", compare:[2,4]
  }],
  ["coil-torque",{
    predict:"把彈簧的反向力矩也算進去，線圈在 60° 和 120° 時的淨力矩會相同嗎？", settings:[60,120],
    to:"torque-equilibrium", bridge:"把回位彈簧換成左端的配重。右力臂從 0.25 m 拉長到 1 m，淨力矩會剛好等於原來的四倍嗎？", compare:[0.25,1]
  }],
  ["hall-effect",{
    predict:"磁場不反向，依序設為 0、0.5、1 T，電壓表每次的讀值變化一樣大嗎？", settings:[0,0.5,1],
    to:"measurement-error", bridge:"霍爾探頭有零點誤差，尺也可能有。用 100 mm 讀值減去 25 mm 讀值，和直接量 75 mm 相比，哪個較準，還是一樣準？", compare:[25,100,75]
  }],
  ["current-balance",{
    predict:"電流從 0 增到 2 A 再到 4 A，磁鐵下方的秤讀值每次都會下降一樣多嗎？", settings:[0,2,4],
    to:"spring-scale-buoyancy", bridge:"換浮力來分擔重量。排開 150 mL 或 250 mL 液體時，哪一次浮力能分擔至少一半的物重，還是兩次都不行？", compare:[150,250]
  }],
  ["eddy-current",{
    predict:"煞車後 0.25 s 這一刻，b 為 0.3、0.9、2.4 kg/s 的煞車板中，哪一片的發熱功率最大？", settings:[0.3,0.9,2.4],
    to:"ballistic-pendulum", bridge:"碰撞也會損失機械能。換用 100 g 和 400 g 的黏土，光比合體上升的高度，能判斷哪次保留的機械能較多嗎？", compare:[100,400]
  }],
  ["em-polarization",{
    predict:"天線從 0° 轉到 45°，接收功率會剩下原來的幾分之幾？", settings:[0,45],
    to:"superposition", bridge:"兩個振動相差 90°。把第二個振幅調成 3 mm 和 4 mm，兩次合振幅的平方都會接近兩個振幅的平方和嗎？", compare:[[3,90],[4,90]]
  }],
  ["antenna-resonance",{
    predict:"20 cm 的底桿延伸 15 cm，和 30 cm 的底桿延伸 5 cm，會調到同一個共振頻率嗎？", settings:[[20,15],[30,5]],
    to:"resonance-tube", bridge:"把天線換成空氣柱。長 25 cm 的單端閉管比 40 cm 的兩端開管短，基音也一定比較高嗎？", compare:[3,0]
  }],
  ["compass-field",{
    predict:"朝東的外加磁場從 15 μT 增到 30 μT，指北針的偏轉角也會變成兩倍嗎？", settings:[1,4],
    to:"tangent-galvanometer", bridge:"改用電流讓磁針偏轉。從 50 增到 100 mA 和從 100 增到 200 mA，角度改變得一樣多嗎？", compare:[50,100,200]
  }],
  ["electromagnet",{
    predict:"100 匝通 2 A 和 200 匝通 1 A，兩組線圈的安匝數和發熱功率各有什麼差別？", settings:[[100,2],[200,1]],
    to:"transformer", bridge:"調整變壓器。二次側固定 100 匝，一次側匝數 N₁ 從 100 增為 200，輸入電流會剩下原來的幾分之幾？", compare:[[100,100],[200,100]]
  }],
  ["dc-motor",{
    predict:"馬達的負載力矩從 0.1 增到 0.2 N·m，轉軸輸出的功率也會變成兩倍嗎？", settings:[0.1,0.2],
    to:"lever-machine", bridge:"吊車換成槓桿，床板同樣抬高 12 cm。力臂比從 3 改為 5，手比較省力時，做的功也比較少嗎？", compare:[[3,12],[5,12]]
  }],
  ["tangent-galvanometer",{
    predict:"電流分別為 50 和 200 mA 時，把磁針的兩個偏轉角相加，會小於、等於，還是大於 90°？", settings:[50,200],
    to:"force-table", bridge:"在力桌上沿（−3、−4）方向拉第三條繩。只看合力大小，能分辨繩子的張力是 4 N 還是 6 N 嗎？", compare:[[2,4],[2,6]]
  }],
  ["cyclotron-frequency",{
    predict:"磁場從 0.2 增至 0.6 再到 1 T，兩次的迴旋頻率變化量會一樣嗎？", settings:[0.2,0.6,1],
    to:"ac-generator", bridge:"發電機維持 60 匝。從 120 rpm 加快到 360 rpm，把峰值電壓除以輸出頻率，兩次算出的比值會接近嗎？", compare:[[60,120],[60,360]]
  }],
  ["mutual-induction",{
    predict:"電流在 40 ms 內改變 −2 A 和在 60 ms 內改變 +3 A，能感應出大小相同、符號相反的電壓脈衝嗎？", settings:[1,5],
    to:"force-time-profile", bridge:"把脈衝換成力。比較 0.25 s 的矩形波和 0.8 s 的梯形波，哪一個的峰值力乘上時長更接近實際衝量？", compare:[4,2]
  }],
  ["biot-savart-axis",{
    predict:"線圈半徑從 4 增至 8，再到 16 cm，探頭量到的磁場會一路增強嗎？", settings:[4,8,16],
    to:"physical-pendulum", bridge:"把線圈換成擺動的展品。如果只給你週期讀數，能分辨掛孔在質心上方 0.2 m 還是 0.8 m 嗎？", compare:[0.2,0.8]
  }],
  ["solenoid-field",{
    predict:"尺的零點有偏移。−8 cm 處的磁場讀值，比較接近 0 cm 還是 +8 cm 處的讀值？", settings:[-8,0,8],
    to:"seismic-triangulation", bridge:"從對稱位置引發兩次地震，震源在 (1, 4) 和 (5, 4) km。C 站的 P 波與 S 波到時差會一樣嗎？", compare:[[1,4],[5,4]]
  }],
  ["em-spectrum",{
    predict:"天文臺的 30 GHz 和 3 mm 兩個頻道，哪一個的波長較長？", settings:[3,4],
    to:"grating", bridge:"用光柵依波長分光。比較 450 nm 和 675 nm 兩束光，第 1 級亮紋的角度有什麼差別？", compare:[0,4]
  }],
  ["photoelectric",{
    predict:"反向電壓相同，改用 8 × 10¹⁴ Hz 和 11 × 10¹⁴ Hz 的光，電子越網的訊號會不同嗎？", settings:[8,11],
    to:"incline-friction-coefficient", bridge:"斜面上的感測器也只回報 0 或 1。只知道坡角 2° 和 40° 時的訊號，能唯一預測 15° 時物塊會不會滑動嗎？", compare:[2,40,15]
  }],
  ["halflife",{
    predict:"把背景也算進去，0 到 3 s 和 3 到 6 s 這兩段，哪一段結束時的計數率占該段起始值的比例較高？", settings:[0,3,6],
    to:"geiger-statistics", bridge:"改量穩定訊號。計數時間從 10 延長到 40 s，用平均計數乘相對標準差。計數標準差和相對標準差，會一起下降嗎？", compare:[10,40]
  }],
  ["millikan",{
    predict:"極板間距 2 mm，分別加上 100 和 150 V。讓油滴靜止所需的電子數，算出來都會是整數嗎？", settings:[[2,100],[2,150]],
    to:"wall-friction", bridge:"試著用摩擦力撐住板子。用 45 N 或 55 N 的水平夾力，都能讓同一塊板子不下滑嗎？", compare:[45,55]
  }],
  ["rutherford",{
    predict:"入射線到原子核中心的距離分別為 12 和 40 fm，兩顆粒子都會散射回原來那一側嗎？", settings:[12,40],
    to:"collision2d", bridge:"把散射換成撞球。瞄準線偏開球直徑的 0.6 倍或 0.8 倍，光看兩球碰撞後的速率差，能分辨這兩次瞄準嗎？", compare:[0.6,0.8]
  }],
  ["blackbody",{
    predict:"恆星維持 6000 K，半徑從 1 增到 2。光譜峰值波長和總光度，哪一項會變，還是兩項都會？", settings:[[6000,1],[6000,2]],
    to:"dispersion", bridge:"要讓兩束星光折射後盡量靠攏。跟光束 A 比，選相同玻璃的 D 或不同玻璃的 B，哪一道折射角更接近？", compare:[0,1,3]
  }],
  ["radiation-shielding",{
    predict:"遮板厚度增為 12 cm，總計數率會低於 6 cm 時的十分之一嗎？", settings:[6,12],
    to:"sound-vacuum", bridge:"鐘罩和底座都會影響儀表。比較紀錄 B、D，把各自的底座讀值扣掉後，兩次聲強的大小順序會對調嗎？", compare:[1,3]
  }],
  ["cathode-ray-em",{
    predict:"比較 50 V、1 mT 和 200 V、2 mT 兩組設定，電子的圓形軌道會一大一小，還是互相重疊？", settings:[1,4],
    to:"e-deflection", bridge:"這次用電場偏轉電子。入射速率維持 5 × 10⁷ m/s，電壓從 40 V 調到 100 V，偏移量與通過時間哪一項會跟電壓成比例？", compare:[[5,40],[5,100]]
  }],
  ["spectroscopy",{
    predict:"從 −0.5 躍遷到 −2 eV 和從 −1.2 躍遷到 −3.7 eV，哪一次發出的光波長較短？", settings:[3,4],
    to:"bohr-hydrogen", bridge:"氫原子的 3 → 2 和 5 → 4 都只降一個能階，放出的光子能量會相同嗎？", compare:[1,5]
  }],
  ["solar-cell",{
    predict:"3 片太陽能板日照 6 h 和 5 片日照 4 h，哪一組一天的發電量較多？", settings:[[3,6],[5,4]],
    to:"hydroelectric-power", bridge:"比較兩處瀑布。落差 30 m、流量 1 m³/s 和落差 10 m、流量 3 m³/s，能產生相同的電功率嗎？", compare:[[1,30],[3,10]]
  }],
  ["geiger-statistics",{
    predict:"想讓相對標準差降到計數 5 s 時的一半，改量 10 s 或 20 s，哪一個比較接近？", settings:[5,10,20],
    to:"pendulum-measure-g", bridge:"換成固定晚停的碼錶。把 15 次擺動的計時減去 5 次的計時，和直接計時 10 次相比，哪種做法能消掉晚停的影響？", compare:[5,15,10]
  }],
  ["atom-structure",{
    predict:"O 和 Na 起初各有 8 個電子。各加一個電子，兩者的淨電荷絕對值都會變大嗎？", settings:[[8,8],[8,9],[11,8],[11,9]],
    to:"mass-spec", bridge:"改用帶 +e 的離子。選速器的電場依序為 10、20、30 kV/m 時，同一批離子的落點會大致等距嗎？", compare:[10,20,30]
  }],
  ["bohr-hydrogen",{
    predict:"氫原子從第 6 能階降到第 3 能階，和從第 2 能階降到第 1 能階，哪一次放出的能量較多？", settings:[2,3],
    to:"x-ray-tube", bridge:"比較 X 光的短波極限。管電壓從 10 增至 20 kV 和從 20 增至 40 kV，哪次最短波長改變得較多？", compare:[10,20,40]
  }],
  ["matter-wave",{
    predict:"屏距固定在 1 m，加速電壓從 25 V 升到 100 V，條紋間距會怎麼變？", settings:[[25,1],[100,1]],
    to:"lorentz", bridge:"再看兩顆電量同為 e 的離子。2 u、120 km/s 和 3 u、90 km/s，動量較大的那顆，軌跡半徑也較大嗎？", compare:[3,5]
  }],
  ["x-ray-tube",{
    predict:"同一支 X 光管在 40 kV 時的最短波長讀值，和 20 kV 時讀值的一半相差多少？", settings:[20,40],
    to:"blackbody", bridge:"從 X 光的短波極限換到恆星光譜的峰值。半徑固定為 1，溫度從 6000 K 升到 7500 K，峰值波長和光度怎麼變？", compare:[[6000,1],[7500,1]]
  }],
  ["mass-energy",{
    predict:"容器儲存 4.5 kJ，或以 8 W 吸收能量 10 min，哪一次增加的靜止質量較多？", settings:[2,5],
    to:"thermo1", bridge:"操作 C 和 E 都讓氣體吸熱，兩次氣體的內能都會增加嗎？", compare:[2,4]
  }],
  ["nuclear-chain-reaction",{
    predict:"經過五個世代，k = 1.1 時平均多出的事件數，會等於 k = 0.9 時平均減少的事件數嗎？", settings:[1.1,0.9],
    to:"damped-oscillation", bridge:"每隔一秒檢查吊燈。從開始計時到振幅包絡低於初值四分之一，等到的整秒數會剛好是低於一半時的兩倍嗎？", compare:[2,3,4,5]
  }]
]);
