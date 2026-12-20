# step1: 週のミッションを決めて達成を判定し、救済を増やす（domain・DB・api）

活動（読解の提出・単語帳の答え・文法の節の完了・章末テストの採点）を書いたトランザクションの中で、その週のミッションの課題の数を決めて `weekly_missions` テーブルに保存し、全部届いたら達成を書いて救済を 1 つ増やす。救済の行に増えた理由（`reason` カラム）を足す。仕様は [README の仕様](../README.md#仕様)、理由は [README の設計](../README.md#設計)。

この step は画面が変わらない（api と DB だけ）。stats と報酬に出すのは step2。

## 目次

- [対象ファイル](#対象ファイル)
- [依存](#依存)
- [処理の流れ](#処理の流れ)
- [規則の例](#規則の例)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象ファイル

| ファイル | 内容 |
| --- | --- |
| `domain/core/src/const/weekly-mission.ts`（新規） | `WEEKLY_MISSION_KINDS`・`WEEKLY_MISSION_MINUTES_PER_LEVEL`・`WEEKLY_MISSION_MAX_LEVEL`・`WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL` |
| `domain/core/src/const/streak-rescue.ts` | `STREAK_RESCUE_REASONS` |
| `domain/core/src/const/event.ts` | `EVENT_NAMES` に `weekly_mission_completed`（クライアントから送れる側には入れない） |
| `domain/core/src/types/weekly-mission.ts`（新規） | `WeeklyMissionKind`・`WeeklyMissionCounts`・`WeeklyMission`・`WeeklyMissionItem` |
| `domain/core/src/types/streak-rescue.ts` | `StreakRescueReason`、`StreakRescue` に `reason` |
| `domain/core/src/rules/weekly-mission.ts`（新規） | `calculateWeeklyMissionLevel`・`countRemainingGrammarItems`・`buildWeeklyMissionTargets`・`listWeeklyMissionItems`・`isWeeklyMissionCompleted` |
| `domain/core/src/rules/streak-rescue.ts` | `canEarnStreakRescue` を足し、`shouldEarnStreakRescue` から使う |
| `domain/core/src/index.ts` | 上の export |
| `packages/db/src/drizzle/schema/weekly-mission.ts`（新規）・`index.ts` | `weekly_missions` テーブル |
| `packages/db/src/drizzle/schema/streak-rescue.ts` | `reason` カラムと CHECK（一意の付け替えは step4） |
| `packages/db/drizzle/migrations/<日時>_add_weekly_missions/` | migration |
| `apps/api/src/repository/weekly-mission-repository.ts`・`drizzle/weekly-mission-repository.ts`（新規） | `WeeklyMissionRepository` |
| `apps/api/src/repository/streak-rescue-repository.ts`・`drizzle/streak-rescue-repository.ts` | `insertEarned` に理由、`findByUserId` が `reason` を返す |
| `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts` | `countWeeklyMissionActivities` |
| `apps/api/src/repository/user-goal-repository.ts`・`drizzle/user-goal-repository.ts` | `findByUserId` に `options?: TransactionReadOptions`（活動の tx の中で予定を読む） |
| `apps/api/src/service/plan-service.ts` | `findCurrentPlan`・`findLockedGrammarChapterKeys` の deps に `tx?`（契約を tx の中で読む） |
| `apps/api/src/service/learning-activity-service.ts` | `buildLearningActivityKey`（活動を 1 つの文字列のキーにする）・`resolveWeeklyMissionTargets`（課題の数を、渡された予定・文法の残り・今週の数から決める。step2 の stats でも使う）・`recordWeeklyMission`。`getLearningActivityRewards` の `earnedRescue` は `reason` が `streak` の行だけを見る。`recordStreakRescue` の `insertEarned` に `streak` |
| `apps/api/src/service/attempt-service.ts`・`vocabulary-service.ts`・`grammar-progress-service.ts`（節の完了）・`grammar-test-service.ts` | `recordStreakRescue` の後に `recordWeeklyMission` を呼び、イベントを足す |
| `apps/api/src/index.ts`（DI）・テストの組み立て | `weeklyMissionRepository` |

## 依存

- M6-1（#282。予定）・M2-9（#230。救済）・M2-8（#232。イベント）はマージ済み
- migration を作るので、migration を作るほかの PR と同時に開かない（後からマージする方が作り直す）

## 処理の流れ

`recordWeeklyMission(repo, { activity, now, promoProUntil, today, tx, userId })`。`today` は活動の `study_date`、`activity` は報酬の API と同じ `LearningActivity`。

1. `userRepository.lockUser(userId, tx)`。false（ユーザーが消えた）なら何もしない
2. `week = getWeekRange(today)`。`weeklyMissionRepository.findByWeek(userId, week.start, tx)`
3. 行があり `completedAt` があれば何もしない
4. 行が無ければ `userGoalRepository.findByUserId(userId, { tx })` で予定を読む。予定が無ければ（今週の数も数えずに）何もしない
5. `counts = learningRecordRepository.countWeeklyMissionActivities(userId, week, { tx })`
6. 行が無ければ `resolveWeeklyMissionTargets` で、4 の予定から課題の数を決め、`insertIfAbsent` で作る（同じ週の行があれば何もせず、読み直した行を使う）
7. `isWeeklyMissionCompleted(targets, counts)` が false なら何もしない
8. `streakRescueRepository.findByUserId(userId, { tx })` の未使用の数で `canEarnStreakRescue` なら `insertEarned(userId, today, "weekly_mission", tx)`
9. `markCompleted(mission.id, { completedActivityKey: buildLearningActivityKey(activity), completedAt: now, rescueEarned }, tx)`
10. `weekly_mission_completed` のイベント（`rescue_earned`・`week_start`）を返す。呼び出し側がコミットの後に送る

活動の tx は接続を 1 本と `users` テーブルの行のロックを持ったままなので、この中の読み取り（予定・文法の進み・契約を含む）はすべて `{ tx }` を渡す。tx の外で読むと Pool からもう 1 本の接続を取りに行き、同じユーザーの活動が Pool の本数（既定 10）を超えて並ぶと、ロックを持つ 1 件が接続を待ち、ほかがロックを待って api 全体が止まる

`recordStreakRescue` の後に呼ぶので、その日に使う救済は使い終えている。未使用の数（`usedOn === null`）がそのまま持っている数になる。

## 規則の例

| 予定 | 週の分数 | 段 | 文法の残り（今週終えた数） | 課題（読解・単語・文法） |
| --- | --- | --- | --- | --- |
| 月水金 10 分 | 30 | 1 | 40（0） | 1・10・1 |
| 毎日 10 分 | 70 | 2 | 40（0） | 2・20・2 |
| 毎日 10 分 | 70 | 2 | 0（1。週の最初の活動で最後の節を終えた） | 2・20・1 |
| 毎日 10 分 | 70 | 2 | 0（0） | 2・20・0（文法の課題なし） |
| 毎日 15 分 | 105 | 3 | 40（0） | 3・30・3 |
| 毎日 30 分 | 210 | 4 | 40（0） | 4・40・4 |

| 課題（読解・単語・文法） | 今週の数 | 救済（未使用） | 結果 |
| --- | --- | --- | --- |
| 2・20・2 | 2・20・1 | 0 | 未達成 |
| 2・20・2 | 3・25・2 | 0 | 達成。救済が 1 つ増える（`reason` = `weekly_mission`） |
| 2・20・2 | 2・20・2 | 2 | 達成。救済は増えない（`rescue_earned` = false） |
| 2・20・0 | 2・20・0 | 1 | 達成。救済が 1 つ増える |

## 対応内容

### `domain/core/src/const/weekly-mission.ts`（新規）

```ts
export const WEEKLY_MISSION_KINDS = ["reading", "vocabulary", "grammar"] as const

export const WEEKLY_MISSION_MINUTES_PER_LEVEL = 50

export const WEEKLY_MISSION_MAX_LEVEL = 4

export const WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL = 10
```

### `domain/core/src/const/streak-rescue.ts`（足す）

```ts
export const STREAK_RESCUE_REASONS = ["streak", "weekly_mission"] as const
```

### `domain/core/src/types/weekly-mission.ts`（新規）

```ts
import type { WEEKLY_MISSION_KINDS } from "../const/weekly-mission"

export type WeeklyMissionKind = (typeof WEEKLY_MISSION_KINDS)[number]

export type WeeklyMissionCounts = Record<WeeklyMissionKind, number>

export type WeeklyMission = {
  id: number
  completedActivityKey: string | null
  completedAt: Date | null
  rescueEarned: boolean
  targets: WeeklyMissionCounts
  userId: number
  weekStart: string
  createdAt: Date
  updatedAt: Date
}

export type WeeklyMissionItem = {
  kind: WeeklyMissionKind
  progress: number
  target: number
}
```

### `domain/core/src/types/streak-rescue.ts`（変える）

```ts
export type StreakRescueReason = (typeof STREAK_RESCUE_REASONS)[number]

export type StreakRescue = {
  id: number
  earnedOn: string
  reason: StreakRescueReason
  usedOn: string | null
  userId: number
  createdAt: Date
  updatedAt: Date
}
```

### `domain/core/src/rules/weekly-mission.ts`（新規）

```ts
import {
  WEEKLY_MISSION_KINDS,
  WEEKLY_MISSION_MAX_LEVEL,
  WEEKLY_MISSION_MINUTES_PER_LEVEL,
  WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL,
} from "../const/weekly-mission"
import type { PathUnitDefinition } from "../types/learning-path"
import type { StudySchedule } from "../types/study-schedule"
import type { WeeklyMissionCounts, WeeklyMissionItem } from "../types/weekly-mission"

import { buildGrammarTestKey } from "./grammar"
import { calculateWeeklyStudyMinutes } from "./study-schedule"

export const calculateWeeklyMissionLevel = (schedule: StudySchedule): number =>
  Math.min(Math.max(Math.ceil(calculateWeeklyStudyMinutes(schedule) / WEEKLY_MISSION_MINUTES_PER_LEVEL), 1), WEEKLY_MISSION_MAX_LEVEL)

export const countRemainingGrammarItems = ({
  completedProgressKeys,
  lockedChapterKeys,
  units,
}: {
  completedProgressKeys: ReadonlySet<string>
  lockedChapterKeys: ReadonlySet<string>
  units: readonly PathUnitDefinition[]
}): number =>
  units
    .filter((unit) => !lockedChapterKeys.has(unit.chapterKey))
    .flatMap((unit) => unit.tiles)
    .filter((tile) => !completedProgressKeys.has(tile.kind === "grammar_section" ? tile.sectionKey : buildGrammarTestKey(tile.chapterKey)))
    .length

export const buildWeeklyMissionTargets = ({
  completedGrammarCount,
  remainingGrammarCount,
  schedule,
}: {
  completedGrammarCount: number
  remainingGrammarCount: number
  schedule: StudySchedule
}): WeeklyMissionCounts => {
  const level = calculateWeeklyMissionLevel(schedule)
  return {
    grammar: Math.min(level, completedGrammarCount + remainingGrammarCount),
    reading: level,
    vocabulary: level * WEEKLY_MISSION_VOCABULARY_CARDS_PER_LEVEL,
  }
}

export const listWeeklyMissionItems = (targets: WeeklyMissionCounts, counts: WeeklyMissionCounts): WeeklyMissionItem[] =>
  WEEKLY_MISSION_KINDS
    .filter((kind) => targets[kind] > 0)
    .map((kind) => ({ kind, progress: Math.min(counts[kind], targets[kind]), target: targets[kind] }))

export const isWeeklyMissionCompleted = (targets: WeeklyMissionCounts, counts: WeeklyMissionCounts): boolean =>
  WEEKLY_MISSION_KINDS.every((kind) => counts[kind] >= targets[kind])
```

### `domain/core/src/rules/streak-rescue.ts`（変える）

```ts
export const canEarnStreakRescue = (availableCount: number): boolean => availableCount < STREAK_RESCUE_MAX

export const shouldEarnStreakRescue = ({ availableCount, current }: { availableCount: number, current: number }): boolean =>
  current > 0 && current % STREAK_RESCUE_EARN_INTERVAL === 0 && canEarnStreakRescue(availableCount)
```

### `packages/db/src/drizzle/schema/weekly-mission.ts`（新規）

```ts
import { sql } from "drizzle-orm"
import { boolean, check, date, foreignKey, integer, pgTable, serial, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core"

import { timestamps } from "./columns"
import { users } from "./user"

export const weeklyMissions = pgTable(
  "weekly_missions",
  {
    id: serial("id").primaryKey(),
    completedActivityKey: varchar("completed_activity_key", { length: 100 }),
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }),
    grammarTarget: integer("grammar_target").notNull(),
    readingTarget: integer("reading_target").notNull(),
    rescueEarned: boolean("rescue_earned").notNull().default(false),
    userId: integer("user_id").notNull(),
    vocabularyTarget: integer("vocabulary_target").notNull(),
    weekStart: date("week_start", { mode: "string" }).notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "weekly_missions_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("weekly_missions_user_id_week_start_key").on(table.userId, table.weekStart),
    check(
      "weekly_missions_targets_check",
      sql`${table.readingTarget} >= 1 AND ${table.vocabularyTarget} >= 1 AND ${table.grammarTarget} >= 0`,
    ),
    check(
      "weekly_missions_completed_at_check",
      sql`(${table.completedAt} IS NULL) = (${table.completedActivityKey} IS NULL) AND (${table.completedAt} IS NOT NULL OR NOT ${table.rescueEarned})`,
    ),
  ],
)
```

### `packages/db/src/drizzle/schema/streak-rescue.ts`（変える）

```ts
reason: text("reason", { enum: STREAK_RESCUE_REASONS }).notNull().default("streak"),
```

```ts
check("streak_rescues_reason_check", sql`${table.reason} IN (${joinSqlValues(STREAK_RESCUE_REASONS)})`),
```

`streak_rescues_user_id_earned_on_key` はこの step では残す（D200）。旧い api の `insertEarned` が `ON CONFLICT (user_id, earned_on)` でこの一意を名指ししているので、消すと migration の後・デプロイの前と戻したときに、7 日ごとの救済を増やす活動が「ON CONFLICT に合う一意が無い」で落ちる。理由まで含めた一意への付け替えは step4（下）。DB の default（`streak`）は、migration の後・デプロイの前に旧い api が書く行のために残す。

### migration

`pnpm --filter api db:generate --name=add_weekly_missions`。`migration.sql` が `weekly_missions` テーブルの作成、`streak_rescues` テーブルへの `reason` カラムの追加（既存の行は default で `streak`）、CHECK の追加を含み、`streak_rescues` テーブルの一意を変えないことを確かめる。

### step4：一意の付け替え（別の PR。step1 を dev・min・prd に出した後）

`streak_rescues_user_id_earned_on_key` を消し、`streak_rescues_user_id_earned_on_reason_key`（`uniqueIndex(...).on(table.userId, table.earnedOn, table.reason)`）を足す migration と、Drizzle のスキーマの直しだけ。api のコードは変えない（step1 の挿入は target を付けないので、どちらの一意でも動く）。`streak_rescues` テーブルは 1 ユーザー数行なので `CONCURRENTLY` にしない。完了条件：同じ日に `streak` と `weekly_mission` の救済が 1 行ずつ入る repository のテストと、`recordWeeklyMission` の「7 日ごとの救済と同じ日に達成すると両方増える」のテストに替える。migration が空の DB と今の DB のどちらでも通る

### `apps/api/src/repository/weekly-mission-repository.ts`（新規）

```ts
import type { WeeklyMission } from "@repo/domain"

import type { TransactionContext } from "./transaction"
import type { TransactionReadOptions } from "./read-options"

export type InsertWeeklyMissionInput = Pick<WeeklyMission, "targets" | "userId" | "weekStart">

export type MarkWeeklyMissionCompletedInput = Pick<WeeklyMission, "rescueEarned"> & {
  completedActivityKey: string
  completedAt: Date
}

export interface WeeklyMissionRepository {
  findByWeek(userId: number, weekStart: string, options?: TransactionReadOptions): Promise<WeeklyMission | null>
  insertIfAbsent(input: InsertWeeklyMissionInput, tx: TransactionContext): Promise<WeeklyMission>
  markCompleted(id: number, input: MarkWeeklyMissionCompletedInput, tx: TransactionContext): Promise<void>
}
```

- `insertIfAbsent` は `onConflictDoNothing({ target: [weeklyMissions.userId, weeklyMissions.weekStart] })` の後に同じ tx で読み直して返す
- `markCompleted` は `completed_at` が NULL の行だけを更新する
- 行と `WeeklyMission` の変換で、3 つの target カラムを `targets` にまとめる

### `apps/api/src/repository/streak-rescue-repository.ts`（変える）

```ts
insertEarned(userId: number, earnedOn: string, reason: StreakRescueReason, tx: TransactionContext): Promise<boolean>
```

`onConflictDoNothing()` の target を外す（どの一意に当たっても入れずに false を返す。step4 で一意を付け替える前後で同じコードが動くように。D200）。`recordStreakRescue` は `"streak"` を渡す。

### `apps/api/src/repository/learning-record-repository.ts`（足す）

```ts
countWeeklyMissionActivities(userId: number, range: { from: string; to: string }, options?: TransactionReadOptions): Promise<WeeklyMissionCounts>
```

| 種類 | 数える行 |
| --- | --- |
| `reading` | `reading_attempts` テーブルの提出済みの行のうち、`study_date` カラムが range の中（初めての提出と解き直しの両方） |
| `vocabulary` | `vocabulary_reviews` テーブルの、そのユーザーの `study_date` カラムが range の中の行（`countXpActivities` の `vocabularyReviewCount` と同じ条件） |
| `grammar` | `grammar_section_progress` テーブルの、そのユーザーの `completed_study_date` カラムが range の中の行（節と章末テストの行の両方） |

3 つは `Promise.all` で並べ、どれも `user_id` と日付で絞る数え上げにする（全期間の提出の順位を作る `countXpActivities` は使わない。単語帳は 1 枚ごとに呼ばれるため）。

### `apps/api/src/service/learning-activity-service.ts`（`buildLearningActivityKey` を足す）

```ts
export const buildLearningActivityKey = (activity: LearningActivity): string => {
  if (activity.kind === "reading_submission") return `${activity.kind}:${activity.attemptId}`
  if (activity.kind === "vocabulary_review") return `${activity.kind}:${activity.clientReviewId}`
  return `${activity.kind}:${activity.clientActivityId}`
}
```

### `apps/api/src/service/learning-activity-service.ts`（`resolveWeeklyMissionTargets` を足す）

```ts
export const resolveWeeklyMissionTargets = async (
  userId: number,
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { completedGrammarCount: number; now: Date; promoProUntil: Date | null; schedule: StudySchedule | null; tx?: TransactionContext },
): Promise<WeeklyMissionCounts | null> => {
  const { schedule } = deps
  if (!schedule) return null
  const [units, progressList, lockedChapterKeys] = await Promise.all([
    listLearningPathUnits(repo.grammarContentRepository),
    repo.grammarProgressRepository.findProgressList(userId, { tx: deps.tx }),
    findLockedGrammarChapterKeys(userId, repo, deps),
  ])
  const completedProgressKeys = new Set(progressList.filter((progress) => progress.completedAt !== null).map((progress) => progress.sectionKey))
  return buildWeeklyMissionTargets({
    completedGrammarCount: deps.completedGrammarCount,
    remainingGrammarCount: countRemainingGrammarItems({ completedProgressKeys, lockedChapterKeys, units }),
    schedule,
  })
}
```

`findLockedGrammarChapterKeys` に渡す deps の `tx` は `findCurrentPlan` まで届き、契約を `userSubscriptionRepository.findByUserId(userId, { tx })` で読む（tx が無い呼び出しは今までどおり）。

`findLockedGrammarChapterKeys` が `plan-service.ts` にあるので、lib ではなく `learning-activity-service.ts` に置く。step2 の `learning-record-service.ts` もここから import する（`recordStreakRescue` と同じ置き方）。

### `apps/api/src/service/learning-activity-service.ts`（`recordWeeklyMission` を足す）

```ts
export type RecordedWeeklyMission = {
  events: PendingActivityEvents
}

export const recordWeeklyMission = async (
  repo: WeeklyMissionRecordRepo,
  deps: { activity: LearningActivity; now: Date; promoProUntil: Date | null; today: string; tx: TransactionContext; userId: number },
): Promise<RecordedWeeklyMission> => {
  const isLocked = await repo.userRepository.lockUser(deps.userId, deps.tx)
  if (!isLocked) return { events: [] }
  const week = getWeekRange(deps.today)
  const existingMission = await repo.weeklyMissionRepository.findByWeek(deps.userId, week.start, { tx: deps.tx })
  if (existingMission?.completedAt) return { events: [] }
  const userGoal = existingMission ? null : await repo.userGoalRepository.findByUserId(deps.userId, { tx: deps.tx })
  if (!existingMission && !userGoal?.studySchedule) return { events: [] }

  const counts = await repo.learningRecordRepository.countWeeklyMissionActivities(deps.userId, { from: week.start, to: week.end }, { tx: deps.tx })
  const mission = existingMission ?? await createWeeklyMission(repo, {
    ...deps,
    completedGrammarCount: counts.grammar,
    schedule: userGoal?.studySchedule ?? null,
    weekStart: week.start,
  })
  if (!mission || !isWeeklyMissionCompleted(mission.targets, counts)) return { events: [] }

  const rescues = await repo.streakRescueRepository.findByUserId(deps.userId, { tx: deps.tx })
  const availableCount = rescues.filter((rescue) => rescue.usedOn === null).length
  const rescueEarned = canEarnStreakRescue(availableCount)
    && await repo.streakRescueRepository.insertEarned(deps.userId, deps.today, "weekly_mission", deps.tx)
  await repo.weeklyMissionRepository.markCompleted(
    mission.id,
    { completedActivityKey: buildLearningActivityKey(deps.activity), completedAt: deps.now, rescueEarned },
    deps.tx,
  )
  return {
    events: [{
      name: "weekly_mission_completed",
      properties: { rescue_earned: rescueEarned, week_start: week.start },
      source: "api",
      userId: deps.userId,
    }],
  }
}
```

`createWeeklyMission` は `resolveWeeklyMissionTargets` で数を決め、null なら null、あれば `insertIfAbsent` した行を返す。

`getLearningActivityRewards` の `earnedRescue` は `rescues.some((rescue) => rescue.reason === "streak" && rescue.earnedOn === today)` にする（ミッションの救済を「連続 N 日のごほうび」と知らせないため）。

### 呼び出し（4 か所）

| ファイル | 渡す `activity` | `today` |
| --- | --- | --- |
| `attempt-service.ts`（提出） | `{ attemptId: attempt.id, kind: "reading_submission" }` | `studyDate` |
| `vocabulary-service.ts`（答え。保存したときだけ） | `{ clientReviewId: input.clientReviewId, kind: "vocabulary_review" }` | `today` |
| `grammar-progress-service.ts`（節の完了。確認問題の答えでは呼ばない） | `{ clientActivityId: input.clientActivityId, kind: "grammar_section_completion" }` | `studyDate` |
| `grammar-test-service.ts`（章末テストの採点） | `{ clientActivityId: input.clientActivityId, kind: "grammar_test_submission" }` | `studyDate` |

どれも `recordStreakRescue` の直後に呼び、返ったイベントを `recordStreakRescue` のイベントの後ろに並べる。`now` は活動の時刻（読解は提出の時刻、文法は `occurredAt`、単語は `deps.now`）、`promoProUntil` は各 service の deps のもの。

### DI

`apps/api/src/index.ts` で `DrizzleWeeklyMissionRepository` を作り、上の 4 つの service と `learningActivity` の repo に渡す。テストの組み立て（`test/fixture` など、ほかの repository を作っている所）にも足す。

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `domain/core/test/rules/weekly-mission.test.ts`（新規） | 段の境目（50・51・100・101・150・151・210 分、5 分 × 1 日）、文法の残りが 0・課題より少ない・今週終えた分を足す、鍵の章を数えない・章末テストのキー、`listWeeklyMissionItems` が数で止めて 0 の課題を外す、`isWeeklyMissionCompleted` の届いた・届かない・文法 0 |
| `domain/core/test/rules/streak-rescue.test.ts` | `canEarnStreakRescue` の 0・1・2。`shouldEarnStreakRescue` の今のテストが変えずに通る |
| `apps/api/test/repository/weekly-mission-repository.test.ts`（新規） | `insertIfAbsent` を 2 回呼んでも 1 行、`markCompleted` が達成済みの行を書き換えない、CHECK（target 0 の読解、`completed_at` だけの行）に当たる、users の削除で消える |
| `apps/api/test/repository/streak-rescue-repository.test.ts` | 同じ日・同じ理由の 2 行目は false。同じ日に `streak` があると `weekly_mission` も false（step4 で「1 行ずつ入る」に替える） |
| `apps/api/test/repository/learning-record-repository.test.ts` | `countWeeklyMissionActivities` が範囲の外・ほかのユーザー・未提出の挑戦を数えず、解き直しと章末テストの行を数える |
| `apps/api/test/service/learning-activity-service/recordWeeklyMission.test.ts`（新規） | 予定が無ければ行を作らない、最初の活動で行を作る（その時の予定の数）、予定を変えても今週の数が変わらない、届いたら達成と救済（`reason` = `weekly_mission`）とイベント、救済 2 つなら増えず `rescue_earned` = false、達成した週の次の活動で何もしない、7 日ごとの救済と同じ日に達成すると、ミッションの救済は入らず `rescue_earned` = false（step4 で「両方増える」に替える）、先週の行は見ない |
| `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts` | 今日増えたのがミッションの救済だけなら `earned_rescue` が false |
| 4 つの service のテスト | 提出・答え・節の完了・章末テストの採点で `weekly_missions` テーブルの行ができ、達成でイベントが送られる |

### コマンド

```bash
pnpm --filter @repo/domain lint:fix && pnpm --filter @repo/domain typecheck
pnpm --filter @repo/db lint:fix && pnpm --filter @repo/db typecheck
pnpm --filter api lint:fix && pnpm --filter api typecheck
DB_NAME=<自分の DB> pnpm --filter api db:migrate
```

### D3 のシナリオ

自分の DB で alice に予定（毎日 10 分）を入れ、`weekly_missions` テーブルと `streak_rescues` テーブルの行を確かめる。

1. 今週の最初の読解を提出する → `weekly_missions` テーブルに 2・20・2（文法の残りがあれば）の行ができる
2. 設定の画面で予定を毎日 30 分にする → 今週の行の数は変わらない
3. 読解をもう 1 問、単語を 20 枚、文法の節を 2 つ終える → 最後の活動で `completed_at`・`completed_activity_key`・`rescue_earned` が入り、`streak_rescues` テーブルに `reason` = `weekly_mission` の行が足される
4. もう 1 つ活動をしても、行も救済も変わらない

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ domain の規則の分岐（段の境目・文法の残り・達成）にテストがある（E3） | `weekly-mission.test.ts` |
| ★ 同じ週に 2 回達成しない・救済を上限より多く増やさない（E4） | `recordWeeklyMission.test.ts`・repository のテスト |
| ★ 7 日ごとの救済の今のテストが変えずに通る | `recordStreakRescue.test.ts`・`streak-rescue.test.ts` |
| ★ migration が空の DB と seed 済みの DB の両方で流れ、既存の救済の行が `streak` になる（E5） | 流した結果を PR に載せる |
| ★ アカウントの削除で `weekly_missions` テーブルの行も消える | repository のテスト |
| ★ D3 のシナリオの結果 | PR に行の値を載せる |

## 次の step での利用

- **step2**：`resolveWeeklyMissionTargets` と `countWeeklyMissionActivities`・`listWeeklyMissionItems` で stats の `weekly_mission` を作り、`completed_activity_key` と `buildLearningActivityKey` で報酬の `weekly_mission` を決める
- 救済のしくみの文（web）は step3 で直す
