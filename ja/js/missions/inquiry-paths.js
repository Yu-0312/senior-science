/* Questions for the instrument, including the one a student visits next.
   Each example is a public setting value or [x,z], never a reading or a
   solution. On a sealed instrument only the visible control is named. */
window.ProbeLab.inquiry.paths=new Map([
  ["uniform-accel",{
    predict:"台車が 1 秒から 2 秒までに進む距離は、0 秒から 1 秒までと同じだろうか？", settings:[0,1,2],
    to:"chase-and-meet", bridge:"今度は車間距離に注目しよう。0 秒から 2 秒まで、2 台の間隔は毎秒同じだけ縮まる？", compare:[0,1,2]
  }],
  ["freefall",{
    predict:"球を放す高さを 1 m から 4 m に変える。落下時間は 4 倍になるか、それより短いだろうか？", settings:[1,4],
    to:"pendulum-measure-g", bridge:"振り子を測る時計は毎回少し遅れて止まる。10 往復の読みは 1 往復のちょうど 10 倍になるだろうか？", compare:[1,10]
  }],
  ["projectile",{
    predict:"仰角を 5° 大きくする。10° からと 40° からでは、どちらが飛距離を伸ばせる？", settings:[10,15,40,45],
    to:"e-deflection", bridge:"水平に入射する電子の速さを 4 × 10⁷ m/s から 2 倍にし、極板間の電圧を 20 V から 80 V に変える。同じ出口に違う時刻に着く？", compare:[[4,20],[8,80]]
  }],
  ["relative-motion",{
    predict:"対水速度は 6 m/s。上流へ 25° 船首を向けると、対岸をまっすぐ向くより渡るのに時間がかかる？", settings:[[6,0],[6,25]],
    to:"motional-emf", bridge:"川を渡るときのずれには向きがあった。磁場を変えずに導体棒を同じ速さで逆向きに動かすと、電圧はどうなる？", compare:[[-2,1],[2,1]]
  }],
  ["ticker-tape",{
    predict:"打点周期を 2 倍にしたときと加速度を 4 倍にしたときで、点 4 と点 5 の間隔は同じだけ広がる？", settings:[[1,20],[4,20],[1,40]],
    to:"oscilloscope", bridge:"オシロスコープで横 1 目盛の時間を 2 倍にする。変わるのは画面の周期数、波形の高さ、それとも両方？", compare:[[0.5,1],[1,1]]
  }],
  ["measurement-error",{
    predict:"長さが 2 倍のブロックに替えたら、このものさしの読みも 2 倍になるかな？", settings:[25,50],
    to:"meter-loading", bridge:"電圧計の内部抵抗を 5 から 10 kΩ、または 15 から 20 kΩ に替える。誤差の百分率がより多くのポイントだけ下がるのはどちら？", compare:[5,10,15,20]
  }],
  ["terminal-velocity",{
    predict:"手紙はカメラより軽いが、傘の抵抗係数も小さい。どちらが速く降りる？", settings:[0,1],
    to:"eddy-current", bridge:"制動開始から 0.25 秒後、b が 0.3 と 0.8 kg/s の板で P = bv² から速さを求める。発熱電力が大きい方が台車も速い？", compare:[0.3,0.8]
  }],
  ["motion-sensor",{
    predict:"反射板が遠ざかる間、音波の往復時間の増え方は 1 秒から 2 秒までと 2 秒から 3 秒までで同じ？", settings:[1,2,3],
    to:"echo-ultrasound", bridge:"反射板を 36 cm から 45 cm に動かす。移動した 9 cm をエコーの到着時間の差で割ると音速になるか、さらに何かを掛ける必要がある？", compare:[36,45]
  }],
  ["reaction-time",{
    predict:"初速に 2 m/s を加えると、8 m/s からと 20 m/s からでは停止距離の伸びはどちらが大きい？", settings:[8,10,20,22],
    to:"crumple-zone", bridge:"反応時間は考えず、同じ車の停止時間を 2 倍にする。停止距離を延ばさずに平均力を小さくできる？", compare:[[1200,0.2],[1200,0.4]]
  }],
  ["chase-and-meet",{
    predict:"後ろの車は初めの速さで勝るが、16 m 後方にいる。1 秒後と 3 秒後に先頭を走るのはそれぞれどちら？", settings:[1,3],
    to:"rail-rods", bridge:"レール上を滑る 2 本の棒の速さを両方とも 1 m/s 上げる。最後の間隔と電流だけで違いが分かる？", compare:[[1,2],[2,3]]
  }],
  ["vernier-micrometer",{
    predict:"本尺の整数部は 7 mm で、副尺の 46 番の目盛が合う。厚さは 7 mm と 8 mm のどちらに近い？", settings:[[7,0],[7,46],[8,0]],
    to:"measurement-error", bridge:"目盛りが細かくても正確とは限らない。10 mm と 100 mm のブロックを測ると、長い方が誤差も大きくなる？", compare:[10,100]
  }],
  ["inertia",{
    predict:"手を離して最初の 1 秒間と 5 秒目の 1 秒間、車間距離が大きく広がるのはどちら？", settings:[0,1,4,5],
    to:"uniform-accel", bridge:"今度は折り返す台車 1 台を追う。測定範囲の最初と最後の 1 秒間では、同じ距離を逆向きに進むだろうか？", compare:[0,1,7,8]
  }],
  ["newton2",{
    predict:"抵抗を変えずに引く力を 4 N から 8 N にすると、箱の加速度も 2 倍になる？", settings:[4,8],
    to:"table-hanger", bridge:"かごを 1.8 kg から 2.4 kg にすると、かごの重さから木片の動摩擦力を引いた値は 2 倍になる。全体の加速度も 2 倍になる？", compare:[1.8,2.4]
  }],
  ["incline",{
    predict:"動摩擦係数を変えずに斜面の角度を 20° から 40° にする。加速度と垂直抗力は両方とも増える？", settings:[[20,0.1],[40,0.1]],
    to:"banked-curve", bridge:"斜面をカーブに変える。車の質量 1 kg あたり最大 1 N の静止摩擦力が働くなら、20°、30°、40° のどの傾きで滑らずに曲がれる？", compare:[20,30,40]
  }],
  ["incline-applied-force",{
    predict:"斜面に沿って引く力を 3 N から 5 N に、また 15 N から 17 N に増やす。摩擦力の大きさは同じように変わる？", settings:[3,5,15,17],
    to:"friction", bridge:"水平面で物体を押す力を 11 N から 15 N にする。合力も 4 N 増えるか、増加分の一部を摩擦力が打ち消すか？", compare:[11,15]
  }],
  ["table-hanger",{
    predict:"砂を含む質量が 1.2 kg と 1.6 kg のときに、砂を 0.2 kg ずつ足す。加速度の変化が大きいのはどちら？", settings:[1.2,1.4,1.6,1.8],
    to:"atwood", bridge:"右の皿から左の皿へおもりを 1 kg 移す。左に最初から 1 kg ある場合と 4 kg ある場合で、糸の張力が大きく変わるのはどちら？", compare:[1,2,4,5]
  }],
  ["rope-over-edge",{
    predict:"机の端から垂らす長さはどちらも 1 m。全長 8 m と 4 m のロープで、結び目の初期加速度は同じかな？", settings:[[4,1],[8,1]],
    to:"newton2", bridge:"重力の代わりに力計で箱を引く。抵抗を受けながら滑る箱の加速度がゼロになるのは、0、2、4 N のどの力？", compare:[0,2,4]
  }],
  ["friction",{
    predict:"物体を 11 N で押すと、9 N で押すときよりも大きな摩擦力を受ける？", settings:[4,9,11],
    to:"conveyor-friction", bridge:"ベルトは 3 m/s で進む。箱の搬入速度を 2 m/s から 1 m/s に下げると最初の相対速度は 2 倍になる。摩擦熱も 2 倍になる？", compare:[2,1]
  }],
  ["wall-friction",{
    predict:"押し付ける力が 25 N と 45 N のとき、それぞれ 15 N 強くする。摩擦力の余裕は同じだけ増える？", settings:[25,40,45,60],
    to:"atmospheric-pressure", bridge:"今度は気圧で半球を押さえつける。開口面積を 2 倍にすると、片側を引く力はどれだけ余計に必要になる？", compare:[5,10,15]
  }],
  ["stacked-block-friction",{
    predict:"板を 12 N で押す。荷を重くして共通の加速度が小さくなっても、必要な摩擦力は大きくなるだろうか？", settings:[[1,12],[4,12]],
    to:"skateboard-push", bridge:"今度はスケートボードで押し合う。押す時間が同じなら、相棒の質量が 2 倍になると離れる速さは半分になるかな？", compare:[[0.4,30],[0.4,60]]
  }],
  ["two-rope-equilibrium",{
    predict:"左のつり索の仰角は 30° のまま、右を 20° から 80° にする。張力の変化が大きいのはどちら？", settings:[[30,20],[30,80]],
    to:"truss-bridge", bridge:"橋の内部に働く力も形で変わる。荷重を増やさずに橋脚の間隔を広げるだけで、上弦材の圧縮力を 2 倍にできる？", compare:[4,8,16]
  }],
  ["conveyor-friction",{
    predict:"箱の搬入速度を 0、2.5、5 m/s から選ぶ。ベルトと同じ速さになるまでに摩擦熱が最も多く出るのはどれ？", settings:[0,2.5,5],
    to:"momentum-cons", bridge:"衝突後に 2 台の台車が連結する。荷を積んでいない台車が静止した台車に 2 倍の速さでぶつかると、失う運動エネルギーは何倍になる？", compare:[[0,2.5],[0,5]]
  }],
  ["atwood",{
    predict:"合計 10 kg のおもりを 1 kg と 9 kg、または 5 kg ずつに分ける。糸の張力が大きいのはどちら？", settings:[1,5,9],
    to:"pulley-system", bridge:"滑車で月と城の舞台装置をそれぞれ 1 m 上げる。ロープを引く力が小さい方が、引くときの仕事も少ない？", compare:[0,1]
  }],
  ["newton3",{
    predict:"氷上で押し合った 2 回の記録を比べる。青の選手が受ける力は大きいが、黄の選手の方が軽い。加速度計の読みが大きいのはどちら？", settings:[1,2],
    to:"current-balance", bridge:"導線が天びん上の磁石を押す。電流を 1 A から 2 A にすると、2 倍になるのは天びんの読み、それとも電流ゼロのときとの差？", compare:[0,1,2]
  }],
  ["torque-equilibrium",{
    predict:"右のフックを 0.25 m から 0.75 m まで 2 回に分けて等距離ずつ動かす。モーメントの和の変化は毎回同じ？", settings:[0.25,0.5,0.75],
    to:"center-of-mass", bridge:"右端に 2 kg、次に 6 kg をつるす。つり合うときの左腕と右腕の長さの比は、左右の質量比とその逆数のどちらに近い？", compare:[2,6]
  }],
  ["force-table",{
    predict:"3 本目の張力を 3 N にする。西と南のどちらへ引くと合力が小さくなる？", settings:[[0,3],[1,3]],
    to:"compass-field", bridge:"力と同じように磁場を合成する。東向きの成分を 10 μT に保ち、南北の成分だけを変えて磁針を東より南に向けられる？", compare:[2,5]
  }],
  ["hookes-law",{
    predict:"フックにも重さがある。最初と最後に加える 1 N のおもりで、針の動く距離は同じだろうか？", settings:[0,1,4,5],
    to:"spring-measure-k", bridge:"次のばねは、おもりがなくても針がゼロからずれている。25 g から 50 g に替えると、針の読みは 2 倍になる？", compare:[25,50]
  }],
  ["apparent-weight",{
    predict:"上昇中のエレベーターで、体重計の読みが一番小さいのは加速中、等速のとき、減速中のどれ？", settings:[0,3,4],
    to:"spring-scale-buoyancy", bridge:"重さ 6 N の物体を液体に浸す。押しのける体積を 50 mL から 100 mL にすると、2 倍になるのは浮力、ばねばかりの読み、それとも両方？", compare:[50,100]
  }],
  ["spring-series-parallel",{
    predict:"ばね定数 60 N/m のばねに 6 N のおもりをつるす。同じばねをもう 1 本並列につなぐと、全体の伸びはどう変わる？", settings:[[1,60],[2,60]],
    to:"resistors", bridge:"電流にも分かれ道をつくる。抵抗を 3 個とも並列にした場合と、2 個を直列にして残りの 1 個と並列にした場合、合成抵抗が大きいのはどちら？", compare:[2,3]
  }],
  ["rolling-motion",{
    predict:"斜面を 10° から 20° にすると、2 m 転がるのにかかる時間は半分になる？", settings:[10,20],
    to:"physical-pendulum", bridge:"回転する物体を振り子にしたらどうなるだろう。支点を重心から遠ざけるほど周期は短くなる？", compare:[0.1,0.4,1]
  }],
  ["lever-machine",{
    predict:"板を 8 cm 持ち上げる。てこの腕の長さの比を 2 から 4 にすると、手に必要な力と手の移動距離はそれぞれどう変わる？", settings:[[2,8],[4,8]],
    to:"continuity-hydraulic", bridge:"油圧リフトで面積比 4、入力 160 N と面積比 8、入力 80 N を比べる。押し上げる力が同じでも、無負荷での上昇量は異なる？", compare:[[4,160],[8,80]]
  }],
  ["pulley-system",{
    predict:"軽い雲を 1 本で支え、重い波を 4 本で支える。小さい力で持ち上がるのはどちらの舞台装置？", settings:[3,4],
    to:"lever-machine", bridge:"てこの腕の長さの比を 4 にする。板を上げる高さを 2 倍にすると、2 倍になるのは手の力、移動距離、それとも両方？", compare:[[4,6],[4,12]]
  }],
  ["contact-pressure",{
    predict:"4 × 5 cm の端面を 80 N で押す場合と、4 × 10 cm の側面を 160 N で押す場合、平均圧力は同じになるかな？", settings:[[20,80],[40,160]],
    to:"heat-engine-principle", bridge:"次は気体でピストンを押す。B は A より抵抗が小さいが、面積は半分だ。B の始動に必要なゲージ圧は A より高い？", compare:[0,1]
  }],
  ["truss-bridge",{
    predict:"支間が 4 m と 14 m の橋をそれぞれ 2 m 長くする。上弦材の圧縮力の増え方は同じだろうか？", settings:[4,6,14,16],
    to:"torque-equilibrium", bridge:"右の腕を 0.1、0.5、1.25 m に変える。符号から見ると、つり合う位置は 0.5 m より支点側、外側、ちょうどその点のどれ？", compare:[0.1,0.5,1.25]
  }],
  ["incline-friction-coefficient",{
    predict:"斜面の角度が 10° と 25° のときにそれぞれ手を離す。滑り信号は変わると思う？", settings:[10,25],
    to:"water-rocket", bridge:"次は発射台のセンサーを見る。水ロケットの全質量を最小から最大まで増やすと、離台信号はどう切り替わる？", compare:[1,2,3.25]
  }],
  ["collision",{
    predict:"バンパーのはね返り係数を e = 1 から e = 0.5 に下げたら、衝突後の運動エネルギーは半分残る？", settings:[0.5,1],
    to:"collision2d", bridge:"弾性衝突のまま、玉突きのねらいを横にずらす。正面から当てるのと直径の 0.7 倍ずらすのとでは、2 球の速さの差はどちらが大きい？", compare:[0,0.7]
  }],
  ["momentum-cons",{
    predict:"衝突前の速さを変えずに荷を 4 kg 増やす。連結後の共通の速さと運動エネルギーの減少量は両方とも増える？", settings:[[0,4],[4,4]],
    to:"ballistic-pendulum", bridge:"今度は振り子のおもりに粘土がくっつく。衝突前の運動エネルギーが同じなら、一番重い粘土で最も高く上がるだろうか？", compare:[50,200,600]
  }],
  ["impulse",{
    predict:"三角形のパルスで台車を減速させる。最大 8 N で幅 2 秒と、最大 16 N で幅 1 秒では、速さは同じだけ減る？", settings:[[8,2],[16,1]],
    to:"force-time-profile", bridge:"緩衝材が受ける力はどちらも三角形のパルスで、長さは 0.6 秒と 1 秒だ。最大の力を 80 N 以下に抑えられるのは両方？", compare:[1,3]
  }],
  ["collision2d",{
    predict:"赤い球の中心からねらいを外すほど、衝突後の 2 球の速さの差は小さくなる？", settings:[0.2,0.5,0.7,0.9],
    to:"rutherford", bridge:"金原子核の近くに α 粒子を飛ばす。距離 b を 8、16、24 fm と増やすと、散乱角は同じ幅で変わる？", compare:[8,16,24]
  }],
  ["recoil",{
    predict:"小道具の速さを 2、3、4 m/s と上げる。撮影台の反動の速さも同じ幅で増えるだろうか？", settings:[2,3,4],
    to:"newton3", bridge:"氷上で押し合う実験で、赤の選手と青の選手を別々の回に測った。強く押された方が加速度は小さいこともある？", compare:[0,1]
  }],
  ["ballistic-pendulum",{
    predict:"粘土の質量を 50 g から 2 倍にしたときと、200 g から 2 倍にしたときで、上昇高は同じように変わる？", settings:[50,100,200,400],
    to:"energy-track", bridge:"台車を高さ 4 m と 5 m から放す。丘の頂上での余裕エネルギーは、出発時の位置エネルギーに対して同じ割合になる？", compare:[4,5]
  }],
  ["center-of-mass",{
    predict:"右端の質量を 3 倍にしてから、さらに 3 倍にする。つり合うように支点を動かす距離は 2 回とも同じ？", settings:[1,3,9],
    to:"rope-over-edge", bridge:"全長の 4 分の 1 を机の端から垂らす。長さ 4 m と 8 m のロープで初期加速度は同じになるだろうか？", compare:[[4,1],[8,2]]
  }],
  ["force-time-profile",{
    predict:"緩衝材が受ける力の波形を比べる。1 秒の三角形と 0.8 秒の台形で、最大の力が小さいのはどちら？", settings:[2,3],
    to:"induction", bridge:"コイルを貫く磁束の変化に 2 倍の時間をかける。変化量が同じなら、誘導起電力の大きさは 2 倍になるか、半分になるか？", compare:[[2,10],[2,20]]
  }],
  ["rocket-equation",{
    predict:"燃料の割合を 40% から 60% に、次に 60% から 80% に上げる。速度増分がより大きく伸びるのはどちら？", settings:[40,60,80],
    to:"multistage-rocket", bridge:"2 段のロケットで各段の質量比を同じ値にする。両方の値を一緒に上げると、第 2 段と第 1 段の増速差は広がる？", compare:[[1.8,1.8],[3,3]]
  }],
  ["multistage-rocket",{
    predict:"第 2 段はそのままで第 1 段の質量比を上げる。合計増速と、第 2 段から第 1 段を引いた増速差は両方とも増える？", settings:[[1.5,3],[3,3]],
    to:"satellite-orbit", bridge:"ロケットは衛星の速さも高度も変えられる。最も速い衛星と地球の中心から最も遠い衛星、単位質量あたりの力学的エネルギーがゼロに近いのはどちら？", compare:[0,4]
  }],
  ["water-rocket",{
    predict:"全質量 2 kg のロケットの離台信号は、一番軽いロケットと一番重いロケットのどちらと同じになる？", settings:[0.5,2,3.25],
    to:"photoelectric", bridge:"光電管の信号も 2 通りだ。周波数つまみの高い側と低い側、電子が網を通過するのはどちら？", compare:[5,8,12]
  }],
  ["crumple-zone",{
    predict:"停止時間を 0.25 秒に固定する。車を重くすると、平均力と停止距離のどちらが増えるか、それとも両方とも増える？", settings:[[900,0.25],[1600,0.25]],
    to:"impulse", bridge:"幅が 2 秒で最大の力が 8 N と 20 N の三角形のパルスを比べる。台車を逆向きに走らせられるものはある？", compare:[[8,2],[20,2]]
  }],
  ["skateboard-push",{
    predict:"30 kg の相棒と 0.2 秒間押し合う場合と、60 kg の相棒と 0.4 秒間押し合う場合、離れる速さが大きいのはどちら？", settings:[[0.2,30],[0.4,60]],
    to:"recoil", bridge:"自由に動く台から小道具を放つ。地面に対する小道具の速さを 2 倍にすると、台の反動の速さと小道具の速さの比はどうなる？", compare:[2,4]
  }],
  ["work-power",{
    predict:"仰角 45° で 2.5 m/s、または 60° で 3 m/s の速さで引く。引く力の仕事率が大きいのはどちら？", settings:[4,5],
    to:"dc-motor", bridge:"モーターの軸ではトルクに注目する。電圧を一定にすれば、トルクが最大のときに出力も最大になる？", compare:[0.05,0.15,0.3]
  }],
  ["work-energy",{
    predict:"台車が最初の 1 m を進むときと、5 m 地点から 6 m 地点まで進むときとで、運動エネルギーは同じだけ変わる？", settings:[0,1,5,6],
    to:"electric-potential", bridge:"今度は単位電荷あたりの位置エネルギーを見る。2 つの正電荷の近くでそれぞれ探針を右に 1 cm 動かすと、電位は同じように変わる？", compare:[1,2,10,11]
  }],
  ["energy-track",{
    predict:"出発点が丘の頂上より低いときと高いとき、それぞれ 0.5 m 高くすると余裕エネルギーは同じだけ変わる？", settings:[2.5,3,3.5,4],
    to:"loop-track", bridge:"次はループを使う。出発高を 1.00、1.05、1.10 m と変えると、頂上で必要な垂直抗力は同じ幅で変わるだろうか？", compare:[1,1.05,1.1]
  }],
  ["potential",{
    predict:"ばね定数を 2 倍にするのと圧縮量を 2 倍にするのとで、球が高く跳び上がるのはどちら？", settings:[[98,0.25],[196,0.25],[98,0.5]],
    to:"shm-energy", bridge:"今度は物体をばねにつけたままにする。振幅を 2 倍にしたら、つり合いの位置まで半分戻ったときの運動エネルギーはどう変わる？", compare:[[2,50],[4,50]]
  }],
  ["conservative",{
    predict:"同じ高さまで箱を運ぶ。3 m の坂道と 10 m の坂道で、運ぶ人の仕事が同じになることはある？", settings:[3,10],
    to:"friction-thermal", bridge:"水平なレールで累積熱量を追う。読みは道のり全体で増え続けるか、それとも特定の区間だけで増えるか？", compare:[0,2,4,6,9]
  }],
  ["work-angle",{
    predict:"進行方向から引く向きを 60° 傾けると、力のする仕事は半分になるか、もっと傾ける必要があるか？", settings:[0,60,90],
    to:"ampere-force", bridge:"電流の向きにも注目しよう。磁場となす角が 0°、90°、180° のうち、導線が受ける磁力が最も大きいのはどれ？", compare:[0,90,180]
  }],
  ["power-lab",{
    predict:"1 箱に 60 J の仕事をして 4 秒で 8 箱運ぶ場合と、1 箱に 80 J で 2 秒で 4 箱運ぶ場合、平均仕事率が大きいのはどちら？", settings:[0,3],
    to:"mass-energy", bridge:"容器に 3 W で 20 分間、2 回エネルギーを蓄える。静止質量の増加分を足すと、1 回で 2 Wh 蓄えたときと同じ？", compare:[3,1]
  }],
  ["friction-thermal",{
    predict:"5 m 地点までに出る熱は、全区間で出る熱の半分より多いか少ないか？", settings:[0,5,9],
    to:"electric-heating", bridge:"次は電熱線に毎回 2 秒ずつ電圧をかける。3 V から 6 V、さらに 9 V へと上げると、発熱量は同じ幅で増える？", compare:[3,6,9]
  }],
  ["energy-forms",{
    predict:"入力が 600 J で変換効率 80% のランプと、900 J で 55% のランプ、光エネルギーが大きいのはどちら？", settings:[[600,80],[900,55]],
    to:"semiconductor-led", bridge:"赤と青の LED に同じ電流を流す。電子 1 個ごとに光子が 1 個出るなら、光の出力も同じになるだろうか？", compare:[[2,5],[2.8,5]]
  }],
  ["simple-machine-efficiency",{
    predict:"巻き上げ機の損失率を 10% から 20% にすると、水桶の上がる高さは半分になるか、半分より高くなるか？", settings:[0,10,20],
    to:"energy-forms", bridge:"ランプの入力電力量を一定に保つ。光への変換効率を上げると、光エネルギーの増加分は熱量の減少分とちょうど同じになる？", compare:[[1000,65],[1000,75]]
  }],
  ["hydroelectric-power",{
    predict:"落差を 20 m に固定する。流量を 0.5 m³/s ずつ増やすと、発電する電力は毎回同じだけ増える？", settings:[[0.5,20],[1,20],[1.5,20]],
    to:"solar-cell", bridge:"太陽光発電でパネル枚数と日照時間を変える。10 枚で 2 時間と 5 枚で 4 時間の発電量は同じになる？", compare:[[5,4],[10,2]]
  }],
  ["wind-turbine",{
    predict:"平野の風車は岬の風車に比べて羽根の半径が 2 倍、風速は半分だ。どちらが大きな出力を得られる？", settings:[0,1],
    to:"blackbody", bridge:"風車から恒星へ、面積の効果を追おう。半径 1 で 6000 K の星より、半径 2 で 4500 K の星は低温だが、全光度も小さい？", compare:[[4500,2],[6000,1]]
  }],
  ["loop-track",{
    predict:"高さ 0.8 m のループを使う。出発高が 0.85 m と 1.2 m のどちらでも、頂上までレールから離れずに進めるだろうか？", settings:[0.85,1.2],
    to:"vertical-circle", bridge:"次は糸の先に球をつけ、最下点の速さを 8 m/s にそろえる。半径 0.8 m と 1 m では最下点の張力はどちらが大きい？", compare:[0,3]
  }],
  ["circular",{
    predict:"台車が半周したときの速度変化の大きさは、4 分の 1 周したときの 2 倍になる？", settings:[90,180],
    to:"superposition", bridge:"ベクトルの差に続いて和を考える。振幅がともに 5 mm の波を重ねると、位相差 0° と 180° ではどちらの合成振幅が大きい？", compare:[[5,0],[5,180]]
  }],
  ["centripetal",{
    predict:"ゴム栓でおもりを支える。半径を 2 倍にするのと角速度を 2 倍にするのとでは、より重いおもりを支えられるのはどちら？", settings:[[0.2,3],[0.4,3],[0.2,6]],
    to:"lorentz", bridge:"磁場の中で曲がる 4 u のイオンを 2 種類比べる。速い方は電荷も大きいが、飛跡の半径は大きくなる？", compare:[1,4]
  }],
  ["angular-momentum",{
    predict:"糸を引いて半径を 3 m から 1.5 m に縮めると、球の角速度は 2 倍になるか、それ以上になるか？", settings:[3,1.5],
    to:"kepler-orbits", bridge:"軌道長半径を 1 AU に保ち、離心率だけを変える。公転周期を変えずに近日点距離を半分にできるだろうか？", compare:[[1,0],[1,0.5]]
  }],
  ["rotation",{
    predict:"6 N·m で 1 秒、12 N·m で 0.5 秒回す。通電を切る瞬間の角速度と回転角を比べて、どの値が一致し、どの値が違う？", settings:[[6,1],[12,0.5]],
    to:"rotation-dynamics", bridge:"箱の中のはずみ車は速さが見えない。静止状態から 4 倍のトルクをかけると、最初の 1 回転にかかる時間は 4 分の 1 になる？", compare:[1,4]
  }],
  ["vertical-circle",{
    predict:"最下点の張力は、長さ 2 m の糸で球の速さが 10 m/s のときの方が、1 m で 8 m/s のときより大きい？", settings:[0,4],
    to:"apparent-weight", bridge:"円の最下点では加速度が上向きだ。エレベーターが下降中に減速するときと上昇中に加速するとき、どちらも等速時より体重計の読みは大きくなる？", compare:[1,3,4]
  }],
  ["banked-curve",{
    predict:"カーブの傾斜角を大きくするたびに、タイヤに必要な摩擦力は小さくなっていく？", settings:[10,20,26,35],
    to:"conical-pendulum", bridge:"振り子では糸の傾きが自然に決まる。角速度がゼロでなければ、どの設定でも糸は鉛直から傾くだろうか？", compare:[2,3.2,5]
  }],
  ["rotation-dynamics",{
    predict:"トルクを 2 N·m 増やす。最初が 1 N·m と 6 N·m では、1 回転目の時間が大きく縮まるのはどちら？", settings:[1,3,6,8],
    to:"torsion-pendulum", bridge:"ねじり振り子のビーズ B と C の質量と半径から慣性モーメントの比を求める。周期の比と周期の 2 乗の比のどちらに近い？", compare:[1,2]
  }],
  ["cavendish-balance",{
    predict:"中心間距離を 0.4 m に保つ。大球の質量が 30 kg と 40 kg では、ねじれ角はどのくらい違う？", settings:[2,3],
    to:"coulomb", bridge:"電荷の間に働く力では符号にも注目しよう。正の電荷をもつ探針を 3 cm から 6 cm に遠ざけると、力の符号は変わる？", compare:[3,6]
  }],
  ["kepler-orbits",{
    predict:"円軌道と楕円軌道で軌道長半径をそろえる。探査機が太陽により近づけるのはどちら？", settings:[[1,0],[1,0.6]],
    to:"cavendish-balance", bridge:"机の上でも万有引力を測れる。0.4 m 離れた 30 kg の球の方が、0.2 m 離れた 10 kg の球より大きなねじれ角を生む？", compare:[0,2]
  }],
  ["satellite-orbit",{
    predict:"地球の中心に近い 3 つの衛星はどれも 6 km/s より速い。単位質量あたりの力学的エネルギーが最も低いのはどれ？", settings:[0,1,2],
    to:"cathode-ray-em", bridge:"電子は磁場で曲がる。磁場を 1 mT に保つと、100 V で加速した電子の軌道半径は 50 V のときより大きくなる？", compare:[1,2]
  }],
  ["conical-pendulum",{
    predict:"角速度を 3 から 4 rad/s、次に 4 から 5 rad/s に上げると、糸が鉛直となす角は同じだけ増える？", settings:[3,4,5],
    to:"centripetal", bridge:"今度は角速度を変えずに半径を変える。ゴム栓が描く円が大きいほど、静止させられるおもりの質量は大きくなるか小さくなるか？", compare:[[0.4,4],[0.8,4]]
  }],
  ["spring",{
    predict:"追加のおもりがない台車と、すでに 1.5 kg 載せた台車。さらに 0.5 kg 足すと、それぞれの周期は同じだけ変わる？", settings:[0,0.5,1.5,2],
    to:"hookes-law", bridge:"2 N と 3 N のおもりを一緒につるして 5 N にする。足し算で予測できるのは針の位置と、空のフックを基準にした変位のどちら？", compare:[0,2,3,5]
  }],
  ["pendulum",{
    predict:"長さ 80 cm の振り子が 1 往復する間に、20 cm の振り子は何往復するだろうか？", settings:[20,80],
    to:"spring", bridge:"ばねにおもりを足して周期を測る。横軸を追加した質量にすると、縦軸を周期と周期の 2 乗のどちらにした方が直線に近くなる？", compare:[0,0.5,1]
  }],
  ["shm-energy",{
    predict:"変位の大きさが初めの半分になったとき、ばねが放出したエネルギーはちょうど半分、それより多い、それとも少ない？", settings:[[4,0],[4,50]],
    to:"capacitor", bridge:"フラッシュの充電時間は 2 秒。コンデンサー 1 個を 2 秒充電するのと、同じもの 2 個を 1 秒ずつ充電するのでは、総エネルギーはどちらが多い？", compare:[1,2]
  }],
  ["damped-oscillation",{
    predict:"照明の振幅は 8 秒目の 1 秒間に、最初の 1 秒間と同じだけ小さくなる？", settings:[0,1,7,8],
    to:"halflife", bridge:"今度は計数率の減衰を調べる。背景を引いて 0～6 s と 6～12 s を比べると、ほぼ一定なのは減少量と減少割合のどちら？", compare:[0,6,12]
  }],
  ["resonance",{
    predict:"楽器の胴を固有振動数より 20 Hz 高い振動数と 20 Hz 低い振動数で揺らす。振幅倍率は同じだろうか？", settings:[80,100,120],
    to:"seismic-waves", bridge:"建物も共振する。振動台の振幅が同じなら、1、2、4 Hz のうち屋上の揺れが最も小さいのはどれ？", compare:[1,2,4]
  }],
  ["coupled-oscillators",{
    predict:"台車は 1 台 1 kg。結合ばねを硬くすると、エネルギーの交代時間は短くなり、逆相周波数は高くなるだろうか？", settings:[[8,1],[16,1]],
    to:"beats", bridge:"音叉でも音が強くなったり弱くなったりする。434、440、442 Hz のうち、音が最も強くなる間隔が同じなのはどの二つ？", compare:[434,440,442]
  }],
  ["physical-pendulum",{
    predict:"支点と重心の距離が 0.1、0.3、1 m のうち、周期が一番短くなるのはどれ？", settings:[0.1,0.3,1],
    to:"pendulum", bridge:"糸に小さな球をつるす。振り子の長さを 20、40、80 cm と変えると、周期が最も短いのはどの場合？", compare:[20,40,80]
  }],
  ["torsion-pendulum",{
    predict:"ビーズ D は A の 2 倍の質量だが、軸に近い。ねじり振り子の周期が長いのはどちら？", settings:[0,3],
    to:"angular-momentum", bridge:"球を机の穴の周りで回し、半径を 2 m から 1 m に縮める。半径に角速度をかけて求めた球の速さは何倍になる？", compare:[1,2]
  }],
  ["resonance-phase-lag",{
    predict:"駆動周波数を 1 から 1.5 Hz に上げる場合と、1.8 から 2.3 Hz に上げる場合、位相遅れがより増すのはどちら？", settings:[1,1.5,1.8,2.3],
    to:"rlc-resonance", bridge:"同調回路に 1 V をかけ、800 Hz と 2200 Hz で測る。電圧を電流で割ったインピーダンスの大きさが抵抗の 10 Ω に近いのはどちら？", compare:[800,2200]
  }],
  ["pendulum-measure-g",{
    predict:"時計は毎回遅れて止まる。1、5、20 往復の時間を測ると、1 往復あたりの平均時間が最も長く出るのはどれ？", settings:[1,5,20],
    to:"geiger-statistics", bridge:"計数時間を 10 秒から 20 秒、または 30 秒から 40 秒に延ばす。相対標準偏差がより多くのポイントだけ下がるのはどちら？", compare:[10,20,30,40]
  }],
  ["spring-measure-k",{
    predict:"おもりを 50 g から 80 g に替えるときと、120 g から 150 g に替えるとき、指針の動く距離は同じ？", settings:[50,80,120,150],
    to:"spring-series-parallel", bridge:"ばねを 2 本つなぎ、片方を 40 N/m から 120 N/m に替える。全体の伸びが大きく変わるのは直列と並列のどちら？", compare:[[0,40],[0,120],[1,40],[1,120]]
  }],
  ["buoyancy",{
    predict:"水に浮かぶ箱に機器を 1 台足すのと重りを 2 個足すのとでは、どちらの喫水が深くなる？", settings:[[2,0],[3,0],[2,2]],
    to:"hydrostatic-pressure", bridge:"圧力計を水面から 2 m、さらに 2 m 沈める。計器の読みは 2 回とも同じだけ増えるかな？", compare:[0,2,4]
  }],
  ["spring-scale-buoyancy",{
    predict:"液体を押しのけるとき、最初の 50 mL と最後の 50 mL で、ばねばかりの読みは同じだけ変わる？", settings:[0,50,200,250],
    to:"buoyancy", bridge:"水に浮かぶ箱に重りを 1 個載せておく。機器を 2 台から 4 台に増やすと、喫水は 2 倍になるだろうか？", compare:[[2,1],[4,1]]
  }],
  ["bernoulli",{
    predict:"入口の流速を 1 m/s 上げる。初めが 1 m/s と 3 m/s のどちらで、のど部のゲージ圧が大きく変わる？", settings:[1,2,3,4],
    to:"u-tube-manometer", bridge:"水を入れた U 字管で圧力差を測る。100 Pa から 500 Pa まで 200 Pa ずつ増やすと、右側の水面は毎回同じだけ上がる？", compare:[100,300,500]
  }],
  ["gas",{
    predict:"ボンベ B は A に比べて物質量も体積も 2 倍だが、温度は低い。2 本の圧力は同じになる？", settings:[0,1],
    to:"gas-laws", bridge:"気体を 1 本のシリンダーに閉じ込める。体積を 4 L から 8 L に広げるとき、300 K から 450 K に温めれば圧力を保てる？", compare:[[4,300],[8,450]]
  }],
  ["gas-laws",{
    predict:"300 K のまま体積を 3 L から 5 L に広げると、5 L から 8 L に広げたときより圧力は大きく下がる？", settings:[[3,300],[5,300],[8,300]],
    to:"parallel-plate-capacitor", bridge:"ピストンの代わりに帯電した極板を動かす。電池を外し、空気の層を 2 倍の厚さにすると、電気容量と電圧のどちらが下がる？", compare:[[2,1],[4,1]]
  }],
  ["heat",{
    predict:"冷たいカップに 25、50、100 g の湯をそれぞれ注ぐ。湯の温度が最も下がるのはどの場合？", settings:[25,50,100],
    to:"metal-specific-heat", bridge:"同じ金属片を毎回 90°C に熱し、75 g と 150 g の水に入れる。温度が大きく上がる方の水が、受け取る熱量も多い？", compare:[75,150]
  }],
  ["thermo1",{
    predict:"操作 B と D を比べる。気体が多くの熱を放出したときの方が、内部エネルギーの減少量が小さいことはある？", settings:[1,3],
    to:"power-lab", bridge:"箱を持ち上げる仕事を考える。どちらも 2 秒で運ぶなら、1 箱あたりの仕事が大きい方が平均仕事率も必ず大きくなる？", compare:[1,3]
  }],
  ["hydrostatic-pressure",{
    predict:"圧力計のゼロ点がどれだけずれているか分からない。水深 2 m での読みは 1 m のときの 2 倍になる？", settings:[0,1,2],
    to:"apparent-depth", bridge:"次は光で深さを測る。目盛り板を水深 6 cm から 12 cm まで沈めると、見かけの深さも 6 cm 増えるだろうか？", compare:[6,12]
  }],
  ["phase-change",{
    predict:"100 W で 240 秒間加熱すると、200 W で 120 秒間加熱したときと同じ量の氷がとける？", settings:[[100,240],[200,120]],
    to:"electrolysis", bridge:"銅めっきで 1 A を 300 秒間流す場合と 0.8 A を 600 秒間流す場合を比べる。電流が小さい方が析出する銅も少ない？", compare:[1,4]
  }],
  ["heat-transfer",{
    predict:"壁板はそのまま。断熱層の熱抵抗を 0.5 から 1 に、または 2.5 から 3 m²K/W に上げる。放熱率がより下がるのはどちら？", settings:[[0.5,0.5],[0.5,1],[0.5,2.5],[0.5,3]],
    to:"heat-conduction", bridge:"熱伝導棒を 2 本つなぐ。熱流率をより小さくするには、k = 400 と k = 100 のどちらを 10 cm 長くすればいい？", compare:[[10,5],[20,5],[10,15]]
  }],
  ["thermal-expansion",{
    predict:"温度上昇を 10 K から 20 K、さらに 30 K に変える。橋のすき間は 2 回とも同じ幅だけ狭くなる？", settings:[10,20,30],
    to:"resistance-vs-temperature", bridge:"温度に応じて抵抗が変わるセンサーもある。水温を 10、30、60°C と上げると、このセンサーの抵抗は上がる、下がる、それとも変わらない？", compare:[10,30,60]
  }],
  ["viscosity-reynolds",{
    predict:"流速を 2 m/s に保ち、動粘度の違う液体に替える。変わるのは流量、レイノルズ数、それとも両方？", settings:[[2,0.6],[2,1.4]],
    to:"bernoulli", bridge:"途中がくびれた管で入口の流速を 2 m/s から 4 m/s に上げると、のど部の圧力は大気圧を下回る？", compare:[2,4]
  }],
  ["continuity-hydraulic",{
    predict:"100 N で押し、面積比を 4 と 8 にする。押し上げる力の大きいピストンは、荷を載せないときの上昇量も大きい？", settings:[[4,100],[8,100]],
    to:"electromagnet", bridge:"油圧リフトを電磁クレーンに替える。50 巻きで 4 A と 200 巻きで 2 A では、発熱電力 1 W あたりの起磁力 NI は同じ？", compare:[[50,4],[200,2]]
  }],
  ["heat-engine-principle",{
    predict:"ピストン C は A より抵抗が大きいが、圧力を受ける面積も広い。圧力を上げると先に動き出すのはどちら？", settings:[0,2],
    to:"four-stroke-engine", bridge:"エンジンを 1800 rpm で回す。1 サイクルの仕事を 90 J から 180 J に増やすと、どの測定値が変わる？", compare:[[1800,90],[1800,180]]
  }],
  ["density-lab",{
    predict:"岩石 C は B より軽く、押しのける水の量も少ない。密度はどちらが大きいと思う？", settings:[1,2],
    to:"brownian-diffusion", bridge:"液体中の粒子の広がりを比べる。最も小さい粒子は撮影時間も最も短いが、変位の二乗平均平方根は最大になるだろうか？", compare:[0,1,2,3]
  }],
  ["atmospheric-pressure",{
    predict:"半球の開口面積を 5、15、25 cm² と広げる。片側を引くのに必要な力は毎回同じだけ増える？", settings:[5,15,25],
    to:"contact-pressure", bridge:"今度は押す力を 120 N に固定する。ブロックの接触面を端面から側面に替えると、平均圧力はどう変わる？", compare:[[20,120],[40,120]]
  }],
  ["surface-tension",{
    predict:"管の半径を 0.3 mm から 0.5 mm に広げるときと、0.7 mm から 0.9 mm に広げるとき、水位がより大きく変わるのはどちら？", settings:[0.3,0.5,0.7,0.9],
    to:"diffraction", bridge:"スリットを 80 から 160 μm に広げ、スクリーンを 1 m から 2 m に移す。中央の明るい帯の幅を保ったまま、透過光量を増やせる？", compare:[[80,1],[160,2]]
  }],
  ["calorimetry-mixing",{
    predict:"80°C の湯 100 g と 40°C の湯 300 g にそれぞれ 20°C の水を足し、各 500 g にする。最終温度は同じになる？", settings:[[100,80],[300,40]],
    to:"heat", bridge:"熱湯 100 g を冷たいカップに全部注ぐ場合と、同じカップ二つに 50 g ずつ分ける場合で、湯が失う熱量の合計は同じ？", compare:[50,100]
  }],
  ["u-tube-manometer",{
    predict:"圧力差を 300 Pa と 600 Pa にする。どちらも右側の水面は、初めの水面と管の縁の中間まで届く？", settings:[300,600],
    to:"surface-tension", bridge:"外から圧力をかけず、水にぬれやすいガラス管を使う。半径 0.3 mm と 0.9 mm の管では、水がより高く上がるのはどちら？", compare:[0.3,0.9]
  }],
  ["metal-specific-heat",{
    predict:"水の質量を 50 g から 2 倍、さらに 2 倍にする。水の温度上昇はそのたびに半分になるだろうか？", settings:[50,100,200],
    to:"phase-change", bridge:"200 W のヒーターで氷をとかす。加熱時間を 120 秒から 180 秒に延ばすと、とける氷の量は 50% 増える？", compare:[[200,120],[200,180]]
  }],
  ["heat-conduction",{
    predict:"熱を通しにくい棒は 10 cm のままにする。もう一方を 10 cm から 40 cm に延ばすと熱流率は半分になる？", settings:[[10,10],[40,10]],
    to:"wire-resistivity", bridge:"棒をつないだように銅線もつなぐ。1 m と 8 m の銅線を直列につないだ合成抵抗は、2 m の銅線 1 本より大きい？", compare:[3,4,1]
  }],
  ["newton-cooling",{
    predict:"お茶の温度が大きく下がるのは、初めの 5 分間と 15 分後から 20 分後までのどちら？", settings:[0,5,15,20],
    to:"damped-oscillation", bridge:"揺れが収まっていく照明を見よう。2 秒ごとに振幅が減るとき、ほぼ一定なのは減った長さ、それとも減った割合？", compare:[0,2,4]
  }],
  ["four-stroke-engine",{
    predict:"1200 rpm で 1 サイクルに 180 J の仕事をすると、2400 rpm で 90 J の場合と同じ出力になる？", settings:[[1200,180],[2400,90]],
    to:"ac-generator", bridge:"発電機を 240 rpm で回す。コイルの巻き数を 2 倍にすると、上がるのは電圧の最大値、周波数、それとも両方？", compare:[[30,240],[60,240]]
  }],
  ["brownian-diffusion",{
    predict:"映像 D は A の 2 倍の時間をかけて、より大きい粒子を撮影した。変位分布の幅も 2 倍になる？", settings:[0,3],
    to:"ticker-tape", bridge:"加速度 3 m/s² で打点周期を 20 から 30 ms、または 40 から 50 ms にすると、4 番と 5 番の間隔はどちらでより広がる？", compare:[[3,20],[3,30],[3,40],[3,50]]
  }],
  ["wave-types",{
    predict:"この瞬間、0.5 m と 2.5 m の位置にある結び目の鉛直変位は同じ値、それとも逆の符号？", settings:[0.5,2.5],
    to:"string-harmonic-spectrum", bridge:"弦の左端から全長の 3 分の 1 の位置に点センサーを置く。モードを切り替えると、基本振動から 4 倍振動まですべて検出できる？", compare:[100,200,300,400]
  }],
  ["superposition",{
    predict:"位相が半周期ずれた 2 つの振動を重ねる。2 つ目の振幅を大きくすれば、合成振幅も必ず大きくなる？", settings:[[2,180],[5,180],[7,180]],
    to:"sound-interference", bridge:"片方の音をさらに 15 cm 遠回りさせる。元の経路差が 0 cm と 25 cm のとき、強度の表示は同じポイント数だけ下がる？", compare:[0,15,25,40]
  }],
  ["standing-wave",{
    predict:"弦が最も短い写真 B と、両端を除いた節の数が最も多い写真 C。振動数が高いのはどちら？", settings:[1,2],
    to:"string-wave-speed", bridge:"弦の張り替えに合わせて張力も変える。線密度 1 g/m、張力 10 N から 5 g/m、50 N にすると、波が同じ距離を進む時間は短くなる？", compare:[[1,10],[5,50]]
  }],
  ["doppler",{
    predict:"移動するスピーカーで 200 Hz と 800 Hz の音を出す。発信と受信の周波数の差はどちらも同じになる？", settings:[200,800],
    to:"em-spectrum", bridge:"音波の次は電波を比べよう。周波数を 100 MHz から 1.5 GHz に変えると、波長は長くなるか短くなるか、元の何倍になるだろう？", compare:[1,5]
  }],
  ["beats",{
    predict:"可変音叉の振動数を 432 Hz から 444 Hz まで上げると、1 秒間のうなりの回数は増え続ける？", settings:[432,436,440,444],
    to:"resonance", bridge:"楽器の胴の響きを比べる。100 Hz の振幅倍率は、それより 12 Hz 低いときや 8 Hz 高いときより大きい？", compare:[88,100,108]
  }],
  ["resonance-tube",{
    predict:"長さ 40 cm の管が 2 本ある。一方だけ片端を閉じると、基本音の振動数はどう変わる？", settings:[0,4],
    to:"air-column-resonance", bridge:"水で管の片端を閉じる。340 Hz の音叉で気柱を 15 cm から 30 cm まで長くすると、管口での腹との一致度は上がり続ける？", compare:[15,25,30]
  }],
  ["reflection-boundary",{
    predict:"経路 F F と O F で、戻ってきた波の変位の符号は同じになる？", settings:[0,1],
    to:"lenz", bridge:"磁石とコイルに替えよう。N 極を近づけたときと S 極を遠ざけたとき、針は同じ向きに振れる？", compare:[1,6]
  }],
  ["sound-intensity",{
    predict:"10 m 先のスピーカー4台と 5 m 先の1台。音のレベルを dB で比べると、どちらが高いか、それとも同じか？", settings:[[4,10],[1,5]],
    to:"photometry-inverse-square", bridge:"正面 2 m の 800 cd の照明を 1.5 m 上げると距離は 2.5 m になる。逆二乗則だけで考えると照度を高く見積もる？", compare:[[0,800],[1.5,800]]
  }],
  ["air-column-resonance",{
    predict:"340 Hz の音叉を使うと、気柱長が 25 cm と 50 cm で管口と腹の一致度は同じになる？", settings:[25,50],
    to:"antenna-resonance", bridge:"アンテナにも共振がある。20 cm の基部をさらに 20 cm 延長すると、共振周波数はどう変わる？", compare:[[20,0],[20,20]]
  }],
  ["string-wave-speed",{
    predict:"張力を 40 N に保ち、弦の線密度を 1 g/m から 4 g/m に替えると、波の速さは元の何倍になる？", settings:[[1,40],[4,40]],
    to:"centripetal", bridge:"ゴム栓を半径 0.4 m の円に沿って回す。角速度を 3 から 6 rad/s に上げると、つり合うおもりの質量はどう変わる？", compare:[[0.4,3],[0.4,6]]
  }],
  ["sound-properties",{
    predict:"この音には第2高調波と第5高調波の両方が現れるか、片方だけか、それともどちらも現れないか？", settings:[2,5],
    to:"string-harmonic-spectrum", bridge:"弦の長さの 3 分の 1 の位置で振幅を測る。500 Hz と 700 Hz での振幅比を平均すると 600 Hz の読みを予測できる？", compare:[500,700,600]
  }],
  ["echo-ultrasound",{
    predict:"送信から 2 ms 後に受信が始まる。反射板が 30 cm と 40 cm のとき、受信開始後に戻るのはどの反射波？", settings:[30,40],
    to:"fizeau-light-speed", bridge:"光の往復時間を歯車で測る。10 と 13 rev/s では、戻ってきた光に歯の中央がより近づくのはどちら？", compare:[10,13]
  }],
  ["seismic-waves",{
    predict:"振動台を 1.95、2、2.1 Hz で揺らすとき、台に対する屋根の変位振幅比が最大になるのはどれ？", settings:[1.95,2,2.1],
    to:"rlc-resonance", bridge:"同調回路で 1500、1590、1700 Hz を順に試そう。電流にも屋根の振幅のようなピークが現れる？", compare:[1500,1590,1700]
  }],
  ["seismic-triangulation",{
    predict:"y を 3 km に固定し、x を 2 km から 4 km に変える。二つの時間の読みのうち、符号が変わるものはある？", settings:[[2,3],[4,3]],
    to:"echo-ultrasound", bridge:"同じ場所で送信と受信を行う。反射板を 15 cm と 30 cm の位置からそれぞれ 15 cm 遠ざけると、往復時間は同じだけ増える？", compare:[15,30,45]
  }],
  ["string-harmonic-spectrum",{
    predict:"点センサーの位置を固定すると、100 Hz と 500 Hz のモードで測った振幅に違いは出る？", settings:[100,500],
    to:"em-spectrum", bridge:"1.5 GHz と 21 cm の両チャンネルを測ってから、導波管内でプローブを動かそう。中央が電場の節になるのはどちら？", compare:[1,2]
  }],
  ["noise-barrier",{
    predict:"同じ費用なら、距離 30 m で遮音量 8 dB の壁と、距離 10 m で 18 dB の壁ではどちらが静か？", settings:[[30,8],[10,18]],
    to:"bode-low-pass", bridge:"2 段のフィルターで遮断周波数を 400 Hz から 1500 Hz に上げる。200 Hz と 4 kHz で利得の変化が大きいのはどちら？", compare:[[400,2],[1500,2]]
  }],
  ["resonance-tube-sound-speed",{
    predict:"音叉を 250 Hz から 500 Hz に替えると、目盛りの読みはちょうど半分になる？", settings:[250,500],
    to:"iv-measurement", bridge:"電流計もゼロ点がずれることがある。1 V から 3 V、3 V から 5 V で電流の変化量は同じ？", compare:[1,3,5]
  }],
  ["ripple-tank",{
    predict:"入射角が 34° と 40° のとき、必要な sin θ₂ が許される範囲に収まるのは両方か、片方だけか、それともどちらでもないか？", settings:[34,40],
    to:"critical-angle", bridge:"外側の液体の屈折率を 1.24 から 1.27、または 1.33 から 1.36 にする。臨界角はどちらも同じ角度だけ大きくなる？", compare:[1.24,1.27,1.33,1.36]
  }],
  ["sound-interference",{
    predict:"経路差が 25、50、75 cm のとき、音の強さにどんな違いがある？", settings:[25,50,75],
    to:"thin-film", bridge:"光も二つの経路を通す。厚さ 20 nm と 120 nm の薄膜で反射光の強さを測ると、二つの読みを足してピークの 100% に近くなる？", compare:[20,120]
  }],
  ["sound-vacuum",{
    predict:"気圧が 0 kPa の記録 C は、合計の目盛りが A、B のどちらよりも小さくなる？", settings:[2,0,1],
    to:"halflife", bridge:"検出器には背景も入る。背景を含めた場合と差し引いた場合で、6 s 後の計数率はそれぞれ 3 s 後の何倍？", compare:[3,6]
  }],
  ["snell",{
    predict:"空気からガラスへ 30° で光を入れる。ガラス側から 19.47° で入れると、元の光路をどれだけ正確に逆にたどれる？", settings:[0,4],
    to:"refraction-slab", bridge:"レーザー光を平行板で横に 3 mm 以上ずらしたい。同じ材質で厚さ 8 mm と 15 mm の板なら、どちらで可能か、それとも両方か？", compare:[8,15]
  }],
  ["mirror",{
    predict:"凹面鏡からの距離を 3 から 5 cm、12 から 14 cm に変えるとき、正立倍率が大きく変わるのはどちら？", settings:[3,5,12,14],
    to:"lens", bridge:"焦点距離 20 cm のレンズに替えよう。物体距離を 21 から 23 cm、26 から 28 cm に変えると、倍率の変化が大きいのはどちら？", compare:[[20,21],[20,23],[20,26],[20,28]]
  }],
  ["lens",{
    predict:"焦点距離 10 cm のレンズで、文字板までの距離を 21 cm から 27 cm に延ばす。倍率の絶対値と全長はそれぞれどう変わる？", settings:[[10,21],[10,27]],
    to:"lens-displacement", bridge:"文字板とスクリーンを 64 cm 離して固定する。文字板からレンズまでを 32 cm から 36 cm にすると、像面はスクリーンに近づく？", compare:[32,36]
  }],
  ["lens-displacement",{
    predict:"中央から左右にそれぞれ 8 cm ずつレンズを動かすと、像面のずれは同じになる？", settings:[24,40],
    to:"lens-focal-measurement", bridge:"記録 C と D はどちらも物体距離と像距離の和が 72 cm だ。物体からスクリーンまでの距離だけで焦点距離は決まる？", compare:[2,3]
  }],
  ["double-slit",{
    predict:"スクリーンを 2 m 先に固定し、スリット間隔を 0.2 mm から 0.4 mm に広げると、明線間隔はどう変わる？", settings:[[0.2,2],[0.4,2]],
    to:"matter-wave", bridge:"電子を 100 V で加速する。スクリーンまでの距離を 0.5 m から 1 m にすると、縞間隔と電子の波長は同じ割合で変わる？", compare:[[100,0.5],[100,1]]
  }],
  ["diffraction",{
    predict:"スクリーンまで 2 m。スリット幅を 80 μm から 160 μm に広げると、中央の明るい部分の全幅も全透過量も増える？", settings:[[80,2],[160,2]],
    to:"camera-exposure", bridge:"絞りを開く代わりに露光時間を短くする。f/2 で 2 ms と f/8 で 16 ms では、どちらが多くの光を取り込める？", compare:[0,2]
  }],
  ["polarization",{
    predict:"直交する2枚の偏光板の間にもう1枚入れる。最初の板との角度が 15°、45°、75° のうち、最も明るくなるのはどれ？", settings:[15,45,75],
    to:"em-polarization", bridge:"検光子をアンテナに替える。電場となす角が 30° と 60° のときに測った受信電力を足すと最大電力になる？", compare:[30,60]
  }],
  ["dispersion",{
    predict:"光線 A と D を同じ種類のガラスに入れる。ガラスの中で法線に近いのはどちら？", settings:[0,3],
    to:"prism-spectrometer", bridge:"光の色とガラスの種類は同じ。頂角 60° のプリズムの最小偏角は、頂角 30° のときの2倍になる？", compare:[30,60]
  }],
  ["grating",{
    predict:"675 nm のスペクトル線では、2次の明線の角度は1次の2倍になる？", settings:[4,5],
    to:"spectroscopy", bridge:"原子が −1 eV から −3 eV を経て −6.1 eV に落ちる。各波長の nm 値で 1240 を割り、二つのエネルギーを足すと全落差に近い？", compare:[1,2]
  }],
  ["critical-angle",{
    predict:"入射角は 60°。屈折率 1.27 と 1.36 の液体で、光がガラスから液体へ抜けるのは両方か、片方だけか、それともどちらでもないか？", settings:[1.27,1.36],
    to:"fiber-optics", bridge:"光ファイバーでも光は弱くなる。直線長を 5、10、15 km と延ばすと、毎回同じ量だけ減る、それとも同じ割合で減る？", compare:[5,10,15]
  }],
  ["refraction-slab",{
    predict:"板厚を 5 mm から 10 mm にすると、出射光の横ずれは元の約2倍になる？", settings:[5,10],
    to:"shadow-pinhole", bridge:"ピンホールを通る光を追おう。物体距離を 36 cm に保ち、穴からカードまでを 9 cm から 18 cm にすると像の高さはどう変わる？", compare:[[36,9],[36,18]]
  }],
  ["optical-instruments",{
    predict:"対物と接眼の焦点距離が 200/20 mm と 400/40 mm の望遠鏡。角倍率とレンズ間隔のうち、同じになるのはどれ？", settings:[[200,20],[400,40]],
    to:"lens-combination", bridge:"2枚のレンズを密着させる。+20 cm のレンズはそのままで、もう1枚を −10 cm から −50 cm に替えると、全体の屈折力はどう変わる？", compare:[[20,-10],[20,-50]]
  }],
  ["malus-law",{
    predict:"検光子を 30° から 120° に回す。二つの透過率を足すと約 100% になる？", settings:[30,120],
    to:"polarization", bridge:"直交する偏光板の間にもう 1 枚入れる。透過光の強さだけで、中央と最初の偏光板の透過軸がなす角が 30° か 60° かを区別できる？", compare:[30,60]
  }],
  ["thin-film",{
    predict:"膜厚が 20 nm と 180 nm のとき、反射光の強度が最大値に占める割合は同じになり得る？", settings:[20,180],
    to:"reflection-boundary", bridge:"F O O と F O F はどちらも3回反射する。最後の変位が正になるのはどちらのパルス？", compare:[2,4]
  }],
  ["fizeau-light-speed",{
    predict:"回転数を 4 から 12 rev/s まで 4 rev/s ずつ上げる。光が往復する間の移動ピッチ数は毎回ほぼ同じだけ増える？", settings:[4,8,12],
    to:"motion-sensor", bridge:"今度は反射板が 4 s 後に引き返す。1～3 s と 5～7 s で、音波の往復時間の変化を比べるとどうなる？", compare:[1,3,5,7]
  }],
  ["shadow-pinhole",{
    predict:"物体距離 24 cm、穴からカードまで 6 cm を、それぞれ 48 cm、12 cm にすると像は大きくなる？", settings:[[24,6],[48,12]],
    to:"plane-mirror", bridge:"平面鏡で視線を追う。下端の高さを 82 cm に保ち、鏡の長さを 85 cm から 95 cm にすると、足先と頭頂の余裕は両方とも変わる？", compare:[[82,85],[82,95]]
  }],
  ["rgb-color-mixing",{
    predict:"グレースケールにすると、緑 40% の色見本は赤を最大にしたものより明るくなる、暗くなる、それとも同じ？", settings:[1,0],
    to:"semiconductor-led", bridge:"赤の LED に 2 mA、青に 4 mA を流す。合計電流は緑 1 個に 6 mA 流すときと同じだが、光出力の合計も同じ？", compare:[[2,2],[2.8,4],[2.4,6]]
  }],
  ["fiber-optics",{
    predict:"光ファイバーの直線長を 1 km から 10 km に延ばすと、受信する光のパワーは元の半分を上回るか、下回るか？", settings:[1,10],
    to:"radiation-shielding", bridge:"遮蔽板を 2 cm ずつ厚くする。厚さ 0、2、4 cm で背景を引いた計数率は、同じ量ずつ減るか、同じ割合で減るか？", compare:[0,2,4]
  }],
  ["human-eye",{
    predict:"焦点距離を 19.1 mm と 19.3 mm にしたとき、ピントのずれの表示は同じになる？", settings:[19.1,19.3],
    to:"mirror", bridge:"焦点距離 15 cm の凹面鏡で物体距離を 5 cm から 10 cm にする。物体と焦点の間隔が半分になると、正立像の倍率は 2 倍になる？", compare:[5,10]
  }],
  ["camera-exposure",{
    predict:"露光時間を 4 ms にそろえると、f/2 と f/4 の露光量の比はどれくらい？", settings:[3,4],
    to:"solar-cell", bridge:"屋根のパネルは 3 枚、日照は 1 日 4 時間。1 枚増設するのと日照があと 1 時間長い場所に移すのでは、発電量はどちらが多くなる？", compare:[[3,4],[4,4],[3,5]]
  }],
  ["lens-combination",{
    predict:"+25 cm のレンズに −20 cm と −50 cm のどちらを重ねると、全体の屈折力の絶対値が小さくなる？", settings:[[25,-20],[25,-50]],
    to:"spring-series-parallel", bridge:"60 N/m のばね2本に 6 N のおもりをつるす。直列と並列での全体の伸びは、ばね1本のときの何倍ずつになる？", compare:[[0,60],[1,60],[2,60]]
  }],
  ["photometry-inverse-square",{
    predict:"800 cd のランプを 2 m 上げると、パネル中央は正面から 400 cd で照らしたときと同じ明るさになる？", settings:[[2,800],[0,400]],
    to:"coulomb", bridge:"探針を 2 cm から 4 cm、さらに 6 cm まで遠ざける。同じ 2 cm ずつでも、電気力の大きさは同じだけ減る？", compare:[2,4,6]
  }],
  ["prism-spectrometer",{
    predict:"プリズムの頂角を 30°、40°、50° と大きくすると、最小偏角はどう変わる？", settings:[30,40,50],
    to:"snell", bridge:"境界面を一つにしよう。空気からガラスに入る光の入射角を 30° から 60° にすると、屈折角も2倍になる？", compare:[0,2]
  }],
  ["fresnel-diffraction",{
    predict:"スクリーンまでの距離を 1 m から 4 m にすると、フレネル数は元の何倍になる？", settings:[1,4],
    to:"diffraction", bridge:"円孔を幅 100 μm のスリットに替える。スクリーンを 1 m から 2 m に遠ざけると、中央の明るい部分の全幅と全透過量は両方とも変わる？", compare:[[100,1],[100,2]]
  }],
  ["lens-focal-measurement",{
    predict:"物体距離と像距離が 24/40 cm の A と 30/20 cm の B では、焦点距離が長いのはどちらのレンズ？", settings:[0,1],
    to:"optical-instruments", bridge:"対物レンズの焦点距離は 300 mm。接眼レンズの焦点距離を 20 mm から 30 mm に替えると、角倍率とレンズ間隔はどう変わる？", compare:[[300,20],[300,30]]
  }],
  ["apparent-depth",{
    predict:"実際の深さを 3、9、15 cm と変えると、見かけの深さもほぼ同じ幅ずつ変わる？", settings:[3,9,15],
    to:"resonance-tube-sound-speed", bridge:"音叉を 250 から 300 Hz、または 500 から 600 Hz に替える。どちらも周波数が 20% 上がるが、共鳴長が縮む量も同じ？", compare:[250,300,500,600]
  }],
  ["plane-mirror",{
    predict:"長さ 90 cm の鏡の下端を 80 cm から 84 cm に上げる。足先と頭頂の余裕を同時に増やせる？", settings:[[80,90],[84,90]],
    to:"human-eye", bridge:"480 mm 先の本を網膜に映す。焦点距離が 19 mm と 20 mm のレンズでは、ピントのずれが小さいのはどちら？", compare:[19,20]
  }],
  ["brewster-angle",{
    predict:"水面での p 偏光の反射率は、入射角 52° のとき、45° と 60° のどちらよりも小さくなる？", settings:[45,52,60],
    to:"malus-law", bridge:"検光子を 0°、45°、90° に回す。この光の透過率が最も低くなる角度をすべて選ぶとしたら、どれを選ぶ？", compare:[0,45,90]
  }],
  ["coulomb",{
    predict:"探針を 4 cm から 8 cm に遠ざけると、斥力や引力の大きさは元の何分の一になる？", settings:[4,8],
    to:"cavendish-balance", bridge:"ねじり天秤で 10 kg、0.2 m と 60 kg、0.5 m を試す。質量あたりのねじれ角に距離と距離の 2 乗のどちらをかけるとほぼ一定になる？", compare:[0,4]
  }],
  ["ohms",{
    predict:"同じ電池に 3 Ω と 12 Ω の負荷をつなぎ替える。消費電力はどちらが大きいか、あるいは同じか？", settings:[3,12],
    to:"dc-motor", bridge:"モーターの負荷トルクを 0.05 と 0.25 N·m にする。軸出力だけで区別できるか、出力をトルクで割って角速度を比べる必要がある？", compare:[0.05,0.25]
  }],
  ["iv-measurement",{
    predict:"電圧を 3 V から 6 V に上げると、電流計の読みもちょうど2倍になる？", settings:[3,6],
    to:"hall-effect", bridge:"ホール素子の電圧計にはオフセットがある。磁場が +0.5 T と −0.5 T のときの電圧の平均は、磁場がゼロのときの読みと同じ？", compare:[-0.5,0.5,0]
  }],
  ["closed-circuit-emf",{
    predict:"電流を 0 から 0.4 A、さらに 0.4 から 0.8 A に増やす。端子電圧の下がり方を比べるとどうなる？", settings:[0,0.4,0.8],
    to:"ohms", bridge:"次の電池の内部抵抗は 6 Ω。負荷抵抗を 2、6、18 Ω と大きくすると、負荷の消費電力は増え続ける？", compare:[2,6,18]
  }],
  ["resistors",{
    predict:"抵抗を2個並列につなぎ、残りの1個を直列に入れる。3 Ω と 12 Ω のどちらを直列にすると合成抵抗が大きくなる？", settings:[1,4],
    to:"heat-transfer", bridge:"熱は壁板と断熱層を順に通る。二つの熱抵抗を 0.5 と 2 から 1.5 と 1 に変えると、放熱率は変わる？", compare:[[0.5,2],[1.5,1]]
  }],
  ["capacitor",{
    predict:"充電中の 0～0.5 s と 0.5～1 s では、コンデンサーに蓄えられるエネルギーの増加量が大きいのはどちら？", settings:[0,0.5,1],
    to:"rl-transient", bridge:"コイルは磁場にエネルギーを蓄える。スイッチを入れた瞬間、60 ms 後、250 ms 後のうち、エネルギーの増加率が最大なのはいつ？", compare:[0,60,250]
  }],
  ["wheatstone",{
    predict:"ブリッジの左上に 3 Ω、右上に 12 Ω を入れる。この二つを入れ替えると電圧計の読みはどう変わる？", settings:[[3,12],[12,3]],
    to:"equipotential-mapping", bridge:"導電紙の A 点から B 点または C 点を通って F 点まで探針を動かす。二つの区間の電位変化を符号付きで足すと、経路によって違いは出る？", compare:[1,2,3,6]
  }],
  ["e-deflection",{
    predict:"極板間の電圧は 60 V。電子の入射速度を 4 × 10⁷ m/s の2倍にすると、通過時間と出口でのずれはどう変わる？", settings:[[4,60],[8,60]],
    to:"ticker-tape", bridge:"静止した台車を 2 m/s² で加速する。打点周期を 20 ms から 40 ms にすると、第4点から第5点までの間隔はどう変わる？", compare:[[2,20],[2,40]]
  }],
  ["circuit-sandbox",{
    predict:"直列抵抗を 3 Ω にしたままランプをもう1灯並列に加える。全電流も各ランプの電圧も上がる？", settings:[[1,3],[3,3]],
    to:"household-circuit", bridge:"2系統で電源を共有する。200 W の保温器を B に残し、300 W の看板を A から B に移すと、電流の和は変わる？", compare:[[300,-200],[-300,-200]]
  }],
  ["kirchhoff",{
    predict:"R₂ を 6 Ω、12 Ω、24 Ω と替えると、電源から流れる電流は毎回同じ量だけ変わる？", settings:[6,12,24],
    to:"resistors", bridge:"分岐点を移そう。電圧が同じとき、3 + (6 ∥ 12) と (3 + 6) ∥ 12 では合成抵抗が小さいのはどちら？", compare:[1,2]
  }],
  ["meter-loading",{
    predict:"内部抵抗が 10 kΩ の電圧計を 20 kΩ のものに替えると、誤差の百分率はちょうど半分になる？", settings:[10,20],
    to:"voltage-divider", bridge:"センサーも分圧回路の負荷になる。入力を 6 V から 12 V にすると、入力に対する出力の割合は変わる？", compare:[6,12]
  }],
  ["electrostatic-shield",{
    predict:"球殻の中心から 1、6、10 cm のうち、電場が最も強いのはどこ？", settings:[1,6,10],
    to:"solenoid-field", bridge:"空芯コイルの軸に沿って −10、0、+10 cm で磁場を測る。中央の読みはほかの二つの値の間に入る？", compare:[-10,0,10]
  }],
  ["rl-transient",{
    predict:"スイッチを入れて 20 ms 後と 150 ms 後では、磁気エネルギーがより速く増えるのはどちら？", settings:[20,150],
    to:"shm-energy", bridge:"ばねにもエネルギーを蓄えられる。振幅を 4 cm と 8 cm にし、どちらも中心から 2 cm で撮ると、運動エネルギーは何倍になる？", compare:[[4,50],[8,25]]
  }],
  ["diode-rectifier",{
    predict:"ピークを 5 V に保ち、コンデンサーを 100 μF から 400 μF に替える。リップルと谷の電圧はどう変わる？", settings:[[5,100],[5,400]],
    to:"rc-timer", bridge:"コンデンサーだけで回路を動かすには 4.5 V 以上必要だ。9 V から放電を始めて 1 秒後と 1.5 秒後、回路はまだ動く？", compare:[1,1.5]
  }],
  ["semiconductor-led",{
    predict:"赤の LED に 6 mA、緑の LED に 5 mA を流す。光出力はどちらが大きいか、それとも同じか？", settings:[[2,6],[2.4,5]],
    to:"photoelectric", bridge:"光電管に 7 × 10¹⁴ と 10 × 10¹⁴ Hz の光を当てる。逆電圧 0.50 V を考えると、二つの信号から仕事関数をどこまで絞れる？", compare:[7,10]
  }],
  ["oscilloscope",{
    predict:"縦軸は 1 V/div。横軸を 0.5、0.8、1 ms/div のどれにすると、画面の幅にちょうど2周期が収まる？", settings:[[0.5,1],[0.8,1],[1,1]],
    to:"beats", bridge:"音の強弱が繰り返す回数を数えよう。可変音叉を 436 Hz と 444 Hz にしたとき、1秒間のうなりの回数は同じ？", compare:[436,444]
  }],
  ["electrostatic-induction",{
    predict:"6 μC の棒を 18 cm まで近づけると、3 μC の棒を 3 cm まで近づけたときより検電器の箔は大きく開く？", settings:[2,1],
    to:"triboelectric", bridge:"摩擦で定規を帯電させる。20回こすった後のもう1回で移る電荷量は、新しい定規を最初にこすったときと同じ？", compare:[20,0]
  }],
  ["electric-heating",{
    predict:"通電時間が同じなら、8 V のパルスで発生する熱量は 4 V のときの何倍になる？", settings:[4,8],
    to:"phase-change", bridge:"180 W と 200 W のヒーターで氷をそれぞれ 210 秒間加熱する。エネルギー計を隠しても、氷の残り方だけで入力が多い方を見分けられる？", compare:[[180,210],[200,210]]
  }],
  ["household-circuit",{
    predict:"400 W の看板は A につなぐ。2系統のうち大きい方の電流を抑えるには、500 W の保温器をどちらにつなぐ？", settings:[[400,500],[400,-500]],
    to:"kirchhoff", bridge:"枝が 3 本あり、1 本は箱の中にある。R₂ を 4、8、48 Ω にして、全電流から 2 本目の枝の電流を引くと、残りは変わる？", compare:[4,8,48]
  }],
  ["rlc-resonance",{
    predict:"1500 Hz と 1700 Hz の信号を入れると、回路を流れる電流が大きいのはどちら？", settings:[1500,1700],
    to:"resonance", bridge:"回路の選局を楽器の共鳴に置き換える。70、88、108、120 Hz で振動させたとき、振幅倍率が 2 以上になる周波数はどれ？", compare:[70,88,108,120]
  }],
  ["voltage-divider",{
    predict:"入力が 6 V と 9 V のとき、出力電圧はそれぞれ入力の 1/3 を下回る、等しくなる、それとも上回る？", settings:[6,9],
    to:"wheatstone", bridge:"分圧回路を二つ使ってブリッジを組む。右上は 6 Ω のまま、左上を 3 Ω と 12 Ω にすると電位差の符号はそれぞれどうなる？", compare:[[3,6],[12,6]]
  }],
  ["rc-timer",{
    predict:"0～1 s と 1～2 s で、電圧は同じ量だけ下がる、同じ割合で下がる、それともどちらでもない？", settings:[0,1,2],
    to:"newton-cooling", bridge:"室温は 22°C。0、5、10 min の値を比べると、お茶の温度を °C で表した値と室温との差のうち、前後の比が一定に近いのはどちら？", compare:[0,5,10]
  }],
  ["electrolysis",{
    predict:"3 A で 300 s、1.5 A で 600 s 通電する。析出する銅の質量を比べるとどうなる？", settings:[3,6],
    to:"electric-heating", bridge:"同じ発熱線に 2 秒ずつ電圧をかける。5 V の次に 11 V、または 8 V を 2 回。通過する電気量が同じなら総発熱量も同じ？", compare:[5,11,8]
  }],
  ["bode-low-pass",{
    predict:"遮断周波数は 600 Hz。フィルターを1段加えるごとに、4 kHz の信号は約何 dB 下がる？", settings:[[600,1],[600,2],[600,3]],
    to:"sound-intensity", bridge:"音のレベルも dB で表せる。10 m 先のスピーカーを1台から2台、2台から4台に増やすと、どちらも同じ dB 数だけ上がる？", compare:[[1,10],[2,10],[4,10]]
  }],
  ["wire-resistivity",{
    predict:"長さ 8 m、直径 0.8 mm の銅線は、長さ 2 m、直径 0.2 mm の銅線より抵抗が大きい？", settings:[4,1],
    to:"heat-conduction", bridge:"k = 400 の棒を 40 cm から 20 cm に縮め、k = 100 の棒を 5 cm から 10 cm に延ばすと、熱流率は変わる？", compare:[[40,5],[20,10]]
  }],
  ["resistance-vs-temperature",{
    predict:"センサーを 20、25、30°C と温めると、抵抗の変化量は2回とも同じになる？", settings:[20,25,30],
    to:"thermal-expansion", bridge:"鋼桁も温度で変わる。40 K と 50 K の温度上昇に備えるなら、桁が押し合わないようにすき間をあと何 mm ずつ広げておく？", compare:[40,50]
  }],
  ["equipotential-mapping",{
    predict:"A から右へ 2 cm 進んで B に移るときと、A から上へ 1 cm 進んで E に移るとき、電位の変化量は同じ？", settings:[1,2,5],
    to:"electric-potential", bridge:"導電紙を二つの点電荷に替える。x = 2、4、6 cm と等間隔に測ると、電位の変化量も同じになる？", compare:[2,4,6]
  }],
  ["electric-potential",{
    predict:"二つの電荷の中点と、電荷量の小さい方から 3 cm の地点では、電位が低いのはどちら？", settings:[6,3],
    to:"energy-track", bridge:"車がブレーキを通過して丘を上る。高さ 3.25 m と 3.75 m から出発すると、頂上での余裕エネルギーの符号は同じになる？", compare:[3.25,3.75]
  }],
  ["parallel-plate-capacitor",{
    predict:"極板の間隔を 2 mm から 4 mm に広げ、同時に εᵣ を 1 から 2 に変える。電気容量と電圧はどうなる？", settings:[[2,1],[4,2]],
    to:"millikan", bridge:"極板間の電圧を 200 V に保つ。間隔が 1 mm と 2 mm のとき、油滴に同じ数の余分な電子があれば両方でつり合う？", compare:[[1,200],[2,200]]
  }],
  ["triboelectric",{
    predict:"30回と10回こすった定規をもう1回ずつこする。前者の電荷の増加量は、後者の半分を上回るか、下回るか？", settings:[30,10],
    to:"atom-structure", bridge:"イオンの電子を数えよう。O と Mg がそれぞれ電子を10個もつとき、電荷の符号と大きさを比べるとどうなる？", compare:[[8,10],[12,10]]
  }],
  ["current-field",{
    predict:"導線からの距離を 1、2、4 cm と変えると、磁場の読みは毎回半分になる？", settings:[1,2,4],
    to:"compass-field", bridge:"磁場のカードを (15, 0) から (20, 30) μT に替える。東向きの成分が増えれば、針が真北からずれる角度も大きくなる？", compare:[1,3]
  }],
  ["lorentz",{
    predict:"4 u、2e、80 km/s のイオンと 2 u、e、120 km/s のイオンでは、飛跡の半径が小さいのはどちら？", settings:[1,3],
    to:"cyclotron-frequency", bridge:"受信機で毎秒の周回数を数える。同じイオンで磁場を 0.2 T から 0.4 T に強めると、旋回の周波数はどう変わる？", compare:[0.2,0.4]
  }],
  ["induction",{
    predict:"磁束の変化が 10 ms で +2 mWb の場合と、20 ms で −4 mWb の場合で、誘導電圧はどう違う？", settings:[[2,10],[-4,20]],
    to:"mutual-induction", bridge:"隣のコイルにパルスを誘導する。電流の変化が 10 ms で +1 A と 60 ms で +3 A では、誘導電圧の絶対値が大きいのはどちら？", compare:[2,5]
  }],
  ["lenz",{
    predict:"N 極をコイルに近づけ、止めてから遠ざける。針の振れの符号はどの順に変わる？", settings:[1,2,3],
    to:"motional-emf", bridge:"滑る導体棒で +2 m/s、+0.5 T から始める。まず運動だけを逆にし、次に磁場も反転すると、電圧はどう変わる？", compare:[[2,0.5],[-2,0.5],[-2,-0.5]]
  }],
  ["ac-generator",{
    predict:"40巻きで 480 rpm と、80巻きで 240 rpm を比べる。電圧のピークと周波数のうち、何が同じになる？", settings:[[40,480],[80,240]],
    to:"four-stroke-engine", bridge:"エンジンが1サイクル 120 J の仕事で発電機を回す。1200 から 2400 rpm に上げると、毎秒の仕事行程の回数と出力はどう変わる？", compare:[[1200,120],[2400,120]]
  }],
  ["transformer",{
    predict:"一次側を100巻きに固定し、二次側を50巻きから100巻きにすると、一次電流は2倍になる？", settings:[[100,50],[100,100]],
    to:"circuit-sandbox", bridge:"ランプの回路に 6 Ω の直列抵抗を入れる。ランプ2灯の直列と並列では、電池から流れる電流が大きいのはどちら？", compare:[[2,6],[3,6]]
  }],
  ["mass-spec",{
    predict:"同じ同位体で、選速部の電場が 30 kV/m のとき、入口から着地点までの距離は 15 kV/m のときの約2倍になる？", settings:[15,30],
    to:"cathode-ray-em", bridge:"電子の加速電圧を 100 V から 250 V に上げ、同時に磁場を 1 mT から 3 mT に強める。電子の軌道半径は大きくなる？", compare:[2,5]
  }],
  ["ampere-force",{
    predict:"導線と磁場のなす角が 60° のときの磁力は、90° と 120° のどちらの値に近い？", settings:[60,90,120],
    to:"work-angle", bridge:"引く力と変位のなす角を 60° と 120° にする。力のする仕事の大きさと符号を比べると、何が同じで何が違う？", compare:[60,120]
  }],
  ["motional-emf",{
    predict:"棒の速度が +4 m/s で磁場が +0.5 T のときと、−2 m/s で −1 T のとき、同じ電圧が生じる？", settings:[[4,0.5],[-2,-1]],
    to:"rail-rods", bridge:"磁場の中で 2 本の棒を滑らせる。前の棒は 2 m/s のまま、後ろの棒を 1 m/s から前と同じ速さにすると、回路の電流はどう変わる？", compare:[[1,2],[2,2]]
  }],
  ["rail-rods",{
    predict:"後ろの棒は 1.5 m/s。前の棒を 1 m/s と 2 m/s で動かすと、棒の間隔と電流の大きさのうち、どれが同じになる？", settings:[[1.5,1],[1.5,2]],
    to:"conveyor-friction", bridge:"ベルトは 3 m/s で動く。箱の搬入速度が 2 m/s と 4 m/s のとき、摩擦熱はどちらが大きいか、それとも同じか？", compare:[2,4]
  }],
  ["coil-torque",{
    predict:"ばねの逆向きのトルクも含めると、コイルに働くトルクの和は 60° と 120° で同じになる？", settings:[60,120],
    to:"torque-equilibrium", bridge:"ばねの代わりに左端におもりをつるす。右の腕を 0.25 m から 1 m に伸ばすと、モーメントの和は元の 4 倍になる？", compare:[0.25,1]
  }],
  ["hall-effect",{
    predict:"磁場の向きを反転させず、0、0.5、1 T と強める。電圧計の読みは同じ幅ずつ変わる？", settings:[0,0.5,1],
    to:"measurement-error", bridge:"ものさしにもゼロ点のずれがあり得る。100 mm と 25 mm の読みの差と、75 mm を直接測った値は、どちらが正確か、それとも同じ？", compare:[25,100,75]
  }],
  ["current-balance",{
    predict:"電流を 0、2、4 A と増やす。磁石を載せたはかりの読みは毎回同じだけ下がる？", settings:[0,2,4],
    to:"spring-scale-buoyancy", bridge:"今度は浮力で支える。液体を 150 mL と 250 mL 押しのけたとき、浮力が重さの半分以上を支えるのはどちらか、それともどちらでもないか？", compare:[150,250]
  }],
  ["eddy-current",{
    predict:"制動開始から 0.25 s 後、b が 0.3、0.9、2.4 kg/s のうち、単位時間に発生する熱が最も多いのはどれ？", settings:[0.3,0.9,2.4],
    to:"ballistic-pendulum", bridge:"衝突でも力学的エネルギーは失われる。100 g と 400 g の粘土を使い、振り子が上がった高さだけで衝突後の力学的エネルギーを比べられる？", compare:[100,400]
  }],
  ["em-polarization",{
    predict:"アンテナを 0° から 45° に回すと、受信電力は元の何割になる？", settings:[0,45],
    to:"superposition", bridge:"位相差を 90° にして二つ目の振幅を 3 mm と 4 mm にする。どちらも合成振幅の 2 乗は各振幅の 2 乗の和に近い？", compare:[[3,90],[4,90]]
  }],
  ["antenna-resonance",{
    predict:"基部 20 cm に 15 cm を足したアンテナと、基部 30 cm に 5 cm を足したアンテナの共振周波数は同じ？", settings:[[20,15],[30,5]],
    to:"resonance-tube", bridge:"アンテナを空気柱に替える。25 cm の閉管は 40 cm の開管より短いが、基本音も必ず高くなる？", compare:[3,0]
  }],
  ["compass-field",{
    predict:"東向きの外部磁場を 15 μT から 30 μT に強めると、磁針の振れ角も2倍になる？", settings:[1,4],
    to:"tangent-galvanometer", bridge:"電流で磁針を振らせよう。50 から 100 mA と 100 から 200 mA では、角度の変化量は同じ？", compare:[50,100,200]
  }],
  ["electromagnet",{
    predict:"100巻きに 2 A、200巻きに 1 A を流す。起磁力と発熱に使われる電力を比べるとどうなる？", settings:[[100,2],[200,1]],
    to:"transformer", bridge:"変圧器の二次側は100巻きに固定する。一次側の巻き数 N₁ を100から200に増やすと、一次電流は元の何分の一になる？", compare:[[100,100],[200,100]]
  }],
  ["dc-motor",{
    predict:"モーターの負荷トルクを 0.1 から 0.2 N·m に増やすと、軸出力も2倍になる？", settings:[0.1,0.2],
    to:"lever-machine", bridge:"クレーンの代わりにてこで板を 12 cm 持ち上げる。腕の長さの比を 3 から 5 に変えると、手の力が小さい方が手のする仕事も少ない？", compare:[[3,12],[5,12]]
  }],
  ["tangent-galvanometer",{
    predict:"50 mA と 200 mA での磁針の振れ角を足すと、90° より小さくなるか、等しいか、それとも大きくなるか？", settings:[50,200],
    to:"force-table", bridge:"力のテーブルで 3 本目の糸を（−3、−4）の向きに引く。合力の大きさだけで、張力が 4 N か 6 N かを見分けられる？", compare:[[2,4],[2,6]]
  }],
  ["cyclotron-frequency",{
    predict:"磁場を 0.2、0.6、1 T と強めると、旋回の周波数の変化量は2回とも同じ？", settings:[0.2,0.6,1],
    to:"ac-generator", bridge:"発電機のコイルは 60 巻きのまま、120 rpm から 360 rpm に上げる。ピーク電圧を周波数で割った値はほぼ同じになる？", compare:[[60,120],[60,360]]
  }],
  ["mutual-induction",{
    predict:"電流の変化が 40 ms で −2 A と 60 ms で +3 A のとき、大きさが同じで符号が逆の電圧パルスが生じる？", settings:[1,5],
    to:"force-time-profile", bridge:"次は力のパルスを調べる。0.25 s の長方形と 0.8 s の台形では、最大の力に持続時間をかけた値が実際の力積に近いのはどちら？", compare:[4,2]
  }],
  ["biot-savart-axis",{
    predict:"コイルの半径を 4、8、16 cm と大きくすると、プローブで測る磁場は強くなり続ける？", settings:[4,8,16],
    to:"physical-pendulum", bridge:"今度は展示物を振り子にする。周期の読みだけで、支点が重心の上 0.2 m にあるのか 0.8 m にあるのか見分けられる？", compare:[0.2,0.8]
  }],
  ["solenoid-field",{
    predict:"目盛りの原点がずれている。−8 cm の磁場の読みは、0 cm と +8 cm のどちらの値に近い？", settings:[-8,0,8],
    to:"seismic-triangulation", bridge:"(1, 4) と (5, 4) km の対称な位置で地震を起こす。観測点 C での P 波と S 波の到着時刻差は同じになる？", compare:[[1,4],[5,4]]
  }],
  ["em-spectrum",{
    predict:"天文台の 30 GHz と 3 mm のチャンネルでは、波長が長いのはどちら？", settings:[3,4],
    to:"grating", bridge:"回折格子で光を波長ごとに分けよう。450 nm と 675 nm では、1次の明線の角度にどんな違いが出る？", compare:[0,4]
  }],
  ["photoelectric",{
    predict:"逆電圧は同じまま、8 × 10¹⁴ Hz と 11 × 10¹⁴ Hz の光を当てる。電子が網を通過したかを示す信号は変わる？", settings:[8,11],
    to:"incline-friction-coefficient", bridge:"斜面のセンサーも 0 と 1 しか示さない。2° と 40° の記録だけで、15° で物体が滑るかどうかを一通りに決められる？", compare:[2,40,15]
  }],
  ["halflife",{
    predict:"背景も含めて、0～3 s と 3～6 s を比べる。各区間の最初の計数率に対して、最後の計数率の割合が大きいのはどちら？", settings:[0,3,6],
    to:"geiger-statistics", bridge:"一定の信号を 10 秒と 40 秒数える。平均計数に相対標準偏差をかけて求めた計数の標準偏差も、相対標準偏差と同じように小さくなる？", compare:[10,40]
  }],
  ["millikan",{
    predict:"極板の間隔は 2 mm。100 V と 150 V で油滴を静止させるのに必要な電子の数は、計算上どちらも整数になる？", settings:[[2,100],[2,150]],
    to:"wall-friction", bridge:"摩擦でパネルを支えよう。同じパネルを壁に押し付ける力が 45 N と 55 N のとき、どちらでも滑らずに止まる？", compare:[45,55]
  }],
  ["rutherford",{
    predict:"入射直線と原子核の中心との距離が 12 fm と 40 fm のとき、どちらの粒子も入射した側に跳ね返る？", settings:[12,40],
    to:"collision2d", bridge:"散乱をビリヤードで試す。狙いを直径の 0.6 倍と 0.8 倍だけずらしたとき、衝突後の速さの差だけで二つの狙いを区別できる？", compare:[0.6,0.8]
  }],
  ["blackbody",{
    predict:"恒星の温度は 6000 K に保つ。半径を 1 から 2 にすると、ピーク波長と全光度のどちらが変わるか、それとも両方か？", settings:[[6000,1],[6000,2]],
    to:"dispersion", bridge:"星の光の屈折角をそろえたい。光線 A に近いのは、同じガラスを通る D と別のガラスを通る B のどちら？", compare:[0,1,3]
  }],
  ["radiation-shielding",{
    predict:"遮蔽板を 12 cm にすると、背景を含む計数率は 6 cm のときの 1/10 を下回る？", settings:[6,12],
    to:"sound-vacuum", bridge:"ベルジャーの記録 B と D を比べる。それぞれの合計から台座を伝わる分を引くと、音の強さの順序は逆になる？", compare:[1,3]
  }],
  ["cathode-ray-em",{
    predict:"50 V、1 mT と 200 V、2 mT の組み合わせを比べる。円軌道は一方が小さくなる、それともぴったり重なる？", settings:[1,4],
    to:"e-deflection", bridge:"速さを 5 × 10⁷ m/s に保ち電圧を 40 V から 100 V に変えると、電圧に比例するのは変位と通過時間のどちら？", compare:[[5,40],[5,100]]
  }],
  ["spectroscopy",{
    predict:"−0.5 から −2 eV と −1.2 から −3.7 eV の遷移では、どちらが短い波長の光を出す？", settings:[3,4],
    to:"bohr-hydrogen", bridge:"水素の 3 → 2 と 5 → 4 はどちらも1段下がる遷移。光子1個が運ぶエネルギーは同じ？", compare:[1,5]
  }],
  ["solar-cell",{
    predict:"パネル3枚で日照 6 h と、5枚で日照 4 h では、1日の発電量が多いのはどちら？", settings:[[3,6],[5,4]],
    to:"hydroelectric-power", bridge:"二つの滝を比べよう。落差 30 m で流量 1 m³/s と、落差 10 m で流量 3 m³/s では、同じ電力が得られる？", compare:[[1,30],[3,10]]
  }],
  ["geiger-statistics",{
    predict:"5 s 数えたときの相対標準偏差を半分にしたい。10 s と 20 s では、どちらが目標に近い？", settings:[5,10,20],
    to:"pendulum-measure-g", bridge:"毎回同じだけ遅れて止まる時計を使う。15 往復と 5 往復の記録の差と、10 往復を直接測った値では、どちらが遅れの影響を消せる？", compare:[5,15,10]
  }],
  ["atom-structure",{
    predict:"O と Na に初めは電子が8個ずつある。さらに1個ずつ加えると、電荷の絶対値は両方とも大きくなる？", settings:[[8,8],[8,9],[11,8],[11,9]],
    to:"mass-spec", bridge:"電荷 +e のイオンを使う。同じ試料で選速部の電場を 10、20、30 kV/m にすると、着地点はほぼ等間隔に並ぶ？", compare:[10,20,30]
  }],
  ["bohr-hydrogen",{
    predict:"水素原子が 6 から 3 に遷移するときと 2 から 1 に遷移するときでは、放出するエネルギーが大きいのはどちら？", settings:[2,3],
    to:"x-ray-tube", bridge:"X 線の短波長端を比べよう。電圧を 10 から 20 kV、20 から 40 kV に上げるとき、最短波長が大きく変わるのはどちら？", compare:[10,20,40]
  }],
  ["matter-wave",{
    predict:"スクリーンまでの距離を 1 m に固定し、加速電圧を 25 V から 100 V に上げると、縞間隔はどう変わる？", settings:[[25,1],[100,1]],
    to:"lorentz", bridge:"電荷がともに e のイオンで試す。2 u で 120 km/s と 3 u で 90 km/s では、運動量の大きい方が飛跡の半径も大きい？", compare:[3,5]
  }],
  ["x-ray-tube",{
    predict:"同じ X 線管で、40 kV の短波長端の読みは 20 kV のときの読みの半分とどのくらい違う？", settings:[20,40],
    to:"blackbody", bridge:"X 線の短波長端に続いて、恒星の光を調べる。半径を 1 に保ち、6000 K から 7500 K にすると、ピーク波長と全光度はどう変わる？", compare:[[6000,1],[7500,1]]
  }],
  ["mass-energy",{
    predict:"容器に 4.5 kJ を蓄える場合と、8 W で 10 min エネルギーを吸収させる場合では、静止質量がより増えるのはどちら？", settings:[2,5],
    to:"thermo1", bridge:"操作 C と E はどちらも気体が熱を受け取る。内部エネルギーはどちらでも増える？", compare:[2,4]
  }],
  ["nuclear-chain-reaction",{
    predict:"5世代後、k = 1.1 で平均して増えた事象数は、k = 0.9 で平均して減った事象数と同じになる？", settings:[1.1,0.9],
    to:"damped-oscillation", bridge:"照明の揺れを 1 秒ごとに測る。包絡線の高さが初めて初期値の 4 分の 1 を下回る時刻は、半分を下回る時刻のちょうど 2 倍になる？", compare:[2,3,4,5]
  }]
]);
