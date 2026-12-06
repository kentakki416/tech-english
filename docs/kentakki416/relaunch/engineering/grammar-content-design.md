# 文法の教材の技術設計の案

「教科書のような解説 + イラスト + 例題と問題」を自前で作り、Hack The Box Academy 風の画面（左の目次 + 本文 + 設問）で出すための技術設計。中身をどこに持つか、章 → 節の構造、設問の形式と採点・記録、読了の進捗、画面の作り、イラストの置き方、エンジニア向けの例文の持たせ方を決める。最後に **カリキュラムの目次の案** と **見本の 1 節** を付ける。

調査日は 2026-12-03。「確かめたこと」はコードを読んだもの、「推測」は筆者の見立て。

## 目次

- [結論](#結論)
- [前提（確かめたこと）](#前提確かめたこと)
- [中身をどこに持つか](#中身をどこに持つか)
- [章と節の構造](#章と節の構造)
- [ファイルの形](#ファイルの形)
- [設問の形式と採点](#設問の形式と採点)
- [進捗と答えの記録](#進捗と答えの記録)
- [API](#api)
- [画面の作り（HTB Academy 風）](#画面の作りhtb-academy-風)
- [イラストの置き方](#イラストの置き方)
- [エンジニア向けの例文をデータに持たせる](#エンジニア向けの例文をデータに持たせる)
- [AI の原稿を人が確かめて載せる流れ](#ai-の原稿を人が確かめて載せる流れ)
- [カリキュラムの目次の案](#カリキュラムの目次の案)
- [見本の 1 節](#見本の-1-節)
- [step の切り方の案](#step-の切り方の案)
- [決めてほしいこと](#決めてほしいこと)

## 結論

| 項目 | 推奨 |
| --- | --- |
| 中身の正本 | **リポジトリの Markdown（YAML の frontmatter 付き）**。新しい package `packages/features/grammar-content`（`@repo/grammar-content`）に置き、build で型付きの JSON にする。MDX は使わない |
| 配信 | api が package を読んで配信する（DB には入れない）。web は API から受け取って描く（web は `@repo/api-schema` 以外の package を import できないため） |
| 構造 | 部 → 章 → 節。節の末尾に確認問題、章の最後に章末テスト |
| 設問 | 4 択・並べ替え・穴埋め（入力）の 3 つで始め、誤りの箇所を選ぶ形（PR のレビュー風）を後で足す。採点は api（正解をブラウザに先に渡さない） |
| 記録 | 新しいテーブル 2 つ：`grammar_section_progress` テーブル（節ごとの読了・完了・最高点）と `grammar_activities` テーブル（読んだ・答えたの 1 件ずつ。学習記録の日付と時間に足す） |
| 画面 | `/grammar`（目次）と `/grammar/[chapterKey]/[sectionKey]`（左の目次 + 本文 + 確認問題）。**ログインしなくても読める**（解く・記録するにはログイン） |
| イラスト | 文の構造の図は **データで書いて web の部品が SVG で描く**（テーマの色に追従し、AI が書ける）。キャラクターの挿絵は **デザイナが作った SVG / WebP のファイル** を web の `public/` に置く |
| エンジニア向けの特色 | 例文と設問に「出どころの種類」（ドキュメント・コードのコメント・PR・エラーメッセージ など）と場面の説明を持たせ、画面でラベルとして出す。例文は実在の文書を写さず自作する |

## 前提（確かめたこと）

| 事実 | 設計への影響 |
| --- | --- |
| web は `@repo/api-schema` 以外の `@repo/*` を import できない（`packages/eslint-config/frontend-boundary.js` の許可リスト。fail-closed） | 中身の package を web から直接読めない。api が配信する |
| api の認証は `PUBLIC_PATHS`（`apps/api/src/const/index.ts`）に **完全一致するか、その下（`/` の区切り）のパス** を公開にし、公開パスでもトークンがあれば `req.userId` を入れる（`isPathUnderPrefix`） | 読むだけの API を公開パスにし、書き込みは別のパスの前に置く（公開パスの下に書き込みを足すと、うっかり認証なしになる） |
| web の proxy の `PUBLIC_PATHS`（`apps/web/src/proxy.ts`）に無いページは、ログインしていないと `/sign-in` に送られる | 解説書を公開するなら `/grammar` を足す |
| 長文の本文は `passages` テーブルの `blocks` カラム（`PassageBlock[]` の JSON）に入れ、web の `PassageReader` が自分の部品で描いている（Markdown のライブラリを web に入れていない） | 文法の本文も、Markdown をそのまま web に渡さず、決まった形のブロックの JSON にして web の部品で描く（`dangerouslySetInnerHTML` を使わない） |
| 単語帳の答えは `vocabulary_reviews` テーブルに 1 枚ずつ、`client_review_id`（UUID）で冪等に、`study_date` と見ていた秒数付きで保存している | 文法の答えも同じ形（`client_activity_id`・`study_date`・秒数）にし、学習記録の集計に同じやり方で足す |
| 学習記録の「学習した日」「学習時間」は `reading_attempts` テーブルと `vocabulary_reviews` テーブルの和（`DrizzleLearningRecordRepository`） | 文法の活動を 3 つめの元として足す |
| `@repo/content-extractor` は unified / remark を使い、api では動的 import で読んでいる（重いため） | Markdown の解析は api の実行時ではなく、package の build のときに済ませる |

## 中身をどこに持つか

| 観点 | ① リポジトリの MDX | ② リポジトリの Markdown + YAML（推奨） | ③ DB を正にして admin で編集 |
| --- | --- | --- | --- |
| AI の原稿を人が確かめる | PR の差分で見られる | PR の差分で見られる。例文・設問は YAML の項目なので、何が変わったかが行で分かる | admin の画面で 1 件ずつ見る。差分と履歴は自分で作る必要がある |
| 形の検査 | JSX を自由に書けるので、検査しにくい。AI が存在しない部品を書くと build で落ちる | Zod で frontmatter（例文・設問・図）を検査し、本文の記法を決まった数に絞れる。CI で落とせる | admin の入力の検査を作る |
| 描画の安全 | JSX がそのまま実行される | ブロックの JSON を web の部品で描く。HTML を差し込まない | ②と同じにできる |
| 採点 | 正解が web のコードに入る。api で採点するには別に正解を持つ必要がある | api が同じ package から正解を読んで採点する | api が DB から読んで採点する |
| mobile（後で） | 使えない（MDX は web の build の中でしか描けない） | API の JSON をそのまま使える | 同じ |
| 配布 | web と一緒 | api と一緒（中身とコードの版が必ずそろう） | DB の中身と api の版がずれうる。環境ごとに投入が要る |
| 作る量 | `@next/mdx` の設定と部品 | package（検査・変換・テスト）と API | admin の編集画面（リッチな入力・プレビュー・下書きと公開）。重い |
| 管理者がブラウザで直す | できない | できない（PR で直す） | できる |

**推奨：②。** オーナーの想定（AI が書いた原稿を人が確かめて載せる）は、PR の差分のレビューと相性が良い。中身は自前で量を管理でき、更新の頻度も低い（章を足すとき・誤りを直すとき）。admin で直したくなったら（エンジニア以外が書く体制になったら）、そのときに ③ へ移す。api の側は中身の読み取りを Repository の interface（`GrammarContentRepository`）の裏に置くので、DB に移しても service と API は変わらない。

DB に取り込む案（② を正本にして seed で `grammar_*` テーブルに入れる）も考えたが、今は採らない。外部キーで答えと節を結べる利点はあるが、環境ごとに投入を忘れると中身と api の版がずれる。進捗のテーブルは節のキー（文字列）で節を指し、キーを変えない約束で足りる。

## 章と節の構造

```mermaid
flowchart TD
    book["解説書"] --> part1["部（例：基礎編）"]
    part1 --> ch["章（例：受動態）<br/>キー・タイトル・説明・無料か有料か"]
    ch --> s1["節（例：受動態の基本）<br/>本文・例文・図・確認問題"]
    ch --> s2["節 2"]
    ch --> test["章末テスト<br/>章の全体から 5〜8 問"]
```

| 単位 | キー | 持つもの |
| --- | --- | --- |
| 部 | `basics` など | タイトル、章の順 |
| 章 | `passive-voice` など（英小文字とハイフン） | タイトル、1 行の説明、`required_plan`（`free` / `pro`。問題を解くのに要るプラン）、節の順 |
| 節 | `passive-voice.basics`（章のキー + `.` + 節の名前） | タイトル、要約、本文、例文、図、確認問題（2〜4 問）、`status`（`draft` / `published`） |
| 章末テスト | `passive-voice.test` | 設問だけ（5〜8 問）。合格は正答 70% 以上 |

- **キーは一度公開したら変えない**（進捗の記録と学習パスのマスがキーで引くため）。タイトルは変えてよい
- 節の数は 1 章 3〜5 を目安にする（1 節は 5〜10 分で読めて、確認問題を含めて 15 分以内）

## ファイルの形

```mermaid
flowchart LR
    md["content/{章}/*.md<br/>（frontmatter に例文・図・設問）"] --> parse["build：remark + remark-directive で<br/>本文をブロックにし、Zod で検査"]
    parse --> json["dist/catalog.json + 型"]
    json --> api["api：GrammarContentRepository"]
    api --> web["web：ブロックを自前の部品で描く"]
    md --> test["test：キーの重複・設問の正解・図のファイルの有無"]
```

置き場所（案）：

| パス | 中身 |
| --- | --- |
| `packages/features/grammar-content/content/_book.yaml` | 部と章の順 |
| `packages/features/grammar-content/content/{章}/_chapter.yaml` | 章のタイトル・説明・`required_plan`・節の順 |
| `packages/features/grammar-content/content/{章}/{番号}-{節}.md` | 節の本文と frontmatter |
| `packages/features/grammar-content/content/{章}/test.yaml` | 章末テスト |
| `packages/features/grammar-content/src/` | Zod のスキーマ、Markdown → ブロックの変換、build の入口 |
| `packages/features/grammar-content/test/` | すべての中身の検査（vitest） |
| `apps/web/public/grammar/illustrations/` | 挿絵のファイル |

本文の記法は次だけにする（AI が書いても検査で落とせる範囲に絞る）。

| 記法 | 変換後のブロック |
| --- | --- |
| `##` / `###` 見出し | `heading` |
| 段落（`**強調**`・`` `コード` ``） | `paragraph`（runs） |
| 箇条書き・番号付き | `list` |
| 表（GFM） | `table` |
| コードブロック | `code` |
| `::example{#id}` | `example`（frontmatter の `examples` から引く） |
| `::figure{#id}` | `figure`（frontmatter の `figures` から引く） |
| `:::note{tone="tip"}` / `:::note{tone="pitfall"}` | `note` |

例文・図・設問を frontmatter の構造化データにし、本文からは ID で参照する。例文の英文の中の `[[...]]` は、その節で学ぶ文法の部分（画面で黄緑の下線を引く）。

## 設問の形式と採点

| 種類（`GRAMMAR_EXERCISE_TYPES`） | 画面 | 答えの形 | 採点 |
| --- | --- | --- | --- |
| `choice`（4 択） | 文の空所 + 4 つの選択肢 | 選んだ番号 | 番号が一致 |
| `reorder`（並べ替え） | 語のチップを押して順に並べる | 語の並び | 並べた語をつないだ文字列が、正解の並びのどれかと一致（同じ語が 2 つあっても順の比較で済む） |
| `fill_blank`（穴埋め） | 文の空所に入力 | 入力した文字列 | 全角の英数字・記号（NFKC）・`−`（U+2212）と `-`・前後の空白・連続した空白・大文字小文字・`’` と `'` の違いをならしてから、`accepted`（正解の候補の一覧）のどれかと一致 |
| `find_error`（誤りの箇所。後で） | 文を区切った候補から、誤っている所を選ぶ。「PR のレビューで直す所を見つける」形 | 選んだ区切りの番号 | 番号が一致 |

- 採点は api で行う。**正解はブラウザに先に渡さない**（答えた後のレスポンスで、正解と解説を返す）
- 採点の関数は `@repo/domain` の純粋関数（`gradeGrammarAnswer(exercise, answer)`）。入力のならし方（`normalizeGrammarAnswer`）も同じ場所に置き、境界（全角の空白、末尾のピリオド）を単体テストで見る
- 穴埋めの正解の候補は、作る人が並べる（縮約形 `isn't` と `is not` の両方を受けたいなら両方書く）。自由記述の意味の採点（LLM での採点）はしない

## 進捗と答えの記録

### `grammar_section_progress` テーブル（節ごとに 1 行）

| 列 | 型 | 説明 |
| --- | --- | --- |
| `id` | serial | |
| `user_id` | integer | `users` テーブルへの外部キー。ユーザーの削除で cascade |
| `section_key` | text | 節のキー（章末テストは `{章}.test`） |
| `read_at` | timestamp（NULL 可） | 「この節を読んだ」を押した時刻（読了） |
| `completed_at` | timestamp（NULL 可） | 完了した時刻。節は「読んだ + 確認問題をすべて 1 回以上答えた」、章末テストは「正答 70% 以上」 |
| `best_correct_count` | smallint（NULL 可） | 確認問題・章末テストの最高の正答数 |
| `exercise_count` | smallint | その時点の設問の数（中身が変わっても、記録した時点の分母が分かる） |
| `created_at` / `updated_at` | | |

`(user_id, section_key)` に一意の索引。学習パスはこのテーブルの `completed_at` カラムで文法のマスを埋める。

### `grammar_activities` テーブル（読んだ・答えたの 1 件ずつ）

| 列 | 型 | 説明 |
| --- | --- | --- |
| `id` | serial | |
| `user_id` | integer | ユーザーの削除で cascade |
| `section_key` | text | |
| `kind` | text | `GRAMMAR_ACTIVITY_KINDS`（`read` / `answer`）。domain を正にして CHECK |
| `exercise_key` | text（NULL 可） | 答えたときだけ |
| `answer` | jsonb（NULL 可） | 答えたときだけ。`answer` カラムの `choice_index` / `tokens` / `text` のどれか |
| `is_correct` | boolean（NULL 可） | 答えたときだけ。答えた時点の正誤を固定する（後で正解を直しても過去の点は変えない。`attempt_answers` テーブルと同じ考え方） |
| `active_seconds` | smallint | 読んでいた・考えていた秒数。クライアントの申告を上限で切り詰める |
| `study_date` | date | 答えた・読んだ時点の `users` テーブルの `timezone` カラムでの日付 |
| `client_activity_id` | uuid | 通信のやり直しで 2 回記録しないため（`vocabulary_reviews` テーブルの `client_review_id` カラムと同じ） |
| `created_at` / `updated_at` | | |

制約と索引：`(user_id, client_activity_id)` に一意の索引、`(user_id, study_date)` に索引（学習記録の集計）、`kind = 'answer'` と `exercise_key`・`answer`・`is_correct` が NULL でないことが一致する CHECK。

```mermaid
erDiagram
    users ||--o{ grammar_section_progress : "節ごとの進み"
    users ||--o{ grammar_activities : "読んだ・答えた"

    grammar_section_progress {
        serial id PK
        integer user_id FK
        text section_key "一意（user_id, section_key）"
        timestamp read_at
        timestamp completed_at
        smallint best_correct_count
        smallint exercise_count
    }
    grammar_activities {
        serial id PK
        integer user_id FK
        text section_key
        text kind "read / answer"
        text exercise_key
        jsonb answer
        boolean is_correct
        smallint active_seconds
        date study_date
        uuid client_activity_id "一意（user_id, client_activity_id）"
    }
```

節・設問の中身はテーブルにしない（package にある）。`section_key` カラムと `exercise_key` カラムは外部キーの無い文字列で、キーを変えない約束で整合を保つ。中身から消えた節の記録は、表示で無視する（消さない）。

学習記録への足し方：

- 学習した日：`findStudyDates` に `grammar_activities` テーブルの `study_date` カラムを足す（連続日数・カレンダーに入る）
- 学習時間：`summarizeByDate` に `active_seconds` カラムの合計を足す
- 週の目標の「問題数」に文法を数えるかは決める（[決めてほしいこと](#決めてほしいこと)）

読了の決め方：節の最後に「この節を読んだ」のボタンを置き、押したら `read` を記録する（HTB Academy の「Mark Complete」と同じ）。読んでいた秒数は既存の `use-active-seconds`（`apps/web/src/libs/`）で数えて一緒に送る。スクロールで自動に読了にする案は、流し読みでも読了になるので採らない。確認問題に最初に答えたときも、読了にしてよい（読まずに解く人の記録が欠けないため）。

## API

読むだけの API と、記録する API の前置きを分ける。読むだけの方を公開パスにし、書き込みは公開パスの外に置く（公開パスの前方一致の下に書き込みを足して、認証なしになる事故を防ぐ）。

| メソッド | パス | 認証 | 説明 |
| --- | --- | --- | --- |
| GET | `/api/grammar` | 不要（公開パス） | 目次（部・章・節のキー・タイトル・要約・`required_plan`・設問の数） |
| GET | `/api/grammar/sections/:sectionKey` | 不要 | 節の本文のブロック・例文・図・設問（正解と解説を除く）・前後の節 |
| GET | `/api/grammar-progress` | 要 | 自分の節ごとの進み（目次と節の画面で、完了の印・最高点を出す） |
| POST | `/api/grammar-progress/sections/:sectionKey/read` | 要 | 読了。body：`{ active_seconds, client_activity_id }` |
| POST | `/api/grammar-progress/sections/:sectionKey/answers` | 要 | 1 問の答え。body：`{ exercise_key, answer, active_seconds, client_activity_id }`。レスポンス：正誤・正解・解説・節が完了したか |
| POST | `/api/grammar-progress/tests/:chapterKey` | 要 | 章末テストをまとめて提出。レスポンス：問ごとの正誤・合格か |

- 中身（`/api/grammar`）と自分の進み（`/api/grammar-progress`）を分けるので、中身の取得は利用者に関係なく同じ結果になり、web の側でキャッシュできる（今の `apiClient` は cookie の token を付けるので、公開の中身用に token を付けない取得の関数を足す）
- 有料の章の確認問題・章末テストに無料のユーザーが答えたら 403（`details[0].code` は `grammar_chapter_locked`。[プランと広告の土台](./plans-and-ads-foundation.md)）。読むのは無料
- `status: draft` の節は、api の env（例：`GRAMMAR_SHOW_DRAFTS=true`、ローカルの既定は true）が無ければ返さない。下書きをマージしても本番に出ない
- 節のキーのパスの検証は `z.string().regex(/^[a-z0-9-]+\.[a-z0-9-]+$/).max(100)`

## 画面の作り（HTB Academy 風）

| 画面 | 構成 |
| --- | --- |
| `/grammar`（目次） | 部ごとに章の行を並べる。章ごとに進み（完了した節の数 / 節の数）・章末テストの合格の印・有料の章の鍵（「解説は読める・問題は Pro」）。「続きから」のボタン |
| `/grammar/[chapterKey]/[sectionKey]`（節） | **左**：その章の節の目次（完了の ✓、今の節の強調）と、ほかの章（たたむ）。画面の高さに追従。**中央**：節のタイトル・要約、本文（例文のカード・図・注意の囲み）、最後に「確認問題」の区画（1 問ずつ、答えるとその場で正誤と解説）、「この節を読んだ」「次の節へ」。スマホでは左の目次を上の折りたたみにする |
| 章末テスト | 節の画面と同じ枠で、設問だけを並べてまとめて提出。結果で正誤と解説 |

```mermaid
flowchart TD
    page["app/grammar/[chapterKey]/[sectionKey]/page.tsx（Server）<br/>中身と自分の進みを並べて取得"]
    toc["GrammarToc（Server）<br/>左の目次"]
    body["GrammarSectionBody（Server）<br/>ブロックを描く"]
    fig["SentenceDiagram（Server）<br/>構文図を SVG で描く"]
    ex["GrammarExercise*（Client）<br/>4 択・並べ替え・穴埋め"]
    read["ReadCompleteButton（Client）<br/>読んでいた秒数を数えて送る"]
    actions["actions.ts（Server Action）<br/>答え・読了を api へ"]
    login["ログインしていなければ<br/>「ログインして解く」"]

    page --> toc
    page --> body
    body --> fig
    page --> ex
    page --> read
    page --> login
    ex --> actions
    read --> actions
```

- 本文・図・目次は Server Component（JS を送らない。公開ページの表示が速い）
- 答える部品と読了のボタンだけを Client Component にし、記録は Server Action（→ `features/grammar/grammar.api.ts` → api）。正誤はレスポンスで受けて、その場で出す
- web の `proxy.ts` の `PUBLIC_PATHS` に `/grammar` を足す。api の `PUBLIC_PATHS` に `/api/grammar` を足す（`/api/grammar-progress` は足さない。api の判定の `isPathUnderPrefix` は「完全一致か、`/` の区切りの下か」で比べるので、`/api/grammar` を足しても `/api/grammar-progress` は公開にならない。確かめた。web の proxy の `matchesPathPrefix` も同じ比べ方）
- 広告の枠 `grammar_chapter_end` を章の最後の節の終わりに置く（[プランと広告の土台](./plans-and-ads-foundation.md)）

## イラストの置き方

| 種類 | 作る人 | 持ち方 | 描き方 |
| --- | --- | --- | --- |
| 構文図（主語・動詞・目的語の枠、修飾の矢印、時制の線） | AI が原稿と一緒に書き、人が確かめる | frontmatter の `figures` に **データ**（文・区切り・役割・ラベル） | web の `SentenceDiagram` が SVG で描く。色はテーマのトークン（`currentColor` と CSS 変数）なので、テーマを変えても描き直さない。文字なので読み上げソフトでも読める |
| 挿絵（キャラクターが説明する場面など） | デザイナ（Canva・dotLottie 系） | `apps/web/public/grammar/illustrations/{名前}.svg`（または `.webp`）。frontmatter の `figures` に `src`・`alt`・幅と高さ | `<img>` で幅と高さを指定して描く（読み込みで下がずれないように）。SVG を HTML に差し込まない（スクリプトを実行させないため） |

- `next/image` は既定で SVG を受け付けない（`dangerouslyAllowSVG`）。挿絵は `<img>` にする（推測：最適化の利点は SVG では小さい）
- Canva の書き出しの SVG は、画像が埋め込まれて大きくなることがある。1 枚 100KB を目安にし、超えたら WebP にする（package のテストでファイルの大きさと `alt` の有無を見る）
- 挿絵の色はファイルに焼き込まれる。テーマの色を変えるときは描き直しになるので、背景を透過にし、黄緑は差し色の小さな面だけに使ってもらう

## エンジニア向けの例文をデータに持たせる

例文と設問に、次の項目を持たせる。

| 項目 | 値 | 使い道 |
| --- | --- | --- |
| `source` | `GRAMMAR_EXAMPLE_SOURCES`：`docs`（ドキュメント）/ `api_reference` / `code_comment` / `commit_message` / `pull_request` / `code_review` / `issue` / `error_message` / `log` / `cli` / `changelog` / `chat` | 例文のカードにラベル（「エラーメッセージ」など）を出す。`error_message`・`log`・`cli` は等幅の書体で出す |
| `context_ja` | 場面の説明（任意。例：「README のインストール手順」） | ラベルの横に出す |
| `code` | その文が入るコード（任意。例：`// Cached tokens are cleared ...`） | コードのコメントの文を、コードの中で見せる |
| `en` / `ja` | 英文と和訳。英文の `[[...]]` が学ぶ文法の部分 | 下線・和訳の表示 |

- **例文は自作する。** 実在の製品のドキュメント・エラーメッセージを写さず、「〜の場面にありそうな文」として書く。製品名・会社名・人名は使わない（`React` のような広く知られた技術名は、場面の説明に出す程度ならよい）
- 後で、公開中の問題の本文に「この文法が出てくる」印を付ける（LLM で本文の文と章を結び、admin で確かめる）と、章の終わりに「この章の文法が出てくる問題」を勧められる。そのときに `passage_grammar_points` のようなテーブルを足す（今は作らない）
- `source` ごとの正答率を集計すれば、「エラーメッセージの文が苦手」のような弱点を出せる（`grammar_activities` テーブルに `exercise_key` があるので、中身と突き合わせて集計できる）

## AI の原稿を人が確かめて載せる流れ

```mermaid
flowchart LR
    a["章の狙いと節の構成を決める<br/>（ディレクタ・オーナー）"] --> b["Claude が節の .md を書く<br/>status: draft で PR"]
    b --> c["package のテスト<br/>（形・キー・正解・図のファイル）"]
    c --> d["ローカルの web で見た目を確かめる"]
    d --> e["人が中身を確かめる<br/>（下の確認の項目）"]
    e --> f["status: published にしてマージ"]
```

確かめる項目（PR のテンプレートに入れる）：

| # | 項目 |
| --- | --- |
| 1 | 文法の説明が正しい（例外を言い過ぎていない・言い足りなさで誤解を生まない） |
| 2 | 例文が自然な英語で、技術文書の場面として不自然でない（英語を母語とする人か、別のモデルでもう一度確かめる） |
| 3 | 設問の正解が 1 つだけ（穴埋めは、正解になりうる言い方を `accepted` にすべて入れた） |
| 4 | 解説が「なぜ正解か」と「なぜほかが違うか」の両方を書いている |
| 5 | 市販の教材・実在の文書を写していない（言い回しが特徴的な文を検索して確かめる） |
| 6 | 和訳が英文と食い違っていない |

## カリキュラムの目次の案

中学〜高校の文法を、**技術文書を読むのに効く順** に並べた。先に「長い文の骨組みを見つける」「ドキュメントに多い形（現在形・命令形・助動詞・受動態）」を置き、後ろの部ほど論理や時制の細かさ、技術文書に特有の書き方に進む。基礎編（第 1 部の 8 章 ≒ 全体の 3 割）を無料で解ける範囲にする案（[有料・無料の境界](../ads/pricing-and-plans.md)）。

| # | 章のキー | 章 | 1 行の説明 | 問題 |
| ---: | --- | --- | --- | --- |
| | | **第 1 部 基礎編：文の骨組みとドキュメントの決まった形** | | |
| 1 | `sentence-core` | 文の骨組みを見つける | 長い文でも先に「主語」と「動詞」を探し、SV / SVO / SVC の型に当てはめて読む | 無料 |
| 2 | `noun-phrases` | 名詞のかたまりと冠詞 | `a` / `the` / 無冠詞と複数形。`the` が「前に出てきた、あの」を指すことを使って文の流れを追う | 無料 |
| 3 | `present-simple-specs` | 仕様を書く現在形 | ドキュメントが動作を「Returns」「Accepts」と現在形で書く理由と、三単現の -s | 無料 |
| 4 | `imperatives` | 命令形と手順 | インストール手順・チュートリアルの `Run` / `Make sure` / `Do not` を、手順として正確に読む | 無料 |
| 5 | `modal-strength` | 助動詞で読む強さ | `must` / `should` / `may` / `can` / `might` の強さの違い。仕様書の MUST と SHOULD の感覚 | 無料 |
| 6 | `passive-voice` | 受動態 | `is called` / `is deprecated` / `was rejected`。する側を書かず、される側を主語にする文 | 無料 |
| 7 | `prepositions` | 前置詞の地図 | `in` / `on` / `at` / `by` / `with` / `for` / `of` の技術文書での意味（`by default`、`on error`、`in production`） | 無料 |
| 8 | `phrasal-verbs` | 句動詞 | `set up` / `roll back` / `opt in` / `fall back to`。動詞と小さな語の組み合わせで意味が変わる | 無料 |
| | | **第 2 部 修飾編：長い名詞句をほどく** | | |
| 9 | `participle-modifiers` | 後ろから説明する分詞 | `the value returned by the function` / `a file named config.json`。名詞の後ろの -ed / -ing を「〜された / 〜している」でつなぐ | Pro |
| 10 | `relative-pronouns` | 関係代名詞 | `which` / `that` / `who` が前のどの名詞を説明しているかを見分ける。カンマの有無で意味が変わる | Pro |
| 11 | `relative-adverbs` | 関係副詞と前置詞 + 関係代名詞 | `where` / `when` / `in which` / `for which`。「〜する場所・場合」を表す長い修飾 | Pro |
| 12 | `to-infinitive` | to 不定詞 | 目的の `To install ...`、「〜するための」の `a way to ...`、`is used to + 動詞` | Pro |
| 13 | `gerunds` | 動名詞と -ing の見分け | `Using X is ...` / `by using` / `avoid using`。-ing が名詞・修飾・進行形のどれかを判断する | Pro |
| 14 | `noun-compounds` | 名詞を重ねた複合語 | `request handler timeout value` を右から読む。ハイフンでつないだ形容詞（`well-known`、`opt-in`） | Pro |
| | | **第 3 部 つなぐ編：文と文の論理を追う** | | |
| 15 | `conditions` | 条件の接続詞 | `if` / `unless` / `once` / `as long as` / `provided that`。動く条件・動かない条件を読み違えない | Pro |
| 16 | `time-and-reason` | 時と理由の接続詞 | `when` / `while` / `since` / `as` / `because` / `so that`。`since` と `as` の 2 つの意味 | Pro |
| 17 | `contrast` | 対比と譲歩 | `however` / `although` / `whereas` / `even if` / `instead`。「ただし」の後ろが本題 | Pro |
| 18 | `noun-clauses` | 名詞節 | `that` / `whether` / `what` / `how` が作る「〜ということ」「〜かどうか」 | Pro |
| 19 | `reference-tracking` | 指す語を追う | `it` / `this` / `these` / `which` / `the former` / `such` が何を指すか。前の文に戻って確かめる | Pro |
| | | **第 4 部 時制編：変化と予定を読む** | | |
| 20 | `present-perfect` | 現在完了 | `has been deprecated` / `have not yet been released`。「今そうなっている」と「いつから」 | Pro |
| 21 | `progressive-and-future` | 進行形と未来 | `is running` / `will be removed` / `is going to` / `is scheduled to`。リリースノートの予告を読む | Pro |
| 22 | `subjunctive-and-politeness` | 仮定法と丁寧な言い方 | `If you were to ...` / `would` / `could` / `might want to`。PR のレビューの柔らかい指摘を読み書きする | Pro |
| | | **第 5 部 実戦編：技術文書に特有の書き方** | | |
| 23 | `inanimate-subjects` | 無生物主語と it 構文 | `This allows you to ...` / `It is recommended that ...` を自然な日本語にする | Pro |
| 24 | `comparison-and-quantity` | 比較と数量 | `faster than` / `at least` / `up to` / `no more than` / `twice as`。上限・下限を読み違えない | Pro |
| 25 | `negation-scope` | 否定の範囲 | `not all` / `not necessarily` / `only if` / `no longer` / `never`。どこまでを否定しているか | Pro |
| 26 | `reference-style` | 主語を省いた文 | API リファレンスの `Returns the value.` / `Defaults to false.`、見出しの `Installing the CLI` | Pro |
| 27 | `lists-and-insertions` | 並列と挿入 | `A, B, and C` の並列、`e.g.` / `i.e.`、カンマ・ダッシュ・かっこの挿入、コロンとセミコロン | Pro |

## 見本の 1 節

第 6 章「受動態」の最初の節。下は **ファイルそのもの**（`packages/features/grammar-content/content/passive-voice/01-basics.md` の想定）。例文・設問はすべて筆者の自作で、実在の文書や市販の教材から写していない。

````markdown
---
key: passive-voice.basics
title: 受動態の基本 ── 「誰がするか」を書かない文
summary: be 動詞 + 過去分詞で「〜される」「〜されている」を表す。ドキュメントやエラーメッセージで、動作を受ける側（関数・設定・リクエスト）を主語にするときに使う。
status: draft
examples:
  - id: callback-called
    source: api_reference
    context_ja: コールバックの説明
    en: "This callback [[is called]] after each render."
    ja: "このコールバックは、毎回の描画の後に呼ばれる。"
  - id: request-rejected
    source: error_message
    en: "Error: The request [[was rejected]] because the access token has expired."
    ja: "エラー：アクセストークンの期限が切れているため、リクエストは拒否された。"
  - id: legacy-deprecated
    source: changelog
    context_ja: リリースノートの「非推奨」の項目
    en: "The `legacy` option [[is deprecated]] and [[will be removed]] in v3."
    ja: "`legacy` オプションは非推奨になっており、v3 で削除される。"
  - id: tokens-cleared
    source: code_comment
    code: "// Cached tokens are cleared when the user signs out.\nclearTokenCache()"
    en: "Cached tokens [[are cleared]] when the user signs out."
    ja: "キャッシュしたトークンは、ユーザーがサインアウトしたときに消される。"
  - id: variable-used
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[Is]] this variable [[used]] anywhere else? If not, we can remove it."
    ja: "この変数はほかのどこかで使われていますか。使われていなければ消せます。"
figures:
  - id: passive-structure
    kind: sentence_diagram
    sentence: "The request was rejected by the server."
    segments:
      - { text: "The request", role: subject, label_ja: "主語（される側）" }
      - { text: "was", role: be, label_ja: "be 動詞（時制を持つ）" }
      - { text: "rejected", role: past_participle, label_ja: "過去分詞" }
      - { text: "by the server", role: agent, label_ja: "する側（書かないことが多い）" }
    caption_ja: "受動態の骨組み。時制は be 動詞が持ち、する側は by で添える。"
exercises:
  - key: error-thrown
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "If the file cannot be found, an error ____."
    choices: ["throws", "is thrown", "is throwing", "has thrown"]
    answer: 1
    explanation_ja: "エラーは何かを「投げる」側ではなく、プログラムに「投げられる」側なので、be 動詞 + 過去分詞の is thrown にする（throw の過去分詞は thrown）。throws・is throwing・has thrown はどれも能動態で、「エラーが何かを投げる」という意味になってしまう。前半の cannot be found も、助動詞 + be + 過去分詞の受動態。"
  - key: setting-ignored
    type: reorder
    source: docs
    prompt_ja: "「この設定は、本番環境では無視されます。」という意味になるように並べ替えてください。"
    tokens: ["is", "in", "ignored", "This", "production", "setting"]
    answers:
      - ["This", "setting", "is", "ignored", "in", "production"]
    explanation_ja: "無視される側の This setting を主語にし、be 動詞 is と過去分詞 ignored を続ける。in production（本番環境では）は文の最後に置く。"
  - key: handler-called
    type: fill_blank
    source: api_reference
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（2 語）。"
    sentence: "The `onChange` handler ____ (call) every time the input value changes."
    accepted: ["is called", "gets called"]
    explanation_ja: "handler（処理を書いた関数）は、入力が変わるたびに「呼ばれる」側。主語が単数で、毎回くり返し起きることなので、現在形の is + 過去分詞 called。gets called も同じ意味で使われるが、リファレンスでは is called が普通。"
---

## ドキュメントは「される側」を主語にする

API のリファレンスやエラーメッセージでは、関数・設定・リクエストのような **動作を受ける側** を主語にした文がよく出てくる。

::example{#callback-called}

コールバックを呼んでいるのはフレームワークだが、読む人が知りたいのは「いつ呼ばれるか」で、「誰が呼ぶか」ではない。だから呼ぶ側を書かずに、呼ばれる側を主語にする。この形を **受動態** と呼ぶ。

## 形：be 動詞 + 過去分詞

::figure{#passive-structure}

| | 能動態（する側が主語） | 受動態（される側が主語） |
| --- | --- | --- |
| 形 | 主語 + 動詞 | 主語 + be 動詞 + 過去分詞 |
| 例 | `The framework calls the callback.` | `The callback is called (by the framework).` |
| 意味 | フレームワークがコールバックを呼ぶ | コールバックは（フレームワークに）呼ばれる |

- **時制は be 動詞が持つ。** `is called`（呼ばれる）、`was called`（呼ばれた）、`will be called`（呼ばれる予定）、`has been called`（もう呼ばれた）
- 過去分詞は、規則動詞なら -ed（`called`、`ignored`、`rejected`）。不規則動詞は形を覚える（`thrown`、`written`、`built`、`hidden`）

## 読み方：be 動詞の後ろの過去分詞を見たら「〜される」

1. be 動詞（`is` / `are` / `was` / `were` / `be` / `been`）のすぐ後ろに過去分詞があれば、受動態を疑う
2. `by ~` があれば、それが「する側」
3. `by` が無ければ、する側はシステムやフレームワーク、または書かなくても分かる誰か

::example{#request-rejected}

::example{#legacy-deprecated}

::example{#tokens-cleared}

疑問文では be 動詞が前に出る。PR のレビューでよく見る形。

::example{#variable-used}

:::note{tone="pitfall"}
受動態は「〜される」という動作だけでなく、「〜されている」という **状態** も表す。`The package is installed.` は多くの場合「（今）インストールされている」と読む。`is deprecated`（非推奨になっている）も状態。「これから〜される」と訳すと、手順の意味を取り違える。
:::
````

この節が画面でどう見えるか：

- 例文はカードで出し、左上にラベル（「API リファレンス」「エラーメッセージ」「コードのコメント」など）。`[[...]]` の部分に黄緑の下線。和訳は「訳」で開く（長文読解のアシストと同じ操作）。`code` のある例文は、コードブロックの中に出す
- 構文図は、文の下に区切りごとの枠とラベルを SVG で描く
- 確認問題は 3 問。答えるたびに正誤と解説を出し、3 問とも答えて「この節を読んだ」を押すと節が完了（学習パスの「受動態の基本」のマスが埋まる）

## step の切り方の案

| step | 中身 | 触る所 | 先に要るもの |
| --- | --- | --- | --- |
| grammar-1 | `@repo/grammar-content`（Zod のスキーマ・Markdown → ブロックの変換・build・検査のテスト）と、見本の章 1 つ（受動態の 3〜4 節） | `packages/features/grammar-content`（新しい package）、`packages/domain`（設問の種類・採点の関数） | なし |
| grammar-2 | 読むだけの API（`GET /api/grammar`・`/api/grammar/sections/:sectionKey`）と `GrammarContentRepository` | `packages/schema` / `apps/api` | grammar-1 |
| grammar-3 | web の目次と節の画面（読むだけ・ログインなしで読める・構文図の部品） | `apps/web`（新しいファイル + `proxy.ts` の 1 行） | grammar-2、テーマの置き換え |
| grammar-4 | 記録のテーブル 2 つ・記録の API・確認問題と読了の部品 | `packages/db` / `packages/schema` / `apps/api` / `apps/web` | grammar-3 |
| grammar-5 | 章末テスト、学習記録（日付・時間）への合算 | `apps/api` の learning-record、`apps/web` | grammar-4 |
| grammar-6 | 中身を増やす（第 1 部の 8 章）。以降は中身の PR だけ | `packages/features/grammar-content/content` | grammar-1 |

grammar-6（中身）はコードと独立して並行に進められる。中身の PR はコードの PR と衝突しない。

## 決めてほしいこと

| # | 決めること | 推奨 | 決める人 |
| --- | --- | --- | --- |
| 1 | 中身の正本 | リポジトリの Markdown + YAML（package）。admin での編集は後で | オーナー |
| 2 | 解説書をログインなしで読めるようにするか | する（広告の審査・Instagram の誘導先にも使える） | オーナー |
| 3 | 目次の案（27 章・5 部）と、無料で解ける範囲（第 1 部の 8 章） | この案から始める | オーナー / ディレクタ |
| 4 | 例文の英語の確かめ方 | 別のモデルでの見直し + 可能なら英語を母語とする人の確認（費用がかかるなら章ごとの抜き取り） | オーナー |
| 5 | 文法の活動を週の目標の「問題数」に数えるか | 数えない（「問題数」は長文の問題のまま。学習時間には入れる） | ディレクタ |
| 6 | 設問の 4 つめの形（誤りの箇所を選ぶ） | 第 1 部の中身がそろった後に足す | ディレクタ |
| 7 | 挿絵の量と作り方 | 1 節に 0〜1 枚。章の扉に 1 枚。構文図はデータで書く | デザイナ |
