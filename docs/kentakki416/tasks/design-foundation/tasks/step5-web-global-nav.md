# step5: グローバルナビを置き換える（M1-5）

上の横並びのヘッダー（`AppHeader`）を、1024px 以上は左のサイドバー、640〜1023px はアイコンだけのサイドバー、640px 未満は上の細いバーと下のタブに置き換える。項目はホーム・読解・単語・進捗の 4 つ。設定とログアウトはアバターのメニューに移し、連続学習日数をナビにいつも出す。仕様は [README の「グローバルナビ」](../README.md#グローバルナビ)。

ナビはルートグループ `app/(with-nav)/` のレイアウトに置き、ナビのあるページをこのグループに移す（URL は変わらない）。step3（M1-3）の部品と step6（M1-6）の `/progress` が入った main を前提にする。この step の PR を出す日は、ほかにページのファイル（`app/**/page.tsx`）を触る PR を開かない（[README の約束](../README.md#2-名の分担と触るファイル)）。

## 目次

- [対象画面・ファイル](#対象画面ファイル)
- [参考モック](#参考モック)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [ナビの状態](#ナビの状態)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
  - [ルートグループとページの移動](#ルートグループとページの移動)
  - [ナビの部品](#ナビの部品)
  - [そのほかの変更](#そのほかの変更)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象画面・ファイル

### 画面（Next.js Route）

| Route | ナビ | 置き場所（この step の後） |
| --- | --- | --- |
| `/` | あり | `app/(with-nav)/page.tsx` |
| `/passages`・`/passages/[id]`・`/passages/random` | あり | `app/(with-nav)/passages/**` |
| `/vocabulary` | あり | `app/(with-nav)/vocabulary/page.tsx` |
| `/progress`・`/progress/history` | あり | `app/(with-nav)/progress/**` |
| `/settings`・`/settings/delete-account` | あり | `app/(with-nav)/settings/**` |
| `/attempts/[id]`・`/attempts/[id]/result` | なし（期限切れの表示だけナビあり） | `app/attempts/**`（今のまま） |
| `/vocabulary/session` | なし | `app/vocabulary/session/`（今のまま） |
| `/sign-in`・`/settings/delete-account/done`・`/mock/**` | なし | 今のまま |

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/user` | ナビのアバター（グループのレイアウトを描くとき） | Server Component（`getUser`、`cache`） | 必須 |
| `GET /api/user/stats` | ナビの連続学習日数 | Server Component（`getUserStats`、`cache`） | 必須 |
| `POST /api/auth/logout` | アバターのメニューの「ログアウト」 | Server Action（`logoutAction`） | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/app/(with-nav)/layout.tsx`（新規） | `AppShell` で包む |
| `apps/web/src/components/features/navigation/nav-items.ts`（新規） | `NAV_ITEMS`・`isNavItemActive` |
| `apps/web/src/components/features/navigation/menu-focus.ts`（新規） | `moveMenuFocusIndex` |
| `apps/web/src/components/features/navigation/NavIcon.tsx`（新規） | 項目のアイコン |
| `apps/web/src/components/features/navigation/NavLinks.tsx`（新規・Client） | 項目のリンクと今いる印 |
| `apps/web/src/components/features/navigation/StreakIndicator.tsx`（新規） | 連続学習日数 |
| `apps/web/src/components/features/navigation/AvatarMenu.tsx`（新規・Client） | アバターのメニュー |
| `apps/web/src/components/features/navigation/NavStatus.tsx`（新規・async） | 連続学習日数とアバターの取得 |
| `apps/web/src/components/features/navigation/AppShell.tsx`（新規） | サイドバー・上のバー・下のタブの枠 |
| `apps/web/src/features/auth/auth.actions.ts`（新規） | `logoutAction`（`app/settings/actions.ts` から移す） |
| `apps/web/src/features/learning-record/get-user-stats.ts`（新規） | `getUserStats`（`cache`） |
| `apps/web/src/components/ui/Wordmark.tsx` | 640〜1023px で文字を隠す props |
| `apps/web/src/components/ui/AppHeader.tsx` | 消す |
| [ルートグループとページの移動](#ルートグループとページの移動) の各ページ | `git mv`、`<AppHeader>` を消す |
| `GoalForm.tsx`・`TimezoneSelect.tsx`・`DeleteAccountForm.tsx`・`StartAttemptForm.tsx` | `@/app/...` の型の import のパス |
| `apps/web/src/app/attempts/[id]/page.tsx` | 期限切れの表示を `AppShell` で包む |
| `apps/web/test/components/features/navigation/nav-items.test.ts`・`menu-focus.test.ts`・`AvatarMenu.test.tsx`（新規） | テスト |
| `docs/screenshots/web-global-nav/` | before / after |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ナビ | `docs/kentakki416/relaunch/design/prototypes/index.html` の `.app-header`・`.nav`・`.header-stats` | 選んだ項目の黄緑の線（3px・角丸）、数字の Rubik 800、面の色 |
| 置き方 | product-requirements.md の「グローバルナビ」 | 1024px 以上のサイドバー・640〜1023px のアイコンだけ・640px 未満の下のタブ |

試作は PC も上のヘッダーで、サイドバーのデザインは無い（[未決 6](../README.md#未決事項)）。要件の置き方を、デザインシステムの面・線・選んだ印（一覧の行のホバーと同じ「左 3px の黄緑の線」）で作り、デザイナが PR のスクリーンショットで確かめる。アイコンは仮の線画（下の `NavIcon`）で、デザイナが描いたら差し替える。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M1-2） | `font-display`（Rubik）・`shadow-glow-primary-sm`・`overlay`・`shadow-float` | 前提 |
| step3（M1-3） | `IconButton`（アバターのボタン）・`defineClassNames`。ナビの項目は部品を使わないが、押せる範囲とフォーカスの作りをそろえる | 前提 |
| step6（M1-6） | `/progress`・`/progress/history` | 前提（ナビの「進捗」の行き先） |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant L as (with-nav)/layout<br/>AppShell
    participant S as NavStatus（Suspense）
    participant N as NavLinks（Client）
    participant P as ページ
    participant API as Express API

    U->>L: /passages を開く
    L-->>U: サイドバー / 上のバー・下のタブの枠（待たずに描く）
    N-->>U: usePathname で「読解」に今いる印
    L->>S: 連続学習日数とアバター
    S->>API: GET /api/user・GET /api/user/stats（cache で 1 回ずつ）
    API-->>S: user・stats
    S-->>U: 明かりの点と日数・アバター
    L->>P: 本文
    P-->>U: 一覧
    U->>N: 「単語」を押す
    N->>P: /vocabulary（レイアウトはそのまま、本文だけ取り直す）
    U->>S: アバターを押す
    S-->>U: メニュー（設定・ログアウト）。最初の項目にフォーカス
    U->>S: Esc
    S-->>U: メニューを閉じ、アバターにフォーカスを戻す
```

### 処理の流れ

1. ナビのあるページを `app/(with-nav)/` に `git mv` し、各ページの `<AppHeader>` と外側の `<>` を消す
2. `(with-nav)/layout.tsx` で `AppShell` を描く。`AppShell` は待たずに枠を描き、連続学習日数とアバター（`NavStatus`）だけを `Suspense` の中で取得する
3. `NavStatus` は `getUser` と `getUserStats`（どちらも `cache`）を並べて取得し、失敗したら連続学習日数を出さずアバターを頭文字にする（セッション切れのリダイレクトは投げ直す）
4. `NavLinks` が `usePathname()` と `isNavItemActive` で今いる項目を決め、`aria-current="page"` と印を付ける
5. `AvatarMenu` は、押すとメニューを開いて最初の項目にフォーカスし、`↑` `↓` `Tab` `Home` `End` で中を移り、`Esc` か外を押すと閉じる（`Esc` はアバターにフォーカスを戻す）
6. ログアウトは `features/auth/auth.actions.ts` の `logoutAction`（設定の画面とメニューで共有）
7. `AppHeader.tsx` を消し、`@/app/...` の型の import のパスを直す

## ナビの状態

| 幅 | サイドバー | 上のバー | 下のタブ | 本文の余白 |
| --- | --- | --- | --- | --- |
| 1024px 以上 | 幅 240px（ロゴ・アイコンとラベル・下に連続学習日数とアバター） | なし | なし | 左 240px |
| 640〜1023px | 幅 72px（ロゴの印・アイコンだけ・下に連続学習日数とアバター） | なし | なし | 左 72px |
| 640px 未満 | なし | 高さ 56px（ロゴ・連続学習日数・アバター） | 高さ 56px + 端末の下の余白（アイコンとラベル） | 下 56px + 端末の下の余白 |

| 部品の状態 | 見た目 |
| --- | --- |
| 今いる項目（サイドバー） | `raised` の地、文字 `fg` 太字、左に 3px の黄緑の線 |
| 今いる項目（下のタブ） | アイコンとラベルを `fg` 太字、上に 3px の黄緑の線 |
| ほかの項目 | `fg-muted`。ホバーで `fg` と薄い `raised` |
| 連続学習日数 | 今日学習済み：黄緑の点に光（`shadow-glow-primary-sm`）。まだ：`line-strong` の点 |
| 取得中 | 連続学習日数とアバターの場所に、同じ大きさの空の場所 |
| 取得に失敗 | 連続学習日数を出さず、アバターは頭文字 |

## 設計方針

- **ナビはルートグループのレイアウトに置く**。レイアウトはページを移っても描き直されないので、ナビが消えたりずれたりしない。step9 の骨組み（`loading.tsx`）もナビの内側（本文の場所）だけに出せる。今のように各ページが `<AppHeader>` を描く形は、ページを足すたびに入れ忘れが起き、`loading.tsx` の間はナビが消えるので採らない
- **ナビの無いページは今の場所に残す**（`/attempts/**`・`/vocabulary/session`・`/sign-in`・`/settings/delete-account/done`）。`/vocabulary` と `/vocabulary/session` のように同じ区切りの下でナビの有無が分かれる所は、グループの中と外の 2 つの木に置く。結果の画面は今の専用の上部バーのまま（product-requirements の「解答・結果は専用の上部バー」）
- **`AppShell` は待たずに描く**。連続学習日数とアバターだけを `Suspense` で取得する。レイアウトが API を待つと、グループの外（結果の画面など）から入ったときに画面全体が待たされ、骨組みも出ない。待つ間は同じ大きさの空の場所を出し、取得後にずれない
- **連続学習日数のために新しい API を作らない**。`GET /api/user/stats` の `streak` を使う。ホームと進捗のページも同じ API を呼ぶので、`getUserStats` を React の `cache` で包み、1 回のリクエストで 1 回にする。グループの外から入ったときにレイアウトが取り直されるので、提出・単語帳の後に戻ると新しい日数になる
- **今いる項目はクライアントで決める**（`usePathname`）。レイアウトはページを移っても描き直されないので、サーバーで決めると印が古いまま残る。判定は純関数 `isNavItemActive` にしてテストする。`/passages-foo` のような区切りでない前方一致は印を付けない
- **アイコンだけの幅（640〜1023px）でも項目の名前を読み上げる**。ラベルを `display: none` にせず `sr-only` にし、`title` でツールチップを出す
- **アバターのメニューは、開いている間 `Tab` でメニューの外に出ない**（C7）。`Tab` / `Shift+Tab` を `↓` / `↑` と同じく中で回す。`Esc` で閉じてアバターにフォーカスを戻し、外を押したら閉じる（フォーカスは動かさない）。移る先の計算は純関数 `moveMenuFocusIndex` にしてテストする
- **連続学習日数は明かりの点と日数**（炎を使わない。D7）。ルミの顔は使わない（[未決 7](../README.md#未決事項)）。読み上げは「連続学習 12 日。今日は学習済み」を `sr-only` の文で伝え、点と数字は `aria-hidden` にする（`aria-label` を `span` に付けない）
- **XP の場所**：`NavStatus` の中、連続学習日数の右に M2-4 が `XpIndicator` を足す。この step では何も出さない（値が無い表示を出さない）
- **ログアウトの Server Action は `features/auth/auth.actions.ts` に移す**。設定の画面とアバターのメニューの 2 か所で同じ action を使うため（`apps/web/CLAUDE.md` の「複数ページで完全に同一の action」）。中身は変えない
- グループに `error.tsx` は置かない（エラーの画面は今のまま root のもの。グループの中で `notFound()` になったページもナビなしの 404 になる）。ナビを残すエラー表示は B4 のエラーの状態を作る step で検討する

## 対応内容

### ルートグループとページの移動

```bash
cd apps/web/src/app
mkdir -p "(with-nav)/settings/delete-account" "(with-nav)/vocabulary"
git mv page.tsx "(with-nav)/page.tsx"
git mv progress "(with-nav)/progress"
git mv passages "(with-nav)/passages"
git mv vocabulary/page.tsx "(with-nav)/vocabulary/page.tsx"
git mv settings/page.tsx settings/actions.ts "(with-nav)/settings/"
git mv settings/delete-account/page.tsx settings/delete-account/actions.ts "(with-nav)/settings/delete-account/"
```

移した各ページ（`(with-nav)/progress/page.tsx`・`(with-nav)/progress/history/page.tsx`・`(with-nav)/passages/page.tsx`・`(with-nav)/passages/[id]/page.tsx`・`(with-nav)/vocabulary/page.tsx`・`(with-nav)/settings/page.tsx`・`(with-nav)/settings/delete-account/page.tsx`）から、`import { AppHeader } ...` と `<AppHeader current="..." />`、それを包む `<>` `</>` を消し、`<main>` を返す。`(with-nav)/page.tsx`（`export { default } from "./progress/page"`）は中身を変えない。

`(with-nav)/progress/page.tsx` は統計の取得を `getUserStats` にする（ナビと 1 回の取得にするため）。

```tsx
  const [user, stats, calendar] = await Promise.all([getUser(), getUserStats(), learningRecordApi.getCalendar()])
    .catch(redirectIfSessionRejected)
```

`(with-nav)/settings/actions.ts` から `logoutAction` と、それだけが使う import（`authApi`・`clearAuthCookies`・`getRefreshToken`・`redirect`）を消す。`(with-nav)/settings/page.tsx` は `logoutAction` を `@/features/auth/auth.actions` から import する。

#### `apps/web/src/app/(with-nav)/layout.tsx`（新規）

```tsx
import { AppShell } from "@/components/features/navigation/AppShell"

export default function WithNavLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <AppShell>{children}</AppShell>
}
```

### ナビの部品

#### `components/features/navigation/nav-items.ts`（新規）

```ts
export type NavItemKey = "home" | "passages" | "progress" | "vocabulary"

export type NavItem = {
  href: string
  key: NavItemKey
  label: string
  match: "exact" | "prefix"
}

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", key: "home", label: "ホーム", match: "exact" },
  { href: "/passages", key: "passages", label: "読解", match: "prefix" },
  { href: "/vocabulary", key: "vocabulary", label: "単語", match: "prefix" },
  { href: "/progress", key: "progress", label: "進捗", match: "prefix" },
]

export const isNavItemActive = (pathname: string, item: NavItem): boolean =>
  item.match === "exact" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)
```

#### `components/features/navigation/menu-focus.ts`（新規）

```ts
export const moveMenuFocusIndex = (current: number, length: number, key: string, isShiftKey: boolean): number | null => {
  if (length === 0) return null
  if (key === "Home") return 0
  if (key === "End") return length - 1
  const isForward = key === "ArrowDown" || (key === "Tab" && !isShiftKey)
  const isBackward = key === "ArrowUp" || (key === "Tab" && isShiftKey)
  if (isForward) return current < 0 ? 0 : (current + 1) % length
  if (isBackward) return current < 0 ? length - 1 : (current - 1 + length) % length
  return null
}
```

#### `components/features/navigation/NavIcon.tsx`（新規）

```tsx
import type { NavItemKey } from "./nav-items"

const ICON_PATHS: Record<NavItemKey, string> = {
  home: "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z",
  passages: "M5 5.5A1.5 1.5 0 0 1 6.5 4H18v14H6.5A1.5 1.5 0 0 0 5 19.5zm0 14A1.5 1.5 0 0 0 6.5 21H18M9 8h5M9 11h5",
  progress: "M5 20v-6M10 20V9M15 20v-9M20 20V5",
  vocabulary: "M7 4h10a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm2 5h6m-6 4h4",
}

export function NavIcon({ name }: { name: NavItemKey }) {
  return (
    <svg aria-hidden className="size-6 shrink-0" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
```

#### `components/features/navigation/NavLinks.tsx`（新規）

```tsx
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { defineClassNames } from "@/libs/class-names"

import { NavIcon } from "./NavIcon"
import { isNavItemActive, NAV_ITEMS } from "./nav-items"

type NavLinksLayout = "bottom" | "side"

const LIST_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "grid grid-cols-4",
  side: "flex flex-col gap-1",
})

const LINK_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "relative flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus",
  side: "relative flex h-11 items-center justify-center gap-3 rounded-control px-3 text-[15px] transition-[color,background-color] duration-[160ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus lg:justify-start",
})

const ACTIVE_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "font-bold text-fg before:absolute before:inset-x-5 before:top-0 before:h-[3px] before:rounded-b-full before:bg-primary",
  side: "bg-raised font-bold text-fg before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-primary",
})

const IDLE_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "text-fg-muted",
  side: "text-fg-muted hover:bg-raised/60 hover:text-fg",
})

const LABEL_CLASS: Record<NavLinksLayout, string> = defineClassNames({
  bottom: "",
  side: "sr-only lg:not-sr-only",
})

export function NavLinks({ layout }: { layout: NavLinksLayout }) {
  const pathname = usePathname()
  return (
    <ul className={LIST_CLASS[layout]}>
      {NAV_ITEMS.map(item => {
        const isActive = isNavItemActive(pathname, item)
        return (
          <li key={item.key}>
            <Link
              aria-current={isActive ? "page" : undefined}
              className={`${LINK_CLASS[layout]} ${isActive ? ACTIVE_CLASS[layout] : IDLE_CLASS[layout]}`}
              href={item.href}
              title={item.label}
            >
              <NavIcon name={item.key} />
              <span className={LABEL_CLASS[layout]}>{item.label}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
```

#### `components/features/navigation/StreakIndicator.tsx`（新規）

```tsx
export function StreakIndicator({ current, hasStudiedToday }: { current: number, hasStudiedToday: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`size-2.5 rounded-full ${hasStudiedToday ? "bg-primary shadow-glow-primary-sm" : "bg-line-strong"}`} />
      <span aria-hidden className="font-display text-base font-extrabold text-fg tabular-nums">{current}</span>
      <span aria-hidden className="text-xs text-fg-muted">日</span>
      <span className="sr-only">連続学習 {current} 日。{hasStudiedToday ? "今日は学習済み" : "今日はまだ学習していません"}</span>
    </span>
  )
}
```

#### `components/features/navigation/AvatarMenu.tsx`（新規）

```tsx
"use client"

import Link from "next/link"
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react"

import { IconButton } from "@/components/ui/IconButton"
import { UserAvatar } from "@/components/ui/UserAvatar"
import { logoutAction } from "@/features/auth/auth.actions"
import { defineClassNames } from "@/libs/class-names"

import { moveMenuFocusIndex } from "./menu-focus"

const MENU_ITEM_CLASS = defineClassNames("flex h-11 w-full items-center rounded-[9px] px-3 text-left text-sm text-fg hover:bg-raised focus-visible:bg-raised focus-visible:outline-2 focus-visible:outline-focus")

const listMenuItems = (menu: HTMLElement | null): HTMLElement[] =>
  Array.from(menu?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [])

export function AvatarMenu({ avatarUrl, name, placement }: { avatarUrl: string | null, name: string | null, placement: "bottom" | "top" }) {
  const [isOpen, setIsOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!isOpen) return
    listMenuItems(menuRef.current)[0]?.focus()
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return
      setIsOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer)
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer)
  }, [isOpen])

  const moveFocusInMenu = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      setIsOpen(false)
      buttonRef.current?.focus()
      return
    }
    const items = listMenuItems(menuRef.current)
    const next = moveMenuFocusIndex(items.indexOf(document.activeElement as HTMLElement), items.length, event.key, event.shiftKey)
    if (next === null) return
    event.preventDefault()
    items[next]?.focus()
  }

  return (
    <div className="relative">
      <IconButton
        ref={buttonRef}
        aria-controls={isOpen ? menuId : undefined}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        label="アカウントのメニュー"
        onClick={() => setIsOpen(current => !current)}
      >
        <UserAvatar avatarUrl={avatarUrl} className="size-8 text-sm" name={name} size={32} />
      </IconButton>
      {isOpen && (
        <div
          ref={menuRef}
          aria-label="アカウント"
          className={`absolute z-40 w-48 rounded-control border border-line-strong bg-overlay p-1 shadow-float ${
            placement === "top" ? "bottom-full left-0 mb-2" : "top-full right-0 mt-2"
          }`}
          id={menuId}
          role="menu"
          onKeyDown={moveFocusInMenu}
        >
          <Link className={MENU_ITEM_CLASS} href="/settings" role="menuitem" onClick={() => setIsOpen(false)}>設定</Link>
          <form action={logoutAction}>
            <button className={MENU_ITEM_CLASS} role="menuitem" type="submit">ログアウト</button>
          </form>
        </div>
      )}
    </div>
  )
}
```

#### `components/features/navigation/NavStatus.tsx`（新規）

```tsx
import { unstable_rethrow } from "next/navigation"

import { getUserStats } from "@/features/learning-record/get-user-stats"
import { getUser } from "@/features/user/get-user"

import { AvatarMenu } from "./AvatarMenu"
import { StreakIndicator } from "./StreakIndicator"

const ignoreUnlessNavigation = (error: unknown): null => {
  unstable_rethrow(error)
  return null
}

export async function NavStatus({ layout }: { layout: "side" | "top" }) {
  const [user, stats] = await Promise.all([getUser().catch(ignoreUnlessNavigation), getUserStats().catch(ignoreUnlessNavigation)])
  const hasStudiedToday = stats?.streak.recent_days.at(-1)?.has_studied ?? false

  return (
    <div className={layout === "side" ? "flex flex-col items-center gap-3 lg:flex-row lg:justify-between lg:px-2" : "flex items-center gap-3"}>
      {stats && <StreakIndicator current={stats.streak.current} hasStudiedToday={hasStudiedToday} />}
      <AvatarMenu avatarUrl={user?.avatar_url ?? null} name={user?.name ?? null} placement={layout === "side" ? "top" : "bottom"} />
    </div>
  )
}
```

#### `components/features/navigation/AppShell.tsx`（新規）

```tsx
import { Suspense } from "react"

import { Wordmark } from "@/components/ui/Wordmark"

import { NavLinks } from "./NavLinks"
import { NavStatus } from "./NavStatus"

const STATUS_PLACEHOLDER = <div aria-hidden className="h-11 w-28" />

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh sm:pl-[72px] lg:pl-60">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[72px] flex-col border-r border-line bg-canvas/80 px-3 py-4 backdrop-blur-md sm:flex lg:w-60">
        <div className="flex h-11 items-center justify-center lg:justify-start lg:px-3">
          <Wordmark isTextHiddenBelowLg />
        </div>
        <nav aria-label="メイン" className="mt-6">
          <NavLinks layout="side" />
        </nav>
        <div className="mt-auto">
          <Suspense fallback={STATUS_PLACEHOLDER}>
            <NavStatus layout="side" />
          </Suspense>
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-canvas/70 px-4 backdrop-blur-md sm:hidden">
        <Wordmark />
        <div className="ml-auto">
          <Suspense fallback={STATUS_PLACEHOLDER}>
            <NavStatus layout="top" />
          </Suspense>
        </div>
      </header>
      <div className="pb-[calc(56px+env(safe-area-inset-bottom))] sm:pb-0">{children}</div>
      <nav aria-label="メイン" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
        <NavLinks layout="bottom" />
      </nav>
    </div>
  )
}
```

### そのほかの変更

#### `features/auth/auth.actions.ts`（新規）

先頭に `"use server"` を置き、今の `app/settings/actions.ts` の `logoutAction` を中身（catch の中のコメントを含む）を変えずに移す。import は `redirect`（`next/navigation`）・`clearAuthCookies` / `getRefreshToken`（`@/libs/auth`）・`authApi`（`./auth.api`）。

#### `features/learning-record/get-user-stats.ts`（新規）

```ts
import "server-only"

import { cache } from "react"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { learningRecordApi } from "./learning-record.api"

export const getUserStats = cache(async (): Promise<GetUserStatsResponse> => learningRecordApi.getStats())
```

#### `components/ui/Wordmark.tsx`

```tsx
export function Wordmark({ href = "/", isTextHiddenBelowLg = false }: { href?: string, isTextHiddenBelowLg?: boolean }) {
  return (
    <Link
      className="group inline-flex items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      href={href}
    >
      <span
        aria-hidden
        className="size-3 rounded-[3px] bg-primary shadow-glow-primary-sm transition-shadow group-hover:shadow-glow-primary-md"
      />
      <span className={`font-code text-[15px] font-medium tracking-tight text-fg ${isTextHiddenBelowLg ? "sr-only lg:not-sr-only" : ""}`}>tech-english</span>
    </Link>
  )
}
```

#### `app/attempts/[id]/page.tsx`（期限切れの表示）

`<AppHeader current="passages" />` を消し、`ExpiredAttemptNotice` の中身を `<AppShell>` で包む（グループの外なので、ここだけ自分でナビを描く）。

```tsx
    <AppShell>
      <ClearAttemptProgress attemptId={attempt.id} />
      <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
```

#### 型の import のパス

| ファイル | 今 | 後 |
| --- | --- | --- |
| `GoalForm.tsx` | `@/app/settings/actions` | `@/app/(with-nav)/settings/actions` |
| `TimezoneSelect.tsx` | `@/app/settings/actions` | `@/app/(with-nav)/settings/actions` |
| `DeleteAccountForm.tsx` | `@/app/settings/delete-account/actions` | `@/app/(with-nav)/settings/delete-account/actions` |
| `StartAttemptForm.tsx` | `@/app/passages/[id]/actions` | `@/app/(with-nav)/passages/[id]/actions` |

## 動作確認

### テスト

#### `apps/web/test/components/features/navigation/nav-items.test.ts`（新規）

```ts
import { isNavItemActive, NAV_ITEMS, type NavItem, type NavItemKey } from "@/components/features/navigation/nav-items"

const findItem = (key: NavItemKey): NavItem => {
  const item = NAV_ITEMS.find(candidate => candidate.key === key)
  if (!item) throw new Error(`NAV_ITEMS に ${key} が無い`)
  return item
}

describe("isNavItemActive", () => {
  describe("正常系", () => {
    it("ホームは / のときだけ今いる項目にする", () => {
      expect(isNavItemActive("/", findItem("home"))).toBe(true)
      expect(isNavItemActive("/passages", findItem("home"))).toBe(false)
    })

    it("読解は一覧と、その下の開始確認でも今いる項目にする", () => {
      expect(isNavItemActive("/passages", findItem("passages"))).toBe(true)
      expect(isNavItemActive("/passages/42", findItem("passages"))).toBe(true)
    })

    it("進捗は学習履歴でも今いる項目にする", () => {
      expect(isNavItemActive("/progress/history", findItem("progress"))).toBe(true)
    })
  })

  describe("異常系", () => {
    it("区切りでない前方一致は今いる項目にしない", () => {
      expect(isNavItemActive("/passages-archive", findItem("passages"))).toBe(false)
    })

    it("設定ではどの項目も今いる項目にしない", () => {
      expect(NAV_ITEMS.some(item => isNavItemActive("/settings", item))).toBe(false)
    })
  })
})
```

#### `apps/web/test/components/features/navigation/menu-focus.test.ts`（新規）

```ts
import { moveMenuFocusIndex } from "@/components/features/navigation/menu-focus"

describe("moveMenuFocusIndex", () => {
  describe("正常系", () => {
    it("下と Tab は次へ、最後の次は最初に戻る", () => {
      expect(moveMenuFocusIndex(0, 2, "ArrowDown", false)).toBe(1)
      expect(moveMenuFocusIndex(1, 2, "Tab", false)).toBe(0)
    })

    it("上と Shift+Tab は前へ、最初の前は最後に戻る", () => {
      expect(moveMenuFocusIndex(0, 2, "ArrowUp", false)).toBe(1)
      expect(moveMenuFocusIndex(1, 2, "Tab", true)).toBe(0)
    })

    it("Home と End は端へ移る", () => {
      expect(moveMenuFocusIndex(1, 3, "Home", false)).toBe(0)
      expect(moveMenuFocusIndex(0, 3, "End", false)).toBe(2)
    })
  })

  describe("異常系", () => {
    it("メニューの外にフォーカスがあるときは、下で最初・上で最後へ移る", () => {
      expect(moveMenuFocusIndex(-1, 2, "ArrowDown", false)).toBe(0)
      expect(moveMenuFocusIndex(-1, 2, "ArrowUp", false)).toBe(1)
    })

    it("ほかのキーと、項目が無いときは移らない", () => {
      expect(moveMenuFocusIndex(0, 2, "a", false)).toBeNull()
      expect(moveMenuFocusIndex(0, 0, "ArrowDown", false)).toBeNull()
    })
  })
})
```

#### `apps/web/test/components/features/navigation/AvatarMenu.test.tsx`（新規）

```tsx
import { fireEvent, render, screen } from "@testing-library/react"

import { AvatarMenu } from "@/components/features/navigation/AvatarMenu"

vi.mock("@/features/auth/auth.actions", () => ({ logoutAction: vi.fn() }))

describe("AvatarMenu", () => {
  describe("正常系", () => {
    it("開くと最初の項目にフォーカスし、Esc で閉じてアバターに戻す", () => {
      render(<AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />)
      const button = screen.getByRole("button", { name: "アカウントのメニュー" })

      fireEvent.click(button)
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)

      fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })
      expect(screen.queryByRole("menu")).toBeNull()
      expect(button).toBe(document.activeElement)
    })

    it("Tab でメニューの外に出ず、項目の間を回る", () => {
      render(<AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />)
      fireEvent.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" })
      expect(screen.getByRole("menuitem", { name: "ログアウト" })).toBe(document.activeElement)

      fireEvent.keyDown(screen.getByRole("menu"), { key: "Tab" })
      expect(screen.getByRole("menuitem", { name: "設定" })).toBe(document.activeElement)
    })
  })

  describe("異常系", () => {
    it("メニューの外を押すと閉じる", () => {
      render(<AvatarMenu avatarUrl={null} name="Alice" placement="bottom" />)
      fireEvent.click(screen.getByRole("button", { name: "アカウントのメニュー" }))

      fireEvent.pointerDown(document.body)
      expect(screen.queryByRole("menu")).toBeNull()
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

- `pnpm --filter web build` の出力の Route の一覧に、`/`・`/passages`・`/passages/[id]`・`/passages/random`・`/vocabulary`・`/vocabulary/session`・`/progress`・`/progress/history`・`/settings`・`/settings/delete-account`・`/settings/delete-account/done`・`/attempts/[id]`・`/attempts/[id]/result` が 1 つずつ出る（グループの中と外で同じ URL ができていない）
- Lighthouse（モバイル、`pnpm --filter web build && pnpm --filter web start`）で `/` と `/passages` の Performance 80 以上・Accessibility 95 以上（C11。ナビはホームと一覧の画面を変えるため）

before / after を `docs/screenshots/web-global-nav/{before,after}-{番号}-{画面}-{375,768,1280}.png` に撮る。

| 番号 | 画面 | 状態 |
| --- | --- | --- |
| 01 | `/` | alice（今日学習済み・明かりが灯る） |
| 02 | `/passages` | 一覧 |
| 03 | `/vocabulary` | カードあり |
| 04 | `/progress/history` | 「進捗」に今いる印 |
| 05 | `/settings` | どの項目にも印が無い。アバターのメニューを開いた状態 |
| 06 | `/attempts/[id]`・`/vocabulary/session` | ナビが出ない（after だけ） |
| 07 | `/` | bob（明かりが暗い・0 日） |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常 | alice、今日 1 問解いた | 375px・768px・1280px で、各ページからナビの 4 項目を 1 回ずつ押す | どのページからも 1 回の操作で行け、今いる印が移る |
| 正常（キーボード） | alice | Tab でナビの項目とアバターに移り、Enter で開く・`↓` `Tab` で移る・`Esc` で閉じる | フォーカスが見え、メニューの外に出ず、`Esc` でアバターに戻る |
| 正常（ログアウト） | alice | アバターのメニューの「ログアウト」 | `/sign-in` に移り、もう一度 `/` を開くとログインに案内される |
| 空 | bob、何もしない | `/` を開く | 連続学習日数が「0 日」で明かりが暗い。読み上げは「連続学習 0 日。今日はまだ学習していません」 |
| ナビを出さない画面 | alice | 解答（`/attempts/[id]`）・単語帳の 1 回分・結果 | ナビが出ない |
| 境界（戻ったときの日数） | bob | 1 問解いて提出し、結果から「マイページへ」で `/` に戻る | 連続学習日数が「1 日」になり、明かりが灯る |
| エラー | alice | 存在しない問題（`/passages/999999`） | 404 の画面（ナビなし。root の `not-found.tsx`） |
| 境界（幅） | alice | 640px・1024px ちょうど | 640px でアイコンだけのサイドバー、1024px でラベルつきのサイドバーに切り替わる。横スクロールが出ない |

データの戻し方：bob の提出は dev の記録として残してよい。戻すときは `reading_attempts` テーブルの bob（id 41）の行を消す。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 375px・768px・1280px の各幅で、全ページ（ナビのあるページ）からナビの全項目に 1 回の操作で行ける | 上の D3 の「正常」とスクリーンショット |
| キーボードだけでナビとアバターのメニューを操作できる（Tab・Enter・Esc） | D3 の「キーボード」、`AvatarMenu.test.tsx` |
| 解答・単語帳の 1 回分ではナビが出ない | スクリーンショット 06 |
| HTB・Duolingo のナビとの比較表（品質ゲートの C） | 下の表を PR に載せる |
| ★ `AppHeader` が残っていない | `grep -rn "AppHeader" apps/web/src --include='*.tsx' \| grep -v "apps/web/src/app/mock/"` が何も返さない |
| ★ Lighthouse（モバイル）で `/` と `/passages` が Performance 80 以上・Accessibility 95 以上（C11） | 結果を PR に載せる |
| ★ 押せる物が 375px で 44px 四方以上（C5） | 下のタブ・アバター・メニューの項目を DOM で測る |

比較表の観点（「上回る / 同等 / 劣る」と根拠のスクリーンショット）。

| 観点 | 参考 |
| --- | --- |
| 項目の数と、迷わずに主な機能へ行けるか | HTB の左のサイドバー、Duolingo の web の左のサイドバー |
| 今いる場所が色以外でも分かるか | 同上 |
| スマホで親指が届くか（下のタブ） | Duolingo のアプリの下のタブ |
| 連続学習日数がいつも見えるか | Duolingo の上のバーの連続日数 |
| アカウントの操作（設定・ログアウト）の場所 | HTB のアバターのメニュー |
| キーボードで操作できるか | ― |

## 次の step での利用

- **step7（M1-7 ホームの器）**: `(with-nav)/page.tsx` を消し、`(with-nav)/(home)/page.tsx` にホームを置く。`getUserStats` をホームでも使う（ナビと 1 回の取得）
- **step9（M1-9 読み込み中）**: `(with-nav)/**/loading.tsx` の骨組みは、ナビの内側（本文の場所）だけに出る
- **M2-4（XP の表示）**: `NavStatus` の連続学習日数の右に `XpIndicator` を足す（[未決 8](../README.md#未決事項)）
- **M3-3（文法の章の一覧）**: `NAV_ITEMS` の 4 番目に「文法」（`/grammar`、前方一致）を足し、`NavIcon` にアイコンを足す。下のタブは `grid-cols-5` にする
- **M3-4（節の解説）**: 節を読むときにサイドバーをアイコンだけに畳む（`AppShell` に畳む状態を足す）
- **M3-8（ログインなしで解説を読む）**: ログインしていないときの `NavStatus`（アバターの代わりに「ログイン」）
- **M5-5（プランの画面）**: アバターのメニューに「プラン」を足す
- **意図的に省いたもの**: グループの `error.tsx`（エラーでもナビを残す）、ナビのアイコンの正式なデザイン、ルミの顔の連続日数の印
