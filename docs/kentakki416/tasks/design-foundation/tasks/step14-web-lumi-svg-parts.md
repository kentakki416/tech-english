# step14: ルミの SVG を部品に分け、動く版を作る（M1-14）

ルミを 2D の SVG を正本にする形（O17・D74 (a)）にそろえる。デザイナが部品（まぶた・黒目・触角・羽・明かり・頭など）に分けて描いた 11 ポーズの**静止画**（`lumi-{ポーズ}.svg`）を `apps/web/public/characters/lumi/` に置き、小さな TypeScript のスクリプトで、静止画に「まぶた」「明かりの芯」「動きの CSS（`lumi-motion.css`）」を埋め込んだ**動く版**（`lumi-{ポーズ}-motion.svg`）を作る。動く版もコミットし、手で直さない。作り直し忘れは、web のテストが静止画から動く版をその場で作り、コミットしたものと一致するかで見つける。

あわせて、ポーズの一覧を `components/ui/lumi-poses.ts` の 1 か所に置き、`Lumi` が 11 ポーズの静止画を出せるようにする（今は `idle`・`read`・`think` の 3 つ）。今の 3 つの静止画はデザイナが部品に分け直した絵に替わる（今の SVG と 480px で重ねた SSIM が 0.993〜1.000。違いはきらめきの星の形と、明かりに足した縁の線〈D36 (1)・D74 (e)〉だけ）。画面に出るルミを動く版に替えるのは M1-15（step15）。この step では、見本のページ `/mock/lumi` で全ポーズを動かして確かめる。

3D の書き出し（`packages/character-3d`・WebP・スプライトシート・48px の境目）は作らない（O17・D67）。前の版のこの step（3D のポーズの値）は使わない。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
  - [画面](#画面)
  - [呼び出す API](#呼び出す-api)
  - [変えるファイル](#変えるファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [動く版に足すもの](#動く版に足すもの)
- [ファイルの検査](#ファイルの検査)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [PR に載せるもの](#pr-に載せるもの)
- [決まったこと](#決まったこと)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面

| Route | コンポーネント | 概要 |
| --- | --- | --- |
| `/mock/lumi`（新規） | Server Component | 11 ポーズの動く版（160px）と、静止画を暗い地・黄緑の地・紙の地 × 48 / 96 / 160px で並べる。デザイナとディレクタが「同じキャラクターに見える」「表情が読める」を確かめ、録画を撮る場所。`/mock` は開発のときだけ開ける（`proxy.ts`） |
| `/`・`/vocabulary`・`/passages` | 変えない | ルミの静止画（`idle`・`read`・`think`）がデザイナの部品に分けた絵に替わる（コードは変えない） |

### 呼び出す API

なし。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/public/characters/lumi/lumi-{ポーズ}.svg` | 11 ポーズの静止画（`celebrate`・`cheer`・`idle`・`jump`・`look-up-left`・`look-up-right`・`oops`・`proud`・`read`・`sleepy`・`think`）。デザイナの見本（`relaunch/design/prototypes/lumi-2d/lumi-{ポーズ}.svg`）をそのまま写す。`idle`・`read`・`think` は置き換え、残りの 8 は新規 |
| `apps/web/public/characters/lumi/lumi-{ポーズ}-motion.svg`（新規） | 動く版 11 枚。下のスクリプトで作る（手で書かない） |
| `apps/web/scripts/lumi-motion/lumi-motion.css`（新規） | 動きの CSS。デザイナの見本（`prototypes/lumi-2d/lumi-motion.css`）の今の版をそのまま写す（後から足す `fly`・`encourage` の規則も入っている） |
| `apps/web/scripts/lumi-motion/build-lumi-motion-svg.ts`（新規） | 静止画の文字列と CSS から動く版の文字列を作る純関数 `buildLumiMotionSvg` |
| `apps/web/scripts/lumi-motion/lumi-files.ts`（新規） | ルミの置き場所・静止画のファイル名の一覧・動く版のファイル名（スクリプトとテストが共有する）。動く版のファイル名の一覧はテストだけが使うので `forTesting` に置く |
| `apps/web/scripts/write-lumi-motion-svgs.ts`（新規） | 全部の静止画から動く版を作って書き出す |
| `apps/web/package.json` | `"character:lumi-motion": "tsx scripts/write-lumi-motion-svgs.ts"` を足す（`sound:choice-pop` の並び） |
| `apps/web/src/components/ui/lumi-poses.ts`（新規） | `LUMI_POSES`・`LumiPose`・`buildLumiStillSrc`・`buildLumiMotionSrc`・`LUMI_GROUND_RATIO` |
| `apps/web/src/components/ui/Lumi.tsx` | `LumiPose` を `lumi-poses.ts` から読み、`LUMI_SRC` の表を `buildLumiStillSrc` に替える（静止画のまま。動く版は step15） |
| `apps/web/src/app/mock/lumi/page.tsx`（新規） | 見本のページ（静止画の表は行の頭にポーズの名前） |
| `apps/web/test/scripts/lumi-motion/build-lumi-motion-svg.test.ts`（新規） | `buildLumiMotionSvg` の単体のテスト（小さな SVG で） |
| `apps/web/test/scripts/lumi-motion/lumi-svg-files.test.ts`（新規） | `public/characters/lumi/` の全部のファイルの検査（作り直し忘れ・部品・`id`・重さ・足の位置） |
| `apps/web/test/components/ui/Lumi.test.tsx` | ポーズの一覧を `LUMI_POSES` から作る。SVG の中身の検査は `lumi-svg-files.test.ts` に移す |
| `docs/screenshots/web-lumi-svg-parts/` | 比較の画像と録画 |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 11 ポーズ | `relaunch/design/prototypes/lumi-2d/index.html`（`prototypes/lumi-2d/` で `python3 -m http.server`）、`screenshots/poses.jpg` | 静止画・動く版のファイルはここからそのまま写す。見本のページの並べ方（160px の一覧、地 × 大きさの表）もこの見本と同じにする |
| 大きさと地 | `screenshots/sizes-dark.jpg`・`sizes-lime.jpg`・`sizes-paper.jpg` | 48 / 64 / 96 / 160px。`/mock/lumi` の比較の画像はこの 3 つの地で撮る |
| 動き | `recordings/motion.mp4`（実時間 15 秒）、`screenshots/blink-open-closed.png` | 周期（呼吸 2.4 秒・触角 3.0 秒・明かり 3.4 秒・羽 1.7 秒・首 6.2 秒・まばたき 7.3 秒・視線 9.1 秒）と、まぶたの下り方 |
| 部品の構造 | `relaunch/design/character.md` の「部品と SVG の構造」 | class の名前・`id` の頭・動く部品に `transform` 属性を付けない決まり |

見本の Python のスクリプト（`prototypes/lumi-2d/source/generate.py`）は使わない（D74 (a)。依存を増やさない）。この step のスクリプトは、見本の動く版と同じ形（まぶた・明かりの芯の座標）を作る。見本の 11 枚の静止画から作った動く版が、見本の動く版と `<style>` と数の書き方を除いて一致することを確かめた（2026-12-05、エンジニア M）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-8（#170） | `Lumi.tsx`・`EmptyStateLumi`・`Lumi.test.tsx`、今の 3 つの SVG | 変える（静止画の差し替えと、ポーズの一覧の置き場所） |
| デザイナの仕様（M0-7、`kentakki416` の 7ef03ec7） | `character.md`・`prototypes/lumi-2d/` の静止画 11 枚と `lumi-motion.css` | 前提。絵と CSS は写すだけで変えない |
| M1-15（step15） | この step の `lumi-poses.ts` と動く版 | 後の step。画面のルミを動く版にする |
| M2-11（step11） | なし | 並行（ファイルが重ならない） |

## 処理フロー

```mermaid
flowchart LR
  designer["デザイナの静止画<br/>prototypes/lumi-2d/lumi-ポーズ.svg"] -->|写す| still["public/characters/lumi/<br/>lumi-ポーズ.svg（正本）"]
  css["scripts/lumi-motion/<br/>lumi-motion.css"] --> build
  still --> build["buildLumiMotionSvg<br/>（style・明かりの芯・まぶたを足す）"]
  build -->|"pnpm --filter web character:lumi-motion"| motion["public/characters/lumi/<br/>lumi-ポーズ-motion.svg"]
  still --> test["lumi-svg-files.test.ts"]
  css --> test
  motion --> test
  test -->|"その場で作った動く版 = コミットした動く版"| ok["作り直し忘れが無い"]
```

### 処理の流れ

1. デザイナの 11 枚の静止画を `public/characters/lumi/` に写す（`idle`・`read`・`think` は置き換え）
2. デザイナの `lumi-motion.css` を `scripts/lumi-motion/` に写す
3. `pnpm --filter web character:lumi-motion` を流す。`listLumiStillFileNames` で静止画を全部集める
4. 静止画ごとに `buildLumiMotionSvg` で、`</title>` の後に `<style>`（CSS のコメントと空行を除いたもの）を、`.lumi-lantern` の終わりに明かりの芯を、`.lumi-eye-l`・`.lumi-eye-r` の終わりにまぶたを足す（静止画でない・部品が無いなら throw）
5. `lumi-{ポーズ}-motion.svg` に書き出す
6. `lumi-svg-files.test.ts` が、静止画から作った動く版とコミットした動く版の一致・部品・`id`・重さ・足の位置を確かめる（違えば落ちる）
7. `/mock/lumi` で 11 ポーズを動かし、通常と reduced motion で録画する

## 動く版に足すもの

静止画の形と色は変えない。足すのは次の 3 つだけ（`character.md` の「部品と SVG の構造」の決まり）。座標は静止画の要素の属性から計算し、数は小数 1 桁に丸めて書く（`65.2`・`114`）。

| 足すもの | 場所 | 中身（`{p}` はポーズ） |
| --- | --- | --- |
| 動きの CSS | `</title>` の次の行 | `<style>` に `lumi-motion.css` を入れる。コメントと空行を除き、各行の前後の空白を詰める（gzip 後 0.3〜0.4KB 軽くなる） |
| 明かりの芯 | `.lumi-lantern` の `g` の最後 | 最初の `circle`（cx, cy, r）から `<circle class="lumi-lantern-core" cx="cx − 2" cy="cy − 4" r="r − 9" fill="#fbffe6" filter="url(#lumi-{p}-blur3)"/>` |
| まぶた | `.lumi-eye-l`・`.lumi-eye-r` の `g` の最後（黒目の後） | 最初の `ellipse`（白目。cx, cy, rx, ry）から、切り抜き `<clipPath id="lumi-{p}-eyeclip-{l または r}">`（楕円 rx + 1.5・ry + 1.5）と、その中の `<g class="lumi-lid">` に頭の色の板（`M(cx − rx − 6) (cy − 2.4ry) H(cx + rx + 6) V(cy + 0.47ry) Q cx (cy + 1.53ry) (cx − rx − 6) (cy + 0.47ry) Z`、`fill="url(#lumi-{p}-lid)"`）とまつ毛の線（`M(cx − rx − 2) (cy + 0.41ry) Q cx (cy + 1.24ry) (cx + rx + 2) (cy + 0.41ry)`、`#1d1a45`・太さ 3.2） |

目を持たないポーズ（`jump`・`cheer`・`proud`・`sleepy`。閉じた目の表情）にはまぶたを足さない（まばたきしない）。板の色のグラデーション `lumi-{p}-lid` と、芯のぼかし `lumi-{p}-blur3` は静止画の `<defs>` に既にある（デザイナの決まり）。

見本の 11 枚で作った動く版の重さ（gzip 後）：2.5〜3.3KB（上限 4KB）。静止画は 1.3〜1.94KB（上限 2KB）。

## ファイルの検査

`lumi-svg-files.test.ts` が `public/characters/lumi/` の全部の静止画について確かめること。

| 検査 | 決まり | 見本の 11 枚の結果 |
| --- | --- | --- |
| 作り直し忘れ | `buildLumiMotionSvg(静止画, CSS)` がコミットした `-motion.svg` と一致する | ― |
| 対になるファイル | 静止画ごとに動く版があり、静止画の無い動く版が無い。`LUMI_POSES` と静止画のポーズがそろう | ― |
| 部品 | `lumi-halo`・`lumi-feet`・`lumi-breath`・`lumi-wing-l`・`lumi-wing-r`・`lumi-lantern`・`lumi-body`・`lumi-head`・`lumi-antenna-l`・`lumi-antenna-r`・`lumi-mouth` の `g` がある。目は `lumi-eye-l` と `lumi-eye-r` の両方があるか両方無いか。目があれば `lumi-{p}-lid` がある | 全部を満たす（目は 7 ポーズ、無いのは `jump`・`cheer`・`proud`・`sleepy`） |
| CSS が transform を当てる要素の `transform` | `lumi-motion.css` で transform を当てる規則（`transform` の宣言か、transform を含む keyframes の `animation`。値の全部の語を keyframes の名前と照らす）の class を集め、動く版のその class の要素（`g` に限らない）に `transform` 属性が無い。集めた class は今の CSS で 16 個（呼吸・首・触角・羽・腕・光の輪・黒目・まぶた・? ・汗・z・線・紙吹雪） | 0 件 |
| ルート | `class="lumi lumi--{p}"`、ファイル名のポーズと同じ | ― |
| `id` | 全部が `lumi-{p}-` で始まり、`lumi-{p}-title` がある。中の参照（`url(#…)`・`href`・`aria-labelledby`）は同じファイルの `id` を指す（静止画と動く版の両方） | 外れ 0 件 |
| 重さ | gzip 後、静止画 2048 バイト以下・動く版 4096 バイト以下 | 静止画 1297〜1937・動く版 2520〜3302（Node の `gzipSync` の既定の強さ） |
| 足の位置 | `.lumi-feet` の中の楕円の下の端（cy + ry の最大）が `idle` と同じ。足を縮めるポーズ（`celebrate`・`jump`）を除く | `idle` は 214.5。`celebrate` 210・`jump` 208、ほかは 214.5 |

## 設計方針

- **静止画を正本にし、動く版はスクリプトで作る**（D74 (a)）。デザイナが絵を直すのは静止画だけで済み、まぶたと明かりの芯の座標は白目と明かりの形から決まるので、形を直しても動く版を作り直せばずれない。動く版を手で直すと静止画とずれ、どちらが正しいか分からなくなる
- **動く版もコミットする**。`<img>` で読む静的なファイルなので、build で作る形にすると Next の build・dev・テストのどこで作るかを足すことになる。作り直し忘れはテストで見つける（コミットしたものと、その場で作ったものが違えば落ちる）
- **スクリプトは `apps/web/scripts/` に置く**（ルートの `CLAUDE.md` の「置き場所の決め方」）。web だけが使い、依存を足さない生成の道具なので、workspace の package（`tools/`）にしない。`write-choice-pop-wav.ts` と同じく、実行の入口（`write-lumi-motion-svgs.ts`）と、テストから呼ぶ純関数（`build-lumi-motion-svg.ts`）を分ける。tsconfig と ESLint は `**/*.ts` を見るので、型と lint もかかる
- **XML のパーサを使わず、文字列で差し込む**。静止画はデザイナの決まった形（`g` に class、要素の属性は `"` で囲む）で、差し込む場所は 3 つ（`</title>` の後・`.lumi-lantern` の終わり・`.lumi-eye-*` の終わり）だけ。`g` の入れ子は開きと閉じを数えて終わりを見つける。形が崩れていれば throw して書き出さない。パーサ（`fast-xml-parser` など）を足すと、属性の順や空白を書き直して差分が大きくなる
- **CSS は 1 枚を全ポーズに埋め込む**。どのポーズも同じ class の部品を持つので、ポーズに固有の動き（`.lumi--jump` の羽ばたきなど）も同じ CSS に入っている。埋め込むときにコメントと空行を除く（動く版 1 枚あたり gzip 後 0.3〜0.4KB 軽くなる。元の CSS のコメントは `scripts/` に残る）
- **CSS はデザイナの今の版を写し、まだ置かないポーズ（`fly`・`encourage`）の規則も入れておく**。M1-9d（`fly`）と M2-7（`encourage`）がそれぞれ CSS を直すと、どちらも 11 ポーズ全部の動く版を作り直し、並行する 2 つの PR が同じ 11 ファイルでぶつかる。先に入れておけば、後の PR は静止画を写してスクリプトを流すだけで、今の 11 枚は変わらない。足した規則は class の無いポーズには効かない（デザイナの `lumi-fly.svg`・`lumi-encourage.svg` からも、このスクリプトで見本と同じ動く版ができることを確かめた）
- **ポーズの一覧は `lumi-poses.ts` の `LUMI_POSES` 1 か所**。`Lumi`（型）・見本のページ・テスト（静止画のファイルとそろうか）が同じ一覧を使う。src の組み立て（`buildLumiStillSrc`・`buildLumiMotionSrc`）も同じファイルに置き、step15・M2-6 が使う
- **この step では `Lumi` を静止画のままにする**。動く版を画面に出すと、`<picture>` での出し分け・LCP・録画（D4）が要り、step15 の範囲になる。この step で画面に出る変化は、3 つの静止画が部品に分けた絵（ほぼ同じ見た目）に替わることだけ
- **`fly`（読み込み中の飛ぶポーズ）はこの step に入れない**（D77 (1)。下の「決まったこと」）

## 対応内容

### `apps/web/public/characters/lumi/lumi-{ポーズ}.svg`

`relaunch/design/prototypes/lumi-2d/` の 11 枚をそのまま写す（中身を変えない）。

```bash
DESIGN=docs/kentakki416/relaunch/design/prototypes/lumi-2d
for pose in celebrate cheer idle jump look-up-left look-up-right oops proud read sleepy think; do
  git show origin/kentakki416:$DESIGN/lumi-$pose.svg > apps/web/public/characters/lumi/lumi-$pose.svg
done
```

### `apps/web/scripts/lumi-motion/lumi-motion.css`（新規）

`relaunch/design/prototypes/lumi-2d/lumi-motion.css` をそのまま写す（中身を変えない）。

```bash
git show origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/lumi-2d/lumi-motion.css > apps/web/scripts/lumi-motion/lumi-motion.css
```

### `apps/web/scripts/lumi-motion/lumi-files.ts`（新規）

```typescript
import { readdirSync } from "node:fs"
import { resolve } from "node:path"

export const LUMI_DIR = resolve(import.meta.dirname, "../../public/characters/lumi")

export const LUMI_MOTION_CSS_PATH = resolve(import.meta.dirname, "lumi-motion.css")

const STILL_FILE_PATTERN = /^lumi-[a-z-]+\.svg$/

const MOTION_SUFFIX = "-motion.svg"

export const listLumiStillFileNames = (): string[] =>
  readdirSync(LUMI_DIR)
    .filter(name => STILL_FILE_PATTERN.test(name) && !name.endsWith(MOTION_SUFFIX))
    .sort()

const listLumiMotionFileNames = (): string[] =>
  readdirSync(LUMI_DIR)
    .filter(name => name.endsWith(MOTION_SUFFIX))
    .sort()

export const buildLumiMotionFileName = (stillFileName: string): string => stillFileName.replace(/\.svg$/, MOTION_SUFFIX)

export const forTesting = {
  listLumiMotionFileNames,
}
```

### `apps/web/scripts/lumi-motion/build-lumi-motion-svg.ts`（新規）

```typescript
type GroupRange = { closeStart: number, start: number }

type Insertion = { index: number, text: string }

type EyeSide = "l" | "r"

const LASH_COLOR = "#1d1a45"

const formatRoundedToTenth = (value: number): string => String(Math.round(value * 10) / 10)

const readNumberAttribute = (tag: string, name: string): number => {
  const match = tag.match(new RegExp(`\\s${name}="([^"]*)"`))
  if (!match) throw new Error(`${name} の属性が無い：${tag}`)
  const value = Number(match[1])
  if (!Number.isFinite(value)) throw new Error(`${name} が数でない：${tag}`)
  return value
}

/**
 * 中の g の入れ子は、開きと閉じを数えて飛ばす
 */
const findGroupRange = (svg: string, className: string): GroupRange | null => {
  const start = svg.search(new RegExp(`<g\\b[^>]*\\bclass="(?:[^"]*\\s)?${className}(?:\\s[^"]*)?"`))
  if (start === -1) return null
  const tagPattern = /<g\b[^>]*?(\/?)>|<\/g>/g
  tagPattern.lastIndex = start
  let depth = 0
  for (let match = tagPattern.exec(svg); match !== null; match = tagPattern.exec(svg)) {
    if (match[0] === "</g>") {
      depth -= 1
      if (depth === 0) return { closeStart: match.index, start }
    } else if (match[1] !== "/") {
      depth += 1
    }
  }
  throw new Error(`${className} の g が閉じていない`)
}

const findFirstTag = (svg: string, range: GroupRange, tagName: string): string => {
  const match = svg.slice(range.start, range.closeStart).match(new RegExp(`<${tagName}\\b[^>]*>`))
  if (!match) throw new Error(`${tagName} が g の中に無い`)
  return match[0]
}

const buildLanternCore = (lanternCircle: string, pose: string): string => {
  const cx = readNumberAttribute(lanternCircle, "cx")
  const cy = readNumberAttribute(lanternCircle, "cy")
  const r = readNumberAttribute(lanternCircle, "r")
  return `<circle class="lumi-lantern-core" cx="${formatRoundedToTenth(cx - 2)}" cy="${formatRoundedToTenth(cy - 4)}" r="${formatRoundedToTenth(r - 9)}" fill="#fbffe6" filter="url(#lumi-${pose}-blur3)"/>\n`
}

const buildEyeLid = (eyeWhite: string, pose: string, side: EyeSide): string => {
  const cx = readNumberAttribute(eyeWhite, "cx")
  const cy = readNumberAttribute(eyeWhite, "cy")
  const rx = readNumberAttribute(eyeWhite, "rx")
  const ry = readNumberAttribute(eyeWhite, "ry")
  const left = formatRoundedToTenth(cx - rx - 6)
  const right = formatRoundedToTenth(cx + rx + 6)
  const edge = formatRoundedToTenth(cy + 0.47 * ry)
  const lash = formatRoundedToTenth(cy + 0.41 * ry)
  return [
    /**
     * 切り抜きを白目ちょうどにすると、白目の縁の画素が輪になって見えるので、1.5 広げる
     */
    `<clipPath id="lumi-${pose}-eyeclip-${side}"><ellipse cx="${formatRoundedToTenth(cx)}" cy="${formatRoundedToTenth(cy)}" rx="${formatRoundedToTenth(rx + 1.5)}" ry="${formatRoundedToTenth(ry + 1.5)}"/></clipPath>`,
    `<g clip-path="url(#lumi-${pose}-eyeclip-${side})"><g class="lumi-lid">`,
    `<path d="M${left} ${formatRoundedToTenth(cy - 2.4 * ry)} H${right} V${edge} Q${formatRoundedToTenth(cx)} ${formatRoundedToTenth(cy + 1.53 * ry)} ${left} ${edge} Z" fill="url(#lumi-${pose}-lid)"/>`,
    `<path d="M${formatRoundedToTenth(cx - rx - 2)} ${lash} Q${formatRoundedToTenth(cx)} ${formatRoundedToTenth(cy + 1.24 * ry)} ${formatRoundedToTenth(cx + rx + 2)} ${lash}" fill="none" stroke="${LASH_COLOR}" stroke-width="3.2" stroke-linecap="round"/>`,
    "</g></g>\n",
  ].join("\n")
}

/**
 * 動く版の 1 枚ごとに同じ CSS を埋め込むので、コメントと空行を除いて軽くする（gzip 後 1 枚 0.3〜0.4KB）
 */
const compactCss = (css: string): string =>
  css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .join("\n")

const readPose = (stillSvg: string): string => {
  const pose = stillSvg.match(/<svg\b[^>]*\bclass="lumi lumi--([a-z-]+)"/)?.[1]
  if (!pose) throw new Error("ルートの svg に class=\"lumi lumi--{ポーズ}\" が無い")
  return pose
}

/**
 * 静止画に、動きの CSS（style）・明かりの芯・まぶたを足した動く版を作る。絵の形と色は変えない。
 * 目を持たないポーズ（閉じた目の表情）にはまぶたを足さない。静止画の形が決まりと違えば throw する。
 * XML のパーサを使わず文字列で差し込む。パーサは属性の順と空白を書き直し、静止画との差分が絵と関係なく大きくなるため
 */
export const buildLumiMotionSvg = (stillSvg: string, css: string): string => {
  if (stillSvg.includes("<style")) throw new Error("動く版ではなく静止画を渡す")
  const pose = readPose(stillSvg)
  const titleEnd = stillSvg.indexOf("</title>\n")
  if (titleEnd === -1) throw new Error("title の後に改行が無い")
  const lantern = findGroupRange(stillSvg, "lumi-lantern")
  if (!lantern) throw new Error("lumi-lantern の g が無い")
  const insertions: Insertion[] = [
    { index: titleEnd + "</title>\n".length, text: `<style>\n${compactCss(css)}\n</style>\n` },
    { index: lantern.closeStart, text: buildLanternCore(findFirstTag(stillSvg, lantern, "circle"), pose) },
  ]
  for (const side of ["l", "r"] as const) {
    const eye = findGroupRange(stillSvg, `lumi-eye-${side}`)
    if (eye) insertions.push({ index: eye.closeStart, text: buildEyeLid(findFirstTag(stillSvg, eye, "ellipse"), pose, side) })
  }
  /**
   * 後ろの位置から差し込み、先に差し込んだ文字で残りの位置がずれないようにする
   */
  return insertions
    .sort((a, b) => b.index - a.index)
    .reduce((svg, { index, text }) => `${svg.slice(0, index)}${text}${svg.slice(index)}`, stillSvg)
}
```

### `apps/web/scripts/write-lumi-motion-svgs.ts`（新規）

```typescript
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

import { buildLumiMotionSvg } from "./lumi-motion/build-lumi-motion-svg"
import { buildLumiMotionFileName, listLumiStillFileNames, LUMI_DIR, LUMI_MOTION_CSS_PATH } from "./lumi-motion/lumi-files"

const css = readFileSync(LUMI_MOTION_CSS_PATH, "utf8")

for (const stillFileName of listLumiStillFileNames()) {
  const stillSvg = readFileSync(join(LUMI_DIR, stillFileName), "utf8")
  writeFileSync(join(LUMI_DIR, buildLumiMotionFileName(stillFileName)), buildLumiMotionSvg(stillSvg, css))
}
```

### `apps/web/package.json`

```json
"scripts": {
  "dev": "dotenvx run -f .env.local -- next dev -p ${PORT_WEB:-3000}",
  "build": "dotenvx run -f .env.local -- next build",
  "start": "dotenvx run -f .env.local -- next start -p ${PORT_WEB:-3000}",
  "lint": "eslint",
  "lint:fix": "eslint --fix",
  "test": "vitest run",
  "test:ci": "vitest run",
  "test:watch": "vitest",
  "typecheck": "next typegen && tsc --noEmit",
  "sound:choice-pop": "tsx scripts/write-choice-pop-wav.ts",
  "character:lumi-motion": "tsx scripts/write-lumi-motion-svgs.ts"
}
```

### `apps/web/src/components/ui/lumi-poses.ts`（新規）

```typescript
export const LUMI_POSES = [
  "celebrate",
  "cheer",
  "idle",
  "jump",
  "look-up-left",
  "look-up-right",
  "oops",
  "proud",
  "read",
  "sleepy",
  "think",
] as const

export type LumiPose = (typeof LUMI_POSES)[number]

/**
 * 接地の基準（240 の枠の y = 208）の、枠の高さに対する割合
 */
export const LUMI_GROUND_RATIO = 208 / 240

export const buildLumiStillSrc = (pose: LumiPose): string => `/characters/lumi/lumi-${pose}.svg`

export const buildLumiMotionSrc = (pose: LumiPose): string => `/characters/lumi/lumi-${pose}-motion.svg`
```

`LUMI_GROUND_RATIO`（接地の基準 y = 208 を 240 の枠の割合にしたもの）は M2-6 のつぶれと伸びの支点（`transform-origin: 50% 86.67%`）と、M2-5・M2-11 のマスの上の置き場所に使う。

### `apps/web/src/components/ui/Lumi.tsx`

```tsx
import Image from "next/image"

import { buildLumiStillSrc, type LumiPose } from "./lumi-poses"

export function Lumi({
  alt = "",
  className = "",
  isEager = false,
  isFloating = false,
  pose,
  size,
}: {
  alt?: string
  className?: string
  isEager?: boolean
  isFloating?: boolean
  pose: LumiPose
  /**
   * width / height の属性（読み込む前に取る場所）。画面の幅で表示の大きさを変えるときは、className の size-* で上書きする
   */
  size: number
}) {
  return (
    <Image
      unoptimized
      alt={alt}
      className={`shrink-0 select-none ${isFloating ? "motion-safe:animate-bob" : ""} ${className}`}
      draggable={false}
      height={size}
      loading={isEager ? "eager" : "lazy"}
      src={buildLumiStillSrc(pose)}
      width={size}
    />
  )
}
```

`EmptyStateLumi` は変えない。`size` の JSDoc と `EmptyStateLumi` の中のコメントは main のまま残す（この step の差分ではない）。

### `apps/web/src/app/mock/lumi/page.tsx`（新規）

```tsx
import type { Metadata } from "next"
import Image from "next/image"

import { buildLumiMotionSrc, buildLumiStillSrc, LUMI_POSES } from "@/components/ui/lumi-poses"

export const metadata: Metadata = {
  title: "ルミのポーズ",
}

const SIZES = [48, 96, 160]

const GROUNDS = [
  { className: "bg-canvas text-fg-muted", label: "暗い地" },
  { className: "bg-primary text-on-primary", label: "黄緑の地" },
  { className: "bg-paper text-ink-muted", label: "紙の地" },
]

export default function LumiPosesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">ルミのポーズ</h1>
      <section className="mt-8">
        <h2 className="text-base font-semibold text-fg">動く版（160px）</h2>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
          {LUMI_POSES.map(pose => (
            <li key={pose} className="flex flex-col items-center gap-2">
              <Image unoptimized alt="" height={160} src={buildLumiMotionSrc(pose)} width={160} />
              <span className="font-code text-xs text-fg-muted">{pose}</span>
            </li>
          ))}
        </ul>
      </section>
      {GROUNDS.map(ground => (
        <section key={ground.label} className="mt-10">
          <h2 className="text-base font-semibold text-fg">静止画（{ground.label}）</h2>
          <div className={`mt-4 overflow-x-auto rounded-card p-4 ${ground.className}`}>
            <table>
              <tbody>
                {LUMI_POSES.map(pose => (
                  <tr key={pose}>
                    <th className="pr-2 text-left font-code text-xs font-normal" scope="row">{pose}</th>
                    {SIZES.map(size => (
                      <td key={size} className="p-2">
                        <Image unoptimized alt="" height={size} src={buildLumiStillSrc(pose)} width={size} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </main>
  )
}
```

### `apps/web/test/scripts/lumi-motion/build-lumi-motion-svg.test.ts`（新規）

```typescript
import { buildLumiMotionSvg } from "../../../scripts/lumi-motion/build-lumi-motion-svg"

const STILL_WITH_EYE = [
  "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 240 240\" class=\"lumi lumi--idle\">",
  "<title id=\"lumi-idle-title\">ルミ</title>",
  "<defs></defs>",
  "<g class=\"lumi-lantern\">",
  "<circle cx=\"166\" cy=\"182\" r=\"29\"/>",
  "</g>",
  "<g class=\"lumi-eye lumi-eye-l\">",
  "<ellipse cx=\"98\" cy=\"106\" rx=\"14\" ry=\"17\"/>",
  "<g class=\"lumi-pupil\"><ellipse cx=\"100\" cy=\"109\" rx=\"9.5\" ry=\"12\"/></g>",
  "</g>",
  "</svg>",
  "",
].join("\n")

const CSS = "/*\n * 説明\n */\n.lumi-lid { transform: translateY(-44px); }\n\n.lumi-pupil { animation: none; }\n"

describe("buildLumiMotionSvg", () => {
  describe("正常系", () => {
    it("title の次の行に、コメントと空行を除いた CSS を style として足す", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(motion).toContain("</title>\n<style>\n.lumi-lid { transform: translateY(-44px); }\n.lumi-pupil { animation: none; }\n</style>\n<defs>")
    })

    it("明かりの最初の円から、2 左・4 上・半径 9 小さい芯を lumi-lantern の最後に足す", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(motion).toContain("<circle cx=\"166\" cy=\"182\" r=\"29\"/>\n<circle class=\"lumi-lantern-core\" cx=\"164\" cy=\"178\" r=\"20\" fill=\"#fbffe6\" filter=\"url(#lumi-idle-blur3)\"/>\n</g>")
    })

    it("白目の楕円から、1.5 広げた切り抜きとまぶたの板とまつ毛を、黒目の後に足す", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(motion).toContain("<clipPath id=\"lumi-idle-eyeclip-l\"><ellipse cx=\"98\" cy=\"106\" rx=\"15.5\" ry=\"18.5\"/></clipPath>")
      expect(motion).toContain("<path d=\"M78 65.2 H118 V114 Q98 132 78 114 Z\" fill=\"url(#lumi-idle-lid)\"/>")
      expect(motion).toContain("<path d=\"M82 113 Q98 127.1 114 113\" fill=\"none\" stroke=\"#1d1a45\" stroke-width=\"3.2\" stroke-linecap=\"round\"/>")
      expect(motion.indexOf("class=\"lumi-lid\"")).toBeGreaterThan(motion.indexOf("class=\"lumi-pupil\""))
    })

    it("目の無いポーズにはまぶたを足さない", () => {
      const still = STILL_WITH_EYE.replace(/<g class="lumi-eye lumi-eye-l">[\s\S]*?<\/g>\n<\/g>\n/, "")

      expect(buildLumiMotionSvg(still, CSS)).not.toContain("class=\"lumi-lid\"")
    })

    it("足したもの以外は静止画のまま", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)
      const removed = motion
        .replace(/<style>[\s\S]*?<\/style>\n/, "")
        .replace(/<circle class="lumi-lantern-core"[^>]*\/>\n/, "")
        .replace(/<clipPath[\s\S]*?<\/g><\/g>\n/, "")

      expect(removed).toBe(STILL_WITH_EYE)
    })
  })

  describe("異常系", () => {
    it("動く版（style を持つ）を渡すと throw する", () => {
      const motion = buildLumiMotionSvg(STILL_WITH_EYE, CSS)

      expect(() => buildLumiMotionSvg(motion, CSS)).toThrow("動く版ではなく静止画を渡す")
    })

    it("lumi-lantern が無いと throw する", () => {
      const still = STILL_WITH_EYE.replace("lumi-lantern", "lumi-body")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("lumi-lantern の g が無い")
    })

    it("ルートに lumi--{ポーズ} が無いと throw する", () => {
      const still = STILL_WITH_EYE.replace("class=\"lumi lumi--idle\"", "class=\"lumi\"")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("lumi--{ポーズ}")
    })

    it("白目の楕円に rx が無いと throw する", () => {
      const still = STILL_WITH_EYE.replace(" rx=\"14\"", "")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("rx の属性が無い")
    })

    it("白目の楕円の cx が数でないと throw する", () => {
      const still = STILL_WITH_EYE.replace("<ellipse cx=\"98\"", "<ellipse cx=\"98px\"")

      expect(() => buildLumiMotionSvg(still, CSS)).toThrow("cx が数でない")
    })
  })
})
```

### `apps/web/test/scripts/lumi-motion/lumi-svg-files.test.ts`（新規）

```typescript
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { gzipSync } from "node:zlib"

import { buildLumiMotionSrc, buildLumiStillSrc, LUMI_POSES } from "@/components/ui/lumi-poses"

import { buildLumiMotionSvg } from "../../../scripts/lumi-motion/build-lumi-motion-svg"
import { buildLumiMotionFileName, forTesting, listLumiStillFileNames, LUMI_DIR, LUMI_MOTION_CSS_PATH } from "../../../scripts/lumi-motion/lumi-files"

const { listLumiMotionFileNames } = forTesting

const REQUIRED_PARTS = [
  "lumi-halo",
  "lumi-feet",
  "lumi-breath",
  "lumi-wing-l",
  "lumi-wing-r",
  "lumi-lantern",
  "lumi-body",
  "lumi-head",
  "lumi-antenna-l",
  "lumi-antenna-r",
  "lumi-mouth",
]

const TUCKED_FEET_POSES = ["celebrate", "jump"]

const STILL_MAX_GZIP_BYTES = 2048

const MOTION_MAX_GZIP_BYTES = 4096

const PUBLIC_DIR = join(LUMI_DIR, "..", "..")

const css = readFileSync(LUMI_MOTION_CSS_PATH, "utf8")

const readLumiFile = (fileName: string): string => readFileSync(join(LUMI_DIR, fileName), "utf8")

const extractPose = (stillFileName: string): string => stillFileName.replace(/^lumi-/, "").replace(/\.svg$/, "")

const listGroupClasses = (svg: string): string[] =>
  [...svg.matchAll(/<g\b[^>]*\bclass="([^"]*)"/g)].flatMap(match => match[1].split(/\s+/))

const KEYFRAMES_PATTERN = /@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g

/**
 * CSS の transform（keyframes の中を含む）は要素の transform 属性を上書きし、静止の形が崩れるので、
 * transform を当てる規則（transform の宣言か、transform を含む keyframes の animation）の class を CSS から集める。
 * 規則の最後の単純セレクタの class を取る
 */
const listCssTransformedClasses = (motionCss: string): string[] => {
  const cssWithoutComments = motionCss.replace(/\/\*[\s\S]*?\*\//g, "")
  const transformKeyframes = new Set(
    [...cssWithoutComments.matchAll(KEYFRAMES_PATTERN)]
      .filter(match => match[2].includes("transform"))
      .map(match => match[1]),
  )
  const classes = [...cssWithoutComments.replace(KEYFRAMES_PATTERN, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) =>
      /(^|;)\s*transform\s*:/.test(body)
      || [...body.matchAll(/animation(?:-name)?\s*:\s*([^;]+)/g)].some(match => match[1].split(/[\s,]+/).some(token => transformKeyframes.has(token))))
    .flatMap(([, selectors]) => selectors.split(",").map(selector => selector.trim().split(/\s+/).at(-1) ?? ""))
    .flatMap(compound => [...compound.matchAll(/\.([a-zA-Z][\w-]*)/g)].map(match => match[1]))
  return [...new Set(classes)].sort()
}

const listClassesWithTransformAttribute = (svg: string): string[] =>
  [...svg.matchAll(/<[a-zA-Z][^>]*>/g)]
    .map(match => match[0])
    .filter(tag => /\stransform="/.test(tag))
    .flatMap(tag => tag.match(/\sclass="([^"]*)"/)?.[1].split(/\s+/) ?? [])

const cssTransformedClasses = listCssTransformedClasses(css)

const listIds = (svg: string): string[] => [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])

const listReferences = (svg: string): string[] => [
  ...[...svg.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]),
  ...[...svg.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]),
  ...[...svg.matchAll(/\baria-labelledby="([^"]+)"/g)].flatMap(match => match[1].split(/\s+/)),
]

const calculateFeetBottom = (svg: string): number => {
  const feet = svg.match(/<g class="lumi-feet"[^>]*>([\s\S]*?)<\/g>/)?.[1] ?? ""
  return Math.max(...[...feet.matchAll(/<ellipse\b[^>]*>/g)].map(match =>
    Number(match[0].match(/\scy="([^"]+)"/)?.[1]) + Number(match[0].match(/\sry="([^"]+)"/)?.[1])))
}

const stillFileNames = listLumiStillFileNames()

describe("public/characters/lumi のルミの SVG", () => {
  describe("ファイルのそろい", () => {
    it("静止画のポーズは LUMI_POSES と同じ", () => {
      expect(stillFileNames.map(extractPose)).toEqual([...LUMI_POSES].sort())
    })

    it("静止画ごとに動く版があり、静止画の無い動く版が無い", () => {
      expect(listLumiMotionFileNames()).toEqual(stillFileNames.map(buildLumiMotionFileName).sort())
    })

    it.each(LUMI_POSES)("%s の静止画と動く版の src が public のファイルを指す", (pose) => {
      expect(existsSync(join(PUBLIC_DIR, buildLumiStillSrc(pose)))).toBe(true)
      expect(existsSync(join(PUBLIC_DIR, buildLumiMotionSrc(pose)))).toBe(true)
    })

    it("CSS から集めた transform を当てる class に、呼吸・首・触角・羽・腕・黒目・まぶた・小物が入る", () => {
      expect(cssTransformedClasses).toEqual(expect.arrayContaining([
        "lumi-antenna-l",
        "lumi-antenna-r",
        "lumi-arm-l",
        "lumi-arm-r",
        "lumi-breath",
        "lumi-fx-confetti",
        "lumi-fx-drop",
        "lumi-fx-lines",
        "lumi-fx-question",
        "lumi-halo",
        "lumi-head",
        "lumi-lid",
        "lumi-pupil",
        "lumi-wing-l",
        "lumi-wing-r",
        "lumi-z",
      ]))
    })
  })

  describe.each(stillFileNames)("%s", (stillFileName) => {
    const pose = extractPose(stillFileName)
    const still = readLumiFile(stillFileName)
    const motion = readLumiFile(buildLumiMotionFileName(stillFileName))

    it("コミットした動く版が、静止画からその場で作った動く版と一致する（作り直し忘れが無い）", () => {
      expect(motion).toBe(buildLumiMotionSvg(still, css))
    })

    it("ルートの class が lumi lumi--{ポーズ}", () => {
      expect(still).toMatch(new RegExp(`<svg\\b[^>]*\\bclass="lumi lumi--${pose}"`))
    })

    it("決まった部品の g を全部持ち、目は左右の両方か両方無く、目があればまぶたの色を持つ", () => {
      const classes = listGroupClasses(still)
      const eyeCount = ["lumi-eye-l", "lumi-eye-r"].filter(part => classes.includes(part)).length

      expect(REQUIRED_PARTS.filter(part => !classes.includes(part))).toEqual([])
      expect([0, 2]).toContain(eyeCount)
      if (eyeCount === 2) expect(listIds(still)).toContain(`lumi-${pose}-lid`)
      expect(listIds(still)).toContain(`lumi-${pose}-blur3`)
    })

    it("CSS が transform を当てる要素に transform 属性が無い（動く版）", () => {
      expect(listClassesWithTransformAttribute(motion).filter(part => cssTransformedClasses.includes(part))).toEqual([])
    })

    it.each([["静止画", still], ["動く版", motion]])("%s の id はすべて lumi-{ポーズ}- で始まり、参照は同じファイルの id を指す", (_, svg) => {
      const ids = listIds(svg)

      expect(ids).toContain(`lumi-${pose}-title`)
      expect(ids.filter(id => !id.startsWith(`lumi-${pose}-`))).toEqual([])
      expect(listReferences(svg).filter(reference => !ids.includes(reference))).toEqual([])
    })

    it("gzip 後、静止画は 2KB 以下、動く版は 4KB 以下", () => {
      expect(gzipSync(still).length).toBeLessThanOrEqual(STILL_MAX_GZIP_BYTES)
      expect(gzipSync(motion).length).toBeLessThanOrEqual(MOTION_MAX_GZIP_BYTES)
    })

    it.skipIf(TUCKED_FEET_POSES.includes(pose))("足の下の端が idle と同じ", () => {
      expect(calculateFeetBottom(still)).toBe(calculateFeetBottom(readLumiFile("lumi-idle.svg")))
    })
  })
})
```

### `apps/web/test/components/ui/Lumi.test.tsx`

main の形から、次の 3 か所だけを変える。

1. ポーズの一覧を `LUMI_POSES` から作る（`satisfies Record<LumiPose, true>` の一覧を消す）

```tsx
import { EmptyStateLumi, Lumi } from "@/components/ui/Lumi"
import { LUMI_POSES } from "@/components/ui/lumi-poses"
```

2. `it.each(POSES)` の 3 つ（`id` の頭・参照・gzip 後 3KB）を消す（`lumi-svg-files.test.ts` が全部のポーズの静止画と動く版で確かめる）。あわせて使わなくなった `node:fs`・`node:path`・`node:url`・`node:zlib` の import と `readPublicFile`・`findSvgIds`・`findSvgReferences` を消す
3. 次のテストを足す

```tsx
it.each(LUMI_POSES)("%s は静止画の lumi-{ポーズ}.svg を指す", (pose) => {
  render(<Lumi pose={pose} size={120} />)

  expect(screen.getByRole("presentation").getAttribute("src")).toBe(`/characters/lumi/lumi-${pose}.svg`)
})
```

`isFloating`・`isEager`・`alt`・`EmptyStateLumi` のテストはそのまま（step15 で `isFloating` を消す）。

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `build-lumi-motion-svg.test.ts` | 正常系 5（style の位置とコメントの除き方・明かりの芯の座標・まぶたの座標と位置・目の無いポーズ・足したもの以外が同じ）、異常系 5（動く版を渡す・明かりが無い・ポーズの class が無い・白目の属性が無い・白目の属性が数でない）。まぶたの有無と位置は `class="lumi-lid"` で見る（埋め込んだ CSS にも `.lumi-lid` の文字があるため） |
| `lumi-svg-files.test.ts` | 11 ポーズ × 8（作り直し忘れ・ルート・部品・`transform`・`id` と参照〈静止画と動く版〉・重さ・足）と、ファイルのそろい 2、`buildLumiStillSrc`・`buildLumiMotionSrc` が `public/` のファイルを指す 11、CSS から集めた transform を動かす class の中身 1。`transform` 属性を見る部品は手で持たず、`lumi-motion.css` で transform を動かす規則（`transform:` か transform を含む keyframes の `animation`）が当たる class を集め、動く版の全部の要素で見る（手で持つと、CSS が動かす小物〈? ・汗・z・線・紙吹雪〉が抜けた） |
| `Lumi.test.tsx` | 11 ポーズの静止画の `src`、main からのテスト（alt・`isEager`・`isFloating`・空の状態） |

```bash
pnpm --filter web character:lumi-motion
git status --short apps/web/public/characters/lumi
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

`character:lumi-motion` を 2 回流して、2 回目に `git status` が何も変えないこと（同じ入力から同じ出力）を確かめる。

壊して確かめること（PR の「テスト」に書く）：

| 壊し方 | 落ちるテスト |
| --- | --- |
| `lumi-idle.svg` の白目の `rx` を 14 → 15 にし、動く版を作り直さない | `lumi-idle.svg` の「コミットした動く版が…一致する」 |
| `lumi-motion.css` の `lumi-blink` の 7.3s を 6s にし、動く版を作り直さない | 11 ポーズの「コミットした動く版が…一致する」 |
| `lumi-read-motion.svg` を消す | `lumi-svg-files.test.ts` がファイルの読み込みで落ちる（`ENOENT` に消したファイルの名前が出る。`describe.each` が読み込みのときに動く版を読むため） |
| `buildEyeLid` の `rx + 1.5` を `rx` にする | 「白目の楕円から、1.5 広げた切り抜き…」と、目のある 7 ポーズの「一致する」 |
| `lumi-think.svg` の ? の `g` に `transform` 属性を付けて動く版を作り直す | `think` の「CSS が transform を動かす要素に transform 属性が無い」 |
| `buildLumiMotionSrc` の `-motion.svg` を `-moving.svg` にする | 11 ポーズの「src が public のファイルを指す」 |
| `readNumberAttribute` の数でない値の throw を外す | 「白目の楕円の cx が数でないと throw する」 |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（見本のページ） | ログインしない（`/mock` は dev だけ） | dev サーバで 375×667 と 1280×800 の `/mock/lumi` | 11 ポーズが動く（まばたき・視線・触角・羽・明かり・首・呼吸。`jump` は羽ばたき、`sleepy` は z、`cheer` は腕、`celebrate` は跳ねる、`think` は ?、`oops` は汗、`proud` は光の筋、`read` は黒目が行をなぞる）。3 つの地の静止画の表が出る。コンソールの error 0 |
| 正常（今の画面） | bob（単語帳が空）、alice | `/`（ボードの場所）・`/vocabulary`（bob）・`/passages?tag=<無いタグ>`（alice） | `idle`・`read`・`think` の静止画がデザイナの部品に分けた絵になり、位置と大きさは main と同じ（before / after） |
| 境界（reduced motion） | 同上 | OS の「視差効果を減らす」で `/mock/lumi` | 動く版の `<img>` は動き続ける（`<img>` の SVG の中の `@media` が効かないため。D74・character.md）。画面での出し分けは step15 の `<picture>` で行う。この step の録画にこのことを書く |
| 境界（小さな表示） | ― | `/mock/lumi` の 48px の列 | 表情と小物（本・?・z・汗・帽子・光の筋）が見分けられる。デザイナとディレクタが見る |

データの戻し方：DB を変えない。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 11 ポーズの静止画と動く版が `public/characters/lumi/` にあり、静止画はデザイナの見本と同じバイト列 | `git diff --no-index` か `cmp` でデザイナの見本と比べた結果を PR に載せる |
| 各ポーズを今の SVG と並べた比較の画像（暗い地・黄緑の地・紙の地 × 48 / 96 / 160px）で、デザイナとディレクタが「同じキャラクターに見える」「表情が読める」を確かめる（ロードマップの M1-14） | `/mock/lumi` のスクリーンショットと、今の `idle`・`read`・`think` との並べた画像 |
| 静止画 1 枚が gzip 後 2KB 以下、動く版が 4KB 以下。部品の名前と class が全部のポーズでそろう | `lumi-svg-files.test.ts` |
| 作り直し忘れをテストで見つける（わざと静止画だけを直すと落ちる。D74 (a)） | 上の「壊して確かめること」の 1 行目の結果 |
| 足の位置が `idle` と同じ（`celebrate`・`jump` を除く） | `lumi-svg-files.test.ts` |
| 見本のページで全ポーズを動かした画面録画（通常と reduced motion）。アプリの画面への差し替えは M1-15 | `docs/screenshots/web-lumi-svg-parts/` の録画（dev サーバ、375px と 1280px） |
| 今ルミが出る 3 か所で、位置と大きさが main と同じ | D3 の「正常（今の画面）」の before / after（375px と 1280px） |
| **品質ゲートの H**（H0〜H3）：相互レビューのエンジニアとディレクタが、bob（単語帳が空）と alice（記録あり）で、ホーム → 読解の一覧（0 件にする）→ 単語帳 を 375px で通しで操作し、絵が替わっても「次に何を押すか」が分かり、空の状態のボタンを押す邪魔にならないかを PR 本文の「利用者の視点」に書く | PR 本文 |
| `apps/web` の依存に新しい追加が無い | `apps/web/package.json` の差分が `scripts` の 1 行だけ |

## PR に載せるもの

- デザイナの見本と同じバイト列であることの確かめ（静止画 11 枚・`lumi-motion.css`）
- 比較の画像（今の 3 ポーズと並べたもの、3 つの地 × 48 / 96 / 160px）
- `/mock/lumi` の録画（通常と reduced motion、375px と 1280px）
- 今の画面の before / after（ホーム・単語帳が空・0 件）
- 「壊して確かめること」の結果

## 決まったこと

| 問い | 決まったこと |
| --- | --- |
| ロードマップの M1-14 は `fly`（読み込み中の飛ぶポーズ）を足すとしているが、デザイナの仕様（`character.md` の「これから足すポーズ」）は `fly` を「使う画面の step で足す」とし、比べる試作の `lumi-2d-fly.svg` は部品の class の決まり（`lumi-*`）で描かれていない（`lumi-2d-fly-*`）。M1-14 に入れるか | **入れない**。読み込み中の画面のデザイン（O15 (4)）を決める step で、デザイナが `idle` の構造で `lumi-fly.svg` を描き、そのときに `LUMI_POSES` と `.lumi--fly` の CSS（羽ばたき 0.24 秒・`jump` と同じ 8° から −18°、触角 0.48 秒）を足す。今はどの画面も使わず、部品の class にそろえる描き直しはデザイナの仕事なので、M1-14 をデザイナの 11 枚だけにして早く出す（D77 (1) で推奨のとおりに決まった。`fly` は M1-9d で足す） |

## 次の step での利用

- **step15（M1-15）**: `Lumi` を `<picture>` で動く版と静止画に出し分ける。`buildLumiMotionSrc` と、この step の動く版を使う
- **M2-5（ボード）**: 現在地のルミ `idle`・夜の `sleepy`。マスの上の置き場所に `LUMI_GROUND_RATIO`
- **M2-6（ジャンプ）**: `idle` と `jump` の動く版を重ねて切り替える。つぶれと伸びの支点に `LUMI_GROUND_RATIO`。報酬のマスで `look-up-left`・`look-up-right`、ユニットを終えた後に `celebrate`
- **M2-7（結果・ふりかえり）**: `celebrate`・`cheer`・`oops`
- **M2-10（節目）**: `proud`
- **`fly` の足**（M1-9d）: デザイナの `lumi-fly.svg` は足を縮めていて、足の下の端が 209（`idle` は 214.5）。M1-9d で `TUCKED_FEET_POSES` に `fly` を足す
- **新しいポーズ**（`wave`・`fly`・`encourage`・`point` など）: 使う step で、デザイナが `idle` の構造で静止画を描き、`LUMI_POSES` に足して `character:lumi-motion` を流す。`fly`（M1-9d）と `encourage`（M2-7）の規則はこの step で `lumi-motion.css` に入れてあるので、静止画を写すだけでよい。ほかの固有の動きは `lumi-motion.css` に `.lumi--{ポーズ}` の規則を足す（全部のポーズの動く版が作り直しになる）
- **顔だけの版**（`lumi-face-{表情}.svg`）: 今の静止画の一覧（`listLumiStillFileNames`）は `lumi-` で始まる SVG を全部拾うので、同じ置き場所に足すと、スクリプトが「lumi-lantern の g が無い」で止まり、ファイルの検査も落ちる。顔の版を足す step で、一覧から外す（または置き場所を分ける）
- **意図的に省いたもの**: 画面のルミを動く版にすること（step15）、`fly`（D77 (1)。M1-9d）・`encourage`（M2-7）の静止画、顔だけの版（`lumi-face-{表情}`。32px 以下で使う step で足す）、SNS 用の 1024px の PNG（デザイナが Canva / Drive で持つ）
