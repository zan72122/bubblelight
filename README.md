# ふうっと灯る、シャボン玉のあかり便

夕暮れの塔の上から、人間のプリンセスが髪で編んだ輪でシャボン玉を吹き、夕日の光を吸った玉を暗い王国へ届けて灯りを配るゲーム。5歳児向け、文字に頼らない、タップと長押しとドラッグだけ。

## シーン

- シーンA 塔と王国(夕→夜): 玉を家の上で割ると窓が灯り、灯りが通りごとに広がる(王国は全361軒)
- シーンB 冬の朝の凍るシャボン玉: 玉が凍って結晶が広がり、凍った玉は雪に降り積もる。凍った川では滑る
- シーンC 王国のお祭りと大きな玉: 町の玉が合体して大きな玉になり、広場の上で割ると光の粉が町に降る。子どものお返し(手紙)が壁の飾りになる

シーン切替は goScene("tower" / "winter" / "festival")、画面上のランタンからも切り替わる。

## ビルドと検証

- `./build.sh` — g++ の bake でライティングを焼き込み、src/ と vendor/three.module.min.js を単一ファイル `dist/index.html` に生成する
- `node shoot.mjs` — Playwright(Chromium)で実画面を撮影し、エラー・外部リクエスト・基本動作を検証する(node_modules は ~/workspace/wp-tools/node_modules を参照)

## 主なファイル

- `src/` — engine / princess / kingdom / bubbles / frost / winter / fair / festival / game、page.html、C++ bake(bake.cpp)
- `TECH.md` — 技術条件の正本(真の3Dのみ、HDR/GI、C++ 焼き込み)
- `BRIEF.md / BRIEF_B.md / BRIEF_C.md` — 各シーンの制作ブリーフ
- `EXPANSION.md` — ゲーム内容の拡充ブリーフ(今回の作業)
- `PROGRESS.md / REPORT.md / RESEARCH.md` — 制作経緯と検証記録
- `reference/benchmark_*.jpg` — 各シーンの原画(画質の物差し)

検証フック: `window.__akari = { state(), blow(holdMs), pop(index), goScene(name) }`。

注: プリンセスの造形(src/princess.js)はシーンA第11周で確定済みで凍結されている。顔の勉強用参照画像(reference/facestudy/)はローカルにのみあり、このリポジトリには含めない。
