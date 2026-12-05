# step2: 学習パスの定義と進み具合（M2-2）

> **O16 による変更（2026-12-05）**：この step（#172、マージ済み）の読解と単語のマスと準備運動のユニットは、M2-2r で外す（`relaunch/decisions.md` の D70）。この設計書は M2-2 の記録として残し、M2-2r の設計書は step2r に書く。

ボードの中身（ユニットとマスの並び）とマスの完了を api が決められるようにする。パスの定義は `@repo/domain` の定数（M2 は準備運動のユニット 1 つ・5 マス）、埋まったマスは新しい `learning_path_completions` テーブルに 1 マス 1 行で記録する（D4）。読解の提出と単語帳の答えの **トランザクションの中** で `recordLearningActivity` を呼び、現在地のマスの条件に合えば埋める。`GET /api/path` でボードの全体と演出待ちのマスを返し、`POST /api/path/celebrations` で演出を見せたことを受ける。

step1 の `getLearningActivityRewards` に、その活動で埋まったマス（`rewards.path`）とユニットの完了の XP を足し、`GET /api/user/stats` の XP にユニットの完了を足す。仕様は README の [学習パスの形](../README.md#学習パスの形)・[マスの種類と完了の条件](../README.md#マスの種類と完了の条件)・[準備運動のユニット](../README.md#準備運動のユニット)、設計は [マスを埋める規則](../README.md#マスを埋める規則)・[進捗の持ち方](../README.md#進捗の持ち方)。

**migration を作る。** ほかの migration の PR（M2-3・M2-9・M3-2・M6-1）と同時に開かない。web は変えない（ボードは step5）。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [DB](#db)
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

| メソッド / パス | 内容 | 認証 |
| --- | --- | --- |
| `GET /api/path`（新規） | ボードの全体（ユニット・マス・状態・現在地・演出待ちのマス）。書き込まない | 必須 |
| `POST /api/path/celebrations`（新規） | 演出を見せたマスのキーを受け、`celebrated_at` カラムを入れる。204 | 必須 |
| `POST /api/attempt/:id/submit` | 提出のトランザクションの中でマスを埋める。`rewards.path` を足す | 必須 |
| `GET /api/attempt/:id` | 提出済みのとき `rewards.path` を足す | 必須 |
| `POST /api/vocabulary/review` | 答えのトランザクションの中でマスを埋める。`rewards.path` を足す | 必須 |
| `GET /api/user/stats` | `xp` にユニットの完了の XP が入る（形は変わらない） | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/learning-path.ts`（新規） | `PATH_TILE_KINDS`・`PATH_TILE_STATES`・`VOCABULARY_TILE_REVIEW_COUNT`・`LEARNING_PATH_UNITS` |
| `packages/domain/src/types/learning-path.ts`（新規） | `PathTileKind`・`PathTileState`・`PathTileDefinition`・`PathUnitDefinition`・`PathCompletion`・`PathActivityFacts`・`PathTileProgress`・`PathUnitProgress`・`PathProgress` |
| `packages/domain/src/rules/learning-path.ts`（新規） | `resolvePathProgress`・`shouldCompleteTile`・`shouldAutoCompleteTile`・`findUnitCompletedByTile`・`listCompletedUnits` |
| `packages/domain/src/index.ts` | 上の export |
| `packages/domain/test/rules/learning-path.test.ts`（新規） | 規則の全分岐とキーの一意 |
| `packages/db/src/drizzle/schema/learning-path-completion.ts`（新規）・`schema/index.ts` | `learning_path_completions` テーブル |
| `packages/db/drizzle/migrations/<日時>_add_learning_path_completions/` | `db:generate` で作る |
| `packages/schema/src/api-schema/learning-path.ts`（新規）・`index.ts` | `getLearningPathResponseSchema`・`acknowledgePathCelebrationsRequestSchema` |
| `packages/schema/src/api-schema/learning-activity.ts` | `rewards.path` |
| `apps/api/src/repository/learning-path-repository.ts`（新規）・`drizzle/learning-path-repository.ts`（新規）・両方の `index.ts` | `LearningPathRepository` |
| `apps/api/src/repository/vocabulary-repository.ts`・`drizzle/vocabulary-repository.ts` | `summarize` に `tx` を受けさせる |
| `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts` | `findPathCompletions` |
| `apps/api/src/lib/learning-path.ts`（新規） | `resolveLearningPathProgress`（今の定義と鍵なしで `resolvePathProgress` を呼ぶ）・`isDefinedPathTileKey`。Result を返さない純関数なので service に置かない（service の関数は `Promise<Result<T>>` を返す決まり） |
| `apps/api/src/service/learning-path-service.ts`（新規）・`service/index.ts` | `getLearningPath`・`acknowledgePathCelebrations` |
| `apps/api/src/service/learning-activity-service.ts` | `recordLearningActivity`、報酬の `path` とユニットの完了の XP |
| `apps/api/src/service/attempt-service.ts` | 提出のトランザクションに `recordLearningActivity` を 1 回 |
| `apps/api/src/service/vocabulary-service.ts` | 答えのトランザクションに `recordLearningActivity` を 1 回 |
| `apps/api/src/service/learning-record-service.ts` | XP にユニットの完了 |
| `apps/api/src/controller/path/get.ts`・`celebrate.ts`・`mapper.ts`（新規） | Controller と変換 |
| `apps/api/src/controller/learning-activity/rewards-mapper.ts` | `path` |
| `apps/api/src/controller/attempt/detail.ts`・`submit.ts`・`vocabulary/review.ts` | Repository を足す |
| `apps/api/src/routes/path-router.ts`（新規） | `/api/path` |
| `apps/api/src/index.ts` | DI と `app.use("/api/path", ...)` |
| `apps/api/test/**` | 下の [テスト](#テスト)。cascade のテストの期待と `USER_OWNED_TABLES` |

## リクエスト / レスポンス

### `GET /api/path`

alice が準備運動の 1 マス目を終え、ホームでまだ演出を見ていないとき。

```json
{
  "current_tile_key": "warmup.vocabulary-1",
  "is_completed": false,
  "pending_celebration_tile_keys": ["warmup.reading-1"],
  "units": [
    {
      "completed_tile_count": 1,
      "description": "技術文書の英文に慣れる",
      "is_completed": false,
      "key": "warmup",
      "order": 1,
      "tiles": [
        {
          "completed_at": "2026-12-04T03:12:40.512Z",
          "key": "warmup.reading-1",
          "kind": "reading",
          "minutes": 10,
          "state": "completed",
          "target": { "passage_id": 42, "type": "reading" },
          "title": "読解を 1 問"
        },
        {
          "completed_at": null,
          "key": "warmup.vocabulary-1",
          "kind": "vocabulary",
          "minutes": 4,
          "state": "current",
          "target": { "type": "vocabulary" },
          "title": "単語帳を 1 回"
        },
        {
          "completed_at": null,
          "key": "warmup.reading-2",
          "kind": "reading",
          "minutes": 10,
          "state": "upcoming",
          "target": { "passage_id": null, "type": "reading" },
          "title": "読解を 1 問"
        }
      ],
      "title": "準備運動"
    }
  ]
}
```

（`tiles` は 5 つ。上は 3 つまで）

| 項目 | 意味 |
| --- | --- |
| `current_tile_key` | 現在地のマス。全部完了なら null |
| `is_completed` | 現在地が無い（全部完了） |
| `pending_celebration_tile_keys` | 演出待ちのマス（`celebrated_at` が NULL）。埋まった順。定義に無いキーは入れない |
| `units[].order` | 1 から |
| `tiles[].state` | `completed` / `current` / `upcoming`（M2）。`locked`（M5-4）・`stranded`（M3-7）は M2 では返さない |
| `tiles[].target` | 押したときの行き先。読解の `passage_id` は、完了したマスなら解いた問題（挑戦が消えていれば null）、それ以外は null（M4-1 で現在地におすすめの問題を入れる） |

### `POST /api/path/celebrations`

```json
{ "tile_keys": ["warmup.reading-1"] }
```

| 状況 | ステータス |
| --- | --- |
| 正常（知らないキー・埋まっていないキー・演出済みのキーが混じっていても） | 204 |
| `tile_keys` が空・51 個以上・文字列でない | 400 |

### `rewards.path`（結果と答えに足す）

```json
{
  "rewards": {
    "path": {
      "completed_tiles": [
        {
          "is_unit_completed": false,
          "key": "warmup.reading-1",
          "title": "読解を 1 問",
          "unit_title": "準備運動"
        }
      ]
    },
    "streak": { "current": 1, "is_first_of_day": true },
    "xp": { "breakdown": [{ "amount": 10, "count": 1, "kind": "reading_first_submission" }], "earned": 10 }
  }
}
```

`completed_tiles` は、この活動で埋まったマスをマスの順に並べた配列（D34 (3)）。活動が条件を満たして埋めたマスと、その前後に今日の分が 0 枚で活動なしで埋めた単語のマスが入る（読解の提出に続けて単語のマスを自動で埋めたら 2 つ）。何も埋まらなかったら空。ユニットを終えたマスは `is_unit_completed` が true（同じユニットで複数あれば定義の順で最後のマスだけ）で、`xp.breakdown` の最後に終えたユニットごとの `{ "amount": 20, "count": 1, "kind": "unit_completed" }` が入る。

## DB

```mermaid
erDiagram
    users ||--o{ learning_path_completions : "埋まったマス（CASCADE）"
    reading_attempts |o..o{ learning_path_completions : "読解のマスを埋めた挑戦（外部キーなし）"
    vocabulary_reviews |o..o{ learning_path_completions : "単語のマスを埋めた答え（外部キーなし）"

    learning_path_completions {
        serial id PK
        timestamp celebrated_at "NULL 可"
        timestamp completed_at
        integer reading_attempt_id "NULL 可"
        text tile_key
        text tile_kind
        integer user_id FK
        integer vocabulary_review_id "NULL 可"
        timestamp created_at
        timestamp updated_at
    }
```

| カラム | 型 | NULL | 説明 |
| --- | --- | --- | --- |
| `id` | serial | ✕ | |
| `celebrated_at` | timestamp(3) | ○ | ジャンプの演出を見せた時刻。NULL は演出待ち |
| `completed_at` | timestamp(3) | ✕ | 埋まった時刻（活動の時刻 = アプリの `now`） |
| `reading_attempt_id` | integer | ○ | 読解のマスを埋めた挑戦。外部キーなし |
| `tile_key` | text | ✕ | マスのキー（`warmup.reading-1` など） |
| `tile_kind` | text | ✕ | `PATH_TILE_KINDS` |
| `user_id` | integer | ✕ | `users` テーブルへの外部キー（CASCADE） |
| `vocabulary_review_id` | integer | ○ | 単語のマスを埋めた答え。外部キーなし。自動で埋めた単語のマスは NULL |
| `created_at` / `updated_at` | timestamp(3) | ✕ | `timestamps` |

| 名前 | 中身 |
| --- | --- |
| `learning_path_completions_user_id_fkey` | `users(id)` ON DELETE CASCADE ON UPDATE CASCADE |
| `learning_path_completions_user_id_tile_key_key` | 一意 `(user_id, tile_key)` |
| `learning_path_completions_reading_attempt_id_key` | 一意 `(reading_attempt_id) WHERE reading_attempt_id IS NOT NULL` |
| `learning_path_completions_vocabulary_review_id_key` | 一意 `(vocabulary_review_id) WHERE vocabulary_review_id IS NOT NULL` |
| `learning_path_completions_tile_kind_check` | `tile_kind IN (PATH_TILE_KINDS)` |
| `learning_path_completions_activity_check` | `reading_attempt_id` は読解のマスだけ、`vocabulary_review_id` は単語のマスだけ、両方は持たない |

新しいテーブルだけなので、既存の行の移し替えは無い（E5 は空の DB と seed 済みの DB で `db:migrate` が通ることを確かめる）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step1（M2-1） | `learning-activity-service.ts`・`LearningActivity`・`getLearningActivityRewards`・`rewards`・`calculateUnitCompletionXp`・`mergeXpAwards`・`NO_COMPLETED_UNITS` | 前提 |
| main の `submitAttempt`・`reviewVocabularyCard` のトランザクション | `transactionRunner.run` の中 | 1 行ずつ足す |
| M2-3 | ― | 依存しない（鍵は M5-4）。migration の PR を同時に開かない |

## 処理フロー

### 提出・答えでマスを埋める

```mermaid
sequenceDiagram
    participant S as submitAttempt / reviewVocabularyCard
    participant L as recordLearningActivity
    participant P as LearningPathRepository（tx）
    participant V as VocabularyRepository（tx）
    participant D as domain

    S->>S: BEGIN・提出（または答え）を保存
    S->>L: recordLearningActivity(activity, repo, { now, today, tx, userId })
    L->>P: findCompletions（tx）
    L->>D: resolvePathProgress（現在地と、現在地が始まった時刻）
    loop 現在地があり、埋めるマスがある間
        alt まだ活動でマスを埋めていない
            alt 読解の提出
                L->>D: shouldCompleteTile（現在地が読解か）
            else 単語の答え（現在地が単語のマスのときだけ）
                L->>P: findVocabularyReviewId（保存された答えか）
                L->>P: countVocabularyReviewsSince（現在地が始まった後の答えの数）
                L->>V: summarize（今日の分の残り。1 回の活動で 1 回だけ）
                L->>D: shouldCompleteTile（10 枚か残り 0）
            end
        end
        opt 活動で埋めない
            L->>V: summarize（同上）
            L->>D: shouldAutoCompleteTile（現在地が単語のマスで今日の分が 0 枚か）
        end
        L->>P: insertCompletions（ON CONFLICT DO NOTHING。入らなければ終わり）
        L->>D: resolvePathProgress（埋めたマスを足して次の現在地）
    end
    L-->>S: 埋めたマス
    S->>S: COMMIT
```

### ボードを読む・演出を見せたことを受ける

```mermaid
sequenceDiagram
    participant W as web
    participant C as PathGetController / PathCelebrateController
    participant S as learning-path-service
    participant P as LearningPathRepository

    W->>C: GET /api/path
    C->>S: getLearningPath(userId)
    S->>P: findCompletions（primary。挑戦を LEFT JOIN して passage_id）
    S->>S: resolveLearningPathProgress・演出待ちのキー
    S-->>C: 進み具合・演出待ち・passage_id
    C-->>W: 200
    W->>C: POST /api/path/celebrations { tile_keys }
    C->>S: acknowledgePathCelebrations(userId, tileKeys, { now })
    S->>P: markCelebrated（celebrated_at IS NULL の行だけ）
    C-->>W: 204
```

### 処理の流れ

1. `submitAttempt` は `insertWordLookups` の後、`reviewVocabularyCard` は `saveReview` の後に、同じトランザクションの中で `recordLearningActivity` を呼ぶ。提出が二重に届いたとき（保存済みの結果を返す分岐）と、今日の分でないカードへの答え（保存しない分岐）では呼ばない
2. 埋まったマスを `tx` で読み、`resolvePathProgress` で現在地と「現在地が始まった時刻」（直前に埋まったマスの `completed_at`）を求める。現在地が無ければ終わり。3〜6 を、埋めるマスが無くなるまで現在地を進めながら繰り返す
3. 読解の提出は、現在地が読解のマスなら埋める（`reading_attempt_id` を付ける）
4. 単語の答えは、`(user_id, client_review_id)` の行を引き、現在地が始まった後の答えの数（直前のマスが無ければ今日の答えの数）と今日の分の残り（今日の復習 + 新しい単語）を数え、10 枚以上か残り 0 なら埋める（`vocabulary_review_id` を付ける）
5. `insertCompletions` は一意の索引にぶつかったら何も入れない（同じマス・同じ活動で 2 つ埋めない）
6. 活動でマスを埋めない（現在地が活動の条件に合わない・もう活動でマスを埋めた）とき、現在地が単語のマスで今日の分が 0 枚なら、そのマスを同じ時刻で埋める（活動の ID なし。D34 (2)）。活動の前でも後でも埋めるので、読解の提出で「0 枚の単語のマス → 読解のマス → 次の 0 枚の単語のマス」と続けて埋まることがある。今日の分は 1 回の活動の中で 1 回だけ数える
7. `GET /api/path` は埋まったマスを primary から読み、`resolveLearningPathProgress` で状態を決め、演出待ち（`celebrated_at` が NULL で、定義にあるキー）を `completed_at`, `id` の順に返す
8. `POST /api/path/celebrations` は、そのユーザーの `celebrated_at` が NULL の行のうちキーが合うものだけに今の時刻を入れる
9. 報酬は、活動の ID（`reading_attempt_id` / `vocabulary_review_id`）で埋まったマスを引き、同じ `completed_at` に活動なしで埋めた単語のマスも合わせて、マスの順に返す。活動の ID を持つマスが無いとき、読解の提出は `submitted_at`（マスを埋めた now と同じ）を時刻に使う。ユニットを終えたマスがあれば、ユニットごとに `unit_completed` の XP を足す
10. `GET /api/user/stats` の XP は、終わったユニットの数（全期間）と、終わった時刻がユーザーのタイムゾーンで今週のユニットの数を足す

## 設計方針

- **活動のときに埋める**（ロードマップの M2-2。README の [資料の食い違い](../README.md#資料の食い違いと採ったもの)）。読んだときに埋める案は、M2 を入れる前の活動で最初の `GET` がマスを埋めてしまい、要件の「過去の記録でマスを埋めない」（判断の記録 #14）に反する
- **提出・答えと同じトランザクションで記録する**。活動のときにしか判定しないので、記録だけが落ちるとそのマスは二度と埋まらない。`recordLearningActivity` は Result を返さず、失敗は throw してトランザクションを巻き戻す（`transactionRunner.run` は err を返しても巻き戻さない）。業務のエラーは無い
- **単語帳の答えは users の行のロックで直列**（今の `lockUserForReview`）なので、同じユーザーの答えが同時に届いても数え間違えない。提出は `markSubmitted` の条件つきの UPDATE で同時の提出のどちらか 1 つだけが進むので、同じ挑戦で 2 回呼ばれない。異なる 2 つの提出が同時に来て同じマスを埋めようとしたときは `(user_id, tile_key)` の一意の索引で 1 つだけ入る
- **トランザクションの中の読み取りは `tx` で行う**。保存したばかりの答え・提出（新しい単語の候補）が見えないと数え間違える。`VocabularyRepository.summarize` に `tx` を受けさせる（省けば今と同じ）
- **単語の答えの数は `created_at` で比べる**。`vocabulary_reviews` テーブルには答えた時刻のカラムが無い。`completed_at`（アプリの時刻）との時計のずれは、人が操作する間隔に比べて小さいので許す。直前に埋まったマスが無い（最初のマスが単語）ときは今日の `study_date` の答えだけを数える（過去の答えで埋めない）。M2 の定義では最初のマスは読解
- **鍵は引数で受ける**。`resolvePathProgress` は鍵のユニットのキーの集合を受け、M2 は空の集合を渡す（`apps/api/src/lib/learning-path.ts` の `resolveLearningPathProgress` の 1 か所）。M5-4 でプランから作って渡す。M2-3 のプランに依存しない
- **`reading_attempt_id`・`vocabulary_review_id` に外部キーを張らない**。ソースの削除で挑戦が消えてもマスは埋まったまま残す。`ON DELETE SET NULL` の外部キーは `user-delete-cascade.test.ts`（users とその子孫への外部キーはすべて CASCADE）に落とされる。消えた挑戦は LEFT JOIN で `passage_id` が null になる
- **公開したユニットとマスのキーの並びは変えない**（D34 (1)）。ユニットの完了の XP は定義から毎回数えるので、ユニットを消したりマスを差し込んだりすると終えた人の XP が下がる。domain のテストで公開したユニットとマスのキーの並びを固定する（後ろにユニットを足すのは通る）。もし定義から消えたキーの記録があっても消さず、表示と演出で無視する
- **今日の分が 0 枚の単語のマスは、どの活動のときにも埋める**（D34 (2)）。admin が問題を非公開にしたりソースを消したりすると、単語のマスが現在地のまま今日の分が 0 枚になることがあり、マスを埋めた直後だけ見ると止まる。今日の分の集計（`summarize`）は重く、1 回の活動の中では変わらない（マスを埋めても単語帳の行は変わらない）ので 1 回だけ数える
- **報酬のマスは配列にする**（D34 (3)）。活動なしで埋めた単語のマスは活動の ID を持たないので、同じ `completed_at`（1 回の活動で埋めたマスはすべて `deps.now`）でまとめる。読解の提出は `submitted_at` も同じ `now` なので、活動の ID を持つマスが無くても引ける。単語帳の答えは答えた時刻（アプリの `now`）が記録に残らないが、答えで埋めたマスが無いのに活動なしのマスだけを埋めることは無い（現在地が単語のマスで 0 枚なら、その答えで埋まる）
- **`GET /api/path` は書き込まない・primary から読む**。提出の直後にホームへ戻ったとき、replica の遅れで埋まったマスと演出待ちが見えないのを避ける
- **全部のマスを 1 回で読む**。1 ユーザーの行は多くて数百（27 章で約 200 マス）。ページングしない
- **演出を見たことは冪等**。`celebrated_at IS NULL` の行だけを更新し、実際に更新した行を返す（step8 がイベントを送るのに使う）
- `LEARNING_PATH_UNITS` は domain の `const/` に `as const` で置く（domain の依存の向きで `const` は `types` を import できない）。型は `PathUnitDefinition` に構造で合う
- `GET /api/user/stats` のユニットの数のために、`LearningRecordRepository` に `findPathCompletions` を足す（`learning_path_completions` テーブルを読むだけ）。`getUserStats` の Repository を増やさないので、admin の `getAdminUser` の型と DI が変わらない

## 対応内容

### `packages/domain/src/const/learning-path.ts`（新規）

```ts
import { VOCABULARY_SESSION_SIZE } from "./vocabulary"

export const PATH_TILE_KINDS = ["grammar_section", "grammar_test", "reading", "vocabulary"] as const

/**
 * locked（Pro だけのマス）と stranded（定義の変更で現在地より前に差し込まれたまだのマス）は、鍵のユニットと定義の変更ができるまで現れない。
 * 値を後から足すと配布済みの mobile が知らない値を受け取るので、最初から入れる
 */
export const PATH_TILE_STATES = ["completed", "current", "locked", "stranded", "upcoming"] as const

export const VOCABULARY_TILE_REVIEW_COUNT = VOCABULARY_SESSION_SIZE

export const LEARNING_PATH_UNITS = [
  {
    description: "技術文書の英文に慣れる",
    key: "warmup",
    tiles: [
      { key: "warmup.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "warmup.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "warmup.reading-2", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "warmup.vocabulary-2", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "warmup.reading-3", kind: "reading", minutes: 10, title: "仕上げの 1 問" },
    ],
    title: "準備運動",
  },
] as const
```

`LEARNING_PATH_UNITS` の上の `/** */` に「公開したユニットは消さず、そのマスのキーと並びも変えない。足すのは後ろのユニットだけ。埋まったマスの記録はキーで引き、ユニットの完了の XP はこの定義から毎回数えるので、ユニットを消したりマスを差し込んだりすると、終えた人の XP が下がる。名前・説明・所要時間の変更はよい」を書く（D34 (1)。コードを読んでも分からない約束なので、ここだけはコメントを書く。理由はここだけに書き、テストの名前には書かない）。

### `packages/domain/src/types/learning-path.ts`（新規）

```ts
import type { PATH_TILE_KINDS, PATH_TILE_STATES } from "../const/learning-path"

export type PathTileKind = (typeof PATH_TILE_KINDS)[number]

export type PathTileState = (typeof PATH_TILE_STATES)[number]

export type PathTileDefinition =
  | { key: string; kind: "reading" | "vocabulary"; minutes: number; title: string }
  | { key: string; kind: "grammar_section"; minutes: number; sectionKey: string; title: string }
  | { chapterKey: string; key: string; kind: "grammar_test"; minutes: number; title: string }

export type PathUnitDefinition = {
  description: string
  key: string
  tiles: readonly PathTileDefinition[]
  title: string
}

export type PathCompletion = {
  completedAt: Date
  tileKey: string
}

export type PathActivityFacts =
  | { kind: "reading_submission" }
  | { answeredCount: number; kind: "vocabulary_review"; remainingCount: number }

export type PathTileProgress = {
  completedAt: Date | null
  state: PathTileState
  tile: PathTileDefinition
}

export type PathUnitProgress = {
  completedAt: Date | null
  isCompleted: boolean
  tiles: PathTileProgress[]
  unit: PathUnitDefinition
}

export type PathProgress = {
  currentTile: PathTileDefinition | null
  currentTileStartedAt: Date | null
  isCompleted: boolean
  units: PathUnitProgress[]
}
```

### `packages/domain/src/rules/learning-path.ts`（新規）

```ts
import { VOCABULARY_TILE_REVIEW_COUNT } from "../const/learning-path"
import type {
  PathActivityFacts,
  PathCompletion,
  PathProgress,
  PathTileDefinition,
  PathTileState,
  PathUnitDefinition,
  PathUnitProgress,
} from "../types/learning-path"

type IndexedTile = {
  index: number
  isLocked: boolean
  tile: PathTileDefinition
  unitIndex: number
}

const indexTiles = (units: readonly PathUnitDefinition[], lockedUnitKeys: ReadonlySet<string>): IndexedTile[] =>
  units
    .flatMap((unit, unitIndex) => unit.tiles.map((tile) => ({ isLocked: lockedUnitKeys.has(unit.key), tile, unitIndex })))
    .map((entry, index) => ({ ...entry, index }))

const findLatestDate = (dates: Date[]): Date => new Date(Math.max(...dates.map((date) => date.getTime())))

const resolveTileState = ({
  completedAt,
  currentIndex,
  entry,
  lastCompletedIndex,
}: {
  completedAt: Date | null
  currentIndex: number | null
  entry: IndexedTile
  lastCompletedIndex: number
}): PathTileState => {
  if (completedAt !== null) return "completed"
  if (entry.index === currentIndex) return "current"
  /**
   * 取り残しより先に見る（鍵のユニットのまだのマスは、現在地より前でも鍵のまま）
   */
  if (entry.isLocked) return "locked"
  if (entry.index < lastCompletedIndex) return "stranded"
  return "upcoming"
}

export const resolvePathProgress = ({
  completions,
  lockedUnitKeys,
  units,
}: {
  completions: readonly PathCompletion[]
  lockedUnitKeys: ReadonlySet<string>
  units: readonly PathUnitDefinition[]
}): PathProgress => {
  const completedAtByKey = new Map(completions.map((completion) => [completion.tileKey, completion.completedAt]))
  const entries = indexTiles(units, lockedUnitKeys)
  const lastCompleted = entries.reduce<IndexedTile | null>(
    (last, entry) => (completedAtByKey.has(entry.tile.key) ? entry : last),
    null,
  )
  const lastCompletedIndex = lastCompleted?.index ?? -1
  const current = entries.find((entry) => entry.index > lastCompletedIndex && !entry.isLocked) ?? null

  const unitProgresses = units.map((unit, unitIndex): PathUnitProgress => {
    const tiles = entries
      .filter((entry) => entry.unitIndex === unitIndex)
      .map((entry) => {
        const completedAt = completedAtByKey.get(entry.tile.key) ?? null
        return {
          completedAt,
          state: resolveTileState({ completedAt, currentIndex: current?.index ?? null, entry, lastCompletedIndex }),
          tile: entry.tile,
        }
      })
    const completedDates = tiles.flatMap((tile) => (tile.completedAt === null ? [] : [tile.completedAt]))
    const isCompleted = tiles.length > 0 && completedDates.length === tiles.length
    return { completedAt: isCompleted ? findLatestDate(completedDates) : null, isCompleted, tiles, unit }
  })

  return {
    currentTile: current?.tile ?? null,
    currentTileStartedAt: lastCompleted ? completedAtByKey.get(lastCompleted.tile.key) ?? null : null,
    isCompleted: current === null,
    units: unitProgresses,
  }
}

export const shouldCompleteTile = ({ activity, tile }: { activity: PathActivityFacts; tile: PathTileDefinition }): boolean => {
  if (activity.kind === "reading_submission") return tile.kind === "reading"
  return tile.kind === "vocabulary"
    && (activity.answeredCount >= VOCABULARY_TILE_REVIEW_COUNT || activity.remainingCount === 0)
}

export const shouldAutoCompleteTile = ({
  tile,
  vocabularyRemainingCount,
}: {
  tile: PathTileDefinition
  vocabularyRemainingCount: number
}): boolean => tile.kind === "vocabulary" && vocabularyRemainingCount === 0

export const findUnitCompletedByTile = ({ progress, tileKey }: { progress: PathProgress; tileKey: string }): PathUnitProgress | null => {
  for (const unit of progress.units) {
    const tile = unit.tiles.find((candidate) => candidate.tile.key === tileKey)
    if (!tile) continue
    if (unit.completedAt === null || tile.completedAt === null) return null
    return tile.completedAt.getTime() === unit.completedAt.getTime() ? unit : null
  }
  return null
}

export const listCompletedUnits = ({ progress }: { progress: PathProgress }): PathUnitProgress[] =>
  progress.units.filter((unit) => unit.isCompleted)
```

- 共有の tsconfig の `lib` が ES2020 なので `Array.prototype.findLast` は使わない
- 関数の上の `/** */` には、`resolvePathProgress` の「現在地は一番後ろの埋まったマスの次（取り残しに引き戻さない）」と、`findUnitCompletedByTile` の「そのマスがユニットの中で最後に埋まったときだけユニットの完了とする（取り残しを後から埋めた場合も、最後に埋めたマスで終わる。同じ時刻に埋まったマス〈活動と、続けて自動で埋めた単語のマス〉はどれも最後とみなす）」を書く

### `packages/domain/src/index.ts`（足す行）

```ts
export {
  LEARNING_PATH_UNITS,
  PATH_TILE_KINDS,
  PATH_TILE_STATES,
  VOCABULARY_TILE_REVIEW_COUNT,
} from "./const/learning-path"
```

```ts
export {
  findUnitCompletedByTile,
  listCompletedUnits,
  resolvePathProgress,
  shouldAutoCompleteTile,
  shouldCompleteTile,
} from "./rules/learning-path"
```

```ts
export type {
  PathActivityFacts,
  PathCompletion,
  PathProgress,
  PathTileDefinition,
  PathTileKind,
  PathTileProgress,
  PathTileState,
  PathUnitDefinition,
  PathUnitProgress,
} from "./types/learning-path"
```

### `packages/db/src/drizzle/schema/learning-path-completion.ts`（新規）

```ts
import { sql } from "drizzle-orm"
import { check, foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { PATH_TILE_KINDS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

export const learningPathCompletions = pgTable(
  "learning_path_completions",
  {
    id: serial("id").primaryKey(),
    celebratedAt: timestamp("celebrated_at", { mode: "date", precision: 3 }),
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }).notNull(),
    readingAttemptId: integer("reading_attempt_id"),
    tileKey: text("tile_key").notNull(),
    tileKind: text("tile_kind", { enum: PATH_TILE_KINDS }).notNull(),
    userId: integer("user_id").notNull(),
    vocabularyReviewId: integer("vocabulary_review_id"),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "learning_path_completions_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("learning_path_completions_user_id_tile_key_key").on(table.userId, table.tileKey),
    uniqueIndex("learning_path_completions_reading_attempt_id_key")
      .on(table.readingAttemptId)
      .where(sql`${table.readingAttemptId} IS NOT NULL`),
    uniqueIndex("learning_path_completions_vocabulary_review_id_key")
      .on(table.vocabularyReviewId)
      .where(sql`${table.vocabularyReviewId} IS NOT NULL`),
    check("learning_path_completions_tile_kind_check", sql`${table.tileKind} IN (${joinSqlValues(PATH_TILE_KINDS)})`),
    check(
      "learning_path_completions_activity_check",
      sql`(${table.readingAttemptId} IS NULL OR ${table.tileKind} = 'reading')
        AND (${table.vocabularyReviewId} IS NULL OR ${table.tileKind} = 'vocabulary')`,
    ),
  ],
)
```

テーブルの上の `/** */` に「`reading_attempt_id`・`vocabulary_review_id` は外部キーを張らない（ソースの削除で挑戦が消えてもマスを残す。users への外部キーだけ CASCADE）」を書く（既存のスキーマのファイルと同じく、外部キーの扱いの理由はテーブルの上に書く）。

`schema/index.ts` にファイル名の順で `export * from "./learning-path-completion"` を足す。

```bash
pnpm --filter api db:generate --name=add_learning_path_completions
pnpm --filter api db:migrate
```

### `packages/schema/src/api-schema/learning-path.ts`（新規）

```ts
import { z } from "zod"

import { PATH_TILE_KINDS, PATH_TILE_STATES } from "@repo/domain"

export const pathTileTargetSchema = z.discriminatedUnion("type", [
  z.object({ section_key: z.string(), type: z.literal("grammar_section") }),
  z.object({ chapter_key: z.string(), type: z.literal("grammar_test") }),
  z.object({ passage_id: z.number().int().nullable(), type: z.literal("reading") }),
  z.object({ type: z.literal("vocabulary") }),
])

export const pathTileSchema = z.object({
  completed_at: z.string().nullable(),
  key: z.string(),
  kind: z.enum(PATH_TILE_KINDS),
  minutes: z.number().int(),
  state: z.enum(PATH_TILE_STATES),
  target: pathTileTargetSchema,
  title: z.string(),
})

export const pathUnitSchema = z.object({
  completed_tile_count: z.number().int(),
  description: z.string(),
  is_completed: z.boolean(),
  key: z.string(),
  order: z.number().int(),
  tiles: z.array(pathTileSchema),
  title: z.string(),
})

export const getLearningPathResponseSchema = z.object({
  current_tile_key: z.string().nullable(),
  is_completed: z.boolean(),
  pending_celebration_tile_keys: z.array(z.string()),
  units: z.array(pathUnitSchema),
})

export const ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES = 50

export const acknowledgePathCelebrationsRequestSchema = z.object({
  tile_keys: z.array(z.string().min(1).max(200)).min(1).max(ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES),
})

export type PathTileTarget = z.infer<typeof pathTileTargetSchema>
export type PathTile = z.infer<typeof pathTileSchema>
export type PathUnit = z.infer<typeof pathUnitSchema>
export type GetLearningPathResponse = z.infer<typeof getLearningPathResponseSchema>
export type AcknowledgePathCelebrationsRequest = z.infer<typeof acknowledgePathCelebrationsRequestSchema>
```

既存のファイルと同じくエンドポイントごとの `// ===` の区切りと説明の `/** */` を足す。`index.ts` にファイル名の順で `export * from "./learning-path"`（`./learning-activity` の次）。

### `packages/schema/src/api-schema/learning-activity.ts`

```ts
export const completedPathTileSchema = z.object({
  is_unit_completed: z.boolean(),
  key: z.string(),
  title: z.string(),
  unit_title: z.string(),
})

export const learningActivityRewardsSchema = z.object({
  path: z.object({
    /**
     * 活動で埋めたマスと、その前後に今日の分が 0 枚で活動なしで埋めた単語のマスを、マスの順に並べる。
     * 同じユニットを終えたマスが複数あれば、最後のマスだけが is_unit_completed
     */
    completed_tiles: z.array(completedPathTileSchema),
  }),
  streak: z.object({
    current: z.number().int(),
    is_first_of_day: z.boolean(),
  }),
  xp: z.object({
    breakdown: z.array(xpBreakdownItemSchema),
    earned: z.number().int(),
  }),
})

export type CompletedPathTile = z.infer<typeof completedPathTileSchema>
```

### `apps/api/src/repository/learning-path-repository.ts`（新規）

```ts
import type { PathTileKind } from "@repo/domain"

import type { ReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type LearningPathCompletion = {
  id: number
  celebratedAt: Date | null
  completedAt: Date
  readingAttemptId: number | null
  tileKey: string
  tileKind: PathTileKind
  vocabularyReviewId: number | null
}

export type LearningPathCompletionWithPassage = LearningPathCompletion & { passageId: number | null }

export type InsertLearningPathCompletionInput = Omit<LearningPathCompletion, "id" | "celebratedAt"> & { userId: number }

export type LearningPathReadOptions = ReadOptions & { tx?: TransactionContext }

export interface LearningPathRepository {
  countVocabularyReviewsSince(userId: number, range: { since: Date | null; studyDate: string }, tx: TransactionContext): Promise<number>
  findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletionWithPassage[]>
  findVocabularyReviewId(userId: number, clientReviewId: string, tx: TransactionContext): Promise<number | null>
  insertCompletions(inputs: InsertLearningPathCompletionInput[], tx: TransactionContext): Promise<LearningPathCompletion[]>
  markCelebrated(userId: number, tileKeys: string[], celebratedAt: Date): Promise<LearningPathCompletion[]>
}
```

各メソッドの `/** */` には、`countVocabularyReviewsSince` の「`since` より後の `created_at`、`since` が null なら `studyDate` の日の答え」、`insertCompletions` の「一意の索引にぶつかった行は入れず、入った行だけを返す」、`markCelebrated` の「`celebrated_at` が NULL の行だけを更新し、更新した行を返す」を書く。`repository/index.ts` に export を足す。

### `apps/api/src/repository/drizzle/learning-path-repository.ts`（新規）

```ts
import {
  and,
  asc,
  count,
  DrizzleClient,
  eq,
  gt,
  inArray,
  isNull,
  learningPathCompletions,
  readingAttempts,
  vocabularyReviews,
} from "@repo/db"

import type {
  InsertLearningPathCompletionInput,
  LearningPathCompletion,
  LearningPathCompletionWithPassage,
  LearningPathReadOptions,
  LearningPathRepository,
} from "../learning-path-repository"
import type { TransactionContext } from "../transaction"

import { resolveDrizzleClient } from "./transaction-runner"

type LearningPathCompletionRow = typeof learningPathCompletions.$inferSelect

const convertCompletionRowToDomain = (row: LearningPathCompletionRow): LearningPathCompletion => ({
  id: row.id,
  celebratedAt: row.celebratedAt,
  completedAt: row.completedAt,
  readingAttemptId: row.readingAttemptId,
  tileKey: row.tileKey,
  tileKind: row.tileKind,
  vocabularyReviewId: row.vocabularyReviewId,
})

export class DrizzleLearningPathRepository implements LearningPathRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async countVocabularyReviewsSince(
    userId: number,
    range: { since: Date | null; studyDate: string },
    tx: TransactionContext,
  ): Promise<number> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select({ reviewCount: count() })
      .from(vocabularyReviews)
      .where(
        and(
          eq(vocabularyReviews.userId, userId),
          range.since === null ? eq(vocabularyReviews.studyDate, range.studyDate) : gt(vocabularyReviews.createdAt, range.since),
        ),
      )
    return row.reviewCount
  }

  public async findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletionWithPassage[]> {
    const rows = await this._resolveReader(options)
      .select({ completion: learningPathCompletions, passageId: readingAttempts.passageId })
      .from(learningPathCompletions)
      .leftJoin(readingAttempts, eq(readingAttempts.id, learningPathCompletions.readingAttemptId))
      .where(eq(learningPathCompletions.userId, userId))
      .orderBy(asc(learningPathCompletions.completedAt), asc(learningPathCompletions.id))
    return rows.map((row) => ({ ...convertCompletionRowToDomain(row.completion), passageId: row.passageId }))
  }

  public async findVocabularyReviewId(userId: number, clientReviewId: string, tx: TransactionContext): Promise<number | null> {
    const [row] = await resolveDrizzleClient(this._db, tx)
      .select({ id: vocabularyReviews.id })
      .from(vocabularyReviews)
      .where(and(eq(vocabularyReviews.userId, userId), eq(vocabularyReviews.clientReviewId, clientReviewId)))
    return row?.id ?? null
  }

  public async insertCompletions(inputs: InsertLearningPathCompletionInput[], tx: TransactionContext): Promise<LearningPathCompletion[]> {
    if (inputs.length === 0) return []
    const rows = await resolveDrizzleClient(this._db, tx)
      .insert(learningPathCompletions)
      .values(inputs)
      .onConflictDoNothing()
      .returning()
    return rows.map(convertCompletionRowToDomain)
  }

  public async markCelebrated(userId: number, tileKeys: string[], celebratedAt: Date): Promise<LearningPathCompletion[]> {
    if (tileKeys.length === 0) return []
    const rows = await this._db
      .update(learningPathCompletions)
      .set({ celebratedAt })
      .where(
        and(
          eq(learningPathCompletions.userId, userId),
          inArray(learningPathCompletions.tileKey, tileKeys),
          isNull(learningPathCompletions.celebratedAt),
        ),
      )
      .returning()
    return rows.map(convertCompletionRowToDomain)
  }

  private _resolveReader(options?: LearningPathReadOptions) {
    if (options?.tx) return resolveDrizzleClient(this._db, options.tx)
    return options?.fromPrimary ? this._db.$primary : this._db
  }
}
```

`drizzle/index.ts` に export を足す。`@repo/db` は `gt`・`inArray`・`isNull` を re-export 済み。

### `apps/api/src/repository/vocabulary-repository.ts`・`drizzle/vocabulary-repository.ts`

```ts
  summarize(userId: number, today: string, tx?: TransactionContext): Promise<VocabularyCounts>
```

実装の中の `this._db` を `resolveDrizzleClient(this._db, tx)` に替える（呼び出しは今のまま引数を省く）。

### `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts`

```ts
  findPathCompletions(userId: number): Promise<PathCompletion[]>
```

```ts
  public async findPathCompletions(userId: number): Promise<PathCompletion[]> {
    return this._db
      .select({ completedAt: learningPathCompletions.completedAt, tileKey: learningPathCompletions.tileKey })
      .from(learningPathCompletions)
      .where(eq(learningPathCompletions.userId, userId))
  }
```

### `apps/api/src/lib/learning-path.ts`（新規）

```ts
import { LEARNING_PATH_UNITS, type PathCompletion, type PathProgress, resolvePathProgress } from "@repo/domain"

/**
 * 鍵のユニットを作るプランの判定がまだ無いので、誰にも鍵をかけない
 */
const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

const DEFINED_TILE_KEYS: ReadonlySet<string> = new Set(LEARNING_PATH_UNITS.flatMap((unit) => unit.tiles.map((tile) => tile.key)))

export const resolveLearningPathProgress = (completions: readonly PathCompletion[]): PathProgress =>
  resolvePathProgress({ completions, lockedUnitKeys: NO_LOCKED_UNITS, units: LEARNING_PATH_UNITS })

export const isDefinedPathTileKey = (tileKey: string): boolean => DEFINED_TILE_KEYS.has(tileKey)
```

`learning-activity-service.ts`・`learning-path-service.ts`・`learning-record-service.ts` がここから import する（service の関数は `Promise<Result<T>>` を返す決まりなので、Result を返さない純関数を service に置かない）。

### `apps/api/src/service/learning-path-service.ts`（新規）

```ts
import type { PathProgress } from "@repo/domain"
import { ok, Result } from "@repo/errors"

import { isDefinedPathTileKey, resolveLearningPathProgress } from "../lib/learning-path"
import type { LearningPathCompletion, LearningPathRepository } from "../repository"

export type LearningPathView = {
  passageIdByTileKey: ReadonlyMap<string, number | null>
  pendingCelebrationTileKeys: string[]
  progress: PathProgress
}

export const getLearningPath = async (
  userId: number,
  repo: { learningPathRepository: LearningPathRepository },
): Promise<Result<LearningPathView>> => {
  const completions = await repo.learningPathRepository.findCompletions(userId, { fromPrimary: true })
  return ok({
    passageIdByTileKey: new Map(completions.map((completion) => [completion.tileKey, completion.passageId])),
    pendingCelebrationTileKeys: completions
      .filter((completion) => completion.celebratedAt === null && isDefinedPathTileKey(completion.tileKey))
      .map((completion) => completion.tileKey),
    progress: resolveLearningPathProgress(completions),
  })
}

export const acknowledgePathCelebrations = async (
  userId: number,
  tileKeys: string[],
  repo: { learningPathRepository: LearningPathRepository },
  deps: { now: Date },
): Promise<Result<LearningPathCompletion[]>> =>
  ok(await repo.learningPathRepository.markCelebrated(userId, [...new Set(tileKeys)], deps.now))
```

`findCompletions` は `completed_at`, `id` の順に返すので、演出待ちのキーもその順になる。`service/index.ts` にファイル名の順で `export * as learningPath from "./learning-path-service"`。

### `apps/api/src/service/learning-activity-service.ts`（足す）

ファイル全体（M2-1 の分を含む）。`recordLearningActivity` を足し、報酬に `path` を足す（`findActivityOccurrence` が活動の ID を `reference` で、読解の提出のマスの時刻を `tileCompletedAt` で返し、`findCompletedTiles` が埋まったマスを引く）。

```ts
import {
  calculateReadingAttemptXp,
  calculateStreak,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  findUnitCompletedByTile,
  mergeXpAwards,
  type PathTileDefinition,
  shouldAutoCompleteTile,
  shouldCompleteTile,
  type XpAward,
} from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"

import { resolveLearningPathProgress } from "../lib/learning-path"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  InsertLearningPathCompletionInput,
  LearningPathCompletion,
  LearningPathRepository,
  LearningRecordRepository,
  ReadOptions,
  TransactionContext,
  UserRepository,
  VocabularyRepository,
} from "../repository"

/**
 * 単語帳の答えは client_review_id で引く（保存されない答えがあり、保存した行の ID を答えの処理が返さないため）
 */
export type LearningActivity =
  | { attemptId: number; kind: "reading_submission" }
  | { clientReviewId: string; kind: "vocabulary_review" }

export type CompletedTileView = {
  isUnitCompleted: boolean
  key: string
  title: string
  unitTitle: string
}

export type LearningActivityRewardsView = {
  path: { completedTiles: CompletedTileView[] }
  streak: { current: number; isFirstOfDay: boolean }
  xp: XpAward
}

/**
 * completedTiles はこの活動で埋めたマスを埋めた順に並べる（活動のマスと、その前後に活動なしで埋めた単語のマス）
 */
export type RecordedLearningActivity = {
  completedTiles: LearningPathCompletion[]
}

type LearningActivityRecordRepo = {
  learningPathRepository: LearningPathRepository
  vocabularyRepository: VocabularyRepository
}

/**
 * today は活動の日（users.timezone での日付）
 */
type LearningActivityRecordDeps = {
  now: Date
  today: string
  tx: TransactionContext
  userId: number
}

type LearningActivityRewardsRepo = {
  learningPathRepository: LearningPathRepository
  learningRecordRepository: LearningRecordRepository
  userRepository: UserRepository
}

type ActivityReference = { readingAttemptId: number } | { vocabularyReviewId: number }

/**
 * tileCompletedAt はこの活動で埋めたマスの completed_at。単語帳の答えはその時刻が記録に残らないので null
 */
type ActivityOccurrence = {
  occurredAt: Date
  reference: ActivityReference
  studyDate: string
  tileCompletedAt: Date | null
  xp: XpAward
}

/**
 * 提出・答えの直後に読まれるので、replica から読むと記録がまだ見えず、404 や XP 0 になる
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

/**
 * 今日の復習と新しい単語の残りを、最初に呼ばれたときに 1 回だけ数える（1 回の活動の中ではマスを埋めても単語帳の行は変わらず、集計が重いため）
 */
const createVocabularyRemainingCounter = (repo: LearningActivityRecordRepo, deps: LearningActivityRecordDeps): () => Promise<number> => {
  let remaining: Promise<number> | null = null
  return async () => {
    remaining ??= repo.vocabularyRepository
      .summarize(deps.userId, deps.today, deps.tx)
      .then((counts) => counts.dueCount + counts.newCount)
    return remaining
  }
}

/**
 * 活動が現在地のマスの条件に合えば、埋める行を返す
 */
const buildActivityCompletion = async (
  activity: LearningActivity,
  current: { startedAt: Date | null; tile: PathTileDefinition },
  countVocabularyRemaining: () => Promise<number>,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<InsertLearningPathCompletionInput | null> => {
  const { tile } = current
  const base = { completedAt: deps.now, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId }
  if (activity.kind === "reading_submission") {
    if (!shouldCompleteTile({ activity: { kind: "reading_submission" }, tile })) return null
    return { ...base, readingAttemptId: activity.attemptId, vocabularyReviewId: null }
  }

  /**
   * 単語帳の今日の分の集計が重いので、現在地が単語のマスのときだけ数える
   */
  if (tile.kind !== "vocabulary") return null
  const reviewId = await repo.learningPathRepository.findVocabularyReviewId(deps.userId, activity.clientReviewId, deps.tx)
  if (reviewId === null) return null
  const answeredCount = await repo.learningPathRepository.countVocabularyReviewsSince(
    deps.userId,
    { since: current.startedAt, studyDate: deps.today },
    deps.tx,
  )
  const remainingCount = await countVocabularyRemaining()
  if (!shouldCompleteTile({ activity: { answeredCount, kind: "vocabulary_review", remainingCount }, tile })) return null
  return { ...base, readingAttemptId: null, vocabularyReviewId: reviewId }
}

const buildEmptyVocabularyTileCompletion = async (
  tile: PathTileDefinition,
  countVocabularyRemaining: () => Promise<number>,
  deps: LearningActivityRecordDeps,
): Promise<InsertLearningPathCompletionInput | null> => {
  if (tile.kind !== "vocabulary") return null
  if (!shouldAutoCompleteTile({ tile, vocabularyRemainingCount: await countVocabularyRemaining() })) return null
  return { completedAt: deps.now, readingAttemptId: null, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId, vocabularyReviewId: null }
}

/**
 * 現在地から順に、活動が条件に合うマスを 1 つと、今日の分が 0 枚の単語のマスを活動なしで埋める（0 枚の単語のマスは、活動のマスの前でも後でも埋める）。
 * 埋めたマスはすべて同じ completed_at（deps.now）にする。
 * deps.tx は提出・答えの保存と同じトランザクションにする（マスを埋めるのは活動のときだけなので、提出だけが残ってマスの記録が落ちると、
 * そのマスは二度と埋まらない）。失敗は throw してトランザクションごと巻き戻す
 */
export const recordLearningActivity = async (
  activity: LearningActivity,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<RecordedLearningActivity> => {
  const completions = await repo.learningPathRepository.findCompletions(deps.userId, { tx: deps.tx })
  const countVocabularyRemaining = createVocabularyRemainingCounter(repo, deps)
  const completedTiles: LearningPathCompletion[] = []
  let isActivityCompletionRecorded = false

  while (true) {
    const progress = resolveLearningPathProgress([...completions, ...completedTiles])
    if (!progress.currentTile) break
    const activityInput = isActivityCompletionRecorded
      ? null
      : await buildActivityCompletion(
        activity,
        { startedAt: progress.currentTileStartedAt, tile: progress.currentTile },
        countVocabularyRemaining,
        repo,
        deps,
      )
    const input = activityInput ?? await buildEmptyVocabularyTileCompletion(progress.currentTile, countVocabularyRemaining, deps)
    if (!input) break
    const [completed] = await repo.learningPathRepository.insertCompletions([input], deps.tx)
    /**
     * 同じマスを別の活動が同時に埋めた（一意の索引）。そちらが続きも埋める
     */
    if (!completed) break
    completedTiles.push(completed)
    if (activityInput) isActivityCompletionRecorded = true
  }
  return { completedTiles }
}

const findActivityOccurrence = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  if (activity.kind === "reading_submission") {
    const facts = await repo.learningRecordRepository.findReadingSubmissionFacts(userId, activity.attemptId, PRIMARY_READ)
    if (!facts) return null
    return {
      occurredAt: facts.submittedAt,
      reference: { readingAttemptId: activity.attemptId },
      studyDate: facts.studyDate,
      tileCompletedAt: facts.submittedAt,
      xp: calculateReadingAttemptXp(facts),
    }
  }
  const facts = await repo.learningRecordRepository.findVocabularyReviewFacts(userId, activity.clientReviewId, PRIMARY_READ)
  if (!facts) return null
  return {
    occurredAt: facts.createdAt,
    reference: { vocabularyReviewId: facts.reviewId },
    studyDate: facts.studyDate,
    tileCompletedAt: null,
    xp: calculateVocabularyReviewXp(),
  }
}

const isCompletedByActivity = (completion: LearningPathCompletion, reference: ActivityReference): boolean =>
  "readingAttemptId" in reference
    ? completion.readingAttemptId === reference.readingAttemptId
    : completion.vocabularyReviewId === reference.vocabularyReviewId

const isAutoCompletedVocabularyTile = (completion: LearningPathCompletion): boolean =>
  completion.tileKind === "vocabulary" && completion.readingAttemptId === null && completion.vocabularyReviewId === null

/**
 * この活動で埋めたマス（活動の ID を持つマスと、同じ completed_at に活動なしで埋めた単語のマス）を、定義の順に返す。定義から消えたキーのマスは返さない
 */
const findCompletedTiles = async (
  userId: number,
  occurrence: ActivityOccurrence,
  repo: LearningActivityRewardsRepo,
): Promise<CompletedTileView[]> => {
  const completions = await repo.learningPathRepository.findCompletions(userId, PRIMARY_READ)
  const activityCompletion = completions.find((completion) => isCompletedByActivity(completion, occurrence.reference))
  const completedAt = activityCompletion?.completedAt ?? occurrence.tileCompletedAt
  if (!completedAt) return []
  const completedKeys = new Set(
    completions
      .filter((completion) => completion === activityCompletion
        || (isAutoCompletedVocabularyTile(completion) && completion.completedAt.getTime() === completedAt.getTime()))
      .map((completion) => completion.tileKey),
  )

  const progress = resolveLearningPathProgress(completions)
  return progress.units.flatMap((unitProgress) => {
    const tiles = unitProgress.tiles.filter((tileProgress) => completedKeys.has(tileProgress.tile.key))
    return tiles.map((tileProgress, index): CompletedTileView => ({
      isUnitCompleted: index === tiles.length - 1 && findUnitCompletedByTile({ progress, tileKey: tileProgress.tile.key }) !== null,
      key: tileProgress.tile.key,
      title: tileProgress.tile.title,
      unitTitle: unitProgress.unit.title,
    }))
  })
}

/**
 * XP とマスは保存せず記録から求めるので、同じ活動について何度呼んでも同じ値を返す。
 * 連続日数とその日の最初の学習かは、呼んだ時点の今日（users.timezone）で決まる
 */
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
    return ok({ path: { completedTiles: [] }, streak: { current: streak.current, isFirstOfDay: false }, xp: createEmptyXpAward() })
  }

  const isTodayActivity = occurrence.studyDate === today
  const [hasEarlierActivity, completedTiles] = await Promise.all([
    isTodayActivity
      ? repo.learningRecordRepository.hasActivityBefore(
        userId,
        { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
        PRIMARY_READ,
      )
      : Promise.resolve(false),
    findCompletedTiles(userId, occurrence, repo),
  ])
  const unitCompletionXps = completedTiles.filter((tile) => tile.isUnitCompleted).map(() => calculateUnitCompletionXp())
  return ok({
    path: { completedTiles },
    streak: { current: streak.current, isFirstOfDay: isTodayActivity && !hasEarlierActivity },
    xp: mergeXpAwards([occurrence.xp, ...unitCompletionXps]),
  })
}
```

- `recordLearningActivity` は単語の答えのとき、現在地が単語のマスでなければ答えを引かず、今日の分も数えない（`summarize` の集計が重いため）。今日の分は 1 回の活動の中で 1 回だけ数える（`createVocabularyRemainingCounter`）
- 埋めた後の進み具合は、読んだ行に入った行を足して求め直す（DB を読み直さない）
- 報酬の `isFirstOfDay` は、今日の活動でなければ前の活動を調べずに false（M2-1 と同じ）

### `apps/api/src/service/attempt-service.ts`

`submitAttempt` の `repo` に `learningPathRepository`・`vocabularyRepository` を足し、`studyDate` を変数にしてトランザクションの最後で呼ぶ。

```ts
  repo: AttemptRepo & {
    learningPathRepository: LearningPathRepository
    transactionRunner: TransactionRunner
    vocabularyRepository: VocabularyRepository
  },
```

```ts
  const studyDate = formatDateInTimeZone(input.now, user.timezone)
  const submitted = await repo.transactionRunner.run(async (tx) => {
    const marked = await repo.readingAttemptRepository.markSubmitted(
      {
        ...
        studyDate,
        ...
      },
      tx,
    )
    if (!marked) return null
    await repo.readingAttemptRepository.insertAnswers(..., tx)
    await repo.readingAttemptRepository.insertWordLookups(..., tx)
    /**
     * 提出で読解のマスを埋めなかったときの報酬は、submitted_at と同じ completed_at の活動なしの単語のマスを探すので、markSubmitted の submittedAt と同じ now で埋める
     */
    await recordLearningActivity(
      { attemptId: attempt.id, kind: "reading_submission" },
      { learningPathRepository: repo.learningPathRepository, vocabularyRepository: repo.vocabularyRepository },
      { now: input.now, today: studyDate, tx, userId: input.userId },
    )
    return marked
  })
```

（`...` は今のまま）

### `apps/api/src/service/vocabulary-service.ts`

`reviewVocabularyCard` の `repo` に `learningPathRepository` を足し、`saveReview` の後で呼ぶ。

```ts
    const saved = await repo.vocabularyRepository.saveReview({ ... }, tx)
    await recordLearningActivity(
      { clientReviewId: input.clientReviewId, kind: "vocabulary_review" },
      { learningPathRepository: repo.learningPathRepository, vocabularyRepository: repo.vocabularyRepository },
      { now: deps.now, today, tx, userId },
    )
    return ok(convertCardToReviewResult(saved))
```

### `apps/api/src/service/learning-record-service.ts`

step1 の `NO_COMPLETED_UNITS` と `calculateXpFromActivities` を消し、ユニットの数を求める。

```ts
/**
 * ユニットが終わった日は、最後のマスが埋まった時刻の users.timezone での日付
 */
const countUnitsCompletedInWeek = (units: readonly PathUnitProgress[], timeZone: string, week: WeekRange): number =>
  units.filter((unit) => {
    if (unit.completedAt === null) return false
    const completedDate = formatDateInTimeZone(unit.completedAt, timeZone)
    return completedDate >= week.start && completedDate <= week.end
  }).length
```

`Promise.all` に `repo.learningRecordRepository.findPathCompletions(userId)` を足し、XP を次にする。

```ts
  const completedUnits = listCompletedUnits({ progress: resolveLearningPathProgress(pathCompletions) })
```

```ts
    xp: {
      thisWeek: calculateXpTotal({ ...weekXpActivities, completedUnitCount: countUnitsCompletedInWeek(completedUnits, user.timezone, week) }),
      total: calculateXpTotal({ ...xpActivities, completedUnitCount: completedUnits.length }),
    },
```

### `apps/api/src/controller/path/mapper.ts`（新規）

```ts
import type { GetLearningPathResponse, PathTileTarget } from "@repo/api-schema"
import type { PathTileDefinition } from "@repo/domain"

import type { LearningPathView } from "../../service/learning-path-service"

const convertTileTargetToResponse = (tile: PathTileDefinition, passageId: number | null): PathTileTarget => {
  switch (tile.kind) {
    case "grammar_section":
      return { section_key: tile.sectionKey, type: "grammar_section" }
    case "grammar_test":
      return { chapter_key: tile.chapterKey, type: "grammar_test" }
    case "reading":
      return { passage_id: passageId, type: "reading" }
    case "vocabulary":
      return { type: "vocabulary" }
  }
}

export const convertLearningPathToResponse = (view: LearningPathView): GetLearningPathResponse => ({
  current_tile_key: view.progress.currentTile?.key ?? null,
  is_completed: view.progress.isCompleted,
  pending_celebration_tile_keys: view.pendingCelebrationTileKeys,
  units: view.progress.units.map((unitProgress, index) => ({
    completed_tile_count: unitProgress.tiles.filter((tile) => tile.completedAt !== null).length,
    description: unitProgress.unit.description,
    is_completed: unitProgress.isCompleted,
    key: unitProgress.unit.key,
    order: index + 1,
    tiles: unitProgress.tiles.map((tileProgress) => ({
      completed_at: tileProgress.completedAt?.toISOString() ?? null,
      key: tileProgress.tile.key,
      kind: tileProgress.tile.kind,
      minutes: tileProgress.tile.minutes,
      state: tileProgress.state,
      target: convertTileTargetToResponse(tileProgress.tile, view.passageIdByTileKey.get(tileProgress.tile.key) ?? null),
      title: tileProgress.tile.title,
    })),
    title: unitProgress.unit.title,
  })),
})
```

### `apps/api/src/controller/path/get.ts`・`celebrate.ts`（新規）

```ts
import { Response } from "express"

import { getLearningPathResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningPathRepository } from "../../repository"
import * as service from "../../service"

import { convertLearningPathToResponse } from "./mapper"

export class PathGetController {
  constructor(private _learningPathRepository: LearningPathRepository) {}

  public async execute(req: AuthRequest, res: Response) {
    const result = await service.learningPath.getLearningPath(req.userId!, { learningPathRepository: this._learningPathRepository })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }
    return res.status(200).json(parseResponse(getLearningPathResponseSchema, convertLearningPathToResponse(result.value)))
  }
}
```

```ts
import { Response } from "express"

import { acknowledgePathCelebrationsRequestSchema } from "@repo/api-schema"

import { parseRequest } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningPathRepository } from "../../repository"
import * as service from "../../service"

export class PathCelebrateController {
  constructor(private _learningPathRepository: LearningPathRepository) {}

  public async execute(req: AuthRequest, res: Response) {
    const body = parseRequest(acknowledgePathCelebrationsRequestSchema, req.body)
    const result = await service.learningPath.acknowledgePathCelebrations(
      req.userId!,
      body.tile_keys,
      { learningPathRepository: this._learningPathRepository },
      { now: new Date() },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }
    return res.status(204).send()
  }
}
```

### `apps/api/src/routes/path-router.ts`（新規）

```ts
import { Router } from "express"

import { PathCelebrateController } from "../controller/path/celebrate"
import { PathGetController } from "../controller/path/get"

type PathRouterControllers = {
  celebrate?: PathCelebrateController
  get?: PathGetController
}

export const pathRouter = (controllers: PathRouterControllers): Router => {
  const router = Router()

  if (controllers.get) {
    const controller = controllers.get
    router.get("/", async (req, res) => controller.execute(req, res))
  }
  if (controllers.celebrate) {
    const controller = controllers.celebrate
    router.post("/celebrations", async (req, res) => controller.execute(req, res))
  }

  return router
}
```

### `apps/api/src/controller/learning-activity/rewards-mapper.ts`

```ts
import type { LearningActivityRewards } from "@repo/api-schema"

import type { LearningActivityRewardsView } from "../../service/learning-activity-service"

export const convertLearningActivityRewardsToResponse = (rewards: LearningActivityRewardsView): LearningActivityRewards => ({
  path: {
    completed_tiles: rewards.path.completedTiles.map((tile) => ({
      is_unit_completed: tile.isUnitCompleted,
      key: tile.key,
      title: tile.title,
      unit_title: tile.unitTitle,
    })),
  },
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

### Controller の Repository と `apps/api/src/index.ts`

| Controller | 足す Repository | 使い道 |
| --- | --- | --- |
| `AttemptDetailController` | `learningPathRepository` | 報酬の `path` |
| `AttemptSubmitController` | `learningPathRepository`・`vocabularyRepository` | 提出のトランザクションのマスの記録と報酬 |
| `VocabularyReviewController` | `learningPathRepository` | 答えのトランザクションのマスの記録と報酬 |

constructor の引数は名前の順にする。`index.ts` に足す。

```ts
const learningPathRepository = new DrizzleLearningPathRepository(db)
```

```ts
const pathCelebrateController = new PathCelebrateController(learningPathRepository)
const pathGetController = new PathGetController(learningPathRepository)
```

```ts
app.use("/api/path", pathRouter({ celebrate: pathCelebrateController, get: pathGetController }))
```

## 動作確認

### テスト

#### `packages/domain/test/rules/learning-path.test.ts`（新規）

```ts
import {
  findUnitCompletedByTile,
  LEARNING_PATH_UNITS,
  listCompletedUnits,
  type PathUnitDefinition,
  resolvePathProgress,
  shouldAutoCompleteTile,
  shouldCompleteTile,
} from "../../src"

const at = (iso: string): Date => new Date(iso)

const UNITS: PathUnitDefinition[] = [
  {
    description: "",
    key: "u1",
    tiles: [
      { key: "u1.reading-1", kind: "reading", minutes: 10, title: "R1" },
      { key: "u1.vocabulary-1", kind: "vocabulary", minutes: 4, title: "V1" },
    ],
    title: "U1",
  },
  {
    description: "",
    key: "u2",
    tiles: [
      { key: "u2.reading-1", kind: "reading", minutes: 10, title: "R2" },
      { key: "u2.reading-2", kind: "reading", minutes: 10, title: "R3" },
    ],
    title: "U2",
  },
]

const NONE: ReadonlySet<string> = new Set()

const statesOf = (units = UNITS, completions: { completedAt: Date; tileKey: string }[] = [], locked = NONE) =>
  resolvePathProgress({ completions, lockedUnitKeys: locked, units }).units.flatMap((unit) => unit.tiles.map((tile) => tile.state))

/**
 * 公開したユニットのキーとマスのキーの並び。ユニットを公開したら（main にマージしたら）ここに足し、後から書き換えない
 */
const RELEASED_UNIT_TILE_KEYS = [
  {
    key: "warmup",
    tileKeys: ["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2", "warmup.vocabulary-2", "warmup.reading-3"],
  },
]

describe("LEARNING_PATH_UNITS", () => {
  describe("正常系", () => {
    it("マスのキーがすべて一意で、ユニットのキーで始まる", () => {
      const keys = LEARNING_PATH_UNITS.flatMap((unit) => unit.tiles.map((tile) => tile.key))
      expect(new Set(keys).size).toBe(keys.length)
      for (const unit of LEARNING_PATH_UNITS) {
        for (const tile of unit.tiles) expect(tile.key.startsWith(`${unit.key}.`)).toBe(true)
      }
    })

    it("公開したユニットとそのマスのキーの並びが変わっていない（ユニットを後ろに足すのだけ許す）", () => {
      const releasedUnits = LEARNING_PATH_UNITS.slice(0, RELEASED_UNIT_TILE_KEYS.length)

      expect(releasedUnits.map((unit) => ({ key: unit.key, tileKeys: unit.tiles.map((tile) => tile.key) }))).toEqual(RELEASED_UNIT_TILE_KEYS)
    })
  })
})

describe("resolvePathProgress", () => {
  describe("正常系", () => {
    it("何も埋まっていなければ最初のマスが現在地で、始まった時刻は null", () => {
      const progress = resolvePathProgress({ completions: [], lockedUnitKeys: NONE, units: UNITS })
      expect(progress.currentTile?.key).toBe("u1.reading-1")
      expect(progress.currentTileStartedAt).toBeNull()
      expect(statesOf()).toEqual(["current", "upcoming", "upcoming", "upcoming"])
    })

    it("途中なら一番後ろの埋まったマスの次が現在地で、始まった時刻はそのマスの完了の時刻", () => {
      const progress = resolvePathProgress({
        completions: [{ completedAt: at("2026-12-04T01:00:00Z"), tileKey: "u1.reading-1" }],
        lockedUnitKeys: NONE,
        units: UNITS,
      })
      expect(progress.currentTile?.key).toBe("u1.vocabulary-1")
      expect(progress.currentTileStartedAt).toEqual(at("2026-12-04T01:00:00Z"))
    })

    it("ユニットの最後のマスを埋めると、次のユニットの最初が現在地になり、ユニットが完了する", () => {
      const progress = resolvePathProgress({
        completions: [
          { completedAt: at("2026-12-04T01:00:00Z"), tileKey: "u1.reading-1" },
          { completedAt: at("2026-12-04T02:00:00Z"), tileKey: "u1.vocabulary-1" },
        ],
        lockedUnitKeys: NONE,
        units: UNITS,
      })
      expect(progress.currentTile?.key).toBe("u2.reading-1")
      expect(progress.units[0]).toEqual(expect.objectContaining({ completedAt: at("2026-12-04T02:00:00Z"), isCompleted: true }))
    })

    it("最後のマスまで埋まっていれば現在地は無く、全部完了", () => {
      const progress = resolvePathProgress({
        completions: ["u1.reading-1", "u1.vocabulary-1", "u2.reading-1", "u2.reading-2"].map((tileKey, index) => ({
          completedAt: at(`2026-12-0${index + 1}T00:00:00Z`),
          tileKey,
        })),
        lockedUnitKeys: NONE,
        units: UNITS,
      })
      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(true)
    })

    it("定義を変えて現在地より前にマスを差し込んでも、埋まったマスは残り、差し込んだマスは取り残しになる", () => {
      const inserted: PathUnitDefinition[] = [
        { ...UNITS[0], tiles: [{ key: "u1.grammar-1", kind: "grammar_section", minutes: 5, sectionKey: "s.basics", title: "G" }, ...UNITS[0].tiles] },
        UNITS[1],
      ]
      expect(statesOf(inserted, [{ completedAt: at("2026-12-04T01:00:00Z"), tileKey: "u1.reading-1" }])).toEqual([
        "stranded",
        "completed",
        "current",
        "upcoming",
        "upcoming",
      ])
    })

    it("鍵のユニットのマスは現在地にせず飛ばし、鍵の状態にする", () => {
      expect(statesOf(UNITS, [], new Set(["u1"]))).toEqual(["locked", "locked", "current", "upcoming"])
    })
  })

  describe("異常系", () => {
    it("定義から消えたキーの完了は無視する", () => {
      const progress = resolvePathProgress({
        completions: [{ completedAt: at("2026-12-04T01:00:00Z"), tileKey: "removed.reading-9" }],
        lockedUnitKeys: NONE,
        units: UNITS,
      })
      expect(progress.currentTile?.key).toBe("u1.reading-1")
    })

    it("マスが 1 つも無い定義では現在地が無い", () => {
      expect(resolvePathProgress({ completions: [], lockedUnitKeys: NONE, units: [] }).isCompleted).toBe(true)
    })
  })
})

describe("shouldCompleteTile", () => {
  const reading = UNITS[0].tiles[0]
  const vocabulary = UNITS[0].tiles[1]

  describe("正常系", () => {
    it("読解の提出は読解のマスを埋める", () => {
      expect(shouldCompleteTile({ activity: { kind: "reading_submission" }, tile: reading })).toBe(true)
    })

    it("単語の答えは 10 枚目で埋める", () => {
      expect(shouldCompleteTile({ activity: { answeredCount: 10, kind: "vocabulary_review", remainingCount: 5 }, tile: vocabulary })).toBe(true)
    })

    it("10 枚に届かなくても今日の分が 0 枚になれば埋める", () => {
      expect(shouldCompleteTile({ activity: { answeredCount: 3, kind: "vocabulary_review", remainingCount: 0 }, tile: vocabulary })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("9 枚で今日の分が残っていれば埋めない", () => {
      expect(shouldCompleteTile({ activity: { answeredCount: 9, kind: "vocabulary_review", remainingCount: 1 }, tile: vocabulary })).toBe(false)
    })

    it("種類が合わなければ埋めない", () => {
      expect(shouldCompleteTile({ activity: { kind: "reading_submission" }, tile: vocabulary })).toBe(false)
      expect(shouldCompleteTile({ activity: { answeredCount: 10, kind: "vocabulary_review", remainingCount: 0 }, tile: reading })).toBe(false)
      expect(shouldCompleteTile({
        activity: { kind: "reading_submission" },
        tile: { key: "g", kind: "grammar_section", minutes: 5, sectionKey: "s", title: "G" },
      })).toBe(false)
    })
  })
})

describe("shouldAutoCompleteTile", () => {
  describe("正常系", () => {
    it("単語のマスで今日の分が 0 枚なら自動で埋める", () => {
      expect(shouldAutoCompleteTile({ tile: UNITS[0].tiles[1], vocabularyRemainingCount: 0 })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("今日の分が残っている・単語のマスでないなら埋めない", () => {
      expect(shouldAutoCompleteTile({ tile: UNITS[0].tiles[1], vocabularyRemainingCount: 1 })).toBe(false)
      expect(shouldAutoCompleteTile({ tile: UNITS[0].tiles[0], vocabularyRemainingCount: 0 })).toBe(false)
    })
  })
})

describe("findUnitCompletedByTile / listCompletedUnits", () => {
  describe("正常系", () => {
    it("ユニットの中で最後に埋まったマスのときだけユニットの完了とする", () => {
      const progress = resolvePathProgress({
        completions: [
          { completedAt: at("2026-12-04T01:00:00Z"), tileKey: "u1.reading-1" },
          { completedAt: at("2026-12-04T02:00:00Z"), tileKey: "u1.vocabulary-1" },
        ],
        lockedUnitKeys: NONE,
        units: UNITS,
      })
      expect(findUnitCompletedByTile({ progress, tileKey: "u1.vocabulary-1" })?.unit.key).toBe("u1")
      expect(findUnitCompletedByTile({ progress, tileKey: "u1.reading-1" })).toBeNull()
      expect(listCompletedUnits({ progress }).map((unit) => unit.unit.key)).toEqual(["u1"])
    })
  })

  describe("異常系", () => {
    it("ユニットが終わっていなければ null", () => {
      const progress = resolvePathProgress({
        completions: [{ completedAt: at("2026-12-04T01:00:00Z"), tileKey: "u1.reading-1" }],
        lockedUnitKeys: NONE,
        units: UNITS,
      })
      expect(findUnitCompletedByTile({ progress, tileKey: "u1.reading-1" })).toBeNull()
      expect(listCompletedUnits({ progress })).toEqual([])
    })
  })
})
```

#### `apps/api/test/service/learning-activity-service/recordLearningActivity.test.ts`（新規）

`apps/api/test/fixture/learning-path-repository-mock.ts`（新規。attempt・vocabulary・learning-path の Service のテストで共有）に `createMockLearningPathRepository`（`findCompletions` は既定で `[]`、`insertCompletions` は渡された行に `id`・`celebratedAt: null` を付けて返す）と `buildPathCompletion`（埋まったマスの 1 行）を置く。単語帳の Repository のモックは `vocabulary-service/fixtures.ts` の `createMockVocabularyRepository` を使い、テストの `setup` で `summarize` を今日の分 10 枚にする。`TX` は目印のトークン（`{ fake: "tx" } as unknown as TransactionContext`）。DB に埋まったマスを入れる `insertPathCompletion`・`insertWarmupCompletions` は `apps/api/test/fixture/learning-path.ts`（新規）。

| describe | テスト |
| --- | --- |
| 正常系 | 現在地が読解で提出 → `warmup.reading-1` を `readingAttemptId` 付きで入れ、`{ tx }` で読む |
| | 現在地が単語で 10 枚目の答え → `vocabularyReviewId` 付きで入れる。`countVocabularyReviewsSince` に直前のマスの完了の時刻を渡す |
| | 現在地が単語で 3 枚目、今日の分の残りが 0 → 埋める |
| | 読解を埋めた後、次の単語のマスで今日の分が 0 枚 → 単語のマスも同じ時刻で自動で埋め、2 行を返す |
| | 現在地の単語のマスで今日の分が 0 枚（問題が非公開にされたなど）→ 読解の提出で単語のマスを活動なしで埋め、続く読解のマスを提出で埋め、その次の 0 枚の単語のマスも埋める。今日の分は 1 回だけ数える（D34 (2)） |
| | 答えが単語のマスを埋めなかったとき、続けて 0 枚かを見るのに数え直さない |
| 異常系 | 現在地が今日の分の残っている単語のマスで読解の提出 → 何も入れない（今日の分は同じ `tx` で数える） |
| | 9 枚目で残りあり → 何も入れない |
| | 保存されなかった答え（`findVocabularyReviewId` が null） → 答えの数に入れず、今日の分が残っていれば何も入れない |
| | 全部完了 → 何も読まず（`findCompletions` の後）入れない |
| | `insertCompletions` が空（一意の索引にぶつかった） → 自動で埋めることもしない |
| | 現在地が読解のとき、単語の答えは `summarize` を呼ばない（無駄な集計をしない） |
| | 最後のマスを埋めたら、次の現在地が無いので今日の分を数えない |
| | `insertCompletions` が throw したら throw が伝わる |

#### `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts`（足す）

| テスト |
| --- |
| 提出で埋まったマスがあれば `path.completedTiles` にマスとユニットの名前、ユニットの途中なら `isUnitCompleted` が false で XP は変わらない |
| 提出に続けて活動なしで埋めた単語のマス（同じ時刻）も、マスの順に返す |
| 提出の前に活動なしで埋めた単語のマスも、提出で埋めたマスより前に返す |
| 提出で埋めたマスが無くても、提出の時刻に活動なしで埋めた単語のマスを返す |
| ユニットの最後のマスを埋めた提出は `isUnitCompleted` が true で、XP の内訳の最後に `unit_completed` の 20 |
| 同じ活動で埋めた 2 マスでユニットが終わったら、ユニットの完了は最後のマスにだけ付け、XP の 20 は 1 回 |
| 単語帳の答えで埋まったマスは答えの ID で引く |
| 異常系：ほかの提出で埋まったマス・ほかの時刻に活動なしで埋めたマスは返さない／単語帳の答えで埋めたマスが無ければ、同じ時刻の活動なしのマスも返さない／定義から消えたキーのマスは返さない／保存されなかった単語帳の答えは `findCompletions` を呼ばずに空 |

#### `apps/api/test/service/learning-path-service/`（新規）

| ファイル | テスト |
| --- | --- |
| `getLearningPath.test.ts` | 何も無い → 現在地が最初・演出待ちなし。途中 → 演出待ちが `completed_at` の順。演出済み・定義に無いキーは演出待ちに入れない。primary から読む |
| `acknowledgePathCelebrations.test.ts` | 重なったキーを 1 つにして `markCelebrated` に渡す。更新した行をそのまま返す |

#### `apps/api/test/service/attempt-service/submitAttempt.test.ts`・`vocabulary-service/reviewVocabularyCard.test.ts`（足す）

- `fixtures.ts` の repo に `learningPathRepository`・`vocabularyRepository` のモックを足す
- 提出・保存した答えのときだけ `recordLearningActivity` の分（`findCompletions` が `tx` 付きで呼ばれる）が動く。提出済みの再送・期限切れ・今日の分でないカード・同じ `client_review_id` の再送では呼ばれない
- `insertCompletions` が throw したら、`transactionRunner.run` の中で throw が伝わる（巻き戻しは実 DB のテストで確かめる。下の `attempt/submit.test.ts`）
- `getUserStats.test.ts`：ユニットの完了の 20 が、最後のマスが埋まった時刻の users.timezone の日付で今週に入るか（月曜 00:00 と前の日曜 23:59:59.999 の境目）、マスが 1 つでも欠けていれば（定義に無いキーの完了も）足さない

#### `apps/api/test/repository/learning-path-repository.test.ts`（新規、実 DB）

| テスト |
| --- |
| `insertCompletions` は入れた行を返し、同じ `(user_id, tile_key)` と同じ `reading_attempt_id`・`vocabulary_review_id` の 2 行目は入れず空を返す |
| `activity_check`：読解のマスに `vocabulary_review_id` を付けると入らない |
| `findCompletions` は `completed_at`, `id` の順で、読解のマスに挑戦の `passage_id` を付ける。挑戦の行を消すと `passage_id` が null になり、完了の行は残る。他のユーザーの行は返さない |
| `findCompletions` に `tx` を渡すと、同じトランザクションで入れたばかりの行が見える |
| `markCelebrated` は `celebrated_at` が NULL でキーが合う行だけを更新して返す。2 回目は空 |
| `countVocabularyReviewsSince` は `since` より後の `created_at` を数え、`since` が null なら `studyDate` の日の行を数える。他のユーザーは数えない |
| `findVocabularyReviewId` は `(user_id, client_review_id)` で引き、無ければ null |
| `vocabulary-repository.test.ts` の `summarize`：`tx` を渡すと、同じトランザクションで保存した答えのカードが新しい単語から外れる |
| `learning-record-repository.test.ts` の `findPathCompletions`：そのユーザーの埋まったマスのキーと時刻だけを返す |

#### `apps/api/test/controller/`（足す）

| ファイル | テスト |
| --- | --- |
| `path/get.test.ts`（新規） | 新しいユーザー → 準備運動の 5 マス、最初が現在地、演出待ちなし。読解を提出した後 → 1 マス目が完了・演出待ち・`target.passage_id` が解いた問題。全部完了。過去の提出（fixture で入れた提出済みの挑戦）では埋まらない。挑戦を消すと `passage_id` が null で完了のまま。定義に無いキーは出さない。トークンなし → 401 |
| `path/celebrate.test.ts`（新規） | 204 で `celebrated_at` が入り、`GET` の演出待ちから消える。**同じキーを 2 回送っても 204 で、`celebrated_at` が 1 回目の時刻のまま（E4）**。知らないキー → 204。空の配列・51 個 → 400 |
| `attempt/submit.test.ts` | 提出で `warmup.reading-1` が埋まり、`rewards.path.completed_tiles` に出る。**同じ挑戦を 2 回提出しても完了の行は 1 つ（E4。同時の 2 回も）**。2 問目の提出（現在地が単語のマス）ではマスが埋まらない。最後のマスの提出で `unit_completed` の 20 と stats の累計。今日の分が 0 枚（下書きの問題で調べた単語なし）なら単語のマスも同じ時刻で埋まり、`completed_tiles` に 2 つ返る。単語のマスが現在地のときに問題を非公開にして今日の分が 0 枚にすると、次の読解の提出で単語のマス・読解のマス・次の単語のマスが続けて埋まる（D34 (2)）。マスの書き込みだけが落ちる Repository を渡すと 500 で、挑戦は挑戦中のまま・回答も残らない（巻き戻し） |
| `vocabulary/review.test.ts` | 現在地が単語のマスで 10 枚答えると 10 枚目のレスポンスにだけ `completed_tiles` が入る。今日の分（3 語）を全部答えた 3 枚目で埋まる。**同じ `client_review_id` の再送で 2 つ目が埋まらない（E4）**。単語のマスが現在地になる前の答えは数えない |
| `attempt/detail.test.ts` | 提出済みの結果の `rewards.path`（API で提出したものは `warmup.reading-1`、fixture で入れた過去の提出は null） |
| `user/stats.test.ts` | 準備運動の 5 マスを埋めた（行を入れた）ユーザーの `xp.total` に 20 が入る |

#### cascade とアカウントの削除

- `apps/api/test/repository/user-delete-cascade.test.ts` の期待に `"learning_path_completions"` を名前の順（`auth_accounts` の次）に足す
- `apps/api/test/controller/user-owned-data.ts` の `USER_OWNED_TABLES` に、`learning_path_completions` テーブル（1 行入れて数える）を足す

### コマンド

```bash
pnpm lint:fix
pnpm --filter @repo/domain test
pnpm --filter @repo/db build
pnpm --filter @repo/api-schema build
pnpm --filter api db:migrate
pnpm --filter api test
pnpm typecheck
```

migration は空の DB（`docker compose` の DB を作り直して `db:migrate`）と seed 済みの dev の DB の両方で流す（E5）。

### D3 のシナリオ

レビュアーは次を自分の環境で確かめる（A2）。トークンは step1 と同じ dev-login。

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（最初） | bob。何もしない | `GET /api/path` | 5 マス、`current_tile_key` が `warmup.reading-1`、演出待ちなし |
| 正常（読解で 1 マス） | bob | web で問題を解いて提出し、`GET /api/attempt/{id}` と `GET /api/path` | 結果の `rewards.path.completed_tiles` が `warmup.reading-1` の 1 つ。パスの演出待ちが `["warmup.reading-1"]`、現在地が `warmup.vocabulary-1` |
| 正常（単語で 1 マス） | bob。続けて単語帳の 1 回分を最後まで | `GET /api/path` | 10 枚目か今日の分の最後の答えで `warmup.vocabulary-1` が埋まる |
| 正常（演出を見た） | bob | `POST /api/path/celebrations` に演出待ちのキー | 204。`GET` の演出待ちが空 |
| 境界（二重の提出） | bob | 同じ挑戦の submit を 2 回 | `learning_path_completions` テーブルの bob の行が増えない |
| 境界（過去の記録） | alice。dev の DB の alice に提出済みの挑戦が無ければ、昨日の提出済みの挑戦を SQL で入れる | `GET /api/path` | 何も埋まっていない（過去の提出で埋めない） |
| 境界（ユニットの完了） | bob。5 マスを全部埋める（SQL で 4 行入れて最後を web で解く） | 最後の提出の結果と stats | `is_unit_completed` が true、内訳に `unit_completed` の 20、`xp.total` に 20 が入る。パスは `is_completed` が true |
| 境界（今日の分が 0 枚の単語のマス） | 新しいユーザー（dev-login で作れないときは SQL で 1 人足す）。下書きにした問題の挑戦を SQL で入れる（公開中の問題の用語集が新しい単語にならないように、調べた単語なしで提出する） | 提出し、結果と `GET /api/path` | `completed_tiles` が `warmup.reading-1` と `warmup.vocabulary-1` の 2 つ。パスの現在地が `warmup.reading-2`（D34 (2)・(3)） |
| 境界（現在地のまま 0 枚になった単語のマス） | 上の続きでなく、`warmup.reading-1` だけを埋めて現在地が単語のマスのユーザー。その問題を SQL で下書きにする | 下書きの問題の挑戦をもう 1 つ提出 | `completed_tiles` が `warmup.vocabulary-1`・`warmup.reading-2`・`warmup.vocabulary-2`（今日の分が 0 枚のまま） |
| 境界（ソースの削除） | bob。admin で解いた問題のソースを削除 | `GET /api/path` | 1 マス目は完了のまま、`target.passage_id` が null |
| mobile | ― | `pnpm --filter mobile typecheck`、mobile の結果画面と単語帳 | 今のまま |

SQL で埋めるとき（`completed_at` カラムと `updated_at` カラムはタイムゾーンなしで UTC の時刻を入れる。`docker exec … psql` のセッションは Asia/Tokyo なので、`now()` のままだと 9 時間先の時刻になり、その後の単語帳の答えが `completed_at` より後にならず数えられない）：

```sql
INSERT INTO learning_path_completions (user_id, tile_key, tile_kind, completed_at, updated_at)
SELECT id, k.tile_key, k.tile_kind, (now() AT TIME ZONE 'UTC') - interval '1 hour', now() AT TIME ZONE 'UTC'
FROM users, (VALUES ('warmup.reading-1', 'reading'), ('warmup.vocabulary-1', 'vocabulary'), ('warmup.reading-2', 'reading'), ('warmup.vocabulary-2', 'vocabulary')) AS k(tile_key, tile_kind)
WHERE email = 'bob@dev.local';
```

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = (SELECT id FROM users WHERE email = 'bob@dev.local');`（D6）。

D5 の例：`GET /api/path` の 3 つの状態（最初・1 マス・全部完了）のレスポンスと、`POST /api/path/celebrations` の 204 と 400 を PR に載せる。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| マスの完了の判定の純関数に、条件に合う・合わない・鍵のマス・最後のマスのテスト（ロードマップ・E3） | `learning-path.test.ts` |
| パスの定義を変えても完了済みのマスが残るテスト（マスの ID が不変。ロードマップ） | 「差し込んでも埋まったマスは残り」「消えたキーは無視」とキーの一意のテスト |
| 同じ完了で 2 回演出待ちにならないテスト（ロードマップ・E4） | `celebrate.test.ts`・`submit.test.ts`・`review.test.ts`・repository の一意の索引 |
| ★ migration が空の DB と seed 済みの DB で流れる（E5） | 手元の結果を PR に |
| ★ 過去の記録でマスが埋まらない（要件 #14） | D3 の「過去の記録」 |
| ★ mobile の型チェックが通る（B7） | `pnpm typecheck` |
| ★ アカウントの削除で `learning_path_completions` テーブルの行も消える | cascade のテストと `delete.test.ts` |
| ★ 公開したユニットとマスのキーの並びをテストで固定する（D34 (1)） | `learning-path.test.ts` の「公開したユニットとそのマスのキーの並びが変わっていない」 |
| ★ 今日の分が 0 枚の単語のマスを、どの活動のときにも埋める（D34 (2)） | `recordLearningActivity.test.ts`・`attempt/submit.test.ts` の問題を非公開にした後の提出 |
| ★ `rewards.path.completed_tiles` に、続けて埋めたマスも含めてマスの順に返す（D34 (3)） | `getLearningActivityRewards.test.ts`・`attempt/submit.test.ts`（2 つ返る） |

## 次の step での利用

- **step3（M2-3）**：migration を作るので、この step のマージの後に PR を開く
- **step5（M2-5）**：web が `GET /api/path` でボードを描き、`current_tile_key` で主要ボタンの行き先を決める
- **step6（M2-6）**：web が `pending_celebration_tile_keys` で演出し、`POST /api/path/celebrations` を送る
- **step7（M2-7）**：web が `rewards.path.completed_tiles` で「マスを N つ進めました」を出す
- **step8（M2-8）**：`recordLearningActivity` が埋めたマス（`completedTiles`）と `acknowledgePathCelebrations` が更新した行から、イベントを送る
- **step9（M2-9）**：`recordLearningActivity` に救済を使う・増やす処理を足す
- **M3-7**：`LEARNING_PATH_UNITS` を文法の章から作る関数に替え、文法の活動で取り残しの節のマスを埋める（README の [未決 6](../README.md#未決事項)）
- **M4-1**：現在地の読解のマスの `target.passage_id` に、おすすめの問題を入れる
- **M5-4**：`resolveLearningPathProgress` にプランから作った鍵のユニットを渡し、`PathUnitDefinition` に `requiredPlan` を足す
