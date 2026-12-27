---
key: to-infinitive.after-nouns
title: 名詞 + to ──「〜するための」「〜すべき」で後ろから説明する
summary: two ways to configure the proxy のように、名詞のすぐ後ろの to + 動詞の原形は、前の名詞を「〜するための」「〜すべき」と説明する。第 9 章の -ing（〜している）・過去分詞（〜された）と違い、to のかたまりは多くの場合「これからする」ことを表す。
kind: read
minutes: 9
status: draft
examples:
  - id: ways-to-configure
    source: docs
    en: "This page describes two ways [[to configure the proxy]]."
    ja: "このページでは、プロキシを設定する方法を 2 つ説明する。"
  - id: first-step
    source: docs
    context_ja: 障害の対応の手引き
    en: "When an alert fires, the first step [[to take]] is described in the runbook."
    ja: "アラートが鳴ったときに最初に取るべき手順は、ランブックに書いてある。"
  - id: times-to-retry
    source: api_reference
    context_ja: 関数の引数の説明
    en: "`retries` (number): The number of times [[to retry]] a failed request."
    ja: "`retries`（数）：失敗したリクエストをやり直す回数。"
  - id: attempt-to-connect
    source: log
    en: "WARN The attempt [[to connect to the cache]] timed out after 5 seconds"
    ja: "警告：キャッシュにつなごうとした試みが、5 秒でタイムアウトした"
  - id: no-migrations
    source: cli
    context_ja: マイグレーションのコマンドの出力
    en: "There are no migrations [[to run]]."
    ja: "実行するマイグレーションは無い。"
figures:
  - id: noun-to-structure
    kind: sentence_diagram
    sentence: "This page describes two ways to configure the proxy."
    segments:
      - { text: "This page", role: subject, label_ja: "主語" }
      - { text: "describes", role: verb, label_ja: "文の動詞" }
      - { text: "two ways", role: object, label_ja: "何を（中心の名詞）" }
      - { text: "to configure the proxy", role: modifier, label_ja: "後ろから説明（プロキシを設定するための）" }
    caption_ja: "何を は two ways to configure the proxy のかたまり。中心は ways で、to configure the proxy が「プロキシを設定するための」と後ろから説明する。"
exercises:
  - key: comments-to-resolve
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "There are still three comments ____ before you can merge this PR."
    choices: ["resolving", "resolved", "to resolve", "resolve"]
    answer: 2
    hint_ja: "`still`（まだ）と `before you can merge`（マージできるようになる前に）から、コメントが解決済みのものか、これから解決するものかを決める。「-ed・-ing・to を見分ける」の表で、それに合う形を探す。"
    explanation_ja: "まだ（still）残っていて、マージの前に（before you can merge）これから解決すべきコメントなので、to resolve。three comments to resolve は「解決すべきコメントが 3 つ」。「resolved」は解決されたコメントになり、still と before you can merge に合わない。「resolving」はコメントが何かを解決する側になるが、コメントは解決される側。「resolve」は時制を持つ動詞の形で、文の動詞 are と並んで文にならない。"
    mistake_ja: "「解決するコメント」の「解決する」から、-ing の resolving を選びやすい。名詞の後ろの -ing は名詞が動作をする側で、コメントは解決される側。これからすることなら to + 動詞。"
  - key: items-to-check
    type: reorder
    source: docs
    context_ja: リリースの手順書
    prompt_ja: "「ここに、リリースのたびに確かめる項目を挙げる。」という意味になるように並べ替えてください。"
    tokens: ["check", "Here", "items", "each", "before", "are", "to", "the", "release."]
    answers:
      - ["Here", "are", "the", "items", "to", "check", "before", "each", "release."]
    hint_ja: "「Here are + 名詞」（ここに〜がある）で始める。「確かめる項目」は、「読み方：名詞 ← to のかたまり」のとおり名詞の後ろに to + 動詞を置く。「リリースのたびに」は「各リリースの前に」と考える。"
    explanation_ja: "Here are the items（ここに項目がある）で始め、the items to check（確かめるべき項目）と名詞 items の後ろに to check を置く。before each release（各リリースの前に）は check に付く飾りで、最後に置く。"
    mistake_ja: "日本語の「確かめる → 項目」の順につられて、to check を items の前に置きやすい。to のかたまりは、説明する名詞の後ろに置く。"
  - key: time-to-run-backup
    type: fill_blank
    source: docs
    context_ja: バックアップの設定の説明
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください。"
    sentence: "Pick a time ____ (run) the backup when traffic is low."
    accepted: ["to run"]
    hint_ja: "時刻が、これからバックアップを動かすときのことか、もう動かしたときのことかを考え、「-ed・-ing・to を見分ける」の表で形を選ぶ。"
    explanation_ja: "a time to run the backup は「バックアップを動かすための時刻」。これから動かす時刻を選ぶ文なので、to run。時刻がいつのことか（いつ動かすか）という名詞の中身を、to のかたまりが説明している（「名詞と to の後ろの動詞の関係」の表の 2 行目）。"
    mistake_ja: "名詞の後ろだからと、第 9 章の -ing にして running としやすい。a time running the backup は「バックアップを動かしている時刻」になり、時刻が動かす側になってしまう。"
  - key: commands-after-clone
    type: choice
    source: docs
    context_ja: README の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The README lists the commands to run after you clone the repository."
    choices:
      - "README には、リポジトリをクローンした後に実行されたコマンドが挙がっている"
      - "README には、リポジトリをクローンした後に実行するコマンドが挙がっている"
      - "README は、リポジトリをクローンした後に、コマンドを一覧にして実行する"
      - "README には、リポジトリをクローンした後に動き続けているコマンドが挙がっている"
    answer: 1
    hint_ja: "文の動詞を先に決めてから、`the commands` の後ろの to のかたまりが何を表すかを「-ed・-ing・to を見分ける」の表で確かめる。"
    explanation_ja: "文の動詞は lists（一覧にして挙げる）。the commands to run は「（これから）実行するコマンド」で、to run after you clone the repository が commands を後ろから説明している。「実行されたコマンド」は過去分詞の run（the commands run after ...）の読み方で、to run の「これからする」とは違う。「コマンドを一覧にして実行する」は to run を README がする動作と読んだもので、実行するのは読む人。「動き続けているコマンド」は -ing（running）の読み方。"
    mistake_ja: "to run を「実行するために」と読んで、README が何かを実行すると考えやすい。名詞 commands のすぐ後ろの to のかたまりは、まず名詞の説明として読む。"
---

## 名詞の後ろの to + 動詞は、前の名詞の説明

第 1 章で、`to install` のような to + 動詞の原形は、それだけでは文の動詞にならないと読んだ。この形を **to 不定詞** という。名詞のすぐ後ろの to 不定詞は、第 9 章の分詞と同じく、前の名詞を後ろから説明する。1-1 の図の `There are two ways to install the CLI.` で、`to install the CLI` が「どんな方法か」を表していたのも、この形。

::figure{#noun-to-structure}

::example{#ways-to-configure}

| 書かれている形 | 読み方（訳） |
| --- | --- |
| `two ways to configure the proxy` | 方法 ← プロキシを設定するための（プロキシを設定する方法） |
| `the first step to take` | 手順 ← 取るべき（取るべき最初の手順） |
| `the number of times to retry` | 回数 ← やり直す（やり直す回数） |
| `no migrations to run` | マイグレーション ← 実行すべき（実行するマイグレーション〈が無い〉） |

## 読み方：名詞 ← to のかたまり

1. 名詞のすぐ後ろに to + 動詞の原形があったら、そこから名詞の説明が始まる（名詞までで文ができあがっているときは、目的のこともある。12-2）
2. 説明は、動詞に続く「何を」・`in ~`・`after ~` などを含めて、**文の動詞・カンマ・文の終わりの手前まで**
3. 説明を名詞の前に回して、「〜する（名詞）」「〜するための（名詞）」「〜すべき（名詞）」とつなぐ

::example{#first-step}

主語は `the first step to take`（取るべき最初の手順）のかたまりで、文の動詞は `is described`（書かれている。第 6 章の受動態）。説明の `to take` は、文の動詞 `is` の手前で終わる。

## 名詞と to の後ろの動詞の関係

名詞と to の後ろの動詞の関係は、主に 3 つある。どれも「名詞 ← to のかたまり」の順に読めばよい。

| 関係 | 例（訳） |
| --- | --- |
| 名詞が、to の後ろの動詞の「何を」に当たる | `the first step to take`（take the first step：取るべき最初の手順）、`no migrations to run`（run migrations：実行するマイグレーション） |
| 名詞の中身を、to のかたまりが説明する | `two ways to configure the proxy`（どんな方法か：プロキシを設定する方法）、`the attempt to connect`（どんな試みか：つなごうとした試み） |
| 名詞が、to の後ろの動作をするもの・それを使ってするもの | `a tool to sync files`（ツールがファイルを同期する：ファイルを同期するためのツール）、`a flag to skip the slow tests`（フラグで遅いテストを飛ばす：遅いテストを飛ばすためのフラグ） |

::example{#times-to-retry}

API リファレンスの引数の説明は、`The number of times to retry ...`（やり直す回数）のように、名詞 + to のかたまりだけで書くことが多い。

::example{#attempt-to-connect}

::example{#no-migrations}

## -ed・-ing・to を見分ける

第 9 章の分詞も、名詞の後ろから説明する。違いは、名詞と動作の関係と、動作がこれからのことかどうか。

| 書かれている形 | 読み方（訳） |
| --- | --- |
| `the files uploaded by the user` | 名詞が「された」側。アップロードされた・保存されている、のような結果の状態も含む（ユーザーがアップロードしたファイル） |
| `the job running in the background` | 名詞が「する」側。今のこと・いつものこと（裏で動いているジョブ） |
| `the files to upload` | 多くは、まだしていない・これからすること（アップロードするファイル・アップロードすべきファイル） |

日本語では「アップロードしたファイル」と「アップロードするファイル」を言い間違えやすい。`the files uploaded` はアップロードされたファイル、`the files to upload` はこれからアップロードするファイルで、指すものが違う。

:::note{tone="tip"}
見出しの `How to deploy`（デプロイのしかた）や、`what to do`（何をすべきか）の to も、これからすることを表す。how / what + to のかたまりは、「〜のしかた」「何を〜すべきか」と読む。
:::
