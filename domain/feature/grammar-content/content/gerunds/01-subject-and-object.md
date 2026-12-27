---
key: gerunds.subject-and-object
title: -ing のかたまりが主語・目的語になる ── 「〜すること」
summary: Running the tests takes about ten minutes. のように、-ing のかたまりは「〜すること」という名詞の働きをして、主語や動詞の「何を」になる。avoid / consider / recommend などは、後ろに to ではなく -ing を続ける。
kind: read
minutes: 9
status: published
examples:
  - id: using-a-cache
    source: docs
    context_ja: キャッシュの設定の説明
    en: "[[Using a cache]] is usually faster, but the data may be out of date."
    ja: "キャッシュを使う方がたいてい速いが、データが古いことがある。"
  - id: running-the-suite
    source: docs
    en: "[[Running the full test suite]] takes about ten minutes on CI."
    ja: "テストを全部動かすと、CI で 10 分ほどかかる。"
  - id: consider-reading
    source: docs
    context_ja: ファイルを読む関数の説明
    en: "For large files, consider [[reading the data in chunks]]."
    ja: "大きなファイルでは、データを小分けにして読むことを考えてください。"
  - id: recommend-enabling
    source: docs
    context_ja: アカウントの安全の説明
    en: "We recommend [[enabling two-factor authentication]] for all admin accounts."
    ja: "管理者のアカウントにはすべて、2 段階認証を有効にすることを勧めます。"
  - id: stops-sending
    source: changelog
    en: "The client now stops [[sending requests]] after five failed attempts."
    ja: "クライアントは、5 回失敗したら、リクエストを送るのをやめるようになった。"
  - id: try-clearing
    source: docs
    context_ja: 困ったときの手引き
    en: "If the page does not load, try [[clearing the browser cache]]."
    ja: "ページが読み込まれないときは、試しにブラウザのキャッシュを消してみてください。"
figures:
  - id: gerund-subject-structure
    kind: sentence_diagram
    sentence: "Running the full test suite takes about ten minutes."
    segments:
      - { text: "Running the full test suite", role: subject, label_ja: "主語（テストを全部動かすこと）" }
      - { text: "takes", role: verb, label_ja: "文の動詞（かかる。-s が付く）" }
      - { text: "about ten minutes", role: object, label_ja: "何を（10 分ほど）" }
    caption_ja: "主語は Running the full test suite のかたまり（テストを全部動かすこと）。かたまり全体で 1 つのことなので、文の動詞は -s の付いた takes になる。"
exercises:
  - key: disk-space
    type: choice
    source: issue
    context_ja: ビルドのマシンについての報告
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Rebuilding the container images ____ a lot of disk space."
    choices: ["use", "uses", "using", "are using"]
    answer: 1
    hint_ja: "主語のかたまりがどこまでで、その中心が何かを先に決める。「-ing のかたまりは『〜すること』」で、-ing のかたまりが主語のときの動詞の形を確かめる。"
    explanation_ja: "主語は Rebuilding the container images（コンテナのイメージを作り直すこと）のかたまり。かたまり全体で 1 つのことなので、動詞は -s の付いた uses になる（イメージを作り直すと、ディスクをたくさん使う）。「use」と「are using」は、すぐ前の複数の images を主語と読んだ形。「using」は時制を持たないので、文の動詞にならない。"
    mistake_ja: "動詞のすぐ前の images が複数なので、use や are using を選びやすい。images は Rebuilding の「何を」で、主語は -ing のかたまり全体。"
  - key: finish-downloading
    type: fill_blank
    source: docs
    context_ja: インストールの手順
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Wait until the installer finishes ____ (download) the packages."
    accepted: ["downloading"]
    hint_ja: "空所の前の `finishes` の後ろに、どんな形で動詞を続けるかを「動詞の後ろの -ing は『〜することを』」の表で確かめる。"
    explanation_ja: "finish は後ろに -ing を続けて「〜し終える」。the installer finishes downloading the packages で「インストーラーがパッケージをダウンロードし終える」。finish の後ろに to download は続けない。"
    mistake_ja: "第 12 章の need to / plan to と同じように、to download と書きやすい。finish の後ろは -ing で、to は続けない。"
  - key: consider-caching
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "If you do not need real-time data, ____ caching the responses for a few minutes."
    choices: ["plan", "decide", "try to", "consider"]
    answer: 3
    hint_ja: "空所の後ろが `caching`（-ing の形）であることに目を付ける。「動詞の後ろの -ing は『〜することを』」の表と、その下の第 12 章の動詞との違いで、後ろに -ing を続けられる語を選ぶ。"
    explanation_ja: "空所の後ろが -ing の caching なので、-ing を続ける consider（〜することを考える）が入る。「リアルタイムのデータが要らないなら、レスポンスを数分キャッシュすることを考えて」というレビューの勧め。「plan」と「decide」は後ろに to を続ける動詞（plan to cache）。「try to」の to の後ろには、動詞の原形が来る（try to cache）。"
    mistake_ja: "意味だけで考えると plan（〜するつもりだ）も入りそうに見える。plan の後ろは to + 動詞の原形（第 12 章）で、-ing は続かない。"
  - key: migration-hours
    type: reorder
    source: docs
    context_ja: データベースの移行の計画
    prompt_ja: "「データベースを移すには、数時間かかる。」という意味になるように並べ替えてください。"
    tokens: ["several", "Migrating", "takes", "the", "database", "hours."]
    answers:
      - ["Migrating", "the", "database", "takes", "several", "hours."]
    hint_ja: "主語は「データベースを移すこと」で、-ing のかたまりで作る。文の動詞は「かかる」で、図の文と同じ形になる。"
    explanation_ja: "Migrating the database（データベースを移すこと）が主語のかたまりで、文の動詞は takes（かかる）、several hours（数時間）がその後ろに続く。主語は 1 つのことなので、takes に -s が付いている。"
    mistake_ja: "Migrating だけを主語にして、Migrating takes the database several hours. と並べやすい（It takes me an hour. の「take + 人 + 時間」の形に引かれる）。データベースは「移す」の「何を」なので Migrating のすぐ後ろに置き、Migrating the database 全体を主語にする。"
---

## -ing のかたまりは「〜すること」

1-1 で、-ing の形だけでは文の動詞にならないと読んだ。第 9 章では、名詞の後ろの -ing が前の名詞を説明する形を読んだ。-ing には、もう 1 つ、それ自体が名詞の働きをして「〜すること」を表す使い方がある。この -ing を **動名詞** という。

::example{#using-a-cache}

9-2 の注意書きで送った形。`Using a cache` は「キャッシュを使うこと」で、文の主語になっている。文の動詞は `is`。

::figure{#gerund-subject-structure}

::example{#running-the-suite}

動名詞も、後ろに「何を」や `on ~` などを連れてかたまりになる。主語の -ing のかたまりは、**文の動詞の手前まで**。かたまり全体で 1 つのことなので、現在形の動詞には -s が付き、be 動詞は `is` になる。`Running the tests takes about ten minutes.` のように、-ing の後ろの名詞が複数（`tests`）でも、動詞は `takes`。

日本語にするときは、「テストを全部動かすことは、10 分かかる」より、「テストを全部動かすと、10 分かかる」「〜するのに、10 分かかる」のように訳した方が自然なことが多い。

## 動詞の後ろの -ing は「〜することを」

4-2 で `Avoid calling ...`（〜するのを避ける）を読んだ。avoid のほかにも、後ろに -ing を続ける動詞がある。動詞のすぐ後ろの -ing のかたまりは、その動詞の「何を」に当たる。

| 書かれている形 | 読み方 |
| --- | --- |
| `avoid + -ing` | 〜するのを避ける（4-2） |
| `consider + -ing` | 〜することを考える・〜してはどうか |
| `recommend + -ing` | 〜することを勧める |
| `finish + -ing` | 〜し終える |
| `stop + -ing` | 〜するのをやめる |
| `keep + -ing` | 〜し続ける |

::example{#consider-reading}

::example{#recommend-enabling}

::example{#stops-sending}

第 12 章の need / plan / fail などは、後ろに to を続けた（`need to restart`）。-ing と to のどちらを続けるかは動詞ごとに決まっていて、`avoid to use` や `plan releasing` とは書かない。

## try と stop は、-ing と to で意味が変わる

| 書かれている形 | 読み方 |
| --- | --- |
| `try + -ing` | 試しに〜してみる（それで直るかを確かめる） |
| `try to + 動詞` | 〜しようとする（12-3。できるかどうかは分からない） |
| `stop + -ing` | 〜するのをやめる |
| `stop to + 動詞` | 〜するために（手を）止める（12-2 の目的の to） |

::example{#try-clearing}

困ったときの手引きの `Try restarting the server.` は「試しにサーバーを再起動してみて」。12-3 の `The client tries to reconnect` は「つなぎ直そうとする」で、つなぎ直せるかどうかはまだ分からない。

:::note{tone="pitfall"}
文の頭の -ing のかたまりの後ろに、カンマと「主語 + 動詞」が続くときは、-ing のかたまりは主語ではない。`Using a cache, the app responds faster.` の主語は `the app` で、`Using a cache,` は「キャッシュを使って」と文に付け足した説明。カンマの無い `Using a cache is faster.` では、-ing のかたまりがそのまま主語になる。
:::
