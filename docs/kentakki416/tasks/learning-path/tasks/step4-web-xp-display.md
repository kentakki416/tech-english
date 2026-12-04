# step4: XP の表示（M2-4）

XP が増えたことが分かるようにする。ナビ（`NavStatus`）の連続学習日数の右に XP の累計を出し、読解の結果画面と単語帳のふりかえりに「得た XP」と内訳を出す。得た XP は 0 から数が増える動きで出し、`prefers-reduced-motion` では動かさずに最後の値を出す。仕様は [README の「XP」](../README.md#xp)。

値はすべて api が返したものを描く（R5）。結果画面は `GET /api/attempt/:id` の `rewards.xp`（step1 で `submittedAttemptSchema` に足す）、ふりかえりは単語帳の答えのレスポンスの `rewards.xp` を 1 回分の保存できた答えだけ足し合わせ、累計は `GET /api/user/stats` の `xp.total` を使う。重みの計算は web に書かない。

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

| Route | コンポーネント | 変わること |
| --- | --- | --- |
| ナビのあるページ全部（`app/(with-nav)/**`） | `AppShell`・`NavStatus`（Server・async） | 連続学習日数の右に XP の累計。1024px 以上では、連続学習日数と XP をまとめてサイドバーの上（ロゴの下）に上げ、アバターは左下に残す（D37 (1)・D59） |
| `/attempts/[id]/result` | `page.tsx`（Server）→ `ResultScreen`（Client） | 点数の下に「得た XP」と内訳と累計 |
| `/vocabulary/session` | `page.tsx`（Server）→ `VocabularySession`（Client）→ `SessionReview` | ふりかえりに「得た XP」と内訳と累計 |

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/user/stats` | ナビ（今のまま）、結果画面とふりかえりの累計（新しく） | Server Component（`getUserStats`。`cache`） | 必須 |
| `GET /api/attempt/:id` | 結果画面（今のまま。`rewards` が足される） | Server Component（`attemptApi.getDetail`） | 必須 |
| `POST /api/vocabulary/review` | 単語帳の 1 枚の答え（今のまま。`rewards` が足される） | Server Action（`reviewVocabularyCardAction`） | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/features/xp/xp-labels.ts`（新規） | XP の数の書き方、内訳の行の名前。内訳の 1 行の型は `@repo/api-schema` の `XpBreakdownItemResponse` を使う（F6） |
| `apps/web/src/features/xp/count-up.ts`（新規） | 数が増える動きの途中の値 |
| `apps/web/src/features/vocabulary/session-rewards.ts`（新規） | 1 回分の答えの報酬を足し合わせる |
| `apps/web/src/libs/prefers-reduced-motion.ts`（新規） | `prefers-reduced-motion` を読む（`usePrefersReducedMotion`・`readPrefersReducedMotion`。step6・step10 も使う）。main の `use-card-tilt.ts`・`FlashCard.tsx` と #181 の `BottomActionBar.tsx` にも同じ `matchMedia` の 1 行があるが、置き換えはこの step の範囲の外（A1）。新しく書く部品だけがこれを使う |
| `apps/web/src/components/features/xp/use-count-up.ts`（新規） | 数が増える動きのフック |
| `apps/web/src/components/features/xp/XpReward.tsx`（新規） | 「得た XP」・内訳・累計 |
| `apps/web/src/components/features/navigation/XpIndicator.tsx`（新規） | ナビの XP の累計 |
| `apps/web/src/components/features/navigation/NavStatus.tsx` | `XpIndicator` を足す。同じファイルの取得中の空の場所（`NavStatusPlaceholder` の `PLACEHOLDER_SIZE_CLASS`）の寸法を、XP を足した後の大きさに合わせる |
| `apps/web/src/components/features/navigation/AppShell.tsx` | 1024px 以上で、連続学習日数と XP の場所をサイドバーの左下からロゴの下に移す。アバターは左下に残す（D37 (1)・D59） |
| `apps/web/src/app/attempts/[id]/result/page.tsx` | `getUserStats` を並べて取得し、累計を渡す |
| `apps/web/src/app/attempts/[id]/result/loading.tsx` | 骨組みに XP の区画の箱を足す（読み込み後にずれないように） |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | 点数の区画の下に `XpReward` |
| `apps/web/src/app/vocabulary/session/actions.ts` | 保存できたときに `rewards` を返す |
| `apps/web/src/app/vocabulary/session/page.tsx` | `getUserStats` を並べて取得し、1 回分の前の累計を渡す |
| `apps/web/src/components/features/vocabulary/VocabularySession.tsx` | 答えに `rewards` を持たせる |
| `apps/web/src/components/features/vocabulary/SessionReview.tsx` | `XpReward` |
| `apps/web/test/features/xp/xp-labels.test.ts`・`count-up.test.ts`（新規）・`apps/web/test/features/vocabulary/session-rewards.test.ts`（新規） | テスト |
| `docs/screenshots/web-xp-display/` | before / after |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ナビ | [screens.md の「全画面に共通すること」](../../../relaunch/design/screens.md#全画面に共通すること) | XP は藤色（`select`）。黄緑は進捗、藤色は XP と分ける |
| 文法の確認問題の見出し | screens.md の「節のページ」 | 「+15 XP」を藤色で出す作り（数字は Rubik）。結果画面の「+XP」も同じ色と書体にそろえる |
| 試作 | `relaunch/design/prototypes/index.html` | 数字は Rubik 800〜900、`tabular-nums`。ただしナビの数字は Rubik にしない（D33 (1)。下の設計方針） |

モックとの違い：screens.md の進捗の「今週の XP」のカードは M6-4 で作る。この step はナビの累計と完了の画面だけ。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step1（M2-1） | `rewards.xp`（`earned`・`breakdown`）、`GET /api/user/stats` の `xp` | 前提 |
| M1-5（design-foundation の step5） | `NavStatus`・`getUserStats`（`cache`） | 前提 |
| M1-3（design-foundation の step3） | ボタンの部品（`ResultScreen`・`SessionReview` のボタンは M1-3 で置き換え済み） | 前提 |
| M1-9（design-foundation の step9） | `app/attempts/[id]/result/loading.tsx` | 前提（M1-9 のマージの後に着手する。結果の画面の骨組みは M1-9 が作る）。骨組みに XP の箱を足す |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant P as result/page.tsx（Server）
    participant S as ResultScreen（Client）
    participant X as XpReward
    participant API as Express API

    U->>P: /attempts/:id/result を開く
    par
        P->>API: GET /api/attempt/:id（rewards 付き）
    and
        P->>API: GET /api/user/stats（cache。失敗なら null）
    end
    API-->>P: 結果と rewards.xp、stats.xp.total
    P->>S: result・xpTotal
    S->>X: earned・breakdown・total
    X->>X: buildXpBreakdownLines（内訳の行）
    X->>X: useCountUp（reduced motion なら最後の値）
    X-->>U: +25 XP（数が増える）と内訳と累計
```

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant V as VocabularySession（Client）
    participant A as reviewVocabularyCardAction
    participant API as Express API
    participant R as SessionReview

    U->>V: カードに答える（10 枚まで）
    loop 1 枚ごと（保存を待たずに次へ）
        V->>A: 答え
        A->>API: POST /api/vocabulary/review
        API-->>A: due_date・stage・rewards
        A-->>V: status: saved と rewards
    end
    V->>R: answers（rewards 付き）・1 回分の前の累計
    R->>R: summarizeSessionXp（保存できた答えだけ足す）
    R-->>U: +10 XP と内訳と累計
```

### 処理の流れ

1. ナビ：`NavStatus` は今と同じく `getUserStats` で取得し、`stats.xp.total` を `XpIndicator` に渡す（取得に失敗したら連続学習日数と同じく出さない）
2. 結果画面：`page.tsx` が `loadAttempt` と `getUserStats` を並べて取得する。統計の失敗は累計を出さないだけにする
3. `ResultScreen` が `result.rewards.xp` と累計を `XpReward` に渡す
4. `XpReward` は `buildXpBreakdownLines` で内訳の行を作り、得た XP を `useCountUp` で 0 から数え上げる
5. 単語帳：`reviewVocabularyCardAction` が保存できた答えの `rewards` を返し、`VocabularySession` が答えに持たせる
6. ふりかえり：`summarizeSessionXp` が保存できた答えの XP と内訳を足し、`page.tsx` が渡した 1 回分の前の累計に得た XP を足して累計にする

## 画面の状態

| 場所 | 状態 | 出す内容 |
| --- | --- | --- |
| ナビ | 統計を取れた | 藤色の数字と「XP」（「1,240 XP」）。読み上げは「累計 1240 XP」 |
| ナビ | 統計を取れない | 出さない（連続学習日数と同じ） |
| 結果画面 | 得た XP が 1 以上 | 見出し「得た XP」、大きな「+25 XP」（数が増える）、内訳の行（「初めての問題を提出 +10」「正解 3 問 +15」）、右上に「累計 1,240 XP」 |
| 結果画面 | 統計を取れない | 累計の行だけ出さない |
| ふりかえり | 保存できた答えがある | 「+10 XP」と内訳（「単語 10 枚 +10」）、累計 |
| ふりかえり | 保存中の答えがある | 「XP を計算しています」（数は出さない）。保存が終われば数を出す |
| ふりかえり | 得た XP が 0（全部保存に失敗した・今日の分でないカードだけだった） | 「この回で得た XP はありません」。保存に失敗したカードは今の「もう一度送る」で送り直すと数に入る |
| どこでも | `prefers-reduced-motion: reduce` | 数は動かさず、最初から最後の値 |

内訳の行の名前：

| `kind` | 行の名前 | 例 |
| --- | --- | --- |
| `reading_first_submission` | 初めての問題を提出 | +10 |
| `reading_repeat_submission` | 解いたことのある問題を提出 | +5 |
| `reading_correct_answers` | 正解 {count} 問 | 正解 3 問 +15 |
| `vocabulary_review` | 単語 {count} 枚 | 単語 10 枚 +10 |
| `unit_completed` | ユニットを完了 | +20 |

`amount` が 0 の行（正解 0 問）は出さない。

## 設計方針

- **XP の色は藤色（`select`）**。黄緑は進捗とボタンの色なので、XP に使うと主要ボタンと紛れる（screens.md）
- **数字の書体は、結果画面とふりかえりの「得た XP」だけ Rubik（`font-display`）にし、ナビの累計は UI の書体（Plex Sans JP 700、`font-bold`）にする**（D33 (1)）。ナビは全ページに出るので、ナビで Rubik を使うと Rubik を使わないホームでも字形（35KB）を読み、`/` の Lighthouse が下がる（M1-5 で連続学習日数の数字を Rubik から戻したのと同じ理由。`StreakIndicator.tsx` のコメント）。結果画面とふりかえりは C11 の対象の画面ではない
- **値は api の値をそのまま描く**。内訳の行は api の `breakdown` の順に並べ、名前だけを web で付ける（`xp-labels.ts`）。重み（初めて 10・正解 5 など）を web に書かない（R5・F6）
- **累計は統計（`GET /api/user/stats`）の値**。結果画面とふりかえりはナビの外の画面（解答・結果・1 回分はナビを出さない）なので、そこでも累計を出してロードマップの完了条件「得た XP と累計が api の値と一致」を満たす。結果画面は提出の後に取るので、この提出の分が入った累計になる。ふりかえりは 1 回分の前に取った累計に、この回で得た XP を足す（別の端末で同時に学んだときだけずれるが、ナビに戻れば正しい値になる）
- **ふりかえりの XP は保存できた答えだけ**を足す。保存に失敗した答えは api に届いていないので XP も無い。送り直して保存できれば足される
- **数が増える動きは 600ms、最初は速く最後はゆっくり**（`ease-out-soft` と同じ考え方の 3 次の減速）。途中の値は純関数 `calculateCountUpValue` にしてテストする
- **reduced motion は `useSyncExternalStore` で `matchMedia` を読む**。effect の中で同期に `setState` しない（`eslint-plugin-react-hooks` 7 の規則）。サーバーの描画では 0 から始め、reduced motion の人にはハイドレーションのときに最後の値に変わる（動きではなく値の切り替え）。読み上げには最初から最後の値を `sr-only` で渡す
- **+XP を出すのは完了の画面だけ**（B8）。解答中・カードをめくっている間は出さない。ナビの累計は B8 の対象外（品質ゲートの B8 に D27 として書き足し済み）
- **1024px 以上では、連続学習日数と XP をまとめてサイドバーの上（ロゴの下）に出す**（D37 (1)）。M1-5 ではサイドバーの左下に 16px で出していて、Duolingo の web（右の列の上）や HTB（上の帯の右）より目に入りにくかった（#171 の相互レビュー）。M1-5 の `NavStatus` は連続学習日数とアバターを 1 つの塊で描くので、1024px 以上では連続学習日数と XP の塊とアバターを分け、アバター（設定とログアウトの入口）は左下に残す（D59。サイドバーの左下に自分のメニューを置く形は Slack・Discord など広く使われ、M1-5 から位置を変えないので慣れた人を迷わせない。上を学習の数字だけにする）。640〜1023px のアイコンだけのサイドバーと 640px 未満の上のバーは今の場所のまま。同じ値を幅ごとに 2 か所に描くときは、出さない方を `hidden`（`display: none`）にして読み上げで 2 回読ませない。`getUserStats` は `cache` で包んであるので、2 か所で呼んでも取得は 1 回
- **サイドバーの高さが低い画面でも項目とアバターを隠さない**（C13）。1024px 以上でロゴの下に数字の塊を足すと項目の場所が狭くなる。今の `AppShell` と同じく項目の場所（`nav`）だけをスクロールさせ、数字の塊とアバターは `shrink-0` にする。1280×600 で項目の場所がスクロールし、アバターが画面に残ることを確かめる
- **取得中の空の場所の寸法も一緒に直す**。M1-5 は取得の間に、取得後と同じ大きさの空の場所（`NavStatus.tsx` の `NavStatusPlaceholder`）を置き、読み込み後にナビの中の物が動かないようにしている（C10）。XP を足すと中身の高さ・幅が変わるので、同じファイルの `PLACEHOLDER_SIZE_CLASS` を合わせないと、640〜1023px のサイドバーで読み込み後に連続学習日数とアバターの位置が動く
- 結果画面の XP の区画は、点数の区画のすぐ下に置く（分析の提言の「結果 → 得た XP → 連続日数 → ボードへ」の順。連続日数とマスは step7）
- 結果画面の骨組み（M1-9 の `loading.tsx`）に XP の区画と同じ高さの箱を足す。区画が増えた分だけ読み込み後に下がずれるため（C10）

## 対応内容

### `apps/web/src/features/xp/xp-labels.ts`（新規）

```ts
import type { XpBreakdownItemResponse } from "@repo/api-schema"

export type XpBreakdownLine = {
  amount: number
  kind: XpBreakdownItemResponse["kind"]
  label: string
}

const XP_AMOUNT_FORMAT = new Intl.NumberFormat("ja-JP")

export const formatXpAmount = (amount: number): string => XP_AMOUNT_FORMAT.format(amount)

const describeXpBreakdownItem = (item: XpBreakdownItemResponse): string => {
  switch (item.kind) {
  case "reading_correct_answers":
    return `正解 ${item.count} 問`
  case "reading_first_submission":
    return "初めての問題を提出"
  case "reading_repeat_submission":
    return "解いたことのある問題を提出"
  case "unit_completed":
    return "ユニットを完了"
  case "vocabulary_review":
    return `単語 ${item.count} 枚`
  }
}

export const buildXpBreakdownLines = (breakdown: readonly XpBreakdownItemResponse[]): XpBreakdownLine[] =>
  breakdown
    .filter(item => item.amount > 0)
    .map(item => ({ amount: item.amount, kind: item.kind, label: describeXpBreakdownItem(item) }))
```

### `apps/web/src/features/xp/count-up.ts`（新規）

```ts
export const COUNT_UP_DURATION_MS = 600

export const calculateCountUpValue = ({
  durationMs,
  elapsedMs,
  target,
}: {
  durationMs: number
  elapsedMs: number
  target: number
}): number => {
  if (durationMs <= 0 || elapsedMs >= durationMs) return target
  if (elapsedMs <= 0) return 0
  const progress = elapsedMs / durationMs
  return Math.round(target * (1 - (1 - progress) ** 3))
}
```

### `apps/web/src/features/vocabulary/session-rewards.ts`（新規）

```ts
import type { LearningActivityRewards, XpBreakdownItemResponse } from "@repo/api-schema"

export type SessionAnswerRewards = {
  rewards: LearningActivityRewards | null
}

export type SessionXpSummary = {
  breakdown: XpBreakdownItemResponse[]
  earned: number
}

const mergeXpBreakdowns = (lists: readonly (readonly XpBreakdownItemResponse[])[]): XpBreakdownItemResponse[] => {
  const merged = new Map<XpBreakdownItemResponse["kind"], XpBreakdownItemResponse>()
  for (const item of lists.flat()) {
    const current = merged.get(item.kind)
    merged.set(item.kind, current
      ? { amount: current.amount + item.amount, count: current.count + item.count, kind: item.kind }
      : { ...item })
  }
  return [...merged.values()]
}

export const summarizeSessionXp = (answers: readonly SessionAnswerRewards[]): SessionXpSummary => {
  const saved = answers.flatMap(answer => (answer.rewards ? [answer.rewards] : []))
  return {
    breakdown: mergeXpBreakdowns(saved.map(rewards => rewards.xp.breakdown)),
    earned: saved.reduce((sum, rewards) => sum + rewards.xp.earned, 0),
  }
}
```

### `apps/web/src/libs/prefers-reduced-motion.ts`（新規）

```ts
"use client"

import { useSyncExternalStore } from "react"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

const subscribe = (listener: () => void) => {
  const media = window.matchMedia(REDUCED_MOTION_QUERY)
  media.addEventListener("change", listener)
  return () => media.removeEventListener("change", listener)
}

export const readPrefersReducedMotion = (): boolean => window.matchMedia(REDUCED_MOTION_QUERY).matches

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, readPrefersReducedMotion, () => false)
}
```

### `apps/web/src/components/features/xp/use-count-up.ts`（新規）

```ts
"use client"

import { useEffect, useState } from "react"

import { calculateCountUpValue, COUNT_UP_DURATION_MS } from "@/features/xp/count-up"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

export function useCountUp(target: number): number {
  const isReducedMotion = usePrefersReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (isReducedMotion) return
    let frame = 0
    const startedAt = performance.now()
    const step = (now: number) => {
      const next = calculateCountUpValue({ durationMs: COUNT_UP_DURATION_MS, elapsedMs: now - startedAt, target })
      setValue(next)
      if (next < target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [isReducedMotion, target])

  return isReducedMotion ? target : value
}
```

### `apps/web/src/components/features/xp/XpReward.tsx`（新規）

```tsx
"use client"

import type { XpBreakdownItemResponse } from "@repo/api-schema"

import { buildXpBreakdownLines, formatXpAmount } from "@/features/xp/xp-labels"

import { useCountUp } from "./use-count-up"

export function XpReward({
  breakdown,
  earned,
  isPending = false,
  total,
}: {
  breakdown: readonly XpBreakdownItemResponse[]
  earned: number
  isPending?: boolean
  total: number | null
}) {
  const shownEarned = useCountUp(isPending ? 0 : earned)
  const lines = buildXpBreakdownLines(breakdown)

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-fg">得た XP</h2>
        {total !== null && !isPending && (
          <p className="text-xs text-fg-muted">
            累計 <span className="font-display text-sm font-extrabold text-fg tabular-nums">{formatXpAmount(total)}</span> XP
          </p>
        )}
      </div>
      {isPending ? (
        <p className="mt-2 text-sm text-fg-muted">XP を計算しています</p>
      ) : earned === 0 ? (
        <p className="mt-2 text-sm text-fg-muted">この回で得た XP はありません</p>
      ) : (
        <>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span aria-hidden className="inline-block min-w-[3ch] font-display text-[40px] leading-none font-black text-select tabular-nums">
              +{formatXpAmount(shownEarned)}
            </span>
            <span aria-hidden className="font-display text-base font-extrabold text-select">XP</span>
            <span className="sr-only">{earned} XP を得ました</span>
          </p>
          <ul className="mt-3 space-y-1.5 text-sm">
            {lines.map(line => (
              <li key={line.kind} className="flex items-baseline justify-between gap-3">
                <span className="text-fg-muted">{line.label}</span>
                <span className="font-display font-bold text-fg tabular-nums">+{formatXpAmount(line.amount)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
```

### `apps/web/src/components/features/navigation/XpIndicator.tsx`（新規）

```tsx
import { formatXpAmount } from "@/features/xp/xp-labels"

export function XpIndicator({ total }: { total: number }) {
  return (
    <span className="inline-flex items-baseline gap-1">
      <span aria-hidden className="text-base font-bold text-select tabular-nums">{formatXpAmount(total)}</span>
      <span aria-hidden className="text-xs text-fg-muted">XP</span>
      <span className="sr-only">累計 {total} XP</span>
    </span>
  )
}
```

### `apps/web/src/components/features/navigation/NavStatus.tsx`

連続学習日数の右に足す（M1-5 の [step5 の「XP の場所」](../../design-foundation/tasks/step5-web-global-nav.md)）。

```tsx
import { XpIndicator } from "./XpIndicator"
```

```tsx
      {stats && <StreakIndicator current={stats.streak.current} hasStudiedToday={hasStudiedToday} />}
      {stats && <XpIndicator total={stats.xp.total} />}
```

640〜1023px のアイコンだけのサイドバー（幅 72px）では縦に並ぶ。5 桁（「12,340」）でも 72px に収まることをスクリーンショットで確かめる。

同じファイルの `PLACEHOLDER_SIZE_CLASS`（取得中の空の場所）を、XP を足した後の大きさに合わせる。`side` は 640〜1023px で縦に XP の 1 行分だけ高くなり、`top`（640px 未満の上のバー）の `w-28` は XP の幅だけ広がる。取得の前後で連続学習日数とアバターの位置が動かないことを、375px と 768px で DOM の位置を比べて確かめる。

1024px 以上では、連続学習日数と XP を `AppShell` のサイドバーのロゴの下に出す（D37 (1)。設計方針）。

### `apps/web/src/app/attempts/[id]/result/page.tsx`

```tsx
import { getUserStats } from "@/features/learning-record/get-user-stats"
```

```tsx
export default async function AttemptResultPage({ params }: Props) {
  const { id } = await params
  const [attempt, stats] = await Promise.all([
    loadAttempt(id),
    getUserStats().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  if (attempt === null) notFound()

  switch (attempt.status) {
  case "submitted":
    return (
      <>
        <ResultScreen result={attempt} xpTotal={stats?.xp.total ?? null} />
        <ClearAttemptProgress attemptId={attempt.id} />
      </>
    )
  case "in_progress":
    redirect(`/attempts/${attempt.id}`)
  case "expired":
    redirect(`/passages/${attempt.passage.id}`)
  }
}
```

### `apps/web/src/components/features/attempt/ResultScreen.tsx`

```tsx
import { XpReward } from "@/components/features/xp/XpReward"
```

```tsx
export function ResultScreen({ result, xpTotal }: { result: SubmittedAttempt, xpTotal: number | null }) {
```

点数の区画（`ScoreSquares` と「問正解」・時間・アシストの `<section>`）の直後、設問ごとの結果の `<section>` の前に足す。

```tsx
          <section aria-label="得た XP" className="border-b border-line px-5 py-5 sm:px-6">
            <XpReward breakdown={result.rewards.xp.breakdown} earned={result.rewards.xp.earned} total={xpTotal} />
          </section>
```

### `apps/web/src/app/attempts/[id]/result/loading.tsx`

M1-9 の骨組みの、点数の区画の箱の下に足す（`XpReward` の高さ：見出し・大きな数・内訳 2〜3 行）。

```tsx
        <div className="border-b border-line px-5 py-5 sm:px-6">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="mt-2 h-10 w-32" />
          <Skeleton className="mt-3 h-14 w-full" />
        </div>
```

### `apps/web/src/app/vocabulary/session/actions.ts`

保存できたときに、この答えの報酬も返す（型の上のコメントの「答えた後の段階と次に出す日」に「この答えの報酬」を足す）。

```ts
import { type LearningActivityRewards, type ReviewVocabularyCardRequest, reviewVocabularyCardRequestSchema } from "@repo/api-schema"
```

```ts
export type ReviewVocabularyCardActionResult =
  | { dueDate: string | null, rewards: LearningActivityRewards, stage: number, status: "saved" }
  | { status: "failed" }
```

```ts
    const card = await vocabularyApi.review(parsed.data)
    return { dueDate: card.due_date, rewards: card.rewards, stage: card.stage, status: "saved" }
```

### `apps/web/src/app/vocabulary/session/page.tsx`

```tsx
import { getUserStats } from "@/features/learning-record/get-user-stats"
```

```tsx
export default async function VocabularySessionPage() {
  const [session, stats] = await Promise.all([
    vocabularyApi.getSession(),
    getUserStats().catch(() => null),
  ]).catch(redirectIfSessionRejected)
  const summary = session.cards.length === 0 ? await vocabularyApi.getSummary().catch(redirectIfSessionRejected) : null

  return (
    <VocabularySession
      key={crypto.randomUUID()}
      cards={session.cards}
      initialXpTotal={stats?.xp.total ?? null}
      nextDueDate={summary?.next_due_date ?? null}
      reviewAction={reviewVocabularyCardAction}
    />
  )
}
```

（`key` の上の今のコメントは残す）

### `apps/web/src/components/features/vocabulary/VocabularySession.tsx`

```tsx
export function VocabularySession({
  cards,
  initialXpTotal,
  nextDueDate,
  reviewAction,
}: {
  cards: VocabularyCard[]
  initialXpTotal: number | null
  nextDueDate: string | null
  reviewAction: ReviewAction
}) {
```

```tsx
      startSaving(() => {
        setAnswers(previous => previous.map(item => (item.clientReviewId === target.clientReviewId
          ? { ...item, rewards: result.status === "saved" ? result.rewards : item.rewards, saveStatus: result.status }
          : item)))
      })
```

```tsx
    const next: CardAnswer = { activeSeconds, clientReviewId: crypto.randomUUID(), grade, lemma: current.lemma, rewards: null, saveStatus: "saving" }
```

```tsx
          <SessionReview answers={answers} cards={cards} initialXpTotal={initialXpTotal} onRetrySave={retryFailed} />
```

### `apps/web/src/components/features/vocabulary/SessionReview.tsx`

`CardAnswer` に `rewards` を足す（型の上のコメントはそのまま）。

```tsx
import type { LearningActivityRewards, ReviewVocabularyCardRequest } from "@repo/api-schema"

import { XpReward } from "@/components/features/xp/XpReward"
import { summarizeSessionXp } from "@/features/vocabulary/session-rewards"
```

```tsx
export type CardAnswer = {
  activeSeconds: number
  clientReviewId: string
  grade: ReviewVocabularyCardRequest["grade"]
  lemma: string
  rewards: LearningActivityRewards | null
  saveStatus: "failed" | "saved" | "saving"
}
```

```tsx
export function SessionReview({
  answers,
  cards,
  initialXpTotal,
  onRetrySave,
}: {
  answers: CardAnswer[]
  cards: VocabularyCard[]
  initialXpTotal: number | null
  onRetrySave: () => void
}) {
```

```tsx
  const xp = summarizeSessionXp(answers)
```

覚えた / まだの数と進み具合のマスの下に足す。

```tsx
      <Panel as="div" className="mt-6">
        <XpReward
          breakdown={xp.breakdown}
          earned={xp.earned}
          isPending={isSaving}
          total={initialXpTotal === null ? null : initialXpTotal + xp.earned}
        />
      </Panel>
```

（`import { Panel } from "@/components/ui/Panel"` を足す。`as="div"` にして、ふりかえりの見出しの階層に区画を増やさない）

## 動作確認

### テスト

#### `apps/web/test/features/xp/xp-labels.test.ts`（新規）

```ts
import { buildXpBreakdownLines, formatXpAmount } from "@/features/xp/xp-labels"

describe("formatXpAmount", () => {
  describe("正常系", () => {
    it("3 桁ごとにカンマを入れる", () => {
      expect(formatXpAmount(0)).toBe("0")
      expect(formatXpAmount(1240)).toBe("1,240")
      expect(formatXpAmount(12340)).toBe("12,340")
    })
  })
})

describe("buildXpBreakdownLines", () => {
  describe("正常系", () => {
    it("読解の内訳に名前を付け、api の順に並べる", () => {
      expect(buildXpBreakdownLines([
        { amount: 10, count: 1, kind: "reading_first_submission" },
        { amount: 15, count: 3, kind: "reading_correct_answers" },
        { amount: 20, count: 1, kind: "unit_completed" },
      ])).toEqual([
        { amount: 10, kind: "reading_first_submission", label: "初めての問題を提出" },
        { amount: 15, kind: "reading_correct_answers", label: "正解 3 問" },
        { amount: 20, kind: "unit_completed", label: "ユニットを完了" },
      ])
    })

    it("解き直しと単語の名前", () => {
      expect(buildXpBreakdownLines([
        { amount: 5, count: 1, kind: "reading_repeat_submission" },
        { amount: 10, count: 10, kind: "vocabulary_review" },
      ]).map(line => line.label)).toEqual(["解いたことのある問題を提出", "単語 10 枚"])
    })
  })

  describe("異常系", () => {
    it("0 XP の行（正解 0 問）は出さない", () => {
      expect(buildXpBreakdownLines([
        { amount: 10, count: 1, kind: "reading_first_submission" },
        { amount: 0, count: 0, kind: "reading_correct_answers" },
      ]).map(line => line.kind)).toEqual(["reading_first_submission"])
    })

    it("内訳が空なら行も空", () => {
      expect(buildXpBreakdownLines([])).toEqual([])
    })
  })
})
```

#### `apps/web/test/features/xp/count-up.test.ts`（新規）

```ts
import { calculateCountUpValue } from "@/features/xp/count-up"

describe("calculateCountUpValue", () => {
  describe("正常系", () => {
    it("始まりは 0、終わりは目標の値", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 0, target: 25 })).toBe(0)
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 600, target: 25 })).toBe(25)
    })

    it("途中は減速しながら増える（半分の時間で 7/8）", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 300, target: 80 })).toBe(70)
    })
  })

  describe("異常系", () => {
    it("時間を過ぎても目標の値を超えない", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 5000, target: 25 })).toBe(25)
    })

    it("長さが 0 なら最初から目標の値", () => {
      expect(calculateCountUpValue({ durationMs: 0, elapsedMs: 0, target: 25 })).toBe(25)
    })

    it("目標が 0 ならずっと 0", () => {
      expect(calculateCountUpValue({ durationMs: 600, elapsedMs: 300, target: 0 })).toBe(0)
    })
  })
})
```

#### `apps/web/test/features/vocabulary/session-rewards.test.ts`（新規）

```ts
import type { LearningActivityRewards } from "@repo/api-schema"

import { summarizeSessionXp } from "@/features/vocabulary/session-rewards"

const buildRewards = (xp: LearningActivityRewards["xp"]): LearningActivityRewards => ({
  path: { completed_tiles: [] },
  streak: { current: 3, is_first_of_day: false },
  xp,
})

const ONE_CARD = buildRewards({ breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 })

describe("summarizeSessionXp", () => {
  describe("正常系", () => {
    it("保存できた答えの XP と内訳を足す", () => {
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: ONE_CARD }, { rewards: ONE_CARD }])).toEqual({
        breakdown: [{ amount: 3, count: 3, kind: "vocabulary_review" }],
        earned: 3,
      })
    })

    it("ユニットの完了の XP も内訳に入る", () => {
      const lastCard = buildRewards({
        breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }, { amount: 20, count: 1, kind: "unit_completed" }],
        earned: 21,
      })
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: lastCard }])).toEqual({
        breakdown: [{ amount: 2, count: 2, kind: "vocabulary_review" }, { amount: 20, count: 1, kind: "unit_completed" }],
        earned: 22,
      })
    })
  })

  describe("異常系", () => {
    it("保存できていない答え（rewards が null）は数えない", () => {
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: null }])).toEqual({
        breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }],
        earned: 1,
      })
    })

    it("今日の分でないカードの答え（XP 0）は 0 のまま", () => {
      const notToday = buildRewards({ breakdown: [], earned: 0 })
      expect(summarizeSessionXp([{ rewards: notToday }])).toEqual({ breakdown: [], earned: 0 })
    })

    it("答えが無ければ 0", () => {
      expect(summarizeSessionXp([])).toEqual({ breakdown: [], earned: 0 })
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
pnpm typecheck
```

- `pnpm typecheck` で mobile も通ること（api は項目を足すだけ。E1・B7）
- Lighthouse（モバイル、本番ビルド）で `/` の Performance と Accessibility が main より下がっていない（C11。ナビはホームにも出るため）
- `verify-web-page` skill で `/`・`/attempts/{id}/result`・`/vocabulary/session` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・XP が出ていること（D1）

before / after を `docs/screenshots/web-xp-display/{before,after}-{番号}-{場所}-{1280,375}.png` に撮る（ナビは 768px も撮る）。

| 番号 | 場所 | 作り方 |
| --- | --- | --- |
| 01 | ナビ（ホーム） | alice のまま |
| 02 | 結果画面（初めての問題） | alice が新しい問題を解いて提出 |
| 03 | 結果画面（解き直し） | alice が 02 と同じ問題をもう一度 |
| 04 | ふりかえり | alice が単語帳の 1 回分を終える |
| 05 | ふりかえり（保存中） | 開発ツールの通信を「Slow 3G」にして最後のカードに答えた直後 |
| 06 | ナビ（375px・768px・1280px、5 桁） | `GET /api/user/stats` の XP が 10,000 を超える alice（下の SQL で挑戦を足す）。375px は上のバー（ロゴ・連続学習日数・XP・アバター）が 1 行に収まるか、1280px はロゴの下の塊 |
| 07 | サイドバー（1280×600） | 高さの低い画面で、項目の場所だけがスクロールし、アバターが画面に残る（C13） |

動きの動画（D4・D44）：dev サーバか本番ビルドでアプリを起動し、実際に問題を解いて提出した結果画面で数が増える様子を、通常と reduced motion（OS の「視差効果を減らす」）、375px と 1280px の 4 本（Playwright の `recordVideo` でよい）。ふりかえりも 1280px の通常で 1 本。相互レビューのエンジニアとディレクタも自分の環境で起動して録画する（作者の録画を見るだけでは不可）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（初めての問題） | alice。まだ解いていない公開中の問題 | 解いて 4 問中 3 問正解で提出 | 結果画面に「+25 XP」、内訳「初めての問題を提出 +10」「正解 3 問 +15」。累計が `GET /api/user/stats` の `xp.total` と一致。ナビの累計も同じ値 |
| 正常（解き直し） | alice。上と同じ問題 | もう一度解いて 2 問正解で提出 | 「+9 XP」（「解いたことのある問題を提出 +5」「正解 2 問 +4」） |
| 正常（単語帳） | alice。今日の分が 10 枚以上 | 1 回分（10 枚）を答える | ふりかえりに「+10 XP」「単語 10 枚 +10」、累計 = 1 回分の前の累計 + 10 = stats の値 |
| 正常（ユニットの完了） | alice。step2 の後、`learning_path_completions` テーブルに準備運動の 4 マスを入れて最後のマスを現在地にする（step2 の D3 の SQL） | 問題を提出 | 内訳に「ユニットを完了 +20」 |
| 空（正解 0） | alice | 新しい問題を 0 問正解で提出 | 「+10 XP」、正解の行は出ない |
| 空（XP なし） | alice。2 つのタブで同じ 1 回分を開き、片方で全部答えた後にもう片方で答える | 2 つめのタブのふりかえり | 「この回で得た XP はありません」 |
| エラー（統計） | alice。`apps/web` の dev で `getUserStats` を一時的に throw させて確かめ、確かめたら戻す | 結果画面を開く | 累計の行だけ出ず、得た XP と内訳は出る。ナビ（ホーム）は XP と連続学習日数が出ない |
| エラー（保存の失敗） | alice。開発ツールで Server Action の通信を止めて 2 枚答え、戻して「もう一度送る」 | ふりかえり | 送り直す前は保存できた枚数分の XP、送り直した後は全部の XP |
| 境界（reduced motion） | alice | OS の「視差効果を減らす」をオンにして結果画面を開く | 数が動かず、最初から「+25」 |
| 境界（桁） | alice。下の SQL で提出済みの挑戦を足し、累計を 10,000 以上にする | 768px でホーム | ナビの「10,xxx XP」が 72px の列に収まり、はみ出さない |

累計を 10,000 以上にする SQL（足した行の `id` を控え、戻すときに消す）：

```sql
INSERT INTO reading_attempts (user_id, passage_id, status, started_at, submitted_at, study_date, elapsed_seconds, is_overtime, question_count, correct_count, time_limit_seconds)
SELECT user_id, passage_id, 'submitted', submitted_at - (n || ' minutes')::interval, submitted_at - (n || ' minutes')::interval, study_date, elapsed_seconds, false, question_count, question_count, time_limit_seconds
FROM reading_attempts, generate_series(1, 700) AS n
WHERE id = (SELECT max(id) FROM reading_attempts WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND status = 'submitted')
RETURNING id;
```

データの戻し方：足した `reading_attempts` テーブルの行は控えた `id` で `DELETE`。ユニットの完了のために入れた `learning_path_completions` テーブルの行は `DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')`。解いた問題・単語帳の答えはそのまま残してよい（seed のやり直しで戻る）。

参考のサービスとの比較（C-2 の「結果・完了」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 得たもの（スコア・XP・時間）が最初に分かる | Duolingo のレッスンの完了（XP の合計を大きく出す）、TryHackMe のルームの完了 | 点数のすぐ下に「+XP」が大きく出て、内訳で何に付いたか分かる |
| ★ 次の行動が 1 つ（主要ボタン）に決まっている | 同上 | この step では変えない（step7 で「ボードに戻る」） |
| 連続日数と XP が常に見える（「進み」の観点） | Duolingo の上部のバー | ナビに連続学習日数と XP の累計 |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 提出・ふりかえりの後に、得た XP と累計が api の値と一致して出る | D3 の「正常」3 つ。`GET /api/attempt/:id` の `rewards.xp` と `GET /api/user/stats` の `xp.total` を本文に並べる |
| 数が増える動きは reduced motion で止まる | D3 の「境界（reduced motion）」と動画（D4。通常と reduced motion、375px と 1280px） |
| ★ ナビに XP の累計が出て、375px・768px・1280px ではみ出さない（C5） | スクリーンショット 01・06 |
| 1024px 以上で、連続学習日数と XP がサイドバーの上（ロゴの下）に出て、アバターは左下に残る（D37 (1)・D59） | スクリーンショット 01（1280px） |
| サイドバーの高さが低い画面でも項目とアバターが隠れない（C13） | スクリーンショット 07（1280×600） |
| ナビの XP の数字が Rubik でない（D33 (1)） | 差分（`XpIndicator` に `font-display` が無い）と、`/` を開いたときに Rubik の字形を読んでいない通信の記録 |
| 取得中の空の場所と取得後の大きさが同じで、読み込み後にナビの中の物が動かない（C10） | 375px・768px で、取得の前後の連続学習日数とアバターの位置を DOM で比べる |
| ★ 解答中・カードをめくっている間に「+XP」を出していない（B8） | 解答画面と 1 回分の途中のスクリーンショット |
| ★ ふりかえりに XP の区画を足しても、主要ボタン（「もう 1 回」）が 375×667 のファーストビューに入る（C1。今は「まだの単語」が多いとボタンが押し出される。M1-12b が先に入っていればその張り付く形を保ち、入っていなければこの step で同じ直しをする。D62） | 「まだ」が 1 枚と 10 枚の 375×667 のスクリーンショット |
| ★ XP の重みを web に書いていない（R5・F6） | 差分に 10・5・2 などの XP の値が無い |
| ★ 表示の計算の純関数の全部の分岐にテストがある（E6） | `xp-labels.test.ts`・`count-up.test.ts`・`session-rewards.test.ts` |
| ★ Lighthouse（モバイル）で `/` が main より下がっていない（C11） | main と PR の 3 回の中央値を本文に |

## 次の step での利用

- **step7（M2-7 結果・ふりかえり）**: `XpReward` の下に「マスを 1 つ進めました」と「連続 N 日目」を足す。`session-rewards.ts` にマスと連続日数をまとめる関数を足す。`CardAnswer` の `rewards` をそのまま使う
- **step10（M2-10 救済と節目）**: `NavStatus` の `StreakIndicator` に救済の数を足す（`XpIndicator` は変えない）
- **開始確認には得られる XP の目安を出さない**（B8。開始確認は XP を出さない画面。M1 の時点の監査の M2-4 の任意の案は採らない。D62）
- **M3-5（文法の確認問題）**: 節の完了の画面に `XpReward` を使い回す。内訳の `kind` が増えたら `xp-labels.ts` の `describeXpBreakdownItem` に足す（`switch` が網羅されていないと型チェックで落ちる）
- **M6-4（XP の推移）**: 今週の XP（`stats.xp.this_week`）と推移を進捗に出す。数の書き方は `formatXpAmount`
