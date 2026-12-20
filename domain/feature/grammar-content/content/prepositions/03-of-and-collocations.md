---
key: prepositions.of-and-collocations
title: of と、動詞・形容詞とセットの前置詞
summary: of は「〜の」で、後ろから前の名詞を説明する（a list of files ＝ ファイルの一覧）。depend on / compatible with / responsible for のように、動詞や形容詞と前置詞が決まった組み合わせになるものは、組で覚える。
kind: read
minutes: 10
status: draft
examples:
  - id: one-of-values
    source: error_message
    en: "Error: `mode` must be [[one of]] the following values: dev, test, prod."
    ja: "エラー：`mode` は次の値のどれか 1 つでなければならない：dev、test、prod。"
  - id: number-of-items
    source: api_reference
    en: "Returns [[the number of]] open connections in the pool."
    ja: "プールの中の、開いている接続の数を返す。"
  - id: depends-on-format
    source: api_reference
    en: "The return type [[depends on]] the value of the `format` option."
    ja: "戻り値の型は、`format` オプションの値によって決まる。"
  - id: compatible-with
    source: changelog
    en: "This release is fully [[compatible with]] Node.js 24."
    ja: "このリリースは、Node.js 24 と完全に互換性がある。"
  - id: responsible-for
    source: code_comment
    code: "// This class is responsible for retrying failed jobs.\nexport class RetryScheduler {"
    en: "This class [[is responsible for]] retrying failed jobs."
    ja: "このクラスは、失敗したジョブのやり直しを受け持つ。"
  - id: rely-on-order
    source: docs
    context_ja: レスポンスの形の説明
    en: "Do not [[rely on]] the order of the keys in the response."
    ja: "レスポンスのキーの順番に頼らないこと。"
figures:
  - id: of-structure
    kind: sentence_diagram
    sentence: "The size of the uploaded file exceeds the limit."
    segments:
      - { text: "The size", role: head, label_ja: "中心の名詞（何が）" }
      - { text: "of the uploaded file", role: modifier, label_ja: "どれの（後ろから説明）" }
      - { text: "exceeds", role: verb, label_ja: "動詞（超える）" }
      - { text: "the limit", role: object, label_ja: "何を（上限）" }
    caption_ja: "主語は The size of the uploaded file のかたまり。中心は size で、of 以下が「どのファイルの」を後ろから説明する。"
exercises:
  - key: depends-on-env
    type: choice
    source: api_reference
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The behavior of this function depends ____ the environment."
    choices: ["on", "in", "of", "at"]
    answer: 0
    hint_ja: "空所の前の `depends` に注目する。日本語の「環境に」の「に」から選ばず、「組で覚える前置詞」で、動詞と組んで「〜による・〜で変わる」になる形を確かめる。"
    explanation_ja: "depend は on と組んで depend on ~（〜による・〜で変わる）になる。この組み合わせは決まっていて、in・of・at は depend の後ろに来ない。"
    mistake_ja: "日本語の「環境に依存する」の「に」から in や at を選びやすい。depend の後ろの前置詞は on と組で覚える。"
  - key: consists-of
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Each entry consists ____ a key and a value."
    choices: ["in", "with", "of", "from"]
    answer: 2
    hint_ja: "「各項目はキーと値でできている」という意味の組を考える。日本語の「で」から選ばず、「組で覚える前置詞」の表で `consist` と組む語を確かめる。"
    explanation_ja: "consist of ~ は「〜でできている」。Each entry consists of a key and a value は「各項目はキーと値でできている」。consist with・consist from とは言わない。consist in は「（本質が）〜にある」という別の意味の硬い言い方で、ここには合わない。"
    mistake_ja: "「〜で」から with を選びやすい。「〜でできている」の consist は of と組で覚える。"
  - key: list-of-changed-files
    type: reorder
    source: cli
    context_ja: コマンドのヘルプの説明
    prompt_ja: "「そのコマンドは、変更されたファイルの一覧を表示する。」という意味になるように並べ替えてください。"
    tokens: ["changed", "shows", "of", "The", "list", "files", "command", "a"]
    answers:
      - ["The", "command", "shows", "a", "list", "of", "changed", "files"]
    hint_ja: "和文の「変更されたファイルの一覧」の中心の名詞がどれかを先に決める。この節の最初の図と「of：後ろから前の名詞を説明する」の表で、中心の名詞と of の順を確かめる。"
    explanation_ja: "a list of changed files は「変更されたファイルの一覧」。A of B は「B の A」で、日本語とは順番が逆になる。中心の名詞（list）が先に来て、of 以下が中身を説明する。"
    mistake_ja: "日本語の「変更されたファイルの → 一覧」の順につられて、changed files of a list と並べやすい。of の前に「一覧」、後ろに「何の」を置く。"
  - key: specific-to
    type: fill_blank
    source: docs
    prompt_ja: "空所に前置詞を 1 語入れてください。"
    sentence: "This option is specific ____ Windows and is ignored on other platforms."
    accepted: ["to"]
    hint_ja: "`specific` は、後ろに来る前置詞が決まっている形容詞。「Windows 向けの」の「向け」から選ばず、「組で覚える前置詞」の表で `specific` と組む語を確かめる。"
    explanation_ja: "specific to ~ は「〜に特有の・〜だけの」。This option is specific to Windows は「このオプションは Windows だけのもの」。後半の is ignored on other platforms（ほかの環境では無視される）とつながる。"
    mistake_ja: "「Windows 向けの」から for を入れやすい。「〜に特有の・〜だけの」の意味では、specific は to と組で使う（specific for と書いた文も見かけるが、技術文書では to がふつう）。"
---

## of：後ろから前の名詞を説明する

`A of B` は「B の A」。日本語と順番が逆になる。

::figure{#of-structure}

| 意味 | 例 | 訳 |
| --- | --- | --- |
| 中身 | `a list of files` | ファイルの一覧 |
| 持ち主・所属 | `the value of the header` | ヘッダーの値 |
| 部分 | `one of the options` | オプションのうちの 1 つ |

::example{#one-of-values}

::example{#number-of-items}

`the number of ~` は「〜の数」。`a number of ~` は「いくつかの〜」という別の意味になるので、冠詞（`the` か `a` か）まで見る。

## 組で覚える前置詞

動詞や形容詞の中には、後ろに来る前置詞が決まっているものがある。前置詞だけで意味を考えず、**組で 1 つの意味** として覚える。

| 組 | 意味 | 例 |
| --- | --- | --- |
| `depend on` | 〜による・〜で変わる | `The result depends on the input.` |
| `rely on` | 〜に頼る | `Do not rely on this behavior.` |
| `consist of` | 〜でできている | `consists of a key and a value` |
| `refer to` | 〜を指す・〜を参照する | `refer to the docs` |
| `based on` | 〜をもとにした | `based on the user's locale` |
| `compatible with` | 〜と互換性がある | `compatible with Node.js 24` |
| `responsible for` | 〜を受け持つ | `responsible for routing` |
| `specific to` | 〜に特有の | `specific to Windows` |
| `different from` | 〜と違う | `different from the previous version` |

::example{#depends-on-format}

::example{#compatible-with}

::example{#responsible-for}

::example{#rely-on-order}

:::note{tone="tip"}
`depend on` を「〜に依存する」と訳すと、日本語が硬くなりやすい。`It depends on the browser.` は「ブラウザーによる（ブラウザーで変わる）」と読むと自然。
:::
