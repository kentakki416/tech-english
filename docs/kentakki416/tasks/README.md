# 機能仕様クイックリファレンス

このプロジェクトで実装されている / 設計中の機能の一覧です。各機能の詳細は `./{feature}/README.md` を参照してください。

このファイルは `design-feature` skill で新機能を設計するたびに更新されます。

## 目次

- [機能一覧](#機能一覧)
- [ステータスの定義](#ステータスの定義)
- [運用ルール](#運用ルール)

## 機能一覧

| 機能名 | ステータス | 概要 | リンク |
|---|---|---|---|
| product-overview | 実装中 | エンジニア向け英語長文読解サービスの全体像。用語、機能の分割、MVP の範囲（web + mobile）、アプリ間の役割分担。個々の機能 spec の索引。残りは各機能のインフラ（AWS の設定の後） | [./product-overview/README.md](./product-overview/README.md) |
| github-auth | 完了 | GitHub ログインとアカウント削除（web / mobile）。mobile は web の callback のサブパスを経由して app に戻し、PKCE で保護する。削除は `users` の物理削除 + cascade | [./github-auth/README.md](./github-auth/README.md) |
| content-collection | 完了 | 管理者が登録した、ライセンスが明確な GitHub リポジトリの Markdown を cron で収集し、200〜600 語の本文候補に切り分ける（サイトのクロールは github-only-collection でやめた） | [./content-collection/README.md](./content-collection/README.md) |
| question-generation | 実装中 | Claude API で 4 択の設問・解説・段落の和訳・用語集を生成し、管理者が admin で確認・修正してから公開する。問題データの正本。残りは step7（cron のスケジュール。AWS の設定の後） | [./question-generation/README.md](./question-generation/README.md) |
| reading-practice | 完了 | 問題を解く・採点・解説。制限時間（超過しても続行可）、段落の和訳と単語タップのアシスト、ダークテーマの解答画面 | [./reading-practice/README.md](./reading-practice/README.md) |
| learning-record | 完了 | マイページ。GitHub の草のような学習カレンダー、連続学習日数、週の目標と進捗、学習履歴 | [./learning-record/README.md](./learning-record/README.md) |
| read-aloud | 実装中 | 問題の本文を Amazon Polly（Neural）で読み上げ、単語をハイライトする。音声は公開後に cron で 1 度だけ作って S3 に置く。解答中は 3 つめのアシストとして数える。残りは step8（音声の S3・CloudFront・cron のスケジュール。AWS の設定の後） | [./read-aloud/README.md](./read-aloud/README.md) |
| study-reminder | 完了 | mobile のみのリマインダー。設定はアカウントに保存し、端末のローカル通知で毎週の曜日・時刻に通知する | [./study-reminder/README.md](./study-reminder/README.md) |
| user-behavior-events | 設計中 | ユーザー行動を時系列イベントとして ClickHouse に蓄積する。DB に痕跡が残らない操作（削除・閲覧・離脱）を優先して記録し、運用ログとは別系統にする | [./user-behavior-events/README.md](./user-behavior-events/README.md) |
| minimal-deploy | 実装中 | アイドル時の固定費をほぼゼロにした本番構成（Lambda + API Gateway + PlanetScale + Upstash、月 ~$7。worker は必要なときだけ Fargate Spot で作る）。実装は env で切り替え、同じアプリ・同じイメージを minimal と prd（ECS）の両方にデプロイできるようにする | [./minimal-deploy/README.md](./minimal-deploy/README.md) |
| clickhouse-migration | 設計中 | ClickHouse のテーブル・view を版管理して local / dev / min / prd に適用する migration コマンドを用意し、deploy に組み込む。ClickHouse と CDC（Postgres → ClickHouse）を作るかを環境ごとに Terraform のフラグ（`enable_data_warehouse` / `enable_cdc`）で選ぶ | [./clickhouse-migration/README.md](./clickhouse-migration/README.md) |
| vocabulary-cards | 完了 | 単語帳。解答中に調べた単語と、解いた問題の用語集の単語をカードで復習する。表で意味を思い出してめくり、「覚えた / まだ」で次に出す日を延ばす（間隔反復）。web と mobile。単語帳で答えた日も学習した日に数える | [./vocabulary-cards/README.md](./vocabulary-cards/README.md) |
| vocabulary-pronunciation | 実装中 | 単語帳のカードで単語の発音と本文の 1 文を音声で聞く。単語は見出し語ごとに Amazon Polly で作り置いて全ユーザーで使い回し（cron で 1 時間ごと）、1 文は読み上げの段落の音声から区間を切り出す。ボタンを押したときだけ鳴らす。web と mobile。残りは step6（cron の S3 の権限と 1 時間ごとのスケジュール。AWS の設定の後） | [./vocabulary-pronunciation/README.md](./vocabulary-pronunciation/README.md) |
| choice-sound | 完了 | 解答画面で選択肢を選んだとき（選び直しを含む）に短い効果音（ポキン）を鳴らす。web は Web Audio で合成、mobile は同じ合成から書き出した WAV。オン / オフは単語帳のめくる音と共通。読み上げの再生中は鳴らさない | [./choice-sound/README.md](./choice-sound/README.md) |
| admin-dashboard | 完了 | admin のトップのダッシュボード。全体の利用状況（登録・学習したユーザー・解いた回数・正答率・アシストの利用率と推移）、問題ごとの成績、設問ごとの選択肢の割合と要確認の印。期間は直近 7 日・30 日・全期間。Postgres をその場で集計する | [./admin-dashboard/README.md](./admin-dashboard/README.md) |
| source-tags | 完了 | ソースの技術タグを admin の「タグ」で登録したものから選ぶようにし、`React` と `react` のような表記ゆれを防ぐ（大文字・小文字を区別せずに一意）。タグの色は 10 色のパレットから自動で割り当て、admin でだけ色付きで出す。web / mobile は変えない | [./source-tags/README.md](./source-tags/README.md) |
| question-translation | 完了 | 解答画面で設問（設問文と選択肢）の和訳を設問ごとの「訳」で英文の下に出す。和訳は問題の生成で設問と一緒に作り、公開の条件に入れる。「文脈での語義」の設問は設問文だけ訳す。4 つめのアシストとして数える。web と mobile | [./question-translation/README.md](./question-translation/README.md) |
| word-lookup-targets | 完了 | 本文で押して意味を出せる単語を名詞・動詞（wink-nlp で品詞を判定）と用語集の語句に絞る。句動詞は生成で本文のものをすべて用語集に入れ、用語集の語句は 2 回目以降の出現でも用語集の意味を出す。web と mobile | [./word-lookup-targets/README.md](./word-lookup-targets/README.md) |
| official-docs-collection | 完了 | GitHub のソースの登録で、トップの URL でもドキュメントのディレクトリを推定して対象パスにし、変更履歴・翻訳・ブログなどを既定で除外する。ドキュメントに別のライセンスがあるリポジトリは登録で止め、自動で判定できないリポジトリは確認済みの一覧で登録できるようにする | [./official-docs-collection/README.md](./official-docs-collection/README.md) |
| passage-extraction-tuning | 完了 | 本文候補の切り出しの調整。`<YouWillLearn>`・`<Recap>` を捨て、12 語以上の箇条書きの項目を文章に数え、続きが捨てられて「:」で終わる段落を「.」にする。章の概要ページは除外パスで外す。抽出の版を記録し、規則を変えたら取得済みの文書も切り分け直す（下書き・公開済みと同じ見出しの節は作り直さない）。前の切り分けと、除外・取得元から消えた文書の未生成の本文候補は却下する | [./passage-extraction-tuning/README.md](./passage-extraction-tuning/README.md) |
| github-only-collection | 完了 | 収集（cron）を GitHub のリポジトリだけにし、サイトのクロールをやめる。対象はリポジトリの中にライセンスの記載があり、それが文章に掛かっているもの（登録時に「ライセンスの記載がある URL」がリポジトリのファイルか確かめる）。サイトのソースと URL から追加はローカルだけに残し、ライセンスの無いサイトは「個人の学習用」で取り込める。クロールだけに使っていた DB の列を消す | [./github-only-collection/README.md](./github-only-collection/README.md) |
| manual-collection | 設計中 | admin のソースの編集画面の「今すぐ収集」で、GitHub のソースを 1 つその場で収集する。api が実行の記録を作って Queue に積み、worker が収集して結果を記録に書く。cron の毎日の収集（`collect:passages`）はやめ、収集の処理は cron から worker に移す | [./manual-collection/README.md](./manual-collection/README.md) |
| url-import | 完了 | ローカルだけ。admin で URL を 1 つ入れて、そのページを取得・抽出して確認し、本文候補として保存する。登録済みのサイトのソースの対象パスのページだけ（ライセンスはソースのもの）。保存した本文候補は次の問題の生成で先に生成する。抽出の処理を共有パッケージ `@repo/content-extractor` に移し、api でも使う | [./url-import/README.md](./url-import/README.md) |
| source-registration-by-url | 完了 | admin のソースの一覧と登録の画面を [GitHub] [サイト] のボタンで分け、登録は表示名と URL を入れて読み込み、自動で決めた内容を見て登録するだけにする。リポジトリ・ブランチ・対象パスは URL と GitHub の default branch から、ライセンスとその URL は GitHub の検出から自動で入れる（サイトはローカルだけで「個人の学習用」）。直すときだけ「詳細」を開き、GitHub のライセンスを確認できなければ登録できない。編集画面では登録で決まる値（取得方法・取得元・GitHub のライセンス）を変えられず、読み取り専用で出す | [./source-registration-by-url/README.md](./source-registration-by-url/README.md) |
| source-deletion | 完了 | admin のソース一覧の「編集」の横の「削除」から、確認のモーダルを出してソースを公開中の問題・解答の記録・音声ごと削除する。収集中のソースだけは削除できない。音声の課金の記録は残し、mp3 は `generate:audio` が消す | [./source-deletion/README.md](./source-deletion/README.md) |
| admin-users | 完了 | admin のユーザー管理（見るだけ）。ユーザー一覧（絞り込み・並べ替え）と、1 人の学習の状況（マイページと同じ集計を使い回す）。利用停止・削除は MVP 対象外 | [./admin-users/README.md](./admin-users/README.md) |
| admin-template | 完了 | admin を project-template の管理画面に揃える。TailAdmin のデモを `/demo` に分け、Basic 認証と `X-Admin-Token` を `admins` テーブル + admin 専用の JWT + Google のサインインに置き換え、ヘッダー・マイページ・Tooltip を足す。ユーザー管理は tech-english のものを残す | [./admin-template/README.md](./admin-template/README.md) |
| dev-login | 完了 | 開発環境専用ログイン。Google OAuth を介さず seed 済み dev ユーザー（alice/bob）として 1 クリックでログインできる | [./dev-login/README.md](./dev-login/README.md) |
| design-foundation | 設計中 | relaunch の M1（M1-1・M1-4 を除く 8 step）。web のテーマを琥珀から黄緑にし、ボタンなどを `components/ui/` の部品にそろえ、左のサイドバー（スマホは下のタブ）のナビ・`/progress` への移動・新しいホームの器・キャラクター「ルミ」の部品・読み込み中の骨組みを作り、メモの画面を外す。step のファイル名の番号はロードマップの M1-N にそろえる | [./design-foundation/README.md](./design-foundation/README.md) |
| learning-path | 設計中 | relaunch の M2（M2-1〜M2-8 と、D6 の救済で足す M2-9・M2-10）。XP を活動の記録から毎回数えて結果・単語帳・ナビに出し、ホームに学習パスのボード（O16 で文法の章の 1 本道。M2-2 の準備運動のユニットは M2-2r で外した）を置き、文法の活動で現在地のマスを埋めて `learning_path_completions` テーブルに記録する（読解と単語はボードを動かさず、XP・連続日数・週の目標に数える）。ホームに戻るとルミが跳び、終えたマスが黄緑になる。Free / Pro のプランの土台（`user_subscriptions` テーブル）と、連続日数の救済（`streak_rescues` テーブル、7 日ごとに 1 つ・最大 2 つ）も入れる。step のファイル名の番号はロードマップの M2-N にそろえる | [./learning-path/README.md](./learning-path/README.md) |
| grammar | 設計中 | relaunch の M3（M3-1〜M3-8 と、この設計で足す M3-9 中身の API・M3-10 章末テストの API・M3-11 4 択の部品を読解に、教材の M3-C0・M3-C1〜C8）。文法の教材を新しい package `@repo/grammar-content`（Markdown + YAML、build で検査してカタログの JSON にする）に置き、api が中身を公開の API で返して（正解は返さない）、確認問題を採点する（`grammar_activities` テーブル・`grammar_section_progress` テーブル）。web は HTB Academy 風の解説書（`/grammar` 以下。左の目次・紙の頁・例文と出どころの札・構文図・節の末尾の確認問題・間違えた問題の解き直し・完了して次へ・章末テスト）をログインなしでも読めるように作り、中身はキャッシュしてレート制限を使わない。学習パスのユニットはカタログの章から組む（1 章 = 1 ユニット。節の順 + 章末テスト。M3-7a）、節の完了と章末テストの採点で現在地のマスを埋める（M3-7b）。教材は Claude の下書きをオーナーが確かめて章ごとに公開する。step のファイル名の番号はロードマップの M3-N にそろえる | [./grammar/README.md](./grammar/README.md) |
| billing | 実装中 | relaunch の M8（Stripe の決済）。申し込みは Stripe Checkout、解約とカードの変更は Customer Portal、状態の反映は webhook。step1（M8-1）は api（#319）、step2（M8-2）は最終確認画面・完了画面・プランの画面の申し込みと支払いの管理 | [./billing/README.md](./billing/README.md) |
| weekly-mission | 設計中 | relaunch の M6-0。予定（曜日と 1 日の分数）から今週の課題を読解・単語・文法の 3 つ（週の分数で 1〜4 段）で出し、3 つとも終えた週に連続日数の救済を 1 つ渡す（上限 2 は 7 日ごとの分と共通）。課題は週の最初の活動のときの予定で `weekly_missions` テーブルに決め、達成は活動のトランザクションで判定する。救済の行に理由（`reason` カラム）を足す。ホームの今日の記録と完了の画面に出す（web だけ） | [./weekly-mission/README.md](./weekly-mission/README.md) |
| game-progression | 実装中 | relaunch の M10 のうち業務の決まりと API の契約を持つ step（M10-10 レベル。M10-9 取った節目・M10-C1 育ちの段階は後で足す）。累計 XP からレベルを決める（Lv 2 は 25 XP、300 XP は Lv 7・1,500 XP は Lv 13、表の先は 1 つ上がるのに要る XP を 40 ずつ増やして上限なし）。stats の `xp.level` と、報酬の「この活動で上がった先のレベル」（この活動の時刻までの累計 XP で決めるので何度読んでも同じ）。テーブルは足さない | [./game-progression/README.md](./game-progression/README.md) |

## ステータスの定義

- **設計中**: `docs/kentakki416/tasks/{feature}/README.md` および `tasks/step*.md` を作成中。実装には未着手
- **実装中**: 設計が完了し、コードを実装中。一部の step が完了している場合もこのステータス
- **完了**: 全 step が実装され、テストが通っている

## 運用ルール

- 新機能を作るときは `design-feature` skill を使い、このファイルにエントリを必ず追加する
- ステータスが変わったらこのファイルも更新する
- 不要になった機能は削除し、過去の経緯を `docs/kentakki416/tasks/{feature}/README.md` に記録してから機能ディレクトリ自体をアーカイブ（必要に応じて）
