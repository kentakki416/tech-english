---
key: noun-phrases.noun-groups
title: 名詞のかたまりを 1 つとして読む
summary: 冠詞・数・形容詞・名詞が並んだ「名詞のかたまり」は、まとめて 1 つのものを指す。かたまりの中心は最後の名詞で、前の語はそれを説明している。
kind: read
minutes: 9
status: published
examples:
  - id: new-access-token
    source: api_reference
    context_ja: 認証の API の説明
    en: "Returns [[a new access token]] and [[its expiry time]]."
    ja: "新しいアクセストークンと、その有効期限を返す。"
  - id: default-request-timeout
    source: docs
    context_ja: 設定の一覧
    en: "[[The default request timeout]] is 30 seconds."
    ja: "リクエストのタイムアウトの既定値は 30 秒。"
  - id: user-email
    source: error_message
    en: "Error: [[The user's email address]] is not verified."
    ja: "エラー：ユーザーのメールアドレスが確認されていない。"
  - id: two-helper-functions
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[These two helper functions]] look almost the same. Can we merge them?"
    ja: "この 2 つの補助の関数は、ほとんど同じに見えます。1 つにまとめられますか。"
  - id: loaded-config-files
    source: log
    en: "INFO Loaded [[3 config files]] from /etc/app"
    ja: "情報：/etc/app から設定ファイルを 3 つ読み込んだ。"
figures:
  - id: noun-group-structure
    kind: sentence_diagram
    sentence: "The server issues a new access token."
    segments:
      - { text: "The server", role: subject, label_ja: "主語" }
      - { text: "issues", role: verb, label_ja: "動詞（発行する）" }
      - { text: "a", role: determiner, label_ja: "冠詞（ある 1 つの）" }
      - { text: "new", role: modifier, label_ja: "どんな" }
      - { text: "access", role: modifier, label_ja: "何の" }
      - { text: "token", role: head, label_ja: "中心の名詞" }
    caption_ja: "a new access token で 1 つのかたまり。中心は最後の token で、前の語はどれも token を説明している。"
exercises:
  - key: head-noun
    type: choice
    source: changelog
    prompt_ja: "主語のかたまり The new error messages の中心の名詞はどれですか。"
    sentence: "The new error messages in the admin panel are easier to read."
    choices: ["messages", "new", "error", "panel"]
    answer: 0
    hint_ja: "かたまりの中の語を 1 つずつ見て、「どんな」「何の」を説明している語を外していく。残った語が、動詞 `are` の形と合うかも確かめる。"
    explanation_ja: "名詞のかたまりの中心は最後の名詞なので messages。error は「何のメッセージか」、new は「どんなメッセージか」を説明している。動詞が複数に合わせた are なのも、中心が messages（複数）だから。panel は in the admin panel（管理画面の）という飾りの中の名詞。"
    mistake_ja: "名詞が 2 つ並ぶと、前の error を中心と読んで「新しいエラー」と取りやすい。名詞が並んだら、最後の名詞が中心で、前の名詞はその説明。"
  - key: its-data
    type: choice
    source: code_comment
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The plugin stores ____ data in a local folder."
    choices: ["it's", "it", "its", "it is"]
    answer: 2
    hint_ja: "空所の後ろの `data` が誰（何）の持ち物かを考える。この節の最後の見出しの箇条書きと「気をつけること」を見直し、空所に入れた語を短くする前の形に戻して意味が通るかを確かめる。"
    explanation_ja: "「プラグインの（持っている）データ」なので、持ち主を表す its（その）を data の前に置く。it's は it is か it has を短くした形で、名詞の前には置けない。it と it is も、名詞 data の前に置くと文にならない。"
    mistake_ja: "its と it's の取り違えは、英語を母語とする人もよく書いてしまう有名な誤り。アポストロフィの付いた it's は「it is」の短い形で、持ち主の意味は無い。"
  - key: default-connection-timeout
    type: reorder
    source: docs
    prompt_ja: "「接続のタイムアウトの既定値は 10 秒です。」という意味になるように並べ替えてください。"
    tokens: ["timeout", "10", "The", "seconds", "default", "is", "connection"]
    answers:
      - ["The", "default", "connection", "timeout", "is", "10", "seconds"]
    hint_ja: "「名詞の前には、説明の語が積み重なる」の表の順に、主語のかたまりの語を積む。かたまりを組んでから、動詞と「何秒か」を後ろに続ける。"
    explanation_ja: "主語のかたまりは The default connection timeout（既定の、接続のタイムアウト）。冠詞 The → どんな default → 何の connection → 中心の timeout の順に積む。その後ろに is 10 seconds が続く。"
    mistake_ja: "日本語の「既定値」につられて default を timeout の後ろに置きたくなるが、英語では説明の語を中心の名詞の前に積む。中心の timeout は、かたまりの最後に来る。"
  - key: results-are-available
    type: fill_blank
    source: docs
    context_ja: CI の使い方の説明
    prompt_ja: "空所に入る be 動詞を、現在形で入れてください（1 語）。"
    sentence: "The test results for this branch ____ available in the CI logs."
    accepted: ["are"]
    hint_ja: "「かたまりの中心は、最後の名詞」を見直す。`for` で始まる飾りを外し、主語のかたまりの中心の名詞が 1 つか複数かで be 動詞の形を決める。"
    explanation_ja: "主語のかたまり The test results の中心は results（結果、複数）。test は「何の結果か」の説明、for this branch（このブランチの）は飾り。中心が複数なので be 動詞は are。"
    mistake_ja: "test や branch（単数）につられて is にしやすい。動詞の形は、かたまりの中心の名詞に合わせる。"
---

## 名詞の前には、説明の語が積み重なる

英語では、名詞の前に「どれ・いくつ・どんな・何の」を表す語が並ぶ。並び全体で 1 つのものを指すので、**名詞のかたまり** としてまとめて読む。

::figure{#noun-group-structure}

並ぶ順はおおむね決まっている。

| 順 | 役割 | 例 |
| --- | --- | --- |
| 1 | 冠詞や「どの」を表す語 | `a` / `the` / `this` / `its` / `every` |
| 2 | 数 | `two` / `three` |
| 3 | どんな（形容詞） | `new` / `default` / `old` |
| 4 | 何の（説明の名詞） | `access` / `request` / `config` |
| 5 | 中心の名詞 | `token` / `timeout` / `files` |

たとえば `the two new config files` は、the（その）→ two（2 つの）→ new（新しい）→ config（設定の）→ files（ファイル）の順。

::example{#new-access-token}

::example{#loaded-config-files}

## かたまりの中心は、最後の名詞

`The default request timeout` の中心は最後の `timeout`。前の `request` は「何のタイムアウトか」、`default` は「どんなタイムアウトか」を説明している。日本語にするときは、中心から先に決めると訳しやすい。

::example{#default-request-timeout}

動詞の形（`is` / `are`、-s の有無）は、この中心の名詞に合わせる。

::example{#two-helper-functions}

`These two helper functions` の中心は `functions`（複数）なので、動詞は `look`（-s なし）。名詞がいくつも重なる長い形は、後の章でくわしく扱う。

## 持ち主を表す形：'s と its

- 人や物の名前 + `'s` で「〜の」：`the user's email address`（ユーザーのメールアドレス）
- -s で終わる複数形は、アポストロフィだけを付ける：`the users' settings`（ユーザーたちの設定）
- `it` の「その」は `its`：`its expiry time`（その有効期限）
- 物の場合は `of` で書くことも多い：`the size of the file`（ファイルの大きさ）

::example{#user-email}

:::note{tone="pitfall"}
`its`（その）と `it's`（it is / it has の短い形）は別の語。`its` にはアポストロフィが付かない。コードのコメントやレビューで取り違えやすいので、`it's` を見たら「it is」に置き換えて意味が通るかを確かめる。
:::
