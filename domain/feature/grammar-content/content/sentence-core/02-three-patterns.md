---
key: sentence-core.three-patterns
title: 動詞の後ろを見る ── SV・SVO・SVC の 3 つの型
summary: 動詞の後ろに何も無い（SV）、「何を」が来る（SVO）、「主語 ＝ 何か」が来る（SVC）。3 つの型に当てはめると、動詞の後ろの名詞の役割が分かる。
kind: read
minutes: 9
status: published
examples:
  - id: connection-closed
    source: log
    en: "WARN [[The connection closed]] unexpectedly."
    ja: "警告：接続が思いがけず閉じた。"
  - id: returns-new-array
    source: api_reference
    context_ja: 配列のメソッドの説明
    en: "This method [[returns a new array]] and does not change the original one."
    ja: "このメソッドは新しい配列を返し、元の配列は変えない。"
  - id: supports-windows
    source: changelog
    en: "The CLI now [[supports Windows on ARM]]."
    ja: "CLI が ARM 版の Windows に対応した。"
  - id: remains-locked
    source: docs
    context_ja: トラブルシューティングの節
    en: "[[The file remains locked]] until the process exits."
    ja: "そのプロセスが終了するまで、ファイルはロックされたままになる。"
  - id: looks-vague
    source: code_review
    context_ja: PR のレビューのコメント
    en: "This name [[looks]] a bit [[vague]]. How about `retryCount`?"
    ja: "この名前は少しあいまいに見えます。`retryCount` はどうでしょう。"
figures:
  - id: svc-structure
    kind: sentence_diagram
    sentence: "The default value is false."
    segments:
      - { text: "The default value", role: subject, label_ja: "主語" }
      - { text: "is", role: verb, label_ja: "動詞（＝ の働き）" }
      - { text: "false", role: complement, label_ja: "補語（主語がどんなものか）" }
    caption_ja: "SVC の文。主語 ＝ 補語 の関係になる。"
exercises:
  - key: empty-role
    type: choice
    source: api_reference
    context_ja: ステータスコード 204 の説明
    prompt_ja: "この文の empty は、どんな働きをしていますか。"
    sentence: "The response body is empty."
    choices:
      - "is の「何を」に当たるもの（目的語）を表している"
      - "主語の The response body がどんな状態かを説明している（主語 ＝ empty）"
      - "動詞の is が「どのように」かを説明している"
      - "この文の主語になっている"
    answer: 1
    hint_ja: "「SVC：主語と、動詞の後ろがイコール」の「ポイント」（O と C の見分け方）を当てはめて、`empty` が「何を」に当たるのか、主語の説明なのかを考える。"
    explanation_ja: "is は「＝」の働きをする動詞で、empty は主語の The response body（レスポンスの本体）がどんな状態か（空）を説明している。主語 ＝ empty なので、SVC の C（補語）。"
    mistake_ja: "動詞の後ろの語を、いつも「何を」（目的語）だと思いやすい。be 動詞の後ろは「何を」ではなく、主語の説明になる。"
  - key: remains-active
    type: choice
    source: docs
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The job remains active after the user closes the tab."
    choices:
      - "ユーザーがタブを閉じると、ジョブは止まる"
      - "ユーザーがタブを閉じた後に、ジョブが残りの処理を始める"
      - "ジョブが動いている間は、ユーザーはタブを閉じられない"
      - "ユーザーがタブを閉じた後も、ジョブは動いたままになっている"
    answer: 3
    hint_ja: "「SVC：主語と、動詞の後ろがイコール」で、be 動詞のほかに SVC を作る動詞を見直す。`The job` と `active` の関係を先に考えてから、タブを閉じた後にどうなるかを選ぶ。"
    explanation_ja: "remain は be 動詞と同じく SVC を作り、「〜のままである」という意味になる。The job ＝ active（ジョブ ＝ 動いている）の状態が、タブを閉じた後も続く。「ジョブは止まる」は反対の意味、「残りの処理を始める」と「タブを閉じられない」は文に書かれていない。"
    mistake_ja: "remain を「残る」とだけ覚えていると、「ジョブが残りの処理を始める」のように読みやすい。remain の後ろに形容詞（active）が来たら「〜のままである」。"
  - key: empty-array
    type: reorder
    source: api_reference
    prompt_ja: "「その戻り値は空の配列です。」という意味になるように並べ替えてください。"
    tokens: ["array", "The", "is", "empty", "return", "an", "value"]
    answers:
      - ["The", "return", "value", "is", "an", "empty", "array"]
    hint_ja: "「SVC：主語と、動詞の後ろがイコール」の図の `The default value is false.` と同じ形に組む。「空の配列」の語の順は、SVO の例文の `a new array` を参考にする。"
    explanation_ja: "主語 The return value（戻り値）→ 動詞 is → 補語 an empty array（空の配列）。主語 ＝ 空の配列 の SVC の文。"
    mistake_ja: "an empty array の並びを崩して an array empty としやすい。形容詞（empty）は名詞（array）の前に、冠詞（an）はそのさらに前に置く。"
  - key: output-becomes
    type: fill_blank
    source: docs
    prompt_ja: "（ ）の動詞を現在形の正しい形にして、空所に入れてください（1 語）。"
    sentence: "The output ____ (become) hard to read when the log level is set to debug."
    accepted: ["becomes"]
    hint_ja: "主語の `The output` が 1 つか複数かを先に決め、前の節の「見つけ方の 3 つの手がかり」の 3 を当てはめる。"
    explanation_ja: "主語は The output（出力、1 つ）なので、現在形の動詞に -s を付けて becomes。become は SVC を作る動詞で、hard to read（読みにくい）が出力の状態を説明している。"
    mistake_ja: "become の意味（〜になる）は分かっていても、主語が 1 つであることを見落として become のままにしやすい。"
---

## 動詞の後ろで、文の型が決まる

主語と動詞を見つけたら、次は動詞のすぐ後ろを見る。そこに何が来るかで、文はおもに 3 つの型に分かれる。

| 型 | 動詞の後ろ | 例 | 意味 |
| --- | --- | --- | --- |
| SV | 何も無い（飾りだけ） | `The build failed.` | ビルドが失敗した |
| SVO | 「何を」（目的語） | `The function returns a promise.` | 関数が Promise を返す |
| SVC | 「主語 ＝ 何か」（補語） | `The default value is false.` | 既定値は false だ |

S は主語、V は動詞、O は目的語（動作を受けるもの）、C は補語（主語がどんなものかを説明する語）の頭文字。名前は覚えなくてよい。**動詞の後ろが「何を」なのか「＝ 何か」なのか** を見分けられれば十分。

## SV：動詞で意味が完結する

::example{#connection-closed}

`closed` の後ろの `unexpectedly`（思いがけず）は、どう閉じたかを足す飾り。ログやエラーメッセージで、「何が・どうなった」だけを伝える文に多い。

## SVO：動詞の後ろに「何を」

::example{#returns-new-array}

::example{#supports-windows}

`returns`（返す）、`supports`（対応する）、`creates`（作る）のように、「何を」が無いと意味が足りない動詞の後ろには、目的語が来る。

## SVC：主語と、動詞の後ろがイコール

::figure{#svc-structure}

`is` の後ろの `false` は、主語の `The default value` がどんな値かを説明している。**主語 ＝ C** の関係になるのが SVC。

be 動詞のほかに、`become`（〜になる）、`remain`（〜のままである）、`stay`（〜のままである）、`look`（〜に見える）も SVC を作る。

::example{#remains-locked}

::example{#looks-vague}

:::note{tone="tip"}
O と C の見分け方：動詞を「＝」に置き換えて意味が通れば C。`The value is null.` は「値 ＝ null」で通るので C。`The function returns a promise.` は「関数 ＝ Promise」では意味が通らないので O。
:::

このほかに、目的語の後ろにもう 1 つ語が来る型（`This flag makes the output shorter.` では output ＝ shorter）もある。まずは 3 つの型で読めれば十分。
