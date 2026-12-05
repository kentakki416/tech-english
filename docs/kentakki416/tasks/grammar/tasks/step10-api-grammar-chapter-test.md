# step10: 章末テストの採点と記録の API（M3-10）

章末テストの答えをまとめて受けて api で採点し、`grammar_activities` テーブルに `kind = 'test'` の 1 行（全問の答えと正誤・正答数）、`grammar_section_progress` テーブルに `{章}.test` の行（初めての採点で完了、以後は最高点）を記録する。全問に答えて採点したら完了（正誤は問わない）、正答 70% 以上は「合格」の印（[未決 6](../README.md#未決事項)）。XP は初めての採点で 10、最高点を更新したら更新した正解 1 問につき 2。採点は学習した日・学習時間・連続日数（救済）に入り、報酬（`rewards`）を返す。`GET` で最高点・合格・採点の回数・最後の採点の結果を返す。

仕様は README の [章末テスト](../README.md#章末テスト)・[XP・学習記録・連続日数](../README.md#xp学習記録連続日数)、設計は [記録の持ち方](../README.md#記録の持ち方)・[学習を 1 つ終えたときの処理に文法を足す](../README.md#学習を-1-つ終えたときの処理に文法を足す)・[XP の数え方](../README.md#xp-の数え方)。パスの章末テストのマスを埋めるのは step7b（M3-7b）で、この step の間は採点でもマスは埋まらない。救済（M2-9）は、採点のトランザクションの中で M2-9 の救済の共通の処理を呼んで効かせる（M2-9 が先に入っていればこの step で呼び、この step が先なら M2-9 が足す。D79 (3)）。web は変えない（画面は step6）。

**migration を作らない。** テーブルと CHECK（`kind = 'test'` の形）は step2（M3-2）で作ってある。ほかの migration の PR と並べて開いてよい。

## 目次

- [対象 API・画面・ファイル](#対象-api画面ファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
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
| `POST /api/grammar-progress/tests/:chapter_key`（新規） | 章末テストの採点。記録・報酬を返す | 必須 |
| `GET /api/grammar-progress/tests/:chapter_key`（新規） | 自分の最高点・合格・採点の回数・最後の採点の結果 | 必須 |
| `GET /api/grammar-progress`（step2） | `tests` に採点した章の行が入る（コードは変えない） | 必須 |
| `GET /api/user/stats` | `xp` に章末テストの XP が入る（形は変わらない） | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/xp.ts` | `XP_RULES.grammarTestCompleted`、`XP_BREAKDOWN_KINDS` に `grammar_test_completed`・`grammar_test_correct_answers` |
| `packages/domain/src/types/xp.ts` | `GrammarTestCounts`、`XpSourceCounts.grammarTests` |
| `packages/domain/src/types/grammar.ts` | `GrammarTestSubmissionRecord`・`GrammarTestSubmissionSummary` |
| `packages/domain/src/rules/grammar.ts` | `summarizeGrammarTestSubmissions`・`countGrammarTestXpSources` |
| `packages/domain/src/rules/xp.ts` | `calculateGrammarTestSubmissionXp`、`calculateXpTotal` に章末テスト |
| `packages/domain/src/index.ts` | 上の export |
| `packages/domain/test/rules/grammar.test.ts`・`xp.test.ts` | 足した規則の全分岐 |
| `packages/schema/src/api-schema/grammar-progress.ts` | `submitGrammarTest*`・`getGrammarTestProgress*` のスキーマ |
| `apps/api/src/lib/grammar-test.ts`（新規） | 答えの検査（全問・重複・知らない設問・無効な答え）、最高点の採点、中身の設問との突き合わせ、`GrammarActivity` → `GrammarTestSubmission`（純関数） |
| `apps/api/src/repository/grammar-progress-repository.ts`・`drizzle/grammar-progress-repository.ts` | `GrammarTestSubmission`・`findTestSubmissions`・`saveTestProgress`（採点の行を入れるのは step2 の `insertActivity`） |
| `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts` | `countXpActivities` に `grammarTests`、`findGrammarTestSubmissionFacts` |
| `apps/api/src/service/grammar-test-service.ts`（新規）・`service/index.ts` | `submitGrammarTest`・`getGrammarTestProgress` |
| `apps/api/src/service/learning-activity-service.ts` | `LearningActivity` に `grammar_test_submission`、報酬の XP |
| `apps/api/src/controller/grammar-progress/test-submit.ts`・`test-get.ts`（新規）・`mapper.ts` | Controller と変換 |
| `apps/api/src/routes/grammar-progress-router.ts` | `GET`・`POST /tests/:chapter_key` |
| `apps/api/src/index.ts` | DI |
| `apps/api/test/**` | 下の [テスト](#テスト)。`XpSourceCounts` を作っている既存の fixture に `grammarTests` を足す（型エラーで見つかる） |

## リクエスト / レスポンス

### `POST /api/grammar-progress/tests/:chapter_key`

alice が受動態の章末テスト（9 問）を初めて採点し、7 問正解したとき。

```json
{
  "active_seconds": 412,
  "answers": [
    { "answer": { "choice_index": 1, "type": "choice" }, "exercise_key": "error-returned-when" },
    { "answer": { "tokens": ["This", "feature", "is", "not", "supported", "on", "Windows", "yet."], "type": "reorder" }, "exercise_key": "not-supported-on-windows" },
    { "answer": { "text": "is required", "type": "fill_blank" }, "exercise_key": "token-required" }
  ],
  "client_activity_id": "8f0c1c8e-6d4e-4b8a-9a55-2f1f6f3c7b21"
}
```

（`answers` は 9 つ。上は 3 つまで。設問のキーと答えは形の例）

```json
{
  "best_correct_count": 7,
  "correct_count": 7,
  "exercise_count": 9,
  "is_first_submission": true,
  "is_passed": true,
  "results": [
    {
      "answer": { "choice_index": 1, "type": "choice" },
      "exercise_key": "error-returned-when",
      "result": {
        "correct_answer": { "choice_index": 1, "type": "choice" },
        "explanation_ja": "…",
        "is_correct": true,
        "mistake_ja": "…"
      }
    }
  ],
  "rewards": {
    "path": { "completed_tiles": [] },
    "streak": { "current": 3, "is_first_of_day": false },
    "xp": {
      "breakdown": [
        { "amount": 10, "count": 1, "kind": "grammar_test_completed" },
        { "amount": 14, "count": 7, "kind": "grammar_test_correct_answers" }
      ],
      "earned": 24
    }
  }
}
```

（`results` は 9 つ、中身の設問の順。`rewards.streak` の救済の項目〈M2-9〉は省略。`rewards.path.completed_tiles`〈埋まったマスの配列。D34 (3)〉に章末テストのマスが入るのは step7b から。それまでは空の配列）

| 項目 | 意味 |
| --- | --- |
| `correct_count` / `exercise_count` | この採点の正答数と問題の数 |
| `is_passed` | この採点が合格（正答 70% 以上。`isGrammarTestPassed`） |
| `best_correct_count` | この採点を含めた最高点 |
| `is_first_submission` | この章の初めての採点（完了の XP 10 が付く） |
| `results[].result` | 正しい答え・解説・よくある間違い・正誤（step2 の `grammarAnswerResultSchema`）。正誤は採点の時点で固定した値 |

2 回目に 8 問正解したとき：`best_correct_count: 8`、`is_first_submission: false`、`xp.breakdown` は `[{ "amount": 2, "count": 1, "kind": "grammar_test_correct_answers" }]`。3 回目に 5 問なら `best_correct_count: 8`、`is_passed: false`、`xp` は `{ "breakdown": [], "earned": 0 }`。

| 状況 | ステータス |
| --- | --- |
| 正常 | 200 |
| 同じ `client_activity_id` の再送 | 200（1 回目の記録から作った同じ `results`・`correct_count`。XP も同じ） |
| 答えが全問そろわない・知らない設問・同じ設問が 2 つ・答えの形式が設問と違う・番号が範囲外・並べ替えの語が設問の語でない | 400。`details[].code` は `missing_exercise` / `unknown_exercise` / `duplicate_exercise` / `invalid_answer`、`path` は `["answers", n]`（足りないものは `["answers"]`） |
| body の形（`active_seconds` が負・`client_activity_id` が UUID でない・`answers` が 0 個か 31 個以上） | 400 |
| 章のキーの形が違う | 400 |
| 章が無い・下書きで隠れている | 404 |
| 同じ `client_activity_id` がこのユーザーの別の活動（答え・節の完了・別の章の採点）に使われている | 409 |
| token なし・ユーザーが消えた | 401 |

`active_seconds` は 1,800（`GRAMMAR_MAX_ACTIVITY_SECONDS`）を超えても 400 にせず切り詰める。

### `GET /api/grammar-progress/tests/:chapter_key`

```json
{
  "best_correct_count": 8,
  "chapter_key": "passive-voice",
  "exercise_count": 9,
  "is_passed": true,
  "last_submission": {
    "correct_count": 5,
    "results": [
      {
        "answer": { "choice_index": 0, "type": "choice" },
        "exercise_key": "error-returned-when",
        "result": { "correct_answer": { "choice_index": 1, "type": "choice" }, "explanation_ja": "…", "is_correct": false, "mistake_ja": "…" }
      }
    ],
    "submitted_at": "2026-12-12T11:03:41.204Z"
  },
  "submission_count": 3
}
```

| 項目 | 意味 |
| --- | --- |
| `best_correct_count` / `exercise_count` | 最高点と、その採点の問題の数。採点が無ければ `null` と今の章末テストの問題の数 |
| `is_passed` | 最高点が合格か。採点が無ければ false |
| `last_submission` | 最後の採点。無ければ null。`results` は今の中身にある設問だけを中身の順に並べる |

| 状況 | ステータス |
| --- | --- |
| 正常（採点なし・あり） | 200 |
| 章のキーの形 | 400 |
| 章が無い・下書きで隠れている | 404 |
| token なし | 401 |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step2（M3-2） | `grammar_activities`・`grammar_section_progress` テーブル（`kind = 'test'` の CHECK）、`GrammarProgressRepository`（users のロック `lockUser`・`findActivityByClientId`・`insertActivity`〈`createdAt` にアプリの now を渡す〉・`GrammarProgressReadOptions`）、domain の `GrammarTestAnswerItem`・`GrammarActivityAnswerValue`、`gradeGrammarAnswer`（`GrammarGradeResult`）・`isGrammarTestPassed`・`GRAMMAR_MAX_ACTIVITY_SECONDS`、`grammarAnswerSchema`・`grammarAnswerResultSchema`、mapper の `convertGrammarAnswerFromRequest`・`convertGrammarAnswerToResponse`・`convertGrammarAnswerResultToResponse`、`LearningActivity` の文法の 2 つ、`findStudyDates`・`hasActivityBefore`・学習時間に `grammar_activities` テーブルが入っていること | 前提。名前は step2 の実装に合わせる |
| step9（M3-9） | `GrammarContentRepository.findTest`（下書きの出し分け済み、正解つき） | 前提 |
| M2-1・M2-2r | `XP_RULES`・`buildXpAward`（domain の内側）・`getLearningActivityRewards`（`path.completed_tiles` は空の配列）・`rewards`。`recordLearningActivity` は M2-2r で呼び出しごと消えている（D79 (1)） | 前提 |
| M2-9 | 救済の共通の処理（読解の提出・単語帳の答え・文法の活動の 3 つのトランザクションに共通。D79 (3)） | M2-9 が先に入っていれば、採点のトランザクションの中で呼ぶ。M3-10 が先なら M2-9 が足す |
| step7b（M3-7b） | ― | 採点のトランザクションの最後（`saveTestProgress` の後）に `recordGrammarPathActivity` を足し、Controller の報酬を `getGrammarPathActivityRewards` に替える。現在地なら章末テストのマスが埋まり、報酬の `path.completed_tiles` に入る。この step の `LearningActivity` の `grammar_test_submission`、章末テストの活動（`kind = 'test'`・`section_key` が `{章のキー}.test`）、`grammar_section_progress` テーブルの `{章のキー}.test` の行、採点のサービスと Controller を使う |

## 処理フロー

```mermaid
sequenceDiagram
    participant W as web（Server Action）
    participant C as GrammarTestSubmitController
    participant S as submitGrammarTest
    participant K as GrammarContentRepository
    participant P as GrammarProgressRepository（tx）
    participant L as 救済の共通の処理（M2-9）
    participant R as getLearningActivityRewards

    W->>C: POST /api/grammar-progress/tests/passive-voice
    C->>C: パスと body の検証（400）
    C->>S: submitGrammarTest
    S->>K: findTest（無ければ 404）
    S->>P: BEGIN・lockUser（users の行。無ければ 401）
    S->>P: findTestSubmissions（この章の採点を古い順に）・findActivityByClientId
    alt 同じ client_activity_id が別の節・別の種類の活動
        S-->>C: 409（何も記録しない）
    else 同じ章の採点がある（再送）
        S-->>C: 1 回目の記録から作った結果
    else 初めて届いた
        S->>S: validateGrammarTestAnswers（400）・採点
        S->>P: insertActivity（kind = 'test'、created_at = now）
        S->>P: saveTestProgress（初回は完了、以後は最高点）
        opt M2-9 が先に入っている
            S->>L: 救済を使う・増やす
        end
        S-->>C: 結果
    end
    S->>P: COMMIT
    C->>R: getLearningActivityRewards（XP・連続日数。マスは空）
    C-->>W: 200
```

### 処理の流れ

1. Controller がパスパラメータ（章のキー）と body を api-schema で検証する（形の違いは 400）
2. service がユーザー（タイムゾーン）を引き、`findTest` で章末テスト（正解つき）を引く。無い・下書きで隠れていれば 404
3. トランザクションの中で users の行をロックし、同じユーザーの答え・完了・採点を直列にする（step2 と同じロック）
4. この章の採点（`kind = 'test'`・`section_key = '{章}.test'`）を `(created_at, id)` の順に読み、`findActivityByClientId` で同じ `client_activity_id` の行を探す。同じ章の採点なら、その行から結果を作って返す（書き込まない）。別の節・別の種類（答え・節の完了・別の章の採点）の行なら 409（step2 の答え・完了と同じ扱い）
5. 答えを検査する：中身の全部の設問にちょうど 1 つずつ答えていること、答えの形式と範囲が設問に合うこと（`gradeGrammarAnswer` が無効を返さない）。合わなければ 400 と `details`
6. 採点した結果を中身の設問の順に並べ、`grammar_activities` テーブルに `kind = 'test'` の 1 行を入れる（step2 の `insertActivity`。`answer` カラムに domain の値 `{ items: GrammarTestAnswerItem[] }` をそのまま、`correct_count`・`exercise_count`、`active_seconds` は切り詰め、`study_date` はユーザーのタイムゾーンの今日、`created_at` はアプリの now）
7. `grammar_section_progress` テーブルの `{章}.test` の行を UPSERT する。初めての採点なら `completed_activity_id`・`completed_at`・`completed_study_date` を入れて完了にする。以後は `completed_*` を変えず、最高点（`correct_count`）とその採点の問題の数（`exercise_count`）だけを更新する
8. M2-9 が先に入っていれば、同じトランザクションの中で救済の共通の処理を呼ぶ（救済を使う・増やす。M3-10 が先なら M2-9 が足す）。パスのマスはまだ埋めない（step7b がここに `recordGrammarPathActivity` を足す）。COMMIT
9. Controller が `getLearningActivityRewards` で報酬を求める（`path.completed_tiles` は空の配列。step7b で `getGrammarPathActivityRewards` に替える）。XP は記録から：この採点がこの章の初めてなら 10、最高点の伸び（この採点の正答数 − それより前の最高点、負なら 0）× 2
10. `GET /api/user/stats` の XP は、`countXpActivities` が採点の行を読み、domain の `summarizeGrammarTestSubmissions` で採点ごとの「初めてか・伸び」を求めて数える（全期間は「採点したテストの数 × 10 + 最高点の合計 × 2」と同じになる）。今週は `study_date` が今週の採点の分だけ

## 設計方針

- **完了は「全問に答えて採点した」こと**（要件。[未決 6](../README.md#未決事項)）。合格（70% 以上）で止めると Free の人のパスが止まるので、合格は印として別に返す（POST の `is_passed` はこの採点、GET の `is_passed` は最高点）
- **採点の 1 回 = `grammar_activities` テーブルの 1 行**。全問の答えと採点の時点の正誤を `answer` カラムの jsonb（domain の `{ items: GrammarTestAnswerItem[] }` をそのまま）にまとめる。冪等の ID が 1 つで済み（答えごとに UUID を作らせない）、学習記録の集計（学習した日・時間）も 1 行で済む。正誤を固定するので、後で中身の正解を直しても過去の点は変わらない（`attempt_answers` テーブルと同じ考え方）
- **最高点は `grammar_section_progress` テーブル、XP は採点の行から**。進みの行は一覧・章のトップ・パスの「完了」と「最高点」を 1 行で引くため。XP は保存せず、採点の行を古い順に並べて伸びを数える（D4・D30）。両方を同じトランザクションで書くので食い違わない
- **最高点は正答数で比べる**。問題の数が中身の更新で変わっても、比べるのは正答数（XP の伸びと同じ単位）。最高点の行の `exercise_count` はその採点の問題の数にそろえる（CHECK の `correct_count <= exercise_count` を守る）
- **伸びの計算は domain の純関数**（`summarizeGrammarTestSubmissions`）。1 ユーザーの採点は章 × 数回で数十行なので、SQL の窓関数を書かずに Repository が行を返して domain が数える。日付は `study_date`（文字列）で今週を比べ、`created_at` は `ORDER BY` にだけ使う（Date を生の `sql` のパラメータに渡さない。D30）
- **同じ要求の再送は 1 回目の記録から同じ返事**（E4）。ロックの後に `client_activity_id` で探すので、同時に 2 つ届いても後の方は先の方の行を見る。答えの検査より前に探す（中身が更新されて答えが無効になっても、送った要求の返事は変わらない）
- **ほかの活動と同じ `client_activity_id` は 409**。一意の索引はユーザーごとの `(user_id, client_activity_id)` で、別の種類の活動とも共有する。ロックの後に `findActivityByClientId` で探し、同じ章の採点でなければ何も記録せずに 409（step2 の答え・完了と同じ。一意の索引の違反の 500 にしない）
- **答えの検査は全部まとめて `details` で返す**。web は全問に答えるまで「採点する」を押せない作りなので、400 は改ざんか中身の更新の競合のときだけ
- **結果は今の中身と突き合わせる**。中身から消えた設問の答えは結果に出さない（記録は消さない）。`correct_count` は採点の時点の値のまま返す
- **有料の章の鍵（`required_plan`）は見ない**。M3 の教材は基礎編（Free）だけ。403（`grammar_chapter_locked`）は M5-4
- **`GET` は primary から読む**。採点の直後に web が章末テストの画面を描き直すとき、replica の遅れで「未受験」に見えないように（`ReadOptions` の `fromPrimary`）
- **行動イベントは送らない**（README の「M3 で作らないもの」）。パスのマスのイベント（M2-8）もこの step では送らない（step7b の `recordGrammarPathActivity` の戻り値から作る側に移った。D79）

## 対応内容

### `packages/domain/src/const/xp.ts`

```ts
export const XP_RULES = {
  grammarSectionCompleted: { base: 5, perCorrectAnswer: 2 },
  grammarTestCompleted: { base: 10, perCorrectAnswer: 2 },
  readingFirstSubmission: { base: 10, perCorrectAnswer: 5 },
  readingRepeatSubmission: { base: 5, perCorrectAnswer: 2 },
  unitCompleted: 20,
  vocabularyReview: 1,
} as const

export const XP_BREAKDOWN_KINDS = [
  "grammar_section_completed",
  "grammar_section_correct_answers",
  "grammar_test_completed",
  "grammar_test_correct_answers",
  "reading_correct_answers",
  "reading_first_submission",
  "reading_repeat_submission",
  "unit_completed",
  "vocabulary_review",
] as const
```

`grammarTestCompleted` の `perCorrectAnswer` は「最高点を更新した正解 1 問につき」（全期間では最高点 1 問につき）。今の `XP_RULES` の上の `/** */`（値を変えると過去の XP も変わる）はそのまま。

### `packages/domain/src/types/xp.ts`・`types/grammar.ts`

```ts
export type GrammarTestCounts = {
  completedCount: number
  gainedCorrectCount: number
}

export type XpSourceCounts = {
  completedUnitCount: number
  grammarSections: GrammarSectionCounts
  grammarTests: GrammarTestCounts
  readingFirstSubmissions: ReadingSubmissionCounts
  readingRepeatSubmissions: ReadingSubmissionCounts
  vocabularyReviewCount: number
}
```

（`GrammarSectionCounts` は step2 で足したもの）

```ts
export type GrammarTestSubmissionRecord = {
  id: number
  correctCount: number
  createdAt: Date
  sectionKey: string
  studyDate: string
}

export type GrammarTestSubmissionSummary = {
  id: number
  correctCount: number
  gainedCorrectCount: number
  isFirstSubmission: boolean
  previousBestCorrectCount: number | null
  sectionKey: string
  studyDate: string
}
```

`GrammarTestCounts` の上の `/** */` に「全期間なら completedCount は採点したテストの数、gainedCorrectCount は最高点の合計。期間で絞ると、期間の中の初めての採点の数と、期間の中の採点の伸びの合計」を書く。

### `packages/domain/src/rules/grammar.ts`（足す）

```ts
const compareTestSubmissions = (a: GrammarTestSubmissionRecord, b: GrammarTestSubmissionRecord): number =>
  a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id

export const summarizeGrammarTestSubmissions = (
  submissions: readonly GrammarTestSubmissionRecord[],
): GrammarTestSubmissionSummary[] => {
  const bestBySectionKey = new Map<string, number>()
  return [...submissions].sort(compareTestSubmissions).map((submission) => {
    const previousBestCorrectCount = bestBySectionKey.get(submission.sectionKey) ?? null
    bestBySectionKey.set(submission.sectionKey, Math.max(previousBestCorrectCount ?? 0, submission.correctCount))
    return {
      id: submission.id,
      correctCount: submission.correctCount,
      gainedCorrectCount: Math.max(submission.correctCount - (previousBestCorrectCount ?? 0), 0),
      isFirstSubmission: previousBestCorrectCount === null,
      previousBestCorrectCount,
      sectionKey: submission.sectionKey,
      studyDate: submission.studyDate,
    }
  })
}

export const countGrammarTestXpSources = (
  summaries: readonly GrammarTestSubmissionSummary[],
  range?: { from: string; to: string },
): GrammarTestCounts => {
  const inRange = range
    ? summaries.filter((summary) => summary.studyDate >= range.from && summary.studyDate <= range.to)
    : summaries
  return {
    completedCount: inRange.filter((summary) => summary.isFirstSubmission).length,
    gainedCorrectCount: inRange.reduce((sum, summary) => sum + summary.gainedCorrectCount, 0),
  }
}
```

- `summarizeGrammarTestSubmissions` の上の `/** */` に「(createdAt, id) の順に並べてから、章（sectionKey）ごとにそれより前の最高点を持ち回る（map の中で外の Map を更新する）。初めての採点は previousBestCorrectCount が null。正答 0 の初めての採点の次は 0 と比べる」を書く
- `countGrammarTestXpSources` の上の `/** */` に「初めてか・伸びは全期間で決めてから range（study_date。from と to を含む）で絞る。range の前に初めて採点した章を range の中で受け直した分は、伸びだけを数える」を書く

### `packages/domain/src/rules/xp.ts`（足す）

```ts
export const calculateGrammarTestSubmissionXp = ({
  correctCount,
  isFirstSubmission,
  previousBestCorrectCount,
}: {
  correctCount: number
  isFirstSubmission: boolean
  previousBestCorrectCount: number | null
}): XpAward => {
  const rule = XP_RULES.grammarTestCompleted
  const gainedCorrectCount = Math.max(correctCount - (previousBestCorrectCount ?? 0), 0)
  const breakdown: XpBreakdownItem[] = []
  if (isFirstSubmission) {
    breakdown.push({ amount: rule.base, count: 1, kind: "grammar_test_completed" })
  }
  if (gainedCorrectCount > 0) {
    breakdown.push({ amount: gainedCorrectCount * rule.perCorrectAnswer, count: gainedCorrectCount, kind: "grammar_test_correct_answers" })
  }
  return buildXpAward(breakdown)
}
```

`calculateXpTotal` に 2 行足す（step2 の `grammarSections` の行の後）。

```ts
  + counts.grammarTests.completedCount * XP_RULES.grammarTestCompleted.base
  + counts.grammarTests.gainedCorrectCount * XP_RULES.grammarTestCompleted.perCorrectAnswer
```

`calculateGrammarTestSubmissionXp` は `buildXpAward`（ファイルの中だけの関数）を使うので `rules/xp.ts` に置く。`index.ts` に `calculateGrammarTestSubmissionXp`・`countGrammarTestXpSources`・`summarizeGrammarTestSubmissions` と型 `GrammarTestSubmissionRecord`・`GrammarTestSubmissionSummary`・`GrammarTestCounts` を名前の順に足す。

### `packages/schema/src/api-schema/grammar-progress.ts`（足す）

エンドポイントごとの `// ===` の区切りと `/** */` は step2 の形に合わせる。

```ts
const grammarTestResultItemSchema = z.object({
  answer: grammarAnswerSchema,
  exercise_key: z.string(),
  result: grammarAnswerResultSchema,
})

export const getGrammarTestProgressPathParamSchema = z.object({
  chapter_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN),
})

export const getGrammarTestProgressResponseSchema = z.object({
  best_correct_count: z.number().int().nullable(),
  chapter_key: z.string(),
  exercise_count: z.number().int(),
  is_passed: z.boolean(),
  last_submission: z
    .object({
      correct_count: z.number().int(),
      results: z.array(grammarTestResultItemSchema),
      submitted_at: z.string(),
    })
    .nullable(),
  submission_count: z.number().int(),
})

export const submitGrammarTestPathParamSchema = z.object({
  chapter_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN),
})

export const submitGrammarTestRequestSchema = z.object({
  active_seconds: z.number().int().min(0),
  answers: z
    .array(z.object({ answer: grammarAnswerSchema, exercise_key: z.string().min(1).max(GRAMMAR_KEY_MAX_LENGTH) }))
    .min(1)
    .max(30),
  client_activity_id: z.string().uuid(),
})

export const submitGrammarTestResponseSchema = z.object({
  best_correct_count: z.number().int(),
  correct_count: z.number().int(),
  exercise_count: z.number().int(),
  is_first_submission: z.boolean(),
  is_passed: z.boolean(),
  results: z.array(grammarTestResultItemSchema),
  rewards: learningActivityRewardsSchema,
})

export type GrammarTestProgressResponse = z.infer<typeof getGrammarTestProgressResponseSchema>
export type GrammarTestResultItem = z.infer<typeof grammarTestResultItemSchema>
export type SubmitGrammarTestRequest = z.infer<typeof submitGrammarTestRequestSchema>
export type SubmitGrammarTestResponse = z.infer<typeof submitGrammarTestResponseSchema>
```

- `submitGrammarTestRequestSchema` の上の `/** */` に「`active_seconds` は上限を超えてもサーバーが切り詰めるので 400 にしない。`answers` の上限 30 は大きすぎる body を早く止めるためで、中身の設問とそろうかは api が確かめる（章末テストは 8〜10 問）」を書く

### `apps/api/src/lib/grammar-test.ts`（新規）

```ts
import { type GrammarAnswer, type GrammarTestAnswerItem, gradeGrammarAnswer } from "@repo/domain"
import type { ApiErrorDetail } from "@repo/errors"
import type { GrammarCatalogExercise, GrammarCatalogTest } from "@repo/grammar-content"

import type { GrammarTestSubmission } from "../repository"

export const GRAMMAR_TEST_ANSWER_ERROR_CODES = {
  duplicateExercise: "duplicate_exercise",
  invalidAnswer: "invalid_answer",
  missingExercise: "missing_exercise",
  unknownExercise: "unknown_exercise",
} as const

export type GrammarTestResultItem = {
  answer: GrammarAnswer
  exercise: GrammarCatalogExercise
  isCorrect: boolean
}

export const validateGrammarTestAnswers = (
  test: GrammarCatalogTest,
  answers: readonly { answer: GrammarAnswer; exerciseKey: string }[],
): { details: ApiErrorDetail[]; items: GrammarTestAnswerItem[] } => {
  const exercisesByKey = new Map(test.exercises.map((exercise) => [exercise.key, exercise] as const))
  const itemsByKey = new Map<string, GrammarTestAnswerItem>()
  const answeredKeys = new Set<string>()
  const details: ApiErrorDetail[] = []

  for (const [index, { answer, exerciseKey }] of answers.entries()) {
    const path = ["answers", index]
    const exercise = exercisesByKey.get(exerciseKey)
    if (!exercise) {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.unknownExercise, message: "This exercise is not in the test", path })
      continue
    }
    if (answeredKeys.has(exerciseKey)) {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.duplicateExercise, message: "This exercise is answered twice", path })
      continue
    }
    answeredKeys.add(exerciseKey)
    const graded = gradeGrammarAnswer(exercise, answer)
    if (graded.kind === "invalid") {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.invalidAnswer, message: "The answer does not fit the exercise", path })
      continue
    }
    itemsByKey.set(exerciseKey, { answer, exerciseKey, isCorrect: graded.isCorrect })
  }

  for (const exercise of test.exercises) {
    if (!answeredKeys.has(exercise.key)) {
      details.push({ code: GRAMMAR_TEST_ANSWER_ERROR_CODES.missingExercise, message: `${exercise.key} is not answered`, path: ["answers"] })
    }
  }
  return { details, items: test.exercises.flatMap((exercise) => itemsByKey.get(exercise.key) ?? []) }
}

export const findBestGrammarTestSubmission = (submissions: readonly GrammarTestSubmission[]): GrammarTestSubmission | null =>
  submissions.reduce<GrammarTestSubmission | null>(
    (best, submission) => (best === null || submission.correctCount > best.correctCount ? submission : best),
    null,
  )

export const attachGrammarTestExercises = (test: GrammarCatalogTest, items: readonly GrammarTestAnswerItem[]): GrammarTestResultItem[] => {
  const itemsByKey = new Map(items.map((item) => [item.exerciseKey, item] as const))
  return test.exercises.flatMap((exercise) => {
    const item = itemsByKey.get(exercise.key)
    return item ? [{ answer: item.answer, exercise, isCorrect: item.isCorrect }] : []
  })
}
```

- `gradeGrammarAnswer` は step2 の `GrammarGradeResult`（`{ isCorrect, kind: "graded" }` か `{ kind: "invalid", reason }`）を返す。`invalid`（`choice_out_of_range`・`not_permutation`・`type_mismatch`）はどれも `invalid_answer` にまとめる。`GrammarTestAnswerItem` は step2 で domain に置いた型（`{ answer, exerciseKey, isCorrect }`）
- `findBestGrammarTestSubmission` の上の `/** */` に「同じ正答数なら先の採点（submissions は (created_at, id) の順で渡す）」、`attachGrammarTestExercises` の上に「今の中身にある設問だけを中身の順に並べる（消えた設問の答えは出さない）」を書く

### `apps/api/src/repository/grammar-progress-repository.ts`（足す）

```ts
export type GrammarTestSubmission = {
  id: number
  answerItems: GrammarTestAnswerItem[]
  clientActivityId: string
  correctCount: number
  createdAt: Date
  exerciseCount: number
  sectionKey: string
  studyDate: string
}

export type SaveGrammarTestProgressInput = {
  activityId: number
  bestCorrectCount: number
  bestExerciseCount: number
  completedAt: Date
  sectionKey: string
  studyDate: string
  userId: number
}
```

`GrammarTestAnswerItem` は `@repo/domain` から import する。interface に 2 つ足す（`options` の型は step2 の `GrammarProgressReadOptions`）。採点の行を入れるのは step2 の `insertActivity`（`kind: "test"`）、同じ `client_activity_id` の行を探すのは step2 の `findActivityByClientId` をそのまま使う。

```ts
  findTestSubmissions(userId: number, sectionKey: string, options?: GrammarProgressReadOptions): Promise<GrammarTestSubmission[]>
  saveTestProgress(input: SaveGrammarTestProgressInput, tx: TransactionContext): Promise<void>
```

各メソッドの上の `/** */` に書くこと：`findTestSubmissions` は「`kind = 'test'` の行を (created_at, id) の古い順」、`saveTestProgress` は「行が無ければ完了として入れる（completed_* は activityId・completedAt・studyDate）。あれば completed_* を変えず、correct_count と exercise_count を渡した最高点の値にする」。step2 の `GrammarActivity` から `GrammarTestSubmission` に変える関数 `convertActivityToTestSubmission` は `apps/api/src/lib/grammar-test.ts` に置き、service（`insertActivity`・`findActivityByClientId` の戻り値を変える）と drizzle の実装（`findTestSubmissions`）の両方が使う。

```ts
export const convertActivityToTestSubmission = (activity: GrammarActivity): GrammarTestSubmission => {
  if (activity.kind !== "test" || activity.answer === null || !("items" in activity.answer)
    || activity.correctCount === null || activity.exerciseCount === null) {
    throw new Error(`Grammar activity is not a test submission: id=${activity.id}`)
  }
  return {
    id: activity.id,
    answerItems: activity.answer.items,
    clientActivityId: activity.clientActivityId,
    correctCount: activity.correctCount,
    createdAt: activity.createdAt,
    exerciseCount: activity.exerciseCount,
    sectionKey: activity.sectionKey,
    studyDate: activity.studyDate,
  }
}
```

`convertActivityToTestSubmission` の上の `/** */` に「`kind = 'test'` の行は CHECK で `answer`（`{ items }`）・`correct_count`・`exercise_count` が必ずあるが、型の上では NULL になりうるので確かめる。合わなければ壊れた行なので throw（業務のエラーではない）」を書く。

### `apps/api/src/repository/drizzle/grammar-progress-repository.ts`（足す）

```ts
  public async findTestSubmissions(
    userId: number,
    sectionKey: string,
    options?: GrammarProgressReadOptions,
  ): Promise<GrammarTestSubmission[]> {
    const rows = await this._resolveReader(options)
      .select()
      .from(grammarActivities)
      .where(
        and(
          eq(grammarActivities.userId, userId),
          eq(grammarActivities.sectionKey, sectionKey),
          eq(grammarActivities.kind, "test"),
        ),
      )
      .orderBy(asc(grammarActivities.createdAt), asc(grammarActivities.id))
    return rows.map((row) => convertActivityToTestSubmission(convertRowToGrammarActivity(row)))
  }

  public async saveTestProgress(input: SaveGrammarTestProgressInput, tx: TransactionContext): Promise<void> {
    await resolveDrizzleClient(this._db, tx)
      .insert(grammarSectionProgress)
      .values({
        completedActivityId: input.activityId,
        completedAt: input.completedAt,
        completedStudyDate: input.studyDate,
        correctCount: input.bestCorrectCount,
        exerciseCount: input.bestExerciseCount,
        sectionKey: input.sectionKey,
        userId: input.userId,
      })
      .onConflictDoUpdate({
        set: { correctCount: input.bestCorrectCount, exerciseCount: input.bestExerciseCount },
        target: [grammarSectionProgress.userId, grammarSectionProgress.sectionKey],
      })
  }
```

- `answer` カラムは step2 のとおり domain の値をそのまま入れる jsonb（`$type<GrammarActivityAnswerValue>()`）。章末テストは `{ items: GrammarTestAnswerItem[] }`（`answer` は `{ choiceIndex, type }` などキャメルケース）で、変換の関数は作らない
- `convertRowToGrammarActivity` は step2 の drizzle の実装が `findActivityByClientId`・`insertActivity` で使う行 → `GrammarActivity` の変換（無ければ step2 の形で足す）
- `set` に `updatedAt` を書かない。`updated_at` カラムは `timestamps` の `$onUpdate` が `onConflictDoUpdate` の `set` にも入れる（step2 の `markCompleted` と同じ）

### `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts`（足す）

```ts
export type GrammarTestSubmissionFacts = {
  activityId: number
  correctCount: number
  createdAt: Date
  isFirstSubmission: boolean
  previousBestCorrectCount: number | null
  studyDate: string
}
```

interface に `findGrammarTestSubmissionFacts(userId: number, clientActivityId: string, options?: ReadOptions): Promise<GrammarTestSubmissionFacts | null>` を足す（上の `/** */`：「同じ章の採点を (created_at, id) の順に並べ、それより前の最高点と初めてかを求める。`kind = 'test'` でない・他のユーザーの ID なら null」）。

```ts
  public async findGrammarTestSubmissionFacts(
    userId: number,
    clientActivityId: string,
    options?: ReadOptions,
  ): Promise<GrammarTestSubmissionFacts | null> {
    const reader = this._resolveReader(options)
    const [target] = await reader
      .select({ id: grammarActivities.id, sectionKey: grammarActivities.sectionKey })
      .from(grammarActivities)
      .where(
        and(
          eq(grammarActivities.userId, userId),
          eq(grammarActivities.clientActivityId, clientActivityId),
          eq(grammarActivities.kind, "test"),
        ),
      )
    if (!target) return null
    const records = await this._findGrammarTestRecords(reader, userId, target.sectionKey)
    const summary = summarizeGrammarTestSubmissions(records).find((candidate) => candidate.id === target.id)
    const record = records.find((candidate) => candidate.id === target.id)
    if (!summary || !record) return null
    return {
      activityId: summary.id,
      correctCount: summary.correctCount,
      createdAt: record.createdAt,
      isFirstSubmission: summary.isFirstSubmission,
      previousBestCorrectCount: summary.previousBestCorrectCount,
      studyDate: summary.studyDate,
    }
  }

  private async _findGrammarTestRecords(
    reader: DrizzleClient["$primary"],
    userId: number,
    sectionKey?: string,
  ): Promise<GrammarTestSubmissionRecord[]> {
    const rows = await reader
      .select({
        id: grammarActivities.id,
        correctCount: grammarActivities.correctCount,
        createdAt: grammarActivities.createdAt,
        sectionKey: grammarActivities.sectionKey,
        studyDate: grammarActivities.studyDate,
      })
      .from(grammarActivities)
      .where(
        and(
          eq(grammarActivities.userId, userId),
          eq(grammarActivities.kind, "test"),
          sectionKey === undefined ? undefined : eq(grammarActivities.sectionKey, sectionKey),
        ),
      )
      .orderBy(asc(grammarActivities.createdAt), asc(grammarActivities.id))
    return rows.map((row) => ({ ...row, correctCount: requireSubmittedValue(row.correctCount, "correct_count", row.id) }))
  }
```

`countXpActivities` の `Promise.all`（読解の 1 本・単語帳の 1 本・step2 の節の完了の 1 本）の最後に `this._findGrammarTestRecords(reader, userId)` を足して `grammarTestRecords` で受け、戻り値に次の 1 項を足す（ほかの項は今のまま）。

```ts
      grammarTests: countGrammarTestXpSources(summarizeGrammarTestSubmissions(grammarTestRecords), range),
```

- 採点の行は全期間を読んでから range で絞る（「初めて」と伸びは全期間で決める。`countXpActivities` の読解の「初めて」と同じ考え方）。今週の範囲は `study_date` の文字列で比べるので、Date を SQL に渡さない
- `GET /api/user/stats` は `countXpActivities` の戻り値を `calculateXpTotal` に渡しているだけなので、service は変えない
- 索引は step2 の `grammar_activities_user_id_section_key_idx`（章ごとの読み出し）と、ユーザーの全部の採点は `user_id` の索引で足りる（1 ユーザー数十行）。PR に実行計画を載せる

### `apps/api/src/service/grammar-test-service.ts`（新規）

```ts
import { GRAMMAR_MAX_ACTIVITY_SECONDS, type GrammarAnswer, isGrammarTestPassed } from "@repo/domain"
import { badRequestError, conflictError, err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { GrammarCatalogTest } from "@repo/grammar-content"

import {
  attachGrammarTestExercises,
  convertActivityToTestSubmission,
  findBestGrammarTestSubmission,
  type GrammarTestResultItem,
  validateGrammarTestAnswers,
} from "../lib/grammar-test"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  GrammarActivity,
  GrammarContentRepository,
  GrammarProgressRepository,
  GrammarTestSubmission,
  ReadOptions,
  TransactionRunner,
  UserRepository,
} from "../repository"

export type GrammarTestSubmissionView = {
  bestCorrectCount: number
  correctCount: number
  exerciseCount: number
  isFirstSubmission: boolean
  isPassed: boolean
  items: GrammarTestResultItem[]
}

export type GrammarTestProgressView = {
  bestCorrectCount: number | null
  chapterKey: string
  exerciseCount: number
  isPassed: boolean
  lastSubmission: { correctCount: number; items: GrammarTestResultItem[]; submittedAt: Date } | null
  submissionCount: number
}

type GrammarTestReadRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
}

type GrammarTestSubmitRepo = GrammarTestReadRepo & {
  transactionRunner: TransactionRunner
  userRepository: UserRepository
}

const PRIMARY_READ: ReadOptions = { fromPrimary: true }

const isSameTestActivity = (activity: GrammarActivity, sectionKey: string): boolean =>
  activity.kind === "test" && activity.sectionKey === sectionKey

const buildSubmissionView = (
  test: GrammarCatalogTest,
  submissions: readonly GrammarTestSubmission[],
  target: GrammarTestSubmission,
): GrammarTestSubmissionView => {
  const best = findBestGrammarTestSubmission(submissions) ?? target
  return {
    bestCorrectCount: best.correctCount,
    correctCount: target.correctCount,
    exerciseCount: target.exerciseCount,
    isFirstSubmission: submissions[0]?.id === target.id,
    isPassed: isGrammarTestPassed({ correctCount: target.correctCount, exerciseCount: target.exerciseCount }),
    items: attachGrammarTestExercises(test, target.answerItems),
  }
}

export const submitGrammarTest = async (
  userId: number,
  input: {
    activeSeconds: number
    answers: { answer: GrammarAnswer; exerciseKey: string }[]
    chapterKey: string
    clientActivityId: string
  },
  repo: GrammarTestSubmitRepo,
  deps: { now: Date },
): Promise<Result<GrammarTestSubmissionView>> => {
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))
  const test = await repo.grammarContentRepository.findTest(input.chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)

  return repo.transactionRunner.run(async (tx): Promise<Result<GrammarTestSubmissionView>> => {
    const isLocked = await repo.grammarProgressRepository.lockUser(userId, tx)
    if (!isLocked) return err(unauthorizedError("User not found"))

    const submissions = await repo.grammarProgressRepository.findTestSubmissions(userId, test.key, { tx })
    const existing = await repo.grammarProgressRepository.findActivityByClientId(userId, input.clientActivityId, tx)
    if (existing && !isSameTestActivity(existing, test.key)) {
      return err(conflictError("Client activity id is already used"))
    }
    if (existing) {
      return ok(buildSubmissionView(test, submissions, convertActivityToTestSubmission(existing)))
    }

    const checked = validateGrammarTestAnswers(test, input.answers)
    if (checked.details.length > 0) return err(badRequestError("Invalid grammar test answers", checked.details))

    const correctCount = checked.items.filter((item) => item.isCorrect).length
    const inserted = convertActivityToTestSubmission(
      await repo.grammarProgressRepository.insertActivity(
        {
          activeSeconds: Math.min(input.activeSeconds, GRAMMAR_MAX_ACTIVITY_SECONDS),
          answer: { items: checked.items },
          clientActivityId: input.clientActivityId,
          correctCount,
          exerciseCount: test.exercises.length,
          exerciseKey: null,
          isCorrect: null,
          kind: "test",
          sectionKey: test.key,
          studyDate: today,
          userId,
          createdAt: deps.now,
        },
        tx,
      ),
    )

    const allSubmissions = [...submissions, inserted]
    const best = findBestGrammarTestSubmission(allSubmissions) ?? inserted
    await repo.grammarProgressRepository.saveTestProgress(
      {
        activityId: inserted.id,
        bestCorrectCount: best.correctCount,
        bestExerciseCount: best.exerciseCount,
        completedAt: deps.now,
        sectionKey: test.key,
        studyDate: today,
        userId,
      },
      tx,
    )
    return ok(buildSubmissionView(test, allSubmissions, inserted))
  })
}

export const getGrammarTestProgress = async (
  userId: number,
  chapterKey: string,
  repo: GrammarTestReadRepo,
): Promise<Result<GrammarTestProgressView>> => {
  const test = await repo.grammarContentRepository.findTest(chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))

  const submissions = await repo.grammarProgressRepository.findTestSubmissions(userId, test.key, PRIMARY_READ)
  const last = submissions[submissions.length - 1]
  const best = findBestGrammarTestSubmission(submissions)
  if (!last || !best) {
    return ok({ bestCorrectCount: null, chapterKey, exerciseCount: test.exercises.length, isPassed: false, lastSubmission: null, submissionCount: 0 })
  }
  return ok({
    bestCorrectCount: best.correctCount,
    chapterKey,
    exerciseCount: best.exerciseCount,
    isPassed: isGrammarTestPassed({ correctCount: best.correctCount, exerciseCount: best.exerciseCount }),
    lastSubmission: {
      correctCount: last.correctCount,
      items: attachGrammarTestExercises(test, last.answerItems),
      submittedAt: last.createdAt,
    },
    submissionCount: submissions.length,
  })
}
```

- `lockUser`・`findActivityByClientId`・`insertActivity`・`GrammarActivity` は step2 の `GrammarProgressRepository` のもの。`insertActivity` の `createdAt` には step2 と同じくアプリの now を渡す（step2 の設計方針。step7b が続けて埋めたマスをこの時刻で引く）
- 救済（M2-9）：M2-9 が先に入っていれば、`saveTestProgress` の後に、同じトランザクションの中で M2-9 の救済の共通の処理を呼び、その処理が使う Repository を `GrammarTestSubmitRepo` に足す（step2 の `GrammarProgressRepo` と同じ形）。M3-10 が先なら M2-9 が足す（D79 (3)）
- `submitGrammarTest` の上の `/** */` に「同じ要求の再送は 1 回目の記録から同じ結果を返す（答えの検査より前に探す）。完了と最高点を同じトランザクションで書く」を書く（救済の処理を呼んでいれば「完了・最高点・救済」にする）
- `service/index.ts` に `export * as grammarTest from "./grammar-test-service"` をファイル名の順（`grammarProgress` の後）に足す

### `apps/api/src/service/learning-activity-service.ts`（足す）

```ts
export type LearningActivity =
  | { attemptId: number; kind: "reading_submission" }
  | { clientActivityId: string; kind: "grammar_answer" }
  | { clientActivityId: string; kind: "grammar_section_completion" }
  | { clientActivityId: string; kind: "grammar_test_submission" }
  | { clientReviewId: string; kind: "vocabulary_review" }
```

`findActivityOccurrence` に章末テストの分岐を足す。

```ts
  if (activity.kind === "grammar_test_submission") {
    const facts = await repo.learningRecordRepository.findGrammarTestSubmissionFacts(userId, activity.clientActivityId, PRIMARY_READ)
    if (!facts) return null
    return {
      occurredAt: facts.createdAt,
      studyDate: facts.studyDate,
      xp: calculateGrammarTestSubmissionXp(facts),
    }
  }
```

- 報酬の `path.completedTiles` は空の配列のまま（`getLearningActivityRewards` は M2-2r の形）。パスの処理は足さない。章末テストのマスを報酬に入れるのは step7b の `getGrammarPathActivityRewards`（`recordLearningActivity` と、活動からパスの事実を作る分岐は M2-2r で消えている。D79）
- 採点の直後に呼ばれるので、今の報酬と同じく primary から読む

### `apps/api/src/controller/grammar-progress/test-submit.ts`（新規）

```ts
import { Response } from "express"

import {
  submitGrammarTestPathParamSchema,
  submitGrammarTestRequestSchema,
  submitGrammarTestResponseSchema,
} from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  TransactionRunner,
  UserRepository,
} from "../../repository"
import * as service from "../../service"
import { convertLearningActivityRewardsToResponse } from "../learning-activity/rewards-mapper"

import { convertGrammarAnswerFromRequest, convertGrammarTestResultItemToResponse } from "./mapper"

export class GrammarTestSubmitController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const { chapter_key: chapterKey } = parseRequest(submitGrammarTestPathParamSchema, req.params)
    const data = parseRequest(submitGrammarTestRequestSchema, req.body)
    const now = new Date()

    const result = await service.grammarTest.submitGrammarTest(
      req.userId!,
      {
        activeSeconds: data.active_seconds,
        answers: data.answers.map((item) => ({ answer: convertGrammarAnswerFromRequest(item.answer), exerciseKey: item.exercise_key })),
        chapterKey,
        clientActivityId: data.client_activity_id,
      },
      {
        grammarContentRepository: this._grammarContentRepository,
        grammarProgressRepository: this._grammarProgressRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { clientActivityId: data.client_activity_id, kind: "grammar_test_submission" },
      {
        learningRecordRepository: this._learningRecordRepository,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(submitGrammarTestResponseSchema, {
      best_correct_count: result.value.bestCorrectCount,
      correct_count: result.value.correctCount,
      exercise_count: result.value.exerciseCount,
      is_first_submission: result.value.isFirstSubmission,
      is_passed: result.value.isPassed,
      results: result.value.items.map(convertGrammarTestResultItemToResponse),
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
    })
    return res.status(200).json(response)
  }
}
```

- Controller が受ける Repository は、step2 の節の完了の Controller（`GrammarCompleteController`）と同じ並びにする。M2-9 が先に入っていれば、救済の共通の処理と報酬が使う Repository（名前は M2-9 の実装に合わせる）を足し、`submitGrammarTest` と報酬の repo に入れる。`LearningPathRepository` を足して報酬を `getGrammarPathActivityRewards` に替えるのは step7b
- `test-get.ts`（`GrammarTestGetController`）は `GrammarContentRepository`・`GrammarProgressRepository` を受け、`getGrammarTestProgressPathParamSchema` → `service.grammarTest.getGrammarTestProgress` → `getGrammarTestProgressResponseSchema`（`last_submission.submitted_at` は `toISOString()`）

### `apps/api/src/controller/grammar-progress/mapper.ts`（足す）

```ts
export const convertGrammarTestResultItemToResponse = (item: GrammarTestResultItem): GrammarTestResultItemResponse => ({
  answer: convertGrammarAnswerToResponse(item.answer),
  exercise_key: item.exercise.key,
  result: convertGrammarAnswerResultToResponse(item.exercise, item.isCorrect),
})
```

`convertGrammarAnswerToResponse`（domain → snake_case）・`convertGrammarAnswerFromRequest`（snake_case → domain）・`convertGrammarAnswerResultToResponse`（設問と正誤から正しい答え・解説・よくある間違い）は step2 のもの。API の型 `GrammarTestResultItem` は lib の同名の型と区別するため `GrammarTestResultItem as GrammarTestResultItemResponse` で import する。

### `apps/api/src/routes/grammar-progress-router.ts`（足す）

`GrammarProgressRouterControllers`（step2 の `answer`・`complete`・`list`・`section`）の後ろに 2 つ足す。

```ts
  testGet?: GrammarTestGetController
  testSubmit?: GrammarTestSubmitController
```

```ts
  if (controllers.testGet) {
    const controller = controllers.testGet
    router.get("/tests/:chapter_key", async (req, res) => controller.execute(req, res))
  }

  if (controllers.testSubmit) {
    const controller = controllers.testSubmit
    router.post("/tests/:chapter_key", async (req, res) => controller.execute(req, res))
  }
```

### `apps/api/src/index.ts`

```ts
const grammarTestGetController = new GrammarTestGetController(grammarContentRepository, grammarProgressRepository)
const grammarTestSubmitController = new GrammarTestSubmitController(
  grammarContentRepository,
  grammarProgressRepository,
  learningRecordRepository,
  transactionRunner,
  userRepository,
)
```

`grammarProgressRouter({ ..., testGet: grammarTestGetController, testSubmit: grammarTestSubmitController })` に足す。

## 動作確認

### テスト

#### `packages/domain/test/rules/grammar.test.ts`（足す）

| describe | it |
| --- | --- |
| `summarizeGrammarTestSubmissions` 正常系 | 初めての採点は `isFirstSubmission: true`・`previousBestCorrectCount: null`・伸びは正答数 ／ 最高点を上回ると伸びは差 ／ 下回る・同じなら伸び 0 で、`previousBestCorrectCount` は前の最高点 ／ 正答 0 の初めての採点の次は 0 と比べる（`isFirstSubmission: false`）／ 章ごとに別に数える ／ 並んでいない入力を (createdAt, id) の順に並べる ／ 同じ createdAt は id の順（境界値） |
| `countGrammarTestXpSources` 正常系 | range なしは「章の数・最高点の合計」と一致する ／ range の前に初めて採点した章を range の中で上回ると、completedCount 0・伸びだけ ／ from・to ちょうどの日を含み、前日・翌日を含まない（境界値）／ 空の入力は 0 |

#### `packages/domain/test/rules/xp.test.ts`（足す）

| describe | it |
| --- | --- |
| `calculateGrammarTestSubmissionXp` | 初めて 7 問：`[完了 10, 正解 14]`・earned 24 ／ 初めて 0 問：`[完了 10]` ／ 2 回目 8 問（前 7）：`[正解 2]` ／ 2 回目 5 問（前 7）：空・earned 0 ／ 2 回目 7 問（前 7）：空（境界値） |
| `calculateXpTotal` | `grammarTests` の 2 項が足される |

#### `apps/api/test/lib/grammar-test.test.ts`（新規）

| describe | it |
| --- | --- |
| `validateGrammarTestAnswers` 正常系 | 全問に正しい形で答えると details が空で、items は中身の設問の順（答えの順がばらばらでも） |
| `validateGrammarTestAnswers` 異常系 | 知らない設問は `unknown_exercise`（path `["answers", n]`）／ 同じ設問が 2 つは `duplicate_exercise` ／ 足りない設問は `missing_exercise`（path `["answers"]`、足りない数だけ）／ 形式が違う・4 択の番号が 4・並べ替えの語が違うは `invalid_answer` ／ 複数の誤りをまとめて返す（`code` と `path` だけを確かめる） |
| `findBestGrammarTestSubmission` | 最高点の採点 ／ 同じ正答数なら先の採点 ／ 空なら null |
| `attachGrammarTestExercises` | 中身の順に並べる ／ 中身から消えた設問の答えを落とす |

#### `apps/api/test/service/grammar-test-service/`（新規。Repository は `vi.fn()`）

| ファイル | it |
| --- | --- |
| `submitGrammarTest.test.ts` 正常系 | 初めての採点：`insertActivity` に `kind: "test"`・切り詰めた秒数・今日（ユーザーのタイムゾーン）・中身の順の `{ items }`・`createdAt`（`deps.now`）、`saveTestProgress` に最高点、結果の `isFirstSubmission: true` ／ 2 回目で上回る：`saveTestProgress` に新しい最高点 ／ 下回る：前の最高点のまま ／ 同じ章の採点の `client_activity_id` が既にある：書き込まずに同じ結果（`insertActivity` を呼ばない） |
| `submitGrammarTest.test.ts` 異常系 | ユーザーが居ない：401 ／ 章末テストが無い：404 ／ ロックで居なくなった（`lockUser` が false）：401 ／ 答えが不正（`gradeGrammarAnswer` が `invalid`）：400 と `details` の `code`（`insertActivity` を呼ばない）／ `findActivityByClientId` が答え・節の完了・別の章の採点の行を返す：409（`insertActivity` を呼ばない） |
| `getGrammarTestProgress.test.ts` | 採点なし：最高点 null・今の問題の数・合格 false・最後 null・0 回 ／ 採点 3 回：最高点・最後の採点・回数・最高点での合格 ／ 章末テストが無い：404 |

#### `apps/api/test/repository/grammar-progress-repository.test.ts`（足す。実 DB）

| it |
| --- |
| step2 の `insertActivity` で入れた `kind = 'test'` の行（`answer` カラムの `items`・`correct_count`・`exercise_count`、`exercise_key`・`is_correct` は NULL）が、`findTestSubmissions` で同じ値（キャメルケースの `answerItems`）に戻る |
| `kind = 'test'` の CHECK（`answer`・`correct_count`・`exercise_count` が必要、`exercise_key`・`is_correct` は NULL）に合わない行は入らない |
| `findTestSubmissions` は (created_at, id) の順、ほかの章・ほかの種類（答え・完了）の行を含まない |
| `saveTestProgress` の初回は `completed_activity_id`・`completed_at`・`completed_study_date`・`correct_count`・`exercise_count` が入る。2 回目は `completed_*` が変わらず `correct_count`・`exercise_count` だけが変わる（`toMatchObject`） |

#### `apps/api/test/repository/learning-record-repository.test.ts`（足す。実 DB）

| it |
| --- |
| `countXpActivities` の `grammarTests`：全期間は「章の数・最高点の合計」、今週は今週の `study_date` の採点だけ（週の月曜・日曜を含み、前の日曜を含まない） |
| `findGrammarTestSubmissionFacts`：初めて・上回る・下回るで `isFirstSubmission`・`previousBestCorrectCount`、答えの行の ID・他のユーザーの ID は null |
| `findStudyDates`・`hasActivityBefore` が採点の行を数える（step2 の `findStudyDates` は `kind` によらず、`hasActivityBefore` は `complete`・`test` だけを比べる。どちらも採点の行を含むので結果は同じ） |

テストは `TZ: Asia/Tokyo` の CI で流れる（D30）。`study_date` を 0 時の前後で変えた行を入れ、今週の境目がずれないことも確かめる。

#### `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts`（足す）

| it |
| --- |
| `grammar_test_submission`：初めては `[grammar_test_completed 10, grammar_test_correct_answers 2 × n]`、伸びが 0 なら XP 0、事実が無ければ XP 0 と `is_first_of_day: false` |

#### `apps/api/test/controller/grammar-progress/test-submit.test.ts`・`test-get.test.ts`（新規。実 DB）

`createTestApp()` に `grammarProgressRouter` を mount し、`PackageGrammarContentRepository` に step9 の fixture を渡す（章末テスト `alpha.test`）。70% ちょうどを確かめるため、step9 の `buildGrammarCatalogFixture` に章末テストの設問の数を変えられる引数を足し、10 問の章末テストを作る。

| エンドポイント | 正常系 | 異常系 |
| --- | --- | --- |
| `POST /tests/:chapter_key` | 初めての採点が 200 で `toEqual`（`results` は中身の順、`rewards.xp` は 10 + 2 × 正解）。`grammar_activities`・`grammar_section_progress` の行を `toMatchObject` ／ 同じ body を 2 回送ると同じ body で、行は 1 つ（E4）／ 2 回目で上回る：`best_correct_count` と XP の伸び、`completed_at` は 1 回目のまま ／ 下回る：`best_correct_count` は前のまま、XP 0、`is_passed: false` ／ 10 問中 7 問で `is_passed: true`、6 問で false（境界値）／ 1,801 秒は 1,800 で保存 ／ 採点の後の `GET /api/user/stats` の `xp.total` に 10 + 2 × 最高点が入る | 足りない・知らない・重複・形式違いは 400 と `details` の `code` と `path` ／ UUID でない・負の秒数・`answers` が空は 400 ／ 下書きの章（`beta`）・無い章は 404 ／ 同じ `client_activity_id` が確認問題の答えの行に使われていると 409 ／ token なしは 401 |
| `GET /tests/:chapter_key` | 採点なし：既定の値 ／ 採点 2 回の後：最高点・最後の採点・回数 | 下書きの章・無い章は 404 ／ 大文字のキーは 400 ／ token なしは 401 |

### コマンド

```bash
pnpm --filter @repo/domain build && pnpm --filter @repo/api-schema build
pnpm --filter @repo/domain test test/rules/grammar test/rules/xp
pnpm --filter api test test/lib/grammar-test test/service/grammar-test-service test/repository/grammar-progress-repository test/repository/learning-record-repository test/service/learning-activity-service test/controller/grammar-progress test/controller/user/stats
pnpm typecheck
pnpm lint:fix
```

手元で（alice の token。答えは `loadGrammarCatalog()` の正解から、正解の数を変えた body を作る短い node のスクリプトで作り、PR に貼る）：

```bash
curl -s -X POST http://localhost:8080/api/grammar-progress/tests/passive-voice \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d @body-7-of-9.json | jq '{best_correct_count, correct_count, is_passed, xp: .rewards.xp}'
curl -s http://localhost:8080/api/grammar-progress/tests/passive-voice -H "Authorization: Bearer $TOKEN" | jq '{best_correct_count, is_passed, submission_count}'
curl -s http://localhost:8080/api/user/stats -H "Authorization: Bearer $TOKEN" | jq '.xp'
```

### D3 のシナリオ

ローカル（下書きが出る）。`passive-voice` は 9 問。70% ちょうどは 10 問の章末テスト（M3-C0 の後なら `modal-strength`、前なら controller のテストの 10 問の fixture）で確かめる。

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常（初回） | alice、文法の記録なし | `passive-voice` に 7 / 9 の body を POST | 200、`is_first_submission: true`・`is_passed: true`（77.8%）・XP 24（10 + 14）。`grammar_section_progress` の `passive-voice.test` が完了、`GET /api/user/stats` の XP が 24 増える |
| 境界（最高点の更新） | 続けて | 8 / 9 を新しい `client_activity_id` で POST | `best_correct_count: 8`・XP 2（伸び 1）。`completed_at` は 1 回目のまま |
| 境界（下回る） | 続けて | 5 / 9 を POST | `best_correct_count: 8`・`is_passed: false`（この採点）・XP 0。`GET` の `is_passed` は true（最高点）、`submission_count: 3` |
| 境界（70% ちょうど） | bob | 10 問の章末テストに 7 / 10、別の章で 6 / 10 | 7 / 10 は `is_passed: true`、6 / 10 は false |
| 冪等 | alice | 1 回目と同じ body をもう一度 POST | 同じ body、`grammar_activities` の `kind = 'test'` の行が増えない |
| エラー | alice | 8 問だけの body、`Passive-voice`、`nothing` | 400（`missing_exercise`）、400、404 |
| 学習した日 | alice、今日はほかの学習なし | 採点の後に `GET /api/user/stats` | 連続日数に今日が入る、`is_first_of_day: true` |

データの戻し方：`DELETE FROM grammar_activities WHERE user_id = <alice の id> AND kind = 'test'; DELETE FROM grammar_section_progress WHERE user_id = <alice の id> AND section_key LIKE '%.test';`（または `pnpm --filter api db:seed` のやり直し）。

## 完了条件

ロードマップの M3-2 の「章末テスト」の分と、M3-6 が使う API。

| 完了条件 | 確かめ方 |
| --- | --- |
| 正解・不正解・同じ答えの再送（冪等）・存在しない章のテスト（ロードマップの M3-2） | `test-submit.test.ts`・`submitGrammarTest.test.ts` |
| 章末テストを採点した日が学習カレンダーと連続日数に数えられる（ロードマップの M3-2） | `learning-record-repository.test.ts`、D3 の学習した日 |
| ★ 全問に答えた採点で完了し、70% 以上で合格の印（70% ちょうどを含む） | `test-submit.test.ts` の境界値、D3 |
| ★ XP が初回 10 + 最高点の伸び × 2 で、全期間の累計が「10 × 章の数 + 2 × 最高点の合計」と一致する | `grammar.test.ts`・`xp.test.ts`・`learning-record-repository.test.ts`・`stats` |
| ★ 同じ要求を 2 回送っても行と XP が 1 回分（E4） | `test-submit.test.ts` |
| ★ 下書きの章は本番で採点できない（404） | `test-submit.test.ts` |
| ★ mobile の型チェックが通る（B7。新しいエンドポイントと `XP_BREAKDOWN_KINDS` の値を足すだけ） | `pnpm typecheck` |

## 次の step での利用

- **step6（M3-6）**：web の章末テストの画面が `POST` で採点し、`results`・`best_correct_count`・`is_passed`・`rewards` を結果に出す。開き直したときは `GET` の `last_submission` で結果を出す
- **step3（M3-3）**：章のトップの章末テストのカードが `GET /api/grammar-progress` の `tests`（最高点・合格・採点の回数）を出す
- **step7b（M3-7b）**：採点のトランザクションの最後（`saveTestProgress` の後）に `recordGrammarPathActivity`（`kind: "grammar_test_submission"`）を足し、現在地が章末テストのマスなら活動の ID で埋める。Controller の報酬を `getGrammarPathActivityRewards` に替え、`path.completed_tiles` に章末テストのマスと、ユニットを終えたら XP の内訳に `unit_completed` が入る。棚で先に採点していた章末テストのマス（`grammar_section_progress` テーブルの `{章}.test` の行の `completed_at` カラムがある）は、そのマスが現在地に来た後の文法の活動（節の完了・章末テストの採点）で続けて埋まる
- **M2-9（救済）**：M3-10 が先に入っていれば、採点のトランザクションに救済の共通の処理の呼び出しを足す（D79 (3)）
- **M6-4・M6-5**：4 機能の到達度（合格した章の数）と学習履歴に、`grammar_activities` の `kind = 'test'` の行を使う
- **M5-4**：`required_plan` が `pro` の章の採点を、Free のユーザーには 403（`grammar_chapter_locked`）にする（`submitGrammarTest` の `findTest` の後）
