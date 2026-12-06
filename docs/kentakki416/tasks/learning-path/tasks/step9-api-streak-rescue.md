# step9: 連続日数の救済（M2-9）

> **着手の前の注（M2-9 の担当 L2、2026-12-06）**：下の本文は M2-2r・M3-2・M3-7c（#219）・M2-12（#224）より前に書いたもの。今の main に合わせ、次のように読み替えて実装する（本文の書き直しはしない）。
>
> 1. **救済の処理は `learning-activity-service.ts` の `recordStreakRescue(repo, { today, tx, userId })`**（`recordGrammarPathActivity` と同じく `Result` を返さない補助）。呼ぶのは読解の提出（`submitAttempt`）・単語帳の答え（`reviewVocabularyCard`）・文法の答え（`answerGrammarExercise`）・節の完了（`completeGrammarSection`）・章末テストの採点（`submitGrammarTest`）の 5 つのトランザクションで、**活動の行を書いたときだけ**（再送・提出済み・今日の分でないカードへの答えでは呼ばない）。`today` はその活動の `study_date`（完了・採点は M3-7c のとおりロックの後に決めた時刻の日付）。`RecordedLearningActivity`・`LearningActivityRecordRepo` は作らない
> 2. **users の行のロックを `UserRepository.lockUser(userId, tx)` の 1 つにまとめる**（D84 (1) (d) の決め。推奨）。文法の `GrammarProgressRepository.lockUser` と単語帳の `VocabularyRepository.lockUserForReview` を消し、本文の `lockUserForStreak` も作らない。どれも `users` テーブルの行を `FOR NO KEY UPDATE` で取る同じクエリで、救済の処理も同じ行を取るため、置き場所を `users` テーブルの Repository の 1 か所にする。`recordStreakRescue` は最初に `lockUser` を呼ぶ（単語帳・文法は同じトランザクションで 2 回目のロックになり、待たない）。読解の提出もこれで直列になる
> 3. **`planStreakRescue` は救済の行を受け、使う組（`{ id, usedOn }` の一覧。型 `StreakRescueUse` は `@repo/domain`）を返す**（本文の `availableCount` と `listAvailableRescues` の代わり）。使えるのは「`used_on` が NULL で、`earned_on` が空きの最初の日より前」の行。普段は本文の「今日より前」と同じだが、ソースの削除で挑戦の行が消え、増えた日より前の空きができても、`streak_rescues_used_on_check` に当たって学習の記録ごと 500 にならないようにするため
> 4. **イベントは作らない**：M2-8 がまだマージされておらず、`EVENT_NAMES` に path のイベントも無い。`recordStreakRescue` は `{ earned, usedDates }` を返すだけにし、M2-8 がそこからイベントを作る
> 5. **`findStudyDates` の `tx`**：`read-options.ts` に `TransactionReadOptions`（`ReadOptions & { tx?: TransactionContext }`）を足し、`findStudyDates` と `StreakRescueRepository.findByUserId` で使う
> 6. **`LearningActivity` に `grammar_answer` は足さない**（D82 (2) (a) の 1 つ）。救済の処理は活動の種類を受けず、文法の答えの API は報酬を返さないため
> 7. 報酬の今日は M2-12（#224）のとおり `findUserForStudyDate`（primary）の timezone で決まる。救済の行も primary（`PRIMARY_READ`）から読む
> 8. PR #230 のレビューで足したこと：`recordStreakRescue` はその日の 2 回目の活動（`hasMultipleActivitiesOn`）なら学習した日を読まずに返す（2 回目からは何も変わらないため）。増やす条件の連続日数は今日より後の学習した日を数えない（西へ移動した直後に、さかのぼって増やさない）。`calculateStreak` は学んだ日を含まない救済の日だけの区間を今の連続日数にせず、`planStreakRescue` は空きの前の救済の日から学んだ日までたどれなければ使わない（学んだ日の行が後から消えたとき）。読解の提出は挑戦の行より先に `users` の行を取る（アカウントの削除とロックの順をそろえる）

> **D79（2026-12-05）**：M2-2r で、読解の提出と単語帳の答えから `recordLearningActivity` の呼び出しと関数を外した（何もしない関数を残さないため）。文法の活動のパスは M3-7b の `recordGrammarPathActivity` が埋める。この step では、救済を使う・増やす処理を、読解の提出・単語帳の答え・文法の活動（確認問題の答え・節の完了・章末テストの採点）の 3 つのトランザクションに共通の 1 つの処理として足し、3 つの呼び出しを足す。この設計書の「`recordLearningActivity` に足す」は、この形に読み替える（着手の前に書き直す）

統括の決定 D6 の「予定外に休んだ日に自動で効く救済（最大 2 つ）」を作る。救済は連続日数が 7 の倍数に達した日に 1 つ増え（最大 2 つ）、学習しなかった日（今日より前）が残りの数以内なら、その日を「お休み」にして連続を切らない。救済の 1 つを 1 行で `streak_rescues` テーブルに持ち、増やす・使うは提出と答えのトランザクションの中（`recordLearningActivity`）で記録する。読むとき（`GET /api/user/stats`・結果の `rewards`）は記録から連続日数を求めるだけで書き込まない。仕様は [README の「連続日数の救済」](../README.md#連続日数の救済)、設計は [README の「救済の持ち方」](../README.md#救済の持ち方)。

**ロードマップに無い step**（README の [未決 3](../README.md#未決事項) で M2-9 として足す案）。増やす条件（7 日ごと）は [未決 2](../README.md#未決事項) の推奨。ナビ・ホームの救済の表示と節目のお祝いは step10（M2-10）で作る。この step はユーザーに見える変化が無い（api と DB だけ）。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [依存](#依存)
- [ER 図](#er-図)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [規則の例](#規則の例)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・ファイル

### API（項目を足すだけ）

| メソッド / パス | 変わること |
| --- | --- |
| `GET /api/user/stats` | `streak.current`・`streak.longest` が救済込みになる。`streak.rescues_available`・`streak.rescues_max`、`streak.recent_days[].is_rescued` を足す |
| `GET /api/admin/users/:id`（admin のユーザーの詳細） | `stats` が同じスキーマなので同じ項目が足される |
| `GET /api/attempt/:id`・`POST /api/attempt/:id/submit`（提出済み） | `rewards.streak` に `earned_rescue`・`milestone`・`rescued_dates` を足す。`current` が救済込みになる |
| `POST /api/vocabulary/review` | 同上。答えのトランザクションの中で救済を使う・増やす |

提出（`POST /api/attempt/:id/submit`）もトランザクションの中で救済を使う・増やす。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/streak-rescue.ts`（新規） | `STREAK_MILESTONES`・`STREAK_RESCUE_EARN_INTERVAL`・`STREAK_RESCUE_MAX` |
| `packages/domain/src/types/streak-rescue.ts`（新規） | `StreakRescue`・`RescuedStreakSummary` |
| `packages/domain/src/rules/learning-record.ts` | `calculateStreak` に `rescuedDates` の引数（省略すれば今と同じ） |
| `packages/domain/src/rules/streak-rescue.ts`（新規） | `planStreakRescue`・`shouldEarnStreakRescue`・`findStreakMilestone`・`findRescuedDatesBefore`・`calculateStreakWithRescues` |
| `packages/domain/src/index.ts` | 上の export |
| `packages/db/src/drizzle/schema/streak-rescue.ts`（新規）・`index.ts` | `streak_rescues` テーブル |
| `packages/db/drizzle/migrations/<日時>_add_streak_rescues/` | migration |
| `packages/schema/src/api-schema/learning-record.ts` | stats の `streak` に 3 つ |
| `packages/schema/src/api-schema/learning-activity.ts` | `rewards.streak` に 3 つ |
| `packages/events/src/event.ts` | `streak_rescue_earned`・`streak_rescue_used` |
| `apps/api/src/repository/streak-rescue-repository.ts`（新規）・`drizzle/streak-rescue-repository.ts`（新規）・各 `index.ts` | `StreakRescueRepository` |
| `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts` | `findStudyDates` がトランザクションの中で読めるようにする |
| `apps/api/src/service/learning-activity-service.ts` | `recordLearningActivity` で救済を使う・増やす。`getLearningActivityRewards` の `streak` |
| `apps/api/src/service/learning-record-service.ts` | `getUserStats` の連続日数を救済込みに |
| `apps/api/src/service/admin-user-service.ts` | `AdminUserRepo` に `streakRescueRepository` |
| `apps/api/src/controller/user/stats.ts`・`learning-record-mapper.ts`・`controller/admin/user/detail.ts`・提出と答えの controller・結果の controller | Repository を受けて渡す。`rewards` と stats の変換 |
| `apps/api/src/index.ts` | DI |
| `apps/api/test/controller/user-owned-data.ts`・`test/repository/user-delete-cascade.test.ts` | `streak_rescues` |
| テスト | 下の [動作確認](#動作確認) |

## リクエスト / レスポンス

### `GET /api/user/stats` の `streak`（足す項目）

12 日続けた後、昨日（2026-12-09）を休み、救済を 1 つ持っている人が今日（2026-12-10）の朝に開いた：

```json
{
  "streak": {
    "current": 12,
    "longest": 12,
    "recent_days": [
      { "date": "2026-12-08", "has_studied": true, "is_rescued": false },
      { "date": "2026-12-09", "has_studied": false, "is_rescued": true },
      { "date": "2026-12-10", "has_studied": false, "is_rescued": false }
    ],
    "rescues_available": 0,
    "rescues_max": 2
  }
}
```

（`recent_days` は 14 日のうち最後の 3 日だけを載せた）

| 項目 | 意味 |
| --- | --- |
| `current` / `longest` | 救済の日は連続をつなぐが、日数には数えない |
| `recent_days[].is_rescued` | その日を救済でお休みにした（記録済み、または今日学ぶと記録される見込み）。学んだ日は false |
| `rescues_available` | 今使える救済の数（見込みで使う分を引いた数） |
| `rescues_max` | 持てる最大の数（`STREAK_RESCUE_MAX`。web が文言に数を書かないため） |

### 報酬の `rewards.streak`（足す項目）

上の人が今日 1 問提出した結果（`GET /api/attempt/:id`）：

```json
{
  "rewards": {
    "streak": {
      "current": 13,
      "earned_rescue": false,
      "is_first_of_day": true,
      "milestone": null,
      "rescued_dates": ["2026-12-09"]
    }
  }
}
```

13 日目ではなく 14 日目に達した日の最初の提出なら `earned_rescue: true`（2 つ持っていなければ）。7・30・100・365 日目の最初の学習なら `milestone` がその数。

| 項目 | 意味 |
| --- | --- |
| `earned_rescue` | この活動の日に救済が増えたか（`is_first_of_day` が false なら false） |
| `milestone` | この活動で達した節目の日数（`STREAK_MILESTONES` のどれか）。`is_first_of_day` が false なら null |
| `rescued_dates` | この活動の日の直前で、救済でお休みにした日（古い順）。`is_first_of_day` が false なら空 |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step1（M2-1） | `getLearningActivityRewards` の `streak`（`current`・`isFirstOfDay`）、`findStudyDates` の `ReadOptions`、`learningActivityRewardsSchema` | 前提 |
| step2（M2-2） | `recordLearningActivity`（提出・答えのトランザクションの中で呼ばれる。`deps: { now, today, tx, userId }`、`RecordedLearningActivity`） | 前提 |
| step3（M2-3） | なし | **migration の順**：step3 の PR のマージの後に、この step の PR を開く |
| step8（M2-8） | `RecordedLearningActivity` の `events` | step8 が先にマージされていれば、救済のイベントを `events` に足す。まだなら救済のイベントは作らず、step8 が足す（下の [設計方針](#設計方針)） |

## ER 図

```mermaid
erDiagram
    users ||--o{ streak_rescues : "救済（1 つ 1 行）"
    users ||--o{ reading_attempts : "学習した日（既存）"
    users ||--o{ vocabulary_reviews : "学習した日（既存）"

    streak_rescues {
        serial id PK
        date earned_on "増えた日。一意（user_id, earned_on）"
        date used_on "使った日（お休みにした日）。NULL は未使用。一意（user_id, used_on）"
        integer user_id FK "users、CASCADE"
        timestamp created_at
        timestamp updated_at
    }
    reading_attempts {
        serial id PK
        date study_date
        integer user_id FK
    }
    vocabulary_reviews {
        serial id PK
        date study_date
        integer user_id FK
    }
```

| 制約と索引 | 中身 |
| --- | --- |
| `streak_rescues_user_id_fkey` | users へ。CASCADE |
| `streak_rescues_user_id_earned_on_key` | 一意 `(user_id, earned_on)`。同じ日に 2 つ増えない |
| `streak_rescues_user_id_used_on_key` | 一意 `(user_id, used_on)`（`used_on IS NOT NULL`）。同じ日に 2 つ使わない |
| `streak_rescues_used_on_check` | `used_on IS NULL OR used_on > earned_on`。増えた日より前の日には使えない |

## 処理フロー

### 書くとき（提出・答えのトランザクションの中）

```mermaid
sequenceDiagram
    participant S as submitAttempt / reviewVocabularyCard
    participant R as recordLearningActivity
    participant D as @repo/domain
    participant DB as Postgres（tx）

    S->>R: recordLearningActivity（活動を保存した後）
    R->>R: パスのマス（step2）
    R->>DB: users の行をロック（FOR NO KEY UPDATE）
    R->>DB: 学習した日（tx の中。今日の活動を含む）・救済の行
    R->>D: planStreakRescue（今日の直前の学ばなかった日）
    D-->>R: 使う日（足りなければ空）
    opt 使う日がある
        R->>DB: 古い救済から used_on を入れる
    end
    R->>D: calculateStreak（救済の日を含める）→ shouldEarnStreakRescue
    opt 増やす
        R->>DB: earned_on = 今日 の行（ON CONFLICT DO NOTHING）
    end
    R-->>S: { completedTiles, events, streakRescue }
```

### 読むとき（stats・報酬）

```mermaid
flowchart LR
    A["学習した日・救済の行を読む"] --> B["calculateStreakWithRescues<br/>（使った日 + 今日の直前の見込み）"]
    B --> C["current・longest・使える数・お休みにした日"]
    C --> D["stats：rescues_available・is_rescued"]
    C --> E["報酬：rescued_dates・earned_rescue・milestone"]
```

### 処理の流れ

書くとき（`recordStreakRescue`。`recordLearningActivity` の中で、パスのマスの後）：

1. `streakRescueRepository.lockUserForStreak(userId, tx)` で users の行をロックする（提出と答えが同時に届いても、救済の判定を直列にする）
2. `learningRecordRepository.findStudyDates(userId, { tx })`（今日の活動を含む）と `streakRescueRepository.findByUserId(userId, { tx })` を読む
3. 使った日（`used_on` のある行）、使える救済（`used_on` が NULL で `earned_on` が今日より前の行）を分ける
4. `planStreakRescue` で、今日の直前の学ばなかった日の列が使える数以内なら、その日の一覧を得る
5. 日があれば、使える救済を `earned_on` の古い順に、日の古い順と組にして `markUsed` で `used_on` を入れる。日ごとに `streak_rescue_used` を作る
6. `calculateStreak(studyDates, today, 使った日 + 5 の日)` で今の連続日数を求め、`shouldEarnStreakRescue({ availableCount: 残りの数, current })` が真なら `insertEarned(userId, today, tx)`。入ったら `streak_rescue_earned` を作る
7. `RecordedLearningActivity` の `streakRescue`（`{ earned, usedDates }`）と `events` に入れて返す

読むとき（`getUserStats`・`getLearningActivityRewards`）：

1. 学習した日と救済の行を読む（書き込まない）
2. `calculateStreakWithRescues({ rescues, studyDates, today })` で、使った日と「今日の直前の学ばなかった日のうち、今日学べば使われる見込みの日」を合わせて連続日数を求める
3. stats：`rescues_available` = 未使用の数 − 見込みの数、`recent_days[].is_rescued` = 使った日か見込みの日
4. 報酬：この活動がその日の最初の学習（`isFirstOfDay`）のときだけ、`rescued_dates` = 今日の直前の救済の日の列、`earned_rescue` = 今日増えた行があるか、`milestone` = `findStreakMilestone(current)`

## 規則の例

今日を 2026-12-10、救済の残りを 1 つとする。

| 学習した日（今日より前） | 救済の残り | 今日学んだとき | 連続日数 |
| --- | --- | --- | --- |
| 12-01〜12-09 | 1 | 何もしない | 10（12-01〜12-10） |
| 12-01〜12-08 | 1 | 12-09 に救済を使う（残り 0） | 9（12-09 は数えない） |
| 12-01〜12-07 | 1 | 12-08・12-09 の 2 日は残り 1 で足りない。使わない（残り 1） | 1（切れる） |
| 12-01〜12-07 | 2 | 12-08・12-09 に 1 つずつ使う（残り 0） | 8 |
| 12-01〜12-06（12-07 に救済を使った記録あり）、12-08・12-09 | 1 | 何もしない | 9 |
| 12-04〜12-09（6 日） | 0 | 今日で 7 日 → 救済が 1 つ増える（`earned_on` = 12-10） | 7 |
| 12-04〜12-09 | 2 | 7 日だが 2 つ持っているので増えない | 7 |

今日まだ学んでいないとき（朝に開いた）は、今と同じく昨日まで続いていれば切れない。昨日を休んでいて救済が足りれば、昨日をお休み（見込み）として連続日数を出す。

## 設計方針

- **救済の 1 つを 1 行にする**：増えた日（`earned_on`）と使った日（`used_on`）を同じ行に持つ。数は「`used_on` が NULL の行の数」で数えられ、増える・使うの記録が両方残る。持てる数の上限（2）は増やすときに数えて守る（DB の制約にしない。同じユーザーの活動はロックで直列にする）
- **増やす・使うは活動のとき（トランザクションの中）だけ記録する**（README の「救済の持ち方」）。読むときに書くと、GET が書き込む作りになり、読む回数で結果が変わらない保証を別に作ることになる。読むときは「今日学べば使われる見込みの日」も救済の日として連続日数を出す（朝に開いて連続日数が 0 に見え、学ぶと戻る、を避けるため）。見込みと記録は同じ `planStreakRescue` で決めるので、学んだときに見込みどおりの日が記録される
- **救済の日は連続をつなぐが日数に数えない**（仕様の「12 日続けて 1 日お休み、翌日学ぶと 13 日」）。`calculateStreak` に 3 つめの引数 `rescuedDates` を足し、省略すれば今と同じ結果にする（今の呼び出しとテストを壊さない）。関数の上の説明に「救済の日は連続をつなぐが日数に数えない」を足す
- **使えるのは今日の直前の学ばなかった日の列だけ**。過去の切れ目（救済が無くて切れた所）に、後で増えた救済を使わない（後から連続日数が伸びると、記録が信用できなくなる）。列が残りの数より長ければ使わず、救済は減らさない（どうせ切れるので）
- **使える救済は `earned_on` が今日より前のもの**。`streak_rescues_used_on_check`（`used_on > earned_on`）と同じ条件で、今日増えた救済を昨日に使わない。書くときは「使う → 増やす」の順にする
- **増やす条件は「連続日数が 7 の倍数で、持っている数が 2 未満」**（[未決 2](../README.md#未決事項) の推奨。目標や予定に依らない）。同じ日の 2 回目の活動でも条件は真になるが、一意の索引 `(user_id, earned_on)` と `ON CONFLICT DO NOTHING` で 1 日 1 つに止まる。「その日の最初の活動か」を書くときに判定しなくて済む
- **トランザクションの中では学習した日も tx で読む**。この活動の行はまだコミットされておらず、別の接続（replica・primary）からは見えないため。`findStudyDates` の `options` に `tx` を足す（step1 の `ReadOptions` と並べる）
- **users の行をロックして直列にする**。単語帳の答えは今も `lockUserForReview` で users の行をロックしている。提出も同じ行をロックすれば、提出と答えが同時に届いても救済を 2 回使わない。`FOR NO KEY UPDATE` は外部キーの確認の `FOR KEY SHARE` とぶつからないので、提出の `reading_attempts` テーブルの書き込みを止めない。同じトランザクションで 2 回ロックしてもよい（答えのとき）
- **同じ日に 2 回使わない**：一意の索引 `(user_id, used_on)` を最後の砦にする。ロックで直列にしているので、通常はここに当たらない（E4）
- **イベント**：`streak_rescue_used`（使った日ごと、`rescued_date`）と `streak_rescue_earned`（`streak` = その日の連続日数）を `RecordedLearningActivity` の `events` に足す（step8 の仕組み）。step8 がまだマージされていなければ、この step は `EVENT_NAMES` も `events` も触らず、`streakRescue` だけを返す。step8 が後から入るときに、`streakRescue` からイベントを作る
- **報酬の `rescued_dates`・`earned_rescue`・`milestone` は `isFirstOfDay` のときだけ**。その日の 2 回目以降の結果・後日に開き直した結果で、救済や節目の知らせを繰り返さないため（step10 の表示は「その日の最初の 1 回」だけ）
- **救済の日を学習した日（`findStudyDates`）に足さない**。カレンダーの学習時間・週の目標・XP は変えない。カレンダーの印は `is_rescued` で web が出す（step10・M6-3）
- **stats の `rescues_max` を返す**。web が「2 つまで」を文言に書かないため（R5 と同じ考え方。値は `STREAK_RESCUE_MAX` の 1 か所）
- **予定の休む日（M6-1）は救済と別**。M6-1 で「休むと決めた日」を `calculateStreak` の `rescuedDates` と同じように渡す（救済の行は使わない）
- **web のテストの fixture も同じ PR で直す**。`rewards.streak` の 3 つと `recent_days[].is_rescued` は必須の項目なので、`@repo/api-schema` の型で作っている web の fixture（step4 の `buildRewards`、step7 の `buildAnswer`、M1-7 の `home-state.test.ts` の `isStudiedToday` に渡す `recent_days`）が型エラーになる。この step の PR で値（`earned_rescue: false`・`milestone: null`・`rescued_dates: []`・`is_rescued: false`）を足し、`pnpm typecheck` が web も通ることを確かめる。web の画面は変えない（表示は step10）

## 対応内容

### `packages/domain/src/const/streak-rescue.ts`（新規）

```ts
export const STREAK_RESCUE_MAX = 2

export const STREAK_RESCUE_EARN_INTERVAL = 7

export const STREAK_MILESTONES = [7, 30, 100, 365] as const
```

### `packages/domain/src/types/streak-rescue.ts`（新規）

```ts
import type { StreakSummary } from "./goal"

export type StreakRescue = {
  id: number
  earnedOn: string
  usedOn: string | null
  userId: number
  createdAt: Date
  updatedAt: Date
}

export type RescuedStreakSummary = StreakSummary & {
  availableRescueCount: number
  rescuedDates: string[]
}
```

`RescuedStreakSummary` の説明（JSDoc）：「`rescuedDates` は使った日と、今日学べば使われる見込みの日（古い順）。`availableRescueCount` は見込みの分を引いた数」。

### `packages/domain/src/rules/learning-record.ts`（`calculateStreak` を変える）

```ts
export const calculateStreak = (
  studyDates: readonly string[],
  today: string,
  rescuedDates: readonly string[] = [],
): StreakSummary => {
  const studied = new Set(studyDates)
  const dates = [...new Set([...studyDates, ...rescuedDates])].sort()
  if (dates.length === 0) return { current: 0, longest: 0 }

  let longest = 0
  let run = 0
  for (let index = 0; index < dates.length; index++) {
    const isContinued = index > 0 && countDaysBetween(dates[index - 1], dates[index]) === 1
    const base = isContinued ? run : 0
    run = studied.has(dates[index]) ? base + 1 : base
    longest = Math.max(longest, run)
  }

  const isAlive = dates[dates.length - 1] >= addDaysToDate(today, -1)
  return { current: isAlive ? run : 0, longest }
}
```

今の「今日より後の日付は続いている扱い」の説明は `isAlive` の行の前にそのまま残す。

### `packages/domain/src/rules/streak-rescue.ts`（新規）

```ts
import { STREAK_MILESTONES, STREAK_RESCUE_EARN_INTERVAL, STREAK_RESCUE_MAX } from "../const/streak-rescue"
import type { RescuedStreakSummary, StreakRescue } from "../types/streak-rescue"

import { addDaysToDate, calculateStreak, countDaysBetween } from "./learning-record"

export const planStreakRescue = ({
  availableCount,
  rescuedDates,
  studyDates,
  today,
}: {
  availableCount: number
  rescuedDates: readonly string[]
  studyDates: readonly string[]
  today: string
}): string[] => {
  const coveredBeforeToday = [...studyDates, ...rescuedDates].filter((date) => date < today).sort()
  const lastCovered = coveredBeforeToday.at(-1)
  if (lastCovered === undefined) return []

  const gapLength = countDaysBetween(lastCovered, today) - 1
  if (gapLength <= 0 || gapLength > availableCount) return []
  return Array.from({ length: gapLength }, (_, index) => addDaysToDate(lastCovered, index + 1))
}

export const shouldEarnStreakRescue = ({ availableCount, current }: { availableCount: number, current: number }): boolean =>
  current > 0 && current % STREAK_RESCUE_EARN_INTERVAL === 0 && availableCount < STREAK_RESCUE_MAX

export const findStreakMilestone = (current: number): number | null =>
  STREAK_MILESTONES.find((milestone) => milestone === current) ?? null

export const findRescuedDatesBefore = (date: string, rescuedDates: readonly string[]): string[] => {
  const rescued = new Set(rescuedDates)
  const found: string[] = []
  for (let day = addDaysToDate(date, -1); rescued.has(day); day = addDaysToDate(day, -1)) {
    found.unshift(day)
  }
  return found
}

export const listAvailableRescues = (rescues: readonly StreakRescue[], today: string): StreakRescue[] =>
  rescues
    .filter((rescue) => rescue.usedOn === null && rescue.earnedOn < today)
    .sort((left, right) => left.earnedOn.localeCompare(right.earnedOn) || left.id - right.id)

export const calculateStreakWithRescues = ({
  rescues,
  studyDates,
  today,
}: {
  rescues: readonly StreakRescue[]
  studyDates: readonly string[]
  today: string
}): RescuedStreakSummary => {
  const usedDates = rescues.flatMap((rescue) => (rescue.usedOn === null ? [] : [rescue.usedOn]))
  const pendingDates = planStreakRescue({
    availableCount: listAvailableRescues(rescues, today).length,
    rescuedDates: usedDates,
    studyDates,
    today,
  })
  const rescuedDates = [...usedDates, ...pendingDates].sort()
  const unusedCount = rescues.filter((rescue) => rescue.usedOn === null).length
  return {
    ...calculateStreak(studyDates, today, rescuedDates),
    availableRescueCount: unusedCount - pendingDates.length,
    rescuedDates,
  }
}
```

`planStreakRescue` の上の説明（JSDoc）：「今日の直前の、学ばなかった日（学んだ日にも救済の日にも入っていない日）の列を、残りの数で足りるときだけ返す。足りなければ空（切れる）。今日より後の日付は見ない」。`listAvailableRescues` の説明：「今日より前の日に増えた未使用の救済（`used_on > earned_on` の制約と同じ条件）を、使う順（古い順）に」。

### `packages/domain/src/index.ts`（足す）

ファイル名の順に足す。

```ts
export { STREAK_MILESTONES, STREAK_RESCUE_EARN_INTERVAL, STREAK_RESCUE_MAX } from "./const/streak-rescue"
```

```ts
export {
  calculateStreakWithRescues,
  findRescuedDatesBefore,
  findStreakMilestone,
  listAvailableRescues,
  planStreakRescue,
  shouldEarnStreakRescue,
} from "./rules/streak-rescue"
```

```ts
export type { RescuedStreakSummary, StreakRescue } from "./types/streak-rescue"
```

### `packages/db/src/drizzle/schema/streak-rescue.ts`（新規）

```ts
import { sql } from "drizzle-orm"
import { check, date, foreignKey, integer, pgTable, serial, uniqueIndex } from "drizzle-orm/pg-core"

import { timestamps } from "./columns"
import { users } from "./user"

export const streakRescues = pgTable(
  "streak_rescues",
  {
    id: serial("id").primaryKey(),
    earnedOn: date("earned_on", { mode: "string" }).notNull(),
    usedOn: date("used_on", { mode: "string" }),
    userId: integer("user_id").notNull(),
    ...timestamps,
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: "streak_rescues_user_id_fkey",
    })
      .onDelete("cascade")
      .onUpdate("cascade"),
    uniqueIndex("streak_rescues_user_id_earned_on_key").on(table.userId, table.earnedOn),
    uniqueIndex("streak_rescues_user_id_used_on_key").on(table.userId, table.usedOn).where(sql`${table.usedOn} IS NOT NULL`),
    check("streak_rescues_used_on_check", sql`${table.usedOn} IS NULL OR ${table.usedOn} > ${table.earnedOn}`),
  ],
)
```

テーブルの上の説明（JSDoc）：「連続日数の救済（1 つ 1 行）。`used_on` が NULL の行が使える救済。users の削除で cascade」。`schema/index.ts` の `./source-tag` の後に `export * from "./streak-rescue"` を足す（ファイル名の順）。

### migration

```bash
pnpm --filter api db:generate --name=add_streak_rescues
pnpm --filter api db:migrate
```

`migration.sql` に一意の索引 2 つ（片方に `WHERE "used_on" IS NOT NULL`）と CHECK があることを確かめる。

### `packages/schema/src/api-schema/learning-record.ts`（stats の `streak`）

```ts
  streak: z.object({
    current: z.number().int(),
    longest: z.number().int(),
    recent_days: z.array(z.object({ date: z.string(), has_studied: z.boolean(), is_rescued: z.boolean() })),
    rescues_available: z.number().int(),
    rescues_max: z.number().int(),
  }),
```

`current` の説明に「救済の日（使った日と、今日学べば使われる見込みの日）は連続をつなぐが日数に数えない」、`recent_days` の説明に「`is_rescued` は救済でお休みにした日（学んだ日は false）」、`rescues_available` に「今使える救済の数（見込みの分を引いた数）」を書く。

### `packages/schema/src/api-schema/learning-activity.ts`（`rewards.streak`）

step1 の `streak` に足す。

```ts
  streak: z.object({
    current: z.number().int(),
    earned_rescue: z.boolean(),
    is_first_of_day: z.boolean(),
    milestone: z.number().int().nullable(),
    rescued_dates: z.array(z.string()),
  }),
```

3 つの項目の説明に「`is_first_of_day` が false なら false / null / 空」を書く。

### `packages/events/src/event.ts`（step8 がマージ済みのとき）

```ts
export const EVENT_NAMES = [
  "memo_created",
  "memo_deleted",
  "memo_updated",
  "memo_viewed",
  "path_celebration_viewed",
  "path_tile_completed",
  "path_unit_completed",
  "streak_rescue_earned",
  "streak_rescue_used",
] as const
```

### `apps/api/src/repository/streak-rescue-repository.ts`（新規）

```ts
import type { StreakRescue } from "@repo/domain"

import type { ReadOptions } from "./read-options"
import type { TransactionContext } from "./transaction"

export type StreakRescueUse = {
  id: number
  usedOn: string
}

export interface StreakRescueRepository {
  findByUserId(userId: number, options?: ReadOptions & { tx?: TransactionContext }): Promise<StreakRescue[]>
  insertEarned(userId: number, earnedOn: string, tx: TransactionContext): Promise<boolean>
  lockUserForStreak(userId: number, tx: TransactionContext): Promise<boolean>
  markUsed(uses: readonly StreakRescueUse[], tx: TransactionContext): Promise<void>
}
```

メソッドの説明（JSDoc）：`insertEarned` は「同じ日の行があれば何もせず false」、`lockUserForStreak` は「users の行を `FOR NO KEY UPDATE` でロックする。行が無ければ false（単語帳の `lockUserForReview` と同じロック）」、`markUsed` は「`used_on` が NULL の行だけを更新する」。`src/repository/index.ts` の `./source-repository` の後に `export * from "./streak-rescue-repository"` を足す。

### `apps/api/src/repository/drizzle/streak-rescue-repository.ts`（新規）

```ts
import { and, asc, DrizzleClient, eq, isNull, sql, streakRescues, users } from "@repo/db"
import type { StreakRescue } from "@repo/domain"

import type { ReadOptions } from "../read-options"
import type { StreakRescueRepository, StreakRescueUse } from "../streak-rescue-repository"
import type { TransactionContext } from "../transaction"
import { resolveDrizzleClient } from "./transaction-runner"

type StreakRescueRow = typeof streakRescues.$inferSelect

export class DrizzleStreakRescueRepository implements StreakRescueRepository {
  private _db: DrizzleClient

  constructor(db: DrizzleClient) {
    this._db = db
  }

  public async findByUserId(userId: number, options?: ReadOptions & { tx?: TransactionContext }): Promise<StreakRescue[]> {
    const rows = await this._resolveReader(options)
      .select()
      .from(streakRescues)
      .where(eq(streakRescues.userId, userId))
      .orderBy(asc(streakRescues.earnedOn), asc(streakRescues.id))
    return rows.map((row) => this._toDomainStreakRescue(row))
  }

  public async insertEarned(userId: number, earnedOn: string, tx: TransactionContext): Promise<boolean> {
    const inserted = await resolveDrizzleClient(this._db, tx)
      .insert(streakRescues)
      .values({ earnedOn, userId })
      .onConflictDoNothing({ target: [streakRescues.userId, streakRescues.earnedOn] })
      .returning({ id: streakRescues.id })
    return inserted.length > 0
  }

  public async lockUserForStreak(userId: number, tx: TransactionContext): Promise<boolean> {
    const rows = await resolveDrizzleClient(this._db, tx)
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .for("no key update")
    return rows.length > 0
  }

  public async markUsed(uses: readonly StreakRescueUse[], tx: TransactionContext): Promise<void> {
    const client = resolveDrizzleClient(this._db, tx)
    for (const use of uses) {
      await client
        .update(streakRescues)
        .set({ updatedAt: new Date(), usedOn: use.usedOn })
        .where(and(eq(streakRescues.id, use.id), isNull(streakRescues.usedOn)))
    }
  }

  private _resolveReader(options?: ReadOptions & { tx?: TransactionContext }) {
    if (options?.tx) return resolveDrizzleClient(this._db, options.tx)
    return options?.fromPrimary ? this._db.$primary : this._db
  }

  private _toDomainStreakRescue(row: StreakRescueRow): StreakRescue {
    return {
      id: row.id,
      earnedOn: row.earnedOn,
      usedOn: row.usedOn,
      userId: row.userId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }
  }
}
```

- `lockUserForStreak` は今の `DrizzleVocabularyRepository.lockUserForReview` と同じクエリ（同じ行の同じロック）
- `_resolveReader` は `DrizzleReadingAttemptRepository` の同名のメソッドに `tx` の分岐を足したもの
- `markUsed` は救済が最大 2 つなので 1 行ずつ更新する。`(user_id, used_on)` の一意の索引に当たったら throw し、トランザクションごと巻き戻す（同じ日に 2 回使わない）
- `src/repository/drizzle/index.ts` の `./source-repository` の後に `export * from "./streak-rescue-repository"` を足す

### `apps/api/src/repository/learning-record-repository.ts`・`drizzle/learning-record-repository.ts`

step1 で `findStudyDates(userId, options?: ReadOptions)` にしたものを、トランザクションの中でも読めるようにする。

```ts
  findStudyDates(userId: number, options?: ReadOptions & { tx?: TransactionContext }): Promise<string[]>
```

Drizzle の実装は `options.tx` があれば `resolveDrizzleClient(this._db, options.tx)` で読む（上の `_resolveReader` と同じ形。同じものを learning-record の Repository にも置くか、step1 が置いた reader の関数に `tx` を足す）。

### `apps/api/src/service/learning-activity-service.ts`

`LearningActivityRecordRepo` に 2 つ足す。

```ts
export type LearningActivityRecordRepo = {
  learningPathRepository: LearningPathRepository
  learningRecordRepository: LearningRecordRepository
  streakRescueRepository: StreakRescueRepository
  vocabularyRepository: VocabularyRepository
}
```

`RecordedLearningActivity` に `streakRescue` を足す。

```ts
export type RecordedStreakRescue = {
  earned: boolean
  usedDates: string[]
}

export type RecordedLearningActivity = {
  completedTiles: LearningPathCompletion[]
  events: TrackEventInput[]
  streakRescue: RecordedStreakRescue
}
```

救済を使う・増やす（ファイルの中だけで使う）。

```ts
const recordStreakRescue = async (
  repo: Pick<LearningActivityRecordRepo, "learningRecordRepository" | "streakRescueRepository">,
  deps: { today: string, tx: TransactionContext, userId: number },
): Promise<{ events: TrackEventInput[], rescue: RecordedStreakRescue }> => {
  await repo.streakRescueRepository.lockUserForStreak(deps.userId, deps.tx)
  const studyDates = await repo.learningRecordRepository.findStudyDates(deps.userId, { tx: deps.tx })
  const rescues = await repo.streakRescueRepository.findByUserId(deps.userId, { tx: deps.tx })

  const usedDates = rescues.flatMap((rescue) => (rescue.usedOn === null ? [] : [rescue.usedOn]))
  const available = listAvailableRescues(rescues, deps.today)
  const datesToRescue = planStreakRescue({ availableCount: available.length, rescuedDates: usedDates, studyDates, today: deps.today })
  if (datesToRescue.length > 0) {
    await repo.streakRescueRepository.markUsed(
      datesToRescue.map((usedOn, index) => ({ id: available[index].id, usedOn })),
      deps.tx,
    )
  }

  const streak = calculateStreak(studyDates, deps.today, [...usedDates, ...datesToRescue])
  const unusedCount = rescues.filter((rescue) => rescue.usedOn === null).length - datesToRescue.length
  const earned = shouldEarnStreakRescue({ availableCount: unusedCount, current: streak.current })
    && await repo.streakRescueRepository.insertEarned(deps.userId, deps.today, deps.tx)

  const events: TrackEventInput[] = [
    ...datesToRescue.map((rescuedDate): TrackEventInput => ({
      name: "streak_rescue_used",
      properties: { rescued_date: rescuedDate },
      source: "api",
      userId: deps.userId,
    })),
    ...(earned ? [{ name: "streak_rescue_earned" as const, properties: { streak: streak.current }, source: "api" as const, userId: deps.userId }] : []),
  ]
  return { events, rescue: { earned, usedDates: datesToRescue } }
}
```

`recordLearningActivity` の最後で、パスのマスの後に呼び、結果をまとめて返す。

```ts
  const streakRescue = await recordStreakRescue(repo, deps)
  return {
    completedTiles: inserted,
    events: [...pathEvents, ...streakRescue.events],
    streakRescue: streakRescue.rescue,
  }
```

- 何も埋まらないで早く返していた分岐（step2）でも、救済は処理する（パスのマスが埋まらない活動でも、連続日数は伸びる）。早い `return` を「パスの処理を飛ばす」だけに直し、最後の `return` にまとめる
- step8 がまだマージされていなければ、`events` と救済のイベントを作る部分を省き、`streakRescue` だけを足す

`getLearningActivityRewards` の `streak`（step1 で `current`・`isFirstOfDay` を求めている所）を救済込みにする。

```ts
  const rescues = await repo.streakRescueRepository.findByUserId(userId, PRIMARY_READ)
  const summary = calculateStreakWithRescues({ rescues, studyDates, today })
  const streak = {
    current: summary.current,
    earnedRescue: isFirstOfDay && rescues.some((rescue) => rescue.earnedOn === today),
    isFirstOfDay,
    milestone: isFirstOfDay ? findStreakMilestone(summary.current) : null,
    rescuedDates: isFirstOfDay ? findRescuedDatesBefore(today, summary.rescuedDates) : [],
  }
```

- `studyDates`・`today`・`isFirstOfDay`・`PRIMARY_READ` は step1 の `getLearningActivityRewards` にあるもの（名前は step1 に合わせる）。`getLearningActivityRewards` の repo の型に `streakRescueRepository` を足す
- `LearningActivityRewards` の `streak` の型に `earnedRescue: boolean`・`milestone: number | null`・`rescuedDates: string[]` を足し、step1 の rewards の変換（response の snake_case）に `earned_rescue`・`milestone`・`rescued_dates` を足す

### `apps/api/src/service/learning-record-service.ts`（`getUserStats`）

```ts
type LearningRecordRepo = {
  learningRecordRepository: LearningRecordRepository
  streakRescueRepository: StreakRescueRepository
  userGoalRepository: UserGoalRepository
  userRepository: UserRepository
}
```

`Promise.all` に救済の行を足し、連続日数を救済込みにする。

```ts
  const [studyDates, weekDays, totals, noAssist, byType, recent, goal, rescues] = await Promise.all([
    repo.learningRecordRepository.findStudyDates(userId),
    repo.learningRecordRepository.summarizeByDate(userId, { from: week.start, to: week.end }),
    repo.learningRecordRepository.summarizeTotals(userId),
    repo.learningRecordRepository.summarizeNoAssistAccuracy(userId),
    repo.learningRecordRepository.summarizeAccuracyByQuestionType(userId),
    repo.learningRecordRepository.findSubmittedAttempts(userId, { limit: RECENT_ATTEMPT_LIMIT }),
    repo.userGoalRepository.findByUserId(userId),
    repo.streakRescueRepository.findByUserId(userId),
  ])

  const streak = calculateStreakWithRescues({ rescues, studyDates, today })
  const studyDateSet = new Set(studyDates)
  const rescuedDateSet = new Set(streak.rescuedDates)
  const recentDays = Array.from({ length: RECENT_DAY_COUNT }, (_, index) => {
    const date = addDaysToDate(today, index - (RECENT_DAY_COUNT - 1))
    const hasStudied = studyDateSet.has(date)
    return { date, hasStudied, isRescued: !hasStudied && rescuedDateSet.has(date) }
  })
```

`ok({ ... })` の `streak` を次にする。

```ts
    streak: {
      current: streak.current,
      longest: streak.longest,
      recentDays,
      rescuesAvailable: streak.availableRescueCount,
      rescuesMax: STREAK_RESCUE_MAX,
    },
```

`UserStats` の `streak` の型に `recentDays` の `isRescued: boolean`、`rescuesAvailable: number`、`rescuesMax: number` を足す。step1 で `getUserStats` に XP を足していれば、その `Promise.all` の要素と並べる。

### `apps/api/src/controller/user/learning-record-mapper.ts`

```ts
  streak: {
    current: stats.streak.current,
    longest: stats.streak.longest,
    recent_days: stats.streak.recentDays.map((day) => ({ date: day.date, has_studied: day.hasStudied, is_rescued: day.isRescued })),
    rescues_available: stats.streak.rescuesAvailable,
    rescues_max: stats.streak.rescuesMax,
  },
```

### admin・controller・DI

- `apps/api/src/service/admin-user-service.ts` の `AdminUserRepo` に `streakRescueRepository: StreakRescueRepository` を足す（`getAdminUser` が `getUserStats` に repo を渡すため）
- `UserStatsController`・`AdminUserDetailController` の constructor に `StreakRescueRepository` を足して repo に渡す（引数は名前の順）
- 提出・答え・結果（`GET /api/attempt/:id`）の controller の constructor に `LearningRecordRepository`（無ければ）と `StreakRescueRepository` を足し、`recordLearningActivity` と `getLearningActivityRewards` に渡す repo に入れる
- `apps/api/src/index.ts` で `const streakRescueRepository = new DrizzleStreakRescueRepository(db)` を作り、上の controller に渡す

## 動作確認

### テスト

#### `packages/domain/test/rules/learning-record.test.ts`（`calculateStreak` に足す）

今のテストは変えずに通ること（3 つめの引数を省略したときに今と同じ）。

```ts
describe("calculateStreak（救済の日）", () => {
  describe("正常系", () => {
    it("救済の日は連続をつなぐが日数に数えない", () => {
      expect(calculateStreak(["2026-12-07", "2026-12-08", "2026-12-10"], "2026-12-10", ["2026-12-09"])).toEqual({ current: 3, longest: 3 })
    })

    it("昨日が救済の日なら、今日まだ学んでいなくても切れない", () => {
      expect(calculateStreak(["2026-12-07", "2026-12-08"], "2026-12-10", ["2026-12-09"])).toEqual({ current: 2, longest: 2 })
    })

    it("救済の日が 2 日続いても連続をつなぐ", () => {
      expect(calculateStreak(["2026-12-06", "2026-12-07", "2026-12-10"], "2026-12-10", ["2026-12-08", "2026-12-09"]).current).toBe(3)
    })

    it("月をまたぐ救済の日", () => {
      expect(calculateStreak(["2026-11-29", "2026-11-30", "2026-12-02"], "2026-12-02", ["2026-12-01"]).current).toBe(3)
    })
  })

  describe("異常系", () => {
    it("救済の日だけでは 0", () => {
      expect(calculateStreak([], "2026-12-10", ["2026-12-09"])).toEqual({ current: 0, longest: 0 })
    })

    it("救済の日の隣に空きがあれば切れる", () => {
      expect(calculateStreak(["2026-12-05", "2026-12-10"], "2026-12-10", ["2026-12-07"])).toEqual({ current: 1, longest: 1 })
    })
  })
})
```

#### `packages/domain/test/rules/streak-rescue.test.ts`（新規）

```ts
import {
  calculateStreakWithRescues,
  findRescuedDatesBefore,
  findStreakMilestone,
  listAvailableRescues,
  planStreakRescue,
  shouldEarnStreakRescue,
} from "../../src/rules/streak-rescue"
import type { StreakRescue } from "../../src/types/streak-rescue"

const TODAY = "2026-12-10"

const buildRescue = (overrides: Partial<StreakRescue> = {}): StreakRescue => ({
  id: 1,
  earnedOn: "2026-12-01",
  usedOn: null,
  userId: 7,
  createdAt: new Date("2026-12-01T03:00:00.000Z"),
  updatedAt: new Date("2026-12-01T03:00:00.000Z"),
  ...overrides,
})

describe("planStreakRescue", () => {
  describe("正常系", () => {
    it("昨日を休み、残りが 1 つなら昨日を返す", () => {
      expect(planStreakRescue({ availableCount: 1, rescuedDates: [], studyDates: ["2026-12-07", "2026-12-08"], today: TODAY })).toEqual(["2026-12-09"])
    })

    it("2 日休み、残りが 2 つなら 2 日を古い順に返す", () => {
      expect(planStreakRescue({ availableCount: 2, rescuedDates: [], studyDates: ["2026-12-07"], today: TODAY })).toEqual(["2026-12-08", "2026-12-09"])
    })

    it("今日の活動が入っていても、今日より前の空きを返す（書くとき）", () => {
      expect(planStreakRescue({ availableCount: 1, rescuedDates: [], studyDates: ["2026-12-08", TODAY], today: TODAY })).toEqual(["2026-12-09"])
    })

    it("前に使った救済の日の後の空きだけを返す", () => {
      expect(planStreakRescue({ availableCount: 1, rescuedDates: ["2026-12-08"], studyDates: ["2026-12-07"], today: TODAY })).toEqual(["2026-12-09"])
    })

    it("月をまたぐ空き", () => {
      expect(planStreakRescue({ availableCount: 1, rescuedDates: [], studyDates: ["2026-11-30"], today: "2026-12-02" })).toEqual(["2026-12-01"])
    })
  })

  describe("異常系", () => {
    it("昨日学んでいれば空き無し", () => {
      expect(planStreakRescue({ availableCount: 2, rescuedDates: [], studyDates: ["2026-12-09"], today: TODAY })).toEqual([])
    })

    it("空きが残りより長ければ使わない", () => {
      expect(planStreakRescue({ availableCount: 1, rescuedDates: [], studyDates: ["2026-12-07"], today: TODAY })).toEqual([])
      expect(planStreakRescue({ availableCount: 2, rescuedDates: [], studyDates: ["2026-12-06"], today: TODAY })).toEqual([])
    })

    it("残りが 0 なら使わない", () => {
      expect(planStreakRescue({ availableCount: 0, rescuedDates: [], studyDates: ["2026-12-08"], today: TODAY })).toEqual([])
    })

    it("学んだ日が無ければ使わない", () => {
      expect(planStreakRescue({ availableCount: 2, rescuedDates: [], studyDates: [], today: TODAY })).toEqual([])
    })

    it("今日より後の日付（タイムゾーンを西に変えた直後）は見ない", () => {
      expect(planStreakRescue({ availableCount: 1, rescuedDates: [], studyDates: ["2026-12-08", "2026-12-11"], today: TODAY })).toEqual(["2026-12-09"])
    })
  })
})

describe("shouldEarnStreakRescue", () => {
  describe("正常系", () => {
    it.each([
      [7, 0, true],
      [14, 1, true],
      [70, 0, true],
    ])("連続 %d 日・残り %d なら %s", (current, availableCount, expected) => {
      expect(shouldEarnStreakRescue({ availableCount, current })).toBe(expected)
    })
  })

  describe("異常系", () => {
    it.each([
      [7, 2, false],
      [6, 0, false],
      [8, 0, false],
      [0, 0, false],
    ])("連続 %d 日・残り %d なら %s", (current, availableCount, expected) => {
      expect(shouldEarnStreakRescue({ availableCount, current })).toBe(expected)
    })
  })
})

describe("findStreakMilestone", () => {
  describe("正常系", () => {
    it.each([7, 30, 100, 365])("%d 日は節目", (current) => {
      expect(findStreakMilestone(current)).toBe(current)
    })
  })

  describe("異常系", () => {
    it.each([0, 6, 8, 14, 366])("%d 日は節目でない", (current) => {
      expect(findStreakMilestone(current)).toBeNull()
    })
  })
})

describe("findRescuedDatesBefore", () => {
  describe("正常系", () => {
    it("その日の直前に続く救済の日を古い順に返す", () => {
      expect(findRescuedDatesBefore(TODAY, ["2026-12-03", "2026-12-08", "2026-12-09"])).toEqual(["2026-12-08", "2026-12-09"])
    })
  })

  describe("異常系", () => {
    it("直前が救済の日でなければ空", () => {
      expect(findRescuedDatesBefore(TODAY, ["2026-12-08"])).toEqual([])
    })
  })
})

describe("listAvailableRescues", () => {
  describe("正常系", () => {
    it("今日より前に増えた未使用の救済を古い順に返す", () => {
      const rescues = [
        buildRescue({ id: 3, earnedOn: "2026-12-07" }),
        buildRescue({ id: 1, earnedOn: "2026-11-30", usedOn: "2026-12-02" }),
        buildRescue({ id: 2, earnedOn: "2026-12-03" }),
        buildRescue({ id: 4, earnedOn: TODAY }),
      ]
      expect(listAvailableRescues(rescues, TODAY).map((rescue) => rescue.id)).toEqual([2, 3])
    })
  })
})

describe("calculateStreakWithRescues", () => {
  describe("正常系", () => {
    it("昨日の空きを見込みで救済の日にし、使える数から引く", () => {
      const summary = calculateStreakWithRescues({
        rescues: [buildRescue()],
        studyDates: ["2026-12-07", "2026-12-08"],
        today: TODAY,
      })
      expect(summary).toEqual({ availableRescueCount: 0, current: 2, longest: 2, rescuedDates: ["2026-12-09"] })
    })

    it("使った日と見込みの日を合わせる", () => {
      const summary = calculateStreakWithRescues({
        rescues: [buildRescue({ id: 1, usedOn: "2026-12-06" }), buildRescue({ id: 2, earnedOn: "2026-12-03" })],
        studyDates: ["2026-12-05", "2026-12-07", "2026-12-08"],
        today: TODAY,
      })
      expect(summary.rescuedDates).toEqual(["2026-12-06", "2026-12-09"])
      expect(summary.current).toBe(3)
    })
  })

  describe("異常系", () => {
    it("今日増えた救済は昨日の空きに使わない", () => {
      const summary = calculateStreakWithRescues({
        rescues: [buildRescue({ earnedOn: TODAY })],
        studyDates: ["2026-12-08", TODAY],
        today: TODAY,
      })
      expect(summary).toEqual({ availableRescueCount: 1, current: 1, longest: 1, rescuedDates: [] })
    })

    it("救済が無く昨日を休めば切れる", () => {
      expect(calculateStreakWithRescues({ rescues: [], studyDates: ["2026-12-08"], today: TODAY }).current).toBe(0)
    })
  })
})
```

#### `apps/api/test/repository/streak-rescue-repository.test.ts`（新規）

| describe | ケース |
| --- | --- |
| `findByUserId` 正常系 | そのユーザーの行だけを `earned_on`・`id` の順に返す。`tx` を渡すとトランザクションの中の書き込みが見える |
| `insertEarned` 正常系 | 行が入り true |
| `insertEarned` 異常系 | 同じ日の 2 回目は false で行が増えない（E4） |
| `markUsed` 正常系 | `used_on` が入る |
| `markUsed` 異常系 | 使用済みの行は変えない。同じユーザーの同じ日に 2 つ使おうとすると throw（一意の索引）。`earned_on` 以前の日を入れると throw（CHECK） |
| `lockUserForStreak` | 行があれば true、無ければ false |

#### `apps/api/test/repository/learning-record-repository.test.ts`（足す）

| describe | ケース |
| --- | --- |
| `findStudyDates` 正常系 | `tx` を渡すと、同じトランザクションで入れたまだコミットしていない提出の日が入る（`transactionRunner.run` の中で `createSubmittedAttempt` 相当を tx で入れて確かめ、最後に throw して巻き戻す） |

#### `apps/api/test/service/learning-activity-service/recordLearningActivity.test.ts`（足す）

mock に `learningRecordRepository.findStudyDates`・`streakRescueRepository`（`findByUserId`・`insertEarned`・`lockUserForStreak`・`markUsed`）を足す。`DEPS` の今日は `2026-12-10`。

| describe | ケース |
| --- | --- |
| 正常系 | 昨日を休み・救済が 1 つ → `markUsed([{ id, usedOn: "2026-12-09" }])`、`streakRescue.usedDates` が `["2026-12-09"]`、`events` に `streak_rescue_used` |
| 正常系 | 今日で連続 7 日・救済 0 → `insertEarned(userId, "2026-12-10", tx)`、`streakRescue.earned` が true、`events` に `streak_rescue_earned`（`streak: 7`） |
| 正常系 | パスのマスが埋まらない活動でも救済を処理する |
| 正常系 | 最初に `lockUserForStreak` を呼ぶ |
| 異常系 | 2 日休み・救済が 1 つ → `markUsed` を呼ばない、連続日数は切れる |
| 異常系 | 連続 7 日でも救済が 2 つ → `insertEarned` を呼ばない |
| 異常系 | `insertEarned` が false（同じ日の 2 回目）→ `earned` が false でイベントも無い（E4） |
| 異常系 | 同じ日の 2 回目の活動（昨日の救済は使用済み）→ `markUsed` を呼ばない（E4） |

#### `apps/api/test/service/learning-activity-service/getLearningActivityRewards.test.ts`（step1 のファイルに足す）

| describe | ケース |
| --- | --- |
| 正常系 | 今日の最初の提出で、昨日が救済の日 → `rescuedDates: ["2026-12-09"]`、`current` が救済込み |
| 正常系 | 今日の最初の提出で連続 7 日・今日増えた行がある → `earnedRescue: true`、`milestone: 7` |
| 異常系 | 今日の 2 回目の提出 → `earnedRescue: false`・`milestone: null`・`rescuedDates: []` |
| 異常系 | 昨日の提出の結果を今日開いた → 同上 |

#### `apps/api/test/service/learning-record-service/getUserStats.test.ts`（足す）

fixtures の `setup` に `createMockStreakRescueRepository`（既定は `findByUserId` が `[]`）を足す。今のテストは連続日数の値が変わらないこと。

| describe | ケース |
| --- | --- |
| 正常系 | 昨日を休み・救済 1 つ → `streak.current` が昨日の前までの日数、`recentDays` の昨日が `isRescued: true`、`rescuesAvailable: 0`、`rescuesMax: 2` |
| 正常系 | 使った救済の日が `isRescued: true` |
| 異常系 | 2 日休み・救済 1 つ → `current: 0`、`isRescued` はどちらも false、`rescuesAvailable: 1` |
| 異常系 | 読むだけで書き込まない（`streakRescueRepository` の書き込みのメソッドを持たない mock で通る） |

#### `apps/api/test/controller/user/stats.test.ts`・`test/controller/admin/user/detail.test.ts`（足す）

レスポンスの `streak` に `is_rescued`・`rescues_available`・`rescues_max` が入る（`toEqual` の期待を直す）。admin の詳細の controller の組み立てに `DrizzleStreakRescueRepository` を足す。

#### `apps/api/test/controller/user-owned-data.ts`・`test/repository/user-delete-cascade.test.ts`

`USER_OWNED_TABLES` に足す（`streakRescues` を import）。

```ts
  {
    countRows: async (userId) => testDb.$count(streakRescues, eq(streakRescues.userId, userId)),
    seed: async (userId) => {
      await testDb.insert(streakRescues).values({ earnedOn: "2026-10-07", usedOn: "2026-10-09", userId })
    },
    tableName: "streak_rescues",
  },
```

cascade のテストの期待の一覧に `"streak_rescues"` を名前の順（`"reminder_settings"` の後）に足す。

### コマンド

```bash
pnpm lint:fix
pnpm --filter @repo/domain test
pnpm --filter api db:generate --name=add_streak_rescues
pnpm --filter api db:migrate
pnpm --filter api test
pnpm typecheck
```

migration は空の DB と seed 済みの dev DB の両方で流し、結果を PR に載せる（E5）。

### D3 のシナリオ

学習した日は `reading_attempts` テーブル・`vocabulary_reviews` テーブルの `study_date` カラムを UPDATE して作る（動かす前に `id` と値を控える）。救済は `INSERT INTO streak_rescues (user_id, earned_on, updated_at) VALUES (...)` で入れる。web はまだ出さないので、`GET /api/user/stats` と結果の `GET /api/attempt/:id` を curl で確かめる（alice、Asia/Tokyo、今日を D とする）。

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（朝の見込み） | alice。D-10〜D-2 に学習、D-1 は無し。救済 1 つ（`earned_on` = D-5） | stats を取る | `current: 9`、D-1 が `is_rescued: true`、`rescues_available: 0`。`streak_rescues` テーブルの行は変わらない（読むだけ） |
| 正常（学んで記録） | 上の続き | 問題を 1 問提出 → 結果を取る → stats | `streak_rescues` テーブルの行の `used_on` が D-1。結果の `rewards.streak` が `current: 10`・`rescued_dates: [D-1]`・`is_first_of_day: true` |
| 正常（増える） | alice。D-6〜D-1 に学習、救済 0 | 単語帳で 1 枚答える | 答えのレスポンスの `rewards.streak` が `current: 7`・`earned_rescue: true`・`milestone: 7`。`earned_on` = D の行が 1 つ |
| 境界（同じ日の 2 回目） | 上の続き | もう 1 枚答える | `earned_rescue: false`・`milestone: null`。行は増えない |
| 境界（2 つ持っている） | alice。D-6〜D-1 に学習、救済 2 つ | 1 問提出 | `earned_rescue: false`。行は 2 つのまま |
| 境界（足りない） | alice。D-10〜D-3 に学習、D-2・D-1 は無し。救済 1 つ | stats → 1 問提出 → stats | 提出の前は `current: 0`・`rescues_available: 1`。提出の後も救済は未使用のまま、`current: 1` |
| 境界（日付の境目） | alice。東京の日付で D-2 まで学習、D-1 は無し、救済 1 つ。UTC の 15:00〜24:00（東京では日付が変わった後）に行う | `users` テーブルの `timezone` カラムを `Asia/Tokyo` と `UTC` に切り替えて stats を取る | 東京では今日が D で D-1 が救済の日（`current` は D-2 までの日数）。UTC では今日が D-1 で、空きが無いので `is_rescued` は無い。今日はユーザーのタイムゾーンで決まる |
| 境界（今日増えた救済） | alice。D-8〜D-2 に学習、D-1 は無し、救済 0 | stats | `current: 0`（今日増えたものは無い）。D に学んでも D-1 には使わない（`earned_on` が D の救済は D-1 に使えない） |
| エラー | トークン無し | stats | 401 |

データの戻し方：`DELETE FROM streak_rescues WHERE user_id = (SELECT id FROM users WHERE email = 'alice@dev.local')`。`study_date` を動かした行は控えた値に戻す。`timezone` カラムを変えたら元に戻す。提出した挑戦・答えは残してよい。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ domain の救済の規則の全部の分岐（1 日・2 日・3 日の空き、残り 0・1・2、7 の倍数、日付の境目・月をまたぐ）にテストがある（E3） | `streak-rescue.test.ts`・`learning-record.test.ts` |
| ★ `calculateStreak` の今のテストが変えずに通る | `learning-record.test.ts` |
| ★ 同じ日の 2 回目の活動で、救済を 2 回使わない・2 つ増やさない（E4） | `recordLearningActivity.test.ts`・`streak-rescue-repository.test.ts` |
| ★ stats を読んでも書き込まない | `getUserStats.test.ts`、D3 の「朝の見込み」 |
| ★ migration が空の DB と seed 済みの DB の両方で流れる（E5） | 流した結果を PR に載せる |
| ★ API は項目を足すだけ。mobile と admin の型チェックが通る（B7） | `pnpm typecheck` |
| ★ アカウントの削除で `streak_rescues` テーブルの行も消える | `user-delete-cascade.test.ts`・`test/controller/user/delete.test.ts` |
| ★ D3 の「学んで記録」「増える」「足りない」の結果 | PR に curl の結果と `streak_rescues` テーブルの行を載せる |

## 次の step での利用

- **step10（M2-10 救済と節目の表示）**: ナビ・ホームに `streak.rescues_available` / `rescues_max`、救済が効いた知らせに `recent_days[].is_rescued`（昨日）、結果・ふりかえりの節目のお祝いに `rewards.streak.milestone`、「救済を 1 つ手に入れた」に `earned_rescue`、「昨日はお休みとして守りました」に `rescued_dates` を使う
- **step8（M2-8）**: この step が先にマージされていたら、`RecordedLearningActivity` の `streakRescue` から `streak_rescue_used`・`streak_rescue_earned` を作って `events` に足す
- **M3-2（文法の進み具合と採点）**: 文法の活動も `recordLearningActivity` を通るので、救済は何もしなくても効く。`findStudyDates` に文法の日を足すときは、`tx` を受ける形のまま足す
  - **注（D82 (2) (a)、2026-12-06）**：上の 1 行は D79 の前の古い記述。`recordLearningActivity` は M2-2r で消したので、文法の活動で救済を効かせるには、この step が答えと完了のトランザクションに救済の処理を足す。M3-2 と M2-9 の順番の決まりは「migration の PR を同時に 2 つ開かない。後からマージする方が migration を作り直す」だけ。M3-2 が先なら、救済の呼び出しと、答えと完了の 2 つの Controller への救済の Repository の追加、`LearningActivity` の `grammar_answer` はこの step が足す
- **M6-1（予定の保存）**: 予定の休む日を `calculateStreak` の `rescuedDates` と同じく「連続をつなぐ日」として渡す（救済の行は使わない）。週のミッション（M6 に足す step）の達成で救済を増やすかはそこで決める
- **M6-3（今週の予定と実績）**: カレンダーと今週の 7 マスに `is_rescued` の印
