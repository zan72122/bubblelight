# ふうっと灯る、シャボン玉のあかり便

夕暮れの塔の上から、人間のプリンセスが髪で編んだ輪でシャボン玉を吹き、夕日の光を吸った玉を暗い王国へ届けて灯りを配るゲーム。5歳児向け、文字に頼らない、タップと長押しとドラッグだけ。

## シーン

- シーンA 塔と王国(夕→夜): 玉を家の上で割ると窓が灯り、灯りが通りごとに広がる(王国は全361軒)
- シーンB 冬の朝の凍るシャボン玉: 玉が凍って結晶が広がり、凍った玉は雪に降り積もる。凍った川では滑る
- シーンC 王国のお祭りと大きな玉: 町の玉が合体して大きな玉になり、広場の上で割ると光の粉が町に降る。子どものお返し(手紙)が壁の飾りになる

シーン切替は goScene("tower" / "winter" / "festival")、画面上のランタンからも切り替わる。

## 続く遊び（拡充）

遊んだ結果は localStorage（キー akari-memory-v1）に残り、次に開いた時の景色を変える。詳細は EXPANSION_RESULT.md。

- 灯した家は再訪時に塔のふもとから波のように灯り直す。全361軒そろうと王国がお礼をし、夜空に6枚の星座を描く遊びが開く
- 子どもが吹き返す玉の花のつぼみを受け取ると、塔のつたに花が咲く
- 冬に積もった玉は次の冬も残り、橋をくぐった玉は塔の川の氷灯籠になる（タップで暗い家へ炎を運ぶ）
- 祭りの手紙は次の祭りでも壁に並び、花火の回数だけ塔の川に飾り綱が増える

## ビルドと検証

- `./build.sh` — g++ の bake でライティングを焼き込み、src/ と vendor/three.module.min.js を単一ファイル `dist/index.html` に生成する
- `node shoot.mjs` — Playwright(Chromium)で実画面を撮影し、エラー・外部リクエスト・基本動作を検証する(node_modules は ~/workspace/wp-tools/node_modules を参照し、無ければ通常の require('playwright'))。拡充の試験は `--memory`(保存と再訪、壊れた保存)・`--complete`(全灯の祝いと星座)・`--chain`(冬・祭り→塔の連鎖)

## 主なファイル

- `src/` — engine / memory / princess / kingdom / bubbles / frost / winter / fair / festival / chronicle / sky / game、page.html、C++ bake(bake.cpp)。memory は保存、chronicle はシーンをまたぐ蓄積と連鎖、sky は祝いと星座
- `TECH.md` — 技術条件の正本(真の3Dのみ、HDR/GI、C++ 焼き込み)
- `BRIEF.md / BRIEF_B.md / BRIEF_C.md` — 各シーンの制作ブリーフ
- `EXPANSION.md` / `EXPANSION_RESULT.md` — ゲーム内容の拡充ブリーフと、その結果(遊びごとに何が残り次をどう変えるか)
- `PROGRESS.md / REPORT.md / RESEARCH.md` — 制作経緯と検証記録
- `reference/benchmark_*.jpg` — 各シーンの原画(画質の物差し)

検証フック: `window.__akari = { state(), blow(holdMs), pop(index), goScene(name), save(), memory() }`。save() は記憶を即時に書き込み、memory() は保存される内容を返す。

注: プリンセスの造形(src/princess.js)はシーンA第11周で確定済みで凍結されている。顔の勉強用参照画像(reference/facestudy/)はローカルにのみあり、このリポジトリには含めない。
