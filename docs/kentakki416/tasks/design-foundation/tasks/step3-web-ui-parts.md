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
| `apps/web/src/components/ui/Button.tsx`（新規） | `buildButtonClassName`・`Button`・`ButtonLink` |
| `apps/web/src/components/ui/IconButton.tsx`（新規） | アイコンのボタン |
| `apps/web/src/components/ui/Chip.tsx`（新規） | チップ |
| `apps/web/src/components/ui/SegmentedControl.tsx`（新規） | セグメント |
| `apps/web/src/components/ui/Panel.tsx`（新規） | パネル |
| `apps/web/src/components/ui/DifficultyBadge.tsx`（新規） | 難易度の札 |
| `apps/web/src/components/ui/ProgressBar.tsx`（新規） | `convertProgressToPercent`・進み具合のバー |
| `apps/web/src/components/ui/SubmitButton.tsx` | 見た目を `buildButtonClassName` に。送信中は `isBusy` の見た目 |
| `apps/web/src/app/mock/ui/page.tsx`・`UiCatalog.tsx`（新規） | 部品の一覧 |
| [既存の画面の置き換え](#既存の画面の置き換え) の 20 ファイル | ボタンの要素だけを部品にする |
| `apps/web/test/components/ui/Button.test.tsx`・`ProgressBar.test.tsx`（新規） | テスト |
| `docs/screenshots/web-ui-parts/` | before / after、部品の一覧、ホバーとフォーカス |

`app/globals.css` と `app/layout.tsx` は触らない（step2 の持ち分）。

## 参考モック

| 部品 | モック | 反映すべき要素 |
| --- | --- | --- |
| ボタン | `docs/kentakki416/relaunch/design/prototypes/index.html` の「ボタン」（`.btn`・`.btn-primary` など） | 高さ・角丸・下の厚み・押すと沈む・フォーカスの輪の隙間・キーの表示 |
| 難易度の札・バッジ | 同「部品」（`.badge`・`.level`・`.bars`） | 14% の地・棒 3 本・高さ 24px |
| 進み具合のバー | 同（`.progress`） | 溝の内側の影・光の筋・600ms |
| セグメント | 同（`.segmented`） | 溝 `canvas`・選んだ項目 `overlay` と下 2px |
| 入力・トグル | 同 | この step では部品にしない（入力は step2 で色だけ直した） |

モックとの違い：試作の主要ボタンの下の黄緑の光（`0 10px 24px -10px`）は付けない（design-system の「影を使うのは 3 つだけ」）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M1-2）の c1 | `primary-deep`・`overlay`・`line-control`・`on-wrong`・`wrong-deep`・`level-*`・`rounded-control`・`rounded-card`・`shadow-card`・`ease-out-soft` | c1 から branch を切る。PR は step2 のマージ後 |
| M1-4（#160、マージ済み） | vitest と Testing Library | 前提 |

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
    wait -- はい --> rebase["main を取り込む（重なる 6 ファイルを確かめる）"]
    rebase --> grep{"主要ボタンの直書きが<br/>components/ui の外に無い"}
    grep -- いいえ --> replace
    grep -- はい --> pr["after を撮って PR"]
```

### 処理の流れ

1. main で before を撮る（置き換える画面。[動作確認](#動作確認) の一覧）
2. step2 の c1 から `feat/web-ui-parts` を切る
3. `Button.tsx`（`buildButtonClassName`・`Button`・`ButtonLink`）・`IconButton.tsx`・`Chip.tsx`・`SegmentedControl.tsx`・`Panel.tsx`・`DifficultyBadge.tsx`・`ProgressBar.tsx` を作り、`SubmitButton.tsx` を部品の見た目にする
4. `buildButtonClassName`・`convertProgressToPercent`・`Button` / `ButtonLink` のテストを書く
5. `/mock/ui` に部品を並べ、ホバー・押下・フォーカス・無効を画面で確かめる
6. 既存の画面のボタンの要素を部品に置き換える（[既存の画面の置き換え](#既存の画面の置き換え)）
7. step2 がマージされたら main を取り込み、PR を出す（まだなら step2 の branch を base にした draft にしておく）
8. 完了条件の grep で、主要ボタンの直書きが `components/ui/` と `/mock` の外に無いことを確かめる（残っていれば 6 に戻る）

## 部品の props

| 部品 | props | 要素 |
| --- | --- | --- |
| `Button` | `button` の props（`className` を除く）、`variant`（既定 `primary`）、`size`（既定 `md`）、`isBlock`、`isBusy`、`disabled`、`type`（既定 `button`） | `<button>` |
| `ButtonLink` | `Link` の props、`variant`、`size`、`isBlock` | `<a>`（`next/link`） |
| `buildButtonClassName` | `{ isBlock, isBusy, isDisabled, size, variant }` | クラスの文字列 |
| `SubmitButton` | `children`・`className`・`pendingLabel`・`variant`・`size`・`isBlock`・`isDisabled` | `<button type="submit">`。`useFormStatus` の pending を `isBusy` にする |
| `IconButton` | `button` の props、`label`（必須。`aria-label` と `title`）、`variant`（`ghost` / `primary`）、`size`（`sm` 32px / `md` 44px） | `<button>` |
| `Chip` | `button` の props、`isSelected` | `<button aria-pressed>` |
| `SegmentedControl` | `label`・`options`（`{ label, value }[]`）・`value`・`onChange` | `role="group"` の中の `<button aria-pressed>` |
| `Panel` | `as`（`section` / `div` / `aside`、既定 `section`）・`className`・`children` | 指定の要素 |
| `DifficultyBadge` | `level`（1〜3）・`label` | `<span>` |
| `ProgressBar` | `label`（読み上げ）・`value`（0〜1）・`size`（既定 `md`）・`className`（余白だけ） | `role="progressbar"` |

## 設計方針

- **ボタンの厚みは CSS 変数 `--lip`（大きさで 3 / 4 / 5px）と `--lip-color`（種類で色）の 2 つで作る**。`shadow-[0_var(--lip)_0_var(--lip-color)]`・`mb-(--lip)`・`active:translate-y-(--lip)` の 1 組で、全部の組み合わせを書ける。厚みの分だけ下に余白を取り、押して沈んでも周りが動かない（design-system の「ボタン」）
- **同じ CSS の性質を決めるクラスを 2 つ付けない**。Tailwind は後に書いたクラスではなく、生成した CSS の中の順で勝つ。そこで種類・大きさ・無効・送信中の組から、重ならないクラスを `buildButtonClassName` の 1 か所で選ぶ。呼び出し側の `className` には余白・幅・並びのクラスだけを渡し、`display`・色・高さを渡さない（例：PC だけ出すボタンは、`hidden lg:inline-flex` を渡さずに外側の要素で隠す）
- **無効は `disabled:` の変種ではなく、描くときに決める**。`<a>` には `:disabled` が効かないので、押せないリンクは `<Button disabled>` にする。送信中は「使えない」ではなく「待っている」ので、`isBusy` で種類の色のまま `cursor-wait opacity-70` にし、`aria-busy` を付ける（今の画面の `disabled:cursor-wait disabled:opacity-70` と同じ見え方）
- **押せる範囲は 44px 四方**（C5）。見た目が小さい sm（ボタン 34px・アイコンのボタン 32px・チップ・セグメント 32px）は、`before:` の透明な広がりで押せる範囲を広げる。sm は PC の詰まったバー（解答・結果の上部バー）だけに使い、375px で出す所は md 以上にする
- **フォーカスは `outline`**（`outline-2 outline-offset-3 outline-focus`）。design-system のとおりで、黄緑のボタンの上でも 3px の隙間で輪が見える。今の `focus-visible:ring-focus/60` は置き換えた要素からだけ消える
- **部品は `"use client"` を付けない**。Server Component の画面からも使えるようにする。状態を持つチップ・セグメントも、状態は呼び出し側が持つ（部品は `aria-pressed` と `onClick` だけ）
- **難易度の札は `level` と `label` を受け、値の集合を知らない**。読解（Easy / Normal / Hard）と文法（基礎 / 中級、M3-3）の両方で使うため。`components/ui/` から `components/features/` を読まない
- **`/mock/ui` に、ホバー・フォーカスを静的に見せるための props を部品に足さない**。本番の部品に見本の都合が入るため。一覧には種類・大きさ・無効・送信中を並べ、ホバー・押下・フォーカスは画面で触って確かめ、Playwright でホバーと Tab の状態を撮って PR に載せる
- **置き換えるのはボタンの要素だけ**。周りのレイアウトと文言は変えない（文言は M1-7 などの画面の step で直す）。ボタンの見た目は変わる（厚み・角丸 12px・太字・高さ 44px）ので、PR に「変わる理由：デザインシステムのボタン」と書く
- 単語帳の「まだ」は、今は朱の枠だが副ボタンにする。覚えていないのは誤りではないので、不正解・エラーの色（`wrong`）を使わない

## 対応内容

### 部品

#### `apps/web/src/components/ui/Button.tsx`（新規）

```tsx
import Link from "next/link"
import type { ComponentProps } from "react"

export type ButtonSize = "lg" | "md" | "sm"

export type ButtonVariant = "danger" | "ghost" | "primary" | "secondary"

export type ButtonStyle = {
  isBlock?: boolean
  isBusy?: boolean
  isDisabled?: boolean
  size?: ButtonSize
  variant?: ButtonVariant
}

const BASE_CLASS = "relative inline-flex items-center justify-center gap-2 font-bold tracking-[0.02em] whitespace-nowrap select-none outline-none transition-[translate,box-shadow,background-color] duration-[80ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus"

const SIZE_CLASS: Record<ButtonSize, string> = {
  lg: "h-[54px] rounded-control px-7 text-[17px] [--lip:5px]",
  md: "h-11 rounded-control px-5 text-[15px] [--lip:4px]",
  sm: "h-[34px] rounded-[10px] px-3.5 text-[13px] [--lip:3px] before:absolute before:inset-x-0 before:-inset-y-[5px]",
}

const LIP_CLASS = "mb-(--lip) shadow-[0_var(--lip)_0_var(--lip-color)]"

const PRESS_CLASS = "active:translate-y-(--lip) active:shadow-none"

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  danger: `${LIP_CLASS} ${PRESS_CLASS} bg-wrong text-on-wrong [--lip-color:var(--color-wrong-deep)] hover:brightness-110`,
  ghost: "bg-transparent text-fg-muted hover:bg-raised hover:text-fg",
  primary: `${LIP_CLASS} ${PRESS_CLASS} bg-primary text-on-primary [--lip-color:var(--color-primary-deep)] hover:bg-primary-bright`,
  secondary: `${LIP_CLASS} ${PRESS_CLASS} bg-raised text-fg inset-ring-2 inset-ring-line-strong [--lip-color:var(--color-line-strong)] hover:bg-overlay`,
}

const BUSY_VARIANT_CLASS: Record<ButtonVariant, string> = {
  danger: `${LIP_CLASS} cursor-wait bg-wrong text-on-wrong opacity-70 [--lip-color:var(--color-wrong-deep)]`,
  ghost: "cursor-wait bg-transparent text-fg-muted opacity-70",
  primary: `${LIP_CLASS} cursor-wait bg-primary text-on-primary opacity-70 [--lip-color:var(--color-primary-deep)]`,
  secondary: `${LIP_CLASS} cursor-wait bg-raised text-fg opacity-70 inset-ring-2 inset-ring-line-strong [--lip-color:var(--color-line-strong)]`,
}

const DISABLED_LIPPED_CLASS = `${LIP_CLASS} cursor-not-allowed bg-raised text-fg-faint [--lip-color:var(--color-line)]`

const DISABLED_GHOST_CLASS = "cursor-not-allowed bg-transparent text-fg-faint"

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

type ButtonProps = Omit<ComponentProps<"button">, "className" | "disabled"> & Omit<ButtonStyle, "isDisabled"> & {
  className?: string
  disabled?: boolean
}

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
  className?: string
}

export function ButtonLink({ className = "", isBlock, size, variant, ...props }: ButtonLinkProps) {
  return <Link {...props} className={`${buildButtonClassName({ isBlock, size, variant })} ${className}`} />
}
```

#### `apps/web/src/components/ui/SubmitButton.tsx`

今のコメント（form の外に置くと pending が常に false）は残し、見た目を部品にそろえる。

```tsx
"use client"

import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"

import { buildButtonClassName, type ButtonSize, type ButtonVariant } from "./Button"

type SubmitButtonProps = {
  children: ReactNode
  className?: string
  isBlock?: boolean
  isDisabled?: boolean
  pendingLabel?: ReactNode
  size?: ButtonSize
  variant?: ButtonVariant
}

export function SubmitButton({ children, className = "", isBlock, isDisabled = false, pendingLabel = "送信中...", size, variant }: SubmitButtonProps) {
  const { pending } = useFormStatus()
  return (
    <button
      aria-busy={pending || undefined}
      className={`${buildButtonClassName({ isBlock, isBusy: pending, isDisabled, size, variant })} ${className}`}
      disabled={pending || isDisabled}
      type="submit"
    >
      {pending ? pendingLabel : children}
    </button>
  )
}
```

#### `apps/web/src/components/ui/IconButton.tsx`（新規）

```tsx
import type { ComponentProps, ReactNode } from "react"

type IconButtonSize = "md" | "sm"

type IconButtonVariant = "ghost" | "primary"

const SIZE_CLASS: Record<IconButtonSize, string> = {
  md: "size-11",
  sm: "size-8 before:absolute before:-inset-1.5",
}

const VARIANT_CLASS: Record<IconButtonVariant, string> = {
  ghost: "text-fg-muted hover:bg-raised hover:text-fg",
  primary: "bg-primary text-on-primary hover:bg-primary-bright",
}

type IconButtonProps = Omit<ComponentProps<"button">, "aria-label" | "children" | "className" | "title"> & {
  children: ReactNode
  className?: string
  label: string
  size?: IconButtonSize
  variant?: IconButtonVariant
}

export function IconButton({ children, className = "", label, size = "md", type = "button", variant = "ghost", ...props }: IconButtonProps) {
  return (
    <button
      {...props}
      aria-label={label}
      className={`relative grid shrink-0 place-items-center rounded-full outline-none transition-colors duration-[160ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-50 ${SIZE_CLASS[size]} ${VARIANT_CLASS[variant]} ${className}`}
      title={label}
      type={type}
    >
      {children}
    </button>
  )
}
```

#### `apps/web/src/components/ui/Chip.tsx`（新規）

```tsx
import type { ComponentProps } from "react"

type ChipProps = Omit<ComponentProps<"button">, "aria-pressed" | "className"> & {
  className?: string
  isSelected: boolean
}

export function Chip({ children, className = "", isSelected, type = "button", ...props }: ChipProps) {
  return (
    <button
      {...props}
      aria-pressed={isSelected}
      className={`relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs outline-none transition-colors duration-[160ms] before:absolute before:inset-x-0 before:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-50 ${
        isSelected ? "border-primary/60 bg-primary-wash text-primary" : "border-line text-fg-muted hover:border-line-strong hover:text-fg"
      } ${className}`}
      type={type}
    >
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

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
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
          className={`relative h-8 rounded-[9px] px-3.5 text-[13px] outline-none transition-colors duration-[160ms] before:absolute before:inset-x-0 before:-inset-y-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
            option.value === value ? "bg-overlay font-bold text-fg shadow-[0_2px_0_var(--color-line-strong)]" : "text-fg-muted hover:text-fg"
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
import type { ReactNode } from "react"

export function Panel({
  as: Element = "section",
  children,
  className = "",
}: {
  as?: "aside" | "div" | "section"
  children: ReactNode
  className?: string
}) {
  return <Element className={`rounded-card border border-line bg-surface p-5 shadow-card ${className}`}>{children}</Element>
}
```

#### `apps/web/src/components/ui/DifficultyBadge.tsx`（新規）

```tsx
export type DifficultyLevel = 1 | 2 | 3

const LEVEL_CLASS: Record<DifficultyLevel, string> = {
  1: "bg-level-easy/10 text-level-easy",
  2: "bg-level-normal/10 text-level-normal",
  3: "bg-level-hard/10 text-level-hard",
}

const LEVEL_STEPS = [1, 2, 3] as const satisfies readonly DifficultyLevel[]

export function DifficultyBadge({ label, level }: { label: string, level: DifficultyLevel }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold ${LEVEL_CLASS[level]}`}>
      <span aria-hidden className="flex h-[11px] items-end gap-0.5">
        {LEVEL_STEPS.map(step => (
          <span
            key={step}
            className={`w-[3px] rounded-[1px] bg-current ${step <= level ? "" : "opacity-30"}`}
            style={{ height: `${2 + step * 3}px` }}
          />
        ))}
      </span>
      {label}
    </span>
  )
}
```

#### `apps/web/src/components/ui/ProgressBar.tsx`（新規）

```tsx
type ProgressBarSize = "lg" | "md" | "sm"

const TRACK_SIZE_CLASS: Record<ProgressBarSize, string> = {
  lg: "h-[18px]",
  md: "h-3.5",
  sm: "h-2",
}

const SHINE_CLASS = "after:absolute after:inset-x-[7px] after:top-[3px] after:h-[3px] after:rounded-full after:bg-white/45"

export const convertProgressToPercent = (value: number): number =>
  Math.round(Math.min(Math.max(Number.isFinite(value) ? value : 0, 0), 1) * 100)

export function ProgressBar({
  className = "",
  label,
  size = "md",
  value,
}: {
  className?: string
  label: string
  size?: ProgressBarSize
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

import { Button, ButtonLink, type ButtonSize, type ButtonVariant } from "@/components/ui/Button"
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
        <div className="mt-5 flex flex-wrap gap-4">
          <ButtonLink href="/mock/ui">リンクの主要ボタン</ButtonLink>
          <Button isBlock size="lg">幅いっぱい</Button>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">アイコンのボタン</h2>
        <div className="mt-5 flex items-center gap-4">
          <IconButton label="読み上げる (md)">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる (sm)" size="sm">{PLAY_ICON}</IconButton>
          <IconButton label="読み上げる (主要)" size="sm" variant="primary">{PLAY_ICON}</IconButton>
          <IconButton disabled label="読み上げる (無効)" size="sm" variant="primary">{PLAY_ICON}</IconButton>
        </div>
      </Panel>

      <Panel>
        <h2 className="text-base font-semibold text-fg">チップとセグメント</h2>
        <div className="mt-5 flex flex-wrap gap-2">
          {["React", "TypeScript", "Docker"].map(tag => (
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
          <ProgressBar label="進み具合 (sm)" size="sm" value={0.3} />
          <ProgressBar label="進み具合 (md)" value={0.6} />
          <ProgressBar label="進み具合 (lg)" size="lg" value={1} />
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

上部バー（PC だけ。外側の `lg:flex` の中）。

```tsx
          <ButtonLink href="/" size="sm" variant="ghost">マイページへ</ButtonLink>
          <ButtonLink href={retryHref} size="sm" variant="secondary">もう一度解く</ButtonLink>
          <ButtonLink href="/passages/random" size="sm">次の問題を解く</ButtonLink>
```

下に固定のバー（スマホ）。

```tsx
        <ButtonLink className="flex-1" href={retryHref} variant="secondary">もう一度解く</ButtonLink>
        <ButtonLink className="flex-1" href="/passages/random">次の問題を解く</ButtonLink>
```

`HEADER_LINK_FOCUS_CLASS` が使われなくなったら消す。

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

```tsx
            <Button className="min-w-36" variant="secondary" onClick={() => answer("forgot")}>
              <Keycap>←</Keycap>まだ
            </Button>
            <Button className="min-w-36" onClick={() => answer("remembered")}>
              覚えた<kbd className="inline-grid h-5 min-w-5 place-items-center rounded border border-b-2 border-on-primary/30 px-1 font-code text-[11px] leading-none">→</kbd>
            </Button>
```

```tsx
            <Button className="min-w-44" variant="secondary" onClick={flip}>
              めくる<Keycap>Space</Keycap>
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

#### `apps/web/test/components/ui/Button.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"

import { Button, ButtonLink, buildButtonClassName } from "@/components/ui/Button"

describe("Button", () => {
  describe("正常系", () => {
    it("type を渡さなければ button にする（form の中で意図せず送信しない）", () => {
      render(<Button>保存</Button>)

      expect(screen.getByRole("button", { name: "保存" }).getAttribute("type")).toBe("button")
    })

    it("送信中は押せず、読み上げに送信中と伝える", () => {
      render(<Button isBusy>提出しています…</Button>)

      const button = screen.getByRole("button", { name: "提出しています…" })
      expect(button.hasAttribute("disabled")).toBe(true)
      expect(button.getAttribute("aria-busy")).toBe("true")
    })

    it("ButtonLink はリンクとして描く", () => {
      render(<ButtonLink href="/passages">問題一覧</ButtonLink>)

      expect(screen.getByRole("link", { name: "問題一覧" }).getAttribute("href")).toBe("/passages")
    })
  })
})

describe("buildButtonClassName", () => {
  describe("正常系", () => {
    it("無効のときは種類の地の色を付けない（無効の地と重ならないように）", () => {
      const className = buildButtonClassName({ isDisabled: true, variant: "primary" })

      expect(className).toContain("bg-raised")
      expect(className).not.toContain("bg-primary")
    })

    it("控えめのボタンには厚みを付けない", () => {
      expect(buildButtonClassName({ variant: "ghost" })).not.toContain("mb-(--lip)")
    })

    it("送信中は種類の色のまま待つ見た目にする", () => {
      const className = buildButtonClassName({ isBusy: true, variant: "primary" })

      expect(className).toContain("bg-primary")
      expect(className).toContain("cursor-wait")
    })
  })
})
```

#### `apps/web/test/components/ui/ProgressBar.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"

import { convertProgressToPercent, ProgressBar } from "@/components/ui/ProgressBar"

describe("convertProgressToPercent", () => {
  describe("正常系", () => {
    it("0〜1 を整数の % にする", () => {
      expect(convertProgressToPercent(0.456)).toBe(46)
    })
  })

  describe("異常系", () => {
    it("範囲の外と数でない値は 0〜100 に収める", () => {
      expect(convertProgressToPercent(-0.2)).toBe(0)
      expect(convertProgressToPercent(1.5)).toBe(100)
      expect(convertProgressToPercent(Number.NaN)).toBe(0)
    })
  })
})

describe("ProgressBar", () => {
  describe("正常系", () => {
    it("読み上げのラベルと今の % を持つ", () => {
      render(<ProgressBar label="今週の目標" value={0.5} />)

      expect(screen.getByRole("progressbar", { name: "今週の目標" }).getAttribute("aria-valuenow")).toBe("50")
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

- `tailwindcss/no-custom-classname` の警告（D14 の後は error）が 0 件。`mb-(--lip)`・`[--lip:4px]`・`inset-ring-line-strong` などを読めているか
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
| 置き換えた画面の before / after（見た目が変わらないか、変わる場合は理由） | 上の 9 組。変わる理由は「デザインシステムのボタン（厚み・角丸 12px・太字・高さ 44px）にそろえた」 |
| ★ 副ボタンの直書きが残っていない | `grep -rnE "rounded-(lg\|md) border border-line-strong[^\"]*hover:bg-(raised\|surface)" apps/web/src --include='*.tsx' \| grep -v "apps/web/src/app/mock/"` が、ボタンでない要素（枠の飾り）だけを返す |
| ★ 押せる物が 375px で 44px 四方以上（C5） | sm のボタン・チップ・アイコンのボタンの押せる範囲を DOM で測った値を PR に書く |

## 次の step での利用

- **step5（M1-5 ナビ）**: アバターのメニューの項目・下のタブは部品にしない（ナビ専用の見た目）が、`IconButton` の大きさと押せる範囲の作りをそろえる
- **step7（M1-7 ホームの器）**: 主要ボタン（`ButtonLink` lg・幅いっぱい）、`Panel`、`ProgressBar`（週の目標）
- **step8（M1-8 ルミ）**: 空の状態の「条件を外す」などは、この step の `Button` をそのまま使う
- **step9（M1-9 読み込み中）**: `Panel` の外枠を骨組みにも使う
- **M4-2・M3-3**: 既存のチップ（`PassageFilters.tsx`）・難易度の表示（`DifficultyMeter.tsx`）を `Chip`・`DifficultyBadge` に置き換える。セグメント（学習カレンダーの 1 年 / 今月）は M6-3 で置き換える
- **意図的に省いたもの**: 入力欄・トグル・タブの部品（今は設定の画面にしか無い。予定の設定〈M6-2〉で作る）、`/mock` のモックのボタン、設定の「アカウントを削除」のリンク
