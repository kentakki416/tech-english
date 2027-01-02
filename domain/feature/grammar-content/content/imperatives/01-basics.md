---
key: imperatives.basics
title: 命令形の基本 ── 動詞から始まる文は「やること」
summary: 主語を書かず、動詞の原形（-s も -ed も付かない形）から始まる文が命令形。ドキュメントの手順やコミットメッセージで「やること」を伝えるときの決まった形。
kind: read
minutes: 9
status: published
examples:
  - id: run-npm-install
    source: docs
    context_ja: README のインストール手順
    en: "[[Run]] `npm install` in the project directory."
    ja: "プロジェクトのディレクトリで `npm install` を実行する。"
  - id: open-settings
    source: docs
    context_ja: 管理画面の使い方
    en: "[[Open]] the Settings page and [[select]] the Tokens tab."
    ja: "設定のページを開き、トークンのタブを選ぶ。"
  - id: unknown-option
    source: error_message
    en: "Unknown option `--verbos`. [[Run]] the command with `--help` to see all options."
    ja: "不明なオプション `--verbos`。すべてのオプションを見るには、コマンドを `--help` 付きで実行する。"
  - id: commit-fix
    source: commit_message
    en: "[[Fix]] crash when the config file is empty"
    ja: "設定ファイルが空のときに落ちる不具合を直す"
  - id: commit-add
    source: commit_message
    en: "[[Add]] retry logic to the upload client"
    ja: "アップロードのクライアントに、やり直しの処理を足す"
figures:
  - id: imperative-structure
    kind: sentence_diagram
    sentence: "Run npm install in the project directory."
    segments:
      - { text: "Run", role: base_verb, label_ja: "動詞の原形（主語の you は書かない）" }
      - { text: "npm install", role: object, label_ja: "何を" }
      - { text: "in the project directory", role: modifier, label_ja: "飾り（どこで）" }
    caption_ja: "命令形の文は、主語を書かずに動詞の原形から始まる。読む人（you）に「これをする」と伝える。"
exercises:
  - key: build-role
    type: choice
    source: docs
    prompt_ja: "この文の Build は、どんな働きをしていますか。"
    sentence: "Build the image before you push it."
    choices:
      - "読む人にやることを伝える動詞（命令形）：イメージをビルドする"
      - "文の主語になる名詞：ビルドが〜する"
      - "過去の出来事を表す動詞：イメージをビルドした"
      - "後ろの名詞を説明する語：ビルド用のイメージ"
    answer: 0
    hint_ja: "「見分け方：文の頭の動詞に -s が付いていない」の「気をつけること」を当てはめる。`Build` に -s や -ed が付いているかと、すぐ後ろの `the image` が文の中で何に当たるかを順に考える。"
    explanation_ja: "Build には -s も -ed も付いておらず、文の頭にあり、すぐ後ろに the image（何を）が続く。主語の無い、動詞の原形で始まる文なので命令形で、「イメージをビルドする」という手順。主語になる名詞なら Build fails ... のように後ろに動詞が来るはず。過去なら Built になる。the image の前に the があるので、Build が image を説明しているのでもない。"
    mistake_ja: "Build を名詞の「ビルド」と読みやすい。文の頭の語のすぐ後ろに「何を」（the image）が続いていたら、命令形の動詞を疑う。"
  - key: restart-form
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "____ the server after you change the port."
    choices: ["Restarts", "Restarted", "Restart", "Restarting"]
    answer: 2
    hint_ja: "空所の前に主語があるかを先に確かめる。主語の無い文の頭に来る動詞の形を、「動詞から始まる文は『やること』」で見直す。"
    explanation_ja: "手順の文は、主語を書かずに動詞の原形で始める。Restarts は主語が 1 つのときの現在形なので、主語の無い文の頭には来ない。Restarted は過去の形。Restarting は -ing の形で、単独では文の動詞にならない。"
    mistake_ja: "日本語の「再起動します」につられて -s を付けやすい（Restarts）。主語の無い手順の文に -s は付かない。"
  - key: commit-remove-tests
    type: reorder
    source: commit_message
    prompt_ja: "「パーサーの古いテストを消す」というコミットメッセージの 1 行目になるように並べ替えてください。"
    tokens: ["the", "tests", "Remove", "parser", "old", "for"]
    answers:
      - ["Remove", "old", "tests", "for", "the", "parser"]
    hint_ja: "「コミットメッセージも命令形」の例文 `Add retry logic to the upload client` と同じ順に組む。文の頭に来る語を決めてから、「何を」と、それを説明するかたまりの順を考える。"
    explanation_ja: "コミットメッセージの 1 行目は、動詞の原形から始める。Remove（消す）→ 何を old tests（古いテスト）→ for the parser（パーサー用の）の順。"
    mistake_ja: "日本語の「パーサーの」を先に置いて for the parser から始めたくなるが、英語では「何の」を表す for のかたまりを tests の後ろに置く。文の頭は大文字の Remove。the は、例文の to the upload client と同じく、前置詞の後ろの parser に付ける。"
  - key: open-terminal
    type: fill_blank
    source: docs
    context_ja: README の「はじめに」
    prompt_ja: "（ ）の動詞を、手順の文として正しい形にして空所に入れてください（1 語）。"
    sentence: "____ (open) a terminal and go to the project folder."
    accepted: ["open"]
    hint_ja: "「動詞から始まる文は『やること』」で、手順の文の頭に来る動詞の形を見直す。`and` の後ろの `go` の形も手がかりになる。"
    explanation_ja: "読む人にやることを伝える手順の文なので、主語を書かずに動詞の原形 Open で始める。and の後ろの go も同じ命令形。"
    mistake_ja: "opens や opened にしやすい。後ろの go が原形なのも手がかりで、and でつながる 2 つの動詞は同じ形にそろう。"
---

## 動詞から始まる文は「やること」

ドキュメントの手順の文は、ほとんどが動詞から始まる。主語の you（あなた）を書かず、**動詞の原形**（-s や -ed を付けない、辞書に載っている形）で始める。この形を **命令形** という。

::figure{#imperative-structure}

::example{#run-npm-install}

## 命令形は失礼ではない

日本語で「実行しろ」と書くと強く聞こえるが、英語の手順の命令形は、ごく普通の書き方。「〜します」「〜してください」のつもりで読む。手順書では please を付けないことが多い。please は、画面のメッセージなどで読む人に頼むときに付くことがある（`Please try again later.`）。

::example{#open-settings}

`and` でつなげば、2 つの手順を 1 文で書ける。`Open` と `select` は、書いてある順にやる。

::example{#unknown-option}

エラーメッセージでも、「次に何をすればよいか」を命令形で書くことが多い。

## 見分け方：文の頭の動詞に -s が付いていない

| 文 | 主語 | 意味 |
| --- | --- | --- |
| `Run the tests.` | 無し（読む人） | テストを実行する（してください） |
| `The script runs the tests.` | `The script` | スクリプトがテストを実行する |

:::note{tone="pitfall"}
`Build` / `Test` / `Update` / `Check` のように、名詞にも動詞にもなる語が文の頭にあると迷いやすい。`Build the project first.`（まずプロジェクトをビルドする）は、すぐ後ろに「何を」が続くので命令形。`Build fails on Windows.`（Windows でビルドが失敗する）は、後ろに -s の付いた動詞が続くので、`Build` は主語の名詞。
:::

## コミットメッセージも命令形

Git を使う開発では、コミットメッセージの 1 行目を命令形で書く慣習が広く根付いている。Git 自身の開発の手引きも、変更の内容を命令形で書くよう求めている。`Fix ...`、`Add ...`、`Remove ...`、`Update ...` のように始める。「このコミットを当てると、〜する」と読むと自然。

::example{#commit-fix}

::example{#commit-add}

:::note{tone="tip"}
過去形の `Fixed ...` / `Added ...` で書くチームもある。どちらにするかは、プロジェクトの決まりに合わせる。決まりが無ければ、命令形にしておけば多くのプロジェクトの書き方と合う。
:::
