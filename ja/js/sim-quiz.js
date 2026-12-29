/*
 * sim-quiz.js — 量測題：答案由實驗台自己量出來
 *
 * 每個實驗都有逐題寫的題目（js/questions/）；這裡再補一題能馬上在實驗台上驗證的，把題目和剛才做的實驗接起來。
 *
 * 模型本來就知道答案：sim-insight.js 進場時已經量過每根滑桿對每個讀數的影響。
 * 這裡把量到的關係變成四種題目，問的都是考試真的會問的事：
 *   幾倍   只把 X 變成 2 倍，Y 變成幾倍（誘答是把平方當正比、把反比當正比）
 *   無關   哪一個改了，Y 不會變
 *   轉折   X 從小到大，Y 是一直變大，還是先變大再變小
 *   挑一個 X 變大，哪一個讀數反而變小
 * 每一題都能按「在實驗台上試」，滑桿真的拉一次給學生看。不必寫題目、不呼叫 AI，改了模型答案也會跟著對。
 *
 * 幾倍題一定實際量兩個點，和冪次差超過 2% 就不出；量不出乾淨關係的實驗就只出寫好的題目。
 */
(function () {
  "use strict";
  const PL = window.PhysicsLab;
  if (!PL || !PL._hooks) return;
  const TIMES = { "0.0625": "16 分の 1", "0.125": "8 分の 1", "0.25": "4 分の 1", "0.5": "半分", "1": "変わらない", "2": "2 倍", "4": "4 倍", "6": "6 倍", "8": "8 倍", "16": "16 倍" };
  /* 冪次 → [X 變幾倍, 正解, 誘答…, 規律, 最常見的誤會] */
  const POWER = {
    "1": [2, 2, [4, 1, 0.5], "2 つは比例します", ""],
    "2": [2, 4, [2, 1, 8], "2 乗に比例します", "2 倍を選ぶと、ただの比例と考えたことになります。"],
    "3": [2, 8, [2, 6, 4], "3 乗に比例します", "6 倍を選ぶと、3 乗を「3 をかける」と考えたことになります。"],
    "4": [2, 16, [2, 4, 8], "4 乗に比例します", "8 倍を選ぶと、2 に 4 をかけたことになります。4 乗は 2 を 4 回かけます。"],
    "1.5": [4, 8, [4, 16, 2], "その 2 乗が、もう一方の 3 乗に比例します", "4 倍を選ぶと、ただの比例と考えたことになります。"],
    "0.5": [4, 2, [4, 16, 1], "平方根に比例します", "4 倍を選ぶと、ただの比例と考えたことになります。"],
    "-1": [2, 0.5, [2, 0.25, 1], "2 つは反比例します", "2 倍を選ぶと、向きが逆になります。"],
    "-2": [2, 0.25, [0.5, 4, 1], "2 乗に反比例します", "半分を選ぶと、ただの反比例と考えたことになります。"],
    "-3": [2, 0.125, [0.5, 0.25, 1], "3 乗に反比例します", "半分を選ぶと、ただの反比例と考えたことになります。"],
    "-0.5": [4, 0.5, [0.25, 2, 1], "平方根に反比例します", "4 分の 1 を選ぶと、ただの反比例と考えたことになります。"]
  };
  const quote = t => "「" + t + "」";
  const plain = r => !r.slider.named && !/時間|經過|^ mm 沈む。抵抗は半径と液体に対する速さの積に比例し、すぐに終端速度に達する。$|^ mm、通過時の向きは$|^ 分ごとに半分になります。$|^1 秒だけ充電し、放電側へ切り替えよう。さらに 1 秒放電した後に 3\.8～3\.9 V 残ることを確かめよう。$|^2 回の通過時刻の中間がずれています。速度がゼロになる時刻を初速で調整してください。$|^2 枚目から撮影間隔だけさかのぼると、位相はどれだけずれますか？$|^2 点の時刻が合いました。$|^2本の弦を共通のピックで同時にはじきます。波が届く時刻の差に、はじくタイミングのずれが入らずに済みます。$|^2本目の縦のレールが結び目の横の位置を固定しています。目盛りから、波が通るときの上下の変位を読み取れます。$|^60 Hz の交流を全波整流すると、出力には毎秒いくつの山ができますか？$|^A で光のエネルギーが半分になると、電場の振幅も半分ですか？$|^B はすでに予定どおりです。両時刻に同じ補正を加えてよいですか。$|^RL 回路の時定数は割り算で、かけ算ではない。$|^U = CV²\/2。エネルギーが半分になるのは電圧が最終値の約 71% に達したときで、時定数一つ分より遅い。$|^rc 電気容量 時定数$|^「1回測定」で1区間分をシミュレートします。$|^ある瞬間に高さが同じなら、区間全体のエネルギーも等しくなりますか？$|^いま再生したあいだ、「$|^おもりの中心が最下点を通るたびに光ゲートが点灯します。連続する2回の点灯で、おもりの進む向きは同じですか？$|^ここまでに充電電流は最初のどれくらいになった？$|^このキーで今の接続のまま一秒が経過する。続く二つの一秒間で電圧の変化量を比べられる。$|^この間に、衛星は観測所より何度多く進みましたか？$|^たった半減期の回数$|^だんだん高くなり、通るとき最高になる$|^ちょっと止めます：しばらく再生しましたが、測定値は変わりましたか？$|^つり合いの位置を通るときの速さ（最大の速さ）$|^どちらの時刻も合いました。$|^どちらも 2 秒かかる。終了時刻から逆算し、測定線が両方の色帯を通るようにしよう。$|^ばね振り子がつり合いの位置を通る瞬間、エネルギーの状態はどうなっていますか？$|^まず A にかかる電圧を調べます。電流はすべて A を通ってから二つに分かれます。$|^まず「温度差」が何回半分になったかを数えて、そこからそのときの水温を求める。$|^まず全部で何秒かかるかを求め、その前までに落ちた距離を見る。$|^まず時定数 RC を求める。$|^インダクタンスが小さいとき、時定数はいくら？$|^インダクタンスを増すと時定数と定常電流はどうなる？$|^インダクタンスを変え、時定数と最終電流をそれぞれ比べて。$|^ゲートを出発線に近づけると、通過時刻の中点も早まりますか。$|^コイルと抵抗を直流電源に直列につなぐ。インダクタンスだけを増すと十分後の電流は？$|^コイルは電流の変化をさまたげる：スイッチを入れると、電流は時定数 τ = L\/R でだんだん増える$|^シャッターが開いている間に、しずくはどれだけ動くだろう。$|^シャッター速度が一定のとき、F 値と開口の直径にはどんな関係がある？$|^シャッター速度ダイヤル$|^スクリーンを描いた虚像の位置に動かしたら、反射光は実際にはどちら側を通る？$|^ファンが回り始める条件と止まる条件は違う。室温に戻っても直前にどの水槽を通ったか分かるだろうか？$|^ファンが止まっても台車は等速で進みます。この間の力積はゼロで、運動量は一定です。$|^プローブが異なる水槽を通ると、温度による抵抗値の変化が回路の電流に表れる。$|^ランプの中の上下の矢印が、反射後の山と谷を記録します。波が出会った端の種類と1回ずつ照らし合わせられます。$|^一回の測定で 0\.1 秒進む。計器に残る切り替え時の印と比べて残った電流を調べられる。$|^一秒進める$|^一秒間のうなりの回数は二つの振動数の差の絶対値に等しい。差が大きいほど、音が強くなる間隔は短くなる。$|^上の目印で先に到着したP波の初動を示します。波形が水平な線からずれ始めた時刻を読み取ります。$|^上昇中と下降中に同じ高さを通るとき、速さと速度の向きはそれぞれどう違う？$|^下辺の到着時刻は合いました。上辺に残ったのは近い方ですか？$|^下限をもう一ボルト下げると、なぜ消灯が大幅に長くなり得ますか？$|^両方の水門の開き方はそのままにして、上の切替時刻を変え、出力と残りの水量を比べてください。$|^両車が停止後しばらく同じ速さなら、車間距離が最小になる最初の時刻をどう選びますか。$|^中央でのみ記録できる。左向きと右向きを 1 回ずつ捉えよう。$|^中央は1周期に2回通る。同じ方向の通過で位相も一致する。$|^二つの信号が同じ振動数なら、合成波の振幅はどう変わる？$|^二つの出力の低音の振幅を比べよう。減衰した複製信号を増幅して元の波と同じ振幅にできるかな？$|^二つの区間の操船を逆にすると、位置が変わるのはどこ？ 到着点と中間点を比べよう。$|^二つの振動子を結ぶばねが硬いほど、同位相と逆位相の振動数の差が広がり、エネルギーの往復が速くなる。$|^五回の世代交代で期待事象数が初めて初期の二倍を超える境目を、隣り合う k で挟む。$|^交流を全波整流しても、まだ電圧が上がったり下がったりします。大きなコンデンサーを加えると平らになるのはなぜですか？$|^交流を整流して平滑化すると出力電圧はどれくらい安定する？$|^交点で両車は同じ速さになります。乙の方が速いと間隔が広がり、甲の方が速いと狭まります。$|^今回の二つの通過時刻の中点は、指定された中点よりどれだけ早いですか。$|^休止区間$|^低温の区間が指定どおりでも、全体ではあと何秒必要ですか。$|^保温箱の記録の空白を埋める$|^充電電源を外すと 9 V のコンデンサーが抵抗を通して放電する。時定数は 2 秒。$|^先ほどの順番を逆にして合計 3 区間にしても、同じ 25°C で終えられるだろうか。$|^光子が通ったスリットを判別できると強度曲線はどうなる？$|^光源と受光器を交換すると、光は同じ境界点を通る？光点でどう確認する？$|^再び最下点を通ります。前回とは逆向きで、前の通過から半周期だけたっています。$|^分岐前の電流はすべて A を通る。色帯は覆われているので、抵抗値は電圧と電流から求める。$|^初めの温度が低い槽ほど長く加熱する必要がありますか。$|^初速だけを大きくすると、二つの通過時刻の間隔と中点はそれぞれどう変わりますか。$|^初速とこれまでの速度変化から今の速度をどう求める？$|^到着時刻が同じなら速さも同じ？　二つの実験のゲートまでの距離と張力から、速さがどれだけ変わったか説明しよう。$|^到着時刻の差が違います。時計を動かしても両方とも同じ量ずれます。$|^前に中央を通ったときと、どの値で進む向きを区別できる？$|^加速度 vtグラフ xtグラフ 等加速度運動$|^区間を早めると、どちらの曲線の面積が多く減りますか？$|^半周するとイオンは逆向きに進む。その間に緑の波は 1 周期進んだかな。$|^半減期 T½ が 1 回たつと、はじめに 400 個あった原子はおよそ何個残りますか？$|^半減期が n 回たつと、はじめの量のどれだけが残りますか？$|^半減期が n 回過ぎたとき、残る原子核の数は平均で最初の何倍ですか。$|^反射時刻を早めると、往路と復路の傾きの絶対値は同時に増えますか。$|^台に連動して管内のプローブが軸に沿って動き、通過した区間の磁場を 1 cm ごとに記録する。$|^台車から見た水平方向の速度は両者の速度の差です。壁も台車と一緒に動くとき、壁に届く時刻はどの速度から求めますか？$|^台車がつり合いの位置を通るとき、三つの値の関係は？$|^台車が左向きに中央を通るとき、速度と復元力はいくら？$|^右の数値は到着時刻。球と円柱のどちらを長く待たせるとよいだろう。$|^合成抵抗を求めるとき、電流が通る部品はどれ？$|^同じ 0\.5 秒間に合力がした仕事の差は何 J？ 運動エネルギーの差も同じになる？$|^同じ数の点を打つ間に、各台車で何秒経過するか確かめよう。$|^同じ点を通る 2 回の速度は大きさが等しく逆向きです。折り返す時刻を見つけ、初速度と加速度から光ゲートの位置を求めます。$|^同じ速さになるまで \(s\)$|^同じ長さの前半と後半で速度の変化量はどう違う？$|^周期が合ったとき、太陽の真上を通る軌道は観測点より高いですか、低いですか。$|^周期が短すぎます。点灯と消灯を等しくするにはどちらをより長く延ばしますか？$|^固定ギアと区間別の変速でそれぞれ何秒かかりますか。どの区間で最も短縮できたか、仕事率を使って説明してください。$|^基本振動数の4倍の波が最も細かく振動します。合成波の細部がどう変わるかに注目。$|^基板を替えると、どの光束が反射する界面の条件が変わりますか。$|^太陽は楕円の一つの焦点にある。二つの区間で掃いた面積を比べるときは、どちらもここから彗星までを線で結ぶ。$|^始点は合っています。波形の中で同じ高さを逆の傾きで通るもう一つの位置を探してください。$|^崩壊曲線で二つ目の区間が始まるときの原子核の数を見て。$|^左の山だけを高くすると、最初の谷底を通るときの速さは小さくなりますか。$|^左下から上へ、最初の滑車の左、上、右を通る。次は下側を回ろう。$|^左向きに最下点を通るとき、糸の張力はどれほど必要？$|^帰りの加速度の大きさが変わると、時刻の中点から折り返し時刻を正しく求められますか。$|^往路と復路のうち、指定より早くゲートを通ったのはどちらですか。$|^後の目印で測り終える点を決めます。最初の印からここまでに、音の強弱は何周期分繰り返したでしょうか。$|^後ろの二枚が同じ向きなら、その間に何回転した可能性がありますか。$|^後ろの車が止まった状態から発進します。速さが等しくなったとき間隔が最大になり、そこから縮みはじめます。$|^復元力は変位と逆向きに働く。台車の速さは両端でゼロになり、つり合いの位置で最大になる。$|^抜けた点を挟む二つの穴を重ねると、この折り目が付く。両端の距離はいくらで、何拍分に当たるだろうか。$|^指定のエネルギー配分を記録できました。$|^振り子を計るストップウォッチの操作誤差は同じ。周期への影響を減らすには？$|^支柱の間の光がつり合いの位置を示します。光電ゲートは台車がここを通る瞬間の速さを測ります。$|^救急車が一定の速さで近づいてきます。まだ通りすぎていません。この間に聞こえる音の高さはどうですか？$|^時刻 t \(s\)$|^時刻 t$|^時刻が進んでいく$|^時刻が遅れていく$|^時刻のカーソル（ドラッグして各時刻を見る）$|^時刻を示す 2 本の定規を残し、試料を遮って正味の減衰を調べる$|^時定数 $|^時定数 RC$|^時定数 τ = RC$|^時定数 τ$|^時定数 τ=L\/R$|^時定数 τ=RC$|^時定数$|^時定数が短いほど、充電も放電も早く最終値に近づく。$|^時定数つまみ$|^時定数は RC$|^時定数を変えると履歴が消える。押す、離す、押すの順で試そう。$|^時定数を選ぶ$|^時定数一つ分が過ぎると元の約 37% が残る。$|^書き出した時刻$|^最下点から円に沿って右の 6 点を通ろう。× は接触を保てないことを表す。$|^最下点を通る向きは、前回と今回でどう違う？$|^最初の充電が速すぎる。時定数を長くしよう。$|^最後につなぐ部品に注目。電流の分岐を作るか、全電流がそこを通るか。$|^最後は十分明るいのに、なぜ A を通る光をさらに減らす必要がありますか？$|^朝夕の切替時刻$|^板が水平のとき摩擦力はゼロですか。摩擦力の向きが変わる位置をどの測定値から探せますか。$|^正弦波の振幅と横軸の目盛りは同じで、周波数だけを2倍にすると画面はどう変わる？$|^残る二組は窓の同じ側にありますか？$|^比率や振幅は目標に近いです。RC で両区間を同じ倍率で伸縮します。$|^気体に二つの操作を続けて加える。吸熱を Q 正、気体が外にする仕事を W 正とする。単位は J。$|^水が水平な管を流れ、途中でせまくなっています。せまいところの水は、広いところと比べてどうですか？$|^氷水の入ったなべを火にかけます。氷はまだ残っています。この間、温度はどうなりますか？$|^池に葉が浮いていて、下を水の波が通りすぎます。葉はおもにどう動きますか？$|^波がそこで止められ、通らないから$|^波の山が 1\.8 m 進む間に、それぞれ何周期が過ぎ、何秒かかる？$|^熱が大半を占めるようにするなら、曲線のどこに区間を取りますか？$|^球が円の右端を通る瞬間の像。真上から見ると、ここの接線と中心へ向かう線は何度をなすだろうか。$|^球はまず A を通ります。$|^球を送り込む間隔を 2 倍にしても、最後に受け取る力積の合計は同じですか。$|^真空中で静かに離した球を等間隔で撮影しました。離した瞬間が #0 です。中央に残ったのは #$|^短い周期の3倍と長い周期の2倍を比べよう。$|^短い間隔でも2回目のピークがしきい値に届かない。しきい値か時定数を変えたら両方とも測り直そう。$|^磁束は 2 回ゼロになる。青い線が下から上にゼロを横切る方を探そう。$|^磁石をコイルのそばで止め、磁束が残ったまましばらく待つ。電圧計の読みは？$|^積載量と帰着時刻の両方を満たしました。$|^窓に届く時刻と高さを調整しよう。$|^蓄えたエネルギーが初めて 36 mJ に達する時刻を隣り合う二点で挟む。$|^蓄えるエネルギーが多いのはどちらのコイル？その比は時定数の比と定常電流の比のどちらに近い？$|^計測開始を0秒として、おもりの中心が最下点を通過する時刻と向きを記録します。$|^軌道半径だけを変えると、初めて真上に来る時刻も次までの間隔も変わりますか？$|^軸の中心を通る直径は被膜を何回通りますか。$|^送風機を止めた後も進む台車の運動量はどう変わる？$|^速度のグラフで時刻ゼロの切片が初速度です。傾きは何を表しますか？$|^遅延を変えて、どちらの出力で低音の振幅がゼロになるか見よう。その間に高音は何周期進むかな？$|^遮光板には小さな穴が1つだけあります。矢印の先と根元から出て像を作る光は、どちらもここを通ります。$|^開始から最初の印と次の区間を比べよう。$|^間隔が短いほど 2 回目を高い残留電圧から始められる。時定数を変えると充電と放電の速さが両方変わる。$|^電子を加速するとスクリーンの干渉縞はどう変わる？$|^電気容量が同じなら時定数と抵抗はそれぞれ何倍になる？$|^電源電圧が同じなら、充電開始時の電流の比と時定数の比にはどんな関係がある？$|^青い車がここを通る時に最大になります。$|^音源が音速をこえると、前にいる観測者には、音源が通りすぎるまでまったく音が聞こえません。$|^音量の山の間隔はうなりの周期。周波数を合わせると周期的な強弱がなくなる。$|^頂点は障害物がない場合の射程の中点。左右を合わせて、壁での高さを調べよう。$|^順に現れる2つの閃光から、原子の中間準位と最終準位を復元しよう。$|^黄色い車がここを通る時に最大になります。$/.test(r.slider.label) && r.slider.label !== r.readout.label;
  const value = r => { if (r.number != null) return r.number; const m = /^\s*([-−+]?\d[\d,.]*(?:[eE][-+]?\d+)?)/.exec(String(r.value)); return m ? Number(m[1].replace(/,/g, "").replace("−", "-")) : null; };
  const show = (v, o) => PL.fmt(v, Math.abs(v) >= 100 ? 0 : 2) + PL.unitText(o.unit);
  const seedOf = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  function measure(context, api, ins) {
    const sliders = ins.sliders, base = sliders.map(s => s.read()), out = [];
    const put = (s, v) => { s.write(v); api.rerender(); };
    const at = (s, v, r) => { put(s, v); const y = value(r); put(s, base[sliders.indexOf(s)]); return y; };
    const lands = (s, v) => v >= s.min - 1e-9 && v <= s.max + 1e-9 && Math.abs((v - s.from0) / s.step - Math.round((v - s.from0) / s.step)) < 1e-6;
    /* 找一個好念、又停得到的起點，讓 x 和 k 倍的 x 都在範圍裡；優先用預設值附近 */
    const startOf = (s, k) => {
      const d = base[sliders.indexOf(s)] || 1; let best = null, score = 1e9;
      for (let i = 0, v = s.min; v * k <= s.max + 1e-9 && i < 1200; i += 1, v = s.min + i * s.step) {
        const x = Number(v.toPrecision(6)); if (!(x > 0) || !lands(s, x) || !lands(s, x * k)) continue;
        const c = String(x).replace(/[.0]+$/, "").length * 0.8 + Math.abs(Math.log(x / Math.abs(d)));
        if (c < score) { score = c; best = x; }
      }
      return best;
    };
    const pick = context.modes ? context.modes.pick() : "";              // 規律會跟著選項變的實驗，題目寫明是哪一個選項
    const ask = (kind, o) => out.push(Object.assign({ kind }, o, { prompt: pick + o.prompt }));

    /* 幾倍 */
    ins.relations.filter(r => plain(r) && r.exponent != null && (r.r2 || 0) > 0.9995).forEach(r => {
      const key = Object.keys(POWER).find(n => Math.abs(r.exponent - n) < 0.03); if (!key) return;
      const [k, right, wrong, law, slip] = POWER[key], x0 = startOf(r.slider, k); if (x0 == null) return;
      const x1 = Number((x0 * k).toPrecision(6)), y0 = at(r.slider, x0, r.readout), y1 = at(r.slider, x1, r.readout);
      if (!y0 || y1 == null || Math.abs(y1 / y0 / right - 1) > 0.02) return;
      ask("times", {
        rel: r, weight: key === "1" ? 1 : 4, from: x0, to: x1,
        prompt: "変えるのは" + quote(r.slider.label) + "：" + show(x0, r.slider) + " → " + show(x1, r.slider) + "。ほかはそのままで、" + quote(r.readout.label) + "はもとの何倍になりますか？",
        right: TIMES[right], wrong: wrong.map(v => TIMES[v]),
        answer: quote(r.readout.label) + "：" + show(y0, r.readout) + " → " + show(y1, r.readout) + "、" + law + "。" + slip
      });
    });
    /* 無關 */
    ins.relations.filter(r => plain(r) && r.direction === "flat").forEach(r => {
      const others = ins.relations.filter(o => o.readout === r.readout && plain(o) && /up|down|peak/.test(o.direction) && o.relative > 0.08);
      if (others.length < 2) return;
      ask("same", {
        rel: r, weight: 3, from: r.from, to: r.to,
        prompt: "次のどれを変えると、" + quote(r.readout.label) + "は変わらないままですか？",
        right: r.slider.label, wrong: others.slice(0, 3).map(o => o.slider.label),
        answer: "" + quote(r.slider.label) + "：" + show(r.from, r.slider) + " から " + show(r.to, r.slider) + "、" + quote(r.readout.label) + "はずっと " + show(r.first, r.readout) + "。ほかのどれかを動かすと、いっしょに変わります。"
      });
    });
    /* 轉折 */
    ins.relations.filter(r => plain(r) && r.direction === "peak" && r.relative > 0.12).slice(0, 2).forEach(r => {
      const pts = []; for (let i = 0; i <= 12; i += 1) { put(r.slider, r.from + (r.to - r.from) * i / 12); pts.push([r.slider.read(), value(r.readout)]); }
      put(r.slider, base[sliders.indexOf(r.slider)]);
      if (pts.some(p => p[1] == null)) return;
      const ys = pts.map(p => p[1]), span = Math.max(...ys) - Math.min(...ys), turns = [];
      for (let i = 1, dir = 0; i < ys.length; i += 1) { const d = ys[i] - ys[i - 1]; if (Math.abs(d) < span * 0.015) continue; const s = Math.sign(d); if (s !== dir) { turns.push(s); dir = s; } }
      // 一路平平的、只在一個點突然變（輸送帶和物體同速的那一刻摩擦力是零）不算轉折，問「先變大再變小」會誤導
      const moving = ys.filter((y, i) => i && Math.abs(y - ys[i - 1]) >= span * 0.015).length;
      if (turns.length !== 2 || moving < 5) return;
      // 十三個點只夠看走勢；最高點落在哪裡，再到那附近細量一次
      const top = turns[0] > 0, i = ys.indexOf(top ? Math.max(...ys) : Math.min(...ys)), a = pts[Math.max(0, i - 1)][0], b = pts[Math.min(12, i + 1)][0];
      let m = pts[i];
      for (let k = 0; k <= 24; k += 1) { put(r.slider, a + (b - a) * k / 24); const y = value(r.readout); if (y != null && (top ? y > m[1] : y < m[1])) m = [r.slider.read(), y]; }
      put(r.slider, base[sliders.indexOf(r.slider)]);
      ask("turn", {
        rel: r, weight: 5, from: r.from, to: r.to,
        prompt: "" + quote(r.slider.label) + "：" + show(r.from, r.slider) + " から " + show(r.to, r.slider) + "、" + quote(r.readout.label) + "はどう変わりますか？",
        right: top ? "大きくなってから小さくなる" : "小さくなってから大きくなる", wrong: ["ずっと大きくなる", "ずっと小さくなる", top ? "小さくなってから大きくなる" : "大きくなってから小さくなる"],
        answer: "" + quote(r.slider.label) + "が " + show(m[0], r.slider) + " のあたりで最も" + (top ? "大きく" : "小さく") + "、" + quote(r.readout.label) + "が " + show(m[1], r.readout) + "。"
      });
    });
    /* 挑一個 */
    sliders.forEach(s => {
      const list = ins.relations.filter(r => r.slider === s && plain(r) && (r.direction === "flat" || r.relative > 0.08));
      [["down", "小さくなる"], ["up", "大きくなる"], ["flat", "まったく変わらない"]].some(([dir, word]) => {
        const hit = list.filter(r => r.direction === dir), other = list.filter(r => r.direction !== dir && r.direction !== "clamped" && r.direction !== "peak");
        if (hit.length !== 1 || other.length < 2) return false;
        const r = hit[0];
        ask("pick", {
          rel: r, weight: 2, from: r.from, to: r.to,
          prompt: "変えるのは" + quote(s.label) + "だけです。大きくすると、次のどの値が" + word + "？",
          right: r.readout.label, wrong: other.slice(0, 3).map(o => o.readout.label),
          answer: quote(r.readout.label) + (dir === "flat" ? "はずっと " + show(r.first, r.readout) : "：" + show(r.first, r.readout) + " → " + show(r.last, r.readout)) + "。"
        });
        return true;
      });
    });
    /* 變大還是變小：前面幾種湊不滿時才用，而且不重複「先猜」問過的那一組 */
    ins.relations.filter(r => plain(r) && r !== ins.primary && /up|down/.test(r.direction) && r.relative > 0.15).sort((a, b) => (b.direction === "down") - (a.direction === "down") || b.relative - a.relative).slice(0, 2).forEach(r => ask("way", {
      rel: r, weight: 0, from: r.from, to: r.to,
      prompt: "" + quote(r.slider.label) + "を大きくします。ほかはそのままで、" + quote(r.readout.label) + "はどう変わりますか？",
      right: r.direction === "up" ? "大きくなる" : "小さくなる", wrong: [r.direction === "up" ? "小さくなる" : "大きくなる", "変わらない", "大きくなってから小さくなる"],
      answer: quote(r.readout.label) + "：" + show(r.first, r.readout) + " → " + show(r.last, r.readout) + "。"
    }));

    for (let pass = 0; pass < 2; pass += 1) sliders.forEach((s, i) => s.write(base[i]));
    api.rerender();
    return choose(out);
  }

  /* 挑三題：種類盡量不同，也盡量不要三題都問同一個讀數 */
  function choose(all) {
    const picked = [], used = new Set();
    while (picked.length < 3 && all.length) {
      const cost = q => q.weight - picked.filter(p => p.kind === q.kind).length * 5 - picked.filter(p => p.rel.readout === q.rel.readout).length - picked.filter(p => p.rel.slider === q.rel.slider).length * 1.5;
      all.sort((a, b) => cost(b) - cost(a));
      const q = all.shift(), key = q.rel.slider.label + "|" + q.rel.readout.label;
      if (used.has(key) || new Set(q.wrong.concat(q.right)).size < q.wrong.length + 1) continue;
      used.add(key); picked.push(q);
    }
    return picked;
  }

  /* 滑桿真的拉一次：從 a 到 b，約 1.4 秒 */
  function sweep(context, s, a, b) {
    const deck = context.root.querySelector(".sim-control-deck"), t0 = performance.now(); if (deck) deck.classList.add("show-rest");
    const tick = now => {
      if (!context.root.isConnected) return;
      const k = Math.min(1, Math.max(0, (now - t0 - 350) / 1100)), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      s.write(a + (b - a) * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    s.write(a); requestAnimationFrame(tick);
  }

  PL._quiz = (context, api, ins) => { try { return measure(context, api, ins); } catch (e) { console.warn("測定の問題を作れません", e); return []; } };
  let current = null;
  PL._hooks.onBuilt(context => { current = context; if (context.dispose) context.dispose(() => { if (current === context) current = null; }); });
  /* app.js 要題目時呼叫：選項順序照實驗名稱固定，存下來的答案才對得上 */
  PL.quiz = id => {
    const ctx = current, list = ctx && ctx.id === id && ctx.insight && ctx.insight.quiz || [];
    return list.map((q, n) => {
      const seed = seedOf(id + n), at = seed % (q.wrong.length + 1), options = q.wrong.slice(); options.splice(at, 0, q.right);
      return {
        measured: true, type: "測って答える問題", weight: q.weight, prompt: q.prompt, options, correct: at,
        hint: "わからないときは実験台で試せます。動かすのは" + quote(q.rel.slider.label) + "だけ、見るのは" + quote(q.rel.readout.label) + "。",
        answer: q.answer, run: () => { if (ctx.modes && ctx.modes.away()) ctx.modes.home(); sweep(ctx, q.rel.slider, q.from, q.to); }
      };
    });
  };
})();
