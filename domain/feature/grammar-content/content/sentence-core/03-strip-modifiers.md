---
key: sentence-core.strip-modifiers
title: 飾りを外して、骨組みだけを残す
summary: 前置詞のかたまり（in ... / for ...）・副詞・カンマで挟んだ補足は、文の骨組みに付いた飾り。かっこでくくって外すと、主語と動詞がすぐ見つかる。
kind: read
minutes: 9
status: draft
examples:
  - id: reads-settings
    source: docs
    context_ja: デプロイの手引き
    en: "In production, [[the server reads]] its settings from environment variables."
    ja: "本番環境では、サーバーは設定を環境変数から読む。"
  - id: callback-receives
    source: api_reference
    en: "For each item in the list, [[the callback receives]] the item and its index."
    ja: "リストの要素ごとに、コールバックはその要素とインデックスを受け取る。"
  - id: timeout-not-number
    source: error_message
    en: "Error: [[The value]] of `timeout` in config.yaml [[is]] not a number."
    ja: "エラー：config.yaml の `timeout` の値が数値ではない。"
  - id: cache-expires
    source: code_comment
    code: "// The cache, which is shared across workers, expires after ten minutes.\nconst CACHE_TTL_MS = 10 * 60 * 1000;"
    en: "[[The cache]], which is shared across workers, [[expires]] after ten minutes."
    ja: "キャッシュは（ワーカーの間で共有されていて）10 分で期限が切れる。"
  - id: importer-skips
    source: pull_request
    context_ja: PR の説明
    en: "With this change, [[the importer skips]] empty rows instead of failing."
    ja: "この変更で、取り込みの処理は空の行で失敗せず、その行を飛ばすようになる。"
figures:
  - id: strip-structure
    kind: sentence_diagram
    sentence: "By default, the CLI writes logs to the standard output."
    segments:
      - { text: "By default,", role: modifier, label_ja: "飾り（特に設定しなければ）" }
      - { text: "the CLI", role: subject, label_ja: "主語" }
      - { text: "writes", role: verb, label_ja: "動詞" }
      - { text: "logs", role: object, label_ja: "何を" }
      - { text: "to the standard output", role: modifier, label_ja: "飾り（どこへ）" }
    caption_ja: "飾りを外すと the CLI writes logs（CLI がログを書く）が残る。"
exercises:
  - key: pipeline-subject
    type: choice
    source: docs
    context_ja: CI の設定の説明
    prompt_ja: "次の文の主語はどれですか。"
    sentence: "Before each deploy, the pipeline on the main branch runs all unit tests."
    choices: ["the pipeline", "each deploy", "the main branch", "all unit tests"]
    answer: 0
    hint_ja: "「手順：かっこでくくってから読む」の 1〜3 の順に、前置詞で始まるまとまりを（ ）でくくってから、残った名詞のかたまりを探す。"
    explanation_ja: "Before each deploy,（デプロイの前に毎回）と on the main branch（main ブランチの）は飾り。外すと the pipeline runs all unit tests（パイプラインがすべての単体テストを動かす）が残る。主語は the pipeline、動詞は runs。"
    mistake_ja: "動詞 runs のすぐ前にある the main branch を主語だと思いやすい。on で始まるかたまりは飾りなので、主語にはならない。"
  - key: only-current-directory
    type: choice
    source: docs
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "On Linux, the tool only checks files in the current directory."
    choices:
      - "Linux では、このツールはすべてのディレクトリのファイルを調べる"
      - "このツールは Linux でだけ動き、今のディレクトリを調べる"
      - "Linux では、このツールは今のディレクトリにあるファイルだけを調べる"
      - "Linux では、今のディレクトリにあるツールだけがファイルを調べる"
    answer: 2
    hint_ja: "「手順：かっこでくくってから読む」で骨組みを取り出してから、「ポイント」のとおり、`only` などの飾りを 1 つずつ戻して意味を確かめる。"
    explanation_ja: "骨組みは the tool checks files（ツールがファイルを調べる）。On Linux（Linux では）、only（〜だけ）、in the current directory（今のディレクトリの）が飾り。ここでは only が、調べるファイルを今のディレクトリのものに絞っている。"
    mistake_ja: "only のような 1 語の飾りを読み飛ばすと、「すべてのディレクトリのファイルを調べる」のように範囲を取り違える。in the current directory を tool に付けて読むと「今のディレクトリにあるツールだけ」になるが、tool の後ろには動詞 checks が続くので、このかたまりは files を説明している。"
  - key: flag-disabled
    type: reorder
    source: docs
    prompt_ja: "「デフォルトでは、このフラグは無効になっている。」という意味になるように並べ替えてください。"
    tokens: ["is", "flag", "default,", "disabled", "By", "this"]
    answers:
      - ["By", "default,", "this", "flag", "is", "disabled"]
    hint_ja: "「長い文の多くは、短い骨組み + 飾り」の図のように、文の頭の飾りはカンマで骨組みと分かれる。大文字の語とカンマの付いた語から飾りを先に組み、その後ろに骨組みを続ける。"
    explanation_ja: "By default,（特に設定しなければ）は文の頭に置く飾り。カンマの後ろに、骨組みの this flag is disabled（主語 + be 動詞 + 状態）が続く。"
    mistake_ja: "日本語の「このフラグは」につられて this flag から始めたくなるが、this は小文字なので文の頭には来ない。大文字の By と、カンマの付いた default, から、By default, が文の頭に来ると分かる。"
  - key: jobs-stay
    type: fill_blank
    source: docs
    context_ja: ジョブのキューの説明
    prompt_ja: "（ ）の動詞を現在形の正しい形にして、空所に入れてください（1 語）。"
    sentence: "When all workers are busy, new jobs from the API ____ (stay) in the queue."
    accepted: ["stay"]
    hint_ja: "文の頭の `When` のかたまりをカンマまでくくり、「手順：かっこでくくってから読む」のとおり前置詞で始まるまとまりもくくってから、主語が 1 つか複数かを決める。「気をつけること」も見直す。"
    explanation_ja: "When all workers are busy,（ワーカーが全部ふさがっているとき）と from the API（API から来た）は飾り。主語は new jobs（複数）なので、動詞に -s を付けない。"
    mistake_ja: "動詞のすぐ前の the API（単数）につられて stays にしやすい。飾りを外してから主語を決める。"
---

## 長い文の多くは、短い骨組み + 飾り

技術文書の長い文も、骨組みは `The server reads its settings.` のように短いことが多い。長く見えるのは、骨組みに **飾り**（いつ・どこで・どのように・どんな を足す部分）が付いているから。

::figure{#strip-structure}

## 外してよい 3 種類の飾り

| 飾り | 形 | 例 |
| --- | --- | --- |
| 前置詞のかたまり | `in` / `on` / `for` / `with` / `after` / `by` などで始まる語のまとまり | `in production`、`for each item`、`by default` |
| 副詞 | 動詞や文全体に「どのように・どのくらい」を足す 1 語 | `automatically`、`only`、`always`、`already` |
| カンマで挟んだ補足 | `,` と `,` の間に入った説明 | `, which is shared across workers,` |

## 手順：かっこでくくってから読む

1. 前置詞で始まるまとまりを（ ）でくくる。まとまりは、次の動詞やカンマの手前まで
2. カンマで挟まれた補足を（ ）でくくる
3. 残った部分から主語と動詞を探す

::example{#reads-settings}

`In production,` をくくると、`the server reads its settings` が残る。`from environment variables` も「どこから」を足す飾り。

::example{#callback-receives}

::example{#timeout-not-number}

`of` で始まる `of timeout in config.yaml` は「何の値か」を説明する飾り。外すと `The value is not a number.` が残る。

::example{#cache-expires}

カンマで挟まれた `which is shared across workers`（ワーカーの間で共有されている）は、`The cache` の補足。外すと `The cache expires after ten minutes.` が残る。

::example{#importer-skips}

:::note{tone="pitfall"}
飾りの中にも名詞がある（`the main branch`、`the API` など）。**動詞のすぐ前の名詞が主語とは限らない。** 主語は、飾りを外した後に残った名詞のかたまり。
:::

:::note{tone="tip"}
飾りは「後回しにする」もので、「読み飛ばす」ものではない。`only`（〜だけ）や `except ...`（〜を除いて）のように、意味を大きく変える飾りもある。骨組みをつかんだら、飾りを 1 つずつ戻して読む。
:::
