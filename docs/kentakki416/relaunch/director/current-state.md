# 現状の監査（web / api / DB）

2026-12-03 時点の main（`3e6e001`）のコードを読んで、オーナーの新しい方針の 4 つの主機能に対して何があり何が無いかをまとめる。パスはリポジトリのルートからの相対パス。設計書（`docs/kentakki416/tasks/`）に書いてあることでも、コードで確かめられなかったものは「設計書のみ」と書く。

## 目次

- [結論](#結論)
- [主機能ごとの現状](#主機能ごとの現状)
  - [(1) 公式ドキュメントの英文を読んで問題を解く](#1-公式ドキュメントの英文を読んで問題を解く)
  - [(2) 単語を勉強する](#2-単語を勉強する)
  - [(3) 英語の文法を学ぶ](#3-英語の文法を学ぶ)
  - [(4) 進捗と勉強スケジュールの可視化](#4-進捗と勉強スケジュールの可視化)
- [方針の横断要素の現状](#方針の横断要素の現状)
- [画面構成](#画面構成)
  - [ルート一覧](#ルート一覧)
  - [グローバルナビ](#グローバルナビ)
  - [画面のつながり](#画面のつながり)
- [デザイン基盤の現状](#デザイン基盤の現状)
- [品質の仕組みの現状](#品質の仕組みの現状)
- [片付けが要るもの](#片付けが要るもの)
- [方針に対するギャップの一覧](#方針に対するギャップの一覧)

## 結論

| 主機能 | 現状 | 新しい方針との差 |
| --- | --- | --- |
| (1) 英文を読んで問題を解く | **実装済み**。一覧・開始確認・解答（タイマー・4 種のアシスト・読み上げ）・結果と解説まで web / api / DB がそろう | 一覧は区切り線のリストで、HTB の一覧の密度・見せ方とは違う。XP・パスとのつながりが無い。手元の DB の問題は seed の 3 問だけ（生成と公開は admin 経由） |
| (2) 単語を勉強する | **実装済み**。間隔反復の単語帳（カードをめくって「覚えた / まだ」）と発音 | 材料が「解いた問題の単語」だけなので、**問題を解く前の新しいユーザーは単語帳が空**。単語の一覧・4 択などの別の練習は無い |
| (3) 英語の文法を学ぶ | **何も無い**。テーブル・API・画面・教材のどれも無い | 解説書（章・イラスト・例題）を一から作る。古い設計案（本文の文から穴埋めの 4 択を LLM で作る）は新しい方針（教科書のような解説書）と合わない |
| (4) 進捗と勉強スケジュールの可視化 | **一部あり**。マイページ（`/`）に学習カレンダー（草）・連続学習日数・週の目標・累計・種類別の正答率・最近の挑戦、`/history` に学習履歴 | 「スケジュール」は目標日と週の目標値だけで、学習する日の予定を立てて実績と並べる機能は無い（web のリマインダーも無い）。XP・レベル・パスの到達度が無い |

横断要素（学習パスのボード・キャラクター・XP・無料 / 有料・広告・黄緑のテーマ）は、**連続学習日数を除いてどれも未着手**。`@lottiefiles/dotlottie-react` は依存に入っているが、コードからは使っていない。

## 主機能ごとの現状

### (1) 公式ドキュメントの英文を読んで問題を解く

**ある（web）**

| 画面 | ページ | 主な部品 |
| --- | --- | --- |
| 問題一覧 | `apps/web/src/app/passages/page.tsx` | `components/features/passage/PassageFilters.tsx`（難易度・技術タグのチップ、未挑戦のみ）、`PassageList.tsx`（区切り線のリスト、cursor で続きを読み込む）、`DifficultyMeter.tsx`、`SourceMeta.tsx` |
| ランダムに 1 問 | `apps/web/src/app/passages/random/page.tsx` | 絞り込みに合う未挑戦から 1 つ選んで開始確認へ |
| 開始確認 | `apps/web/src/app/passages/[id]/page.tsx`、`actions.ts` | `StartAttemptForm.tsx`、`ResumeNotice.tsx`（24 時間以内の再開） |
| 解答 | `apps/web/src/app/attempts/[id]/page.tsx`、`actions.ts` | `components/features/attempt/SolvingScreen.tsx`（2 カラム / スマホは `QuestionSheet.tsx`）、`TimerReadout.tsx`、`PauseOverlay.tsx`、`SubmitConfirmDialog.tsx`、`ShortcutsDialog.tsx`、`QuestionTranslationToggle.tsx`、`components/features/passage/PassageReader.tsx`（段落の和訳・単語のタップ）、`components/features/read-aloud/ReadAloudBar.tsx`、`libs/choice-pop.ts`（選んだときの効果音） |
| 結果・解説 | `apps/web/src/app/attempts/[id]/result/page.tsx` | `components/features/attempt/ResultScreen.tsx`（スコアのマス、設問ごとの解説、根拠のハイライト、調べた単語、出典）。操作は「マイページへ」「もう一度解く」「次の問題を解く」（`/passages/random`）と、調べた単語の「単語帳で復習する」 |

Route Handler：`apps/web/src/app/api/passages/route.ts`（一覧の続き）、`api/dictionary/route.ts`（辞書）、`api/attempts/[id]/audio/route.ts`（読み上げの音声）。

**ある（api）**：`apps/api/src/routes/passage-router.ts`（`GET /api/passage`・`/random`・`/:id`、`POST /:id/attempt`）、`routes/attempt-router.ts`（`GET /api/attempt/:id`・`/:id/audio`、`POST /:id/submit`）、`routes/dictionary-router.ts`。処理は `service/passage-service.ts`・`service/attempt-service.ts`・`lib/grade-attempt.ts`・`lib/segment-passage.ts`・`lib/time-zone.ts`（`study_date`）。

**ある（DB）**：`passages` テーブル・`questions` テーブル・`passage_glossary_entries` テーブル・`reading_attempts` テーブル・`attempt_answers` テーブル・`attempt_word_lookups` テーブル・`dictionary_entries` テーブル・`passage_audios` テーブル、題材の側の `sources` テーブル・`source_documents` テーブル・`tags` テーブル・`source_tags` テーブル（`packages/db/src/drizzle/schema/`）。難易度は `PASSAGE_DIFFICULTIES`（1〜3）、設問の種類は `QUESTION_TYPES`（要旨・詳細・語義・推論・意図）が `packages/domain/src/const/` にある。

**無い / 方針と違う**

- 一覧の見せ方：区切り線のリスト（`PassageList.tsx`）。HTB の一覧のような、難易度の色の札・正答率や完了率のバー・並べ替え・カテゴリ（技術タグ）ごとのまとまりは無い。並べ替えは新しい順だけ
- 問題と学習パス・XP のつながりが無い。結果画面の「次」はランダムな 1 問
- 1 日の新しい挑戦の上限（無料枠）の判定が無い
- 手元で解ける問題の量：seed（`packages/db/drizzle/seed-sample-passages.ts`）は 3 問（`Synchronizing with Effects` とその Part 1・2）。問題を増やすには worker の収集 → cron の生成（Claude API）→ admin の確認・公開が要る。**パスや無料の 1 日 2 問を試すには、公開中の問題がある程度（推測：20 問以上）要る**
- 読み込み中の表示（`loading.tsx`）が無い。Server Component が API を待つ間は前の画面のまま（`loading.tsx` は `app/memos/` にだけある）

### (2) 単語を勉強する

**ある（web）**：`apps/web/src/app/vocabulary/page.tsx`（単語帳のトップ：今日の分・単語の数・次の復習）、`vocabulary/session/page.tsx` と `actions.ts`（1 回最大 10 枚、めくる・「覚えた / まだ」、ふりかえり）。部品は `components/features/vocabulary/`（`FlashCard.tsx`・`PaperCard.tsx`・`VocabularySession.tsx`・`SessionReview.tsx`・`PronunciationButtons.tsx`・`VocabularySummaryPanel.tsx`）。めくる音は `libs/sound-effects.ts`。

**ある（api）**：`apps/api/src/routes/vocabulary-router.ts`（`GET /api/vocabulary/summary`・`/session`、`POST /review`）、`service/vocabulary-service.ts`、`lib/build-vocabulary-card.ts`・`lib/extract-sentence.ts`。

**ある（DB）**：`vocabulary_cards` テーブル（`stage` カラム・`due_date` カラム、`(user_id, lemma)` で一意）、`vocabulary_reviews` テーブル（`grade` カラム・`active_seconds` カラム・`study_date` カラム・`client_review_id` カラム）、`word_audios` テーブル。間隔は `VOCABULARY_REVIEW_INTERVAL_DAYS`（1・3・7・30 日）、1 回の枚数は `VOCABULARY_SESSION_SIZE`（10）（`packages/domain/src/const/vocabulary.ts`）。

**無い / 方針と違う**

- **初めの単語が無い**：候補は「解答中に調べた単語」と「提出した問題の用語集」だけ。登録した直後の人は単語帳が空で、トップは問題一覧への導線を出すだけ
- 単語の一覧（覚えた単語・復習中の単語を見る）、同じ回での繰り返し、先取りの復習、1 日の新しい単語の上限（設計書の deferred に記載。コードには無い）
- 4 択・聞き取りなどカード以外の練習
- XP・パスとのつながり

### (3) 英語の文法を学ぶ

**何も無い。** `apps/*/src` と `packages/*/src` に `grammar` / `文法` を含むファイルは無い。テーブル・API・画面・教材のファイル・イラストのどれも無い。

参考になるのは設計書の `product-overview/deferred-grammar-vocabulary.md` だけで、内容は「公開済みの本文の文を LLM で穴埋めの 4 択にし、管理者の承認を経て出す」案。オーナーの新しい方針（教科書のような解説書 + イラスト + 例題を自前で作る）とは形が違うので、そのままは使えない。ただし「学習の記録は `reading_attempts` に種別を足して混ぜず別のテーブルにし、学習記録の集計で合算する」という判断は、単語帳で実際にその形になっており（`vocabulary_reviews` テーブル）、文法でも同じ形が取れる。

### (4) 進捗と勉強スケジュールの可視化

**ある（web）**

| 画面 | ページ | 中身 |
| --- | --- | --- |
| マイページ | `apps/web/src/app/page.tsx` | `components/features/learning-record/` の `StudyCalendar.tsx`（1 年の草と今月、日を選ぶとその日の挑戦）、`StreakPanel.tsx`（連続学習日数・最長・直近 14 日のマス）、`GoalPanel.tsx`（自由記述の目標・目標日までの日数・今週の進捗）、`StudyTotals.tsx`（累計・アシストなしの正答率）、`TypeAccuracy.tsx`（設問の種類別の正答率）、`RecentAttempts.tsx`、まだ解いていない人には `FirstStepGuide.tsx` |
| 学習履歴 | `apps/web/src/app/history/page.tsx` | `HistoryList.tsx`（提出した挑戦の一覧） |
| 設定 | `apps/web/src/app/settings/page.tsx`、`actions.ts` | 目標（`GoalForm.tsx`）、タイムゾーン（`TimezoneSelect.tsx`）、リマインダー（「モバイルアプリで設定できます」の案内だけ）、ログアウト、アカウントの削除（`settings/delete-account/`） |

**ある（api / DB）**：`apps/api/src/routes/user-router.ts`（`GET /api/user/stats`・`/calendar`・`/attempts`・`/goal`、`PUT /goal`、`GET`・`PUT /reminder`）、`service/learning-record-service.ts`・`service/goal-service.ts`、`repository/learning-record-repository.ts`。`user_goals` テーブル（`goal_text` カラム・`target_date` カラム・`weekly_metric` カラム・`weekly_target` カラム）、`reminder_settings` テーブル（mobile の通知の設定）。連続日数・カレンダーの段階・週の範囲は `packages/domain/src/rules/learning-record.ts`。学習した日は `reading_attempts` テーブルと `vocabulary_reviews` テーブルの `study_date` カラムの和集合。

**無い / 方針と違う**

- **勉強スケジュール**：学習する曜日・時間の予定を立てる機能、予定と実績を並べる表示が無い。目標日はあるが、目標日までの見通し（このペースならいつ終わるか）は無い。web のリマインダーは無い
- 4 機能をまたいだ到達度（読解・単語・文法・パスのどこまで来たか）
- XP・レベル・バッジ
- 詳しい分析（技術タグ別の正答率、読む速さの推移など。広告チームの案では Pro の機能）

## 方針の横断要素の現状

| 要素 | 現状 | 根拠 |
| --- | --- | --- |
| 学習パス（ボード） | 無い。テーブル・API・画面のどれも無い | `packages/db/src/drizzle/schema/` に該当するテーブルが無い |
| キャラクター | 画面には出していない。**使われていない dotLottie が 2 つある**：`apps/web/public/kenttaki-bot.lottie`（`Main Scene` の 1 アニメーション）と `apps/web/public/celebration.lottie`。どちらも最初のコミット（`dbac71b`）から置かれたまま。`@lottiefiles/dotlottie-react@^0.19.0` は `apps/web/package.json` の依存にあるが import している箇所は無い。`apps/web/src/proxy.ts` の matcher は `.lottie` を認証の対象から外してある | `grep` で確かめた |
| XP・レベル | 無い。`packages/domain/src/rules/learning-record.ts` の `LEVEL_UPPER_SECONDS` はカレンダーの色の段階で、XP のレベルではない | 同左 |
| 連続学習日数 | ある（マイページの `StreakPanel.tsx`、api の `GET /api/user/stats`） | 上の (4) |
| 演出 | 結果画面のスコアのマスとマイページの今日のマスが「灯る」（`lamp-on`）、単語帳のめくる動き（`card-flip`）、効果音 2 種（選択肢の「ポキン」・めくる「シュッ」） | `apps/web/src/app/globals.css` |
| 無料 / 有料 | 無い。`users` テーブルにプランのカラムは無い。`packages/domain/src/const/membership-tier.ts` の `MEMBERSHIP_TIERS`（bronze / silver / gold）はテンプレートのメモの見本（`rules/memo.ts`）でだけ使われており、プランとは関係ない | 同左 |
| 広告 | 無い | 同左 |
| 行動イベント | 送る仕組み（`packages/events`、`apps/web/src/components/ui/TrackEvent.tsx`、`apps/web/src/app/api/events/route.ts`）はあるが、イベント名は `memo_*` の 4 つだけ（`packages/events/src/event.ts`）。学習の行動は送っていない | 同左 |
| ログインなしで見られるページ | `/sign-in`（ランディングを兼ねる。見出し「公式ドキュメントの英語で、毎日 1 問。」とデモのカード）と、テンプレートの `/memos`。`/` はログインしていないと `/sign-in` に飛ぶ | `apps/web/src/proxy.ts` の `PUBLIC_PATHS` |
| mobile | web とほぼ同じ機能（タブ：マイページ / 問題 / 単語帳 / 設定、`apps/mobile/src/app/(tabs)/`）。色は `apps/mobile/src/const/design-theme.ts` の琥珀 | 方針で後回し。api を変えるときに壊さないことだけが制約になる |

## 画面構成

### ルート一覧

web（`apps/web/src/app/`）。「公開」はログインせずに開けるもの（`apps/web/src/proxy.ts`）。

| パス | 画面 | ヘッダー | 公開 | 主な API |
| --- | --- | --- | --- | --- |
| `/sign-in` | ログイン（ランディングを兼ねる） | 独自（ロゴだけ） | ✅ | ― |
| `/` | マイページ | 共通（マイページ） | ― | `GET /api/user`・`/user/stats`・`/user/calendar` |
| `/passages` | 問題一覧 | 共通（問題） | ― | `GET /api/passage` |
| `/passages/random` | ランダムに 1 問（開始確認へ飛ばす） | ― | ― | `GET /api/passage/random` |
| `/passages/[id]` | 開始確認 | 共通（問題） | ― | `GET /api/passage/:id`、`POST /api/passage/:id/attempt` |
| `/attempts/[id]` | 解答 | 専用の上部バー | ― | `GET /api/attempt/:id`、`POST /api/attempt/:id/submit` |
| `/attempts/[id]/result` | 結果・解説 | 専用の上部バー | ― | `GET /api/attempt/:id` |
| `/vocabulary` | 単語帳のトップ | 共通（単語帳） | ― | `GET /api/vocabulary/summary`・`/session` |
| `/vocabulary/session` | 単語帳（1 回分） | 専用 | ― | `GET /api/vocabulary/session`、`POST /api/vocabulary/review` |
| `/history` | 学習履歴 | 共通（履歴） | ― | `GET /api/user/attempts` |
| `/settings` | 設定 | 共通（設定） | ― | `GET`・`PUT /api/user/goal`、`PATCH /api/user` |
| `/settings/delete-account` | アカウント削除の確認 | 共通 | ― | `DELETE /api/user` |
| `/settings/delete-account/done` | 削除の完了 | ― | ✅ | ― |
| `/memos`・`/memos/new`・`/memos/[id]`・`/memos/[id]/edit` | テンプレートのメモ（製品とは無関係） | ― | ✅ | `/api/memo` |
| `/mock/**` | デザインモック（開発環境だけ） | モック用 | 開発のみ | ― |

Route Handler（`apps/web/src/app/api/`）：`auth/callback/github`（mobile のサブパスを含む）・`auth/callback/google`・`auth/session-expired`・`dev/login`（開発のみ）・`dictionary`・`events`・`memos`・`passages`・`user/attempts`・`user/calendar`・`attempts/[id]/audio`。

### グローバルナビ

`apps/web/src/components/ui/AppHeader.tsx` の `NAV_ITEMS`。

| 順 | ラベル | パス |
| --- | --- | --- |
| 1 | マイページ | `/` |
| 2 | 問題 | `/passages` |
| 3 | 単語帳 | `/vocabulary` |
| 4 | 履歴 | `/history` |
| 5 | 設定 | `/settings` |

- 上部に固定の横並び。今いるページに琥珀の下線。右端に GitHub のアバター（メニューは無い。押しても何も起きない）
- 640px 未満ではナビを 2 段目に下ろして 5 等分
- 解答・結果・単語帳の 1 回分は共通ヘッダーを出さず、専用の上部バーにする
- XP・連続日数などの常時表示は無い

### 画面のつながり

```mermaid
flowchart LR
    signin["/sign-in<br/>ログイン"] --> home["/<br/>マイページ"]
    home --> list["/passages<br/>問題一覧"]
    home --> random["/passages/random"]
    home --> history["/history<br/>学習履歴"]
    list --> start["/passages/[id]<br/>開始確認"]
    list --> random
    random --> start
    start --> solve["/attempts/[id]<br/>解答"]
    solve --> result["/attempts/[id]/result<br/>結果・解説"]
    result --> home
    result --> random
    result --> solve
    result --> vocab["/vocabulary<br/>単語帳"]
    history --> result
    vocab --> session["/vocabulary/session<br/>1 回分"]
    session --> vocab
    home --> settings["/settings<br/>設定"]
    settings --> del["/settings/delete-account"]
```

## デザイン基盤の現状

- **トークン**：`apps/web/src/app/globals.css` の `@theme` に色（`canvas` / `surface` / `raised` / `line` / `fg*` / `amber` / `amber-bright` / `amber-ink` / `amber-wash` / `correct` / `wrong` / `heat-0`〜`heat-4` / コードの色 / 単語帳の紙の色）と動き（`lamp-on` / `card-flip` など）を定義している
- **琥珀の名前が画面のコードに直接出ている**：`amber` を含むファイルはモックを除いて 42 個、クラスの使用はおよそ 370 か所（`ring-amber` 101、`bg-amber` 81、`text-amber-ink` 38、`border-amber` 38 など）。ルートレイアウトの `selection:bg-amber/30`、背景の `.app-backdrop` の灯り、カレンダーの `heat-1`〜`heat-4`（琥珀のグラデーション）、単語帳の紙の `ink-amber` も琥珀。**トークンの値だけを黄緑に変えると、`amber` という名前の色が黄緑になり、名前と値が食い違う**
- **共通の部品がほぼ無い**：`components/ui/` にあるのは `AppHeader`・`Dialog`・`Keycap`・`ScoreSquares`・`SoundEffectToggle`・`SubmitButton`・`UserAvatar`・`Wordmark` など。主要ボタン・副ボタン・チップ・セグメント・パネルは、各画面がクラスを直接書いている（例：`apps/web/src/components/features/learning-record/PrimaryActions.tsx`、`apps/web/src/app/passages/page.tsx` の主要ボタン）。色を変えると多くのファイルに差分が出る
- **コンセプト**：設計書の「夜のエディタで、読書灯をつけて英文を読む」（琥珀 = 灯り）。黄緑に変えると「灯り」の意味づけが成り立たなくなるので、コンセプトから決め直す必要がある
- **正解の色との近さ**：`correct` は `#6fcaa3`（緑）。差し色を黄緑にすると、正解の色と差し色が近くなる（推測。値はデザイナの案で確かめる）
- ダークテーマのみ。書体は Literata（英文）・IBM Plex Sans JP（UI）・IBM Plex Mono（コード）を `apps/web/src/app/layout.tsx` で読み込む

## 品質の仕組みの現状

| 項目 | 現状 |
| --- | --- |
| CI | `.github/workflows/` に `lint.yml`・`typecheck.yml`・`test.yml` |
| api のテスト | `*.test.ts` が 191 ファイル（`pnpm test`。接続先の DB を TRUNCATE するので守りがある） |
| packages のテスト | 44 ファイル |
| **web のテスト** | **無い**（vitest の設定も `*.test.*` も無い）。品質は `apps/web/CLAUDE.md` の Playwright MCP による動作確認と、`docs/screenshots/{feature}/` の before / after のスクリーンショットで担保している |
| 動作確認の手段 | `verify-web-page` skill、`/api/dev/login?as=alice`（開発用ログイン）、`pnpm --filter api issue-test-token <userId>` |
| E2E テスト | 無い |

## 片付けが要るもの

| もの | 場所 | 扱いの提案 |
| --- | --- | --- |
| テンプレートのメモ | web の `apps/web/src/app/memos/**`・`components/features/memo/`・`features/memo/`・`app/api/memos/`、api の `/api/memo`、`memos` テーブル、mobile の `apps/mobile/src/app/memo/` | web の画面と公開パスは本格稼働の前に外す。テーブルと api は mobile を直すときにまとめて消す |
| テンプレートの会員の段階 | `packages/domain/src/const/membership-tier.ts` ほか | プランを作るときに名前がぶつかるので、メモと一緒に消すか、プランの定数を別の名前にする |
| デザインモック | `apps/web/src/app/mock/**`、`apps/web/src/libs/mock-data.ts` | 新しいデザインの試作にも使えるので残す。ただし琥珀のままなので、新しいデザインの基準にはしない |
| 使われていない dotLottie | `apps/web/public/kenttaki-bot.lottie`・`celebration.lottie` | デザイナがキャラクターに使えるか判断する（`kenttaki-bot` はオーナーの既存のキャラクターかもしれない。推測） |

## 方針に対するギャップの一覧

ロードマップ（[roadmap.md](./roadmap.md)）の入力になる一覧。

| # | ギャップ | 大きさ | 主に触る場所 |
| --- | --- | --- | --- |
| G1 | 色の名前が `amber` で画面のコードに散らばっており、共通の部品も無い | 中（機械的だが広い） | web 全体 |
| G2 | 情報設計（ナビ・ホーム）が「マイページ中心」で、学習パスを中心に置く方針と違う | 中 | `AppHeader.tsx`、`app/page.tsx` |
| G3 | XP・学習パス・キャラクターの演出が無い | 大 | DB・api・domain・web |
| G4 | 文法の解説書・例題・教材の仕組みが無い | 大（教材の制作が別に要る） | 新しいパッケージか置き場所、DB・api・web |
| G5 | 新しいユーザーの単語帳が空 | 中（単語の束の制作が要る） | DB・api・教材 |
| G6 | 勉強スケジュールの予定と実績の可視化が無い | 中 | DB・api・web |
| G7 | プランの区別・1 日の上限・Pro の範囲の判定が無い | 中 | DB・api・domain・web |
| G8 | 広告枠が無い | 小 | web |
| G9 | 一覧が HTB の一覧の情報量・見せ方に届いていない | 中 | web、api（並べ替え・集計） |
| G10 | 読み込み中の表示が無く、待ち時間に反応が無い | 小 | web の各ページの `loading.tsx` |
| G11 | web にテストの仕組みが無い | 小 | `apps/web` |
| G12 | 学習の行動イベントを送っていない（無料の上限の効果を測れない） | 小 | `packages/events`、api |
| G13 | 手元の公開中の問題が 3 問で、パスや上限を試せない | 小（運用。生成と公開を回す） | admin、cron |
