# step6: ジャンプの演出（M2-6）

マスを終えてホームに戻ったとき、ルミが終えたマスから次のマスへ跳び、踏み切った瞬間に終えたマスが足元から黄緑に塗り替わる演出を作る（D9）。ユニットの最後のマスを終えたときは、ルミが喜び、紙吹雪（dotLottie）が出て、見出しの帯のバーが 100% になる。演出が終わったら（飛ばしたときも）、見せたマスを api に記録し、同じ完了で 2 回演出しない。仕様は [README の「ジャンプの演出」](../README.md#ジャンプの演出)、時間・曲線・要素の分け方は [learning-path-motion.md の「ジャンプの動き」](../../../relaunch/design/learning-path-motion.md#ジャンプの動き) と試作の `advance()` が正本。

step5 のボードは api の返す状態をそのまま描いている。この step では、演出待ちのマス（`pending_celebration_tile_keys`）を「まだ」に巻き戻した状態から描き始め、1 マスずつ進めて、最後に api の状態にそろえる。ルミの移動は Web Animations API、ルミの体はスプライト（SVG）の差し替えで作り、dotLottie は紙吹雪だけに使う（D10・D17）。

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
| `apps/web/src/features/path/jump-sequence.ts`（新規） | 演出の順番・巻き戻した状態・跳ぶ向き・読み上げの文の純関数 |
| `apps/web/src/components/features/path/jump-animation.ts`（新規） | Web Animations API で動かす処理（ため・飛ぶ・着地・点灯・光の輪・光の粒・動きを減らすとき） |
| `apps/web/src/components/features/path/use-jump-celebration.ts`（新規） | 演出を順に進め、飛ばす操作を受け、終わったら記録する hook |
| `apps/web/src/components/features/path/PathUnitCelebration.tsx`（新規） | ユニットの完了の紙吹雪 |
| `apps/web/src/components/features/path/PathBoard.tsx` | 演出の状態で描く。読み上げの領域 |
| `apps/web/src/components/features/path/PathTile.tsx` | 塗りの層（`data-tile-part="light"`）と点灯中の文字の色 |
| `apps/web/src/components/features/path/PathConnectors.tsx` | 光る点線を、マスク（`data-connector-reveal`）で手前から見せる |
| `apps/web/src/components/features/path/PathLumi.tsx` | `isFloating` を足す（演出中は揺らさない） |
| `apps/web/src/components/features/path/PathUnitHeader.tsx` | 完了の ✓ と、祝う間の縁の光 |
| `apps/web/src/components/ui/Lumi.tsx` | ポーズ `jump`・`celebrate` と `resolveLumiSrc` |
| `apps/web/test/components/ui/Lumi.test.tsx` | ポーズの一覧に `jump`・`celebrate` を足す |
| `apps/web/src/components/ui/DotLottiePlayer.tsx`（新規） | dotLottie の再生（遅れて読む・reduced motion と読み込みの失敗では何も出さない） |
| `apps/web/src/libs/prefers-reduced-motion.ts` | step4 が作ったものを使う（変えない） |
| `apps/web/src/libs/sound-effects.ts` | `playTileLight`・`playLanding`（Web Audio の合成） |
| `apps/web/src/features/path/path.api.ts` | `pathApi.acknowledgeCelebrations` |
| `apps/web/src/app/(with-nav)/(home)/actions.ts`（新規） | `acknowledgePathCelebrationsAction` |
| `apps/web/src/app/(with-nav)/(home)/page.tsx` | 演出待ちのキーと Server Action をボードに渡す |
| `apps/web/src/proxy.ts` | matcher の除外に `wasm` |
| `apps/web/package.json`・`pnpm-lock.yaml` | `@lottiefiles/dotlottie-react` を `^0.22.3`、`postinstall` と `dotlottie:wasm` |
| `apps/web/scripts/copy-dotlottie-wasm.ts`（新規） | dotLottie の WASM を `public/vendor/dotlottie/` に写す |
| `.gitignore` | `apps/web/public/vendor/` |
| `apps/web/public/characters/lumi/lumi-jump.svg`・`lumi-celebrate.svg`（新規） | ルミの跳ぶ・祝う |
| `apps/web/public/characters/lumi/motion/lumi-confetti.lottie`（新規） | 紙吹雪（デザイナ。README の未決 7） |
| `apps/web/test/features/path/jump-sequence.test.ts`（新規） | テスト |
| `docs/screenshots/web-jump-motion/` | 動画と Performance の記録 |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ジャンプ | `relaunch/design/prototypes/index.html` の「学習パス」の「1 マス進む」（`advance()`・`finishStep()`・`emitBurst()`・`emitSparks()`。URL に `?slow=10` で 10 倍遅く見られる） | ため 160ms → 飛ぶ 520ms → 着地 280ms、3 つの入れ子の箱、影、光の輪、光の粒、点線が手前から光る、次のマスが沈む |
| 4 コマ | `relaunch/design/prototypes/screenshots/path-sequence.png` | 前・踏み切り・飛んでいる途中・着地の後 |
| ルミ | `relaunch/design/prototypes/character/lumi-jump.svg` | 跳ぶ（足の位置が `idle` とそろっている） |

モックとの違い：

- 試作は「1 マス進む」のボタンで動かす。実装はホームを開いたときに、演出待ちのマスがあれば自動で動かす
- 試作の音は WebAudio の合成。learning-path-motion.md は「短い音声ファイルにする」と書いているが、今の web は音声ファイルを持たず合成している（`libs/sound-effects.ts`）ので、合成のまま足す（README の「資料の食い違い」）
- ユニットの完了の紙吹雪・帯の光は試作に無い。learning-path-motion.md の「ユニットを終えたとき」で作る

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step5（M2-5） | `PathBoard`・`PathTile`・`PathConnectors`・`PathLumi`・`PathUnitHeader`・`path-layout.ts`・`path-labels.ts`・`pathApi` | 前提 |
| step2（M2-2） | `pending_celebration_tile_keys`、`POST /api/path/celebrations`、`acknowledgePathCelebrationsRequestSchema` | 前提 |
| デザイナの素材 | `lumi-celebrate.svg`（README の未決 8）、`lumi-confetti.lottie`（未決 7） | `lumi-celebrate.svg` は試作にそろった（試作の `docs/kentakki416/relaunch/design/prototypes/character/` から写す。M1-8 と同じ手順）。`lumi-confetti.lottie` は LottieFiles Creator がつながるまで作れないので、それまでは CSS の光の粒（`docs/kentakki416/relaunch/design/learning-path-motion.md` の「紙吹雪の素材が無いあいだ」の `lumi-burst`）を大きく出す。届いたら `.lottie` を置いて差し替える小さな PR |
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
    API-->>P: 現在地 = warmup.vocabulary-1、演出待ち = [warmup.reading-1]
    P-->>B: units・現在地・演出待ち・acknowledgeAction
    B->>B: planJumpSequence・rewindPendingTiles<br/>（演出待ちのマスを「まだ」に巻き戻し、ルミをそこに置く）
    B->>B: 現在地へスクロール（step5）→ 300ms 待つ
    loop 跳ぶマスごと（3 マスまで）
        B->>A: playJumpStep
        A->>A: ため 160ms
        A->>B: onTakeoff（点灯の音・ルミを jump に）
        A->>A: マスの塗り 360ms・光の輪・飛ぶ 520ms・点線が光る
        A->>B: onLand（着地の音・状態を 1 マス進める・ルミを idle に）
        A->>A: 光の粒・次のマスが沈む・着地 280ms
        opt ユニットの最後のマス
            B->>B: ルミを celebrate に、紙吹雪、帯のバーが 100%（1.2 秒）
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
5. 跳ぶマスごとに、ため → 踏み切り（点灯の音・塗り・光の輪・スプライトを `jump`）→ 飛ぶ（外側の箱で横と直線の縦、内側の箱で弧の持ち上げ、いちばん内側の箱でつぶれと伸び、影、点線）→ 着地（着地の音・状態を進める・スプライトを `idle`・光の粒・次のマスが沈む・つぶれて戻る）
6. ユニットの最後のマスなら、着地の後にルミを `celebrate` にし、紙吹雪を再生し、帯のバーが 100% に伸びて縁が光る。1.2 秒で戻す
7. 全部終えたら、表示を api の状態にそろえ、`aria-live` の領域に「『読解を 1 問』を完了しました。次は『単語帳を 1 回』です。」を入れ、`acknowledgePathCelebrationsAction` で演出待ちのキーを全部送る
8. 演出の途中で画面を押す・キーを押すと、動いているアニメーションをすべて `finish()` し、残りの跳ぶマスを飛ばして 7 へ進む
9. 演出の途中で画面を離れた（再読み込み・タブを閉じる・戻る）ときは、送らない。次にホームを開いたときにもう一度演出する

## 画面の状態

| 状態 | 条件 | 動き | 長さの目安 |
| --- | --- | --- | --- |
| 演出なし | 演出待ちが無い | step5 のまま | ― |
| 1 マス | 演出待ちが 1 つ | 1 回跳ぶ。着地の後に吹き出しが出る | 約 1.2 秒（ため 160 + 飛ぶ 520 + 着地 280 + 吹き出し 240） |
| 2〜3 マス | 演出待ちが 2〜3 つ（別の端末で学んだなど） | 1 マスずつ順に跳ぶ | 1 マスあたり約 1 秒 |
| 4 マス以上 | 演出待ちが 4 つ以上 | 最後の 1 マスの前までを 200ms でまとめて黄緑にし、最後の 1 マスだけ跳ぶ | 約 1.4 秒 |
| ユニットの完了 | 跳ぶマスがユニットの最後 | 着地の後にルミが喜び、紙吹雪、帯のバーが 100% で ✓ と縁の光 | 約 1.9 秒（跳ぶ 0.68 秒 + 祝う 1.2 秒） |
| パスの最後 | 跳ぶマスがパスの最後のマス（次のマスが無い） | その場で跳ぶ（横に動かず 40px 上がって戻る）。ユニットの完了と同じ祝い | 約 1.9 秒 |
| 動きを減らす | `prefers-reduced-motion: reduce` | ルミが 120ms で消え、マスの黄緑が 200ms で濃くなり、ルミが次のマスに 120ms で現れる。紙吹雪・光の輪・光の粒・揺れは無し。ユニットの完了はルミの表情だけを 0.6 秒 | 1 マス約 0.44 秒 |
| 飛ばした | 演出中に画面を押す・キーを押す | すぐに最後の状態 | ― |
| 紙吹雪を読み込めない | `.lottie` か WASM の読み込みの失敗 | 紙吹雪を出さない（光の粒と帯は出る） | ― |

## 設計方針

- **巻き戻した状態から描く**。api は「埋まった」状態を返すので、そのまま描くと完了の色で出てから演出で灰色に戻ることになる。`rewindPendingTiles` で演出待ちのマスを除いた状態を初めの表示の状態にし、サーバーで描く HTML からその状態にする。演出の後は `buildSettledDisplay` で api の状態にそろえる（途中で失敗しても最後に正しい状態になる）
- **状態は React、動きは Web Animations API**。マスの色・現在地・ルミの場所は React の状態（`PathDisplayState`）で描き、動きは要素に `element.animate()` をかける。着地で状態を進めるときは `flushSync` で DOM をその場で書き換えてから、移動のアニメーションを `cancel()` する（同じタスクの中で行うので、元の位置に戻る 1 コマが描かれない）
- **3 つの入れ子の箱を別々に動かす**（motion の「軌道」）：外側（`mover`）は横と直線の縦を `ease-travel` で、内側（`hop`）は弧の持ち上げ（0 → 頂点 → 0、頂点は全体の 48%）を上がり `cubic-bezier(0.2, 0.6, 0.35, 1)`・下り `cubic-bezier(0.6, 0, 0.8, 0.4)` で、いちばん内側（`squash`）はつぶれと伸びを動かす。3 つを合成すると弧になる。頂点の高さは「高いほうのマス」より 40px 上（`calculateJumpVector`）
- **跳ぶ距離はマスの要素の位置から測る**（`getBoundingClientRect` の中心どうしの差）。マスの位置は画面幅で変わるので、Lottie で固定の動きを作らない（D10）。ユニットをまたぐ跳び（最後のマスから次のユニットの最初のマス）も同じ測り方で済む
- **動かすのは `transform`・`opacity`・`clip-path` と、点線のマスクの `stroke-dashoffset` だけ**。レイアウトを動かさない（D7 の長いタスクを出さない）
- **点線は 2 本重ねる**：灰色の点線と、黄緑の点線。黄緑の点線にマスク（太い実線、`pathLength=1`）をかけ、`stroke-dashoffset` を 1 → 0 にして手前から見せる。マスクは輝度で効くので白（`white`）で描く（色のトークンではなく、見える色ではないため C3 の対象外。`#` の直書きもしない）。マスクの線の端は `butt` にする（`round` だと隠しているときに始点に丸が 1 つ見える）
- **塗りの層**：マスの中に `data-tile-part="light"` の層を置き、`clip-path: circle(0% → 100% at 50% 62%)` を 360ms の `ease-out-soft` で広げる（足元から塗り替わる）。塗っている間はアイコンを `on-primary` にする。着地で状態が完了になったら層のアニメーションを外す（完了の見た目と同じなので変わらない）
- **光の輪と光の粒は使い捨ての要素**：マスの中に `span` を足して動かし、終わったら消す。クラスは文字列で書く（Tailwind が `jump-animation.ts` から拾う）。光の粒は着地したマスに 6 個（半径 34〜46px の上向きの扇形）、ユニットの完了はトロフィーのマスに 12 個（半径 64〜76px の輪）
- **2〜3 マスは 1 マスずつ跳ぶ**（README・motion）。品質ゲートの C8 の「1.5 秒以内」は 1 回の跳び（1 マス）の長さとして確かめる。2〜3 マスまとめて進んだ日は最長で約 3 秒になるが、押せば飛ばせる。4 マス以上は最後の 1 マスだけ跳ぶので 1.5 秒以内
- **ユニットの完了は 2 秒以内**：着地（踏み切りから 0.68 秒）の時点から紙吹雪とバーの伸び（600ms）を始め、1.2 秒で戻す。合わせて約 1.9 秒
- **飛ばす**：演出中は `window` の `pointerdown` と `keydown` を受け、ボードの中の終わりのあるアニメーション（無限に繰り返す輪の脈打ちは除く）を `finish()` する。待ちの `setTimeout` も飛ばす。演出中もマスやボタンは押せる（押した操作は止めない）。押してページを移るときも、飛ばした扱いで記録してから移る
- **記録の時機**：最後まで終えたとき・飛ばしたときに、演出待ちのキーを全部（定義に無いキーも）送る。画面を離れて部品が外れたら送らない。送るのに失敗しても画面は変えない（次にホームを開いたときにもう一度演出するだけ）。50 個を超えたら 50 個ずつ送る（api の上限）。送った後に `revalidatePath` はしない（ボードの表示はもう最後の状態で、次に開くときは取り直すため）
- **Server Action はページから props で渡す**（今の `reviewAction`・`submitAction` と同じ形）。`actions.ts` は `(home)` の中に置く（F5）
- **動きを減らす設定**：演出を始めるときに `matchMedia` で読み、試作の `isReduced` の流れ（消える → 色を濃くする → 現れる）にする。紙吹雪・光の輪・光の粒・揺れ・スプライトの差し替えをしない。音は効果音の設定だけに従う（motion）
- **音**：点灯（B5 988Hz → E6 1319Hz を 80ms ずらして重ねる正弦波、約 360ms）と着地（330Hz の三角波、約 90ms）を Web Audio で合成する。音量の山は今の「シュッ」と同じ 0.12（着地は 0.1）にし、選択肢の音と並べて聞いて大きすぎれば下げる。オフなら鳴らさない（C9）。結果画面の「ボードに戻る」を押して画面を移った場合はページに操作の履歴があるので鳴る。URL を直接開いたときにブラウザに止められたら黙って鳴らさない（今の `playWith` のまま）
- **ルミのスプライト**：`idle` と `jump` は足の位置（y = 208）がそろっているので、`src` を差し替えるだけでずれない。差し替えで待たないよう、演出があるときは `react-dom` の `preload` で `jump`（とユニットの完了があれば `celebrate`）を先に読む。演出中は待機の揺れ（`animate-bob`）を止める
- **dotLottie は紙吹雪だけ**（D10・D17）。`components/ui/DotLottiePlayer.tsx` を `next/dynamic` の `ssr: false` で読み、演出にユニットの完了があるときだけ（再生の前から）置いて WASM と `.lottie` を先に読み始め、祝うときに `play()` する。reduced motion と読み込みの失敗（`loadError`）では何も描かない
- **WASM は自分で配信する**（リスク L1）。`setWasmUrl("/vendor/dotlottie/dotlottie-player.wasm")` で CDN（jsDelivr / unpkg）に行かないようにする。WASM は `@lottiefiles/dotlottie-react` が使う版の `@lottiefiles/dotlottie-web` から `postinstall` で写す（版を上げたときに写し忘れると描けなくなるので、手で写さない）。生成物なので git に入れない（`.gitignore`）。`proxy.ts` の matcher の除外に `wasm` を足さないと、ログインしていないページで WASM が `/sign-in` へリダイレクトされる
- **紙吹雪の素材**：`celebration.lottie` はライセンスを確かめていないので使わない（Q2、README の未決 7）。デザイナが作る `lumi-confetti.lottie`（黄緑・藤色・白、240 四方、30KB 以下）を置く。無いうちは `.lottie` を読み込まず、CSS の光の粒 `lumi-burst`（18 粒・約 1.08 秒・`transform` と `opacity` だけ・動きを減らす設定では出さない）を紙吹雪の代わりに出す（README の未決 7）
- **読み上げ**：演出は飾り。演出が終わったら `aria-live="polite"` の領域で「『〜』を完了しました。次は『〜』です。」（ユニットの完了は「ユニット 1『準備運動』を終えました。」を足す）。演出中にフォーカスを動かさない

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

export const chunkTileKeys = (tileKeys: string[], size = CELEBRATION_KEY_CHUNK_SIZE): string[][] =>
  Array.from({ length: Math.ceil(tileKeys.length / size) }, (_, index) => tileKeys.slice(index * size, (index + 1) * size))
```

### `apps/web/src/components/features/path/jump-animation.ts`（新規）

```ts
import { calculateJumpVector, type JumpStep } from "@/features/path/jump-sequence"
import type { TilePoint } from "@/features/path/path-layout"

export type JumpCallbacks = {
  onLand: () => void
  onTakeoff: () => void
}

type LumiPart = "hop" | "mover" | "shadow" | "squash"

type SparkPattern = {
  count: number
  radius: number
  spreadDegrees: number
}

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

const LANDING_SPARKS: SparkPattern = { count: 6, radius: 34, spreadDegrees: 150 }
const UNIT_SPARKS: SparkPattern = { count: 12, radius: 64, spreadDegrees: 330 }

const waitFor = (animation: Animation | undefined): Promise<void> =>
  animation ? animation.finished.then(() => undefined, () => undefined) : Promise.resolve()

const queryTile = (board: HTMLElement, tileKey: string): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)

const queryLumiPart = (board: HTMLElement, part: LumiPart): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-lumi-part="${part}"]`)

const readCenter = (element: HTMLElement): TilePoint => {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

const cancelAnimations = (element: Element | null) => {
  for (const animation of element?.getAnimations() ?? []) animation.cancel()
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

const emitSparks = (tile: HTMLElement, { count, radius, spreadDegrees }: SparkPattern) => {
  for (let index = 0; index < count; index += 1) {
    const spark = document.createElement("span")
    spark.className = SPARK_CLASS
    tile.append(spark)
    const degrees = -90 + (index - (count - 1) / 2) * (spreadDegrees / Math.max(count - 1, 1))
    const radians = (degrees * Math.PI) / 180
    const distance = radius + (index % 2) * 12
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
  if (!fromTile || !mover || !hop || !squash || !shadow) {
    callbacks.onTakeoff()
    callbacks.onLand()
    return
  }
  const toTile = (step.toTileKey === null ? null : queryTile(board, step.toTileKey)) ?? fromTile
  const vector = calculateJumpVector({ from: readCenter(fromTile), to: readCenter(toTile) })

  await waitFor(squash.animate(
    [{ transform: "scale(1, 1)" }, { transform: "scale(1.12, 0.84)" }],
    { duration: CROUCH_MS, easing: EASE_CROUCH, fill: "forwards" },
  ))

  callbacks.onTakeoff()
  lightTile(fromTile, false)
  emitBurst(fromTile)
  squash.animate(
    [
      { transform: "scale(1.12, 0.84)" },
      { offset: 0.25, transform: "scale(0.92, 1.1)" },
      { offset: 0.6, transform: "scale(1, 1)" },
      { transform: "scale(0.96, 1.05)" },
    ],
    { duration: FLIGHT_MS, fill: "forwards" },
  )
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
  if (step.completesUnitKey) emitSparks(fromTile, UNIT_SPARKS)
  if (landedTile) {
    emitSparks(landedTile, LANDING_SPARKS)
    landedTile.animate(
      [{ transform: "translateY(0)" }, { offset: 0.35, transform: "translateY(4px)" }, { transform: "translateY(0)" }],
      { duration: TILE_BOUNCE_MS, easing: "ease-out" },
    )
  }
  await waitFor(queryLumiPart(board, "squash")?.animate(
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

着地で `onLand` を呼んだ後、ルミがユニットをまたいで別の区画に移ったときは要素が作り直されるので、着地のつぶれは `queryLumiPart` で取り直した要素にかける。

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
import type { LearningPathUnit } from "@/features/path/path-labels"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"
import { useSoundEffects } from "@/libs/sound-effects"

export type AcknowledgeCelebrationsAction = (tileKeys: string[]) => Promise<{ status: "failed" | "saved" }>

export type CelebrationLumiPose = "celebrate" | "jump" | null

const START_DELAY_MS = 300

const UNIT_CELEBRATION_HOLD_MS = 920

const REDUCED_UNIT_CELEBRATION_HOLD_MS = 600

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
      await pause(START_DELAY_MS)
      if (isCancelled) return
      if (plan.instantTileKeys.length > 0) {
        await playInstantLights(board, plan.instantTileKeys)
        flushSync(() => setDisplay(current => applyInstantTiles(current, plan.instantTileKeys)))
        clearTileLights(board, plan.instantTileKeys)
      }
      for (const step of plan.steps) {
        if (isCancelled || isSkipping) break
        const callbacks: JumpCallbacks = {
          onLand: () => {
            soundRef.current.playLanding()
            flushSync(() => {
              setDisplay(current => applyJumpStep(current, step))
              setLightingTileKey(null)
              setLumiPose(step.completesUnitKey ? "celebrate" : null)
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
        await (isReduced ? playReducedJumpStep({ board, callbacks, step }) : playJumpStep({ board, callbacks, step }))
        if (step.completesUnitKey) await pause(isReduced ? REDUCED_UNIT_CELEBRATION_HOLD_MS : UNIT_CELEBRATION_HOLD_MS)
      }
      if (isCancelled) return
      flushSync(() => {
        setDisplay(buildSettledDisplay({ currentTileKey, units }))
        setLightingTileKey(null)
        setLumiPose(null)
        setCelebratingUnitKey(null)
        setIsPlaying(false)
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
    isPlaying,
    lightingTileKey,
    lumiPose,
  }
}
```

開発の `StrictMode` では effect が 1 回外れてから付き直る。1 回目は最初の 300ms の待ちの後に `isCancelled` で止まり、アニメーションも記録も始めないので、2 回目だけが動く。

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

```tsx
export type LumiPose = "celebrate" | "idle" | "jump" | "read" | "sleepy" | "think"

const LUMI_SRC: Record<LumiPose, string> = {
  celebrate: "/characters/lumi/lumi-celebrate.svg",
  idle: "/characters/lumi/lumi-idle.svg",
  jump: "/characters/lumi/lumi-jump.svg",
  read: "/characters/lumi/lumi-read.svg",
  sleepy: "/characters/lumi/lumi-sleepy.svg",
  think: "/characters/lumi/lumi-think.svg",
}

export const resolveLumiSrc = (pose: LumiPose): string => LUMI_SRC[pose]
```

`Lumi` の `src` は `resolveLumiSrc(pose)` にする。`lumi-celebrate.svg` は試作にそろっているので、`lumi-jump.svg` と一緒に `public/` に置く（README の未決 8）。

```bash
git fetch origin kentakki416
for pose in jump celebrate; do
  git show origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/character/lumi-$pose.svg > apps/web/public/characters/lumi/lumi-$pose.svg
  grep -o 'id="[^"]*"' apps/web/public/characters/lumi/lumi-$pose.svg
done
```

`id` がすべて `lumi-jump-`・`lumi-celebrate-` で始まることを確かめる（試作は直してある。直っていなければ step5 の `lumi-sleepy.svg` と同じ perl で直す）。

### `apps/web/src/components/ui/DotLottiePlayer.tsx`（新規）

```tsx
"use client"

import type { DotLottie } from "@lottiefiles/dotlottie-react"
import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

export const DOTLOTTIE_WASM_URL = "/vendor/dotlottie/dotlottie-player.wasm"

const DotLottieReact = dynamic(
  () => import("@lottiefiles/dotlottie-react").then((mod) => {
    mod.setWasmUrl(DOTLOTTIE_WASM_URL)
    return mod.DotLottieReact
  }),
  { loading: () => null, ssr: false },
)

export function DotLottiePlayer({
  className = "",
  isPlaying,
  src,
  onComplete,
}: {
  className?: string
  isPlaying: boolean
  src: string
  onComplete?: () => void
}) {
  const isReducedMotion = usePrefersReducedMotion()
  const [player, setPlayer] = useState<DotLottie | null>(null)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    if (!player) return
    const handleLoadError = () => setHasFailed(true)
    const handleComplete = () => onComplete?.()
    player.addEventListener("loadError", handleLoadError)
    player.addEventListener("complete", handleComplete)
    return () => {
      player.removeEventListener("loadError", handleLoadError)
      player.removeEventListener("complete", handleComplete)
    }
  }, [onComplete, player])

  useEffect(() => {
    if (!player || !isPlaying) return
    player.setFrame(0)
    player.play()
  }, [isPlaying, player])

  if (isReducedMotion || hasFailed) return null

  return (
    <DotLottieReact
      autoplay={false}
      className={`transition-opacity duration-150 ${isPlaying ? "opacity-100" : "opacity-0"} ${className}`}
      dotLottieRefCallback={setPlayer}
      loop={false}
      src={src}
    />
  )
}
```

`setWasmUrl`・`DotLottie` の型・`addEventListener` の名前は、入れた版（0.22.3）の型定義で確かめる（context7 の dotlottie-web の資料では `setWasmUrl` と `loadError`・`complete` のイベント）。

### `apps/web/src/components/features/path/PathUnitCelebration.tsx`（新規）

```tsx
import { DotLottiePlayer } from "@/components/ui/DotLottiePlayer"
import { buildTileLeft } from "@/features/path/path-layout"

export const UNIT_CONFETTI_SRC = "/characters/lumi/motion/lumi-confetti.lottie"

export function PathUnitCelebration({ isPlaying, offset, top }: { isPlaying: boolean, offset: number, top: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute z-20 size-60 -translate-x-1/2 -translate-y-1/2" style={{ left: buildTileLeft(offset), top }}>
      <DotLottiePlayer className="size-full" isPlaying={isPlaying} src={UNIT_CONFETTI_SRC} />
    </div>
  )
}
```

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
export function PathTile({ ariaLabel, href, icon, isLighting, offset, state, tileKey, top, onUnavailablePress }: PathTileProps) {
  const className = `${TILE_BASE_CLASS} ${TILE_STATE_CLASS[state]} ${isLighting ? "text-on-primary" : TILE_TEXT_CLASS[state]}`
  const style = { left: buildTileLeft(offset), top }
  const content = (
    <>
      <span aria-hidden className={TILE_LIGHT_CLASS} data-tile-part="light" />
      <PathTileIcon className={state === "current" && !isLighting ? "-translate-y-1" : ""} name={icon} />
    </>
  )
```

（`href === null` のボタンとリンクの分け方は step5 のまま。`PathTileProps` に `isLighting: boolean` を足す。）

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

`isFloating` を受け、いちばん内側の箱の `motion-safe:animate-bob` をそのときだけ付ける。

```tsx
export function PathLumi({
  isFloating,
  offset,
  pose,
  showsBubble,
  top,
}: {
  isFloating: boolean
  offset: number
  pose: LumiPose
  showsBubble: boolean
  top: number
}) {
```

```tsx
          <div className={`size-full origin-[50%_86%] ${isFloating ? "motion-safe:animate-bob" : ""}`} data-lumi-part="squash">
```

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
import { preload } from "react-dom"

import { PathConnectors } from "@/components/features/path/PathConnectors"
import { PathLumi } from "@/components/features/path/PathLumi"
import { PathTile } from "@/components/features/path/PathTile"
import { PathUnitCelebration } from "@/components/features/path/PathUnitCelebration"
import { PathUnitHeader } from "@/components/features/path/PathUnitHeader"
import { useElementWidth } from "@/components/features/path/use-element-width"
import { type AcknowledgeCelebrationsAction, useJumpCelebration } from "@/components/features/path/use-jump-celebration"
import { type LumiPose, resolveLumiSrc } from "@/components/ui/Lumi"
import { countDisplayedCompletedTiles, resolveDisplayedTileState } from "@/features/path/jump-sequence"
import { calculateScrollTarget, calculateTileTop, calculateTrackHeight, resolveTileOffset } from "@/features/path/path-layout"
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

  if (celebration.hasCelebration) preload(resolveLumiSrc("jump"), { as: "image" })
  if (celebration.completingUnitKeys.size > 0) preload(resolveLumiSrc("celebrate"), { as: "image" })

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
                    offset={resolveTileOffset(tileIndex, unitIndex)}
                    pose={celebration.lumiPose ?? lumiPose}
                    showsBubble={!celebration.isPlaying && tile.key === display.currentTileKey}
                    top={calculateTileTop(tileIndex)}
                  />
                ))}
                {celebration.completingUnitKeys.has(unit.key) && (
                  <PathUnitCelebration
                    isPlaying={celebration.celebratingUnitKey === unit.key}
                    offset={resolveTileOffset(lastTileIndex, unitIndex)}
                    top={calculateTileTop(lastTileIndex)}
                  />
                )}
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
- ユニットの完了の紙吹雪の部品は、演出にユニットの完了があるときだけ最初から置く（WASM と `.lottie` を祝う前に読み始めるため）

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

### `apps/web/src/proxy.ts`

```ts
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:avif|gif|ico|jpe?g|lottie|png|svg|wasm|webp)$).*)",
  ],
```

### `apps/web/scripts/copy-dotlottie-wasm.ts`（新規）

```ts
import { copyFileSync, existsSync, mkdirSync, realpathSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const webRoot = fileURLToPath(new URL("..", import.meta.url))
const reactPackageDir = realpathSync(join(webRoot, "node_modules/@lottiefiles/dotlottie-react"))
const source = join(dirname(reactPackageDir), "dotlottie-web/dist/dotlottie-player.wasm")
const targetDir = join(webRoot, "public/vendor/dotlottie")

if (!existsSync(source)) {
  throw new Error(`dotlottie-player.wasm が見つかりません: ${source}`)
}

mkdirSync(targetDir, { recursive: true })
copyFileSync(source, join(targetDir, "dotlottie-player.wasm"))
```

pnpm は依存の package を `.pnpm/{名前}@{版}/node_modules/` に兄弟として置くので、`dotlottie-react` の実体の隣に、それが使う版の `dotlottie-web` がある（web が直接 `dotlottie-web` に依存しなくても版がそろう）。

### `apps/web/package.json`

```json
    "dotlottie:wasm": "tsx scripts/copy-dotlottie-wasm.ts",
    "postinstall": "tsx scripts/copy-dotlottie-wasm.ts",
```

（`scripts` の名前の順に入れる。）

```json
    "@lottiefiles/dotlottie-react": "^0.22.3",
```

```bash
pnpm --filter web add @lottiefiles/dotlottie-react@^0.22.3
```

### `.gitignore`

```gitignore
apps/web/public/vendor/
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
  resolveDisplayedTileState,
  rewindPendingTiles,
} from "@/features/path/jump-sequence"
import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"

const TILE_KEYS = ["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2", "warmup.vocabulary-2", "warmup.reading-3"]

const TILE_TITLES = ["読解を 1 問", "単語帳を 1 回", "読解を 1 問", "単語帳を 1 回", "仕上げの 1 問"]

const buildUnit = (completedCount: number): LearningPathUnit => ({
  completed_tile_count: completedCount,
  description: "技術文書の英文に慣れる",
  is_completed: completedCount === TILE_KEYS.length,
  key: "warmup",
  order: 1,
  tiles: TILE_KEYS.map((key, index): LearningPathTile => ({
    completed_at: index < completedCount ? "2026-12-04T09:00:00.000Z" : null,
    key,
    kind: key.includes("reading") ? "reading" : "vocabulary",
    minutes: key.includes("reading") ? 10 : 4,
    state: index < completedCount ? "completed" : index === completedCount ? "current" : "upcoming",
    target: key.includes("reading") ? { passage_id: null, type: "reading" } : { type: "vocabulary" },
    title: TILE_TITLES[index],
  })),
  title: "準備運動",
})

describe("planJumpSequence", () => {
  describe("正常系", () => {
    it("演出待ちが 1 つなら、そのマスから現在地へ 1 回跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "warmup.vocabulary-1", pendingTileKeys: ["warmup.reading-1"], units: [buildUnit(1)] })).toEqual({
        instantTileKeys: [],
        steps: [{ completesUnitKey: null, fromTileKey: "warmup.reading-1", toTileKey: "warmup.vocabulary-1" }],
      })
    })

    it("3 つまでは 1 マスずつ順に跳び、最後は現在地へ", () => {
      expect(planJumpSequence({ currentTileKey: "warmup.vocabulary-2", pendingTileKeys: TILE_KEYS.slice(0, 3), units: [buildUnit(3)] }).steps).toEqual([
        { completesUnitKey: null, fromTileKey: "warmup.reading-1", toTileKey: "warmup.vocabulary-1" },
        { completesUnitKey: null, fromTileKey: "warmup.vocabulary-1", toTileKey: "warmup.reading-2" },
        { completesUnitKey: null, fromTileKey: "warmup.reading-2", toTileKey: "warmup.vocabulary-2" },
      ])
    })

    it("3 つを超えたら、最後の前までをまとめて色を変え、最後の 1 マスだけ跳ぶ", () => {
      expect(planJumpSequence({ currentTileKey: "warmup.reading-3", pendingTileKeys: TILE_KEYS.slice(0, 4), units: [buildUnit(4)] })).toEqual({
        instantTileKeys: TILE_KEYS.slice(0, 3),
        steps: [{ completesUnitKey: null, fromTileKey: "warmup.vocabulary-2", toTileKey: "warmup.reading-3" }],
      })
    })

    it("ユニットの最後のマスはユニットの完了の印を付け、パスの最後なら行き先が無い", () => {
      expect(planJumpSequence({ currentTileKey: null, pendingTileKeys: ["warmup.reading-3"], units: [buildUnit(5)] }).steps).toEqual([
        { completesUnitKey: "warmup", fromTileKey: "warmup.reading-3", toTileKey: null },
      ])
    })
  })

  describe("異常系", () => {
    it("演出待ちが無ければ何もしない", () => {
      expect(planJumpSequence({ currentTileKey: "warmup.reading-1", pendingTileKeys: [], units: [buildUnit(0)] })).toEqual({ instantTileKeys: [], steps: [] })
    })

    it("定義に無いキー（消したマス）は演出しない", () => {
      expect(planJumpSequence({ currentTileKey: "warmup.vocabulary-1", pendingTileKeys: ["removed.tile", "warmup.reading-1"], units: [buildUnit(1)] }).steps).toHaveLength(1)
    })
  })
})

describe("rewindPendingTiles / buildSettledDisplay", () => {
  describe("正常系", () => {
    it("演出待ちのマスを完了から外し、最初に跳ぶマスを現在地にする", () => {
      const units = [buildUnit(2)]
      const plan = planJumpSequence({ currentTileKey: "warmup.reading-2", pendingTileKeys: ["warmup.vocabulary-1"], units })
      const display = rewindPendingTiles({ currentTileKey: "warmup.reading-2", plan, units })
      expect([...display.completedTileKeys]).toEqual(["warmup.reading-1"])
      expect(display.currentTileKey).toBe("warmup.vocabulary-1")
    })

    it("演出が無ければ api の状態のまま", () => {
      const units = [buildUnit(2)]
      const display = rewindPendingTiles({ currentTileKey: "warmup.reading-2", plan: { instantTileKeys: [], steps: [] }, units })
      expect(display).toEqual(buildSettledDisplay({ currentTileKey: "warmup.reading-2", units }))
    })
  })
})

describe("applyInstantTiles / applyJumpStep / resolveDisplayedTileState / countDisplayedCompletedTiles", () => {
  describe("正常系", () => {
    it("1 マス進めると、跳んだマスが完了になり、行き先が現在地になる", () => {
      const unit = buildUnit(1)
      const before = { completedTileKeys: new Set<string>(), currentTileKey: "warmup.reading-1" }
      const after = applyJumpStep(before, { completesUnitKey: null, fromTileKey: "warmup.reading-1", toTileKey: "warmup.vocabulary-1" })
      expect(resolveDisplayedTileState(unit.tiles[0], before)).toBe("current")
      expect(resolveDisplayedTileState(unit.tiles[1], before)).toBe("upcoming")
      expect(resolveDisplayedTileState(unit.tiles[0], after)).toBe("completed")
      expect(resolveDisplayedTileState(unit.tiles[1], after)).toBe("current")
      expect(countDisplayedCompletedTiles(unit, after)).toBe(1)
    })

    it("まとめて色を変えたマスを完了に足す", () => {
      const display = applyInstantTiles({ completedTileKeys: new Set(["warmup.reading-1"]), currentTileKey: "warmup.vocabulary-2" }, ["warmup.vocabulary-1", "warmup.reading-2"])
      expect([...display.completedTileKeys]).toEqual(["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2"])
    })
  })

  describe("異常系", () => {
    it("鍵・取り残しのマスは api の状態のまま", () => {
      const tile = { ...buildUnit(0).tiles[4], state: "locked" as const }
      expect(resolveDisplayedTileState(tile, { completedTileKeys: new Set(), currentTileKey: "warmup.reading-1" })).toBe("locked")
    })
  })
})

describe("collectCompletingUnitKeys", () => {
  describe("正常系", () => {
    it("ユニットの最後のマスを跳ぶときだけユニットのキーを集める", () => {
      expect([...collectCompletingUnitKeys({ instantTileKeys: [], steps: [{ completesUnitKey: "warmup", fromTileKey: "warmup.reading-3", toTileKey: null }] })]).toEqual(["warmup"])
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
      const plan = planJumpSequence({ currentTileKey: "warmup.vocabulary-1", pendingTileKeys: ["warmup.reading-1"], units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("『読解を 1 問』を完了しました。次は『単語帳を 1 回』です。")
    })

    it("まとめて進んだときは数を、ユニットの完了とパスの最後も読み上げる", () => {
      const units = [buildUnit(5)]
      const plan = planJumpSequence({ currentTileKey: null, pendingTileKeys: TILE_KEYS.slice(1), units })
      expect(buildCelebrationAnnouncement({ plan, units })).toBe("4 つのマスを完了しました。ユニット 1『準備運動』を終えました。すべてのマスを終えました。")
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
```

`jump-animation.ts` と `use-jump-celebration.ts` は DOM の動き（Web Animations API・スクロール）なので単体テストを書かず、動画と Performance の記録で確かめる。

### コマンド

```bash
pnpm install
ls -l apps/web/public/vendor/dotlottie/dotlottie-player.wasm
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
git -C "$(git rev-parse --show-toplevel)" diff main -- apps/web/src ':!apps/web/src/app/globals.css' | grep -E '^\+.*(#[0-9a-fA-F]{3,8}\b|amber)'
curl -sI http://localhost:3000/vendor/dotlottie/dotlottie-player.wasm | head -1
```

- `pnpm install` の後に WASM が `public/vendor/dotlottie/` にある
- 色の直書きの grep が何も返さない（C3）
- ログインしていない状態（cookie なし）の `curl` が `200`（`/sign-in` への 307 でない）
- `verify-web-page` skill でホームを開き、コンソールの error が 0 件（D1）。開発ツールの通信で、WASM を `localhost` から読み、`cdn.jsdelivr.net`・`unpkg.com` への通信が無い

演出待ちのマスを作る SQL（dev の DB。`celebrated_at` を NULL にする）：

```sql
DELETE FROM learning_path_completions
WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');

INSERT INTO learning_path_completions (user_id, tile_key, tile_kind, completed_at, celebrated_at, created_at, updated_at)
SELECT u.id, t.tile_key, t.tile_kind, now() - ((10 - t.ord) || ' minutes')::interval,
       CASE WHEN t.ord <= :celebrated_count THEN now() END, now(), now()
FROM users u
CROSS JOIN (VALUES
  ('warmup.reading-1', 'reading', 1),
  ('warmup.vocabulary-1', 'vocabulary', 2),
  ('warmup.reading-2', 'reading', 3),
  ('warmup.vocabulary-2', 'vocabulary', 4),
  ('warmup.reading-3', 'reading', 5)
) AS t(tile_key, tile_kind, ord)
WHERE u.email = 'alice@dev.local' AND t.ord <= :completed_count;
```

`psql` の変数で、`completed_count`（埋まったマスの数）と `celebrated_count`（そのうち演出を見せ終えた数）を変える。例：1 マスの演出は `-v completed_count=1 -v celebrated_count=0`、ユニットの完了は `-v completed_count=5 -v celebrated_count=4`、4 マス以上は `-v completed_count=5 -v celebrated_count=0`。

動画を `docs/screenshots/web-jump-motion/` に撮る（D4。375px と 1280px のどちらか。`?` のクエリは付けない）。

| 番号 | 中身 | 作り方 |
| --- | --- | --- |
| 01 | 通常（1 マス） | 実際に `/passages/random` から 1 問提出し、結果画面からホームへ戻る（M2-7 の前は `/` を開き直す） |
| 02 | ユニットの完了 | SQL の `completed_count=5`・`celebrated_count=4` で `/` |
| 03 | reduced motion | OS の「視差効果を減らす」をオンにして、01 と同じ |
| 04 | 3 マス | SQL の `completed_count=3`・`celebrated_count=0` |
| 05 | 4 マス以上 | SQL の `completed_count=5`・`celebrated_count=0` |
| 06 | Performance | 01 を Chrome の Performance で記録し、50ms を超える長いタスクが無いスクリーンショット（D7） |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（1 マス） | alice、埋まったマスなし | 1 問提出してホームへ戻る | 1 秒ほどでルミが単語のマスへ跳び、読解のマスが踏み切りで黄緑になる。点灯と着地の音。吹き出しが単語のマスに出る |
| 一度だけ | 01 の後 | ホームを再読み込みする。別のブラウザ（シークレットウィンドウで `/api/dev/login?as=alice`）で開く | どちらも演出が出ない。`SELECT celebrated_at FROM learning_path_completions` が入っている |
| 境界（3 マス） | alice、SQL `completed_count=3`・`celebrated_count=0` | `/` | 3 回続けて跳ぶ |
| 境界（4 マス以上） | alice、SQL `completed_count=5`・`celebrated_count=0` | `/` | 最初の 4 マスがまとめて黄緑になり、最後のマスでその場で跳び、ユニットの完了の祝い |
| ユニットの完了 | alice、SQL `completed_count=5`・`celebrated_count=4` | `/` | その場で跳び、ルミが喜び、紙吹雪、帯のバーが 5 / 5 で ✓ と縁の光。2 秒以内に終わる。「次のユニットは文法の章ができたら出ます」が出る |
| 飛ばす | 01 と同じ | 演出の途中で画面を押す（または任意のキー） | すぐに最後の状態になり、記録される（再読み込みで出ない） |
| 途中で離れる | 01 と同じ | 演出の途中でブラウザの再読み込みのボタンを押す | 再読み込みの後にもう一度演出する |
| reduced motion | OS の設定をオン | 01 と同じ | ルミが消えて次のマスに現れ、マスは 200ms で黄緑に。紙吹雪・光の粒・揺れが無い |
| 効果音オフ | 単語帳か解答画面で効果音をオフ | 01 と同じ | 音が鳴らない（C9） |
| 紙吹雪の素材が無い | `lumi-confetti.lottie` を置かない | ユニットの完了 | `.lottie` を読み込まず、CSS の光の粒 `lumi-burst` が紙吹雪の代わりに出る。コンソールに error が出ない |
| 読み上げ | VoiceOver | 01 と同じ | 演出の後に「『読解を 1 問』を完了しました。次は『単語帳を 1 回』です。」。演出中にフォーカスが動かない |
| エラー（記録の失敗） | api を止めてから演出を最後まで見る | 演出の後に api を起こしてホームを開き直す | 画面は崩れず、開き直すともう一度演出する（記録できていないため） |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local');`。

参考のサービスとの比較（C-2 の「進み（ホーム・ボード）」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ マスの完了が演出で分かる（C8 を満たしたうえで） | Duolingo の学習パス（レッスンを終えて戻るとノードが塗られ、次へ進む） | 踏み切りでマスが塗られ、ルミが次へ跳ぶ。reduced motion でも色の変化で分かる |
| ★ 開いた瞬間に「次にやること」が 1 つに決まっている | 同上 | 演出の後に現在地に吹き出しが出る。演出中も主要ボタンは押せる |
| ★ 現在地がスクロールせずに見える | 同上 | 跳ぶ前のマスと着くマスが両方見える位置にスクロールしてから始める |
| 節目だけ大きく | Duolingo の節目のアニメーション | 毎回の跳びは約 1 秒、ユニットの完了だけ紙吹雪 |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 演出の動画か GIF を PR に載せる（通常・ユニットの完了・reduced motion の 3 本） | 動画 01〜03 |
| 1.5 秒以内に終わる（ユニットの完了は 2 秒以内）。押すと最後の状態まで飛ぶ | 動画の長さ（1 マスの跳び）と D3 の「飛ばす」。2〜3 マスをまとめて進んだときは 1 マスずつ跳ぶ（README の仕様）ことを PR に書く |
| ページを開き直しても、別のブラウザで開いても 2 回目は出ない | D3 の「一度だけ」 |
| 演出中にフレームが大きく落ちない（50ms を超える長いタスクが無い） | Performance の記録 06（D7） |
| ★ 演出の順番・巻き戻し・跳ぶ向き・読み上げの純関数の全部の分岐にテストがある（E6） | `jump-sequence.test.ts` |
| ★ WASM を CDN から読まない。ログインしていなくても WASM が 200 で返る | 上のコマンドと通信の記録 |
| ★ 効果音が設定で止まる（C9）。色の直書きが無い（C3） | D3 の「効果音オフ」と grep |

## 次の step での利用

- **step7（M2-7 結果）**: 結果画面とふりかえりの「ボードに戻る」で `/` に戻ると、この演出が出る
- **step10（M2-10 節目）**: `DotLottiePlayer` と紙吹雪の素材を、連続日数の節目のお祝いに使い回す
- **M3-7（文法のユニット）**: 取り残しのマスが埋まったとき（現在地ではないマスの完了）も `planJumpSequence` は跳ぶ列に入れる。取り残しのマスから現在地へ跳ぶ見え方でよいかを M3-7 で確かめる
- **M5-4（鍵のマス）**: 「飛ばして先へ」で鍵のマスを越えるときの跳び方（鍵のマスは黄緑にしない）を、この部品で作る
- **M7-1（ランディング）**: ログインしていないページでボードの見本を動かすなら、`proxy.ts` の matcher の `wasm` がそのまま効く
- **意図的に省いたもの**: 現在地のマスの中の段階の点、満点の印の演出、2〜3 マスの演出を短くする規則（README の仕様のまま 1 マスずつ）
