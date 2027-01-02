---
key: contrast.whereas-and-instead
title: whereas と instead ── 2 つを比べる・入れ替える
summary: whereas（一方で）は 2 つのものを並べて同じ物差しで比べ、前後のどちらも成り立つ。instead（代わりに）は前に書いたものをやめて、別のものに入れ替える。文の終わりや頭の instead は、何の代わりかを前の文から補う。not A but B は「A ではなく B」。
kind: read
minutes: 10
status: published
examples:
  - id: put-whereas-patch
    source: api_reference
    context_ja: HTTP のメソッドの説明
    en: "`PUT` replaces the whole resource, [[whereas]] `PATCH` changes only the fields you send."
    ja: "`PUT` はリソースの全体を置き換える。一方で、`PATCH` は送った項目だけを変える。"
  - id: sigterm-whereas-sigkill
    source: docs
    context_ja: プロセスの止め方の説明
    en: "[[Whereas]] `SIGTERM` lets the process clean up before it exits, `SIGKILL` stops it immediately."
    ja: "`SIGTERM` はプロセスが終わる前に後片付けをできるようにするが、一方で `SIGKILL` はプロセスをすぐに止める。"
  - id: use-compat-instead
    source: changelog
    en: "The `--legacy` flag has been removed. Use `--compat` [[instead]]."
    ja: "`--legacy` フラグは消した。代わりに `--compat` を使ってほしい。"
  - id: dont-catch-instead
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Please don't catch the error here. [[Instead]], let it reach the top-level handler."
    ja: "ここでエラーを捕まえないでください。代わりに、いちばん上のハンドラーまで届くようにしてください。"
  - id: leak-not-but
    source: issue
    context_ja: 不具合の調査の報告
    en: "The memory leak is [[not]] in the parser [[but]] in the cache layer."
    ja: "メモリリークは、パーサーではなく、キャッシュの層にある。"
figures:
  - id: put-whereas-structure
    kind: sentence_diagram
    sentence: "PUT replaces the whole resource, whereas PATCH changes only the fields you send."
    segments:
      - { text: "PUT", role: subject, label_ja: "比べる 1 つめ" }
      - { text: "replaces", role: verb, label_ja: "置き換える" }
      - { text: "the whole resource,", role: object, label_ja: "何を（リソースの全体）" }
      - { text: "whereas", role: connector, label_ja: "一方で" }
      - { text: "PATCH changes only the fields you send", role: modifier, label_ja: "比べる 2 つめ（送った項目だけを変える）" }
    caption_ja: "whereas の前後は、どちらも主語 + 動詞 のある文。PUT と PATCH を、どこを変えるかという同じ物差しで比べていて、前後のどちらも成り立つ。"
exercises:
  - key: tests-whereas-database
    type: choice
    source: docs
    context_ja: テストの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Unit tests use an in-memory database, whereas integration tests run against a real one."
    choices:
      - "単体テストがメモリ上のデータベースを使っている間に、結合テストが本物のデータベースで動く"
      - "単体テストはメモリ上のデータベースを使うので、結合テストは本物のデータベースで動かす"
      - "単体テストはメモリ上のデータベースを使い、結合テストは本物のデータベースで動く"
      - "結合テストを本物のデータベースで動かすときだけ、単体テストはメモリ上のデータベースを使う"
    answer: 2
    hint_ja: "「whereas ── 2 つを並べて比べる」で、whereas の前後が、何と何をどの物差しで比べているかを確かめる。"
    explanation_ja: "whereas の前の Unit tests（単体テスト）と、後ろの integration tests（結合テスト）を、どのデータベースを使うかという同じ物差しで比べている。前後のどちらも成り立つ事実で、単体テストはメモリ上のデータベース、結合テストは本物のデータベース（a real one の one は database）。「使っている間に」は、whereas を while の時（〜の間）と読んだもの。「使うので」は、whereas を理由と読んだもの。「動かすときだけ」は、whereas を条件と読んだもの。"
    mistake_ja: "whereas を見慣れないので、知っているつなぐ語（while・because）に当てはめて読みやすい。whereas は 2 つを並べて比べる語で、時・理由・条件の意味は無い。"
  - key: sync-use-instead
    type: fill_blank
    source: changelog
    context_ja: リリースノート
    prompt_ja: "「sync コマンドは非推奨です。代わりに pull を使ってください。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The `sync` command is deprecated. Use `pull` ____."
    accepted: ["instead"]
    hint_ja: "「何の代わりかを補う」の表で、何の代わりかを前の文に書いたときに、文の終わりに置く形を確かめる。"
    explanation_ja: "文の終わりの instead は「代わりに」で、何の代わりかは前の文の sync コマンド（instead of sync）。何の代わりかを前の文に書いたので、of を付けずに instead だけを置く。rather（むしろ）は、Use pull rather. のように文の終わりに 1 語で置いて「代わりに」とは言わない。"
    mistake_ja: "「〜の代わりに」を instead of で覚えていると、of まで書きたくなる。何の代わりかを前の文に書いたときは、文の終わりに instead だけを置く。"
  - key: timeout-not-but
    type: choice
    source: issue
    context_ja: 不具合の調査の報告
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The timeout is caused not by the database but by a slow DNS lookup."
    choices:
      - "データベースだけでなく、遅い DNS の名前解決もタイムアウトの原因だ"
      - "タイムアウトの原因は、データベースではなく、遅い DNS の名前解決だ"
      - "タイムアウトの原因はデータベースで、遅い DNS の名前解決ではない"
      - "タイムアウトの原因がデータベースなのか、遅い DNS の名前解決なのかは、まだ分からない"
    answer: 1
    hint_ja: "「not A but B ── 『A ではなく B』」で、not の後ろと but の後ろのどちらが正しいほうかを確かめる。"
    explanation_ja: "not by the database but by a slow DNS lookup は「データベースによってではなく、遅い DNS の名前解決によって」。not の後ろ（データベース）は打ち消されたほうで、but の後ろ（遅い DNS の名前解決）が本当の原因。「データベースだけでなく…も」は、not only A but also B（A だけでなく B も）と読んだもの。only が無いので、データベースは原因ではない。「データベースで、…ではない」は、打ち消すほうを入れ替えたもの。「まだ分からない」は、not A but B を「A か B か」と読んだもの。but の後ろで、原因を遅い DNS の名前解決と言い切っている。"
    mistake_ja: "not を見て、文全体を打ち消していると読みやすい。not A but B では、not が打ち消すのは A だけで、but の後ろの B が正しいほう。"
  - key: staging-whereas-production
    type: reorder
    source: docs
    context_ja: 環境の使い方の決まり
    prompt_ja: "「ステージングはいつでもリセットしてよい。一方で、本番は決してリセットしてはいけない。」という意味になるように、1 つの文に並べ替えてください。"
    tokens: ["be", "Staging", "whereas", "time,", "can", "reset", "any", "at", "production", "must", "never", "be", "reset."]
    answers:
      - ["Staging", "can", "be", "reset", "at", "any", "time,", "whereas", "production", "must", "never", "be", "reset."]
    hint_ja: "「whereas ── 2 つを並べて比べる」の形で、比べる 2 つを whereas の前と後ろに 1 つずつ置く。カンマの付いた語で、1 つめのかたまりの終わりを決める。"
    explanation_ja: "1 つめのかたまりは Staging can be reset at any time（ステージングはいつでもリセットしてよい）で、カンマの後ろに whereas を置き、比べる相手の production must never be reset（本番は決してリセットしてはいけない）を続ける。ステージングと本番を、リセットしてよいかという同じ物差しで比べている。"
    mistake_ja: "can と must を入れ替えて、Staging must never be reset ... と組みやすい。和文の「してよい」は can、「決してしてはいけない」は must never。大文字で始まる語は Staging だけなので、文は Staging で始まり、whereas は 1 つめのかたまりの後ろに置く。"
---

## whereas ── 2 つを並べて比べる

whereas（一方で）は、2 つのものを並べ、同じ物差しで違いを比べる。17-2 の although と違って、どちらかが本題なのではなく、前後のどちらも同じ重さの事実。読むときは、何と何を、どの物差しで比べているかを 2 行の表に直す。

::figure{#put-whereas-structure}

::example{#put-whereas-patch}

| メソッド | 変えるのは |
| --- | --- |
| `PUT` | リソースの全体 |
| `PATCH` | 送った項目だけ |

::example{#sigterm-whereas-sigkill}

Whereas が文の頭にあっても、比べる 2 つ（`SIGTERM` と `SIGKILL`）は、前と後ろに 1 つずつある。物差しは、止まる前に後片付けができるかどうか。

16-1 と 16-4 では、2 つを並べて比べる while（〜だが一方で）を読んだ。whereas は、この比べる意味だけを持つ語で、while のような時（〜の間）の意味は無い。while が時か比べる意味か迷ったら、whereas に置き換えて意味が通るかを確かめるとよい。

:::note{tone="pitfall"}
whereas を although と同じく「前は認めること、後ろが本題」と読むと、前に書いた `PUT` の動きを軽く読んでしまう。whereas の前後は、どちらも同じ重さの事実。
:::

## instead ── 何の代わりかを補う

7-4 と 13-2 では、`instead of null`・`instead of throwing an error` のように、instead of の後ろに、やめるものを書いた。文の終わりや頭の instead は of を付けず、やめるものを前の文に書く。読むときは、何の代わりかを前の文から補う。

::example{#use-compat-instead}

文の終わりの `instead` は `instead of --legacy`（`--legacy` の代わりに）。消えた `--legacy` フラグの代わりに、`--compat` を使う。

::example{#dont-catch-instead}

文の頭の `Instead,` は、前の文で「しない」と言ったこと（ここでエラーを捕まえる）の代わりに、すること。本題は Instead の後ろ。

| 書かれている形 | 読み方 |
| --- | --- |
| `B instead of A` | A をやめて B（7-4・13-2） |
| `Use B instead.` | 前の文の A の代わりに B を使う |
| `Instead, B.` | 前の文の A をしないで、代わりに B をする |
| `not A but B` | A ではなく B |

## not A but B ── 「A ではなく B」

::example{#leak-not-but}

not A but B の順に並んだら、not の後ろ（パーサー）は打ち消されたほうで、but の後ろ（キャッシュの層）が正しいほう（本題）。17-1 の「〜だが」の but と違い、A は成り立たない。`not only A but also B`（A だけでなく B も）は only があり、A も B も成り立つので、取り違えない。順が逆の `A but not B`（A だが、B はそうではない）は、but のすぐ後ろの not B が打ち消されたほう（27-2）。
