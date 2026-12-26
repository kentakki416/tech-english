---
key: passive-voice.tenses-and-modals
title: 時制と助動詞の付いた受動態
summary: 受動態の時制や「できる・しなければならない」は、be 動詞とその前の語が表す。was rejected（拒否された）、will be removed（削除される予定）、has been deprecated（非推奨になった）、can be configured（設定できる）のように読み分ける。
kind: read
minutes: 9
status: published
examples:
  - id: upload-was-rejected
    source: error_message
    en: "Error: The upload [[was rejected]] because the file is larger than 10 MB."
    ja: "エラー：ファイルが 10 MB より大きいため、アップロードは拒否された。"
  - id: will-be-removed
    source: changelog
    context_ja: リリースノートの「今後の変更」の項目
    en: "The `--legacy` flag [[will be removed]] in the next major version."
    ja: "`--legacy` フラグは、次のメジャーバージョンで削除される。"
  - id: has-been-deprecated
    source: api_reference
    en: "This method [[has been deprecated]] since v4.0. Use `fetchAll()` instead."
    ja: "このメソッドは v4.0 から非推奨になっている。代わりに `fetchAll()` を使ってください。"
  - id: being-processed
    source: cli
    context_ja: エクスポートのコマンドの出力
    en: "Your export [[is being processed]]. This may take a few minutes."
    ja: "エクスポートを処理しているところです。数分かかることがあります。"
  - id: can-be-configured
    source: docs
    en: "The cache size [[can be configured]] with the `CACHE_SIZE` environment variable."
    ja: "キャッシュの大きさは、環境変数 `CACHE_SIZE` で設定できる。"
  - id: cannot-be-undone
    source: docs
    context_ja: 削除の手順の注意書き
    en: "Deleting a project [[cannot be undone]]."
    ja: "プロジェクトの削除は元に戻せない。"
figures:
  - id: modal-passive
    kind: sentence_diagram
    sentence: "The old endpoint will be removed in the next major version."
    segments:
      - { text: "The old endpoint", role: subject, label_ja: "主語（される側）" }
      - { text: "will", role: modal, label_ja: "助動詞（これから）" }
      - { text: "be", role: be, label_ja: "be 動詞（原形）" }
      - { text: "removed", role: past_participle, label_ja: "過去分詞（形は変わらない）" }
      - { text: "in the next major version", role: modifier, label_ja: "飾り（いつ）" }
    caption_ja: "時制や助動詞は be の前に付く。助動詞の後ろの be は原形のまま、過去分詞の removed も形が変わらない。"
exercises:
  - key: must-be-validated
    type: choice
    source: code_comment
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "This value ____ before the request is sent."
    choices: ["must validate", "must validated", "must be validated", "must be validating"]
    answer: 2
    hint_ja: "値が検証「する」側か「される」側かを先に決める。そのうえで「助動詞 + be + 過去分詞」で、`must` の後ろに続く語の順を確かめる。"
    explanation_ja: "値（value）は何かを検証する側ではなく、検証される側なので、助動詞 + be + 過去分詞の must be validated（検証されなければならない）にする。must validate は「値が何かを検証しなければならない」という能動態。must validated は、助動詞の後ろに原形が無いので文の形にならない。must be validating は「値が検証している最中でなければならない」という意味になる。"
    mistake_ja: "日本語の「検証しなければならない」につられて must validate を選びやすい。日本語では主語を書かずに言えるが、英語の主語は This value なので、値が「される」側の形にする。"
  - key: keys-will-be-revoked
    type: choice
    source: docs
    context_ja: 移行の案内
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The old API keys will be revoked on March 1."
    choices:
      - "古い API キーは、3 月 1 日に無効にされた（もう終わったこと）"
      - "古い API キーは、3 月 1 日に無効にされる（これからの予定）"
      - "古い API キーが、3 月 1 日にほかのキーを無効にする"
      - "古い API キーは、3 月 1 日までは無効にできない"
    answer: 1
    hint_ja: "`revoked` の形だけで時を決めず、その前の 2 語が何を表すかを「時制と助動詞は、be の側に付く」の表で確かめる。主語のキーが「する」側か「される」側かも考える。"
    explanation_ja: "will be + 過去分詞は「これから〜される」。revoke は「（権限や鍵を）取り消す・無効にする」で、古い API キーは無効に「される」側。「無効にされた」は過去（were revoked）の意味、「ほかのキーを無効にする」は能動態（The old keys will revoke ...）の意味、「3 月 1 日までは無効にできない」は cannot be revoked until ... の意味になる。"
    mistake_ja: "revoked が -ed の形なので、過去のことだと思って「無効にされた（もう終わったこと）」を選びやすい。時制は過去分詞ではなく、その前の will be が決める。"
  - key: overridden-by-env
    type: reorder
    source: docs
    prompt_ja: "「この設定は、環境変数で上書きできる。」という意味になるように並べ替えてください。"
    tokens: ["variable", "overridden", "This", "be", "an", "can", "by", "setting", "environment"]
    answers:
      - ["This", "setting", "can", "be", "overridden", "by", "an", "environment", "variable"]
    hint_ja: "上書きされる側を主語にし、図の `The old endpoint will be removed ...` と同じ順に、助動詞・be・過去分詞を並べる。「環境変数で」に当たるかたまりは、その後で置き場所を考える。"
    explanation_ja: "上書きされる側の This setting を主語にし、助動詞 can → be → 過去分詞 overridden（override の過去分詞）の順に並べる。by an environment variable（環境変数によって）は最後に置く。"
    mistake_ja: "can と be の順を逆にして be can としたり、can overridden be のように be を後ろに回したりしやすい。助動詞の受動態はいつも「助動詞 → be → 過去分詞」の順。"
  - key: file-was-deleted
    type: fill_blank
    source: issue
    context_ja: Issue の不具合の報告
    prompt_ja: "（ ）の動詞を受動態の正しい形にして、空所に入れてください（2 語）。"
    sentence: "The file ____ (delete) yesterday by the cleanup job, but it still appears in the list."
    accepted: ["was deleted", "got deleted"]
    hint_ja: "`yesterday` が表す時を先に確かめ、「過去・これから・今もその状態」の例文から、その時に合う形を選ぶ。主語の `The file` が 1 つか複数かで be 動詞の形を決める。"
    explanation_ja: "ファイルは消される側で、yesterday（昨日）とあるので過去の受動態 was deleted（消された）。Issue のようなくだけた文では got deleted も同じ意味で使える（get + 過去分詞は、この節の「過去・これから・今もその状態」のポイント）。"
    mistake_ja: "「消された」を「もう消されている」と考えて has been deleted と書きやすいが、yesterday のような過去のはっきりした時を表す語とは、has been（現在完了）は一緒に使わない。"
---

## 時制と助動詞は、be の側に付く

受動態の過去分詞は、いつも同じ形のまま。時制（今か・過去か・これからか）や「できる・しなければならない」は、**be 動詞とその前の語** が表す。

::figure{#modal-passive}

| 形 | 例 | 意味 |
| --- | --- | --- |
| is / are + 過去分詞 | `is called` | 呼ばれる（いつもそうなる） |
| was / were + 過去分詞 | `was rejected` | 拒否された（過去） |
| will be + 過去分詞 | `will be removed` | 削除される（これから） |
| has / have been + 過去分詞 | `has been deprecated` | 非推奨になった（今もその状態） |
| is / are being + 過去分詞 | `is being processed` | 処理されている途中 |
| 助動詞 + be + 過去分詞 | `can be configured` | 設定できる |

## 過去・これから・今もその状態

::example{#upload-was-rejected}

::example{#will-be-removed}

::example{#has-been-deprecated}

`has been` + 過去分詞は「〜された（その結果、今もそうなっている）」。リリースノートや API のリファレンスでよく見る。

:::note{tone="tip"}
Issue・チャット・PR のレビューのようなくだけた文では、be の代わりに get を使う受動態もある。`The callback gets called twice.`（コールバックが 2 回呼ばれる）、`My PR got merged.`（自分の PR がマージされた）。意味はほぼ同じで、「何かが起きて、そうなった」という変化が強く出る。
:::

## 処理の途中：is being + 過去分詞

`is being processed` は「今まさに処理されている途中」。ジョブやエクスポートの状態を伝えるメッセージに多い。

::example{#being-processed}

## 助動詞 + be + 過去分詞

`can be configured` は直訳すると「設定されることができる」で、自然な日本語では「設定できる」。主語は設定される側（オプション・値）で、設定する人は書かない。

| 形 | 意味 | 例 |
| --- | --- | --- |
| can be + 過去分詞 | 〜できる | `can be configured`（設定できる） |
| must be + 過去分詞 | 〜しなければならない | `must be set`（設定しなければならない） |
| should be + 過去分詞 | 〜したほうがよい | `should be avoided`（避けたほうがよい） |
| cannot be + 過去分詞 | 〜できない | `cannot be undone`（元に戻せない） |

::example{#can-be-configured}

::example{#cannot-be-undone}

:::note{tone="pitfall"}
否定の `not` は be 動詞の後ろ（`is not supported`）か、助動詞の後ろ（`should not be used`。`can` と `not` は 1 語の `cannot` につなげて `cannot be undone`）に入る。短い `not` を見落とすと、意味が反対になる。警告や注意書きでは特に気を付ける。
:::
