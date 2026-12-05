# step11: 蛍籠（報酬の箱）を 2D で作る（M2-11）

ユニットを終えたときに開く報酬の箱「蛍籠」（O13）を、ルミとそろえて 2D の SVG の部品で作る（O17・D74 (b)）。デザイナの見本（`relaunch/design/prototypes/lumi-2d/firefly-cage.svg`・`firefly-cage.css`）を、ページに直接置く React の部品 `components/features/path/FireflyCage.tsx` と、`globals.css` の `@layer components` の規則に移す。籠は `state`（`closed`・`opening`・`open`）を受け取り、`opening` で屋根・骨・胴・中の光・光の柱を CSS で 1.2 秒で開く（屋根が真上に外れて光の中で縮んで消える・骨が外へ開く・中の光が上がる。O13 の動きの中身は変えない）。SVG の `id`（グラデーション・フィルタ）は React の `useId` を頭に付け、同じ画面に 2 つ以上の籠があってもぶつからないようにする。

この step では画面に籠を出さない。報酬のマスに置くのは M2-5（step5）、着地で `opening` にしてホタル（光の粒）を出すのは M2-6（step6）。この step は見本のページ `/mock/firefly-cage` で、閉じた形・開いた形・開く動きと、報酬のマスの上の置き方（籠とルミが重ならない）を確かめる。

3D の書き出し（`packages/character-3d`・WebP・スプライトシート・コマの表）は作らない（O17・D67）。前の版のこの step（3D の籠のモデルと書き出し）は使わない。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
  - [画面](#画面)
  - [呼び出す API](#呼び出す-api)
  - [変えるファイル](#変えるファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [籠の状態と開く動き](#籠の状態と開く動き)
- [報酬のマスの上の置き方](#報酬のマスの上の置き方)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/mock/firefly-cage`（新規） | Client Component | 閉じた形・開いた形と「開く」ボタン（52px と、形を見るための 156px）。報酬のマスの上面（96 × 80px）に、外側の奥の閉じた籠（52px）と内側の手前のルミ（84px）を、左のマス・右のマスで置いた図。`/mock` は開発のときだけ開ける |

### 呼び出す API

なし。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/features/path/FireflyCage.tsx`（新規） | 籠の SVG の部品。`state` で class を付け替える。`id` は `useId` を頭に付ける。置き方の定数（縦横の比・台の底の位置・開き切る時間） |
| `apps/web/src/app/globals.css` | `@layer components` に `.firefly-cage` の規則と開く動きの `@keyframes` を足す（デザイナの `firefly-cage.css` の中身と、動きを減らす設定の不透明度の切り替え） |
| `apps/web/src/app/mock/firefly-cage/page.tsx`（新規） | 見本のページ（Server Component。`metadata` を持つ） |
| `apps/web/src/app/mock/firefly-cage/FireflyCagePreview.tsx`（新規） | 見本のページの中身（「開く」ボタンの状態を持つ Client Component） |
| `apps/web/test/components/features/path/FireflyCage.test.tsx`（新規） | `id` の頭と参照・2 つ置いても `id` がぶつからない・`state` の class・骨の数と開く角度・gzip 後の重さ |
| `docs/screenshots/web-firefly-cage/` | 見本のページのスクリーンショットと録画 |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 籠の形と部品 | `relaunch/design/prototypes/lumi-2d/firefly-cage.svg` | 形・色・class（`cage-whole`・`cage-column`・`cage-base`・`cage-bar`〈`cage-bar-back` 4 本・`cage-bar-front` 6 本〉・`cage-glass`・`cage-glass-shine`・`cage-light`・`cage-ball`・`cage-roof`）と、骨ごとの開く角度（`--open`）と支点。そのまま JSX に写す |
| 開く動き | `prototypes/lumi-2d/firefly-cage.css`、`learning-path-motion.md` の「ユニットを終えたとき」「蛍籠の部品」 | 時刻（ため 0〜560ms・屋根 180〜960ms・骨 200〜620ms・中の光と光の柱 220〜1100ms・胴 200〜500ms）と曲線。そのまま `globals.css` に写す |
| 動きの録画 | `prototypes/lumi-2d/recordings/cage.mp4`・`cage-reduced.mp4`、`screenshots/cage-frames.png` | 見本のページの録画で同じに動くか比べる |
| 置き方 | `learning-path-motion.md` の「報酬のマス」 | 上面の中心からのずれ（籠の台の中心 (−22, −12)、ルミの足 (+24, +6)。右のマスは x の符号を逆にする） |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| デザイナの仕様（M0-7、`kentakki416` の 7ef03ec7） | `firefly-cage.svg`・`firefly-cage.css`・`learning-path-motion.md` | 前提。形・色・時刻は写すだけで変えない |
| M1-14（step14） | `LUMI_GROUND_RATIO`（見本のページでルミの足を置く） | 実装は並行できる。M1-14 の後にマージする（見本のページが使うため） |
| M2-5（step5） | なし | 後の step。報酬のマスに `FireflyCage`（閉じた形・開いた形）を置く |
| M2-6（step6） | なし | 後の step。着地で `opening` にし、光の粒（`LightBurst`）を籠の口から出し、終わったら `open` にする |

## 処理フロー

```mermaid
stateDiagram-v2
  [*] --> closed: ユニットが未完了
  [*] --> open: ユニットが完了済み（開いた形で描く）
  closed --> opening: 着地（M2-6。動きを減らす設定でない）
  closed --> open: 着地（動きを減らす設定。屋根と胴が 200ms で消える）
  opening --> open: 開く動きが終わる（約 1.1 秒）か FIREFLY_CAGE_OPEN_MS（1.2 秒）
```

### 処理の流れ

1. 使う側（M2-5・M2-6）が `state` を渡して `FireflyCage` を描く。完了済みのユニットは最初から `open`
2. `FireflyCage` は `useId` から `id` の頭を作り、グラデーションとフィルタの `id` と、`url(#…)` の参照に付ける
3. ルートの `svg` に `firefly-cage` と、`state` に応じた `is-opening`・`is-open` の class を付ける
4. `opening` になると、`globals.css` の `.firefly-cage.is-opening` の規則で、ため・屋根・骨・胴・中の光・光の柱の CSS のアニメーションが始まる
5. 使う側は、籠の要素の `getAnimations({ subtree: true })` が全部終わる（途中で押されて `finish()` されたときも含む）か `FIREFLY_CAGE_OPEN_MS` が経ったら、`state` を `open` にする
6. `open` は、屋根と胴を消し、骨を `--open` だけ開き、光の玉を上げたまま止めた形（開き切った形と同じ）
7. 動きを減らす設定では、使う側が `closed` から直接 `open` にする。屋根と胴は 200ms の不透明度の変化で消え、骨と光は動かさずに開いた形になる

## 籠の状態と開く動き

| `state` | ルートの class | 形 |
| --- | --- | --- |
| `closed` | `firefly-cage` | 屋根・胴・閉じた骨・中の光（閉じた籠） |
| `opening` | `firefly-cage is-opening` | 下の表の動き。`animation-fill-mode: both` で、終わった形のまま止まる |
| `open` | `firefly-cage is-open` | 屋根と胴が消え、骨が開き、光の玉が口で落ち着いた形 |

開く動き（`opening` を付けた時刻を 0ms。デザイナの `firefly-cage.css` のまま）。

| 部品 | 時刻 | 動き |
| --- | --- | --- |
| `cage-whole` | 0〜560ms | 台を支点に横 1.05・縦 0.92 につぶれ、戻りすぎて止まる |
| `cage-roof` | 180〜960ms | 外れて 18px 浮き、上がりながら 0.2 倍に縮んで消える（真上へ。籠を左右どちらのマスに置いても同じ） |
| `cage-bar` | 200〜620ms | 下の端を支点に、それぞれの `--open`（外ほど大きく ±34° まで）だけ外へ開く（`ease-back`） |
| `cage-glass`・`cage-glass-shine` | 200〜500ms | 消える |
| `cage-light` | 220〜1100ms | 上がって 1.45 倍、口で 1.25 倍に落ち着く |
| `cage-column` | 220〜1100ms | 伸びながら明るくなり（700ms で最大）、消える |

籠は `overflow: visible`。開く間、屋根と光の柱は枠の上にはみ出す（52px の籠で、屋根は 22px・光の柱は 52px ほど上まで）。

## 報酬のマスの上の置き方

`learning-path-motion.md` の「報酬のマス」の値。M2-5 がボードに置くときも同じ値を使う。

| 部分 | 値（上面の中心からのずれ。左のマス。右のマスは x の符号を逆にする） |
| --- | --- |
| 上面 | 96 × 80px、角丸 24px |
| 閉じた籠 | 高さ 52px（幅 41.6px = 52 × `FIREFLY_CAGE_ASPECT`）。台の中心を (−22, −12) に置く。要素の上端は (−12) − 52 × `FIREFLY_CAGE_BASE_RATIO`（台の底 y = 140 の 150 に対する割合） |
| ルミの足 | (+24, +6)。84px のルミの要素の上端は (+6) − 84 × `LUMI_GROUND_RATIO` |

籠（x = −43〜−1）とルミの頭（84px の表示で x = +2〜+46）は重ならない。

## 設計方針

- **籠はページに直接置く**（`<img>` にしない）。部品ごとに CSS のアニメーションをかけ、`state` で開いた形に替え、使う側が `getAnimations` で終わりを待って `finish()` で飛ばすため。`<img>` で読むと中の部品に外から触れない
- **`id` に `useId` を頭に付ける**（D74 (b)）。直接置いた SVG の `id` は文書全体で 1 つでなければならず、ボードに報酬のマスが 2 つ以上（ユニットが 2 つ以上）あると、同じ `id` の 2 つ目の参照が 1 つ目を指して色が崩れる。`useId` の値から英数字・`_`・`-` 以外を除いて頭にする（React の版で値の形が変わっても `id` と `url(#…)` に使える文字だけになる）
- **形と時刻はデザイナの見本をそのまま写す**。JSX にするときに変えるのは、属性の書き方（`stroke-width` → `strokeWidth`）、骨の `style` の文字列（`--open`・`transform-origin`）を React の `style` にすること、`id` の頭、色、CSS が使わない class、の 5 つだけ。10 本の骨は同じ形の要素なので、値の表（`BACK_BARS`・`FRONT_BARS`）から作る
- **光の玉に濃い黄緑の縁（`--cage-light-900`〈`#5f7a10`〉・太さ 2.2・不透明度 0.6）を足す**。完了した黄緑のマスの上で開いた籠を残すと、光の玉がマスの色に溶けるため。ルミの明かりの縁（D74 (e)）と同じ直しで、デザイナの見本には無い（デザイナの確認は統括がまとめて回す）
- **籠は `pointer-events: none`**。飾り（`aria-hidden`）で押すものではなく、透明の光の柱が籠の上 40px ほどの押す場所を取るため
- **絵の色は `globals.css` の `.firefly-cage` に `--cage-*` として置き、部品は `style` の `var()` で読む**。色の名前は型（`CageColor`）で決め、`globals.css` にあるかをテストで見る。既存のトークンと同じ値（`--color-primary`・`--color-primary-bright`・`--color-white`）はトークンを読む。品質ゲートの C3（色は `globals.css` だけに書き、`apps/web/src` の差分に `#` の色を直書きしない）のため。- **CSS が使わない部品の class（`cage-base`・`cage-bars-back`・`cage-bars-front`・`cage-bar-back`・`cage-bar-front`・`cage-ball`）は付けない**。web の lint（`tailwindcss/no-custom-classname`）は `globals.css` に書いた class だけを知っているので、CSS の無い class は lint で落ちる。骨の後ろ 4 本・手前 6 本は描く順（光の玉の前と後ろ）で分かれる。テストは骨の開く角度の組（左右対称の 10 本）で確かめる
- **見本のページの「開く」は `components/ui/` の `Button`**（品質ゲートの C4）。動きを減らす設定では、M2-6 と同じく閉じた形から直接開いた形にする（屋根と胴が 200ms で消える）
- **CSS は `globals.css` の `@layer components` に置く**。web の lint（`tailwindcss/no-custom-classname`）は `globals.css` に書いた class だけを知っているので（`eslint.config.mjs` の `cssFiles`）、部品の隣に CSS ファイルを置くと、`cage-roof` などの class が lint で落ちる。`.app-backdrop` と同じ置き方にする。`@keyframes` の名前は `cage-` で始め、今のトークンの名前（`card-flip` など）とぶつけない
- **開き切ったら `open` にするのは使う側**。籠は `state` を描くだけにし、時計を持たない（M2-6 はルミのジャンプ・光の粒・帯の伸びと同じ時刻で籠を開くので、時計を 1 つにまとめる）。終わりを待つ方法（`getAnimations` か `FIREFLY_CAGE_OPEN_MS`）は M2-6 が決める
- **動きを減らす設定では、使う側が `open` にし、屋根と胴を 200ms の不透明度で消す**（`learning-path-motion.md` の「動きを減らす設定のとき」）。骨と光は動かさずに開いた形にする（品質ゲートの C8：色と不透明度の変化だけを残す）。`is-opening` が付いても、デザイナの CSS の最後の規則で動きは止まる
- **ホタル（光の粒）は籠に入れない**。M2-6 の `LightBurst`（CSS の光の粒）を、籠の口（台の底から 74 の高さ、`viewBox` の y = 66）から出す。籠は画面の飾りなので `aria-hidden` にし、ユニットの完了は M2-6 の読み上げで伝える

## 対応内容

### `apps/web/src/components/features/path/FireflyCage.tsx`（新規）

```tsx
import { type CSSProperties, type Ref, useId } from "react"

import { defineClassNames } from "@/libs/class-names"

export type FireflyCageState = "closed" | "open" | "opening"

export const FIREFLY_CAGE_OPEN_MS = 1200

/**
 * 幅 ÷ 高さ（viewBox 120 × 150）
 */
export const FIREFLY_CAGE_ASPECT = 120 / 150

/**
 * 台の底（viewBox の y = 140）の、高さに対する割合
 */
export const FIREFLY_CAGE_BASE_RATIO = 140 / 150

/**
 * 籠の口（屋根の縁、viewBox の y = 66）の、高さに対する割合
 */
export const FIREFLY_CAGE_MOUTH_RATIO = 66 / 150

/**
 * openDeg：開き切ったときに、下の端（originX, 128）を支点に回す角度
 */
type CageBar = { d: string, openDeg: number, originX: number }

const BACK_BARS: CageBar[] = [
  { d: "M42.3 128 C37.6 108 37.6 82 44.7 66", openDeg: -20.1, originX: 42.3 },
  { d: "M54 128 C52.4 108 52.4 82 54.8 66", openDeg: -6.8, originX: 54 },
  { d: "M66 128 C67.6 108 67.6 82 65.2 66", openDeg: 6.8, originX: 66 },
  { d: "M77.7 128 C82.4 108 82.4 82 75.3 66", openDeg: 20.1, originX: 77.7 },
]

const FRONT_BARS: CageBar[] = [
  { d: "M30 128 C22 108 22 82 34 66", openDeg: -34, originX: 30 },
  { d: "M35.7 128 C29.2 108 29.2 82 38.9 66", openDeg: -27.5, originX: 35.7 },
  { d: "M50.7 128 C48.2 108 48.2 82 51.9 66", openDeg: -10.5, originX: 50.7 },
  { d: "M69.3 128 C71.8 108 71.8 82 68.1 66", openDeg: 10.5, originX: 69.3 },
  { d: "M84.3 128 C90.8 108 90.8 82 81.1 66", openDeg: 27.5, originX: 84.3 },
  { d: "M90 128 C98 108 98 82 86 66", openDeg: 34, originX: 90 },
]

const STATE_CLASS: Record<FireflyCageState, string> = defineClassNames({
  closed: "",
  open: "is-open",
  opening: "is-opening",
})

const buildBarStyle = (bar: CageBar): CSSProperties =>
  ({ "--open": `${bar.openDeg}deg`, transformOrigin: `${bar.originX}px 128px` }) as CSSProperties

type CageColor =
  | "indigo-400"
  | "indigo-500"
  | "indigo-700"
  | "indigo-800"
  | "indigo-900"
  | "lavender-100"
  | "lavender-300"
  | "lavender-500"
  | "light-50"
  | "light-100"
  | "light-300"
  | "light-500"
  | "light-800"
  | "light-900"
  | "white"

/**
 * 絵の色も globals.css に集めるため、色は .firefly-cage に --cage-* として置き、ここでは var() で読む
 */
const buildCageColor = (name: CageColor): string => `var(--cage-${name})`

/**
 * useId の値から、id と url(#…) に使える英数字・_・- 以外を除く（React の版で値の形が変わっても使えるように）
 */
const buildSvgIdPrefix = (reactId: string): string => `cage${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`

/**
 * 蛍籠（ユニットを終えたときに開く報酬の箱）。ページに直接置く SVG で、state に合わせて globals.css の CSS が開く。
 * 時計は持たないので、opening の後に open にするのは使う側
 */
export function FireflyCage({
  className = "",
  ref,
  state,
}: {
  className?: string
  ref?: Ref<SVGSVGElement>
  state: FireflyCageState
}) {
  const prefix = buildSvgIdPrefix(useId())
  const buildId = (name: string): string => `${prefix}-${name}`
  const buildUrl = (name: string): string => `url(#${buildId(name)})`

  return (
    <svg
      ref={ref}
      aria-hidden
      className={`firefly-cage ${STATE_CLASS[state]} ${className}`}
      data-firefly-cage=""
      overflow="visible"
      viewBox="0 0 120 150"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={buildId("base")} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" style={{ stopColor: buildCageColor("indigo-500") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("indigo-900") }} />
        </linearGradient>
        <linearGradient id={buildId("bar")} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: buildCageColor("lavender-100") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("lavender-500") }} />
        </linearGradient>
        <radialGradient cx="0.36" cy="0.3" id={buildId("roof")} r="0.9">
          <stop offset="0" style={{ stopColor: buildCageColor("lavender-100") }} />
          <stop offset="0.5" style={{ stopColor: buildCageColor("lavender-500") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("indigo-700") }} />
        </radialGradient>
        <radialGradient cx="0.38" cy="0.32" id={buildId("ball")} r="0.72">
          <stop offset="0" style={{ stopColor: buildCageColor("light-50") }} />
          <stop offset="0.32" style={{ stopColor: buildCageColor("light-300") }} />
          <stop offset="0.74" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="1" style={{ stopColor: buildCageColor("light-800") }} />
        </radialGradient>
        <radialGradient id={buildId("halo")}>
          <stop offset="0" stopOpacity="0.6" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="0.5" stopOpacity="0.18" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="1" stopOpacity="0" style={{ stopColor: buildCageColor("light-500") }} />
        </radialGradient>
        <linearGradient id={buildId("column")} x1="0" x2="0" y1="1" y2="0">
          <stop offset="0" stopOpacity="0.7" style={{ stopColor: buildCageColor("light-300") }} />
          <stop offset="0.6" stopOpacity="0.25" style={{ stopColor: buildCageColor("light-500") }} />
          <stop offset="1" stopOpacity="0" style={{ stopColor: buildCageColor("light-500") }} />
        </linearGradient>
        <filter height="200%" id={buildId("blur")} width="200%" x="-50%" y="-50%">
          <feGaussianBlur stdDeviation="2" />
        </filter>
      </defs>
      <g className="cage-whole">
        <path className="cage-column" d="M48 100 L72 100 L88 -50 L32 -50 Z" fill={buildUrl("column")} />
        <g>
          <ellipse cx="60" cy="133" fill={buildUrl("base")} rx="40" ry="9" />
          <ellipse cx="60" cy="129" rx="37" ry="7" style={{ fill: buildCageColor("indigo-400") }} />
          <ellipse cx="60" cy="129" fill="none" rx="37" ry="7" strokeOpacity="0.7" strokeWidth="1.5" style={{ stroke: buildCageColor("lavender-300") }} />
        </g>
        <g>
          {BACK_BARS.map(bar => (
            <path
              key={bar.d}
              className="cage-bar"
              d={bar.d}
              fill="none"
              opacity="0.85"
              strokeLinecap="round"
              strokeWidth="2.6"
              style={{ ...buildBarStyle(bar), stroke: buildCageColor("indigo-500") }}
            />
          ))}
        </g>
        <path className="cage-glass" d="M31 127 C21 106 21 84 34 67 L86 67 C99 84 99 106 89 127 Z" opacity="0.07" style={{ fill: buildCageColor("white") }} />
        <g className="cage-light">
          <circle cx="60" cy="100" fill={buildUrl("halo")} r="26" />
          {/**
            * 縁が無いと、完了した黄緑のマスの上で開いた籠を残したときに、光の玉がマスの色に溶ける（ルミの明かりと同じ縁）
            */}
          <circle cx="60" cy="100" fill={buildUrl("ball")} r="11" strokeOpacity="0.6" strokeWidth="2.2" style={{ stroke: buildCageColor("light-900") }} />
          <circle cx="47" cy="90" r="1.8" style={{ fill: buildCageColor("light-100") }} />
          <circle cx="73" cy="110" r="1.5" style={{ fill: buildCageColor("light-100") }} />
        </g>
        <g>
          {FRONT_BARS.map(bar => (
            <path
              key={bar.d}
              className="cage-bar"
              d={bar.d}
              fill="none"
              stroke={buildUrl("bar")}
              strokeLinecap="round"
              strokeWidth="3.4"
              style={buildBarStyle(bar)}
            />
          ))}
        </g>
        <path className="cage-glass-shine" d="M33 112 C29 98 30 86 36 76" fill="none" strokeLinecap="round" strokeOpacity="0.35" strokeWidth="2" style={{ stroke: buildCageColor("white") }} />
        <g className="cage-roof">
          <ellipse cx="60" cy="66" fill="none" rx="27" ry="5" strokeWidth="3" style={{ stroke: buildCageColor("lavender-300") }} />
          <path d="M27 66 Q27 44 60 38 Q93 44 93 66 Q60 74 27 66 Z" fill={buildUrl("roof")} />
          <path d="M27 66 Q60 74 93 66" fill="none" strokeOpacity="0.6" strokeWidth="2" style={{ stroke: buildCageColor("indigo-800") }} />
          <path d="M38 52 Q46 44 58 42" fill="none" strokeLinecap="round" strokeOpacity="0.5" strokeWidth="2.5" style={{ stroke: buildCageColor("white") }} />
          <circle cx="60" cy="29" fill="none" r="6.5" strokeWidth="3.5" style={{ stroke: buildCageColor("lavender-500") }} />
          <circle cx="60" cy="38" filter={buildUrl("blur")} opacity="0.5" r="6" style={{ fill: buildCageColor("light-500") }} />
          <circle cx="60" cy="38" r="3.2" style={{ fill: buildCageColor("light-300") }} />
        </g>
      </g>
    </svg>
  )
}
```

`FIREFLY_CAGE_MOUTH_RATIO`（籠の口、屋根の縁 y = 66 の 150 に対する割合）は、M2-6 が光の粒を出す位置に使う。

### `apps/web/src/app/globals.css`

`@layer components` の `.app-backdrop` の後に足す。中身はデザイナの `prototypes/lumi-2d/firefly-cage.css` の規則と `@keyframes`（時刻のコメントも写す）そのままで、`.firefly-cage` に絵の色の `--cage-*` を足し、最後の `@media (prefers-reduced-motion: reduce)` に、屋根と胴の不透明度の 200ms の切り替えを足す。

```css
  /**
   * 蛍籠（報酬の箱）。is-opening で 1.2 秒で開き、is-open は開き切った形
   */
  .firefly-cage {
    --cage-indigo-400: #7a7ee6;
    --cage-indigo-500: #6b6ee0;
    --cage-indigo-700: #4845a5;
    --cage-indigo-800: #3d3a94;
    --cage-indigo-900: #2a2770;
    --cage-lavender-100: #d3d6ff;
    --cage-lavender-300: #b9bdfd;
    --cage-lavender-500: #9da1f7;
    --cage-light-50: #fbffe6;
    --cage-light-100: #f1ffc0;
    --cage-light-300: var(--color-primary-bright);
    --cage-light-500: var(--color-primary);
    --cage-light-800: #7f9f16;
    --cage-light-900: #5f7a10;
    --cage-white: var(--color-white);

    overflow: visible;
    pointer-events: none;
  }

  .firefly-cage .cage-column {
    opacity: 0;
    transform-box: view-box;
    transform-origin: 60px 100px;
  }

  .firefly-cage .cage-whole {
    transform-box: view-box;
    transform-origin: 60px 134px;
  }

  .firefly-cage .cage-roof {
    transform-box: view-box;
    transform-origin: 60px 52px;
  }

  .firefly-cage .cage-light {
    transform-box: view-box;
    transform-origin: 60px 100px;
  }

  .firefly-cage .cage-bar {
    transform-box: view-box;
  }

  .firefly-cage.is-opening .cage-whole {
    animation: cage-crouch 560ms cubic-bezier(0.3, 0, 0.4, 1) both;
  }

  .firefly-cage.is-opening .cage-roof {
    animation: cage-roof 780ms 180ms both;
  }

  .firefly-cage.is-opening .cage-bar {
    animation: cage-bar 420ms 200ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
  }

  .firefly-cage.is-opening .cage-light {
    animation: cage-light 880ms 220ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }

  .firefly-cage.is-opening .cage-column {
    animation: cage-column 880ms 220ms ease-out both;
  }

  .firefly-cage.is-opening .cage-glass,
  .firefly-cage.is-opening .cage-glass-shine {
    animation: cage-fade 300ms 200ms both;
  }

  .firefly-cage.is-open .cage-roof,
  .firefly-cage.is-open .cage-glass,
  .firefly-cage.is-open .cage-glass-shine {
    opacity: 0;
  }

  .firefly-cage.is-open .cage-bar {
    transform: rotate(var(--open));
  }

  .firefly-cage.is-open .cage-light {
    transform: translateY(-12px) scale(1.25);
  }

  /**
   * ため（0〜180ms）に縦につぶれ、屋根が外れると戻りすぎて止まる（〜560ms）
   */
  @keyframes cage-crouch {
    0% {
      transform: scale(1, 1);
    }
    32% {
      transform: scale(1.05, 0.92);
    }
    62% {
      transform: scale(0.98, 1.04);
    }
    100% {
      transform: scale(1, 1);
    }
  }

  /**
   * 屋根は 180〜560ms で外れて浮き、600〜960ms で光の柱の中を上がりながら縮んで消える
   */
  @keyframes cage-roof {
    0% {
      animation-timing-function: cubic-bezier(0.2, 0.8, 0.3, 1.2);
      opacity: 1;
      transform: translateY(0) scale(1);
    }
    48.7% {
      transform: translateY(-18px) scale(1);
    }
    53.8% {
      animation-timing-function: cubic-bezier(0.5, 0, 0.7, 0.4);
      opacity: 1;
      transform: translateY(-16px) scale(1);
    }
    100% {
      opacity: 0;
      transform: translateY(-64px) scale(0.2);
    }
  }

  @keyframes cage-bar {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(var(--open));
    }
  }

  /**
   * 中の光は 220〜700ms で上がって大きくなり、700〜1100ms で口に落ち着く
   */
  @keyframes cage-light {
    0% {
      transform: translateY(0) scale(1);
    }
    54.5% {
      transform: translateY(-18px) scale(1.45);
    }
    100% {
      transform: translateY(-12px) scale(1.25);
    }
  }

  /**
   * 光の柱は 220〜700ms で伸びて明るくなり、700〜1100ms で消える
   */
  @keyframes cage-column {
    0% {
      opacity: 0;
      transform: scaleY(0.2);
    }
    54.5% {
      opacity: 1;
      transform: scaleY(1);
    }
    100% {
      opacity: 0;
      transform: scaleY(1.1);
    }
  }

  @keyframes cage-fade {
    to {
      opacity: 0;
    }
  }

  /**
   * 動きを減らす設定では開く動きを止め、is-open に替わったときに屋根と胴だけを 200ms で消す（骨と光は動かさない）
   */
  @media (prefers-reduced-motion: reduce) {
    .firefly-cage.is-opening * {
      animation: none !important;
    }

    .firefly-cage .cage-roof,
    .firefly-cage .cage-glass,
    .firefly-cage .cage-glass-shine {
      transition: opacity 200ms;
    }
  }
```

### `apps/web/src/app/mock/firefly-cage/page.tsx`（新規）

```tsx
import type { Metadata } from "next"

import { FireflyCagePreview } from "./FireflyCagePreview"

export const metadata: Metadata = {
  title: "蛍籠",
}

export default function FireflyCagePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">蛍籠</h1>
      <FireflyCagePreview />
    </main>
  )
}
```

### `apps/web/src/app/mock/firefly-cage/FireflyCagePreview.tsx`（新規）

```tsx
"use client"

import { type CSSProperties, useRef, useState } from "react"

import {
  FIREFLY_CAGE_ASPECT,
  FIREFLY_CAGE_BASE_RATIO,
  FIREFLY_CAGE_OPEN_MS,
  FireflyCage,
  type FireflyCageState,
} from "@/components/features/path/FireflyCage"
import { Button } from "@/components/ui/Button"
import { Lumi } from "@/components/ui/Lumi"
import { LUMI_GROUND_RATIO } from "@/components/ui/lumi-poses"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

const CAGE_HEIGHT = 52

const LUMI_SIZE = 84

const TILE = { height: 80, width: 96 }

const STAGE = { height: 240, width: 240 }

type Side = "left" | "right"

/**
 * 報酬のマスの上面の中心からのずれ（左のマスの値。右のマスは x の符号を逆にする）に、足元（groundRatio）を合わせて置く
 */
const buildPosition = (side: Side, x: number, y: number, width: number, height: number, groundRatio: number): CSSProperties => {
  const sign = side === "left" ? 1 : -1
  return {
    height,
    left: STAGE.width / 2 + sign * x - width / 2,
    top: STAGE.height / 2 + y - height * groundRatio,
    width,
  }
}

function RewardTile({ side, state }: { side: Side, state: FireflyCageState }) {
  const cageWidth = CAGE_HEIGHT * FIREFLY_CAGE_ASPECT
  return (
    <div className="relative rounded-card bg-surface" style={{ height: STAGE.height, width: STAGE.width }}>
      <div
        className="absolute rounded-tile bg-primary"
        style={{ height: TILE.height, left: (STAGE.width - TILE.width) / 2, top: (STAGE.height - TILE.height) / 2, width: TILE.width }}
      />
      <div className="absolute" style={buildPosition(side, -22, -12, cageWidth, CAGE_HEIGHT, FIREFLY_CAGE_BASE_RATIO)}>
        <FireflyCage className="size-full" state={state} />
      </div>
      <div className="absolute" style={buildPosition(side, 24, 6, LUMI_SIZE, LUMI_SIZE, LUMI_GROUND_RATIO)}>
        <Lumi pose="idle" size={LUMI_SIZE} />
      </div>
    </div>
  )
}

export function FireflyCagePreview() {
  const [state, setState] = useState<FireflyCageState>("closed")
  const timerRef = useRef<number | null>(null)

  /**
   * 前の再生の open への切り替え（timerRef）を取り消して閉じた形に戻し、次の描画で opening にする。
   * 同じ class を付け直しても CSS のアニメーションは最初から流れないので、1 度外す。
   * 動きを減らす設定では、ボードと同じく closed から直接 open にする（屋根と胴が 200ms で消える）
   */
  const replayOpening = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    setState("closed")
    requestAnimationFrame(() => {
      if (readPrefersReducedMotion()) {
        setState("open")
        return
      }
      setState("opening")
      timerRef.current = window.setTimeout(() => setState("open"), FIREFLY_CAGE_OPEN_MS)
    })
  }

  return (
    <>
      <section className="mt-8">
        <h2 className="text-base font-semibold text-fg">開く動き</h2>
        <Button className="mt-3" variant="secondary" onClick={replayOpening}>開く</Button>
        <div className="mt-6 flex items-end gap-12">
          <FireflyCage className="h-[52px]" state={state} />
          <FireflyCage className="h-[156px]" state={state} />
        </div>
      </section>
      <section className="mt-12">
        <h2 className="text-base font-semibold text-fg">閉じた形と開いた形</h2>
        <div className="mt-6 flex items-end gap-12">
          <FireflyCage className="h-[156px]" state="closed" />
          <FireflyCage className="h-[156px]" state="open" />
        </div>
      </section>
      <section className="mt-12">
        <h2 className="text-base font-semibold text-fg">報酬のマスの上（左のマス・右のマス・開いた籠を残した完了のマス）</h2>
        <div className="mt-6 flex flex-wrap gap-6">
          <RewardTile side="left" state="closed" />
          <RewardTile side="right" state="closed" />
          <RewardTile side="left" state="open" />
        </div>
      </section>
    </>
  )
}
```

`replayOpening` は外側の `timerRef` を読み書きし、前の再生の `open` への切り替えを取り消してから閉じた形に戻し、次の描画で `opening` にする（同じ class を付け直しても CSS のアニメーションは最初から流れないため、1 度外す）。見本のページだけの都合なので、この説明は実装のコメントにする。

### `apps/web/test/components/features/path/FireflyCage.test.tsx`（新規）

```tsx
import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import { gzipSync } from "node:zlib"

import { render } from "@testing-library/react"
import { renderToStaticMarkup } from "react-dom/server"

import { FireflyCage, type FireflyCageState } from "@/components/features/path/FireflyCage"

const MAX_GZIP_BYTES = 6144

const GLOBALS_CSS_PATH = resolve(import.meta.dirname, "../../../../src/app/globals.css")

const listIds = (root: Element): string[] => [...root.querySelectorAll("[id]")].map(element => element.id)

const listReferences = (root: Element): string[] =>
  [...root.querySelectorAll("*")]
    .flatMap(element => ["fill", "stroke", "filter"].map(name => element.getAttribute(name) ?? ""))
    .flatMap(value => [...value.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]))

describe("FireflyCage", () => {
  describe("正常系", () => {
    it("svg の中の参照はすべて同じ svg の id を指す", () => {
      const { container } = render(<FireflyCage state="closed" />)

      const svg = container.querySelector("svg") as SVGSVGElement
      const ids = listIds(svg)
      expect(listReferences(svg).length).toBeGreaterThan(0)
      expect(listReferences(svg).filter(reference => !ids.includes(reference))).toEqual([])
    })

    it("同じ画面に 2 つ置いても id がぶつからない", () => {
      const { container } = render(
        <>
          <FireflyCage state="closed" />
          <FireflyCage state="open" />
        </>,
      )

      const ids = listIds(container)
      expect(ids.length).toBe(14)
      expect(new Set(ids).size).toBe(ids.length)
    })

    it.each<[FireflyCageState, string]>([
      ["closed", "firefly-cage"],
      ["opening", "firefly-cage is-opening"],
      ["open", "firefly-cage is-open"],
    ])("%s のときルートの class は %s", (state, expected) => {
      const { container } = render(<FireflyCage state={state} />)

      expect(container.querySelector("svg")?.getAttribute("class")?.replace(/\s+/g, " ").trim()).toBe(expected)
    })

    it("骨は 10 本で、左右対称に外ほど大きく ±34° まで開く", () => {
      const { container } = render(<FireflyCage state="closed" />)

      const angles = [...container.querySelectorAll<SVGPathElement>(".cage-bar")].map(bar => Number.parseFloat(bar.style.getPropertyValue("--open")))
      expect(angles.sort((a, b) => a - b)).toEqual([-34, -27.5, -20.1, -10.5, -6.8, 6.8, 10.5, 20.1, 27.5, 34])
    })

    it("部品が読む色（var(--cage-*)）はすべて globals.css で決めてある", () => {
      const { container } = render(<FireflyCage state="closed" />)

      const used = [...new Set([...container.innerHTML.matchAll(/var\(--(cage-[a-z0-9-]+)\)/g)].map(match => match[1]))]
      const declared = [...readFileSync(GLOBALS_CSS_PATH, "utf8").matchAll(/--(cage-[a-z0-9-]+):/g)].map(match => match[1])
      expect(used.length).toBeGreaterThan(0)
      expect(used.filter(name => !declared.includes(name))).toEqual([])
    })

    it("使う側が籠を探す data-firefly-cage を持つ", () => {
      const { container } = render(<FireflyCage state="closed" />)

      expect(container.querySelector("svg[data-firefly-cage]")).not.toBeNull()
    })

    it("読み上げから外れる", () => {
      const { container } = render(<FireflyCage state="closed" />)

      expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true")
    })

    it("描いた svg は gzip 後 6KB 以下", () => {
      expect(gzipSync(renderToStaticMarkup(<FireflyCage state="closed" />)).length).toBeLessThanOrEqual(MAX_GZIP_BYTES)
    })
  })
})
```

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `apps/web/test/components/features/path/FireflyCage.test.tsx` | 正常系 10（参照が同じ svg の id を指す・2 つ置いても id がぶつからない・`state` の class 3 つ・骨 10 本の開く角度の組・読む色がすべて `globals.css` にある・`data-firefly-cage`・`aria-hidden`・gzip 後 6KB 以下） |

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

壊して確かめること（PR の「テスト」に書く）：

| 壊し方 | 落ちるテスト |
| --- | --- |
| `id={buildId("roof")}` を `id="cage-roof"` にする（頭を付けない） | 「同じ画面に 2 つ置いても id がぶつからない」 |
| `fill={buildUrl("ball")}` を `fill="url(#cage-ball)"` にする | 「svg の中の参照はすべて同じ svg の id を指す」 |
| `STATE_CLASS` の `open` を `"is-opening"` にする | 「open のときルートの class は firefly-cage is-open」 |
| `globals.css` の `--cage-indigo-500` の名前を替える | 「部品が読む色（var(--cage-*)）はすべて globals.css で決めてある」 |
| svg の `data-firefly-cage` を外す | 「使う側が籠を探す data-firefly-cage を持つ」 |
| 外の骨の `openDeg` を 34 → 30 にする | 「骨は 10 本で、左右対称に外ほど大きく ±34° まで開く」 |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（開く動き） | ログインしない（`/mock` は dev だけ） | dev サーバで 1280×800 の `/mock/firefly-cage`、「開く」を押す | 1.2 秒で開く。屋根が真上に外れて光の柱の中で縮んで消え、骨が外へ開き、中の光が上がって口で落ち着く。見本の録画（`cage.mp4`）と同じ時刻で動く。終わった後は開いた形のまま |
| 正常（閉じた形・開いた形） | 同上 | 同じページ | 閉じた籠と開いた籠が出る。宝箱（木・金具・蝶番）と HTB の立方体に見えない（ディレクタが見る） |
| 正常（置き方） | 同上 | 375×667 と 1280×800 で同じページ | 左のマス・右のマスとも、籠（外側の奥）とルミ（内側の手前）が重ならない。籠とルミがマスの上面に乗って見える |
| 境界（もう一度開く） | 同上 | 開いている途中で「開く」を押す | 閉じた形に戻ってから、最初から開く |
| 境界（reduced motion） | 同上 | Chrome を `--force-prefers-reduced-motion` で起動して「開く」を押す | 動かない。閉じた形から直接開いた形になり、屋根と胴は 200ms で消える（M2-6 と同じ流れ） |
| 境界（2 つの籠） | 同上 | 同じページ（籠が 6 つ出る） | どの籠も色が崩れない（`id` がぶつからない）。コンソールの error 0 |

データの戻し方：DB を変えない。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 報酬のマスの上面（96 × 80px）の外側の奥に閉じた籠（高さ 52px）を置き、内側の手前にルミ（84px）を立たせた画面（左のマス・右のマス、375px と 1280px の幅）で、籠とルミが重ならない（D47 (4)） | `/mock/firefly-cage` の「報酬のマスの上」のスクリーンショット（375px と 1280px） |
| 宝箱（木・金具・蝶番）と HTB の立方体に見えないことをディレクタが確かめる | 閉じた形・開いた形のスクリーンショット（156px） |
| 籠の SVG が gzip 後 6KB 以下 | `FireflyCage.test.tsx` |
| 同じ画面に 2 つ以上置いても `id` がぶつからない（D74 (b)） | `FireflyCage.test.tsx` と D3 の「境界（2 つの籠）」 |
| 見本のページで開く動きを実時間で動かした画面録画（通常と reduced motion）。アプリの画面での録画（品質ゲートの D4）は M2-6 | `docs/screenshots/web-firefly-cage/` の録画（dev サーバ、1280px と 375px） |
| 品質ゲートの D4 は見本のページで撮る（開く動きを 375px と 1280px、通常と reduced motion。reduced は Chrome を `--force-prefers-reduced-motion` で起動）。H（利用者の視点）は、見本のページで報酬として開くのが嬉しく感じるかを書く。学習の流れの画面での通しの操作と録画は、籠をボードに置く M2-5 と開く M2-6 の完了条件（統括の依頼、2026-12-06） | `docs/screenshots/web-firefly-cage/` の録画と PR 本文の「利用者の視点」 |
| `apps/web` の依存に新しい追加が無い。`apps/web/public/characters/firefly-cage/` に WebP・スプライトシートを置いていない | `apps/web/package.json` の差分が無い。`git diff main --stat` |

## 次の step での利用

- **M2-5（ボード）**: 報酬のマスに `FireflyCage` を置く（未完了のユニットは `closed`、完了済みは `open`）。置き方は上の「報酬のマスの上の置き方」の値と、`FIREFLY_CAGE_ASPECT`・`FIREFLY_CAGE_BASE_RATIO`・`LUMI_GROUND_RATIO`
- **M2-6（ジャンプ）**: ユニットを終えた着地で `opening` にし、`getAnimations({ subtree: true })` の終わりか `FIREFLY_CAGE_OPEN_MS` で `open` にする。途中で押されたら `finish()` で飛ばす。200ms 後に、籠の口（`FIREFLY_CAGE_MOUTH_RATIO`）から `LightBurst` を出す。動きを減らす設定では直接 `open` にし、光の粒は出さない
- **M2-10（節目）**: 籠は使わない（光の粒だけ）
- **意図的に省いたもの**: 光の粒（M2-6 の `LightBurst`）、着地の時刻に合わせること（M2-6）、ボードの上の置き方（M2-5）。SNS 用の絵（デザイナが SVG から書き出す）
