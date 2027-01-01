---
key: conditions.unless
title: unless ── ふつうはそうなる、例外のときだけならない
summary: A unless B は「B でない限り A」。ふつうは A で、B のときだけ A にならない。本体に not があると「B のときだけ A」になる。どの場合に動き、どの場合に動かないかを、2 行の表に直して読む。
kind: read
minutes: 8
status: published
examples:
  - id: cache-unless-no-store
    source: api_reference
    context_ja: キャッシュの説明
    en: "Responses are cached for five minutes [[unless the request sets `Cache-Control: no-store`]]."
    ja: "リクエストが `Cache-Control: no-store` を指定していない限り、レスポンスは 5 分間キャッシュされる。"
  - id: does-not-start-unless
    source: docs
    context_ja: ワーカーの起動の説明
    en: "The worker does not start [[unless `QUEUE_URL` is set]]."
    ja: "`QUEUE_URL` が設定されていない限り、ワーカーは起動しない。"
  - id: do-not-run-unless
    source: code_comment
    context_ja: スクリプトの先頭のコメント
    code: "# Do not run this script in production unless you have a recent backup.\npsql \"$DATABASE_URL\" -f cleanup.sql"
    en: "Do not run this script in production [[unless you have a recent backup]]."
    ja: "新しいバックアップが無い限り、このスクリプトを本番で動かさないこと。"
  - id: theme-unless-chosen
    source: changelog
    en: "The app now follows the system's dark mode setting [[unless you have chosen a theme yourself]]."
    ja: "自分でテーマを選んでいない限り、アプリはシステムのダークモードの設定に従うようになった。"
  - id: unless-otherwise-specified
    source: api_reference
    context_ja: API リファレンスの冒頭
    en: "[[Unless otherwise specified]], all timestamps are in UTC."
    ja: "特に指定が無ければ、時刻はすべて UTC で表す。"
figures:
  - id: does-not-start-structure
    kind: sentence_diagram
    sentence: "The worker does not start unless QUEUE_URL is set."
    segments:
      - { text: "The worker", role: subject, label_ja: "主語" }
      - { text: "does not start", role: verb, label_ja: "本体（起動しない。ふつうはこちら）" }
      - { text: "unless", role: connector, label_ja: "〜でない限り" }
      - { text: "QUEUE_URL is set", role: modifier, label_ja: "例外（設定されている）" }
    caption_ja: "本体は「起動しない」で、unless の後ろは例外。QUEUE_URL が設定されているときだけ「起動しない」が成り立たず、ワーカーは起動する。"
exercises:
  - key: sync-unless-signed-in
    type: choice
    source: docs
    context_ja: ファイルの同期の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The app does not sync your files unless you are signed in."
    choices:
      - "サインインしていないときだけ、アプリはファイルを同期する"
      - "サインインしているかどうかに関係なく、アプリはファイルを同期しない"
      - "サインインしているときだけ、アプリはファイルを同期する"
      - "サインインしていなくても、アプリはファイルを同期する"
    answer: 2
    hint_ja: "本体に not があるので、「本体に not があると『B のときだけ』」の表と同じように、ふつうの場合と例外の場合の 2 行に分けて考える。"
    explanation_ja: "本体は does not sync（同期しない）で、ふつうはこちら。unless の後ろの you are signed in（サインインしている）が例外で、そのときだけ「同期しない」が成り立たない。つまり、サインインしているときだけ同期する。「サインインしていないときだけ」は、unless を if と読んで、ふつうの場合と例外を入れ替えたもの。「関係なく同期しない」は、unless の後ろの例外を読み落としたもの。「サインインしていなくても同期する」は、本体の not を読み落としたもの。"
    mistake_ja: "「〜でない限り〜しない」と訳したところで、not が 2 つあるように感じて、どちらの場合に同期するのかを見失いやすい。unless の文は、先に「ふつうは同期しない・サインインしているときは例外」の 2 行に直す。"
  - key: json-unless-xml
    type: fill_blank
    source: api_reference
    context_ja: レスポンスの形式の説明
    prompt_ja: "「`format=xml` を指定しない限り、API は JSON を返す。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The API returns JSON ____ you set `format=xml`."
    accepted: ["unless"]
    hint_ja: "「unless の後ろは『例外』」で、ふつうの場合と例外の場合を確かめる。空所の後ろに not が無いまま、日本語の「〜しない限り」を表す 1 語を考える。"
    explanation_ja: "ふつうは JSON を返し、format=xml を指定したときだけ例外になる（XML を返す）。例外を後ろに書く 1 語は unless（〜でない限り）。if を入れると「format=xml を指定したら JSON を返す」になり、意味が逆になる。"
    mistake_ja: "日本語の「指定しない限り」の「しない」につられて、if you do not set と書くつもりで if を入れやすい。空所の後ろに not が無いので、if では意味が逆になる。"
  - key: button-admin-only
    type: reorder
    source: docs
    context_ja: 管理画面の説明
    prompt_ja: "「ユーザーが管理者のときだけ、このボタンは表示される。」という意味になるように並べ替えてください。"
    tokens: ["doesn't", "The", "unless", "button", "an", "the", "appear", "admin.", "is", "user"]
    answers:
      - ["The", "button", "doesn't", "appear", "unless", "the", "user", "is", "an", "admin."]
    hint_ja: "「〜のときだけ」を、「本体に not があると『B のときだけ』」の形で書く。ふつうの場合（管理者でない）にボタンがどうなるかを本体にする。"
    explanation_ja: "「管理者のときだけ表示される」は、ふつうは表示されず、管理者のときだけ例外として表示されるということ。本体を The button doesn't appear（ボタンは表示されない）にし、例外を unless the user is an admin（ユーザーが管理者でない限り）で後ろに付ける。"
    mistake_ja: "日本語の「表示される」につられて、本体を肯定のまま組もうとしやすい。語に doesn't があるので、本体は「表示されない」で、「管理者のとき」は unless の後ろの例外になる。"
  - key: unless-otherwise-noted
    type: choice
    source: docs
    context_ja: ガイドの冒頭の注意
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Unless otherwise noted, all sizes in this guide are in bytes."
    choices:
      - "特に断りが無ければ、このガイドのサイズはバイトで表す"
      - "断りが書かれている所だけ、このガイドのサイズをバイトで表す"
      - "このガイドのサイズは、断りがあってもすべてバイトで表す"
      - "特に注意が要る所を除いて、このガイドのサイズはバイトで表す"
    answer: 0
    hint_ja: "「unless otherwise specified ── 『特に指定が無ければ』」の specified を noted に替えた形。本体の決まりがふつうで、どんな所が例外になるかを考える。"
    explanation_ja: "Unless otherwise noted は「特に（ほかのように）断りが無ければ」。本体の all sizes are in bytes（サイズはすべてバイト）がガイド全体の既定の決まりで、別の単位だと断ってある所だけが例外。「断りが書かれている所だけ」は、ふつうの場合と例外を入れ替えたもの。「断りがあってもすべて」は、例外を読み落としたもの。「注意が要る所を除いて」は、noted を「注意する」と読んだもので、noted はここでは「書き添えられた」。"
    mistake_ja: "unless の後ろに主語と動詞が無いので、何の例外か分からなくなりやすい。unless otherwise noted は「別のように書いていなければ」という決まった言い方で、本体がふつうの決まり。"
---

## unless の後ろは「例外」

4-3 で、`unless`（〜でない限り）を `if ... not` と同じ意味だと読んだ。`A unless B` は、**ふつうは A で、B のときだけ A にならない**。unless の後ろ（B）には、本体が成り立たない例外を書く。

::example{#cache-unless-no-store}

ふつうはキャッシュされ、リクエストが `no-store` を指定したときだけキャッシュされない。どの場合にどうなるかを 2 行の表にすると、読み違えにくい。

| 場合 | レスポンスは |
| --- | --- |
| `no-store` 無し（ふつう） | 5 分間キャッシュされる |
| `no-store` 有り（例外） | キャッシュされない |

::example{#theme-unless-chosen}

ふつうはシステムの設定に従い、自分でテーマを選んだ人だけが例外になる。unless のかたまりは、文の頭に置いてもよい。頭に置くときは、かたまりの終わりにカンマを打つ。

## 本体に not があると「B のときだけ」

本体が否定（`does not` / `do not` / `cannot`）のときは、「しない」がふつうで、B が例外として「する」側に回る。つまり、**B のときだけ A する**。

::figure{#does-not-start-structure}

::example{#does-not-start-unless}

| 場合 | ワーカーは |
| --- | --- |
| `QUEUE_URL` 無し（ふつう） | 起動しない |
| `QUEUE_URL` 有り（例外） | 起動する |

命令の `Do not A unless B.` も同じで、「B のときだけ A してよい」。

::example{#do-not-run-unless}

バックアップが無ければ動かさない。新しいバックアップがあるときだけ、本番で動かしてよい。

:::note{tone="pitfall"}
「〜でない限り〜しない」と訳すと、not が 2 つあるように感じて、どちらの場合に動くのかを見失いやすい。本体に not がある unless の文は、先に「B のときだけ A する」に言い換える。`The worker does not start unless QUEUE_URL is set.` は「QUEUE_URL が設定されているときだけ、ワーカーは起動する」。
:::

## unless otherwise specified ── 「特に指定が無ければ」

API リファレンスや仕様では、`unless otherwise specified` / `unless otherwise noted`（特に指定・断りが無ければ）で、全体に当てはまる既定の決まりを書く。本体がふつうの決まりで、個別に別のことが書かれた所だけが例外。

::example{#unless-otherwise-specified}

「時刻はすべて UTC」が既定で、ある項目の説明に別のタイムゾーンが書かれていれば、その項目はそちらに従う。`otherwise` は「ほかのように」で、unless の後ろの主語と be 動詞は省かれている（15-3 で、このように省いた条件をまとめて読む）。
