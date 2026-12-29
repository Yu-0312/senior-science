/*
 * exam-curriculum.js — 學測／分科常考與國中銜接實驗（2026-10）
 *
 * 來源：課本各冊的學生實驗（例如選修物理III 水波槽、選修物理IV 等位線與電場）、
 * 必修物理的天體運動、原子結構、物質波、質能守恆，以及國中自然銜接高中必修的主題
 * （平面鏡成像、聲音需要介質、四行程引擎、摩擦起電）。
 *
 * 每一筆多了 exam 欄位：
 *   tag  這個實驗對應的課本位置，顯示在說明頁
 *   how  題目通常怎麼問——學生做完實驗後最該帶走的那一句
 *
 * 檔案最後是全部 226 個實驗的考試範圍（C.scopeOf）。
 */
(function () {
  "use strict";
  const C = window.PhysicsLabCurriculum;
  if (!C || !C.extendCatalog) return;
  const R = String.raw;

  C.extendCatalog("exam-bridge-labs-2026-10", {
    gravity: [
      {
        id: "kepler-orbits", title: "ケプラーの 3 法則と楕円軌道",
        concept: "惑星は太陽のまわりを楕円をえがいて回り、太陽は楕円の焦点の 1 つにあります。太陽に近いときは速く、遠いときは遅く動きますが、太陽と結んだ線が同じ時間に通る面積は同じです。これは角運動量保存の結果です。軌道が大きいほど周期は長く、T² は半長軸 a³ に比例します。",
        formula: R`\( \dfrac{\Delta A}{\Delta t}=\dfrac{L}{2m}=\text{一定},\qquad \dfrac{T^2}{a^3}=\dfrac{4\pi^2}{GM} \)`,
        points: ["太陽は楕円の焦点にあって、中心ではない", "近日点で速さが最大、遠日点で最小", "同じ時間に同じ面積を通る ＝ 角運動量保存", "T² ∝ a³。比の値は中心の天体の質量だけで決まる"],
        exam: { how: "近日点と遠日点の距離から速さの比を求める（r₁v₁ = r₂v₂）。または T² ∝ a³ で 2 つの惑星の周期を比べる。" }
      },
      {
        id: "satellite-orbit", title: "人工衛星：軌道の速さ、周期と脱出速度",
        concept: "高い山の上から砲弾を水平に撃つと、速いほど遠くに落ちます。地面が丸く曲がっていく速さに落ちる速さが追いつかないほど速いと、地球のまわりを落ち続けることになります。これが円軌道です。万有引力が向心力になり、軌道が高いほど速さは遅く、周期は長くなります。力学的エネルギーの合計が負なら地球にしばられていて、0 に達すると地球から離れられます。",
        formula: R`\( \dfrac{GMm}{r^2}=\dfrac{mv^2}{r}\Rightarrow v=\sqrt{\dfrac{GM}{r}},\quad E=-\dfrac{GMm}{2r},\quad v_{\text{脱出}}=\sqrt{\dfrac{2GM}{r}} \)`,
        points: ["万有引力が向心力になる", "軌道が高いほど、速さは小さく周期は長い", "円軌道の力学的エネルギーは E = −GMm/2r、運動エネルギーは −E", "脱出速度は円軌道の速さの √2 倍"],
        exam: { how: "高さの違う 2 つの衛星の速さ、周期、運動エネルギー、力学的エネルギーを比べる。静止衛星の高さと周期。衛星が減速すると、かえって低い軌道に移って速くなるのはなぜか。" }
      },
      {
        id: "conical-pendulum", title: "円すい振り子",
        concept: "おもりが水平面内で等速円運動をし、糸が円すいをえがきます。張力の鉛直成分が重力とつり合い、水平成分が向心力になります。速く回るほど糸は開きます。周期は、おもりからつるした点までの鉛直方向の高さ h だけで決まります。",
        formula: R`\( T\cos\theta=mg,\quad T\sin\theta=\dfrac{mv^2}{r},\quad \tan\theta=\dfrac{\omega^2 r}{g},\quad P=2\pi\sqrt{\dfrac{L\cos\theta}{g}} \)`,
        points: ["向心力は新しい種類の力ではなく、張力の水平成分", "張力 T = mg / cosθ は、いつも重力より大きい", "角速度が大きいほど開く角 θ は大きい", "周期は鉛直方向の高さ h = L cosθ だけで決まる"],
        exam: { how: "おもりにはたらく力を図にかき、tanθ = v²/(rg) から速さや周期を求める。糸の長さが違って高さが同じ 2 つの円すい振り子の周期を比べる。" }
      }
    ],
    waves: [
      {
        id: "ripple-tank", title: "水波投影装置：反射、屈折、回折と干渉",
        concept: "水波投影装置（リップルタンク）は、目に見えにくい波を明暗のしまで映し出します。直線の波は斜めに置いた板で反射し、浅い所に入ると波の速さが遅く波長が短くなって曲がり、せまいすき間を通ると回折して広がります。同じように振動する 2 つの点波源からは、水面に動かない節線が何本もできます。",
        formula: R`\( v=f\lambda,\quad \dfrac{\sin\theta_1}{\sin\theta_2}=\dfrac{v_1}{v_2}=\dfrac{\lambda_1}{\lambda_2},\quad |r_1-r_2|=\left(n-\tfrac12\right)\lambda\ \text{(節線)} \)`,
        points: ["振動数は波源で決まり、浅い所に入っても変わらない", "浅い所では波が遅く波長が短いので、波面は法線に近づく向きに曲がる", "すき間の幅が波長と同じくらいのとき回折がいちばん目立つ", "節線上では経路差が半波長の奇数倍"],
        exam: { how: "節線の本数と 2 つの波源の間隔から波長の範囲を考える。浅い所がどちら側かを判断する。すき間をせまくしたり波長を長くしたりすると、回折がどう変わるか。" }
      },
      {
        id: "sound-interference", title: "2 つのスピーカーによる音の干渉",
        concept: "2 つのスピーカーを同じ信号源につなぎ、振動数も位相も同じ音を出します。マイクを持って前を歩くと、音が大きくなったり小さくなったりします。2 つのスピーカーからの距離の差が波長の整数倍の所では強め合い、半波長ずれる所では弱め合います。",
        formula: R`\( \Delta r = n\lambda\ \text{（強め合い）},\quad \Delta r=\left(n+\tfrac12\right)\lambda\ \text{（弱め合い）},\quad \lambda=\dfrac{v}{f} \)`,
        points: ["干渉には、振動数が同じで位相差が一定の波源が必要", "強め合うか弱め合うかは経路差で決まる", "振動数が高いほど、大きく聞こえる所の間隔はせまい", "片方のスピーカーの配線を逆にすると、強め合う所と弱め合う所が入れかわる"],
        exam: { how: "スピーカーの間隔とマイクの位置から、強め合うか弱め合うかを判断する。または、となり合う 2 つの小さく聞こえる位置の間隔から音の速さを求める。" }
      },
      {
        id: "sound-vacuum", title: "音には媒質が必要：真空鐘",
        concept: "鳴っているベルをガラスの鐘の中に入れ、空気をぬきながら聞くと、音はどんどん小さくなりますが、ベルの打ち子が動いているのは見えます。音は媒質の粒子の振動が次々に伝わるものなので、粒子が少ないほど外に伝わる音も小さくなります。光は媒質がなくても伝わるので、ベルは見えたままです。",
        formula: R`\( v_{\text{音}} \approx 331+0.6\,T\ (\mathrm{m/s}),\quad \text{音の強さ} \propto \rho\, v\, \omega^2 A^2 \)`,
        points: ["音は媒質を伝わる波で、媒質がないと伝わらない", "空気をぬくと音は小さくなるが、すぐに完全には消えない", "光は電磁波なので、真空中でも伝わる", "固体や液体の中では、ふつう空気中より音が速い"],
        exam: { how: "宇宙では爆発の音は聞こえないのに、炎が見えるのはなぜか。音と光のどちらに媒質が必要か。" }
      }
    ],
    optics: [
      {
        id: "apparent-depth", title: "見かけの深さと実際の深さ：水の中の硬貨",
        concept: "水面の上から見下ろすと、プールの底は実際より浅く見えます。硬貨から来た光は水面を出るとき法線から離れる向きに曲がり、目は屈折した光をまっすぐ逆にのばした所に、浮き上がった虚像を見ます。ほぼ真上から見るとき、見かけの深さは実際の深さを水の屈折率でわったものにほぼ等しくなります。",
        formula: R`\( n_1\sin\theta_1=n_2\sin\theta_2,\qquad h_{\text{見かけ}}\approx\dfrac{h_{\text{実際}}}{n}\ \text{（真上から見る場合）} \)`,
        points: ["光は水から空気に出るとき、法線から離れる向きに曲がる", "目は屈折した光を逆にのばして、浮き上がった虚像を見る", "真上から見ると、見かけの深さ ≈ 実際の深さ / n", "斜めから見ると、もっと浅く見える"],
        exam: { how: "プールが実際より浅く見えるわけ。実際の深さと屈折率から見かけの深さを求める。水の中から岸の物体を見上げると、高く見えるか低く見えるか。" }
      },
      {
        id: "plane-mirror", title: "平面鏡による像",
        concept: "平面鏡の像は、鏡面について物体と対称です。大きさは同じで、正立、左右が逆、そして虚像です。光が実際に鏡の後ろへ回っているわけではありません。全身を映すのに必要な鏡は身長の半分で、どれだけ離れて立っても変わりません。",
        formula: R`\( \theta_{\text{入射}}=\theta_{\text{反射}},\qquad d_{\text{像}}=d_{\text{物体}},\qquad \text{全身鏡の最小の長さ}=\tfrac12 H \)`,
        points: ["像までの距離は物体までの距離に等しく、像と物体は同じ大きさ", "平面鏡の像は虚像なので、スクリーンには映らない", "全身を見るには、身長の半分の鏡でよい", "鏡を θ 回すと、反射光は 2θ 回る"],
        exam: { how: "全身鏡は少なくとも何 cm 必要か。鏡に近づくと、像の大きさと像までの距離はどう変わるか。2 枚の鏡が角度 θ をなすとき、像はいくつ見えるか。" }
      },
      {
        id: "brewster-angle", title: "反射光の偏光（ブリュースター角）",
        concept: "水面や黒板に日光が当たってまぶしく反射しているとき、偏光サングラスを通して回すと、まぶしさが弱くなります。反射光はすでに一部が偏光しています。反射光と屈折光がたがいに垂直になる入射角のとき、反射光は完全に偏光し、この角度をブリュースター角といいます。",
        formula: R`\( \tan\theta_B=\dfrac{n_2}{n_1},\qquad \theta_B+\theta_t=90^\circ \)`,
        points: ["反射光の振動の向きは、反射面に平行な向きにかたよる", "ブリュースター角では反射光が完全に偏光する", "偏光サングラスの透過軸は鉛直で、水平に振動するまぶしい光をさえぎる", "水のブリュースター角は約 53°"],
        exam: { how: "偏光サングラスで水面の反射が減るのはなぜか。屈折率からブリュースター角を求める。反射光と屈折光が垂直になる幾何の関係。" }
      }
    ],
    thermal: [
      {
        id: "four-stroke-engine", title: "4 サイクルエンジンと熱機関の効率",
        concept: "ガソリンエンジンは、吸気、圧縮、燃焼（膨張）、排気の 4 つの行程で、燃料の化学エネルギーを力学的エネルギーに変えます。外に仕事をするのは燃焼行程だけで、残りの 3 つの行程ははずみ車の慣性で進みます。燃焼で出た熱の多くは排気ガスや冷却水といっしょに出ていくので、効率は 100% よりずっと小さくなります。",
        formula: R`\( W=Q_{\text{入}}-Q_{\text{出}},\qquad \eta=\dfrac{W}{Q_{\text{入}}}<1 \)`,
        points: ["4 つの行程：吸気、圧縮、燃焼、排気", "外に仕事をするのは燃焼行程だけ", "ピストンが 2 往復、クランク軸が 2 回転で 1 サイクル", "熱を捨てるのはさけられないので、効率は必ず 1 より小さい"],
        exam: { how: "内部エネルギーを力学的エネルギーに変えるのはどの行程か。熱機関の効率が 100% になれないのはなぜか。入れた熱量と出した仕事から効率を求める。" }
      },
      {
        id: "brownian-diffusion", title: "ブラウン運動と拡散",
        concept: "水の中の花粉を顕微鏡で見ると、小さな粒子がたえず不規則に動いています。まわりの水分子に四方八方からぶつかられ続け、その当たり方がかたよっているからです。インクを 1 滴たらすと、ひとりでにゆっくり広がっていきます。温度が高いほど分子は速く、拡散も速くなります。物質がたえず動いている粒子でできていることの、いちばん直接的な証拠です。",
        formula: R`\( \langle x^2\rangle = 2Dt,\qquad \tfrac12 m\overline{v^2}=\tfrac32 kT \)`,
        points: ["ブラウン運動は、見える粒子に見えない分子がぶつかって起こる", "粒子が小さく温度が高いほど、はげしく動く", "拡散する距離は時間の平方根に比例し、時間には比例しない", "分子の平均の運動エネルギーは温度だけで決まる"],
        exam: { how: "ブラウン運動は何を示したか。温度が上がると、拡散の速さと分子の平均の運動エネルギーはどう変わるか。" }
      }
    ],
    electric: [
      {
        id: "equipotential-mapping", title: "等電位線と電場（導電紙で描く）",
        concept: "導電紙に 2 つの電極をつなぎ、電圧計の探針で電位の等しい点を探してつなぐと、等電位線になります。電気力線はどこでも等電位線と垂直で、高い電位から低い電位へ向かいます。等電位線が密な所ほど電場は強くなります。",
        formula: R`\( E=-\dfrac{\Delta V}{\Delta d},\qquad W_{AB}=q(V_A-V_B),\qquad \vec E\perp\text{等電位線} \)`,
        points: ["等電位線上の 2 点のあいだで電荷を動かしても、仕事は 0", "電気力線は等電位線と垂直", "等電位線が密なほど電場は強い", "平行板の電極のあいだでは、等電位線は等間隔の直線"],
        exam: { how: "等電位線の図から電場の向きと強さを判断する。等電位線にそって電荷を動かしたときの仕事。実験での電圧計のつなぎ方と、等電位の点の探し方。" }
      },
      {
        id: "electric-potential", title: "電位と静電気力による位置エネルギー：点電荷の電位の地形",
        concept: "電位を地形の高さと考えてみます。正電荷は山、負電荷はくぼみです。正の試験電荷は低い方へ転がり、位置エネルギーが運動エネルギーに変わります。どの道を通っても、A から B まで静電気力がする仕事は同じで、2 点の電位差だけで決まります。",
        formula: R`\( V=\dfrac{kQ}{r},\quad U=qV,\quad W_{A\to B}=q(V_A-V_B)=-\Delta U \)`,
        points: ["電位はスカラーで、いくつもの電荷の電位はそのままたし合わせる", "静電気力の仕事は道すじによらない", "正電荷が高い電位から低い電位へ動くと、位置エネルギーは減る", "電位が 0 の所で、電場も 0 とは限らない"],
        exam: { how: "2 つの点電荷を結ぶ線上で、電位が 0 になる所や電場が 0 になる所。電荷を無限遠からある点まで運ぶのに必要な仕事。電位差で加速された電子の運動エネルギー（eV）。" }
      },
      {
        id: "parallel-plate-capacitor", title: "平行板コンデンサー：面積、間隔と誘電体",
        concept: "2 枚の平行な金属板を電池につなぐと、電荷をたくわえられます。板が大きく、間隔がせまいほど、たくわえられる電荷は多くなります。あいだに誘電体を入れると、電気容量はさらに κ 倍になります。充電したあと電池を外して板を引き離すと、電気量はそのままで電圧が大きくなります。電池をつないだまま引き離すと、電圧はそのままで電気量が減ります。",
        formula: R`\( C=\dfrac{\kappa\varepsilon_0A}{d},\quad Q=CV,\quad E=\dfrac{V}{d},\quad U=\tfrac12CV^2 \)`,
        points: ["電気容量は形と誘電体だけで決まる", "電池をつないだまま：V が一定。電池を外す：Q が一定", "板のあいだは一様な電場 E = V/d", "コンデンサーがたくわえているのは電場のエネルギー"],
        exam: { how: "板の間隔を変えたり誘電体を入れたりしたとき、Q、V、E、U がそれぞれどう変わるか（まず電池がつながったままかどうかを区別する）。" }
      },
      {
        id: "triboelectric", title: "摩擦電気と電荷の保存",
        concept: "プラスチックの定規と毛皮をこすり合わせると、電子が毛皮から定規へ移ります。定規は負に、毛皮は同じ量の正に帯電します。電荷は新しく生まれたのではなく、移動しただけです。帯電した定規は小さな紙くずを引きつけ、同じ種類の電荷はしりぞけ合い、違う種類の電荷は引き合います。",
        formula: R`\( Q_{\text{定規}}+Q_{\text{毛皮}}=0,\qquad Q=ne,\quad e=1.6\times10^{-19}\ \mathrm{C} \)`,
        points: ["摩擦電気は電子の移動で、電荷が生まれるわけではない", "2 つの物体は同じ量の逆の電荷をもつ（電荷の保存）", "電子を失いやすいほうが正に帯電する", "帯電した物体は、帯電していない軽い物体も引きつける（誘電分極）"],
        exam: { how: "こすったあと、どちらが正に帯電し、それぞれどれだけの電荷をもつか。帯電した物体が、帯電していない紙くずを引きつけるのはなぜか。" }
      }
    ],
    magnetism: [
      {
        id: "solenoid-field", title: "ソレノイドの磁場：中は一様？",
        concept: "導線を長いソレノイドに巻いて電流を流すと、中の磁力線はほぼ平行で等間隔になり、中ほどの磁場は一様です。強さは 1 m あたりの巻き数と電流だけで決まり、管の太さには関係しません。ホール素子のプローブを軸にそって動かすと、管の口の近くでは磁場が中央の半分くらいに下がるのがわかります。",
        formula: R`\( B=\mu_0 n I,\quad n=\dfrac{N}{L},\qquad B_{\text{管の口}}\approx\tfrac12\mu_0 nI \)`,
        points: ["長いソレノイドの中ほどは一様な磁場", "B は単位長さあたりの巻き数 n と電流 I に比例する", "外の磁場は弱く、棒磁石のような形", "右手の 4 本の指を電流の向きにそって巻くと、親指が N 極を指す"],
        exam: { how: "ソレノイドの N 極を判断する。巻き数や電流を 2 倍にすると磁場はどう変わるか。中央と管の口の磁場を比べる。" }
      },
      {
        id: "em-spectrum", title: "電磁波のスペクトル：電波から γ 線まで",
        concept: "電波、マイクロ波、赤外線、可視光線、紫外線、X 線、γ 線はどれも電磁波で、真空中ではみな光の速さで進みます。違うのは振動数と波長だけです。振動数が高いほど光子 1 個のエネルギーが大きいので、紫外線で日焼けし、X 線は体を通りぬけます。",
        formula: R`\( c=f\lambda=3.0\times10^8\ \mathrm{m/s},\qquad E=hf=\dfrac{hc}{\lambda},\quad hc\approx1240\ \mathrm{eV\cdot nm} \)`,
        points: ["電磁波はどれも真空中の速さが c", "振動数が高いほど、波長は短く、光子のエネルギーは大きい", "可視光線は 400〜700 nm のごく一部だけ", "波長ごとの使いみちは、エネルギーと透過力で決まる"],
        exam: { how: "振動数や波長の順に並べる。波長から光子のエネルギーを求める（1240 eV·nm を使う）。どの範囲が電離放射線にあたるかを判断する。" }
      }
    ],
    modern: [
      {
        id: "atom-structure", title: "原子の構造：陽子、中性子と電子",
        concept: "原子は正の電荷をもつ原子核と、そのまわりの電子でできています。原子核はさらに陽子と中性子でできています。陽子の数で元素の種類が決まり、陽子の数と電子の数が等しいので原子は電気的に中性です。同じ元素で中性子の数が違うものを同位体といいます。原子核は原子のごく小さな体積しかありませんが、質量のほとんどが集まっています。",
        formula: R`\( {}^{A}_{Z}\mathrm{X}:\ A=Z+N,\qquad m_p\approx m_n\approx1836\,m_e,\qquad r_{\text{原子核}}\sim10^{-15}\ \mathrm{m},\ r_{\text{原子}}\sim10^{-10}\ \mathrm{m} \)`,
        points: ["陽子の数 Z で元素の種類が決まる", "質量数 A = 陽子の数 + 中性子の数", "中性の原子では、電子の数は陽子の数に等しい", "同位体：陽子の数が同じで、中性子の数が違う"],
        exam: { how: "核種の記号（左上が質量数 A、左下が原子番号 Z）から陽子、中性子、電子の数を求める。2 つの原子が同位体かどうか判断する。原子核と原子の大きさの比。" }
      },
      {
        id: "bohr-hydrogen", title: "ボーアの水素原子モデルとスペクトル系列",
        concept: "ボーアは、電子は決まった軌道にしかいられず、軌道ごとにエネルギーが決まっていると考えました。電子が高いエネルギー準位から低い準位へ移るとき、光子を 1 個出し、そのエネルギーはちょうど 2 つの準位の差に等しくなります。だから水素は決まった何色かの光しか出しません。n = 2 にもどる組は可視光の範囲にあり、バルマー系列といいます。",
        formula: R`\( E_n=-\dfrac{13.6}{n^2}\ \mathrm{eV},\quad r_n=n^2a_0,\quad hf=E_{\text{高}}-E_{\text{低}},\quad \dfrac1\lambda=R\left(\dfrac1{n_f^2}-\dfrac1{n_i^2}\right) \)`,
        points: ["エネルギー準位はとびとび（量子化されている）", "移るときに出る光子のエネルギーは準位の差に等しい", "n = 1 にもどると紫外線（ライマン系列）、n = 2 にもどると可視光（バルマー系列）", "イオン化エネルギー 13.6 eV は、電子を n = 1 から無限遠まで運ぶエネルギー"],
        exam: { how: "n = 3 → 2 で出る光子の波長を求める。n = 4 の電子は最大で何種類の光子を出せるか。水素のスペクトルが線スペクトルになるのはなぜか。" }
      },
      {
        id: "matter-wave", title: "物質波：電子も回折する",
        concept: "ド・ブロイは、電子にも波長があり、運動量が大きいほど波長が短いと考えました。電子線を結晶や二重スリットに当てると、スクリーンに光と同じような明暗のしまが現れます。電子を 1 個ずつ当てると、着く位置はでたらめに見えますが、たくさん集まるとしまが現れます。粒子の性質と波の性質が同時にあるのです。",
        formula: R`\( \lambda=\dfrac{h}{p}=\dfrac{h}{\sqrt{2meV}},\qquad \lambda\,(\mathrm{nm})\approx\dfrac{1.23}{\sqrt{V}} \)`,
        points: ["物質波の波長 λ = h/p", "加速電圧が大きいほど電子の波長は短く、しまは細かい", "電子 1 個の着く位置はでたらめでも、たくさん集まると干渉じまになる", "デビッソン・ジャーマーの実験で電子の波動性が確かめられた"],
        exam: { how: "加速電圧を 4 倍にすると物質波の波長はどうなるか。同じ速さの電子と陽子では、どちらの波長が長いか。電子顕微鏡が光学顕微鏡よりくわしく見えるのはなぜか。" }
      },
      {
        id: "x-ray-tube", title: "X 線管：連続 X 線と特性 X 線",
        concept: "速い電子が金属のターゲットに当たって急に減速すると、連続 X 線（制動放射）が出ます。いちばんエネルギーの大きい光子は、電子が運動エネルギーをすべて一度に渡したときのものなので、最短波長があります。電子がターゲットの原子の内側の電子をはじき出すと、外側の電子がそこを埋めるときに決まった波長の鋭いピークが出ます。これを特性 X 線といい、ターゲットの物質で決まります。",
        formula: R`\( eV=hf_{\max}=\dfrac{hc}{\lambda_{\min}},\qquad \lambda_{\min}\,(\mathrm{nm})\approx\dfrac{1.24}{V\,(\mathrm{kV})} \)`,
        points: ["連続 X 線は電子の減速から生じる（制動放射）", "最短波長は加速電圧だけで決まり、ターゲットには関係しない", "特性 X 線の位置はターゲットで決まり、電圧には関係しない", "電圧がしきい値をこえないと特性 X 線は出ない"],
        exam: { how: "加速電圧を 2 倍にすると最短波長はどうなるか。ターゲットを変えると、スペクトルのどの部分が動くか。最短波長からプランク定数を求める。" }
      },
      {
        id: "mass-energy", title: "質量とエネルギーの等価性：核分裂と核融合",
        concept: "原子核の質量は、それをつくる陽子と中性子の質量の合計より小さく、その差（質量欠損）が核子を結びつける結合エネルギーです。重い原子核が中くらいの原子核に分裂したり、軽い原子核が融合して重い原子核になったりすると、核子 1 個あたりの結合エネルギーが大きくなり、その差のエネルギーが E = Δmc² として放出されます。",
        formula: R`\( E=\Delta m\,c^2,\qquad 1\ \mathrm{u}\leftrightarrow931.5\ \mathrm{MeV} \)`,
        points: ["核子が結びつくと質量が減り、その差が結合エネルギー", "鉄の付近の原子核は核子 1 個あたりの結合エネルギーが最大で、いちばん安定", "重い原子核の分裂でも、軽い原子核の融合でもエネルギーが出る", "核反応の前後で質量数と電荷は保存される"],
        exam: { how: "反応の前後の質量の差から、放出されるエネルギーを求める。核反応式で足りない粒子を見つける。分裂でも融合でもエネルギーが出るのはなぜか。" }
      },
      {
        id: "nuclear-chain-reaction", title: "核分裂の連鎖反応と制御棒",
        concept: "ウラン 235 は中性子を 1 個吸収すると分裂し、同時に新しい中性子を 2〜3 個出します。1 回の分裂で出た中性子のうち、平均してちょうど 1 個が次の分裂を起こせば、反応は一定の割合で続きます（臨界）。1 個より多ければ、どんどん速くなります（超臨界）。原子力発電所では、制御棒で中性子を吸収し、減速材で中性子を遅くして、反応を臨界に保ちます。",
        formula: R`\( {}^{235}\mathrm{U}+n\rightarrow{}^{141}\mathrm{Ba}+{}^{92}\mathrm{Kr}+3n+\approx200\ \mathrm{MeV},\qquad N_{k+1}=k\,N_k \)`,
        points: ["1 回の分裂で中性子が 2〜3 個出る", "増倍率 k = 1 が臨界、k > 1 が超臨界", "制御棒は中性子を吸収して k を下げる", "減速材は速い中性子を遅くして、ウラン 235 に吸収されやすくする"],
        exam: { how: "原子力発電所は反応の速さをどう制御しているか。制御棒と減速材はそれぞれ何をするか。1 回の分裂でおよそどれだけのエネルギーが出るか。" }
      }
    ]
  });

  /*
   * 考試範圍（2026-12）
   *
   * 依據 108 課綱普通型高中「物理」的學習內容條目：必修（P??-Vc-?）是學測範圍，
   * 分科測驗考必修加上加深加廣選修（P??-Va-?，選修物理Ⅰ到Ⅴ）。
   * 國 = 國中自然就教；必 = 必修物理；一到五 = 選修物理Ⅰ到Ⅴ；外 = 課綱沒有，當成延伸。兩個字代表兩邊都教。
   * 各家課本的章節順序不同，所以只標到「冊」。覺得歸錯了，改這張表就好，目錄、實驗頁、每日計劃都會跟著變。
   */
  const SCOPES = {
    國: "reaction-time lever-machine pulley-system contact-pressure simple-machine-efficiency buoyancy spring-scale-buoyancy heat hydrostatic-pressure phase-change heat-transfer thermal-expansion continuity-hydraulic heat-engine-principle density-lab atmospheric-pressure calorimetry-mixing u-tube-manometer metal-specific-heat sound-intensity sound-properties echo-ultrasound sound-vacuum mirror dispersion optical-instruments shadow-pinhole rgb-color-mixing human-eye plane-mirror electrostatic-induction electrolysis triboelectric compass-field",
    國必: "four-stroke-engine brownian-diffusion household-circuit atom-structure energy-forms hydroelectric-power wind-turbine solar-cell",
    國必一: "uniform-accel freefall inertia newton2 newton3 friction hookes-law",
    國必二: "energy-track",
    國必三: "wave-types snell apparent-depth",
    國必四: "current-field induction",
    國一: "ticker-tape motion-sensor pendulum",
    國二: "torque-equilibrium work-power power-lab gas-laws",
    國三: "lens",
    國四: "ampere-force electromagnet dc-motor solenoid-field",
    國五: "ohms iv-measurement resistors circuit-sandbox electric-heating wire-resistivity",
    必: "friction-thermal thermo1 doppler mass-energy nuclear-chain-reaction",
    必一: "kepler-orbits",
    必二: "gas",
    必三: "ripple-tank double-slit diffraction",
    必四: "coulomb lenz em-spectrum",
    必五: "photoelectric rutherford radiation-shielding spectroscopy bohr-hydrogen matter-wave",
    一: "projectile relative-motion measurement-error terminal-velocity chase-and-meet vernier-micrometer incline incline-applied-force table-hanger rope-over-edge wall-friction stacked-block-friction conveyor-friction atwood force-table apparent-weight spring-series-parallel incline-friction-coefficient circular centripetal banked-curve cavendish-balance satellite-orbit conical-pendulum spring pendulum-measure-g spring-measure-k",
    二: "two-rope-equilibrium truss-bridge collision momentum-cons impulse collision2d recoil ballistic-pendulum center-of-mass force-time-profile crumple-zone skateboard-push work-energy potential conservative work-angle loop-track angular-momentum vertical-circle shm-energy",
    三: "superposition standing-wave resonance-tube reflection-boundary air-column-resonance string-wave-speed string-harmonic-spectrum resonance-tube-sound-speed sound-interference lens-displacement critical-angle refraction-slab fiber-optics lens-focal-measurement",
    四: "polarization brewster-angle e-deflection electrostatic-shield equipotential-mapping electric-potential parallel-plate-capacitor lorentz ac-generator transformer mass-spec motional-emf rail-rods coil-torque current-balance eddy-current em-polarization cyclotron-frequency mutual-induction biot-savart-axis",
    五: "closed-circuit-emf wheatstone kirchhoff voltage-divider halflife millikan blackbody cathode-ray-em x-ray-tube",
    外: "rolling-motion rocket-equation multistage-rocket water-rocket rotation rotation-dynamics damped-oscillation resonance coupled-oscillators physical-pendulum torsion-pendulum resonance-phase-lag bernoulli viscosity-reynolds surface-tension heat-conduction newton-cooling beats seismic-waves seismic-triangulation noise-barrier grating malus-law thin-film fizeau-light-speed camera-exposure lens-combination photometry-inverse-square prism-spectrometer fresnel-diffraction capacitor meter-loading rl-transient diode-rectifier semiconductor-led oscilloscope rlc-resonance rc-timer bode-low-pass resistance-vs-temperature hall-effect antenna-resonance tangent-galvanometer geiger-statistics"
  };
  const BOOKS = { 國: "中学理科", 必: "物理基礎", 一: "物理（力学）", 二: "物理（力学・熱）", 三: "物理（波）", 四: "物理（電磁気）", 五: "物理（電磁気・原子）" };
  const scope = Object.create(null);
  Object.keys(SCOPES).forEach(code => {
    // Classify by the actual books. A code may cover both school levels,
    // and an extension outside the curriculum has no associated textbook.
    const books = Array.from(code).map(c => BOOKS[c]).filter(Boolean);
    const junior = books.includes(BOOKS.國);
    const high = books.some(book => book !== BOOKS.國);
    const kind = books.includes(BOOKS.必) ? "gsat" : high ? "ast" : junior ? "junior" : "extra";
    const item = { kind, books, label: { gsat: "台湾の共通テストの範囲", ast: "台湾の科目別試験の範囲", junior: "中学の範囲", extra: "発展" }[kind] };
    /* 學測考必修；分科考必修加選修；國中那一份是國中自然教過的，不管高中有沒有再教 */
    item.fits = want => !want || (want === "gsat" ? kind === "gsat" : want === "ast" ? high : want === "junior" ? junior : kind === "extra");
    SCOPES[code].split(" ").forEach(id => { scope[id] = item; });
  });
  C.scopeOf = id => scope[id] || null;
})();
