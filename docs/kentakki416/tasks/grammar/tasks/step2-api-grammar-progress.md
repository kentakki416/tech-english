# step2: 節の記録と採点の API（M3-2）

確認問題の答えを api で採点し、節の完了と自分の進み具合を記録する。新しい `grammar_activities` テーブル（答え・完了・章末テストの採点の 1 件ずつ）と `grammar_section_progress` テーブル（ユーザー × 節の進み）を作り、`POST /api/grammar-progress/sections/:section_key/answers`（1 問の答え）・`POST .../complete`（節の完了）・`GET /api/grammar-progress`（自分の進みの一覧）・`GET /api/grammar-progress/sections/:section_key`（節の自分の状態）を足す。採点と節の完了の判定は `@repo/domain` の純粋関数にする。設問の中身（正解・解説）は M3-9 の `GrammarContentRepository` から読む。

文法の活動を学習記録の 3 つめの元にし（学習した日・その日の最初・学習時間）、節の完了を XP（`XP_RULES.grammarSectionCompleted`）に足す。救済（M2-9）は、答えと完了のトランザクションの中で M2-9 の救済の共通の処理を呼んで効かせる（M2-9 が先に入っていればこの step で呼び、この step が先なら M2-9 が足す。D79 (3)）。パスのマスを文法の活動で埋めるのは M3-7b（節の完了だけ。確認問題の答えではマスを埋めない）で、この step の間は文法の活動でもマスは埋まらない。仕様は README の [確認問題](../README.md#確認問題)・[節の完了](../README.md#節の完了)・[XP・学習記録・連続日数](../README.md#xp学習記録連続日数)、設計は [採点](../README.md#採点)・[記録の持ち方](../README.md#記録の持ち方)・[節の完了の判定](../README.md#節の完了の判定)・[学習を 1 つ終えたときの処理に文法を足す](../README.md#学習を-1-つ終えたときの処理に文法を足す)・[XP の数え方](../README.md#xp-の数え方)。

**migration を作る。** migration を作るほかの PR（M2-9・M6-1 など）と同時に開かない。M2-9 とはどちらが先でもよく、後からマージする方が main を取り込んで自分の migration を作り直す（D82 (2) (a)。README の [2 名の分担と migration の順番](../README.md#2-名の分担と-migration-の順番)）。章末テストの列（`kind = 'test'`・`correct_count`・`exercise_count`）と、M3-7b で使う `learning_path_completions` テーブルの `grammar_activity_id` カラムもこの migration で作る（M3-10・M3-7b は migration を作らない）。web は、XP の内訳の名前に節の 2 つを足すだけ（M2-4〈#198〉が先にマージされていれば。D82 (2) (b)）。

## 目次

- [対象 API・画面・ファイル](#対象-api画面ファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [DB](#db)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [コマンド](#コマンド)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・画面・ファイル

### API

| メソッド / パス | 内容 | 認証 |
| --- | --- | --- |
| `GET /api/grammar-progress`（新規） | 自分の進み：節ごと（完了の時刻・1 回目の正解の数・設問の数）と章末テストごと（最高点・合格・採点の回数。行が入るのは M3-10 から） | 必須 |
| `GET /api/grammar-progress/sections/:section_key`（新規） | 節の自分の状態：答えた設問ごとの回数・1 回目の正誤・最後の答えと結果、完了できるか、完了の時刻 | 必須 |
| `POST /api/grammar-progress/sections/:section_key/answers`（新規） | 1 問の答え。採点して記録し、正誤・正しい答え・解説・節の完了の状態を返す | 必須 |
| `POST /api/grammar-progress/sections/:section_key/complete`（新規） | 節の完了。条件を満たしていれば記録し、報酬（`rewards`）を返す。満たしていなければ 409 | 必須 |
| `GET /api/user/stats` | 学習した日・連続日数・学習時間・XP に文法が入る（形は変わらない） | 必須 |
| `GET /api/user/calendar` | 文法だけ学んだ日も出る（`study_seconds` に文法の秒数。形は変わらない） | 必須 |

`/api/grammar-progress` は `PUBLIC_PATHS` に足さない（`/api/grammar` を足しても、`isPathUnderPrefix` は `/` の区切りで比べるので公開にならない）。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/grammar.ts` | `GRAMMAR_ACTIVITY_KINDS`・`GRAMMAR_MAX_ACTIVITY_SECONDS`・`GRAMMAR_TEST_PASS_RATIO` を足す |
| `packages/domain/src/types/grammar.ts` | `GrammarActivityKind`・`GrammarAnswer`・`GradableGrammarExercise`・`GrammarGradeResult`・`GrammarAnswerRecord`・`GrammarSectionCompletion`・`GrammarTestAnswerItem`・`GrammarActivityAnswerValue` を足す |
| `packages/domain/src/rules/grammar.ts` | `normalizeGrammarAnswerText`・`gradeGrammarAnswer`・`findGrammarCorrectAnswer`・`resolveGrammarSectionCompletion`・`isGrammarTestPassed` を足す |
| `packages/domain/src/const/xp.ts`・`types/xp.ts`・`rules/xp.ts` | `XP_RULES.grammarSectionCompleted`、`XP_BREAKDOWN_KINDS` に 2 つ、`XpSourceCounts.grammarSections`、`calculateGrammarSectionXp`、`calculateXpTotal` |
| `packages/domain/src/index.ts` | 上の export（既存の行に足す） |
| `packages/domain/test/rules/grammar.test.ts`・`xp.test.ts` | 採点・ならし・完了の判定・合格・XP の全分岐 |
| `packages/db/src/index.ts` | `notLike` を re-export に足す（章末テストの行を外す条件） |
| `packages/db/src/drizzle/schema/grammar-activity.ts`（新規）・`grammar-section-progress.ts`（新規）・`schema/index.ts` | 2 つのテーブル |
| `packages/db/src/drizzle/schema/learning-path-completion.ts` | `grammar_activity_id` カラムと一意の索引 |
| `packages/db/drizzle/migrations/<日時>_add_grammar_progress/` | `db:generate` で作る |
| `packages/schema/src/api-schema/grammar-progress.ts`（新規）・`index.ts` | 4 つのエンドポイントのスキーマ |
| `packages/schema/src/api-schema/learning-activity.ts` | 区切りのコメントに文法の節の完了を足すだけ（内訳の種類は `XP_BREAKDOWN_KINDS` から `z.enum` を作っているので、domain の変更で増える） |
| `apps/api/src/repository/grammar-progress-repository.ts`（新規）・`drizzle/grammar-progress-repository.ts`（新規）・両方の `index.ts` | `GrammarProgressRepository` |
| `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts` | `findStudyDates`・`hasActivityBefore`・`summarizeByDate`・`summarizeTotals`・`countXpActivities` に文法、`findGrammarActivityFacts`（新規）、interface の説明 |
| `apps/api/src/repository/learning-path-repository.ts`・`drizzle/learning-path-repository.ts` | `LearningPathCompletion` に `grammarActivityId`、`convertCompletionRowToDomain` で読む（M3-2 では書かない。活動の ID を書くのは M3-7b） |
| `apps/api/src/service/grammar-progress-service.ts`（新規）・`service/index.ts` | `getGrammarProgress`・`getGrammarSectionProgress`・`answerGrammarExercise`・`completeGrammarSection` |
| `apps/api/src/service/learning-activity-service.ts` | `LearningActivity` に `grammar_section_completion`（`grammar_answer` は M2-9 が先に入っていれば足す。M3-2 が先なら M2-9 が足す。D82 (2) (d)）、報酬の XP、`getLearningActivityRewards` の説明 |
| `apps/api/src/service/learning-record-service.ts` | 変えない（`getUserStats` は `countXpActivities` の戻り値を `...xpActivities` で広げて `calculateXpTotal` に渡すだけなので、`grammarSections` はそのまま入る） |
| `apps/api/src/controller/grammar-progress/list.ts`・`section.ts`・`answer.ts`・`complete.ts`・`mapper.ts`（新規） | Controller と変換（正しい答え・解説は mapper の `convertGrammarAnswerResultToResponse` が作る） |
| `apps/api/src/routes/grammar-progress-router.ts`（新規） | `/api/grammar-progress` |
| `apps/api/src/index.ts` | DI と `app.use("/api/grammar-progress", ...)` |
| `apps/web/src/features/xp/xp-labels.ts`・`apps/web/test/features/xp/xp-labels.test.ts` | M2-4（#198）が先にマージされていれば、`describeXpBreakdownItem` に `grammar_section_completed`（「節を完了」）・`grammar_section_correct_answers`（「1 回目で正解 N 問」）を足し、テストを足す。内訳の `kind` を `default` の無い `switch` で書き分けているので、domain に 2 つを足すと web の型チェックが落ちるため（D82 (2) (b)）。M3-2 が先なら #198 の側で足す |
| `apps/api/test/**` | 下の [テスト](#テスト)。cascade のテストの期待と `USER_OWNED_TABLES` に 2 つのテーブル。`XpSourceCounts`・`XpActivityCounts` を作っている fixture（`test/service/learning-record-service/fixtures.ts`・`getUserStats.test.ts`・`test/repository/learning-record-repository.test.ts`）に `grammarSections` |

## リクエスト / レスポンス

### `POST /api/grammar-progress/sections/passive-voice.basics/answers`

```json
{
  "active_seconds": 214,
  "answer": { "choice_index": 0, "type": "choice" },
  "client_activity_id": "0d6e0f3a-6c1c-4d5e-9f0e-7a3a9a1b2c3d",
  "exercise_key": "error-thrown"
}
```

```json
{
  "completion": {
    "can_complete": false,
    "retry_exercise_keys": ["error-thrown"],
    "unanswered_exercise_keys": ["setting-ignored", "handler-called"]
  },
  "result": {
    "correct_answer": { "choice_index": 1, "type": "choice" },
    "explanation_ja": "エラーは何かを「投げる」側ではなく、…",
    "is_correct": false,
    "mistake_ja": "has thrown は能動態で、受動態なら has been thrown。…"
  }
}
```

| 状況 | ステータス |
| --- | --- |
| 正常（正解・不正解。同じ `client_activity_id` の再送は 1 回目と同じ結果） | 200 |
| `section_key` の形が違う・`answer` の形が違う（`type` が無い・`choice_index` が整数でない）・`client_activity_id` が UUID でない・`active_seconds` が負 | 400 |
| `answer.type` が設問の形式と違う・4 択の番号が範囲外・並べ替えの語が設問の語の並べ替えでない | 400 |
| トークンが無い | 401 |
| 節が無い（下書きで隠れている・消えた）・設問のキーがその節に無い | 404 |
| 同じ `client_activity_id` が別の節・別の設問・答え以外の活動で使われている | 409 |

- `answer` の形：`{ "choice_index": 1, "type": "choice" }` / `{ "tokens": ["This", "setting", "is", "ignored", "in", "production."], "type": "reorder" }` / `{ "text": "is called", "type": "fill_blank" }`
- `active_seconds` は 0〜1,800 に切り詰める（上限を超えても 400 にしない。単語帳と同じ）
- 答えの返事には報酬（XP・連続日数）を載せない（確認問題の回答中に XP を出さない。B8）

### `POST /api/grammar-progress/sections/passive-voice.basics/complete`

```json
{ "active_seconds": 35, "client_activity_id": "5b1f2c4e-1a2b-4c3d-8e9f-0a1b2c3d4e5f" }
```

```json
{
  "is_first_completion": true,
  "rewards": {
    "path": { "completed_tiles": [] },
    "streak": { "current": 3, "is_first_of_day": true },
    "xp": {
      "breakdown": [
        { "amount": 5, "count": 1, "kind": "grammar_section_completed" },
        { "amount": 4, "count": 2, "kind": "grammar_section_correct_answers" }
      ],
      "earned": 9
    }
  }
}
```

| 状況 | ステータス |
| --- | --- |
| 初めての完了 | 200（`is_first_completion: true`、XP は節の完了 + 1 回目の正解） |
| 完了済みの節をもう一度完了（復習） | 200（`is_first_completion: false`、`xp.earned: 0`。学習時間は記録する） |
| 同じ `client_activity_id` の再送 | 200（1 回目と同じ `is_first_completion` と報酬） |
| 未回答か解き直しの残りがある（完了済みでない） | 409 |
| 形の違い | 400 |
| 節が無い | 404 |

- `rewards` の形は learning-path の正本（`learningActivityRewardsSchema`）。例は今の形で、`streak` は `current`・`is_first_of_day` だけ（`earned_rescue`・`milestone`・`rescued_dates` は M2-9 の後に足される）。`path.completed_tiles`（その活動で埋まったマスの配列。D34 (3)）に文法のマスが入るのは M3-7b から（M3-2 では空の配列。読解・単語の活動もマスを埋めない。M2-2r）

### `GET /api/grammar-progress/sections/passive-voice.basics`

```json
{
  "completed_at": null,
  "completion": {
    "can_complete": false,
    "retry_exercise_keys": ["error-thrown"],
    "unanswered_exercise_keys": ["handler-called"]
  },
  "exercises": [
    {
      "answer_count": 1,
      "exercise_key": "error-thrown",
      "first_is_correct": false,
      "last_answer": { "choice_index": 0, "type": "choice" },
      "last_result": {
        "correct_answer": { "choice_index": 1, "type": "choice" },
        "explanation_ja": "…",
        "is_correct": false,
        "mistake_ja": "…"
      }
    },
    {
      "answer_count": 1,
      "exercise_key": "setting-ignored",
      "first_is_correct": true,
      "last_answer": { "tokens": ["This", "setting", "is", "ignored", "in", "production."], "type": "reorder" },
      "last_result": {
        "correct_answer": { "tokens": ["This", "setting", "is", "ignored", "in", "production."], "type": "reorder" },
        "explanation_ja": "…",
        "is_correct": true,
        "mistake_ja": "…"
      }
    }
  ],
  "section_key": "passive-voice.basics"
}
```

- `exercises` は答えた設問だけを、今の中身の設問の順に返す（答えていない設問の正解は返さない）。中身から消えた設問の答えは返さない
- 節が無ければ 404。まだ何も答えていなければ `exercises: []`・`completed_at: null`

### `GET /api/grammar-progress`

```json
{
  "sections": [
    { "completed_at": "2026-12-04T03:20:11.204Z", "correct_count": 2, "exercise_count": 3, "section_key": "passive-voice.basics" },
    { "completed_at": null, "correct_count": null, "exercise_count": 4, "section_key": "passive-voice.tenses-and-modals" }
  ],
  "tests": []
}
```

- `sections` は始めた節（行がある節）だけ。今の中身に見える節だけを返す（下書きで隠れた節・消えた節の行は返さない）
- `tests` は `{ "best_correct_count": 7, "chapter_key": "passive-voice", "completed_at": "…", "exercise_count": 9, "is_passed": true, "submission_count": 2 }` の形。`{章}.test` の行から作り、行が入るのは M3-10 から（M3-2 の間は空）
- 並びは `section_key` の昇順（web が目次の順に並べ直す）

## DB

```mermaid
erDiagram
    users ||--o{ grammar_activities : "答え・完了・章末テストの採点（CASCADE）"
    users ||--o{ grammar_section_progress : "節・章末テストごとの進み（CASCADE）"
    grammar_activities |o..o| grammar_section_progress : "completed_activity_id（外部キーなし）"
    grammar_activities |o..o| learning_path_completions : "grammar_activity_id（外部キーなし。M3-7b で書く）"

    grammar_activities {
        serial id PK
        smallint active_seconds
        jsonb answer "NULL 可"
        uuid client_activity_id
        smallint correct_count "NULL 可"
        smallint exercise_count "NULL 可"
        text exercise_key "NULL 可"
        boolean is_correct "NULL 可"
        text kind
        text section_key
        date study_date
        integer user_id FK
        timestamp created_at
        timestamp updated_at
    }
    grammar_section_progress {
        serial id PK
        integer completed_activity_id "NULL 可"
        timestamp completed_at "NULL 可"
        date completed_study_date "NULL 可"
        smallint correct_count "NULL 可"
        smallint exercise_count
        text section_key
        integer user_id FK
        timestamp created_at
        timestamp updated_at
    }
    learning_path_completions {
        integer grammar_activity_id "足す。NULL 可"
    }
```

### `grammar_activities` テーブル

| カラム | 型 | NULL | 説明 |
| --- | --- | --- | --- |
| `id` | serial | ✕ | |
| `active_seconds` | smallint | ✕ | 前に送ってからの秒数（本文を読んでいた時間・考えていた時間）。0〜1,800 に切り詰めた値 |
| `answer` | jsonb | ○ | `answer`：1 問の答え（`GrammarAnswer`）。`test`：`{ items: [{ answer, exerciseKey, isCorrect }] }`（M3-10） |
| `client_activity_id` | uuid | ✕ | クライアントが作る UUID。通信のやり直しで 2 回記録しない |
| `correct_count` | smallint | ○ | `test` だけ。その採点の正答数 |
| `exercise_count` | smallint | ○ | `test` だけ。その採点の問題の数 |
| `exercise_key` | text | ○ | `answer` だけ。設問のキー |
| `is_correct` | boolean | ○ | `answer` だけ。答えた時点の正誤（後で正解を直しても変えない） |
| `kind` | text | ✕ | `GRAMMAR_ACTIVITY_KINDS`（`answer` / `complete` / `test`） |
| `section_key` | text | ✕ | 節のキー。`test` は `{章のキー}.test` |
| `study_date` | date | ✕ | 活動の時点の `users` テーブルの `timezone` カラムでの日付 |
| `user_id` | integer | ✕ | `users` テーブルへの外部キー（CASCADE） |
| `created_at` / `updated_at` | timestamp(3) | ✕ | `timestamps` |

### `grammar_section_progress` テーブル

| カラム | 型 | NULL | 説明 |
| --- | --- | --- | --- |
| `id` | serial | ✕ | |
| `completed_activity_id` | integer | ○ | 完了させた活動（`grammar_activities` テーブルの `id`）。外部キーなし |
| `completed_at` | timestamp(3) | ○ | 完了した時刻（アプリの `now`） |
| `completed_study_date` | date | ○ | 完了した日（ユーザーのタイムゾーン）。今週の XP の判定 |
| `correct_count` | smallint | ○ | 節：1 回目に正解した設問の数（完了の時点で固定）。章末テスト：最高点 |
| `exercise_count` | smallint | ✕ | 設問の数（行を作った時点・完了の時点の中身） |
| `section_key` | text | ✕ | 節のキー・`{章のキー}.test` |
| `user_id` | integer | ✕ | `users` テーブルへの外部キー（CASCADE） |
| `created_at` / `updated_at` | timestamp(3) | ✕ | `timestamps` |

### 制約と索引

| 名前 | 中身 |
| --- | --- |
| `grammar_activities_user_id_fkey` | `users(id)` ON DELETE CASCADE ON UPDATE CASCADE |
| `grammar_activities_user_id_client_activity_id_key` | 一意 `(user_id, client_activity_id)` |
| `grammar_activities_user_id_study_date_idx` | `(user_id, study_date)`（学習記録の集計） |
| `grammar_activities_user_id_section_key_idx` | `(user_id, section_key)`（節の答えの読み出し・章末テストの採点の列） |
| `grammar_activities_kind_check` | `kind IN (GRAMMAR_ACTIVITY_KINDS)` |
| `grammar_activities_shape_check` | `answer` は `exercise_key`・`answer`・`is_correct` があり `correct_count`・`exercise_count` が無い。`complete` は 5 つとも無い。`test` は `answer`・`correct_count`・`exercise_count` があり `exercise_key`・`is_correct` が無い |
| `grammar_activities_active_seconds_check` | `active_seconds BETWEEN 0 AND GRAMMAR_MAX_ACTIVITY_SECONDS` |
| `grammar_activities_test_count_check` | `correct_count IS NULL OR correct_count BETWEEN 0 AND exercise_count` |
| `grammar_section_progress_user_id_fkey` | `users(id)` ON DELETE CASCADE ON UPDATE CASCADE |
| `grammar_section_progress_user_id_section_key_key` | 一意 `(user_id, section_key)` |
| `grammar_section_progress_completion_check` | `completed_at`・`completed_study_date`・`completed_activity_id`・`correct_count` が全部 NULL か、全部 NULL でない |
| `grammar_section_progress_correct_count_check` | `correct_count IS NULL OR correct_count BETWEEN 0 AND exercise_count` |
| `learning_path_completions_grammar_activity_id_key`（足す） | 一意 `(grammar_activity_id) WHERE grammar_activity_id IS NOT NULL`（1 つの活動で埋めるマスは 1 つ） |

- 新しいテーブル 2 つと、既存の `learning_path_completions` テーブルに NULL 可のカラム 1 つ。既存の行の移し替えは無い（E5 は空の DB と seed 済みの DB で `db:migrate` が通ることを確かめる）
- `learning_path_completions` テーブルにカラムを足すのは M3-7b（パスのマスを文法の活動で埋める）のため。M3-7b に migration を持たせず、migration の順番を M3-2 の 1 回で済ませる
- `learning_path_completions_activity_check` は作らない。M2-2r で読解・単語の参照のカラム（`reading_attempt_id`・`vocabulary_review_id`）と一緒に外した。ほかの活動のカラムが無く、`tile_kind` カラムの CHECK でマスは全部文法のマス（`grammar_section` / `grammar_test`）なので、`grammar_activity_id` カラムとマスの種類を結ぶ CHECK は要らない

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M3-1 | `@repo/grammar-content` の設問の型、domain の `GRAMMAR_*`・`buildGrammarTestKey`・`isGrammarTestKey`・`GRAMMAR_SECTION_KEY_PATTERN`・`GRAMMAR_KEY_MAX_LENGTH` | 前提 |
| M3-9 | `GrammarContentRepository`（`getCatalog()`・`findSection(sectionKey)`。下書きの出し分け済み）、テスト用のカタログ（`test/fixture/grammar-catalog.ts` の `buildGrammarCatalogFixture`・`test/fixture/grammar-content-repository-mock.ts` の `createMockGrammarContentRepository`） | 前提。テスト用のカタログはこの step で作らない |
| M2-1 | `XP_RULES`・`calculateXpTotal`・`getLearningActivityRewards`・`learningActivityRewardsSchema`・`convertLearningActivityRewardsToResponse` | 前提 |
| M2-2・M2-2r | `LearningActivity`・`learning_path_completions` テーブル・`LearningPathCompletion`（M2-2r の後の形。読解・単語の参照のカラムと `learning_path_completions_activity_check` は無い）。`recordLearningActivity` は M2-2r で呼び出しごと消えている（D79 (1)） | 前提。`LearningActivity` に文法の 2 つを足す。マスは埋めない |
| M2-9 | 救済の共通の処理（読解の提出・単語帳の答え・文法の活動の 3 つのトランザクションに共通。D79 (3)）、`findStudyDates` の `tx`、`streakRescueRepository` | 前提にしない（migration の PR を同時に開かないだけ。後からマージする方が migration を作り直す。D82 (2) (a)）。M2-9 が先に入っていれば、答え・完了のトランザクションの中で救済の共通の処理を呼ぶ。M3-2 が先なら、救済の呼び出しと、答えと完了の 2 つの Controller への救済の Repository の追加、`LearningActivity` の `grammar_answer` は M2-9 が足す |
| M2-8 | ― | 関係しない。パスのイベントは M3-7b の側に移った（D79）ので、M3-2 はパスのイベントを送らない |
| M3-10 | ― | この step の migration の列を使う |
| M3-7b | ― | この step の `grammar_activity_id` カラムと一意の索引、`LearningPathCompletion.grammarActivityId`、`findActivityByClientId`・`findProgressList`、`findGrammarActivityFacts`（`activityId`・`createdAt`）、`completeGrammarSection` を使う。`insertActivity` が `created_at` カラムにアプリの now を入れることを前提にする（[設計方針](#設計方針)） |

## 処理フロー

### 答え

```mermaid
sequenceDiagram
    participant C as GrammarAnswerController
    participant S as answerGrammarExercise
    participant G as GrammarContentRepository
    participant P as GrammarProgressRepository（tx）
    participant L as 救済の共通の処理（M2-9）
    participant D as domain

    C->>S: userId・section_key・{ activeSeconds, answer, clientActivityId, exerciseKey }
    S->>G: findSection（無い・下書き → 404）
    S->>S: 設問を探す（無い → 404）
    S->>D: gradeGrammarAnswer（形式違い・範囲外 → 400）
    S->>P: BEGIN・lockUser（users の行。無ければ 401）
    S->>P: findActivityByClientId
    alt 同じ client_activity_id がある
        S->>S: 同じ節・同じ設問の答えなら、記録の is_correct で返す（違えば 409）
    else 初めて
        S->>P: insertActivity（kind = answer、is_correct を固定、created_at = now）
        S->>P: insertProgressIfAbsent（途中の行）
        opt M2-9 が先に入っている
            S->>L: 救済を使う・増やす（パスは埋めない）
        end
    end
    S->>P: findSectionAnswers（tx）
    S->>D: resolveGrammarSectionCompletion
    S->>P: COMMIT
    S-->>C: 正誤・設問・completion
    C->>C: convertGrammarAnswerResultToResponse（正しい答え・解説）
```

### 完了

```mermaid
sequenceDiagram
    participant C as GrammarCompleteController
    participant S as completeGrammarSection
    participant P as GrammarProgressRepository（tx）
    participant L as 救済の共通の処理（M2-9）
    participant R as getLearningActivityRewards

    C->>S: userId・section_key・{ activeSeconds, clientActivityId }
    S->>S: 節（404）
    S->>P: BEGIN・lockUser・findActivityByClientId
    alt 再送
        S-->>C: 1 回目の is_first_completion
    else 初めて
        S->>P: findProgress・findSectionAnswers
        alt 完了済みでなく、未回答か解き直しがある
            S-->>C: 409（何も記録しない）
        else
            S->>P: insertActivity（kind = complete、created_at = now）
            opt 完了済みでない
                S->>P: markCompleted（completed_* と correct_count = 1 回目の正解の数）
            end
            opt M2-9 が先に入っている
                S->>L: 救済を使う・増やす
            end
            S->>P: COMMIT
        end
    end
    C->>R: getLearningActivityRewards（grammar_section_completion）
    R-->>C: XP（この活動が完了させたときだけ）・連続日数（path.completed_tiles は空）
```

### 処理の流れ

1. 節のキーは `GRAMMAR_SECTION_KEY_PATTERN`（100 文字まで）で検証し、`GrammarContentRepository.findSection` で中身を引く。無い（下書きで隠れている・消えた）なら 404。章末テストのキー（`{章}.test`）は節として引けないので 404
2. 答えは、節の設問からキーで設問を探し（無ければ 404）、`gradeGrammarAnswer` で採点する。形式の違い・範囲外・並べ替えでないは `{ kind: "invalid" }` で返り、400 にする
3. ユーザーのタイムゾーンで今日（`study_date`）を求め、`active_seconds` を `GRAMMAR_MAX_ACTIVITY_SECONDS` に切り詰める
4. トランザクションの中で users の行をロックする（無ければ 401。同じユーザーの答え・完了を直列にする）
5. `(user_id, client_activity_id)` の行があれば再送。同じ節・同じ種類（・答えなら同じ設問）なら、service は記録した `is_correct` と今の中身の設問を返し、Controller の mapper（`convertGrammarAnswerResultToResponse`）が正しい答え・解説を足して同じ返事を作る。違えば 409
6. 初めての答えは `kind = 'answer'` の行を入れ（`created_at` カラムはアプリの now。どの種類の活動も同じ）、`grammar_section_progress` の行が無ければ作る（`exercise_count` = 今の設問の数、`completed_*` は NULL）。M2-9 が先に入っていれば、同じトランザクションの中で救済の共通の処理を呼ぶ（M3-2 が先なら M2-9 が足す）。答えではパスのマスを埋めない（M3-7b の後も）
7. tx で節の答えを `id` の順に読み、`resolveGrammarSectionCompletion` で完了の状態を返す（`created_at` カラムにはロックを取る前の now が入るので、2 つのタブから同時に答えるとロックの順と逆になりうる。ロックで直列にしているので `id` の順が答えた順）
8. 完了は、再送でなければ進みの行と答えを読み、完了済みでなく `canComplete` が偽なら 409（活動も記録しない）
9. `kind = 'complete'` の行を入れ、完了済みでなければ `completed_activity_id`・`completed_at`・`completed_study_date`・`correct_count`（1 回目の正解の数）・`exercise_count` を入れる（`completed_at IS NULL` の行だけを更新するので、2 つの完了が同時に届いても 1 つだけが完了させる）。M2-9 が先に入っていれば、救済の共通の処理を呼ぶ（6 と同じ）。パスのマスはこの step では埋めない（M3-7b がここに `recordGrammarPathActivity` を足す）
10. Controller は service の後に `getLearningActivityRewards` を呼ぶ。報酬の XP は、`grammar_section_progress.completed_activity_id` がこの活動の行のときだけ `calculateGrammarSectionXp`（そうでなければ 0）。`path.completed_tiles` は空の配列（M3-7b で `getGrammarPathActivityRewards` に替える）
11. 学習した日・学習時間・その日の最初・XP の集計（`LearningRecordRepository`）に文法の行を足す。その日の最初は、`complete` と `test` の行だけを比べる（答えの行は比べない）

## 設計方針

- **採点・完了の判定は domain の純粋関数**（`gradeGrammarAnswer`・`resolveGrammarSectionCompletion`）。DB と中身に触らないので、境界を mock なしでテストできる。service は中身と記録を集めて渡すだけ
- **正解はブラウザに先に渡さない**。答えの返事と節の状態の取得で、答えた設問の分だけ正解・解説を返す
- **答えた時点の正誤を固定する**（`is_correct` カラム）。中身の正解を直しても過去の点と 1 回目の正誤（XP の元）は変えない。再送の返事も記録の `is_correct` を使う。正しい答え・解説は今の中身から返す
- **形式の違いは「不正解」でなく 400**。web の誤り（形式を取り違えた送信）を学習の記録に混ぜない
- **users の行のロックで直列にする**（単語帳の `lockUserForReview` と同じ `FOR NO KEY UPDATE`）。同じ節の答えが同時に届いても 1 回目の判定と完了が重ならない。救済（M2-9）の `lockUserForStreak` も同じ行のロックで、同じトランザクションなので二重に取ってよい
- **完了の条件を満たさない完了は 409 にし、何も記録しない**。web は押せない見た目にしているので、競合のときだけ起きる。学習時間は答えの秒数で記録されているので落ちない
- **完了済みの節の完了は、活動（学習時間）だけ記録する**（復習）。`is_first_completion: false`、XP は 0。M3-7b の後は、この活動でも節のマスが現在地なら埋まる（M3-7b より前に完了した節のマスのため）
- **報酬は保存しない**。`completed_activity_id` と `correct_count` から毎回求める（D4・D30）。再送や開き直しでも同じ値になる
- **活動の行の `created_at` カラムにはアプリの now（`deps.now`）を入れる**（DB の `now()` に任せない）。M3-7b は、棚で先に終えたマスを続けて埋めるとき `completed_at` カラムにアプリの now を入れ、活動のマスが埋まらなかった活動では、活動の `created_at` カラムと同じ時刻のマスを報酬に引く。DB の now とアプリの now はずれるので、そろえないと続けて埋めたマスが報酬から落ちる
- **その日の最初（`hasActivityBefore`）に文法の答えを入れない**。答えの返事には報酬を出さないので、答えをその日の最初にすると、節の完了の画面で「連続 N 日目」と救済・節目の知らせが出なくなる。学習した日（`findStudyDates`）には答えも入れる
- **学習時間に文法の `active_seconds` を足す**（`summarizeByDate`・`summarizeTotals`）。週の目標の「問題数」（`attemptCount`）には数えない（README の未決 5）
- **XP の今週は `completed_study_date` で決める**。`completed_at` を SQL でタイムゾーンの日付にしない（D30 の日付のずれを避ける）。日付は文字列で比べる
- **章末テストの行は M3-2 の CHECK で受けられる形にし、`GET /api/grammar-progress` の `tests` も M3-2 で作る**。M3-10 は migration を作らずに書くだけ
- **中身に見える節だけを返す**。消えた節・下書きで隠れた節の行は消さず、表示で無視する（README）
- `required_plan` は見ない（Pro の章の鍵は M5-4）

## 対応内容

### `packages/domain/src/const/grammar.ts`（足す）

```ts
export const GRAMMAR_ACTIVITY_KINDS = ["answer", "complete", "test"] as const

export const GRAMMAR_MAX_ACTIVITY_SECONDS = 1800

export const GRAMMAR_TEST_PASS_RATIO = 0.7
```

`GRAMMAR_MAX_ACTIVITY_SECONDS` の上の `/** */` に「答え・完了・採点のたびに、前に送ってからの秒数を受ける。本文を読んでいた時間も入るので、単語帳の 1 枚（60 秒）より長くする」を書く。

### `packages/domain/src/types/grammar.ts`（足す）

```ts
import type { GRAMMAR_ACTIVITY_KINDS } from "../const/grammar"

export type GrammarActivityKind = (typeof GRAMMAR_ACTIVITY_KINDS)[number]

export type GrammarAnswer =
  | { choiceIndex: number; type: "choice" }
  | { text: string; type: "fill_blank" }
  | { tokens: string[]; type: "reorder" }

export type GradableGrammarExercise =
  | { answer: number; choices: readonly string[]; type: "choice" }
  | { accepted: readonly string[]; type: "fill_blank" }
  | { answers: readonly (readonly string[])[]; tokens: readonly string[]; type: "reorder" }

export type GrammarGradeResult =
  | { isCorrect: boolean; kind: "graded" }
  | { kind: "invalid"; reason: "choice_out_of_range" | "not_permutation" | "type_mismatch" }

export type GrammarAnswerRecord = {
  exerciseKey: string
  isCorrect: boolean
}

export type GrammarSectionCompletion = {
  canComplete: boolean
  firstCorrectCount: number
  retryExerciseKeys: string[]
  unansweredExerciseKeys: string[]
}

export type GrammarTestAnswerItem = {
  answer: GrammarAnswer
  exerciseKey: string
  isCorrect: boolean
}

export type GrammarActivityAnswerValue = GrammarAnswer | { items: GrammarTestAnswerItem[] }
```

`GradableGrammarExercise` は `@repo/grammar-content` の設問（`answer`・`answers`・`accepted` を持つ）に構造で合う（domain は package に依存しない）。

### `packages/domain/src/rules/grammar.ts`（足す）

```ts
import { GRAMMAR_TEST_PASS_RATIO } from "../const/grammar"
import type {
  GradableGrammarExercise,
  GrammarAnswer,
  GrammarAnswerRecord,
  GrammarGradeResult,
  GrammarSectionCompletion,
} from "../types/grammar"

const TYPOGRAPHIC_APOSTROPHES = /[‘’]/g

const WHITESPACES = /\s+/g

const TRAILING_PERIOD = /\.$/

export const normalizeGrammarAnswerText = (text: string): string =>
  text
    .replace(TYPOGRAPHIC_APOSTROPHES, "'")
    .replace(WHITESPACES, " ")
    .trim()
    .replace(TRAILING_PERIOD, "")
    .trim()
    .toLowerCase()

const countTokens = (tokens: readonly string[]): Map<string, number> =>
  tokens.reduce((counts, token) => counts.set(token, (counts.get(token) ?? 0) + 1), new Map<string, number>())

const isPermutationOf = (tokens: readonly string[], source: readonly string[]): boolean => {
  if (tokens.length !== source.length) return false
  const expected = countTokens(source)
  const actual = countTokens(tokens)
  return [...expected].every(([token, count]) => actual.get(token) === count)
}

const joinTokens = (tokens: readonly string[]): string => tokens.join(" ")

export const gradeGrammarAnswer = (exercise: GradableGrammarExercise, answer: GrammarAnswer): GrammarGradeResult => {
  if (exercise.type === "choice" && answer.type === "choice") {
    if (!Number.isInteger(answer.choiceIndex) || answer.choiceIndex < 0 || answer.choiceIndex >= exercise.choices.length) {
      return { kind: "invalid", reason: "choice_out_of_range" }
    }
    return { isCorrect: answer.choiceIndex === exercise.answer, kind: "graded" }
  }
  if (exercise.type === "reorder" && answer.type === "reorder") {
    if (!isPermutationOf(answer.tokens, exercise.tokens)) return { kind: "invalid", reason: "not_permutation" }
    const answered = joinTokens(answer.tokens)
    return { isCorrect: exercise.answers.some((candidate) => joinTokens(candidate) === answered), kind: "graded" }
  }
  if (exercise.type === "fill_blank" && answer.type === "fill_blank") {
    const answered = normalizeGrammarAnswerText(answer.text)
    return {
      isCorrect: exercise.accepted.some((candidate) => normalizeGrammarAnswerText(candidate) === answered),
      kind: "graded",
    }
  }
  return { kind: "invalid", reason: "type_mismatch" }
}

export const findGrammarCorrectAnswer = (exercise: GradableGrammarExercise): GrammarAnswer => {
  switch (exercise.type) {
  case "choice":
    return { choiceIndex: exercise.answer, type: "choice" }
  case "fill_blank":
    return { text: exercise.accepted[0], type: "fill_blank" }
  case "reorder":
    return { tokens: [...exercise.answers[0]], type: "reorder" }
  }
}

export const resolveGrammarSectionCompletion = ({
  answers,
  exerciseKeys,
}: {
  answers: readonly GrammarAnswerRecord[]
  exerciseKeys: readonly string[]
}): GrammarSectionCompletion => {
  const answersByKey = answers.reduce(
    (grouped, answer) => grouped.set(answer.exerciseKey, [...(grouped.get(answer.exerciseKey) ?? []), answer]),
    new Map<string, GrammarAnswerRecord[]>(),
  )
  const unansweredExerciseKeys = exerciseKeys.filter((key) => !answersByKey.has(key))
  const retryExerciseKeys = exerciseKeys.filter((key) => {
    const records = answersByKey.get(key) ?? []
    return records.length === 1 && !records[0].isCorrect
  })
  const firstCorrectCount = exerciseKeys.filter((key) => answersByKey.get(key)?.[0]?.isCorrect === true).length
  return {
    canComplete: unansweredExerciseKeys.length === 0 && retryExerciseKeys.length === 0,
    firstCorrectCount,
    retryExerciseKeys,
    unansweredExerciseKeys,
  }
}

export const isGrammarTestPassed = ({ correctCount, exerciseCount }: { correctCount: number; exerciseCount: number }): boolean =>
  exerciseCount > 0 && correctCount / exerciseCount >= GRAMMAR_TEST_PASS_RATIO
```

関数の上の `/** */` に書くこと（コードを読んでも分からないものだけ）：

- `normalizeGrammarAnswerText`：「`\s` は全角の空白（U+3000）を含む。末尾のピリオドは 1 つだけ落とす（空所は文の途中にもあるので、打ってしまったピリオドで不正解にしない）」
- `gradeGrammarAnswer`：「並べ替えは語をつないだ文字列で比べる（同じ語が 2 つあっても順の比較で済む）。答えの語が設問の語の並べ替えでないときは採点しない（web の誤りを不正解として記録しない）」
- `findGrammarCorrectAnswer`：「並べ替え・穴埋めは候補の最初を正しい答えとして見せる（教材の書き方の手引きで、最初に一番自然な形を書く決まり）」
- `resolveGrammarSectionCompletion`：「`answers` は答えた順。今の中身に無い設問の答えは数えない。1 回目に間違えた設問は、もう 1 回答えれば正誤を問わず解き直し済み」
- `isGrammarTestPassed`：「割り算の結果と 0.7 はどちらも最も近い double なので、ちょうど 70%（7 / 10）は合格になる」

### `packages/domain/src/const/xp.ts`・`types/xp.ts`・`rules/xp.ts`（足す）

```ts
export const XP_RULES = {
  grammarSectionCompleted: { base: 5, perCorrectAnswer: 2 },
  readingFirstSubmission: { base: 10, perCorrectAnswer: 5 },
  readingRepeatSubmission: { base: 5, perCorrectAnswer: 2 },
  unitCompleted: 20,
  vocabularyReview: 1,
} as const

export const XP_BREAKDOWN_KINDS = [
  "grammar_section_completed",
  "grammar_section_correct_answers",
  "reading_correct_answers",
  "reading_first_submission",
  "reading_repeat_submission",
  "unit_completed",
  "vocabulary_review",
] as const
```

```ts
export type GrammarSectionCounts = {
  completedCount: number
  firstCorrectCount: number
}

export type XpSourceCounts = {
  completedUnitCount: number
  grammarSections: GrammarSectionCounts
  readingFirstSubmissions: ReadingSubmissionCounts
  readingRepeatSubmissions: ReadingSubmissionCounts
  vocabularyReviewCount: number
}
```

```ts
export const calculateGrammarSectionXp = ({ firstCorrectCount }: { firstCorrectCount: number }): XpAward => {
  const rule = XP_RULES.grammarSectionCompleted
  const breakdown: XpBreakdownItem[] = [{ amount: rule.base, count: 1, kind: "grammar_section_completed" }]
  if (firstCorrectCount > 0) {
    breakdown.push({ amount: firstCorrectCount * rule.perCorrectAnswer, count: firstCorrectCount, kind: "grammar_section_correct_answers" })
  }
  return buildXpAward(breakdown)
}

export const calculateXpTotal = (counts: XpSourceCounts): number =>
  counts.readingFirstSubmissions.submissionCount * XP_RULES.readingFirstSubmission.base
  + counts.readingFirstSubmissions.correctCount * XP_RULES.readingFirstSubmission.perCorrectAnswer
  + counts.readingRepeatSubmissions.submissionCount * XP_RULES.readingRepeatSubmission.base
  + counts.readingRepeatSubmissions.correctCount * XP_RULES.readingRepeatSubmission.perCorrectAnswer
  + counts.vocabularyReviewCount * XP_RULES.vocabularyReview
  + counts.completedUnitCount * XP_RULES.unitCompleted
  + counts.grammarSections.completedCount * XP_RULES.grammarSectionCompleted.base
  + counts.grammarSections.firstCorrectCount * XP_RULES.grammarSectionCompleted.perCorrectAnswer
```

- `calculateGrammarSectionXp` の上の `/** */` は `calculateReadingAttemptXp` と同じく「正解が 0 問なら正解の内訳を出さない」
- `XpActivityCounts`（`Omit<XpSourceCounts, "completedUnitCount">`）は Repository が `grammarSections` を返す形になる。`learning-record-service.ts` の `getUserStats` は `...xpActivities`・`...weekXpActivities` を広げて `calculateXpTotal` に渡しているだけなので、コードは変えない
- 変えるのはテストの fixture：`XpSourceCounts`・`XpActivityCounts` を作っている `test/service/learning-record-service/fixtures.ts`・`getUserStats.test.ts`・`test/repository/learning-record-repository.test.ts` に `grammarSections` を足す（型エラーで見つかる）

### `packages/domain/src/index.ts`（既存の行に足す）

別の export の行は作らず、今ある `./const/grammar`・`./rules/grammar`・`./rules/xp`・`./types/grammar`・`./types/xp` の行に名前の順で足す。下は今の行（M3-1・M2-1 が作ったもの）に足した形。ほかの step が先に足した名前があれば残す。

```ts
export {
  GRAMMAR_ACTIVITY_KINDS,
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_EXAMPLE_SOURCES,
  GRAMMAR_EXERCISE_TYPES,
  GRAMMAR_FIGURE_KINDS,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_LEVELS,
  GRAMMAR_MAX_ACTIVITY_SECONDS,
  GRAMMAR_NOTE_TONES,
  GRAMMAR_SECTION_KEY_PATTERN,
  GRAMMAR_SECTION_KINDS,
  GRAMMAR_TEST_PASS_RATIO,
  GRAMMAR_TEST_SECTION_NAME,
} from "./const/grammar"
```

```ts
export {
  buildGrammarTestKey,
  findGrammarCorrectAnswer,
  gradeGrammarAnswer,
  isGrammarTestKey,
  isGrammarTestPassed,
  normalizeGrammarAnswerText,
  resolveGrammarSectionCompletion,
  splitGrammarSectionKey,
} from "./rules/grammar"
```

```ts
export {
  calculateGrammarSectionXp,
  calculateReadingAttemptXp,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  calculateXpTotal,
  createEmptyXpAward,
  mergeXpAwards,
} from "./rules/xp"
```

```ts
export type {
  GradableGrammarExercise,
  GrammarActivityAnswerValue,
  GrammarActivityKind,
  GrammarAnswer,
  GrammarAnswerRecord,
  GrammarContentStatus,
  GrammarExampleSource,
  GrammarExerciseType,
  GrammarFigureKind,
  GrammarFigureRole,
  GrammarGradeResult,
  GrammarLevel,
  GrammarNoteTone,
  GrammarSectionCompletion,
  GrammarSectionKind,
  GrammarTestAnswerItem,
} from "./types/grammar"
```

```ts
export type {
  GrammarSectionCounts,
  ReadingSubmissionCounts,
  XpAward,
  XpBreakdownItem,
  XpBreakdownKind,
  XpSourceCounts,
} from "./types/xp"
```

### `packages/db/src/drizzle/schema/grammar-activity.ts`（新規）

```ts
import { sql } from "drizzle-orm"
import { boolean, check, date, foreignKey, index, integer, jsonb, pgTable, serial, smallint, text, uniqueIndex, uuid } from "drizzle-orm/pg-core"

import { GRAMMAR_ACTIVITY_KINDS, GRAMMAR_MAX_ACTIVITY_SECONDS, type GrammarActivityAnswerValue } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

export const grammarActivities = pgTable(
  "grammar_activities",
  {
    id: serial("id").primaryKey(),
    activeSeconds: smallint("active_seconds").notNull(),
    answer: jsonb("answer").$type<GrammarActivityAnswerValue>(),
    clientActivityId: uuid("client_activity_id").notNull(),
    correctCount: smallint("correct_count"),
    exerciseCount: smallint("exercise_count"),
    exerciseKey: text("exercise_key"),
    isCorrect: boolean("is_correct"),
    kind: text("kind", { enum: GRAMMAR_ACTIVITY_KINDS }).notNull(),
    sectionKey: text("section_key").notNull(),
    studyDate: date("study_date", { mode: "string" }).notNull(),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "grammar_activities_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("grammar_activities_user_id_client_activity_id_key").on(table.userId, table.clientActivityId),
    index("grammar_activities_user_id_study_date_idx").on(table.userId, table.studyDate),
    index("grammar_activities_user_id_section_key_idx").on(table.userId, table.sectionKey),
    check("grammar_activities_kind_check", sql`${table.kind} IN (${joinSqlValues(GRAMMAR_ACTIVITY_KINDS)})`),
    check(
      "grammar_activities_shape_check",
      sql`(${table.kind} = 'answer' AND ${table.exerciseKey} IS NOT NULL AND ${table.answer} IS NOT NULL AND ${table.isCorrect} IS NOT NULL AND ${table.correctCount} IS NULL AND ${table.exerciseCount} IS NULL)
        OR (${table.kind} = 'complete' AND ${table.exerciseKey} IS NULL AND ${table.answer} IS NULL AND ${table.isCorrect} IS NULL AND ${table.correctCount} IS NULL AND ${table.exerciseCount} IS NULL)
        OR (${table.kind} = 'test' AND ${table.exerciseKey} IS NULL AND ${table.answer} IS NOT NULL AND ${table.isCorrect} IS NULL AND ${table.correctCount} IS NOT NULL AND ${table.exerciseCount} IS NOT NULL)`,
    ),
    check(
      "grammar_activities_active_seconds_check",
      sql`${table.activeSeconds} BETWEEN 0 AND ${GRAMMAR_MAX_ACTIVITY_SECONDS}`,
    ),
    check(
      "grammar_activities_test_count_check",
      sql`${table.correctCount} IS NULL OR ${table.correctCount} BETWEEN 0 AND ${table.exerciseCount}`,
    ),
  ],
)
```

`/** */` に書くこと：テーブルの上に「文法の活動の 1 件（答え・節の完了を押した・章末テストの採点）。学習記録の日付と時間、冪等、節の完了の判定、章末テストの最高点、XP の元。節・設問の中身は @repo/grammar-content にあり、section_key・exercise_key は外部キーの無い文字列（キーを変えない約束で整合を保つ）」、`activeSeconds` に「クライアントの申告を 0〜GRAMMAR_MAX_ACTIVITY_SECONDS に切り詰めた値」、`answer` に「answer は 1 問の答え、test は全問の答えと答えた時点の正誤」、`isCorrect` に「答えた時点の正誤。後で正解を直しても変えない」、`studyDate` に「活動の時点の users.timezone での日付。学習記録の日付はこの列で決まる」、`clientActivityId` に「クライアントが作る UUID。通信のやり直しで同じ活動を 2 回記録しない」、`grammar_activities_shape_check` に「kind ごとに持つ列を決める」。

### `packages/db/src/drizzle/schema/grammar-section-progress.ts`（新規）

```ts
import { sql } from "drizzle-orm"
import { check, date, foreignKey, integer, pgTable, serial, smallint, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "./columns"
import { users } from "./user"

export const grammarSectionProgress = pgTable(
  "grammar_section_progress",
  {
    id: serial("id").primaryKey(),
    completedActivityId: integer("completed_activity_id"),
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }),
    completedStudyDate: date("completed_study_date", { mode: "string" }),
    correctCount: smallint("correct_count"),
    exerciseCount: smallint("exercise_count").notNull(),
    sectionKey: text("section_key").notNull(),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "grammar_section_progress_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("grammar_section_progress_user_id_section_key_key").on(table.userId, table.sectionKey),
    check(
      "grammar_section_progress_completion_check",
      sql`(${table.completedAt} IS NULL) = (${table.completedStudyDate} IS NULL)
        AND (${table.completedAt} IS NULL) = (${table.completedActivityId} IS NULL)
        AND (${table.completedAt} IS NULL) = (${table.correctCount} IS NULL)`,
    ),
    check(
      "grammar_section_progress_correct_count_check",
      sql`${table.correctCount} IS NULL OR ${table.correctCount} BETWEEN 0 AND ${table.exerciseCount}`,
    ),
  ],
)
```

`/** */` に書くこと：テーブルの上に「ユーザー × 節（章末テストは {章のキー}.test）の進み。最初の答えで行を作り（途中）、完了で completed_* を埋める。一覧と目次の印、XP の元」、`completedActivityId` に「完了させた grammar_activities の行。外部キーを張らない（両方とも users から cascade で消えるので、張っても守るものが無い）。報酬でこの活動が完了させたかを見る」、`correctCount` に「節は 1 回目に正解した設問の数（完了の時点で固定）、章末テストは最高点」、`exerciseCount` に「その時点の中身の設問の数（中身が変わっても記録した時点の分母が分かる）」。

### `packages/db/src/drizzle/schema/learning-path-completion.ts`（足す）

```ts
    grammarActivityId: integer("grammar_activity_id"),
```

```ts
    uniqueIndex("learning_path_completions_grammar_activity_id_key")
      .on(table.grammarActivityId)
      .where(sql`${table.grammarActivityId} IS NOT NULL`),
```

- `grammarActivityId` の `/** */` は「文法のマスを埋めた活動（節の完了・章末テストの採点）。外部キーを張らない（両方とも users から cascade で消えるので、張っても守るものが無い）。先に完了した節で自動で埋めたマスは NULL」。キーの順（`completedAt` の後、`tileKey` の前）に置く
- `learning_path_completions_activity_check` は足さない（M2-2r で外した。[制約と索引](#制約と索引)）
- `apps/api/src/repository/learning-path-repository.ts` の `LearningPathCompletion` に `grammarActivityId: number | null` を足し、`drizzle/learning-path-repository.ts` の `convertCompletionRowToDomain` で `grammarActivityId: row.grammarActivityId` を読む。`InsertLearningPathCompletionInput` にも入るので、`LearningPathCompletion` と `insertCompletions` の入力を作っているテストの fixture に `grammarActivityId: null` を足す（型エラーで見つかる。M2-2r の後、本体のコードで `insertCompletions` を呼ぶ所は無い）。活動の ID を書くのは M3-7b

### `packages/db/src/drizzle/schema/index.ts`

`grammar-activity`・`grammar-section-progress` の export をファイル名の順に足す。

### migration

```bash
pnpm --filter api db:generate --name=add_grammar_progress
```

生成された SQL を読み、`grammar_activities` テーブル・`grammar_section_progress` テーブルの CREATE、`learning_path_completions` テーブルの `ADD COLUMN grammar_activity_id` と一意の索引だけが入っていることを確かめる（`learning_path_completions_activity_check` は M2-2r で外したので、`DROP CONSTRAINT`・`ADD CONSTRAINT` は入らない）。

### `packages/schema/src/api-schema/grammar-progress.ts`（新規）

```ts
import { z } from "zod"

import { GRAMMAR_KEY_MAX_LENGTH, GRAMMAR_SECTION_KEY_PATTERN } from "@repo/domain"

import { learningActivityRewardsSchema } from "./learning-activity"

const grammarSectionKeySchema = z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(new RegExp(GRAMMAR_SECTION_KEY_PATTERN))

export const grammarAnswerSchema = z.discriminatedUnion("type", [
  z.object({ choice_index: z.number().int(), type: z.literal("choice") }),
  z.object({ text: z.string().max(200), type: z.literal("fill_blank") }),
  z.object({ tokens: z.array(z.string().max(100)).min(1).max(50), type: z.literal("reorder") }),
])

export const grammarAnswerResultSchema = z.object({
  correct_answer: grammarAnswerSchema,
  explanation_ja: z.string(),
  is_correct: z.boolean(),
  mistake_ja: z.string(),
})

export const grammarSectionCompletionStateSchema = z.object({
  can_complete: z.boolean(),
  retry_exercise_keys: z.array(z.string()),
  unanswered_exercise_keys: z.array(z.string()),
})

export const getGrammarProgressResponseSchema = z.object({
  sections: z.array(
    z.object({
      completed_at: z.string().nullable(),
      correct_count: z.number().int().nullable(),
      exercise_count: z.number().int(),
      section_key: z.string(),
    }),
  ),
  tests: z.array(
    z.object({
      best_correct_count: z.number().int().nullable(),
      chapter_key: z.string(),
      completed_at: z.string().nullable(),
      exercise_count: z.number().int(),
      is_passed: z.boolean(),
      submission_count: z.number().int(),
    }),
  ),
})

export const getGrammarSectionProgressPathParamSchema = z.object({ section_key: grammarSectionKeySchema })

export const getGrammarSectionProgressResponseSchema = z.object({
  completed_at: z.string().nullable(),
  completion: grammarSectionCompletionStateSchema,
  exercises: z.array(
    z.object({
      answer_count: z.number().int(),
      exercise_key: z.string(),
      first_is_correct: z.boolean(),
      last_answer: grammarAnswerSchema,
      last_result: grammarAnswerResultSchema,
    }),
  ),
  section_key: z.string(),
})

export const answerGrammarExercisePathParamSchema = z.object({ section_key: grammarSectionKeySchema })

export const answerGrammarExerciseRequestSchema = z.object({
  active_seconds: z.number().int().min(0),
  answer: grammarAnswerSchema,
  client_activity_id: z.string().uuid(),
  exercise_key: z.string().min(1).max(GRAMMAR_KEY_MAX_LENGTH),
})

export const answerGrammarExerciseResponseSchema = z.object({
  completion: grammarSectionCompletionStateSchema,
  result: grammarAnswerResultSchema,
})

export const completeGrammarSectionPathParamSchema = z.object({ section_key: grammarSectionKeySchema })

export const completeGrammarSectionRequestSchema = z.object({
  active_seconds: z.number().int().min(0),
  client_activity_id: z.string().uuid(),
})

export const completeGrammarSectionResponseSchema = z.object({
  is_first_completion: z.boolean(),
  rewards: learningActivityRewardsSchema,
})
```

- packages/schema/CLAUDE.md のとおり、エンドポイントごとに `// ===` の区切りと `/** */` のスキーマの説明を付け、型を `z.infer` で作る（`GrammarAnswerResponse`・`GrammarAnswerResultResponse`・`GetGrammarProgressResponse`・`GetGrammarSectionProgressResponse`・`AnswerGrammarExerciseRequest`・`AnswerGrammarExerciseResponse`・`CompleteGrammarSectionRequest`・`CompleteGrammarSectionResponse`）
- パスのパラメータはエンドポイントごとに別のスキーマにする（共通にしない決まり）。`grammarSectionKeySchema` はファイルの中だけの部品
- `active_seconds` の `/** */` に「上限を超えてもサーバーが切り詰めるので 400 にしない」（単語帳と同じ）
- `fill_blank` の `text` の 200 文字・`reorder` の 50 語は、教材の決まり（穴埋めは数語、並べ替えは 1 文）より十分大きい入力の上限

### `apps/api/src/repository/grammar-progress-repository.ts`（新規）

```ts
import type { GrammarActivityAnswerValue, GrammarActivityKind, GrammarAnswer } from "@repo/domain"

import type { ReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type GrammarActivity = {
  id: number
  activeSeconds: number
  answer: GrammarActivityAnswerValue | null
  clientActivityId: string
  correctCount: number | null
  exerciseCount: number | null
  exerciseKey: string | null
  isCorrect: boolean | null
  kind: GrammarActivityKind
  sectionKey: string
  studyDate: string
  createdAt: Date
}

export type GrammarAnswerActivity = {
  id: number
  answer: GrammarAnswer
  exerciseKey: string
  isCorrect: boolean
  createdAt: Date
}

export type GrammarSectionProgress = {
  completedActivityId: number | null
  completedAt: Date | null
  completedStudyDate: string | null
  correctCount: number | null
  exerciseCount: number
  sectionKey: string
}

export type InsertGrammarActivityInput = Omit<GrammarActivity, "id"> & { userId: number }

export type MarkGrammarSectionCompletedInput = {
  activityId: number
  completedAt: Date
  completedStudyDate: string
  correctCount: number
  exerciseCount: number
  sectionKey: string
  userId: number
}

export type GrammarProgressReadOptions = ReadOptions & { tx?: TransactionContext }

export interface GrammarProgressRepository {
  countTestSubmissions(userId: number, options?: GrammarProgressReadOptions): Promise<{ sectionKey: string; submissionCount: number }[]>
  findActivityByClientId(userId: number, clientActivityId: string, tx: TransactionContext): Promise<GrammarActivity | null>
  findProgress(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress | null>
  findProgressList(userId: number, options?: GrammarProgressReadOptions): Promise<GrammarSectionProgress[]>
  findSectionAnswers(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarAnswerActivity[]>
  insertActivity(input: InsertGrammarActivityInput, tx: TransactionContext): Promise<GrammarActivity>
  insertProgressIfAbsent(input: { exerciseCount: number; sectionKey: string; userId: number }, tx: TransactionContext): Promise<void>
  lockUser(userId: number, tx: TransactionContext): Promise<boolean>
  markCompleted(input: MarkGrammarSectionCompletedInput, tx: TransactionContext): Promise<boolean>
}
```

`InsertGrammarActivityInput` は `createdAt` を含み、`insertActivity` は `created_at` カラムに渡された値を入れる（DB の `now()` に任せない。[設計方針](#設計方針)）。`InsertGrammarActivityInput` の上の `/** */` に「createdAt は呼び出し側の now。同じ活動で書くほかの時刻（completed_at）とそろえるため、DB の now() にしない」を書く。

メソッドの `/** */` に書くこと：`countTestSubmissions` に「`kind = 'test'` の行を section_key ごとに数える（行の無い章末テストは返さない）」、`findSectionAnswers` に「`kind = 'answer'` の行を id の順（答えた順）に。created_at はロックを取る前の now なので、同時に届いた答えでロックの順と逆になりうる。tx を渡すと同じトランザクションで入れた行も見える」、`insertProgressIfAbsent` に「行があれば何もしない」、`lockUser` に「users の行を FOR NO KEY UPDATE でロックする。行が無ければ false」、`markCompleted` に「completed_at が NULL の行だけを更新し、更新したら true。行が無ければ完了の状態で作る」。

### `apps/api/src/repository/drizzle/grammar-progress-repository.ts`（新規。主なメソッド）

```ts
export class DrizzleGrammarProgressRepository implements GrammarProgressRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findSectionAnswers(
    userId: number,
    sectionKey: string,
    options?: GrammarProgressReadOptions,
  ): Promise<GrammarAnswerActivity[]> {
    const rows = await this._resolveReader(options)
      .select({
        id: grammarActivities.id,
        answer: grammarActivities.answer,
        exerciseKey: grammarActivities.exerciseKey,
        isCorrect: grammarActivities.isCorrect,
        createdAt: grammarActivities.createdAt,
      })
      .from(grammarActivities)
      .where(
        and(
          eq(grammarActivities.userId, userId),
          eq(grammarActivities.sectionKey, sectionKey),
          eq(grammarActivities.kind, "answer"),
        ),
      )
      .orderBy(asc(grammarActivities.id))
    return rows.map((row) => ({
      id: row.id,
      answer: requireAnswerValue(row.answer, row.id),
      exerciseKey: requireValue(row.exerciseKey, "exercise_key", row.id),
      isCorrect: requireValue(row.isCorrect, "is_correct", row.id),
      createdAt: row.createdAt,
    }))
  }

  public async insertProgressIfAbsent(
    input: { exerciseCount: number; sectionKey: string; userId: number },
    tx: TransactionContext,
  ): Promise<void> {
    await resolveDrizzleClient(this._db, tx)
      .insert(grammarSectionProgress)
      .values(input)
      .onConflictDoNothing({ target: [grammarSectionProgress.userId, grammarSectionProgress.sectionKey] })
  }

  public async lockUser(userId: number, tx: TransactionContext): Promise<boolean> {
    const rows = await resolveDrizzleClient(this._db, tx)
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for("no key update")
    return rows.length > 0
  }

  public async markCompleted(input: MarkGrammarSectionCompletedInput, tx: TransactionContext): Promise<boolean> {
    const values = {
      completedActivityId: input.activityId,
      completedAt: input.completedAt,
      completedStudyDate: input.completedStudyDate,
      correctCount: input.correctCount,
      exerciseCount: input.exerciseCount,
    }
    const rows = await resolveDrizzleClient(this._db, tx)
      .insert(grammarSectionProgress)
      .values({ ...values, sectionKey: input.sectionKey, userId: input.userId })
      .onConflictDoUpdate({
        set: values,
        setWhere: isNull(grammarSectionProgress.completedAt),
        target: [grammarSectionProgress.userId, grammarSectionProgress.sectionKey],
      })
      .returning({ id: grammarSectionProgress.id })
    return rows.length > 0
  }

  private _resolveReader(options?: GrammarProgressReadOptions) {
    if (options?.tx) return resolveDrizzleClient(this._db, options.tx)
    return options?.fromPrimary ? this._db.$primary : this._db
  }
}
```

- `requireValue`・`requireAnswerValue` は CHECK（`grammar_activities_shape_check`）で必ずある列を非 NULL の型にする小さな関数（`learning-record-repository.ts` の `requireSubmittedValue` と同じ作り）。`requireAnswerValue` は `items` を持つ値（章末テスト）なら throw する
- `_resolveReader` は戻り値の型を書かない（`drizzle/learning-path-repository.ts` と同じ）。tx の分岐は `DrizzleClient | DrizzleTransaction` を返すので、`DrizzleClient["$primary"]` と書くと型が合わない
- `markCompleted` の `set` に `updatedAt` を書かない。`updated_at` カラムは `timestamps` の `$onUpdate` が `onConflictDoUpdate` の `set` にも入れる。`resolveDrizzleClient` は既存の Repository（`drizzle/vocabulary-repository.ts`）に合わせる。`onConflictDoUpdate` の `setWhere` が Drizzle の今の版に無ければ `where` を使う（版の書き方に合わせる）
- `countTestSubmissions` は `kind = 'test'` を `section_key` で `GROUP BY` する。`findProgressList` は `user_id` の全行（多くて数百）

### `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts`

interface に足す型とメソッド：

```ts
export type GrammarActivityFacts = {
  activityId: number
  completedCorrectCount: number | null
  kind: GrammarActivityKind
  sectionKey: string
  studyDate: string
  createdAt: Date
}

findGrammarActivityFacts(userId: number, clientActivityId: string, options?: ReadOptions): Promise<GrammarActivityFacts | null>
```

`completedCorrectCount` の `/** */` に「この活動が節を完了させたとき（grammar_section_progress.completed_activity_id がこの活動）だけ、その節の 1 回目の正解の数。ほかは null」。

drizzle の実装で変えるもの：

| メソッド | 足すもの |
| --- | --- |
| `findStudyDates` | `grammar_activities` テーブルの `study_date` の `selectDistinct` を 3 つめに並べ、和集合に入れる（M2-9 が `tx` を受ける形にしていれば、その形のまま） |
| `hasActivityBefore` | `grammar_activities` テーブルの `kind IN ('complete', 'test')` で、`study_date` が同じ日・`created_at < before` の行（`limit(1)`） |
| `summarizeByDate` | `grammar_activities` テーブルを `study_date` ごとに `sum(active_seconds)` し、日の `studySeconds` に足す（挑戦の `Object.assign` の後に足す。文法だけの日も行を作る） |
| `summarizeTotals` | `grammar_activities` テーブルの `sum(active_seconds)` を `studySeconds` に足す |
| `countXpActivities` | 下のクエリで `grammarSections` を返す |
| `findGrammarActivityFacts`（新規） | `grammar_activities` テーブルを `(user_id, client_activity_id)` で引き、`grammar_section_progress` テーブルを `user_id` カラム・`section_key` カラム・`completed_activity_id` カラムで LEFT JOIN して `correct_count` を返す（下のコード） |

```ts
  public async findGrammarActivityFacts(
    userId: number,
    clientActivityId: string,
    options?: ReadOptions,
  ): Promise<GrammarActivityFacts | null> {
    const [row] = await this._resolveReader(options)
      .select({
        activityId: grammarActivities.id,
        completedCorrectCount: grammarSectionProgress.correctCount,
        kind: grammarActivities.kind,
        sectionKey: grammarActivities.sectionKey,
        studyDate: grammarActivities.studyDate,
        createdAt: grammarActivities.createdAt,
      })
      .from(grammarActivities)
      .leftJoin(
        grammarSectionProgress,
        and(
          eq(grammarSectionProgress.userId, grammarActivities.userId),
          eq(grammarSectionProgress.sectionKey, grammarActivities.sectionKey),
          eq(grammarSectionProgress.completedActivityId, grammarActivities.id),
          notLike(grammarSectionProgress.sectionKey, `%.${GRAMMAR_TEST_SECTION_NAME}`),
        ),
      )
      .where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.clientActivityId, clientActivityId)))
    return row ?? null
  }
```

- 結ぶ条件に `user_id` カラムと `section_key` カラムを入れ、一意の索引（`grammar_section_progress_user_id_section_key_key`）で 1 行を引く。`completed_activity_id` カラムだけでは索引が無く、`grammar_section_progress` テーブルを全件読む
- 章末テストの行（`{章のキー}.test`）は結ぶ条件で外す。章末テストの `correct_count` カラムは最高点で、節の 1 回目の正解の数と意味が違うため（章末テストの XP は M3-10 の `findGrammarTestSubmissionFacts` で求める）

```ts
const sumGrammarSeconds = sql<number>`coalesce(sum(${grammarActivities.activeSeconds}), 0)`.mapWith(Number)

const buildCompletedGrammarSectionCondition = (userId: number, range?: { from: string; to: string }) =>
  and(
    eq(grammarSectionProgress.userId, userId),
    isNotNull(grammarSectionProgress.completedAt),
    notLike(grammarSectionProgress.sectionKey, `%.${GRAMMAR_TEST_SECTION_NAME}`),
    range ? gte(grammarSectionProgress.completedStudyDate, range.from) : undefined,
    range ? lte(grammarSectionProgress.completedStudyDate, range.to) : undefined,
  )
```

```ts
      reader
        .select({
          completedCount: count(),
          firstCorrectCount: sql<number>`coalesce(sum(${grammarSectionProgress.correctCount}), 0)`.mapWith(Number),
        })
        .from(grammarSectionProgress)
        .where(buildCompletedGrammarSectionCondition(userId, range)),
```

- `countXpActivities` は今の 2 本（挑戦・単語帳）に 3 本目を `Promise.all` で並べ、`grammarSections: { completedCount, firstCorrectCount }` を返す
- 章末テストの行（`{章}.test`）は `NOT LIKE '%.test'` で外す（節の名前に `test` は使えない決まり。M3-1 の検査）。章末テストの XP は M3-10 で別に数える
- `notLike` は今 `@repo/db` から re-export されていないので、`packages/db/src/index.ts` の演算子の re-export に名前の順（`notInArray` の後）で足す（app は `drizzle-orm` を直接 import しない決まりで、足りない演算子はそこに足すと書いてある）
- `range` は study_date の文字列で比べる。`completed_at` をタイムゾーンの日付に変える SQL を書かない（D30）
- interface の説明を、文法の活動を足した形に直す：`LearningRecordRepository` の上の `/** */`（数えるものと集計の元のテーブルに文法の活動〈`grammar_activities`〉を足す）、`findStudyDates`（挑戦を提出した日・単語帳で答えた日・文法の活動の日）、`hasActivityBefore`（提出〈submitted_at〉・単語帳の答え〈created_at〉に、文法の節の完了と章末テストの採点〈created_at。答えは比べない〉を足す）、`summarizeByDate`（学習した日に文法だけの日を含む）、`summarizeTotals`（studySeconds は単語帳と文法の秒数を含み、他は挑戦だけ）。`DailyStudySummary` の上の説明（学習した日）と `studySeconds` の説明にも文法の活動を足す

### `apps/api/src/service/learning-activity-service.ts`（足す）

```ts
export type LearningActivity =
  | { attemptId: number; kind: "reading_submission" }
  | { clientActivityId: string; kind: "grammar_section_completion" }
  | { clientReviewId: string; kind: "vocabulary_review" }
```

```ts
const findGrammarActivityOccurrence = async (
  userId: number,
  clientActivityId: string,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  const facts = await repo.learningRecordRepository.findGrammarActivityFacts(userId, clientActivityId, PRIMARY_READ)
  if (!facts) return null
  return {
    occurredAt: facts.createdAt,
    studyDate: facts.studyDate,
    xp: facts.completedCorrectCount === null
      ? createEmptyXpAward()
      : calculateGrammarSectionXp({ firstCorrectCount: facts.completedCorrectCount }),
  }
}
```

- `findActivityOccurrence` の分岐に `grammar_section_completion` を足し、上の関数を呼ぶ。`grammar_answer`（救済のための値。確認問題の答えの返事は報酬を含まない）は、M2-9 が先に入っていれば同じ関数で足し、M3-2 が先なら M2-9 が足す（使う所もテストも無い分岐を残さない。D82 (2) (d)）。`grammar_section_completion` で活動が無ければ、読解の提出と同じく 404（`notFoundError("Grammar activity not found")`）
- 報酬の `path.completedTiles` は空の配列のまま（`getLearningActivityRewards` は M2-2r の形）。パスの処理は足さない。文法の活動で埋めたマスを報酬に入れるのは M3-7b の `getGrammarPathActivityRewards`（`recordLearningActivity` と、埋めたマスを活動で引く処理は M2-2r で消えている。D79）
- `getLearningActivityRewards` の上の `/** */` の「読解の提出と単語帳の答えは学習パスのマスを埋めないので、path.completedTiles はいつも空」を「読解の提出・単語帳の答え・文法の活動は学習パスのマスを埋めないので、path.completedTiles はいつも空」に直す
- `packages/schema/src/api-schema/learning-activity.ts` の区切りのコメント「学習を 1 つ終えたときの報酬（読解の結果・単語帳の答えに含める）」を「（読解の結果・単語帳の答え・文法の節の完了に含める）」に直す（確認問題の答えの返事は報酬を含まない）
- `hasActivityBefore` は文法の `complete`・`test` だけを比べるので、節の完了がその日の最初の「完了」なら `isFirstOfDay` が真になる（答えだけをした後でも）

### `apps/api/src/service/grammar-progress-service.ts`（新規）

```ts
type GrammarProgressRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
  transactionRunner: TransactionRunner
  userRepository: UserRepository
}

export type GrammarAnswerView = {
  completion: GrammarSectionCompletion
  exercise: GrammarCatalogExercise
  isCorrect: boolean
}

const isSameAnswerActivity = (activity: GrammarActivity, sectionKey: string, exerciseKey: string): boolean =>
  activity.kind === "answer" && activity.sectionKey === sectionKey && activity.exerciseKey === exerciseKey

export const answerGrammarExercise = async (
  userId: number,
  sectionKey: string,
  input: { activeSeconds: number; answer: GrammarAnswer; clientActivityId: string; exerciseKey: string },
  repo: GrammarProgressRepo,
  deps: { now: Date },
): Promise<Result<GrammarAnswerView>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const exercise = section.exercises.find((candidate) => candidate.key === input.exerciseKey)
  if (!exercise) return err(notFoundError("Grammar exercise not found"))
  const graded = gradeGrammarAnswer(exercise, input.answer)
  if (graded.kind === "invalid") return err(badRequestError("Answer does not match the exercise"))

  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)
  const exerciseKeys = section.exercises.map((candidate) => candidate.key)

  return repo.transactionRunner.run(async (tx): Promise<Result<GrammarAnswerView>> => {
    const isLocked = await repo.grammarProgressRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const existing = await repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx)
    if (existing && !isSameAnswerActivity(existing, sectionKey, input.exerciseKey)) {
      return err(conflictError("Client activity id is already used"))
    }
    if (!existing) {
      await repo.grammarProgressRepository.insertActivity(
        {
          activeSeconds: Math.min(input.activeSeconds, GRAMMAR_MAX_ACTIVITY_SECONDS),
          answer: input.answer,
          clientActivityId: input.clientActivityId,
          correctCount: null,
          exerciseCount: null,
          exerciseKey: input.exerciseKey,
          isCorrect: graded.isCorrect,
          kind: "answer",
          sectionKey,
          studyDate: today,
          userId,
          createdAt: deps.now,
        },
        tx,
      )
      await repo.grammarProgressRepository.insertProgressIfAbsent({ exerciseCount: exerciseKeys.length, sectionKey, userId }, tx)
    }

    const answers = await repo.grammarProgressRepository.findSectionAnswers(userId, sectionKey, { tx })
    return ok({
      completion: resolveGrammarSectionCompletion({ answers, exerciseKeys }),
      exercise,
      isCorrect: existing?.isCorrect ?? graded.isCorrect,
    })
  })
}
```

```ts
export const completeGrammarSection = async (
  userId: number,
  sectionKey: string,
  input: { activeSeconds: number; clientActivityId: string },
  repo: GrammarProgressRepo,
  deps: { now: Date },
): Promise<Result<{ isFirstCompletion: boolean }>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)
  const exerciseKeys = section.exercises.map((exercise) => exercise.key)

  return repo.transactionRunner.run(async (tx): Promise<Result<{ isFirstCompletion: boolean }>> => {
    const isLocked = await repo.grammarProgressRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const existing = await repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx)
    if (existing) {
      if (existing.kind !== "complete" || existing.sectionKey !== sectionKey) return err(conflictError("Client activity id is already used"))
      const progress = await repo.grammarProgressRepository.findProgress(userId, sectionKey, { tx })
      return ok({ isFirstCompletion: progress?.completedActivityId === existing.id })
    }

    const [progress, answers] = await Promise.all([
      repo.grammarProgressRepository.findProgress(userId, sectionKey, { tx }),
      repo.grammarProgressRepository.findSectionAnswers(userId, sectionKey, { tx }),
    ])
    const isAlreadyCompleted = progress !== null && progress.completedAt !== null
    const completion = resolveGrammarSectionCompletion({ answers, exerciseKeys })
    if (!isAlreadyCompleted && !completion.canComplete) return err(conflictError("Grammar section is not ready to complete"))

    const activity = await repo.grammarProgressRepository.insertActivity(
      {
        activeSeconds: Math.min(input.activeSeconds, GRAMMAR_MAX_ACTIVITY_SECONDS),
        answer: null,
        clientActivityId: input.clientActivityId,
        correctCount: null,
        exerciseCount: null,
        exerciseKey: null,
        isCorrect: null,
        kind: "complete",
        sectionKey,
        studyDate: today,
        userId,
        createdAt: deps.now,
      },
      tx,
    )
    const isFirstCompletion = !isAlreadyCompleted && await repo.grammarProgressRepository.markCompleted(
      {
        activityId: activity.id,
        completedAt: deps.now,
        completedStudyDate: today,
        correctCount: completion.firstCorrectCount,
        exerciseCount: exerciseKeys.length,
        sectionKey,
        userId,
      },
      tx,
    )
    return ok({ isFirstCompletion })
  })
}
```

- `getGrammarSectionProgress(userId, sectionKey, repo)`：節が無ければ 404。進みの行と答え（primary から。答えた直後に開くため）を読み、今の中身の設問の順に、答えのある設問だけを `{ answerCount, exercise, firstIsCorrect, lastAnswer, lastIsCorrect }` にする（`exercise` は今の中身の設問、`lastIsCorrect` は最後の答えの記録した `is_correct`。`last_result` の正しい答え・解説は mapper の `convertGrammarAnswerResultToResponse(item.exercise, item.lastIsCorrect)` が作る）。`completion` と `completedAt` を足して返す
- `getGrammarProgress(userId, repo)`：`findProgressList` と `countTestSubmissions` を読み、`getCatalog()` の見える節・章末テストのキーにある行だけを、節（`sections`）と章末テスト（`tests`。`isGrammarTestKey` で分ける）に分ける。章末テストの `is_passed` は `isGrammarTestPassed({ correctCount: bestCorrectCount, exerciseCount })`（行が無い・未採点なら false）
- 関数の上の `/** */` に書くこと：`answerGrammarExercise` に「同じ client_activity_id の再送は、記録した正誤と今の中身の設問を返す（1 回目と同じ返事になる）。users の行のロックで同じユーザーの答え・完了を直列にする」、`completeGrammarSection` に「完了済みの節は条件を見ずに活動（学習時間）だけ記録し、is_first_completion は false。条件を満たさない初めての完了は何も記録せず 409」
- 救済（M2-9）：M2-9 が先に入っていれば、答えでは `insertProgressIfAbsent` の後、完了では `markCompleted` の後に、同じトランザクションの中で M2-9 の救済の共通の処理を呼び、その処理が使う Repository を `GrammarProgressRepo` に足す。M3-2 が先なら M2-9 が足す（D79 (3)）
- パスのマスは埋めず、パスのイベント（M2-8）も送らない。節の完了のトランザクションに `recordGrammarPathActivity` を足すのは M3-7b（イベントもそちらの側。D79）
- `GrammarCatalogExercise` は M3-9 の `GrammarContentRepository` が返す設問の型（`@repo/grammar-content` の設問）
- service は採点（正誤）と設問を返し、正しい答え・解説・よくある間違いのレスポンスは作らない。設問と正誤からレスポンスを作るのは mapper の `convertGrammarAnswerResultToResponse` で、答え・節の状態の取得と M3-10 の章末テストの結果が同じ関数を使う

### Controller（`apps/api/src/controller/grammar-progress/`）

| ファイル | クラス | 中身 |
| --- | --- | --- |
| `list.ts` | `GrammarProgressListController` | `getGrammarProgress` → `getGrammarProgressResponseSchema` |
| `section.ts` | `GrammarSectionProgressController` | `getGrammarSectionProgressPathParamSchema` → `getGrammarSectionProgress` |
| `answer.ts` | `GrammarAnswerController` | パスと body を検証 → `answerGrammarExercise` → `answerGrammarExerciseResponseSchema` |
| `complete.ts` | `GrammarCompleteController` | パスと body を検証 → `completeGrammarSection` → `getLearningActivityRewards({ clientActivityId, kind: "grammar_section_completion" })` → `completeGrammarSectionResponseSchema` |
| `mapper.ts` | ― | `convertGrammarAnswerToResponse`（`choiceIndex` → `choice_index`）・`convertGrammarAnswerFromRequest`・`convertGrammarAnswerResultToResponse`（設問と正誤から正しい答え・解説・よくある間違い）・`convertGrammarCompletionToResponse`。どれも export する（M3-10 の章末テストの mapper も使う） |

```ts
export const convertGrammarAnswerResultToResponse = (
  exercise: GrammarCatalogExercise,
  isCorrect: boolean,
): GrammarAnswerResultResponse => ({
  correct_answer: convertGrammarAnswerToResponse(findGrammarCorrectAnswer(exercise)),
  explanation_ja: exercise.explanationJa,
  is_correct: isCorrect,
  mistake_ja: exercise.mistakeJa,
})
```

```ts
    const response = parseResponse(answerGrammarExerciseResponseSchema, {
      completion: convertGrammarCompletionToResponse(result.value.completion),
      result: convertGrammarAnswerResultToResponse(result.value.exercise, result.value.isCorrect),
    })
```

- 上は `answer.ts` の返事。`section.ts` は `last_result` に `convertGrammarAnswerResultToResponse(item.exercise, item.lastIsCorrect)`、`exercise_key` に `item.exercise.key` を入れる

```ts
export class GrammarCompleteController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(completeGrammarSectionPathParamSchema, req.params)
    const data = parseRequest(completeGrammarSectionRequestSchema, req.body)
    const now = new Date()

    const result = await service.grammarProgress.completeGrammarSection(
      req.userId!,
      params.section_key,
      { activeSeconds: data.active_seconds, clientActivityId: data.client_activity_id },
      this._buildRepo(),
      { now },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { clientActivityId: data.client_activity_id, kind: "grammar_section_completion" },
      {
        learningRecordRepository: this._learningRecordRepository,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(completeGrammarSectionResponseSchema, {
      is_first_completion: result.value.isFirstCompletion,
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
    })
    return res.status(200).json(response)
  }
}
```

- `_buildRepo()` は service に渡す repo のオブジェクトを作る private メソッド（`answer.ts` と同じ形）。constructor の引数は名前の順
- `getLearningActivityRewards` に渡す repo の型は M2-2r の後の形（`learningRecordRepository`・`userRepository`）。M2-9 が先に入っていれば、救済の共通の処理と報酬が使う Repository（`streakRescueRepository` など。名前は M2-9 の実装に合わせる）を constructor に足し、`_buildRepo()` と報酬の repo に入れる
- `LearningPathRepository` はまだ受けない。節の完了の Controller に足して報酬を `getGrammarPathActivityRewards` に替えるのは M3-7b（確認問題の答えの Controller には M3-7b の後も渡さない。D79 (2)）

### `apps/api/src/routes/grammar-progress-router.ts`（新規）

```ts
type GrammarProgressRouterControllers = {
  answer?: GrammarAnswerController
  complete?: GrammarCompleteController
  list?: GrammarProgressListController
  section?: GrammarSectionProgressController
}

export const grammarProgressRouter = (controllers: GrammarProgressRouterControllers): Router => {
  const router = Router()

  if (controllers.list) {
    const controller = controllers.list
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.section) {
    const controller = controllers.section
    router.get("/sections/:section_key", async (req, res) => controller.execute(req, res))
  }

  if (controllers.answer) {
    const controller = controllers.answer
    router.post("/sections/:section_key/answers", async (req, res) => controller.execute(req, res))
  }

  if (controllers.complete) {
    const controller = controllers.complete
    router.post("/sections/:section_key/complete", async (req, res) => controller.execute(req, res))
  }

  return router
}
```

関数の上の `/** */` は今の routers と同じく「認証必須（PUBLIC_PATHS に入れない）」。M3-10 が `tests/:chapter_key` の 2 つをここに足す。

### `apps/api/src/index.ts`

- `const grammarProgressRepository = new DrizzleGrammarProgressRepository(db)` を Repository の並びに足す
- 4 つの Controller を作り、`app.use("/api/grammar-progress", grammarProgressRouter({ answer, complete, list, section }))` を `/api/grammar`（M3-9）の後に足す
- `GrammarContentRepository` は M3-9 で作ったもの（起動時に 1 回カタログを読む）を渡す

## 動作確認

### テスト

#### `packages/domain/test/rules/grammar.test.ts`（足す）

```ts
describe("gradeGrammarAnswer", () => {
  const choice = { answer: 1, choices: ["throws", "is thrown", "is throwing", "has thrown"], type: "choice" } as const
  const reorder = {
    answers: [["This", "setting", "is", "ignored", "in", "production."]],
    tokens: ["is", "in", "ignored", "This", "production.", "setting"],
    type: "reorder",
  } as const
  const fillBlank = { accepted: ["is called", "gets called"], type: "fill_blank" } as const

  describe("正常系", () => {
    it("4 択は番号が一致すれば正解", () => {
      expect(gradeGrammarAnswer(choice, { choiceIndex: 1, type: "choice" })).toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(choice, { choiceIndex: 0, type: "choice" })).toEqual({ isCorrect: false, kind: "graded" })
    })

    it("並べ替えは語の並びが正解のどれかと一致すれば正解", () => {
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in", "production."], type: "reorder" }))
        .toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "in", "is", "ignored", "production."], type: "reorder" }))
        .toEqual({ isCorrect: false, kind: "graded" })
    })

    it("穴埋めは空白・大文字・アポストロフィ・末尾のピリオドをならして比べる", () => {
      expect(gradeGrammarAnswer(fillBlank, { text: "  Is　Called. ", type: "fill_blank" })).toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer({ accepted: ["isn't"], type: "fill_blank" }, { text: "isn’t", type: "fill_blank" }))
        .toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(fillBlank, { text: "called", type: "fill_blank" })).toEqual({ isCorrect: false, kind: "graded" })
    })
  })

  describe("異常系", () => {
    it("形式が設問と違えば invalid", () => {
      expect(gradeGrammarAnswer(choice, { text: "is thrown", type: "fill_blank" })).toEqual({ kind: "invalid", reason: "type_mismatch" })
    })

    it("4 択の番号が範囲外・整数でなければ invalid", () => {
      expect(gradeGrammarAnswer(choice, { choiceIndex: 4, type: "choice" })).toEqual({ kind: "invalid", reason: "choice_out_of_range" })
      expect(gradeGrammarAnswer(choice, { choiceIndex: -1, type: "choice" })).toEqual({ kind: "invalid", reason: "choice_out_of_range" })
    })

    it("並べ替えの語が設問の語の並べ替えでなければ invalid", () => {
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in", "production"], type: "reorder" }))
        .toEqual({ kind: "invalid", reason: "not_permutation" })
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in"], type: "reorder" }))
        .toEqual({ kind: "invalid", reason: "not_permutation" })
    })
  })
})
```

ほかに書くテスト：

| 対象 | ケース |
| --- | --- |
| `normalizeGrammarAnswerText` | 前後の空白、連続の空白、全角の空白、タブと改行、`’` と `‘`、末尾のピリオド 1 つ（2 つ目は残す）、大文字、空文字 |
| `gradeGrammarAnswer`（並べ替え） | 同じ語が 2 つある設問で、同じ語を入れ替えても正解、正解の並びが 2 つある設問でどちらも正解 |
| `findGrammarCorrectAnswer` | 3 形式で最初の候補 |
| `resolveGrammarSectionCompletion` | 何も答えていない（全部未回答・完了できない）、全問 1 回目で正解（完了できる・`firstCorrectCount` = 全部）、1 回目に間違え 2 回目を答えていない（解き直し）、2 回目も間違い（完了できる）、2 回目に正解（完了できる・`firstCorrectCount` に入らない）、今の中身に無い設問の答え（数えない）、中身に足された設問（未回答） |
| `isGrammarTestPassed` | 7 / 10（合格）、6 / 10（不合格）、7 / 9（合格）、6 / 9（不合格）、0 問（不合格） |
| `calculateGrammarSectionXp`・`calculateXpTotal` | 正解 0 問（内訳が 1 行）、正解 2 問（5 + 4）、`grammarSections` を足した合計 |

#### `apps/api/test/service/grammar-progress-service/`（新規、ユニット）

Repository は `vi.fn()` で mock。中身は M3-9 が作った fixture を使い、この step でテスト用のカタログを作らない。

- `test/fixture/grammar-content-repository-mock.ts` の `createMockGrammarContentRepository()`：既定の `getCatalog` は公開した章（`alpha`）だけを返し、`findSection`・`findTest` は null（そのまま「節が無い（404）」に使える）
- `test/fixture/grammar-catalog.ts` の `buildGrammarCatalogFixture()`：節 `alpha.one` の設問は `alpha-choice`（4 択・正解 0）・`alpha-reorder`・`alpha-fill`。章 `alpha` は公開、`beta`・`gamma` は下書き。答え・完了・節の状態のテストは `findSection` に `alpha.one` を `mockResolvedValue` で返す

| ファイル | 正常系 | 異常系 |
| --- | --- | --- |
| `answerGrammarExercise.test.ts` | 正解・不正解で `insertActivity` に `is_correct` と `createdAt`（`deps.now`）が入る、`insertProgressIfAbsent` が 1 回（M2-9 が先に入っていれば救済の共通の処理も 1 回）、同じ `client_activity_id` の再送で `insertActivity` を呼ばず記録の `is_correct` を返す、`active_seconds` が 1,801 なら 1,800 で入る、返事の `completion` と `exercise`（答えた設問） | 節が無い（404）、設問が無い（404）、形式違い（400）、ユーザーが無い（401）、同じ `client_activity_id` が別の設問（409） |
| `completeGrammarSection.test.ts` | 条件を満たして初めて完了（`insertActivity` の `createdAt` と `markCompleted` の `completedAt` が `deps.now`、`markCompleted` に 1 回目の正解の数、`is_first_completion: true`）、完了済みの節（条件を見ず活動だけ・`false`）、再送（1 回目と同じ） | 未回答がある（409、`insertActivity` を呼ばない）、解き直しがある（409）、節が無い（404） |
| `getGrammarSectionProgress.test.ts` | 答えた設問だけを中身の順に、最後の答えと記録した正誤（`lastIsCorrect`）、中身から消えた設問の答えは返さない、何も答えていない | 節が無い（404） |
| `getGrammarProgress.test.ts` | 節と章末テストに分ける、見えない節（下書き・消えた）の行を返さない、`is_passed` | ― |

#### `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts`（足す）

- `grammar_section_completion` で、この活動が完了させたら `grammar_section_completed` と `grammar_section_correct_answers` の内訳、完了済みの節の 2 回目の完了なら `earned: 0`
- 活動が無い `grammar_section_completion` は 404
- `isFirstOfDay`：その日に答えだけをした後の最初の完了は真、同じ日の 2 回目の完了は偽

#### `apps/api/test/repository/grammar-progress-repository.test.ts`（新規、実 DB）

| ケース | 確かめること |
| --- | --- |
| `insertActivity` | 3 つの `kind` で入る。`created_at` カラムが渡した `createdAt`。`(user_id, client_activity_id)` が重なると一意の索引で落ちる。CHECK（`answer` に `is_correct` が無い・`complete` に `answer` がある）で落ちる |
| `findSectionAnswers` | `id` の順（`created_at` カラムが `id` と逆の 2 行でも `id` の順）、ほかの節・ほかのユーザー・`complete` の行を含まない、`tx` で入れたまだコミットしていない行が見える |
| `insertProgressIfAbsent` | 2 回呼んでも 1 行 |
| `markCompleted` | 途中の行を完了にする、完了済みの行は変えず false、行が無ければ完了の状態で作る |
| `lockUser` | 有るユーザーで true、無いユーザーで false |
| `countTestSubmissions` | `kind = 'test'` の行を章末テストごとに数える |

#### `apps/api/test/repository/learning-record-repository.test.ts`（足す）

| メソッド | ケース |
| --- | --- |
| `findStudyDates` | 文法の答えだけの日が入る、挑戦と同じ日は 1 つ |
| `hasActivityBefore` | 同じ日の前の `complete` で真、前の `answer` だけなら偽、`created_at` ちょうどは含めない |
| `summarizeByDate` | 文法だけの日に行ができ `studySeconds` が文法の秒数、挑戦と単語帳と文法の秒数の和 |
| `summarizeTotals` | `studySeconds` に文法の秒数 |
| `countXpActivities` | 完了した節の数と 1 回目の正解の合計、途中の節と章末テストの行（`{章}.test`）を数えない、`range` の境目（`completed_study_date` が `from` と `to` ちょうど） |
| `findGrammarActivityFacts` | 完了させた活動は `completedCorrectCount` あり、2 回目の完了・答えは null、章末テストの採点（`{章}.test` の行を完了させた活動）は `completedCorrectCount` が null、ほかのユーザーの ID は null |

#### `apps/api/test/controller/grammar-progress/`（新規、インテグレーション）

| ファイル | エンドポイント | 正常系 | 異常系 |
| --- | --- | --- | --- |
| `answer.test.ts` | `POST .../answers` | 200（`result` の `correct_answer`・`explanation_ja`・`mistake_ja` が fixture の値）、2 回送っても `grammar_activities` テーブルの行が 1 つ（E4） | 401（トークンなし）、400（キーの形・答えの形・形式違い）、404（存在しない節・下書きの節 `beta.one`・存在しない設問） |
| `complete.test.ts` | `POST .../complete` | 200、`rewards.xp`、2 回送っても `completed_at` が変わらず XP が 1 回分（E4） | 409（未回答）、404 |
| `section.test.ts` | `GET .../sections/:section_key` | 答えた設問だけ（答えていない設問の正解・解説を返さない） | 404 |
| `list.test.ts` | `GET /api/grammar-progress` | 節の行 | 401 |
| `test/controller/user/stats.test.ts`（足す） | `GET /api/user/stats` | 文法の節を完了した日が `streak.recent_days` に入り、`xp.total` に節の XP が入る | ― |

- `grammar-progress/` の 4 つのファイル名は M3-7b が `complete.test.ts` に足し、M3-10 が `test-submit.test.ts`・`test-get.test.ts` を並べるので、この名前にする
- テスト用のカタログは、`index.ts` と同じく Controller に渡す（Controller インテグレーションテストは実装クラスを import してよい）。`new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false })`（`test/controller/grammar/app.ts` と同じ）で、節 `alpha.one` に答える

#### cascade とアカウントの削除

- `test/controller/user-owned-data.ts` の `USER_OWNED_TABLES` に `grammar_activities`・`grammar_section_progress` を足す（seed は答えを 1 行・進みを 1 行）
- `test/repository/user-delete-cascade.test.ts` の期待のテーブルの一覧に 2 つを足す

### コマンド

```bash
pnpm --filter @repo/domain test
pnpm --filter "api^..." build
pnpm --filter api db:generate --name=add_grammar_progress
pnpm --filter api db:migrate
TEST_DB_NAME=tech-english_l_test TEST_REDIS_DB=9 pnpm --filter api test test/service/grammar-progress-service test/repository/grammar-progress-repository test/repository/learning-record-repository test/controller/grammar-progress test/controller/user/stats
pnpm typecheck
```

- build は api が依存する package をまとめて build する（`apps/api/CLAUDE.md`）。`@repo/domain`・`@repo/db`・`@repo/api-schema` に加え、api が起動時に読む `@repo/grammar-content` の dist（`catalog.json`）が要る

E5：空の DB（`dropdb` してから `db:migrate`）と seed 済みの DB（今の dev の DB に `db:migrate`）の両方で流れることを PR に載せる。

### D3 のシナリオ

alice（Free、seed のまま。`id` は `pnpm --filter api db:studio` などで確かめる）。`TOKEN=$(pnpm --silent --filter api issue-test-token <aliceのid> | jq -r .access)`。ローカルの api は下書きを返す（`GRAMMAR_SHOW_DRAFTS` 無し・`NODE_ENV` が production でない）。

| シナリオ | 手順 | 結果 |
| --- | --- | --- |
| 正常（不正解 → 解き直し → 完了） | `passive-voice.basics` の `error-thrown` に正解でない番号（カタログで確かめる。教材の取り込み〈M3-C0〉で 4 択の正解の位置が変わる）、`setting-ignored` に正解、`handler-called` に `text: "is called"`、`error-thrown` にもう一度同じ番号、`complete` | 1 回目は `is_correct: false` と `retry_exercise_keys: ["error-thrown"]`。最後の答えで `can_complete: true`。完了は `is_first_completion: true`・`xp.earned: 9`（5 + 正解 2 問 × 2） |
| 冪等 | 同じ body（同じ `client_activity_id`）で answers と complete を 2 回ずつ | 同じ返事。`grammar_activities` テーブルの行が増えない。`GET /api/user/stats` の `xp.total` が 9 だけ増えている |
| 境界（完了の条件） | 1 問だけ答えて `complete` | 409。`grammar_activities` テーブルに `complete` の行が無い |
| 境界（復習） | 完了済みの節で、別の `client_activity_id` の `complete` | `is_first_completion: false`・`xp.earned: 0`、`complete` の行が増える |
| 学習記録 | 今日ほかに何もしていない状態で上の正常を行い、`GET /api/user/stats` と `GET /api/user/calendar` | `streak.recent_days` の今日が `has_studied: true`、カレンダーの今日の `study_seconds` に文法の秒数 |
| エラー | `sections/passive-voice.nope/answers`、`sections/Passive.Voice/answers`、`answer` に `type: "reorder"` を送る | 404、400、400 |
| 本番の下書き | api を `GRAMMAR_SHOW_DRAFTS=false` で起動し、下書きの節に答える | 404 |

データの戻し方：`DELETE FROM grammar_activities WHERE user_id = <alice>; DELETE FROM grammar_section_progress WHERE user_id = <alice>;`（または `pnpm --filter api db:seed` のやり直し）。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 正解・不正解・同じ答えの再送（冪等）・存在しない節のテスト（ロードマップ） | `answerGrammarExercise.test.ts`・`completeGrammarSection.test.ts`・controller のテスト |
| 文法の節を完了した日が学習カレンダーと連続日数に数えられる（ロードマップ） | `learning-record-repository.test.ts` の `findStudyDates`・`summarizeByDate`、controller の `GET /api/user/stats`、D3 の「学習記録」 |
| ★ 採点・ならし・完了の判定・合格・XP の全分岐（E3） | `packages/domain/test/rules/grammar.test.ts`・`xp.test.ts` |
| ★ 同じ答え・同じ完了を 2 回送っても 1 回分（E4） | controller のテストと D3 の「冪等」 |
| ★ migration が空の DB と seed 済みの DB で流れる（E5） | 手元の結果を PR に |
| ★ 正解・解説が答える前に返らない | `getGrammarSectionProgress.test.ts`（答えていない設問を返さない）・`section.test.ts` |
| ★ アカウントの削除で 2 つのテーブルの行も消える | cascade のテストと `delete.test.ts` |
| ★ mobile の型チェックが通る（B7。既存のレスポンスは項目を足すだけ） | `pnpm typecheck` |

## 次の step での利用

- **M3-10（章末テストの API）**：この step の `grammar_activities` テーブル（`kind = 'test'`）と `grammar_section_progress` テーブル（`{章}.test`、`correct_count` は最高点）に書く。`GET /api/grammar-progress` の `tests` が埋まる。`LearningActivity` に `grammar_test_submission`、`XP_RULES.grammarTestCompleted` と `grammarTests` を足す。router に `tests/:chapter_key` を足す。採点の結果の正しい答え・解説は、この step の mapper の `convertGrammarAnswerResultToResponse(exercise, isCorrect)` で作る
- **M3-7b（文法の活動でマスを埋める）**：`completeGrammarSection` のトランザクションの最後（`markCompleted` の後）に `recordGrammarPathActivity` を足し、現在地が完了した節のマスなら `learning_path_completions` テーブルの `grammar_activity_id` カラムに活動の ID を入れて埋める。Controller の報酬を `getGrammarPathActivityRewards` に替え、`path.completed_tiles` に文法のマスが入る。棚で先に完了した節は `grammar_section_progress` テーブルの `completed_at` カラムで判定し、そのマスが現在地に来た後の文法の活動（節の完了・章末テストの採点）で続けて埋める。続けて埋めたマスは、この step の `insertActivity` が `created_at` カラムに入れたアプリの now で引く。確認問題の答え（`answerGrammarExercise`）はマスを埋めない
- **M2-9（救済）**：M3-2 が先に入っていれば、答えと完了のトランザクションに救済の共通の処理の呼び出しを足す（D79 (3)）
- **M3-3・M3-5（web）**：`GET /api/grammar-progress` で一覧と目次の印、`GET .../sections/:section_key` で再読み込みの後の状態、`answers`・`complete` で確認問題と完了の区画
- **M6-4・M6-5**：完了した章の数、カレンダーの日の内訳と学習履歴に文法（`grammar_activities` テーブルの `kind = 'complete'`）
- **M5-4**：答え・完了・採点の service の先頭に `required_plan` の判定（403 `grammar_chapter_locked`）を足す
