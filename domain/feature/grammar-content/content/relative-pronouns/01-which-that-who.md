---
key: relative-pronouns.which-that-who
title: 名詞の後ろの which / that / who ── どの名詞の説明かを見つける
summary: 名詞のすぐ後ろの which / that / who は、その名詞を後ろから説明するかたまりの始まり。人には who、物には which、どちらにも that を使う。説明のかたまりを（ ）でくくってから、文の本体の動詞を探す。
kind: read
minutes: 9
status: published
examples:
  - id: requests-that-time-out
    source: docs
    context_ja: HTTP クライアントの再試行の説明
    en: "Requests [[that time out]] are retried once."
    ja: "タイムアウトしたリクエストは、1 回だけ再試行される。"
  - id: users-who-have-not-verified
    source: docs
    en: "Users [[who have not verified their email]] cannot create projects."
    ja: "メールアドレスを確認していないユーザーは、プロジェクトを作れない。"
  - id: function-that-returns
    source: api_reference
    en: "Pass a function [[that returns the initial value]]."
    ja: "初期値を返す関数を渡す。"
  - id: script-which-generates
    source: docs
    en: "The script [[which generates the API client]] runs before every build."
    ja: "API クライアントを生成するスクリプトは、毎回のビルドの前に動く。"
  - id: make-sure-that
    source: docs
    context_ja: 手順書の確認の項目
    en: "Make sure [[that]] the server is running."
    ja: "サーバーが動いていることを確かめてください。"
figures:
  - id: relative-structure
    kind: sentence_diagram
    sentence: "The script that generates the client runs before each build."
    segments:
      - { text: "The script", role: subject, label_ja: "主語（説明される名詞）" }
      - { text: "that generates the client", role: modifier, label_ja: "説明（どんなスクリプトか）" }
      - { text: "runs", role: verb, label_ja: "文の本体の動詞" }
      - { text: "before each build", role: modifier, label_ja: "飾り（いつ）" }
    caption_ja: "that から本体の動詞の手前までが、The script の説明。説明の中の generates は、文の本体の動詞ではない。"
exercises:
  - key: developers-who-want
    type: choice
    source: docs
    context_ja: オープンソースの貢献の手引き
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Developers ____ contribute to this project should read the guide first."
    choices: ["what", "which", "who", "whose"]
    answer: 2
    hint_ja: "空所の前の名詞が人か物かを先に決める。そのうえで「説明される名詞で、使う語が変わる」の表のどの行に当たるかを確かめる。"
    explanation_ja: "空所の前の Developers（開発者）は人なので、人を説明する who を使う。who contribute to this project（このプロジェクトに貢献する）が Developers を説明し、文の本体の動詞は should read。「which」は物を説明する語で、人には使わない。「what」は前に名詞を置かずに使う語（「〜すること・もの」）で、名詞の後ろで説明を始めることはない。「whose」は後ろに名詞が要る（whose + 名詞）が、空所の後ろは動詞の contribute。"
    mistake_ja: "what を「〜するもの」と覚えていると、「貢献するもの（人）」のつもりで what を選びやすい。what は前に名詞を置かずに使う語で、Developers のような名詞の後ろには来ない。名詞の後ろで人を説明するのは who（または that）。"
  - key: job-that-cleans-up
    type: choice
    source: chat
    context_ja: チャットでの障害の報告
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The job that cleans up old logs failed last night."
    choices:
      - "昨夜失敗したジョブが、古いログを片付けた"
      - "古いログを片付けるジョブが、昨夜失敗した"
      - "ジョブは古いログを片付けた後、昨夜失敗した"
      - "古いログのせいで、昨夜ジョブが失敗した"
    answer: 1
    hint_ja: "名詞の `The job` の後ろの `that` からくくりを始め、「読み方：説明を（ ）でくくってから、本体の動詞を探す」の手順で、くくりの外に残る動詞を探す。"
    explanation_ja: "that cleans up old logs（古いログを片付ける）は The job を説明するかたまり。くくると The job failed last night（ジョブが昨夜失敗した）が残る。文の本体の動詞は failed で、cleans up は説明の中の動詞。「昨夜失敗したジョブが、古いログを片付けた」は説明と本体を入れ替えた読み方。「古いログを片付けた後」は cleans up を本体の動詞の 1 つと読んだもの。「古いログのせいで」は、文に書かれていない理由を足している。"
    mistake_ja: "最初に出てくる動詞 cleans up を本体の動詞だと思い、「ジョブが古いログを片付けた」と読みやすい。名詞のすぐ後ろの that から始まるかたまりは名詞の説明で、本体の動詞はくくりの後ろにある。"
  - key: function-that-loads
    type: reorder
    source: docs
    prompt_ja: "「設定ファイルを読み込む関数は、起動時に呼ばれる。」という意味になるように並べ替えてください。"
    tokens: ["is", "the", "that", "called", "The", "file", "loads", "at", "function", "config", "startup."]
    answers:
      - ["The", "function", "that", "loads", "the", "config", "file", "is", "called", "at", "startup."]
    hint_ja: "大文字の語から始め、説明される名詞のすぐ後ろに説明のかたまりを置く。図の `The script that generates the client runs ...` と同じ順に、説明の後ろへ本体の動詞を続ける。"
    explanation_ja: "説明される The function を主語にし、すぐ後ろに that loads the config file（設定ファイルを読み込む）を置く。その後ろに文の本体の動詞 is called（呼ばれる）と、at startup（起動時に）を続ける。The config file that loads the function ... のように名詞を入れ替えても文の形にはなるが、「設定ファイルが関数を読み込む」という意味になり、問いの日本語と合わないので正解にしない。"
    mistake_ja: "日本語の「設定ファイルを読み込む → 関数」の順につられて、that loads the config file を The function の前に置きたくなる。英語の説明は名詞の後ろに置く。"
  - key: tests-that-check
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "空所に入る 1 語を入れてください（tests を説明するかたまりの始まり）。"
    sentence: "The tests ____ check the login flow are flaky. Can you take a look?"
    accepted: ["that", "which"]
    hint_ja: "空所の前の `tests` が人か物かを決め、「説明される名詞で、使う語が変わる」の表で使える語を確かめる。"
    explanation_ja: "tests（テスト）は物なので、that か which で説明を始める。that check the login flow（ログインの流れを確かめる）が The tests を説明し、文の本体の動詞は are（are flaky：通ったり落ちたりして安定しない）。check に -s が無いのは、説明される tests が複数だから。"
    mistake_ja: "人を説明する who を入れやすい。テストは物なので who は使わない。また、空所に何も入れないと The tests check the login flow が文の本体に見え、後ろの are の行き場が無くなる。"
---

## 名詞の後ろの which / that / who は、説明の始まり

第 1 章の章末テストに、`The tool that you installed earlier updates itself automatically.` という文があった。名詞の `The tool` のすぐ後ろの `that` から、「どんなツールか」を説明するかたまりが始まっている。9-4 では、名詞の後ろの分詞のかたまりを、`Errors that are thrown inside the callback ...` のような `that` のかたまりに言い換えた。この `which` / `that` / `who` を **関係代名詞** と呼ぶ。この章では、関係代名詞で始まるかたまりを読む。

::example{#requests-that-time-out}

`that time out`（タイムアウトする）が、前の `Requests` を説明している。日本語では「タイムアウトした → リクエスト」と説明を名詞の前に置くが、英語では説明を **名詞の後ろ** に置く。名詞を読んだら「どんな？」と思いながら、後ろの説明を続けて読む。

## 説明される名詞で、使う語が変わる

| 説明される名詞 | 使う語 | 例 |
| --- | --- | --- |
| 人（ユーザー・開発者・管理者） | `who`（`that` も使える） | `users who have not verified their email` |
| 物・こと（関数・ファイル・リクエスト） | `which` / `that` | `a function that returns the initial value` |

::example{#users-who-have-not-verified}

::example{#function-that-returns}

`who` を見たら前の人を、`which` を見たら前の物を探す。`that` は人にも物にも使うので、どちらの説明かは意味で決める。

## 読み方：説明を（ ）でくくってから、本体の動詞を探す

::figure{#relative-structure}

1. 名詞のすぐ後ろの `which` / `that` / `who` を見つける
2. そこから説明が始まる。説明の中にも動詞がある（図の `generates`）
3. 主語を説明しているときは、説明は文の本体の動詞の手前で終わる。`(that generates the client)` とくくると、`The script runs before each build.` が残る
4. 本体の動詞より後ろの名詞（「何を」など）を説明しているときは、多くは文の終わりまでが説明（`Pass a function that returns the initial value.`）。ただし `Copy the files that start with a dot to the backup folder.` の `to the backup folder` のように、本体の動詞（`Copy`）につながる語が後ろに来ることもある

::example{#script-which-generates}

説明の中の動詞（`generates`）と、文の本体の動詞（`runs`）は、どちらも -s の付いた現在形で、形だけでは見分けられない。くくった中の動詞は、文の本体の動詞として数えない。

## 説明の that と、「〜ということ」の that

::example{#make-sure-that}

:::note{tone="pitfall"}
`that` がいつも名詞の説明とは限らない。上の `Make sure that ...` の `that` は、動詞の `Make sure` のすぐ後ろにあり、「サーバーが動いている、ということ」のかたまりを作る（この形は後の章でくわしく扱う）。名詞の説明の `that` は **名詞のすぐ後ろ** にあり、後ろのかたまりには主語か「何を」が欠けている。`Requests that time out` の `that time out` には主語が無い（主語に当たるのは前の `Requests`）。
:::
