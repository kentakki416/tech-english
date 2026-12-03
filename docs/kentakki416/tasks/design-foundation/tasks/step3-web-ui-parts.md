# step3: 共通の UI 部品を作る（M1-3）

画面ごとにクラスを並べて書いているボタンなどを `components/ui/` の部品にし、既存の画面の主要ボタン・副ボタン・危険のボタンを部品に置き換える。以後の画面（ナビ・ホーム・ボード・文法）はこの部品で作り、見た目をそろえる。部品の見た目は [design-system.md の「部品の見た目」](../../../relaunch/design/design-system.md#部品の見た目)。

部品は step2（M1-2）の最初のコミット（c1）で入るトークンで書く。そのため **branch は step2 の c1 から切り、PR は step2 のマージの後に出す**（[README の「M1-2 と M1-3 の分け方」](../README.md#m1-2-と-m1-3-の分け方)）。チップ・セグメント・難易度の札・バーは部品を作るだけで、既存の画面の置き換えは画面を作り直す step（M4-2 など）で行う。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [部品の props](#部品の-props)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
  - [部品](#部品)
  - [lint とトークン](#lint-とトークン)
  - [部品の一覧の画面](#部品の一覧の画面)
  - [既存の画面の置き換え](#既存の画面の置き換え)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面

| Route | 概要 |
| --- | --- |
| `/mock/ui`（新規） | 部品の一覧。開発のときだけ開ける（`proxy.ts` の `/mock` と同じ扱い） |
| ボタンを置き換える画面 | マイページ・問題一覧・開始確認・解答（上部バー・設問のシート・一時停止・提出の確認・期限切れ・読み上げのバー）・結果・学習履歴・単語帳のトップ・1 回分・ふりかえり・設定・アカウント削除・削除の完了 |

### 呼び出す API

なし。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/components/ui/Button.tsx`（新規） | `Button`・`ButtonLink` |
| `apps/web/src/components/ui/button-class-name.ts`（新規） | `buildButtonClassName` と型（`ButtonSize`・`ButtonVariant`・`ButtonStyle`） |
| `apps/web/src/components/ui/IconButton.tsx`（新規） | アイコンのボタン |
| `apps/web/src/components/ui/Chip.tsx`（新規） | チップ |
| `apps/web/src/components/ui/SegmentedControl.tsx`（新規） | セグメント |
| `apps/web/src/components/ui/Panel.tsx`（新規） | パネル |
| `apps/web/src/components/ui/DifficultyBadge.tsx`（新規） | 難易度の札 |
| `apps/web/src/components/ui/ProgressBar.tsx`（新規） | 進み具合のバー |
| `apps/web/src/components/ui/progress-percent.ts`（新規） | `convertProgressToPercent` |
| `apps/web/src/components/ui/SubmitButton.tsx` | 見た目を `buildButtonClassName` に。送信中は `isBusy` の見た目 |
| `apps/web/src/components/ui/Keycap.tsx` | ボタンの中のキーの表示（`isInButton`）を足す |
| `apps/web/src/libs/class-names.ts`（新規） | `defineClassNames` |
| `apps/web/eslint.config.mjs` | `settings.tailwindcss.callees` に `defineClassNames` を足す |
| `apps/web/src/app/globals.css` | `@theme` に `--color-shine` の 1 行を足す |
| `apps/web/src/app/mock/ui/page.tsx`・`UiCatalog.tsx`（新規） | 部品の一覧 |
| [既存の画面の置き換え](#既存の画面の置き換え) の 20 ファイル | ボタンの要素だけを部品にする |
| `apps/web/test/components/ui/` の 10 ファイル（新規） | 部品の `*.test.tsx` 8 つと、純関数の `button-class-name.test.ts`・`progress-percent.test.ts` |
| `apps/web/package.json` | devDependencies に `@testing-library/user-event` を足す |
| `docs/screenshots/web-ui-parts/` | before / after、部品の一覧、ホバー・押下・フォーカス |

`app/layout.tsx` は触らない。`app/globals.css` は step2 の持ち分で、この step は `--color-shine` の 1 行だけを足す。

## 参考モック

| 部品 | モック | 反映すべき要素 |
| --- | --- | --- |
| ボタン | `docs/kentakki416/relaunch/design/prototypes/index.html` の「ボタン」（`.btn`・`.btn-primary` など） | 高さ・角丸・下の厚み・押すと沈む・フォーカスの輪の隙間・キーの表示・カーソル（pointer） |
| 難易度の札・バッジ | 同「部品」（`.badge`・`.level`・`.bars`） | 棒 3 本・高さ 24px。地は試作の 14% ではなく 10%（D19） |
| 進み具合のバー | 同（`.progress`） | 溝の内側の影・光の筋・600ms |
| セグメント | 同（`.segmented`） | 溝 `canvas`・選んだ項目 `overlay` と下 2px・選んでいない項目の太さ 500 |
| 入力・トグル | 同 | この step では部品にしない（入力は step2 で色だけ直した） |

モックとの違い：試作の主要ボタンの下の黄緑の光（`0 10px 24px -10px`）は付けない（design-system の「影を使うのは 3 つだけ」）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M1-2）の c1 | `primary-deep`・`overlay`・`line-control`・`on-wrong`・`wrong-deep`・`level-*`・`rounded-control`・`rounded-card`・`shadow-card`・`ease-out-soft` | c1 から branch を切る。PR は step2 のマージ後 |
| M1-4（#160、マージ済み） | vitest と Testing Library | 前提 |
| #162（D14、マージ済み） | web の `tailwindcss/no-custom-classname` が error | 部品の定数のクラスも `defineClassNames` で lint に調べさせる |

## 処理フロー

```mermaid
flowchart TD
    before["main で before を撮る"] --> branch["step2 の c1 から feat/web-ui-parts を切る"]
    branch --> parts["部品を作る（7 つ）とテスト"]
    parts --> catalog["/mock/ui に並べ、ホバー・フォーカス・無効を確かめる"]
    catalog --> replace["既存の画面のボタンを置き換える（20 ファイル）"]
    replace --> wait{"step2 がマージ済み"}
    wait -- いいえ --> draft["step2 の branch を base に draft"]
    draft --> wait
    wait -- はい --> takeMain["main を merge で取り込む（重なる 6 ファイルを確かめる）"]
    takeMain --> grep{"主要ボタンの直書きが<br/>components/ui の外に無い"}
    grep -- いいえ --> replace
    grep -- はい --> pr["after を撮って PR"]
```

### 処理の流れ

1. main で before を撮る（置き換える画面。[動作確認](#動作確認) の一覧）
2. step2 の c1 から `feat/web-ui-parts` を切る
3. `button-class-name.ts`（`buildButtonClassName`）・`Button.tsx`（`Button`・`ButtonLink`）・`IconButton.tsx`・`Chip.tsx`・`SegmentedControl.tsx`・`Panel.tsx`・`DifficultyBadge.tsx`・`progress-percent.ts`・`ProgressBar.tsx` を作り、`SubmitButton.tsx` を部品の見た目にし、`Keycap.tsx` に `isInButton` を足す。定数のクラスは `defineClassNames` で包む
4. 部品ごとの `*.test.tsx` と、純関数（`buildButtonClassName`・`convertProgressToPercent`）の `*.test.ts` を書く
5. `/mock/ui` に部品を並べ、ホバー・押下・フォーカス・無効を画面で確かめる
6. 既存の画面のボタンの要素を部品に置き換える（[既存の画面の置き換え](#既存の画面の置き換え)）
7. step2 がマージされたら main を merge で取り込み、PR を出す（まだなら step2 の branch を base にした draft にしておく。force push を使わないので rebase しない）
8. 完了条件の grep で、主要ボタンの直書きが `components/ui/` と `/mock` の外に無いことを確かめる（残っていれば 6 に戻る）

## 部品の props

| 部品 | props | 要素 |
| --- | --- | --- |
| `Button` | `button` の props（`className` を除く）、`variant`（既定 `primary`）、`size`（既定 `md`）、`isBlock`、`isBusy`、`disabled`、`type`（既定 `button`） | `<button>` |
| `ButtonLink` | `Link` の props、`variant`、`size`、`isBlock` | `<a>`（`next/link`） |
| `buildButtonClassName` | `{ isBlock, isBusy, isDisabled, size, variant }` | クラスの文字列 |
| `SubmitButton` | `Button` の props（`type`・`isBusy` を除く）と `pendingLabel` | `Button` に `type="submit"` を渡す。`useFormStatus` の pending を `isBusy` にする |
| `IconButton` | `button` の props、`label`（必須。`aria-label` と `title`）、`variant`（`ghost` / `primary`、既定 `ghost`）、`size`（`sm` 32px / `md` 44px、既定 `md`） | `<button>` |
| `Chip` | `button` の props、`isSelected` | `<button aria-pressed>`。選んだときは ✓ を出す |
| `SegmentedControl` | `label`・`options`（`{ label, value }[]`）・`value`・`onChange` | `role="group"` の中の `<button aria-pressed>` |
| `Panel` | `section` の props（`className`・`ref` を除く。`aria-labelledby`・`id` など）、`as`（`section` / `div` / `aside`、既定 `section`）・`className` | 指定の要素 |
| `DifficultyBadge` | `level`（1〜3）・`label` | `<span>` |
| `ProgressBar` | `label`（読み上げ）・`value`（0〜1）・`size`（既定 `md`）・`className`（余白だけ） | `role="progressbar"` |
| `Keycap` | `children`・`isInButton`（既定 `false`） | `<kbd>` |
| `defineClassNames` | クラスの文字列、または値がクラスの文字列のオブジェクト | 受け取った値をそのまま返す |

## 設計方針

- **ボタンの厚みは CSS 変数 `--lip`（大きさで 3 / 4 / 5px）と `--lip-color`（種類で色）の 2 つで作る**。`shadow-[0_var(--lip)_0_var(--lip-color)]`・`mb-(--lip)`・`active:translate-y-(--lip)` の 1 組で、全部の組み合わせを書ける。厚みの分だけ下に余白を取り、押して沈んでも周りが動かない（design-system の「ボタン」）。デザインシステムの `shadow-lip-primary`（4px 固定）を大きさごとに増やすと、トークンが 6 つになるので使わない
- **同じ CSS の性質を決めるクラスを 2 つ付けない**。Tailwind は後に書いたクラスではなく、生成した CSS の中の順で勝つ。そこで種類・大きさ・無効・送信中の組から、重ならないクラスを `buildButtonClassName` の 1 か所で選ぶ。呼び出し側の `className` には余白・幅・並びのクラスだけを渡し、`display`・色・高さを渡さない（例：PC だけ出すボタンは、`hidden lg:inline-flex` を渡さずに外側の要素で隠す）
- **無効は `disabled:` の変種ではなく、描くときに決める**。`<a>` には `:disabled` が効かないので、押せないリンクは `<Button disabled>` にする。送信中は「使えない」ではなく「待っている」なので、`isBusy` で種類の色のまま `cursor-wait` にし、`disabled` と `aria-busy` を付け、文言を送信中の文言にする。地は薄くしない。送信中で `disabled` の付いたボタンの文字にも C6 を当て（D28）、薄くすると文字が後ろの地と混ざって 4.5:1 を切る（危険の朱は opacity 0.7 で 3.3:1）。`SubmitButton` は `Button` に `isBusy={pending}` と `type="submit"` を渡して組み立て、送信中・無効の扱いを `Button` の 1 か所に持つ（`formAction`・`name`・`value`・`aria-*` もそのまま渡る）
- **押せる部品には `cursor-pointer` を付ける**。Tailwind v4 の preflight は v3 と違ってボタンに `cursor: pointer` を付けず、ブラウザの既定の矢印になる（試作は pointer）。無効は `cursor-not-allowed`、送信中は `cursor-wait`
- **押せる範囲は 44px 四方**（C5）。見た目が小さい sm は、`before:` の透明な広がりで押せる範囲を広げる。ボタン sm（34px）は上下 5px、アイコンのボタン sm（32px）は四方 6px、セグメントの項目（32px）は上下 6px。チップ（32px）は `before` が枠（1px）の内側から測られるので、枠の分も足して上下 7px・左右 1px にし、幅の下限を `min-w-11` にする。sm は PC の詰まったバー（解答・結果の上部バー）だけに使い、375px で出す所は md 以上にする
- **フォーカスは `outline` で出し、`outline-none` と一緒に使わない**。輪は `focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus`（アイコン・チップ・セグメントは隙間 2px）。design-system のとおりで、黄緑のボタンの上でも隙間で輪が見える。今の `focus-visible:ring-focus/60` は置き換えた要素からだけ消える
  - Tailwind v4 の `outline-none` は `outline-style: none` に加えて `--tw-outline-style: none` にし、`focus-visible:outline-2` の `outline-style: var(--tw-outline-style)` まで none にするので、輪が出ない（生成した CSS で確かめた）。`outline-hidden` も `--tw-outline-style` を none にするので、代わりにならない。ブラウザの既定の輪は `:focus-visible` のときだけ出て、`focus-visible:outline-*` が上書きするので、消すためのクラスは要らない。輪を outline ではなく枠と `ring` で出す入力欄は、既定の輪と二重にならないよう `outline-none` を付けてよい（`focus-visible:outline-*` と一緒に使わなければ輪は消えない）。後の step の設計書のコード例もこれに合わせる
  - `transition` に `outline-color` を含めない。`transition-colors` は `outline-color` も含み、輪が文字の色から遅れて変わる。`transition-[color,background-color]` のように性質を挙げる
- **選んだ状態・難易度を色だけで伝えない**（C6）。チップは選んだときに ✓ を出し、セグメントは選んだ項目を太字と下 2px の厚みで示し、難易度の札は色・棒の本数・ラベルで示す
- **視差効果を減らす設定では、沈むのを動きにしない**（C8）。ボタンは `motion-reduce:transition-[color,background-color]` で `translate` と `box-shadow` を transition から外し、押した瞬間に切り替える。厚みの無いアイコンのボタンは、押している間に地の色を変えて（`active:bg-*`）押した手応えを返す
- **部品は `"use client"` を付けない**。Server Component の画面からも使えるようにする。状態を持つチップ・セグメントも、状態は呼び出し側が持つ（部品は `aria-pressed` と `onClick` だけ）
- **定数に置いたクラスは `defineClassNames` で包む**（D26 (1) で web の規約）。`tailwindcss/no-custom-classname` は `className` と `settings.tailwindcss.callees` の関数の引数しか調べないので、ただの定数の中の打ち間違いを止められない。`defineClassNames` は受け取った値をそのまま返し、`callees` に登録して中を調べさせる。`buildButtonClassName` を `callees` に足すと、定数の中は見ないまま、引数の `variant: "primary"` をクラスとみなして error になるので足さない
- **進み具合のバーの光の筋（白 45%）はトークン `--color-shine` にする**（D26 (2)）。D18 (3) で `@theme` に `--color-*: initial;` を足すと `bg-white` が無くなり、任意値の色（`bg-[rgb(...)]`）は C3 の grep（`#` と `amber`）にも掛からないため
- **純関数は部品のファイルから分ける**（`button-class-name.ts`・`progress-percent.ts`）。`apps/web/CLAUDE.md` の「純関数は `*.test.ts`（node）、コンポーネントは `*.test.tsx`（jsdom）」に合わせ、テストのファイルと名前で 1 対 1 にし、`forTesting` を使わない（step2 の `timer-phase.ts` と同じ形）
- **ボタンの中のキーの表示は `<Keycap isInButton>`**。地を持たず、ボタンの文字の色の 50% の枠で描く。地のある `Keycap` は副ボタンの地（`raised`）に溶けて見えない。地のある形は、解答の画面の下の帯など、ボタンの外で使う
- **難易度の札は `level` と `label` を受け、値の集合を知らない**。読解（Easy / Normal / Hard）と文法（基礎 / 中級、M3-3）の両方で使うため。`components/ui/` から `components/features/` を読まない
- **`/mock/ui` に、ホバー・フォーカスを静的に見せるための props を部品に足さない**。本番の部品に見本の都合が入るため。一覧には種類・大きさ・無効・送信中を並べ、ホバー・押下・フォーカスは画面で触って確かめ、Playwright でホバーと Tab の状態を撮って PR に載せる
- **置き換えるのはボタンの要素だけ**。周りのレイアウトと文言は変えない（文言は M1-7 などの画面の step で直す）。例外は結果の上部バーの並びで、`items-center` を `items-start` にする（厚みの無い控えめのボタンと、厚みのあるボタンの面の上端をそろえる）。ボタンの見た目は変わる（厚み・角丸 12px・太字・高さ 44px）ので、PR に「変わる理由：デザインシステムのボタン」と書く
- 単語帳の「まだ」は、今は朱の枠だが副ボタンにする。覚えていないのは誤りではないので、不正解・エラーの色（`wrong`）を使わない
- **テストは部品ごとに置く**。役割と名前・キーボード（Tab・Enter・Space）・無効と送信中・色以外の印（`aria-pressed` と ✓）を確かめる。キーボードの操作に `@testing-library/user-event` を使う。`buildButtonClassName` のテストはトークンの名前を見ず、同じ接頭辞のクラスの数と組だけを比べる（トークンを置き換えるたびに壊れないように）

## 対応内容

### 部品

#### `apps/web/src/components/ui/button-class-name.ts`（新規）

```ts
import { defineClassNames } from "@/libs/class-names"

export type ButtonSize = "lg" | "md" | "sm"

export type ButtonVariant = "danger" | "ghost" | "primary" | "secondary"

export type ButtonStyle = {
  isBlock?: boolean
  isBusy?: boolean
  isDisabled?: boolean
  size?: ButtonSize
  variant?: ButtonVariant
}

/**
 * `outline-none` は付けない。Tailwind v4 の `outline-none` は `--tw-outline-style` を none にし、`focus-visible:outline-2` の輪まで消すため。
 * 視差効果を減らす設定では、沈むのを動き（transition）にせず、押した瞬間に切り替える
 */
const BASE_CLASS = defineClassNames("relative inline-flex items-center justify-center gap-2 font-bold tracking-[0.02em] whitespace-nowrap select-none transition-[translate,box-shadow,background-color] duration-[80ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus motion-reduce:transition-[color,background-color]")

/**
 * sm は見た目が 34px なので、透明な広がり（before）で押せる範囲を上下 5px ずつ足して 44px にする
 */
const SIZE_CLASS: Record<ButtonSize, string> = defineClassNames({
  lg: "h-[54px] rounded-control px-7 text-[17px] [--lip:5px]",
  md: "h-11 rounded-control px-5 text-[15px] [--lip:4px]",
  sm: "h-[34px] rounded-[10px] px-3.5 text-[13px] [--lip:3px] before:absolute before:inset-x-0 before:inset-y-[-5px]",
})

/**
 * 厚みの分だけ下に余白を取り、押して沈んでも周りの要素を動かさない
 */
const LIP_CLASS = defineClassNames("mb-(--lip) shadow-[0_var(--lip)_0_var(--lip-color)]")

const PRESS_CLASS = defineClassNames("cursor-pointer active:translate-y-(--lip) active:shadow-none")

const VARIANT_CLASS: Record<ButtonVariant, string> = defineClassNames({
  danger: `${LIP_CLASS} ${PRESS_CLASS} bg-wrong text-on-wrong [--lip-color:var(--color-wrong-deep)] hover:brightness-110`,
  ghost: "cursor-pointer bg-transparent text-fg-muted hover:bg-raised hover:text-fg",
  primary: `${LIP_CLASS} ${PRESS_CLASS} bg-primary text-on-primary [--lip-color:var(--color-primary-deep)] hover:bg-primary-bright`,
  secondary: `${LIP_CLASS} ${PRESS_CLASS} bg-raised text-fg inset-ring-2 inset-ring-line-strong [--lip-color:var(--color-line-strong)] hover:bg-overlay`,
})

/**
 * 送信中は「使えない」ではなく「待っている」なので、種類の色のまま出す。送信中の文言を読めるように薄くしない。
 * 薄くすると文字が後ろの地と混ざり、危険の朱は opacity 0.7 で 3.3:1 と、4.5:1 を切るため
 */
const BUSY_VARIANT_CLASS: Record<ButtonVariant, string> = defineClassNames({
  danger: `${LIP_CLASS} cursor-wait bg-wrong text-on-wrong [--lip-color:var(--color-wrong-deep)]`,
  ghost: "cursor-wait bg-transparent text-fg-muted",
  primary: `${LIP_CLASS} cursor-wait bg-primary text-on-primary [--lip-color:var(--color-primary-deep)]`,
  secondary: `${LIP_CLASS} cursor-wait bg-raised text-fg inset-ring-2 inset-ring-line-strong [--lip-color:var(--color-line-strong)]`,
})

const DISABLED_LIPPED_CLASS = defineClassNames(`${LIP_CLASS} cursor-not-allowed bg-raised text-fg-faint [--lip-color:var(--color-line)]`)

const DISABLED_GHOST_CLASS = defineClassNames("cursor-not-allowed bg-transparent text-fg-faint")

/**
 * 無効は `disabled:` の変種で書かず、ここで種類の色と入れ替える。`bg-raised` と `bg-primary` のように同じ性質のクラスを
 * 2 つ付けると、勝つのは CSS の中の順で決まり、書いた順にならないため
 */
const resolveStateClass = (variant: ButtonVariant, isBusy: boolean, isDisabled: boolean): string => {
  if (isBusy) return BUSY_VARIANT_CLASS[variant]
  if (!isDisabled) return VARIANT_CLASS[variant]
  return variant === "ghost" ? DISABLED_GHOST_CLASS : DISABLED_LIPPED_CLASS
}

export const buildButtonClassName = ({
  isBlock = false,
  isBusy = false,
  isDisabled = false,
  size = "md",
  variant = "primary",
}: ButtonStyle = {}): string =>
  [BASE_CLASS, SIZE_CLASS[size], resolveStateClass(variant, isBusy, isDisabled), isBlock ? "w-full" : ""].filter(Boolean).join(" ")
```

#### `apps/web/src/components/ui/Button.tsx`（新規）

```tsx
import Link from "next/link"
import type { ComponentProps } from "react"

import { buildButtonClassName, type ButtonStyle } from "./button-class-name"

type ButtonProps = Omit<ComponentProps<"button">, "className" | "disabled"> & Omit<ButtonStyle, "isDisabled"> & {
  /**
   * 余白・幅・並びのクラスだけを渡す。表示・色・高さは buildButtonClassName のクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
  disabled?: boolean
}

/**
 * type の既定は button（form の中に置いても、押しただけで送信しない）
 */
export function Button({ className = "", disabled = false, isBlock, isBusy = false, size, type = "button", variant, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      aria-busy={isBusy || undefined}
      className={`${buildButtonClassName({ isBlock, isBusy, isDisabled: disabled, size, variant })} ${className}`}
      disabled={disabled || isBusy}
      type={type}
    />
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

#### `apps/web/src/components/ui/SubmitButton.tsx`

今のコメント（form の外に置くと pending が常に false）は残し、`Button` で組み立てる。既定の `className`（`bg-blue-600` など）は消し、`type`・`isBusy` 以外の `Button` の props を受ける（無効は `Button` と同じ `disabled`）。

```tsx
"use client"

import type { ComponentProps, ReactNode } from "react"
import { useFormStatus } from "react-dom"

import { Button } from "./Button"

type SubmitButtonProps = Omit<ComponentProps<typeof Button>, "isBusy" | "type"> & {
  pendingLabel?: ReactNode
}

/**
 * <form> の子孫として描画する。form の外に置くと、useFormStatus の pending が常に false になる
 */
export function SubmitButton({ children, pendingLabel = "送信中...", ...props }: SubmitButtonProps) {
  const { pending } = useFormStatus()
  return (
    <Button {...props} isBusy={pending} type="submit">
      {pending ? pendingLabel : children}
    </Button>
  )
}
```

#### `apps/web/src/components/ui/IconButton.tsx`（新規）

```tsx
import type { ComponentProps, ReactNode } from "react"

import { defineClassNames } from "@/libs/class-names"

type IconButtonSize = "md" | "sm"

type IconButtonVariant = "ghost" | "primary"

/**
 * sm は見た目が 32px なので、透明な広がり（before）で押せる範囲を 44px にする
 */
const SIZE_CLASS: Record<IconButtonSize, string> = defineClassNames({
  md: "size-11",
  sm: "size-8 before:absolute before:-inset-1.5",
})

/**
 * 丸いので厚みを付けず、押している間は地の色を変える（沈む動きが無いので、視差効果を減らす設定でもそのまま）
 */
const VARIANT_CLASS: Record<IconButtonVariant, string> = defineClassNames({
  ghost: "text-fg-muted hover:bg-raised hover:text-fg active:bg-overlay",
  primary: "bg-primary text-on-primary hover:bg-primary-bright active:bg-primary-deep",
})

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children" | "className" | "title"> & {
  children: ReactNode
  /**
   * Button の className と同じ（余白・並びだけ）
   */
  className?: string
  /**
   * 読み上げの名前とツールチップ。アイコンだけでは何のボタンか読み上げられないので必須
   */
  label: string
  size?: IconButtonSize
  variant?: IconButtonVariant
}

export function IconButton({ children, className = "", label, size = "md", type = "button", variant = "ghost", ...props }: IconButtonProps) {
  return (
    <button
      {...props}
      aria-label={label}
      className={`relative grid shrink-0 cursor-pointer place-items-center rounded-full transition-[color,background-color] duration-[160ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-50 ${SIZE_CLASS[size]} ${VARIANT_CLASS[variant]} ${className}`}
      title={label}
      type={type}
    >
      {children}
    </button>
  )
}
```

`ref`（React 19 は props として渡る）と `aria-expanded` などの属性は、`...props` でそのまま `<button>` に渡る。

#### `apps/web/src/components/ui/Chip.tsx`（新規）

```tsx
import type { ComponentProps } from "react"

type ChipProps = Omit<ComponentProps<"button">, "aria-pressed" | "className"> & {
  /**
   * Button の className と同じ（余白・並びだけ）
   */
  className?: string
  isSelected: boolean
}

/**
 * 選んだときは色に加えて ✓ を出し、色だけで伝えない。
 * 見た目は高さ 32px なので、透明な広がり（before）で押せる範囲を 44px にする。before は枠（1px）の内側から測るので、枠の分も広げる。
 * transition に outline-color を含めない（フォーカスの輪が文字の色から遅れて変わるため）
 */
export function Chip({ children, className = "", isSelected, type = "button", ...props }: ChipProps) {
  return (
    <button
      {...props}
      aria-pressed={isSelected}
      className={`relative inline-flex h-8 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 text-xs transition-[color,background-color,border-color] duration-[160ms] before:absolute before:-inset-x-px before:inset-y-[-7px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-50 ${
        isSelected ? "border-primary/60 bg-primary-wash text-primary" : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
      } ${className}`}
      type={type}
    >
      {isSelected && (
        <svg aria-hidden className="size-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path d="M5 12l5 5 9-11" /></svg>
      )}
      {children}
    </button>
  )
}
```

#### `apps/web/src/components/ui/SegmentedControl.tsx`（新規）

```tsx
type SegmentedOption<T extends string> = {
  label: string
  value: T
}

/**
 * 2〜4 個から 1 つを選ぶ。選んだ項目は地の色に加えて太字と下の厚みで示し、色だけで伝えない。
 * 項目は高さ 32px なので、透明な広がり（before）で押せる範囲を 44px にする
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  /**
   * 何を切り替えるかの読み上げの名前（「表示の期間」など）
   */
  label: string
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
}) {
  return (
    <div aria-label={label} className="inline-flex gap-1 rounded-control bg-canvas p-1 inset-ring inset-ring-line" role="group">
      {options.map(option => (
        <button
          key={option.value}
          aria-pressed={option.value === value}
          className={`relative h-8 cursor-pointer rounded-[9px] px-3.5 text-[13px] transition-[color,background-color] duration-[160ms] before:absolute before:inset-x-0 before:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
            option.value === value ? "bg-overlay font-bold text-fg shadow-[0_2px_0_var(--color-line-strong)]" : "font-medium text-fg-muted hover:text-fg"
          }`}
          type="button"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
```

#### `apps/web/src/components/ui/Panel.tsx`（新規）

```tsx
import type { ComponentPropsWithoutRef } from "react"

/**
 * ref は受けない。section の ref の型（HTMLElement）が、as で選べる div の ref の型（HTMLDivElement）と合わず、型が通らないため
 */
type PanelProps = Omit<ComponentPropsWithoutRef<"section">, "className"> & {
  as?: "aside" | "div" | "section"
  /**
   * 外側の余白（margin）・幅・並びのクラスだけを渡す。内側の余白・地・枠・角丸はパネルのクラスと同じ性質になり、どちらが勝つか読めない
   */
  className?: string
}

export function Panel({ as: Element = "section", className = "", ...props }: PanelProps) {
  return <Element {...props} className={`rounded-card border border-line bg-surface p-5 shadow-card ${className}`} />
}
```

#### `apps/web/src/components/ui/DifficultyBadge.tsx`（新規）

```tsx
import { defineClassNames } from "@/libs/class-names"

export type DifficultyLevel = 1 | 2 | 3

/**
 * 地は文字の色の 10%。15% では Hard の札が一覧の行のホバー（raised の地）で文字のコントラストが 4.5:1 を切る
 */
const LEVEL_CLASS: Record<DifficultyLevel, string> = defineClassNames({
  1: "bg-level-easy/10 text-level-easy",
  2: "bg-level-normal/10 text-level-normal",
  3: "bg-level-hard/10 text-level-hard",
})

const BAR_HEIGHT_CLASS: Record<DifficultyLevel, string> = defineClassNames({
  1: "h-[5px]",
  2: "h-2",
  3: "h-[11px]",
})

const LEVEL_STEPS = [1, 2, 3] as const satisfies readonly DifficultyLevel[]

/**
 * 難易度を色・棒の本数・ラベルの 3 つで示す（Normal の琥珀は 2 型の色覚で主色の黄緑と見分けにくいため、色だけに頼らない）。
 * 難易度の名前の型は受け取らず、段（1〜3）とラベルを受け取る。読解（Easy / Normal / Hard）と文法（基礎 / 中級）で名前が違うため
 */
export function DifficultyBadge({ label, level }: { label: string, level: DifficultyLevel }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold ${LEVEL_CLASS[level]}`}>
      <span aria-hidden className="flex h-[11px] items-end gap-0.5">
        {LEVEL_STEPS.map(step => (
          <span key={step} className={`w-[3px] rounded-[1px] bg-current ${BAR_HEIGHT_CLASS[step]} ${step <= level ? "" : "opacity-30"}`} />
        ))}
      </span>
      {label}
    </span>
  )
}
```

#### `apps/web/src/components/ui/progress-percent.ts`（新規）

```ts
/**
 * 0〜1 の外の値は 0 か 100 に収める。数でない値（0 件で割った NaN など）と無限大は 0 にする
 */
export const convertProgressToPercent = (value: number): number =>
  Math.round(Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 1) * 100)
```

#### `apps/web/src/components/ui/ProgressBar.tsx`（新規）

```tsx
import { defineClassNames } from "@/libs/class-names"

import { convertProgressToPercent } from "./progress-percent"

type ProgressBarSize = "lg" | "md" | "sm"

const TRACK_SIZE_CLASS: Record<ProgressBarSize, string> = defineClassNames({
  lg: "h-[18px]",
  md: "h-3.5",
  sm: "h-2",
})

/**
 * md 以上は値の棒の上に光の筋を入れ、つやのある棒に見せる。sm は細すぎて筋が線にしか見えないので入れない
 */
const SHINE_CLASS = defineClassNames("after:absolute after:inset-x-[7px] after:top-[3px] after:h-[3px] after:rounded-full after:bg-shine")

export function ProgressBar({
  className = "",
  label,
  size = "md",
  value,
}: {
  /**
   * 外側の余白（margin）・幅のクラスだけを渡す
   */
  className?: string
  /**
   * 読み上げの名前（「今週の目標」など）
   */
  label: string
  size?: ProgressBarSize
  /**
   * 0〜1
   */
  value: number
}) {
  const percent = convertProgressToPercent(value)
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={percent}
      className={`relative overflow-hidden rounded-full bg-raised shadow-[inset_0_2px_3px_rgb(0_0_0/0.35)] ${TRACK_SIZE_CLASS[size]} ${className}`}
      role="progressbar"
    >
      <span
        className={`absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-[600ms] ease-out-soft motion-reduce:transition-none ${size === "sm" ? "" : SHINE_CLASS}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
```

#### `apps/web/src/components/ui/Keycap.tsx`

```tsx
import { defineClassNames } from "@/libs/class-names"

const BASE_CLASS = defineClassNames("inline-grid h-5 min-w-5 place-items-center rounded border border-b-2 px-1 font-code text-[11px] leading-none")

/**
 * ボタンの中では地を持たず、ボタンの文字の色の枠で描く。地のある形は、副ボタンの地（raised）に溶けて見えないため
 */
const IN_BUTTON_CLASS = defineClassNames("border-current/50")

const STANDALONE_CLASS = defineClassNames("border-line-strong bg-raised text-fg-muted")

export function Keycap({ children, isInButton = false }: { children: React.ReactNode, isInButton?: boolean }) {
  return <kbd className={`${BASE_CLASS} ${isInButton ? IN_BUTTON_CLASS : STANDALONE_CLASS}`}>{children}</kbd>
}
```

### lint とトークン

#### `apps/web/src/libs/class-names.ts`（新規）

```ts
/**
 * 受け取ったクラスをそのまま返す。定数に置いたクラスを、この関数で包んで lint（`tailwindcss/no-custom-classname`）に調べさせる。
 * lint が調べるのは `className` と、eslint の設定の `callees` に書いた関数の引数だけで、ただの定数の中は見ないため
 */
export const defineClassNames = <T extends Record<string, string> | string>(classNames: T): T => classNames
```

#### `apps/web/eslint.config.mjs`

`settings.tailwindcss` に `callees` を足す。eslint-plugin-tailwindcss は `classnames` 以外の callee では、引数のオブジェクトの値とテンプレートリテラルの文字の部分を調べる。

```js
  {
    settings: {
      tailwindcss: {
        /**
         * 書くと既定を置き換えるので、既定の 5 つも並べてから `defineClassNames` を足す。
         * クラスを組み合わせる `buildButtonClassName` は足さない。引数の `variant: "primary"` までクラスとして調べ、error にするため
         */
        callees: ["classnames", "clsx", "ctl", "cva", "tv", "defineClassNames"],
        config: path.resolve(__dirname, "src/app/globals.css"),
        cssFiles: ["src/app/globals.css"],
      },
    },
  },
```

#### `apps/web/src/app/globals.css`

`@theme` の `--color-focus` の次の行に足す。

```css
  --color-shine: rgb(255 255 255 / 0.45);
```

#### `apps/web/package.json`

devDependencies に `@testing-library/user-event`（`^14.6.1`）を足し、`pnpm install` で lockfile を更新する。

### 部品の一覧の画面

#### `apps/web/src/app/mock/ui/page.tsx`（新規）

```tsx
import type { Metadata } from "next"

import { UiCatalog } from "./UiCatalog"

export const metadata: Metadata = {
  title: "部品の一覧",
}

export default function UiCatalogPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-xl font-semibold text-fg">部品の一覧</h1>
      <p className="mt-1 text-sm text-fg-muted">ホバー・押下・フォーカスは、マウスと Tab で確かめます。</p>
      <UiCatalog />
    </main>
  )
}
```

#### `apps/web/src/app/mock/ui/UiCatalog.tsx`（新規）

```tsx
"use client"

import { useState } from "react"

import { Button, ButtonLink } from "@/components/ui/Button"
import type { ButtonSize, ButtonVariant } from "@/components/ui/button-class-name"
import { Chip } from "@/components/ui/Chip"
import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { IconButton } from "@/components/ui/IconButton"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { SegmentedControl } from "@/components/ui/SegmentedControl"

const VARIANTS: { label: string, value: ButtonVariant }[] = [
  { label: "主要", value: "primary" },
  { label: "副", value: "secondary" },
  { label: "控えめ", value: "ghost" },
  { label: "危険", value: "danger" },
]

const SIZES: ButtonSize[] = ["sm", "md", "lg"]

const TAGS = ["React", "TypeScript", "Docker"]

const RANGE_OPTIONS = [
  { label: "1 年", value: "year" },
  { label: "今月", value: "month" },
] as const

const PLAY_ICON = <svg aria-hidden className="size-3.5 translate-x-px" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>

export function UiCatalog() {
  const [selectedTags, setSelectedTags] = useState<string[]>(["React"])
  const [range, setRange] = useState<(typeof RANGE_OPTIONS)[number]["value"]>("year")

  const toggleTag = (tag: string) =>
    setSelectedTags(current => (current.includes(tag) ? current.filter(item => item !== tag) : [...current, tag]))

  return (
    <div className="mt-8 space-y-8">
      <Panel>
        <h2 className="text-base font-semibold text-fg">ボタン</h2>
        {VARIANTS.map(variant => (
          <div key={variant.value} className="mt-5 flex flex-wrap items-start gap-4">
            <span className="w-14 pt-2 text-xs text-fg-muted">{variant.label}</span>
            {SIZES.map(size => (
              <Button key={size} size={size} variant={variant.value}>{variant.label} {size}</Button>
            ))}
            <Button disabled variant={variant.value}>無効</Button>
            <Button isBusy variant={variant.value}>送信中…</Button>
          </div>
        ))}
        <div className="mt-5 flex flex-wrap items-start gap-4">
          <span className="w-14 pt-2 text-xs text-fg-muted">リンク</span>
          <ButtonLink href="/mock/ui">主要のリンク</ButtonLink>
          <ButtonLink href="/mock/ui" variant="secondary">副のリンク</ButtonLink>
          <ButtonLink href="/mock/ui" variant="ghost">控えめのリンク</ButtonLink>
        </div>
        <div className="mt-5 max-w-sm">
          <Button isBlock size="lg">幅いっぱい</Button>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">アイコンのボタン</h2>
        <div className="mt-5 flex items-center gap-4">
          <IconButton label="読み上げる（控えめ md）">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる（控えめ sm）" size="sm">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる（主要 md）" variant="primary">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる（主要 sm）" size="sm" variant="primary">{PLAY_ICON}</IconButton>
          <IconButton disabled label="読み上げる（無効）" size="sm" variant="primary">{PLAY_ICON}</IconButton>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">チップとセグメント</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          {TAGS.map(tag => (
            <Chip key={tag} isSelected={selectedTags.includes(tag)} onClick={() => toggleTag(tag)}>{tag}</Chip>
          ))}
          <Chip disabled isSelected={false}>無効</Chip>
        </div>
        <div className="mt-5">
          <SegmentedControl label="表示の期間" options={RANGE_OPTIONS} value={range} onChange={setRange} />
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">難易度の札と進み具合のバー</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          <DifficultyBadge label="Easy" level={1} />
          <DifficultyBadge label="Normal" level={2} />
          <DifficultyBadge label="Hard" level={3} />
        </div>
        <div className="mt-5 space-y-4">
          <ProgressBar label="進み具合（sm）" size="sm" value={0.3} />
          <ProgressBar label="進み具合（md）" value={0.6} />
          <ProgressBar label="進み具合（lg）" size="lg" value={1} />
        </div>
      </Panel>
    </div>
  )
}
```

`app/mock/page.tsx`（モックの目次）は変えない（目次の項目の型が設計書の名前を持つため、ここには足さない）。PR の本文に `/mock/ui` の URL を書く。

### 既存の画面の置き換え

各ファイルで、`Button` / `ButtonLink` / `IconButton` を `@/components/ui/...` から import し、下の要素を置き換える。周りの要素と文言は変えない。置き換えた要素の `focus-visible:ring-*` のクラスは消える。

#### `components/features/learning-record/PrimaryActions.tsx`

```tsx
import { ButtonLink } from "@/components/ui/Button"

export function PrimaryActions() {
  return (
    <div className="flex flex-wrap gap-2">
      <ButtonLink href="/passages" variant="secondary">問題一覧</ButtonLink>
      <ButtonLink href="/passages/random">ランダムに 1 問解く</ButtonLink>
    </div>
  )
}
```

#### `components/features/passage/StartAttemptForm.tsx`

```tsx
      <SubmitButton isBlock pendingLabel={isResume ? "再開しています…" : "開始しています…"} size="lg">
        {isResume ? "再開する" : "開始する"}
      </SubmitButton>
```

#### `components/features/attempt/SubmitConfirmDialog.tsx`

```tsx
        <Button disabled={isSubmitting} variant="secondary" onClick={onCancel}>
          {hasUnanswered ? "戻って回答する" : "戻る"}
        </Button>
        <Button autoFocus isBusy={isSubmitting} onClick={onSubmit}>
          {isSubmitting ? "提出しています…" : "提出する"}
        </Button>
```

#### `components/features/attempt/ExpiredDialog.tsx`

```tsx
        <ButtonLink href="/passages" variant="secondary">問題一覧に戻る</ButtonLink>
        <ButtonLink autoFocus href={`/passages/${passageId}`}>問題を開く</ButtonLink>
```

#### `components/features/attempt/PauseOverlay.tsx`

```tsx
        <Button autoFocus className="mt-6" onClick={onResume}>再開する</Button>
```

#### `components/features/attempt/QuestionSheet.tsx`

```tsx
            <Button isBlock onClick={onOpenSubmitConfirm}>提出する</Button>
```

#### `components/features/attempt/SolvingScreen.tsx`（上部バーの「提出する」）

```tsx
            <div className="hidden lg:block">
              <Button size="sm" onClick={openSubmitConfirm}>提出する</Button>
            </div>
```

#### `components/features/attempt/ResultScreen.tsx`

上部バー（PC だけ）。並びを `items-center` から `items-start` にする。

```tsx
        {/**
          * 控えめのボタンには厚みが無いので、上端でそろえてボタンの面の高さを合わせる
          */}
        <div className="ml-auto hidden items-start gap-2 lg:flex">
          <ButtonLink href="/" size="sm" variant="ghost">マイページへ</ButtonLink>
          <ButtonLink href={retryHref} size="sm" variant="secondary">もう一度解く</ButtonLink>
          <ButtonLink href="/passages/random" size="sm">次の問題を解く</ButtonLink>
        </div>
```

下に固定のバー（スマホ）。

```tsx
        <ButtonLink className="flex-1" href={retryHref} variant="secondary">もう一度解く</ButtonLink>
        <ButtonLink className="flex-1" href="/passages/random">次の問題を解く</ButtonLink>
```

`HEADER_LINK_FOCUS_CLASS` は上部バーの「問題一覧」のリンクがまだ使うので残る。

#### `components/features/read-aloud/ReadAloudBar.tsx`（再生のボタン）

```tsx
      <IconButton
        disabled={availability === "loading"}
        label={isPlaying ? "読み上げを一時停止" : isActive ? "読み上げを再開" : "全文を読み上げ"}
        size="sm"
        variant="primary"
        onClick={onToggle}
      >
        {isPlaying ? (
          <svg aria-hidden className="size-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg>
        ) : (
          <svg aria-hidden className="size-3.5 translate-x-px" fill="currentColor" viewBox="0 0 24 24"><path d="M7 5v14l12-7z" /></svg>
        )}
      </IconButton>
```

#### `components/features/learning-record/HistoryList.tsx`

```tsx
        <ButtonLink className="mt-5" href="/passages">問題一覧</ButtonLink>
```

```tsx
          <Button isBusy={isLoadingMore} variant="secondary" onClick={loadMore}>
            {isLoadingMore ? "読み込み中…" : "さらに表示"}
          </Button>
```

#### `components/features/learning-record/GoalForm.tsx`

```tsx
        <SubmitButton pendingLabel="保存しています…">目標を保存</SubmitButton>
```

#### `components/features/user/DeleteAccountForm.tsx`

```tsx
          <ButtonLink href="/settings" variant="ghost">キャンセル</ButtonLink>
          <Button disabled={!isMatched} isBusy={isPending} type="submit" variant="danger">
            {isPending ? "削除しています…" : "アカウントを削除する"}
          </Button>
```

#### `components/features/vocabulary/FlashCard.tsx`

ボタンの中のキーは `<Keycap isInButton>` にする（「覚えた」の中の直書きの `<kbd>` も同じ部品にする）。

```tsx
            {/**
              * 覚えていないのは誤りではないので、不正解の朱を使わず副ボタンにする
              */}
            <Button className="min-w-36" variant="secondary" onClick={() => answer("forgot")}>
              <Keycap isInButton>←</Keycap>まだ
            </Button>
            <Button className="min-w-36" onClick={() => answer("remembered")}>
              覚えた<Keycap isInButton>→</Keycap>
            </Button>
```

```tsx
            <Button className="min-w-44" variant="secondary" onClick={flip}>
              めくる<Keycap isInButton>Space</Keycap>
            </Button>
```

#### `components/features/vocabulary/SessionReview.tsx`

```tsx
        <Button isBusy={isSaving || isRefreshing} onClick={() => startRefresh(() => router.refresh())}>
          {isSaving ? "保存しています…" : isRefreshing ? "読み込んでいます…" : "もう 1 回"}
        </Button>
        <ButtonLink href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
```

#### `components/features/vocabulary/VocabularySession.tsx`

```tsx
        <ButtonLink href="/passages">問題を解く</ButtonLink>
        <ButtonLink href="/vocabulary" variant="secondary">単語帳のトップへ</ButtonLink>
```

#### `components/features/vocabulary/VocabularySummaryPanel.tsx`

```tsx
        <ButtonLink className="mt-5" href="/passages">問題一覧へ</ButtonLink>
```

```tsx
              <ButtonLink className="mt-6" href="/vocabulary/session">
                はじめる
                <span className="font-normal opacity-80">（{todayCount} 枚）</span>
              </ButtonLink>
```

```tsx
              <ButtonLink className="mt-5" href="/passages" variant="secondary">問題を解いて単語を増やす</ButtonLink>
```

#### `components/features/passage/PassageList.tsx`

```tsx
          <Button className="mt-5" isBusy={isClearing} variant="secondary" onClick={() => startClearing(() => router.replace("/passages", { scroll: false }))}>
            絞り込みを解除する
          </Button>
```

```tsx
          <Button isBusy={isLoadingMore} variant="secondary" onClick={loadMore}>
            {isLoadingMore ? "読み込み中…" : "さらに表示"}
          </Button>
```

#### `app/passages/page.tsx`

```tsx
          {page.total_count === 0 ? (
            <Button disabled>ランダムに 1 問解く</Button>
          ) : (
            <ButtonLink href={buildRandomPassagePath(filter)}>ランダムに 1 問解く</ButtonLink>
          )}
```

#### `app/attempts/[id]/page.tsx`（期限切れの表示）

```tsx
          <ButtonLink isBlock className="mt-6" href={`/passages/${attempt.passage.id}`} size="lg">問題を開く</ButtonLink>
```

#### `app/settings/page.tsx`

```tsx
              <SubmitButton className="mt-4" pendingLabel="ログアウトしています…" variant="secondary">ログアウト</SubmitButton>
```

「アカウントを削除」のリンク（朱の枠）は、危険の操作の入口で、塗りの危険のボタンにすると強すぎるので今のまま残す。

#### `app/settings/delete-account/done/page.tsx`

```tsx
        <ButtonLink className="mt-6" href="/sign-in" variant="secondary">ログイン画面へ</ButtonLink>
```

## 動作確認

### テスト

`apps/web/test/components/ui/` に置く。純関数は `*.test.ts`（node）、部品は `*.test.tsx`（jsdom）。

| ファイル | 確かめること |
| --- | --- |
| `button-class-name.test.ts` | 下のコード |
| `progress-percent.test.ts` | 下のコード |
| `Button.test.tsx` | 下のコード |
| `ProgressBar.test.tsx` | 下のコード |
| `SubmitButton.test.tsx` | 送信中は送信中の文言にし、押せなくして二重に送らない（`<form action>` の action が 1 回だけ呼ばれる）。`formAction` を渡すと、form の action ではなくそちらを呼ぶ。無効のときは押しても送信しない |
| `IconButton.test.tsx` | アイコンだけでも、ラベルを読み上げの名前とツールチップにする。Tab でフォーカスが移り、Enter で押せる。無効のときは押しても何も起きない |
| `Chip.test.tsx` | 選んだ状態を `aria-pressed` で読み上げ、見た目でも ✓ の印を出す。Tab でフォーカスが移り、Space で切り替えられる。無効のときは押しても何も起きない |
| `SegmentedControl.test.tsx` | 何を切り替えるかを group の名前にし、選んだ項目を `aria-pressed` で読み上げる。押した項目の値を `onChange` に渡す。Tab で項目を移り、Enter で選べる |
| `DifficultyBadge.test.tsx` | 難易度をラベルの文字で出し、棒は飾りとして読み上げない |
| `Panel.test.tsx` | `as` で渡した要素で描き、ランドマークの役割を変えられる。`aria-labelledby` を渡すと、見出しを名前にした区画（`region`）になる |

#### `apps/web/test/components/ui/button-class-name.test.ts`（新規）

```ts
import { buildButtonClassName, type ButtonStyle, type ButtonVariant } from "@/components/ui/button-class-name"

const VARIANTS: ButtonVariant[] = ["danger", "ghost", "primary", "secondary"]

const LIPPED_VARIANTS: ButtonVariant[] = ["danger", "primary", "secondary"]

const FILLED_VARIANTS: ButtonVariant[] = ["danger", "primary"]

const STATES: Pick<ButtonStyle, "isBusy" | "isDisabled">[] = [{}, { isBusy: true }, { isDisabled: true }]

/**
 * 接頭辞（`bg-`・`active:` など）が同じクラスを取り出す。トークンの名前は見ず、同じ性質のクラスの数と組だけを比べるため
 */
const pickClasses = (className: string, prefix: string): string[] => className.split(" ").filter(token => token.startsWith(prefix))

describe("buildButtonClassName", () => {
  describe("正常系", () => {
    it.each(VARIANTS)("%s は、通常・送信中・無効のどれでも、地の色とカーソルのクラスを 1 つずつだけ付ける（同じ性質のクラスを重ねない）", (variant) => {
      for (const state of STATES) {
        const className = buildButtonClassName({ ...state, variant })

        expect(pickClasses(className, "bg-")).toHaveLength(1)
        expect(pickClasses(className, "cursor-")).toHaveLength(1)
      }
    })

    it.each(VARIANTS)("%s の送信中は、通常と同じ地の色のまま", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "bg-")).toEqual(pickClasses(buildButtonClassName({ variant }), "bg-"))
    })

    it.each(VARIANTS)("%s の送信中は薄くしない（送信中の文言を読めるコントラストのまま出す）", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "opacity-")).toEqual([])
    })

    it.each(FILLED_VARIANTS)("%s の無効は、種類の色の塗りを使わない", (variant) => {
      expect(pickClasses(buildButtonClassName({ isDisabled: true, variant }), "bg-")).not.toEqual(pickClasses(buildButtonClassName({ variant }), "bg-"))
    })

    it.each(VARIANTS)("%s の送信中と無効は、押しても沈まない（active: のクラスを付けない）", (variant) => {
      expect(pickClasses(buildButtonClassName({ isBusy: true, variant }), "active:")).toEqual([])
      expect(pickClasses(buildButtonClassName({ isDisabled: true, variant }), "active:")).toEqual([])
    })

    it.each(LIPPED_VARIANTS)("%s は、どの状態でも厚みの分の下の余白と影を付ける", (variant) => {
      for (const state of STATES) {
        const className = buildButtonClassName({ ...state, variant })

        expect(pickClasses(className, "mb-")).toHaveLength(1)
        expect(pickClasses(className, "shadow-")).toHaveLength(1)
      }
    })

    it("控えめは、どの状態でも厚みの分の下の余白と影を付けない", () => {
      for (const state of STATES) {
        const className = buildButtonClassName({ ...state, variant: "ghost" })

        expect(pickClasses(className, "mb-")).toEqual([])
        expect(pickClasses(className, "shadow-")).toEqual([])
      }
    })

    it("幅いっぱいを指定したときだけ w-full を付ける", () => {
      expect(buildButtonClassName({ isBlock: true }).split(" ")).toContain("w-full")
      expect(buildButtonClassName().split(" ")).not.toContain("w-full")
    })
  })
})
```

#### `apps/web/test/components/ui/progress-percent.test.ts`（新規）

```ts
import { convertProgressToPercent } from "@/components/ui/progress-percent"

describe("convertProgressToPercent", () => {
  describe("正常系", () => {
    it("0〜1 を整数の % にする", () => {
      expect(convertProgressToPercent(0.456)).toBe(46)
      expect(convertProgressToPercent(0)).toBe(0)
      expect(convertProgressToPercent(1)).toBe(100)
    })
  })

  describe("異常系", () => {
    it("範囲の外は 0 か 100 に、数でない値と無限大は 0 にする", () => {
      expect(convertProgressToPercent(-0.2)).toBe(0)
      expect(convertProgressToPercent(1.5)).toBe(100)
      expect(convertProgressToPercent(Number.NaN)).toBe(0)
      expect(convertProgressToPercent(Number.POSITIVE_INFINITY)).toBe(0)
    })
  })
})
```

#### `apps/web/test/components/ui/Button.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { Button, ButtonLink } from "@/components/ui/Button"

describe("Button", () => {
  describe("正常系", () => {
    it("type を渡さなければ button にする（form の中で意図せず送信しない）", () => {
      render(<Button>保存</Button>)

      expect(screen.getByRole("button", { name: "保存" }).getAttribute("type")).toBe("button")
    })

    it("Tab でフォーカスが移り、Enter と Space で押せる", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<Button onClick={onClick}>提出する</Button>)

      await user.tab()
      expect(screen.getByRole("button", { name: "提出する" })).toBe(document.activeElement)

      await user.keyboard("{Enter}")
      await user.keyboard(" ")
      expect(onClick).toHaveBeenCalledTimes(2)
    })

    it("送信中は押せず、読み上げに送信中と伝える", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(<Button isBusy onClick={onClick}>提出しています…</Button>)

      const button = screen.getByRole("button", { name: "提出しています…" })
      await user.click(button)

      expect(onClick).not.toHaveBeenCalled()
      expect(button.hasAttribute("disabled")).toBe(true)
      expect(button.getAttribute("aria-busy")).toBe("true")
    })

    it("送信中でなければ aria-busy を付けない", () => {
      render(<Button>提出する</Button>)

      expect(screen.getByRole("button", { name: "提出する" }).hasAttribute("aria-busy")).toBe(false)
    })
  })

  describe("異常系", () => {
    it("無効のときは押しても何も起きず、Tab でも止まらない", async () => {
      const user = userEvent.setup()
      const onClick = vi.fn()
      render(
        <>
          <Button disabled onClick={onClick}>ランダムに 1 問解く</Button>
          <Button>次へ</Button>
        </>,
      )

      await user.click(screen.getByRole("button", { name: "ランダムに 1 問解く" }))
      await user.tab()

      expect(onClick).not.toHaveBeenCalled()
      expect(screen.getByRole("button", { name: "次へ" })).toBe(document.activeElement)
    })
  })
})

describe("ButtonLink", () => {
  describe("正常系", () => {
    it("リンクとして描き、Tab でフォーカスが移る", async () => {
      const user = userEvent.setup()
      render(<ButtonLink href="/passages">問題一覧</ButtonLink>)

      await user.tab()

      const link = screen.getByRole("link", { name: "問題一覧" })
      expect(link.getAttribute("href")).toBe("/passages")
      expect(link).toBe(document.activeElement)
    })
  })
})
```

#### `apps/web/test/components/ui/ProgressBar.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"

import { ProgressBar } from "@/components/ui/ProgressBar"

describe("ProgressBar", () => {
  describe("正常系", () => {
    it("読み上げのラベルと今の % を持つ", () => {
      render(<ProgressBar label="今週の目標" value={0.5} />)

      const bar = screen.getByRole("progressbar", { name: "今週の目標" })
      expect(bar.getAttribute("aria-valuenow")).toBe("50")
      expect(bar.getAttribute("aria-valuemin")).toBe("0")
      expect(bar.getAttribute("aria-valuemax")).toBe("100")
    })
  })
})
```

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- `tailwindcss/no-custom-classname` の error が 0 件（D14）。`defineClassNames` で包んだ定数の中も調べる。`mb-(--lip)`・`[--lip:4px]`・`inset-ring-line-strong`・`after:bg-shine` などを読めているか。定数に `bg-wrongg` のような打ち間違いを入れると error になるか
- `/mock/ui` を `verify-web-page` skill で開き、コンソールの error が 0 件
- Playwright で、各種類のボタンにホバーした状態・Tab でフォーカスした状態・押している間（`mouse.down`）を撮る

before / after を `docs/screenshots/web-ui-parts/{before,after}-{番号}-{画面}-{1280,375}.png` に撮る。

| 番号 | 画面 | 状態 |
| --- | --- | --- |
| 01 | `/` | alice（「問題一覧」「ランダムに 1 問解く」） |
| 02 | `/passages` | 一覧と「さらに表示」、絞り込みの結果が 0 件（「絞り込みを解除する」） |
| 03 | `/passages/[id]` | 「開始する」 |
| 04 | `/attempts/[id]` | 上部バーの「提出する」（1280px）、設問のシート（375px）、一時停止、提出の確認、読み上げのバー |
| 05 | `/attempts/[id]/result` | 上部バー（1280px）、下のバー（375px） |
| 06 | `/history` | 「さらに表示」 |
| 07 | `/vocabulary` | カードあり・まだ単語が無い（bob） |
| 08 | `/vocabulary/session` | 表（「めくる」）・裏（「まだ」「覚えた」）・ふりかえり |
| 09 | `/settings`・`/settings/delete-account` | ログアウト・キャンセル・削除（入力の前と後） |
| 10 | `/mock/ui` | 部品の一覧（after だけ） |
| 11〜13 | `/mock/ui`・結果 | 種類ごとのホバー・押下、部品ごとの Tab のフォーカス（after だけ） |
| 14 | `/vocabulary`・`/vocabulary/session` | 単語帳のボタンに Tab で移った状態（1280px） |
| 15 | `/mock/ui` | 進み具合のバーの拡大（after だけ） |
| 16 | `/settings/delete-account`・`/settings`・`/attempts/[id]` | 送信中（「削除しています…」「保存しています…」「提出しています…」）。Server Action を止めて撮る（after だけ） |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | alice、seed のまま | マイページ →「ランダムに 1 問解く」→「開始する」→ 回答 →「提出する」→ 結果の「次の問題を解く」 | どのボタンも押すと沈み、遷移・送信が今と同じに動く |
| 正常（キーボード） | alice | 開始確認から結果まで Tab と Enter だけで進む | フォーカスの輪がどのボタンでも見え、Enter で押せる |
| 空 | bob、何もしない | `/vocabulary` の「問題一覧へ」、`/history` の「問題一覧」 | 主要ボタンが 1 つで、押すと `/passages` |
| 送信中 | alice | 「目標を保存」・「提出する」・「さらに表示」を押した直後 | 押した直後に見た目が変わり（C2）、二重に送れない。文言が送信中の文言になる |
| 無効 | alice | 問題が 0 件の状態（`passages` テーブルの公開中の行が無い dev DB、または絞り込みで 0 件）で「ランダムに 1 問解く」 | 灰色の無効の見た目で、押しても何も起きない |
| 境界 | alice | 375px で上部バーの「提出する」が出ず、シートの「提出する」が幅いっぱいに出る。sm のボタンを指で押す範囲を DOM で測る | 押せる範囲が 44px 以上 |

データの戻し方：送信のシナリオで作った挑戦はそのまま残してよい（dev の alice の記録）。公開中の問題を 0 件にした場合は `pnpm --filter api db:seed:sample-passages` で戻す。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 主要ボタンを直接クラスで書いている箇所が `components/ui/` の外に残っていない | `grep -rn "bg-primary" apps/web/src --include='*.tsx' \| grep "text-on-primary" \| grep -v "apps/web/src/components/ui/" \| grep -v "apps/web/src/app/mock/"` が何も返さない |
| 部品の一覧の画面（`/mock/ui`）で、各部品の通常・ホバー・フォーカス・無効の状態が見られる | `/mock/ui` のスクリーンショットと、ホバー・フォーカス・押下の Playwright の撮影 |
| 置き換えた画面の before / after（見た目が変わらないか、変わる場合は理由） | 上の表の 01〜09 の 1280px と 375px。変わる理由は「デザインシステムのボタン（厚み・角丸 12px・太字・高さ 44px）にそろえた」 |
| ★ 副ボタンの直書きが残っていない | `grep -rnE "rounded-(lg\|md) border border-line-strong[^\"]*hover:bg-(raised\|surface)" apps/web/src --include='*.tsx' \| grep -v "apps/web/src/app/mock/"` が、ボタンでない要素（枠の飾り）だけを返す |
| ★ 押せる物が 375px で 44px 四方以上（C5） | sm のボタン・チップ・アイコンのボタン・セグメントの項目の押せる範囲を DOM で測った値を PR に書く |

## 次の step での利用

- **step5（M1-5 ナビ）**: アバターのボタンは `IconButton`（md）にする。メニューの項目・下のタブは部品にしない（ナビ専用の見た目）が、押せる範囲とフォーカスの作りをそろえる
- **step7（M1-7 ホームの器）**: 主要ボタン（`ButtonLink` lg・幅いっぱい）、`Panel`、`ProgressBar`（週の目標）
- **step8（M1-8 ルミ）**: 空の状態の「条件を外す」などは、この step の `Button` をそのまま使う
- **step9（M1-9 読み込み中）**: `Panel` の外枠を骨組みにも使う
- **M4-2・M3-3**: 既存のチップ（`PassageFilters.tsx`）・難易度の表示（`DifficultyMeter.tsx`）を `Chip`・`DifficultyBadge` に置き換える。セグメント（学習カレンダーの 1 年 / 今月）は M6-3 で置き換える
- **後の step の全部**: 定数に置いたクラスは `defineClassNames` で包む。ボタンの中のキーは `<Keycap isInButton>`
- **意図的に省いたもの**: 入力欄・トグル・タブの部品（今は設定の画面にしか無い。予定の設定〈M6-2〉で作る）、`/mock` のモックのボタン、設定の「アカウントを削除」のリンク、ふりかえりの保存の失敗の帯の「もう一度送る」（朱の枠の小さなボタン）、web の既存の定数（`SolvingScreen.tsx` の `PROGRESS_LINE_CLASS` など）を `defineClassNames` で包むこと（D26 (1)。別の小さな PR）
