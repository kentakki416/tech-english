---
key: gerunds.after-prepositions
title: 前置詞 + -ing ── before -ing・by -ing・without -ing
summary: Back up the database before running the migration. のように、前置詞の後ろに動詞を続けるときは -ing にする。by + -ing は「〜することで」（やり方）、without + -ing は「〜せずに」、instead of + -ing は「〜する代わりに」。
kind: read
minutes: 9
status: published
examples:
  - id: before-running
    source: docs
    context_ja: リリースの手順
    en: "Back up the database [[before running the migration]]."
    ja: "マイグレーションを流す前に、データベースのバックアップを取る。"
  - id: after-merging
    source: docs
    context_ja: チームの開発の決まり
    en: "Delete the branch [[after merging the pull request]]."
    ja: "プルリクエストをマージした後で、ブランチを消す。"
  - id: by-closing
    source: pull_request
    context_ja: PR の説明
    en: "This PR fixes the memory leak [[by closing the connection]] after each request."
    ja: "この PR は、リクエストのたびに接続を閉じることで、メモリリークを直す。"
  - id: without-restarting
    source: changelog
    en: "You can now change the log level [[without restarting the server]]."
    ja: "サーバーを再起動せずに、ログのレベルを変えられるようになった。"
  - id: instead-of-throwing
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Consider returning an empty array [[instead of throwing an error]]."
    ja: "エラーを投げる代わりに、空の配列を返すのはどうでしょう。"
  - id: tool-for-resizing
    source: docs
    context_ja: パッケージの説明
    en: "This package includes a small tool [[for resizing images]] in the browser."
    ja: "このパッケージには、ブラウザで画像の大きさを変えるための小さなツールが入っている。"
figures:
  - id: preposition-gerund-structure
    kind: sentence_diagram
    sentence: "Back up the database before running the migration."
    segments:
      - { text: "Back up", role: base_verb, label_ja: "やること（バックアップを取る）" }
      - { text: "the database", role: object, label_ja: "何を（データベース）" }
      - { text: "before", role: preposition, label_ja: "前置詞（〜の前に）" }
      - { text: "running the migration", role: head, label_ja: "前置詞の後ろの名詞（マイグレーションを流すこと）" }
    caption_ja: "前置詞 before の後ろに動詞を続けるので、-ing の running にする。running the migration（マイグレーションを流すこと）が、before の後ろの名詞の働きをする。"
exercises:
  - key: before-pushing
    type: fill_blank
    source: docs
    context_ja: リポジトリの決まり
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Run the tests locally before ____ (push) your changes."
    accepted: ["pushing"]
    hint_ja: "空所の前の `before` の後ろに主語が無いことに目を付ける。「前置詞の後ろの動詞は -ing」で、動詞を続けるときの形を確かめる。"
    explanation_ja: "before の後ろに主語を書かずに動詞を続けるので、-ing の pushing にする。before pushing your changes で「変更を push する前に」。before you push your changes と主語を書いても同じ意味になる。"
    mistake_ja: "日本語の「push する前に」につられて、原形の push や to push を入れやすい。主語の無い before の後ろは -ing。"
  - key: plugins-on-demand
    type: choice
    source: changelog
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The startup time was reduced by loading the plugins only when they are needed."
    choices:
      - "起動の時間は、必要なときだけ読み込まれるプラグインによって短くされた"
      - "起動の時間を短くするために、プラグインを必要なときだけ読み込む"
      - "必要なときだけプラグインを読み込むことで、起動の時間が短くなった"
      - "プラグインを必要なときだけ読み込んでいる間に、起動の時間が短くなった"
    answer: 2
    hint_ja: "`by` の直後が名詞か -ing かを確かめ、「by + -ing は『する側』ではなく『やり方』」で、by の読み方を決める。"
    explanation_ja: "by の後ろが -ing の loading なので、by loading the plugins ... は「プラグインを読み込むことで」というやり方。文は「必要なときだけプラグインを読み込むことで、起動の時間が短くなった（短くされた）」。「プラグインによって短くされた」は、by を受動態のする側と読み、プラグインが短くしたことにしている。「短くするために」は目的の to（12-2）の読み方で、文の was reduced（短くされた）とも合わない。「読み込んでいる間に」は、loading を進行形と読んだもの。"
    mistake_ja: "受動態の was reduced の後ろの by なので、「〜によって」とする側を探しやすい。by の後ろが -ing なら、する側ではなくやり方（〜することで）。"
  - key: overwrite-without-asking
    type: reorder
    source: cli
    context_ja: コマンドの `--force` の説明
    prompt_ja: "「確認を求めずに、ファイルを上書きする。」という意味になるように並べ替えてください。"
    tokens: ["asking", "Overwrite", "for", "without", "file", "the", "confirmation."]
    answers:
      - ["Overwrite", "the", "file", "without", "asking", "for", "confirmation."]
    hint_ja: "コマンドの説明なので、やること（上書きする）+ 何を で先に文を作る。「〜せずに」は「よく出る前置詞 + -ing」の表の形で、後ろに付ける。"
    explanation_ja: "Overwrite the file（ファイルを上書きする）で文を作り、without asking for confirmation（確認を求めずに）を後ろに付ける。without の後ろの動詞は -ing の asking にし、ask for ~（〜を求める）の for を asking の後ろに置く。"
    mistake_ja: "日本語の「確認を求めずに → 上書きする」の順につられて、without のかたまりを先に置きやすい。文の頭に置くなら Without asking ..., と大文字とカンマが要る。この問では、やることを先に書く。"
  - key: connection-pool
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Use a connection pool ____ opening a new connection for every query."
    choices: ["in spite of", "in order to", "after", "instead of"]
    answer: 3
    hint_ja: "空所の後ろが -ing の `opening` であることと、接続プールを使うことと、クエリのたびに新しい接続を開くことの関係を考える。「よく出る前置詞 + -ing」の表で、意味の合う語を探す。"
    explanation_ja: "「クエリのたびに新しい接続を開く代わりに、接続プールを使って」というレビューなので、instead of（〜する代わりに）が入る。「in spite of」は「〜にもかかわらず」で、「クエリのたびに新しい接続を開くのに、プールを使う」という意味の通らない文になる。「in order to」の後ろは動詞の原形で、-ing の opening は続かない（12-2）。「after」は「接続を開いた後で、プールを使う」になり、プールを使う意味が無くなる。"
    mistake_ja: "「〜するために」と考えて in order to を選びやすい。in order to の後ろは動詞の原形で、-ing は前置詞の後ろに置く形。"
---

## 前置詞の後ろの動詞は -ing

前置詞（第 7 章）の後ろには名詞が来る。前置詞の後ろに動詞を続けたいときは、動名詞の -ing にして、名詞の働きをさせる。6-3 の `is used for caching`（キャッシュに使われる）も、この形。

::figure{#preposition-gerund-structure}

::example{#before-running}

前置詞の後ろに、動詞の原形（`before run`）や to + 動詞（`before to run`）は置けない。

before と after は、後ろに主語 + 動詞を続けてもよい（`before you run the migration`）。意味は同じで、-ing の形は主語を書かない分だけ短い。-ing の動作をするのは、ふつうは文の主語で、命令の文なら読む人。受動態の文（下の `The leak was fixed by closing the connection.`）では、文に書かれていない「する人」（ここでは直した人）。

## よく出る前置詞 + -ing

| 書かれている形 | 読み方 |
| --- | --- |
| `before + -ing` | 〜する前に |
| `after + -ing` | 〜した後で |
| `by + -ing` | 〜することで（やり方） |
| `without + -ing` | 〜せずに |
| `instead of + -ing` | 〜する代わりに |
| `for + -ing` | 〜するための・〜に（物の用途）。`Thanks for reporting this.`（報告ありがとう）のように、お礼の理由も表す |

::example{#after-merging}

::example{#without-restarting}

::example{#instead-of-throwing}

7-4 では `instead of null`（null の代わりに）と、instead of の後ろに名詞を続けた。動詞を続けるなら、`instead of throwing an error`（エラーを投げる代わりに）のように -ing にする。

::example{#tool-for-resizing}

`a tool for resizing images` は、物（ツール）が何のためのものか（用途）。7-2 の `for testing`（テスト用に）も、この物の用途の for。人が何のためにするか（目的）は、12-2 の to で書く（`Increase the timeout to avoid this error.`）。

## by + -ing は「する側」ではなく「やり方」

::example{#by-closing}

6-3 では、受動態の `by ~` を「〜によって」と、する側を添える形として読んだ。by の後ろが -ing なら、する側ではなく **やり方**（〜することで）。`The leak was fixed by closing the connection.` は「接続を閉じることで、リークが直された」で、`closing the connection` は直した人ではない。

:::note{tone="tip"}
to の後ろに -ing が来ていたら、その to は前置詞（12-4 の手順 1）。6-3 の `be used to + -ing`（〜に慣れている）のほか、`In addition to logging the error, the handler sends an alert.`（エラーをログに残すのに加えて、ハンドラーは通知を送る）の `in addition to`（〜に加えて）も、後ろに -ing を続ける。
:::
