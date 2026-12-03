# 学習パス（ボード）の技術設計の案

オリジナルのキャラクターがマスをジャンプして進み、進んだマスが灰色から黄緑になる「学習パス」を、今のコードの上にどう載せるか。マスを何から作るか、進捗をどこに持つか、XP・レベル・連続日数の持ち方、API、web の画面の作り、ジャンプの演出の方式を決める。

調査日は 2026-12-03。「確かめたこと」はコード・DB・npm の公開情報を見たもの、「推測」は筆者の見立て。設計書（`design-feature` skill の README と step）にするのはディレクタの仕様が固まってから。

## 目次

- [結論](#結論)
- [前提（確かめたこと）](#前提確かめたこと)
- [2 つの案](#2-つの案)
- [推奨案の設計](#推奨案の設計)
  - [マスの作り方](#マスの作り方)
  - [進め方の規則](#進め方の規則)
  - [進捗の持ち方](#進捗の持ち方)
  - [XP・レベル・連続日数](#xpレベル連続日数)
  - [ER 図](#er-図)
  - [API](#api)
  - [api の構成](#api-の構成)
- [web の画面の作り](#web-の画面の作り)
  - [Server Component と Client Component の切り分け](#server-component-と-client-component-の切り分け)
  - [ジャンプの演出の方式](#ジャンプの演出の方式)
  - [dotLottie と Next.js 16 / React 19 の相性](#dotlottie-と-nextjs-16--react-19-の相性)
- [プランとの関係](#プランとの関係)
- [step の切り方の案](#step-の切り方の案)
- [決めてほしいこと](#決めてほしいこと)

## 結論

| 項目 | 推奨 |
| --- | --- |
| マスの作り方 | **骨組みは文法の教材の章の順で固定し、読解・単語のマスは「枠」にする**（どの問題で埋めるかはユーザーが選ぶ。API はおすすめの問題を 1 つ返す）。マスの並びはコードの規則（`@repo/domain` の純粋関数）で章の一覧から作る。admin でマスを並べる画面は作らない |
| 進捗 | **新しいテーブルを 1 つ足す**（`learning_path_completions` テーブル。埋まったマスだけを記録）。どの活動でマスが埋まったかは、既存の `reading_attempts` テーブル・`vocabulary_reviews` テーブルと、文法の教材で足すテーブルから導く |
| マスを埋める時機 | `GET /api/path` を読んだときに、前回より後の活動を見て足りたマスを記録する（既存の提出・単語帳の service を触らない） |
| XP・レベル | 保存しない。既存の活動のテーブルから毎回数える（学習記録の集計と同じ考え方）。計算は `@repo/domain` の純粋関数 |
| 連続日数 | 既存の `calculateStreak` をそのまま使う。学習した日に文法の活動を足すだけ |
| ジャンプの演出 | **マスの間の移動は CSS（Web Animations API）、キャラクターの体の動きは dotLottie**。マスの色は CSS の transition |
| ライブラリ | `@lottiefiles/dotlottie-react`（web に既に入っている。0.19.16。最新は 0.22.3 で React 19 を peer に含む）。WASM は CDN から読まず自分で配信する |

## 前提（確かめたこと）

| 事実 | 設計への影響 |
| --- | --- |
| ローカルの dev DB の `passages` テーブルで公開中（`published`）は **1 件**（下書き 9、却下 487、生成待ち 579）。問題の数は管理者の確認と公開の速さで決まる | マスごとに特定の問題を割り当てる設計は、問題が足りずに行き止まる |
| ソースの削除（admin）は、そのソースの `passages` テーブルの行と `reading_attempts` テーブルの行を**物理削除する** | 進捗を挑戦の記録から毎回導くと、ソースの削除でキャラクターが後ろに戻る |
| 学習した日・連続日数は保存しておらず、`reading_attempts` テーブルの `study_date` カラムと `vocabulary_reviews` テーブルの `study_date` カラムの和集合から毎回計算している（`LearningRecordRepository.findStudyDates` → `@repo/domain` の `calculateStreak`） | 連続日数の仕組みは新しく作らず、文法の活動を和集合に足すだけでよい |
| 単語帳のカードは、問題を解いて初めて作られる（調べた単語と、解いた問題の用語集） | 新しいユーザーは最初の問題を解くまで単語帳が空。単語のマスを読解のマスより前に置かない |
| 「今日」は `users` テーブルの `timezone` カラムで求める（`formatDateInTimeZone`） | パスの「今日学習したか」も同じ関数で求める |
| web は `@repo/api-schema` 以外の `@repo/*` を import できない（`@repo/eslint-config/frontend-boundary` の許可リスト） | マスの並びの規則は api で計算し、web には結果だけを返す |
| web の `package.json` に `@lottiefiles/dotlottie-react` `^0.19.0` があり、`apps/web/public/` に `kenttaki-bot.lottie`（6KB）と `celebration.lottie`（8KB）がある。`src` からはどちらも使っていない（テンプレートの最初のコミットから） | 依存を新しく足す必要はない。版は上げる |
| `apps/web/src/proxy.ts` の matcher は `.lottie` などの画像の拡張子を除外しているが、`.wasm` は除外していない | dotLottie の WASM を自分で配信するなら、matcher に `wasm` を足す（足さないと、ログイン前のページで WASM が `/sign-in` へリダイレクトされる） |

## 2 つの案

| 観点 | 案 A：固定のカリキュラムを DB に持つ | 案 B：骨組みはコードの規則、読解・単語は枠（推奨） |
| --- | --- | --- |
| 中身 | admin で「ユニット」と「マス」を並べ、マスごとに具体的な問題（`passage_id`）・文法の節・単語の復習を割り当てる | 文法の章の順に、章の節・読解の枠・単語の枠・章末テストを決まった規則で並べる。読解の枠は「まだ解いていない問題を 1 つ解く（無ければ解き直し）」 |
| 新しいテーブル | `path_units` / `path_tiles`（定義）と、ユーザーの進捗の 3 つ | 進捗の 1 つ（`learning_path_completions` テーブル） |
| 問題が少ないとき | 割り当てる問題が無いマスで行き止まる。今は公開中が 1 件 | 解き直しで埋まるので行き止まらない。問題が増えると自然に新しい問題が勧められる |
| ソースの削除 | マスが指す問題が消える。外部キーを `restrict` にするとソースを消せず、`set null` にするとマスが空になる | 埋まったマスは記録に残る（挑戦への参照だけ `set null`）。キャラクターは戻らない |
| 作るもの | admin のカリキュラムの編集画面（並べ替え・割り当て）が要る。中身を入れる運用も要る | admin の画面は要らない。章の一覧は文法の教材から取る |
| 体験 | 全員が同じ問題を同じ順に解く。デザインした流れを作れる | マスの並びは全員同じで、読解のマスで解く問題だけが人によって違う。「次はこれ」はおすすめで示す |
| 個人に合わせる | 難しい | おすすめの問題を、その人の苦手な設問の種類・難易度で選べる（後で） |
| 並行開発 | 定義のテーブル・admin・web・api を順に作る必要があり、分けにくい | 進捗のテーブルと API、web のボードを分けて進められる。既存の提出の service を触らない |

**推奨：案 B。** 今の問題の数（公開中 1 件）では、マスに問題を割り当てる案 A は運用が先に詰まる。案 B なら、文法の教材（自前で作るので量を管理できる）を背骨にして、問題が増えるほど読解のマスの選択肢が増える。後で「この章の文法が出てくる問題」を勧めたくなったら、問題に文法の章のタグを付けて（LLM で付けて admin で確認）、おすすめの選び方だけを変えればよい。

採らなかった案 C（毎日その日のマスを生成する「今日のクエスト」）：ボードが日ごとに作り直されるので「ここまで来た」という地図にならない。毎日の目標は、学習パスとは別にマイページの目標（既存の `user_goals` テーブル）で扱う。

## 推奨案の設計

### マスの作り方

1 つの章を 1 つの「ステージ」（ユニット）にする。章の中のマスは次の規則で並べる。

```mermaid
flowchart LR
    s1["節 1"] --> s2["節 2"] --> r1["読解 1 問"] --> s3["節 3"] --> v1["単語の復習"] --> s4["節 4"] --> r2["読解 1 問"] --> t["章末テスト"]
```

| 規則 | 理由 |
| --- | --- |
| 章の節を順に置く | 教科書の順に学ぶ |
| 節 2 つごとに読解を 1 マス | 学んだ文法を実際の英文で使う。読解が主機能 (1) なので比率を高めに |
| 最初の読解より後に単語の復習を 1 マス | 単語帳のカードは問題を解いて初めてできるため |
| 最後に章末テスト | 章の確認（正答 70% 以上で埋まる）。ボスのマスとして演出を変えられる |

4 節の章で 8 マス、27 章（[文法の教材](./grammar-content-design.md) の目次の案）で約 200 マス。規則は `@repo/domain` の純粋関数 `buildPathUnits(chapters)` にし、章の一覧（章のキー・節のキー・無料か有料か）は api が文法の教材から渡す。domain は依存ゼロのまま保てる。

マスのキーは `{章のキー}:{種類}-{番号}`（例：`passive-voice:section-basics`、`passive-voice:reading-1`、`passive-voice:vocabulary-1`、`passive-voice:test`）。**一度使ったキーは変えない**（埋まったマスの記録がキーで引くため）。節を足したり並べ替えたりしても、埋まったマスは埋まったまま残る。

### 進め方の規則

マスは前から順に埋める。今のマスは「埋まっているマスのうち一番後ろの、次のマス」（途中に後から足したマスがあっても、そこに引き戻さない。足したマスは「まだのマス」として表示し、後から埋めてもよい）。

| マスの種類 | 埋まる条件 | 埋まった時刻 |
| --- | --- | --- |
| 文法の節 | その節を終えた（[文法の教材](./grammar-content-design.md) の `grammar_section_progress` テーブルの `completed_at` カラムがある）。先に読んでいれば、そのマスに来た時点で埋まる | 前のマスが埋まった時刻と、節を終えた時刻の遅い方 |
| 章末テスト | その章のテストで正答 70% 以上 | 同上 |
| 読解 | 前のマスが埋まった後に、どれかの問題の挑戦を提出した（新しい問題でも解き直しでもよい） | その提出の時刻 |
| 単語の復習 | 前のマスが埋まった後に、単語帳で 5 枚以上答えた。復習するカードが 1 枚も無ければ、そのマスに来た時点で埋まる（行き止まりにしない） | 5 枚目の答えの時刻 |

- 1 つの活動で埋まるマスは 1 つだけ（1 回の提出で読解のマスを 2 つ埋めない）
- この規則は `@repo/domain` の純粋関数 `advanceLearningPath({ units, completions, activities })` にする。活動の一覧と埋まったマスの一覧を受けて、新しく埋まるマスを返す。DB にもタイムゾーンにも触らないので、境界（ちょうど 5 枚目、前のマスと同じ時刻の提出）を mock なしで単体テストできる
- **埋まった時刻は「活動の時刻」にする**（記録した時刻ではない）。後で記録しても、すぐ記録したときと同じ結果になる。これで、次の「読んだときに記録する」方式が成り立つ

### 進捗の持ち方

**埋まったマスだけを `learning_path_completions` テーブルに記録する。** 活動そのもの（挑戦・単語の答え・文法の答え）は既存と文法のテーブルにあり、二重に持たない。

| 列 | 型 | 説明 |
| --- | --- | --- |
| `id` | serial | |
| `user_id` | integer | `users` テーブルへの外部キー。ユーザーの削除で cascade |
| `tile_key` | text | マスのキー |
| `tile_kind` | text | `PATH_TILE_KINDS`（`grammar_section` / `grammar_test` / `reading` / `vocabulary`）。`@repo/domain` を正にして `CHECK` 制約を作る |
| `reading_attempt_id` | integer（NULL 可） | 読解のマスを埋めた挑戦。`reading_attempts` テーブルへの外部キーで、**削除で `set null`**（ソースの削除で挑戦が消えても、マスは埋まったまま） |
| `completed_at` | timestamp | 埋まった時刻（活動の時刻） |
| `celebrated_at` | timestamp（NULL 可） | ジャンプの演出を見せた時刻。NULL のマスを次に画面を開いたときに演出する |
| `created_at` / `updated_at` | | 既存の `timestamps` |

制約と索引：`(user_id, tile_key)` に一意の索引（同時に 2 回読まれても 1 行）、`(user_id, completed_at)` に索引、`reading_attempt_id IS NULL OR tile_kind = 'reading'` の CHECK。

**記録する時機：`GET /api/path` で記録する。**

```mermaid
sequenceDiagram
    actor User as ユーザー
    participant Web as web（Server Component）
    participant API as api（learning-path-service）
    participant DB as Postgres（primary）

    User->>Web: 学習パスを開く
    Web->>API: GET /api/path
    API->>DB: 埋まったマスを読む
    API->>DB: 最後に埋まった時刻より後の活動を読む<br/>（提出・単語の答え・文法の節の完了）
    API->>API: advanceLearningPath（domain の純粋関数）
    API->>DB: 新しく埋まったマスを INSERT（ON CONFLICT DO NOTHING）
    API-->>Web: マスの一覧・今のマス・演出していないマス・XP・連続日数
    Web-->>User: ボードを描き、演出していないマスの順にジャンプ
    Web->>API: POST /api/path/celebrations（演出したマスのキー）
    API->>DB: celebrated_at を入れる
```

| 時機 | 良い点 | 悪い点 |
| --- | --- | --- |
| **読んだときに記録する（推奨）** | 既存の提出・単語帳の service を触らない（並行開発で衝突しない）。記録の処理が 1 か所。後から入れても過去の活動から同じ結果になる | GET が書き込む。ただし何度読んでも結果は同じ（一意の索引で重ならない）なので、副作用として問題になりにくい |
| 活動のたびに記録する（提出・答えの service から呼ぶ） | GET が読むだけになる | 提出・単語・文法の 3 つの service に手を入れる。漏れると進まない。読む側でも結局同じ計算が要る（規則を変えたときに作り直すため） |

GET の中の読み取りは **primary から読む**（`ReadOptions` の `fromPrimary`）。提出した直後に開いたとき、read replica の遅れで提出が見えずにマスが進まないのを避けるため。

### XP・レベル・連続日数

| 値 | 持ち方 | 計算 |
| --- | --- | --- |
| XP | 保存しない | 活動の数から毎回計算する。例：提出 1 回 10 + 正解 1 問につき 2、単語帳 1 枚 1、文法の正解 1 問 2、文法の節の完了 5。重みは `@repo/domain` の定数 `XP_RULES` |
| レベル | 保存しない | XP から `@repo/domain` の `calculateLevel(xp)`。必要な XP は段々増やす（定数の表） |
| 連続日数 | 保存しない（今と同じ） | 既存の `calculateStreak(studyDates, today)`。`findStudyDates` に文法の活動の日（`grammar_activities` テーブルの `study_date` カラム）を足す |

- XP を保存しないので、重みを変えると過去の XP も変わる。公開前に重みを決め、公開後は変えない運用にする（変えたくなったら、そのときに XP の台帳のテーブルを作る）
- ソースの削除で挑戦が消えると XP も減る。学習カレンダーの学習時間も同じく減るので、表示の食い違いは起きない
- 集計の SQL は、既存の `summarizeTotals` と同じく `(user_id, …)` の索引で 1 ユーザー分を数えるだけ。XP のために新しい索引は要らない（推測。実装のときに実行計画で確かめる）
- 連続日数を守る「ストリークフリーズ」（Duolingo の、1 日休んでも途切れない仕組み）は、使った日を保存する必要がある。今回は作らない（[決めてほしいこと](#決めてほしいこと)）

### ER 図

既存のテーブルは関係するものだけを書く。文法の 2 つのテーブルの中身は [文法の教材](./grammar-content-design.md#進捗と答えの記録) で定義する。

```mermaid
erDiagram
    users ||--o{ reading_attempts : "挑戦"
    users ||--o{ vocabulary_reviews : "単語帳の答え"
    users ||--o{ grammar_section_progress : "節ごとの進み（新）"
    users ||--o{ grammar_activities : "文法の読了・答え（新）"
    users ||--o{ learning_path_completions : "埋まったマス（新）"
    passages ||--o{ reading_attempts : "解かれた問題"
    reading_attempts |o--o{ learning_path_completions : "読解のマスを埋めた挑戦（削除で set null）"

    learning_path_completions {
        serial id PK
        integer user_id FK
        text tile_key "一意（user_id, tile_key）"
        text tile_kind "PATH_TILE_KINDS"
        integer reading_attempt_id FK "NULL 可"
        timestamp completed_at "活動の時刻"
        timestamp celebrated_at "NULL 可"
    }
    reading_attempts {
        serial id PK
        integer user_id FK
        integer passage_id FK
        text status
        date study_date
        timestamp submitted_at
        smallint correct_count
    }
    vocabulary_reviews {
        serial id PK
        integer user_id FK
        text grade
        date study_date
        timestamp created_at
    }
    grammar_section_progress {
        serial id PK
        integer user_id FK
        text section_key
        timestamp completed_at
    }
    grammar_activities {
        serial id PK
        integer user_id FK
        text kind "read / answer"
        date study_date
    }
```

マスの定義（章・節・並び）はテーブルにしない。文法の教材（リポジトリのファイル）と `@repo/domain` の規則から、api が読むたびに作る。

### API

`@repo/api-schema` に `learning-path.ts` を足す（命名は `packages/schema/CLAUDE.md` に従う）。

| メソッド | パス | 説明 |
| --- | --- | --- |
| GET | `/api/path` | ボードの全体。読んだときに新しく埋まったマスを記録する |
| POST | `/api/path/celebrations` | ジャンプの演出を見せたマスを記録する。body：`{ tile_keys: string[] }`（最大 50）。204 |

`GET /api/path` のレスポンスの形（案）：

```ts
/**
 * 学習パスのレスポンススキーマ（案）
 */
export const getLearningPathResponseSchema = z.object({
  current_tile_key: z.string().nullable(),
  /**
   * 演出していない（celebrated_at が NULL の）マス。埋まった順
   */
  newly_completed_tile_keys: z.array(z.string()),
  streak: z.object({
    current: z.number().int(),
    has_studied_today: z.boolean(),
    longest: z.number().int(),
  }),
  units: z.array(z.object({
    is_locked: z.boolean(),
    key: z.string(),
    order: z.number().int(),
    tiles: z.array(z.object({
      completed_at: z.string().nullable(),
      key: z.string(),
      kind: z.enum(PATH_TILE_KINDS),
      state: z.enum(["completed", "current", "upcoming", "locked"]),
      /**
       * マスを押したときの行き先。読解は API が選んだおすすめの問題（無ければ null で問題一覧へ）
       */
      target: z.discriminatedUnion("type", [
        z.object({ section_key: z.string(), type: z.literal("grammar_section") }),
        z.object({ chapter_key: z.string(), type: z.literal("grammar_test") }),
        z.object({ passage_id: z.number().int().nullable(), type: z.literal("reading") }),
        z.object({ type: z.literal("vocabulary") }),
      ]),
      title: z.string(),
    })),
    title: z.string(),
  })),
  xp: z.object({
    level: z.number().int(),
    level_start_xp: z.number().int(),
    next_level_xp: z.number().int(),
    total: z.number().int(),
  }),
})
```

- 約 200 マスで 30KB ほど（推測）。章ごとに分けて返す必要は今は無い
- 読解のおすすめの問題は、今のマスと次の読解のマスにだけ入れる（全マスで問題を選ぶと重い）。選び方：公開中で、提出した挑戦が無い問題を、難易度の低い順・公開の古い順に 1 つ。無ければ、最高の正答率が一番低い問題（解き直し）
- 無料のユーザーが有料の章に入ったら、その章のマスは `locked`（[プランとの関係](#プランとの関係)）

### api の構成

既存のレイヤードの形に合わせる（`apps/api/CLAUDE.md`）。

| 層 | ファイル（案） | 中身 |
| --- | --- | --- |
| Domain | `packages/domain/src/const/learning-path.ts` / `rules/learning-path.ts` / `types/learning-path.ts` | `PATH_TILE_KINDS`、`XP_RULES`、`LEVEL_XP_TABLE`、`buildPathUnits`、`advanceLearningPath`、`calculateXp`、`calculateLevel` |
| Repository | `src/repository/learning-path-repository.ts`（interface）、`src/repository/drizzle/learning-path-repository.ts` | 埋まったマスの読み書き、ある時刻より後の活動の読み取り、XP の元の数の集計、おすすめの問題 |
| Repository | `src/repository/grammar-content-repository.ts`（interface）と静的な実装 | 文法の章の一覧（[文法の教材](./grammar-content-design.md) の package から読む）。DB ではないが interface にしておき、後で DB や admin の編集に移しても service を変えない |
| Service | `src/service/learning-path-service.ts` | `getLearningPath(userId, repo, deps: { now })` と `acknowledgeCelebrations` |
| Controller / Router | `src/controller/path/get.ts`・`celebrate.ts`、`src/routes/path-router.ts`（`/api/path`） | |
| テスト | `test/service/learning-path-service/`（ユニット）、`test/controller/path/`（インテグレーション）、`test/repository/`（実 DB）、`packages/domain/test/rules/learning-path.test.ts` | 規則の境界は domain のテストで見る |

## web の画面の作り

置き場所は `/path`（学習パスの画面）を新しく作り、マイページ（`/`）にも今のステージだけを小さく出す。ログインの後の最初の画面を学習パスにするか（Duolingo と同じ）はディレクタが決める（[決めてほしいこと](#決めてほしいこと)）。

### Server Component と Client Component の切り分け

```mermaid
flowchart TD
    page["app/path/page.tsx（Server）<br/>pathApi.get() と getPlan() を並べて取得"]
    header["AppHeader（Server・既存）"]
    side["PathSidePanel（Server）<br/>XP・レベル・連続日数"]
    board["PathBoard（Client）<br/>マスの配置・スクロール・演出の順番"]
    tile["PathTile（Client の子）<br/>マスの見た目・リンク"]
    chara["PathCharacter（Client）<br/>dotLottie を next/dynamic で読む"]
    action["app/path/actions.ts（Server Action）<br/>acknowledgePathCelebrations"]
    api[("api：GET /api/path<br/>POST /api/path/celebrations")]

    page --> header
    page --> side
    page --> board
    board --> tile
    board --> chara
    board -- 演出の後 --> action
    action --> api
    page --> api
```

| 部品 | 種類 | 理由 |
| --- | --- | --- |
| `app/path/page.tsx` | Server | 取得は Server Component（`apps/web/CLAUDE.md` の規則）。`features/path/path.api.ts`（`server-only`）を呼ぶ |
| `PathSidePanel` | Server | 数字を出すだけ |
| `PathBoard` | Client | 画面の幅に合わせた配置、今のマスへのスクロール、演出の順番の制御、演出の後の Server Action |
| `PathTile` | Client（`PathBoard` の子） | マスはリンク（`next/link`）。灰色 → 黄緑は CSS の transition |
| `PathCharacter` | Client | dotLottie はブラウザの API（Canvas・WASM）を使うので `next/dynamic` の `ssr: false` で読む。読み込むまでは同じ大きさの静止画（SVG）を出し、レイアウトをずらさない |
| `app/path/actions.ts` | Server Action | 演出したマスの記録は mutation なので Server Action（GET 相当に使わない規則に合う） |

マスの配置（ジグザグの座標）は `components/features/path/path-layout.ts` の純粋関数にする。マスの数と幅から座標を返すだけにし、SVG の道（マスの間の線）と、キャラクターの移動の始点・終点の両方がこれを使う。

### ジャンプの演出の方式

| 方式 | できること | できないこと | 使う所 |
| --- | --- | --- | --- |
| CSS / Web Animations API | 任意の 2 点の間の移動（X は等速、Y は放物線になるよう外側と内側の要素を別々に動かす）、マスの色の変化、`prefers-reduced-motion` で止める | キャラクターの体の表情・しゃがむ・伸びる | **マスの間の移動、マスの色、到着の小さな光** |
| SVG（`<animateMotion>` など） | 道の曲線に沿った移動 | ブラウザごとの差・React との相性（SMIL は宣言的で、途中で止める・順に繋ぐ制御が面倒） | 使わない（道の線を描くのには使う） |
| Lottie（dotLottie） | デザイナが作った体の動き（待機・ジャンプ・着地・喜ぶ）を再生。状態機械（state machine）で切り替え。色のスロット・テーマで黄緑に合わせられる | 画面ごとに変わる 2 点の間の移動（Lottie の座標は作ったときに決まる） | **キャラクターの体の動き**。章末テストの到達の紙吹雪（`celebration.lottie`） |

**推奨：移動は CSS、体は dotLottie の組み合わせ。** 演出の流れ：

```mermaid
sequenceDiagram
    participant Board as PathBoard
    participant Chara as PathCharacter（dotLottie）
    participant Tile as PathTile
    participant Action as Server Action

    Board->>Board: 演出していないマスがあるか（無ければ今のマスに置くだけ）
    loop 演出していないマスごと（埋まった順）
        Board->>Tile: 色を灰色 → 黄緑へ（transition）
        Board->>Chara: 「ジャンプ」の区間を再生
        Board->>Board: 次のマスへ移動（Web Animations API。約 600ms）
        Board->>Chara: 「着地」の区間を再生
    end
    Board->>Action: 演出したマスのキーを送る
```

- `prefers-reduced-motion: reduce` のときは移動・ジャンプをせず、最後の位置に置いて色だけ変える
- 演出の途中で画面を離れたら、送らない（次に開いたときにもう一度演出する）
- 演出していないマスが多い（例：久しぶりに開いた）ときは、最後の 3 マスだけ演出して残りは色だけ変える（待たせないため）
- 道の線とマスは SVG と HTML で描く。キャラクターの WASM の読み込みが失敗しても、静止画のキャラクターでボードは使える

### dotLottie と Next.js 16 / React 19 の相性

npm の公開情報で確かめた（2026-12-03）。

| パッケージ | 最新の版 | peer | web（Next.js 16.2.6 / React 19.2.0）との相性 |
| --- | --- | --- | --- |
| `@lottiefiles/dotlottie-react` | 0.22.3（2026-11-18 更新） | `react: ^17 \|\| ^18 \|\| ^19` | 合う。web に入っているのは 0.19.16（`^0.19.0` の指定では 0.22 に上がらない）。上げるときは `^0.22.3` に変える |
| `@lottiefiles/dotlottie-web`（上の中身） | 0.83.2 | ― | 描画は WASM（`dotlottie-player.wasm`） |
| `lottie-react` | 3.1.2 | `react` / `react-dom`: `^18.2.0 \|\| ^19.0.0` | 合う。ただし中身の `lottie-web` は JSON のアニメーションを JS で描く方式で、ファイルが大きく、状態機械・テーマが無い |
| `lottie-react-native`（mobile 用、後で） | 7.5.1 | `react >=19.2`・`react-native >=0.84` | **mobile（Expo 54 / RN 0.81.5 / React 19.1.0）に合わない**。mobile に入れるときは Expo の対応の版（`npx expo install`）か `@lottiefiles/dotlottie-react-native`（0.13.0、peer は `*`）を確かめる |

使い方（context7 の dotlottie-web の資料で確かめた）：

- dotLottie はブラウザの API が要るので、Next.js では `next/dynamic(() => import("@lottiefiles/dotlottie-react").then((mod) => mod.DotLottieReact), { ssr: false })` で読む。Next.js の App Router では `ssr: false` を Client Component の中でしか使えないので、`PathCharacter` を `"use client"` にしてその中で読む
- **WASM は既定で CDN（jsDelivr / unpkg）から読む**。`setWasmUrl()` で自分の URL を指定すると CDN に行かない（間違った URL は `loadError` になり、黙って CDN に行かない）。`@lottiefiles/dotlottie-web/dist/dotlottie-player.wasm` を `public/` に写して配信する。版を上げたときに写し直し忘れると描画できないので、写す処理を `postinstall` などのスクリプトにする
- 上に書いたとおり、`proxy.ts` の matcher の除外に `wasm` を足す
- 体の動きの切り替えは、1 つの `.lottie` に区間（marker）か状態機械を入れてもらい、`dotLottieRefCallback` で受けたインスタンスから `setSegment` / `stateMachineLoad` で切り替える。どちらで作るかはデザイナのツール（Canva・dotLottie 系）で作れる方に合わせる

## プランとの関係

[有料・無料の境界](../ads/pricing-and-plans.md) では「学習パスは全体が見え、無料の範囲で進める」。この設計では次のようにする。

- 章ごとに無料か有料かを文法の教材の章に持たせる（[文法の教材](./grammar-content-design.md)）。無料のユーザーには、有料の章の章の見出しとマスを `locked` で返す（鍵の印を付けて見せる）
- 無料のユーザーのキャラクターは、無料の最後の章の章末テストで止まる。有料の章の文法の節を「読む」のは無料（解説書は全章無料の案）だが、マスは進まない
- 判定は `@repo/domain` の `getEntitlements(plan)` の結果を service で使い、`is_locked` / `state` として返す。web は自分で判定しない（[プランと広告の土台](./plans-and-ads-foundation.md)）

## step の切り方の案

| step | 中身 | 触る所 | 先に要るもの |
| --- | --- | --- | --- |
| path-1 | domain の規則（`buildPathUnits` / `advanceLearningPath` / XP・レベル）とテスト | `packages/domain` | 文法の教材の章のキーの形（目次の案でよい） |
| path-2 | `learning_path_completions` テーブル、Repository、service、`GET /api/path`・`POST /api/path/celebrations`、テスト | `packages/db` / `packages/schema` / `apps/api` | path-1、文法の step 1（章の一覧を読む package）。文法の進捗のテーブルが無い間は、文法のマスを「埋まらない」として作れる |
| path-3 | web の `/path`（ボード・マス・静止画のキャラクター。演出なし） | `apps/web`（新しいファイルだけ） | path-2、テーマの置き換え |
| path-4 | 演出（CSS の移動・dotLottie・WASM の配信・`proxy.ts` の matcher） | `apps/web` | path-3、デザイナの `.lottie` |
| path-5 | マイページへの小さなボード、学習した日・XP に文法を足す | `apps/web` / `apps/api` の learning-record | 文法の進捗のテーブル |

## 決めてほしいこと

| # | 決めること | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | パスの作り方 | 案 B（骨組みはコードの規則、読解・単語は枠） | オーナー / ディレクタ |
| 2 | マスの並びの規則（節 2 つごとに読解、章末テストの合格ライン 70%） | この案で始め、公開後に直す | ディレクタ |
| 3 | ログインの後の最初の画面を学習パスにするか | する（Duolingo と同じく「次にやること」が最初に見える） | ディレクタ / デザイナ |
| 4 | XP の重みとレベルの表 | 公開前に決め、公開後は変えない | ディレクタ |
| 5 | ストリークフリーズ（休んでも連続日数が途切れない） | 今は作らない。作るなら使った日を保存するテーブルが要る | オーナー |
| 6 | 読解のマスを「新しい問題だけ」にするか「解き直しも可」にするか | 解き直しも可（問題が少ない今、行き止まりを作らない。無料の 1 日 2 問の上限にも当たらない） | ディレクタ |
| 7 | キャラクターの `.lottie` の作り方（区間か状態機械か）と、ジャンプ・着地・待機・喜ぶの 4 つの動き | デザイナのツールで作れる方 | デザイナ |
