# API の一覧

## health

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/health` | 不要 | プロセスが動いているかを返す（DB・Redis は見ない） |
| GET | `/api/health/ready` | 不要 | DB と Redis に繋がるかを返す。どちらかが落ちていれば 503 |

## media

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/media/*` | 不要 | cron が手元に書いた読み上げの mp3 を配信する。ローカルだけ（本番は S3 + CloudFront） |

## auth

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| POST | `/api/auth/github` | 不要 | GitHub でログインする。初めてのアカウントならユーザーを作る |
| POST | `/api/auth/google` | 不要 | Google でログインする。初めてのアカウントならユーザーを作る。認可 code が期限切れ・使用済み・不正なときは 401 |
| POST | `/api/auth/dev-login` | 不要 | email で選んだユーザーとして OAuth を通さずにログインする。ローカルだけ |
| POST | `/api/auth/refresh` | 不要 | refresh token を新しい access token・refresh token に取り替える |
| POST | `/api/auth/logout` | ユーザー | refresh token を失効させる |

## user

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/user` | ユーザー | 自分のプロフィール（名前・email・アイコン・タイムゾーン）を返す |
| PATCH | `/api/user` | ユーザー | 自分のタイムゾーンを変える |
| DELETE | `/api/user` | ユーザー | 退会する。Stripe の顧客があれば、先に開いている申し込み（Checkout）を閉じ、終わっていない購読をすべて即時に解約し、失敗したら 500 で退会しない（決済をつないでいない環境では 503）。プランの変更の履歴（`user_plan_changes` テーブル）は消さずに残す |
| GET | `/api/user/stats` | ユーザー | 自分の学習の成績（学習したことがあるか〈読解・単語帳・文法のどれか。`has_study_record`〉・今日と累計・連続学習日数と救済・目標の進み・今週の予定と実績・今週の週のミッション・正答率・XP とレベル・最近の挑戦）を返す。救済は残りの数・上限・増える間隔を返す。今週の予定と実績（`weekly_plan`）は月曜〜日曜の日ごとに、予定した日か・学習したか・学習した分・1 日の分数に届いたかを返す（予定が無ければ null）。今週の週のミッション（`weekly_mission`）は読解・単語・文法の課題と進み、全部の課題に届いたか・達成したか・達成で救済が増えたかを返す（今週の課題が決まっていなければ今の予定から出す。予定が無く今週の課題も無ければ null。読むだけで課題は決めない）。レベル（`xp.level`）は累計 XP から決めた今のレベル・今のレベルで貯めた XP・次のレベルまでの XP。連続日数の節目（`streak.milestones`）は 7・30・100・365 日ごとに、取ったか（最長の連続日数で決める）と、今の連続からあと何日で届くかを返す |
| GET | `/api/user/progress` | ユーザー | 自分の直近 12 週の週ごとの XP、4 機能の到達度（読解の解いた問題の数と正答率〈難易度別も〉・覚えた単語の数・完了した文法の章の数・学習パスのユニットの到達）、学習パスの見通し（予定どおりに学んだときに各ユニットが終わる見込みの日と、目標日までに終わるユニット。予定が無ければ null）を返す |
| GET | `/api/user/analytics` | ユーザー | 自分の詳しい分析（技術タグ別の正答率・直近 12 週の読む速さ・間違えたままの設問）を返す。今のプランで詳しい分析を見られない（Free）ときは、本人の記録を読まずに、画面でぼかして見せる決まった見本を返す（`can_see_detailed_analytics` が false） |
| GET | `/api/user/calendar` | ユーザー | 自分の日ごとの学習の記録と、予定した日か（`is_planned`）を返す。予定の履歴は持たないので、予定を最後に変えた週より前の日は `false`（目標の文・目標日だけを保存しても変わらない） |
| GET | `/api/user/attempts` | ユーザー | 自分の提出済みの挑戦の記録を返す |
| GET | `/api/user/history` | ユーザー | 自分の学習履歴（読解の提出・文法の節と章末テスト・単語帳）を、学習した日ごとに新しい順で返す。`date` でその日だけ、`before` で続きの日を返す |
| GET | `/api/user/goal` | ユーザー | 自分の学習の目標（目標の文・目標日・予定）を返す |
| PUT | `/api/user/goal` | ユーザー | 自分の学習の目標（目標の文・目標日・予定）を保存する |
| GET | `/api/user/plan` | ユーザー | 自分のプランとできること、今日始めた新しい問題の数と上限を返す。比べられるよう、すべてのプランのできることも返す。決済の購読（状態・月額か年額か・請求の期間の終わり・体験の終わり・解約の予約）と、申し込みを始められるか（始められない理由）・年額の無料体験を使えるか・全員 Pro の期間の終わり・全員 Pro の期間だけで Pro か・全員 Pro の期間の終わりの知らせ（終わる 14 日前から）と無料体験の終わりの知らせ（体験中で解約を予約していなければ、終わる 3 日前から）を出すかも返す |
| GET | `/api/user/reminder` | ユーザー | 自分のリマインダーの設定を返す |
| PUT | `/api/user/reminder` | ユーザー | 自分のリマインダーの設定を保存する |

## billing

決済（Stripe）。Stripe の env が無い環境では、どれも 503 を返す。

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| POST | `/api/billing/checkout-session` | ユーザー | 月額か年額の申し込み（Stripe Checkout）を始め、Checkout の URL と体験の終わりを返す。規約への同意を必須にし、年額の無料体験は 1 人 1 回（2 回目は体験なし）。同じ人の申し込み・退会は 1 つずつ進め、開いている Checkout は閉じ、新しい Checkout は 1 時間で閉じる。年額の体験は Stripe の購読の体験の記録も見る。全員 Pro の期間の中か、手で付けた Pro の期間の中か、支払いの続いている購読（Stripe の購読も見る）があれば 409（`details[0].code`） |
| GET | `/api/billing/checkout-session/:id` | ユーザー | 自分の完了した申し込み（完了の画面の URL の `session_id`）でできた購読と次の請求の金額を、webhook の反映を待たずに Stripe から読んで返す。ほかの人のものや完了していないものは 404 |
| POST | `/api/billing/portal-session` | ユーザー | 支払いの管理（Stripe Customer Portal。解約・カードの変更）の URL を返す。申し込んだことが無ければ 404 |
| POST | `/api/billing/webhook` | 不要（Stripe の署名） | Stripe の webhook を受け、購読を Stripe の今の状態に書き換え、プランか期限が変わったら履歴に 1 行足す。署名が無い・違うなら 400。同じイベントは 1 回だけ反映する。全体のレート制限で数えない。Stripe から読めない・ロックを待ちきれないときは 500（Stripe が再送する） |

## events

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| POST | `/api/events` | ユーザー | web・mobile から送られた行動イベントを記録に回す |

## passage

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/passage` | ユーザー | 公開中の問題の一覧を、難易度・タグ・未挑戦で絞り込み、新しい順・易しい順・短い順に並べて返す |
| GET | `/api/passage/random` | ユーザー | 絞り込んだ公開中の問題から、まだ提出していない問題を 1 つ選ぶ。無ければ提出済みから選び、そのことを返す |
| GET | `/api/passage/:id` | ユーザー | 挑戦を始める前の問題の概要（技術タグを含む）を返す。Free なら、この問題を今日始めると 1 日の上限に当たるか・前に挑戦したか（解き直し・再開は数えない）と、上限・残り・次の日の始まりも返す（Pro は null） |
| POST | `/api/passage/:id/attempt` | ユーザー | 問題の挑戦を始める。期限内の挑戦中があればそれを返す。Free で今日（ユーザーのタイムゾーン）の新しい問題が 1 日の上限（`PLAN_LIMITS.dailyNewPassages`）に達していれば、前に挑戦の無い問題は 403（`details[0].code` が `daily_new_passage_limit`、`meta` に上限・残り・次の日の始まり） |

## attempt

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/attempt/in-progress` | ユーザー | 自分の期限内の挑戦中の一覧を返す |
| GET | `/api/attempt/:id` | ユーザー | 自分の挑戦を返す。提出済みなら採点の結果と得た報酬（XP・連続日数・この提出で週のミッションを達成したか・上がった先のレベル）も返す（調べた単語の意味は全文と短い意味の両方） |
| GET | `/api/attempt/:id/audio` | ユーザー | 挑戦の問題の読み上げの音声（段落ごとの mp3 の URL と単語の時刻）を返す |
| POST | `/api/attempt/:id/submit` | ユーザー | 挑戦の回答を提出して採点し、採点の結果と得た報酬（XP・連続日数・この提出で週のミッションを達成したか・上がった先のレベル）を返す（調べた単語の意味は全文と短い意味の両方） |

## trial

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/trial/passage` | 不要 | ログインせずに試せる問題を返す。公開中の Easy の問題から日本の日付で日替わりに 1 つ選び、正解を除いた設問と、用語集の語句だけを押せる本文を返す。無ければ 404。レート制限はほかの API と別の上限で数える（1 分 300 回） |
| POST | `/api/trial/passage/:id/grade` | 不要 | ログインせずに試した問題の回答を採点し、設問ごとの正誤・正解・解説・本文の根拠（引用と、`GET /api/trial/passage` の本文の中の範囲）を返す。回答は保存しない。今日か前日に試せる問題でなければ 404。レート制限はほかの API と別の上限で数える（1 分 300 回） |

## path

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/path` | ユーザー | 自分の学習パス（ユニットとマスの状態・今のマス）を返す。今のプランでは確認問題と章末テストに鍵のかかる章（`required_plan` に届かない章）のマスは `locked` にし、今のマスはそれを飛ばす |
| POST | `/api/path/celebrations` | ユーザー | 埋めたマスの演出を見たことを記録する |

## dictionary

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/dictionary` | ユーザー | 英単語を辞書で引き、見出し語と日本語の意味（全文と短い意味）を返す |

## grammar

文法の教材の中身。進みの記録は [grammar-progress](#grammar-progress)。

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/grammar` | 不要 | 文法の教材の目次（部・章・節・章末テスト）を返す |
| GET | `/api/grammar/sections/:section_key` | 不要 | 文法の節の本文と、正解を除いた確認問題を返す |
| GET | `/api/grammar/tests/:chapter_key` | 不要 | 章末テストの問題（正解を除く）を返す |

## grammar-progress

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/grammar-progress` | ユーザー | 自分の文法の進み（節ごとの正解の数・完了、章末テストの最高点・合格）と、今のプランでは確認問題と章末テストに鍵のかかる章（`locked_chapter_keys`）を返す |
| GET | `/api/grammar-progress/sections/:section_key` | ユーザー | 自分の節の進み（確認問題ごとの答えと正誤・完了できるか）を返す |
| POST | `/api/grammar-progress/sections/:section_key/answers` | ユーザー | 確認問題 1 問の答えを採点して記録する。鍵のかかる章なら 403（`details[0].code` が `grammar_chapter_locked`） |
| POST | `/api/grammar-progress/sections/:section_key/complete` | ユーザー | 節を完了にし、得た報酬（XP・連続日数・学習パスのマス・この完了で週のミッションを達成したか・上がった先のレベル）を返す。鍵のかかる章なら 403（`grammar_chapter_locked`） |
| GET | `/api/grammar-progress/tests/:chapter_key` | ユーザー | 自分の章末テストの成績と、最後の提出の答えを返す |
| POST | `/api/grammar-progress/tests/:chapter_key` | ユーザー | 章末テストの答えをまとめて採点して記録し、得た報酬（XP・連続日数・学習パスのマス・この採点で週のミッションを達成したか・上がった先のレベル）を返す。鍵のかかる章なら 403（`grammar_chapter_locked`） |

## vocabulary

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/vocabulary/session` | ユーザー | 今日復習する単語のカードを返す（足りなければ新しい単語で埋める。新しい単語は調べた単語 → 読んだ問題の用語集 → 最初の束の順で、1 日の上限〈`VOCABULARY_DAILY_NEW_WORD_LIMIT`〉まで）。Free は、復習を 1 日の復習の上限〈`PLAN_LIMITS.vocabularyDailyReviews`〉の残りまで、新しい単語をカードの数の上限〈`PLAN_LIMITS.vocabularyCards`〉の残りまでしか出さない。英和辞書の意味は全文と短い意味の両方を返す |
| POST | `/api/vocabulary/review` | ユーザー | カードの復習の答えを記録し、次に出す日を決め直して、得た報酬（XP・連続日数・この答えで週のミッションを達成したか・上がった先のレベル）を返す。Free でカードの数（覚えた単語は数えない）が上限なら新しい単語への初めての答えを、今日（ユーザーのタイムゾーン）の復習が 1 日の上限なら作ってあるカードへの答えを 403 にする（`details[0].code` が `vocabulary_card_limit` か `vocabulary_daily_review_limit`、`meta` に上限と、1 日の上限なら次の日の始まり） |
| GET | `/api/vocabulary/summary` | ユーザー | 自分のカードの段階ごとの数と、今日復習する数・今日出す復習と新しい単語の数（上限の残りまで）・次に出す日、単語帳の上限と使った数と残り、Free の上限で今日止めているもの（カードの数・1 日の復習）と新しい単語が明日また出るかを返す（意味が用意できない単語は数えないので、単語の一覧の件数と同じになる。使った数のカードは、意味が用意できないものも数え、覚えた単語は数えない） |
| GET | `/api/vocabulary/words` | ユーザー | 自分の単語の一覧（まだ出ていない・復習中・覚えた のどれか）を、意味（英和辞書の意味は全文と短い意味）と出会った 1 文と合わせて見出し語の順に返す。`q` を付けると、その文字で始まる見出し語だけにする（大文字小文字を区別しない。区分・cursor と一緒に効く） |

## admin

管理画面（`apps/admin`）のサーバー側だけが呼ぶ API。

### 認証と admin

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| POST | `/api/admin/auth/google` | 不要 | Google で admin としてログインする。認可 code が期限切れ・使用済み・不正なときは 401、email が Google で確認されていないか、`admins` テーブルに無いときは 403 |
| POST | `/api/admin/auth/dev-login` | 不要 | `@dev.local` の admin として Google を通さずにログインする。ローカルだけ |
| POST | `/api/admin/auth/refresh` | 不要 | admin の refresh token を新しい access token・refresh token に取り替える |
| POST | `/api/admin/auth/logout` | 不要 | admin の refresh token を失効させる（refresh token で本人を確かめる） |
| GET | `/api/admin/me` | admin | ログイン中の admin の情報を返す |

### ソース

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/admin/source` | admin | ソースの一覧を、状態ごとの問題の数と最新の収集の記録と合わせて返す |
| GET | `/api/admin/source/suggestion` | admin | 入力した URL から、ソースの登録のフォームの初期値を返す |
| GET | `/api/admin/source/:id` | admin | ソースの詳細を返す |
| POST | `/api/admin/source` | admin | ソースを登録する |
| PUT | `/api/admin/source/:id` | admin | ソースの編集で変えられる項目を書き換える |
| DELETE | `/api/admin/source/:id` | admin | ソースを、その問題と解答の記録ごと消す |
| POST | `/api/admin/source/:id/collection-runs` | admin | ソースの今すぐ収集を依頼する（収集は worker が行う）。worker のある環境だけ |

### 問題

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/admin/passage` | admin | 問題の一覧を、状態・ソース・要確認で絞り込んで返す |
| GET | `/api/admin/passage/:id` | admin | 問題の詳細（本文・用語集・設問・取得元・読み上げの音声）を返す |
| PUT | `/api/admin/passage/:id` | admin | 下書きの問題の内容を書き換える |
| POST | `/api/admin/passage/:id/publish` | admin | 下書きの問題を公開する |
| POST | `/api/admin/passage/:id/reject` | admin | 下書きの問題を、理由を付けて却下する |
| POST | `/api/admin/passage/:id/unpublish` | admin | 公開中の問題を下書きに戻す |
| POST | `/api/admin/passage/:id/regenerate` | admin | 公開中でない問題の生成した内容を消し、生成待ちに戻す |
| POST | `/api/admin/passage/:id/restore` | admin | 却下を取り消す |
| POST | `/api/admin/passage/:id/attention/resolve` | admin | 問題の要確認の印を外す |
| POST | `/api/admin/passage/:id/audio/retry` | admin | 作るのに失敗した読み上げの音声を作り直させる |
| POST | `/api/admin/passage/:id/audio/regenerate` | admin | 作成済みの読み上げの音声の作り直しを依頼する |

### 集計

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/admin/stats/overview` | admin | 期間の全体の集計（ユーザー数・挑戦の数・正答率など）と推移を返す |
| GET | `/api/admin/stats/passage` | admin | 期間の問題ごとの成績を返す |
| GET | `/api/admin/stats/passage/:id` | admin | 期間の 1 問の成績と、設問ごとの選択肢を選んだ割合を返す |

### タグ

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/admin/tag` | admin | タグの一覧を、付いているソースの数と合わせて返す |
| POST | `/api/admin/tag` | admin | タグを作る |
| PUT | `/api/admin/tag/:id` | admin | タグの名前と色を書き換える |
| DELETE | `/api/admin/tag/:id` | admin | タグを消す |

### URL からの取り込み

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| POST | `/api/admin/url-import/preview` | admin | URL のページを本文候補に切り分け、候補ごとの扱いを返す（保存しない）。ローカルだけ |
| POST | `/api/admin/url-import` | admin | URL のページを本文候補に切り分け、生成待ちの問題として保存する。ローカルだけ |

### ユーザー

| メソッド | パス | 認証 | 何をするか |
| --- | --- | --- | --- |
| GET | `/api/admin/user` | admin | ユーザーの一覧を返す |
| GET | `/api/admin/user/:id` | admin | ユーザーの詳細（プロフィール・学習の成績・単語帳の数〈`/api/vocabulary/summary` と同じ形。上限と使った数も〉・今のプランと決済の購読〈`/api/user/plan` と同じ形〉・プランの変更の履歴の新しい順の数件）を返す |
| GET | `/api/admin/user/:id/calendar` | admin | ユーザーの日ごとの学習の記録と、予定した日かを返す（`/api/user/calendar` と同じ形） |
| GET | `/api/admin/user/:id/attempts` | admin | ユーザーの挑戦の記録を返す |
