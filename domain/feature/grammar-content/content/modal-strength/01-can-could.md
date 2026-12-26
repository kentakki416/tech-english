---
key: modal-strength.can-could
title: can と could ── できる・してよい・ありうる
summary: can は「できる」「してよい」「〜することがある」の 3 つの意味を持つ。could は can の過去の形で、「できた」のほかに「〜かもしれない」「〜していただけますか」にも使う。エラーメッセージの Could not ... は「〜できなかった」。
kind: read
minutes: 10
status: published
examples:
  - id: can-skip
    source: docs
    context_ja: README のインストール手順
    en: "If you only need the CLI, you [[can skip]] this step."
    ja: "CLI だけが必要なら、この手順は飛ばしてよい。"
  - id: result-can-be-null
    source: api_reference
    en: "The result [[can be]] `null`, so check it before you use it."
    ja: "結果は `null` のことがあるので、使う前に確かめる。"
  - id: cannot-be-restored
    source: cli
    context_ja: 削除のコマンドを実行したときの確認
    en: "Deleted projects [[cannot be]] restored. Continue? (y/N)"
    ja: "削除したプロジェクトは元に戻せません。続けますか（y/N）"
  - id: could-not-connect
    source: error_message
    en: "Error: [[Could not connect]] to the database at localhost:5432."
    ja: "エラー：localhost:5432 のデータベースに接続できなかった。"
  - id: could-cause-leak
    source: code_review
    context_ja: PR のレビューのコメント
    en: "This listener is never removed, so it [[could cause]] a memory leak."
    ja: "このリスナーは一度も外されないので、メモリリークを起こすかもしれません。"
  - id: could-you-add-test
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[Could you add]] a test for the empty list case?"
    ja: "空のリストの場合のテストを足していただけますか。"
figures:
  - id: modal-structure
    kind: sentence_diagram
    sentence: "This function can return null."
    segments:
      - { text: "This function", role: subject, label_ja: "主語" }
      - { text: "can", role: modal, label_ja: "助動詞（〜することがある）" }
      - { text: "return", role: base_verb, label_ja: "動詞の原形" }
      - { text: "null", role: object, label_ja: "何を" }
    caption_ja: "助動詞の後ろの動詞は原形。主語が 1 つでも、can にも return にも -s は付かない。"
exercises:
  - key: can-throw-meaning
    type: choice
    source: api_reference
    prompt_ja: "この文の can の意味として、最も近いものはどれですか。"
    sentence: "This method can throw an error if the file is locked."
    choices:
      - "〜することがある（ありうる）"
      - "〜してよい（許可）"
      - "〜しなければならない（必須）"
      - "〜できた（過去）"
    answer: 0
    hint_ja: "主語が読む人（you）か、メソッドのような物かを先に確かめる。そのうえで「can の 3 つの意味」の表の下の段落で、主語が物のときにどの意味になりやすいかを見て、`if the file is locked` がいつも起きることか条件しだいのことかも考える。"
    explanation_ja: "主語はメソッドで、if the file is locked（ファイルがロックされていると）のときに起きうることを書いているので、「エラーを投げることがある」。メソッドに許可を与える文ではないので「してよい」ではない。can に「しなければならない」の意味は無い。過去なら could になる。"
    mistake_ja: "can を「できる」「してよい」とだけ覚えていると、「エラーを投げてもよい」のように読んでしまう。関数や値が主語で、if ... のような条件が付いているときは、「〜することがある」と読むと自然なことが多い。"
  - key: could-not-open
    type: choice
    source: error_message
    prompt_ja: "このエラーメッセージの意味として正しいものはどれですか。"
    sentence: "Could not open file `data.csv`: permission denied."
    choices:
      - "権限が無いため、`data.csv` を開けないかもしれない"
      - "`data.csv` を開いてもよいか、権限を確かめてほしい"
      - "権限が無いため、`data.csv` を開けなかった"
      - "`data.csv` を開くには、権限を足さなければならない"
    answer: 2
    hint_ja: "エラーメッセージが、起きたことの報告か、これからのことの予想かを先に考える。そのうえで「could の 3 つの使い方」の表で、`Could not ...` の例がどの行にあるかを見る。"
    explanation_ja: "エラーメッセージの Could not ... は「〜できなかった」。主語（このプログラム）は書かれていない。permission denied（権限が拒否された）が理由。起きたことの報告なので「かもしれない」ではない。「権限を確かめてほしい」と「権限を足さなければならない」は、メッセージに書かれていない頼みごとや指示。"
    mistake_ja: "could を「〜かもしれない」と覚えていると、「開けないかもしれない」のように読んでしまう。エラーメッセージやログの Could not ... は、実際に失敗したという報告。"
  - key: could-you-split
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「この関数を 2 つに分けていただけますか。」という意味になるように並べ替えてください。"
    tokens: ["function", "split", "two", "you", "into", "Could", "this"]
    answers:
      - ["Could", "you", "split", "this", "function", "into", "two"]
    hint_ja: "「could の 3 つの使い方」の表の、丁寧な依頼の例と同じ形に組む。文の頭の 2 語を決めてから、動詞・「何を」・「どうなるように」の順に続ける。"
    explanation_ja: "丁寧な依頼は Could you + 動詞の原形 ...?（〜していただけますか）。動詞は split（分ける）、何を this function、どうなるように into two（2 つに）。"
    mistake_ja: "日本語の順につられて this function を先に置きやすい。依頼の文は Could you で始め、すぐ後ろに動詞の原形を置く。"
  - key: cannot-recover
    type: fill_blank
    source: docs
    prompt_ja: "can を使って、「削除したブランチは、30 日を過ぎると元に戻せない。」という意味になるように空所を埋めてください。"
    sentence: "Deleted branches ____ be recovered after 30 days."
    accepted: ["cannot", "can't", "can not"]
    hint_ja: "can を否定の形にするとき、not をどこに付けてどう書くかを、削除の確認の例文（`Deleted projects ... be restored.`）で確かめる。空所の後ろが `be` で始まることも見る。"
    explanation_ja: "「できない」は can の否定の cannot（または短くした can't）。後ろの be recovered（元に戻される）は原形の be から始まる。cannot は 1 語でつなげて書くことが多いが、can not と離して書いても誤りではない。"
    mistake_ja: "日本語の「戻され・ない」の順につられて、not を be の後ろに置いて can be not recovered としやすい。not は can のすぐ後ろに付けて cannot / can't にする。"
---

## 助動詞は、動詞の前に付いて「強さ」を足す

**助動詞**（can / must / should / may など）は、動詞の前に付いて、「できる」「しなければならない」「してよい」のような書き手の判断を足す語。後ろの動詞は必ず原形で、主語が 1 つでも助動詞に -s は付かない（`cans` とは書かない）。

::figure{#modal-structure}

## can の 3 つの意味

| 意味 | 例 | 訳 |
| --- | --- | --- |
| できる（能力・機能） | `This tool can convert CSV to JSON.` | このツールは CSV を JSON に変換できる |
| してよい（許可） | `You can skip this step.` | この手順は飛ばしてよい |
| 〜することがある（ありうる） | `The result can be null.` | 結果は null のことがある |

ドキュメントでは 3 つとも多い。主語が you（読む人）で手順の話なら「してよい」、主語が関数や値なら「できる」か「〜することがある」のことが多い。

::example{#can-skip}

::example{#result-can-be-null}

「`null` のことがある」は、使う側が備える必要があるという合図。読み落とすと、`null` を確かめずに使ってエラーになる。

## cannot / can't：できない

`can` の否定は `cannot`（1 語につなげて書くことが多い）、短くすると `can't`。

::example{#cannot-be-restored}

## could の 3 つの使い方

| 使い方 | 例 | 訳 |
| --- | --- | --- |
| 過去にできた・できなかった | `Could not connect to the database.` | データベースに接続できなかった |
| 〜かもしれない（可能性） | `This could cause a memory leak.` | メモリリークを起こすかもしれない |
| 丁寧な依頼 | `Could you add a test?` | テストを足していただけますか |

::example{#could-not-connect}

::example{#could-cause-leak}

::example{#could-you-add-test}

:::note{tone="pitfall"}
エラーメッセージやログの `Could not ...` は「〜かもしれない」ではなく、「〜できなかった」という失敗の報告。主語（このプログラム）が書かれていないだけで、実際に起きたこと。
:::
