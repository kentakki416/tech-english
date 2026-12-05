# step2r: 学習パスから読解と単語のマスを外す（M2-2r）

O16（読解は読みたい記事を自分で選び、文法は 1 つずつ順に進める）で、ボードは文法の章の 1 本道になった（`relaunch/decisions.md` の D68）。マージ済みの M2-2（#172）は、準備運動のユニット（読解と単語の 5 マス）を `@repo/domain` の `LEARNING_PATH_UNITS` に持ち、読解の提出と単語帳の答えのトランザクションの中で現在地のマスを埋めている。この step で、読解と単語のマスと準備運動のユニットを外し、ボードを文法のマスだけで組める土台にする（D70）。

残すのは、`learning_path_completions` テーブル（`user_id`・`tile_key`・`tile_kind`・`completed_at`・`celebrated_at` の各カラムと `(user_id, tile_key)` の一意の索引）、`resolvePathProgress`（現在地・取り残し・鍵）・`findUnitCompletedByTile`・`listCompletedUnits`、`GET /api/path`・`POST /api/path/celebrations` と演出待ちの記録、報酬の `rewards.path.completed_tiles` の項目、提出と答えのトランザクションの中の `recordLearningActivity` の呼び出し、`getUserStats` のユニットの完了の XP。消すのは、準備運動のユニット、読解と単語でマスを埋める規則と処理、埋めたマスを報酬で引く処理、`reading_attempt_id` カラム・`vocabulary_review_id` カラムとその一意の索引・`learning_path_completions_activity_check`、`GET /api/path` の読解と単語の行き先。migration で `tile_kind` カラムが `reading`・`vocabulary` の行を消してから、カラムと制約を外す。

この step の後、`GET /api/path` は文法のユニットが入る M3-7a まで空（`units: []`・`current_tile_key: null`・`is_completed: false`）で、読解の提出と単語帳の答えはマスを埋めず、報酬の `path.completed_tiles` はいつも空の配列になる。XP・連続日数・週の目標のうち読解と単語の分は変わらない（D69）。web と mobile はまだ `GET /api/path` と報酬の `path` を使っていないので、見た目は変わらない。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [依存](#依存)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
  - [GET /api/path](#get-apipath)
  - [報酬の path](#報酬の-path)
  - [エラー](#エラー)
- [DB の変更](#db-の変更)
  - [既存の行の扱い](#既存の行の扱い)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [壊して確かめること（E8）](#壊して確かめることe8)
  - [migration を流す（E5）](#migration-を流すe5)
  - [コマンド](#コマンド)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・ファイル

### API

| メソッド / パス | この step の後 | 認証 |
| --- | --- | --- |
| `GET /api/path` | 文法のユニットが入る M3-7a まで `units: []`・`current_tile_key: null`・`is_completed: false`・`pending_celebration_tile_keys: []`。マスの `kind` は `grammar_section`・`grammar_test` の 2 つ、`target` は `grammar_section`・`grammar_test` の 2 つ | 必須 |
| `POST /api/path/celebrations` | 変えない | 必須 |
| `POST /api/attempt/:id/submit`・`GET /api/attempt/:id`（提出済み）・`POST /api/vocabulary/review` | `learning_path_completions` テーブルに書かない。`rewards.path.completed_tiles` はいつも空の配列（項目は残す）。`rewards.xp`・`rewards.streak` は変えない | 必須 |
| `GET /api/user/stats`（と admin のユーザーの詳細） | 形は変えない。`xp` のうちユニットの完了の分は、文法のユニットが無い間 0。読解と単語の分は変わらない | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/learning-path.ts` | `PATH_TILE_KINDS` を文法の 2 つに。`LEARNING_PATH_UNITS`・`VOCABULARY_TILE_REVIEW_COUNT` を消す |
| `packages/domain/src/types/learning-path.ts` | `PathTileDefinition` から読解と単語を消す。`PathActivityFacts` を消す。`PathProgress` の `isCompleted` の説明 |
| `packages/domain/src/rules/learning-path.ts` | `shouldCompleteTile`・`shouldAutoCompleteTile` を消す。`resolvePathProgress` はマスが 1 つも無ければ `isCompleted: false` |
| `packages/domain/src/index.ts` | 消した名前の export を外す |
| `packages/domain/test/rules/learning-path.test.ts` | 文法のマスで書き直す。準備運動の並びのテストと、消した関数のテストを消す。空のパスのテスト |
| `packages/db/src/drizzle/schema/learning-path-completion.ts` | 2 つのカラム・2 つの索引・`learning_path_completions_activity_check` を消す |
| `packages/db/drizzle/migrations/{日時}_remove_reading_vocabulary_path_tiles/`（新規） | 生成した migration の先頭に、読解と単語の行を消す `DELETE` を足す |
| `packages/schema/src/api-schema/learning-path.ts` | `pathTileTargetSchema` を文法の 2 つに。`getLearningPathResponseSchema` の説明 |
| `apps/api/src/lib/learning-path.ts` | ユニットを空にする（`LEARNING_PATH_UNITS` を読まない） |
| `apps/api/src/repository/learning-path-repository.ts`・`drizzle/learning-path-repository.ts` | `countVocabularyReviewsSince`・`findVocabularyReviewId`・`passageId`（読解の挑戦の JOIN）・2 つのカラムを消す |
| `apps/api/src/service/learning-activity-service.ts` | `recordLearningActivity` からマスを埋める処理を消す（呼び出しは残す）。`getLearningActivityRewards` から埋めたマスを引く処理を消す |
| `apps/api/src/service/learning-path-service.ts` | `passageIdByTileKey` を消す |
| `apps/api/src/service/attempt-service.ts`・`vocabulary-service.ts` | repo から `learningPathRepository`（`submitAttempt` は `vocabularyRepository` も）を外し、`recordLearningActivity` の呼び出しを新しい形にする |
| `apps/api/src/controller/path/mapper.ts` | 読解と単語の行き先を消す |
| `apps/api/src/controller/attempt/submit.ts`・`detail.ts`・`vocabulary/review.ts` | constructor から `LearningPathRepository`（`submit.ts` は `VocabularyRepository` も）を外す |
| `apps/api/src/index.ts` | 上の DI |
| `apps/api/test/**` | 下の [テスト](#テスト) |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M2-2（#172） | `learning_path_completions` テーブル、`resolvePathProgress`、`recordLearningActivity`、`GET /api/path` | 前提（マージ済み）。読解と単語の分を外す |
| M2-1（#171） | `getLearningActivityRewards`、`rewards` の形、XP の規則 | 前提。XP と連続日数は変えない |
| M2-3（#177） | migration の順番（`20261204024439_add_user_plans` の後） | 前提。この step の migration はその後ろに並ぶ |
| M3-1（#186） | ― | 関係しない（migration が無い） |

migration を作るので、M3-2 など migration を作る PR と同時に開かない（ロードマップの約束）。

## リクエスト / レスポンス

### GET /api/path

リクエストは変えない。文法のユニットが無い間のレスポンス（新しいユーザーも、準備運動を埋めていたユーザーも同じ）：

```json
{
  "current_tile_key": null,
  "is_completed": false,
  "pending_celebration_tile_keys": [],
  "units": []
}
```

| 項目 | この step の後の意味 |
| --- | --- |
| `current_tile_key` | 現在地のマスのキー。全部のマスを終えた・ユニットが無い、のどちらかなら null |
| `is_completed` | 全部のマスを終えたか。**ユニット（マス）が 1 つも無ければ false**（空のパスを「全部完了」と言わない。M2-5 は「見える章が無い」と「全部の章を終えた」を分けて出すため） |
| `pending_celebration_tile_keys` | 演出待ちのマスを埋まった順に。今のユニットに無いキーは入れない |
| `units[].tiles[].kind` | `grammar_section` か `grammar_test`（`reading`・`vocabulary` は返さない） |
| `units[].tiles[].target` | `{ section_key, type: "grammar_section" }` か `{ chapter_key, type: "grammar_test" }`（`reading`・`vocabulary` は返さない） |

### 報酬の path

`POST /api/attempt/:id/submit`・`GET /api/attempt/:id`（提出済み）・`POST /api/vocabulary/review` の `rewards`：

```json
{
  "rewards": {
    "path": { "completed_tiles": [] },
    "streak": { "current": 3, "is_first_of_day": true },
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

- `path.completed_tiles` はいつも空の配列。項目は消さない（B7・D69 (6)）
- `xp.breakdown` に `unit_completed` は入らない（読解と単語ではユニットが終わらない）。`unit_completed` の種類は `XP_BREAKDOWN_KINDS` に残す（文法のユニットで M3-7b から使う）

### エラー

変えない。

| Status | type | 条件 |
| --- | --- | --- |
| 401 | UNAUTHORIZED | token が無い・ユーザーが削除済み |
| 404 | NOT_FOUND | 提出済みの挑戦が無い（`GET /api/attempt/:id` の報酬） |

## DB の変更

```mermaid
erDiagram
    users ||--o{ learning_path_completions : "user_id（CASCADE）"
    learning_path_completions {
        serial id PK
        timestamp celebrated_at "NULL なら演出待ち"
        timestamp completed_at "NOT NULL"
        text tile_key "NOT NULL"
        text tile_kind "NOT NULL。CHECK は grammar_section と grammar_test"
        integer user_id "NOT NULL"
        timestamp created_at
        timestamp updated_at
    }
```

| 対象 | 変更 |
| --- | --- |
| `learning_path_completions` テーブルの `tile_kind` カラムが `reading`・`vocabulary` の行 | 消す（`DELETE`。生成した migration の先頭に手で足す） |
| `learning_path_completions_activity_check` | 外す（挑戦と答えの参照が無くなるため） |
| `learning_path_completions_reading_attempt_id_key`・`learning_path_completions_vocabulary_review_id_key` | 外す |
| `reading_attempt_id` カラム・`vocabulary_review_id` カラム | 外す |
| `learning_path_completions_tile_kind_check` | `('grammar_section', 'grammar_test')` に作り直す（`PATH_TILE_KINDS` から生成される） |
| `learning_path_completions_user_id_tile_key_key`・外部キー `learning_path_completions_user_id_fkey` | 変えない |

文法の活動の参照（`grammar_activity_id` カラムと一意の索引）は、今の設計のまま M3-2 の migration で足す。

### 既存の行の扱い

- **本番には出していない**（M2-2 はローカルだけ）。行があるのは開発者の dev の DB と worktree の DB だけで、中身は準備運動の 5 マス（`warmup.*`。`tile_kind` カラムは `reading`・`vocabulary`）
- 準備運動のユニットは消すので、その行は定義に無いキーになり、残しても表示・XP・演出に効かない。`tile_kind` の CHECK を文法の 2 つにすると残せないので、`DELETE` で消す（D70）
- 消えるもの：準備運動のマスの完了と演出待ち、準備運動のユニットの完了の XP（20）。読解と単語の XP は活動の記録（`reading_attempts` テーブル・`vocabulary_reviews` テーブル）から数えるので変わらない
- `tile_kind` カラムが `grammar_section`・`grammar_test` の行は、まだどこも書いていないので無い（あれば残る）
- 行数は 1 ユーザー 5 行まで。全行の `DELETE` は一瞬で終わる（品質ゲートの「行数の少ないテーブル」の扱い。`docs/tech-stack/drizzle.md` の「既存の行の値を埋める」）
- 戻し方：migration は戻さない（Drizzle は down を持たない）。戻すなら、この PR の前の commit で worktree の DB を作り直す（`DROP DATABASE` → main の dev の DB から写す → `db:migrate`）

## 処理フロー

```mermaid
sequenceDiagram
    participant C as Client
    participant Ctrl as AttemptSubmitController
    participant Svc as submitAttempt
    participant LA as recordLearningActivity
    participant R as getLearningActivityRewards
    participant DB as Postgres

    C->>Ctrl: POST /api/attempt/:id/submit
    Ctrl->>Svc: submitAttempt
    Svc->>DB: BEGIN・markSubmitted・答え・単語の参照
    Svc->>LA: recordLearningActivity（tx の中）
    LA-->>Svc: completedTiles: []（マスを埋めない）
    Svc->>DB: COMMIT
    Ctrl->>R: getLearningActivityRewards
    R->>DB: 提出の事実・学習した日（primary）
    R-->>Ctrl: xp・streak・path.completedTiles: []
    Ctrl-->>C: 200（rewards.path.completed_tiles: []）

    C->>Ctrl: GET /api/path
    Note over Ctrl: PathGetController
    Ctrl->>DB: findCompletions（primary）
    Ctrl-->>C: 200（units: []・current_tile_key: null・is_completed: false）
```

### 処理の流れ

1. 読解の提出（`submitAttempt`）と単語帳の答え（`reviewVocabularyCard`）は、今のまま活動を保存したトランザクションの中で `recordLearningActivity(activity, deps)` を呼ぶ
2. `recordLearningActivity` は `learning_path_completions` テーブルを読まず書かず、`{ completedTiles: [] }` を返す
3. 報酬（`getLearningActivityRewards`）は、活動の事実（提出・答え）と学習した日から XP と連続日数を求め、`path.completedTiles` に空の配列を返す。`learning_path_completions` テーブルを読まない
4. `GET /api/path` は `findCompletions` で埋まったマスを primary から読み、空のユニットで `resolvePathProgress` を呼ぶ（`units: []`・`currentTile: null`・`isCompleted: false`）
5. 演出待ちは、今のユニットにあるキーの行だけ（ユニットが空なので、行があっても空）
6. `getUserStats` は `findPathCompletions` で埋まったマスを読み、空のユニットで終わったユニットを数える（0。ユニットの完了の XP は 0）
7. `POST /api/path/celebrations` は今のまま、送られたキーのうち演出待ちの行に `celebrated_at` を入れる

## 設計方針

- **読解と単語ではボードを動かさない**（D69 (4)）。読解は記事を自分で選ぶので「この章の読解」という意味が無く、単語のカードは章の文法と関係が無い（D68）。マスを埋める規則・事実の型（`PathActivityFacts`）・単語のマスの「今日の分が 0 枚なら自動で埋める」（D34 (2)・D39 (1)）は、読解と単語のマスと一緒に消す。文法の規則は M3-7b で、文法の事実だけで作り直す（消した形を残さない。M3-7b は文法の活動の参照と、棚で先に終えた節の扱いが違う）
- **`recordLearningActivity` の呼び出しは残す**（D70）。提出と答えのトランザクションの中で「学習を 1 つ終えた」ときに書く処理（救済〈M2-9〉・文法のマス〈M3-7b〉）を、同じ 1 か所に足すため。この step では読解と単語に書くものが無いので、repo を受けず `{ completedTiles: [] }` を返すだけにする。使わない repo（`learningPathRepository`・`vocabularyRepository`）を受け続けると、読解と単語の提出の配線に使わない依存が残るので外す（救済の M2-9 が要る repo を足す）
- **報酬の `path` の項目は残し、空の配列を返す**（B7・D69 (6)）。mobile の型と、後で文法の完了の画面が同じ形を使うため
- **空のパスは「全部完了」にしない**（D70 (b)）。`resolvePathProgress` は、現在地が無いときに `isCompleted: true` を返していたので、マスが 1 つも無いとき（ユニットが無い・ユニットにマスが無い）は false にする。M2-5 はユニットが無いときに「文法の章を準備しています」、全部完了のときに「すべての章を終えました」を出し分ける（learning-path の README の「文法のユニット」）。判定は domain の純関数に置き、`GET /api/path` と `getUserStats` の両方が同じ規則を使う
- **ユニットは api の `lib/learning-path.ts` で空にする**。M3-7a がここを教材のカタログから組む関数に替えるので、`@repo/domain` には空の定数を置かない（domain に「パスの定義」の定数を残すと、カタログと 2 か所になる。D70 の「`GRAMMAR_PATH_UNITS` は作らない」と同じ理由）
- **migration は生成したものの先頭に `DELETE` を 1 行足す**。`tile_kind` の CHECK を作り直す前に読解と単語の行を消さないと、`ADD CONSTRAINT` が既存の行で落ちる。行数は少なく本番に無いので、別の migration に分けない（`docs/tech-stack/drizzle.md` の「行数の少ないテーブル」。`20261022061359_add_source_license_and_website_checks` と同じ書き方）
- **D34 (1) の「準備運動のユニットは消さない」を改める**（D70）。本番に出しておらず公開したユニットが無いので消してよい。「公開したユニットとマスを消さない・差し込まない」の決まりは公開（M7-3）の後に効かせ、そのテストは M3-7a が教材のカタログの公開した章の並びで作り直す。この step では準備運動の並びのテスト（`RELEASED_UNIT_TILE_KEYS`）を消す
- **`GET /api/path` の `target` から読解と単語を消すのは、項目の型を狭める変更**。B7 は「既存の項目の名前・型・意味を変えない」だが、`GET /api/path` と報酬の `path` は web も mobile もまだ使っていない（D70 (e)）。mobile の型チェックが通ることで確かめる
- 救済（M2-9）・イベント（M2-8）・文法のマス（M3-7b）は作らない。`learning_path_completions` テーブルを書くのは M3-7b まで無い（`insertCompletions` は M3-7b が使うので残す）

## 対応内容

### `packages/domain/src/const/learning-path.ts`

```ts
export const PATH_TILE_KINDS = ["grammar_section", "grammar_test"] as const

/**
 * locked（Pro だけのマス）と stranded（定義の変更で現在地より前に差し込まれたまだのマス）は、鍵のユニットと定義の変更ができるまで現れない。
 * 値を後から足すと配布済みの mobile が知らない値を受け取るので、最初から入れる
 */
export const PATH_TILE_STATES = ["completed", "current", "locked", "stranded", "upcoming"] as const
```

`VOCABULARY_SESSION_SIZE` の import、`VOCABULARY_TILE_REVIEW_COUNT`、`LEARNING_PATH_UNITS` とその上の説明を消す。

### `packages/domain/src/types/learning-path.ts`

```ts
export type PathTileDefinition =
  | { key: string; kind: "grammar_section"; minutes: number; sectionKey: string; title: string }
  | { chapterKey: string; key: string; kind: "grammar_test"; minutes: number; title: string }
```

- `PathTileDefinition` の上の説明（「読解・単語のマスは条件で満たす枠…」）を消す
- `PathActivityFacts` を消す（文法の事実は M3-7b が足す）
- `PathProgress` の上の説明を次にする

```ts
/**
 * currentTileStartedAt は定義の順で一番後ろの埋まったマスの完了の時刻。埋まったマスが無ければ null。
 * isCompleted は現在地が無い（定義の順で一番後ろの埋まったマスより後に、鍵でないマスが無い。取り残しが残っていても true）。
 * マスが 1 つも無ければ false
 */
```

### `packages/domain/src/rules/learning-path.ts`

- import から `VOCABULARY_TILE_REVIEW_COUNT` と `PathActivityFacts` を消す
- `shouldCompleteTile`・`shouldAutoCompleteTile` を消す
- `resolvePathProgress` の戻り値の `isCompleted` を次にする

```ts
  return {
    currentTile: current?.tile ?? null,
    currentTileStartedAt: lastCompleted ? completedAtByKey.get(lastCompleted.tile.key) ?? null : null,
    isCompleted: entries.length > 0 && current === null,
    units: unitProgresses,
  }
```

- `findUnitCompletedByTile` の上の説明の 2 行目を「同じ時刻に埋まったマス（1 つの活動で続けて埋めたマス）はどれも最後とみなす」にする（単語のマスの話を消す。M3-7b の続けて埋めるマスも同じ扱い）

### `packages/domain/src/index.ts`

`LEARNING_PATH_UNITS`・`VOCABULARY_TILE_REVIEW_COUNT`・`shouldAutoCompleteTile`・`shouldCompleteTile`・`PathActivityFacts` の export を外す。ほかは並びを変えない。

### `packages/db/src/drizzle/schema/learning-path-completion.ts`

```ts
import { sql } from "drizzle-orm"
import { check, foreignKey, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core"

import { PATH_TILE_KINDS } from "@repo/domain"

import { timestamps } from "./columns"
import { joinSqlValues } from "./sql-values"
import { users } from "./user"

/**
 * 学習パスの埋まったマス（1 マス 1 行）。まだのマスは行を持たない
 *
 * users の削除で cascade する（アカウント削除で進み具合も消すため）
 */
export const learningPathCompletions = pgTable(
  "learning_path_completions",
  {
    id: serial("id").primaryKey(),
    /**
     * ジャンプの演出を見せた時刻。NULL のマスが演出待ち
     */
    celebratedAt: timestamp("celebrated_at", { mode: "date", precision: 3 }),
    /**
     * 活動の時刻（アプリの now）
     */
    completedAt: timestamp("completed_at", { mode: "date", precision: 3 }).notNull(),
    /**
     * マスのキー（文法の節のキー、章末テストは {章のキー}.test）
     */
    tileKey: text("tile_key").notNull(),
    tileKind: text("tile_kind", { enum: PATH_TILE_KINDS }).notNull(),
    userId: integer("user_id").notNull(),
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
    /**
     * 同じマスを 2 回埋めない（同じ完了で 2 回演出待ちにしない）
     */
    uniqueIndex("learning_path_completions_user_id_tile_key_key").on(table.userId, table.tileKey),
    check("learning_path_completions_tile_kind_check", sql`${table.tileKind} IN (${joinSqlValues(PATH_TILE_KINDS)})`),
  ],
)
```

### migration（新規）

```bash
pnpm --filter api db:generate --name=remove_reading_vocabulary_path_tiles
```

生成された `migration.sql` を読み、`learning_path_completions_activity_check` の `DROP CONSTRAINT`、2 つの索引の `DROP INDEX`、2 つのカラムの `DROP COLUMN`、`learning_path_completions_tile_kind_check` の作り直しだけが入っていることを確かめてから、**先頭に** 次の 2 行を足す。

```sql
-- 読解と単語のマスを無くしたので、tile_kind の CHECK を文法の 2 つに作り直す前に、それらの行を消す（本番には出しておらず、行は開発の DB にだけある）
DELETE FROM "learning_path_completions" WHERE "tile_kind" IN ('reading', 'vocabulary');--> statement-breakpoint
```

`snapshot.json` は生成されたまま（`DELETE` はスナップショットに出ない）。

### `packages/schema/src/api-schema/learning-path.ts`

```ts
/**
 * マスを押したときの行き先
 */
export const pathTileTargetSchema = z.discriminatedUnion("type", [
  z.object({ section_key: z.string(), type: z.literal("grammar_section") }),
  z.object({ chapter_key: z.string(), type: z.literal("grammar_test") }),
])
```

`getLearningPathResponseSchema` の上の説明：

```ts
/**
 * ボードのレスポンススキーマ。current_tile_key は現在地が無ければ（全部完了・ユニットが無い）null。
 * is_completed はマスが 1 つも無ければ false。
 * pending_celebration_tile_keys は演出をまだ見せていないマスを埋まった順に並べる（今のユニットに無いキーは入れない）
 */
```

### `apps/api/src/lib/learning-path.ts`

```ts
import { type PathCompletion, type PathProgress, type PathUnitDefinition, resolvePathProgress } from "@repo/domain"

/**
 * 鍵のユニットを作るプランの判定がまだ無いので、誰にも鍵をかけない
 */
const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

/**
 * 文法の章からユニットを組む処理がまだ無いので、ボードにユニットは無い
 */
const PATH_UNITS: readonly PathUnitDefinition[] = []

const DEFINED_TILE_KEYS: ReadonlySet<string> = new Set(PATH_UNITS.flatMap((unit) => unit.tiles.map((tile) => tile.key)))

export const resolveLearningPathProgress = (completions: readonly PathCompletion[]): PathProgress =>
  resolvePathProgress({ completions, lockedUnitKeys: NO_LOCKED_UNITS, units: PATH_UNITS })

export const isDefinedPathTileKey = (tileKey: string): boolean => DEFINED_TILE_KEYS.has(tileKey)
```

関数の形（引数と戻り値）は変えない。M3-7a が `PATH_UNITS` をカタログから組む関数に替え、引数にユニットを足す。

### `apps/api/src/repository/learning-path-repository.ts`

```ts
import type { PathTileKind } from "@repo/domain"

import type { ReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type LearningPathCompletion = {
  id: number
  celebratedAt: Date | null
  completedAt: Date
  tileKey: string
  tileKind: PathTileKind
}

export type InsertLearningPathCompletionInput = Omit<LearningPathCompletion, "id" | "celebratedAt"> & { userId: number }

/**
 * tx を渡すと、そのトランザクションで書いたばかりの行も見える（fromPrimary より優先する）
 */
export type LearningPathReadOptions = ReadOptions & { tx?: TransactionContext }

export interface LearningPathRepository {
  /**
   * そのユーザーの埋まったマスを completed_at, id の順に全部返す
   */
  findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletion[]>
  /**
   * 一意の索引（同じマス）にぶつかった行は入れず、入った行だけを返す
   */
  insertCompletions(inputs: InsertLearningPathCompletionInput[], tx: TransactionContext): Promise<LearningPathCompletion[]>
  /**
   * そのユーザーの celebrated_at が NULL でキーが合う行だけに celebratedAt を入れ、更新した行を返す
   */
  markCelebrated(userId: number, tileKeys: string[], celebratedAt: Date): Promise<LearningPathCompletion[]>
}
```

`LearningPathCompletionWithPassage` を消す（`repository/index.ts` は `export *` なので変えない）。

### `apps/api/src/repository/drizzle/learning-path-repository.ts`

```ts
import { and, asc, DrizzleClient, eq, inArray, isNull, learningPathCompletions } from "@repo/db"

import type {
  InsertLearningPathCompletionInput,
  LearningPathCompletion,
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
  tileKey: row.tileKey,
  tileKind: row.tileKind,
})

export class DrizzleLearningPathRepository implements LearningPathRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findCompletions(userId: number, options?: LearningPathReadOptions): Promise<LearningPathCompletion[]> {
    const rows = await this._resolveReader(options)
      .select()
      .from(learningPathCompletions)
      .where(eq(learningPathCompletions.userId, userId))
      .orderBy(asc(learningPathCompletions.completedAt), asc(learningPathCompletions.id))
    return rows.map(convertCompletionRowToDomain)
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

### `apps/api/src/service/learning-activity-service.ts`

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
import type { LearningPathCompletion, LearningRecordRepository, ReadOptions, TransactionContext, UserRepository } from "../repository"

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
 * completedTiles はこの活動で埋めたマスを埋めた順に並べる
 */
export type RecordedLearningActivity = {
  completedTiles: LearningPathCompletion[]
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
  learningRecordRepository: LearningRecordRepository
  userRepository: UserRepository
}

type ActivityOccurrence = {
  occurredAt: Date
  studyDate: string
  xp: XpAward
}

/**
 * 提出・答えの直後に読まれるので、replica から読むと記録がまだ見えず、404 や XP 0 になる
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

/**
 * 活動の保存と同じトランザクション（deps.tx）の中で呼ぶ。読解の提出と単語帳の答えは学習パスのマスを埋めない（ボードは文法の活動だけで進む）
 */
export const recordLearningActivity = async (
  _activity: LearningActivity,
  _deps: LearningActivityRecordDeps,
): Promise<RecordedLearningActivity> => ({ completedTiles: [] })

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

/**
 * XP は保存せず記録から求めるので、同じ活動について何度呼んでも同じ値を返す。
 * 連続日数とその日の最初の学習かは、呼んだ時点の今日（users.timezone）で決まる。
 * 読解の提出と単語帳の答えはマスを埋めないので、path.completedTiles はいつも空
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
  const hasEarlierActivity = isTodayActivity
    && await repo.learningRecordRepository.hasActivityBefore(
      userId,
      { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
      PRIMARY_READ,
    )
  return ok({
    path: { completedTiles: [] },
    streak: { current: streak.current, isFirstOfDay: isTodayActivity && !hasEarlierActivity },
    xp: occurrence.xp,
  })
}
```

- 消すもの：`LearningActivityRecordRepo`、`ActivityReference`、`ActivityOccurrence` の `reference`・`tileCompletedAt`、`createVocabularyRemainingCounter`・`buildActivityCompletion`・`buildEmptyVocabularyTileCompletion`・`isCompletedByActivity`・`isAutoCompletedVocabularyTile`・`findCompletedTiles`、`resolveLearningPathProgress` の import、`calculateUnitCompletionXp`・`findUnitCompletedByTile`・`mergeXpAwards`・`PathTileDefinition`・`shouldAutoCompleteTile`・`shouldCompleteTile` の import
- `calculateUnitCompletionXp`・`mergeXpAwards` は domain に残す（`getUserStats` と M3-7b が使う）

### `apps/api/src/service/learning-path-service.ts`

```ts
export type LearningPathView = {
  pendingCelebrationTileKeys: string[]
  progress: PathProgress
}

export const getLearningPath = async (
  userId: number,
  repo: { learningPathRepository: LearningPathRepository },
): Promise<Result<LearningPathView>> => {
  /**
   * マスを埋めた活動の直後にホームへ戻ったときに、replica の遅れで埋まったマスと演出待ちが見えないのを避ける
   */
  const completions = await repo.learningPathRepository.findCompletions(userId, { fromPrimary: true })
  return ok({
    pendingCelebrationTileKeys: completions
      .filter((completion) => completion.celebratedAt === null && isDefinedPathTileKey(completion.tileKey))
      .map((completion) => completion.tileKey),
    progress: resolveLearningPathProgress(completions),
  })
}
```

`acknowledgePathCelebrations` は変えない。

### `apps/api/src/controller/path/mapper.ts`

```ts
import type { GetLearningPathResponse, PathTileTarget } from "@repo/api-schema"
import type { PathTileDefinition } from "@repo/domain"

import type { LearningPathView } from "../../service/learning-path-service"

const convertTileTargetToResponse = (tile: PathTileDefinition): PathTileTarget => {
  switch (tile.kind) {
  case "grammar_section":
    return { section_key: tile.sectionKey, type: "grammar_section" }
  case "grammar_test":
    return { chapter_key: tile.chapterKey, type: "grammar_test" }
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
      target: convertTileTargetToResponse(tileProgress.tile),
      title: tileProgress.tile.title,
    })),
    title: unitProgress.unit.title,
  })),
})
```

### `apps/api/src/service/attempt-service.ts`

`submitAttempt` の repo の型を M2-2 の前の形に戻す（`learningPathRepository`・`vocabularyRepository` は `recordLearningActivity` のためだけに足したもの）。

```ts
  repo: AttemptRepo & { transactionRunner: TransactionRunner },
```

トランザクションの中の呼び出し（上の説明〈「提出で読解のマスを埋めなかったときの報酬は…」〉は消す）：

```ts
    await recordLearningActivity(
      { attemptId: attempt.id, kind: "reading_submission" },
      { now: input.now, today: studyDate, tx, userId: input.userId },
    )
```

import から `LearningPathRepository`・`VocabularyRepository` を外す。

### `apps/api/src/service/vocabulary-service.ts`

```ts
  repo: { transactionRunner: TransactionRunner; userRepository: UserRepository; vocabularyRepository: VocabularyRepository },
```

```ts
    await recordLearningActivity(
      { clientReviewId: input.clientReviewId, kind: "vocabulary_review" },
      { now: deps.now, today, tx, userId },
    )
```

import から `LearningPathRepository` を外す。

### Controller と `apps/api/src/index.ts`

| Controller | constructor（名前の順） |
| --- | --- |
| `attempt/submit.ts` | `LearningRecordRepository`・`PassageRepository`・`ReadingAttemptRepository`・`TransactionRunner`・`UserRepository`（`LearningPathRepository`・`VocabularyRepository` を外す） |
| `attempt/detail.ts` | `LearningRecordRepository`・`PassageRepository`・`ReadingAttemptRepository`・`UserRepository`（`LearningPathRepository` を外す） |
| `vocabulary/review.ts` | `LearningRecordRepository`・`TransactionRunner`・`UserRepository`・`VocabularyRepository`（`LearningPathRepository` を外す） |
| `path/get.ts`・`path/celebrate.ts` | 変えない |

`submit.ts` の `submitAttempt` と報酬に渡す repo、`detail.ts`・`review.ts` の報酬（と答え）に渡す repo から `learningPathRepository`（と `vocabularyRepository`）を外す。`index.ts` は上の constructor に合わせて引数を外す（`learningPathRepository` は `PathCelebrateController`・`PathGetController` が使うので残す）。

## 動作確認

### テスト

api のテストは自分専用の DB と Redis の番号で流す（`TEST_DB_NAME=tech-english_l_test TEST_REDIS_DB=9 pnpm --filter api test`）。

| ファイル | 変えること |
| --- | --- |
| `packages/domain/test/rules/learning-path.test.ts` | `UNITS` を文法の節と章末テストで書き直す。`LEARNING_PATH_UNITS` の describe・`RELEASED_UNIT_TILE_KEYS`・`shouldCompleteTile`・`shouldAutoCompleteTile` の describe を消す。「マスが 1 つも無い定義」を「現在地が無く、全部完了にしない」に直し、「マスの無いユニットだけの定義」も足す |
| `apps/api/test/fixture/learning-path.ts` | `insertWarmupCompletions` を消す。`insertPathCompletion` の説明を「既定は演出待ち」にする |
| `apps/api/test/fixture/learning-path-repository-mock.ts` | `countVocabularyReviewsSince`・`findVocabularyReviewId` を消す。`buildPathCompletion` の既定を文法の節のマス（`passive-voice.basics`・`grammar_section`）にし、`passageId`・2 つのカラムを消す |
| `apps/api/test/repository/learning-path-repository.test.ts` | 消したメソッド・読解の挑戦の JOIN・2 つの一意の索引のテストを消す。行の種類を文法にする。`tile_kind` に `reading` を入れると CHECK で落ちるテストを足す |
| `apps/api/test/service/learning-activity-service/recordLearningActivity.test.ts` | 書き直す：読解の提出・単語帳の答えで `{ completedTiles: [] }` |
| `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts` | マスの describe を消す（XP・連続日数・404・401 のテストは残す）。`learningPathRepository` を setup から外す |
| `apps/api/test/service/learning-path-service/getLearningPath.test.ts` | 書き直す：ユニットが無い、埋まったマスの行があっても演出待ちに入れない |
| `apps/api/test/controller/path/get.test.ts` | 書き直す：新しいユーザー・読解を提出した後・マスの行があるユーザーの 3 つで空のパス |
| `apps/api/test/controller/path/celebrate.test.ts` | 入れる行を文法のマスにする |
| `apps/api/test/controller/attempt/submit.test.ts` | マスの it（準備運動を埋める・自動で埋める・ユニットの完了・巻き戻し）を消し、「行が増えず `completed_tiles` が空」を足す。controller の constructor |
| `apps/api/test/controller/vocabulary/review.test.ts` | 同上（単語のマスの it を消し、「行が増えず `completed_tiles` が空」を足す） |
| `apps/api/test/controller/attempt/detail.test.ts`・`in-progress.test.ts` | controller の constructor。提出済みの報酬の `path` を空にする |
| `apps/api/test/service/attempt-service/submitAttempt.test.ts`・`vocabulary-service/reviewVocabularyCard.test.ts` | repo から `learningPathRepository`（と `vocabularyRepository`）を外し、マスの期待を消す。トランザクションの中の失敗が伝わるテストは、失敗させる処理を `insertCompletions` から活動の保存（`insertWordLookups` など）に替える |
| `apps/api/test/controller/user/stats.test.ts` | 「準備運動の 5 マスを埋めたら XP に 20」を「埋まったマスの行があっても、ユニットが無い間はユニットの完了の XP が 0」に替える。読解と単語の XP の it は変えない（D70 (d)） |
| `apps/api/test/service/learning-record-service/getUserStats.test.ts` | 準備運動の 2 つの it を「埋まったマスがあってもユニットの完了の XP は 0」に替える |
| `apps/api/test/controller/user-owned-data.ts`・`test/repository/learning-record-repository.test.ts` | 入れる行を文法のマスにする |

#### `packages/domain/test/rules/learning-path.test.ts`（抜粋）

```ts
const SECTION_1: PathTileDefinition = { key: "c1.basics", kind: "grammar_section", minutes: 9, sectionKey: "c1.basics", title: "S1" }
const SECTION_2: PathTileDefinition = { key: "c1.practice", kind: "grammar_section", minutes: 10, sectionKey: "c1.practice", title: "S2" }
const TEST_1: PathTileDefinition = { chapterKey: "c1", key: "c1.test", kind: "grammar_test", minutes: 10, title: "T1" }

const UNITS: PathUnitDefinition[] = [
  { description: "", key: "c1", tiles: [SECTION_1, SECTION_2], title: "U1" },
  {
    description: "",
    key: "c2",
    tiles: [
      { key: "c2.basics", kind: "grammar_section", minutes: 9, sectionKey: "c2.basics", title: "S3" },
      { chapterKey: "c2", key: "c2.test", kind: "grammar_test", minutes: 10, title: "T2" },
    ],
    title: "U2",
  },
]

describe("resolvePathProgress", () => {
  describe("異常系", () => {
    it("ユニットが 1 つも無ければ現在地が無く、全部完了にしない", () => {
      const progress = resolve([complete("removed.basics", "2026-12-04T01:00:00Z")], { units: [] })

      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(false)
      expect(progress.units).toEqual([])
    })

    it("マスの無いユニットしか無ければ、全部完了にしない", () => {
      const progress = resolve([], { units: [{ description: "", key: "empty", tiles: [], title: "E" }] })

      expect(progress.currentTile).toBeNull()
      expect(progress.isCompleted).toBe(false)
    })
  })
})
```

ほかの it（現在地・取り残し・鍵・`findUnitCompletedByTile`・`listCompletedUnits`）は、マスの種類を文法に替えるだけで、確かめることは変えない。差し込みのテストの差し込むマスは `TEST_1` などの文法のマスにする。

#### `apps/api/test/controller/path/get.test.ts`（抜粋）

```ts
const EMPTY_PATH = { current_tile_key: null, is_completed: false, pending_celebration_tile_keys: [], units: [] }

describe("GET /api/path", () => {
  describe("正常系", () => {
    it("文法のユニットが無い間、新しいユーザーは空のパスで、全部完了とは言わない", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual(EMPTY_PATH)
    })

    it("読解を提出しても、パスは空のまま（マスの行も増えない）", async () => {
      const { token, user } = await createTestUser()
      await submitNewAttempt(token, user.id)

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.body).toEqual(EMPTY_PATH)
      expect(await testDb.$count(learningPathCompletions, eq(learningPathCompletions.userId, user.id))).toBe(0)
    })
  })

  describe("異常系", () => {
    it("今のユニットに無いキーの行（演出待ち）は、マスにも演出待ちにも出さない", async () => {
      const { token, user } = await createTestUser()
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T01:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.body).toEqual(EMPTY_PATH)
    })
  })
})
```

#### `apps/api/test/controller/attempt/submit.test.ts`（足す it）

```ts
    it("読解の提出では learning_path_completions に行が増えず、rewards.path.completed_tiles は空の配列", async () => {
      const { token, user } = await createTestUser()
      const { attempt } = await createInProgressAttempt(user.id)

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildSubmitBody())

      expect(res.status).toBe(200)
      expect(res.body.rewards.path).toEqual({ completed_tiles: [] })
      expect(await selectPathCompletions(user.id)).toEqual([])
    })
```

（`createInProgressAttempt`・`buildSubmitBody` はファイルの今の helper の名前に合わせる）

`review.test.ts` にも同じ形の it を足す（今日の分のカードに答え、`rewards.path` が `{ completed_tiles: [] }`、行が 0）。

#### `apps/api/test/controller/user/stats.test.ts`（替える it）

```ts
    it("埋まったマスの行があっても、文法のユニットが無い間はユニットの完了の XP が入らない", async () => {
      const { token, user } = await createTestUser()
      for (const [index, tileKey] of ["passive-voice.basics", "passive-voice.practice"].entries()) {
        await insertPathCompletion(user.id, { completedAt: new Date(Date.UTC(2026, 11, 1, index)), tileKey, tileKind: "grammar_section" })
      }
      await insertPathCompletion(user.id, { completedAt: new Date(Date.UTC(2026, 11, 1, 3)), tileKey: "passive-voice.test", tileKind: "grammar_test" })

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.xp).toEqual({ this_week: 0, total: 0 })
    })
```

### 壊して確かめること（E8）

足した・書き直したテストが確かめている振る舞いごとに実装を 1 か所壊し、落ちることを確かめてから戻す。結果は PR 本文の「テスト」の「壊して確かめたこと」に書く。

| 振る舞い | 壊し方 | 落ちるテスト |
| --- | --- | --- |
| 空のパスを全部完了と言わない | `resolvePathProgress` の `entries.length > 0 &&` を消す | domain の「ユニットが 1 つも無ければ…」、`path/get.test.ts` の 3 つ、`getLearningPath.test.ts` |
| 読解の提出・単語帳の答えで行が増えない | `recordLearningActivity` で `insertCompletions` を呼ぶ処理を一時的に戻す（M2-2 の形） | `submit.test.ts`・`review.test.ts` の「行が増えず…」 |
| 報酬の `completed_tiles` が空 | `getLearningActivityRewards` の `path` にダミーのマスを入れる | `getLearningActivityRewards.test.ts` の XP の it（`toEqual` で `path` まで見ている）、`submit.test.ts`・`review.test.ts`・`detail.test.ts` |
| ユニットが無い間はユニットの完了の XP が 0 | `getUserStats` の `listCompletedUnits(...)` を、埋まったマスの行があれば 1 ユニット返す形にする | `stats.test.ts`・`getUserStats.test.ts` の替えた it |
| `tile_kind` は文法の 2 つだけ | migration を当てる前の DB でテストを流す（CHECK が 4 つのまま） | `learning-path-repository.test.ts` の「`reading` を入れると CHECK で落ちる」 |

### migration を流す（E5）

空の DB と、準備運動のマスの行がある DB の両方で流し、結果を PR 本文に書く。

```bash
# 空の DB
docker exec tech-english-postgres psql -U postgres -c 'CREATE DATABASE "tech-english_l_m22r_empty"'
DB_NAME=tech-english_l_m22r_empty pnpm --filter api db:migrate

# 準備運動のマスの行がある DB：main の migration（この step の migration の前）まで流し、seed とマスの行を入れる
docker exec tech-english-postgres psql -U postgres -c 'CREATE DATABASE "tech-english_l_m22r_seeded"'
DB_NAME=tech-english_l_m22r_seeded pnpm --filter api db:migrate      # migration のフォルダを作る前に流す
DB_NAME=tech-english_l_m22r_seeded pnpm --filter api db:seed
DB_NAME=tech-english_l_m22r_seeded pnpm --filter api db:seed:sample-passages
# alice の準備運動の 5 マス（読解と単語。挑戦と答えの参照つき）と、文法のマスの行を 1 つ入れる（SQL）

# migration のフォルダを作った後に、この step の migration だけを流す
DB_NAME=tech-english_l_m22r_seeded pnpm --filter api db:migrate
```

migration のフォルダを作る前の状態は、作業の順（スキーマを変えて `db:generate` する前に seed 済みの DB を作る）で用意する。`git stash` は使わない。

確かめること：

| DB | 確かめること |
| --- | --- |
| 空 | migration が通る。`\d learning_path_completions` に `reading_attempt_id`・`vocabulary_review_id` が無く、`tile_kind` の CHECK が文法の 2 つ |
| seed 済み | migration が通る。`tile_kind` カラムが `reading`・`vocabulary` の行が 0、文法のマスの行は残る。`reading_attempts` テーブル・`vocabulary_reviews` テーブルの行は変わらない。`GET /api/user/stats` の `xp.total` が、流す前から 20（ユニットの完了）だけ減る |

終わったら 2 つの DB を DROP する。

### コマンド

```bash
pnpm --filter @repo/domain test
pnpm --filter @repo/domain build && pnpm --filter @repo/db build && pnpm --filter @repo/api-schema build
TEST_DB_NAME=tech-english_l_test TEST_REDIS_DB=9 pnpm --filter api test
pnpm --filter mobile typecheck
pnpm --filter web typecheck
pnpm lint:fix
```

### D3 のシナリオ

worktree の dev の DB（main の dev の DB から写したもの）に migration を流し、api を 8680 で起動して `curl` で確かめる。ユーザーは `pnpm --filter api issue-test-token` の token。

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常（空のパス） | bob（パスの記録なし） | `GET /api/path` | `units: []`・`current_tile_key: null`・`is_completed: false`・`pending_celebration_tile_keys: []` |
| 正常（読解の提出） | alice（Free）。公開中の問題を開始 | `POST /api/attempt/:id/submit` → `GET /api/attempt/:id` → `GET /api/path` | 提出と結果の `rewards.path.completed_tiles` が `[]`、`rewards.xp` は今までどおり（初めてなら 10 + 正解 × 5）。`learning_path_completions` テーブルの行が増えない。パスは空のまま |
| 正常（単語帳の答え） | alice。今日の分のカードがある | `POST /api/vocabulary/review` | `rewards.path.completed_tiles` が `[]`、`rewards.xp.earned` が 1。行が増えない |
| 境界（migration の前に準備運動を終えていた） | alice。migration の前に準備運動の 5 マスの行を入れておく（seed 済みの DB の手順） | migration の後に `GET /api/path`・`GET /api/user/stats` | パスは空、`xp.total` がユニットの完了の 20 だけ減り、読解と単語の分は同じ |
| エラー | token なし | `GET /api/path` | 401 |

データの戻し方：dev の DB の写しは PR を閉じたら DROP する（`DROP DATABASE IF EXISTS "tech-english_dev_l_m22r" WITH (FORCE)`）。提出した挑戦と答えは写しの DB の中だけ。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| (a) 読解の提出と単語帳の答えで `learning_path_completions` テーブルに行が増えず、報酬の `path.completed_tiles` が空の配列（項目は残す。B7） | `submit.test.ts`・`review.test.ts`・`detail.test.ts`、D3 の「読解の提出」「単語帳の答え」 |
| (b) 文法のユニットが無い間の `GET /api/path` が `units: []`・`current_tile_key: null`・`is_completed: false` | `path/get.test.ts`・`getLearningPath.test.ts`・domain の「ユニットが 1 つも無ければ…」、D3 の「空のパス」 |
| (c) migration が、空の DB と、準備運動のマスの行がある seed 済みの DB の両方で流れる（E5） | [migration を流す](#migration-を流すe5) の結果を PR 本文に |
| (d) XP のうち読解と単語の分が変わらない。ユニットの完了の XP は文法のユニットが無い間 0 | `stats.test.ts` の XP の it（変えずに通る）と替えた it、`getUserStats.test.ts` |
| 提出と答えのトランザクションの中の `recordLearningActivity` の呼び出しが残っている（M2-8・M2-9 が足す場所） | `attempt-service.ts`・`vocabulary-service.ts` の差分（`transactionRunner.run` の中） |
| (e) mobile の型チェックが通る（B7） | `pnpm --filter mobile typecheck` |
| 足したテストを壊して確かめた（E8） | [壊して確かめること](#壊して確かめることe8) の結果を PR 本文の「壊して確かめたこと」に |
| `pnpm test`・`pnpm typecheck`（全体。`--concurrency=2`）・lint が通る（E1・F1） | PR を出す直前に 1 回 |

## 次の step での利用

- **M3-7a（学習パスを文法の章から組む）**：`apps/api/src/lib/learning-path.ts` の `PATH_UNITS` を、教材のカタログから組む関数に替える（`resolveLearningPathProgress`・`isDefinedPathTileKey` にユニットを渡す形にする）。`PathTileDefinition` の節のマスに節の種類、`PathUnitDefinition` に `chapterKey`、`GET /api/path` に `units[].chapter_key`・`target.section_type` を足す。公開した章の節のキーの並びを固定するテストと、ユニットの完了の XP の週の境目のテスト（この step で準備運動の分を消した）を、文法のユニットで足す
- **M3-2（文法の進み具合と採点）**：`learning_path_completions` テーブルに `grammar_activity_id` カラムと一意の索引を足す migration は、`learning_path_completions_activity_check` を作り直さず（この step で無くなった）、カラムと索引だけを足す。`recordLearningActivity` に文法の活動を渡す（パスは埋めない）。grammar の step2 の該当の記述（`activity_check` の作り直し・`buildActivityCompletion`）は、M3-2 の着手の前に直す
- **M3-7b（文法の活動でマスを埋める）**：`recordLearningActivity` と報酬に、文法の活動でマスを埋める処理と埋めたマスを引く処理を足す。repo（`learningPathRepository` など）は文法の活動の呼び出しにだけ渡す（読解と単語の配線に戻さない）
- **M2-9（救済）**：`recordLearningActivity` に repo を足し（救済の Repository）、提出と答えの呼び出しに渡す
- **M2-5（ボード）**：`GET /api/path` の `units` が空なら「文法の章を準備しています」、`is_completed` が true なら「すべての章を終えました」を出す（`is_completed` は空のときに false）
- **この step で作らないもの**：文法のマスを埋める規則（M3-7b）、公開した章の並びの固定のテスト（M3-7a）、救済（M2-9）、イベント（M2-8）。`VocabularyRepository.summarize` の `tx` の引数（M2-2 で足した）は、使う所が無くなるが、Repository の読み方として残す
