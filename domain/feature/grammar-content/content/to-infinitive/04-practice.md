---
key: to-infinitive.practice
title: 練習：to の直後と直前を見て、働きを決める
summary: to を見たら、まず直後が動詞の原形か（名詞・-ing なら前置詞の to）を確かめ、次に直前が名詞か・動詞か・できあがった文かで働きを決める。1 つの文に働きの違う to が並ぶ形も含めて、この章のまとめの練習をする。
kind: practice
minutes: 10
status: published
examples:
  - id: permission-to-write
    source: error_message
    en: "Error: You do not have permission [[to write]] to this repository."
    ja: "エラー：このリポジトリに書き込む権限が無い。"
  - id: tried-to-reproduce
    source: chat
    en: "I [[tried to reproduce]] the bug [[to confirm that the fix works]], and it no longer happens."
    ja: "修正が効いていることを確かめるためにバグを再現しようとしたところ、もう起きなくなっていた。"
  - id: set-timeout
    source: docs
    en: "Set the timeout to 60 seconds [[to give slow clients more time]]."
    ja: "遅いクライアントに時間の余裕を持たせるために、タイムアウトを 60 秒にする。"
  - id: flag-allows
    source: cli
    context_ja: コマンドのヘルプ
    en: "This flag [[allows]] the command [[to overwrite]] existing files."
    ja: "このフラグを付けると、コマンドがすでにあるファイルを上書きできる。"
  - id: no-time-to-review
    source: code_review
    context_ja: PR のレビューの依頼への返事
    en: "I won't have time [[to review]] this until Friday."
    ja: "金曜まで、これをレビューする時間が取れない。"
exercises:
  - key: migration-to-add
    type: choice
    source: chat
    context_ja: デプロイの報告
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The migration to add the `status` column failed in production."
    choices:
      - "`status` 列を足すマイグレーションが、本番で失敗した"
      - "本番で失敗したので、マイグレーションで `status` 列を足した"
      - "`status` 列を足すために、本番のマイグレーションを失敗させた"
      - "マイグレーションは、本番で失敗した `status` 列を足した"
    answer: 0
    hint_ja: "「手順：to の働きを決める」の 2 で、to の直前の語を確かめる。そのうえで、to のかたまりの後ろに文の動詞が続いているかを見る。"
    explanation_ja: "to の直前は名詞 migration なので、to add the status column は「status 列を足す（ための）」と migration を説明する。主語は The migration to add the status column のかたまりで、文の動詞は failed。「本番で失敗したので」は、失敗と列を足すことの順と関係を入れ替えている。「失敗させた」は to を目的と読み、failed を「失敗させた」と読んだもので、failed は主語のマイグレーションが失敗したこと。「本番で失敗した status 列」は、failed を column の説明と読んだもので、文の動詞が無くなる。"
    mistake_ja: "to add を「足すために」と目的に読みやすい。to のかたまりの後ろに文の動詞 failed が続いていれば、to のかたまりは主語の中の名詞の説明。"
  - key: admins-to-disable
    type: choice
    source: changelog
    context_ja: リリースノートの新しい機能
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The new setting allows admins ____ inactive accounts automatically."
    choices: ["disable", "disabling", "disabled", "to disable"]
    answer: 3
    hint_ja: "動詞 `allows` の後ろに名詞 `admins` があり、その名詞がすることが空所に入る。allow の後ろでどう続けるかを 12-3 で確かめる。"
    explanation_ja: "allow + 名詞 + to + 動詞 で「（名詞）が〜できるようにする」。使われていないアカウントを無効にする（disable）のは admins なので、to disable。文は「新しい設定で、管理者が使われていないアカウントを自動で無効にできる」。「disable」は to が無く、allow の後ろの形にならない。「disabling」は admins を「無効にしている管理者」と説明する形になり、allows の後ろに何を許すかが残らない。「disabled」は「無効にされた管理者」になる。"
    mistake_ja: "名詞の後ろだからと -ing の disabling を選びやすい。allow の後ろの名詞がすることは、to + 動詞で続ける。"
  - key: log-level-to-error
    type: reorder
    source: docs
    context_ja: ログの設定の説明
    prompt_ja: "「ログを短く保つために、ログのレベルを error にする。」という意味になるように並べ替えてください。"
    tokens: ["to", "Set", "keep", "the", "level", "log", "error", "to", "the", "logs", "short."]
    answers:
      - ["Set", "the", "log", "level", "to", "error", "to", "keep", "the", "logs", "short."]
    hint_ja: "2 つの to の後ろに、名詞と動詞の原形のどちらが来るかで役割を分ける。「Set + 何を + to + 値」で先に文を作ってから、何のためにかを後ろに付ける。"
    explanation_ja: "Set the log level to error（ログのレベルを error にする）で文を作る。この to の後ろは設定の値の error で、前置詞の to（〜に）。その後ろに、何のためにかを to keep the logs short（ログを短く保つために）で付ける。こちらの to の後ろは動詞の原形 keep で、目的の to。"
    mistake_ja: "the log level と the logs を入れ替えて、Set the logs to error to keep the log level short としやすい。英語の形は成り立つが、「ログのレベルを短く保つ」という違う意味になる。"
  - key: too-slow-to-run
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください。"
    sentence: "These end-to-end tests are too slow ____ (run) on every commit, so let's run them nightly."
    accepted: ["to run", "to be run"]
    hint_ja: "空所の前の `too slow` と組になる形を考える。後半の `so let's run them nightly`（だから毎晩動かそう）も手がかりになる。"
    explanation_ja: "too + 形容詞 + to + 動詞 で「〜すぎて…できない」。too slow to run on every commit は「遅すぎて、コミットのたびには動かせない」。だから後半で、毎晩（nightly）動かそうと続けている。受け身の to be run（動かされる）も入る。"
    mistake_ja: "too slow の後ろを -ing にして running としやすい。too ... の後ろに「何ができないか」を続けるときは、to + 動詞の原形にする。"
---

## 手順：to の働きを決める

1. to の直後を見る。動詞の原形なら to 不定詞。名詞や -ing なら前置詞の to（`Set the timeout to 60 seconds`：60 秒に。6-3 の `be used to + -ing`（慣れている）の to も前置詞）。`Set the log level to warn` のような設定の値は、動詞と同じ形の語でも前置詞の to
2. to の直前を見て、下の表で働きを決める。直前が名詞なら、その前が allow などの動詞か（3 行目）、名詞までで文ができあがっていて名詞の説明では意味が通らないか（4 行目）を先に確かめる
3. 訳して、意味が通るかを確かめる

| to の直前 | 働きと読み方 |
| --- | --- |
| 名詞（`a tool to sync files`） | 名詞の説明（12-1）：ファイルを同期するためのツール |
| need / try / fail などの動詞（`fails to sync files`） | 動詞の中身（12-3）：ファイルを同期できない |
| allow / require などの動詞 + 名詞（`allows the tool to sync files`） | 名詞が〜するのを（12-3）：ツールがファイルを同期できるようにする |
| できあがった文（`Run it to sync files.`） | 目的（12-2）：ファイルを同期するには、それを実行する |
| 形容詞（`easy to set up`・`ready to merge`） | 形容詞の中身（何について easy / ready か）：「〜するのに（やさしい）」「〜できる（状態だ）」。12-2 の `too large to show` と 12-3 の `unable to` も、この形 |

名詞の後ろの to が、名詞の説明とも目的とも読めるときは、どちらで訳しても意味はほとんど変わらない（12-2）。

## 1 つの文に、働きの違う to が並ぶこともある

::example{#permission-to-write}

`permission to write` の to は、直前が名詞 `permission` なので名詞の説明（書き込む権限）。`write to this repository` の to は、直後が名詞なので前置詞（このリポジトリに）。

::example{#tried-to-reproduce}

`tried to reproduce` は動詞の中身（再現しようとした）。`to confirm that the fix works` は、`I tried to reproduce the bug` で文ができあがった後ろに付いた目的（修正が効いていることを確かめるために）。

::example{#set-timeout}

`to 60 seconds` は直後が数と名詞なので前置詞（60 秒に）。`to give slow clients more time` は、直後が動詞の原形 `give` で、文の後ろに付いた目的。

::example{#flag-allows}

::example{#no-time-to-review}

`won't` は `will not` を縮めた形で、`time to review this` は「これをレビューする（ための）時間」。
