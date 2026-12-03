# step7: 新しいホームの器（M1-7）

`/` を、今のマイページ（統計）から「次にやること」を 1 つに決める入口に変える。今日のパネル（主要ボタン・連続学習日数・週の目標・今日の単語の復習・再開できる挑戦）と、ボードの場所（ルミと「ここに学習パスのボードが出ます」）を出す。ボードは M2-5 で、この場所に置く。仕様は [README の「ホームの器」](../README.md#ホームの器)。

新しい API は作らず、`GET /api/user/stats`・`GET /api/vocabulary/summary`・`GET /api/passage?limit=50` の組み合わせで作る。step6 で `/` は `/progress` を再び export するだけのファイルになっているので、それを消してホームを置く。ホームは step9 の骨組み（`loading.tsx`）がほかのページに漏れないように、ホームだけのグループ `(home)` の中に置く。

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
| `/` | Server | ホーム（`app/(with-nav)/(home)/page.tsx`） |

### 呼び出す API

| メソッド / パス | 呼び出すタイミング | 経路 | 認証 |
| --- | --- | --- | --- |
| `GET /api/user/stats` | ホームを描くとき（ナビと 1 回の取得） | Server Component（`getUserStats`） | 必須 |
| `GET /api/vocabulary/summary` | 同上 | Server Component（`vocabularyApi.getSummary`） | 必須 |
| `GET /api/passage?limit=50` | 同上（再開できる挑戦を探す） | Server Component（`passageApi.getList`） | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `apps/web/src/app/(with-nav)/page.tsx` | 消す（`/progress` を再び export していたファイル） |
| `apps/web/src/app/(with-nav)/(home)/page.tsx`（新規） | ホーム |
| `apps/web/src/features/home/home-state.ts`（新規） | 状態の判定・主要ボタン・週の目標・再開できる挑戦の純関数 |
| `apps/web/src/components/features/home/TodayPanel.tsx`（新規） | 今日のパネル |
| `apps/web/src/components/features/home/BoardPlaceholder.tsx`（新規） | ボードの場所 |
| `apps/web/src/features/passage/passage-query.ts` | `PassageListQuery` に `limit` |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | 上部バーの「マイページへ」を「ホームへ」 |
| `apps/web/src/app/(with-nav)/settings/page.tsx` | 目標の説明の「マイページに表示します。」を「ホームと進捗に表示します。」 |
| `apps/web/test/features/home/home-state.test.ts`（新規）・`apps/web/test/features/passage/passage-query.test.ts` | テスト |
| `docs/screenshots/web-home-shell/` | before / after |

## 参考モック

| 画面 | モック | 反映すべき要素 |
| --- | --- | --- |
| ホーム | screens.md の「ホーム（学習パス）」の図と表 | 中央にパス（ここではボードの場所）、右に今日のパネル（PC）、スマホはパスの上 |
| 今日のパネル | `prototypes/index.html` のボタン（`btn-lg`「続きから学ぶ」）・カード | 主要ボタン lg・幅いっぱい、カードの面 |

モックとの違い：screens.md の今日のパネルにある「週のミッション」「見通し」「広告」は M1 では出さない（予定と XP が無いため。M6・M5-6）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step5（M1-5） | `(with-nav)` のグループ、`getUserStats`、`StreakIndicator` | 前提 |
| step6（M1-6） | `/progress`（`/` の今の中身の移り先） | 前提 |
| step3（M1-3） | `ButtonLink`・`Panel`・`ProgressBar` | 前提 |
| step8（M1-8） | `Lumi` | マージ済みならボードの場所に置く。まだなら空けておき step8 が置く |

## 処理フロー

```mermaid
sequenceDiagram
    actor U as ユーザー
    participant P as (home)/page.tsx
    participant F as home-state.ts
    participant API as Express API

    U->>P: / を開く
    par
        P->>API: GET /api/user/stats（getUserStats）
    and
        P->>API: GET /api/vocabulary/summary（失敗なら null）
    and
        P->>API: GET /api/passage?limit=50（失敗なら null）
    end
    API-->>P: stats・summary・passages
    P->>F: determineHomeState(提出数, 今日学習したか, 今日の復習の枚数)
    F-->>P: first_time / studying / finished_today
    P->>F: resolveHomePrimaryAction・summarizeWeeklyGoal・findResumableAttempt
    F-->>P: 主要ボタン・週の目標・再開できる挑戦
    P-->>U: 今日のパネルとボードの場所
    U->>P: 主要ボタン
    P->>U: /passages/random（おすすめの 1 問の開始確認）
```

### 処理の流れ

1. `getUserStats`・`vocabularyApi.getSummary`・`passageApi.getList({ limit: 50 })` を並べて取得する（統計の失敗はページのエラー、401 はログインへ。単語帳と一覧の失敗は null）
2. `isStudiedToday` で、`streak.recent_days` の最後（今日）を学習したかを求める
3. `determineHomeState` で 3 つの状態を決める（提出が 0 件なら初めて、今日学習して復習が 0 枚なら今日の分を終えた、ほかは学習中）
4. `resolveHomePrimaryAction` で、状態ごとの見出し・主要ボタンの文言・補足を決める（行き先はどれも `/passages/random`）
5. `summarizeWeeklyGoal` で週の目標の進みを、`findResumableAttempt` で再開できる挑戦を求める
6. 今日のパネル（PC は右列、スマホは上）とボードの場所を描く

## 画面の状態

| 状態 | 見出し | 主要ボタン | 補足 |
| --- | --- | --- | --- |
| 初めて（`first_time`） | 最初の 1 問から始めましょう | 最初の 1 問を解く | おすすめの 1 問を開きます |
| 学習中（`studying`） | 今日の 1 問を解きましょう | 続きから | おすすめの 1 問を開きます |
| 今日の分を終えた（`finished_today`） | 今日の分は終わりました | もう 1 問解く | 明日も続けると、連続学習日数が伸びます |

| 行 | 出す内容 |
| --- | --- |
| 連続学習日数 | `StreakIndicator`（明かりの点と日数） |
| 週の目標 | 目標あり：`{進み} / {目標} 問`（または 分）と `ProgressBar`（sm）。目標なし：「週の目標はまだありません」と「目標を決める」（`/settings`） |
| 今日の単語の復習 | 1 枚以上：「{N} 枚」と「復習する」（`/vocabulary`）。0 枚：「今日の復習はありません」。取得の失敗：行を出さない |
| 再開できる挑戦 | あれば：問題の題と「再開する」（`/attempts/{id}`）。無い・取得の失敗：行を出さない |

## 設計方針

- **主要ボタンは 1 つで、行き先はどの状態も `/passages/random`**（ロードマップ：M2 までは「おすすめの 1 問」）。再開できる挑戦があっても主要ボタンは変えず、行の「再開する」で示す。主要ボタンの行き先を状態で変えると、M2-5 で「現在地のマス」に置き換えるときに分岐が残るため
- **「今日の分を終えた」は「今日学習した かつ 今日の単語の復習が 0 枚」**（[未決 9](../README.md#未決事項)）。M1 には予定（1 日の分数）が無いので、今日の分を「1 回以上学んだ・復習を残していない」で表す。M6-3 で予定の分数に置き換える。復習の枚数が取れなかったときは、終えたと言えないので「学習中」にする
- **今日学習したかは `streak.recent_days` の最後**（API の説明で「今日が末尾」）。ナビの明かりの点と同じ値を使い、表示が食い違わないようにする
- **再開できる挑戦は、問題一覧の 1 ページ目（50 件）から探す**（[未決 5](../README.md#未決事項)）。挑戦中の挑戦を返す API が無く、M1 では API を作らない。公開中の問題は今 1 件で、完成の目安は 30 問なので、当面は全部を見られる。web の `PassageListQuery` に `limit` を足す（API の上限は 50）
- **単語帳と一覧の取得の失敗では、ホームを落とさない**。その行を出さないだけにする（今の単語帳のトップの「1 回分」と同じ）。統計はホームの中心（状態の判定と連続日数）なので、失敗はページのエラーにする
- **判定は純関数にしてテストする**（E6）。`determineHomeState`・`resolveHomePrimaryAction`・`summarizeWeeklyGoal`・`findResumableAttempt`・`isStudiedToday` を `features/home/home-state.ts` に置く
- **ホームは `(with-nav)/(home)/` に置く**。`loading.tsx` はその場所の下のすべてのページの読み込みに使われるので、ホームを `(with-nav)/page.tsx` に置いて隣に骨組みを置くと、設定などにもホームの骨組みが出る。step9 がホームの骨組みを `(home)/loading.tsx` に置けるように、ここでグループを作る
- **ページの見出し（`h1`）は「ホーム」を読み上げだけに出し**、今日のパネルの見出しを `h2` にする。見た目の一番上は状態の見出しにしたいが、ページの見出しはページの名前にするため
- **補足のリンク（目標を決める・復習する・再開する）は文字のリンク**にし、主要ボタンの色を使わない（C1：主要ボタンは 1 つ）。押せる範囲は 44px の高さにする
- 今日のパネルに広告枠（`home_aside`）は置かない（M5-6）。ボードより上に広告を置かない決まりは M5-6 で守る

## 対応内容

### `apps/web/src/features/home/home-state.ts`（新規）

```ts
import type { GetUserStatsResponse, PassageListItemResponse } from "@repo/api-schema"

export type HomeState = "finished_today" | "first_time" | "studying"

export type HomePrimaryAction = {
  caption: string
  heading: string
  href: string
  label: string
}

export type WeeklyGoalSummary = {
  progress: number
  target: number
  unit: "分" | "問"
}

export type ResumableAttempt = {
  attemptId: number
  title: string
}

export const RECOMMENDED_PASSAGE_PATH = "/passages/random"

export const RESUMABLE_SCAN_LIMIT = 50

const HOME_PRIMARY_ACTIONS: Record<HomeState, HomePrimaryAction> = {
  finished_today: {
    caption: "明日も続けると、連続学習日数が伸びます",
    heading: "今日の分は終わりました",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "もう 1 問解く",
  },
  first_time: {
    caption: "おすすめの 1 問を開きます",
    heading: "最初の 1 問から始めましょう",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "最初の 1 問を解く",
  },
  studying: {
    caption: "おすすめの 1 問を開きます",
    heading: "今日の 1 問を解きましょう",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "続きから",
  },
}

export const isStudiedToday = (recentDays: GetUserStatsResponse["streak"]["recent_days"]): boolean =>
  recentDays.at(-1)?.has_studied ?? false

export const determineHomeState = ({
  attemptCount,
  hasStudiedToday,
  vocabularyDueCount,
}: {
  attemptCount: number
  hasStudiedToday: boolean
  vocabularyDueCount: number | null
}): HomeState => {
  if (attemptCount === 0) return "first_time"
  if (hasStudiedToday && vocabularyDueCount === 0) return "finished_today"
  return "studying"
}

export const resolveHomePrimaryAction = (state: HomeState): HomePrimaryAction => HOME_PRIMARY_ACTIONS[state]

export const summarizeWeeklyGoal = (goal: GetUserStatsResponse["goal"]): WeeklyGoalSummary | null => {
  if (!goal || goal.weekly_metric === null || goal.weekly_target === null || goal.weekly_progress === null) return null
  return {
    progress: goal.weekly_progress,
    target: goal.weekly_target,
    unit: goal.weekly_metric === "minutes" ? "分" : "問",
  }
}

export const findResumableAttempt = (passages: PassageListItemResponse[]): ResumableAttempt | null => {
  for (const passage of passages) {
    const attemptId = passage.my_status.in_progress_attempt_id
    if (attemptId !== null) return { attemptId, title: passage.title }
  }
  return null
}
```

### `apps/web/src/features/passage/passage-query.ts`

```ts
export type PassageListQuery = PassageFilterQuery & { cursor?: string, limit?: number }
```

`buildPassageSearchParams` の `cursor` の次の行に足す（関数の上のコメントのクエリの並びにも `limit` を足す）。

```ts
  if (query.limit !== undefined) params.set("limit", String(query.limit))
```

### `apps/web/src/components/features/home/TodayPanel.tsx`（新規）

```tsx
import Link from "next/link"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"
import { ButtonLink } from "@/components/ui/Button"
import { Panel } from "@/components/ui/Panel"
import { ProgressBar } from "@/components/ui/ProgressBar"
import type { HomePrimaryAction, ResumableAttempt, WeeklyGoalSummary } from "@/features/home/home-state"
import { defineClassNames } from "@/libs/class-names"

const ROW_CLASS = defineClassNames("flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line py-3 text-sm")

const ROW_LINK_CLASS = defineClassNames("inline-flex min-h-11 items-center rounded-md px-2 font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg focus-visible:outline-2 focus-visible:outline-focus")

type TodayPanelProps = {
  className?: string
  hasStudiedToday: boolean
  primaryAction: HomePrimaryAction
  resumable: ResumableAttempt | null
  streakDays: number
  vocabularyDueCount: number | null
  weeklyGoal: WeeklyGoalSummary | null
}

export function TodayPanel({
  className = "",
  hasStudiedToday,
  primaryAction,
  resumable,
  streakDays,
  vocabularyDueCount,
  weeklyGoal,
}: TodayPanelProps) {
  return (
    <Panel as="aside" className={`self-start ${className}`}>
      <h2 className="text-lg font-bold text-fg">{primaryAction.heading}</h2>
      <ButtonLink isBlock className="mt-4" href={primaryAction.href} size="lg">{primaryAction.label}</ButtonLink>
      <p className="text-center text-xs text-fg-muted">{primaryAction.caption}</p>

      <dl className="mt-4">
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">連続学習日数</dt>
          <dd><StreakIndicator current={streakDays} hasStudiedToday={hasStudiedToday} /></dd>
        </div>

        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">週の目標</dt>
          {weeklyGoal ? (
            <dd className="w-full">
              <p className="text-right text-fg tabular-nums">{weeklyGoal.progress} / {weeklyGoal.target} {weeklyGoal.unit}</p>
              <ProgressBar className="mt-2" label="週の目標の進み" size="sm" value={weeklyGoal.progress / Math.max(weeklyGoal.target, 1)} />
            </dd>
          ) : (
            <dd className="flex items-center gap-2">
              <span className="text-fg-muted">週の目標はまだありません</span>
              <Link className={ROW_LINK_CLASS} href="/settings">目標を決める</Link>
            </dd>
          )}
        </div>

        {vocabularyDueCount !== null && (
          <div className={ROW_CLASS}>
            <dt className="text-fg-muted">今日の単語の復習</dt>
            {vocabularyDueCount > 0 ? (
              <dd className="flex items-center gap-2">
                <span className="text-fg tabular-nums">{vocabularyDueCount} 枚</span>
                <Link className={ROW_LINK_CLASS} href="/vocabulary">復習する</Link>
              </dd>
            ) : (
              <dd className="text-fg-muted">今日の復習はありません</dd>
            )}
          </div>
        )}

        {resumable && (
          <div className={ROW_CLASS}>
            <dt className="text-fg-muted">挑戦中の問題</dt>
            <dd className="flex min-w-0 items-center gap-2">
              <span className="truncate font-reading text-fg">{resumable.title}</span>
              <Link className={ROW_LINK_CLASS} href={`/attempts/${resumable.attemptId}`}>再開する</Link>
            </dd>
          </div>
        )}
      </dl>
    </Panel>
  )
}
```

### `apps/web/src/components/features/home/BoardPlaceholder.tsx`（新規）

step8（ルミ）がマージ済みのとき。

```tsx
import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"

export function BoardPlaceholder({ className = "" }: { className?: string }) {
  return (
    <Panel className={`flex min-h-80 flex-col items-center justify-center gap-4 text-center ${className}`}>
      <Lumi isFloating pose="idle" size={96} />
      <h2 className="text-base font-semibold text-fg">ここに学習パスのボードが出ます</h2>
      <p className="max-w-sm text-sm leading-relaxed text-fg-muted">ボードができるまでは、今日のパネルのボタンから、おすすめの 1 問を解いて進めましょう。</p>
    </Panel>
  )
}
```

step8 がまだマージされていないときは、`<Lumi ... />` の代わりに `<div aria-hidden className="size-24" />` を置き、`Lumi` の import を外す（step8 が置き換える）。

### `apps/web/src/app/(with-nav)/(home)/page.tsx`（新規）

```tsx
import type { Metadata } from "next"

import { BoardPlaceholder } from "@/components/features/home/BoardPlaceholder"
import { TodayPanel } from "@/components/features/home/TodayPanel"
import {
  determineHomeState,
  findResumableAttempt,
  isStudiedToday,
  resolveHomePrimaryAction,
  RESUMABLE_SCAN_LIMIT,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"
import { getUserStats } from "@/features/learning-record/get-user-stats"
import { EMPTY_PASSAGE_FILTER } from "@/features/passage/passage-query"
import { passageApi } from "@/features/passage/passage.api"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "ホーム",
}

export default async function HomePage() {
  const [stats, vocabularySummary, passagePage] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    passageApi.getList({ ...EMPTY_PASSAGE_FILTER, limit: RESUMABLE_SCAN_LIMIT }).catch(() => null),
  ]).catch(redirectIfSessionRejected)

  const hasStudiedToday = isStudiedToday(stats.streak.recent_days)
  const vocabularyDueCount = vocabularySummary?.due_count ?? null
  const state = determineHomeState({ attemptCount: stats.totals.attempt_count, hasStudiedToday, vocabularyDueCount })

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <h1 className="sr-only">ホーム</h1>
      <TodayPanel
        className="lg:col-start-2 lg:row-start-1"
        hasStudiedToday={hasStudiedToday}
        primaryAction={resolveHomePrimaryAction(state)}
        resumable={passagePage ? findResumableAttempt(passagePage.passages) : null}
        streakDays={stats.streak.current}
        vocabularyDueCount={vocabularyDueCount}
        weeklyGoal={summarizeWeeklyGoal(stats.goal)}
      />
      <BoardPlaceholder className="lg:col-start-1 lg:row-start-1" />
    </main>
  )
}
```

### そのほか

```bash
git rm "apps/web/src/app/(with-nav)/page.tsx"
```

`ResultScreen.tsx` の上部バー：

```tsx
          <ButtonLink href="/" size="sm" variant="ghost">ホームへ</ButtonLink>
```

`(with-nav)/settings/page.tsx` の目標の説明：

```tsx
            <p className="mt-1 text-sm text-fg-muted">ホームと進捗に表示します。どれも空欄にできます。</p>
```

## 動作確認

### テスト

#### `apps/web/test/features/home/home-state.test.ts`（新規）

```ts
import type { PassageListItemResponse } from "@repo/api-schema"

import {
  determineHomeState,
  findResumableAttempt,
  isStudiedToday,
  resolveHomePrimaryAction,
  summarizeWeeklyGoal,
} from "@/features/home/home-state"

const buildPassage = (id: number, inProgressAttemptId: number | null): PassageListItemResponse => ({
  id,
  difficulty: 1,
  my_status: { attempt_count: 0, best_correct_count: null, in_progress_attempt_id: inProgressAttemptId },
  question_count: 4,
  source: { kind: "github", name: "React", tags: ["react"] },
  time_limit_seconds: 600,
  title: `Passage ${id}`,
  word_count: 300,
})

describe("determineHomeState", () => {
  describe("正常系", () => {
    it("提出が 0 件なら初めての人", () => {
      expect(determineHomeState({ attemptCount: 0, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("first_time")
    })

    it("今日学習し、今日の復習が 0 枚なら今日の分を終えた人", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("finished_today")
    })

    it("今日学習していても、復習が残っていれば学習中", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: 2 })).toBe("studying")
    })

    it("今日まだ学習していなければ学習中", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("studying")
    })
  })

  describe("異常系", () => {
    it("復習の枚数が取れなかったときは、終えたと言わず学習中にする", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: null })).toBe("studying")
    })
  })
})

describe("resolveHomePrimaryAction", () => {
  describe("正常系", () => {
    it("どの状態も行き先はおすすめの 1 問で、文言は状態ごとに変える", () => {
      expect(resolveHomePrimaryAction("first_time")).toEqual(expect.objectContaining({ href: "/passages/random", label: "最初の 1 問を解く" }))
      expect(resolveHomePrimaryAction("studying")).toEqual(expect.objectContaining({ href: "/passages/random", label: "続きから" }))
      expect(resolveHomePrimaryAction("finished_today")).toEqual(expect.objectContaining({ href: "/passages/random", label: "もう 1 問解く" }))
    })
  })
})

describe("isStudiedToday", () => {
  describe("正常系", () => {
    it("直近 14 日の最後（今日）を見る", () => {
      expect(isStudiedToday([{ date: "2026-12-03", has_studied: false }, { date: "2026-12-04", has_studied: true }])).toBe(true)
      expect(isStudiedToday([{ date: "2026-12-03", has_studied: true }, { date: "2026-12-04", has_studied: false }])).toBe(false)
    })
  })

  describe("異常系", () => {
    it("日が無ければ学習していない", () => {
      expect(isStudiedToday([])).toBe(false)
    })
  })
})

describe("summarizeWeeklyGoal", () => {
  describe("正常系", () => {
    it("分の目標は単位を分にする", () => {
      expect(summarizeWeeklyGoal({
        days_left: null,
        goal_text: null,
        is_weekly_achieved: false,
        target_date: null,
        weekly_metric: "minutes",
        weekly_progress: 30,
        weekly_target: 60,
      })).toEqual({ progress: 30, target: 60, unit: "分" })
    })
  })

  describe("異常系", () => {
    it("目標が無い・週の目標が無いときは null", () => {
      expect(summarizeWeeklyGoal(null)).toBeNull()
      expect(summarizeWeeklyGoal({
        days_left: 10,
        goal_text: "README を辞書なしで読む",
        is_weekly_achieved: false,
        target_date: "2027-03-31",
        weekly_metric: null,
        weekly_progress: null,
        weekly_target: null,
      })).toBeNull()
    })
  })
})

describe("findResumableAttempt", () => {
  describe("正常系", () => {
    it("挑戦中の挑戦がある最初の問題を返す", () => {
      expect(findResumableAttempt([buildPassage(1, null), buildPassage(2, 42), buildPassage(3, 43)])).toEqual({ attemptId: 42, title: "Passage 2" })
    })
  })

  describe("異常系", () => {
    it("挑戦中が無ければ null", () => {
      expect(findResumableAttempt([buildPassage(1, null)])).toBeNull()
      expect(findResumableAttempt([])).toBeNull()
    })
  })
})
```

`source.kind` の値は `@repo/domain` の `SOURCE_KINDS` に合わせる（型チェックで分かる）。

#### `apps/web/test/features/passage/passage-query.test.ts`（足す）

`buildPassageSearchParams` の `describe` の「正常系」に足す。

```ts
    it("limit を渡したときだけ limit を付ける", () => {
      expect(buildPassageSearchParams({ ...EMPTY_PASSAGE_FILTER, limit: 50 }).toString()).toBe("limit=50")
      expect(buildPassageSearchParams(EMPTY_PASSAGE_FILTER).toString()).toBe("")
    })
```

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- Lighthouse（モバイル、本番ビルド）で `/` の Performance 80 以上・Accessibility 95 以上（C11）
- `verify-web-page` skill で 3 つの状態の `/` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・見出しと主要ボタンが出ていること（D1）

before（今の `/` のマイページ）/ after を `docs/screenshots/web-home-shell/{before,after}-{番号}-{状態}-{1280,375}.png` に撮る。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01 | 初めて | bob（何もしない） |
| 02 | 学習中 | alice。今日の分の記録を昨日に動かす（下の SQL） |
| 03 | 今日の分を終えた | alice。今日 1 問解き、単語帳の今日の分を終える |
| 04 | 学習中・挑戦中あり・週の目標なし | alice。問題を開始して解答の画面を閉じる。設定で週の目標を「設定しない」 |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（初めて） | bob、何もしない | `/` を開き、主要ボタンを押す | 「最初の 1 問から始めましょう」「最初の 1 問を解く」。押すと開始確認 |
| 正常（学習中） | alice。`UPDATE reading_attempts SET study_date = study_date - 1 WHERE user_id = 40 AND study_date = CURRENT_DATE` と、`vocabulary_reviews` テーブルにも同じ UPDATE | `/` を開く | 「今日の 1 問を解きましょう」「続きから」。明かりの点が暗い |
| 正常（終えた） | alice。今日 1 問解き、`/vocabulary/session` で今日の分を終える | `/` を開く | 「今日の分は終わりました」「もう 1 問解く」「今日の復習はありません」 |
| 空（目標なし） | alice。設定で週の目標を「設定しない」 | `/` | 「週の目標はまだありません」と「目標を決める」（押すと `/settings`） |
| 再開 | alice。問題を開始し、解答の画面を閉じる | `/` | 「挑戦中の問題」に題と「再開する」。押すと解答の画面に戻る |
| エラー（一部） | alice。開発ツールで止められないので、`apps/web` の dev で `vocabularyApi.getSummary` を一時的に throw させて確かめ、確かめたら戻す | `/` | 単語帳の行が出ないだけで、ほかは出る |
| 境界（ファーストビュー） | alice | 375×667 と 1280×800 で開く | 主要ボタンがスクロールせずに見える（C1） |

データの戻し方：昨日に動かした記録は `SET study_date = study_date + 1` で戻す（同じ条件で、動かした行だけに当てるため、動かす前に `id` を控える）。挑戦中の挑戦は解答の画面で提出するか、24 時間で期限切れになる。

参考のサービスとの比較（C-2 の「進み（ホーム・ボード）」）：

| 観点 | 参考 | この step での判定の目安 |
| --- | --- | --- |
| ★ 開いた瞬間に「次にやること」が 1 つに決まっている | Duolingo の学習パス、TryHackMe のダッシュボード | 主要ボタンが 1 つ |
| ★ 現在地がスクロールせずに見える | 同上 | ボードが無いので「該当なし（M2-5 で比べる）」と書く |
| ★ マスの完了が演出で分かる | 同上 | 「該当なし（M2-6）」 |
| 連続日数と XP が常に見える | Duolingo | 連続日数はナビと今日のパネル。XP は M2-4 |

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 初めての人・学習中の人・今日の分を終えた人の 3 つの状態の画面 | スクリーンショット 01〜03 |
| 主要ボタンが 1 つで、ファーストビューに入っている（375px と 1280px） | スクリーンショットと D3 の「境界」 |
| Duolingo のホームとの比較表 | 上の表を PR に載せる |
| ★ 新しい API を作っていない | `apps/api`・`packages/schema` に差分が無い |
| ★ Lighthouse（モバイル）で `/` が Performance 80 以上・Accessibility 95 以上（C11） | 結果を PR に載せる |
| ★ 状態の判定の純関数の全部の分岐にテストがある（E6） | `home-state.test.ts` |

## 次の step での利用

- **step8（M1-8 ルミ）**: この step が先にマージされたら、`BoardPlaceholder` の空の `div` を `<Lumi isFloating pose="idle" size={96} />` にする
- **step9（M1-9 読み込み中）**: `(with-nav)/(home)/loading.tsx` に、この画面と同じ外枠（`main` の grid・今日のパネル・ボードの場所の高さ）の骨組みを置く
- **M2-4**: 今日のパネルか結果の画面に XP を足す（ナビの XP は `NavStatus`）
- **M2-5（ホームのボード）**: `BoardPlaceholder` をボードに置き換え、主要ボタンの行き先を `/passages/random` から現在地のマスにする（`resolveHomePrimaryAction` を、現在地を受ける形に変える）
- **M5-6（広告枠）**: 今日のパネルの下に `home_aside`（Free だけ）
- **M6-3（今週の予定と実績）**: 「今日の分を終えた」を予定の 1 日の分数で決め、今日の目安の輪を足す
- **api の列（[未決 5](../README.md#未決事項)）**: 挑戦中の挑戦を返す項目ができたら、`findResumableAttempt` と一覧の取得をそれに置き換える
