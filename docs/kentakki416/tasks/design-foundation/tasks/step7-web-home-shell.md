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
| `apps/web/src/features/passage/passage.api.ts` | `getList` のコメントを「limit を渡さなければ API の既定（20）」に |
| `apps/web/src/components/features/attempt/ResultScreen.tsx` | 上部バーの「マイページへ」を「ホームへ」 |
| `apps/web/src/app/vocabulary/session/actions.ts` | コメントの「トップとマイページ」を「単語帳のトップとホーム」に（ホームが今日の復習の枚数を出すため） |
| `apps/web/src/app/(with-nav)/passages/random/page.tsx` | Server Action にしない理由のコメントから「マイページ」と呼び出し元の列挙を外す |
| `apps/web/src/app/(with-nav)/settings/page.tsx` | 目標の説明の「マイページに表示します。」を「週の目標はホームと進捗に、目標と目標日は進捗に表示します。」（D46 (1)・D50 (1)） |
| `apps/web/test/features/home/home-state.test.ts`（新規）・`apps/web/test/components/features/home/TodayPanel.test.tsx`（新規）・`apps/web/test/components/features/home/BoardPlaceholder.test.tsx`（新規）・`apps/web/test/features/passage/passage-query.test.ts` | テスト |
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
| step5（M1-5） | `(with-nav)` のグループ、`getUserStats`、`StreakIndicator`、`hasStudiedToday`（`components/features/navigation/streak-status.ts`） | 前提 |
| step6（M1-6） | `/progress`（`/` の今の中身の移り先） | 前提 |
| step3（M1-3） | `ButtonLink`・`Panel`・`ProgressBar` | 前提 |
| step8（M1-8） | `Lumi` | 先にマージされたので、この step でボードの場所に置く |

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
    P->>F: findResumableAttempt・resolveHomePrimaryAction(状態, 挑戦中の問題)・summarizeWeeklyGoal
    F-->>P: 再開できる挑戦・主要ボタン・週の目標
    P-->>U: 今日のパネルとボードの場所
    U->>P: 主要ボタン
    alt 挑戦中の問題がある
        P->>U: /attempts/{id}（解答の画面に戻る）
    else 無い
        P->>U: /passages/random（おすすめの 1 問の開始確認）
    end
```

### 処理の流れ

1. `getUserStats`・`vocabularyApi.getSummary`・`passageApi.getList({ limit: 50 })` を並べて取得する（統計の失敗はページのエラー、401 はログインへ。単語帳と一覧の失敗は null）
2. ナビと同じ `hasStudiedToday` で、`streak.recent_days` の最後（今日）を学習したかを求める
3. `determineHomeState` で 3 つの状態を決める（提出が 0 件なら初めて、今日学習して復習が 0 枚なら今日の分を終えた、ほかは学習中）
4. `findResumableAttempt` で再開できる挑戦（期限内で、先に期限が切れるもの＝一番先に始めたもの。D52 (1)）を求める
5. `resolveHomePrimaryAction` で見出し・主要ボタンの文言・行き先・補足を決める。挑戦中の問題があれば、状態にかかわらずその挑戦に戻す（`/attempts/{id}`）。無ければ状態ごとの文言で `/passages/random`
6. `summarizeWeeklyGoal` で週の目標の進みを求める
7. 今日のパネル（PC は右列、スマホは上）とボードの場所を描く。挑戦中の問題の題は、主要ボタン（`resolveHomePrimaryAction` の戻り値の `resumingTitle`）から出し、主要ボタンと食い違わないようにする

## 画面の状態

| 状態 | 見出し | 主要ボタン | 補足 |
| --- | --- | --- | --- |
| 初めて（`first_time`） | 最初の 1 問から始めましょう | 最初の 1 問を解く | おすすめの 1 問を開きます |
| 学習中（`studying`） | 今日の 1 問を解きましょう | 続きから | おすすめの 1 問を開きます |
| 今日の分を終えた（`finished_today`） | 今日の分は終わりました | もう 1 問解く | 明日も続けると、連続学習日数が伸びます |
| 挑戦中の問題がある（上の 3 つより先に見る。D46 (2)） | 挑戦中の問題を仕上げましょう | 挑戦を続ける（`/attempts/{id}`） | 「{題}」の続きに戻ります（D52 (2)） |

| 行 | 出す内容 |
| --- | --- |
| 連続学習日数 | `StreakIndicator`（明かりの点と日数） |
| 週の目標 | 目標あり：`ProgressBar`（sm）と `{進み} / {目標} 問`（または 分）を名前と同じ行に。目標なし：「まだありません」と「目標を決める」（`/settings`） |
| 今日の単語の復習 | 1 枚以上：「{N} 枚」と「復習する」（`/vocabulary`）。0 枚：「ありません」。取得の失敗：行を出さない |
| 再開できる挑戦（行の名前は「挑戦中の問題」） | あれば：2 行目の幅いっぱいに問題の題（英文の書体）。挑戦に戻るのは主要ボタンなので、リンクは置かない。無い・取得の失敗：行を出さない |

## 設計方針

- **主要ボタンは 1 つ。期限のある挑戦中の問題があれば、状態にかかわらずその挑戦に戻す（「挑戦を続ける」）。無ければ行き先はどの状態も `/passages/random`**（D46 (2)。ロードマップ：M2 までは「おすすめの 1 問」）。始めた挑戦を置いて新しい問題を勧めると、次にやることが 2 つになり、「続きから」の文言と行き先も食い違うため。3 つの状態で行き先を変えないのは、M2-5 で「現在地のマス」に置き換えるときに分岐が残らないようにするため。「挑戦中の問題」の行は題だけにし、同じ行き先のリンクを 2 つ置かない
- **「今日の分を終えた」は「今日学習した かつ 今日の単語の復習が 0 枚」**（[未決 9](../README.md#未決事項)）。M1 には予定（1 日の分数）が無いので、今日の分を「1 回以上学んだ・復習を残していない」で表す。M6-3 で予定の分数に置き換える。復習の枚数が取れなかったときは、終えたと言えないので「学習中」にする
- **今日学習したかは、ナビと同じ `hasStudiedToday`（`streak.recent_days` の最後。API の説明で「今日が末尾」）を使う**。同じ判定を 2 つ作らず、ナビの明かりの点とパネルの表示が食い違わないようにする
- **再開できる挑戦が 2 つ以上なら、先に期限が切れるもの（期限が切れていない中で一番先に始めたもの。挑戦の id が一番小さいもの）を出す**（D52 (1)）。挑戦を始めるときは同じ問題の挑戦中しか確かめないので、問題ごとに 1 つずつ挑戦中を持てる。最後に始めたものを出すと、先に始めた挑戦が案内されないまま黙って切れるため。一覧は公開中の問題だけを返すので、非公開に戻された問題の挑戦は出ない
- **再開できる挑戦は、問題一覧の 1 ページ目（50 件）から探す**（[未決 5](../README.md#未決事項)）。挑戦中の挑戦を返す API が無く、M1 では API を作らない。公開中の問題は今 1 件で、完成の目安は 30 問なので、当面は全部を見られる。web の `PassageListQuery` に `limit` を足す（API の上限は 50）
- **単語帳と一覧の取得の失敗では、ホームを落とさない**。その行を出さないだけにする（今の単語帳のトップの「1 回分」と同じ）。統計はホームの中心（状態の判定と連続日数）なので、失敗はページのエラーにする
- **判定は純関数にしてテストする**（E6）。`determineHomeState`・`resolveHomePrimaryAction`・`summarizeWeeklyGoal`・`findResumableAttempt` を `features/home/home-state.ts` に置く。部品（`TodayPanel`・`BoardPlaceholder`）は、役割と名前・リンクの行き先・行を出さない場合をテストする
- **ホームは `(with-nav)/(home)/` に置く**。`loading.tsx` はその場所の下のすべてのページの読み込みに使われるので、ホームを `(with-nav)/page.tsx` に置いて隣に骨組みを置くと、設定などにもホームの骨組みが出る。step9 がホームの骨組みを `(home)/loading.tsx` に置けるように、ここでグループを作る
- **ページの見出し（`h1`）は「ホーム」を読み上げだけに出し**、今日のパネルの見出しを `h2` にする。見た目の一番上は状態の見出しにしたいが、ページの見出しはページの名前にするため
- **今日のパネルは `aside` ではなく `section` にし、状態の見出しと `aria-labelledby` でつなぐ**（D52 (3)）。主要ボタンを持つホームの主役なので、読み上げで「補足」の目印の中にあるように伝えないため
- **補足のリンク（目標を決める・復習する）は文字のリンク**にし、主要ボタンの色を使わない（C1：主要ボタンは 1 つ）。押せる範囲は 44px の高さにし、左右の余白の分だけ外へ出して、文字の右端をほかの行の値とそろえる
- **行は高さ 56px（`min-h-14`）にそろえ、値（dd）が名前と同じ行に入りきらないときは次の行の右に寄せる**（`ml-auto`）。週の目標が無いときは、行の名前「週の目標」の値として「まだありません」と書く（今日の復習が 0 枚のときも同じく「ありません」）。「週の目標はまだありません」だと幅 320px のパネルで 2 行に折れ、「週の目標」が上下に 2 回続くため。挑戦中の問題は英文の題が長いので、2 行目の幅いっぱいに題を置く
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
  resumingTitle: string | null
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

/**
 * 挑戦中の挑戦を返す API が無いので、一覧の 1 ページ目（API の上限の 50 件）から探す。一覧は公開中の問題だけを返すので、
 * 公開中の問題が 50 件を超えたときの古い問題と、非公開に戻された問題の挑戦は見つからない
 */
export const RESUMABLE_SCAN_LIMIT = 50

/**
 * 3 つの状態では行き先を変えない。状態で変えると、学習パスの現在地のマスに置き換えるときに分岐が残るため
 */
const RECOMMENDED_PASSAGE_PATH = "/passages/random"

const HOME_PRIMARY_ACTIONS: Record<HomeState, HomePrimaryAction> = {
  finished_today: {
    caption: "明日も続けると、連続学習日数が伸びます",
    heading: "今日の分は終わりました",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "もう 1 問解く",
    resumingTitle: null,
  },
  first_time: {
    caption: "おすすめの 1 問を開きます",
    heading: "最初の 1 問から始めましょう",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "最初の 1 問を解く",
    resumingTitle: null,
  },
  studying: {
    caption: "おすすめの 1 問を開きます",
    heading: "今日の 1 問を解きましょう",
    href: RECOMMENDED_PASSAGE_PATH,
    label: "続きから",
    resumingTitle: null,
  },
}

/**
 * 1 日の予定（分数）がまだ無いので、「今日の分を終えた」は「今日学習した かつ 今日の単語の復習を残していない」で表す。
 * 復習の枚数が取れなかったときは終えたと言えないので、学習中にする
 */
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

/**
 * 挑戦中の問題があれば、状態にかかわらずその挑戦に戻す。期限のある始めた挑戦を置いて新しい問題を勧めると、次にやることが 2 つになるため
 */
export const resolveHomePrimaryAction = ({ resumable, state }: { resumable: ResumableAttempt | null, state: HomeState }): HomePrimaryAction => {
  if (resumable === null) return HOME_PRIMARY_ACTIONS[state]
  return {
    caption: `「${resumable.title}」の続きに戻ります`,
    heading: "挑戦中の問題を仕上げましょう",
    href: `/attempts/${resumable.attemptId}`,
    label: "挑戦を続ける",
    resumingTitle: resumable.title,
  }
}

export const summarizeWeeklyGoal = (goal: GetUserStatsResponse["goal"]): WeeklyGoalSummary | null => {
  if (!goal || goal.weekly_metric === null || goal.weekly_target === null || goal.weekly_progress === null) return null
  return {
    progress: goal.weekly_progress,
    target: goal.weekly_target,
    unit: goal.weekly_metric === "passages" ? "問" : "分",
  }
}

/**
 * 挑戦を始めるときは同じ問題の挑戦中しか確かめないので、挑戦中は問題ごとに 1 つずつ、合わせて 2 つ以上ありうる。
 * そのときは先に期限が切れるものを返し、案内されないまま黙って切れる挑戦を作らない。期限は始めてから 24 時間で、
 * 挑戦の id は始めた順の連番なので、期限内の挑戦中（`in_progress_attempt_id`）のうち id が一番小さいものになる
 */
export const findResumableAttempt = (passages: PassageListItemResponse[]): ResumableAttempt | null => {
  let earliest: ResumableAttempt | null = null
  for (const passage of passages) {
    const attemptId = passage.my_status.in_progress_attempt_id
    if (attemptId !== null && (earliest === null || attemptId < earliest.attemptId)) earliest = { attemptId, title: passage.title }
  }
  return earliest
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
import type { HomePrimaryAction, WeeklyGoalSummary } from "@/features/home/home-state"
import { defineClassNames } from "@/libs/class-names"

/**
 * 値（dd）が名前と同じ行に入りきらないときは次の行へ回す。dd には ml-auto を付け、回った後も右に寄せる
 */
const ROW_CLASS = defineClassNames("flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line py-1.5 text-sm")

/**
 * 主要ボタンは 1 つにするので、補足の行き先は主要ボタンの色を使わず文字のリンクにする。押せる範囲は 44px の高さにし、
 * 左右の余白の分だけ外へ出して、文字の右端をほかの行の値とそろえる
 */
const ROW_LINK_CLASS = defineClassNames("-mr-2 inline-flex min-h-11 shrink-0 items-center rounded-md px-2 font-medium text-fg underline decoration-line-strong underline-offset-4 hover:decoration-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus")

type TodayPanelProps = {
  className?: string
  hasStudiedToday: boolean
  primaryAction: HomePrimaryAction
  streakDays: number
  vocabularyDueCount: number | null
  weeklyGoal: WeeklyGoalSummary | null
}

export function TodayPanel({
  className = "",
  hasStudiedToday,
  primaryAction,
  streakDays,
  vocabularyDueCount,
  weeklyGoal,
}: TodayPanelProps) {
  return (
    <Panel aria-labelledby="today-panel-heading" className={`self-start ${className}`}>
      <h2 className="text-lg font-bold text-fg" id="today-panel-heading">{primaryAction.heading}</h2>
      <ButtonLink isBlock className="mt-4" href={primaryAction.href} size="lg">{primaryAction.label}</ButtonLink>
      <p className="mt-2 text-center text-xs text-balance text-fg-muted [word-break:auto-phrase]">{primaryAction.caption}</p>

      <dl className="mt-4">
        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">連続学習日数</dt>
          <dd className="ml-auto"><StreakIndicator current={streakDays} hasStudiedToday={hasStudiedToday} /></dd>
        </div>

        <div className={ROW_CLASS}>
          <dt className="text-fg-muted">週の目標</dt>
          {weeklyGoal ? (
            <dd className="ml-auto flex min-w-36 flex-1 items-center gap-3">
              <ProgressBar className="flex-1" label="週の目標の進み" size="sm" value={weeklyGoal.progress / Math.max(weeklyGoal.target, 1)} />
              <span className="shrink-0 text-fg tabular-nums">{weeklyGoal.progress} / {weeklyGoal.target} {weeklyGoal.unit}</span>
            </dd>
          ) : (
            <dd className="ml-auto flex items-center gap-2">
              <span className="text-fg-muted">まだありません</span>
              <Link className={ROW_LINK_CLASS} href="/settings">目標を決める</Link>
            </dd>
          )}
        </div>

        {vocabularyDueCount !== null && (
          <div className={ROW_CLASS}>
            <dt className="text-fg-muted">今日の単語の復習</dt>
            {vocabularyDueCount > 0 ? (
              <dd className="ml-auto flex items-center gap-2">
                <span className="text-fg tabular-nums">{vocabularyDueCount} 枚</span>
                <Link className={ROW_LINK_CLASS} href="/vocabulary">復習する</Link>
              </dd>
            ) : (
              <dd className="ml-auto text-fg-muted">ありません</dd>
            )}
          </div>
        )}

        {/**
          * 挑戦に戻るのは主要ボタンなので、ここは何の続きかを示す題だけにし、同じ行き先のリンクを 2 つ置かない
          */}
        {primaryAction.resumingTitle !== null && (
          <div className={ROW_CLASS}>
            <dt className="text-fg-muted">挑戦中の問題</dt>
            {/**
              * 英文の題は長いので名前と同じ行に並べず、次の行の幅いっぱいに置いて題の切れる所を少なくする
              */}
            <dd className="w-full min-w-0 truncate font-reading text-fg">{primaryAction.resumingTitle}</dd>
          </div>
        )}
      </dl>
    </Panel>
  )
}
```

### `apps/web/src/components/features/home/BoardPlaceholder.tsx`（新規）

```tsx
import { Lumi } from "@/components/ui/Lumi"
import { Panel } from "@/components/ui/Panel"

export function BoardPlaceholder({ className = "" }: { className?: string }) {
  return (
    <Panel className={`flex min-h-80 flex-col items-center justify-center gap-4 text-center ${className}`}>
      {/**
        * ボードの場所はファーストビューに入り、ルミがその中で一番大きい要素（LCP）になるので、遅らせずに読む
        */}
      <Lumi isEager isFloating pose="idle" size={96} />
      <h2 className="text-base font-semibold text-fg">ここに学習パスのボードが出ます</h2>
      <p className="max-w-sm text-sm leading-relaxed text-balance text-fg-muted [word-break:auto-phrase]">ボードができるまでは、1 問ずつ解いて進めましょう。</p>
    </Panel>
  )
}
```


### `apps/web/src/app/(with-nav)/(home)/page.tsx`（新規）

```tsx
import type { Metadata } from "next"

import { BoardPlaceholder } from "@/components/features/home/BoardPlaceholder"
import { TodayPanel } from "@/components/features/home/TodayPanel"
import { hasStudiedToday } from "@/components/features/navigation/streak-status"
import {
  determineHomeState,
  findResumableAttempt,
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
  /**
   * 統計は状態の判定と連続学習日数に要るので、失敗はページのエラーにする。単語帳と一覧は、失敗してもその行を出さないだけにする
   */
  const [stats, vocabularySummary, passagePage] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    passageApi.getList({ ...EMPTY_PASSAGE_FILTER, limit: RESUMABLE_SCAN_LIMIT }).catch(() => null),
  ]).catch(redirectIfSessionRejected)

  /**
   * ナビの明かりの点と同じ判定を使い、ナビとパネルで「今日学習したか」が食い違わないようにする
   */
  const isTodayStudied = hasStudiedToday(stats.streak)
  const vocabularyDueCount = vocabularySummary?.due_count ?? null
  const state = determineHomeState({ attemptCount: stats.totals.attempt_count, hasStudiedToday: isTodayStudied, vocabularyDueCount })

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      {/**
        * 見た目の一番上は状態の見出しにし、ページの名前は読み上げだけに出す
        */}
      <h1 className="sr-only">ホーム</h1>
      {/**
        * 375px で主要ボタンをファーストビューに入れるため、今日のパネルをボードの場所より先に置く
        */}
      <TodayPanel
        className="lg:col-start-2 lg:row-start-1"
        hasStudiedToday={isTodayStudied}
        primaryAction={resolveHomePrimaryAction({ resumable: passagePage ? findResumableAttempt(passagePage.passages) : null, state })}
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

`vocabulary/session/actions.ts` のコメント：

```ts
 * 単語帳のトップとホームは cookie を読む動的な画面なので、開き直せば新しい数になる）
```

`(with-nav)/passages/random/page.tsx` の関数の上のコメント：

```tsx
 * GET 相当で、リンクや通知の URL から開くので Server Action にしない
```

`(with-nav)/settings/page.tsx` の目標の説明（D46 (1)。並行の M1-12 は `settings/page.tsx` を触らない）：

```tsx
          <p className="mt-1 text-sm text-fg-muted">週の目標はホームと進捗に、目標と目標日は進捗に表示します。どれも空欄にできます。</p>
```

## 動作確認

### テスト

#### `apps/web/test/features/home/home-state.test.ts`（新規）

```ts
import type { GetUserStatsResponse, PassageListItemResponse } from "@repo/api-schema"

import {
  determineHomeState,
  findResumableAttempt,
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

const buildGoal = (overrides: Partial<NonNullable<GetUserStatsResponse["goal"]>>): GetUserStatsResponse["goal"] => ({
  days_left: null,
  goal_text: null,
  is_weekly_achieved: false,
  target_date: null,
  weekly_metric: "passages",
  weekly_progress: 2,
  weekly_target: 5,
  ...overrides,
})

describe("determineHomeState", () => {
  describe("正常系", () => {
    it("提出が 0 件なら、今日の学習や復習の枚数にかかわらず初めての人", () => {
      expect(determineHomeState({ attemptCount: 0, hasStudiedToday: false, vocabularyDueCount: 0 })).toBe("first_time")
      expect(determineHomeState({ attemptCount: 0, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("first_time")
    })

    it("今日学習し、今日の復習が 0 枚なら今日の分を終えた人", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: 0 })).toBe("finished_today")
    })

    it("今日学習していても、復習が残っていれば学習中", () => {
      expect(determineHomeState({ attemptCount: 3, hasStudiedToday: true, vocabularyDueCount: 2 })).toBe("studying")
    })

    it("今日まだ学習していなければ、復習が 0 枚でも学習中", () => {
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
    it.each([
      ["first_time", "最初の 1 問から始めましょう", "最初の 1 問を解く"],
      ["studying", "今日の 1 問を解きましょう", "続きから"],
      ["finished_today", "今日の分は終わりました", "もう 1 問解く"],
    ] as const)("挑戦中の問題が無ければ、%s は見出しと文言を状態ごとに変え、行き先はおすすめの 1 問にする", (state, heading, label) => {
      expect(resolveHomePrimaryAction({ resumable: null, state })).toEqual(expect.objectContaining({ heading, href: "/passages/random", label, resumingTitle: null }))
    })

    it.each(["first_time", "studying", "finished_today"] as const)("挑戦中の問題があれば、%s でもその挑戦の解答の画面に戻し、何の続きかを題で示す", (state) => {
      expect(resolveHomePrimaryAction({ resumable: { attemptId: 42, title: "Passage 2" }, state })).toEqual(expect.objectContaining({
        caption: "「Passage 2」の続きに戻ります",
        heading: "挑戦中の問題を仕上げましょう",
        href: "/attempts/42",
        label: "挑戦を続ける",
        resumingTitle: "Passage 2",
      }))
    })
  })

  describe("異常系", () => {
    it("期限の切れた挑戦は一覧の in_progress_attempt_id が null なので、戻さずにおすすめの 1 問にする", () => {
      const resumable = findResumableAttempt([buildPassage(1, null)])

      expect(resolveHomePrimaryAction({ resumable, state: "studying" })).toEqual(expect.objectContaining({ href: "/passages/random", label: "続きから" }))
    })
  })
})

describe("summarizeWeeklyGoal", () => {
  describe("正常系", () => {
    it("問題数の目標は単位を問にする", () => {
      expect(summarizeWeeklyGoal(buildGoal({ weekly_metric: "passages", weekly_progress: 2, weekly_target: 5 }))).toEqual({ progress: 2, target: 5, unit: "問" })
    })

    it("学習時間の目標は単位を分にする", () => {
      expect(summarizeWeeklyGoal(buildGoal({ weekly_metric: "minutes", weekly_progress: 30, weekly_target: 60 }))).toEqual({ progress: 30, target: 60, unit: "分" })
    })
  })

  describe("異常系", () => {
    it("目標が無いときは null", () => {
      expect(summarizeWeeklyGoal(null)).toBeNull()
    })

    it("目標の文や日付はあっても、週の目標が空欄なら null", () => {
      expect(summarizeWeeklyGoal(buildGoal({
        days_left: 10,
        goal_text: "README を辞書なしで読む",
        target_date: "2027-03-31",
        weekly_metric: null,
        weekly_progress: null,
        weekly_target: null,
      }))).toBeNull()
    })
  })
})

describe("findResumableAttempt", () => {
  describe("正常系", () => {
    it("挑戦中の問題が 1 つなら、その挑戦を返す", () => {
      expect(findResumableAttempt([buildPassage(1, null), buildPassage(2, 42)])).toEqual({ attemptId: 42, title: "Passage 2" })
    })

    it("挑戦中の問題が 2 つ以上なら、一覧の並びにかかわらず先に期限が切れる（先に始めた・id が一番小さい）挑戦を返す", () => {
      expect(findResumableAttempt([buildPassage(1, 42), buildPassage(2, null), buildPassage(3, 43)])).toEqual({ attemptId: 42, title: "Passage 1" })
      expect(findResumableAttempt([buildPassage(1, 43), buildPassage(2, 42)])).toEqual({ attemptId: 42, title: "Passage 2" })
    })

    it("先に始めた挑戦の期限が切れる（一覧の in_progress_attempt_id が null になる）と、次に始めた挑戦に移る", () => {
      expect(findResumableAttempt([buildPassage(1, 43), buildPassage(2, null)])).toEqual({ attemptId: 43, title: "Passage 1" })
    })
  })

  describe("異常系", () => {
    it("挑戦中が無い・一覧が空なら null", () => {
      expect(findResumableAttempt([buildPassage(1, null)])).toBeNull()
      expect(findResumableAttempt([])).toBeNull()
    })
  })
})
```

`source.kind` の値は `@repo/domain` の `SOURCE_KINDS` に合わせる（型チェックで分かる）。

#### `apps/web/test/components/features/home/TodayPanel.test.tsx`（新規）

役割と名前（見出し・主要ボタン・リンク）と行き先、連続学習日数の読み上げ、週の目標のバーの値、空の状態（目標なし・復習 0 枚）、取得の失敗で行を出さないことを確かめる。

```tsx
import { render, screen, within } from "@testing-library/react"
import type { ComponentProps } from "react"

import { TodayPanel } from "@/components/features/home/TodayPanel"
import { resolveHomePrimaryAction } from "@/features/home/home-state"

const renderPanel = (overrides: Partial<ComponentProps<typeof TodayPanel>> = {}) => render(
  <TodayPanel
    hasStudiedToday={false}
    primaryAction={resolveHomePrimaryAction({ resumable: null, state: "studying" })}
    streakDays={3}
    vocabularyDueCount={0}
    weeklyGoal={null}
    {...overrides}
  />,
)

/**
 * 行の名前（dt）から、その行の値（dd）を引く
 */
const findRowValue = (term: string): HTMLElement => {
  const value = screen.getByText(term, { selector: "dt" }).nextElementSibling
  if (!(value instanceof HTMLElement)) throw new Error(`${term} の値がありません`)
  return value
}

describe("TodayPanel", () => {
  describe("正常系", () => {
    it("状態の見出しを名前にした区画に、行き先が 1 つの主要ボタンを出す", () => {
      renderPanel({ primaryAction: resolveHomePrimaryAction({ resumable: null, state: "studying" }) })

      expect(screen.getByRole("heading", { level: 2, name: "今日の 1 問を解きましょう" })).toBeTruthy()
      expect(within(screen.getByRole("region", { name: "今日の 1 問を解きましょう" })).getByRole("link", { name: "続きから" })).toBeTruthy()
      expect(screen.getByRole("link", { name: "続きから" }).getAttribute("href")).toBe("/passages/random")
      expect(screen.getByText("おすすめの 1 問を開きます")).toBeTruthy()
    })

    it("連続学習日数を、今日学習したかと合わせて読み上げる", () => {
      renderPanel({ hasStudiedToday: true, streakDays: 12 })

      expect(within(findRowValue("連続学習日数")).getByText("連続学習 12 日。今日は学習済み")).toBeTruthy()
    })

    it("週の目標があれば、進みのバーと数を出す", () => {
      renderPanel({ weeklyGoal: { progress: 2, target: 5, unit: "問" } })

      const value = findRowValue("週の目標")
      expect(within(value).getByRole("progressbar", { name: "週の目標の進み" }).getAttribute("aria-valuenow")).toBe("40")
      expect(value.textContent).toContain("2 / 5 問")
    })

    it("週の目標が無ければ、目標を決めるリンクで設定へ案内する", () => {
      renderPanel({ weeklyGoal: null })

      const value = findRowValue("週の目標")
      expect(value.textContent).toContain("まだありません")
      expect(within(value).getByRole("link", { name: "目標を決める" }).getAttribute("href")).toBe("/settings")
    })

    it("今日の復習が 1 枚以上なら、枚数と単語帳へのリンクを出す", () => {
      renderPanel({ vocabularyDueCount: 3 })

      const value = findRowValue("今日の単語の復習")
      expect(value.textContent).toContain("3 枚")
      expect(within(value).getByRole("link", { name: "復習する" }).getAttribute("href")).toBe("/vocabulary")
    })

    it("今日の復習が 0 枚なら、リンクを出さずに無いことを伝える", () => {
      renderPanel({ vocabularyDueCount: 0 })

      expect(findRowValue("今日の単語の復習").textContent).toBe("ありません")
      expect(screen.queryByRole("link", { name: "復習する" })).toBeNull()
    })

    it("挑戦中の問題があれば、主要ボタンでその挑戦に戻り、下の文と行で題を示す（同じ行き先のリンクを 2 つ置かない）", () => {
      renderPanel({ primaryAction: resolveHomePrimaryAction({ resumable: { attemptId: 42, title: "Responding to events" }, state: "studying" }) })

      expect(screen.getByRole("link", { name: "挑戦を続ける" }).getAttribute("href")).toBe("/attempts/42")
      expect(screen.getByText("「Responding to events」の続きに戻ります")).toBeTruthy()
      expect(findRowValue("挑戦中の問題").textContent).toBe("Responding to events")
      expect(screen.getAllByRole("link").filter(link => link.getAttribute("href") === "/attempts/42")).toHaveLength(1)
    })
  })

  describe("異常系", () => {
    it("復習の枚数が取れなかったときは、単語の復習の行を出さない", () => {
      renderPanel({ vocabularyDueCount: null })

      expect(screen.queryByText("今日の単語の復習", { selector: "dt" })).toBeNull()
    })

    it("挑戦中の問題が無い（または一覧を取れなかった）ときは、その行を出さない", () => {
      renderPanel({ primaryAction: resolveHomePrimaryAction({ resumable: null, state: "studying" }) })

      expect(screen.queryByText("挑戦中の問題", { selector: "dt" })).toBeNull()
    })
  })
})
```

#### `apps/web/test/components/features/home/BoardPlaceholder.test.tsx`（新規）

```tsx
import { render, screen } from "@testing-library/react"

import { BoardPlaceholder } from "@/components/features/home/BoardPlaceholder"

describe("BoardPlaceholder", () => {
  describe("正常系", () => {
    it("ボードの場所であることを見出しで伝え、ルミは飾りとして読み上げない", () => {
      render(<BoardPlaceholder />)

      expect(screen.getByRole("heading", { level: 2, name: "ここに学習パスのボードが出ます" })).toBeTruthy()
      expect(screen.queryByRole("img")).toBeNull()
      expect(screen.getByRole("presentation")).toBeTruthy()
    })
  })
})
```

#### `apps/web/test/features/passage/passage-query.test.ts`（足す）

`buildPassageSearchParams` の `describe` の「正常系」に足す。

```ts
    it("limit は渡したときだけ付ける", () => {
      expect(buildPassageSearchParams({ ...EMPTY_PASSAGE_FILTER, limit: 50 }).toString()).toBe("limit=50")
      expect(buildPassageSearchParams({ ...EMPTY_PASSAGE_FILTER, cursor: "abc", limit: 50 }).toString()).toBe("cursor=abc&limit=50")
    })
```

### コマンド

```bash
pnpm lint:fix
pnpm --filter web typecheck
pnpm --filter web test
pnpm --filter web build
```

- Lighthouse（モバイル、本番ビルド）で `/` が main より下がっていない（C11。D21 で Performance 80 以上・Accessibility 95 以上は M7-3 までの目標になった）
- `verify-web-page` skill で 3 つの状態の `/` を開き、`/sign-in` に飛ばされていない・コンソールの error が 0 件・見出しと主要ボタンが出ていること（D1）

before（今の `/` のマイページ。bob と alice）/ after を `docs/screenshots/web-home-shell/{before,after}-{番号}-{状態}-{1280,768,375}.png` に撮る（375 は `-full` でページ全体も）。

| 番号 | 状態 | 作り方 |
| --- | --- | --- |
| 01 | 初めて | bob（何もしない） |
| 02 | 学習中 | alice。1 問解き、単語帳で答えた後、今日の分の記録を昨日に動かす（下の SQL）。復習の行を出すため、カード数枚の `due_date` を今日にする |
| 03 | 今日の分を終えた | alice。今日 1 問解き、単語帳の今日の分を終える |
| 04 | 挑戦中あり・週の目標なし | alice。問題を開始して解答の画面を閉じる。設定で週の目標を「設定しない」。主要ボタンが「挑戦を続ける」になる |
| 05 | 単語帳と一覧の取得の失敗 | alice。dev で `vocabularyApi.getSummary` と `passageApi.getList` を一時的に throw させる（確かめたら戻す） |
| 06 | ルミの揺れ（GIF） | 実際のアプリ（dev サーバ・alice）で、375 と 1280 のそれぞれ通常と reduced motion（品質ゲートの D4） |
| 07 | 設定（before / after） | alice。目標の説明が「マイページに表示します。」から「週の目標はホームと進捗に、目標と目標日は進捗に表示します。」に変わる |
| 08 | 挑戦の期限が切れた後 | alice。04 の挑戦の `started_at` を 25 時間前にずらす。主要ボタンが状態ごとの文言（`/passages/random`）に戻る |
| 09 | 挑戦中が 2 つ | alice。問題 A の挑戦に続けて、別の問題 B の挑戦を始める（公開中の問題が 1 つなら、別の問題を一時的に公開する）。一覧の並びにかかわらず先に始めた A に戻る |
| 10 | 先に始めた挑戦が切れた後 | alice。09 の A の `started_at` を 25 時間前にずらす。B に移る |

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（初めて） | bob、何もしない | `/` を開き、主要ボタンを押す | 「最初の 1 問から始めましょう」「最初の 1 問を解く」。押すと開始確認 |
| 正常（学習中） | alice。`UPDATE reading_attempts SET study_date = study_date - 1 WHERE user_id = 40 AND study_date = CURRENT_DATE` と、`vocabulary_reviews` テーブルにも同じ UPDATE | `/` を開く | 「今日の 1 問を解きましょう」「続きから」。明かりの点が暗い |
| 正常（終えた） | alice。今日 1 問解き、`/vocabulary/session` で今日の分を終える | `/` を開く | 「今日の分は終わりました」「もう 1 問解く」、今日の単語の復習の行は「ありません」 |
| 空（目標なし） | alice。設定で週の目標を「設定しない」 | `/` | 週の目標の行に「まだありません」と「目標を決める」（押すと `/settings`） |
| 再開 | alice。問題を開始し、解答の画面を閉じる | `/` を開き、主要ボタンを押す | 見出し「挑戦中の問題を仕上げましょう」、主要ボタン「挑戦を続ける」、「挑戦中の問題」の行に題（リンクなし）。押すと解答の画面に戻る |
| 再開（期限切れ） | alice。挑戦の開始から 24 時間を過ぎる（確かめるときは `started_at` を 25 時間前にずらす） | `/` | 挑戦中の問題の行が出ず、主要ボタンは状態ごとの文言で `/passages/random` |
| 再開（2 つ以上） | alice。問題 A を開始し、続けて別の問題 B を開始する（公開中の問題が 1 つなら、別の問題を一時的に公開する） | `/` を開き、主要ボタンを押す | 一覧の並びにかかわらず先に始めた A の挑戦に戻る。A の期限が切れると B に移る |
| エラー（一部） | alice。開発ツールで止められないので、`apps/web` の dev で `vocabularyApi.getSummary` と `passageApi.getList` を一時的に throw させて確かめ、確かめたら戻す | `/` | 単語帳と挑戦中の問題の行が出ないだけで、ほかは出る |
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
| ★ Lighthouse（モバイル）で `/` が main より下がっていない（C11。D21） | main と PR を同じ環境で 3 回ずつ測った結果を PR に載せる |
| ★ 状態の判定の純関数の全部の分岐にテストがある（E6） | `home-state.test.ts` |

## 次の step での利用

- **step9（M1-9 読み込み中）**: `(with-nav)/(home)/loading.tsx` に、この画面と同じ外枠（`main` の grid・今日のパネル・ボードの場所の高さ）の骨組みを置く
- **M2-4**: 今日のパネルか結果の画面に XP を足す（ナビの XP は `NavStatus`）
- **M2-5（ホームのボード）**: `BoardPlaceholder` をボードに置き換え、主要ボタンの行き先を `/passages/random` から現在地のマスにする（`resolveHomePrimaryAction` を、現在地を受ける形に変える。挑戦中の問題があるときにその挑戦に戻すのは残す）。640px 未満で今日のパネルを畳むのも M2-5（D46 (4)）
- **M5-6（広告枠）**: 今日のパネルの下に `home_aside`（Free だけ）
- **M6-3（今週の予定と実績）**: 「今日の分を終えた」を予定の 1 日の分数で決め、今日の目安の輪を足す
- **api の列（[未決 5](../README.md#未決事項)）**: 挑戦中の挑戦を返す項目ができたら、`findResumableAttempt` と一覧の取得をそれに置き換える
