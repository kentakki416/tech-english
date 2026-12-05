# step6: ジャンプの演出（M2-6）

マスを終えてホームに戻ったとき、ルミが終えたマスから次のマスへ跳び、踏み切った瞬間に終えたマスが足元から黄緑に塗り替わる演出を作る（D9）。ルミの体は 3D のモデルから書き出した 15 コマのスプライトシート（羽ばたきと伸び縮み入り。O14）で、マスの色が変わる時刻はコマの番号で合わせる。ユニットの最後のマス（報酬のマス）を終えたときは、蛍籠が開き（書き出した 18 コマのコマ送り。O13）、籠からホタル（CSS の光の粒）が出て、ルミが喜び、見出しの帯のバーが 100% になる。演出が終わったら（飛ばしたときも）、見せたマスを api に記録し、同じ完了で 2 回演出しない。仕様は [README の「ジャンプの演出」](../README.md#ジャンプの演出)、時間・曲線・要素の分け方・コマの表・報酬のマスの並べ方は [learning-path-motion.md の「ジャンプの動き」](../../../relaunch/design/learning-path-motion.md#ジャンプの動き) と試作の `advance()` が正本。

O16 でボードは文法の章の 1 本道になった（`relaunch/decisions.md` の D68）。跳ぶのは文法のマス（節の完了・章末テストの採点の後にホームに戻ったとき）だけで、読解の提出と単語帳の答えではマスが埋まらないので跳ばない（D69 (4)）。章末テストのマスがユニットの最後（報酬のマス。蛍籠）。M3-5（節の完了の区画）と M3-7b（文法の活動でマスを埋める）より先にこの step を作るときは、演出待ちのマスを SQL で作って録画してよい（D71 (2)。下の「動作確認」）。

**アニメーションは必須の機能で、静止画の差し替えだけの実装では完了にしない**（`decisions.md` の D44）。確かめ方は、本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を撮って PR に載せる（品質ゲートの D4）。相互レビューのエンジニアとディレクタも自分で起動して録画する。

step5 のボードは api の返す状態をそのまま描いている。この step では、演出待ちのマス（`pending_celebration_tile_keys`）を「まだ」に巻き戻した状態から描き始め、1 マスずつ進めて、最後に api の状態にそろえる。ルミの移動と弧は Web Animations API、ルミの体は 3D から書き出したスプライトシートのコマ送り（読めないときは静止画の差し替え）で作る。アプリで Three.js（WebGL）と Lottie は使わない（O12・D38）。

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
| `apps/web/src/features/path/jump-sequence.ts`（新規） | 演出の順番・巻き戻した状態・跳ぶ向き・読み上げの文・籠の状態の純関数 |
| `apps/web/src/components/features/path/jump-animation.ts`（新規） | Web Animations API で動かす処理（ため・飛ぶ・着地・点灯・光の輪・光の粒・動きを減らすとき） |
| `apps/web/src/components/features/path/use-jump-celebration.ts`（新規） | 演出を順に進め、飛ばす操作を受け、終わったら記録する hook |
| `apps/web/src/features/path/lumi-jump-frames.ts`（新規） | ジャンプのコマの表（M1-13 が書き出す `lumi-jump.json` を import）から、区間ごとのコマ送りのキーフレームとコマの枠の位置を作る純関数 |
| `apps/web/src/libs/image-loader.ts`（新規） | スプライトシートを 1 回だけ読んで decode する（最初の表示の後） |
| `apps/web/src/components/features/path/LightBurst.tsx`（新規） | CSS の光の粒（ホタル）。蛍籠と M2-10 の節目で使う |
| `apps/web/src/components/features/path/FireflyCage.tsx` | step5 の閉じた籠・開いた籠に、開くコマ送り（`opening`）を足す |
| `apps/web/src/components/features/path/PathBoard.tsx` | 演出の状態で描く。読み上げの領域。籠の状態 |
| `apps/web/src/components/features/path/PathTile.tsx` | 塗りの層（`data-tile-part="light"`）と点灯中の文字の色 |
| `apps/web/src/components/features/path/PathConnectors.tsx` | 光る点線を、マスク（`data-connector-reveal`）で手前から見せる |
| `apps/web/src/components/features/path/PathLumi.tsx` | `isFloating`（演出中は揺らさない）と、スプライトシートの枠（`data-lumi-part="sheet"`） |
| `apps/web/src/components/features/path/PathUnitHeader.tsx` | 完了の ✓ と、祝う間の縁の光 |
| `apps/web/src/components/ui/Lumi.tsx` | 変えない（`jump`・`celebrate`・`look-up-left`・`look-up-right` の WebP と `resolveLumiSrc(pose, size)` は M1-14・M1-15 で入っている） |
| `apps/web/src/libs/prefers-reduced-motion.ts` | step4 が作ったものを使う（変えない） |
| `apps/web/src/libs/sound-effects.ts` | `playTileLight`・`playLanding`（Web Audio の合成） |
| `apps/web/src/features/path/path.api.ts` | `pathApi.acknowledgeCelebrations` |
| `apps/web/src/app/(with-nav)/(home)/actions.ts`（新規） | `acknowledgePathCelebrationsAction` |
| `apps/web/src/app/(with-nav)/(home)/page.tsx` | 演出待ちのキーと Server Action をボードに渡す |
| `apps/web/test/features/path/jump-sequence.test.ts`・`lumi-jump-frames.test.ts`（新規） | テスト |
| `docs/screenshots/web-jump-motion/` | 画面録画（通常と reduced motion、375px と 1280px）と Performance の記録 |

使う素材（この step では作らない）：`apps/web/public/characters/lumi/motion/lumi-jump-sheet.webp`・`lumi-jump.json`（M1-13）、ルミの静止画の WebP（M1-14・M1-15）、`apps/web/public/characters/firefly-cage/` の籠の静止画と `firefly-cage-open-sheet.webp`・`firefly-cage-open.json`（M2-11）。`apps/web` の依存（`package.json`）は変えない。

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ジャンプ | `relaunch/design/prototypes/index.html` の「学習パス」の「1 マス進む」（`advance()`・`finishStep()`・`emitBurst()`・`emitSparks()`。URL に `?slow=10` で 10 倍遅く見られる） | ため 160ms → 飛ぶ 520ms → 着地 280ms、3 つの入れ子の箱、影、光の輪、光の粒、点線が手前から光る、次のマスが沈む |
| 4 コマ | `relaunch/design/prototypes/screenshots/path-sequence.png` | 前・踏み切り・飛んでいる途中・着地の後 |
| ルミのコマ送り | `relaunch/design/prototypes/3d/index.html` の 4 節「書き出したコマを DOM のマスで動かす」（`setupDomDemo`） | スプライトシートを DOM のマスの上で動かし、移動と弧は DOM、コマはシートの番号で送る |
| 最後のマス | `relaunch/design/prototypes/3d/index.html` の 2 節（「1 マス進む」を 3 回）と `relaunch/design/prototypes/3d/screenshots/board-last-tile-sequence.png` | 籠は外側の奥、ルミは内側の手前に着地し、籠を見上げてから喜ぶ。ルミと籠が重ならず、ボードの枠に収まる |
| 蛍籠が開く | `relaunch/design/prototypes/3d/index.html` の 3 節（「箱を開ける」）と `screenshots/reward-open-sequence.png` | ため → 屋根が外れる → 骨が開く → 光が上がる → ホタル。1.2 秒 |

モックとの違い：

- 試作は「1 マス進む」のボタンで動かす。実装はホームを開いたときに、演出待ちのマスがあれば自動で動かす
- 試作の音は WebAudio の合成。learning-path-motion.md は「短い音声ファイルにする」と書いているが、今の web は音声ファイルを持たず合成している（`libs/sound-effects.ts`）ので、合成のまま足す（README の「資料の食い違い」）
- 2D の試作の跳びは SVG の差し替え。実装は 3D から書き出したコマ送り（3D の試作の 4 節と同じ作り）
- 3D の試作は報酬のマスを独立の 1 マスにし、着地で籠を開けている。実装は最後のマス（仕上げの 1 問）を終えたときに開く（learning-path-motion.md の「ユニットを終えたとき」）
- 帯の光は試作に無い。learning-path-motion.md の「ユニットを終えたとき」で作る

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step5（M2-5） | `PathBoard`・`PathTile`・`PathConnectors`・`PathLumi`・`PathUnitHeader`・`path-layout.ts`・`path-labels.ts`・`pathApi` | 前提 |
| step2（M2-2） | `pending_celebration_tile_keys`、`POST /api/path/celebrations`、`acknowledgePathCelebrationsRequestSchema` | 前提 |
| M1-13 | `lumi-jump-sheet.webp`・`lumi-jump.json`（15 コマ、踏み切り = コマ 3、着地 = コマ 11） | 前提 |
| M1-14・M1-15 | ルミの WebP（`idle`・`jump`・`celebrate`・`look-up-left`・`look-up-right`）と `resolveLumiSrc(pose, size)` | 前提 |
| M2-11 | 蛍籠の静止画と `firefly-cage-open-sheet.webp`・`firefly-cage-open.json` | 前提 |
| step5 の報酬のマス | `FireflyCage`（閉じた・開いた）、マスの `data-lumi-stand-x`・`data-lumi-stand-y`（ルミの足のずれ） | 前提 |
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
    P-->>B: units・現在地・演出待ち・acknowledgeAction
    B->>B: planJumpSequence・rewindPendingTiles<br/>（演出待ちのマスを「まだ」に巻き戻し、ルミをそこに置く）
    B->>B: スプライトシートを読み始める（最初の表示の後。1 回だけ）
    B->>B: 現在地へスクロール（step5）→ 300ms 待つ → シートを最大 1.5 秒待つ
    loop 跳ぶマスごと（3 マスまで）
        B->>A: playJumpStep
        A->>A: ため 160ms（コマ 0〜2）
        A->>B: onTakeoff（コマ 3 の始まり。点灯の音）
        A->>A: マスの塗り 360ms・光の輪・飛ぶ 520ms（コマ 3〜10）・点線が光る
        A->>B: onLand（コマ 11 の始まり。着地の音・状態を 1 マス進める）
        A->>A: 光の粒・次のマスが沈む・着地 280ms（コマ 11〜14）
        opt ユニットの最後のマス
            B->>B: 蛍籠が開く（1.2 秒）・籠からホタル・帯のバーが 100%・ルミが喜ぶ（その場で跳んだときは見上げてから）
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
2. `rewindPendingTiles` で、演出待ちのマスを「まだ」にした表示の状態を作り、ルミを最初に跳ぶマスに置く。サーバーで描く HTML もこの状態になる（読み込みの後に完了の色から灰色へ戻るちらつきが無い）
3. step5 のスクロールで最初に跳ぶマスが画面の上から 40% に来る（次のマスは 125px 下なので一緒に見える）。300ms 待ってから始める
4. まとめて色を変えるマスがあれば、塗りの層を 200ms で出してから状態に足す
5. 跳ぶマスごとに、ため（コマ 0〜2）→ 踏み切り（コマ 3 の始まり。点灯の音・塗り・光の輪）→ 飛ぶ（外側の箱で横と直線の縦、内側の箱で弧の持ち上げ、いちばん内側の箱でコマ 3〜10、影、点線）→ 着地（コマ 11 の始まり。着地の音・状態を進める・光の粒・次のマスが沈む・コマ 11〜14）。シートが読めていないときは、いちばん内側の箱をつぶして伸ばし、静止画を `jump` に差し替える
6. ユニットの最後のマスなら、着地から蛍籠のコマ送りを再生し（1.2 秒）、200ms 後に籠の口から光の粒を出し、帯のバーが 100% に伸びて縁が光る。ルミは次のマスで `celebrate`。パスの最後のマス（その場で跳ぶ）なら籠の方を見上げ（`look-up-*`）、着地から 900ms で `celebrate` に替える。着地から 1.28 秒で戻す
7. 全部終えたら、表示を api の状態にそろえ、`aria-live` の領域に「『受動態の基本』を完了しました。次は『時制と助動詞の受動態』です。」を入れ、`acknowledgePathCelebrationsAction` で演出待ちのキーを全部送る
8. 演出の途中で画面を押す・キーを押すと、動いているアニメーションをすべて `finish()` し、残りの跳ぶマスを飛ばして 7 へ進む
9. 演出の途中で画面を離れた（再読み込み・タブを閉じる・戻る）ときは、送らない。次にホームを開いたときにもう一度演出する

## 画面の状態

| 状態 | 条件 | 動き | 長さの目安 |
| --- | --- | --- | --- |
| 演出なし | 演出待ちが無い | step5 のまま | ― |
| 1 マス | 演出待ちが 1 つ | 1 回跳ぶ。着地の後に吹き出しが出る | 約 1.2 秒（ため 160 + 飛ぶ 520 + 着地 280 + 吹き出し 240） |
| 2〜3 マス | 演出待ちが 2〜3 つ（別の端末で学んだなど） | 1 マスずつ順に跳ぶ | 1 マスあたり約 1 秒 |
| 4 マス以上 | 演出待ちが 4 つ以上 | 最後の 1 マスの前までを 200ms でまとめて黄緑にし、最後の 1 マスだけ跳ぶ | 約 1.4 秒 |
| ユニットの完了 | 跳ぶマスがユニットの最後 | 着地から蛍籠が開き、籠からホタル、ルミが次のマスで喜び、帯のバーが 100% で ✓ と縁の光 | 約 1.96 秒（跳ぶ 0.68 秒 + 祝う 1.28 秒） |
| パスの最後 | 跳ぶマスがパスの最後のマス（次のマスが無い） | その場で跳ぶ（籠の内側の手前のまま、横に動かず 40px 上がって戻る）。着地から籠が開き、ルミは籠を見上げ、900ms で喜ぶ | 約 1.96 秒 |
| 動きを減らす | `prefers-reduced-motion: reduce` | スプライトシートを読まない。ルミが 120ms で消え、マスの黄緑が 200ms で濃くなり、ルミが次のマスに 120ms で現れる。光の輪・光の粒・揺れは無し。ユニットの完了は籠を開いた形の静止画に 200ms で替え、ルミの `celebrate` を 0.6 秒 | 1 マス約 0.44 秒 |
| 飛ばした | 演出中に画面を押す・キーを押す | すぐに最後の状態 | ― |
| スプライトシートが間に合わない | 演出を始めてから 1.5 秒で読めない・読み込みに失敗 | 静止画の差し替え（`idle` → `jump` → `idle`）と、いちばん内側の箱のつぶれと伸び（learning-path-motion.md の値）で跳ぶ。コンソールに error を出さない | ― |
| 籠のコマ送りを読めない | `firefly-cage-open-sheet.webp` の失敗 | 開いた籠の静止画に 200ms で替え、光の粒は出す | ― |

## 設計方針

- **巻き戻した状態から描く**。api は「埋まった」状態を返すので、そのまま描くと完了の色で出てから演出で灰色に戻ることになる。`rewindPendingTiles` で演出待ちのマスを除いた状態を初めの表示の状態にし、サーバーで描く HTML からその状態にする。演出の後は `buildSettledDisplay` で api の状態にそろえる（途中で失敗しても最後に正しい状態になる）
- **状態は React、動きは Web Animations API**。マスの色・現在地・ルミの場所は React の状態（`PathDisplayState`）で描き、動きは要素に `element.animate()` をかける。着地で状態を進めるときは `flushSync` で DOM をその場で書き換えてから、移動のアニメーションを `cancel()` する（同じタスクの中で行うので、元の位置に戻る 1 コマが描かれない）
- **3 つの入れ子の箱を別々に動かす**（motion の「軌道」）：外側（`mover`）は横と直線の縦を `ease-travel` で、内側（`hop`）は弧の持ち上げ（0 → 頂点 → 0、頂点は全体の 48%）を上がり `cubic-bezier(0.2, 0.6, 0.35, 1)`・下り `cubic-bezier(0.6, 0, 0.8, 0.4)` で、いちばん内側（`squash`）にはスプライトシートの枠を置いてコマを送る（シートが読めていないときだけ、ここでつぶれと伸びを動かす）。3 つを合成すると弧になる。頂点の高さは「高いほうのマス」より 40px 上（`calculateJumpVector`）
- **跳ぶ距離はマスの要素の位置から測る**（`getBoundingClientRect` の中心に、マスの `data-lumi-stand-x`・`data-lumi-stand-y`（ルミの足のずれ。ふつうのマスは (0, -20)、報酬のマスは籠の内側の手前 (±24, +6)。step5）を足した点どうしの差）。マスの位置は画面幅で変わるので、Lottie で固定の動きを作らない（D10）。ユニットをまたぐ跳び（最後のマスから次のユニットの最初のマス）も同じ測り方で済む
- **動かすのは `transform`・`opacity`・`clip-path` と、点線のマスクの `stroke-dashoffset` だけ**。レイアウトを動かさない（D7 の長いタスクを出さない）
- **点線は 2 本重ねる**：灰色の点線と、黄緑の点線。黄緑の点線にマスク（太い実線、`pathLength=1`）をかけ、`stroke-dashoffset` を 1 → 0 にして手前から見せる。マスクは輝度で効くので白（`white`）で描く（色のトークンではなく、見える色ではないため C3 の対象外。`#` の直書きもしない）。マスクの線の端は `butt` にする（`round` だと隠しているときに始点に丸が 1 つ見える）
- **塗りの層**：マスの中に `data-tile-part="light"` の層を置き、`clip-path: circle(0% → 100% at 50% 62%)` を 360ms の `ease-out-soft` で広げる（足元から塗り替わる）。塗っている間はアイコンを `on-primary` にする。着地で状態が完了になったら層のアニメーションを外す（完了の見た目と同じなので変わらない）
- **光の輪と光の粒は使い捨ての要素**：マスの中に `span` を足して動かし、終わったら消す。クラスは文字列で書く（Tailwind が `jump-animation.ts` から拾う）。光の粒は着地したマスに 6 個（半径 34〜46px の上向きの扇形）。ユニットの完了の粒は蛍籠の口から `LightBurst`（18 粒、learning-path-motion.md の「光の粒（ホタル）」）
- **2〜3 マスは 1 マスずつ跳ぶ**（README・motion）。品質ゲートの C8 の「1.5 秒以内」は 1 回の跳び（1 マス）の長さとして確かめる。2〜3 マスまとめて進んだ日は最長で約 3 秒になるが、押せば飛ばせる。4 マス以上は最後の 1 マスだけ跳ぶので 1.5 秒以内
- **ユニットの完了は 2 秒以内**：着地（踏み切りから 0.68 秒）の時点から蛍籠のコマ送り（1.2 秒）とバーの伸び（600ms）を始め、200ms 後に光の粒を出し、着地から 1.28 秒で戻す。合わせて約 1.96 秒
- **飛ばす**：演出中は `window` の `pointerdown` と `keydown` を受け、ボードの中の終わりのあるアニメーション（無限に繰り返す輪の脈打ちは除く）を `finish()` する。待ちの `setTimeout` も飛ばす。演出中もマスやボタンは押せる（押した操作は止めない）。押してページを移るときも、飛ばした扱いで記録してから移る
- **記録の時機**：最後まで終えたとき・飛ばしたときに、演出待ちのキーを全部（定義に無いキーも）送る。画面を離れて部品が外れたら送らない。送るのに失敗しても画面は変えない（次にホームを開いたときにもう一度演出するだけ）。50 個を超えたら 50 個ずつ送る（api の上限）。送った後に `revalidatePath` はしない（ボードの表示はもう最後の状態で、次に開くときは取り直すため）
- **Server Action はページから props で渡す**（今の `reviewAction`・`submitAction` と同じ形）。`actions.ts` は `(home)` の中に置く（F5）
- **動きを減らす設定**：演出を始めるときに `matchMedia` で読み、試作の `isReduced` の流れ（消える → 色を濃くする → 現れる）にする。スプライトシートを読まず、光の輪・光の粒・揺れ・ポーズの差し替えをしない。蛍籠は開いた形の静止画に 200ms で替える。音は効果音の設定だけに従う（motion）
- **音**：点灯（B5 988Hz → E6 1319Hz を 80ms ずらして重ねる正弦波、約 360ms）と着地（330Hz の三角波、約 90ms）を Web Audio で合成する。音量の山は今の「シュッ」と同じ 0.12（着地は 0.1）にし、選択肢の音と並べて聞いて大きすぎれば下げる。オフなら鳴らさない（C9）。節の完了の区画・章末テストの結果の「ボードに戻る」を押して画面を移った場合はページに操作の履歴があるので鳴る。URL を直接開いたときにブラウザに止められたら黙って鳴らさない（今の `playWith` のまま）
- **ルミのコマ送り（O14）**：ジャンプのルミは M1-13 が書き出した `lumi-jump-sheet.webp`（15 コマを横に並べた 1 枚）。いちばん内側の箱の中に、足の位置を静止画とそろえた枠（静止画の 1.0833 倍。`calculateSheetBox`）を置き、その中でシートを `transform: translateX(-コマ番号 × 100 / 15 %)` で送る（合成だけで動き、レイアウトも描き直しもしない）。ため・飛ぶ・着地の 3 区間ごとに Web Animations のアニメーションを 1 つずつかけ、キーフレームはコマの始まりの時刻に `offset` を置いて `steps(1, end)` で切り替える。区間の境目がコマ 3（160ms）とコマ 11（680ms）の始まりなので、`onTakeoff`（マスの塗り替え）と `onLand`（現在地を進める）がコマの番号と同時になる（learning-path-motion.md の「コマ送り」）。コマの表は `lumi-jump.json` を import し、web に同じ値を書かない
- **シートを読む時期**：演出待ちのマスがあり、動きを減らす設定でないときだけ、演出の `run()` の最初（ハイドレーションの後）に `loadImageOnce` で読み始める（ユニットの完了があるときは蛍籠のシートも）。`react-dom` の `preload` は使わない（最初の HTML に `<link rel="preload">` が入り、最初の表示と取り合う）。スクロールと 300ms の待ちの後、最大 1.5 秒待っても読めなければ、静止画の差し替えとつぶれ・伸びで跳ぶ（演出を止めない）
- **静止画**：跳ばないときのルミ・`celebrate`・`look-up-*` は M1-15 の WebP（`resolveLumiSrc(pose, size)`）。演出があるときは使う静止画をシートと同じ時期に読む
- **蛍籠（O13）**：報酬のマスの籠（step5 の `FireflyCage`）を、ユニットの完了の着地で `opening` にする。`opening` は M2-11 の `firefly-cage-open-sheet.webp`（18 コマ、15 コマ / 秒）を 1.2 秒で送り、終わったら開いた籠の静止画にする。200ms 後に籠の口から `LightBurst` を出す。シートはユニットの完了がある演出のときだけ、ジャンプのシートと同じ時期に読む
- **報酬のマスでの立ち位置**：籠はマスの外側の奥、ルミは内側の手前（step5。learning-path-motion.md の「報酬のマス」）。パスの最後のマスでその場で跳ぶときもこの位置のまま跳び、籠が開く間は籠の方を見上げる静止画（籠が左なら `look-up-left`）にし、着地から 900ms で `celebrate` にする。ルミと籠が重ならず、375px でもボードの枠に収まる
- **アプリで Three.js（WebGL）と Lottie を使わない**（O12・D38）。3D は書き出した WebP だけを使う。`apps/web/package.json` に依存を足さない
- **読み上げ**：演出は飾り。演出が終わったら `aria-live="polite"` の領域で「『〜』を完了しました。次は『〜』です。」（ユニットの完了は「ユニット 1『受動態』を終えました。」を足す）。演出中にフォーカスを動かさない

## 対応内容

### `apps/web/src/features/path/jump-sequence.ts`（新規）

```ts
import type { TilePoint } from "@/features/path/path-layout"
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

export type JumpVector = {
  dx: number
  dy: number
  height: number
}

export const MAX_SEQUENTIAL_JUMPS = 3

export const JUMP_APEX_MARGIN = 40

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

export const calculateJumpVector = ({ from, to }: { from: TilePoint, to: TilePoint }): JumpVector => {
  const dy = to.y - from.y
  return { dx: to.x - from.x, dy, height: Math.max(0, -dy) + JUMP_APEX_MARGIN }
}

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
}): "closed" | "opened" | "opening" => {
  if (isOpening && !isReducedMotion) return "opening"
  return display.completedTileKeys.has(lastTileKey) ? "opened" : "closed"
}

export const chunkTileKeys = (tileKeys: string[], size = CELEBRATION_KEY_CHUNK_SIZE): string[][] =>
  Array.from({ length: Math.ceil(tileKeys.length / size) }, (_, index) => tileKeys.slice(index * size, (index + 1) * size))
```

### `apps/web/src/features/path/lumi-jump-frames.ts`（新規）

コマの表は M1-13 が書き出す `public/characters/lumi/motion/lumi-jump.json`（`frameStartsMs`・`durationMs`・`takeoffFrame`・`landingFrame`・`boxScale`・`feetRatio`）を import する（ビルドのときに JS に入る。実行時に取りに行かない）。

```ts
import jumpSheet from "../../../public/characters/lumi/motion/lumi-jump.json"

export type JumpPhase = "crouch" | "flight" | "landing"

export type SheetKeyframe = {
  easing: "steps(1, end)"
  offset: number
  transform: string
}

export type SheetBox = {
  left: number
  size: number
  top: number
}

export const LUMI_JUMP_SHEET_SRC = "/characters/lumi/motion/lumi-jump-sheet.webp"

const STILL_FEET_RATIO = 208 / 240

const resolvePhaseRange = (phase: JumpPhase): { endMs: number, firstFrame: number, lastFrame: number, startMs: number } => {
  const { durationMs, frameStartsMs, landingFrame, takeoffFrame } = jumpSheet
  if (phase === "crouch") return { endMs: frameStartsMs[takeoffFrame], firstFrame: 0, lastFrame: takeoffFrame - 1, startMs: 0 }
  if (phase === "flight") return { endMs: frameStartsMs[landingFrame], firstFrame: takeoffFrame, lastFrame: landingFrame - 1, startMs: frameStartsMs[takeoffFrame] }
  return { endMs: durationMs, firstFrame: landingFrame, lastFrame: frameStartsMs.length - 1, startMs: frameStartsMs[landingFrame] }
}

const buildFrameTransform = (frame: number): string => `translateX(${(-frame * 100) / jumpSheet.frameStartsMs.length}%)`

export const buildJumpPhaseKeyframes = (phase: JumpPhase): { durationMs: number, keyframes: SheetKeyframe[] } => {
  const { endMs, firstFrame, lastFrame, startMs } = resolvePhaseRange(phase)
  const durationMs = endMs - startMs
  const frames = Array.from({ length: lastFrame - firstFrame + 1 }, (_, index) => firstFrame + index)
  return {
    durationMs,
    keyframes: [
      ...frames.map(frame => ({
        easing: "steps(1, end)" as const,
        offset: (jumpSheet.frameStartsMs[frame] - startMs) / durationMs,
        transform: buildFrameTransform(frame),
      })),
      { easing: "steps(1, end)", offset: 1, transform: buildFrameTransform(lastFrame) },
    ],
  }
}

export const calculateSheetBox = (lumiSize: number): SheetBox => {
  const size = lumiSize * jumpSheet.boxScale
  return {
    left: (lumiSize - size) / 2,
    size,
    top: lumiSize * STILL_FEET_RATIO - size * jumpSheet.feetRatio,
  }
}

export const LUMI_JUMP_FRAME_COUNT = jumpSheet.frameStartsMs.length
```

（ルミ 84px のとき、枠は 91px で、左に 3.5px・上に 7px はみ出す。足の位置が静止画と同じになる。）

### `apps/web/src/libs/image-loader.ts`（新規）

演出で使うスプライトシートを、最初の表示の後に先に読んで decode しておく。

```ts
const loadingBySrc = new Map<string, Promise<boolean>>()

/**
 * 同じ src は 1 回だけ読む（何度呼んでも同じ Promise を返す）。失敗したら覚えを消し、次に呼んだときに読み直す
 */
export const loadImageOnce = (src: string): Promise<boolean> => {
  const loading = loadingBySrc.get(src) ?? new Promise<boolean>((resolve) => {
    const image = new Image()
    image.decoding = "async"
    image.src = src
    image.decode().then(() => resolve(true), () => {
      loadingBySrc.delete(src)
      resolve(false)
    })
  })
  loadingBySrc.set(src, loading)
  return loading
}

export const waitForImage = (src: string, timeoutMs: number): Promise<boolean> =>
  Promise.race([loadImageOnce(src), new Promise<boolean>(resolve => window.setTimeout(() => resolve(false), timeoutMs))])
```

### `apps/web/src/components/features/path/jump-animation.ts`（新規）

```ts
import { calculateJumpVector, type JumpStep } from "@/features/path/jump-sequence"
import { buildJumpPhaseKeyframes, type JumpPhase } from "@/features/path/lumi-jump-frames"
import type { TilePoint } from "@/features/path/path-layout"

export type JumpCallbacks = {
  onLand: () => void
  onTakeoff: () => void
}

type LumiPart = "hop" | "mover" | "shadow" | "sheet" | "squash"

const CROUCH_MS = 160
const FLIGHT_MS = 520
const LANDING_MS = 280
const LIGHT_MS = 360
const BURST_MS = 420
const SPARK_MS = 480
const TILE_BOUNCE_MS = 260
const REDUCED_FADE_MS = 120
const REDUCED_LIGHT_MS = 200
const APEX_OFFSET = 0.48
const LANDING_SPARK_COUNT = 6
const LANDING_SPARK_RADIUS = 34
const LANDING_SPARK_SPREAD_DEGREES = 150

const EASE_BACK = "cubic-bezier(0.34, 1.56, 0.64, 1)"
const EASE_CROUCH = "cubic-bezier(0.3, 0, 0.6, 1)"
const EASE_FALL = "cubic-bezier(0.6, 0, 0.8, 0.4)"
const EASE_OUT_SOFT = "cubic-bezier(0.2, 0.8, 0.2, 1)"
const EASE_RISE = "cubic-bezier(0.2, 0.6, 0.35, 1)"
const EASE_TRAVEL = "cubic-bezier(0.45, 0, 0.55, 1)"

const LIGHT_HIDDEN = "circle(0% at 50% 62%)"
const LIGHT_SHOWN = "circle(100% at 50% 62%)"

const BURST_CLASS = "pointer-events-none absolute inset-0 rounded-[inherit] ring-4 ring-primary-bright"
const SPARK_CLASS = "pointer-events-none absolute top-[calc(50%-10px)] left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-primary-bright shadow-glow-primary-sm"

const waitFor = (animation: Animation | undefined): Promise<void> =>
  animation ? animation.finished.then(() => undefined, () => undefined) : Promise.resolve()

const queryTile = (board: HTMLElement, tileKey: string): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)

const queryLumiPart = (board: HTMLElement, part: LumiPart): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-lumi-part="${part}"]`)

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

const playSheetPhase = (sheet: HTMLElement, phase: JumpPhase): Animation => {
  const { durationMs, keyframes } = buildJumpPhaseKeyframes(phase)
  return sheet.animate(keyframes, { duration: durationMs, fill: "forwards" })
}

const lightTile = (tile: HTMLElement, isReduced: boolean): Animation | undefined =>
  tile.querySelector("[data-tile-part=\"light\"]")?.animate(
    isReduced
      ? [{ clipPath: LIGHT_SHOWN, opacity: 0 }, { clipPath: LIGHT_SHOWN, opacity: 1 }]
      : [{ clipPath: LIGHT_HIDDEN }, { clipPath: LIGHT_SHOWN }],
    { duration: isReduced ? REDUCED_LIGHT_MS : LIGHT_MS, easing: EASE_OUT_SOFT, fill: "forwards" },
  )

const emitBurst = (tile: HTMLElement) => {
  const burst = document.createElement("span")
  burst.className = BURST_CLASS
  tile.append(burst)
  void waitFor(burst.animate(
    [{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.55)" }],
    { duration: BURST_MS, easing: EASE_OUT_SOFT },
  )).then(() => burst.remove())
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
  for (const animation of board.getAnimations({ subtree: true })) {
    if (animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish()
  }
}

export const playInstantLights = async (board: HTMLElement, tileKeys: string[]): Promise<void> => {
  await Promise.all(tileKeys.map((tileKey) => {
    const tile = queryTile(board, tileKey)
    return waitFor(tile ? lightTile(tile, true) : undefined)
  }))
}

export const clearTileLights = (board: HTMLElement, tileKeys: string[]) => {
  for (const tileKey of tileKeys) cancelAnimations(queryTile(board, tileKey)?.querySelector("[data-tile-part=\"light\"]") ?? null)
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
  const mover = queryLumiPart(board, "mover")
  const hop = queryLumiPart(board, "hop")
  const squash = queryLumiPart(board, "squash")
  const shadow = queryLumiPart(board, "shadow")
  const sheet = queryLumiPart(board, "sheet")
  if (!fromTile || !mover || !hop || !squash || !shadow) {
    callbacks.onTakeoff()
    callbacks.onLand()
    return
  }
  const toTile = (step.toTileKey === null ? null : queryTile(board, step.toTileKey)) ?? fromTile
  const vector = calculateJumpVector({ from: readStandPoint(fromTile), to: readStandPoint(toTile) })

  await waitFor(sheet
    ? playSheetPhase(sheet, "crouch")
    : squash.animate(
        [{ transform: "scale(1, 1)" }, { transform: "scale(1.12, 0.84)" }],
        { duration: CROUCH_MS, easing: EASE_CROUCH, fill: "forwards" },
      ))

  callbacks.onTakeoff()
  lightTile(fromTile, false)
  emitBurst(fromTile)
  if (sheet) playSheetPhase(sheet, "flight")
  else {
    squash.animate(
      [
        { transform: "scale(1.12, 0.84)" },
        { offset: 0.25, transform: "scale(0.92, 1.1)" },
        { offset: 0.6, transform: "scale(1, 1)" },
        { transform: "scale(0.96, 1.05)" },
      ],
      { duration: FLIGHT_MS, fill: "forwards" },
    )
  }
  hop.animate(
    [
      { easing: EASE_RISE, transform: "translateY(0)" },
      { easing: EASE_FALL, offset: APEX_OFFSET, transform: `translateY(${-vector.height}px)` },
      { transform: "translateY(0)" },
    ],
    { duration: FLIGHT_MS, fill: "forwards" },
  )
  shadow.animate(
    [
      { opacity: 1, transform: "translate(0, 0) scale(1)" },
      { opacity: 0.35, transform: `translate(${vector.dx / 2}px, ${vector.dy / 2}px) scale(0.45)` },
      { opacity: 1, transform: `translate(${vector.dx}px, ${vector.dy}px) scale(1)` },
    ],
    { duration: FLIGHT_MS, easing: EASE_TRAVEL, fill: "forwards" },
  )
  board.querySelector(`[data-connector-reveal="${step.fromTileKey}"]`)?.animate(
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    { duration: FLIGHT_MS, easing: EASE_TRAVEL, fill: "forwards" },
  )
  await waitFor(mover.animate(
    [{ transform: "translate(0, 0)" }, { transform: `translate(${vector.dx}px, ${vector.dy}px)` }],
    { duration: FLIGHT_MS, easing: EASE_TRAVEL, fill: "forwards" },
  ))

  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  cancelAnimations(board.querySelector(`[data-connector-reveal="${step.fromTileKey}"]`))
  for (const element of [mover, hop, squash, shadow]) cancelAnimations(element)

  const landedTile = step.toTileKey === null ? fromTile : queryTile(board, step.toTileKey)
  if (landedTile) {
    emitLandingSparks(landedTile)
    landedTile.animate(
      [{ transform: "translateY(0)" }, { offset: 0.35, transform: "translateY(4px)" }, { transform: "translateY(0)" }],
      { duration: TILE_BOUNCE_MS, easing: "ease-out" },
    )
  }
  const landedSheet = queryLumiPart(board, "sheet")
  await waitFor(landedSheet
    ? playSheetPhase(landedSheet, "landing")
    : queryLumiPart(board, "squash")?.animate(
        [{ transform: "scale(1.12, 0.86)" }, { offset: 0.55, transform: "scale(0.97, 1.04)" }, { transform: "scale(1, 1)" }],
        { duration: LANDING_MS, easing: EASE_BACK },
      ))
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
  await waitFor(fromTile ? lightTile(fromTile, true) : undefined)
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  const mover = queryLumiPart(board, "mover")
  cancelAnimations(mover)
  await waitFor(mover?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCED_FADE_MS }))
}
```

- 着地で `onLand` を呼んだ後、ルミがユニットをまたいで別の区画に移ったときは要素が作り直されるので、着地のコマ（`sheet`）とつぶれは `queryLumiPart` で取り直した要素にかける。
- シートの枠（`data-lumi-part="sheet"`）は、シートが読めているときだけ `PathLumi` が描く。読めていないときは `sheet` が `null` になり、ここまでの静止画とつぶれ・伸びで跳ぶ。
- ため（`crouch`）の区間の終わり（160ms）はコマ 3 の始まり、飛ぶ（`flight`）の区間の終わり（680ms）はコマ 11 の始まりなので、`onTakeoff`・`onLand` は区間のアニメーションを待った直後に呼べばコマの番号とそろう。

### `apps/web/src/components/features/path/use-jump-celebration.ts`（新規）

```ts
"use client"

import { type RefObject, useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"

import {
  clearTileLights,
  finishBoardAnimations,
  type JumpCallbacks,
  playInstantLights,
  playJumpStep,
  playReducedJumpStep,
} from "@/components/features/path/jump-animation"
import { FIREFLY_CAGE_OPEN_SHEET_SRC } from "@/components/features/path/FireflyCage"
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
import { LUMI_JUMP_SHEET_SRC } from "@/features/path/lumi-jump-frames"
import type { LearningPathUnit } from "@/features/path/path-labels"
import { loadImageOnce, waitForImage } from "@/libs/image-loader"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { useSoundEffects } from "@/libs/sound-effects"

export type AcknowledgeCelebrationsAction = (tileKeys: string[]) => Promise<{ status: "failed" | "saved" }>

export type CelebrationLumiPose = "celebrate" | "jump" | "look-up-left" | "look-up-right" | null

const START_DELAY_MS = 300

const SHEET_WAIT_MS = 1500

const LOOK_UP_MS = 620

const UNIT_CELEBRATION_REST_MS = 380

const REDUCED_UNIT_CELEBRATION_HOLD_MS = 600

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
  const [display, setDisplay] = useState<PathDisplayState>(() => rewindPendingTiles({ currentTileKey, plan, units }))
  const [isPlaying, setIsPlaying] = useState(hasCelebration)
  const [isJumping, setIsJumping] = useState(false)
  const [isSheetReady, setIsSheetReady] = useState(false)
  const [lumiPose, setLumiPose] = useState<CelebrationLumiPose>(null)
  const [lightingTileKey, setLightingTileKey] = useState<string | null>(null)
  const [celebratingUnitKey, setCelebratingUnitKey] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const sound = useSoundEffects()
  const soundRef = useRef(sound)

  useEffect(() => {
    soundRef.current = sound
  }, [sound])

  useEffect(() => {
    const board = boardRef.current
    if (!board || !hasCelebration) return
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
      const isReduced = readPrefersReducedMotion()
      if (!isReduced) {
        void loadImageOnce(LUMI_JUMP_SHEET_SRC)
        if (plan.steps.some(step => step.completesUnitKey)) void loadImageOnce(FIREFLY_CAGE_OPEN_SHEET_SRC)
      }
      await pause(START_DELAY_MS)
      if (isCancelled) return
      if (!isReduced && !isSkipping) {
        const isReady = await Promise.race([waitForImage(LUMI_JUMP_SHEET_SRC, SHEET_WAIT_MS), skipped.then(() => false)])
        if (isCancelled) return
        flushSync(() => setIsSheetReady(isReady))
      }
      if (plan.instantTileKeys.length > 0) {
        await playInstantLights(board, plan.instantTileKeys)
        flushSync(() => setDisplay(current => applyInstantTiles(current, plan.instantTileKeys)))
        clearTileLights(board, plan.instantTileKeys)
      }
      for (const step of plan.steps) {
        if (isCancelled || isSkipping) break
        const isPathEnd = step.toTileKey === null
        const callbacks: JumpCallbacks = {
          onLand: () => {
            soundRef.current.playLanding()
            flushSync(() => {
              setDisplay(current => applyJumpStep(current, step))
              setLightingTileKey(null)
              setLumiPose(step.completesUnitKey ? (isPathEnd && !isReduced ? resolveLookUpPose(board, step.fromTileKey) : "celebrate") : null)
              setCelebratingUnitKey(step.completesUnitKey)
            })
          },
          onTakeoff: () => {
            soundRef.current.playTileLight()
            flushSync(() => {
              setLightingTileKey(step.fromTileKey)
              if (!isReduced) setLumiPose("jump")
            })
          },
        }
        flushSync(() => setIsJumping(true))
        await (isReduced ? playReducedJumpStep({ board, callbacks, step }) : playJumpStep({ board, callbacks, step }))
        flushSync(() => setIsJumping(false))
        if (!step.completesUnitKey) continue
        if (isReduced) {
          await pause(REDUCED_UNIT_CELEBRATION_HOLD_MS)
          continue
        }
        await pause(LOOK_UP_MS)
        if (isPathEnd) flushSync(() => setLumiPose("celebrate"))
        await pause(UNIT_CELEBRATION_REST_MS)
      }
      if (isCancelled) return
      flushSync(() => {
        setDisplay(buildSettledDisplay({ currentTileKey, units }))
        setLightingTileKey(null)
        setLumiPose(null)
        setCelebratingUnitKey(null)
        setIsPlaying(false)
        setIsSheetReady(false)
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
    completingUnitKeys: collectCompletingUnitKeys(plan),
    display,
    hasCelebration,
    isJumping,
    isPlaying,
    isSheetReady,
    lightingTileKey,
    lumiPose,
  }
}
```

- 着地（コマ 11 の始まり）から `LOOK_UP_MS`（620ms）と着地の 280ms で、籠が開き始めてから 900ms。パスの最後のマスでは、ここで見上げる静止画から `celebrate` に替える。続く `UNIT_CELEBRATION_REST_MS`（380ms）で、着地から 1.28 秒（籠が開き切り、光の粒が消える）で終える。
- 開発の `StrictMode` では effect が 1 回外れてから付き直る。1 回目は最初の 300ms の待ちの後に `isCancelled` で止まり、アニメーションも記録も始めないので、2 回目だけが動く。シートの読み込みは `loadImageOnce` が 1 回にまとめる。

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

### `apps/web/src/components/ui/Lumi.tsx`

変えない。`jump`・`celebrate`・`look-up-left`・`look-up-right` の WebP と、表示の大きさで SVG と WebP を選ぶ `resolveLumiSrc(pose, size)` は M1-14・M1-15 で入っている（M1-15 より先にこの step を出すことはしない。ロードマップの依存）。

### `apps/web/src/components/features/path/LightBurst.tsx`（新規）

learning-path-motion.md の「光の粒（ホタル）」の 18 粒を、Web Animations で出して消す部品。粒の番号 i から方向・距離・形・色・遅れを決める（毎回同じ形）。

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

/**
 * isPlaying が true になるたびに 1 回出す。scale はルミを 160px で出すときを 1 とした大きさ（蛍籠は 0.6）
 */
export function LightBurst({ isPlaying, scale }: { isPlaying: boolean, scale: number }) {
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
        { delay: particle.delayMs, duration: PARTICLE_MS, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "both" },
      )
      return element
    })
    return () => {
      for (const element of elements) element.remove()
    }
  }, [isPlaying, scale])

  return <span ref={layerRef} aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" />
}
```

色はトークンのクラス（`bg-primary`・`bg-select`・`bg-fg`）で書き、`#` の直書きをしない（C3）。動かすのは `transform` と `opacity` だけ。

### `apps/web/src/components/features/path/FireflyCage.tsx`

step5 の閉じた籠（`closed`）・開いた籠（`opened`）に、開くコマ送り（`opening`）を足す。コマの表は M2-11 が書き出す `firefly-cage-open.json`（`frameCount`・`durationMs`・`frameSize`・`boxScale`・`mouthRatio`・`sheetMouthRatio`）を import する。光の粒を置く口の高さは、静止画を出しているときは静止画の枠が基準の `mouthRatio`、コマ送りの間はシートの 1 コマの枠が基準の `sheetMouthRatio` を使う（コマ送りの枠は静止画の 1.792 倍なので、`mouthRatio` のままでは口より下に出る。M2-11 の設計書の未決 1、D64 (2)）。

```tsx
"use client"

import Image from "next/image"
import { useEffect, useRef, useState } from "react"

import { LightBurst } from "@/components/features/path/LightBurst"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

import cageOpen from "../../../../public/characters/firefly-cage/firefly-cage-open.json"

export type FireflyCageState = "closed" | "opened" | "opening"

const CAGE_HEIGHT = 52

const BURST_DELAY_MS = 200

const CAGE_BURST_SCALE = 0.6

const CAGE_SRC: Record<"closed" | "opened", string> = {
  closed: "/characters/firefly-cage/firefly-cage-closed-240.webp",
  opened: "/characters/firefly-cage/firefly-cage-opened-240.webp",
}

export const FIREFLY_CAGE_OPEN_SHEET_SRC = "/characters/firefly-cage/firefly-cage-open-sheet.webp"

const buildOpenKeyframes = (): Keyframe[] => [
  ...Array.from({ length: cageOpen.frameCount }, (_, frame) => ({
    easing: "steps(1, end)",
    offset: frame / cageOpen.frameCount,
    transform: `translateX(${(-frame * 100) / cageOpen.frameCount}%)`,
  })),
  { offset: 1, transform: `translateX(${(-(cageOpen.frameCount - 1) * 100) / cageOpen.frameCount}%)` },
]

export function FireflyCage({ state }: { state: FireflyCageState }) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const [isBursting, setIsBursting] = useState(false)
  const [hasSheetFailed, setHasSheetFailed] = useState(false)
  const boxSize = CAGE_HEIGHT * cageOpen.boxScale

  useEffect(() => {
    const sheet = sheetRef.current
    if (state !== "opening" || !sheet || readPrefersReducedMotion()) return
    sheet.animate(buildOpenKeyframes(), { duration: cageOpen.durationMs, fill: "forwards" })
    const timer = window.setTimeout(() => setIsBursting(true), BURST_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [state])

  if (state !== "opening" || hasSheetFailed) {
    return (
      <span className="relative block">
        <Image
          unoptimized
          alt=""
          className="block w-auto transition-opacity duration-200"
          draggable={false}
          height={CAGE_HEIGHT}
          src={CAGE_SRC[state === "closed" ? "closed" : "opened"]}
          width={CAGE_HEIGHT}
        />
        {state === "opening" && (
          <span className="absolute left-1/2" style={{ top: CAGE_HEIGHT * cageOpen.mouthRatio }}>
            <LightBurst isPlaying={isBursting} scale={CAGE_BURST_SCALE} />
          </span>
        )}
      </span>
    )
  }

  return (
    <div className="relative" style={{ height: boxSize, marginTop: CAGE_HEIGHT - boxSize, width: boxSize }}>
      <div className="absolute inset-0 overflow-hidden">
        <div ref={sheetRef} className="h-full" style={{ width: boxSize * cageOpen.frameCount }}>
          <Image
            unoptimized
            alt=""
            draggable={false}
            height={boxSize}
            src={FIREFLY_CAGE_OPEN_SHEET_SRC}
            width={boxSize * cageOpen.frameCount}
            onError={() => setHasSheetFailed(true)}
          />
        </div>
      </div>
      <span className="absolute left-1/2" style={{ top: boxSize * cageOpen.sheetMouthRatio }}>
        <LightBurst isPlaying={isBursting} scale={CAGE_BURST_SCALE} />
      </span>
    </div>
  )
}
```

- 籠の置き場所（報酬のマスの外側の奥、台の中心が上面の中心から (∓22, -12)）は step5 の `PathBoard` が決める。この部品は籠の絵と動きだけを持つ。
- 動きを減らす設定では `opening` でもシートを送らず、`PathBoard` が `opening` の代わりに `opened` を渡す（200ms の `transition-opacity` で替わる）。
- コマ送りの枠が籠の静止画より大きい（屋根と光の柱が上に出る）ので、枠の下端を静止画の下端（台）にそろえる（`marginTop`）。
- シートを読めなかったとき（`onError`）は、開いた籠の静止画に替え、光の粒は出す（画面の状態の「籠のコマ送りを読めない」）。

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

`isFloating`（演出中は揺らさない）と `isSheetVisible`（スプライトシートが読めて演出中）を受ける。いちばん内側の箱の中に、静止画とシートの枠を重ねる。シートを出している間は静止画を隠す（`opacity-0`。差し替えで場所を取り直さない）。

```tsx
import Image from "next/image"

import { Lumi, type LumiPose } from "@/components/ui/Lumi"
import { calculateSheetBox, LUMI_JUMP_FRAME_COUNT, LUMI_JUMP_SHEET_SRC } from "@/features/path/lumi-jump-frames"

const LUMI_SIZE = 84

const SHEET_BOX = calculateSheetBox(LUMI_SIZE)
```

```tsx
          <div className={`relative size-full origin-[50%_86%] ${isFloating ? "motion-safe:animate-bob" : ""}`} data-lumi-part="squash">
            <div className={isSheetVisible ? "opacity-0" : ""}>
              <Lumi isEager pose={pose} size={LUMI_SIZE} />
            </div>
            {isSheetVisible && (
              <div
                className="absolute overflow-hidden"
                style={{ height: SHEET_BOX.size, left: SHEET_BOX.left, top: SHEET_BOX.top, width: SHEET_BOX.size }}
              >
                <div className="h-full" data-lumi-part="sheet" style={{ width: SHEET_BOX.size * LUMI_JUMP_FRAME_COUNT }}>
                  <Image
                    unoptimized
                    alt=""
                    draggable={false}
                    height={SHEET_BOX.size}
                    src={LUMI_JUMP_SHEET_SRC}
                    width={SHEET_BOX.size * LUMI_JUMP_FRAME_COUNT}
                  />
                </div>
              </div>
            )}
          </div>
```

- 1 回の跳び（ため・飛ぶ・着地）の間（`isJumping`）でシートが読めているときだけ `isSheetVisible` にする。待機・籠を見上げる・喜ぶ間は静止画の WebP で、跳ぶ間だけシートに替わる。着地の区間のアニメーションは `fill: "forwards"` で最後のコマ（コマ 14）を残したまま、跳び終えて枠が外れる。コマ 14 と静止画の `idle` は同じ形なので、替わっても見た目が変わらない。
- 報酬のマスでは、ルミの足は籠の内側の手前（step5 の `resolveLumiStand`）。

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

import { useEffect, useRef, useState } from "react"

import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathRewardCage } from "@/components/features/path/PathRewardCage"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { useElementWidth } from "@/components/features/path/use-element-width"
import { type AcknowledgeCelebrationsAction, useJumpCelebration } from "@/components/features/path/use-jump-celebration"
import type { LumiPose } from "@/components/ui/Lumi"
import { countDisplayedCompletedTiles, resolveCageState, resolveDisplayedTileState } from "@/features/path/jump-sequence"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { calculateScrollTarget, calculateTileTop, calculateTrackHeight, resolveLumiStand, resolveTileOffset } from "@/features/path/path-layout"
import {
  buildTileAriaLabel,
  buildUnavailableTileHint,
  findLastTileKey,
  type LearningPathUnit,
  resolveTileHref,
  resolveTileIcon,
} from "@/features/path/path-labels"

const HINT_DURATION_MS = 2500

type PathBoardProps = {
  currentTileKey: string | null
  isCompleted: boolean
  lumiPose: LumiPose
  pendingCelebrationTileKeys: string[]
  units: LearningPathUnit[]
  acknowledgeAction: AcknowledgeCelebrationsAction
}

export function PathBoard({ currentTileKey, isCompleted, lumiPose, pendingCelebrationTileKeys, units, acknowledgeAction }: PathBoardProps) {
  const boardRef = useRef<HTMLDivElement>(null)
  const boardWidth = useElementWidth(boardRef)
  const [hint, setHint] = useState<{ message: string, tileKey: string } | null>(null)
  const celebration = useJumpCelebration({ acknowledgeAction, boardRef, currentTileKey, pendingTileKeys: pendingCelebrationTileKeys, units })
  const { display } = celebration
  const lumiTileKey = display.currentTileKey ?? findLastTileKey(units)
  const initialLumiTileKeyRef = useRef(lumiTileKey)
  const isReducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const tileKey = initialLumiTileKeyRef.current
    if (tileKey === null) return
    const element = boardRef.current?.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)
    if (!element) return
    const top = calculateScrollTarget({
      elementTop: element.getBoundingClientRect().top,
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
          const lastTileIndex = unit.tiles.length - 1
          return (
            <div key={unit.key} className="mt-10 first:mt-0">
              <PathUnitHeader
                completedTileCount={countDisplayedCompletedTiles(unit, display)}
                isCelebrating={celebration.celebratingUnitKey === unit.key}
                unit={unit}
              />
              <div className="relative select-none" style={{ height: calculateTrackHeight(unit.tiles.length) }}>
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
                      icon={resolveTileIcon({ isLastOfUnit: tileIndex === lastTileIndex, tile: displayedTile })}
                      isLighting={celebration.lightingTileKey === tile.key}
                      isReward={tileIndex === lastTileIndex}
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
                    isFloating={!celebration.isPlaying}
                    isSheetVisible={celebration.isJumping && celebration.isSheetReady}
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    pose={celebration.lumiPose ?? lumiPose}
                    showsBubble={!celebration.isPlaying && tile.key === display.currentTileKey}
                    stand={resolveLumiStand({ isReward: tileIndex === lastTileIndex, offset: resolveTileOffset(tileIndex, unitIndex) })}
                    top={calculateTileTop(tileIndex)}
                  />
                ))}
                <PathRewardCage
                  offset={resolveTileOffset(lastTileIndex, unitIndex)}
                  state={resolveCageState({
                    display,
                    isOpening: celebration.celebratingUnitKey === unit.key,
                    isReducedMotion,
                    lastTileKey: unit.tiles[lastTileIndex].key,
                  })}
                  top={calculateTileTop(lastTileIndex)}
                />
                {unit.tiles.map((tile, tileIndex) => hint?.tileKey === tile.key && (
                  <p
                    key={tile.key}
                    className="absolute z-20 -translate-x-1/2 rounded-control bg-overlay px-3 py-2 text-xs whitespace-nowrap text-fg shadow-float"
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
        <p className="mt-4 text-center text-sm text-fg-muted">次のユニットは文法の章ができたら出ます。</p>
      )}
    </section>
  )
}
```

- 現在地へのスクロールは開いたときの 1 回だけにする（step5 は現在地が変わるたびに動いたが、演出の途中で 1 マスごとに画面が飛ぶため）
- `PathRewardCage`（step5。報酬のマスの外側の奥に `FireflyCage` を置く部品）に、籠の状態を `resolveCageState` で渡す。ユニットの完了の着地で `opening`、それ以外は表示の状態で `closed` / `opened`
- `PathLumi` は、演出中でシートが読めているときだけシートの枠を描く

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

```tsx
import { acknowledgePathCelebrationsAction } from "./actions"
```

```tsx
        {path
          ? (
              <PathBoard
                currentTileKey={path.current_tile_key}
                isCompleted={path.is_completed}
                lumiPose={lumiPose}
                pendingCelebrationTileKeys={path.pending_celebration_tile_keys}
                units={path.units}
                acknowledgeAction={acknowledgePathCelebrationsAction}
              />
            )
          : <PathBoardUnavailable />}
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
  calculateJumpVector,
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

describe("calculateJumpVector", () => {
  describe("正常系", () => {
    it("下のマスへ跳ぶときは、始点（高いほう）より 40px 上が頂点", () => {
      expect(calculateJumpVector({ from: { x: 210, y: 100 }, to: { x: 280, y: 225 } })).toEqual({ dx: 70, dy: 125, height: 40 })
    })

    it("上のマスへ跳ぶときは、終点（高いほう）より 40px 上が頂点", () => {
      expect(calculateJumpVector({ from: { x: 280, y: 225 }, to: { x: 210, y: 100 } })).toEqual({ dx: -70, dy: -125, height: 165 })
    })

    it("その場で跳ぶ（パスの最後）は横に動かず 40px 上がる", () => {
      expect(calculateJumpVector({ from: { x: 136, y: 600 }, to: { x: 136, y: 600 } })).toEqual({ dx: 0, dy: 0, height: 40 })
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

    it("最後のマスが完了なら opened、まだなら closed", () => {
      expect(resolveCageState({ display: { completedTileKeys: new Set([lastTileKey]), currentTileKey: null }, isOpening: false, isReducedMotion: false, lastTileKey })).toBe("opened")
      expect(resolveCageState({ display: { completedTileKeys: new Set(), currentTileKey: lastTileKey }, isOpening: false, isReducedMotion: false, lastTileKey })).toBe("closed")
    })
  })

  describe("境界値", () => {
    it("動きを減らす設定では、演出中でも opening にせず opened", () => {
      const display = { completedTileKeys: new Set([lastTileKey]), currentTileKey: null }
      expect(resolveCageState({ display, isOpening: true, isReducedMotion: true, lastTileKey })).toBe("opened")
    })
  })
})
```

#### `apps/web/test/features/path/lumi-jump-frames.test.ts`（新規）

コマの表は M1-13 が書き出した `lumi-jump.json` から読むので、learning-path-motion.md の「コマ送り」と食い違っていないこともここで確かめる。

```ts
import { buildJumpPhaseKeyframes, calculateSheetBox, LUMI_JUMP_FRAME_COUNT } from "@/features/path/lumi-jump-frames"

describe("buildJumpPhaseKeyframes", () => {
  describe("正常系", () => {
    it("ため・飛ぶ・着地の長さが 160 / 520 / 280ms", () => {
      expect(buildJumpPhaseKeyframes("crouch").durationMs).toBe(160)
      expect(buildJumpPhaseKeyframes("flight").durationMs).toBe(520)
      expect(buildJumpPhaseKeyframes("landing").durationMs).toBe(280)
    })

    it("飛ぶ区間はコマ 3（踏み切り）から始まり、着地の区間はコマ 11 から始まる", () => {
      expect(buildJumpPhaseKeyframes("flight").keyframes[0].transform).toBe(`translateX(${(-3 * 100) / 15}%)`)
      expect(buildJumpPhaseKeyframes("landing").keyframes[0].transform).toBe(`translateX(${(-11 * 100) / 15}%)`)
    })

    it("15 コマ", () => {
      expect(LUMI_JUMP_FRAME_COUNT).toBe(15)
    })
  })

  describe("境界値", () => {
    it("各区間のキーフレームの offset は 0 から 1 へ増え、最後は 1", () => {
      for (const phase of ["crouch", "flight", "landing"] as const) {
        const offsets = buildJumpPhaseKeyframes(phase).keyframes.map(keyframe => keyframe.offset)
        expect(offsets[0]).toBe(0)
        expect(offsets.at(-1)).toBe(1)
        expect(offsets).toEqual([...offsets].sort((a, b) => a - b))
      }
    })
  })
})

describe("calculateSheetBox", () => {
  describe("正常系", () => {
    it("84px のルミでは、91px の枠を左に 3.5px・上に 7px はみ出して置く（足の位置が静止画と同じ）", () => {
      const box = calculateSheetBox(84)
      expect(box.size).toBeCloseTo(91, 0)
      expect(box.left).toBeCloseTo(-3.5, 1)
      expect(box.top).toBeCloseTo(-7, 0)
    })
  })
})
```

`jump-animation.ts`・`use-jump-celebration.ts`・`LightBurst.tsx`・`FireflyCage.tsx` は DOM の動き（Web Animations API・スクロール）なので単体テストを書かず、アプリを起動した画面録画と Performance の記録で確かめる。

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/src ':!apps/web/src/app/globals.css' | grep -E '^\+.*(#[0-9a-fA-F]{3,8}\b|amber)'
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/package.json | grep -E '^\+.*("three"|@lottiefiles|@react-three)'
```

- 2 つの grep が何も返さない（色の直書きが無い C3。three・Lottie を足していない O12・D38）
- `verify-web-page` skill でホームを開き、コンソールの error が 0 件（D1）
- 開発ツールの通信で、`lumi-jump-sheet.webp` が最初の HTML の後（ハイドレーションの後）に読まれ、演出待ちが無いホームでは読まれない。`<head>` に `<link rel="preload">` が無い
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

`psql` の変数で、`completed_count`（埋まったマスの数）と `celebrated_count`（そのうち演出を見せ終えた数）を変える。ローカルの 1 つめのユニットが受動態でないとき（M3-C0 で下書きを取り込んだ後など）は、`GET /api/path` の 1 つめのユニットのキーと種類に読み替える。M3-2 の後は `grammar_activity_id` カラムがあるが、NULL でよい。例：1 マスの演出は `-v completed_count=1 -v celebrated_count=0`、ユニットの完了は `-v completed_count=5 -v celebrated_count=4`、4 マス以上は `-v completed_count=5 -v celebrated_count=0`。

画面録画を `docs/screenshots/web-jump-motion/` に撮る（品質ゲートの D4・D44）。**本番ビルド（`pnpm --filter web build && pnpm --filter web start`）か dev サーバでアプリを起動し、実際のデータの画面で撮る**（試作の HTML や部品の一覧の画面では不可）。`?` のクエリは付けない。各番号を、通常と reduced motion（OS の「視差効果を減らす」）の両方、375px と 1280px の幅で撮る（1 つの番号につき 4 本）。形式は mp4 / webm / GIF。

| 番号 | 中身 | 作り方 |
| --- | --- | --- |
| 01 | 1 マス | M3-5 と M3-7b の後なら、実際に現在地の節（`/grammar/passive-voice/basics`）を完了し、完了の区画の「ボードに戻る」でホームへ戻る。それより前なら SQL の `completed_count=1`・`celebrated_count=0` で `/` を開く（D71 (2)） |
| 02 | ユニットの完了（パスの最後のマスで、その場で跳んで蛍籠が開く） | SQL の `completed_count=5`・`celebrated_count=4` で `/`。ルミが籠の内側の手前で跳び、籠を見上げてから喜ぶ。ルミと籠が重ならず、375px でもボードの枠に収まる |
| 03 | 3 マス | SQL の `completed_count=3`・`celebrated_count=0` |
| 04 | 4 マス以上 | SQL の `completed_count=5`・`celebrated_count=0` |
| 05 | スプライトシートが読めない | 開発ツールの「リクエストのブロック」で `lumi-jump-sheet.webp` を止めて 01 と同じ。静止画の差し替えとつぶれ・伸びで跳ぶ |
| 06 | Performance | 01 を Chrome の Performance で記録し、50ms を超える長いタスクが無いスクリーンショット（D7） |

- 01 の通常の録画を 1 コマずつ送り、終えたマスの塗り替えが、ルミのため（つぶれ）が終わって伸び始めるコマ（スプライトのコマ 3）と同時に始まることを確かめ、そのコマの画像を PR に載せる。
- **相互レビューのエンジニアとディレクタも、自分の環境でアプリを起動して 01 と 02 を動かし、自分で録画して確かめる**（作者の録画を見るだけでは不可）。結果は PR 本文の「相互レビューの記録」とディレクタの判定に書く。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（1 マス） | alice、埋まったマスなし | 現在地の節を完了してホームへ戻る（M3-5・M3-7b の前は SQL の `completed_count=1`・`celebrated_count=0`） | 1 秒ほどでルミが 2 つめの節のマスへ跳び（羽ばたき・伸び縮みのあるコマ送り）、1 つめのマスが踏み切りで黄緑になる。点灯と着地の音。吹き出しが単語のマスに出る。録画 01 |
| 一度だけ | 01 の後 | ホームを再読み込みする。別のブラウザ（シークレットウィンドウで `/api/dev/login?as=alice`）で開く | どちらも演出が出ない。`SELECT celebrated_at FROM learning_path_completions` が入っている |
| 境界（3 マス） | alice、SQL `completed_count=3`・`celebrated_count=0` | `/` | 3 回続けて跳ぶ |
| 境界（4 マス以上） | alice、SQL `completed_count=5`・`celebrated_count=0` | `/` | 最初の 4 マスがまとめて黄緑になり、最後のマスでその場で跳び、ユニットの完了の祝い |
| ユニットの完了 | alice、SQL `completed_count=5`・`celebrated_count=4` | `/` | ルミが報酬のマスの籠の内側の手前でその場で跳ぶ。着地から蛍籠が開き（屋根が外れ、骨が開き、光が上がる）、籠の口からホタル（光の粒）が出る。ルミは籠を見上げ、900ms で喜ぶ。帯のバーが 5 / 5 で ✓ と縁の光。2 秒以内に終わり、籠は開いた形のまま残る。「次のユニットは文法の章ができたら出ます」が出る。375px と 1280px で、ルミと籠が重ならずボードの枠に収まる。録画 02 |
| 飛ばす | 01 と同じ | 演出の途中で画面を押す（または任意のキー） | すぐに最後の状態になり、記録される（再読み込みで出ない） |
| 途中で離れる | 01 と同じ | 演出の途中でブラウザの再読み込みのボタンを押す | 再読み込みの後にもう一度演出する |
| reduced motion | OS の設定をオン | 01 と 02 | スプライトシートを読まない（通信に出ない）。ルミが消えて次のマスに現れ、マスは 200ms で黄緑に。光の粒・揺れが無い。ユニットの完了は籠が開いた形に 200ms で替わり、ルミは `celebrate`。録画 01・02 の reduced motion |
| 効果音オフ | 節の確認問題か解答画面で効果音をオフ | 01 と同じ | 音が鳴らない（C9） |
| シートが読めない | 開発ツールで `lumi-jump-sheet.webp` をブロック | 01 と同じ | 演出は 1.5 秒以内に始まり、静止画の差し替え（`idle` → `jump` → `idle`）とつぶれ・伸びで跳ぶ。コンソールに error が出ない。録画 05 |
| 遅い回線 | 開発ツールの通信を「Slow 4G」 | 01 と同じ | ホームの最初の表示（ボードとルミの静止画）がシートを待たずに出る。シートが間に合えばコマ送り、間に合わなければ静止画で跳ぶ |
| 籠のシートが読めない | 開発ツールで `firefly-cage-open-sheet.webp` をブロック | ユニットの完了 | 籠が開いた形の静止画に替わり、光の粒は出る。コンソールに error が出ない |
| 読み上げ | VoiceOver | 01 と同じ | 演出の後に「『受動態の基本』を完了しました。次は『時制と助動詞の受動態』です。」。演出中にフォーカスが動かない |
| エラー（記録の失敗） | api を止めてから演出を最後まで見る | 演出の後に api を起こしてホームを開き直す | 画面は崩れず、開き直すともう一度演出する（記録できていないため） |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');`。

参考のサービスとの比較（C-2 の「進み（ホーム・ボード）」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ マスの完了が演出で分かる（C8 を満たしたうえで） | Duolingo の学習パス（レッスンを終えて戻るとノードが塗られ、次へ進む） | 踏み切りでマスが塗られ、ルミが次へ跳ぶ。reduced motion でも色の変化で分かる |
| ★ 開いた瞬間に「次にやること」が 1 つに決まっている | 同上 | 演出の後に現在地に吹き出しが出る。演出中も主要ボタンは押せる |
| ★ 現在地がスクロールせずに見える | 同上 | 跳ぶ前のマスと着くマスが両方見える位置にスクロールしてから始める |
| 節目だけ大きく | Duolingo の節目のアニメーション（宝箱） | 毎回の跳びは約 1 秒、ユニットの完了だけ蛍籠が開く（宝箱の形をまねない） |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| **アニメーションは必須の機能で、静止画の差し替えだけの実装では完了にしない**（D44）。シートが読めるときは、羽ばたき・伸び縮みのあるコマ送りで跳ぶ | 録画 01〜04 |
| **本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、通常と reduced motion の両方・375px と 1280px の画面録画を PR に載せる**（D4・D44） | 録画 01〜05 |
| **相互レビューのエンジニアとディレクタが、自分でアプリを起動して録画して確かめた**（作者の録画を見るだけでは不可） | PR 本文の「相互レビューの記録」とディレクタの判定 |
| 終えたマスの塗り替えが、スプライトのコマ 3（160ms）と同時に始まる | 録画 01 のコマ送りの画像 |
| ユニットの完了で蛍籠が開き、ルミと籠が重ならず、375px でもボードの枠に収まる | 録画 02（375px と 1280px） |
| 籠の屋根が「外れる」と読める（M2-11 で、屋根は真上に外れて光の中で縮んで消える形にした。ディレクタが判定の録画で見る。読めなければ M2-11 の素材を直す。D64 (5)） | 録画 02 のコマ送りの画像（屋根が台から離れるコマ・消えるコマ） |
| 光の粒が、コマ送りの間も籠の口から出る（`sheetMouthRatio`。D64 (2)） | 録画 02 のコマ送りの画像 |
| 1.5 秒以内に終わる（ユニットの完了は 2 秒以内）。押すと最後の状態まで飛ぶ | 録画の長さ（1 マスの跳び）と D3 の「飛ばす」。2〜3 マスをまとめて進んだときは 1 マスずつ跳ぶ（README の仕様）ことを PR に書く |
| ページを開き直しても、別のブラウザで開いても 2 回目は出ない | D3 の「一度だけ」 |
| 演出中にフレームが大きく落ちない（50ms を超える長いタスクが無い） | Performance の記録 06（D7） |
| スプライトシートを最初の HTML で読まない。LCP が main より悪くならない。読めないときは静止画で跳ぶ | 通信の記録・Lighthouse・録画 05 |
| ★ 演出の順番・巻き戻し・跳ぶ向き・読み上げ・籠の状態・コマの表の純関数の全部の分岐にテストがある（E6） | `jump-sequence.test.ts`・`lumi-jump-frames.test.ts` |
| ★ `apps/web` に Three.js（WebGL）と Lottie を足していない（O12・D38） | 上のコマンドの grep |
| ★ 効果音が設定で止まる（C9）。色の直書きが無い（C3） | D3 の「効果音オフ」と grep |

## 次の step での利用

- **M3-5・M3-6（文法の節の完了・章末テストの結果）**: 「ボードに戻る」で `/` に戻ると、この演出が出る（読解の結果と単語帳のふりかえりからは戻らない。O16）
- **step10（M2-10 節目）**: `LightBurst`（光の粒）を、連続日数の節目のお祝いで `proud` のルミの中心から出す
- **M3-7（文法のユニット）**: 取り残しのマスが埋まったとき（現在地ではないマスの完了）も `planJumpSequence` は跳ぶ列に入れる。取り残しのマスから現在地へ跳ぶ見え方でよいかを M3-7 で確かめる
- **M5-4（鍵のマス）**: 「飛ばして先へ」で鍵のマスを越えるときの跳び方（鍵のマスは黄緑にしない）を、この部品で作る
- **意図的に省いたもの**: 現在地のマスの中の段階の点、満点の印の演出、2〜3 マスの演出を短くする規則（README の仕様のまま 1 マスずつ）
