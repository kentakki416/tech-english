---
key: relative-adverbs.preposition-which
title: 前置詞 + which と why / how ── 前置詞と名詞を説明の最後に戻す
summary: the directory in which the logs are stored は、the directory where the logs are stored と同じ意味。前置詞 + which は、which に前の名詞を入れ、前置詞ごと説明の最後に戻して読む（the logs are stored in the directory）。the reason why（〜する理由）も、後ろに欠けの無い文が続く。
kind: read
minutes: 10
status: draft
examples:
  - id: directory-in-which
    source: docs
    en: "The directory [[in which the logs are stored]] is created on the first run."
    ja: "ログを保存するディレクトリは、最初の実行のときに作られる。"
  - id: project-for-which
    source: api_reference
    en: "Returns the project [[for which the key was issued]]."
    ja: "そのキーが発行されたプロジェクトを返す。"
  - id: order-in-which
    source: docs
    context_ja: ミドルウェアの説明
    en: "Middleware functions run in the order [[in which they are registered]]."
    ja: "ミドルウェアの関数は、登録された順に動く。"
  - id: rate-at-which
    source: docs
    context_ja: 送信の設定の説明
    en: "This setting limits the rate [[at which requests are sent]]."
    ja: "この設定は、リクエストを送る頻度に上限を設ける。"
  - id: reason-why
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Could you explain the reason [[why this check is needed]]?"
    ja: "このチェックが要る理由を説明してもらえますか。"
  - id: thats-why
    source: chat
    context_ja: チャットでの不具合の調べ
    en: "The cache was out of date. That's [[why]] the tests passed locally."
    ja: "キャッシュが古かった。だからローカルではテストが通った。"
figures:
  - id: for-which-structure
    kind: sentence_diagram
    sentence: "Returns the project for which the key was issued."
    segments:
      - { text: "Returns", role: verb, label_ja: "文の本体の動詞" }
      - { text: "the project", role: object, label_ja: "何を（説明される名詞）" }
      - { text: "for which", role: connector, label_ja: "前置詞 + which（for the project）" }
      - { text: "the key was issued", role: modifier, label_ja: "説明（それだけで文になる）" }
    caption_ja: "which に前の the project を入れ、for the project を説明の最後に戻すと、the key was issued for the project（キーがそのプロジェクトのために発行された）になる。"
exercises:
  - key: table-in-which
    type: choice
    source: docs
    context_ja: 集計の仕組みの説明
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The table ____ the results are saved is created automatically."
    choices: ["which", "in that", "what", "in which"]
    answer: 3
    hint_ja: "空所の後ろの `the results are saved` に欠けがあるかを見る。そのうえで、前置詞の後ろに置ける語を、本文の注意書きで確かめる。"
    explanation_ja: "空所の後ろの the results are saved（結果が保存される）は欠けの無い文で、欠けているのは「どこに」。in which（その表の中に）でつなぎ、戻すと the results are saved in the table になる。The table in which the results are saved で「結果を保存する表」。「in that」は、名詞の後ろで説明を始める形としては使えない（前置詞の後ろに、名詞を説明する that は置かない）。「which」だけでは、the results are saved に which の入る場所が無い。「what」は前に名詞を置かずに使う語。"
    mistake_ja: "第 10 章で that と which をほぼ同じに使えたので、in which を in that にしてもよいと思いやすい。前置詞の後ろには which を置き、名詞を説明する that は置かない。"
  - key: reason-why-job
    type: choice
    source: chat
    context_ja: チャットでの障害の報告
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Nobody knows the reason ____ the job stopped."
    choices: ["where", "why", "which", "what"]
    answer: 1
    hint_ja: "空所の前の名詞が何を表すかと、後ろの `the job stopped` に欠けがあるかの 2 つを見る。「why と how：『理由』と『やり方』の説明」を確かめる。"
    explanation_ja: "後ろの the job stopped（ジョブが止まった）は欠けの無い文で、前の the reason（理由）を説明するので why。the reason why the job stopped で「ジョブが止まった理由」。why は for which（そのために）と同じ働き。「which」は説明の中に主語か「何を」が欠けているときの語で、the job stopped には which の入る場所が無い。「where」は場所・場合の名詞の後ろに使う。「what」は前に名詞を置かずに使う語。"
    mistake_ja: "物の名詞の後ろだからと which を選びやすい。the job stopped は欠けの無い文で、which を入れる場所が無い。理由の名詞の後ろに欠けの無い文が続くなら why。"
  - key: proxy-to-which
    type: fill_blank
    source: docs
    context_ja: プロキシの設定の説明
    prompt_ja: "「リクエストの転送先のプロキシの URL を設定してください。」という意味になるように、空所に 1 語（前置詞）を入れてください。"
    sentence: "Set the URL of the proxy ____ which requests are forwarded."
    accepted: ["to"]
    hint_ja: "「in which は、where と同じ働き」の手順のとおり、`which` に前の名詞を入れ、前置詞ごと `requests are forwarded` の後ろに戻した文を考える。リクエストがその名詞に対してどう動くかを見る。"
    explanation_ja: "which に前の the proxy を入れて戻すと、requests are forwarded to the proxy（リクエストがそのプロキシへ転送される）。forward（転送する）の行き先は to で表す。the proxy to which requests are forwarded で「リクエストの転送先のプロキシ」。through を入れた the proxy through which requests are forwarded（そのプロキシを経由して転送される）も英語として成り立つが、プロキシは経由する所になり、転送先ではなくなる。この問いは「転送先」なので to。"
    mistake_ja: "「プロキシで転送される」と読んで by や at を入れやすい。前置詞は戻した文で決まり、転送の行き先なら to。"
  - key: hooks-in-order
    type: reorder
    source: api_reference
    prompt_ja: "「フックは、登録された順に動く。」という意味になるように並べ替えてください。"
    tokens: ["in", "run", "the", "registered.", "Hooks", "which", "they", "order", "in", "are"]
    answers:
      - ["Hooks", "run", "in", "the", "order", "in", "which", "they", "are", "registered."]
    hint_ja: "大文字の語から文の本体（主語と動詞）を組み、「順に」に当たるかたまりを続ける。その名詞の後ろに、前置詞 + `which` の説明を置く。ピリオドの付いた語が文の最後になる。"
    explanation_ja: "文の本体は Hooks run in the order（フックはその順に動く）。the order の後ろに in which they are registered（それらが登録される）を置く。戻すと they are registered in the order で、「登録された順」。Hooks are registered in the order in which they run. のように動詞を入れ替えると「フックは動く順に登録される」となり、問いの日本語と合わない（この語では、ピリオドの付いた registered. が最後に来ないので組めない）。"
    mistake_ja: "in が 2 つあるので、1 つを which の後ろに置いて which in they ... としやすい。前置詞は which の前に置き、in which をひとまとまりにする。"
---

## in which は、where と同じ働き

::example{#directory-in-which}

11-1 の `The directory where the logs are stored ...` と同じ意味。`which` は前の `The directory` を指し、`in which` は「そのディレクトリの中に」。後ろの `the logs are stored` は、11-1 と同じく欠けの無い文。

読むときは、前置詞と前の名詞を **説明の最後に戻す**。

1. 名詞の後ろの「前置詞 + `which`」を見つける
2. `which` に前の名詞を入れる（`in which` → `in the directory`）
3. それを説明の最後に戻す（`the logs are stored in the directory`）
4. 戻した文を前の名詞につなぐ（「ログがそのディレクトリに保存される」→「ログを保存するディレクトリ」）

::figure{#for-which-structure}

::example{#project-for-which}

## 前置詞は、戻した文の語の組み合わせで決まる

どの前置詞を使うかは、戻した文で決まる。7-3 で読んだように、動詞・名詞と前置詞の組み合わせは決まっていることが多い。

| 前置詞 + which | 戻した文 |
| --- | --- |
| `the project for which the key was issued` | `the key was issued for the project` |
| `the order in which they are registered` | `they are registered in the order` |
| `the rate at which requests are sent` | `requests are sent at the rate` |

::example{#order-in-which}

::example{#rate-at-which}

`the order`（順）・`the rate`（速さ・頻度）は場所ではないので、`where` に言い換えられない。`where` にできるのは、`in which` などが「そこで・その中で・その場合に」を表すときだけ。

:::note{tone="pitfall"}
前置詞の後ろには、名詞を説明する `that` を置かない。`the directory in that the logs are stored` とは書かず、`in which` にする。前置詞 + `which` の `which` も省けない（省くときは、11-3 のように前置詞を後ろに残す）。
:::

## why と how：「理由」と「やり方」の説明

`the reason why ...` は「〜する理由」。`why` は `for which`（そのために）と同じ働きで、後ろには欠けの無い文が続く。

::example{#reason-why}

`why` は省かれることも多い（`the reason this check is needed`）。前の `the reason` を書かずに `That's why ...`（それが理由だ → だから〜）と使う形も、チャットやレビューに多い。`That` は前の文で言ったことを指す。

::example{#thats-why}

「やり方・仕組み」は、`the way` + 文か、`how` + 文で書く（`the way the cache is updated`・`how the cache is updated`。どちらも「キャッシュの更新のされ方」）。`the way how ...` とは書かない。名詞を置かない `how` のほかの使い方（`Learn how ...`）は、後の章で扱う。
