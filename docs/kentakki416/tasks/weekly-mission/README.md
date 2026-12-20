# weekly-mission（週のミッション）

relaunch の M6-0。学習の予定（曜日と 1 日の分数。M6-1）から、今週やることを読解・単語・文法の具体的な課題 3 つにして出し、3 つとも終えた週に連続日数の救済（M2-9）を 1 つ渡す。予定外に休んだ日でも連続が切れない安心を、「今週なにをやるか」が決まっている状態とつなぐ（分析の提言 10。TryHackMe の週のミッションのご褒美がフリーズなのと同じ形）。

ホームの「今日の記録」で進み具合を見せ、終えた活動の完了の画面で達成を知らせる。課題は任意で、逃しても失うものは無い。

このドキュメントは **仕様（What）** と **設計（How）** を分けて記述する：

- **仕様**：ユーザーから見える挙動・ルール・データの意味
- **設計**：実装にあたっての技術的な選択と制約

## 関連 spec

- [`../learning-path/README.md`](../learning-path/README.md) — 連続日数の救済の正本（`streak_rescues` テーブル・7 日ごとに 1 つ・最大 2 つ・自動で効く）。未決 2・3 で「週のミッションは M6 に足し、達成でも救済を増やすかは M6 で決める」とした
- [`../learning-path/tasks/step9-api-streak-rescue.md`](../learning-path/tasks/step9-api-streak-rescue.md) — 救済を使う・増やす処理（`recordStreakRescue`）。この機能はその後ろに達成の判定を足す
- [`../learning-path/tasks/step10-web-streak-rescue-milestones.md`](../learning-path/tasks/step10-web-streak-rescue-milestones.md) — 完了の画面の救済の行（`describeStreakRewardLines`）と救済のしくみの文
- [`../learning-record/README.md`](../learning-record/README.md) — `GET /api/user/stats`（今週の予定と実績 `weekly_plan`・週の目標）。ミッションも同じ API に足す
- [`../../relaunch/analysis/recommendations.md`](../../relaunch/analysis/recommendations.md) — 提言 10（週のミッション・ご褒美は救済）
- [`../../relaunch/design/screens.md`](../../relaunch/design/screens.md) — ホームの今日のパネルの「週のミッション：3 行の進捗バー」「報酬は藤色の小さな札」

## 目次

- [仕様](#仕様)
  - [課題の種類と数](#課題の種類と数)
  - [量の決め方](#量の決め方)
  - [週の区切りと課題が決まる時](#週の区切りと課題が決まる時)
  - [数え方と達成](#数え方と達成)
  - [ご褒美（救済）](#ご褒美救済)
  - [画面](#画面)
  - [やらないこと](#やらないこと)
- [設計](#設計)
  - [データの持ち方](#データの持ち方)
  - [判定する場所](#判定する場所)
  - [置き場所](#置き場所)
  - [推奨で決めたこと](#推奨で決めたこと)
  - [オーナーに聞くこと](#オーナーに聞くこと)
  - [MVP 対象外（将来検討）](#mvp-対象外将来検討)
- [step](#step)
- [必要な画面](#必要な画面)
- [必要な API](#必要な-api)
- [必要な DB 設計](#必要な-db-設計)
- [フロー図](#フロー図)

---

## 仕様

### 課題の種類と数

課題は 3 つ。tech-english の 3 つの学び方に 1 つずつ置く。

| 種類 | 課題の文（例） | 数えるもの |
| --- | --- | --- |
| 読解（`reading`） | 読解を 2 問解く | 読解の問題の提出（解き直しも数える） |
| 単語（`vocabulary`） | 単語カードに 20 枚答える | 単語帳の答え（今日の分のカードへの答えと、新しい単語への初めての答え。XP と同じ数え方） |
| 文法（`grammar`） | 文法の節かテストを 2 つ終える | 文法の節の初めての完了と、章末テストの初めての採点（XP と同じ数え方） |

- 文法の残り（今のプランで解ける章の、まだ終えていない節と章末テスト）が無いときは、文法の課題を出さず 2 つにする。残りが課題の数より少ないときは残りの数にする
- 予定の無い人には出さない（ホームには今の「予定を決める」の案内が出る。M6-3a）

### 量の決め方

予定の 1 週間の分数（学ぶ曜日の数 × 1 日の分数。設定の画面の「週に N 分」と同じ）から段を決め、段ごとに同じ比で増やす。

| 週の分数 | 段 | 読解 | 単語 | 文法 | 例 |
| --- | --- | --- | --- | --- | --- |
| 50 分まで | 1 | 1 問 | 10 枚 | 1 つ | 月水金 10 分（30）、毎日 5 分（35） |
| 51〜100 分 | 2 | 2 問 | 20 枚 | 2 つ | **毎日 10 分（70。初回の設定を飛ばしたときの既定）**、平日 15 分（75） |
| 101〜150 分 | 3 | 3 問 | 30 枚 | 3 つ | 毎日 15 分（105）、4 日 30 分（120） |
| 151 分から | 4 | 4 問 | 40 枚 | 4 つ | 毎日 30 分（210） |

- 1 段は読解 1 問（約 10 分）・単語 10 枚（約 3 分）・文法 1 つ（約 10 分）で約 23 分。予定の分数の半分前後で終わる量にし、予定の残りは好きなことに使える
- 段 4 でも Free の上限（新しい問題は 1 日 2 問、単語の復習は 1 日 20 枚 + 新しい単語 20 語）の中で終えられる

### 週の区切りと課題が決まる時

- 週は月曜〜日曜（ユーザーのタイムゾーン）。今週の予定と実績（M6-3）・今週の XP と同じ区切り
- **課題はその週に初めて数える活動（読解の提出・単語の答え・文法の完了）をしたときの予定で決まり、その週の間は変わらない。** 週の途中で予定を変えると、ミッションは次の週から変わる（週の目標の分数は今までどおり、変えた週から今の予定で数える）
- その週にまだ学んでいない間は、今の予定から出した課題を進み 0 で見せる（学ぶとその課題で決まる）

### 数え方と達成

- 数えるのはその週（study_date が月曜〜日曜）の活動。予定した日かどうかは問わない
- **3 つ（文法の残りが無ければ 2 つ）全部が数に届いたら達成**。達成は活動を記録したときに決まり、1 つの週に 1 回だけ
- 届いた後に数えた分は、表示では課題の数で止める（「2 / 2」）

### ご褒美（救済）

- 達成した週に、救済が 1 つ増える（その活動の日に増えたものとして、次に休んだ日から効く）
- 救済の上限 2 つは、連続 7 日ごとに増える分（M2-9）と合わせて数える。**達成したときに 2 つ持っていれば増えない**（達成は記録し、後で空きができても足さない）
- 連続 7 日ごとに増える決まりはそのまま。ミッションの達成でも増えるようになるだけ

### 画面

- **ホームの「今日の記録」**：「今週の予定」の行の下に「今週のミッション」を置く。見出しの行に「達成で救済 +1」の札（藤色の小さな札。screens.md）、その下に課題を 1 行ずつ（課題の文・進捗バー sm・「1 / 2」）。届いた行は ✓ と黄緑。達成した週は札を「救済 +1 を受け取りました」（2 つ持っていて増えなかったときは「達成しました」）にする。未達成で救済を 2 つ持っている間（達成しても増えない間）は、札を「救済は 2 つまで」にする。1024px 未満は今の開閉の中に入る
- **完了の画面（読解の結果・節の完了・章末テストの結果・単語帳の 1 回分の終わり）**：その活動で達成したときだけ、連続日数の下の行に「今週のミッションを達成しました。救済が 1 つ増えました」（増えなかったときは「今週のミッションを達成しました」）を足す
- **救済のしくみの文**（救済の数を押したときの説明）：「連続 7 日ごとと、週のミッションを達成した週に 1 つ増え、2 つまで持てます」にする
- **Duolingo・TryHackMe と比べて**：課題を 1 行ずつ、横の棒と「1 / 2」の数で並べる見た目は Duolingo のデイリークエストのカードに、週の区切り・ご褒美が救済（フリーズ）・逃しても失わない任意の課題は TryHackMe の週のミッションに寄せた。どちらも本物の画面はログインが要るので、公式のヘルプ（TryHackMe の Weekly Missions の記事）と分析（`relaunch/analysis/duolingo.md`・`tryhackme.md`）の記述で比べた。キャラクター・ロゴ・書体・配色・文言は写さない

### やらないこと

- 課題を選ぶ・入れ替える・飛ばす操作（TryHackMe も Duolingo も無い）
- 途中・期限間近の知らせ（通知・メール）、XP の倍率などほかのご褒美
- mobile の表示（web を先に出す。api は項目を足すだけなので、mobile はそのまま動く）
- 「今日の分を終えた」の定義の見直し（D46 (3)。今日の目安の輪〈M6-3〉のまま）

---

## 設計

### データの持ち方

- **ミッションは週ごとに 1 行（`weekly_missions` テーブル）で持つ。** 課題の数（3 つの target）を、その週に初めて数える活動を記録したトランザクションで、その時の予定から決めて保存する。予定を変えても今週の数が動かないので、予定を下げて達成する・棒が満ちたのに達成にならない、が起きない。予定の履歴を持たない（M6-1）ので、後から「週の初めの予定」を求められないことも理由
- 進み具合は保存せず、活動の記録から毎回数える（XP と同じ考え方。D4）。数えるのは `reading_attempts` テーブル（提出済み）・`vocabulary_reviews` テーブル・`grammar_section_progress` テーブル（`completed_study_date` カラム。節と章末テストの両方の行）の今週の行の数
- 達成は同じ行に `completed_at` カラム・達成させた活動のキー（`completed_activity_key` カラム）・救済が増えたか（`rescue_earned` カラム）で書く。完了の画面の知らせは、報酬の API がこの活動のキーと比べて決める（活動の時刻で比べると、時刻を DB とアプリのどちらで決めたかに左右されるため）
- **救済の行に増えた理由（`streak_rescues` テーブルの `reason` カラム。`streak` / `weekly_mission`）を足す。** 今の一意の制約「同じユーザーの同じ日に 1 行」（`streak_rescues_user_id_earned_on_key`）は、7 日ごとの救済とミッションの救済が同じ日に増えると当たるので、理由まで含めた一意にする。**ただし付け替えは、step1 を全環境に出した後の別の PR（step4）にする**（D200）。旧い api の `insertEarned` は `ON CONFLICT (user_id, earned_on)` で今の一意を名指ししているので、step1 の migration で消すと、migration の後・デプロイの前と戻したときに、7 日ごとの救済を増やす活動が落ちる。step1 の api は救済の 2 つの挿入を target を付けない `ON CONFLICT DO NOTHING` にし、付け替えの前後でコードを変えない。付け替えまでは、7 日ごとの救済が増えた日に達成すると、ミッションの救済は入らず `rescue_earned` が false になる（「達成しました」と出る。まれで、失うのは付け替えまでの間だけ）。報酬の「今日の最初の活動で救済が増えた」（`earned_rescue`）も `streak` の行だけを見る
- 文法の残りは、学習パスのユニット（見える章）の節と章末テストのうち、今のプランで鍵のかかる章を除き、`grammar_section_progress` テーブルで完了の時刻の無いものの数。課題の数は `min(段, 今週終えた数 + 残り)` にする（今週終えた分を足すので、週の初めの活動が文法の完了でも同じ数になる）

### 判定する場所

- **達成の判定と救済の付与は、活動を書いたトランザクションの中（`recordWeeklyMission`）で行う。** 読むとき（stats・報酬）に決めると、達成した次の日に休んで、その次の日に学んだとき、救済の増えた日が休んだ日より後になって効かない（`planStreakRescue` は空きの最初の日より前に増えた救済だけを使う）
- 呼ぶのは読解の提出・単語帳の答え・文法の節の完了・章末テストの採点の 4 つのトランザクション（活動の行を書いたときだけ）。`recordStreakRescue` の後に呼ぶ（その日に使う救済を先に使い終え、持っている数を正しく数えるため）。文法の確認問題の答えは数に入らないので呼ばない
- `users` テーブルの行のロック（`UserRepository.lockUser`）を最初に取る。同じユーザーの活動が直列になり、同じ週に 2 回達成しない・救済を上限より多く増やさない。`weekly_missions` テーブルの (user_id, week_start) の一意も最後の守り
- 達成した週の後の活動は、行を 1 つ読むだけで返す。達成までの活動は今週の 3 つの数を数える（どれも user_id と日付で絞る数え上げ）
- 読むとき（`GET /api/user/stats`）は書かない。行が無い週は、今の予定から同じ関数で課題を出して進み 0 で返す

### 置き場所

| 置き場所 | 中身 |
| --- | --- |
| `domain/core`（`const/weekly-mission.ts`・`types/weekly-mission.ts`・`rules/weekly-mission.ts`） | 課題の種類、段の幅（50 分）・上限（4）・単語の 1 段の枚数（10）、段・課題の数・文法の残り・進み・達成の判定。救済の理由の値の集合は `const/streak-rescue.ts` |
| `packages/db` | `weekly_missions` テーブル、`streak_rescues` テーブルの `reason` カラム |
| `apps/api` | `WeeklyMissionRepository`、`LearningRecordRepository.countWeeklyMissionActivities`、`recordWeeklyMission`（`learning-activity-service.ts`）、stats と報酬の項目 |
| `domain/api-schema` | stats の `weekly_mission`、報酬の `weekly_mission` |
| `apps/web` | ホームの今日の記録のミッションの行、完了の画面の 1 行、救済のしくみの文 |

イベントは `weekly_mission_completed`（`rescue_earned`・`week_start`）を足す。ミッションで増えた救済には `streak_rescue_earned` を送らない（その `streak` は 7 日ごとの条件の値なので）。救済が増えた数を見るときは 2 つのイベントを合わせる。

### 推奨で決めたこと

統括・ディレクタが違う形に決めたら、該当の step を直す。

| # | 問い | 推奨 |
| --- | --- | --- |
| 1 | 課題の種類と数 | 読解・単語・文法の 3 つ（文法の残りが無ければ 2 つ）。分析の例「読解 3 問・単語 3 回・文法 2 節」の形。予定した日に学ぶ・学習時間は、今週の予定と実績・週の目標（M6-3）が既に見せているので課題にしない |
| 2 | 量 | 週の分数 ÷ 50 の切り上げを段（1〜4）にし、読解 段 問・単語 10×段 枚・文法 段 つ。既定（毎日 10 分）は 2 問・20 枚・2 つ。週に 23 分未満の予定（月曜だけ 5〜15 分など）では課題の方が多いが、任意で失うものが無いので段 1 より下げない |
| 3 | 単語の数え方 | 答えた枚数（「1 回分」ではなく枚。1 回分の枚数は人と日で違うため） |
| 4 | 読解の解き直し | 数える（問題を解くのは同じ学習。Free の 1 日の新しい問題の上限に当たっても進められる） |
| 5 | 文法の章末テスト | 節と同じ 1 つに数える（学習パスのマスと同じ。章の終わりの週に文法が進まなくならないように） |
| 6 | 週の区切り | 月曜〜日曜、ユーザーのタイムゾーン（今週の予定と実績と同じ） |
| 7 | 週の途中で予定を変えたとき | その週の課題は変えず、次の週から（データの持ち方） |
| 8 | ご褒美 | 達成した週に救済 1 つ。上限 2 は 7 日ごとの分と共通。上限で増えなかった達成は後から足さない。7 日ごとに増える決まりは残す（予定の無い人も救済を得られるように。learning-path の未決 2） |
| 9 | プランの差 | 付けない（Free も Pro も同じ課題とご褒美）。続ける仕組みなので、有料の理由にしない |
| 10 | 画面の置き場所 | ホームの今日の記録の「今週の予定」の下（screens.md の今日のパネルの並び）。別のパネルにすると、張り付く今日の記録との並びを作り直すことになる。1024px 未満は今の開閉の中 |
| 11 | 達成の知らせ | 完了の画面の連続日数の下の 1 行（今の救済・節目の行と同じ部品）。お祝いの演出は足さない（節目・ユニットの完了と重ねない） |
| 12 | mobile | この機能では作らない（MVP 対象外）。救済は増えるので、mobile の人も効き目は受ける |

### オーナーに聞くこと

無し。費用・法務に当たらず、キャラクター（ルミ）も出さない。プランで差を付けるなら価格の判断（Q7）になるが、推奨 9 のとおり差を付けないので要らない。

### MVP 対象外（将来検討）

以下はこの機能では作らない。

- mobile のホームのミッションの行と完了の画面の 1 行、救済のしくみの文（mobile は「連続 7 日ごとに 1 つ増え」のまま）。web と同じ API の項目を読むだけで作れる
- 途中・期限間近の知らせ（TryHackMe は半分と期限間近に画面とメール）。リマインダー（mobile の study-reminder）に載せるかを、使われ方を見て決める
- 過去の週の達成の一覧（進捗の画面）。`weekly_missions` テーブルの行から作れる

---

## step

ロードマップへの足し方（M6-0a〜M6-0c など）はディレクタが決める。番号はこの順。web の 2 つの画面（ホームと完了の画面）は小さいので 1 つの step にした。

| step | 内容 | 依存 | 並行 |
| --- | --- | --- | --- |
| [step1](./tasks/step1-api-weekly-mission-record.md) | domain の規則、`weekly_missions` テーブルと `streak_rescues` テーブルの `reason` カラム、活動のトランザクションで課題を決めて達成を判定し救済を増やす、イベント | M6-1・M2-9・M2-8（マージ済み） | △（migration） |
| [step2](./tasks/step2-api-weekly-mission-read.md) | stats の `weekly_mission` と報酬の `weekly_mission`、API の一覧 | step1 | ✅ |
| [step3](./tasks/step3-web-weekly-mission.md) | ホームの今日の記録のミッションの行、完了の画面の達成の 1 行、救済のしくみの文 | step2 | ✅ |
| step4（step1 の中に書く） | `streak_rescues` テーブルの一意を (user_id, earned_on, reason) に付け替える migration だけ（D200） | step1 を dev・min・prd に出した後 | △（migration） |

---

## 必要な画面

| 画面 | 概要 |
| --- | --- |
| ホーム（`/`）の今日の記録 | 「今週のミッション」の見出しと札、課題の行（文・進捗バー・数・✓） |
| 完了の画面（読解の結果・節の完了・章末テストの結果・単語帳の 1 回分の終わり） | その活動で達成したときの 1 行 |
| 救済のしくみの説明（ホームの連続日数の救済の数） | 増え方の文 |

## 必要な API

| メソッド | パス | 変わること |
| --- | --- | --- |
| GET | `/api/user/stats` | `weekly_mission` を足す（予定も今週の行も無ければ null）。admin のユーザーの詳細（`GET /api/admin/user/:id`）も同じスキーマなので足される |
| GET / POST | 報酬を返す API（`GET /api/attempt/:id`・`POST /api/attempt/:id/submit`・`POST /api/vocabulary/review`・`POST /api/grammar-progress/sections/:section_key/complete`・`POST /api/grammar-progress/tests/:chapter_key`） | `rewards.weekly_mission` を足す（この活動で達成したときだけ値、ほかは null） |
| POST | 読解の提出・単語帳の答え・文法の節の完了・章末テストの採点 | 形は変わらない。トランザクションの中で課題を決め、達成を判定して救済を増やす |

項目の形は [step2](./tasks/step2-api-weekly-mission-read.md)。

## 必要な DB 設計

| テーブル | 主なカラム | 説明 |
| --- | --- | --- |
| `weekly_missions`（新規） | `id`, `user_id`, `week_start`, `reading_target`, `vocabulary_target`, `grammar_target`, `completed_at`, `completed_activity_key`, `rescue_earned`, `created_at`, `updated_at` | 1 ユーザー 1 週 1 行。(user_id, week_start) で一意。`grammar_target` が 0 なら文法の課題なし。users の削除で cascade |
| `streak_rescues`（カラムを足す） | `reason` | `streak`（連続 7 日ごと）か `weekly_mission`。既存の行は `streak`。一意を (user_id, earned_on, reason) にするのは step4（step1 を全環境に出した後） |

```mermaid
erDiagram
    users ||--o{ weekly_missions : "週ごとに 1 行"
    users ||--o{ streak_rescues : has
    weekly_missions {
        int id PK
        int user_id FK
        date week_start "月曜。user_id と一意"
        int reading_target "1 以上"
        int vocabulary_target "1 以上"
        int grammar_target "0 以上。0 なら文法の課題なし"
        timestamp completed_at "達成した時刻。NULL なら未達成"
        varchar completed_activity_key "達成させた活動。completed_at と両方あるか両方 NULL"
        boolean rescue_earned "達成で救済が増えたか"
    }
    streak_rescues {
        int id PK
        int user_id FK
        date earned_on
        date used_on
        text reason "streak / weekly_mission（足す）"
    }
```

カラムの型・制約・migration は [step1](./tasks/step1-api-weekly-mission-record.md)。

## フロー図

```mermaid
sequenceDiagram
    participant W as web
    participant API as api（活動のトランザクション）
    participant DB as DB

    W->>API: 読解の提出・単語の答え・文法の完了
    API->>DB: 活動の行を書く
    API->>DB: recordStreakRescue（救済を使う・7 日ごとに増やす）
    API->>DB: users の行をロック、今週の weekly_missions を読む
    alt 今週の行が無い
        API->>DB: 予定・文法の残り・今週の数を読む
        API->>DB: 課題の数を決めて行を作る（予定が無ければ作らずに終わる）
    end
    alt 未達成
        API->>DB: 今週の 3 つの数を数える
        opt 全部届いた
            API->>DB: 持っている救済が 2 未満なら streak_rescues に reason = weekly_mission で 1 行
            API->>DB: completed_at・completed_activity_key・rescue_earned を書く
        end
    end
    API-->>W: 活動の結果（コミットの後に weekly_mission_completed を送る）
    W->>API: 報酬・stats を読む
    API-->>W: rewards.weekly_mission（この活動で達成したか）・stats.weekly_mission（課題と進み）
```
