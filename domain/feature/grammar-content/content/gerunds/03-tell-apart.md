---
key: gerunds.tell-apart
title: -ing の働きを、直前の語で見分ける
summary: -ing は、be 動詞の後ろなら進行形（文の動詞）、名詞の後ろなら名詞の説明（第 9 章）、文の頭・動詞・前置詞の後ろなら名詞（〜すること）。名詞の前の 1 語の -ing にも、「〜している」と「〜の・〜するための」の 2 通りがある。
kind: read
minutes: 10
status: published
examples:
  - id: process-listening
    source: docs
    context_ja: 開発環境の説明
    en: "The process [[listening on port 3000]] is the dev server."
    ja: "ポート 3000 で待ち受けているプロセスが、開発用のサーバー。"
  - id: stopped-listening
    source: log
    en: "WARN The dev server stopped [[listening on port 3000]]"
    ja: "警告：開発用のサーバーが、ポート 3000 で待ち受けるのをやめた"
  - id: test-causing
    source: pull_request
    context_ja: PR の説明
    en: "This PR removes the test [[causing the timeout]] on CI."
    ja: "この PR は、CI でタイムアウトを起こしているテストを消す。"
  - id: first-step-installing
    source: docs
    context_ja: 入門の手引き
    en: "The first step is [[installing the CLI]]."
    ja: "最初の手順は、CLI を入れること。"
  - id: parsing-error
    source: error_message
    en: "[[Parsing]] error at line 12: missing closing bracket"
    ja: "12 行目で解析のエラー：閉じかっこが足りない"
figures:
  - id: two-ing-structure
    kind: sentence_diagram
    sentence: "Stopping the containers running in the background frees up memory."
    segments:
      - { text: "Stopping the containers", role: subject, label_ja: "主語のかたまりの始まり（-ing：コンテナを止めること）" }
      - { text: "running in the background", role: modifier, label_ja: "containers の説明（-ing：裏で動いている）" }
      - { text: "frees up", role: verb, label_ja: "文の動詞（空ける。-s が付く）" }
      - { text: "memory", role: object, label_ja: "何を（メモリ）" }
    caption_ja: "Stopping は文の頭にあるので名詞（止めること）、running は名詞 containers のすぐ後ろにあるので containers の説明。主語は Stopping the containers running in the background のかたまり（裏で動いているコンテナを止めること）で、文の動詞は frees up。"
exercises:
  - key: worker-stopped
    type: choice
    source: log
    context_ja: 障害の報告
    prompt_ja: "次の文の動詞（文の本体の、時制を持つ動詞）はどれですか。"
    sentence: "The worker processing the queue stopped responding."
    choices: ["processing", "responding", "queue", "stopped"]
    answer: 3
    hint_ja: "2 つの -ing の直前の語を見て、「-ing の働きは、直前の語で決まる」の表で、それぞれがどの働きかを決める。時制を持つ動詞は、その外に残る。"
    explanation_ja: "processing の直前は名詞 worker なので、processing the queue（キューを処理している）は worker の説明（第 9 章）。responding の直前は動詞 stopped なので、responding は stop の「何を」（応答するのをやめた）。だから文の動詞は stopped で、文は「キューを処理しているワーカーが、応答しなくなった」。「processing」と「responding」は -ing の形だけで、時制を持たない。「queue」は processing の「何を」に当たる名詞。"
    mistake_ja: "worker のすぐ後ろの processing を「ワーカーが処理している」と文の動詞に読みやすい。be 動詞の無い -ing は文の動詞にならず、名詞の後ろなら名詞の説明。"
  - key: same-as-avoid-running
    type: choice
    source: docs
    context_ja: マイグレーションの手順
    prompt_ja: "この文の running と同じ種類の -ing（進行形・名詞の説明・名詞〈〜すること〉のどれか）を含む文はどれですか。"
    sentence: "Avoid running the migration twice."
    choices:
      - "Running the migration twice corrupts the data."
      - "The migration is running now."
      - "Restart the job running the migration."
      - "Do not cancel a running migration."
    answer: 0
    hint_ja: "まず元の文の running の直前の語を見て、働きを「-ing の働きは、直前の語で決まる」の表で決める。次に、選択肢のそれぞれの running の直前の語を確かめる。"
    explanation_ja: "Avoid running の running は、動詞 Avoid の後ろにあるので名詞（流すこと）。「Running the migration twice corrupts the data.」の Running は文の頭にあり、主語になる名詞（マイグレーションを 2 回流すこと）で、どちらも名詞（〜すること）の -ing。「The migration is running now.」は be 動詞の後ろなので進行形。「Restart the job running the migration.」は名詞 job の後ろなので job の説明（マイグレーションを流しているジョブ）。「Do not cancel a running migration.」は名詞の前の 1 語の -ing で、「動いている（マイグレーション）」と名詞を説明する。"
    mistake_ja: "同じ running という語なので、どれも同じ働きに見えやすい。-ing の働きは語では決まらず、直前の語（be 動詞・名詞・動詞・前置詞・文の頭）で決まる。"
  - key: remaining-and-debugging
    type: choice
    source: docs
    context_ja: 入門の手引き
    prompt_ja: "この文の remaining と debugging の読み方の組み合わせとして正しいものはどれですか。"
    sentence: "Skip the remaining steps if you only need the debugging tools."
    choices:
      - "remaining は「残すための」、debugging は「デバッグのための」"
      - "remaining は「残っている」、debugging は「デバッグのための」"
      - "remaining は「残っている」、debugging は「デバッグしている」"
      - "remaining は「残すための」、debugging は「デバッグしている」"
    answer: 1
    hint_ja: "「名詞の前の 1 語の -ing」のとおり、steps と tools のそれぞれを主語にして、その -ing の動詞で文が作れるかを確かめる。"
    explanation_ja: "The steps remain.（手順が残っている）のように steps を主語にした文が作れるので、remaining は「残っている（手順）」と名詞を説明する。The tools are debugging.（ツールがデバッグしている）とは言えない。デバッグするのは人で、ツールはそのためのものなので、debugging は「デバッグのための（ツール）」。文は「デバッグのためのツールだけが要るなら、残りの手順は飛ばしてよい」。"
    mistake_ja: "名詞の前の -ing をどれも「〜している」と読むと、「デバッグしているツール」になりやすい。名詞がその動作をしないなら、「〜の・〜するための」と読む。"
  - key: fixing-failing-tests
    type: reorder
    source: chat
    context_ja: チームのチャット
    prompt_ja: "「失敗しているテストを直すのに、1 時間かかった。」という意味になるように並べ替えてください。"
    tokens: ["took", "failing", "Fixing", "the", "an", "tests", "hour."]
    answers:
      - ["Fixing", "the", "failing", "tests", "took", "an", "hour."]
    hint_ja: "主語は「失敗しているテストを直すこと」で、-ing のかたまりで作る。1 語で tests を説明する -ing の置き場所は、「名詞の前の 1 語の -ing」で確かめる。"
    explanation_ja: "Fixing the failing tests（失敗しているテストを直すこと）が主語のかたまりで、文の動詞は took（かかった。take の過去形）。Fixing は文の頭の名詞（直すこと）、failing は tests の前に置いて「失敗している（テスト）」と名詞を説明する 1 語の -ing。"
    mistake_ja: "Fixing と failing のどちらも -ing なので、置き場所を取り違えやすい。文の頭の Fixing が「〜すること」の主語、tests の前の failing が名詞の説明。"
---

## -ing の働きは、直前の語で決まる

ここまでで、-ing の働きを 3 つ読んだ。どれなのかは、-ing の直前の語でほぼ決まる。

| -ing の直前 | 働きと読み方 |
| --- | --- |
| be 動詞（`The job is running.`） | 進行形（3-1）：今〜している。be 動詞と組んで文の動詞になる |
| 名詞（`the job running in the background`） | 名詞の説明（第 9 章）：〜している（名詞）・〜する（名詞） |
| 文の頭・動詞・前置詞（`Running the job takes ten minutes.`・`stop running the job`・`before running the job`） | 名詞（動名詞。13-1・13-2）：〜すること |

::figure{#two-ing-structure}

1 つの文に、働きの違う -ing が並ぶこともある。-ing を見るたびに、直前の語を確かめる。

## 名詞の後ろの -ing と、動詞・前置詞の後ろの -ing

同じかたまりでも、直前の語が変わると働きが変わる。

::example{#process-listening}

::example{#stopped-listening}

1 つめの文の `listening on port 3000` は、直前が名詞 `process` なので、process の説明（ポート 3000 で待ち受けている）。2 つめのログでは、直前が動詞 `stopped` なので、stop の「何を」（待ち受けるのをやめた）。

::example{#test-causing}

動詞の後ろでも、間に名詞があれば、-ing の直前は名詞。`removes the test causing the timeout` の `causing the timeout` は、`removes` の「何を」ではなく、`the test` の説明（タイムアウトを起こしているテスト）。

## be 動詞の後ろの -ing

be 動詞の後ろの -ing は、ほとんどが進行形（3-1）。ただし、主語が「手順」「目的」「仕事」のようなことがらで、「主語 ＝ -ing のかたまり」になっているときは、名詞（〜すること）。

::example{#first-step-installing}

見分けるには、主語がその -ing の動作をするかを確かめる。`The server is running.` はサーバーが動く（進行形）。`The first step is installing the CLI.` は、手順が CLI を入れるのではないので、「最初の手順は、CLI を入れること」と読む。

## 名詞の前の 1 語の -ing

9-4 の確認問題の `failing tests`（失敗しているテスト）のように、1 語の -ing は名詞の前にも置く。名詞の前の -ing にも 2 通りの読み方がある。

| 名詞と -ing の関係 | 読み方と例 |
| --- | --- |
| 名詞がその動作をする（`The tests are failing.` と言える） | 〜している（名詞）：`failing tests`（失敗しているテスト）・`a running container`（動いているコンテナ）・`missing fields`（足りない項目） |
| 名詞はその動作をしない（`The error is parsing.` とは言えない） | 〜の・〜するための（名詞）。この -ing は動名詞：`a parsing error`（解析のエラー）・`the billing page`（請求のページ）・`the logging level`（ログのレベル） |

::example{#parsing-error}

`Parsing error` は「解析しているエラー」ではなく、解析のときに起きたエラー。迷ったら、名詞を主語にして、その -ing の動詞で文を作ってみる（`The tests are failing.`・`The tests fail.`）。意味が通れば「〜している」、通らなければ「〜の・〜するための」と読む。
