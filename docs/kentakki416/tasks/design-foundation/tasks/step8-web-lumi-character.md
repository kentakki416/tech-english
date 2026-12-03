# step8: キャラクターの部品（M1-8）

ホタルのキャラクター「ルミ」（O1）を、どの画面にも同じ作法で置ける部品 `Lumi` にし、空の状態 2 か所（単語帳が空・問題が 0 件）とホームのボードの場所に置く。素材はデザイナの手書きの SVG（D10）を `apps/web/public/characters/lumi/` に置く。使っていないロボットの Lottie（`kenttaki-bot.lottie`）を消す（decisions.md の Q2 は未回答なので、推奨で着手）。

ロードマップの範囲の「dotLottie か静止画を出す部品」のうち、dotLottie の再生は M1 で使う動きが無いので作らない（[未決 3](../README.md#未決事項)）。ホームのボードの場所は step7（M1-7）が作る。step7 が先にマージされていればこの step で置き、まだならこの step では置かずに step7 が置く（後からマージする方が置く）。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面

| Route | 場面 | ポーズ | 大きさ |
| --- | --- | --- | --- |
| `/vocabulary` | まだ単語が無い | `read` | 120px（640px 未満は 64px） |
| `/passages` | 公開中の問題が無い | `read` | 120px（640px 未満は 64px） |
| `/passages` | 絞り込みの結果が 0 件 | `think` | 120px（640px 未満は 64px） |
| `/`（step7 が先にマージされていれば） | ボードの場所 | `idle`（上下に揺れる） | 96px |
| `/mock/ui` | 部品の一覧に「ルミ」を足す | 3 つ | 120・96・48・32px、黄緑の上・紙の上 |

### 呼び出す API

なし。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/public/characters/lumi/lumi-idle.svg`（新規） | 試作の `lumi-idle.svg`。`<title>` の `id` を直す |
| `apps/web/public/characters/lumi/lumi-read.svg`・`lumi-think.svg`（新規） | 試作の `lumi-read.svg`・`lumi-think.svg`（デザイナが描いた。[未決 4](../README.md#未決事項)） |
| `apps/web/public/kenttaki-bot.lottie` | 消す |
| `apps/web/src/components/ui/Lumi.tsx`（新規） | ルミの部品 `Lumi` と、空の状態のルミ `EmptyStateLumi` |
| `apps/web/test/components/ui/Lumi.test.tsx`（新規） | 部品のテスト（代替テキスト・ポーズと SVG・SVG の中の参照・読み込むタイミング・reduced motion） |
| `apps/web/src/components/features/vocabulary/VocabularySummaryPanel.tsx` | まだ単語が無いときにルミ。パネルの地と枠は変えない |
| `apps/web/src/components/features/passage/PassageList.tsx` | 0 件のときにルミ。640px 未満は余白を詰める |
| `apps/web/src/components/features/home/BoardPlaceholder.tsx` | step7 が先にマージされていれば、ルミを置く |
| `apps/web/src/app/mock/ui/UiCatalog.tsx` | 「ルミ」の欄 |
| `docs/screenshots/web-lumi-character/` | before / after |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ルミ | `docs/kentakki416/relaunch/design/prototypes/index.html` の「キャラクター『ルミ』」、`prototypes/character/*.svg` | 大きさごとの見え方（96px・48px・32px）、暗い地・黄緑のマス・紙の上 |
| 空の状態 | screens.md の「問題の一覧」（0 件のときはルミの `think` と「条件を外す」） | ルミ・文・ボタンの並び |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M1-2） | `animate-bob`（待機の揺れ）・黄緑の面（ルミの色に合う） | 前提 |
| step3（M1-3） | `VocabularySummaryPanel.tsx`・`PassageList.tsx` のボタンの置き換えが済んでいる、`/mock/ui` | 前提（同じファイルを触るので、step3 のマージの後に始める） |
| デザイナの素材 | `lumi-read.svg`・`lumi-think.svg` | 試作（`docs/kentakki416/relaunch/design/prototypes/character/`）にそろった。`id` は試作の時点で `lumi-{ポーズ}-` で始まる |
| step7（M1-7） | `BoardPlaceholder.tsx` | 先にマージされていれば置く。まだなら step7 が置く |

## 処理フロー

```mermaid
flowchart TD
    asset["SVG を public/characters/lumi/ に置く<br/>id を確かめ、gzip 後 3KB 以下を確かめる"] --> part["Lumi.tsx<br/>next/image の unoptimized・既定は遅れて読み込む<br/>EmptyStateLumi は遅らせずに読む"]
    part --> test["Lumi.test.tsx<br/>代替テキスト・ポーズと SVG・reduced motion"]
    part --> vocab["単語帳のトップ：まだ単語が無い → read<br/>640px 未満は 64px"]
    part --> list["問題一覧：公開中が無い → read / 絞り込みで 0 件 → think<br/>640px 未満は 64px・余白を詰める"]
    part --> home{"step7 がマージ済み"}
    home -- はい --> board["ボードの場所 → idle（揺れる）"]
    home -- いいえ --> skip["置かない（step7 が置く）"]
    part --> catalog["/mock/ui に 3 つのポーズ"]
    test & vocab & list & board & skip & catalog --> lottie["kenttaki-bot.lottie を消す"]
    lottie --> check["reduced motion・LCP・空の状態の画面<br/>375×667 でボタンがファーストビューに入る"]
```

### 処理の流れ

1. 試作の `lumi-idle.svg`・`lumi-read.svg`・`lumi-think.svg` を `apps/web/public/characters/lumi/` に写し、`<title>` を含むすべての `id` が `lumi-{ポーズ}-` で始まること（試作の時点で直してある）と大きさを確かめる
2. `components/ui/Lumi.tsx` を作る（ポーズから SVG の URL を決め、`next/image` の `unoptimized` で読む。既定は遅れて読み込み、`isEager` のときは遅らせない。`isFloating` のときだけ `motion-safe:animate-bob`）。空の状態のルミ `EmptyStateLumi`（大きさと `isEager`）も同じファイルに置く
3. `test/components/ui/Lumi.test.tsx` で、代替テキスト・ポーズと SVG の対応・SVG の `id` と重さ・遅れて読み込むこと・reduced motion を確かめる
4. 単語帳のトップの「まだ単語がありません」に `read` を置く（640px 未満は 64px）
5. 問題一覧の 0 件に、絞り込みがあれば `think`、無ければ `read` を置く（640px 未満は 64px にし、余白を詰める）
6. step7 がマージ済みなら、ホームの `BoardPlaceholder` に `idle` を `isFloating` で置く
7. `/mock/ui` に「ルミ」の欄を足す
8. `kenttaki-bot.lottie` を消す
9. reduced motion で揺れないこと、LCP が悪くならないこと、375×667 で空の状態のボタンがファーストビューに入ることを確かめる

## 設計方針

- **正本は SVG（D10）**。1 枚 2KB 前後で、自作なので権利がきれい。`<img>`（`next/image`）で読むので、SVG の中の文字・スクリプトは使わない（character.md の「書き出しの仕様」）
- **`next/image` の `unoptimized` で読む**。SVG は画像の最適化（リサイズ・形式の変換）が効かず、`unoptimized` で SVG をそのまま返す。`width` / `height` で場所を先に取るので、読み込みでレイアウトがずれない。既定は `loading="lazy"` で遅れて読み込み、ファーストビューに無いルミでファーストビューの読み込みを遅らせない
- **空の状態のルミは遅らせずに読む**（`isEager`。#170 の相互レビュー）。空の状態は出るときは必ずファーストビューにあり、640px 以上ではルミ（120px）が説明の文より大きく、LCP の要素になる。`lazy` のままだと描画の後に取りに行くので LCP が FCP より遅れる（回線と CPU を絞ると 1.4〜1.7 秒）。SVG は 2KB なので先に読んでも損が無い。`isEager` は M2-5 のボードの現在地のルミでも使う
- **ルミは飾りにする**（`alt=""`）。M1 で置く場所は、どれも文（「まだ単語がありません」など）で意味が伝わる。ルミの表情だけで何かを伝える場所（結果の画面の喜ぶ・励ます）は M2-7 で `alt` を付ける
- **動きは部品の外側の CSS だけ**。待機の上下の揺れ（`animate-bob`、2.4s で 3px）を `motion-safe:` で付け、`prefers-reduced-motion` では止まる。しっぽの明滅は SVG を `<img>` で読むと外から止められない（SVG の中の動きは OS の設定を読めない場合がある）ので、M1 ではやらない
- **dotLottie の再生は作らない**（[未決 3](../README.md#未決事項)）。M1 で使う dotLottie が無く、使われない仕組みを作ると確かめられないため。紙吹雪を出す M2-6 で、`@lottiefiles/dotlottie-react` を遅れて読む・reduced motion で静止画・読み込めないときは静止画、を作る
- **`kenttaki-bot.lottie` を消す**（Q2 の推奨）。`apps/web/src` から使われておらず、キャラクターがルミに決まった（O1）。PR の本文に「Q2 の推奨で消した。オーナーが使うと決めたら git から戻す」と書く。`celebration.lottie` はライセンスを確かめていないので使わず、消しもしない
- **素材の置き場所は `apps/web/public/characters/lumi/`**（character.md）。`proxy.ts` は `.svg` を認証の対象から外しているので、ログインしていない画面（ランディング、M7-1）からも読める
- ポーズは M1 で使う 3 つ（`idle`・`read`・`think`）だけを置く。`jump`（M2-6）・`sleepy`（ホームの夜の表示）は使う step で置く（使われないファイルを置かない）
- **スマホの幅（640px 未満）では空の状態のルミを 64px にし、余白を詰める**（D31）。120px のままだと 375×667 で絞り込みが 0 件のとき「絞り込みを解除する」がファーストビューの外に出る（この状態では「ランダムに 1 問解く」が無効で、押せる次の行動は解除だけ。品質ゲートの C1）。3 つの空の状態で大きさをそろえる。大きさ（640px 未満 64px・以上 120px）と `isEager` は `EmptyStateLumi` の 1 か所にまとめ、空の状態はそれを使う。`Lumi` の `size` は `width` / `height` の属性（読み込む前に取る場所）にだけ効き、幅で表示の大きさを変えるときは `className` の `size-*` で上書きする（`size` の props の説明に書く）
- **単語帳の空の区画の地と枠は変えない**（`border-line bg-surface`）。黄緑は面積を小さくし地に使わない（D22）
- **SVG を読み込めないときにブラウザが描く壊れた画像の枠は、そのままにする**（D31）。静的なファイルで読み込めないことはまず無く、隠すために `onError` を持たせると `Lumi` が Client Component になるため
- **部品のテストを足す**（D31）。代替テキスト（飾りのときに読み上げから外れる）・ポーズと SVG の対応・SVG の `id` の頭と gzip 後の重さ・SVG の中の参照（`url(#…)`・`href`・`aria-labelledby`）がすべて同じ SVG の中の `id` を指すこと・既定は遅れて読み込み `isEager` と `EmptyStateLumi` は遅らせないこと・reduced motion。参照を見るのは、試作から写して `id` を直したときに参照を直し忘れると、グラデーションが外れて形が描かれないため。ポーズの一覧は `satisfies Record<LumiPose, true>` で作り、`LumiPose` にポーズを足すとテストに足すまで型エラーになるようにする（足したポーズの SVG も同じテストが確かめる）。reduced motion だけは、jsdom が Tailwind の CSS を当てないので、動きのクラスが `motion-safe:` の変種かどうかで確かめる（`apps/web/CLAUDE.md` の「クラス名を assertion しない」の例外）

## 対応内容

### `apps/web/public/characters/lumi/lumi-idle.svg`（新規）

```bash
git fetch origin kentakki416
mkdir -p apps/web/public/characters/lumi
git show origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/character/lumi-idle.svg > apps/web/public/characters/lumi/lumi-idle.svg
perl -pi -e 's/id="title"/id="lumi-idle-title"/; s/aria-labelledby="title"/aria-labelledby="lumi-idle-title"/' apps/web/public/characters/lumi/lumi-idle.svg
```

`lumi-read.svg`・`lumi-think.svg` も、`<title>` を含むすべての `id` が `lumi-{ポーズ}-` で始まることを確かめる。

### `apps/web/src/components/ui/Lumi.tsx`（新規）

```tsx
import Image from "next/image"

export type LumiPose = "idle" | "read" | "think"

const LUMI_SRC: Record<LumiPose, string> = {
  idle: "/characters/lumi/lumi-idle.svg",
  read: "/characters/lumi/lumi-read.svg",
  think: "/characters/lumi/lumi-think.svg",
}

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
      src={LUMI_SRC[pose]}
      width={size}
    />
  )
}

export function EmptyStateLumi({ className = "", pose }: { className?: string, pose: LumiPose }) {
  /**
   * 空の状態は出るときは必ずファーストビューにあり、640px 以上ではルミが LCP の要素になるので、遅らせずに読む。
   * 640px 未満は 64px にし、375×667 でも空の状態のボタンをファーストビューに入れる
   */
  return <Lumi isEager className={`size-16 sm:size-30 ${className}`} pose={pose} size={120} />
}
```

### `VocabularySummaryPanel.tsx`（まだ単語が無いとき）

```tsx
  if (!hasAnyWord) {
    return (
      <section className="mt-8 flex flex-col items-center gap-3 rounded-xl border border-line bg-surface px-6 py-6 text-center sm:flex-row sm:gap-6 sm:text-left">
        <EmptyStateLumi pose="read" />
        <div>
          <h2 className="text-base font-semibold text-fg">まだ単語がありません</h2>
          <p className="mt-2 text-sm leading-relaxed text-fg-muted">
            問題を解くと、読んだ本文の単語と調べた単語がここに並びます。
            <br />
            解答中に単語をタップして意味を調べると、その単語から先に出ます。
          </p>
          <ButtonLink className="mt-5" href="/passages">問題一覧へ</ButtonLink>
        </div>
      </section>
    )
  }
```

### `PassageList.tsx`（0 件のとき）

```tsx
      <div className={`mt-3 rounded-xl border border-dashed border-line-strong px-6 pt-3 pb-8 text-center transition-opacity sm:mt-6 sm:py-12 ${isClearing ? "opacity-60" : ""}`}>
        <EmptyStateLumi className="mx-auto" pose={isFiltered ? "think" : "read"} />
        <p className="mt-2 text-base font-medium text-fg sm:mt-4">{isFiltered ? "条件に合う問題がありません" : "公開中の問題はまだありません"}</p>
```

その下の説明の文は step3 の後のまま。「絞り込みを解除する」の `className` を `mt-3 sm:mt-5` にする。640px 未満の余白（枠の `mt-3`・`pt-3`、ボタンの `mt-3`）は、M1-5 の下のタブ（高さ 56px）が入った後でも、ボタンの下端（厚み 4px を含む）がタブの上端から 8px 以上離れるように詰めた値（D33）

### `components/features/home/BoardPlaceholder.tsx`（step7 が先にマージされているときだけ）

step7 の `BoardPlaceholder` の、ルミを置く場所（`<div className="grid size-24 place-items-center" />`）を次にする。

```tsx
        <Lumi isFloating pose="idle" size={96} />
```

### `app/mock/ui/UiCatalog.tsx`（「ルミ」の欄）

最後の `Panel` の後に足す。参考モックの「大きさごとの見え方」と「暗い地・黄緑のマス・紙の上」を並べる。

```tsx
      <Panel>
        <h2 className="text-base font-semibold text-fg">ルミ</h2>
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <Lumi isFloating pose="idle" size={120} />
          <Lumi pose="read" size={120} />
          <Lumi pose="think" size={120} />
          <Lumi pose="idle" size={96} />
          <Lumi pose="read" size={64} />
          <Lumi pose="think" size={64} />
          <Lumi pose="idle" size={48} />
          <Lumi pose="idle" size={32} />
          <Lumi pose="read" size={32} />
          <Lumi pose="think" size={32} />
        </div>
        <div className="mt-5 flex flex-wrap gap-6">
          <div>
            <p className="text-xs text-fg-muted">黄緑の上</p>
            <div className="mt-2 flex gap-4">
              <div className="rounded-card bg-primary p-3"><Lumi pose="idle" size={96} /></div>
              <div className="rounded-card bg-primary p-3"><Lumi pose="think" size={96} /></div>
            </div>
          </div>
          <div>
            <p className="text-xs text-fg-muted">紙の上</p>
            <div className="mt-2 rounded-card bg-paper p-3"><Lumi pose="read" size={96} /></div>
          </div>
        </div>
      </Panel>
```

### `apps/web/test/components/ui/Lumi.test.tsx`（新規）

```tsx
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { gzipSync } from "node:zlib"

import { render, screen } from "@testing-library/react"

import { EmptyStateLumi, Lumi, type LumiPose } from "@/components/ui/Lumi"

/**
 * LumiPose にポーズを足したとき、ここに足し忘れると型エラーになる
 */
const POSES = Object.keys({ idle: true, read: true, think: true } satisfies Record<LumiPose, true>) as LumiPose[]

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../public")

const readPublicFile = (src: string): string => fs.readFileSync(path.join(PUBLIC_DIR, src), "utf8")

const findSvgIds = (svg: string): string[] => [...svg.matchAll(/\bid="([^"]+)"/g)].map(match => match[1])

const findSvgReferences = (svg: string): string[] => [
  ...[...svg.matchAll(/url\(#([^)]+)\)/g)].map(match => match[1]),
  ...[...svg.matchAll(/\bhref="#([^"]+)"/g)].map(match => match[1]),
  ...[...svg.matchAll(/\baria-labelledby="([^"]+)"/g)].flatMap(match => match[1].split(/\s+/)),
]

/**
 * jsdom は Tailwind の CSS を当てないので、reduced motion で止まるかは動きのクラスが motion-safe: の変種かどうかで確かめる
 */
const findAnimationClasses = (element: HTMLElement): string[] => [...element.classList].filter(token => token.includes("animate-"))

describe("Lumi", () => {
  describe("正常系", () => {
    it("alt を渡さなければ、飾りとして読み上げから外れる", () => {
      render(<Lumi pose="read" size={120} />)

      expect(screen.queryByRole("img")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("alt")).toBe("")
    })

    it("alt を渡すと、その名前の画像として読み上げる", () => {
      render(<Lumi alt="本を読むルミ" pose="read" size={120} />)

      expect(screen.getByRole("img", { name: "本を読むルミ" })).toBeTruthy()
    })

    it.each(POSES)("%s は lumi-{ポーズ}.svg を指し、SVG の id はすべて lumi-{ポーズ}- で始まる", (pose) => {
      render(<Lumi pose={pose} size={120} />)

      const src = screen.getByRole("presentation").getAttribute("src") ?? ""
      expect(src).toBe(`/characters/lumi/lumi-${pose}.svg`)
      const ids = findSvgIds(readPublicFile(src))
      expect(ids).toContain(`lumi-${pose}-title`)
      expect(ids.filter(id => !id.startsWith(`lumi-${pose}-`))).toEqual([])
    })

    it.each(POSES)("%s の SVG の中の参照（url(#…)・href・aria-labelledby）は、すべて同じ SVG の中の id を指す", (pose) => {
      render(<Lumi pose={pose} size={120} />)

      const svg = readPublicFile(screen.getByRole("presentation").getAttribute("src") ?? "")
      const references = findSvgReferences(svg)
      expect(references.length).toBeGreaterThan(0)
      expect(references.filter(reference => !findSvgIds(svg).includes(reference))).toEqual([])
    })

    it.each(POSES)("%s の SVG は gzip 後 3KB 以下", (pose) => {
      render(<Lumi pose={pose} size={120} />)

      const src = screen.getByRole("presentation").getAttribute("src") ?? ""
      expect(gzipSync(readPublicFile(src)).length).toBeLessThanOrEqual(3072)
    })

    it("isEager でなければ遅れて読み込み、読み込む前から大きさの分の場所を取る", () => {
      render(<Lumi pose="idle" size={96} />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("loading")).toBe("lazy")
      expect([image.getAttribute("width"), image.getAttribute("height")]).toEqual(["96", "96"])
    })

    it("isEager のときは遅らせずに読み込む", () => {
      render(<Lumi isEager pose="idle" size={96} />)

      expect(screen.getByRole("presentation").getAttribute("loading")).toBe("eager")
    })

    it("空の状態のルミは、遅らせずに読み込み、飾りとして読み上げから外れる", () => {
      render(<EmptyStateLumi pose="think" />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("src")).toBe("/characters/lumi/lumi-think.svg")
      expect(image.getAttribute("loading")).toBe("eager")
    })

    it("isFloating の揺れは motion-safe: の変種にだけ付け、reduced motion では動かさない", () => {
      render(<Lumi isFloating pose="idle" size={96} />)

      const animations = findAnimationClasses(screen.getByRole("presentation"))
      expect(animations.length).toBeGreaterThan(0)
      expect(animations.filter(token => !token.startsWith("motion-safe:"))).toEqual([])
    })

    it("isFloating でなければ動かさない", () => {
      render(<Lumi pose="idle" size={96} />)

      expect(findAnimationClasses(screen.getByRole("presentation"))).toEqual([])
    })
  })
})
```

### `kenttaki-bot.lottie` を消す

```bash
git rm apps/web/public/kenttaki-bot.lottie
```

## 動作確認

```bash
for f in apps/web/public/characters/lumi/*.svg; do printf "%s %s\n" "$(gzip -c "$f" | wc -c)" "$f"; done
grep -ho 'id="[^"]*"' apps/web/public/characters/lumi/*.svg | grep -v 'id="lumi-'
grep -rn "kenttaki-bot" apps/web
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- 1 つめ：どれも 3072 バイト以下（gzip 後 3KB 以下）
- 2 つめ・3 つめ：何も返さない（`id` がすべて `lumi-` で始まる、ロボットの参照が無い）

テストは `Lumi.test.tsx` の 16 件（設計方針の「部品のテストを足す」）。わざと壊して落ちることも確かめる（`motion-safe:` を外すと reduced motion の 1 件、ポーズの URL を別のポーズの SVG にすると対応の 1 件、SVG の `url(#lumi-read-head)` を `url(#head)` にすると参照の 1 件、`EmptyStateLumi` の `isEager` を外すと空の状態の 1 件が落ちる）。

before / after を `docs/screenshots/web-lumi-character/{before,after}-{番号}-{画面}-{1280,375}.png` に撮る。

| 番号 | 画面 | 状態 |
| --- | --- | --- |
| 01 | `/vocabulary` | bob（まだ単語が無い） |
| 02 | `/passages` | 絞り込みの結果が 0 件 |
| 03 | `/passages` | 公開中の問題が無い（dev DB の公開中を 0 件にした状態） |
| 04 | `/` | ボードの場所（step7 がマージ済みのときだけ） |
| 05 | `/mock/ui` | 「ルミ」の欄（after だけ） |
| 06 | `/vocabulary` | ルミの SVG の通信を止めたとき（after だけ） |
| 07 | `/mock/ui` | 待機の揺れの GIF（通常と reduced motion。after だけ） |

375×667 で 3 つの空の状態のボタン（公開中の問題が無いときは説明の文）の縦の位置を測り、ファーストビュー（高さ 667）に入ることを PR に載せる。

Lighthouse（モバイル、本番ビルド）で `/vocabulary`（bob）と `/passages` の LCP を、置く前（main）と置いた後で比べて PR に載せる。あわせて、本番ビルドを回線（RTT 150ms・1.6Mbps）と CPU（4 倍）を絞って 375・768・1280px で開き、空の状態の LCP が FCP と同じ時点になることを確かめる（640px 以上ではルミが LCP の要素になる）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | bob、何もしない | `/vocabulary` を開く | 本を読むルミ（120px）と「まだ単語がありません」「問題一覧へ」 |
| 正常 | alice | `/passages` で、どの問題にも当たらない絞り込み（例：Hard と、公開中の問題に無いタグ） | 考えるルミと「条件に合う問題がありません」「絞り込みを解除する」 |
| 空 | alice、`passages` テーブルの公開中を 0 件にした dev DB | `/passages` | 本を読むルミと「公開中の問題はまだありません」（解除のボタンは出ない） |
| reduced motion | alice | OS の「視差効果を減らす」をオンにして、`/mock/ui`（とホーム）を開く | 待機のルミが揺れない。オフに戻すと 2.4s で上下に揺れる |
| エラー（読み込めない） | alice | 開発ツールで `/characters/lumi/lumi-read.svg` の通信を止めて `/vocabulary`（bob） | ルミの場所は空いたまま（`alt` が空なので文字は出ない。ブラウザが壊れた画像の枠を描くのはそのままでよい。D31）で、文とボタンは崩れない |
| 境界（スマホの幅） | bob・alice | 375×667 で 3 つの空の状態を開く | ルミが 64px になり、「問題一覧へ」「絞り込みを解除する」がファーストビューに入る |
| 出さない画面 | alice | 解答・単語帳の 1 回分・設定・開始確認 | ルミが出ない（B8） |

データの戻し方：公開中を 0 件にした場合は `pnpm --filter api db:seed:sample-passages` で戻す。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 3 か所でキャラクターが出る。reduced motion で動かない | 上のスクリーンショットと D3 の「reduced motion」。ホームのボードの場所は、step7 との後先で置いた方の PR で確かめる |
| 375×667 で、空の状態の押せる次の行動がファーストビューに入る（D31） | 3 つの空の状態のボタンの縦の位置を測った値を PR に載せる |
| キャラクターの素材がファーストビューの読み込みを遅らせない（Lighthouse の LCP が置く前より悪くならない） | Lighthouse の比較と、絞った条件の FCP と LCP を PR に載せる |
| ★ SVG が 1 枚 gzip 後 3KB 以下で、`id` がすべて `lumi-` で始まる | 上のコマンド |
| ★ `kenttaki-bot.lottie` が無い | 上の grep と `git status` |

## 次の step での利用

- **step7（M1-7 ホームの器）**: この step が先にマージされていれば、`BoardPlaceholder` に `<Lumi isFloating pose="idle" size={96} />` を置く
- **M2-5（ホームのボード）**: 現在地のマスの上にルミ（`idle`、84〜96px）。`sleepy`（今日まだ学習していない夜）を足す
- **M2-6（ジャンプの演出）**: `lumi-jump.svg` を足し、`idle` と差し替えて跳ぶ。紙吹雪の dotLottie の再生の仕組み（遅れて読む・reduced motion・失敗で静止画）をここで作る
- **M2-7（結果・ふりかえり）**: `cheer`・`oops` を足し、表情に意味があるので `alt` を付ける
- **ポーズを足す step（M2-5・M2-6・M2-7・M2-10）**: `LumiPose` にポーズを足したら、`Lumi.test.tsx` のポーズの一覧にも足す（足すまで型エラーになる）
- **M5-2（上限の案内）**: 励ますルミ
- **意図的に省いたもの**: dotLottie の再生、しっぽの明滅、顔だけの版（`lumi-face-*`）、`jump`・`sleepy` の配置
