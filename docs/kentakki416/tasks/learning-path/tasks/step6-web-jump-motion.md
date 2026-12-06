# step6: ジャンプの演出（M2-6）

> **O17 による書き直し（2026-12-05、M0-7・エンジニア M）**：ルミのジャンプと蛍籠の動きの部分を 2D（部品に分けた SVG・CSS・Web Animations）に書き直した（`relaunch/decisions.md` の O17・D67・D74）。3D から書き出したスプライトシート・コマ送り・WebP の記述は外した。マスの色・点線・演出待ちの状態・記録は前のまま。

> **M2-6b で変えたこと（`relaunch/decisions.md` の D94 (6)・D100 (3)・D89 (2)。形は `relaunch/design/learning-path-motion.md` の「ユニットの帯を上に留める」「ユニットを終えたとき」「報酬のマス」）**：この設計書の下の `PathUnitHeader`（帯だけで進みと完了を見せる）、`use-jump-celebration.ts` の終わり（ユニットを終えたらルミを `celebrate` のまま残す）、`PathTile` の報酬のマスの ✓（右上）、`PathBoard` の現在地へのスクロールの記述より、次を正とする。(a) **縮めた帯**（`PathUnitStickyBand`）：ユニットの帯の下端が縮めた帯の下端（640px 未満は上から 64 + 48 = 112px、以上は 16 + 52 = 68px）より上に出て、そのユニットの終わりがまだ縮めた帯より下にある間（`path-layout.ts` の `findStuckUnitKey`。スクロールと幅の変更のたびに測る）、1 行に縮めた帯をボードの列の上に留め、元の帯は不透明度 0 にする。デザインの「出す時」（帯の下端が上のバーの下端より上）より早めたのは、その間（375px で 56px）は帯の下の進捗バーと「文法ガイド」だけが覗き、#223 の切れた見た目が残るため。縮めた帯は高さ 0 の `sticky`（`top-16`、640px 以上 `top-4`、`z-25`）の下に重ね、`aria-hidden`、隠している間は `inert`、「文法ガイド」は `tabIndex={-1}`。進みの数（「1 / 5」）はバー（48px）の上に重ねる（横に並べると 375px で章の名前が 48px しか残らず、デザインの 80px に届かないため）。ユニットの完了の縁の光（`after:` の `shadow-glow-primary` を 600ms）・✓・進みは、元の帯と同じ時刻に縮めた帯でも出す。(b) **スクロール**：ボードの `section` に `--top-sticky-bar-h: 3.5rem`（640px 未満。AppShell の scroll-margin に足される）と `sm:**:scroll-mt-[4.5rem]` を付け、Tab で移った要素と、演出のときのルミの頭の上の空きに縮めた帯の分を足す。`calculateScrollTarget` に `stickyBand`・`unitHeader`・`maxScrollY` を足し、送った位置で帯が途中から切れるなら、帯を丸ごと隠す位置まで送る（縮めた帯が出る）。隠すとルミの頭が隠れるとき・ページの終わりで送れないときは丸ごと見える位置まで戻し、戻すとカードの下端（入らないときは主要ボタン）が下に出るときは切れたままにする（優先は D94 (1) (a) のまま、その下に足す）。640px 以上はボードの下に 112px（帯の高さ約 180px − 68px）を足す（下のタブが無く、1280×800 の 3・4 マス目ではページの終わりで止まって帯が切れたため）。(c) **喜ぶ絵の後**：ユニットを終えて止まったら、`celebrate` を着地から 2.4 秒（`CELEBRATE_HOLD_AFTER_LANDING_MS`）まで残し、開き直したときと同じ待機の絵（`settledLumiPose`。全部の章を終えたら `proud`、ほかは `idle` / `sleepy`）へ替える。替える前の絵を `PathLumi` の `fading` の層に重ね、Web Animations で 200ms で不透明度 0 にする（動きを減らす設定でも同じ）。待つ間も押せば飛ばし、すぐ替える（演出の途中で飛ばしたときも `celebrate` を残さない）。待機の絵は演出の初めから `preloadPoses` に入れて読む（動きを減らす設定でも）。記録（`acknowledgeAction`）は待たずに並べて送る。(d) **報酬のマスの ✓**：上面の籠の側の下の角（`bottom-2.5` と `left-2.5` / `right-2.5`）に置く

マスを終えてホームに戻ったとき、ルミが終えたマスから次のマスへ跳び、踏み切った瞬間に終えたマスが足元から黄緑に塗り替わる演出を作る（D9）。ルミは 2D の動く SVG（O17）で、`idle` と `jump` の 2 枚を重ね、踏み切り（160ms）と着地（680ms）で不透明度を切り替える。移動・弧・伸び縮み・影・2 枚の切り替えとマスの塗り替えは、960ms の 1 つの時計の Web Animations で動かし、羽ばたきは `jump` の SVG の中の CSS で動く。ユニットの最後のマス（報酬のマス）を終えたときは、M2-11 の 2D の蛍籠が開き（1.2 秒。O13）、籠の口からホタル（CSS の光の粒）が出て、ルミが喜び、見出しの帯のバーが 100% になる。演出が終わったら（飛ばしたときも）、見せたマスを api に記録し、同じ完了で 2 回演出しない。仕様は [README の「ジャンプの演出」](../README.md#ジャンプの演出)、時間・曲線・要素の分け方・keyframes の表・報酬のマスの並べ方は [learning-path-motion.md の「ジャンプの動き」](../../../relaunch/design/learning-path-motion.md#ジャンプの動き) と見本の `jump()`・`openCage()`（`relaunch/design/prototypes/lumi-2d/index.html`）が正本。

O16 でボードは文法の章の 1 本道になった（`relaunch/decisions.md` の D68）。跳ぶのは文法のマス（節の完了・章末テストの採点の後にホームに戻ったとき）だけで、読解の提出と単語帳の答えではマスが埋まらないので跳ばない（D69 (4)）。章末テストのマスがユニットの最後（報酬のマス。蛍籠）。M3-5（節の完了の区画）と M3-7b（文法の活動でマスを埋める）より先にこの step を作るときは、演出待ちのマスを SQL で作って録画してよい（D71 (2)。下の「動作確認」）。

**アニメーションは必須の機能で、静止画の差し替えだけの実装では完了にしない**（`decisions.md` の D44）。確かめ方は、本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を撮って PR に載せる（品質ゲートの D4）。相互レビューのエンジニアとディレクタも自分で起動して録画し、利用者として流れを通して使う（品質ゲートの H）。

step5 のボードは api の返す状態をそのまま描いている。この step では、演出待ちのマス（`pending_celebration_tile_keys`）を「まだ」に巻き戻した状態から描き始め、1 マスずつ進めて、最後に api の状態にそろえる。アプリで Three.js（WebGL）・Lottie・コマ送りの画像は使わない（O17・D38）。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [画面の状態](#画面の状態)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/` | Server（`(home)/page.tsx`）+ Client（`PathBoard`） | ジャンプの演出と、演出を見たことの記録 |

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/path` | ホームを描くとき（step5 のまま。`pending_celebration_tile_keys` を使う） | Server Component（`pathApi.get`） | 必須 |
| `POST /api/path/celebrations` | 演出が終わったとき・飛ばしたとき | Server Action（`acknowledgePathCelebrationsAction` → `pathApi.acknowledgeCelebrations`） | 必須 |

リクエストは step2 の `acknowledgePathCelebrationsRequestSchema`（`{ tile_keys: string[] }`、1〜50 個）。204 でボディは無い。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/path/jump-sequence.ts`（新規） | 演出の順番・巻き戻した状態・読み上げの文・籠の状態の純関数 |
| `apps/web/src/features/path/lumi-jump-keyframes.ts`（新規） | 跳ぶ向きと弧の高さ、960ms の時計の keyframes（移動・弧・伸び縮み・影・`idle` と `jump` の不透明度）の純関数 |
| `apps/web/src/components/features/path/jump-animation.ts`（新規） | Web Animations API で動かす処理（1 つの時計でルミの部品とマスの塗り・光の輪・点線を動かし、踏み切り・着地・終わりを知らせる。着地の光の粒・`jump` の絵と籠の動きの終わりを待つ・動きを減らすとき） |
| `apps/web/src/components/features/path/use-jump-celebration.ts`（新規） | 演出を順に進め、籠の状態を切り替え、飛ばす操作を受け、終わったら記録する hook |
| `apps/web/src/components/features/path/LightBurst.tsx`（新規） | CSS の光の粒（ホタル）。蛍籠と M2-10 の節目で使う |
| `apps/web/src/components/features/path/PathRewardCage.tsx` | 籠の状態を受け、籠の口から `LightBurst` を出す |
| `apps/web/src/components/features/path/PathBoard.tsx` | 演出の状態で描く。読み上げの領域。籠の状態。次の 1 マスのカードは api の現在地に出す |
| `apps/web/src/components/features/path/PathTile.tsx` | 塗りの層（`data-tile-part="light"`）と点灯中の文字の色 |
| `apps/web/src/components/features/path/PathConnectors.tsx` | 光る点線を、マスク（`data-connector-reveal`）で手前から見せる |
| `apps/web/src/components/features/path/PathLumi.tsx` | 影を動かす箱の中に移し、いちばん内側の箱（足元を支点）に `idle` と `jump` の 2 枚を重ねる。喜ぶ・見上げる絵を隠して先に読む |
| `apps/web/src/components/features/path/PathUnitHeader.tsx` | 完了の ✓ と、祝う間の縁の光 |
| `apps/web/src/components/features/path/FireflyCage.tsx` | 変えない（M2-11。`state` を `closed` → `opening` → `open` に切り替えるだけ） |
| `apps/web/src/components/ui/Lumi.tsx`・`lumi-poses.ts` | 変えない（M1-15 の `Lumi`〈`isAnimated`・`<picture>`〉と、`jump`・`celebrate`・`look-up-left`・`look-up-right`・`LUMI_GROUND_RATIO`） |
| `apps/web/src/libs/prefers-reduced-motion.ts` | step4 が作ったものを使う（変えない） |
| `apps/web/src/libs/sound-effects.ts` | `playTileLight`・`playLanding`（Web Audio の合成） |
| `apps/web/src/features/path/path.api.ts` | `pathApi.acknowledgeCelebrations` |
| `apps/web/src/app/(with-nav)/(home)/actions.ts`（新規） | `acknowledgePathCelebrationsAction` |
| `apps/web/src/app/(with-nav)/(home)/page.tsx` | 演出待ちのキーと Server Action をボードに渡す |
| `apps/web/test/features/path/jump-sequence.test.ts`・`lumi-jump-keyframes.test.ts`（新規） | テスト |
| `docs/screenshots/web-jump-motion/` | 画面録画（通常と reduced motion、375px と 1280px）と Performance の記録 |

使う素材（この step では作らない）：M1-14・M1-15 のルミの動く SVG（`apps/web/public/characters/lumi/lumi-idle-motion.svg`・`lumi-jump-motion.svg`・`lumi-celebrate-motion.svg`・`lumi-look-up-left-motion.svg`・`lumi-look-up-right-motion.svg`）と、動きを減らす設定で `<picture>` が選ぶ静止画（`lumi-{ポーズ}.svg`）、M2-11 の蛍籠（`FireflyCage`。ページに直接置く SVG と開く CSS）。`apps/web` の依存（`package.json`）は変えない。

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ジャンプ | `relaunch/design/prototypes/lumi-2d/index.html` の「ジャンプ」（`jump()`。`prototypes/lumi-2d/` で `python3 -m http.server` を起動して開く。`?only=jump&auto=jump` で繰り返す）と録画 `prototypes/lumi-2d/recordings/jump.mp4`・`jump-reduced.mp4` | 960ms の 1 つの時計（踏み切り 160ms = 0.1667、着地 680ms = 0.7083）、外側・弧・伸び縮み（足元 86.67% を支点）の入れ子の箱、`idle` と `jump` の 2 枚を同じ offset の段で切り替える、影、光の輪、光の粒、次のマスが沈む |
| マスの塗りと点線 | `relaunch/design/prototypes/index.html` の「学習パス」の「1 マス進む」（`advance()`・`emitBurst()`・`emitSparks()`。URL に `?slow=10` で 10 倍遅く見られる）と `relaunch/design/prototypes/screenshots/path-sequence.png` | 足元から塗り替わる、点線が手前から光る、4 コマ（前・踏み切り・飛んでいる途中・着地の後） |
| 蛍籠と最後のマス | `prototypes/lumi-2d/index.html` の「蛍籠」（`openCage()`。`?only=cage&auto=cage`）と録画 `prototypes/lumi-2d/recordings/cage.mp4`・`cage-reduced.mp4`、コマ `prototypes/lumi-2d/screenshots/cage-frames.png` | 籠は外側の奥、ルミは内側の手前。着地で `is-opening`、200ms 後に籠の口（viewBox の y = 66）からホタル、ルミは籠を見上げて 900ms で喜ぶ、1200ms で `is-open`。動きを減らす設定では `is-open` に 200ms で替え、ルミは `celebrate` だけ |

モックとの違い：

- 試作は「1 マス進む」「籠を開ける」のボタンで動かす。実装はホームを開いたときに、演出待ちのマスがあれば自動で動かす
- 試作はマスの塗り替え（160ms）と現在地の切り替え（680ms）を `setTimeout` で代えている。実装はルミと同じ時計にする（塗り・光の輪・点線は `delay: 160` で同時に始め、状態の切り替えは 160ms / 680ms の空のアニメーションの `finished` で呼ぶ。learning-path-motion.md の「2D での作り方」）
- 試作の籠の見本は報酬のマスを 1 つだけ置いて籠を開ける。実装は最後のマス（章末テスト）を終えて跳んだ着地で開く（learning-path-motion.md の「ユニットを終えたとき」）
- 試作の見上げる絵は左だけ（`look-up-left`）。実装は籠の側（マスの `data-cage-side`）で `look-up-left` / `look-up-right` を選ぶ
- 試作の音は WebAudio の合成。learning-path-motion.md は「短い音声ファイルにする」と書いているが、今の web は音声ファイルを持たず合成している（`libs/sound-effects.ts`）ので、合成のまま足す（README の「資料の食い違い」）
- 帯の光は試作に無い。learning-path-motion.md の「ユニットを終えたとき」で作る

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step5（M2-5） | `PathBoard`・`PathTile`・`PathConnectors`・`PathLumi`・`PathRewardCage`・`PathNextCard`・`PathUnitHeader`・`path-layout.ts`・`path-labels.ts`・`pathApi` | 前提 |
| step2（M2-2） | `pending_celebration_tile_keys`、`POST /api/path/celebrations`、`acknowledgePathCelebrationsRequestSchema` | 前提 |
| M1-14・M1-15 | `lumi-poses.ts` の `LumiPose`・`LUMI_GROUND_RATIO`（接地の基準 208 / 240、画像の上から 86.67%）、`Lumi`（`isAnimated` の既定で動く SVG を `<picture>` で出し、動きを減らす設定では静止画）、動く SVG の `jump`（羽ばたきの CSS 入り。`.lumi--jump`）・`celebrate`・`look-up-left`・`look-up-right` と各静止画 | 前提（M2-6 の前に M1-15 をマージする。ロードマップ） |
| M2-11 | `FireflyCage`（`state`：`closed`・`opening`・`open`）、`FIREFLY_CAGE_OPEN_MS`（1200）、ページに直接置く `<svg data-firefly-cage>` と、`is-opening` で部品を 1.2 秒で開く CSS（動きを減らす設定で `open` を渡すと 200ms の不透明度で替わる） | 前提（step5 の報酬のマスが閉じた籠と開いた籠で使う） |
| step5 の報酬のマス | マスの `data-lumi-stand-x`・`data-lumi-stand-y`（ルミの足のずれ）・`data-cage-side`（籠の側） | 前提 |
| M1-2 | `ease-*`・`animate-tile-light` などのトークン | 前提（演出は JS で動かすので、`globals.css` は触らない） |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant P as (home)/page.tsx
    participant B as PathBoard / use-jump-celebration
    participant A as jump-animation.ts
    participant S as actions.ts（Server Action）
    participant API as Express API

    U->>P: ボードに戻る（/ を開く）
    P->>API: GET /api/path
    API-->>P: 現在地 = passive-voice.tenses-and-modals、演出待ち = [passive-voice.basics]
    P-->>B: units・現在地・演出待ち・主要ボタン・acknowledgeAction
    B->>B: planJumpSequence・rewindPendingTiles<br/>（演出待ちのマスを「まだ」に巻き戻し、ルミをそこに置く）
    B->>B: jump の絵を不透明度 0 で重ねて読み始める<br/>（ハイドレーションの後。演出待ちがあるときだけ）
    B->>B: 現在地へスクロール（step5）→ 300ms 待つ
    loop 跳ぶマスごと（3 マスまで）
        B->>A: waitForJumpPose（decode を最大 1.5 秒）→ playJumpStep
        A->>A: 960ms の 1 つの時計で、移動・弧・伸び縮み・影・2 枚の不透明度と、<br/>160ms 遅れのマスの塗り・光の輪・点線を同時に始める
        A->>B: onTakeoff（160ms。idle から jump へ。点灯の音）
        A->>B: onLand（680ms。jump から idle へ。着地の音・マスの状態を 1 マス進める）
        A->>A: 光の粒・次のマスが沈む
        opt ユニットの最後のマス
            B->>B: 籠を opening（1.2 秒で開く）・200ms 後にホタル・帯のバーが 100%・ルミが喜ぶ<br/>（その場で跳んだときは籠を見上げ、着地から 900ms で喜ぶ）
        end
        A->>B: onSettle（960ms。ルミを着いたマスに描き直す）
        opt ユニットの最後のマス
            B->>B: 籠の動きが終わったら open（着地から 1.2 秒）→ 着地から 1.28 秒で終える
        end
    end
    B->>B: api の状態にそろえ、読み上げの文を入れる
    B->>S: acknowledgePathCelebrationsAction(演出待ちのキー)
    S->>API: POST /api/path/celebrations
    API-->>S: 204
    opt 演出の途中で画面を押す・キーを押す
        U->>B: pointerdown / keydown
        B->>A: finishBoardAnimations（すべてを finish）
        B->>B: 残りを飛ばして api の状態にそろえ、記録する
    end
```

### 処理の流れ

1. `planJumpSequence` で、演出待ちのキーから跳ぶマスの列を作る。3 マスまでは 1 マスずつ跳ぶ。3 マスを超えたら、最後の 1 マスだけ跳び、その前のマスはまとめて 200ms で色を変える（`instantTileKeys`）。定義に無いキーは演出しない（記録はする）
2. `rewindPendingTiles` で、演出待ちのマスを「まだ」にした表示の状態を作り、ルミを最初に跳ぶマスに置く（`lumiTileKey`）。サーバーで描く HTML もこの状態になる（読み込みの後に完了の色から灰色へ戻るちらつきが無い）
3. 動きを減らす設定でなければ、ハイドレーションの後（演出の `run()` の最初）に、`jump` の絵（`lumi-jump-motion.svg`）をルミのいちばん内側の箱に不透明度 0 で重ねて読み始める。ユニットの完了があれば、喜ぶ・見上げる絵も隠して置く（最初の HTML には入れない）
4. step5 のスクロールで最初に跳ぶマスと次の 1 マスのカードが画面に入る。300ms 待ってから始め、跳ぶ前に毎回 `jump` の絵の `decode()` を最大 1.5 秒待つ
5. まとめて色を変えるマスがあれば、塗りの層を 200ms で出してから状態に足す
6. 跳ぶマスごとに `playJumpStep` で、`buildLumiJumpKeyframes` の keyframes を 960ms の 1 つの時計（全部の `startTime` を同じにする）にかけ、ルミの移動・弧・伸び縮み・影・`idle` と `jump` の不透明度と、160ms 遅れのマスの塗り・光の輪・点線を同時に始める。160ms で `onTakeoff`（点灯の音・塗っている間の文字の色）、680ms で `onLand`（着地の音・マスの状態を 1 マス進める）の後に光の粒と次のマスの沈みを足し、960ms で `onSettle`（ルミを着いたマスに描き直し、部品のアニメーションを外す）。`jump` の絵が読めていなければ 2 枚を切り替えずに `idle` のまま跳ぶ
7. ユニットの最後のマスなら、着地で籠を `opening` にし（M2-11 の CSS が 1.2 秒で開く）、200ms 遅れで籠の口から光の粒を出し、帯のバーが 100% に伸びて縁が光る。ルミは次のマスで `celebrate`。パスの最後のマス（その場で跳ぶ）なら籠の方を見上げ（`look-up-*`）、着地から 900ms で `celebrate` に替える。籠の SVG のアニメーションが終わったら（取れなければ `FIREFLY_CAGE_OPEN_MS` で）`open` にし、着地から 1.28 秒で戻す
8. 全部終えたら、表示を api の状態にそろえ、`jump` と隠した絵を外し、`aria-live` の領域に「『受動態の基本』を完了しました。次は『時制と助動詞の受動態』です。」を入れ、`acknowledgePathCelebrationsAction` で演出待ちのキーを全部送る
9. 演出の途中で画面を押す・キーを押すと、ボードの中の終わりのあるアニメーション（籠の CSS を含む）をすべて `finish()` し、残りの跳ぶマスを飛ばして 8 へ進む
10. 演出の途中で画面を離れた（再読み込み・タブを閉じる・戻る）ときは、送らない。次にホームを開いたときにもう一度演出する

## 画面の状態

| 状態 | 条件 | 動き | 長さの目安 |
| --- | --- | --- | --- |
| 演出なし | 演出待ちが無い | step5 のまま（`jump` の絵は置かない） | ― |
| 1 マス | 演出待ちが 1 つ | 1 回跳ぶ。踏み切りで `jump` の絵（羽ばたき）に替わり、伸び縮みしながら弧を描き、着地で `idle` に戻る | 約 1 秒（ため 160 + 飛ぶ 520 + 着地 280） |
| 2〜3 マス | 演出待ちが 2〜3 つ（別の端末で学んだなど） | 1 マスずつ順に跳ぶ | 1 マスあたり約 1 秒 |
| 4 マス以上 | 演出待ちが 4 つ以上 | 最後の 1 マスの前までを 200ms でまとめて黄緑にし、最後の 1 マスだけ跳ぶ | 約 1.2 秒 |
| ユニットの完了 | 跳ぶマスがユニットの最後 | 着地で蛍籠が開き始め（`opening`。1.2 秒）、200ms 後に籠の口からホタル、ルミが次のマスで喜び（`celebrate`）、帯のバーが 100% で ✓ と縁の光。籠は開いた形（`open`）で残る | 約 1.96 秒（跳ぶ 0.68 秒 + 祝う 1.28 秒） |
| パスの最後 | 跳ぶマスがパスの最後のマス（次のマスが無い） | その場で跳ぶ（籠の内側の手前のまま、横に動かず 40px 上がって戻る）。着地から籠が開き、ルミは籠を見上げ（`look-up-left` / `look-up-right`）、900ms で喜ぶ | 約 1.96 秒 |
| 動きを減らす | `prefers-reduced-motion: reduce` | `jump` の絵を置かない。ルミ（`<picture>` で静止画）が 120ms で消え、マスの黄緑が 200ms で濃くなり、ルミが次のマスに 120ms で現れる。光の輪・光の粒・揺れ・伸び縮みは無し。ユニットの完了は籠を `open` にし（籠の CSS が 200ms で切り替える）、ルミの `celebrate`（静止画）を 0.6 秒 | 1 マス約 0.44 秒 |
| 飛ばした | 演出中に画面を押す・キーを押す | すぐに最後の状態（籠が開く途中なら開いた形） | ― |
| `jump` の絵が間に合わない | 跳ぶ前に 1.5 秒待っても `lumi-jump-motion.svg` を読めない（遅い回線・読み込みの失敗） | 2 枚を切り替えず、`idle` のまま伸び縮み・弧で跳ぶ（ルミが消えるコマを出さない）。コンソールに error を出さない | ― |

## 設計方針

- **巻き戻した状態から描く**。api は「埋まった」状態を返すので、そのまま描くと完了の色で出てから演出で灰色に戻ることになる。`rewindPendingTiles` で演出待ちのマスを除いた状態を初めの表示の状態にし、サーバーで描く HTML からその状態にする。ルミを描くマス（`lumiTileKey`）も巻き戻した現在地から始める。演出の後は `buildSettledDisplay` で api の状態にそろえる（途中で失敗しても最後に正しい状態になる）
- **状態は React、動きは Web Animations API**。マスの色・現在地・ルミを描くマスは React の状態で描き、動きは要素に `element.animate()` をかける。状態を進めるときは `flushSync` で DOM をその場で書き換える。マスの状態は着地（680ms）で進め、ルミを描くマスは時計の終わり（960ms）で進めてから、ルミの部品のアニメーションを `cancel()` する（同じタスクの中なので、元の位置に戻る 1 コマが描かれない）。着地でルミを描き直すと、`PathLumi` はマスごとに描くので要素が作り直され、着地の伸び縮み（680〜960ms）を新しい要素で始め直すことになり、1 つの時計でなくなる
- **入れ子の箱と 2 枚の絵を 1 つの時計で動かす**（learning-path-motion.md の「2D での作り方」）：外側（`mover`）は横と直線の縦を `ease-travel` で動かす。影（`shadow`）は `mover` の中で直線をたどり、頂点で 45%・不透明度 0.35 に縮む。内側（`hop`）は弧の持ち上げ（上がり `cubic-bezier(0.2, 0.6, 0.35, 1)`・下り `cubic-bezier(0.6, 0, 0.8, 0.4)`、最大は飛ぶ区間の 48%）。いちばん内側（`squash`）は足元（`LUMI_GROUND_RATIO`、画像の上から 86.67%）を支点に伸び縮みし、その中の `idle` と `jump` の 2 枚は、踏み切りと着地の同じ offset に 2 つの値を置いて段で切り替える。全部を 960ms・同じ `startTime`（`document.timeline.currentTime`）で始め、時刻は offset（踏み切り 0.1667・着地 0.7083）で書く。keyframes の数値は純関数 `buildLumiJumpKeyframes` にまとめ、テストで learning-path-motion.md の表と照らす。影は step5 では動かす箱の外にあったが、見本の `jump()` と同じく `mover` の中に移す（移動の keyframes を影にも重ねて書かずに済む）
- **弧の高さ**：頂点は「高いほうのマス」より 40px 上。弧の箱は外側の箱（直線）からの持ち上げなので、持ち上げの最大は直線の 48% の点から頂点までの差にする（`calculateJumpVector` の `lift` = `dy × 0.48 + max(0, -dy) + 40`。見本の `jump()` と同じ）。下のマスへ 125px 跳ぶときは 100px 持ち上げる（40px のままだと頂点が始点より下になる）
- **マスの塗り替えと現在地の切り替えも同じ時計で決める**：マスの塗り・光の輪・点線は `delay: 160` を付けて、ルミの部品と同じ `startTime` で始める。`onTakeoff`（点灯の音・塗っている間の文字の色）と `onLand`（着地の音・マスの状態を進める）は、同じ `startTime` で始めた空の keyframes のアニメーション（`duration` 160ms・680ms）の `finished` で呼ぶ。`setTimeout` で時刻を合わせない（時計がずれ、飛ばしたときの `finish()` で順番が崩れる）。飛ばすと全部が `finish()` され、`onTakeoff` → `onLand` → `onSettle` の順に続けて呼ばれる
- **2 枚の絵（O17）**：`idle` と `jump` の動く SVG（同じ 240 四方の枠・接地の基準 y = 208）を `squash` の中に重ね、`jump` はふだん不透明度 0 にする。`src` を差し替えないので、切り替えで読み込みが走らず、足の位置もずれない。羽ばたき（0.16 秒）は `jump` の SVG の中の CSS（`.lumi--jump`）で動き、web は何もしない。`Lumi` の呼吸（`isAnimated`）は止めない（縦 2% で伸び縮みの 16% に比べて小さく、止めるために静止画にすると羽ばたきも止まる）。`<img>` で読んだ SVG の中の CSS は `getAnimations()` に出ないので、飛ばす処理に影響しない
- **`jump` の絵を読む時期**：演出待ちのマスがあり、動きを減らす設定でないときだけ、演出の `run()` の最初（ハイドレーションの後）に `jump` の絵を重ねて置き、読み込みを始める（最初の HTML に入れない。LCP と取り合わない）。跳ぶ前に毎回 `decode()` を最大 1.5 秒待ち、読めていなければ 2 枚を切り替えずに `idle` のまま跳ぶ（ルミが消えるコマを出さない）。ユニットの完了がある演出では、喜ぶ・見上げる絵も隠して（`hidden`）置いて先に読む（着地で絵を替えたときに遅れない）。演出が終わったら外す（隠れた `jump` の羽ばたきの CSS が動き続けないように。D74 (d)）。`react-dom` の `preload` と画像を先に読む部品は使わない（`<link rel="preload">` が最初の HTML に入り、最初の表示と取り合う）
- **跳ぶ距離はマスの要素の位置から測る**（`getBoundingClientRect` の中心に、マスの `data-lumi-stand-x`・`data-lumi-stand-y`（ルミの足のずれ。ふつうのマスは (0, -20)、報酬のマスは籠の内側の手前 (±24, +6)。step5）を足した点どうしの差）。マスの位置は画面幅で変わるので、Lottie で固定の動きを作らない（D10）。ユニットをまたぐ跳び（最後のマスから次のユニットの最初のマス）も同じ測り方で済む
- **動かすのは `transform`・`opacity`・`clip-path` と、点線のマスクの `stroke-dashoffset` だけ**。レイアウトを動かさない（D7 の長いタスクを出さない）
- **点線は 2 本重ねる**：灰色の点線と、黄緑の点線。黄緑の点線にマスク（太い実線、`pathLength=1`）をかけ、`stroke-dashoffset` を 1 → 0 にして手前から見せる。マスクは輝度で効くので白（`white`）で描く（色のトークンではなく、見える色ではないため C3 の対象外。`#` の直書きもしない）。マスクの線の端は `butt` にする（`round` だと隠しているときに始点に丸が 1 つ見える）
- **塗りの層**：マスの中に `data-tile-part="light"` の層を置き、`clip-path: circle(0% → 100% at 50% 62%)` を 360ms の `ease-out-soft` で広げる（足元から塗り替わる）。塗っている間はアイコンを `on-primary` にする。着地で状態が完了になったら層のアニメーションを外す（完了の見た目と同じなので変わらない）
- **光の輪と光の粒は使い捨ての要素**：マスの中に `span` を足して動かし、終わったら消す。クラスは文字列で書く（Tailwind が `jump-animation.ts` から拾う）。光の輪は始めるときに足して `delay: 160` で動かすので、待つ間に見えないよう `opacity-0` のクラスで置く。着地の光の粒（6 個、半径 34〜46px の上向きの扇形）と次のマスの沈みは、`onLand` の後に取り直したマスの要素にかける（現在地になったマスは `button` から `a` に替わり、要素が作り直されるため）。ユニットの完了の粒は蛍籠の口から `LightBurst`（18 粒、learning-path-motion.md の「光の粒（ホタル）」）
- **2〜3 マスは 1 マスずつ跳ぶ**（README・motion）。品質ゲートの C8 の「1.5 秒以内」は 1 回の跳び（1 マス）の長さとして確かめる。2〜3 マスまとめて進んだ日は最長で約 3 秒になるが、押せば飛ばせる。4 マス以上は最後の 1 マスだけ跳ぶので 1.5 秒以内
- **ユニットの完了は 2 秒以内**：着地（踏み切りから 0.52 秒、始めてから 0.68 秒）で籠を `opening` にし（M2-11 の CSS が部品を 1.2 秒で開く）、帯のバーを伸ばし（600ms）、`LightBurst` を `delayMs` 200 で出す。パスの最後では、ルミは籠を見上げ、着地から 900ms で `celebrate` にする。籠の終わりは、籠の SVG の `getAnimations({ subtree: true })` のうち終わりのあるものの `finished` を待ち（飛ばしたときの `finish()` でも終わる。籠の CSS に繰り返しの光があっても待ち続けない）、取れなければ `FIREFLY_CAGE_OPEN_MS`（1.2 秒）で `open` にする。着地から 1.28 秒（光の粒が消える）で戻す。合わせて約 1.96 秒
- **蛍籠（O13・O17）**：籠の絵と開く動きは M2-11 の `FireflyCage`（ページに直接置く SVG と CSS）で、この step は変えない。`state` を `closed` → `opening` → `open` に切り替えるだけ（`resolveCageState`）。光の粒は籠の SVG の外（`PathRewardCage`）に重ね、籠の口（M2-11 の `FIREFLY_CAGE_MOUTH_RATIO`。見本の `openCage()` と同じ、viewBox の高さ 150 のうち y = 66）から出す
- **報酬のマスでの立ち位置**：籠はマスの外側の奥、ルミは内側の手前（step5。learning-path-motion.md の「報酬のマス」）。パスの最後のマスでその場で跳ぶときもこの位置のまま跳び、籠が開く間は籠の方を見上げる絵（籠が左なら `look-up-left`。左右反転で作らない）にし、着地から 900ms で `celebrate` にする。ルミと籠が重ならず、375px でもボードの枠に収まる
- **飛ばす**：演出中は `window` の `pointerdown` と `keydown` を受け、ボードの中の終わりのあるアニメーション（無限に繰り返す輪の脈打ち・ルミの呼吸は除く。籠の CSS のアニメーションも含む）を `finish()` する。待ちの `setTimeout` も飛ばす。演出中もマスやボタンは押せる（押した操作は止めない）。押してページを移るときも、飛ばした扱いで記録してから移る
- **次の 1 マスのカード**：演出の間も、api の現在地（跳び終える先）のマスの横に出しておく（step5 の `PathNextCard`）。巻き戻した現在地の横に出すと、カードの行き先（api の現在地）とマスが食い違う。演出中も主要ボタンを押せる（learning-path-motion.md の「何度も進んだとき・途中で押したとき」）。カードの出方の動き（learning-path-motion.md の「時間の流れ」の 960ms の行）はこの step では作らない
- **記録の時機**：最後まで終えたとき・飛ばしたときに、演出待ちのキーを全部（定義に無いキーも）送る。画面を離れて部品が外れたら送らない。送るのに失敗しても画面は変えない（次にホームを開いたときにもう一度演出するだけ）。50 個を超えたら 50 個ずつ送る（api の上限）。送った後に `revalidatePath` はしない（ボードの表示はもう最後の状態で、次に開くときは取り直すため）
- **Server Action はページから props で渡す**（今の `reviewAction`・`submitAction` と同じ形）。`actions.ts` は `(home)` の中に置く（F5）
- **動きを減らす設定**：演出を始めるときに `matchMedia` で読み、試作の流れ（消える → 色を濃くする → 現れる）にする。`jump` の絵を置かず、光の輪・光の粒・伸び縮み・見上げる絵をしない。ルミの絵は M1-15 の `<picture>` が静止画を選ぶ。蛍籠は `opening` にせず `open` を渡す（籠の CSS が 200ms の不透明度で切り替える）。ルミは `celebrate`（静止画）。音は効果音の設定だけに従う（motion）
- **音**：点灯（B5 988Hz → E6 1319Hz を 80ms ずらして重ねる正弦波、約 360ms）と着地（330Hz の三角波、約 90ms）を Web Audio で合成する。音量の山は今の「シュッ」と同じ 0.12（着地は 0.1）にし、選択肢の音と並べて聞いて大きすぎれば下げる。オフなら鳴らさない（C9）。節の完了の区画・章末テストの結果の「ボードに戻る」を押して画面を移った場合はページに操作の履歴があるので鳴る。URL を直接開いたときにブラウザに止められたら黙って鳴らさない（今の `playWith` のまま）
- **アプリで Three.js（WebGL）・Lottie・コマ送りの画像を使わない**（O12・O17・D38）。`apps/web/package.json` に依存を足さない
- **読み上げ**：演出は飾り。演出が終わったら `aria-live="polite"` の領域で「『〜』を完了しました。次は『〜』です。」（ユニットの完了は「ユニット 1『受動態』を終えました。」を足す）。演出中にフォーカスを動かさない

## 対応内容

### `apps/web/src/features/path/jump-sequence.ts`（新規）

```ts
import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"

export type JumpStep = {
  completesUnitKey: string | null
  fromTileKey: string
  toTileKey: string | null
}

export type JumpPlan = {
  instantTileKeys: string[]
  steps: JumpStep[]
}

export type PathDisplayState = {
  completedTileKeys: ReadonlySet<string>
  currentTileKey: string | null
}

export const MAX_SEQUENTIAL_JUMPS = 3

export const CELEBRATION_KEY_CHUNK_SIZE = 50

type OrderedTile = {
  isLastOfUnit: boolean
  key: string
  title: string
  unitKey: string
  unitOrder: number
  unitTitle: string
}

const flattenTiles = (units: LearningPathUnit[]): OrderedTile[] =>
  units.flatMap(unit => unit.tiles.map((tile, tileIndex) => ({
    isLastOfUnit: tileIndex === unit.tiles.length - 1,
    key: tile.key,
    title: tile.title,
    unitKey: unit.key,
    unitOrder: unit.order,
    unitTitle: unit.title,
  })))

export const planJumpSequence = ({
  currentTileKey,
  pendingTileKeys,
  units,
}: {
  currentTileKey: string | null
  pendingTileKeys: string[]
  units: LearningPathUnit[]
}): JumpPlan => {
  const tiles = flattenTiles(units)
  const tilesByKey = new Map(tiles.map(tile => [tile.key, tile]))
  const keys = pendingTileKeys.filter(key => tilesByKey.has(key))
  const isCompressed = keys.length > MAX_SEQUENTIAL_JUMPS
  const jumpingKeys = isCompressed ? keys.slice(-1) : keys
  return {
    instantTileKeys: isCompressed ? keys.slice(0, -1) : [],
    steps: jumpingKeys.map((key, index) => ({
      completesUnitKey: tilesByKey.get(key)?.isLastOfUnit ? tilesByKey.get(key)?.unitKey ?? null : null,
      fromTileKey: key,
      toTileKey: jumpingKeys[index + 1] ?? currentTileKey,
    })),
  }
}

export const buildSettledDisplay = ({
  currentTileKey,
  units,
}: {
  currentTileKey: string | null
  units: LearningPathUnit[]
}): PathDisplayState => ({
  completedTileKeys: new Set(units.flatMap(unit => unit.tiles.filter(tile => tile.state === "completed").map(tile => tile.key))),
  currentTileKey,
})

export const rewindPendingTiles = ({
  currentTileKey,
  plan,
  units,
}: {
  currentTileKey: string | null
  plan: JumpPlan
  units: LearningPathUnit[]
}): PathDisplayState => {
  const settled = buildSettledDisplay({ currentTileKey, units })
  const firstStep = plan.steps[0]
  if (!firstStep) return settled
  const pendingKeys = new Set([...plan.instantTileKeys, ...plan.steps.map(step => step.fromTileKey)])
  return {
    completedTileKeys: new Set([...settled.completedTileKeys].filter(key => !pendingKeys.has(key))),
    currentTileKey: firstStep.fromTileKey,
  }
}

export const applyInstantTiles = (display: PathDisplayState, tileKeys: string[]): PathDisplayState => ({
  ...display,
  completedTileKeys: new Set([...display.completedTileKeys, ...tileKeys]),
})

export const applyJumpStep = (display: PathDisplayState, step: JumpStep): PathDisplayState => ({
  completedTileKeys: new Set([...display.completedTileKeys, step.fromTileKey]),
  currentTileKey: step.toTileKey,
})

export const resolveDisplayedTileState = (tile: LearningPathTile, display: PathDisplayState): LearningPathTile["state"] => {
  if (display.completedTileKeys.has(tile.key)) return "completed"
  if (tile.key === display.currentTileKey) return "current"
  if (tile.state === "completed" || tile.state === "current") return "upcoming"
  return tile.state
}

export const countDisplayedCompletedTiles = (unit: LearningPathUnit, display: PathDisplayState): number =>
  unit.tiles.filter(tile => display.completedTileKeys.has(tile.key)).length

export const collectCompletingUnitKeys = (plan: JumpPlan): ReadonlySet<string> =>
  new Set(plan.steps.flatMap(step => (step.completesUnitKey === null ? [] : [step.completesUnitKey])))

export const buildCelebrationAnnouncement = ({ plan, units }: { plan: JumpPlan, units: LearningPathUnit[] }): string => {
  const lastStep = plan.steps.at(-1)
  if (!lastStep) return ""
  const tilesByKey = new Map(flattenTiles(units).map(tile => [tile.key, tile]))
  const completedCount = plan.instantTileKeys.length + plan.steps.length
  const completedText = completedCount === 1
    ? `『${tilesByKey.get(lastStep.fromTileKey)?.title}』を完了しました。`
    : `${completedCount} つのマスを完了しました。`
  const unitTexts = plan.steps.flatMap((step) => {
    const tile = tilesByKey.get(step.fromTileKey)
    return step.completesUnitKey && tile ? [`ユニット ${tile.unitOrder}『${tile.unitTitle}』を終えました。`] : []
  })
  const nextTile = lastStep.toTileKey === null ? undefined : tilesByKey.get(lastStep.toTileKey)
  const nextText = nextTile ? `次は『${nextTile.title}』です。` : "すべてのマスを終えました。"
  return `${completedText}${unitTexts.join("")}${nextText}`
}

export const resolveCageState = ({
  display,
  isOpening,
  isReducedMotion,
  lastTileKey,
}: {
  display: PathDisplayState
  isOpening: boolean
  isReducedMotion: boolean
  lastTileKey: string
}): "closed" | "open" | "opening" => {
  if (isOpening && !isReducedMotion) return "opening"
  return display.completedTileKeys.has(lastTileKey) ? "open" : "closed"
}

export const chunkTileKeys = (tileKeys: string[], size = CELEBRATION_KEY_CHUNK_SIZE): string[][] =>
  Array.from({ length: Math.ceil(tileKeys.length / size) }, (_, index) => tileKeys.slice(index * size, (index + 1) * size))
```

跳ぶ向き（`calculateJumpVector`）は、弧の持ち上げを keyframes の頂点の時刻と同じ割合で決めるので、`lumi-jump-keyframes.ts` に置く。籠の状態の名前（`closed`・`open`・`opening`）は M2-11 の `FireflyCageState` と同じ。

### `apps/web/src/features/path/lumi-jump-keyframes.ts`（新規）

learning-path-motion.md の「2D での作り方」の keyframes の表を、960ms の 1 つの時計の offset で返す。伸び縮みの途中の offset（0.3021・0.4917・0.7813・0.8892）は、表の「飛ぶ区間の 25%・60%」「着地の区間の 25%・62%」から計算する。

```ts
import type { TilePoint } from "@/features/path/path-layout"

export type JumpVector = {
  dx: number
  dy: number
  lift: number
}

export type LumiJumpKeyframes = {
  hop: Keyframe[]
  idle: Keyframe[]
  jump: Keyframe[]
  mover: Keyframe[]
  shadow: Keyframe[]
  squash: Keyframe[]
}

export const LUMI_JUMP_MS = 960

export const LUMI_TAKEOFF_MS = 160

export const LUMI_LANDING_MS = 680

export const JUMP_APEX_MARGIN = 40

const APEX_RATIO = 0.48

const TAKEOFF_OFFSET = LUMI_TAKEOFF_MS / LUMI_JUMP_MS

const LANDING_OFFSET = LUMI_LANDING_MS / LUMI_JUMP_MS

const EASE_CROUCH = "cubic-bezier(0.3, 0, 0.6, 1)"

const EASE_FALL = "cubic-bezier(0.6, 0, 0.8, 0.4)"

const EASE_IN_OUT = "cubic-bezier(0.42, 0, 0.58, 1)"

const EASE_OUT_SOFT = "cubic-bezier(0.2, 0.8, 0.2, 1)"

const EASE_RISE = "cubic-bezier(0.2, 0.6, 0.35, 1)"

const EASE_TRAVEL = "cubic-bezier(0.45, 0, 0.55, 1)"

const calculateFlightOffset = (ratio: number): number => TAKEOFF_OFFSET + (LANDING_OFFSET - TAKEOFF_OFFSET) * ratio

const calculateLandingOffset = (ratio: number): number => LANDING_OFFSET + (1 - LANDING_OFFSET) * ratio

const buildScale = (x: number, y: number): string => `scale(${x}, ${y})`

const buildPoseOpacity = (isJumpPose: boolean): Keyframe[] => {
  const [ground, air] = isJumpPose ? [0, 1] : [1, 0]
  return [
    { offset: 0, opacity: ground },
    { offset: TAKEOFF_OFFSET, opacity: ground },
    { offset: TAKEOFF_OFFSET, opacity: air },
    { offset: LANDING_OFFSET, opacity: air },
    { offset: LANDING_OFFSET, opacity: ground },
    { offset: 1, opacity: ground },
  ]
}

export const calculateJumpVector = ({ from, to }: { from: TilePoint, to: TilePoint }): JumpVector => {
  const dy = to.y - from.y
  return { dx: to.x - from.x, dy, lift: dy * APEX_RATIO + Math.max(0, -dy) + JUMP_APEX_MARGIN }
}

export const buildLumiJumpKeyframes = ({ dx, dy, lift }: JumpVector): LumiJumpKeyframes => {
  const apexOffset = calculateFlightOffset(APEX_RATIO)
  const start = "translate(0px, 0px)"
  const end = `translate(${dx}px, ${dy}px)`
  return {
    hop: [
      { offset: 0, transform: "translateY(0px)" },
      { easing: EASE_RISE, offset: TAKEOFF_OFFSET, transform: "translateY(0px)" },
      { easing: EASE_FALL, offset: apexOffset, transform: `translateY(${-lift}px)` },
      { offset: LANDING_OFFSET, transform: "translateY(0px)" },
      { offset: 1, transform: "translateY(0px)" },
    ],
    idle: buildPoseOpacity(false),
    jump: buildPoseOpacity(true),
    mover: [
      { offset: 0, transform: start },
      { easing: EASE_TRAVEL, offset: TAKEOFF_OFFSET, transform: start },
      { offset: LANDING_OFFSET, transform: end },
      { offset: 1, transform: end },
    ],
    shadow: [
      { offset: 0, opacity: 1, transform: "scale(1)" },
      { offset: TAKEOFF_OFFSET, opacity: 1, transform: "scale(1)" },
      { offset: apexOffset, opacity: 0.35, transform: "scale(0.45)" },
      { offset: LANDING_OFFSET, opacity: 1, transform: "scale(1)" },
      { offset: 1, opacity: 1, transform: "scale(1)" },
    ],
    squash: [
      { easing: EASE_CROUCH, offset: 0, transform: buildScale(1, 1) },
      { easing: EASE_IN_OUT, offset: TAKEOFF_OFFSET, transform: buildScale(1.12, 0.84) },
      { offset: calculateFlightOffset(0.25), transform: buildScale(0.92, 1.1) },
      { offset: calculateFlightOffset(0.6), transform: buildScale(1, 1) },
      { easing: EASE_OUT_SOFT, offset: LANDING_OFFSET, transform: buildScale(0.96, 1.05) },
      { offset: calculateLandingOffset(0.25), transform: buildScale(1.12, 0.86) },
      { offset: calculateLandingOffset(0.62), transform: buildScale(0.98, 1.04) },
      { offset: 1, transform: buildScale(1, 1) },
    ],
  }
}
```

- 弧の頂点の offset は 0.4267（160ms + 520ms × 0.48 = 409.6ms）。learning-path-motion.md の表の「0.1667 + 0.52 × 0.48」は、0.52 を秒で書いたもので、offset の割合では 0.1667 + 0.5417 × 0.48（見本の `T + (L - T) * 0.48`）。
- 伸び縮みの区間の曲線（ため `cubic-bezier(0.3, 0, 0.6, 1)`・踏み切りから `ease-in-out`・着地から `ease-out-soft`）は見本の `jump()` のまま。

### `apps/web/src/components/features/path/jump-animation.ts`（新規）

```ts
import type { JumpStep } from "@/features/path/jump-sequence"
import {
  buildLumiJumpKeyframes,
  calculateJumpVector,
  LUMI_JUMP_MS,
  LUMI_LANDING_MS,
  LUMI_TAKEOFF_MS,
} from "@/features/path/lumi-jump-keyframes"
import type { TilePoint } from "@/features/path/path-layout"

export type JumpCallbacks = {
  onLand: () => void
  onSettle: () => void
  onTakeoff: () => void
}

type LumiPart = "hop" | "idle" | "jump" | "mover" | "shadow" | "squash"

type LumiParts = Record<Exclude<LumiPart, "jump">, HTMLElement> & { jump: HTMLElement | null }

const LIGHT_MS = 360
const BURST_MS = 420
const SPARK_MS = 480
const TILE_BOUNCE_MS = 260
const REDUCED_FADE_MS = 120
const REDUCED_LIGHT_MS = 200
const LANDING_SPARK_COUNT = 6
const LANDING_SPARK_RADIUS = 34
const LANDING_SPARK_SPREAD_DEGREES = 150

const EASE_OUT_SOFT = "cubic-bezier(0.2, 0.8, 0.2, 1)"
const EASE_TRAVEL = "cubic-bezier(0.45, 0, 0.55, 1)"

const LIGHT_HIDDEN = "circle(0% at 50% 62%)"
const LIGHT_SHOWN = "circle(100% at 50% 62%)"

const BURST_CLASS = "pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 ring-4 ring-primary-bright"
const SPARK_CLASS = "pointer-events-none absolute top-[calc(50%-10px)] left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-primary-bright shadow-glow-primary-sm"

const waitFor = (animation: Animation | undefined): Promise<void> =>
  animation ? animation.finished.then(() => undefined, () => undefined) : Promise.resolve()

const isAnimation = (animation: Animation | undefined): animation is Animation => animation !== undefined

const isFiniteAnimation = (animation: Animation): boolean =>
  animation.effect?.getComputedTiming().iterations !== Infinity

const queryTile = (board: HTMLElement, tileKey: string): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)

const queryLumiPart = (board: HTMLElement, part: LumiPart): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-lumi-part="${part}"]`)

const queryLumiParts = (board: HTMLElement): LumiParts | null => {
  const hop = queryLumiPart(board, "hop")
  const idle = queryLumiPart(board, "idle")
  const mover = queryLumiPart(board, "mover")
  const shadow = queryLumiPart(board, "shadow")
  const squash = queryLumiPart(board, "squash")
  if (!hop || !idle || !mover || !shadow || !squash) return null
  return { hop, idle, jump: queryLumiPart(board, "jump"), mover, shadow, squash }
}

const isImageReady = (part: HTMLElement): boolean => {
  const image = part.querySelector("img")
  return Boolean(image?.complete && image.naturalWidth > 0)
}

const readStandPoint = (tile: HTMLElement): TilePoint => {
  const rect = tile.getBoundingClientRect()
  return {
    x: rect.left + rect.width / 2 + Number(tile.dataset.lumiStandX ?? 0),
    y: rect.top + rect.height / 2 + Number(tile.dataset.lumiStandY ?? 0),
  }
}

const cancelAnimations = (element: Element | null) => {
  for (const animation of element?.getAnimations() ?? []) animation.cancel()
}

const startTogether = (animations: Animation[]) => {
  const startTime = document.timeline.currentTime
  for (const animation of animations) animation.startTime = startTime
}

const animateTileLight = (tile: HTMLElement, isReduced: boolean, delay = 0): Animation | undefined =>
  tile.querySelector("[data-tile-part=\"light\"]")?.animate(
    isReduced
      ? [{ clipPath: LIGHT_SHOWN, opacity: 0 }, { clipPath: LIGHT_SHOWN, opacity: 1 }]
      : [{ clipPath: LIGHT_HIDDEN }, { clipPath: LIGHT_SHOWN }],
    { delay, duration: isReduced ? REDUCED_LIGHT_MS : LIGHT_MS, easing: EASE_OUT_SOFT, fill: "forwards" },
  )

const animateConnector = (board: HTMLElement, tileKey: string): Animation | undefined =>
  board.querySelector(`[data-connector-reveal="${tileKey}"]`)?.animate(
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    { delay: LUMI_TAKEOFF_MS, duration: LUMI_LANDING_MS - LUMI_TAKEOFF_MS, easing: EASE_TRAVEL, fill: "forwards" },
  )

const animateBurst = (tile: HTMLElement): Animation => {
  const burst = document.createElement("span")
  burst.className = BURST_CLASS
  tile.append(burst)
  const animation = burst.animate(
    [{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.55)" }],
    { delay: LUMI_TAKEOFF_MS, duration: BURST_MS, easing: EASE_OUT_SOFT },
  )
  void waitFor(animation).then(() => burst.remove())
  return animation
}

const emitLandingSparks = (tile: HTMLElement) => {
  for (let index = 0; index < LANDING_SPARK_COUNT; index += 1) {
    const spark = document.createElement("span")
    spark.className = SPARK_CLASS
    tile.append(spark)
    const degrees = -90 + (index - (LANDING_SPARK_COUNT - 1) / 2) * (LANDING_SPARK_SPREAD_DEGREES / (LANDING_SPARK_COUNT - 1))
    const radians = (degrees * Math.PI) / 180
    const distance = LANDING_SPARK_RADIUS + (index % 2) * 12
    void waitFor(spark.animate(
      [
        { opacity: 1, transform: "translate(0, 0) scale(1)" },
        { opacity: 0, transform: `translate(${Math.cos(radians) * distance}px, ${Math.sin(radians) * distance}px) scale(0.4)` },
      ],
      { duration: SPARK_MS, easing: EASE_OUT_SOFT },
    )).then(() => spark.remove())
  }
}

export const finishBoardAnimations = (board: HTMLElement) => {
  for (const animation of board.getAnimations({ subtree: true }).filter(isFiniteAnimation)) animation.finish()
}

export const playInstantLights = async (board: HTMLElement, tileKeys: string[]): Promise<void> => {
  await Promise.all(tileKeys.map((tileKey) => {
    const tile = queryTile(board, tileKey)
    return waitFor(tile ? animateTileLight(tile, true) : undefined)
  }))
}

export const clearTileLights = (board: HTMLElement, tileKeys: string[]) => {
  for (const tileKey of tileKeys) cancelAnimations(queryTile(board, tileKey)?.querySelector("[data-tile-part=\"light\"]") ?? null)
}

export const waitForJumpPose = (board: HTMLElement): Promise<void> => {
  const image = queryLumiPart(board, "jump")?.querySelector("img")
  return image ? image.decode().catch(() => undefined) : Promise.resolve()
}

export const waitForCageOpen = (board: HTMLElement, rewardTileKey: string): Promise<void> | null => {
  const cage = queryTile(board, rewardTileKey)?.parentElement?.querySelector("[data-firefly-cage]")
  const animations = cage?.getAnimations({ subtree: true }).filter(isFiniteAnimation) ?? []
  return animations.length === 0 ? null : Promise.all(animations.map(waitFor)).then(() => undefined)
}

export const playJumpStep = async ({
  board,
  callbacks,
  step,
}: {
  board: HTMLElement
  callbacks: JumpCallbacks
  step: JumpStep
}): Promise<void> => {
  const fromTile = queryTile(board, step.fromTileKey)
  const parts = queryLumiParts(board)
  if (!fromTile || !parts) {
    callbacks.onTakeoff()
    callbacks.onLand()
    callbacks.onSettle()
    return
  }
  const toTile = (step.toTileKey === null ? null : queryTile(board, step.toTileKey)) ?? fromTile
  const keyframes = buildLumiJumpKeyframes(calculateJumpVector({ from: readStandPoint(fromTile), to: readStandPoint(toTile) }))
  const timing: KeyframeAnimationOptions = { duration: LUMI_JUMP_MS, fill: "forwards" }
  const moving = parts.mover.animate(keyframes.mover, timing)
  const lumiAnimations = [
    moving,
    parts.hop.animate(keyframes.hop, timing),
    parts.squash.animate(keyframes.squash, timing),
    parts.shadow.animate(keyframes.shadow, timing),
    ...(parts.jump && isImageReady(parts.jump)
      ? [parts.idle.animate(keyframes.idle, timing), parts.jump.animate(keyframes.jump, timing)]
      : []),
  ]
  const takeoff = parts.mover.animate([], { duration: LUMI_TAKEOFF_MS })
  const landing = parts.mover.animate([], { duration: LUMI_LANDING_MS })
  startTogether([
    ...lumiAnimations,
    takeoff,
    landing,
    animateBurst(fromTile),
    ...[animateTileLight(fromTile, false, LUMI_TAKEOFF_MS), animateConnector(board, step.fromTileKey)].filter(isAnimation),
  ])

  await waitFor(takeoff)
  callbacks.onTakeoff()

  await waitFor(landing)
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  cancelAnimations(board.querySelector(`[data-connector-reveal="${step.fromTileKey}"]`))
  const landedTile = queryTile(board, step.toTileKey ?? step.fromTileKey)
  if (landedTile) {
    emitLandingSparks(landedTile)
    landedTile.animate(
      [{ transform: "translateY(0)" }, { offset: 0.35, transform: "translateY(4px)" }, { transform: "translateY(0)" }],
      { duration: TILE_BOUNCE_MS, easing: "ease-out" },
    )
  }

  await waitFor(moving)
  callbacks.onSettle()
  for (const animation of lumiAnimations) animation.cancel()
}

export const playReducedJumpStep = async ({
  board,
  callbacks,
  step,
}: {
  board: HTMLElement
  callbacks: JumpCallbacks
  step: JumpStep
}): Promise<void> => {
  const fromTile = queryTile(board, step.fromTileKey)
  await waitFor(queryLumiPart(board, "mover")?.animate(
    [{ opacity: 1 }, { opacity: 0 }],
    { duration: REDUCED_FADE_MS, fill: "forwards" },
  ))
  callbacks.onTakeoff()
  await waitFor(fromTile ? animateTileLight(fromTile, true) : undefined)
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  callbacks.onSettle()
  const mover = queryLumiPart(board, "mover")
  cancelAnimations(mover)
  await waitFor(mover?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCED_FADE_MS }))
}
```

- `startTogether` は、同じタスクで作ったアニメーションの `startTime` に同じ `document.timeline.currentTime` を入れる。ルミの部品・2 枚の不透明度・マスの塗り（`delay: 160`）・光の輪・点線・空の keyframes の `takeoff`（160ms）と `landing`（680ms）が 1 つの時計になり、`onTakeoff`・`onLand` が 2 枚の切り替えと同じコマで呼ばれる。
- ルミの部品のアニメーションは `fill: "forwards"` で、着地から時計の終わりまで着いた位置に残る。`onSettle` でルミを着いたマスに描き直した後に `cancel()` する（別のマスに移ったときは古い要素は外れている。パスの最後でその場で跳んだときは同じ要素で、最後の値と元の見た目が同じなので変わらない）。
- `jump` の絵が読めていないとき（`isImageReady` が偽）は 2 枚の不透明度をかけない。`jump` は不透明度 0 のまま、`idle` が見えたまま伸び縮みと弧で跳ぶ。
- 籠は報酬のマスと同じ区画（マスの親要素）にある `PathRewardCage` の中の `[data-firefly-cage]`。`getAnimations()` はスタイルを確定させてから返すので、`is-opening` を付けた直後に呼んでも籠の CSS のアニメーションが取れる。

### `apps/web/src/components/features/path/use-jump-celebration.ts`（新規）

```ts
"use client"

import { type RefObject, useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"

import { FIREFLY_CAGE_OPEN_MS } from "@/components/features/path/FireflyCage"
import {
  clearTileLights,
  finishBoardAnimations,
  type JumpCallbacks,
  playInstantLights,
  playJumpStep,
  playReducedJumpStep,
  waitForCageOpen,
  waitForJumpPose,
} from "@/components/features/path/jump-animation"
import type { LumiPose } from "@/components/ui/lumi-poses"
import {
  applyInstantTiles,
  applyJumpStep,
  buildCelebrationAnnouncement,
  buildSettledDisplay,
  collectCompletingUnitKeys,
  type PathDisplayState,
  planJumpSequence,
  rewindPendingTiles,
} from "@/features/path/jump-sequence"
import { LUMI_JUMP_MS, LUMI_LANDING_MS } from "@/features/path/lumi-jump-keyframes"
import type { LearningPathUnit } from "@/features/path/path-labels"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { useSoundEffects } from "@/libs/sound-effects"

export type AcknowledgeCelebrationsAction = (tileKeys: string[]) => Promise<{ status: "failed" | "saved" }>

export type CelebrationLumiPose = "celebrate" | "look-up-left" | "look-up-right" | null

const START_DELAY_MS = 300

const JUMP_POSE_WAIT_MS = 1500

const CELEBRATE_AFTER_LANDING_MS = 900

const UNIT_CELEBRATION_MS = 1280

const REDUCED_UNIT_CELEBRATION_HOLD_MS = 600

const UNIT_CELEBRATION_POSES: readonly LumiPose[] = ["celebrate", "look-up-left", "look-up-right"]

const NO_POSES: readonly LumiPose[] = []

const resolveLookUpPose = (board: HTMLElement, tileKey: string): CelebrationLumiPose =>
  board.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)?.dataset.cageSide === "right" ? "look-up-right" : "look-up-left"

export function useJumpCelebration({
  acknowledgeAction,
  boardRef,
  currentTileKey,
  pendingTileKeys,
  units,
}: {
  acknowledgeAction: AcknowledgeCelebrationsAction
  boardRef: RefObject<HTMLElement | null>
  currentTileKey: string | null
  pendingTileKeys: string[]
  units: LearningPathUnit[]
}) {
  const plan = useMemo(() => planJumpSequence({ currentTileKey, pendingTileKeys, units }), [currentTileKey, pendingTileKeys, units])
  const hasCelebration = plan.steps.length > 0
  const hasUnitCompletion = collectCompletingUnitKeys(plan).size > 0
  const [display, setDisplay] = useState<PathDisplayState>(() => rewindPendingTiles({ currentTileKey, plan, units }))
  const [lumiTileKey, setLumiTileKey] = useState(display.currentTileKey)
  const [isPlaying, setIsPlaying] = useState(hasCelebration)
  const [hasJumpPose, setHasJumpPose] = useState(false)
  const [lumiPose, setLumiPose] = useState<CelebrationLumiPose>(null)
  const [lightingTileKey, setLightingTileKey] = useState<string | null>(null)
  const [celebratingUnitKey, setCelebratingUnitKey] = useState<string | null>(null)
  const [openingUnitKey, setOpeningUnitKey] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const sound = useSoundEffects()
  const soundRef = useRef(sound)

  useEffect(() => {
    soundRef.current = sound
  }, [sound])

  useEffect(() => {
    const board = boardRef.current
    if (!board || !hasCelebration) return
    const isReduced = readPrefersReducedMotion()
    let isCancelled = false
    let isSkipping = false
    let resolveSkip = () => {}
    const skipped = new Promise<void>((resolve) => {
      resolveSkip = resolve
    })
    const skip = () => {
      isSkipping = true
      resolveSkip()
      finishBoardAnimations(board)
    }
    const pause = (ms: number) => Promise.race([new Promise<void>(resolve => window.setTimeout(resolve, ms)), skipped])

    const run = async () => {
      if (!isReduced) setHasJumpPose(true)
      await pause(START_DELAY_MS)
      if (isCancelled) return
      if (plan.instantTileKeys.length > 0) {
        await playInstantLights(board, plan.instantTileKeys)
        flushSync(() => setDisplay(current => applyInstantTiles(current, plan.instantTileKeys)))
        clearTileLights(board, plan.instantTileKeys)
      }
      for (const step of plan.steps) {
        if (!isReduced) await Promise.race([waitForJumpPose(board), pause(JUMP_POSE_WAIT_MS)])
        if (isCancelled || isSkipping) break
        const isPathEnd = step.toTileKey === null
        const completesUnit = step.completesUnitKey !== null
        let cageOpened = Promise.resolve()
        const callbacks: JumpCallbacks = {
          onLand: () => {
            soundRef.current.playLanding()
            flushSync(() => {
              setDisplay(current => applyJumpStep(current, step))
              setLightingTileKey(null)
              setLumiPose(completesUnit ? (isPathEnd && !isReduced ? resolveLookUpPose(board, step.fromTileKey) : "celebrate") : null)
              setCelebratingUnitKey(step.completesUnitKey)
              if (!isReduced) setOpeningUnitKey(step.completesUnitKey)
            })
            if (completesUnit && !isReduced) cageOpened = waitForCageOpen(board, step.fromTileKey) ?? pause(FIREFLY_CAGE_OPEN_MS)
          },
          onSettle: () => {
            flushSync(() => setLumiTileKey(step.toTileKey ?? step.fromTileKey))
          },
          onTakeoff: () => {
            soundRef.current.playTileLight()
            flushSync(() => setLightingTileKey(step.fromTileKey))
          },
        }
        await (isReduced ? playReducedJumpStep({ board, callbacks, step }) : playJumpStep({ board, callbacks, step }))
        if (!completesUnit || isCancelled || isSkipping) continue
        if (isReduced) {
          await pause(REDUCED_UNIT_CELEBRATION_HOLD_MS)
          continue
        }
        await pause(CELEBRATE_AFTER_LANDING_MS - (LUMI_JUMP_MS - LUMI_LANDING_MS))
        if (isPathEnd && !isSkipping) flushSync(() => setLumiPose("celebrate"))
        await Promise.race([cageOpened, skipped])
        flushSync(() => setOpeningUnitKey(null))
        await pause(UNIT_CELEBRATION_MS - FIREFLY_CAGE_OPEN_MS)
      }
      if (isCancelled) return
      flushSync(() => {
        setDisplay(buildSettledDisplay({ currentTileKey, units }))
        setLumiTileKey(currentTileKey)
        setLightingTileKey(null)
        setLumiPose(null)
        setCelebratingUnitKey(null)
        setOpeningUnitKey(null)
        setIsPlaying(false)
        setHasJumpPose(false)
        setAnnouncement(buildCelebrationAnnouncement({ plan, units }))
      })
      await acknowledgeAction(pendingTileKeys)
    }

    const removeListeners = () => {
      window.removeEventListener("keydown", skip)
      window.removeEventListener("pointerdown", skip)
    }
    window.addEventListener("keydown", skip)
    window.addEventListener("pointerdown", skip)
    void run().finally(removeListeners)
    return () => {
      isCancelled = true
      removeListeners()
    }
  }, [acknowledgeAction, boardRef, currentTileKey, hasCelebration, pendingTileKeys, plan, units])

  return {
    announcement,
    celebratingUnitKey,
    display,
    hasCelebration,
    hasJumpPose,
    isPlaying,
    lightingTileKey,
    lumiPose,
    lumiTileKey,
    openingUnitKey,
    preloadPoses: hasJumpPose && hasUnitCompletion ? UNIT_CELEBRATION_POSES : NO_POSES,
  }
}
```

- `playJumpStep` は時計の終わり（着地から 280ms）で戻るので、パスの最後で `celebrate` に替えるのはそこから 620ms 後（着地から 900ms）。籠が開き切る（着地から 1.2 秒）のを待って `open` にし、さらに 80ms で着地から 1.28 秒（籠の光の粒が消える）。
- 跳ぶ途中で飛ばしたときは、`finish()` で `onTakeoff` → `onLand` → `onSettle` が続けて呼ばれた後、ユニットの完了の待ちに入らずにループを抜ける（籠は最後の `setOpeningUnitKey(null)` で `open` になる）。
- 開発の `StrictMode` では effect が 1 回外れてから付き直る。1 回目は最初の 300ms の待ちの後に `isCancelled` で止まり、アニメーションも記録も始めないので、2 回目だけが動く。`jump` の絵は 1 回目の `setHasJumpPose(true)` で置かれ、2 回目は同じ値なので置き直さない。

### `apps/web/src/libs/prefers-reduced-motion.ts`

step4 が作った `usePrefersReducedMotion`・`readPrefersReducedMotion` をそのまま使う。step4 より先にこの step を出すことになったら、この step で step4 と同じ内容のファイルを作る。

### `apps/web/src/libs/sound-effects.ts`

`playChoicePop` の次に足す。

```ts
type Tone = {
  delaySeconds: number
  durationSeconds: number
  frequency: number
  peakGain: number
  type: OscillatorType
}

const TONE_ATTACK_SECONDS = 0.01

const TONE_RELEASE_SECONDS = 0.02

const TILE_LIGHT_TONES: Tone[] = [
  { delaySeconds: 0, durationSeconds: 0.16, frequency: 988, peakGain: 0.12, type: "sine" },
  { delaySeconds: 0.08, durationSeconds: 0.28, frequency: 1319, peakGain: 0.12, type: "sine" },
]

const LANDING_TONE: Tone = { delaySeconds: 0, durationSeconds: 0.09, frequency: 330, peakGain: 0.1, type: "triangle" }

const playTone = (context: AudioContext, tone: Tone) => {
  const start = context.currentTime + tone.delaySeconds
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = tone.type
  oscillator.frequency.setValueAtTime(tone.frequency, start)
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(tone.peakGain, start + TONE_ATTACK_SECONDS)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.durationSeconds)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(start)
  oscillator.stop(start + tone.durationSeconds + TONE_RELEASE_SECONDS)
}

const playTileLightTones = (context: AudioContext) => {
  for (const tone of TILE_LIGHT_TONES) playTone(context, tone)
}

const playLandingTone = (context: AudioContext) => playTone(context, LANDING_TONE)
```

`useSoundEffects` の中の `playFlip` の次に足し、返す値に加える（キーの順）。

```ts
  const playLanding = useCallback(() => playWith(playLandingTone), [playWith])

  const playTileLight = useCallback(() => playWith(playTileLightTones), [playWith])
```

```ts
  return { isEnabled, playChoice, playFlip, playLanding, playTileLight, toggle }
```

### `apps/web/src/components/ui/Lumi.tsx`・`apps/web/src/components/ui/lumi-poses.ts`

変えない。M1-15 の `Lumi`（`isAnimated` の既定で `<picture>` の `<source media="(prefers-reduced-motion: reduce)">` に静止画、`<img>` に動く SVG を出す）と、`lumi-poses.ts` の `LumiPose`（`jump`・`celebrate`・`look-up-left`・`look-up-right` を含む）・`LUMI_GROUND_RATIO` を使う。`Lumi` は `data-*` を受けないので、動かす絵は `PathLumi` の `span` で包む。M1-15 より先にこの step を出すことはしない（ロードマップの依存）。

### `apps/web/src/components/features/path/LightBurst.tsx`（新規）

learning-path-motion.md の「光の粒（ホタル）」の 18 粒を、Web Animations で出して消す部品。粒の番号 i から方向・距離・形・色・遅れを決める（毎回同じ形）。`isPlaying` が `true` になるたびに 1 回出す。`scale` はルミを 160px で出すときを 1 とした大きさ（蛍籠は 0.6）、`delayMs` は全部の粒に足す遅れ（蛍籠は着地から 200ms）。

```tsx
"use client"

import { useEffect, useRef } from "react"

import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

const PARTICLE_COUNT = 18

const PARTICLE_MS = 1000

const DISTANCES_AT_160 = [84, 108, 96]

const FALL_PX = 28

const POINT_CLASS = "pointer-events-none absolute top-0 left-0 rounded-full"

const STRIP_CLASS = "pointer-events-none absolute top-0 left-0 -mt-[5.5px] -ml-0.5 h-[11px] w-1 rounded-[2px] bg-select"

const buildParticle = (index: number, scale: number) => {
  const isStrip = index % 3 === 2
  const size = index % 2 === 0 ? 8 : 6
  const radians = ((10 + 20 * index) * Math.PI) / 180
  const distance = DISTANCES_AT_160[index % 3] * scale
  return {
    className: isStrip
      ? STRIP_CLASS
      : `${POINT_CLASS} ${index % 6 === 4 ? "bg-fg shadow-[0_0_8px_1px_var(--color-fg)]" : "bg-primary shadow-[0_0_8px_1px_var(--color-primary)]"}`,
    delayMs: (index % 3) * 40,
    size: isStrip ? null : size,
    turn: index % 2 === 0 ? 180 : -180,
    x: Math.sin(radians) * distance,
    y: -Math.cos(radians) * distance,
  }
}

export function LightBurst({ delayMs = 0, isPlaying, scale }: { delayMs?: number, isPlaying: boolean, scale: number }) {
  const layerRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const layer = layerRef.current
    if (!layer || !isPlaying || readPrefersReducedMotion()) return
    const particles = Array.from({ length: PARTICLE_COUNT }, (_, index) => buildParticle(index, scale))
    const elements = particles.map((particle) => {
      const element = document.createElement("i")
      element.className = particle.className
      if (particle.size !== null) {
        element.style.width = element.style.height = `${particle.size}px`
        element.style.margin = `${-particle.size / 2}px 0 0 ${-particle.size / 2}px`
      }
      layer.append(element)
      element.animate(
        [
          { opacity: 0, transform: "translate(0, 0) rotate(0deg) scale(0.4)" },
          { offset: 0.12, opacity: 1 },
          { offset: 0.55, opacity: 1, transform: `translate(${particle.x}px, ${particle.y}px) rotate(${particle.turn * 0.6}deg) scale(1)` },
          { opacity: 0, transform: `translate(${particle.x}px, ${particle.y + FALL_PX * scale}px) rotate(${particle.turn}deg) scale(0.7)` },
        ],
        { delay: delayMs + particle.delayMs, duration: PARTICLE_MS, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "both" },
      )
      return element
    })
    return () => {
      for (const element of elements) element.remove()
    }
  }, [delayMs, isPlaying, scale])

  return <span ref={layerRef} aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" />
}
```

色はトークンのクラス（`bg-primary`・`bg-select`・`bg-fg`）で書き、`#` の直書きをしない（C3）。動かすのは `transform` と `opacity` だけ。遅れを `setTimeout` でなく `delay` にするので、飛ばしたときの `finish()` で粒も最後の状態（消えた状態）になる。

### `apps/web/src/components/features/path/FireflyCage.tsx`

変えない。M2-11 の部品をそのまま使う。

| 使うもの | 中身 |
| --- | --- |
| `FireflyCageState` | `"closed" \| "open" \| "opening"` |
| `FIREFLY_CAGE_OPEN_MS` | 1200（開き切るまで） |
| `FireflyCage({ className, ref, state })` | ページに直接置く `<svg class="firefly-cage …" data-firefly-cage>`。`opening` で `is-opening` のクラスが付き、同じ場所の CSS が屋根・骨・胴・中の光・光の柱を 1.2 秒で開く。`open` は開いた形。`id` は `useId` を頭に付ける |

この step は `state` を `closed` → `opening` → `open` に切り替え、`opening` の終わりを `getAnimations({ subtree: true })` の `finished` で待つだけ（`waitForCageOpen`）。動きを減らす設定では `opening` を飛ばして `open` を渡す（籠の CSS が屋根と胴を 200ms で切り替える）。

### `apps/web/src/components/features/path/PathRewardCage.tsx`

step5 の部品に、籠の口から出す光の粒（`isBursting`）を足す。籠の置き場所（報酬のマスの外側の奥、`resolveCagePoint`。台の底を合わせるので `FIREFLY_CAGE_BASE_RATIO` だけ上げる）は step5 のまま。籠の高さ（52px）を包む要素で決め、籠の口の高さを M2-11 の `FIREFLY_CAGE_MOUTH_RATIO`（`viewBox` の高さ 150 のうち y = 66）から出す。

```tsx
import {
  FIREFLY_CAGE_BASE_RATIO,
  FIREFLY_CAGE_MOUTH_RATIO,
  FireflyCage,
  type FireflyCageState,
} from "@/components/features/path/FireflyCage"
import { LightBurst } from "@/components/features/path/LightBurst"
import { buildTileLeft, resolveCagePoint } from "@/features/path/path-layout"

const CAGE_HEIGHT = 52

const CAGE_BURST_DELAY_MS = 200

const CAGE_BURST_SCALE = 0.6

export function PathRewardCage({
  isBursting,
  offset,
  state,
  top,
}: {
  isBursting: boolean
  offset: number
  state: FireflyCageState
  top: number
}) {
  const point = resolveCagePoint(offset)

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute z-[5] -translate-x-1/2"
      style={{ height: CAGE_HEIGHT, left: `calc(${buildTileLeft(offset)} + ${point.x}px)`, top: top + point.y - CAGE_HEIGHT * FIREFLY_CAGE_BASE_RATIO }}
    >
      <FireflyCage className="block h-full w-auto" state={state} />
      <span className="absolute left-1/2" style={{ top: CAGE_HEIGHT * FIREFLY_CAGE_MOUTH_RATIO }}>
        <LightBurst delayMs={CAGE_BURST_DELAY_MS} isPlaying={isBursting} scale={CAGE_BURST_SCALE} />
      </span>
    </div>
  )
}
```

- 籠は開く間に屋根と光の柱が枠の上にはみ出す（learning-path-motion.md の「ユニットを終えたとき」）。`FireflyCage` の SVG は `overflow="visible"` を持つので、包む要素でも切らない（`overflow` を付けない）。
- 光の粒の層はルミ（`z-10`）より奥（`z-[5]`）。粒は籠の口から全周に広がり、ルミの後ろを通る。

### `apps/web/src/components/features/path/PathTile.tsx`

step5 の `TILE_STATE_CLASS` から文字の色を外して `TILE_TEXT_CLASS` に分け、塗りの層と `isLighting` を足す。

```tsx
const TILE_STATE_CLASS: Record<LearningPathTile["state"], string> = {
  completed: "bg-linear-to-b from-primary-bright from-0% to-primary to-55% shadow-tile-done [--wall:var(--color-primary-deep)]",
  current: "bg-tile-current-top shadow-tile [--wall:var(--color-tile-current-wall)] before:absolute before:-inset-[9px] before:rounded-[30px] before:shadow-[0_0_0_3px_var(--color-primary)] motion-safe:before:animate-ring-pulse",
  locked: "bg-tile-locked-top shadow-tile [--wall:var(--color-tile-locked-wall)]",
  stranded: "bg-tile-locked-top shadow-tile [--wall:var(--color-tile-locked-wall)]",
  upcoming: "bg-tile-locked-top shadow-tile [--wall:var(--color-tile-locked-wall)]",
}

const TILE_TEXT_CLASS: Record<LearningPathTile["state"], string> = {
  completed: "text-on-primary",
  current: "text-primary",
  locked: "text-fg-faint",
  stranded: "text-fg-faint",
  upcoming: "text-fg-faint",
}

const TILE_LIGHT_CLASS = "pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-b from-primary-bright from-0% to-primary to-55% [clip-path:circle(0%_at_50%_62%)]"
```

```tsx
export function PathTile({ ariaLabel, href, icon, isLighting, isReward, offset, state, tileKey, top, onUnavailablePress }: PathTileProps) {
  const className = `${TILE_BASE_CLASS} ${isReward ? REWARD_TILE_SIZE_CLASS : TILE_SIZE_CLASS} ${TILE_STATE_CLASS[state]} ${isLighting ? "text-on-primary" : TILE_TEXT_CLASS[state]}`
  const style = { left: buildTileLeft(offset), top }
  const content = (
    <>
      <span aria-hidden className={TILE_LIGHT_CLASS} data-tile-part="light" />
      <PathTileIcon className={state === "current" && !isLighting ? "-translate-y-1" : ""} name={icon} />
    </>
  )
```

（`href === null` のボタンとリンクの分け方、報酬のマスの大きさ・完了の ✓・`data-lumi-stand-x`・`data-lumi-stand-y`・`data-cage-side` は step5 のまま。`PathTileProps` に `isLighting: boolean` を足す。）

### `apps/web/src/components/features/path/PathConnectors.tsx`

```tsx
import { buildConnectorPath, calculateTilePoints } from "@/features/path/path-layout"
import type { LearningPathTile } from "@/features/path/path-labels"

const CONNECTOR_BASE_CLASS = "fill-none [stroke-dasharray:0_13] [stroke-linecap:round]"

const convertTileKeyToMaskId = (tileKey: string): string => `path-reveal-${tileKey.replaceAll(".", "-")}`

export function PathConnectors({
  boardWidth,
  completedTileKeys,
  tiles,
  unitIndex,
}: {
  boardWidth: number
  completedTileKeys: ReadonlySet<string>
  tiles: LearningPathTile[]
  unitIndex: number
}) {
  const points = calculateTilePoints({ boardWidth, tileCount: tiles.length, unitIndex })

  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {points.slice(1).map((point, index) => {
        const fromTileKey = tiles[index].key
        const maskId = convertTileKeyToMaskId(fromTileKey)
        const d = buildConnectorPath(points[index], point)
        return (
          <g key={fromTileKey}>
            <mask id={maskId} maskUnits="userSpaceOnUse">
              <path
                className="fill-none stroke-16 [stroke-linecap:butt]"
                d={d}
                data-connector-reveal={fromTileKey}
                pathLength={1}
                stroke="white"
                strokeDasharray="1 1"
                strokeDashoffset={completedTileKeys.has(fromTileKey) ? 0 : 1}
              />
            </mask>
            <path className={`${CONNECTOR_BASE_CLASS} stroke-line-strong stroke-5`} d={d} />
            <path className={`${CONNECTOR_BASE_CLASS} stroke-primary stroke-7 drop-shadow-[0_0_4px_var(--color-primary)]`} d={d} mask={`url(#${maskId})`} />
          </g>
        )
      })}
    </svg>
  )
}
```

### `apps/web/src/components/features/path/PathLumi.tsx`

step5 の入れ子の箱を、見本の `jump()` と同じ形にする。影を動かす箱（`mover`）の中に移し（位置は step5 と同じ。足元の 2px 下）、いちばん内側の箱（`squash`）は足元（`LUMI_GROUND_RATIO`）を支点にし、その中に `idle`（いまのポーズ）と `jump`（ふだんは不透明度 0）を重ねる。`jump` は演出の間だけ置き（`hasJumpPose`）、ユニットの完了がある演出では喜ぶ・見上げる絵を `hidden` で置いて先に読む（`preloadPoses`）。

```tsx
import { Lumi } from "@/components/ui/Lumi"
import { LUMI_GROUND_RATIO, type LumiPose } from "@/components/ui/lumi-poses"
import { buildTileLeft, type TilePoint } from "@/features/path/path-layout"

const LUMI_SIZE = 84

const SQUASH_STYLE = { transformOrigin: `50% ${LUMI_GROUND_RATIO * 100}%` }

export function PathLumi({
  hasJumpPose,
  offset,
  pose,
  preloadPoses,
  stand,
  top,
}: {
  hasJumpPose: boolean
  offset: number
  pose: LumiPose
  preloadPoses: readonly LumiPose[]
  stand: TilePoint
  top: number
}) {
  return (
    <div aria-hidden className="pointer-events-none absolute z-10" style={{ left: `calc(${buildTileLeft(offset)} + ${stand.x}px)`, top: top + stand.y }}>
      <div className="absolute -mt-[77px] -ml-[42px] size-[84px]" data-lumi-part="mover">
        <span className="absolute top-[74.5px] left-[22px] h-[9px] w-10 rounded-full bg-lumi-shadow blur-[2.5px]" data-lumi-part="shadow" />
        <div className="absolute inset-0" data-lumi-part="hop">
          <div className="absolute inset-0" data-lumi-part="squash" style={SQUASH_STYLE}>
            <span className="absolute inset-0" data-lumi-part="idle">
              <Lumi isEager pose={pose} size={LUMI_SIZE} />
            </span>
            {hasJumpPose && (
              <span className="absolute inset-0 opacity-0" data-lumi-part="jump">
                <Lumi isEager pose="jump" size={LUMI_SIZE} />
              </span>
            )}
          </div>
        </div>
      </div>
      {preloadPoses.length > 0 && (
        <span hidden>
          {preloadPoses.map(preloadPose => <Lumi key={preloadPose} isEager pose={preloadPose} size={LUMI_SIZE} />)}
        </span>
      )}
    </div>
  )
}
```

- `idle` の箱の絵は、ふだんは `PathBoard` の `lumiPose`（待機・眠いなど）、ユニットの完了の着地からは `celebrate` か `look-up-*`。2 枚の切り替えは不透明度だけで、`src` を差し替えない。
- 報酬のマスでは、ルミの足は籠の内側の手前（step5 の `resolveLumiStand`）。
- `isFloating` は無い（M1-15 で無くした）。待機の揺れは `Lumi` の `isAnimated` の呼吸と、動く SVG の中の CSS。

### `apps/web/src/components/features/path/PathUnitHeader.tsx`

```tsx
export function PathUnitHeader({
  completedTileCount,
  isCelebrating,
  unit,
}: {
  completedTileCount: number
  isCelebrating: boolean
  unit: LearningPathUnit
}) {
  const tileCount = unit.tiles.length
  const isUnitCompleted = completedTileCount === tileCount

  return (
    <header
      className={`grid gap-2.5 rounded-card bg-linear-135 from-unit-band-from to-unit-band-to px-[18px] py-4 ring-1 ring-inset transition-shadow duration-[600ms] ease-out-soft ${isCelebrating ? "shadow-[0_4px_0_var(--color-unit-band-lip),var(--shadow-glow-primary)] ring-primary" : "shadow-[0_4px_0_var(--color-unit-band-lip)] ring-select/25"}`}
    >
      <p className="font-display text-xs font-extrabold tracking-[0.12em] text-select">
        ユニット {unit.order}
        {isUnitCompleted && <span className="ml-2 text-primary">✓<span className="sr-only">完了</span></span>}
      </p>
```

（見出し・説明・バーは step5 のまま。バーの幅は `ProgressBar` の 600ms の `transition` で伸び、reduced motion では伸びない。）

### `apps/web/src/components/features/path/PathBoard.tsx`

step5 の部品を、演出の状態（`display`）で描くように置き換える。

```tsx
"use client"

import { type CSSProperties, useEffect, useRef, useState } from "react"

import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathNextCard } from "@/components/features/path/PathNextCard"
import { PathRewardCage } from "@/components/features/path/PathRewardCage"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { useElementWidth } from "@/components/features/path/use-element-width"
import { type AcknowledgeCelebrationsAction, useJumpCelebration } from "@/components/features/path/use-jump-celebration"
import type { LumiPose } from "@/components/ui/lumi-poses"
import type { HomePrimaryAction } from "@/features/home/home-state"
import { countDisplayedCompletedTiles, resolveCageState, resolveDisplayedTileState } from "@/features/path/jump-sequence"
import {
  calculateScrollTarget,
  calculateTileTop,
  calculateTrackHeight,
  NEXT_CARD_BELOW_SPACE,
  resolveLumiStand,
  resolveTileOffset,
} from "@/features/path/path-layout"
import {
  buildTileAriaLabel,
  buildUnavailableTileHint,
  findLastTileKey,
  type LearningPathUnit,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

const HINT_DURATION_MS = 2500

const BOTTOM_TABS_INSET = 72

const WIDE_MIN_WIDTH = 1024

type PathBoardProps = {
  currentTileKey: string | null
  isCompleted: boolean
  lumiPose: LumiPose
  pendingCelebrationTileKeys: string[]
  primaryAction: HomePrimaryAction
  units: LearningPathUnit[]
  acknowledgeAction: AcknowledgeCelebrationsAction
}

export function PathBoard({ currentTileKey, isCompleted, lumiPose, pendingCelebrationTileKeys, primaryAction, units, acknowledgeAction }: PathBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const boardWidth = useElementWidth(boardRef)
  const [hint, setHint] = useState<{ message: string, tileKey: string } | null>(null)
  const celebration = useJumpCelebration({ acknowledgeAction, boardRef, currentTileKey, pendingTileKeys: pendingCelebrationTileKeys, units })
  const { display } = celebration
  const lumiTileKey = celebration.lumiTileKey ?? findLastTileKey(units)
  const cardTileKey = currentTileKey ?? findLastTileKey(units)
  const initialLumiTileKeyRef = useRef(lumiTileKey)
  const isReducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const tileKey = initialLumiTileKeyRef.current
    if (tileKey === null) return
    const tile = boardRef.current?.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)
    const card = boardRef.current?.querySelector<HTMLElement>("[data-next-card-side]")
    if (!tile) return
    const top = calculateScrollTarget({
      bottomInset: window.innerWidth < WIDE_MIN_WIDTH ? BOTTOM_TABS_INSET : 16,
      cardBottom: card?.getBoundingClientRect().bottom ?? tile.getBoundingClientRect().bottom,
      elementTop: tile.getBoundingClientRect().top,
      scrollY: window.scrollY,
      viewportHeight: window.innerHeight,
    })
    if (top !== null) window.scrollTo({ behavior: "instant", top })
  }, [])

  useEffect(() => {
    if (!hint) return
    const timer = window.setTimeout(() => setHint(null), HINT_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [hint])

  return (
    <section aria-labelledby="path-heading" className="mx-auto w-full max-w-[480px]">
      <h2 className="sr-only" id="path-heading">学習パス</h2>
      <p aria-live="polite" className="sr-only">{celebration.announcement}</p>
      <div ref={boardRef} className="@container relative">
        {units.map((unit, unitIndex) => {
          const lastIndex = unit.tiles.length - 1
          const hasCardOnLast = unit.tiles[lastIndex]?.key === cardTileKey
          return (
            <div key={unit.key} className="mt-10 first:mt-0">
              <PathUnitHeader
                completedTileCount={countDisplayedCompletedTiles(unit, display)}
                isCelebrating={celebration.celebratingUnitKey === unit.key}
                unit={unit}
              />
              <div
                className={`relative select-none ${hasCardOnLast ? "@max-[623px]/board-column:mb-(--next-card-space)" : ""}`}
                style={{ "--next-card-space": `${NEXT_CARD_BELOW_SPACE}px`, "height": calculateTrackHeight(unit.tiles.length) } as CSSProperties}
              >
                {boardWidth !== null && (
                  <PathConnectors boardWidth={boardWidth} completedTileKeys={display.completedTileKeys} tiles={unit.tiles} unitIndex={unitIndex} />
                )}
                {unit.tiles.map((tile, tileIndex) => {
                  const displayedTile = { ...tile, state: resolveDisplayedTileState(tile, display) }
                  return (
                    <PathTile
                      key={tile.key}
                      ariaLabel={buildTileAriaLabel({ tile: displayedTile, tileIndex, unitOrder: unit.order })}
                      href={resolveTileHref(displayedTile)}
                      icon={resolveTileIcon({ isLastOfUnit: tileIndex === lastIndex, tile: displayedTile })}
                      isLighting={celebration.lightingTileKey === tile.key}
                      isReward={tileIndex === lastIndex}
                      offset={resolveTileOffset(tileIndex, unitIndex)}
                      state={displayedTile.state}
                      tileKey={tile.key}
                      top={calculateTileTop(tileIndex)}
                      onUnavailablePress={() => setHint({ message: buildUnavailableTileHint(displayedTile), tileKey: tile.key })}
                    />
                  )
                })}
                {unit.tiles.map((tile, tileIndex) => tile.key === lumiTileKey && (
                  <PathLumi
                    key={tile.key}
                    hasJumpPose={celebration.hasJumpPose}
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    pose={celebration.lumiPose ?? lumiPose}
                    preloadPoses={celebration.preloadPoses}
                    stand={resolveLumiStand({ isReward: tileIndex === lastIndex, offset: resolveTileOffset(tileIndex, unitIndex) })}
                    top={calculateTileTop(tileIndex)}
                  />
                ))}
                <PathRewardCage
                  isBursting={celebration.celebratingUnitKey === unit.key}
                  offset={resolveTileOffset(lastIndex, unitIndex)}
                  state={resolveCageState({
                    display,
                    isOpening: celebration.openingUnitKey === unit.key,
                    isReducedMotion,
                    lastTileKey: unit.tiles[lastIndex].key,
                  })}
                  top={calculateTileTop(lastIndex)}
                />
                {unit.tiles.map((tile, tileIndex) => tile.key === cardTileKey && (
                  <PathNextCard
                    key={tile.key}
                    action={primaryAction}
                    eyebrow={`${tileIndex + 1} / ${unit.tiles.length} マス目`}
                    isReward={tileIndex === lastIndex}
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    top={calculateTileTop(tileIndex)}
                  />
                ))}
                {unit.tiles.map((tile, tileIndex) => hint?.tileKey === tile.key && (
                  <p
                    key={tile.key}
                    className="absolute z-30 -translate-x-1/2 rounded-control bg-overlay px-3 py-2 text-xs whitespace-nowrap text-fg shadow-float"
                    role="status"
                    style={{ left: `calc(50% + ${resolveTileOffset(tileIndex, unitIndex)}px)`, top: calculateTileTop(tileIndex) + 52 }}
                  >
                    {hint.message}
                  </p>
                ))}
              </div>
            </div>
          )
        })}
      </div>
      {isCompleted && !celebration.isPlaying && (
        <p className="mt-4 text-center text-sm text-fg-muted">次の章は準備ができたら出ます。</p>
      )}
    </section>
  )
}
```

- 現在地へのスクロールは開いたときの 1 回だけにする（step5 は現在地が変わるたびに動いたが、演出の途中で 1 マスごとに画面が飛ぶため）。巻き戻した現在地のマスから、api の現在地の横のカードまでが画面に入る
- ルミは `celebration.lumiTileKey`（時計の終わりで進む）のマス、次の 1 マスのカードは api の現在地（`cardTileKey`）のマスに描く。カードの場所は演出の間も変わらないので、375px でカードの下に空ける余白（`hasCardOnLast`）も演出の前後で変わらない（ずれが出ない）
- `PathRewardCage` に、籠の状態を `resolveCageState` で渡す。ユニットの完了の着地から籠が開き切るまで `opening`、それ以外は表示の状態で `closed` / `open`

### `apps/web/src/features/path/path.api.ts`

```ts
import {
  type AcknowledgePathCelebrationsRequest,
  type GetLearningPathResponse,
  getLearningPathResponseSchema,
} from "@repo/api-schema"
```

```ts
  acknowledgeCelebrations: async (input: AcknowledgePathCelebrationsRequest): Promise<void> => {
    await apiClient.post<unknown>("/api/path/celebrations", input)
  },
```

### `apps/web/src/app/(with-nav)/(home)/actions.ts`（新規）

```ts
"use server"

import { acknowledgePathCelebrationsRequestSchema } from "@repo/api-schema"

import { chunkTileKeys } from "@/features/path/jump-sequence"
import { pathApi } from "@/features/path/path.api"

export type AcknowledgePathCelebrationsResult = { status: "failed" | "saved" }

export const acknowledgePathCelebrationsAction = async (tileKeys: string[]): Promise<AcknowledgePathCelebrationsResult> => {
  const requests = chunkTileKeys(tileKeys).map(chunk => acknowledgePathCelebrationsRequestSchema.safeParse({ tile_keys: chunk }))
  if (requests.length === 0 || requests.some(request => !request.success)) return { status: "failed" }

  try {
    for (const request of requests) {
      if (request.success) await pathApi.acknowledgeCelebrations(request.data)
    }
  } catch {
    return { status: "failed" }
  }
  return { status: "saved" }
}
```

### `apps/web/src/app/(with-nav)/(home)/page.tsx`

step5 の `PathBoard` に、演出待ちのキーと Server Action を足す。

```tsx
import { acknowledgePathCelebrationsAction } from "./actions"
```

```tsx
        {path && path.units.length > 0 && (
          <PathBoard
            currentTileKey={path.current_tile_key}
            isCompleted={path.is_completed}
            lumiPose={lumiPose}
            pendingCelebrationTileKeys={path.pending_celebration_tile_keys}
            primaryAction={primaryAction}
            units={path.units}
            acknowledgeAction={acknowledgePathCelebrationsAction}
          />
        )}
```

## 動作確認

### テスト

#### `apps/web/test/features/path/jump-sequence.test.ts`（新規）

```ts
import {
  applyInstantTiles,
  applyJumpStep,
  buildCelebrationAnnouncement,
  buildSettledDisplay,
  chunkTileKeys,
  collectCompletingUnitKeys,
  countDisplayedCompletedTiles,
  planJumpSequence,
  resolveCageState,
  resolveDisplayedTileState,
  rewindPendingTiles,
} from "@/features/path/jump-sequence"
import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"

const SECTION_NAMES = ["basics", "tenses-and-modals", "by-and-phrases", "practice"]

const TILE_KEYS = [...SECTION_NAMES.map(name => `passive-voice.${name}`), "passive-voice.test"]

const TILE_TITLES = ["受動態の基本", "時制と助動詞の受動態", "by と決まった言い回し", "練習", "章末テスト"]

const buildTarget = (key: string): LearningPathTile["target"] => {
  if (key === "passive-voice.test") return { chapter_key: "passive-voice", type: "grammar_test" }
  return { section_key: key, section_type: key.endsWith(".practice") ? "practice" : "read", type: "grammar_section" }
}

const buildUnit = (completedCount: number): LearningPathUnit => ({
  chapter_key: "passive-voice",
  completed_tile_count: completedCount,
  description: "API の説明でよく出る受動態を読む",
  is_completed: completedCount === TILE_KEYS.length,
  key: "passive-voice",
  order: 1,
  tiles: TILE_KEYS.map((key, index): LearningPathTile => ({
    completed_at: index < completedCount ? "2026-12-04T09:00:00.000Z" : null,
    key,
    kind: key === "passive-voice.test" ? "grammar_test" : "grammar_section",
    minutes: 9,
    state: index < completedCount ? "completed" : index === completedCount ? "current" : "upcoming",
    target: buildTarget(key),
    title: TILE_TITLES[index],
  })),
  title: "受動態",
})

describe("planJumpSequence", () => {
  describe("正常系", () => {
    it("演出待ちが 1 つなら、そのマスから現在地へ 1 回跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.tenses-and-modals", pendingTileKeys: ["passive-voice.basics"], units: [buildUnit(1)] })).toEqual({
        instantTileKeys: [],
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.basics", toTileKey: "passive-voice.tenses-and-modals" }],
      })
    })

    it("3 つまでは 1 マスずつ順に跳び、最後は現在地へ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.practice", pendingTileKeys: TILE_KEYS.slice(0, 3), units: [buildUnit(3)] }).steps).toEqual([
        { completesUnitKey: null, fromTileKey: "passive-voice.basics", toTileKey: "passive-voice.tenses-and-modals" },
        { completesUnitKey: null, fromTileKey: "passive-voice.tenses-and-modals", toTileKey: "passive-voice.by-and-phrases" },
        { completesUnitKey: null, fromTileKey: "passive-voice.by-and-phrases", toTileKey: "passive-voice.practice" },
      ])
    })

    it("3 つを超えたら、最後の前までをまとめて色を変え、最後の 1 マスだけ跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.test", pendingTileKeys: TILE_KEYS.slice(0, 4), units: [buildUnit(4)] })).toEqual({
        instantTileKeys: TILE_KEYS.slice(0, 3),
        steps: [{ completesUnitKey: null, fromTileKey: "passive-voice.practice", toTileKey: "passive-voice.test" }],
      })
    })

    it("ユニットの最後のマスはユニットの完了の印を付け、パスの最後なら行き先が無い", () => {
      expect(planJumpSequence({ currentTileKey: null, pendingTileKeys: ["passive-voice.test"], units: [buildUnit(5)] }).steps).toEqual([
        { completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", toTileKey: null },
      ])
    })
  })

  describe("異常系", () => {
    it("演出待ちが無ければ何もしない", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.basics", pendingTileKeys: [], units: [buildUnit(0)] })).toEqual({ instantTileKeys: [], steps: [] })
    })

    it("定義に無いキー（消したマス）は演出しない", () => {
      expect(planJumpSequence({ currentTileKey: "passive-voice.tenses-and-modals", pendingTileKeys: ["removed.tile", "passive-voice.basics"], units: [buildUnit(1)] }).steps).toHaveLength(1)
    })
  })
})

describe("rewindPendingTiles / buildSettledDisplay", () => {
  describe("正常系", () => {
    it("演出待ちのマスを完了から外し、最初に跳ぶマスを現在地にする", () => {
      const units = [buildUnit(2)]
      const plan = planJumpSequence({ currentTileKey: "passive-voice.by-and-phrases", pendingTileKeys: ["passive-voice.tenses-and-modals"], units })
      const display = rewindPendingTiles({ currentTileKey: "passive-voice.by-and-phrases", plan, units })
      expect([...display.completedTileKeys]).toEqual(["passive-voice.basics"])
      expect(display.currentTileKey).toBe("passive-voice.tenses-and-modals")
    })

    it("演出が無ければ api の状態のまま", () => {
      const units = [buildUnit(2)]
      const display = rewindPendingTiles({ currentTileKey: "passive-voice.by-and-phrases", plan: { instantTileKeys: [], steps: [] }, units })
      expect(display).toEqual(buildSettledDisplay({ currentTileKey: "passive-voice.by-and-phrases", units }))
    })
  })
})

describe("applyInstantTiles / applyJumpStep / resolveDisplayedTileState / countDisplayedCompletedTiles", () => {
  describe("正常系", () => {
    it("1 マス進めると、跳んだマスが完了になり、行き先が現在地になる", () => {
      const unit = buildUnit(1)
      const before = { completedTileKeys: new Set<string>(), currentTileKey: "passive-voice.basics" }
      const after = applyJumpStep(before, { completesUnitKey: null, fromTileKey: "passive-voice.basics", toTileKey: "passive-voice.tenses-and-modals" })
      expect(resolveDisplayedTileState(unit.tiles[0], before)).toBe("current")
      expect(resolveDisplayedTileState(unit.tiles[1], before)).toBe("upcoming")
      expect(resolveDisplayedTileState(unit.tiles[0], after)).toBe("completed")
      expect(resolveDisplayedTileState(unit.tiles[1], after)).toBe("current")
      expect(countDisplayedCompletedTiles(unit, after)).toBe(1)
    })

    it("まとめて色を変えたマスを完了に足す", () => {
      const display = applyInstantTiles({ completedTileKeys: new Set(["passive-voice.basics"]), currentTileKey: "passive-voice.practice" }, ["passive-voice.tenses-and-modals", "passive-voice.by-and-phrases"])
      expect([...display.completedTileKeys]).toEqual(["passive-voice.basics", "passive-voice.tenses-and-modals", "passive-voice.by-and-phrases"])
    })
  })

  describe("異常系", () => {
    it("鍵・取り残しのマスは api の状態のまま", () => {
      const tile = { ...buildUnit(0).tiles[4], state: "locked" as const }
      expect(resolveDisplayedTileState(tile, { completedTileKeys: new Set(), currentTileKey: "passive-voice.basics" })).toBe("locked")
    })
  })
})

describe("collectCompletingUnitKeys", () => {
  describe("正常系", () => {
    it("ユニットの最後のマスを跳ぶときだけユニットのキーを集める", () => {
      expect([...collectCompletingUnitKeys({ instantTileKeys: [], steps: [{ completesUnitKey: "passive-voice", fromTileKey: "passive-voice.test", toTileKey: null }] })]).toEqual(["passive-voice"])
      expect(collectCompletingUnitKeys({ instantTileKeys: [], steps: [] }).size).toBe(0)
    })
  })
})

describe("buildCelebrationAnnouncement", () => {
  describe("正常系", () => {
    it("1 マスなら完了したマスと次のマスの名前を読み上げる", () => {
      const units = [buildUnit(1)]
      const plan = planJumpSequence({ currentTileKey: "passive-voice.tenses-and-modals", pendingTileKeys: ["passive-voice.basics"], units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("『受動態の基本』を完了しました。次は『時制と助動詞の受動態』です。")
    })

    it("まとめて進んだときは数を、ユニットの完了とパスの最後も読み上げる", () => {
      const units = [buildUnit(5)]
      const plan = planJumpSequence({ currentTileKey: null, pendingTileKeys: TILE_KEYS.slice(1), units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("4 つのマスを完了しました。ユニット 1『受動態』を終えました。すべてのマスを終えました。")
    })
  })

  describe("異常系", () => {
    it("演出が無ければ空", () => {
      expect(buildCelebrationAnnouncement({ plan: { instantTileKeys: [], steps: [] }, units: [buildUnit(0)] })).toBe("")
    })
  })
})

describe("chunkTileKeys", () => {
  describe("正常系", () => {
    it("50 個ずつに分ける", () => {
      const keys = Array.from({ length: 120 }, (_, index) => `unit.tile-${index}`)
      expect(chunkTileKeys(keys).map(chunk => chunk.length)).toEqual([50, 50, 20])
    })
  })

  describe("異常系", () => {
    it("空なら空", () => {
      expect(chunkTileKeys([])).toEqual([])
    })
  })
})

describe("resolveCageState", () => {
  const lastTileKey = "passive-voice.test"

  describe("正常系", () => {
    it("ユニットの完了の演出中は opening", () => {
      const display = { completedTileKeys: new Set([lastTileKey]), currentTileKey: null }
      expect(resolveCageState({ display, isOpening: true, isReducedMotion: false, lastTileKey })).toBe("opening")
    })

    it("最後のマスが完了なら open、まだなら closed", () => {
      expect(resolveCageState({ display: { completedTileKeys: new Set([lastTileKey]), currentTileKey: null }, isOpening: false, isReducedMotion: false, lastTileKey })).toBe("open")
      expect(resolveCageState({ display: { completedTileKeys: new Set(), currentTileKey: lastTileKey }, isOpening: false, isReducedMotion: false, lastTileKey })).toBe("closed")
    })
  })

  describe("境界値", () => {
    it("動きを減らす設定では、演出中でも opening にせず open", () => {
      const display = { completedTileKeys: new Set([lastTileKey]), currentTileKey: null }
      expect(resolveCageState({ display, isOpening: true, isReducedMotion: true, lastTileKey })).toBe("open")
    })
  })
})
```

#### `apps/web/test/features/path/lumi-jump-keyframes.test.ts`（新規）

keyframes の数値が learning-path-motion.md の「2D での作り方」の表（踏み切り 0.1667・着地 0.7083、伸び縮みの値、不透明度の段）と食い違っていないことを確かめる。

```ts
import {
  buildLumiJumpKeyframes,
  calculateJumpVector,
  LUMI_JUMP_MS,
  LUMI_LANDING_MS,
  LUMI_TAKEOFF_MS,
} from "@/features/path/lumi-jump-keyframes"

const DOWNWARD = { dx: 70, dy: 125, lift: 100 }

const roundOffset = (offset: number | null | undefined): number => Number(offset?.toFixed(4))

describe("calculateJumpVector", () => {
  describe("正常系", () => {
    it("下のマスへ跳ぶときは、始点（高いほう）より 40px 上が頂点になるよう、直線の 48% の点から 100px 持ち上げる", () => {
      expect(calculateJumpVector({ from: { x: 210, y: 100 }, to: { x: 280, y: 225 } })).toEqual(DOWNWARD)
    })

    it("上のマスへ跳ぶときは、終点（高いほう）より 40px 上が頂点", () => {
      expect(calculateJumpVector({ from: { x: 280, y: 225 }, to: { x: 210, y: 100 } })).toEqual({ dx: -70, dy: -125, lift: 105 })
    })
  })

  describe("境界値", () => {
    it("その場で跳ぶ（パスの最後）は横に動かず 40px 上がる", () => {
      expect(calculateJumpVector({ from: { x: 136, y: 600 }, to: { x: 136, y: 600 } })).toEqual({ dx: 0, dy: 0, lift: 40 })
    })
  })
})

describe("buildLumiJumpKeyframes", () => {
  const keyframes = buildLumiJumpKeyframes(DOWNWARD)

  describe("正常系", () => {
    it("960ms の時計で、踏み切りは 0.1667（160ms）、着地は 0.7083（680ms）", () => {
      expect(LUMI_JUMP_MS).toBe(960)
      expect(roundOffset(LUMI_TAKEOFF_MS / LUMI_JUMP_MS)).toBe(0.1667)
      expect(roundOffset(LUMI_LANDING_MS / LUMI_JUMP_MS)).toBe(0.7083)
      expect(keyframes.mover.map(({ offset, transform }) => [roundOffset(offset), transform])).toEqual([
        [0, "translate(0px, 0px)"],
        [0.1667, "translate(0px, 0px)"],
        [0.7083, "translate(70px, 125px)"],
        [1, "translate(70px, 125px)"],
      ])
    })

    it("伸び縮みは足元を支点に、ため・踏み切り・飛ぶ・着地の値になる", () => {
      expect(keyframes.squash.map(({ offset, transform }) => [roundOffset(offset), transform])).toEqual([
        [0, "scale(1, 1)"],
        [0.1667, "scale(1.12, 0.84)"],
        [0.3021, "scale(0.92, 1.1)"],
        [0.4917, "scale(1, 1)"],
        [0.7083, "scale(0.96, 1.05)"],
        [0.7813, "scale(1.12, 0.86)"],
        [0.8892, "scale(0.98, 1.04)"],
        [1, "scale(1, 1)"],
      ])
    })

    it("idle と jump の不透明度は、踏み切りと着地の同じ offset に 2 つの値を置いて段で切り替わる", () => {
      expect(keyframes.idle.map(({ offset, opacity }) => [roundOffset(offset), opacity])).toEqual([
        [0, 1], [0.1667, 1], [0.1667, 0], [0.7083, 0], [0.7083, 1], [1, 1],
      ])
      expect(keyframes.jump.map(({ offset, opacity }) => [roundOffset(offset), opacity])).toEqual([
        [0, 0], [0.1667, 0], [0.1667, 1], [0.7083, 1], [0.7083, 0], [1, 0],
      ])
    })

    it("弧と影は飛ぶ区間の 48%（0.4267）で最大になる", () => {
      expect(keyframes.hop.map(({ offset, transform }) => [roundOffset(offset), transform])).toEqual([
        [0, "translateY(0px)"],
        [0.1667, "translateY(0px)"],
        [0.4267, "translateY(-100px)"],
        [0.7083, "translateY(0px)"],
        [1, "translateY(0px)"],
      ])
      expect(keyframes.shadow[2]).toEqual({ offset: expect.closeTo(0.4267, 4), opacity: 0.35, transform: "scale(0.45)" })
    })
  })

  describe("境界値", () => {
    it("どの要素も offset が 0 から始まり、減らずに 1 で終わる", () => {
      for (const frames of Object.values(keyframes)) {
        const offsets = frames.map(({ offset }) => offset ?? Number.NaN)
        expect(offsets[0]).toBe(0)
        expect(offsets.at(-1)).toBe(1)
        expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
      }
    })

    it("その場で跳ぶときは移動せず、弧だけ 40px 上がる", () => {
      const inPlace = buildLumiJumpKeyframes({ dx: 0, dy: 0, lift: 40 })
      expect(new Set(inPlace.mover.map(({ transform }) => transform))).toEqual(new Set(["translate(0px, 0px)"]))
      expect(inPlace.hop[2].transform).toBe("translateY(-40px)")
    })
  })
})
```

`jump-animation.ts`・`use-jump-celebration.ts`・`LightBurst.tsx`・`PathRewardCage.tsx` は DOM の動き（Web Animations API・CSS のアニメーション・スクロール）なので単体テストを書かず、アプリを起動した画面録画と Performance の記録で確かめる。

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/src ':!apps/web/src/app/globals.css' | grep -E '^\+.*(#[0-9a-fA-F]{3,8}\b|amber)'
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/package.json | grep -E '^\+.*("three"|@lottiefiles|@react-three)'
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/src | grep -E '^\+.*(-sheet\.webp|lumi-jump\.json|firefly-cage-open\.json)'
```

- 3 つの grep が何も返さない（色の直書きが無い C3。three・Lottie を足していない O12・D38。コマ送りの画像を使っていない O17）
- `verify-web-page` skill でホームを開き、コンソールの error が 0 件（D1）
- 開発ツールの通信で、`lumi-jump-motion.svg` が最初の HTML の後（ハイドレーションの後）に読まれ、演出待ちが無いホームでは読まれない。ページのソース（最初の HTML）に `lumi-jump-motion.svg` が無く、`<head>` に `<link rel="preload">` が無い
- Lighthouse（モバイル、本番ビルド）で、演出待ちがある `/` の LCP が main より悪くならない（3 回ずつの中央値）

演出待ちのマスを作る SQL（dev の DB。`celebrated_at` を NULL にする）：

```sql
DELETE FROM learning_path_completions
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');

INSERT INTO learning_path_completions (user_id, tile_key, tile_kind, completed_at, celebrated_at, created_at, updated_at)
SELECT u.id, t.tile_key, t.tile_kind, now() - ((10 - t.ord) || ' minutes')::interval,
       CASE WHEN t.ord <= :celebrated_count THEN now() END, now(), now()
FROM users u
CROSS JOIN (VALUES
  ('passive-voice.basics', 'grammar_section', 1),
  ('passive-voice.tenses-and-modals', 'grammar_section', 2),
  ('passive-voice.by-and-phrases', 'grammar_section', 3),
  ('passive-voice.practice', 'grammar_section', 4),
  ('passive-voice.test', 'grammar_test', 5)
) AS t(tile_key, tile_kind, ord)
WHERE u.email = 'alice@dev.local' AND t.ord <= :completed_count;
```

`psql` の変数で、`completed_count`（埋まったマスの数）と `celebrated_count`（そのうち演出を見せ終えた数）を変える。ローカルの 1 つめのユニットが受動態でないとき（M3-C0 で下書きを取り込んだ後など）は、`GET /api/path` の 1 つめのユニットのキーと種類に読み替える。M3-2 の後は `grammar_activity_id` カラムがあるが、NULL でよい。例：1 マスの演出は `-v completed_count=1 -v celebrated_count=0`、ユニットの完了は `-v completed_count=5 -v celebrated_count=4`、4 マス以上は `-v completed_count=5 -v celebrated_count=0`。bob で確かめるときは `alice@dev.local` を `bob@dev.local` に替える。

画面録画を `docs/screenshots/web-jump-motion/` に撮る（品質ゲートの D4・D44）。**本番ビルド（`pnpm --filter web build && pnpm --filter web start`）か dev サーバでアプリを起動し、実際のデータの画面で撮る**（試作の HTML や部品の一覧の画面では不可）。`?` のクエリは付けない。01〜04 を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px の幅で撮る（1 つの番号につき 4 本）。01〜03 は D4 で必須、04 は境界の確かめ。形式は mp4 / webm / GIF。

| 番号 | 中身 | 作り方 |
| --- | --- | --- |
| 01 | 1 マス | M3-5 と M3-7b の後なら、実際に現在地の節（`/grammar/passive-voice/basics`）を完了し、完了の区画の「ボードに戻る」でホームへ戻る。それより前なら SQL の `completed_count=1`・`celebrated_count=0` で `/` を開く（D71 (2)） |
| 02 | ユニットの完了（パスの最後のマスで、その場で跳んで蛍籠が開く） | SQL の `completed_count=5`・`celebrated_count=4` で `/`。ルミが籠の内側の手前で跳び、籠を見上げてから喜ぶ。ルミと籠が重ならず、375px でもボードの枠に収まる |
| 03 | 3 マス | SQL の `completed_count=3`・`celebrated_count=0` |
| 04 | 4 マス以上 | SQL の `completed_count=5`・`celebrated_count=0` |
| 05 | Performance | 01 と 02 を Chrome の Performance で記録し、50ms を超える長いタスクが無いスクリーンショット（D7） |

- 01 の通常の録画を 1 コマずつ送り、終えたマスの塗り替えが、ルミのため（つぶれ）が終わって `jump` の絵に替わるコマ（踏み切り 160ms）と同時に始まること、飛んでいる間に羽が羽ばたいて見えること、着地で `idle` に戻っても足の位置がずれないことを確かめ、そのコマの画像を PR に載せる。
- 02 の通常の録画を 1 コマずつ送り、籠の屋根が台から離れるコマ・光の中で縮んで消えるコマ、光の粒が籠の口から出るコマの画像を PR に載せる。
- **相互レビューのエンジニアとディレクタも、自分の環境でアプリを起動して 01〜03 を動かし、自分で録画して確かめる**（作者の録画を見るだけでは不可）。結果は PR 本文の「相互レビューの記録」とディレクタの判定に書く。
- 利用者の視点（H0〜H3）は「完了条件」の流れで確かめ、PR 本文の「利用者の視点」の表に書く。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（1 マス） | alice、埋まったマスなし | 現在地の節を完了してホームへ戻る（M3-5・M3-7b の前は SQL の `completed_count=1`・`celebrated_count=0`） | 1 秒ほどでルミが 2 つめの節のマスへ跳ぶ（ためでつぶれ、踏み切りで `jump` の絵に替わって羽ばたき、伸び縮みしながら弧を描き、着地で `idle` に戻る）。1 つめのマスが踏み切りで黄緑になる。点灯と着地の音。次の 1 マスのカードは 2 つめの節のマスの横にあり、演出中も押せる。録画 01 |
| 一度だけ | 01 の後 | ホームを再読み込みする。別のブラウザ（シークレットウィンドウで `/api/dev/login?as=alice`）で開く | どちらも演出が出ない。`SELECT celebrated_at FROM learning_path_completions` が入っている |
| 境界（3 マス） | alice、SQL `completed_count=3`・`celebrated_count=0` | `/` | 3 回続けて跳ぶ。録画 03 |
| 境界（4 マス以上） | alice、SQL `completed_count=5`・`celebrated_count=0` | `/` | 最初の 4 マスがまとめて黄緑になり、最後のマスでその場で跳び、ユニットの完了の祝い。録画 04 |
| ユニットの完了 | alice、SQL `completed_count=5`・`celebrated_count=4` | `/` | ルミが報酬のマスの籠の内側の手前でその場で跳ぶ。着地から蛍籠が開き（ため → 屋根が外れて浮く → 骨が開く → 光の玉が上がって光の柱 → 屋根が光の中で縮んで消える）、200ms 後に籠の口からホタル（光の粒）が出る。ルミは籠を見上げ、900ms で喜ぶ。帯のバーが 5 / 5 で ✓ と縁の光。2 秒以内に終わり、籠は開いた形のまま残る。「次の章は準備ができたら出ます。」が出る。375px と 1280px で、ルミと籠が重ならずボードの枠に収まる。録画 02 |
| 飛ばす | 01 と 02 と同じ | 演出の途中（跳んでいる間と、籠が開いている間）で画面を押す（または任意のキー） | すぐに最後の状態になり（籠は開いた形）、記録される（再読み込みで出ない） |
| 途中で離れる | 01 と同じ | 演出の途中でブラウザの再読み込みのボタンを押す | 再読み込みの後にもう一度演出する |
| reduced motion | OS の設定をオン | 01 と 02 | `lumi-jump-motion.svg` を読まない（通信に出ない）。ルミは静止画で、消えて次のマスに現れ、マスは 200ms で黄緑に。光の粒・揺れ・伸び縮みが無い。ユニットの完了は籠が開いた形に 200ms で替わり、ルミは `celebrate` の静止画。録画 01・02 の reduced motion |
| 効果音オフ | 節の確認問題か解答画面で効果音をオフ | 01 と同じ | 音が鳴らない（C9） |
| 遅い回線 | 開発ツールの通信を「Slow 4G」。もう 1 回は `lumi-jump-motion.svg` をブロック | 01 と同じ | ホームの最初の表示（ボードとルミ）が `jump` の絵を待たずに出る。読めれば 2 枚の切り替えで跳ぶ。ブロックしたときは 1.5 秒以内に始まり、`idle` のまま伸び縮みと弧で跳ぶ（ルミが消えるコマが無い）。コンソールに error が出ない |
| 読み上げ | VoiceOver | 01 と同じ | 演出の後に「『受動態の基本』を完了しました。次は『時制と助動詞の受動態』です。」。演出中にフォーカスが動かない |
| エラー（記録の失敗） | api を止めてから演出を最後まで見る | 演出の後に api を起こしてホームを開き直す | 画面は崩れず、開き直すともう一度演出する（記録できていないため） |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');`（bob で確かめたときは `bob@dev.local` も）。

参考のサービスとの比較（C-2 の「進み（ホーム・ボード）」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ マスの完了が演出で分かる（C8 を満たしたうえで） | Duolingo の学習パス（レッスンを終えて戻るとノードが塗られ、次へ進む） | 踏み切りでマスが塗られ、ルミが次へ跳ぶ。reduced motion でも色の変化で分かる |
| ★ 開いた瞬間に「次にやること」が 1 つに決まっている | 同上 | 演出の間も次の 1 マスのカードが api の現在地のマスの横にあり、主要ボタンを押せる |
| ★ 現在地がスクロールせずに見える | 同上 | 跳ぶ前のマスと着くマス（カード）が両方見える位置にスクロールしてから始める |
| 節目だけ大きく | Duolingo の節目のアニメーション（宝箱） | 毎回の跳びは約 1 秒、ユニットの完了だけ蛍籠が開く（宝箱の形をまねない） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| **アニメーションは必須の機能で、静止画の差し替えだけの実装では完了にしない**（D44）。ルミが `idle` → `jump` → `idle` の 2 枚の切り替えと伸び縮み・弧で跳び、羽が羽ばたいて見える | 録画 01〜04 |
| **D4（D44）**：本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、1 マス・3 マス・ユニットの完了（その場で跳んで籠が開く）の 3 つを、通常と reduced motion の両方、375px と 1280px で録画（mp4 / webm / GIF）して PR に載せる | 録画 01〜03（4 本ずつ） |
| **相互レビューのエンジニアとディレクタが、自分でアプリを起動して同じ演出を動かし、自分で録画して確かめた**（作者の録画を見るだけでは不可） | PR 本文の「相互レビューの記録」とディレクタの判定 |
| **H0〜H3（利用者の視点）**：相互レビューのエンジニアとディレクタが、それぞれ bob（初めての人。埋まったマスなし）と alice（学習中の人。埋まったマスあり）として、文法の節を終える → 完了の区画の「ボードに戻る」でホームに戻る → ジャンプ（alice はユニットの完了も）を見る → 次の 1 マスのカードから次の節へ、を最初から最後まで操作する（M3-5・M3-7b の前は SQL で演出待ちを作って `/` を開くところから）。375px を含める。操作が簡単か（H1：演出の間に迷わない・カードを押せる・待たされない・押せば飛ばせる）、学べるか（H2：どの節を終えて次に何を学ぶかが分かる）、続けたくなるか（H3：進んだことが見えて達成感がある・ユニットの完了で蛍籠が開く・何度も見て面倒に感じない）を判定し、気づいた点に主要・軽い・範囲の外を付ける | PR 本文の「利用者の視点」の表（レビュアーとディレクタの行） |
| 終えたマスの塗り替えが踏み切り（160ms。`jump` の絵に替わるコマ）と同時に始まる。羽が羽ばたいて見える | 録画 01 のコマ送りの画像 |
| ★ 2 枚の切り替え・マスの塗り・現在地の切り替えが 1 つの時計（960ms、同じ `startTime`）から決まり、`setTimeout` で合わせていない | コードの確認（`jump-animation.ts`）と録画 01 |
| ユニットの完了で蛍籠が開き、ルミと籠が重ならず、375px でもボードの枠に収まる | 録画 02（375px と 1280px） |
| 籠の屋根が「外れる」と読める（M2-11 で、屋根は真上に外れて光の中で縮んで消える形にした。ディレクタが判定の録画で見る。読めなければ M2-11 の SVG と CSS を直す。D64 (5)） | 録画 02 のコマ送りの画像（屋根が台から離れるコマ・消えるコマ） |
| 光の粒が籠の口から出る | 録画 02 のコマ送りの画像 |
| 1.5 秒以内に終わる（ユニットの完了は 2 秒以内）。押すと最後の状態まで飛ぶ | 録画の長さ（1 マスの跳び）と D3 の「飛ばす」。2〜3 マスをまとめて進んだときは 1 マスずつ跳ぶ（README の仕様）ことを PR に書く |
| ページを開き直しても、別のブラウザで開いても 2 回目は出ない | D3 の「一度だけ」 |
| 演出中にフレームが大きく落ちない（Chrome の Performance で記録し、50ms を超える長いタスクが無い） | Performance の記録 05（D7） |
| 演出にだけ使う SVG（`lumi-jump-motion.svg`・喜ぶ・見上げる絵）を最初の HTML で読まない。LCP が main より悪くならない。読めないときは `idle` のまま跳ぶ | 通信の記録・ページのソース・Lighthouse・D3 の「遅い回線」 |
| ★ 演出の順番・巻き戻し・読み上げ・籠の状態・跳ぶ向き・keyframes の純関数の全部の分岐にテストがある（E6） | `jump-sequence.test.ts`・`lumi-jump-keyframes.test.ts` |
| ★ `apps/web` の依存に `three` と `@lottiefiles/*` の新しい追加が無く、コマ送りの画像を使っていない（O12・O17・D38） | 上のコマンドの grep |
| ★ 効果音が設定で止まる（C9）。色の直書きが無い（C3） | D3 の「効果音オフ」と grep |

## 次の step での利用

- **M3-5・M3-6（文法の節の完了・章末テストの結果）**: 「ボードに戻る」で `/` に戻ると、この演出が出る（読解の結果と単語帳のふりかえりからは戻らない。O16）
- **step10（M2-10 節目）**: `LightBurst`（光の粒）を、連続日数の節目のお祝いで `proud` のルミの中心から出す（`delayMs` は 0 のまま）
- **M3-7（文法のユニット）**: M3-7b は文法のマスを現在地のときだけ埋めるので、取り残しのマスは埋まらず、跳ぶ列にも入らない
- **M5-4（鍵のマス）**: 「飛ばして先へ」で鍵のマスを越えるときの跳び方（鍵のマスは黄緑にしない）を、この部品（`buildLumiJumpKeyframes`・`playJumpStep`）で作る
- **M7-0（遅い端末の CPU）**: ボードのルミ（動く SVG）と、演出の間だけ置く `jump` の絵（羽ばたき 0.16 秒）の描画の負荷を、CPU 4 倍遅くした Chrome の Performance で測る（D74 (d)）
- **意図的に省いたもの**: 現在地のマスの中の段階の点、満点の印の演出、2〜3 マスの演出を短くする規則（README の仕様のまま 1 マスずつ）、次の 1 マスのカードの出方の動き（learning-path-motion.md の「時間の流れ」の 960ms の行。カードは演出の間も api の現在地に出しておく）、ユニットを終えた後に次のユニットの見出しまでスクロールする動き（learning-path-motion.md の「蛍籠の部品」）
