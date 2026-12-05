# step9d: 読み込み中にルミが飛び、押した後の待ちに明かりの点を灯す（M1-9d）

M1-9（#190）は、API を待つ間に画面と同じ形の骨組み（`loading.tsx`）を出した。骨組みはふだんの 0.3 秒の読み込みでは速く見えるが、遅い回線では灰色の箱が明滅するだけで、押せたのか止まっているのかが分からない。#190 の相互レビューでは、骨組みで埋まらない待ちも 2 つ見つかった（単語帳の「はじめる」から約 2 秒何も変わらない、開始確認の「開始する」から送信中のボタンのまま約 4 秒）。

この step は、デザイナ（画面）の `relaunch/design/loading-screen.md` の案 C（O15 (4)・D78 (1)・D80 (1)）を入れる。骨組みはすぐ出したまま、**1 秒たっても中身が来ないときだけ**、骨組みの上にルミ（読み込み中の飛ぶポーズ `fly`）か明かりの 3 つの点と「読み込んでいます」を重ねる。5 秒で文を「時間がかかっています」に替え、10 秒で「もう一度読み込む」を足す。単語帳の 1 回分に骨組みを足し、送信中のボタンには 1 秒から明かりの点を灯す。`fly` のポーズ（D77 (1)）もここで足す。

ホームのボードの形（M2-5）と結果の完了の区画（M2-7）はまだ無いので、今の骨組みの形のまま重ねる。M2-5・M2-7 が自分の骨組みにルミの場所を入れる。

## 目次

- [対象画面](#対象画面)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [画面ごとの置き場所](#画面ごとの置き場所)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面

| Route（`loading.tsx`） | 種類 | 重ねるもの |
| --- | --- | --- |
| `/`（`(with-nav)/(home)`） | 1024px 以上はルミの場所、未満は札 | ルミ |
| `/passages`（`(with-nav)/passages/(list)`） | 札 | ルミ |
| `/passages/[id]`・`/passages/random` | キャラクターを出さない（品質ゲートの B8） | 明かりの点 |
| `/attempts/[id]/result` | 札（M2-7 で完了の区画のルミの場所に替える） | ルミ（「結果を読み込んでいます」） |
| `/vocabulary` | 札 | ルミ |
| `/vocabulary/session`（**骨組みを足す**） | キャラクターを出さない（B8） | 明かりの点（「カードを用意しています」） |
| `/progress`（`(overview)`）・`/progress/history` | 札 | ルミ |
| 送信中のボタン（`Button` の `isBusy`） | ボタンの中 | 明かりの点 |
| `/mock/loading-wait`（新規） | 見本 | 3 つの形と送信中のボタン |

呼び出す API：なし。

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| 出す時刻と見た目 | `relaunch/design/loading-screen.md` の「出すまでの時間」「画面ごとの置き場所」「見た目の値」「動きを減らす設定・読み上げ・キーボード」 | 1 秒・5 秒・10 秒、0.4 秒の ease-in（`cubic-bezier(0.4, 0, 1, 1)`）、札（`surface` の 95%・`rounded-card`・`shadow-float`）、点（直径 6px・間 4px・1.2 秒で 0.2 秒ずつずらす）、ルミ 96px と 1.2 秒で 10px の浮き沈み |
| アプリに差し込んだ試作 | `prototypes/loading-screen/source/app-proto.patch` と `recordings/` | `LoadingWait`・`PendingDots`・各 `loading.tsx` の 1 行・単語帳の 1 回分の骨組み。完了の区画・取り直しの失敗の知らせは別の step（M2-7・M1-9c）なので入れない |
| `fly` の絵 | `relaunch/design/prototypes/lumi-2d/lumi-fly.svg` | 静止画をそのまま写し、M1-14 のスクリプトで動く版を作る |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-9（#190） | 8 つの `loading.tsx`・`Skeleton`・`LoadingStatus` | 前提（マージ済み） |
| M1-14・M1-15（#194・#199） | `LUMI_POSES`・動く版を作るスクリプト・`Lumi` の `<picture>` | 前提（マージ済み）。`lumi-motion.css` に `fly` の規則が入っているので、ほかのポーズの動く版は変わらない |
| M2-5・M2-7 | なし | 後の step。ボードと完了の区画の骨組みに、ルミの場所（丸の骨組みと `placement="spot"`）を入れる |

## 処理フロー

```mermaid
flowchart LR
    open["画面を開く・移る"] --> sk["骨組み（loading.tsx）<br/>すぐ。LoadingWait は不透明度 0"]
    sk -- "1 秒（animation-delay）" --> wait["ルミ（または点）と「読み込んでいます」"]
    wait -- "5 秒" --> slow["「時間がかかっています」<br/>読み上げも替える"]
    slow -- "10 秒" --> reload["「もう一度読み込む」が見える・Tab で移れる"]
    sk -- "中身が来た" --> page["画面（fallback ごと消える）"]
    wait -- "中身が来た" --> page
    press["ボタンを押す"] --> busy["isBusy：「〜しています…」"]
    busy -- "1 秒" --> dots["文字の左に明かりの点"]
```

### 処理の流れ

1. 画面を開く・移ると、Suspense の fallback として `loading.tsx` の骨組みと `LoadingStatus`（「読み込んでいます」を 1 回読み上げる）が出る
2. 骨組みの中の `LoadingWait` は、CSS の `animation-delay: 1s` まで不透明度 0 のまま
3. 1 秒たっても中身が来なければ、0.4 秒で不透明度を 1 にする（ルミは `fly` の動く版、動きを減らす設定では静止画）
4. 5 秒で見える文を「時間がかかっています」に替え、`LoadingWaitAnnouncer` が読み上げの文を替える（`setTimeout`）
5. 10 秒で「もう一度読み込む」（`<a href="">`、今の URL を開き直す）が見え、Tab で移れるようになる
6. 中身が来たら、Suspense が fallback ごと差し替える（最短の表示時間を置かない）
7. 送信中のボタンは、`isBusy` になった時に `LightDots` を置き、CSS の `animation-delay: 1s` で幅を開いて出す

## 画面ごとの置き場所

| 置き方 | `LoadingWait` の props | 親 |
| --- | --- | --- |
| 札で重ねる（本文の上から 28vh） | `placement="card" position="upper"` | `main` など、ページの外枠に `relative` |
| 札で重ねる（カードの真ん中） | `placement="card"`（`position` の既定は `center`） | 骨組みのカードに `relative` |
| ルミの場所（骨組みの丸の上） | `placement="spot"`。骨組みの丸と見出しの箱に `loading-wait-yield` を付け、1 秒で消す | 骨組みの区画に `relative` |

## 設計方針

- **出す・替える時刻は CSS の `animation-delay` で決める**（1 秒・5 秒・10 秒）。サーバーが最初の HTML で流す骨組みでも、JS の前から同じに動く。サーバーで描いた HTML と変わらないので hydration のずれも起きない。JS の timer で出すと、初めて開いたときに JS が来るまで出ない
- **最短の表示時間を置かない**。中身が来たら Suspense が fallback ごと差し替える。1 秒の手前で中身が来たときは、出始めの薄い ease-in（0.4 秒）なので、見えないうちに差し替わる（0.9 秒の遅れで不透明度 0 のまま消えることを確かめる）
- **読み上げの文の入れ替えだけを Client Component（`LoadingWaitAnnouncer`）にする**。見える文は `aria-hidden` にし、5 秒と 10 秒の文は別の `role="status"` で伝える。最初の「読み込んでいます」は M1-9 の `LoadingStatus` のまま
- **「もう一度読み込む」は `<a href="">`**。今の URL を開き直すので、JS の前でも押せる。10 秒までは `visibility: hidden` と高さ 0 にして、Tab で移れず、札も間延びさせない（`animation-fill-mode: forwards` にして、待つ間に `from` の `visible` を当てない）
- **ルミは `Lumi`（`pose="fly"`、96px、`isEager`）をそのまま使う**。動く版と静止画の出し分けは M1-15 の `<picture>` に任せる。浮き沈み（1.2 秒で 10px）は、`character.md` の `fly` の決まりのとおり置く側（`.loading-wait-float`）で付ける。1 秒まで不透明度 0 なので LCP の候補にならない
- **画面の種類で 3 つに分ける**。ルミの場所がある画面（1024px 以上のホーム）はその場所、ルミを出してよい画面は札、キャラクターを出さない画面（開始確認・単語帳の 1 回分。B8）は明かりの点だけ。1024px 未満のホームはボードの場所がファーストビューの下なので札にする（`lg:hidden`・`max-lg:hidden` の 2 つを置く。表示されない方は読み上げにも出ない）
- **送信中の点は `Button` の `isBusy` に入れる**。送信・保存・開始・もう一度読み込むなど、押した後に待つボタンは全部 `isBusy` を通るので、1 か所で全部に効く。1 秒より前に終わる送信では出ない。点の幅は 0 から開き、ボタンの `gap`（0.5rem）も負の margin で打ち消して、押した直後に文字を動かさない
- **点の色は `currentColor`**（`LightDots`）。待ちの文の左では `text-primary`、ボタンの中ではボタンの文字の色になる。灯ったときの光も同じ色にする（主要ボタンの黄緑の地の上で、黄緑の光は見えないため）
- **単語帳の 1 回分の骨組みは、1 回分の画面と同じ外枠**（上のバー 56px、カード 440px〈640px 以上 380px〉、`mt-14` の下にボタンと注記）。カードとボタンの上端が読み込み後と同じになる
- **見本のページ `/mock/loading-wait` を足す**。開発のときの API の遅れ（`DEV_API_DELAY_MS`）は 10 秒までなので、10 秒で出る「もう一度読み込む」を画面で確かめにくいため
- **新しい色のトークンは作らない**（C3）。札は `surface` の 95%、点は `primary`

## 対応内容

### `apps/web/public/characters/lumi/lumi-fly.svg`（新規）と `lumi-fly-motion.svg`（新規）

```bash
git show origin/kentakki416:docs/kentakki416/relaunch/design/prototypes/lumi-2d/lumi-fly.svg > apps/web/public/characters/lumi/lumi-fly.svg
pnpm --filter web character:lumi-motion
```

### `apps/web/src/components/ui/lumi-poses.ts`

`LUMI_POSES` の `"cheer"` の次に `"fly"` を足す（アルファベット順）。

### `apps/web/test/scripts/lumi-motion/lumi-svg-files.test.ts`

`fly` は足を縮めている（足の下の端 209）ので、`TUCKED_FEET_POSES` を `["celebrate", "fly", "jump"]` にする。

### `apps/web/src/components/ui/LightDots.tsx`（新規）

```tsx
/**
 * 明かりの 3 つの点。左から順に灯る（ホタルが 1 匹ずつ灯る形）。色は文字の色（currentColor）で、灯ったときの光も同じ色
 */
export function LightDots({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex shrink-0 gap-1 ${className}`}>
      <span className="loading-wait-dot size-1.5 rounded-full bg-current" />
      <span className="loading-wait-dot size-1.5 rounded-full bg-current" />
      <span className="loading-wait-dot size-1.5 rounded-full bg-current" />
    </span>
  )
}
```

### `apps/web/src/components/ui/LoadingWaitAnnouncer.tsx`（新規）

```tsx
"use client"

import { useEffect, useState } from "react"

/**
 * globals.css の .loading-wait-text-slow と .loading-wait-reload の animation-delay（5s・10s）と同じ時刻
 */
const SLOW_MS = 5000

const STUCK_MS = 10000

/**
 * 5 秒と 10 秒で読み上げの文を替え、10 秒で見えるようになる「もう一度読み込む」を置く。
 * 見せる時刻は CSS で決めるので、JS が読み込まれる前でもリンクは出て、押すと今の URL を開き直す
 */
export function LoadingWaitAnnouncer() {
  const [message, setMessage] = useState("")

  useEffect(() => {
    const slow = window.setTimeout(() => setMessage("時間がかかっています。もう少しお待ちください"), SLOW_MS)
    const stuck = window.setTimeout(() => setMessage("まだ読み込めていません。もう一度読み込むこともできます"), STUCK_MS)
    return () => {
      window.clearTimeout(slow)
      window.clearTimeout(stuck)
    }
  }, [])

  return (
    <>
      <p className="sr-only" role="status">{message}</p>
      <a className="loading-wait-reload pointer-events-auto inline-flex items-center px-3 text-sm font-semibold text-fg underline underline-offset-4 hover:text-primary" href="">
        もう一度読み込む
      </a>
    </>
  )
}
```

### `apps/web/src/components/ui/LoadingWait.tsx`（新規）

```tsx
import { defineClassNames } from "@/libs/class-names"

import { LightDots } from "./LightDots"
import { LoadingWaitAnnouncer } from "./LoadingWaitAnnouncer"
import { Lumi } from "./Lumi"

/**
 * lumi：ルミ（fly）と文。lights：明かりの点と文だけ（キャラクターを出さない画面）
 */
export type LoadingWaitVariant = "lights" | "lumi"

/**
 * card：骨組みの上に札で重ねる。spot：ルミの場所（骨組みの丸）の上にそのまま出す
 */
export type LoadingWaitPlacement = "card" | "spot"

/**
 * center：重ねる場所の真ん中。upper：上から 28vh（本文の場所の上の方。ページ全体に重ねるとき）
 */
export type LoadingWaitPosition = "center" | "upper"

const POSITION_CLASS: Record<LoadingWaitPosition, string> = defineClassNames({
  center: "items-center",
  upper: "items-start pt-[28vh]",
})

/**
 * 骨組みの上に、待ちが 1 秒を超えたときだけ出す待ちの表示。5 秒で文を替え、10 秒で「もう一度読み込む」を足す。
 * 出す・替える時刻は globals.css の animation-delay で決めるので、JS が読み込まれる前（初めて開いたとき）でも同じに動き、
 * 中身が来たら Suspense の fallback ごと消える（最短の表示時間を置かず、中身を遅らせない）。
 * 親は position: relative にする。骨組みの高さを変えないので、出ても中身の位置はずれない
 */
export function LoadingWait({
  className = "",
  label = "読み込んでいます",
  placement,
  position = "center",
  variant,
}: {
  className?: string
  label?: string
  placement: LoadingWaitPlacement
  position?: LoadingWaitPosition
  variant: LoadingWaitVariant
}) {
  return (
    <div className={`pointer-events-none absolute inset-0 z-10 flex justify-center ${POSITION_CLASS[position]} ${className}`}>
      <div className={`loading-wait flex flex-col items-center gap-2 ${placement === "card" ? "rounded-card bg-surface/95 px-5 py-4 shadow-float" : ""}`}>
        {variant === "lumi" && (
          <div aria-hidden className="loading-wait-float">
            <Lumi isEager pose="fly" size={96} />
          </div>
        )}
        <p aria-hidden className="flex items-center gap-2 text-sm text-fg-muted">
          <LightDots className="text-primary" />
          <span className="grid">
            <span className="loading-wait-text-first [grid-area:1/1]">{label}</span>
            <span className="loading-wait-text-slow [grid-area:1/1] whitespace-nowrap">時間がかかっています</span>
          </span>
        </p>
        <LoadingWaitAnnouncer />
      </div>
    </div>
  )
}
```

### `apps/web/src/components/ui/Button.tsx`

`children` を受け取り、`isBusy` のときだけ文字の前に `<LightDots className="loading-wait-inline" />` を置く。

```tsx
import Link from "next/link"
import type { ComponentProps } from "react"

import { buildButtonClassName, type ButtonStyle } from "./button-class-name"
import { LightDots } from "./LightDots"

type ButtonProps = Omit<ComponentProps<"button">, "className" | "disabled"> & Omit<ButtonStyle, "isDisabled"> & {
  /**
   * 余白・幅・並びのクラスだけを渡す。表示・色・高さは buildButtonClassName のクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
  disabled?: boolean
}

/**
 * type の既定は button（form の中に置いても、押しただけで送信しない）。
 * 送信中は、1 秒を超えたら文字の左に明かりの点を灯し、押した場所で止まっていないことを伝える
 */
export function Button({ children, className = "", disabled = false, isBlock, isBusy = false, size, type = "button", variant, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      aria-busy={isBusy || undefined}
      className={`${buildButtonClassName({ isBlock, isBusy, isDisabled: disabled, size, variant })} ${className}`}
      disabled={disabled || isBusy}
      type={type}
    >
      {isBusy && <LightDots className="loading-wait-inline" />}
      {children}
    </button>
  )
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> & Pick<ButtonStyle, "isBlock" | "size" | "variant"> & {
  /**
   * Button の className と同じ（余白・幅・並びだけ）
   */
  className?: string
}

/**
 * `<a>` には `:disabled` が効かないので無効の状態を持たない。押せないときは `<Button disabled>` を描く
 */
export function ButtonLink({ className = "", isBlock, size, variant, ...props }: ButtonLinkProps) {
  return <Link {...props} className={`${buildButtonClassName({ isBlock, size, variant })} ${className}`} />
}
```

### `apps/web/src/app/globals.css`

`@layer components` の最後に足す。

```css
  /**
   * 読み込み中の待ちの表示（LoadingWait）と、送信中のボタンの明かりの点。
   * 1 秒たっても中身が来ないときだけ、出始めの薄い ease-in で 0.4 秒かけて出す（1 秒の手前で中身が来ても、見えないうちに差し替わる）
   */
  .loading-wait {
    animation: loading-wait-in 400ms cubic-bezier(0.4, 0, 1, 1) 1s both;
  }

  .loading-wait-yield {
    animation: loading-wait-out 400ms cubic-bezier(0.4, 0, 1, 1) 1s both;
  }

  .loading-wait-float {
    animation: loading-wait-float 1.2s ease-in-out infinite;
  }

  .loading-wait-dot {
    animation: loading-wait-dot 1.2s ease-in-out infinite;
  }

  .loading-wait-dot:nth-child(2) {
    animation-delay: 0.2s;
  }

  .loading-wait-dot:nth-child(3) {
    animation-delay: 0.4s;
  }

  .loading-wait-text-first {
    animation: loading-wait-out 200ms linear 5s both;
  }

  .loading-wait-text-slow {
    animation: loading-wait-in 200ms linear 5s both;
  }

  /**
   * 10 秒までは visibility: hidden で Tab でも移れず、高さも 0 にして札を間延びさせない。forwards にして、待つ間は from の visible を当てない
   */
  .loading-wait-reload {
    max-height: 0;
    min-height: 0;
    opacity: 0;
    overflow: hidden;
    visibility: hidden;
    animation: loading-wait-reveal 240ms ease-out 10s forwards;
  }

  /**
   * ボタンの文字の左で、1 秒から幅を開いて出す。それまではボタンの gap（0.5rem）の分も負の margin で打ち消し、文字を動かさない
   */
  .loading-wait-inline {
    overflow: hidden;
    animation: loading-wait-inline 300ms cubic-bezier(0.4, 0, 1, 1) 1s both;
  }

  @keyframes loading-wait-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes loading-wait-out {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }

  @keyframes loading-wait-float {
    0%,
    100% {
      translate: 0 0;
    }
    50% {
      translate: 0 -10px;
    }
  }

  @keyframes loading-wait-dot {
    0%,
    100% {
      opacity: 0.25;
      scale: 0.75;
    }
    35% {
      box-shadow: 0 0 8px color-mix(in srgb, currentColor 80%, transparent);
      opacity: 1;
      scale: 1;
    }
  }

  @keyframes loading-wait-reveal {
    from {
      max-height: 2.75rem;
      min-height: 2.75rem;
      opacity: 0;
      visibility: visible;
    }
    to {
      max-height: 2.75rem;
      min-height: 2.75rem;
      opacity: 1;
      visibility: visible;
    }
  }

  @keyframes loading-wait-inline {
    from {
      margin-inline-end: -0.5rem;
      opacity: 0;
      width: 0;
    }
    to {
      margin-inline-end: 0;
      opacity: 1;
      width: 1.625rem;
    }
  }

  /**
   * 動きを減らす設定では、浮き沈みと点の明滅を止め（点は灯したまま）、出し方は 0.16 秒の不透明度だけにする
   */
  @media (prefers-reduced-motion: reduce) {
    .loading-wait {
      animation: loading-wait-in 160ms linear 1s both;
    }

    .loading-wait-yield {
      animation: loading-wait-out 160ms linear 1s both;
    }

    .loading-wait-float,
    .loading-wait-dot {
      animation: none;
    }

    .loading-wait-dot {
      opacity: 0.6;
    }

    .loading-wait-reload {
      animation: loading-wait-reveal 160ms linear 10s forwards;
    }

    .loading-wait-inline {
      animation: loading-wait-inline 160ms linear 1s both;
    }
  }
```

### 各 `loading.tsx`

- `(with-nav)/(home)/loading.tsx`：`main` に `relative`。`<LoadingWait className="lg:hidden" placement="card" position="upper" variant="lumi" />`。ボードの場所の `Panel` に `relative`、3 つの骨組みに `loading-wait-yield`、`<LoadingWait className="max-lg:hidden" placement="spot" variant="lumi" />`
- `(with-nav)/passages/(list)/loading.tsx`・`(with-nav)/vocabulary/loading.tsx`・`(with-nav)/progress/(overview)/loading.tsx`・`(with-nav)/progress/history/loading.tsx`：`main` に `relative`。`<LoadingWait placement="card" position="upper" variant="lumi" />`
- `(with-nav)/passages/[id]/loading.tsx`（`random` は再 export）：骨組みのカードに `relative`。`<LoadingWait placement="card" variant="lights" />`
- `attempts/[id]/result/loading.tsx`：外枠に `relative`。`<LoadingWait label="結果を読み込んでいます" placement="card" position="upper" variant="lumi" />`

### `apps/web/src/app/vocabulary/session/loading.tsx`（新規）

```tsx
import { LoadingWait } from "@/components/ui/LoadingWait"
import { LoadingStatus, Skeleton } from "@/components/ui/Skeleton"

export default function VocabularySessionLoading() {
  return (
    <div className="flex min-h-dvh flex-col">
      <LoadingStatus />
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 sm:px-4">
        <div className="flex w-24 px-2">
          <Skeleton className="h-5 w-14" />
        </div>
        <Skeleton className="mx-auto h-5 w-12" />
        <div className="flex w-24 justify-end">
          <Skeleton className="size-7" radius="full" />
        </div>
      </div>
      <main className="flex flex-1 flex-col justify-center px-4 py-8 sm:py-12">
        <div className="relative mx-auto w-full max-w-[560px]">
          <Skeleton className="h-[440px] w-full sm:h-[380px]" radius="xl" />
          <div className="mt-14 flex h-24 flex-col items-center">
            <Skeleton className="h-11 w-44" radius="control" />
            <Skeleton className="mt-3 h-4 w-60" />
          </div>
          <LoadingWait label="カードを用意しています" placement="card" variant="lights" />
        </div>
      </main>
    </div>
  )
}
```

### `apps/web/src/app/mock/loading-wait/page.tsx`（新規）

```tsx
import type { Metadata } from "next"

import { LoadingWaitPreview } from "./LoadingWaitPreview"

export const metadata: Metadata = {
  title: "読み込み中の待ち",
}

export default function LoadingWaitPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">読み込み中の待ち</h1>
      <p className="mt-1 text-sm text-fg-muted">開いてから 1 秒でルミ（または明かりの点）、5 秒で文が替わり、10 秒で「もう一度読み込む」が出ます。</p>
      <LoadingWaitPreview />
    </main>
  )
}
```

### `apps/web/src/app/mock/loading-wait/LoadingWaitPreview.tsx`（新規）

```tsx
"use client"

import { useState } from "react"

import { Button } from "@/components/ui/Button"
import { LoadingWait } from "@/components/ui/LoadingWait"
import { Skeleton } from "@/components/ui/Skeleton"

function SkeletonBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex h-72 flex-col gap-3 rounded-xl border border-line bg-surface p-6">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="mt-auto h-11 w-44" radius="control" />
      {children}
    </div>
  )
}

export function LoadingWaitPreview() {
  const [round, setRound] = useState(0)

  return (
    <>
      <Button className="mt-4" variant="secondary" onClick={() => setRound(current => current + 1)}>最初から</Button>
      <div key={round} className="mt-6 grid gap-6 md:grid-cols-3">
        <section>
          <h2 className="mb-2 text-sm font-semibold text-fg">ルミ（札で重ねる）</h2>
          <SkeletonBox>
            <LoadingWait placement="card" variant="lumi" />
          </SkeletonBox>
        </section>
        <section>
          <h2 className="mb-2 text-sm font-semibold text-fg">ルミ（ルミの場所）</h2>
          <div className="relative flex h-72 flex-col items-center justify-center gap-4 rounded-xl border border-line bg-surface">
            <Skeleton className="loading-wait-yield size-24" radius="full" />
            <Skeleton className="loading-wait-yield h-5 w-56" />
            <LoadingWait placement="spot" variant="lumi" />
          </div>
        </section>
        <section>
          <h2 className="mb-2 text-sm font-semibold text-fg">明かりの点（キャラクターを出さない画面）</h2>
          <SkeletonBox>
            <LoadingWait placement="card" variant="lights" />
          </SkeletonBox>
        </section>
        <section className="md:col-span-3">
          <h2 className="mb-2 text-sm font-semibold text-fg">送信中のボタン</h2>
          <div className="flex flex-wrap items-start gap-4">
            <Button isBusy size="lg">開始しています…</Button>
            <Button isBusy variant="secondary">保存しています…</Button>
          </div>
        </section>
      </div>
    </>
  )
}
```

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `test/components/ui/LoadingWait.test.tsx`（新規） | 正常系 5：`lumi` は `fly` の動く版と静止画を飾りとして出す／`lights` はルミを出さない／見える文は読み上げない・`label` で替わる／5 秒と 10 秒で読み上げの文が替わる（偽のタイマー）／「もう一度読み込む」は `href=""` のリンク |
| `test/app/loading-skeletons.test.tsx` | 9 画面（単語帳の 1 回分を足す）で、最初は「読み込んでいます」を 1 回だけ読み上げる／待ちの表示と「もう一度読み込む」を置く。ルミを出す 6 画面は `fly` を出し、キャラクターを出さない 3 画面（開始確認・続きからの行き先・単語帳の 1 回分）はルミを出さない |
| `test/components/ui/Button.test.tsx` | 送信中は文字の左に読み上げない明かりの点（3 つ）を置く／送信中でなければ置かない |
| `test/scripts/lumi-motion/lumi-svg-files.test.ts` | `fly` の静止画と動く版がそろい、部品・`id`・重さが決まりどおり（今のテストがそのまま 12 ポーズで流れる） |

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

壊して確かめること：

| 壊し方 | 落ちるテスト |
| --- | --- |
| `LoadingWait` の `pose="fly"` を `"idle"` にする | 6 画面の「待ちの表示にルミ（fly）を出す」と `LoadingWait` の `lumi` の 7 件 |
| `LoadingWaitAnnouncer` の 5 秒を 6 秒にする | 「5 秒と 10 秒で読み上げの文を替える」 |
| `Button` の `LightDots` を外す | 「送信中は文字の左に、読み上げない明かりの点を置く」 |
| 単語帳の 1 回分の骨組みから `LoadingWait` を外す | 「単語帳の 1 回分 は、1 秒から重ねる待ちの表示…」 |
| 開始確認の `variant` を `lumi` にする | 開始確認・続きからの行き先の「…ルミを出さない」 |

### D3 のシナリオ

`DEV_API_DELAY_MS` で API を遅らせた dev サーバで確かめる。

| シナリオ | ユーザー | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（ホームへ移る、2.5 秒） | bob | 読解の一覧からナビの「ホーム」 | 骨組みがすぐ出て、1 秒からルミが飛ぶ。1280px はボードの場所、375px は本文の上の札 |
| 正常（読解の一覧へ移る、2.5 秒） | alice | 単語帳からナビの「読解」 | 札のルミ |
| 正常（単語帳の「はじめる」、2.5 秒） | alice | 単語帳のトップで「はじめる」 | 押した直後に 1 回分の骨組みが出て、1 秒から明かりの点と「カードを用意しています」。骨組みのカードとボタンの上端が読み込み後と同じ |
| 正常（開始確認の「開始する」、2.5 秒） | alice | 開始確認で「開始する」（または「再開する」） | ボタンが「〜しています…」になり、1 秒から文字の左に点が灯る |
| 境界（0.9 秒） | bob | ホームへ移る | 中身が来るまでルミが見えない（不透明度 0 のまま消える） |
| 境界（長い待ち） | ― | `/mock/loading-wait` | 5 秒で文が替わり、10 秒で「もう一度読み込む」が出て Tab で移れる（10 秒より前は移れない） |
| 境界（動きを減らす設定） | 同上 | Chrome を `--force-prefers-reduced-motion` で起動 | ルミは `fly` の静止画、浮き沈みと点の明滅が止まり、点は灯ったまま。出し方は 0.16 秒の不透明度 |

データの戻し方：開始確認の「開始する」で挑戦が 1 つ始まる。dev の DB を main の DB から写し直せば戻る。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 通信を 2.5 秒遅らせて 1 秒でルミ（または点）が出る・0.9 秒では出ない | D3 の「正常」と「境界（0.9 秒）」 |
| 13 秒相当の待ちで文が替わり「もう一度読み込む」が出る | `/mock/loading-wait`（5 秒・10 秒の画像と録画）と `LoadingWait.test.tsx` |
| 単語帳の「はじめる」で押した直後に骨組みが出る | D3 と、骨組みと読み込み後のカード・ボタンの上端の差 |
| 開始確認の「開始する」で 1 秒からボタンに点が灯る | D3 |
| 骨組みの高さが変わらず、出ても中身の位置がずれない（C10） | 重ねる表示は `position: absolute`。読み込み後の CLS |
| D4：通常と reduced motion（Chrome の force の設定）、375px と 1280px の録画 | `docs/screenshots/web-loading-wait/` |
| H：待っている間に不安にならないか | PR の動作確認のコメントの「利用者の視点」 |
| C11（ホーム・読解の一覧の読み込みを変える） | 本番のビルドの Lighthouse を main と 3 回ずつ |

## 次の step での利用

- **M2-5（ボード）**：ボードの骨組みの現在地のマスの高さに、ルミの場所の丸（`loading-wait-yield`）と `placement="spot"` の `LoadingWait` を置く。1024px 未満の札（`lg:hidden`）は、ボードがファーストビューに入るなら外す
- **M2-7（結果・完了の区画）**：結果の骨組みに完了の区画の形（ルミの場所の丸）を入れ、今の札を `placement="spot"` に替える
- **M3（文法）**：章の一覧・章のトップ・節の `loading.tsx` に札のルミ、確認問題の答え合わせ・節の完了・章末テストの採点のボタンは `Button` の `isBusy` で点が灯る
- **M1-9e（取得の時間の上限）**：上限でエラーの画面に替わるので、「もう一度読み込む」の 10 秒より後の待ちは上限まで
- **意図的に省いたもの**：完了の区画と取り直しの失敗の知らせ（デザイナの試作の差分に入っていたもの。M2-7・M1-9c）、ホームの「続きから」を問題の id へのリンクにすること（M4-1）
