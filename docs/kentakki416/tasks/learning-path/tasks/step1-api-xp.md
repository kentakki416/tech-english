# step1: XP の記録と集計（M2-1）

読解の提出と単語帳の答えに XP を付ける。XP は保存せず、活動の記録（`reading_attempts` テーブル・`vocabulary_reviews` テーブル）から毎回数える（README の [XP の持ち方](../README.md#xp-の持ち方)、[未決 1](../README.md#未決事項)）。`GET /api/user/stats` に累計と今週の XP を足し、結果（`GET /api/attempt/:id` の提出済みと `POST /api/attempt/:id/submit`）と単語帳の答え（`POST /api/vocabulary/review`）に、その活動で得た XP と内訳・連続日数・その日の最初の学習かを `rewards` として足す。

あわせて「学習を 1 つ終えたとき」の処理の置き場所 `apps/api/src/service/learning-activity-service.ts` を作る（README の [学習を 1 つ終えたときの処理](../README.md#学習を-1-つ終えたときの処理)）。この step で作るのは読む側の `getLearningActivityRewards` だけ。書く側の `recordLearningActivity` は step2 が作る。

**migration は作らない。** web の画面は変えない（表示は step4）。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・ファイル

### API

| メソッド / パス | 変わること | 認証 |
| --- | --- | --- |
| `GET /api/user/stats` | `xp: { this_week, total }` を足す | 必須 |
| `GET /api/attempt/:id` | 提出済みのとき `rewards` を足す（`submittedAttemptSchema`） | 必須 |
| `POST /api/attempt/:id/submit` | `rewards` を足す（同じスキーマ） | 必須 |
| `POST /api/vocabulary/review` | `rewards` を足す | 必須 |
| `GET /api/admin/users/:id`（admin） | `stats` が `getUserStatsResponseSchema` なので `xp` が足される | admin |

どれも項目を足すだけ（B7）。mobile は `.parse` の既定の strip で未知の項目を捨てるので、ストアの古いアプリも壊れない。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/xp.ts`（新規） | `XP_RULES`・`XP_BREAKDOWN_KINDS` |
| `packages/domain/src/types/xp.ts`（新規） | `XpBreakdownKind`・`XpBreakdownItem`・`XpAward`・`ReadingSubmissionCounts`・`XpSourceCounts` |
| `packages/domain/src/rules/xp.ts`（新規） | `calculateReadingAttemptXp`・`calculateVocabularyReviewXp`・`calculateUnitCompletionXp`・`mergeXpAwards`・`createEmptyXpAward`・`calculateXpTotal` |
| `packages/domain/src/index.ts` | 上の export（ファイル名の順） |
| `packages/domain/test/rules/xp.test.ts`（新規） | XP の規則の全分岐 |
| `packages/schema/src/api-schema/learning-activity.ts`（新規） | `xpBreakdownItemSchema`・`learningActivityRewardsSchema` |
| `packages/schema/src/api-schema/attempt.ts` | `submittedAttemptSchema` に `rewards` |
| `packages/schema/src/api-schema/vocabulary.ts` | `reviewVocabularyCardResponseSchema` に `rewards` |
| `packages/schema/src/api-schema/learning-record.ts` | `getUserStatsResponseSchema` に `xp` |
| `packages/schema/src/api-schema/index.ts` | `export * from "./learning-activity"` |
| `apps/api/src/repository/learning-record-repository.ts` | `countXpActivities`・`findReadingSubmissionFacts`・`findVocabularyReviewFacts`・`hasActivityBefore`、`findStudyDates` に `ReadOptions` |
| `apps/api/src/repository/drizzle/learning-record-repository.ts` | 上の実装と `_resolveReader` |
| `apps/api/src/service/learning-activity-service.ts`（新規） | `LearningActivity`・`LearningActivityRewardsView`・`getLearningActivityRewards` |
| `apps/api/src/service/learning-record-service.ts` | `getUserStats` に XP |
| `apps/api/src/service/index.ts` | `export * as learningActivity from "./learning-activity-service"` |
| `apps/api/src/controller/learning-activity/rewards-mapper.ts`（新規） | `convertLearningActivityRewardsToResponse` |
| `apps/api/src/controller/attempt/mapper.ts` | `convertSubmittedAttemptToResponse` が報酬を受ける |
| `apps/api/src/controller/attempt/detail.ts`・`submit.ts` | 提出済みのとき報酬を求めて足す |
| `apps/api/src/controller/vocabulary/review.ts` | 答えの後に報酬を求めて足す |
| `apps/api/src/controller/user/learning-record-mapper.ts` | `xp` |
| `apps/api/src/index.ts` | 3 つの Controller に `learningRecordRepository`（と `userRepository`） |
| `apps/api/test/**` | 下の [テスト](#テスト) |

## リクエスト / レスポンス

リクエストは変わらない。

### `GET /api/user/stats`（足す項目）

```json
{
  "xp": {
    "this_week": 72,
    "total": 315
  }
}
```

### `GET /api/attempt/:id`（提出済み）・`POST /api/attempt/:id/submit`（足す項目）

初めての問題を 3 問正解で提出し、それが今日の最初の学習だったとき。

```json
{
  "rewards": {
    "streak": { "current": 5, "is_first_of_day": true },
    "xp": {
      "breakdown": [
        { "amount": 10, "count": 1, "kind": "reading_first_submission" },
        { "amount": 15, "count": 3, "kind": "reading_correct_answers" }
      ],
      "earned": 25
    }
  }
}
```

### `POST /api/vocabulary/review`（足す項目）

```json
{
  "due_date": "2026-12-07",
  "lemma": "deprecate",
  "rewards": {
    "streak": { "current": 5, "is_first_of_day": false },
    "xp": {
      "breakdown": [{ "amount": 1, "count": 1, "kind": "vocabulary_review" }],
      "earned": 1
    }
  },
  "stage": 1
}
```

今日の分ではないカードへの答え（保存されない答え）は `xp.earned` が 0、`breakdown` が空、`is_first_of_day` が false。

### エラー

| 状況 | ステータス |
| --- | --- |
| ユーザーが削除されている（報酬の「今日」が求められない） | 401（今と同じ） |
| 提出済みの挑戦が報酬を求める間に消えた（ソースの削除と重なった） | 404 |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| この設計書（M0-3） | XP の規則・`rewards` の形 | 前提 |
| main の `calculateStreak`・`getWeekRange`・`formatDateInTimeZone` | 連続日数・今週・今日 | そのまま使う |
| M1 の web の step | ― | 依存しない（web を変えない）。並行して進めてよい |

## 処理フロー

```mermaid
sequenceDiagram
    participant C as Controller（detail / submit / review）
    participant S as 既存の service<br/>（getAttempt / submitAttempt / reviewVocabularyCard）
    participant L as learning-activity-service
    participant R as LearningRecordRepository
    participant D as domain

    C->>S: 今までどおり
    S-->>C: 提出済みの挑戦 / 答えの結果
    C->>L: getLearningActivityRewards(userId, activity, repo, { now })
    L->>R: findById（user）
    par
        L->>R: findReadingSubmissionFacts / findVocabularyReviewFacts（primary）
    and
        L->>R: findStudyDates（primary）
    end
    L->>D: calculateReadingAttemptXp / calculateVocabularyReviewXp
    L->>D: calculateStreak(studyDates, today)
    L->>R: hasActivityBefore（今日の活動のときだけ）
    L-->>C: { streak, xp }
    C-->>C: convertLearningActivityRewardsToResponse を足して返す
```

### 処理の流れ

1. 既存の service（`getAttempt`・`submitAttempt`・`reviewVocabularyCard`）は変えない。Controller が成功の結果を受けてから `getLearningActivityRewards` を呼ぶ。`getAttempt` は提出済みのときだけ呼ぶ
2. ユーザーを引く（無ければ 401）。今日は `formatDateInTimeZone(deps.now, user.timezone)`
3. 活動の事実を primary から読む。読解は挑戦の正解の数・初めての提出か・学習した日・提出の時刻、単語帳は `(user_id, client_review_id)` の行の ID・学習した日・`created_at`
4. 読解の事実が無ければ 404。単語帳の行が無ければ（保存されなかった答え）XP 0
5. XP は domain の `calculateReadingAttemptXp` / `calculateVocabularyReviewXp`
6. 連続日数は `findStudyDates`（primary）と `calculateStreak`
7. その日の最初の学習か：活動の学習した日が今日で、同じ日にそれより前の活動（提出・答え）が無いとき true
8. `GET /api/user/stats` は、全期間と今週（`getWeekRange(today)`）の `countXpActivities` を並べて取り、`calculateXpTotal` で XP にする。ユニットの完了の数は step2 まで 0

## 設計方針

- **XP を保存しない**（D4。[未決 1](../README.md#未決事項)）。SQL は「初めての提出の数と正解の合計」「解き直しの数と正解の合計」「単語帳の答えの数」だけを返し、重みは domain の `XP_RULES` で掛ける。重みを SQL に書くと、値を変えるときに 2 か所になる
- **「初めての提出」は `(submitted_at, id)` の順で一番早い提出済みの挑戦**。`row_number() over (partition by passage_id order by submitted_at, id)` で全期間で決め、今週の XP はその後で `study_date` を今週に絞る（今週に解き直した問題を「初めて」と数えないため）。`findReadingSubmissionFacts` も同じ順（`(submitted_at, id) <` で前の提出を数える）にする
- **報酬は保存しない。読むたびに求める**。結果画面を開き直しても、提出が 2 回届いても（今の `submitAttempt` は 2 回目に保存済みの結果を返す）、同じ報酬を返す（E4）
- **既存の service を変えず、Controller で報酬を足す**。`attempt-service.ts`・`vocabulary-service.ts` はこの後 step2・M5-1・M5-3 が触るので、この step では触らない。報酬は結果の表示のための付け足しで、提出・答えの成否に関わらない
- **報酬の読み取りは primary から**。web は提出の後すぐに結果画面へ移って `GET /api/attempt/:id` を呼ぶので、read replica の遅れで提出が見えないと報酬が 404 になる。`LearningRecordRepository` に `_resolveReader` を足し、`findStudyDates` にも `ReadOptions` を受けさせる（今の呼び出しは引数を省くので変わらない）
- **単語帳の答えは `client_review_id` で引く**。今の `saveReview` は行の ID を返さず、今日の分でないカードへの答えは保存されない。行が無ければ「保存されなかった答え」として XP 0 にする
- **「その日の最初の学習か」は活動の時刻で比べる**。読解は `submitted_at`（アプリの時刻）、単語帳は `created_at`（DB の `now()`）。同じ日の別の活動より前かを見るだけなので、時計の小さなずれは結果を変えない。今日の活動でなければ false（結果画面を翌日に開いたとき「連続 N 日目」を出さない）
- **今週の XP は `study_date` で数える**（学習記録の集計と同じく、タイムゾーンの変換をしない）。ユニットの完了の XP は step2 で足す
- XP の内訳の `count` は、正解の数・枚数（基本の XP は 1）。web が「正解 3 問 +15」のように出すため
- `getUserStats` は admin のユーザーの詳細（`getAdminUser`）も使う。足すのは `learningRecordRepository` のメソッドだけなので、admin の Repository の型と DI は変わらない（mapper の `convertUserStatsToResponse` で admin のレスポンスにも `xp` が載る）

## 対応内容

### `packages/domain/src/const/xp.ts`（新規）

```ts
export const XP_RULES = {
  readingFirstSubmission: { base: 10, perCorrectAnswer: 5 },
  readingRepeatSubmission: { base: 5, perCorrectAnswer: 2 },
  unitCompleted: 20,
  vocabularyReview: 1,
} as const

export const XP_BREAKDOWN_KINDS = [
  "reading_correct_answers",
  "reading_first_submission",
  "reading_repeat_submission",
  "unit_completed",
  "vocabulary_review",
] as const
```

### `packages/domain/src/types/xp.ts`（新規）

```ts
import type { XP_BREAKDOWN_KINDS } from "../const/xp"

export type XpBreakdownKind = (typeof XP_BREAKDOWN_KINDS)[number]

export type XpBreakdownItem = {
  amount: number
  count: number
  kind: XpBreakdownKind
}

export type XpAward = {
  breakdown: XpBreakdownItem[]
  earned: number
}

export type ReadingSubmissionCounts = {
  correctCount: number
  submissionCount: number
}

export type XpSourceCounts = {
  completedUnitCount: number
  readingFirstSubmissions: ReadingSubmissionCounts
  readingRepeatSubmissions: ReadingSubmissionCounts
  vocabularyReviewCount: number
}
```

### `packages/domain/src/rules/xp.ts`（新規）

```ts
import { XP_RULES } from "../const/xp"
import type { XpAward, XpBreakdownItem, XpSourceCounts } from "../types/xp"

const sumXpBreakdown = (breakdown: XpBreakdownItem[]): XpAward => ({
  breakdown,
  earned: breakdown.reduce((sum, item) => sum + item.amount, 0),
})

export const createEmptyXpAward = (): XpAward => sumXpBreakdown([])

export const calculateReadingAttemptXp = ({
  correctCount,
  isFirstSubmission,
}: {
  correctCount: number
  isFirstSubmission: boolean
}): XpAward => {
  const rule = isFirstSubmission ? XP_RULES.readingFirstSubmission : XP_RULES.readingRepeatSubmission
  const breakdown: XpBreakdownItem[] = [
    {
      amount: rule.base,
      count: 1,
      kind: isFirstSubmission ? "reading_first_submission" : "reading_repeat_submission",
    },
  ]
  if (correctCount > 0) {
    breakdown.push({ amount: correctCount * rule.perCorrectAnswer, count: correctCount, kind: "reading_correct_answers" })
  }
  return sumXpBreakdown(breakdown)
}

export const calculateVocabularyReviewXp = (): XpAward =>
  sumXpBreakdown([{ amount: XP_RULES.vocabularyReview, count: 1, kind: "vocabulary_review" }])

export const calculateUnitCompletionXp = (): XpAward =>
  sumXpBreakdown([{ amount: XP_RULES.unitCompleted, count: 1, kind: "unit_completed" }])

export const mergeXpAwards = (awards: readonly XpAward[]): XpAward =>
  sumXpBreakdown(awards.flatMap((award) => award.breakdown))

export const calculateXpTotal = (counts: XpSourceCounts): number =>
  counts.readingFirstSubmissions.submissionCount * XP_RULES.readingFirstSubmission.base
  + counts.readingFirstSubmissions.correctCount * XP_RULES.readingFirstSubmission.perCorrectAnswer
  + counts.readingRepeatSubmissions.submissionCount * XP_RULES.readingRepeatSubmission.base
  + counts.readingRepeatSubmissions.correctCount * XP_RULES.readingRepeatSubmission.perCorrectAnswer
  + counts.vocabularyReviewCount * XP_RULES.vocabularyReview
  + counts.completedUnitCount * XP_RULES.unitCompleted
```

### `packages/domain/src/index.ts`（足す行）

ファイル名の順に、`./const/vocabulary` の後・`./rules/admin-stats` の前と、`./rules/vocabulary` の後・`./types/admin` の前、`./types/vocabulary` の後に足す。

```ts
export { XP_BREAKDOWN_KINDS, XP_RULES } from "./const/xp"
```

```ts
export {
  calculateReadingAttemptXp,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  calculateXpTotal,
  createEmptyXpAward,
  mergeXpAwards,
} from "./rules/xp"
```

```ts
export type { ReadingSubmissionCounts, XpAward, XpBreakdownItem, XpBreakdownKind, XpSourceCounts } from "./types/xp"
```

### `packages/schema/src/api-schema/learning-activity.ts`（新規）

```ts
import { z } from "zod"

import { XP_BREAKDOWN_KINDS } from "@repo/domain"

export const xpBreakdownItemSchema = z.object({
  amount: z.number().int(),
  count: z.number().int(),
  kind: z.enum(XP_BREAKDOWN_KINDS),
})

export const learningActivityRewardsSchema = z.object({
  streak: z.object({
    current: z.number().int(),
    is_first_of_day: z.boolean(),
  }),
  xp: z.object({
    breakdown: z.array(xpBreakdownItemSchema),
    earned: z.number().int(),
  }),
})

export type XpBreakdownItemResponse = z.infer<typeof xpBreakdownItemSchema>
export type LearningActivityRewards = z.infer<typeof learningActivityRewardsSchema>
```

ファイルの頭のセクションの区切り（`// ===`）と説明の `/** */` は、既存の api-schema のファイルに合わせて足す（「読解の結果・単語帳の答えに含める、その活動で得たもの」）。

### `packages/schema/src/api-schema/attempt.ts`

```ts
import { learningActivityRewardsSchema } from "./learning-activity"
```

`submittedAttemptSchema` の `questions` の次（キーの順）に足す。

```ts
  rewards: learningActivityRewardsSchema,
```

### `packages/schema/src/api-schema/vocabulary.ts`

```ts
import { learningActivityRewardsSchema } from "./learning-activity"

export const reviewVocabularyCardResponseSchema = z.object({
  due_date: z.string().nullable(),
  lemma: z.string(),
  rewards: learningActivityRewardsSchema,
  stage: z.number().int().min(0).max(4),
})
```

### `packages/schema/src/api-schema/learning-record.ts`

`getUserStatsResponseSchema` の最後（`weakest_question_type` の次）に足す。

```ts
  xp: z.object({
    this_week: z.number().int(),
    total: z.number().int(),
  }),
```

### `packages/schema/src/api-schema/index.ts`

```ts
export * from "./health"
export * from "./learning-activity"
export * from "./learning-record"
```

### `apps/api/src/repository/learning-record-repository.ts`（足す型とメソッド）

```ts
import type { QuestionType, XpSourceCounts } from "@repo/domain"

import type { ReadOptions } from "./read-options"

export type XpActivityCounts = Omit<XpSourceCounts, "completedUnitCount">

export type ReadingSubmissionFacts = {
  correctCount: number
  isFirstSubmission: boolean
  studyDate: string
  submittedAt: Date
}

export type VocabularyReviewFacts = {
  createdAt: Date
  reviewId: number
  studyDate: string
}
```

interface の中（名前の順）。

```ts
  countXpActivities(userId: number, range?: { from: string; to: string }, options?: ReadOptions): Promise<XpActivityCounts>
  findReadingSubmissionFacts(userId: number, attemptId: number, options?: ReadOptions): Promise<ReadingSubmissionFacts | null>
  findStudyDates(userId: number, options?: ReadOptions): Promise<string[]>
  findVocabularyReviewFacts(userId: number, clientReviewId: string, options?: ReadOptions): Promise<VocabularyReviewFacts | null>
  hasActivityBefore(userId: number, at: { before: Date; studyDate: string }, options?: ReadOptions): Promise<boolean>
```

各メソッドの上の説明（数えるもの・「初めて」の決め方・`created_at` で比べること）は、既存の interface と同じく `/** */` で書く。

### `apps/api/src/repository/drizzle/learning-record-repository.ts`

import に `lt` と型を足す。

```ts
import type { ReadOptions } from "../read-options"
import type {
  ReadingSubmissionFacts,
  VocabularyReviewFacts,
  XpActivityCounts,
} from "../learning-record-repository"
```

クラスに足す。`findStudyDates` は今の `this._db` を `this._resolveReader(options)` に替える。

```ts
  public async countXpActivities(
    userId: number,
    range?: { from: string; to: string },
    options?: ReadOptions,
  ): Promise<XpActivityCounts> {
    const reader = this._resolveReader(options)
    const ranked = reader.$with("ranked_submissions").as(
      reader
        .select({
          correctCount: readingAttempts.correctCount,
          rank: sql<number>`row_number() over (partition by ${readingAttempts.passageId} order by ${readingAttempts.submittedAt}, ${readingAttempts.id})`.as("rank"),
          studyDate: readingAttempts.studyDate,
        })
        .from(readingAttempts)
        .where(buildSubmittedCondition(userId)),
    )
    const isFirstSubmission = sql<boolean>`${ranked.rank} = 1`
    const [submissions, [review]] = await Promise.all([
      reader
        .with(ranked)
        .select({
          correctCount: sql<number>`coalesce(sum(${ranked.correctCount}), 0)`.mapWith(Number),
          isFirstSubmission: isFirstSubmission.as("is_first_submission"),
          submissionCount: count(),
        })
        .from(ranked)
        .where(range ? and(gte(ranked.studyDate, range.from), lte(ranked.studyDate, range.to)) : undefined)
        .groupBy(isFirstSubmission),
      reader
        .select({ reviewCount: count() })
        .from(vocabularyReviews)
        .where(
          range
            ? and(buildReviewCondition(userId), gte(vocabularyReviews.studyDate, range.from), lte(vocabularyReviews.studyDate, range.to))
            : buildReviewCondition(userId),
        ),
    ])
    const first = submissions.find((row) => row.isFirstSubmission)
    const repeat = submissions.find((row) => !row.isFirstSubmission)
    return {
      readingFirstSubmissions: { correctCount: first?.correctCount ?? 0, submissionCount: first?.submissionCount ?? 0 },
      readingRepeatSubmissions: { correctCount: repeat?.correctCount ?? 0, submissionCount: repeat?.submissionCount ?? 0 },
      vocabularyReviewCount: review.reviewCount,
    }
  }

  public async findReadingSubmissionFacts(
    userId: number,
    attemptId: number,
    options?: ReadOptions,
  ): Promise<ReadingSubmissionFacts | null> {
    const reader = this._resolveReader(options)
    const [attempt] = await reader
      .select({
        id: readingAttempts.id,
        correctCount: readingAttempts.correctCount,
        passageId: readingAttempts.passageId,
        studyDate: readingAttempts.studyDate,
        submittedAt: readingAttempts.submittedAt,
      })
      .from(readingAttempts)
      .where(and(buildSubmittedCondition(userId), eq(readingAttempts.id, attemptId)))
    if (!attempt) return null
    const submittedAt = requireSubmittedValue(attempt.submittedAt, "submitted_at", attempt.id)
    const [earlier] = await reader
      .select({ earlierCount: count() })
      .from(readingAttempts)
      .where(
        and(
          buildSubmittedCondition(userId),
          eq(readingAttempts.passageId, attempt.passageId),
          sql`(${readingAttempts.submittedAt}, ${readingAttempts.id}) < (${submittedAt}, ${attempt.id})`,
        ),
      )
    return {
      correctCount: requireSubmittedValue(attempt.correctCount, "correct_count", attempt.id),
      isFirstSubmission: earlier.earlierCount === 0,
      studyDate: requireSubmittedValue(attempt.studyDate, "study_date", attempt.id),
      submittedAt,
    }
  }

  public async findVocabularyReviewFacts(
    userId: number,
    clientReviewId: string,
    options?: ReadOptions,
  ): Promise<VocabularyReviewFacts | null> {
    const [row] = await this._resolveReader(options)
      .select({
        createdAt: vocabularyReviews.createdAt,
        reviewId: vocabularyReviews.id,
        studyDate: vocabularyReviews.studyDate,
      })
      .from(vocabularyReviews)
      .where(and(buildReviewCondition(userId), eq(vocabularyReviews.clientReviewId, clientReviewId)))
    return row ?? null
  }

  public async hasActivityBefore(
    userId: number,
    at: { before: Date; studyDate: string },
    options?: ReadOptions,
  ): Promise<boolean> {
    const reader = this._resolveReader(options)
    const [[attempt], [review]] = await Promise.all([
      reader
        .select({ id: readingAttempts.id })
        .from(readingAttempts)
        .where(and(buildSubmittedCondition(userId), eq(readingAttempts.studyDate, at.studyDate), lt(readingAttempts.submittedAt, at.before)))
        .limit(1),
      reader
        .select({ id: vocabularyReviews.id })
        .from(vocabularyReviews)
        .where(and(buildReviewCondition(userId), eq(vocabularyReviews.studyDate, at.studyDate), lt(vocabularyReviews.createdAt, at.before)))
        .limit(1),
    ])
    return attempt !== undefined || review !== undefined
  }

  private _resolveReader(options?: ReadOptions) {
    return options?.fromPrimary ? this._db.$primary : this._db
  }
```

`$with` / `.with()` の書き方は Drizzle 1.0 rc の API に合わせる（型が合わなければ、同じ SQL をサブクエリ `reader.select(...).from(readingAttempts).where(...).as("ranked_submissions")` で書く）。実行計画（`EXPLAIN ANALYZE`）を PR に載せる。

### `apps/api/src/service/learning-activity-service.ts`（新規）

```ts
import {
  calculateReadingAttemptXp,
  calculateStreak,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  type XpAward,
} from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"

import { formatDateInTimeZone } from "../lib/time-zone"
import type { LearningRecordRepository, ReadOptions, UserRepository } from "../repository"

export type LearningActivity =
  | { attemptId: number; kind: "reading_submission" }
  | { clientReviewId: string; kind: "vocabulary_review" }

export type LearningActivityRewardsView = {
  streak: { current: number; isFirstOfDay: boolean }
  xp: XpAward
}

type LearningActivityRewardsRepo = {
  learningRecordRepository: LearningRecordRepository
  userRepository: UserRepository
}

type ActivityOccurrence = {
  occurredAt: Date
  studyDate: string
  xp: XpAward
}

const PRIMARY_READ: ReadOptions = { fromPrimary: true }

const findActivityOccurrence = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  if (activity.kind === "reading_submission") {
    const facts = await repo.learningRecordRepository.findReadingSubmissionFacts(userId, activity.attemptId, PRIMARY_READ)
    if (!facts) return null
    return { occurredAt: facts.submittedAt, studyDate: facts.studyDate, xp: calculateReadingAttemptXp(facts) }
  }
  const facts = await repo.learningRecordRepository.findVocabularyReviewFacts(userId, activity.clientReviewId, PRIMARY_READ)
  if (!facts) return null
  return { occurredAt: facts.createdAt, studyDate: facts.studyDate, xp: calculateVocabularyReviewXp() }
}

export const getLearningActivityRewards = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)

  const [occurrence, studyDates] = await Promise.all([
    findActivityOccurrence(userId, activity, repo),
    repo.learningRecordRepository.findStudyDates(userId, PRIMARY_READ),
  ])
  if (!occurrence && activity.kind === "reading_submission") return err(notFoundError("Submitted attempt not found"))

  const streak = calculateStreak(studyDates, today)
  if (!occurrence) {
    return ok({ streak: { current: streak.current, isFirstOfDay: false }, xp: createEmptyXpAward() })
  }

  const isFirstOfDay = occurrence.studyDate === today
    && !(await repo.learningRecordRepository.hasActivityBefore(
      userId,
      { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
      PRIMARY_READ,
    ))
  return ok({ streak: { current: streak.current, isFirstOfDay }, xp: occurrence.xp })
}
```

関数の上の説明（`/** */`）には、「報酬は保存せず記録から求める（2 回呼んでも同じ）」「今日の活動でなければ `isFirstOfDay` は false」だけを書く。

### `apps/api/src/service/learning-record-service.ts`

`import` に `calculateXpTotal` と `type XpActivityCounts` を足す。`UserStats` に足す（キーの順で `weakestQuestionType` の次）。

```ts
  xp: { thisWeek: number; total: number }
```

```ts
const NO_COMPLETED_UNITS = 0

const calculateXpFromActivities = (counts: XpActivityCounts): number =>
  calculateXpTotal({ ...counts, completedUnitCount: NO_COMPLETED_UNITS })
```

`getUserStats` の `Promise.all` の最後に 2 つ足し、返す値に `xp` を足す。

```ts
  const [studyDates, weekDays, totals, noAssist, byType, recent, goal, xpActivities, weekXpActivities] = await Promise.all([
    repo.learningRecordRepository.findStudyDates(userId),
    repo.learningRecordRepository.summarizeByDate(userId, { from: week.start, to: week.end }),
    repo.learningRecordRepository.summarizeTotals(userId),
    repo.learningRecordRepository.summarizeNoAssistAccuracy(userId),
    repo.learningRecordRepository.summarizeAccuracyByQuestionType(userId),
    repo.learningRecordRepository.findSubmittedAttempts(userId, { limit: RECENT_ATTEMPT_LIMIT }),
    repo.userGoalRepository.findByUserId(userId),
    repo.learningRecordRepository.countXpActivities(userId),
    repo.learningRecordRepository.countXpActivities(userId, { from: week.start, to: week.end }),
  ])
```

```ts
    weakestQuestionType: findWeakestQuestionType(typeCounts),
    xp: {
      thisWeek: calculateXpFromActivities(weekXpActivities),
      total: calculateXpFromActivities(xpActivities),
    },
```

`NO_COMPLETED_UNITS` は step2 でユニットの完了の数に置き換える。

### `apps/api/src/service/index.ts`

```ts
export * as learningActivity from "./learning-activity-service"
export * as learningRecord from "./learning-record-service"
```

### `apps/api/src/controller/learning-activity/rewards-mapper.ts`（新規）

```ts
import type { LearningActivityRewards } from "@repo/api-schema"

import type { LearningActivityRewardsView } from "../../service/learning-activity-service"

export const convertLearningActivityRewardsToResponse = (rewards: LearningActivityRewardsView): LearningActivityRewards => ({
  streak: {
    current: rewards.streak.current,
    is_first_of_day: rewards.streak.isFirstOfDay,
  },
  xp: {
    breakdown: rewards.xp.breakdown.map((item) => ({ amount: item.amount, count: item.count, kind: item.kind })),
    earned: rewards.xp.earned,
  },
})
```

### `apps/api/src/controller/attempt/mapper.ts`

`convertSubmittedAttemptToResponse` が報酬を受け、`rewards` を足す（`questions` の次）。

```ts
export const convertSubmittedAttemptToResponse = (
  view: SubmittedAttemptView,
  rewards: LearningActivityRewardsView,
): SubmittedAttempt => ({
  ...
  questions: view.questions.map(convertResultQuestionToResponse),
  rewards: convertLearningActivityRewardsToResponse(rewards),
  started_at: view.startedAt.toISOString(),
  ...
})
```

（`...` は今の項目のまま。今の関数の名前・変換は変えない）

### `apps/api/src/controller/attempt/detail.ts`

```ts
import {
  LearningRecordRepository,
  PassageRepository,
  ReadingAttemptRepository,
  UserRepository,
} from "../../repository"

export class AttemptDetailController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _userRepository: UserRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(getAttemptPathParamSchema, req.params)
    const now = new Date()

    const result = await service.attempt.getAttempt(
      { attemptId: id, now, userId: req.userId! },
      { passageRepository: this._passageRepository, readingAttemptRepository: this._readingAttemptRepository },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const view = result.value
    if (view.status !== "submitted") {
      const response = parseResponse(
        getAttemptResponseSchema,
        view.status === "in_progress" ? convertInProgressAttemptToResponse(view) : convertExpiredAttemptToResponse(view),
      )
      return res.status(200).json(response)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { attemptId: view.id, kind: "reading_submission" },
      { learningRecordRepository: this._learningRecordRepository, userRepository: this._userRepository },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(getAttemptResponseSchema, convertSubmittedAttemptToResponse(view, rewards.value))
    return res.status(200).json(response)
  }
}
```

### `apps/api/src/controller/attempt/submit.ts`

constructor の最初に `private _learningRecordRepository: LearningRecordRepository` を足す。`submitAttempt` の成功の後：

```ts
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { attemptId: result.value.id, kind: "reading_submission" },
      { learningRecordRepository: this._learningRecordRepository, userRepository: this._userRepository },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(submitAttemptResponseSchema, convertSubmittedAttemptToResponse(result.value, rewards.value))
    return res.status(200).json(response)
```

`submitAttempt` に渡している `now: new Date()` を `const now = new Date()` にして両方で使う。

### `apps/api/src/controller/vocabulary/review.ts`

```ts
export class VocabularyReviewController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _vocabularyRepository: VocabularyRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const data = parseRequest(reviewVocabularyCardRequestSchema, req.body)
    const now = new Date()

    const result = await service.vocabulary.reviewVocabularyCard(
      req.userId!,
      { activeSeconds: data.active_seconds, clientReviewId: data.client_review_id, grade: data.grade, lemma: data.lemma },
      {
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
        vocabularyRepository: this._vocabularyRepository,
      },
      { now },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { clientReviewId: data.client_review_id, kind: "vocabulary_review" },
      { learningRecordRepository: this._learningRecordRepository, userRepository: this._userRepository },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(reviewVocabularyCardResponseSchema, {
      due_date: result.value.dueDate,
      lemma: result.value.lemma,
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
      stage: result.value.stage,
    })
    return res.status(200).json(response)
  }
}
```

### `apps/api/src/controller/user/learning-record-mapper.ts`

`convertUserStatsToResponse` の最後に足す。

```ts
  xp: {
    this_week: stats.xp.thisWeek,
    total: stats.xp.total,
  },
```

### `apps/api/src/index.ts`

```ts
const attemptDetailController = new AttemptDetailController(learningRecordRepository, passageRepository, readingAttemptRepository, userRepository)
const attemptSubmitController = new AttemptSubmitController(
  learningRecordRepository,
  passageRepository,
  readingAttemptRepository,
  transactionRunner,
  userRepository,
)
const vocabularyReviewController = new VocabularyReviewController(learningRecordRepository, transactionRunner, userRepository, vocabularyRepository)
```

## 動作確認

### テスト

#### `packages/domain/test/rules/xp.test.ts`（新規）

```ts
import {
  calculateReadingAttemptXp,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  calculateXpTotal,
  createEmptyXpAward,
  mergeXpAwards,
} from "../../src"

describe("calculateReadingAttemptXp", () => {
  describe("正常系", () => {
    it("初めての問題は 10 + 正解 1 問につき 5", () => {
      expect(calculateReadingAttemptXp({ correctCount: 3, isFirstSubmission: true })).toEqual({
        breakdown: [
          { amount: 10, count: 1, kind: "reading_first_submission" },
          { amount: 15, count: 3, kind: "reading_correct_answers" },
        ],
        earned: 25,
      })
    })

    it("解いたことのある問題は 5 + 正解 1 問につき 2", () => {
      expect(calculateReadingAttemptXp({ correctCount: 4, isFirstSubmission: false })).toEqual({
        breakdown: [
          { amount: 5, count: 1, kind: "reading_repeat_submission" },
          { amount: 8, count: 4, kind: "reading_correct_answers" },
        ],
        earned: 13,
      })
    })
  })

  describe("異常系", () => {
    it("正解が 0 問なら正解の内訳を出さず、提出の分だけ", () => {
      expect(calculateReadingAttemptXp({ correctCount: 0, isFirstSubmission: true })).toEqual({
        breakdown: [{ amount: 10, count: 1, kind: "reading_first_submission" }],
        earned: 10,
      })
    })
  })
})

describe("calculateVocabularyReviewXp / calculateUnitCompletionXp / createEmptyXpAward", () => {
  describe("正常系", () => {
    it("単語帳の 1 枚は 1、ユニットの完了は 20、空は 0", () => {
      expect(calculateVocabularyReviewXp().earned).toBe(1)
      expect(calculateUnitCompletionXp()).toEqual({ breakdown: [{ amount: 20, count: 1, kind: "unit_completed" }], earned: 20 })
      expect(createEmptyXpAward()).toEqual({ breakdown: [], earned: 0 })
    })
  })
})

describe("mergeXpAwards", () => {
  describe("正常系", () => {
    it("内訳をつなぎ、合計を足す", () => {
      const merged = mergeXpAwards([calculateReadingAttemptXp({ correctCount: 1, isFirstSubmission: false }), calculateUnitCompletionXp()])
      expect(merged.earned).toBe(27)
      expect(merged.breakdown.map((item) => item.kind)).toEqual(["reading_repeat_submission", "reading_correct_answers", "unit_completed"])
    })
  })

  describe("異常系", () => {
    it("何も無ければ 0", () => {
      expect(mergeXpAwards([])).toEqual({ breakdown: [], earned: 0 })
    })
  })
})

describe("calculateXpTotal", () => {
  describe("正常系", () => {
    it("初めて・解き直し・単語帳・ユニットの数に重みを掛けて足す", () => {
      expect(calculateXpTotal({
        completedUnitCount: 1,
        readingFirstSubmissions: { correctCount: 7, submissionCount: 2 },
        readingRepeatSubmissions: { correctCount: 3, submissionCount: 1 },
        vocabularyReviewCount: 12,
      })).toBe(2 * 10 + 7 * 5 + 1 * 5 + 3 * 2 + 12 * 1 + 1 * 20)
    })
  })

  describe("異常系", () => {
    it("何もしていなければ 0", () => {
      expect(calculateXpTotal({
        completedUnitCount: 0,
        readingFirstSubmissions: { correctCount: 0, submissionCount: 0 },
        readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 },
        vocabularyReviewCount: 0,
      })).toBe(0)
    })
  })
})
```

#### `apps/api/test/service/learning-activity-service/fixtures.ts`（新規）

```ts
import type { User } from "@repo/domain"

import type { LearningRecordRepository, UserRepository } from "../../../src/repository"

export const FIXED_NOW = new Date("2026-12-04T03:00:00.000Z")

export const TODAY = "2026-12-04"

export const USER: User = {
  id: 7,
  avatarUrl: null,
  email: "learner@example.com",
  name: "Learner",
  timezone: "Asia/Tokyo",
  createdAt: new Date("2026-09-01T00:00:00.000Z"),
  updatedAt: new Date("2026-09-01T00:00:00.000Z"),
}

export const createMockUserRepository = () => ({
  create: vi.fn<UserRepository["create"]>(),
  deleteById: vi.fn<UserRepository["deleteById"]>(),
  findByEmail: vi.fn<UserRepository["findByEmail"]>(),
  findById: vi.fn<UserRepository["findById"]>().mockResolvedValue(USER),
  findForAdmin: vi.fn<UserRepository["findForAdmin"]>(),
  updateProfile: vi.fn<UserRepository["updateProfile"]>(),
  updateTimezone: vi.fn<UserRepository["updateTimezone"]>(),
})

export const createMockLearningRecordRepository = () => ({
  countXpActivities: vi.fn<LearningRecordRepository["countXpActivities"]>(),
  findReadingSubmissionFacts: vi.fn<LearningRecordRepository["findReadingSubmissionFacts"]>().mockResolvedValue(null),
  findStudyDates: vi.fn<LearningRecordRepository["findStudyDates"]>().mockResolvedValue([]),
  findSubmittedAttempts: vi.fn<LearningRecordRepository["findSubmittedAttempts"]>(),
  findVocabularyReviewFacts: vi.fn<LearningRecordRepository["findVocabularyReviewFacts"]>().mockResolvedValue(null),
  hasActivityBefore: vi.fn<LearningRecordRepository["hasActivityBefore"]>().mockResolvedValue(false),
  summarizeAccuracyByQuestionType: vi.fn<LearningRecordRepository["summarizeAccuracyByQuestionType"]>(),
  summarizeByDate: vi.fn<LearningRecordRepository["summarizeByDate"]>(),
  summarizeNoAssistAccuracy: vi.fn<LearningRecordRepository["summarizeNoAssistAccuracy"]>(),
  summarizeTotals: vi.fn<LearningRecordRepository["summarizeTotals"]>(),
})
```

#### `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts`（新規）

```ts
import { getLearningActivityRewards } from "../../../src/service/learning-activity-service"

import { createMockLearningRecordRepository, createMockUserRepository, FIXED_NOW, TODAY, USER } from "./fixtures"

const setup = () => ({
  learningRecordRepository: createMockLearningRecordRepository(),
  userRepository: createMockUserRepository(),
})

const SUBMITTED_AT = new Date("2026-12-04T02:00:00.000Z")

describe("getLearningActivityRewards", () => {
  describe("正常系", () => {
    it("初めての問題の提出に XP と内訳、連続日数を返し、primary から読む", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 3,
        isFirstSubmission: true,
        studyDate: TODAY,
        submittedAt: SUBMITTED_AT,
      })
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-12-02", "2026-12-03", TODAY])

      const result = await getLearningActivityRewards(USER.id, { attemptId: 11, kind: "reading_submission" }, repo, { now: FIXED_NOW })

      expect(result).toEqual({
        ok: true,
        value: {
          streak: { current: 3, isFirstOfDay: true },
          xp: {
            breakdown: [
              { amount: 10, count: 1, kind: "reading_first_submission" },
              { amount: 15, count: 3, kind: "reading_correct_answers" },
            ],
            earned: 25,
          },
        },
      })
      expect(repo.learningRecordRepository.findReadingSubmissionFacts).toHaveBeenCalledWith(USER.id, 11, { fromPrimary: true })
      expect(repo.learningRecordRepository.hasActivityBefore).toHaveBeenCalledWith(USER.id, { before: SUBMITTED_AT, studyDate: TODAY }, { fromPrimary: true })
    })

    it("同じ日にそれより前の活動があれば、その日の最初ではない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 1,
        isFirstSubmission: false,
        studyDate: TODAY,
        submittedAt: SUBMITTED_AT,
      })
      repo.learningRecordRepository.hasActivityBefore.mockResolvedValue(true)

      const result = await getLearningActivityRewards(USER.id, { attemptId: 11, kind: "reading_submission" }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.streak.isFirstOfDay).toBe(false)
    })

    it("昨日の提出の結果を今日開いたときは、その日の最初と言わず、前の活動も調べない", async () => {
      const repo = setup()
      repo.learningRecordRepository.findReadingSubmissionFacts.mockResolvedValue({
        correctCount: 2,
        isFirstSubmission: true,
        studyDate: "2026-12-03",
        submittedAt: new Date("2026-12-03T02:00:00.000Z"),
      })

      const result = await getLearningActivityRewards(USER.id, { attemptId: 11, kind: "reading_submission" }, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.streak.isFirstOfDay).toBe(false)
      expect(repo.learningRecordRepository.hasActivityBefore).not.toHaveBeenCalled()
    })

    it("保存された単語帳の答えは 1 XP", async () => {
      const repo = setup()
      repo.learningRecordRepository.findVocabularyReviewFacts.mockResolvedValue({
        createdAt: SUBMITTED_AT,
        reviewId: 501,
        studyDate: TODAY,
      })

      const result = await getLearningActivityRewards(
        USER.id,
        { clientReviewId: "8b7c4b55-5a1a-4c1f-9d0c-8a8f4c3f2e11", kind: "vocabulary_review" },
        repo,
        { now: FIXED_NOW },
      )

      expect(result.ok && result.value.xp).toEqual({ breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 })
    })
  })

  describe("異常系", () => {
    it("保存されなかった単語帳の答えは XP 0 で、その日の最初でもない", async () => {
      const repo = setup()

      const result = await getLearningActivityRewards(
        USER.id,
        { clientReviewId: "8b7c4b55-5a1a-4c1f-9d0c-8a8f4c3f2e11", kind: "vocabulary_review" },
        repo,
        { now: FIXED_NOW },
      )

      expect(result).toEqual({ ok: true, value: { streak: { current: 0, isFirstOfDay: false }, xp: { breakdown: [], earned: 0 } } })
    })

    it("提出済みの挑戦が見つからなければ 404", async () => {
      const repo = setup()

      const result = await getLearningActivityRewards(USER.id, { attemptId: 11, kind: "reading_submission" }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.statusCode).toBe(404)
    })

    it("ユーザーが削除されていれば 401", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getLearningActivityRewards(USER.id, { attemptId: 11, kind: "reading_submission" }, repo, { now: FIXED_NOW })

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.statusCode).toBe(401)
    })
  })
})
```

`ApiError` のステータスのプロパティ名は `@repo/errors` の定義に合わせる。

#### `apps/api/test/service/learning-record-service/`

- `fixtures.ts` の `createMockLearningRecordRepository` に、`countXpActivities`（既定は全部 0）・`findReadingSubmissionFacts`・`findVocabularyReviewFacts`・`hasActivityBefore` を足す
- `getUserStats.test.ts` の「正常系」に足す

```ts
    it("XP の累計と今週の XP を、全期間と今週（月曜〜日曜）の活動の数から求める", async () => {
      const repo = setup()
      repo.learningRecordRepository.countXpActivities.mockImplementation(async (_userId, range) => range
        ? { readingFirstSubmissions: { correctCount: 3, submissionCount: 1 }, readingRepeatSubmissions: { correctCount: 0, submissionCount: 0 }, vocabularyReviewCount: 4 }
        : { readingFirstSubmissions: { correctCount: 9, submissionCount: 3 }, readingRepeatSubmissions: { correctCount: 2, submissionCount: 1 }, vocabularyReviewCount: 20 })

      const result = await getUserStats(USER.id, repo, { now: FIXED_NOW })

      expect(result.ok && result.value.xp).toEqual({ thisWeek: 10 + 15 + 4, total: 30 + 45 + 5 + 4 + 20 })
      expect(repo.learningRecordRepository.countXpActivities).toHaveBeenCalledWith(USER.id, { from: "2026-10-05", to: "2026-10-11" })
    })
```

#### `apps/api/test/repository/learning-record-repository.test.ts`（足す）

| describe | テスト |
| --- | --- |
| `countXpActivities` | 同じ問題を 3 回提出すると、`submitted_at` が一番早い 1 回が初めて・2 回が解き直しになる。正解の合計が分かれる |
| | 範囲を渡すと `study_date` で絞り、範囲の外の初めての提出の後に範囲の中で解き直した挑戦は解き直しに数える（日付の境目：範囲の初日と最終日を含み、前日と翌日を含まない） |
| | 挑戦中・期限切れ・他のユーザーの挑戦と答えは数えない（`insertNoiseAttempts`） |
| | 何も無ければ全部 0 |
| `findReadingSubmissionFacts` | 初めての提出なら `isFirstSubmission` が true、2 回目は false。`submitted_at` が同じなら `id` の小さい方が初めて |
| | 挑戦中・他のユーザーの挑戦は null |
| `findVocabularyReviewFacts` | `client_review_id` で行の ID・`study_date`・`created_at` を返す。他のユーザーの同じ `client_review_id` は返さない |
| `hasActivityBefore` | 同じ日の前の提出・前の答えがあれば true。前日の活動・同じ日の後の活動・他のユーザーの活動だけなら false |
| `findStudyDates` | `{ fromPrimary: true }` を渡しても同じ結果（replica の無いテストの DB では `$primary` も同じ接続） |

#### `apps/api/test/controller/`（足す）

| ファイル | テスト |
| --- | --- |
| `attempt/detail.test.ts` | 提出済みの挑戦に `rewards`（初めての問題の XP と内訳・連続日数）。挑戦中・期限切れには `rewards` が無い |
| `attempt/submit.test.ts` | 提出のレスポンスに `rewards`。**同じ挑戦を 2 回提出しても `rewards` が同じで、`GET /api/user/stats` の `xp.total` が 1 回分だけ増える（E4）** |
| `vocabulary/review.test.ts` | 答えのレスポンスに 1 XP。**同じ `client_review_id` を 2 回送っても `rewards` が同じで、`xp.total` が 1 だけ増える（E4）**。今日の分でないカードへの答えは XP 0 |
| `user/stats.test.ts` | `xp.total`・`xp.this_week` が、作った挑戦と答えから手で計算した値と一致する |
| `admin/user/user.test.ts` | `stats.xp` があり、レスポンスのスキーマを通る（全体を `toEqual` で比べているなら期待に足す） |

### コマンド

```bash
pnpm lint:fix
pnpm --filter @repo/domain test
pnpm --filter @repo/api-schema build
pnpm --filter api test -- learning-activity learning-record attempt vocabulary stats admin/user
pnpm typecheck
```

api のテストは接続先の DB を全部 TRUNCATE する。worktree ごとのテストの DB で流す（D12）。

### D3 のシナリオ

UI の無い PR なので、レビュアーは次の完了条件を自分の環境で確かめる（A2）。トークンは `curl -s -X POST localhost:8080/api/auth/dev-login -H 'Content-Type: application/json' -d '{"email":"alice@dev.local"}'` の `access_token`。

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（初めての問題） | alice。seed のまま | web で新しい問題を解いて提出し、`GET /api/attempt/{id}` | `rewards.xp.earned` が `10 + 5 × 正解の数`、`is_first_of_day` が今日の最初なら true |
| 正常（解き直し） | alice。同じ問題をもう一度解いて提出 | `GET /api/attempt/{2 回目の id}` | `reading_repeat_submission` の 5 + 2 × 正解の数 |
| 正常（累計） | alice | `GET /api/user/stats` を提出の前後で呼ぶ | `xp.total` と `xp.this_week` が上の `earned` の分だけ増える |
| 境界（二重の提出） | alice。提出の Server Action を 2 回送る代わりに、`POST /api/attempt/{id}/submit` を同じ body で 2 回 | stats を比べる | 2 回目で `xp.total` が増えない。`rewards` が 1 回目と同じ |
| 境界（今日の分でない答え） | alice。単語帳で今日答えたカードの `lemma` で、新しい `client_review_id` を送る | `POST /api/vocabulary/review` | `rewards.xp.earned` が 0 |
| 境界（今週の始まり） | alice。`reading_attempts` テーブルの 1 行の `study_date` を先週の日曜にする | stats | その挑戦が `total` に入り、`this_week` に入らない |
| 手計算 | alice | `SELECT passage_id, submitted_at, correct_count FROM reading_attempts WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local') AND status = 'submitted' ORDER BY passage_id, submitted_at` と `vocabulary_reviews` テーブルの行の数から計算 | `xp.total` と一致する（ロードマップの完了条件「alice の累計が手計算と一致」） |
| mobile | ― | `pnpm --filter mobile typecheck`、mobile のマイページと結果画面を開く | 今のまま出る |

データの戻し方：`study_date` を動かした行は、動かす前に `id` を控えて元の日付に戻す。解いた挑戦は残してよい（`pnpm --filter @repo/db db:seed` をやり直すなら dev の DB を作り直す）。

D5 の例：上の「正常（初めての問題）」のレスポンスの `rewards` と、二重の提出の 2 回目のレスポンスを PR に載せる。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| XP の規則の純関数の全部の分岐にテスト（ロードマップ・E3） | `xp.test.ts` |
| 提出・回答を同じ内容で 2 回送っても XP が 1 回分だけ増える（冪等。ロードマップ・E4） | `submit.test.ts`・`review.test.ts` |
| alice の累計が手計算と一致する（ロードマップ。付け直しのスクリプトは XP を保存しないので要らない。[未決 1](../README.md#未決事項)） | D3 の「手計算」 |
| mobile の型チェックが通り、mobile のマイページが今のまま出る（ロードマップ・B7） | `pnpm typecheck` と mobile の画面 |
| ★ migration を作っていない | `packages/db/drizzle/migrations/` に差分が無い |
| ★ `countXpActivities` の実行計画を PR に載せた | `EXPLAIN ANALYZE` の結果 |
| ★ `attempt-service.ts`・`vocabulary-service.ts` を変えていない | 差分 |

## 次の step での利用

- **step2（M2-2）**：`learning-activity-service.ts` に `recordLearningActivity` を足し、`getLearningActivityRewards` に `path.completed_tile` とユニットの完了の XP（`calculateUnitCompletionXp` を `mergeXpAwards` で足す）を足す。`getUserStats` の `NO_COMPLETED_UNITS` をユニットの完了の数にする
- **step4（M2-4）**：web が `xp.total`（ナビ）と `rewards.xp`（結果・ふりかえり）を出す
- **step7（M2-7）**：web が `rewards.streak.is_first_of_day` で「連続 N 日目」を出す
- **step9（M2-9）**：`rewards.streak` に救済と節目を足し、`calculateStreak` に救済の日を渡す
- **M3-2**：`LearningActivity` に文法の活動を足し、`XP_RULES` の文法の重みと `countXpActivities` の文法の数を足す
- **M6-4**：週ごとの XP の推移は `countXpActivities` を週の範囲で呼ぶか、週ごとに `GROUP BY` するメソッドを足す
