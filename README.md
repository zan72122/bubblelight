# ふうっと灯る、シャボン玉のあかり便

夕暮れの塔の上から、人間のプリンセスが髪で編んだ輪でシャボン玉を吹き、夕日の光を吸った玉を暗い王国へ届けて灯りを配るゲーム。5歳児向け、文字に頼らない、タップと長押しとドラッグだけ。

## シーン

- シーンA 塔と王国(夕→夜): 玉を家の上で割ると窓が灯り、灯りが通りごとに広がる(王国は全361軒)
- シーンB 冬の朝の凍るシャボン玉: 玉が凍って結晶が広がり、凍った玉は雪に降り積もる。凍った川では滑る
- シーンC 王国のお祭りと大きな玉: 町の玉が合体して大きな玉になり、広場の上で割ると光の粉が町に降る。子どものお返し(手紙)が壁の飾りになる

シーン切替は goScene("tower" / "winter" / "festival")、画面上のランタンからも切り替わる。

## 続けて遊ぶ仕組み(拡充)

- 保存: 灯した家、窓の色、夜の数、おまもり、氷の玉、手紙などを localStorage に残す。次に開くと前のまま始まる
- 夜のくり返し: 361軒を灯しきると花火が上がって夜の星が1つ生まれる。月を2回タップすると灯りが空へ昇り、新しい夕方が始まる
- 色あかり: 夜を1つ終えるたびに玉の色が1つ増える。星をタップして色を選び、色の玉で窓を塗る。7夜で星が王冠の星座になる
- おまもり: 配達・着地・光の雨の回数に応じて、お返しの玉に入って届く立体の飾り。季節ごとに6種、空のモビールに掛かる
- つながり: 冬に橋をくぐった氷の玉は夕方と祭りの川を流れる灯りに、祭りの光の雨は塔の夜空の流れ星になる

くわしくは EXPANSION_RESULT.md。URL の末尾に `#reset` を付けて開くと保存を消して初回から始まる。

## ビルドと検証

- `./build.sh` — g++ の bake でライティングを焼き込み、src/ と vendor/three.module.min.js を単一ファイル `dist/index.html` に生成する
- `node shoot.mjs` — Playwright(Chromium)で実画面を撮影し、エラー・外部リクエスト・基本動作を検証する(node_modules は ~/workspace/wp-tools/node_modules を参照し、無ければグローバル導入の playwright を使う)
- `./shoot-all.sh [並列数]` — 全22試験(既存17 + 拡充の --keep / --night / --crown / --winter-keep / --festival-keep)をまとめて実行し、shots/logs/summary.txt に結果を出す

## 主なファイル

- `src/` — engine / save / princess / kingdom / bubbles / frost / winter / fair / festival / treasure / game、page.html、C++ bake(bake.cpp)。save は保存と読み込み、treasure は夜・星・月・色あかり・おまもり・シーン間のつながり
- `TECH.md` — 技術条件の正本(真の3Dのみ、HDR/GI、C++ 焼き込み)
- `BRIEF.md / BRIEF_B.md / BRIEF_C.md` — 各シーンの制作ブリーフ
- `EXPANSION.md` — ゲーム内容の拡充ブリーフ
- `EXPANSION_RESULT.md` — 拡充で増やした遊びと、遊びごとに「何が残り、次をどう変えるか」。画面写真は `expansion/`
- `PROGRESS.md / REPORT.md / RESEARCH.md` — 制作経緯と検証記録
- `reference/benchmark_*.jpg` — 各シーンの原画(画質の物差し)

検証フック: `window.__akari = { state(), blow(holdMs), pop(index), goScene(name) }`。拡充で `zoom(x, y, k)`(一部を拡大して撮る)、`save()`(すぐ保存して文字列を返す)、`progress()`(保存される進行)を足した。

注: プリンセスの造形(src/princess.js)はシーンA第11周で確定済みで凍結されている。顔の勉強用参照画像(reference/facestudy/)はローカルにのみあり、このリポジトリには含めない。
