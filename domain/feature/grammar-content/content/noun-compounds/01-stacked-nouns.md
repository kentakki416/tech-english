---
key: noun-compounds.stacked-nouns
title: 名詞を 3 つ以上重ねた形 ── 右から左へさかのぼる
summary: database connection pool size のように名詞が 3 つ以上重なっても、中心は最後の名詞。そこから左へ「何の？」とさかのぼって読む。前に置いた名詞は説明の語なので、ふつうは単数。
kind: read
minutes: 9
status: draft
examples:
  - id: pool-size
    source: docs
    context_ja: 設定の一覧
    en: "[[The database connection pool size]] defaults to 10."
    ja: "データベース接続プールのサイズは、既定で 10。"
  - id: handler-timeout
    source: api_reference
    en: "Sets [[the request handler timeout value]] in milliseconds."
    ja: "リクエストハンドラーのタイムアウトの値を、ミリ秒で設定する。"
  - id: error-response-format
    source: changelog
    en: "Changed [[the API error response format]] to match the new spec."
    ja: "API のエラーレスポンスの形式を、新しい仕様に合わせて変えた。"
  - id: token-expiry-time
    source: code_comment
    code: "// Reset the access token expiry time when the user signs in again.\nresetTokenExpiry(session)"
    en: "Reset [[the access token expiry time]] when the user signs in again."
    ja: "ユーザーがもう一度サインインしたら、アクセストークンの有効期限をリセットする。"
  - id: user-id-list
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Can we cache [[the user ID list]] instead of building it on every request?"
    ja: "ユーザー ID の一覧を、リクエストのたびに作るのではなく、キャッシュできますか。"
figures:
  - id: pool-size-structure
    kind: sentence_diagram
    sentence: "The database connection pool size defaults to 10."
    segments:
      - { text: "The", role: determiner, label_ja: "冠詞" }
      - { text: "database", role: modifier, label_ja: "何への接続か" }
      - { text: "connection", role: modifier, label_ja: "何のプールか" }
      - { text: "pool", role: modifier, label_ja: "何のサイズか" }
      - { text: "size", role: head, label_ja: "中心の名詞" }
      - { text: "defaults to 10", role: verb, label_ja: "文の動詞（既定で 10 になる）" }
    caption_ja: "The から size までが主語の名詞のかたまり。中心は最後の size で、pool・connection・database が右から順に「何の？」を説明している。"
exercises:
  - key: build-cache-limit
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Could you check the build cache size limit before we merge this?"
    choices:
      - "マージの前に、ビルドのキャッシュのサイズを確かめて、制限してもらえますか"
      - "マージの前に、キャッシュのサイズを上限まで使ってビルドしてもらえますか"
      - "マージの前に、ビルドのキャッシュのサイズの上限を確かめてもらえますか"
      - "マージの前に、上限のサイズのキャッシュでビルドを確かめてもらえますか"
    answer: 2
    hint_ja: "文の動詞は `check`。その後ろの名詞の重なりの最後の名詞を先に決め、「中心は最後の名詞。右から左へさかのぼる」の手順で左へさかのぼる。"
    explanation_ja: "the build cache size limit の中心は、最後の limit（上限）。右から「何の上限？」→ size（サイズの）、「何のサイズ？」→ cache（キャッシュの）、「何のキャッシュ？」→ build（ビルドの）とさかのぼり、「ビルドのキャッシュのサイズの上限」になる。「サイズを確かめて、制限して」は limit を「制限する」という動詞と読んだもので、それなら check と limit の間に and が要る。「上限まで使ってビルドして」は build を動詞と読んだもので、この文の動詞は check。「キャッシュでビルドを確かめて」は、中心を最後の limit ではなく build と取り違え、残りを「上限のサイズのキャッシュで」と手段に読んだもの。どちらも、check の後ろの the から limit までが 1 つの名詞の重なりで、中心は最後の limit。"
    mistake_ja: "build・cache・limit はどれも動詞にもなる語なので、どこかを動詞と読んで意味を組み立てやすい。check の後ろの the から limit までは 1 つの名詞の重なりで、中心は最後の limit。"
  - key: test-result-cache
    type: choice
    source: code_comment
    prompt_ja: "この文の動詞（文の本体の、時制を持つ動詞）はどれですか。"
    sentence: "The test result cache stores data for 10 minutes."
    choices: ["stores", "cache", "test", "result"]
    answer: 0
    hint_ja: "どの語も動詞として使える。この節の「気をつけること」のとおり、動詞と読んだときに主語の数と動詞の形が合うか、残りの語に居場所があるかを確かめる。"
    explanation_ja: "The test result cache（テストの結果のキャッシュ）が主語の名詞の重なりで、中心は cache。文の動詞は stores（保存する。主語が 1 つなので -s が付く）。「cache」を動詞と読むと主語は The test result（1 つ）になり、caches でなければならないうえ、後ろの stores の居場所が無い。「result」も同じで、主語が The test なら results になる。「test」を動詞と読むと、The の後ろに主語の名詞が無くなる。"
    mistake_ja: "cache は「キャッシュする」という動詞にもなるので、The test result が主語で cache が動詞だと読みやすい。動詞なら主語の数に合った形になるはずで、1 つの主語に -s の無い cache は合わない。"
  - key: job-queue-wait-time
    type: reorder
    source: issue
    context_ja: 不具合の報告
    prompt_ja: "「ジョブのキューの待ち時間が長くなった。」という意味になるように並べ替えてください。"
    tokens: ["time", "The", "has", "queue", "job", "wait", "increased."]
    answers:
      - ["The", "job", "queue", "wait", "time", "has", "increased."]
    hint_ja: "主語は「ジョブのキューの待ち時間」。中心の名詞を決めて最後に置き、そこから左へ「何の？」と問いながら説明の名詞を足していく。"
    explanation_ja: "主語の中心は time（時間）。「何の時間？」→ wait（待ちの）、「何の待ち時間？」→ queue（キューの）、「何のキュー？」→ job（ジョブの）。中心を最後にして The job queue wait time とし、動詞 has increased（長くなった）を続ける。wait time は「待ち時間」という 1 つの組。"
    mistake_ja: "queue と job の順を入れ替えやすい。The queue job wait time にすると「キューのジョブの待ち時間」になり、意味が変わる。日本語の「の」でつなぐ順と、英語の名詞を前に重ねる順は同じ。"
  - key: file-list
    type: fill_blank
    source: docs
    context_ja: 画面の説明
    prompt_ja: "（ ）の語を、名詞の前に置く形にして空所に入れてください（1 語）。"
    sentence: "The sidebar shows a ____ (files) list for the current folder."
    accepted: ["file"]
    hint_ja: "空所の語は、後ろの `list` を説明している。「重なりの中の名詞は、ふつうは単数」を見直す。"
    explanation_ja: "空所の語は list（一覧）の前に置く説明の名詞なので、複数の -s を付けず file にする。a file list で「ファイルの一覧」。一覧に入っているファイルが何個あっても file は単数で、a は中心の list（1 つ）に付いている。"
    mistake_ja: "一覧にはファイルがたくさん入っているので、files list としやすい。中心の名詞の前に置いた名詞は説明の語で、ふつうは -s を付けない。"
---

## 2-1 の続き：名詞の前から重ねる説明

2-1 では、名詞の前に「どれ・いくつ・どんな・何の」を表す語が積み重なり、かたまりの中心は最後の名詞になることを読んだ（`The default request timeout` の中心は `timeout`）。この章では、その「何の」を表す名詞が 2 つ、3 つと重なる長い形を読む。第 9〜12 章では、名詞の **後ろ** に説明を付ける形（-ed / -ing・that / which・where・to）を読んだ。この章の形は、説明を名詞の **前** に重ねる。

## 中心は最後の名詞。右から左へさかのぼる

::figure{#pool-size-structure}

`The database connection pool size` の中心は、最後の `size`（サイズ）。そこから左へ、1 語ずつ「何の？」と問いながらさかのぼる。

1. `size`：何のサイズ？ → `pool`（プールの）
2. `pool`：何のプール？ → `connection`（接続の）
3. `connection`：何への接続？ → `database`（データベースへの）

つなげると「データベース接続プールのサイズ」。英語の語の順と、日本語で「の」でつなぐ順は同じで、中心の名詞が最後に来る。

::example{#pool-size}

| 書かれている形 | 右から読んだ訳 |
| --- | --- |
| `request handler timeout value` | 値 ← タイムアウトの ← ハンドラーの ← リクエストの（リクエストハンドラーのタイムアウトの値） |
| `user session cache key` | キー ← キャッシュの ← セッションの ← ユーザーの（ユーザーのセッションのキャッシュのキー） |
| `log file rotation` | ローテーション ← ファイルの ← ログの（ログファイルのローテーション） |

::example{#handler-timeout}

::example{#error-response-format}

## 知っている組は、先にまとめる

`access token`（アクセストークン）・`connection pool`（接続プール）・`error message`（エラーメッセージ）・`expiry time`（有効期限）のように、2 語で 1 つの言い方になっている組がある。長い重なりの中にこの組を見つけたら、先に 1 つにまとめてから、右から読む。

::example{#token-expiry-time}

`the access token expiry time` を 1 語ずつ「の」でつなぐと「アクセスのトークンの期限の時刻」になるが、`access token` と `expiry time` をまとめると「アクセストークンの有効期限」と自然に訳せる。どちらで読んでも、中心が最後の `time` であることは変わらない。

## 重なりの中の名詞は、ふつうは単数

中心の名詞の前に置いた名詞は説明の語なので、ふつうは複数の -s を付けない。2-3 の `child processes`（子プロセス）の `child` と同じ。

- `a user ID list`（ユーザー ID の一覧）：ユーザーが何人いても `user` は単数。一覧が複数あるときも、-s が付くのは中心の名詞だけ（`user ID lists`）
- `a file size limit`（ファイルのサイズの上限）：ファイルが何個あっても `file` は単数

ただし、`settings`（設定）・`analytics`（分析）のように、いつも -s の付いた形で使う語は、前に置いても -s のまま（`the settings page`・`an analytics dashboard`）。`a sales report`（営業の報告）のように、複数形のまま前に置く言い方が決まっている組もある。読むときは、前の名詞に -s があってもなくても、中心は最後の名詞と読めばよい。

::example{#user-id-list}

動詞の形（`is` / `are`、-s の有無）は、中心の名詞に合わせる。`The user ID list is cached.`（一覧は 1 つ）・`The error message templates are stored in one folder.`（テンプレートは複数）。

:::note{tone="pitfall"}
`cache`・`log`・`test`・`limit`・`update` のように、名詞と動詞が同じ形の語が重なりの中にあると、そこを文の動詞と読みやすい。`The log file update fails when the disk is full.` で `update` を動詞と読むと、主語は `The log file`（1 つ）になり、動詞は `updates` でなければならない。後ろの `fails` の居場所も無くなる。動詞と読んだときに主語の数と形が合うかを確かめれば、`log`・`file`・`update` が名詞の重なり（ログファイルの更新）で、文の動詞は `fails` だと分かる。
:::
