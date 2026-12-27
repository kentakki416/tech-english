---
key: noun-compounds.practice
title: 練習：前からの説明と後ろからの説明をまとめてほどく
summary: 名詞の前に重ねた説明（名詞・ハイフンでつないだ語・数と単位）と、第 9〜12 章の名詞の後ろからの説明が 1 つの名詞句に並んでも、後ろの説明をくくれば中心の名詞が見つかる。第 2 部のまとめの練習をする。
kind: practice
minutes: 10
status: published
examples:
  - id: gateway-timeout
    source: docs
    en: "The [[30-second request]] timeout used by the gateway can be changed in `gateway.yaml`."
    ja: "ゲートウェイが使う 30 秒のリクエストのタイムアウトは、`gateway.yaml` で変えられる。"
  - id: nightly-cleanup
    source: log
    en: "INFO The [[nightly log cleanup]] job that started at 02:00 finished in 4 minutes"
    ja: "情報：2 時に始まった夜間のログの片付けのジョブが、4 分で終わった"
  - id: analytics-script
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Can we remove the [[third-party analytics]] script that loads on every page?"
    ja: "どのページでも読み込まれる、サードパーティの分析のスクリプトを外せますか。"
  - id: read-replica
    source: docs
    en: "Queries that only read data are sent to a [[read-only database]] replica."
    ja: "データを読むだけのクエリは、読み取り専用のデータベースのレプリカに送られる。"
  - id: two-step-verification
    source: changelog
    en: "Added a [[two-step]] verification flow for users whose accounts were created before 2024."
    ja: "2024 年より前にアカウントを作ったユーザー向けに、2 段階の確認の流れを足した。"
exercises:
  - key: retry-count
    type: choice
    source: docs
    context_ja: ジョブの設定の説明
    prompt_ja: "この文の主語の中心の名詞はどれですか。"
    sentence: "The default retry count for jobs that fail during deployment is three."
    choices: ["jobs", "count", "deployment", "retry"]
    answer: 1
    hint_ja: "名詞の後ろの説明（`for` で始まるかたまりと、その中の `that` で始まる説明）をくくり、前に残った名詞の並びの最後の名詞を探す。文の動詞の形も手がかりになる。"
    explanation_ja: "for jobs that fail during deployment（デプロイ中に失敗するジョブの）を後ろの説明としてくくると、The default retry count is three. が残る。前の並び The default retry count の最後の名詞 count（回数）が中心で、retry は「何の回数か」、default は「どんな回数か」を説明している。動詞が単数の is なのも、中心が count だから。「jobs」は for の後ろの名詞で、that fail の説明を受けている。「deployment」は during の後ろの名詞。「retry」は count の前に重ねた説明の名詞。"
    mistake_ja: "is のすぐ前の deployment や、that fail の前の jobs を主語にしやすい。後ろの説明をくくってから、前に残った並びの最後の名詞を探す。"
  - key: five-second-request-timeout
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "この文の timeout の説明を、すべて名詞の前に置いて書き直したものはどれですか。"
    sentence: "Use a timeout of 5 seconds for requests."
    choices:
      - "Use a 5-second request timeout."
      - "Use a 5-seconds request timeout."
      - "Use a request 5-second timeout."
      - "Use a 5-second requests timeout."
    answer: 0
    hint_ja: "中心の名詞 `timeout` の前に、「何の」と「どれだけの」の 2 つの説明を置く。説明の名詞と単位を単数にするか複数にするかは 14-1・14-3 で、並べる順は 14-3 の「数と単位は、名詞の重なりより前に置く」で確かめる。"
    explanation_ja: "of 5 seconds（5 秒の）は 5-second に、for requests（リクエストの）は request にして、どちらも timeout の前に置く。数と単位の説明は名詞の重なりより前に置くので、a 5-second request timeout（5 秒のリクエストのタイムアウト）。「5-seconds」は単位が複数のまま。「request 5-second timeout」は、数と単位の説明を名詞の重なりの中に入れている。「requests timeout」は、前に置いた説明の名詞に -s を付けている。"
    mistake_ja: "後ろから説明する順のまま「timeout → 5 秒 → リクエスト」と考えて、前に重ねる順を取り違えやすい。前に重ねるときは中心の timeout を最後に置き、数と単位を冠詞のすぐ後ろに置く。"
  - key: older-than-retention
    type: reorder
    source: docs
    context_ja: ログの保存の説明
    prompt_ja: "「30 日の保存期間より古いログは、消される。」という意味になるように並べ替えてください。"
    tokens: ["than", "deleted.", "Logs", "retention", "the", "are", "older", "30-day", "period"]
    answers:
      - ["Logs", "older", "than", "the", "30-day", "retention", "period", "are", "deleted."]
    hint_ja: "主語は「30 日の保存期間より古いログ」。語を連れた説明（〜より古い）は名詞の後ろに付け、その中の「30 日の保存期間」は前から重ねる。"
    explanation_ja: "主語は Logs older than the 30-day retention period（30 日の保存期間より古いログ）。older than ~（〜より古い）は語を連れた説明なので Logs の後ろに付き、その中の the 30-day retention period は、30-day（30 日の）と retention（保存の）を中心の period の前に重ねる。文の動詞は are deleted（消される）。"
    mistake_ja: "日本語の「〜より古いログ」の順につられて、older than ~ を Logs の前に回したくなるが、語を連れた説明は名詞の後ろに付く（9-1）。数と単位の 30-day は、ログの古さではなく、すぐ後ろの retention period（保存期間）の長さを表す。"
  - key: auto-generated-files
    type: fill_blank
    source: docs
    context_ja: リポジトリの決まり
    prompt_ja: "（ ）の 2 語を使い、「自動で作られた」という意味の 1 つの説明にして空所に入れてください（ハイフンを使う）。"
    sentence: "Do not edit ____ files by hand. They are overwritten on every build. (auto / generate)"
    accepted: ["auto-generated"]
    hint_ja: "ファイルが「作る」側か「作られる」側かを考え、14-2 の「よく出る形」の後ろの段落のとおりに形を決めてから、ハイフンでつなぐ。"
    explanation_ja: "ファイルは自動で「作られる」側なので、generate を過去分詞の generated にし、auto とハイフンでつないで auto-generated（自動で作られた）にする。auto-generated files で「自動で作られたファイル」。後ろから説明するなら files generated automatically。"
    mistake_ja: "-ing の auto-generating にすると、ファイルが何かを作る側になる。説明される名詞が動作を受ける側なら、過去分詞（9-2・14-2）。"
  - key: message-templates-are
    type: fill_blank
    source: docs
    prompt_ja: "（ ）の動詞を現在形にして、空所に入れてください（1 語）。"
    sentence: "The error message templates for the sign-in page ____ (be) stored in `locales/`."
    accepted: ["are"]
    hint_ja: "`for` で始まる後ろの説明をくくり、前に残った名詞の並びの中心が 1 つか複数かを決める。"
    explanation_ja: "for the sign-in page（サインインのページの）をくくると、主語は The error message templates。中心は最後の templates（テンプレート、複数）で、error message は「何のテンプレートか」の説明。中心が複数なので be 動詞は are。"
    mistake_ja: "すぐ前の page や、重なりの中の message（どちらも単数）につられて is にしやすい。動詞の形は、前に残った並びの最後の名詞に合わせる。"
---

## 第 2 部のまとめ：説明は、前からも後ろからも付く

第 2 部では、名詞を説明する形を読んできた。第 9〜12 章の説明は名詞の **後ろ** に付き、この章の説明は名詞の **前** に重なる。同じことを、どちらでも言えることが多い。

| 前から | 後ろから（第 9〜12 章） |
| --- | --- |
| `a long-running job` | `a job running for a long time`（9-2） |
| `user-defined functions` | `functions that users define`（10-2） |
| `a retry option` | `an option to retry`（12-1） |
| `a 30-second timeout` | `a timeout of 30 seconds` |

前に置けるのは、1 語の説明か、名詞の重なり・ハイフン・数と単位で 1 語のようにまとめた説明。語を連れた長い説明（`running for a long time`・`that users define`）は後ろに付く。13-3 の名詞の前の 1 語の -ing（`failing tests`・`a parsing error`）も、前からの説明の 1 つ。

## 手順：後ろの説明をくくって、中心の名詞を見つける

1. 名詞の後ろの説明（-ed / -ing・that / which / who・where / when・to + 動詞・前置詞のかたまり）を（ ）でくくる（9-4・10-1）
2. くくった前に残った名詞の並びの、最後の名詞が中心
3. 中心の前の並びを、右から「何の？」とさかのぼって読む。ハイフンでつないだ語と、数と単位は、1 つの説明としてまとめる（14-1〜14-3）
4. 日本語にするときは、後ろの説明 → 前の説明 → 中心の名詞 の順に並べる

| くくった形 | 訳 |
| --- | --- |
| `The 30-second request timeout (used by the gateway) can be changed.` | ゲートウェイが使う、30 秒のリクエストのタイムアウトは、変えられる |
| `The nightly log cleanup job (that started at 02:00) finished.` | 2 時に始まった、夜間のログの片付けのジョブが終わった |
| `The two-node staging cluster (where the nightly builds run) is restarted every Sunday.` | 夜間のビルドが動く、2 ノードのステージングのクラスタは、毎週日曜に再起動される（11-1） |
| `The easiest rollback option (to try first) is listed at the top of the runbook.` | 最初に試す、いちばん簡単なロールバックの手段は、手順書の先頭に載っている（12-1） |

::example{#gateway-timeout}

::example{#nightly-cleanup}

::example{#analytics-script}

## 1 つの文に、前からの説明と後ろからの説明が並ぶ

::example{#read-replica}

主語の `Queries that only read data` は後ろから（データを読むだけのクエリ）、送り先の `a read-only database replica` は前から（読み取り専用のデータベースのレプリカ）説明されている。

::example{#two-step-verification}

`a two-step verification flow` は前から（2 段階の確認の流れ）、`users whose accounts were created before 2024` は後ろから（10-2 の whose。アカウントが 2024 年より前に作られたユーザー）説明されている。

:::note{tone="tip"}
読むときは、名詞が 4 つ、5 つと重なっても、この章の手順で中心の名詞から読めばよい。自分で書くときは、短い説明は前に、語を連れた長い説明は後ろに置くと読みやすい。重なりが長くなって読み手が中心を見失いそうなら、`the size of the connection pool` のように of で後ろに回すこともできる。
:::
