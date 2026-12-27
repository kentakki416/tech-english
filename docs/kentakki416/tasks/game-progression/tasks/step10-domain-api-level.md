# step10: レベル（domain と api。M10-10）

累計 XP からレベルを決める表と関数を `domain/core` に置き、`GET /api/user/stats` の `xp` にレベルを、学習を終えたときの報酬に「上がった先のレベル」を足す。web は変えない（M10-6・M10-11 が使う）。テーブルは変えない。仕様は [README のレベルの表](../README.md#レベルの表)。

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
| `GET /api/user/stats`（と同じスキーマの `GET /api/admin/user/:id` の `stats`） | `xp.level` を足す |
| `GET /api/attempt/:id`・`POST /api/attempt/:id/submit`・`POST /api/vocabulary/review`・`POST /api/grammar-progress/sections/:section_key/complete`・`POST /api/grammar-progress/tests/:chapter_key` | `rewards.level_up` を足す |

| ファイル | 内容 |
| --- | --- |
| `domain/core/src/const/level.ts` | `LEVEL_START_XP_TABLE`（各レベルに届く累計 XP）、`LEVEL_STEP_XP_GROWTH_BEYOND_TABLE`（表の先で 1 つ上がるのに要る XP が増える量 10） |
| `domain/core/src/types/level.ts` | `LevelProgress`（`level`・`progressXp`・`remainingXp`） |
| `domain/core/src/rules/level.ts` | `findLevelStartXp`・`calculateLevelProgress`・`findLevelUp` |
| `domain/api-schema/src/api-schema/learning-record.ts` | stats の `xp.level` |
| `domain/api-schema/src/api-schema/learning-activity.ts` | 報酬の `level_up` |
| `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts` | `countXpActivitiesUntil` を足す。`findPathCompletions` に `ReadOptions` |
| `apps/api/src/service/learning-record-service.ts`・`controller/user/learning-record-mapper.ts` | stats の `xp.level` |
| `apps/api/src/service/learning-activity-service.ts`・`controller/learning-activity/rewards-mapper.ts` | 報酬の `levelUp` |
| `apps/api/src/controller/attempt/detail.ts`・`src/index.ts` | 挑戦の詳細の Controller に `grammarContentRepository` を渡す（ユニットの完了の XP を数えるため） |
| `apps/api/src/controller/README.md` | stats の行にレベル、報酬を返す行にレベルが上がったか |

## リクエスト / レスポンス

### `GET /api/user/stats` の `xp`

```ts
xp: z.object({
  level: z
    .object({
      current: z.number().int(),
      progress_xp: z.number().int(),
      remaining_xp: z.number().int(),
    })
    .nullable()
    .default(null),
  this_week: z.number().int(),
  total: z.number().int(),
}),
```

`level` は `total` から決める。`current` は 1 から、`progress_xp` は今のレベルに届いてから貯めた XP、`remaining_xp` は次のレベルまでの XP。api はいつも値を返すが、web・mobile を api より先に出しても読めるように、項目の無い返事は null として読む（`weekly_mission` と同じ。画面は null ならレベルを出さない）。例（累計 120 XP）：

```json
{ "xp": { "level": { "current": 4, "progress_xp": 20, "remaining_xp": 40 }, "this_week": 45, "total": 120 } }
```

### 報酬の `rewards.level_up`

```ts
level_up: z.number().int().nullable().default(null),
```

この活動で上がった先のレベル（2 つ以上上がったら一番上）。上がらなければ null。web・mobile を api より先に出しても読めるように、項目の無い返事も null として読む（`weekly_mission` と同じ）。

## 依存

なし（XP の数え方〈M2-1〉・報酬の API〈M2-4〉はマージ済み）

## 処理の流れ

### stats

今の `xp.total`（`calculateXpTotal`）を `calculateLevelProgress` に渡して `level` を作る。読む記録は増やさない。

### 報酬

1. 今までどおり、活動の記録から時刻（`occurredAt`）と XP を引き、連続日数・週のミッションを決める（`resolveActivityRewards`）
2. 文法の活動なら、埋めたマスとユニットの完了の XP を足す（今の `getGrammarPathActivityRewards`）
3. 埋めたマスを探すのと並べて `countXpTotalUntil(userId, occurredAt)` でこの活動までの累計 XP を数え、最後の XP（ユニットの完了を含む）で `findLevelUp({ earnedXp, totalXp })` を呼んで上がった先のレベルを決める（XP が 0 なら上がらないので null）

`countXpTotalUntil` は stats の `total` と同じ数え方を時刻で区切る：

```ts
const [counts, completions, units] = await Promise.all([
  repo.learningRecordRepository.countXpActivitiesUntil(userId, until, PRIMARY_READ),
  repo.learningRecordRepository.findPathCompletions(userId, PRIMARY_READ),
  listLearningPathUnits(repo.grammarContentRepository),
])
const completedUnits = listCompletedUnits({
  progress: resolveLearningPathProgress({ completions: completions.filter((completion) => completion.completedAt <= until), units }),
})
return calculateXpTotal({ ...counts, completedUnitCount: completedUnits.length })
```

## 対応内容

### domain

```ts
export const LEVEL_START_XP_TABLE = [0, 20, 50, 100, 160, 230, 310, 400, 500, 610, 730, 860, 1000] as const
export const LEVEL_STEP_XP_GROWTH_BEYOND_TABLE = 10
```

| 関数 | 返すもの |
| --- | --- |
| `findLevelStartXp(level)` | そのレベルに届く累計 XP。表の先は、表の最後の「1 つ上がるのに要る XP」（140）に 10 ずつ足して伸ばす（Lv 14 は 1,150、Lv 15 は 1,310） |
| `calculateLevelProgress(totalXp)` | `{ level, progressXp, remainingXp }`。境目ちょうどはそのレベル（100 XP は Lv 4・貯めた XP 0） |
| `findLevelUp({ earnedXp, totalXp })` | `totalXp`（この活動を含む累計）と `totalXp − earnedXp` のレベルが違えば `totalXp` のレベル、同じなら null |

### api の repository

`countXpActivitiesUntil(userId, until, options?)`：`countXpActivities` と同じ数え方で、`until` 以前（含む）の活動だけを数える。比べる列は読解の `submitted_at`・単語帳の `created_at`・文法の節の `completed_at`・章末テストの `created_at`。読解の初めての提出と章末テストの最高点の伸びは前の行だけで決まるので、全期間で決めてから区切っても、区切ってから決めても同じ。実装は `countXpActivities` と private の数え上げを共有する。

`findPathCompletions(userId, options?)`：報酬は書いた直後に読むので primary から読めるようにする。

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `domain/core/test/rules/level.test.ts` | 表の決まり (a) 最初の境目が 50 以下 (b) 1 つ上がるのに要る XP が表の先まで増え続ける (c) 100 と 1,000 が境目。0 XP は Lv 1。境目の 1 つ前と境目（19 / 20、99 / 100、999 / 1,000）。表の先（1,149 / 1,150）。上がった・上がらない・2 つ上がる・0 XP の活動 |
| `apps/api/test/repository/learning-record-repository.test.ts` | `countXpActivitiesUntil` が時刻ちょうどを含み、後の活動（読解・単語帳・節の完了・章末テスト）を含まない |
| `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts` | 境目をまたぐ活動は上がった先のレベル、またがない活動は null、活動の後に埋めたマスのユニットは数えない、記録を活動の時刻で primary から読む、XP 0 の活動は数えない |
| `apps/api/test/service/learning-activity-service/getGrammarPathActivityRewards.test.ts` | ユニットの完了の XP を足して境目をまたいだら上がる（足さないとまたがない数で） |
| `apps/api/test/service/learning-record-service/getUserStats.test.ts`・`controller/user/stats.test.ts` | `xp.level` |
| 報酬を返す Controller のテスト | `rewards.level_up` がスキーマどおり |

### D3

自分の DB で api を起動し、`curl` で `GET /api/user/stats` の `xp.level` と、境目をまたぐ活動（読解の提出）の報酬の `level_up` を見る。同じ挑戦の `GET /api/attempt/:id` を、別の活動の後にもう一度読んでも同じ値。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ domain のテスト（0 XP・境目の前後・表の先） | `level.test.ts` |
| ★ 境目をまたぐ活動の報酬に上がった先のレベル、またがない活動は null | `getLearningActivityRewards.test.ts`・D3 |
| ★ API は項目を足すだけ。web・mobile・admin の型チェックが通る | `pnpm typecheck` |
| ★ API の一覧を直した | `apps/api/src/controller/README.md` の差分 |
