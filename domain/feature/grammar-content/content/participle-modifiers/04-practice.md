---
key: participle-modifiers.practice
title: 練習：分詞のかたまりをくくって、長い主語をほどく
summary: 名詞の後ろの -ed / -ing のかたまりをかっこでくくり、くくった外から文の動詞を探す。1 つの名詞句に -ed と -ing が重なる形も含めて、この章のまとめの練習をする。
kind: practice
minutes: 10
status: published
examples:
  - id: errors-thrown
    source: api_reference
    en: "Errors [[thrown inside the callback]] are passed to `onError`."
    ja: "コールバックの中で投げられたエラーは、`onError` に渡される。"
  - id: worker-handling
    source: log
    en: "WARN The worker [[handling job 42]] is not responding"
    ja: "警告：ジョブ 42 を処理しているワーカーが応答していない"
  - id: fields-marked
    source: docs
    context_ja: 入力フォームの説明
    en: "Fields [[marked with an asterisk (*)]] are required."
    ja: "アスタリスク（*）の付いた項目は、入力が必須。"
  - id: variables-starting
    source: docs
    context_ja: あるフレームワークの、環境変数の説明
    en: "Environment variables [[starting with]] `PUBLIC_` are included in the browser bundle."
    ja: "`PUBLIC_` で始まる環境変数は、ブラウザ向けのバンドルに入る。"
  - id: test-covering
    source: pull_request
    context_ja: PR の説明
    en: "This PR adds a test [[covering]] the case [[reported]] in #812."
    ja: "この PR は、#812 で報告されたケースを確かめるテストを足す。"
exercises:
  - key: two-reviewers
    type: choice
    source: docs
    context_ja: チームの開発の決まり
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Pull requests ____ by at least two reviewers can be merged."
    choices: ["approved", "approving", "approve", "are approved"]
    answer: 0
    hint_ja: "文の動詞は後ろの `can be merged`。PR が承認「する」側か「される」側かを、空所の後ろの `by` も手がかりにして決める。"
    explanation_ja: "PR は 2 人以上のレビュアーに承認「される」側で、後ろに by at least two reviewers（する側）が続くので、過去分詞の approved。Pull requests approved by at least two reviewers（2 人以上のレビュアーが承認した PR）が主語のかたまりで、文の動詞は can be merged（マージできる）。「approving」は PR が承認する側になる。「approve」と「are approved」は時制を持つ動詞の形で、文の動詞 can be merged と並んで文にならない。"
    mistake_ja: "「PR を承認する」という言い方から approving を選びやすい。後ろに by ~（する側）が続く分詞は、過去分詞。"
  - key: weekly-script
    type: choice
    source: docs
    context_ja: 定期実行のスクリプトの説明
    prompt_ja: "この文の主語の中心の名詞はどれですか。"
    sentence: "The script generating reports used by the sales team runs every Monday."
    choices: ["reports", "the sales team", "Monday", "The script"]
    answer: 3
    hint_ja: "名詞の後ろの -ing と -ed のかたまりを、「手順：名詞の後ろの分詞をかっこでくくる」のとおりにくくる。1 つの名詞句に 2 つのかたまりが重なる形は、「1 つの名詞句に、-ed と -ing が両方出ることもある」で確かめる。"
    explanation_ja: "generating reports（レポートを作る）が The script を説明し、その中の used by the sales team（営業のチームが使う）が reports を説明している（used by the sales team は The script にかけても読めるが、近い名詞 reports にかけて読むのがふつう。どちらでも主語の中心は The script）。くくると The script (generating reports (used by the sales team)) runs every Monday. になり、外に残るのは The script と runs。主語が reports なら、動詞は -s の無い run になる。the sales team は by の後ろのする側、Monday は every Monday（毎週月曜に）という時の飾りの中の語。"
    mistake_ja: "動詞 runs のすぐ前の the sales team を主語だと思いやすい。名詞の後ろの分詞のかたまりの中の名詞は、主語ではない。"
  - key: failing-tests
    type: reorder
    source: docs
    context_ja: リポジトリの決まり
    prompt_ja: "「失敗しているテストを含む PR は、マージできない。」という意味になるように並べ替えてください。"
    tokens: ["be", "containing", "PRs", "tests", "cannot", "failing", "merged."]
    answers:
      - ["PRs", "containing", "failing", "tests", "cannot", "be", "merged."]
    hint_ja: "主語のかたまりは「失敗しているテストを含む PR」。説明の語の置き場所を 9-1 の「1 語なら名詞の前、ほかの語を連れていれば後ろ」で決める。「マージできない」は、助動詞の付いた受動態で組む。"
    explanation_ja: "PRs containing failing tests（失敗しているテストを含む PR）が主語のかたまり。containing は failing tests を連れているので PRs の後ろに、1 語の failing は tests の前に置く。文の動詞は cannot be merged（マージされることができない ＝ マージできない）。"
    mistake_ja: "failing と containing のどちらも -ing なので、置き場所を取り違えやすい。1 語で tests を説明する failing は名詞の前、failing tests を連れて PRs を説明する containing は名詞の後ろ。"
  - key: env-local
    type: fill_blank
    source: docs
    context_ja: あるフレームワークの、環境変数のファイルの説明
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Any setting ____ (define) in `.env.local` overrides the same setting in `.env`."
    accepted: ["defined"]
    hint_ja: "文の動詞は後ろの `overrides`。設定が「定義する」側か「定義される」側かを考える。"
    explanation_ja: "設定は .env.local の中で「定義される」側なので、過去分詞の defined。Any setting defined in .env.local（.env.local で定義した設定）が主語のかたまりで、文の動詞は overrides（上書きする。主語が 1 つなので -s が付く）。"
    mistake_ja: "「定義した設定」の「した」から、設定が何かを定義すると考えて defining を入れやすい。設定は書かれる・定義される側なので、過去分詞にする。"
  - key: old-version-users
    type: fill_blank
    source: issue
    context_ja: 機能の提案
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Show a warning to users ____ (run) an old version of the app."
    accepted: ["running"]
    hint_ja: "ユーザーが古い版を「動かす」側か「動かされる」側か、空所の後ろに「何を」が続いているかを手がかりにする。`run` の綴りの変わり方にも気を付ける。"
    explanation_ja: "ユーザーは古い版のアプリを「動かしている」側で、後ろに an old version of the app（何を）が続くので、-ing の running。users running an old version of the app は「古い版のアプリを使っている（動かしている）ユーザー」。run の -ing は n を重ねて running と書く。"
    mistake_ja: "run は過去分詞も run なので、そのまま run を入れたくなる。ユーザーは動かす側なので -ing にする。n を 1 つにした runing も誤り。"
---

## 手順：名詞の後ろの分詞をかっこでくくる

1-3 では、前置詞のかたまりやカンマで挟んだ補足をかっこでくくってから、文の骨組みを探した。名詞の後ろの分詞のかたまりも、同じようにくくれる。

1. 名詞のすぐ後ろの -ed / -ing の語を見つける
2. そこから、文の動詞・カンマ・文の終わりの手前までを（ ）でくくる
3. くくった外から、文の動詞を探す
4. くくった中を名詞の前に回して、「〜された（名詞）」「〜する（名詞）」と訳す

| 文 | くくった形 | 訳 |
| --- | --- | --- |
| `Errors thrown inside the callback are passed to onError.` | `Errors (thrown inside the callback) are passed to onError.` | コールバックの中で投げられたエラーは、onError に渡される |
| `The worker handling job 42 is not responding.` | `The worker (handling job 42) is not responding.` | ジョブ 42 を処理しているワーカーが、応答していない |

::example{#errors-thrown}

::example{#worker-handling}

::example{#fields-marked}

::example{#variables-starting}

## 1 つの名詞句に、-ed と -ing が両方出ることもある

::example{#test-covering}

`a test covering the case reported in #812` は、`test` を `covering the case ...`（そのケースを確かめる）が説明し、その中の `case` を `reported in #812`（`#812` で報告された）がさらに説明している。後ろから組み立てて、「`#812` で報告されたケース」→「それを確かめるテスト」と訳す。

:::note{tone="tip"}
名詞の後ろの分詞のかたまりは、`that` で始まるかたまりに言い換えても同じ意味になる。過去分詞なら `that` + be 動詞を補い（`Errors that are thrown inside the callback ...`）、-ing なら `that` + 動詞にする（`a function that returns a promise`。今のことなら `that is` + -ing で、`the job that is running in the background`）。名詞の後ろの that / which のかたまりは、くわしくは次の章で読む。
:::
