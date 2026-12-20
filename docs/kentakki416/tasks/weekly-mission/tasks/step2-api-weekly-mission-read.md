# step2: stats と報酬に週のミッションを出す（api）

`GET /api/user/stats` に今週の課題と進み（`weekly_mission`）を、活動の報酬に「この活動で達成したか」（`rewards.weekly_mission`）を足す。どちらも読むだけで書かない。項目を足すだけなので、mobile と admin はそのまま動く。仕様は [README の画面](../README.md#画面)。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [依存](#依存)
- [処理の流れ](#処理の流れ)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
- [完了条件](#完了条件)

## 対象 API・ファイル

| メソッド / パス | 変わること |
| --- | --- |
| `GET /api/user/stats` | `weekly_mission` を足す |
| `GET /api/admin/user/:id` | `stats` が同じスキーマなので同じ項目が足される |
| `GET /api/attempt/:id`・`POST /api/attempt/:id/submit`・`POST /api/vocabulary/review`・`POST /api/grammar-progress/sections/:section_key/complete`・`POST /api/grammar-progress/tests/:chapter_key` | `rewards.weekly_mission` を足す |

| ファイル | 内容 |
| --- | --- |
| `domain/api-schema/src/api-schema/learning-record.ts` | stats の `weekly_mission` |
| `domain/api-schema/src/api-schema/learning-activity.ts` | `rewards.weekly_mission` |
| `apps/api/src/service/learning-record-service.ts` | `getUserStats` で `weeklyMission` を作る。deps に `promoProUntil` |
| `apps/api/src/service/learning-activity-service.ts` | `getLearningActivityRewards` で `weeklyMission` を作る |
| `apps/api/src/controller/user/learning-record-mapper.ts`・`controller/learning-activity/rewards-mapper.ts` | snake_case に変える |
| `apps/api/src/controller/user/stats.ts`・`service/admin-user-service.ts`・`controller/admin/user/detail.ts` | `getUserStats` に `promoProUntil` を渡す（`analytics.ts` と同じ渡し方） |
| `apps/api/src/controller/README.md` | `GET /api/user/stats` の行に週のミッション、報酬を返す行に達成の知らせ |

## リクエスト / レスポンス

### `GET /api/user/stats` の `weekly_mission`（足す項目）

```ts
weekly_mission: z
  .object({
    is_completed: z.boolean(),
    missions: z.array(
      z.object({
        kind: z.enum(WEEKLY_MISSION_KINDS),
        progress: z.number().int(),
        target: z.number().int(),
      }),
    ),
    rescue_earned: z.boolean(),
  })
  .nullable(),
```

- `missions` は `WEEKLY_MISSION_KINDS` の順（読解・単語・文法）。target が 0 の種類（文法の残りが無い週）は入れない。`progress` は target で止める
- 今週の行があればその数、無ければ今の予定から出した数（進みは今週の活動の数。学んでいなければ 0）。行も予定も無ければ null
- `rescue_earned` は達成で救済が増えたか（未達成なら false）

例（毎日 10 分の予定、今週は読解 1 問・単語 20 枚）：

```json
{
  "weekly_mission": {
    "is_completed": false,
    "missions": [
      { "kind": "reading", "progress": 1, "target": 2 },
      { "kind": "vocabulary", "progress": 20, "target": 20 },
      { "kind": "grammar", "progress": 0, "target": 2 }
    ],
    "rescue_earned": false
  }
}
```

### 報酬の `rewards.weekly_mission`（足す項目）

```ts
weekly_mission: z.object({ rescue_earned: z.boolean() }).nullable(),
```

この活動で今週のミッションを達成したときだけ値（`rescue_earned` は救済が増えたか）、ほかは null。同じ活動の報酬を何度読んでも同じ値になる。

## 依存

- step1（`weekly_missions` テーブル、`countWeeklyMissionActivities`、`resolveWeeklyMissionTargets`、`buildLearningActivityKey`）

## 処理の流れ

### stats

1. 今の `Promise.all` に `weeklyMissionRepository.findByWeek(userId, week.start)` と `learningRecordRepository.countWeeklyMissionActivities(userId, week)` を足す
2. 行があれば `mission.targets`、無ければ `resolveWeeklyMissionTargets(userId, repo, { completedGrammarCount: counts.grammar, now, promoProUntil, schedule: goal?.studySchedule ?? null })`（予定は stats が読む目標から渡す）。null なら `weeklyMission: null`
3. `{ isCompleted: mission?.completedAt != null, missions: listWeeklyMissionItems(targets, counts), rescueEarned: mission?.rescueEarned ?? false }`

行が無い週に予定・文法の残り・プランを読むのは、その週にまだ数える活動をしていない間だけ。

### 報酬

`occurrence` がある（活動が記録にある）ときだけ、`weeklyMissionRepository.findByWeek(userId, getWeekRange(occurrence.studyDate).start, PRIMARY_READ)` を読み、`completedActivityKey` が `buildLearningActivityKey(activity)` と同じなら `{ rescueEarned }`、ほかは null。週は「今日」でなく活動の `study_date` で決める（日をまたいで結果の画面を開き直しても同じ値にするため）。

## 対応内容

### `apps/api/src/service/learning-record-service.ts`

```ts
export type WeeklyMissionView = {
  isCompleted: boolean
  missions: WeeklyMissionItem[]
  rescueEarned: boolean
}
```

`UserStats` に `weeklyMission: WeeklyMissionView | null` を足す。`UserStatsRepo` に `grammarProgressRepository`・`userSubscriptionRepository`・`weeklyMissionRepository` を足す（`resolveWeeklyMissionTargets` の repo）。予定は `getUserStats` の `Promise.all` で読む目標（`goal`）から渡すので、ここでは読み直さない。

```ts
const resolveWeeklyMissionView = async (
  userId: number,
  week: WeekRange,
  repo: UserStatsRepo,
  deps: { now: Date; promoProUntil: Date | null; schedule: StudySchedule | null },
): Promise<WeeklyMissionView | null> => {
  const [mission, counts] = await Promise.all([
    repo.weeklyMissionRepository.findByWeek(userId, week.start),
    repo.learningRecordRepository.countWeeklyMissionActivities(userId, { from: week.start, to: week.end }),
  ])
  const targets = mission?.targets ?? await resolveWeeklyMissionTargets(userId, repo, { ...deps, completedGrammarCount: counts.grammar })
  if (!targets) return null
  return {
    isCompleted: mission?.completedAt != null,
    missions: listWeeklyMissionItems(targets, counts),
    rescueEarned: mission?.rescueEarned ?? false,
  }
}
```

`getUserStats` の `Promise.all` で目標を読んだ後に、`resolveWeeklyMissionView(userId, week, repo, { ...deps, schedule: goal?.studySchedule ?? null })` を呼ぶ。

### `apps/api/src/service/learning-activity-service.ts`（`getLearningActivityRewards`）

```ts
export type LearningActivityRewardsView = {
  path: { completedTiles: CompletedTileView[] }
  streak: LearningActivityStreakView
  weeklyMission: { rescueEarned: boolean } | null
  xp: XpAward
}
```

```ts
const findWeeklyMissionCompletedBy = async (
  userId: number,
  activity: LearningActivity,
  studyDate: string,
  repo: LearningActivityRewardsRepo,
): Promise<{ rescueEarned: boolean } | null> => {
  const mission = await repo.weeklyMissionRepository.findByWeek(userId, getWeekRange(studyDate).start, PRIMARY_READ)
  return mission?.completedActivityKey === buildLearningActivityKey(activity) ? { rescueEarned: mission.rescueEarned } : null
}
```

`occurrence` が null のとき（保存されなかった単語帳の答え）は `weeklyMission: null`。`getGrammarPathActivityRewards` は `getLearningActivityRewards` の値を広げるので、そのまま通る。

### mapper

| mapper | 足す |
| --- | --- |
| `learning-record-mapper.ts` | `weekly_mission: stats.weeklyMission && { is_completed, missions, rescue_earned }` |
| `rewards-mapper.ts` | `weekly_mission: rewards.weeklyMission && { rescue_earned: rewards.weeklyMission.rescueEarned }` |

### `apps/api/src/controller/README.md`

- `GET /api/user/stats`：「今週の週のミッション（`weekly_mission`。読解・単語・文法の課題と進み、達成したか・救済が増えたか。予定が無く今週の課題も無ければ null）」を足す
- 報酬を返す 4 行（読解の提出と挑戦の詳細、単語帳の答え、節の完了、章末テスト）：「この活動で週のミッションを達成したか」を報酬の中身に足す

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `apps/api/test/service/learning-record-service/getUserStats.test.ts` | 予定も行も無い → null、予定だけ → 今の予定の数と進み、行がある → 行の数（予定を変えても）、達成済み → `is_completed`・`rescue_earned`、文法 0 の週は文法を入れない、progress が target で止まる、stats を読んでも行を作らない |
| `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts` | 達成させた活動 → 値、同じ週のほかの活動 → null、先週の活動を今週読む → 先週の行で決まる、保存されなかった単語帳の答え → null |
| `apps/api/test/controller/user/stats.test.ts`・`attempt/submit.test.ts` など | スキーマどおりの snake_case |

### コマンド

```bash
cd domain/api-schema && pnpm build
pnpm --filter @repo/api-schema lint:fix && pnpm --filter @repo/api-schema typecheck
pnpm --filter api lint:fix && pnpm --filter api typecheck
pnpm --filter web typecheck && pnpm --filter mobile typecheck && pnpm --filter admin typecheck
```

### D3 のシナリオ

step1 の D3 の後で、`curl` で `GET /api/user/stats` の `weekly_mission` と、最後の活動の報酬（`GET /api/attempt/:id` など）の `weekly_mission` を確かめる。達成の前の活動の報酬は null。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ API は項目を足すだけ。web・mobile・admin の型チェックが通る（B7） | `pnpm typecheck` |
| ★ stats を読んでも書き込まない | `getUserStats.test.ts` |
| ★ 達成させた活動の報酬だけに値が出る | `getLearningActivityRewards.test.ts`、D3 |
| ★ API の一覧を直した | `apps/api/src/controller/README.md` の差分 |
