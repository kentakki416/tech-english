# step8: 学習の行動イベント（M2-8）

> **着手の前の注（M2-8 の担当 L4、2026-12-06）**：下の本文は M2-2r（学習パスの作り直し）・M3-7b（#214）・M3-7c（#219）・M2-9（#230）より前に書いたもの。今の main に合わせ、次のように読み替えて実装した（本文の書き直しはしない）。
>
> 1. **マスを埋める活動は文法の節の完了（`completeGrammarSection`）と章末テストの採点（`submitGrammarTest`）だけ**（M2-2r・M3-7b）。`recordLearningActivity`・`RecordedLearningActivity` は無く、マスを埋める `recordGrammarPathActivity` が `{ completedTiles, events }`（`RecordedGrammarPathActivity`）を返す。`path_tile_completed` の `activity` は `grammar_section_completion`・`grammar_test_submission`・`auto`（D71 (7)。`auto` は棚で先に終えていて活動なしで続けて埋めたマス）、`tile_kind` は `grammar_section`・`grammar_test`、`unit_key` は章のキー
> 2. **ユニットの完了は、1 つの活動でそのユニットで最後に埋めたマスの後に 1 つだけ**。M3-7c のとおり 1 つの活動で埋めたマスはどれも活動の時刻なので、`findUnitCompletedByTile` は同じユニットのどのマスにもユニットを返すため。判定は domain の `findUnitsCompletedByTiles` にまとめ、報酬（`findGrammarPathCompletedTiles` の `isUnitCompleted`）とイベントの両方で使う
> 3. **救済のイベントもこの step で足した**（M2-9 が先にマージされたので、step9 の「次の step での利用」のとおり）。`recordStreakRescue` の戻り値 `RecordedStreakRescue` に `events`（使った日ごとの `streak_rescue_used`〈`rescued_date`〉、増えたときの `streak_rescue_earned`〈`streak` は救済を使った後のその日の連続日数〉）を足した。救済を処理する 5 つの活動（読解の提出・単語帳の答え・文法の答え・節の完了・章末テストの採点）が、どれもコミットの後に送る
> 4. **送り方**：活動のトランザクションの中で作ったイベントの型を `PendingActivityEvents`（`learning-activity-service.ts`）とし、5 つの service はトランザクションの戻り値に `events` を含め、`Result` が ok で戻ったとき（コミットの後）に `deps.eventTracker.trackAll(events)` を呼ぶ（空なら `QueueEventTracker` が何もしない）。`submitAttempt` は第 3 引数 `deps: { eventTracker }`、ほかは今の `deps` に `eventTracker` を足した。controller は 6 つ（読解の提出・単語帳の答え・文法の答え・節の完了・章末テストの採点・`POST /api/path/celebrations`）の constructor の最後に `EventTracker`
> 5. **テスト**：service のテストは、callback が返った時点（コミットの前）でまだ送っていないことを確かめる `createTransactionRunnerExpectingNoEvents`（`test/fixture/event-tracker.ts`）を使う。インテグレーションは `test/controller/grammar-progress/path-events.test.ts`（`createGrammarProgressTestApp({ eventTracker })` に `POST /api/path/celebrations` を足した）
> 6. **D3 のシナリオ**は読解の提出ではなく文法の節の完了・章末テストの採点で確かめる（読解・単語はマスを埋めない）

学習パスとジャンプが続ける動機になっているかを測れるように、マスの完了（`path_tile_completed`）・ユニットの完了（`path_unit_completed`）・演出を見た（`path_celebration_viewed`）を行動イベントとして api から送る。仕様は [README の「計測するイベント」](../README.md#計測するイベント)、設計は [README の「イベント」](../README.md#イベント)。

イベントは `recordLearningActivity`（提出・答えのトランザクションの中）で集めて戻り値に入れ、**トランザクションが成功した後に** 呼び出し側（`submitAttempt`・`reviewVocabularyCard`）が送る。演出を見たイベントは `acknowledgePathCelebrations` が、実際に `celebrated_at` を入れた行ごとに送る。広告・プランのイベントは M5 の各 step、救済のイベントは step9（M2-9）で足す。ユーザーに見える変化は無い。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [送るイベント](#送るイベント)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・ファイル

### API（レスポンスは変えない）

| メソッド / パス | 送るイベント |
| --- | --- |
| `POST /api/attempt/:id/submit` | マスが埋まったら `path_tile_completed`、ユニットの最後のマスなら `path_unit_completed` |
| `POST /api/vocabulary/review` | 同上（単語のマス。自動で埋めた次の単語のマスも） |
| `POST /api/path/celebrations` | `celebrated_at` を入れたマスごとに `path_celebration_viewed` |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/events/src/event.ts` | `EVENT_NAMES` に 3 つ |
| `apps/api/src/service/learning-activity-service.ts` | `RecordedLearningActivity` に `events`、`recordLearningActivity` でイベントを集める |
| `apps/api/src/service/attempt-service.ts` | `submitAttempt` に `deps: { eventTracker }`、トランザクションの後に送る |
| `apps/api/src/service/vocabulary-service.ts` | `reviewVocabularyCard` の `deps` に `eventTracker`、トランザクションの後に送る |
| `apps/api/src/service/learning-path-service.ts` | `acknowledgePathCelebrations` の `deps` に `eventTracker`、更新した行ごとに送る |
| `apps/api/src/controller/attempt/submit.ts`・`controller/vocabulary/review.ts`・step2 の `POST /api/path/celebrations` の controller | constructor で `EventTracker` を受けて service に渡す |
| `apps/api/src/index.ts` | 3 つの controller に `eventTracker` を渡す |
| テスト | 下の [動作確認](#動作確認) |

`@repo/api-schema` の `createEventRequestSchema`（web から送るイベントの名前）は変えない。この 3 つは api からだけ送る。

## 送るイベント

`source` はどれも `"api"`。`properties` の値は文字列か数値だけ（`TrackEventInput`）。

| `name` | いつ | `properties` |
| --- | --- | --- |
| `path_tile_completed` | マスが埋まった（1 マス 1 回） | `activity`（`reading_submission` / `vocabulary_review` / `auto`）、`tile_key`（`warmup.reading-1` など）、`tile_kind`（`PATH_TILE_KINDS`）、`unit_key`（`warmup` など） |
| `path_unit_completed` | 埋まったマスでユニットの全部のマスが埋まった（1 ユニット 1 回） | `unit_key` |
| `path_celebration_viewed` | `POST /api/path/celebrations` で `celebrated_at` を入れた（1 マス 1 回） | `tile_key` |

例（新しいユーザーが最初の読解を提出した）：

```json
[
  {
    "name": "path_tile_completed",
    "properties": { "activity": "reading_submission", "tile_key": "warmup.reading-1", "tile_kind": "reading", "unit_key": "warmup" },
    "source": "api",
    "userId": 40
  }
]
```

ClickHouse の events テーブルは `event_name` が文字列（`LowCardinality(String)`）で `properties` が JSON の文字列なので、イベントを足しても ClickHouse の migration は要らない。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M2-2） | `recordLearningActivity`（`RecordedLearningActivity`）、`apps/api/src/lib/learning-path.ts` の `resolveLearningPathProgress`、`learning-path-service.ts` の `acknowledgePathCelebrations`（`markCelebrated` が更新した行を返す）、domain の `findUnitCompletedByTile`、`POST /api/path/celebrations` の controller | 前提 |
| 既存の `@repo/events` | `EventTracker`・`FakeEventTracker`・`TrackEventInput` | 前提 |
| step9（M2-9） | なし | step9 が先にマージされていても後でも、救済のイベントは step9 が `events` に足す（下の [次の step での利用](#次の-step-での利用)） |

migration は無い。ほかの migration の PR と同時に開いてよい。

## 処理フロー

```mermaid
sequenceDiagram
    actor C as クライアント
    participant S as submitAttempt / reviewVocabularyCard
    participant R as recordLearningActivity
    participant DB as Postgres
    participant T as EventTracker（Queue）

    C->>S: 提出 / 答え
    S->>DB: BEGIN
    S->>DB: 提出済みにする / 答えを保存
    S->>R: recordLearningActivity（tx の中）
    R->>DB: 埋まったマスを INSERT
    R->>R: 入った行と入れた後の進み具合から events を作る
    R-->>S: { completedTiles, events }
    alt トランザクションが失敗した
        S->>DB: ROLLBACK
        S-->>C: エラー（イベントは送らない）
    else 成功した
        S->>DB: COMMIT
        S->>T: trackAll(events)（待たない）
        S-->>C: 200
    end

    C->>S: POST /api/path/celebrations
    S->>DB: celebrated_at IS NULL の行に今の時刻（更新した行を返す）
    S->>T: trackAll（更新した行ごとに path_celebration_viewed）
    S-->>C: 204
```

### 処理の流れ

1. `recordLearningActivity` は、step2 のとおり現在地のマスを判定（`shouldCompleteTile`・`shouldAutoCompleteTile`）して `insertCompletions` で入れる（ON CONFLICT DO NOTHING で入った行だけが返る）
2. 入った行ごとに `path_tile_completed` を作る。`activity` は行の `readingAttemptId` / `vocabularyReviewId` のどちらがあるかで決め、どちらも無ければ `auto`（現在地に来た時点で今日の分が 0 枚だった単語のマス）
3. 入れた後の進み具合（`resolveLearningPathProgress` に、前からの行と入った行を渡す）で、入った行ごとに `findUnitCompletedByTile` を見て、ユニットが完了していれば `path_unit_completed` を作る
4. `RecordedLearningActivity` の `events` に入れて返す。何も埋まらなければ空の配列
5. `submitAttempt`・`reviewVocabularyCard` はトランザクションの戻り値から `events` を受け取り、トランザクションが成功した後に `deps.eventTracker.trackAll(events)` を呼ぶ。空なら呼ばない
6. 提出済みの挑戦をもう一度提出した・同じ `client_review_id` が届いた・今日の分でないカードへの答え、のときは `recordLearningActivity` を呼ばない（step2 のとおり）ので、イベントも送らない
7. `acknowledgePathCelebrations` は `markCelebrated` が返した行（実際に `celebrated_at` を入れた行）ごとに `path_celebration_viewed` を送る。2 回目の要求では行が返らないので送らない

## 設計方針

- **イベントは `recordLearningActivity` の中で作り、送るのはトランザクションが成功した後**。トランザクションの中で送ると、後で巻き戻ったとき（提出の途中の失敗、同時の提出で `markSubmitted` が null）に、記録に無いマスの完了のイベントが残る。`recordLearningActivity` は失敗を throw して巻き戻すので、戻り値が届いたときだけ送ればよい
- **作るのは `recordLearningActivity`、送るのは呼び出し側**。ユニットの完了は「入れた後の全部の埋まったマス」を見ないと決められず、それを持っているのはトランザクションの中の `recordLearningActivity` だけ。呼び出し側でもう一度 DB を読んで作ると、同じ判定を 2 か所に書くことになる
- **`events` は `TrackEventInput[]` のまま返す**（`@repo/events` の型。memo-service と同じく api の service は `@repo/events` を import してよい）。救済（step9）や文法（M3-2）のイベントも同じ配列に足すだけで、呼び出し側を変えなくて済む
- **送出は fire-and-forget**（`trackAll` は待たない。`EventTracker` の決まり）。送れなくても提出・答えは成功させる
- **1 マス 1 回・1 ユニット 1 回**：`learning_path_completions` テーブルの一意の索引で、同じマスは 1 回しか入らない。イベントは「入った行」からだけ作るので、通信のやり直しや同時の要求でも 2 回送らない（E4）
- **演出を見たイベントは更新した行だけ**：`markCelebrated` は `celebrated_at IS NULL` の行だけを更新して返す。知らないキー・埋まっていないキー・2 回目の要求では送らない
- **値は分析で使う最小限**：マスの名前（`title`）は定義の文言なので送らない（`tile_key` から引ける）。XP は記録から求められるので送らない
- **`unit_key` はパスの定義から引く**：`LEARNING_PATH_UNITS` からマスのキーとユニットのキーの対応を作る。定義から消したキーの行（step2 の「表示で無視する」）はそもそも新しく入らないので、対応が無いことは無い
- `@repo/api-schema` の `createEventRequestSchema` には足さない（web から送らない。送れるようにすると、web の改ざんで偽のマスの完了を記録できてしまう）

## 対応内容

### `packages/events/src/event.ts`

```ts
export const EVENT_NAMES = [
  "memo_created",
  "memo_deleted",
  "memo_updated",
  "memo_viewed",
  "path_celebration_viewed",
  "path_tile_completed",
  "path_unit_completed",
] as const
```

### `apps/api/src/service/learning-activity-service.ts`

`RecordedLearningActivity` に `events` を足す。

```ts
import type { TrackEventInput } from "@repo/events"
```

```ts
export type RecordedLearningActivity = {
  completedTiles: LearningPathCompletion[]
  events: TrackEventInput[]
}
```

イベントを作る関数（ファイルの中だけで使う）。

```ts
type PathTileActivity = "auto" | "reading_submission" | "vocabulary_review"

const UNIT_KEY_BY_TILE_KEY = new Map(
  LEARNING_PATH_UNITS.flatMap((unit) => unit.tiles.map((tile) => [tile.key, unit.key] as const)),
)

const resolveTileActivity = (completion: LearningPathCompletion): PathTileActivity => {
  if (completion.readingAttemptId !== null) return "reading_submission"
  if (completion.vocabularyReviewId !== null) return "vocabulary_review"
  return "auto"
}

const buildPathEvents = ({
  inserted,
  progressAfter,
  userId,
}: {
  inserted: readonly LearningPathCompletion[]
  progressAfter: PathProgress
  userId: number
}): TrackEventInput[] =>
  inserted.flatMap((completion): TrackEventInput[] => {
    const unitKey = UNIT_KEY_BY_TILE_KEY.get(completion.tileKey) ?? ""
    const tileEvent: TrackEventInput = {
      name: "path_tile_completed",
      properties: {
        activity: resolveTileActivity(completion),
        tile_key: completion.tileKey,
        tile_kind: completion.tileKind,
        unit_key: unitKey,
      },
      source: "api",
      userId,
    }
    const completedUnit = findUnitCompletedByTile({ progress: progressAfter, tileKey: completion.tileKey })
    if (completedUnit === null) return [tileEvent]
    return [tileEvent, { name: "path_unit_completed", properties: { unit_key: unitKey }, source: "api", userId }]
  })
```

`recordLearningActivity` の最後（step2 の `insertCompletions` の後）で、入った行と、入れた後の進み具合からイベントを作って返す。

```ts
  const inserted = await repo.learningPathRepository.insertCompletions(inputs, deps.tx)
  const progressAfter = resolveLearningPathProgress([...completions, ...inserted])
  return {
    completedTiles: inserted,
    events: buildPathEvents({ inserted, progressAfter, userId: deps.userId }),
  }
```

- `resolveLearningPathProgress` は step2 が `apps/api/src/lib/learning-path.ts` に置いた関数（`resolvePathProgress` に `LEARNING_PATH_UNITS` と鍵の集合を渡す）。変数の名前（`inputs`・`completions`）は step2 の `recordLearningActivity` の実装に合わせる。step2 で入れた後の進み具合をもう求めていれば、それを使う（2 回求めない）
- `findUnitCompletedByTile` の戻り値（完了したユニットか null）の形は step2 の domain の関数に合わせる
- 何も埋まらないで早く返す分岐（現在地のマスが条件に合わない・全部完了など）は `{ completedTiles: [], events: [] }` を返す

### `apps/api/src/service/attempt-service.ts`

`submitAttempt` に `deps` を足す（`input.now` はそのまま）。

```ts
import type { EventTracker } from "@repo/events"
```

```ts
export const submitAttempt = async (
  input: {
    activeSeconds: number
    answers: AnswerInput[]
    attemptId: number
    listenedBlockCount: number
    now: Date
    translatedBlockCount: number
    translatedQuestionCount: number
    userId: number
    wordLookups: WordLookupInput[]
  },
  repo: SubmitAttemptRepo,
  deps: { eventTracker: EventTracker },
): Promise<Result<SubmittedAttemptView>> => {
```

`SubmitAttemptRepo` は step2 で `recordLearningActivity` のために repo を足した型（`AttemptRepo & LearningActivityRecordRepo & { transactionRunner }`）。step2 が別の名前にしていればそれに合わせる。

トランザクションの戻り値を `{ marked, recorded }` にして、成功した後に送る。

```ts
  const submitted = await repo.transactionRunner.run(async (tx) => {
    const marked = await repo.readingAttemptRepository.markSubmitted(
      {
        attemptId: attempt.id,
        correctCount: graded.correctCount,
        elapsedSeconds,
        isOvertime: isOvertime(elapsedSeconds, attempt.timeLimitSeconds),
        listenedBlockCount: Math.min(input.listenedBlockCount, nonCodeBlockCount),
        questionCount: content.questions.length,
        studyDate: today,
        submittedAt: input.now,
        translatedBlockCount: Math.min(input.translatedBlockCount, nonCodeBlockCount),
        translatedQuestionCount: Math.min(input.translatedQuestionCount, content.questions.length),
        wordLookupCount: wordLookups.length,
      },
      tx,
    )
    if (!marked) return null
    await repo.readingAttemptRepository.insertAnswers(answerInputs, tx)
    await repo.readingAttemptRepository.insertWordLookups(wordLookupInputs, tx)
    const recorded = await recordLearningActivity(
      { attemptId: attempt.id, kind: "reading_submission" },
      repo,
      { now: input.now, today, tx, userId: input.userId },
    )
    return { marked, recorded }
  })

  if (!submitted) {
```

`!submitted` の分岐（同時に提出された・期限切れ）は今のまま（イベントを送らない）。その後、ログの前に送る。

```ts
  if (submitted.recorded.events.length > 0) deps.eventTracker.trackAll(submitted.recorded.events)

  logger.info("AttemptService: Attempt submitted", {
    attemptId: submitted.marked.id,
    correctCount: submitted.marked.correctCount,
    elapsedSeconds: submitted.marked.elapsedSeconds,
    userId: input.userId,
  })
  return ok(await loadSubmittedView(submitted.marked, content, repo.readingAttemptRepository, PRIMARY_READ))
```

- `today`（`formatDateInTimeZone(input.now, user.timezone)`）・`answerInputs`・`wordLookupInputs` は今のコードの式を変数にしただけ（step2 で `today` を変数にしていればそれを使う）
- 提出済みの挑戦をもう一度提出したときの早い `return` は変えない（イベントを送らない）

### `apps/api/src/service/vocabulary-service.ts`

`reviewVocabularyCard` の `deps` に `eventTracker` を足し、トランザクションの戻り値に `recorded` を含める。service の戻り値の型は変えない。

```ts
type ReviewOutcome = {
  card: VocabularyReviewResult
  recorded: RecordedLearningActivity | null
}
```

```ts
export const reviewVocabularyCard = async (
  userId: number,
  input: { activeSeconds: number; clientReviewId: string; grade: VocabularyGrade; lemma: string },
  repo: ReviewVocabularyCardRepo,
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<VocabularyReviewResult>> => {
  const userResult = await findUser(userId, repo)
  if (!userResult.ok) return userResult
  const today = formatDateInTimeZone(deps.now, userResult.value.timezone)
  const lemma = normalizeVocabularyLemma(input.lemma)
  const activeSeconds = Math.min(input.activeSeconds, VOCABULARY_MAX_CARD_SECONDS)

  const outcome = await repo.transactionRunner.run(async (tx): Promise<Result<ReviewOutcome>> => {
    const isLocked = await repo.vocabularyRepository.lockUserForReview(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const reviewed = await repo.vocabularyRepository.findReviewedCard(userId, input.clientReviewId, tx)
    if (reviewed) return ok({ card: convertCardToReviewResult(reviewed), recorded: null })

    const card = await repo.vocabularyRepository.findCardByLemma(userId, lemma, tx)
    if (!card && !(await repo.vocabularyRepository.hasEncounter(userId, lemma, tx))) {
      return err(notFoundError("Word not found in the vocabulary"))
    }
    if (card && !isVocabularyCardDue(card, today)) return ok({ card: convertCardToReviewResult(card), recorded: null })

    const stageBefore = card?.stage ?? null
    const schedule = scheduleVocabularyReview(stageBefore, input.grade, today)
    const saved = await repo.vocabularyRepository.saveReview(
      {
        activeSeconds,
        clientReviewId: input.clientReviewId,
        dueDate: schedule.dueDate,
        grade: input.grade,
        lemma,
        reviewedAt: deps.now,
        stageAfter: schedule.stage,
        stageBefore,
        studyDate: today,
        userId,
      },
      tx,
    )
    const recorded = await recordLearningActivity(
      { clientReviewId: input.clientReviewId, kind: "vocabulary_review" },
      repo,
      { now: deps.now, today, tx, userId },
    )
    return ok({ card: convertCardToReviewResult(saved), recorded })
  })
  if (!outcome.ok) return outcome

  const events = outcome.value.recorded?.events ?? []
  if (events.length > 0) deps.eventTracker.trackAll(events)
  return ok(outcome.value.card)
}
```

`ReviewVocabularyCardRepo` は step2 で `recordLearningActivity` のために repo を足した型。トランザクションの中の説明（直列にする理由など）は今のコードのものを残す。

### `apps/api/src/service/learning-path-service.ts`

```ts
export const acknowledgePathCelebrations = async (
  userId: number,
  tileKeys: readonly string[],
  repo: { learningPathRepository: LearningPathRepository },
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<LearningPathCompletion[]>> => {
  const acknowledged = await repo.learningPathRepository.markCelebrated(userId, tileKeys, deps.now)
  if (acknowledged.length > 0) {
    deps.eventTracker.trackAll(acknowledged.map((completion) => ({
      name: "path_celebration_viewed" as const,
      properties: { tile_key: completion.tileKey },
      source: "api" as const,
      userId,
    })))
  }
  return ok(acknowledged)
}
```

step2 の実装に検証や早い `return` があれば残し、`markCelebrated` の後に送る部分だけを足す。

### controller

`AttemptSubmitController`・`VocabularyReviewController`・step2 の `POST /api/path/celebrations` の controller の constructor の最後に `private _eventTracker: EventTracker` を足し、service の `deps` に渡す（memo の controller と同じ）。

```ts
import type { EventTracker } from "@repo/events"
```

```ts
    const result = await service.attempt.submitAttempt(
      { ... },
      { ... },
      { eventTracker: this._eventTracker },
    )
```

```ts
      { eventTracker: this._eventTracker, now: new Date() },
```

### `apps/api/src/index.ts`

`eventTracker` は今 `memoListController` の後で作っている。3 つの controller はそれより後で作っているので、引数の最後に `eventTracker` を足すだけ。

```ts
const attemptSubmitController = new AttemptSubmitController(
  ...
  eventTracker,
)

const vocabularyReviewController = new VocabularyReviewController(..., eventTracker)
```

step2 の celebrations の controller も同じ。

## 動作確認

### テスト

#### `apps/api/test/service/learning-activity-service/recordLearningActivity.test.ts`（step2 のファイルに足す）

step2 の fixtures（mock の `learningPathRepository`・`vocabularyRepository`、`buildCompletion` など）を使う。

```ts
describe("recordLearningActivity のイベント", () => {
  describe("正常系", () => {
    it("読解のマスが埋まったら path_tile_completed を 1 つ返す", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue([])
      repo.learningPathRepository.insertCompletions.mockResolvedValue([
        buildCompletion({ readingAttemptId: 301, tileKey: "warmup.reading-1", tileKind: "reading" }),
      ])

      const recorded = await recordLearningActivity({ attemptId: 301, kind: "reading_submission" }, repo, DEPS)

      expect(recorded.events).toEqual([
        {
          name: "path_tile_completed",
          properties: { activity: "reading_submission", tile_key: "warmup.reading-1", tile_kind: "reading", unit_key: "warmup" },
          source: "api",
          userId: USER.id,
        },
      ])
    })

    it("ユニットの最後のマスが埋まったら path_unit_completed も返す", async () => {
      const repo = setup()
      repo.learningPathRepository.findCompletions.mockResolvedValue([
        buildCompletion({ readingAttemptId: 1, tileKey: "warmup.reading-1", tileKind: "reading" }),
        buildCompletion({ tileKey: "warmup.vocabulary-1", tileKind: "vocabulary", vocabularyReviewId: 2 }),
        buildCompletion({ readingAttemptId: 3, tileKey: "warmup.reading-2", tileKind: "reading" }),
        buildCompletion({ tileKey: "warmup.vocabulary-2", tileKind: "vocabulary", vocabularyReviewId: 4 }),
      ])
      repo.learningPathRepository.insertCompletions.mockResolvedValue([
        buildCompletion({ readingAttemptId: 301, tileKey: "warmup.reading-3", tileKind: "reading" }),
      ])

      const recorded = await recordLearningActivity({ attemptId: 301, kind: "reading_submission" }, repo, DEPS)

      expect(recorded.events.map((event) => event.name)).toEqual(["path_tile_completed", "path_unit_completed"])
      expect(recorded.events[1]).toEqual({ name: "path_unit_completed", properties: { unit_key: "warmup" }, source: "api", userId: USER.id })
    })

    it("自動で埋めた単語のマスは activity が auto", async () => {
      const repo = setup()
      repo.learningPathRepository.insertCompletions.mockResolvedValue([
        buildCompletion({ readingAttemptId: 301, tileKey: "warmup.reading-1", tileKind: "reading" }),
        buildCompletion({ tileKey: "warmup.vocabulary-1", tileKind: "vocabulary" }),
      ])

      const recorded = await recordLearningActivity({ attemptId: 301, kind: "reading_submission" }, repo, DEPS)

      expect(recorded.events.map((event) => event.properties?.activity)).toEqual(["reading_submission", "auto"])
    })
  })

  describe("異常系", () => {
    it("マスが埋まらなければイベントは空", async () => {
      const repo = setup()
      repo.learningPathRepository.insertCompletions.mockResolvedValue([])

      const recorded = await recordLearningActivity({ attemptId: 301, kind: "reading_submission" }, repo, DEPS)

      expect(recorded.events).toEqual([])
    })
  })
})
```

「自動で埋めた」のケースは、step2 の `recordLearningActivity` が次の単語のマスを自動で埋めるために読む「今日の分の残り」の mock（`vocabularyRepository.summarize` など）を 0 にしておく。mock の名前は step2 の fixtures に合わせる。

#### `apps/api/test/service/attempt-service/submitAttempt.test.ts`（足す）

`FakeEventTracker` を `deps` に渡す。

```ts
import { FakeEventTracker } from "@repo/events"
```

| describe | ケース |
| --- | --- |
| 正常系 | 提出して `recordLearningActivity` がマスを 1 つ埋めたら、`eventTracker.inputs` に `path_tile_completed` が 1 つ |
| 正常系 | マスが埋まらない提出では `inputs` が空（`trackAll` を呼ばない） |
| 異常系 | 提出済みの挑戦をもう一度提出しても `inputs` が空（E4） |
| 異常系 | `markSubmitted` が null（同時に提出された）なら `inputs` が空 |
| 異常系 | トランザクションの中で `insertAnswers` が throw したら、`submitAttempt` は throw し、`inputs` が空 |

今の `submitAttempt` のテストは `deps` を渡していないので、全部の呼び出しに `{ eventTracker: new FakeEventTracker() }` を足す（fixtures に `createDeps()` を置く）。

#### `apps/api/test/service/vocabulary-service/reviewVocabularyCard.test.ts`（足す）

| describe | ケース |
| --- | --- |
| 正常系 | 10 枚目の答えで単語のマスが埋まったら `path_tile_completed` が 1 つ（`activity: "vocabulary_review"`） |
| 異常系 | 同じ `client_review_id` の 2 回目は `inputs` が空（E4） |
| 異常系 | 今日の分でないカードへの答えは `inputs` が空 |

今のテストの `deps` に `eventTracker: new FakeEventTracker()` を足す。

#### `apps/api/test/service/learning-path-service/acknowledgePathCelebrations.test.ts`（step2 のファイルに足す）

| describe | ケース |
| --- | --- |
| 正常系 | `markCelebrated` が 2 行を返したら `path_celebration_viewed` が 2 つ（`tile_key` がそれぞれ） |
| 異常系 | `markCelebrated` が空（2 回目の要求・知らないキー）なら `inputs` が空（E4） |

#### `apps/api/test/controller/path/path-events.test.ts`（新規。インテグレーション）

実 DB で、提出から演出を見たまでのイベントが 1 回ずつ記録されることを確かめる（ロードマップの完了条件）。

```ts
import { FakeEventTracker } from "@repo/events"
import request from "supertest"

const eventTracker = new FakeEventTracker()
const app = createTestApp()
app.use("/api/attempt", attemptRouter({ submit: buildSubmitController(eventTracker) }))
app.use("/api/path", pathRouter({ celebrate: buildCelebrateController(eventTracker), get: buildGetPathController() }))
attachUnhandledExceptionHandler(app)

beforeEach(async () => {
  await cleanupTestData()
  eventTracker.inputs.length = 0
})

describe("学習パスのイベント", () => {
  describe("正常系", () => {
    it("最初の読解を提出すると path_tile_completed が 1 回、演出を見たと送ると path_celebration_viewed が 1 回", async () => {
      const { token, user } = await createTestUser()
      const attempt = await startPublishedAttempt(user.id)

      await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(buildSubmitBody(attempt))
      await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(buildSubmitBody(attempt))
      await request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send({ tile_keys: ["warmup.reading-1"] })
      await request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send({ tile_keys: ["warmup.reading-1"] })

      expect(eventTracker.inputs.map((input) => [input.name, input.properties?.tile_key])).toEqual([
        ["path_tile_completed", "warmup.reading-1"],
        ["path_celebration_viewed", "warmup.reading-1"],
      ])
    })
  })
})
```

`buildSubmitController`・`buildCelebrateController`・`startPublishedAttempt`・`buildSubmitBody` は、既存の `test/controller/attempt/submit.test.ts` と step2 の `test/controller/path/` のテストの組み立てをまとめた小さな関数（このファイルの中）。router の名前・controller の名前は step2 に合わせる。

### コマンド

```bash
pnpm lint:fix
pnpm --filter @repo/events test
pnpm --filter api test
pnpm typecheck
```

### D3 のシナリオ

ClickHouse をローカルで動かしている場合は api を `EVENT_TRACKER_TYPE=queue` で起動し、worker も起動する（`apps/worker`）。動かしていない場合は、上のインテグレーションテストの結果を証跡にする（ロードマップの完了条件の「fake-tracker のテスト」）。

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（1 マス進める） | alice。パスの記録を消す（`DELETE FROM learning_path_completions WHERE user_id = ...`） | 問題を 1 問解いて提出 | ClickHouse の events テーブルに `path_tile_completed`（`tile_key = warmup.reading-1`、`activity = reading_submission`）が 1 行 |
| 正常（演出を見た） | 上の続き | ホームを開いてジャンプを最後まで見る（M2-6 の前は `POST /api/path/celebrations` を curl で） | `path_celebration_viewed` が 1 行 |
| 正常（ユニットの完了） | alice。`warmup.reading-1`〜`warmup.vocabulary-2` の 4 行を入れておく | 問題を 1 問提出 | `path_tile_completed`（`warmup.reading-3`）と `path_unit_completed`（`warmup`）が 1 行ずつ |
| 境界（二重の送信） | 上の続き | 同じ挑戦をもう一度提出（curl で同じ body）、`POST /api/path/celebrations` をもう一度 | 行が増えない |
| 境界（埋まらない） | alice。現在地が単語のマス | 問題を 1 問提出 | `path_*` の行が増えない |
| エラー | alice。期限切れの挑戦 | 提出（409） | `path_*` の行が増えない |

ClickHouse で確かめるクエリの例：`SELECT event_name, properties FROM events WHERE user_id = 40 AND event_name LIKE 'path_%' ORDER BY occurred_at`（テーブルの場所は `clickhouse/` の DDL に合わせる）。

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')` でパスの記録を消す（提出の記録は残る）。ClickHouse のイベントは分析用なので戻さない（ローカルの ClickHouse を作り直せば消える）。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| dev で 1 マス進めたとき、ClickHouse（ローカルで有効な場合）か fake-tracker のテストでイベントが 1 回ずつ記録される（ロードマップ） | `path-events.test.ts`、または ClickHouse のクエリの結果を PR に載せる |
| ★ 同じ提出・同じ答え・同じ演出の要求を 2 回送っても、イベントが 1 回分（E4） | `submitAttempt.test.ts`・`reviewVocabularyCard.test.ts`・`acknowledgePathCelebrations.test.ts`・`path-events.test.ts` |
| ★ 失敗した提出（トランザクションの巻き戻し・期限切れ・同時の提出）ではイベントを送らない | `submitAttempt.test.ts` |
| ★ ユニットの最後のマスで `path_unit_completed` が 1 回 | `recordLearningActivity.test.ts` |
| ★ API のレスポンスを変えていない。mobile の型チェックが通る（B7） | `pnpm typecheck` |

## 次の step での利用

- **step9（M2-9 救済）**: `EVENT_NAMES` に `streak_rescue_earned`・`streak_rescue_used` を足し、`recordLearningActivity` の救済の処理で作ったイベントを同じ `events` に足す（呼び出し側は変えない）。step9 がこの step より先にマージされるなら、step9 は救済のイベントを作らず、この step が救済の結果（`RecordedLearningActivity` の `streakRescue`）からイベントを作って足す
- **M3-2（文法の進み具合と採点）**: 文法の活動の `recordLearningActivity` も同じ `events` を返すので、文法のサービスでもトランザクションの後に `trackAll` を呼ぶ
- **M5（プラン・広告）**: `plan_limit_reached`（api）・`ad_impression` など（web）を足す。web から送るものは `createEventRequestSchema` の `z.enum` にも足す
- **分析**: 「マスの完了から次の日に戻ってきたか」「演出を見た人の翌日の継続」は、`path_tile_completed` と `path_celebration_viewed` の `user_id` と時刻で ClickHouse から集計する（ダッシュボードは admin の分析画面に後で足す）
