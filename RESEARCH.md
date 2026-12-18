# シーンAの調査記録

制作前に Web 検索で以下を確認した。構図と人物の表情、金と青の配色は支給原画 reference/benchmark_close.jpg による。写真の貼り込みや外部アセットの読み込みは行わない。

- [OpenStax, Thin Film Interference](https://openstax.org/books/college-physics/pages/27-7-thin-film-interference) と [Soapbubble.dk の色と膜厚](https://soapbubble.dk/en/articles/thin-film-interference)。反射の片側に位相反転があり、薄い極限で反射光が打ち消し合う。球面の視線角から屈折角を求め、往復光路差と可視光の波長別に強度を計算する。
- [Soapbubble.dk, Why use soap](https://www.soapbubble.dk/en/articles/why-use-soap)。重力により上部が先に薄くなる。寿命に合わせて上から膜厚を減らす。金、銀、色抜けの視認性を優先し、薄い領域の反射と彩度は演出として補正する。
- [顔貌計測の研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC6066709/)。鼻根・鼻尖・鼻下から唇、顎への横顔の角度と突出量を別々に扱う。特定集団の平均値は転用せず、原画の伏し目を再現するため眼窩と頬の起伏も与える。
- [Pixar, Importance Sampling of Reflections from Hair Fibers](https://graphics.pixar.com/library/ImportanceSamplingHair/paper.pdf)。繊維方向と反射経路に依存する輝きに注目。完全な散乱モデルは使わず、束の上に沿う細い毛と逆光のハイライトで近似する。
- [Met, Bare Witness, p.31](https://resources.metmuseum.org/resources/metpublications/pdf/Bare_Witness.pdf#page=31)。Vionnet の絹シフォンとラインストーンの刺繍、放射状に集まるひだを参考に、袖口に集まる波形と粒状の装飾を設計。
- [UNESCO, Český Krumlov](https://whc.unesco.org/en/list/617/)。川の蛇行と斜面上の城が都市の景観を決めている。水面を抜けとして残し、城を高台に、街路を両岸に配する。[Kinderdijk](https://whc.unesco.org/en/list/818) の円形煉瓦風車を参考に、円錐台と回転する帆を組む。
- [Atmospheric Optics, Sky Pools](https://www.atoptics.co.uk/blog/opod-sky-pools/)。うねった水面に空が局所的に反射し、遠い光源は光の道を作る。川の細かい波で暖色の反射を途切れさせる。
- [Three.js PMREMGenerator](https://archive.threejs.org/docs/api/en/extras/PMREMGenerator.html) と [Color Management](https://threejs.org/manual/pages/color-management.html)。同梱版は r160。空のシーンを fromScene に渡して粗さに対応した環境光を用意する。HDR 描画と滲みは線形空間で合成し、最後に ACES と出力色空間への変換を行う。

髪を編んで吹く仕組み、魔法の光粉、城の意匠、子どもの衣装、塔のランタンと草花は原画または創作による。時間、風向き、点灯の連鎖は遊びのための設定。

### 追加 PDCA 1

- [NVIDIA GPU Gems 16](https://developer.nvidia.com/gpugems/gpugems/part-iii-materials/chapter-16-real-time-approximations-subsurface-scattering) の散乱の近似を参照。肌で明暗の境界を広げ、赤みを残す。実際の皮下の光路を追う計算は省略した。
- [Epic Games の人物表現資料](https://dev.epicgames.com/documentation/en-us/unreal-engine/photorealistic-character?application_version=4.27) から、肌の反射と細部を分けること、毛流れに沿った反射を参考にした。毛の形は断面を持つ曲線で作る。
- [プラハ市観光局のカレル橋](https://prague.eu/en/objevujte/charles-bridge-karluv-most/) と [NASA のプラハ夜景](https://science.nasa.gov/earth/earth-observatory/prague-at-night-151557/) を参照。橋上の局所光と市街の街灯の集まりを意識して常夜灯と家ごとの光量を調整。塔の獣の造形と子どもの仕草は原画を手がかりにした創作。

### 追加 PDCA 2

- [Disney Research, High-Quality Capture of Eyes](https://la.disneyresearch.com/wp-content/uploads/High-Quality-Capture-of-Eyes-Pub-Paper.pdf) で角膜・虹彩・白目の構造を確認。眼球の曲率、虹彩の放射状の色むら、角膜の反射、上下のまぶたの動きを分けて設計する。形状と配色は支給原画を参照。
- [GPU Gems 2, Hair Animation and Rendering in the Nalu Demo](https://developer.nvidia.com/gpugems/gpugems2/part-iii-high-quality-rendering/chapter-23-hair-animation-and-rendering-nalu-demo) のガイド曲線と自己遮蔽、接線方向の反射を参照。断面を持つ髪を複数の太さで生成し、反射と束の落とす影を分ける。
- [LearnOpenGL, SSAO](https://learnopengl.com/Advanced-Lighting/SSAO) の近傍の深度差から遮蔽を近似する考え方と範囲制限を参照。手・髪・襟などが接する場所の陰を補う。指のポーズ、建物と山の造形、子どもの演技は原画と創作による。

### 追加 PDCA 3

- [GPU Gems 3 第14章](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin) の皮膚表面の反射と内部で拡散する成分の分離を参照。頬、鼻先、唇で反射の強さと幅を変え、血色の分布に細かい光沢とは別の空間スケールを使う。
- [AMD TressFX の毛髪シェーダー](https://github.com/GPUOpen-Effects/TressFX/blob/master/src/Shaders/TressFXRendering.hlsl) の画素に占める毛の幅と被覆率の関係を参照。細い毛の断面と濃さを分け、先端の輝きが途切れるのを抑える。ライブラリは使用しない。顔の比率、毛束の経路、街の意匠、演技のタイミングは支給原画と創作による。

### 追加 PDCA 4

- [Donner ほかの皮膚反射モデル](https://gfx.cs.princeton.edu/pubs/Donner_2008_ALH/donner08hskin.pdf) と [Weyrich ほかの顔面反射の計測](https://graphics.ucsd.edu/~henrik/papers/skin-analysis/) を参照。色素と血色の分布、表面の反射を別々に扱う。顔の立体座標をもとに異なる大きさの色むら、凹凸、滑らかな光沢の分布を作る。計測データや肌の画像は使用していない。
- [Xgen Hair Groom 制作例](https://www.artstation.com/artwork/AreAZz) では短い生え際の毛と遊び毛を分けている。分け目で立ち上がる毛と額に沿う毛を別々に造形する際に参照。髪の経路、骨格、衣装、街の意匠、演技は支給原画と創作による。

### 追加 PDCA 5

- [StatPearls, Anatomy, Head and Neck: Eyelid](https://www.ncbi.nlm.nih.gov/books/NBK482304/) と [Elsevier, Eyelashes](https://www.elsevier.com/resources/anatomy/eye-accessory-visual-structures/eyelids/eyelashes/15653) で、まつ毛が複数列に生え、鼻側の端には生えないことを確認。上まぶたの厚みに沿って毛根をずらし、目頭は空ける。毛の長さと束の分布、演技の間、建物の細部は原画と創作による。肌の散乱と髪の反射の設計は第 2～4 周の資料も引き続き参照した。

### 追加 PDCA 6

- [Epic Games の表情資料](https://dev.epicgames.com/documentation/en-us/metahuman/expressions-for-likeness-calibration) と [口すぼめの制御](https://dev.epicgames.com/documentation/metahuman/mh-standards-docs/mouthLipsPurseDR) を参照。唇の左右の幅を詰める動き、前へ出す動き、開口と顎の下がり方を分けて設計した。顔の比率、口の断面、喉と表情の動きは原画と創作による。
- [Lokovic と Veach の Deep Shadow Maps](https://graphics.stanford.edu/papers/deepshadows/) を参照。光源との間の毛髪が増えるほど届く光が減るという考え方を使う。実装は原論文のシャドウマップを使わず、静止姿勢の毛束の密度をもとに近似する。

### 追加 PDCA 7

- [下まぶたと頬の境界の解剖資料](https://pubmed.ncbi.nlm.nih.gov/19337101/) と [鼻側から下まぶたへ続く溝の解説](https://pmc.ncbi.nlm.nih.gov/articles/PMC2884834/) を参照。下まぶたの薄い皮膚と頬の厚みの移行を観察し、目頭から外下方へ浅いくぼみを作り、その下に頬の頂点を置く。
- [Blender Manual の Interpolate Hair Curves](https://docs.blender.org/manual/en/dev/modeling/geometry_nodes/hair/generation/interpolate_hair_curves.html) を参照。近くのガイド曲線の間を補間して細い毛を作る考え方を、肩で合流して再び離れる毛の経路に使用。人物の比率、顎と首の断面、光の配分、各曲線の配置は支給原画と創作による。

### 追加 PDCA 8

- [Epic Games の頬を膨らませる制御](https://dev.epicgames.com/documentation/metahuman/mh-standards-docs/mouthCheekBlowR) と [表情の資料](https://dev.epicgames.com/documentation/en-us/metahuman/expressions-for-likeness-calibration) を参照。口をすぼめる動き、頬を膨らませる動き、目の開き方を別々に作り、息を送る演技の中で時間差をつける。連動の程度とタイミングは創作による。
- [Proko の肘を曲げたときの布の圧縮](https://www.proko.com/course-lesson/intro-to-compression-half-lock-folds) と [折り返す袖の作画例](https://gvaat.com/blog/how-to-draw-folds-in-clothing-and-fabric-a-step-by-step-tutorial/) を参照。肘の内側に短い折り返しを集め、外側は長いひだを残す。欄干に当たる布の変形と輪の支え方は支給原画を基に設計。
- [London Museum 所蔵の子どもの編み上げ靴](https://www.londonmuseum.org.uk/collections/v/object-32689/shoe-ankle-boot/) と [ボタン留めの短靴](https://www.londonmuseum.org.uk/collections/v/object-784571/childs-boot-childs-ankle-boot/) を参照。足首を覆う革、足先で広がる底、甲の留め具に分けて造形する。子どもの顔つき、服の配色と身振りは支給原画と創作による。

### 追加 PDCA 9

- [Proko の目の構造](https://www.proko.com/course-lesson/how-to-draw-eyes-anatomy-and-structure) と [Jeff Searle の眼球とまぶたの観察](https://jeffsearle.blogspot.com/2015/09/drawing-eye.html) を参照。目頭と目尻で上下の曲率を変え、球面から上まぶたの厚みへ連続させる。視線の上下に応じてかぶさり方も変える。
- [Proko の鼻の構造](https://www.proko.com/course-lesson/how-to-draw-a-nose-anatomy-and-structure) と [Envato の鼻の下面と人中の作画資料](https://design.tutsplus.com/tutorials/how-to-draw-a-nose--cms-30840) を参照。鼻先の丸み、小鼻、鼻柱を分けて、上唇の山までの起伏を設計する。
- [GVAAT の布の張力と重力の作例](https://gvaat.com/blog/how-to-draw-folds-in-clothing-and-fabric-a-step-by-step-tutorial/) を再参照。肩の荷重を受ける位置からひだを垂らし、肘で集める。各部の比率や動き、材質の数値は原画を見ながら独自に調整する。
- 髪と膜は初回に参照した Pixar の毛髪反射と OpenStax の薄膜干渉に基づく既存の計算を利用した。髪の曲線、膜の反射が途切れる位置や色、子どもの指や口の動きは、原画と撮影した画面を元に創作した。

### 追加 PDCA 10

- [NVIDIA GPU Gems 3 第14章](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin) の皮膚表面の反射と内部で広がる光の区別を参照。表面の細かな起伏は光沢に使い、広い範囲で平均した法線は空と下方から戻る光に使った。資料の散乱計算全体を実装したものではない。
- [Blender Manual の Clump Hair Curves](https://docs.blender.org/manual/en/3.6/modeling/geometry_nodes/hair/guides/clump_hair_curves.html) で、中心のガイドに複数の毛を沿わせる考え方を確認。編み込みを構成する3本のガイドと、その周りから部分的に抜ける細い毛に使った。断面の8の字と各束の緩みは独自に設計した。
- [Artists Network の子どもの全身作画](https://www.artistsnetwork.com/art-mediums/drawing/figure-drawing-how-to-draw-a-child/) を参照。頭と体の相対的な長さ、頭部の大きさに対する肩幅を見直し、見上げた時に首が襟から出るように調整した。3人の身長や年齢の設定、顔の形や服のしわは創作。
- [Historic England の屋根窓の構造と実例](https://historicengland.org.uk/images-books/publications/eehb-insulating-dormer-windows/heag082-dormer-windows/#page=7) で幅の広い窓と切妻の窓を参照。屋根から突き出す左右の壁、窓枠、片流れと切妻をメッシュで構成した。
- 顔の向きと各部の比率、輪に触れる指の造形と動き、反射に使ったランタンの位置や光量は支給原画と制作中の実画面を見ながら決めた。

### 追加 PDCA 11

- [Proko の頭を異なる角度から描く手順](https://www.proko.com/course-lesson/how-to-draw-the-head-from-any-angle) の、生え際・眉・鼻の下・顎を区切りにし、耳に対する眉の位置で傾きを確かめる方法を参照。正面と真横で配置を確認した後、プレイ中の耳と顎を基準に原画の顔と並べた。三等分は目安として扱い、原画との見た目の比較から目・頬の高さ、眉尻にかかる髪、首に戻る顎の曲線を調整した。モデル各部の寸法、髪の経路、肌に戻る光の量は制作上の判断。

### 追加 PDCA 12

- 依頼者提供の reference/facestudy/ の close と wide を、calm、blow、gaze、smile、closed の5組で比較した。近接で眉頭から鼻筋への影、下まぶたの厚み、小鼻の暗部の幅、口角のくぼみを見た。引きでは耳と目の高さ、額の見える範囲、顎と首の分かれ方を見た。calm の口の開き、smile の歯の露出は近接と引きでも異なる。吹く時の口角の寄りと笑う時の頬の上がりを優先し、位置や光量はシーンの視点と照明に合わせて決めた。画像は比較専用で、ゲームには埋め込んでいない。
- [Proko の目の作画手順](https://www.proko.com/course-lesson/how-to-draw-an-eye-step-by-step) の眼窩を大きく捉えて眉、鼻の側面、まぶたの位置関係を確かめる手順を参照。伏し目から開く際の上まぶたの曲率、下まぶたの縁と頬の間の陰影をセットで見直した。
- [Proko の唇の立体構造](https://www.proko.com/course-lesson/how-to-draw-lips-anatomy-and-structure) の、歯列に沿う口元の丸みと唇のふくらみの重なり、口角に筋肉が集まる部分を参照。中央から口角へ向かって前への張り出しを減らし、上唇中央と下唇左右の起伏を分けた。吹く、緩める、微笑む際の移動量は実画面を見て調整した。

## シーンB　冬の朝の凍るシャボン玉

- [How soap bubbles freeze, Nature Communications](https://www.nature.com/articles/s41467-019-10021-6) では、冷たい面から広がる凍結前線と、条件によって膜の上に小さな氷晶が運ばれる現象が観察されている。ゲームでは縁からの成長をゆっくり見せ、別の場所にも時間をずらして小さな結晶を出す。空中の玉の凍結時間、降下、割れずに転がる性質は演出上の設定。
- [Caltech の雪結晶分類](https://www.its.caltech.edu/~atomic/snowcrystals/class/class-old.htm) のシダ状の樹枝結晶を枝数と分岐角の参考にする。幹から伸びた側枝がさらに分かれる形を球面に沿わせる。[Met Office の霜の解説](https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/frost-and-ice) にある羽毛状の白い霜は、手すりの縁と毛先に細かく付く白い反射に使う。
- [NSIDC の雪の光学](https://nsidc.org/learn/parts-cryosphere/snow/science-snow) と [NASA のバイカル湖の観測](https://science.nasa.gov/earth/earth-observatory/melting-ice-on-lake-baikal-83646/) を確認。表面の雪には広い波長にわたる反射、厚い氷には青みを使う。NASA の写真の強い反射は開水面にある。凍った川で金色の反射を見せる範囲は原画を基準にする。
- [Met のベルベット資料](https://www.metmuseum.org/it/essays/renaissance-velvet-textiles) は切ったパイルの色の深さと、折り目や光の角度で変わる光沢について説明している。[同館の四季の衣装資料](https://resources.metmuseum.org/resources/metpublications/pdf/The_Four_Seasons.pdf#page=18) には青い布とベルベットに毛皮をあしらった冬服の記載もある。袖の谷は紺に沈め、ひだの外側に青い光沢を置く。襟と袖口の毛の方向は原画から設計。
- [米国気象局の蒸気霧の説明](https://forecast.weather.gov/glossary.php?word=steam+fog) から、湿った空気が冷たい空気に混ざる範囲に白い濃淡を作る。息と煙突の煙の流れ、雪の舞い方、建物と木の配置は原画とシーンAをもとにした創作。原画はゲームに収録しない。

## シーンC　王国のお祭りと大きな玉

- [ニュルンベルク市の市場の紹介](https://www.christkindlesmarkt.de/der-markt) では広場に木の小屋が並び、赤白の布屋根が目印になっている。広場の輪郭を木柱と縞屋根で囲み、中央は空ける。屋台、王国の服装、灯具の意匠、噴水と塔は原画からの創作。湯気はBで参照した蒸気霧をもとに暖色の照り返しを加える。
- [Merging of soap bubbles and why surfactant matters](https://arxiv.org/abs/1911.03175) と [マクデブルク大学の解説](https://www.soft-matter.ovgu.de/softmatter_media/Projekte%2BMitarbeiter/Patricia%2BESF/Coalescence%2Bof%2Bbubbles%2Bin%2Bair%2Band%2Bnon_Newtonian%2Bfluids-p-1264.pdf) で接触部から液膜の橋が広がる様子を確認。実際には間に共有膜が残る。ここでは接合を遅く見せ、そのまま一つの球へ丸まる魔法として演出する。膜色はAの光路差計算を継承する。
- [日本煙火協会「花火入門」割物の基本的な玉名](https://www.hanabi-jpa.jp/booklet2016/pdf/hanabi_booklet_h28.pdf#page=15) の菊の放射状の尾と、冠菊の開いた後で垂れる星を参考に、先端に明るい粒を置き、後ろの細かな光に時間差をつける。光粉が町を照らす仕組み、手紙、玉を集めるときの軌道や光量は創作。夜空と月の配置は支給原画による。

## 拡充　あかりのたからもの

- 今回の拡充では外部の資料を新しく調べていない。夜の星と王冠の星座、目を覚ます月、色あかりの7色、18種のおまもり(星・花・ハート・三日月・ベル・小鳥、雪の結晶・雪だるま・ミトン・もみの木・雪うさぎ・氷の宝石、りんご飴・団子・提灯・風車・金魚・太鼓)、空のモビール、川を流れる灯り、流れ星は、どれも想像で形と動きを決めた。実物の寸法や意匠には当たっていない。
- 夜の完成で上がる花火は、シーンCで日本煙火協会の資料を参考に作った花火をそのまま使っている。窓の色の塗り替えと、灯りが粒になって空へ昇る演出は創作。
