---
key: gerunds.practice
title: 練習：-ing を見たら、直前を確かめてくくる
summary: -ing を見たら、直前の語で働きを決め、「〜すること」や名詞の説明のかたまりをくくってから、文の動詞を探す。動詞の後ろの -ing と to の書き分けも含めて、この章のまとめの練習をする。
kind: practice
minutes: 10
status: published
examples:
  - id: tests-in-parallel
    source: docs
    context_ja: CI の設定の説明
    en: "[[Running the tests in parallel]] cuts the build time in half."
    ja: "テストを並列で動かすと、ビルドの時間が半分になる。"
  - id: tests-running-in-parallel
    source: docs
    context_ja: CI の設定の説明
    en: "The tests [[running in parallel]] share one database."
    ja: "並列で動くテストは、1 つのデータベースを共有する。"
  - id: keeps-retrying
    source: log
    en: "WARN The client keeps [[retrying]] because the server [[is returning]] 503"
    ja: "警告：サーバーが 503 を返しているので、クライアントがやり直し続けている"
  - id: by-caching-instead-of
    source: pull_request
    context_ja: PR の説明
    en: "This PR speeds up the search [[by caching the results]] [[instead of querying the database]] each time."
    ja: "この PR は、毎回データベースに問い合わせる代わりに、結果をキャッシュすることで、検索を速くする。"
exercises:
  - key: recommend-keeping
    type: choice
    source: docs
    context_ja: 設定の説明
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "We recommend ____ the default settings unless you have a specific reason."
    choices: ["to keep", "keep", "keeping", "kept"]
    answer: 2
    hint_ja: "空所の前の `recommend` の後ろに、動詞をどの形で続けるかを「動詞の後ろは -ing か to か」の表で確かめる。"
    explanation_ja: "recommend は、後ろに -ing を続けて「〜することを勧める」。We recommend keeping the default settings で「既定の設定のままにしておくことを勧める」。unless は「〜でない限り」（4-3）。「to keep」は need / plan のように to を続ける動詞の形で、recommend の後ろには続けない（recommend to keep と書かれた文を見かけることはあるが、文書では -ing か、recommend that you keep の形が基本）。「keep」（原形）と「kept」（過去形・過去分詞）は、動詞の後ろに「何を」として置けない。"
    mistake_ja: "日本語の「〜するように勧める」から、to keep を選びやすい。recommend の後ろに直接動詞を続けるときは -ing。"
  - key: stop-calling
    type: fill_blank
    source: changelog
    context_ja: 古い API の終わりの知らせ
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "The old endpoint will be removed in v3, so stop ____ (call) it."
    accepted: ["calling"]
    hint_ja: "`stop` の後ろが -ing か to かで、意味が変わる（13-1）。古いエンドポイントが消えるので、呼ぶことをどうしてほしいのかを考える。"
    explanation_ja: "古いエンドポイントは v3 で消えるので、「呼ぶのをやめて」と伝えている。stop + -ing で「〜するのをやめる」なので calling。stop to call にすると「呼ぶために（手を）止める」という目的の to になり、意味が合わない。"
    mistake_ja: "to call と書くと、「呼ぶために止まる」になってしまう。stop の後ろで「〜するのをやめる」は -ing。"
  - key: try-restarting
    type: reorder
    source: docs
    context_ja: 困ったときの手引き
    prompt_ja: "「キャッシュを消す代わりに、試しにサーバーを再起動してみてください。」という意味になるように並べ替えてください。"
    tokens: ["clearing", "Try", "of", "the", "restarting", "instead", "server", "the", "cache."]
    answers:
      - ["Try", "restarting", "the", "server", "instead", "of", "clearing", "the", "cache."]
    hint_ja: "「試しに〜してみる」を try でどう書くかは、13-1 の「try と stop は、-ing と to で意味が変わる」で確かめる。「〜する代わりに」は 13-2 の前置詞 + -ing で、文の後ろに付ける。"
    explanation_ja: "Try restarting the server（試しにサーバーを再起動してみる）で文を作り、instead of clearing the cache（キャッシュを消す代わりに）を後ろに付ける。try + -ing は「試しに〜してみる」。instead of は前置詞なので、後ろの動詞は -ing の clearing。"
    mistake_ja: "restarting と clearing のどちらを Try の後ろに置くかで迷いやすい。してみてほしいのは再起動で、キャッシュを消すのは代わりにしないこと。"
  - key: release-goal
    type: choice
    source: pull_request
    context_ja: リリースの PR の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The main goal of this release is reducing the startup time."
    choices:
      - "このリリースの一番の目的は、起動の時間を短くすることだ"
      - "このリリースの一番の目的が、今、起動の時間を短くしている"
      - "このリリースは今、起動の時間を短くしているところだ"
      - "このリリースの一番の目的は、短くなった起動の時間だ"
    answer: 0
    hint_ja: "主語の中心の名詞が、reducing の動作（短くする）をするかを確かめる。13-3 の「be 動詞の後ろの -ing」で読み方を決める。"
    explanation_ja: "主語の中心は goal（目的）で、目的が起動の時間を短くするのではない。だから is reducing は進行形ではなく、「主語 ＝ -ing のかたまり」の形で、reducing the startup time は「起動の時間を短くすること」。「今、起動の時間を短くしている」は進行形と読んだもの。「このリリースは今…短くしているところだ」は、is のすぐ前の release を主語と取り違え、進行形で読んだもの。「短くなった起動の時間」は、reducing を過去分詞のように「〜された」と読んだもの。"
    mistake_ja: "be 動詞の後ろの -ing なので、進行形と決めて読みやすい。主語が目的・手順のようなことがらで、その -ing の動作をしないなら「〜すること」。"
---

## 手順：-ing の働きを決めて、くくる

9-4 では、名詞の後ろの分詞のかたまりをかっこでくくってから、文の動詞を探した。-ing の「〜すること」のかたまりも、同じようにくくれる。

1. -ing の直前の語を見る。be 動詞なら進行形で、be 動詞と組んで文の動詞になる。ただし、主語が手順・目的のようなことがらで、その -ing の動作をしないなら「〜すること」（13-3）
2. 直前が名詞なら、名詞の説明（第 9 章）。文の頭・動詞・前置詞なら、名詞（〜すること）
3. 名詞の説明や「〜すること」のかたまりを、文の動詞・カンマ・文の終わりの手前まで（ ）でくくる
4. くくった外から文の動詞を探し、くくった中を「〜すること」「〜している（名詞）」と訳す

| くくった形 | 訳 |
| --- | --- |
| `(Running the tests in parallel) cuts the build time in half.` | テストを並列で動かすと、ビルドの時間が半分になる |
| `The tests (running in parallel) share one database.` | 並列で動くテストは、1 つのデータベースを共有する |

::example{#tests-in-parallel}

::example{#tests-running-in-parallel}

1 つめの文の `Running` は文の頭にあるので「動かすこと」で、主語は 1 つのこと（動詞は `cuts`）。2 つめの文の `running` は名詞 `tests` の後ろにあるので tests の説明で、主語の中心は複数の `tests`（動詞は `share`）。

## 1 つの文の中の、働きの違う -ing

::example{#keeps-retrying}

`keeps retrying` の `retrying` は、動詞 `keeps` の後ろなので「やり直すこと」（やり直し続ける）。`is returning` は be 動詞の後ろなので進行形で、`because` の後ろの文の動詞。

::example{#by-caching-instead-of}

`by caching the results` と `instead of querying the database` は、どちらも前置詞の後ろの -ing。by は「〜することで」（やり方）、instead of は「〜する代わりに」。

## 動詞の後ろは -ing か to か

| 続く形 | 動詞 |
| --- | --- |
| -ing を続ける | `avoid`・`consider`・`recommend`・`finish`・`keep`（13-1） |
| to + 動詞を続ける | `need`・`plan`・`fail`（12-3） |
| どちらも続く（意味が変わる） | `try`（試しに〜してみる / 〜しようとする）・`stop`（〜するのをやめる / 〜するために止める） |

:::note{tone="tip"}
見出しの `Installing the CLI`（CLI のインストール）も、-ing のかたまりが名詞になったもの。見出しの書き方は、後の章でくわしく扱う。
:::
