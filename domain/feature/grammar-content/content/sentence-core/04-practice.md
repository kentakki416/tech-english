---
key: sentence-core.practice
title: 練習：長い文の骨組みを取り出す
summary: 飾りをくくる → 主語と動詞を見つける → 動詞の後ろの型を見る、の手順を、ドキュメント・エラーメッセージ・Issue の長い文で練習する。
kind: practice
minutes: 10
status: published
examples:
  - id: worker-checks-id
    source: pull_request
    context_ja: PR の説明
    en: "To avoid duplicate emails, [[the worker]] now [[checks]] the job ID before it sends anything."
    ja: "メールが重複して送られないように、ワーカーは何かを送る前にジョブの ID を確かめるようになった。"
  - id: command-creates-dir
    source: docs
    en: "If the directory does not exist, [[the command creates]] it."
    ja: "ディレクトリが無ければ、コマンドがそれを作る。"
  - id: lockfile-newer
    source: error_message
    en: "Error: [[The version]] of the lock file [[is]] newer than the version of this tool."
    ja: "エラー：ロックファイルのバージョンが、このツールのバージョンより新しい。"
  - id: snapshots-become-empty
    source: issue
    context_ja: Issue の不具合の報告
    en: "When I run the tests in parallel, [[some of the snapshots]] [[become]] empty."
    ja: "テストを並列で実行すると、スナップショットのいくつかが空になる。"
  - id: default-retries
    source: changelog
    en: "In this release, [[the default value]] of `maxRetries` [[is]] now 3 instead of 5."
    ja: "このリリースから、`maxRetries` の既定値は 5 ではなく 3 になった。"
exercises:
  - key: if-clause-main
    type: choice
    source: docs
    prompt_ja: "この文の本体（カンマの後ろ）の主語と動詞の組み合わせはどれですか。"
    sentence: "If the token expires during the upload, the client requests a new one and continues."
    choices: ["the token expires", "the client requests", "the upload continues", "a new one continues"]
    answer: 1
    hint_ja: "「If / When のかたまりにも主語と動詞がある」を見直す。`If` のかたまりがどこで終わるかを決めてから、カンマの後ろで主語と、それに続く動詞を探す。"
    explanation_ja: "If ... upload, までは「もし〜なら」の条件のかたまり。その中にも the token expires という主語と動詞があるが、文の本体はカンマの後ろ。the client が主語で、requests（求める）と continues（続ける）の 2 つの動詞が and でつながっている。"
    mistake_ja: "最初に出てくる動詞 expires を文の動詞だと思いやすい。If や When で始まるかたまりは条件の部分で、本体はカンマの後ろにある。"
  - key: migration-adds-column
    type: choice
    source: pull_request
    context_ja: PR の説明
    prompt_ja: "この文が伝えている中心の内容はどれですか。"
    sentence: "The migration script, which runs before the app starts, adds the new column to the `orders` table."
    choices:
      - "アプリが、起動する前に `orders` テーブルを作る"
      - "新しい列が、アプリが起動する前に動く"
      - "`orders` テーブルが、マイグレーションのスクリプトを動かす"
      - "マイグレーションのスクリプトが、`orders` テーブルに新しい列を足す"
    answer: 3
    hint_ja: "「手順のおさらい」の 2 のとおり、カンマで挟まれた補足をくくってから、残った主語・動詞・「何を」をつなげて読む。"
    explanation_ja: "カンマで挟まれた which runs before the app starts（アプリが起動する前に動く）は補足。外すと The migration script adds the new column to the orders table（マイグレーションのスクリプトが orders テーブルに新しい列を足す）が残る。"
    mistake_ja: "補足の中の the app starts を本体と取り違えると、「アプリが、起動する前に `orders` テーブルを作る」のように読んでしまう。カンマで挟まれた部分は、いったん外してから読む。"
  - key: list-is-in-appendix
    type: fill_blank
    source: docs
    prompt_ja: "空所に入る be 動詞を、現在形で入れてください（1 語）。"
    sentence: "The list of supported browsers ____ in the appendix."
    accepted: ["is"]
    hint_ja: "「of のかたまりは、前の名詞の説明」を見直す。`of` のかたまりを外して主語の中心を決め、それが 1 つか複数かで be 動詞の形を選ぶ。"
    explanation_ja: "主語の中心は The list（一覧、1 つ）。of supported browsers（対応しているブラウザーの）は「何の一覧か」を説明する飾りなので、be 動詞は単数の is。"
    mistake_ja: "すぐ前の browsers（複数）につられて are にしやすい。of のかたまりを外してから主語を見る。"
  - key: writes-logs-of-branches
    type: reorder
    source: cli
    context_ja: コマンドのヘルプの説明
    prompt_ja: "「このコマンドは、すべてのブランチのログを 1 つのファイルに書き出す。」という意味になるように並べ替えてください。"
    tokens: ["of", "writes", "one", "command", "the", "all", "to", "This", "file", "logs", "branches"]
    answers:
      - ["This", "command", "writes", "the", "logs", "of", "all", "branches", "to", "one", "file"]
      - ["This", "command", "writes", "all", "the", "logs", "of", "branches", "to", "one", "file"]
    hint_ja: "主語・動詞・「何を」の順に組んでから、「of のかたまりは、前の名詞の説明」を見直し、`of` と `to` のかたまりをどこに置くかを考える。"
    explanation_ja: "主語 This command → 動詞 writes（書き出す）→ 何を the logs of all branches（すべてのブランチのログ）→ どこへ to one file（1 つのファイルに）。of all branches は logs のすぐ後ろに置いて「どのログか」を説明する。all the logs of branches（ブランチのログの全部）と並べても、of のかたまりが logs のすぐ後ろにあるので同じ意味になる。"
    mistake_ja: "of all branches を文の最後に回すと、「すべてのブランチの 1 つのファイル」という別の意味になる。名詞を説明する of のかたまりは、説明する名詞のすぐ後ろに置く。"
  - key: dashboard-stays-empty
    type: choice
    source: issue
    prompt_ja: "この文の empty は、どんな働きをしていますか。"
    sentence: "After the restart, the dashboard stays empty for a few minutes."
    choices:
      - "主語の the dashboard がどんな状態かを表している（主語 ＝ empty）"
      - "stays の「何を」に当たるもの（目的語）を表している"
      - "the restart がどんな状態かを表している"
      - "for a few minutes を説明している"
    answer: 0
    hint_ja: "「手順のおさらい」の 4 のとおり、飾りをくくってから、動詞の後ろが「何を」か「＝ 何か」かを見る。`stay` がどちらを作る動詞かは、「動詞の後ろを見る」の節で確かめる。"
    explanation_ja: "stay は be 動詞と同じく「〜のままである」の意味で SVC を作る。the dashboard ＝ empty（ダッシュボードが空のまま）。After the restart,（再起動の後）と for a few minutes（数分の間）は飾り。"
    mistake_ja: "stay を「滞在する」とだけ覚えていると、後ろの empty の役割が分からなくなる。stay / remain / become の後ろの形容詞は、主語の状態を表す。"
---

## 手順のおさらい

1. 文の頭の飾り（`After ...,` / `In ...,` / `To ...,`）を、カンマまでくくる
2. 前置詞のかたまりと、カンマで挟んだ補足をくくる
3. 残った名詞のかたまりが主語。その後ろの、時制を持つ動詞が文の動詞
4. 動詞の後ろが「何を」（SVO）か「＝ 何か」（SVC）か、何も無い（SV）かを見る
5. くくった飾りを戻して、意味を足す

::example{#worker-checks-id}

`To avoid duplicate emails,`（重複したメールを避けるために）と `before it sends anything`（何かを送る前に）をくくると、`the worker checks the job ID` が残る。動詞 `checks` の後ろの `the job ID` は「何を」なので SVO。

## If / When のかたまりにも主語と動詞がある

`If ...` や `When ...` で始まるかたまりの中にも、主語と動詞がある。これは条件や時を表す部分で、**文の本体はカンマの後ろ**。

::example{#command-creates-dir}

`If the directory does not exist,` の中の `the directory does not exist` は条件。本体は `the command creates it`。

::example{#snapshots-become-empty}

本体の主語は `some of the snapshots`（スナップショットのいくつか）で、動詞は `become`。`some of ...` は、後ろの名詞が複数なので複数として扱う。

## of のかたまりは、前の名詞の説明

::example{#lockfile-newer}

::example{#default-retries}

`of the lock file` や `of maxRetries` は「何の」を説明する飾り。主語の中心は、`of` の前の `The version` と `the default value`。

ただし、`some of` / `all of` / `most of` のように量を表す語の後ろの `of` では、動詞を `of` の後ろの名詞に合わせる（上の `some of the snapshots become`）。`each of` / `one of` は、後ろの名詞が複数でも単数として扱う。
