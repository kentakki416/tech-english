# step15: `Lumi.tsx` を動く SVG に差し替える（M1-15）

画面に出るルミを、まばたき・視線・触角・羽・明かり・首・呼吸で動く SVG（step14 の `lumi-{ポーズ}-motion.svg`）にする（O17・D74 (c)）。`components/ui/Lumi.tsx` は `<picture>` の `<source media="(prefers-reduced-motion: reduce)">` で、動きを減らす設定のときは静止画（`lumi-{ポーズ}.svg`）に替える。SVG を `<img>` で読むと、SVG の中の `@media (prefers-reduced-motion)` が効かないため（デザイナが Playwright の設定で確かめた。`character.md`）。

動かすかは prop `isAnimated`（既定は動かす）にする。48px 以下と、長い文を読む画面（品質ゲートの B9）では、使う側が `isAnimated={false}` を渡して静止画にする。今の `isFloating`（画像ごと上下に揺らす `motion-safe:animate-bob`）は無くす。待機の揺れは動く版の SVG の中の呼吸（足を地面に付けたまま縦に伸び縮み）が受け持つ。大きさで SVG と WebP を切り替える 48px の境目は作らない（O17）。

この step で画面の構成は変えない。今ルミが出る 3 か所（ホームのボードの場所・単語帳が空・問題が 0 件）のルミが、静止画から動く版になる。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
  - [今ルミが出る場所](#今ルミが出る場所)
  - [呼び出す API](#呼び出す-api)
  - [変えるファイル](#変えるファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [決まったこと](#決まったこと)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 今ルミが出る場所

main（2026-12-05）。

| 場所 | 部品 | `size`（属性） | 表示の大きさ | この step の後 |
| --- | --- | --- | --- | --- |
| ホームのボードの場所 | `BoardPlaceholder` → `Lumi`（`isEager`・`isFloating`、`idle`） | 96 | 96px | 動く版の `idle`。`isFloating` を外す |
| 単語帳が空 | `VocabularySummaryPanel` → `EmptyStateLumi`（`read`） | 120 | 640px 未満 64px（`size-16`）、以上 120px（`sm:size-30`） | 動く版の `read` |
| 問題が 0 件（絞り込みあり・なし） | `PassageList` → `EmptyStateLumi`（`think`・`read`） | 120 | 同上 | 動く版の `think`・`read` |
| 部品の一覧（`/mock/ui`） | `UiCatalog` → `Lumi`（120・96・64・48・32px） | 各 | 各 | 120・96・64px は動く版（`isFloating` を外す）、48・32px は `isAnimated={false}` |

長い文を読む画面（読解の問題の本文、文法の節の本文。B9）には、今はルミが出ない。後の step（M3 の文法の画面など）がルミを置くときに `isAnimated={false}` を渡す。

### 呼び出す API

なし。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/ui/Lumi.tsx` | `isAnimated`（既定 true）を足し、`<picture>` で動く版と静止画を出し分ける。`isAnimated` が false なら静止画の `<Image>`。`isFloating` を消す |
| `apps/web/src/components/features/home/BoardPlaceholder.tsx` | `isFloating` を外す |
| `apps/web/src/app/mock/ui/UiCatalog.tsx` | `isFloating` を外し、48・32px のルミに `isAnimated={false}` を付ける |
| `apps/web/src/app/globals.css` | `--animate-bob` と `@keyframes bob` を消す（使う所が無くなる） |
| `apps/web/test/components/ui/Lumi.test.tsx` | 動く版と静止画の出し分け、`<source>` の `media` と静止画、全部のポーズに 2 つのファイルがあること、を確かめる形に変える |
| `docs/screenshots/web-lumi-motion-svg/` | before / after と画面録画 |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 動きと出し分け | `relaunch/design/character.md` の「動き」「アプリでの置き方」、`prototypes/lumi-2d/recordings/motion.mp4` | `<picture>` の形（`<source media="(prefers-reduced-motion: reduce)" srcset="静止画">` と `<img src="動く版">`）。1 つの画面で動くルミは 1 体まで |
| 試作の比較 | `relaunch/design/character-3d-vs-2d.md` の「画像の重さと LCP」 | 動く版を `<img>` で読んでも、LCP は待機を静止画にした形と同じだった |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-14（step14） | `lumi-poses.ts`（`LUMI_POSES`・`LumiPose`・`buildLumiStillSrc`・`buildLumiMotionSrc`）、11 ポーズの静止画と動く版 | 前提（マージの後に着手） |
| M1-8（#170） | `Lumi`・`EmptyStateLumi`・`Lumi.test.tsx` | 変える |
| M2-5・M2-6・M2-7・M2-10 | `Lumi.tsx` | この step を先にマージする（ロードマップの「ぶつかりやすい場所」）。後の step はポーズと `isAnimated` を選ぶだけ |

## 処理フロー

```mermaid
flowchart TD
  call["Lumi（pose・size・isAnimated）"] --> animated{"isAnimated"}
  animated -- "false（48px 以下・B9 の画面）" --> still["Image：lumi-ポーズ.svg"]
  animated -- "true（既定）" --> picture["picture（display: contents）"]
  picture --> source["source media=(prefers-reduced-motion: reduce)<br/>srcset=lumi-ポーズ.svg"]
  picture --> img["img src=lumi-ポーズ-motion.svg"]
  source --> browser{"ブラウザ：動きを減らす設定"}
  img --> browser
  browser -- "reduce" --> showStill["静止画を出す"]
  browser -- "no-preference" --> showMotion["動く版を出す（SVG の中の CSS で動く）"]
```

### 処理の流れ

1. 使う側が `pose`・`size`（width / height の属性）と、必要なら `isAnimated={false}`・`isEager`・`alt` を渡す
2. `isAnimated` が false なら、今と同じく `next/image`（`unoptimized`）で静止画を出す
3. true なら、`getImageProps` で動く版の `<img>` の属性（width・height・loading・decoding）を作る
4. `<picture className="contents">` の中に、動きを減らす設定の `<source className="hidden">`（静止画）と、動く版の `<img>` を置く
5. ブラウザが `media` を見て、動きを減らす設定なら静止画、そうでなければ動く版を読む（JS を使わない）
6. 動く版は SVG の中の `<style>` で、まばたき・呼吸などを動かす

## 設計方針

- **出し分けは `<picture>` の `media` で行う**（D74 (c)）。SVG を `<img>` で読むと、SVG の中の `@media (prefers-reduced-motion)` は Playwright の `reducedMotion` では効かず動き続け、録画で確かめられない。Chrome の実際の設定（`--force-prefers-reduced-motion`）では止まる。Safari・Firefox は確かめていない（#194 の相互レビュー）。どのブラウザでも確かに止めるため、静止画に替える。JS で `matchMedia` を読む形は、Server Component のまま描けず、最初の表示で一瞬動く。`<picture>` ならブラウザが読み込む前に選び、設定を変えたときもその場で替わる
- **`<picture>` は `display: contents`、`<source>` は `hidden`**。`className`（`size-16 sm:size-30` など）は `<img>` に付けるので、今の並べ方（flex の子・`mx-auto`）がそのまま効く。`<source>` は UA の既定で `display: block` なので、`picture` を `contents` にすると親の flex の子になり、`gap` が 1 つ増えて、ルミが単語帳の空の状態で 1280px のとき 24px 右、375px のとき 12px 下、ホームで 8px 下にずれた（実装で測った）。`hidden` でも `<source>` の選択は DOM で決まるので効く
- **`alt` は `<Image>` と `<img>` に直接渡す**。`imageProps` に入れて広げると `jsx-a11y/alt-text` が警告する
- **動く版の `<img>` の属性は `next/image` の `getImageProps` で作る**。`unoptimized` の静止画の `<Image>` と同じ width・height・loading・decoding になり、`<picture>` の子の `<img>` は `@next/next/no-img-element` の対象外（`@next/eslint-plugin-next` 16.2.6 の実装で確かめた）
- **`isAnimated` は既定で動かす**。ルミを出す場所の多く（ホーム・結果・空の状態）は動かす場所で、動かさない場所（48px 以下・B9）は使う側で分かる。`size` の値で自動で止める形は、`size` が読み込む前の属性で表示の大きさ（`size-16` など）と違うことがあるので採らない
- **`isFloating` は無くし、画像の外に揺れや呼吸を足さない**。動く版は SVG の中で、足を地面に付けたまま体を伸び縮みさせる（`lumi-breath`、支点 y = 208）。外から画像ごと揺らすと、呼吸が 2 重になり、足も地面から離れる（D77 (2)。下の「決まったこと」）
- **`--animate-bob` と `@keyframes bob` を消す**。使うのは `Lumi` の `isFloating` だけで、残すと使われないトークンが残る
- **LCP**：空の状態のルミは 640px 以上で LCP の要素になる。動く版は gzip 後 2.5〜3.3KB で静止画（1.3〜1.95KB）より重いが、デザイナの試作では待機を静止画にした形と同じ LCP だった。この step で main と 3 回ずつ測って確かめる
- **1 つの画面で動くルミは 1 体まで**（`character.md`）。今の 3 か所はどれも 1 体。後の step が 2 体以上を出すときは、主役以外を `isAnimated={false}` にする

## 対応内容

### `apps/web/src/components/ui/Lumi.tsx`

```tsx
import Image, { getImageProps } from "next/image"

import { buildLumiMotionSrc, buildLumiStillSrc, type LumiPose } from "./lumi-poses"

const REDUCED_MOTION_MEDIA = "(prefers-reduced-motion: reduce)"

export function Lumi({
  alt = "",
  className = "",
  isAnimated = true,
  isEager = false,
  pose,
  size,
}: {
  alt?: string
  className?: string
  /**
   * false なら静止画だけを出す。48px 以下と、長い文を読む画面（読解の問題の本文、文法の節の本文。読む視野の端で動くと気が散る）で渡す
   */
  isAnimated?: boolean
  isEager?: boolean
  pose: LumiPose
  /**
   * width / height の属性（読み込む前に取る場所）。画面の幅で表示の大きさを変えるときは、className の size-* で上書きする
   */
  size: number
}) {
  const imageProps = {
    className: `shrink-0 select-none ${className}`,
    draggable: false,
    height: size,
    loading: isEager ? "eager" : "lazy",
    unoptimized: true,
    width: size,
  } as const

  if (!isAnimated) return <Image {...imageProps} alt={alt} src={buildLumiStillSrc(pose)} />

  const { props } = getImageProps({ ...imageProps, alt, src: buildLumiMotionSrc(pose) })
  return (
    <picture className="contents">
      {/**
        * 動く版は SVG の中の CSS で動く。img で読んだ SVG の中の prefers-reduced-motion はブラウザやテストの道具によって効かないことがあるので、動きを減らす設定では静止画に替えて確かに止める。
        * source は既定で display: block なので、picture が contents だと親の flex の子になって gap を 1 つ増やす。hidden で外す
        */}
      <source className="hidden" media={REDUCED_MOTION_MEDIA} srcSet={buildLumiStillSrc(pose)} />
      <img {...props} alt={alt} />
    </picture>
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

`isAnimated` の JSDoc は「名前と型から読めない挙動（どこで false を渡すか）」なので残す。`size` の JSDoc と `EmptyStateLumi` のコメントは main のまま。`LumiPose` の再 export は M1-14 のセルフレビューで消したので置かない（型は `lumi-poses.ts` から読む）。

### `apps/web/src/components/features/home/BoardPlaceholder.tsx`

```tsx
<Lumi isEager pose="idle" size={96} />
```

（`isFloating` を外すだけ。ほかは main のまま）

### `apps/web/src/app/mock/ui/UiCatalog.tsx`

```tsx
<Lumi pose="idle" size={120} />
<Lumi pose="read" size={120} />
<Lumi pose="think" size={120} />
<Lumi pose="idle" size={96} />
<Lumi pose="read" size={64} />
<Lumi pose="think" size={64} />
<Lumi isAnimated={false} pose="idle" size={48} />
<Lumi isAnimated={false} pose="idle" size={32} />
<Lumi isAnimated={false} pose="read" size={32} />
<Lumi isAnimated={false} pose="think" size={32} />
```

（106〜115 行目。地の上に置いた 121・122・127 行目の 96px は変えない）

### `apps/web/src/app/globals.css`

`@theme` の `--animate-bob: bob 2.4s ease-in-out infinite;` の行と、`@keyframes bob { … }` の塊を消す。消す前に `grep -rn "animate-bob\|bob " apps/web/src` で、`Lumi.tsx` のほかに使う所が無いことを確かめる。

### `apps/web/test/components/ui/Lumi.test.tsx`

```tsx
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { render, screen } from "@testing-library/react"

import { EmptyStateLumi, Lumi } from "@/components/ui/Lumi"
import { LUMI_POSES } from "@/components/ui/lumi-poses"

const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../public")

const hasPublicFile = (src: string): boolean => existsSync(path.join(PUBLIC_DIR, src))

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

    it("既定では動く版を出し、動きを減らす設定のときだけ静止画に替える", () => {
      const { container } = render(<Lumi pose="idle" size={96} />)

      const source = container.querySelector("picture > source")
      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-idle-motion.svg")
      expect(source?.getAttribute("media")).toBe("(prefers-reduced-motion: reduce)")
      expect(source?.getAttribute("srcset")).toBe("/characters/lumi/lumi-idle.svg")
    })

    it("isAnimated が false なら picture を使わず静止画だけを出す", () => {
      const { container } = render(<Lumi isAnimated={false} pose="idle" size={32} />)

      expect(container.querySelector("picture")).toBeNull()
      expect(screen.getByRole("presentation").getAttribute("src")).toBe("/characters/lumi/lumi-idle.svg")
    })

    it.each(LUMI_POSES)("%s は静止画と動く版の両方のファイルがある", (pose) => {
      const { container } = render(<Lumi pose={pose} size={120} />)

      const motionSrc = screen.getByRole("presentation").getAttribute("src") ?? ""
      const stillSrc = container.querySelector("picture > source")?.getAttribute("srcset") ?? ""
      expect([motionSrc, stillSrc]).toEqual([`/characters/lumi/lumi-${pose}-motion.svg`, `/characters/lumi/lumi-${pose}.svg`])
      expect([hasPublicFile(motionSrc), hasPublicFile(stillSrc)]).toEqual([true, true])
    })

    it("className は img に付き、picture と source は並べ方に関わらない", () => {
      const { container } = render(<Lumi className="size-16" pose="read" size={120} />)

      expect(screen.getByRole("presentation").className).toContain("size-16")
      expect(container.querySelector("picture")?.className).toBe("contents")
      expect(container.querySelector("picture > source")?.className).toBe("hidden")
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

    it("空の状態のルミは、遅らせずに動く版を読み、飾りとして読み上げから外れる", () => {
      render(<EmptyStateLumi pose="think" />)

      const image = screen.getByRole("presentation")
      expect(image.getAttribute("src")).toBe("/characters/lumi/lumi-think-motion.svg")
      expect(image.getAttribute("loading")).toBe("eager")
    })

    it("画像の外に動きのクラスを付けない（待機の動きは SVG の中）", () => {
      const { container } = render(<Lumi pose="idle" size={96} />)

      expect(container.innerHTML).not.toContain("animate-")
    })
  })
})
```

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `apps/web/test/components/ui/Lumi.test.tsx` | 正常系 10（alt の 2 つ・動く版と `<source>`・`isAnimated={false}`・11 ポーズのファイル・`className` の付き先と `picture`・`source` が並べ方に関わらない・`loading` の 2 つ・空の状態・動きのクラスが無い） |
| `apps/web/test/scripts/lumi-motion/lumi-svg-files.test.ts`（step14） | そのまま通る |

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
grep -rn "isFloating\|animate-bob" apps/web/src
```

最後の `grep` が何も返さないこと。

壊して確かめること（PR の「テスト」に書く）：

| 壊し方 | 落ちるテスト |
| --- | --- |
| `REDUCED_MOTION_MEDIA` を `(prefers-reduced-motion: no-preference)` にする | 「既定では動く版を出し…」 |
| `<source>` の `srcSet` を `buildLumiMotionSrc(pose)` にする | 「既定では動く版を出し…」と 11 ポーズの「両方のファイルがある」 |
| `isAnimated` の既定を false にする | 「既定では動く版を出し…」「空の状態のルミは…」 |
| `<source>` の `className="hidden"` を外す | 「className は img に付き、picture と source は並べ方に関わらない」 |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（ホーム） | bob（初めて） | 375×667 と 1280×800 で `/` | ボードの場所に動く `idle`（96px）。まばたき・触角・羽・明かり・呼吸が動き、足は動かない。上下に浮く揺れは無い。コンソールの error 0、通信で `lumi-idle-motion.svg` を 1 回読む |
| 正常（単語帳が空） | bob | 375×667 と 1280×800 で `/vocabulary` | 動く `read`（黒目が本の行をなぞる）。375px で 64px、1280px で 120px。主要ボタンがファーストビューに入る（D31 (1)） |
| 正常（問題が 0 件） | alice | `/passages?tag=<無いタグ>` | 動く `think`（? が上下する）と「絞り込みを解除する」 |
| 境界（reduced motion） | bob | OS の「視差効果を減らす」（Playwright は `reducedMotion: "reduce"`）で `/`・`/vocabulary` | 静止画（`lumi-idle.svg`・`lumi-read.svg`）を読み、動かない。設定を切り替えると、読み込み直さなくても替わる |
| 境界（小さな表示） | ― | dev で `/mock/ui` | 48・32px のルミが静止画（`lumi-idle.svg` など）。120・96・64px は動く |
| 境界（読み込めない） | bob | 開発ツールで `*-motion.svg` の通信を止めて `/vocabulary` | 壊れた画像の枠が出る（D31 (2) と同じく、静的なファイルなのでそのままにする）。ほかの文字とボタンは出る |

データの戻し方：DB を変えない。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 今ルミが出る全部の場所（上の表）で、ルミがまばたき・待機の揺れで動く。reduced motion では止まる（静止画になる） | D3 の「正常」3 つと「境界（reduced motion）」のスクリーンショット（375px・1280px、before / after） |
| 空の状態とホームの LCP が main より悪くならない（640px 以上では空の状態のルミが LCP の要素） | 本番ビルドの Lighthouse（モバイル）を main と PR で 3 回ずつ、`/`・`/vocabulary`（bob）・`/passages?tag=<無いタグ>` の中央値を PR に載せる（C11 の測り方） |
| **D4（D44）**：本番ビルドか dev サーバでアプリを起動し、実際のデータの画面で、ルミの出る画面（ホーム・単語帳が空・0 件）を通常と reduced motion の両方、375px と 1280px で画面録画（mp4 / webm / GIF）して PR に載せる。相互レビューのエンジニアとディレクタも、自分でアプリを起動して録画して確かめる | `docs/screenshots/web-lumi-motion-svg/` の録画と、PR 本文の「相互レビューの記録」・ディレクタの判定 |
| **品質ゲートの H**（H0〜H3）：相互レビューのエンジニアとディレクタが、bob（初めて。単語帳が空）と alice（記録あり）で、ホーム → 読解の一覧（0 件にして解除する）→ 単語帳 を 375px で通しで操作する。動くルミを 30 秒ほど眺め、ホームの主要ボタン・空の状態のボタンを押す前の気を散らしていないか、うるさく感じないか（`character.md` の「実際に使って確かめること」）、空の状態で次に何を押すかが分かるかを、PR 本文の「利用者の視点」に書く | PR 本文 |
| `isFloating` と `animate-bob` が残っていない | `grep -rn "isFloating\|animate-bob" apps/web/src` が何も返さない |
| `apps/web` の依存に新しい追加が無い。WebP と 48px の境目を作っていない | `apps/web/package.json` の差分が無い。`apps/web/public/characters/` に `*.webp` が無い |

## 決まったこと

D77 (2)(3) で、どちらも推奨のとおりに決まった。

| 問い | 決まったこと |
| --- | --- |
| D74 (c) とロードマップの M1-15 は「体の呼吸（足元を支点に縦に伸びる CSS）は `isAnimated` のときだけ画像の外に付ける」としているが、デザイナの仕様（`character.md` の「部品と SVG の構造」と `lumi-motion.css`）では、呼吸は動く版の SVG の中（`lumi-breath`、足の `lumi-feet` は呼吸の外で地面に付いたまま）にある。外にも付けるか | **付けない**。外に付けると呼吸が 2 重になり、足も一緒に伸び縮みして地面から浮く。画像の外の呼吸は、比べる試作（`character-3d-vs-2d.md`）で SVG の中に呼吸が無かったときの形。デザイナの見本の動く版（`prototypes/lumi-2d/`）も外の呼吸を付けずに録画している。D74 (c) の「`motion-safe:animate-bob` の役目を `isAnimated` に含める」は、SVG の中の呼吸で満たす |
| ロードマップの M1-15 は「状態に合わせて表情を変える場所では、SVG をページに直接置く形も選べるようにする」としている。この step で作るか | **作らない**。今と M2 の画面はどれもポーズを `<img>` の差し替えで替える（M2-6 のジャンプは 2 枚を重ねて切り替える、M2-7 は結果でポーズを選ぶ）。直接置く形は、`lumi-motion.css` をページの CSS に入れる・`id` を `useId` でずらす・ポーズの SVG を React の部品にする、の 3 つが要り、使う画面が出たときにその step で作る方が、何を動かすかに合わせて作れる |

## 次の step での利用

- **M2-5（ボード）**: 現在地のルミ `idle`（84px）。今日まだなら `sleepy`。ボードでは現在地の 1 体だけを動かす
- **M2-6（ジャンプ）**: `idle` と `jump` の `Lumi` を重ね、Web Animations で不透明度を切り替える（`Lumi` を `span` で包んで動かす）。報酬のマスで `look-up-left`・`look-up-right`、ユニットを終えた後に `celebrate`
- **M2-7（結果・ふりかえり）**: `celebrate`・`cheer`・`oops`
- **M2-10（節目）**: `proud`
- **M3（文法）**: 章の扉の `read`（扉の中だけ動かす）。節の本文の中に置くときは `isAnimated={false}`（B9）
- **M7-0**: ルミが複数出る画面（ホームのボード・結果）を CPU 4 倍遅くした Chrome の Performance で記録し、負荷が大きければ画面の外のルミを静止画に替える step を起こす（D74 (d)）
- **意図的に省いたもの**: SVG をページに直接置く形（D77 (3)。上の「決まったこと」）、画面の外のルミを止めること（M7-0 で測ってから）、48px 以下の顔だけの版（`lumi-face-{表情}`。使う step で）
