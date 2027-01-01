---
key: conditions.practice
title: 練習：どの場合に動くかを、2 行の表に直して読む
summary: if / unless / as long as / provided (that) / in case / otherwise と、主語を省いた条件が 1 つの説明に並んでも、「条件に当てはまる場合」と「当てはまらない場合」の 2 行の表に直せば、どちらで動くかを読み違えない。
kind: practice
minutes: 10
status: published
examples:
  - id: rate-limit-unless
    source: api_reference
    context_ja: レート制限の説明
    en: "Requests are limited to 100 per minute [[unless your plan includes a higher limit]]."
    ja: "プランにもっと高い上限が含まれていない限り、リクエストは 1 分に 100 回までに制限される。"
  - id: retry-as-long-as
    source: docs
    context_ja: クライアントのやり直しの説明
    en: "The client keeps retrying [[as long as the server returns `503`]]."
    ja: "サーバーが `503` を返している間は、クライアントはやり直し続ける。"
  - id: if-set-overrides
    source: api_reference
    context_ja: "`timeout` 引数の説明"
    en: "[[If set]], this value overrides the `TIMEOUT` environment variable."
    ja: "設定すると、この値が環境変数の `TIMEOUT` より優先される。"
  - id: pin-in-case
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Let's pin the versions [[in case a new release breaks the build]]."
    ja: "新しいリリースでビルドが壊れるといけないので、版を固定しておきましょう。"
  - id: v1-provided-otherwise
    source: changelog
    en: "The `v1` endpoints still work, [[provided]] you send the `X-Api-Version` header. [[Otherwise]], they return `410`."
    ja: "`X-Api-Version` のヘッダーを送れば、`v1` のエンドポイントはまだ動く。送らなければ `410` を返す。"
exercises:
  - key: logs-unless-long-term
    type: choice
    source: docs
    context_ja: ログの保存の説明
    prompt_ja: "ログが 30 日より長く残るのはどんなときですか。"
    sentence: "Logs are kept for 30 days unless you turn on long-term storage."
    choices:
      - "長期保存を有効にしていないとき"
      - "どんなときも、30 日より長くは残らない"
      - "長期保存を有効にするまでの間"
      - "長期保存を有効にしたとき"
    answer: 3
    hint_ja: "「手順：条件の文を 2 行の表に直す」のとおり、長期保存を有効にしていない場合と、有効にした場合の 2 行に分ける。"
    explanation_ja: "本体の Logs are kept for 30 days（ログは 30 日残す）がふつうで、unless の後ろの you turn on long-term storage（長期保存を有効にする）が例外。有効にしたときだけ「30 日」が当てはまらず、それより長く残る。「有効にしていないとき」は、ふつうの場合と例外を入れ替えたもの。「どんなときも」は、例外を読み落としたもの。「有効にするまでの間」は、unless を until（〜するまで）と読んだもの。"
    mistake_ja: "unless と until は形が似ていて、どちらも後ろに主語と動詞が続くので取り違えやすい。unless は「〜でない限り」で、後ろは例外の場合。"
  - key: cache-only-when-valid
    type: choice
    source: docs
    context_ja: キャッシュの説明
    prompt_ja: "この文と同じ意味になるものはどれですか。"
    sentence: "The cached value is returned only when the cache is valid."
    choices:
      - "The cached value is not returned unless the cache is valid."
      - "The cached value is returned unless the cache is valid."
      - "The cached value is returned in case the cache is valid."
      - "The cached value is not returned as long as the cache is valid."
    answer: 0
    hint_ja: "「条件の語の物差し」の表で、「B のときだけ」になる形を探す。"
    explanation_ja: "「not returned unless the cache is valid」は「キャッシュが有効でない限り返さない」で、有効なときだけ返す（15-1 の本体に not がある形）。「returned unless the cache is valid」は、有効なときだけ返さない（逆）。「returned in case the cache is valid」は「有効なときに備えて返す」で、条件にならない。「not returned as long as the cache is valid」は、有効な間は返さない（逆）。"
    mistake_ja: "only when（〜のときだけ）に not が無いので、not の無い returned unless を選びやすい。「B のときだけ A」は、本体に not を付けた「not A unless B」で書く。"
  - key: discount-provided
    type: fill_blank
    source: docs
    context_ja: 料金のページ
    prompt_ja: "（ ）の語を、「〜という条件で」という意味になる形にして空所に入れてください（1 語）。"
    sentence: "The discount applies, ____ (provide) the order is placed before Friday."
    accepted: ["provided", "providing"]
    hint_ja: "「provided (that) ── 『〜という条件で』」（15-2）の表で、provide から作る形を確かめる。空所の後ろに主語と動詞（the order is placed）が続くことも手がかり。"
    explanation_ja: "空所の後ろに主語 the order と動詞 is placed が続くので、条件の provided（〜という条件で）が入る。providing も同じ意味で使える。金曜より前に注文したときだけ、割引が当てはまる。provides にすると、文の動詞が 2 つ（applies と provides）になり、つながらない。"
    mistake_ja: "provide を文の動詞と見て provides にしやすい。provided / providing は、ここでは後ろの文を条件にする接続詞。"
  - key: sorted-unless-specified
    type: reorder
    source: api_reference
    context_ja: 一覧の API の説明
    prompt_ja: "「指定しなければ、結果は作成日の順に並べられる。」という意味になるように並べ替えてください。"
    tokens: ["are", "Unless", "results", "specified,", "by", "sorted", "date.", "creation"]
    answers:
      - ["Unless", "specified,", "results", "are", "sorted", "by", "creation", "date."]
    hint_ja: "15-3 の「主語と be 動詞を省いた条件」の表の形で、大文字で始まる語から条件を作り、カンマの付いた語で区切ってから本体を組む。"
    explanation_ja: "Unless specified,（指定しなければ）は Unless it is specified の it is を省いた形（15-3）。本体は results are sorted by creation date（結果は作成日で並べられる）。by creation date は並べ替えの基準。"
    mistake_ja: "日本語の「作成日の順に並べられる」につられて、creation date を sorted の前に置きやすい。英語では are sorted の後ろに by ~ で基準を付ける。"
  - key: commit-in-case
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "変更をコミットするのはどんなときですか。"
    sentence: "Commit your changes before you run the formatter on the whole project, in case it breaks something."
    choices:
      - "フォーマッターが何かを壊したときだけ、後でコミットする"
      - "フォーマッターが何かを壊したかを確かめてからコミットする"
      - "フォーマッターが何かを壊すかどうかに関係なく、かける前にコミットする"
      - "フォーマッターが何も壊さなかったときだけ、かける前にコミットする"
    answer: 2
    hint_ja: "「条件の語の物差し」の表で、in case の行の「A をするのは」を確かめる。"
    explanation_ja: "in case it breaks something は「何かを壊すといけないので」で、条件ではなく、今コミットしておく理由（15-2）。壊すかどうかに関係なく、フォーマッターをかける前にコミットしておく。「壊したときだけ」と「壊さなかったときだけ」は、in case を if と読んだもの。「確かめてから」は、before you run ... の順を逆にしたもの。"
    mistake_ja: "in case を if と読むと、壊れた後にコミットすることになり、元に戻せない。命令形の後ろの in case ... は、先にやっておくことの理由。"
---

## 条件の語の物差し

| 書かれている形 | A をするのは |
| --- | --- |
| `Do A if B.` | B のとき |
| `Do A unless B.` | B でないとき |
| `Do not A unless B.` | B のときだけ |
| `Do A only when B.` | B のときだけ（`Do not A unless B.` と同じ） |
| `A as long as B` | B の間・B を満たす限り |
| `A provided (that) B` | B を満たすとき |
| `Do A in case B.` | 今（B に備えて） |

## 手順：条件の文を 2 行の表に直す

1. 条件の語（if / unless / as long as / provided / in case / otherwise）を見つけ、本体と条件に分ける
2. 主語と be 動詞が省かれていたら、何についての条件かを補う（15-3）
3. 「条件に当てはまる場合」と「当てはまらない場合」の 2 行の表にして、それぞれで本体がどうなるかを書く。in case は表にせず、今やることと読む
4. 本体に not があるときと unless のときは、表を作ってから日本語にする

::example{#rate-limit-unless}

| 場合 | 1 分のリクエストは |
| --- | --- |
| プランに高い上限が無い | 100 回まで |
| プランに高い上限が有る | その上限まで |

::example{#retry-as-long-as}

`503` が返っている間はやり直し続け、ほかの応答（成功など）が返ったらやめる。

::example{#if-set-overrides}

何を設定するのかは、説明している `timeout` 引数（15-3）。設定しなければ、環境変数の `TIMEOUT` が使われる。

::example{#pin-in-case}

壊れるかどうかに関係なく、今のうちに版を固定しておく（15-2）。

## 1 つの説明に、条件と otherwise が並ぶ

::example{#v1-provided-otherwise}

`provided` の後ろに主語 `you` と動詞 `send` が続くので、条件（15-2）。`Otherwise` は、その条件（ヘッダーを送る）に当てはまらない場合（15-3）。

| 場合 | `v1` のエンドポイントは |
| --- | --- |
| ヘッダーを送る | 動く |
| ヘッダーを送らない | `410` を返す |
