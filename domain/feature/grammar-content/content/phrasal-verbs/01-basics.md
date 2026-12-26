---
key: phrasal-verbs.basics
title: 句動詞とは ── 動詞 + 小さな語で 1 つの意味
summary: set up（用意する）や roll back（元に戻す）のように、動詞と up / out / back などの小さな語が組んで、1 つの動詞として別の意味になる。名詞や形容詞として使うときは、1 語（setup / rollback）で書くことが多い。
kind: read
minutes: 9
status: published
examples:
  - id: set-up-env
    source: docs
    context_ja: README の「始める前に」の節
    en: "Before you start, [[set up]] a local database with Docker."
    ja: "始める前に、Docker でローカルのデータベースを用意してください。"
  - id: look-into
    source: issue
    context_ja: 不具合の報告へのメンテナーの返事
    en: "Thanks for the report. I'll [[look into]] it this week."
    ja: "報告ありがとうございます。今週中に調べます。"
  - id: rolled-back
    source: chat
    context_ja: 障害対応のチャット
    en: "We [[rolled back]] the release after the error rate went up."
    ja: "エラー率が上がったので、リリースを元に戻しました。"
  - id: shutting-down
    source: log
    en: "Received SIGTERM. [[Shutting down]] after the current jobs finish."
    ja: "SIGTERM を受け取った。今のジョブが終わったら停止する。"
  - id: log-in-again
    source: error_message
    en: "Your session has expired. [[Log in]] again to continue."
    ja: "セッションの期限が切れました。続けるには、もう一度ログインしてください。"
  - id: setup-guide
    source: docs
    en: "See the [[setup]] guide for the full list of options."
    ja: "オプションの一覧は、セットアップの手引きを見てください。"
figures:
  - id: rolled-back-structure
    kind: sentence_diagram
    sentence: "We rolled back the release."
    segments:
      - { text: "We", role: subject, label_ja: "主語" }
      - { text: "rolled", role: verb, label_ja: "動詞（時制を持つ）" }
      - { text: "back", role: particle, label_ja: "小さな語（元へ）" }
      - { text: "the release", role: object, label_ja: "何を" }
    caption_ja: "rolled と back の 2 語で「元に戻した」という 1 つの動詞になる。"
exercises:
  - key: set-up-meaning
    type: choice
    source: docs
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "It takes about ten minutes to set up the development environment."
    choices:
      - "開発環境を用意するのに 10 分ほどかかる"
      - "開発環境を元に戻すのに 10 分ほどかかる"
      - "開発環境を止めるのに 10 分ほどかかる"
      - "開発環境を調べるのに 10 分ほどかかる"
    answer: 0
    hint_ja: "set と up を別々に訳さず、2 語まとめて 1 つの意味として読む。その意味を「2 語で 1 つの動詞」の表で確かめ、開発環境に 10 分かけてすることとして文の流れに合うかも見る。"
    explanation_ja: "set up は「（環境やツールを）用意する・設定する」。「元に戻すのに」は roll back、「止めるのに」は shut down、「調べるのに」は look into の意味。"
    mistake_ja: "set（置く）と up（上へ）を別々に訳すと意味が通らない。動詞の後ろに up が続いたら、2 語で 1 つの意味になっていないかを先に考える。"
  - key: login-page
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Open the ____ page and enter your password."
    choices: ["log in", "logged in", "login", "logs in"]
    answer: 2
    hint_ja: "空所が `the` と `page` の間にあることから、入る語が動詞か、page を説明する語かを先に決める。そのうえで「名詞・形容詞になると 1 語に」で、その働きのときに何語で書くかを確かめる。"
    explanation_ja: "the と page の間に入るのは、page を説明する語。句動詞の log in（ログインする）は、名詞や形容詞として使うときは 1 語の login にする。log in は動詞の形、logged in と logs in は動詞が変化した形なので、名詞の前には置けない。"
    mistake_ja: "日本語の「ログイン」は 1 語なので、動詞の場面でも名詞の場面でも login と書きやすい。動詞なら log in（2 語）、名詞・形容詞なら login（1 語）と書き分ける。"
  - key: roll-back-deploy
    type: fill_blank
    source: chat
    context_ja: 障害対応のチャット
    prompt_ja: "「元に戻す」という意味になるように、（ ）の動詞に小さな語を 1 つ足して、空所に入れてください（2 語）。"
    sentence: "The new version breaks the login flow, so we need to ____ (roll) the deployment."
    accepted: ["roll back"]
    hint_ja: "「元に戻す」に当たる句動詞を「2 語で 1 つの動詞」の表で探す。`need to` の後ろに置くので、「名詞・形容詞になると 1 語に」の表の左右の列を見比べ、動詞として使うときの書き方にする。"
    explanation_ja: "roll back で「（リリースやデプロイを）前の状態に戻す」。need to の後ろなので、動詞は原形の roll のまま。"
    mistake_ja: "名詞の rollback（1 語）を動詞の場所に書きやすい。動詞として使うときは roll back の 2 語にする。"
  - key: server-shuts-down
    type: reorder
    source: docs
    prompt_ja: "「操作が無いまま 10 分たつと、サーバーは止まる。」という意味になるように並べ替えてください。"
    tokens: ["minutes", "down", "inactivity", "The", "after", "shuts", "of", "ten", "server"]
    answers:
      - ["The", "server", "shuts", "down", "after", "ten", "minutes", "of", "inactivity"]
    hint_ja: "大文字の語から始めて主語を決め、`shuts` のすぐ後ろに何を置くかを「小さな語まで含めて読む」の例文で確かめる。「〜の後で」に当たる語から始まるかたまりは、その後ろにまとめて置く。"
    explanation_ja: "主語 The server → 句動詞 shuts down（止まる）→ いつ after ten minutes of inactivity（操作の無い 10 分の後）。shuts と down は離さずに並べる。"
    mistake_ja: "down を文の最後に回して The server shuts after ten minutes of inactivity down としやすい。目的語の無い句動詞では、小さな語は動詞のすぐ後ろに置く。"
---

## 2 語で 1 つの動詞

`set` は「置く」、`up` は「上へ」。でも `set up` は「（環境やツールを）用意する・設定する」という 1 つの意味になる。このように **動詞 + 小さな語（up / out / back / in / off / down など）** で 1 つの意味になるものを、句動詞と呼ぶ。

::figure{#rolled-back-structure}

| 句動詞 | 意味 | 1 語の動詞で言うと |
| --- | --- | --- |
| `set up` | 用意する・設定する | `configure` |
| `roll back` | 前の状態に戻す | `revert` |
| `shut down` | 止める・止まる | `stop` |
| `look into` | 調べる | `investigate` |
| `log in` | ログインする | ― |

技術文書でも、PR・Issue・チャットのようなくだけた場面ほど、1 語の動詞より句動詞がよく使われる。

::example{#set-up-env}

::example{#look-into}

::example{#rolled-back}

## 小さな語まで含めて読む

`up` や `down` を見落として `set` や `shut` だけで読むと、意味が通らなくなる。動詞の後ろに小さな語が続いたら、**2 語で 1 つの意味になっていないかを先に考え、辞書も 2 語で引いてみる**。ただし、`The job runs in the background.` の `in` のように、後ろの名詞と組む前置詞のこともある。

::example{#shutting-down}

`Shutting down` は「停止する」。ログでは主語と be 動詞を省いて、`(The server is) shutting down` のように書くことが多い。

## 名詞・形容詞になると 1 語に

`set up` や `log in` のように名詞・形容詞としても使う句動詞は、その働きのときに 1 語（またはハイフンつき）で書く。`look into` のように、名詞・形容詞の形が無い句動詞もある。

| 動詞（2 語） | 名詞・形容詞（1 語） |
| --- | --- |
| `set up` the project | the `setup` guide |
| `log in` to the dashboard | the `login` page |
| `roll back` the release | a `rollback` |
| `back up` the database | a `backup` |
| `opt in` to the beta | an `opt-in` feature |

::example{#log-in-again}

::example{#setup-guide}

:::note{tone="pitfall"}
動詞の場面で 1 語の形を書く誤りが多い。`Please login again.` や `setup the project` は、書き言葉の決まり（多くのスタイルガイド）では `log in` / `set up`（2 語）。実際の画面やドキュメントでも 1 語の動詞を見かけることはあるが、自分で書くときは、動詞は 2 語、名詞・形容詞は 1 語と書き分ける。画面の文言では、同じ意味で `sign in`（名詞・形容詞は `sign-in`）もよく使われ、こちらを勧めるスタイルガイドもある。
:::
