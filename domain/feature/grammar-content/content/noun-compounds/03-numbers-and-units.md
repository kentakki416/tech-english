---
key: noun-compounds.numbers-and-units
title: 数と単位を名詞の前に置く ── a 30-second timeout
summary: 数と単位を名詞の前に置いて説明にするときは、単位を単数にしてハイフンでつなぐ（a 30-second timeout）。GB や ms のような記号の単位は、空白で区切ったまま前に置く（a 2 GB limit）。
kind: read
minutes: 8
status: published
examples:
  - id: request-timeout-30
    source: docs
    en: "Each request has a [[30-second]] timeout."
    ja: "どのリクエストにも、30 秒のタイムアウトがある。"
  - id: retention-30-day
    source: docs
    context_ja: ログの保存の説明
    en: "Logs are kept for 30 days. After the [[30-day]] retention period, they are deleted."
    ja: "ログは 30 日間残る。30 日の保存期間が過ぎると、消される。"
  - id: id-64-bit
    source: api_reference
    en: "Returns the ID as a [[64-bit]] integer."
    ja: "ID を 64 ビットの整数として返す。"
  - id: upload-limit-2gb
    source: error_message
    en: "Error: The file exceeds the [[2 GB]] upload limit."
    ja: "エラー：ファイルが、2 GB のアップロードの上限を超えている。"
  - id: maintenance-8-hour
    source: chat
    context_ja: メンテナンスの予定についてのチャット
    en: "We have [[an 8-hour]] maintenance window on Sunday."
    ja: "日曜に、8 時間のメンテナンスの枠がある。"
exercises:
  - key: ten-second-limit
    type: choice
    source: api_reference
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Each webhook call has a ____ time limit."
    choices: ["10-seconds", "10 seconds", "10-second", "10 second's"]
    answer: 2
    hint_ja: "空所は、名詞のかたまり `time limit` の前に置く説明。「数と単位を名詞の前に置くと、単位は単数になる」の表を見直す。"
    explanation_ja: "数と単位を名詞の前に置いて「10 秒の」と説明するときは、単位を単数にしてハイフンでつなぎ、10-second にする。a 10-second time limit で「10 秒の時間制限」。a は limit（1 つ）に付いている。「10-seconds」と「10 seconds」は単位が複数のまま。「10 second's」は持ち主を表す 's の形で、量の説明にはならない。"
    mistake_ja: "「10 秒」は複数なので seconds にしたくなる。名詞の前に置くと単位は説明の語になり、14-1 の重なりの中の名詞と同じく単数になる。"
  - key: two-day-freeze
    type: choice
    source: chat
    context_ja: リリースの予定についてのチャット
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "We need a two-day code freeze before the release."
    choices:
      - "リリースの前に、コードフリーズが 2 回要る"
      - "リリースの前に、2 日ごとのコードフリーズが要る"
      - "リリースの 2 日前に、コードフリーズが要る"
      - "リリースの前に、2 日間のコードフリーズが要る"
    answer: 3
    hint_ja: "`two-day` がどの名詞の前に置かれ、何を説明しているかを見る。数と単位をつないだ説明は、「どれだけの長さ・大きさの」を表す。"
    explanation_ja: "two-day は「2 日の」という 1 つの説明で、code freeze（コードフリーズ。コードの変更を止める期間）の前に置かれている。a two-day code freeze は「2 日間のコードフリーズ」。「2 回」は two times、「2 日ごと」は every two days、「リリースの 2 日前に」は two days before the release の意味で、どれもこの文の形と合わない。"
    mistake_ja: "two-day と before the release を結び付けて、「リリースの 2 日前」と読みやすい。two-day はハイフンでつないだ説明で、すぐ後ろの code freeze の長さを表す。"
  - key: sixteen-character-password
    type: fill_blank
    source: docs
    context_ja: パスワードの決まり
    prompt_ja: "（ ）の語句を、名詞の前に置く形にして空所に入れてください（ハイフンを使う）。"
    sentence: "Passwords must be at least 12 characters long. For admin accounts, use a ____ password. (16 characters)"
    accepted: ["16-character", "sixteen-character"]
    hint_ja: "1 つめの文の `12 characters` は、量として言う形。空所は名詞 `password` の前なので、「数と単位を名詞の前に置くと、単位は単数になる」の形にする。"
    explanation_ja: "名詞 password の前に置いて「16 文字の」と説明するので、単位を単数にしてハイフンでつなぎ、16-character にする。1 つめの文の 12 characters long は be 動詞の後ろで量として言う形なので、複数の characters のまま。"
    mistake_ja: "1 つめの文につられて 16-characters と書きやすい。名詞の前に置く数と単位は、単位を単数にする。"
  - key: five-mb-upload-limit
    type: reorder
    source: docs
    context_ja: アップロードの注意
    prompt_ja: "「5 MB のアップロードの上限を超えないでください。」という意味になるように並べ替えてください。"
    tokens: ["upload", "exceed", "5", "the", "not", "limit.", "MB", "Do"]
    answers:
      - ["Do", "not", "exceed", "the", "5", "MB", "upload", "limit."]
    hint_ja: "否定の命令の文。何を超えるかの「5 MB のアップロードの上限」の語の順は、「数と単位は、名詞の重なりより前に置く」で確かめる。"
    explanation_ja: "否定の命令 Do not exceed（超えないでください）で始め、何を：the 5 MB upload limit（5 MB のアップロードの上限）。中心は limit で、upload が「何の上限か」、5 MB が「どれだけの上限か」を説明する。数と単位の説明は名詞の重なりより前に置き、記号の単位 MB は空白で区切ったまま、-s を付けない。"
    mistake_ja: "upload を動詞と読んで Do not upload ... と組み始めやすいが、それでは exceed の置き場所が無い。the upload 5 MB limit のように、数と単位を名詞の重なりの中に入れるのも誤り。"
---

## 数と単位を名詞の前に置くと、単位は単数になる

`a 30-second timeout` は、`30-second`（30 秒の）を 1 つの説明にして、`timeout` の前に置いた形。14-2 のハイフンの説明と同じく、数と単位をハイフンでつなぐ。このとき単位は **単数** になる（`30-seconds` とは書かない）。14-1 の「重なりの中の名詞は、ふつうは単数」と同じで、`a` は中心の `timeout`（1 つ）に付いている。

| 前に置く：単数 | 量として言う：複数 |
| --- | --- |
| `a 30-second timeout` | `The timeout is 30 seconds.` |
| `a three-node cluster` | `The cluster has three nodes.` |
| `the 30-day retention period` | `Logs are kept for 30 days.` |

::example{#request-timeout-30}

::example{#retention-30-day}

::example{#id-64-bit}

:::note{tone="pitfall"}
`a 30 seconds timeout` のように、単位を複数のまま名詞の前に置くのは誤り。前に置くなら `a 30-second timeout`、複数のまま言いたいなら `a timeout of 30 seconds` のように名詞の後ろに回す。
:::

## 記号の単位は、空白で区切って前に置く

`GB`・`MB`・`ms`（ミリ秒）・`px` のような記号の単位は、名詞の前でもハイフンを入れず、数と記号を空白で区切ったまま置くことが多い（`a 2 GB limit`・`a 500 ms delay`）。数と記号を詰めて `2GB` と書く文書もある。記号には複数の -s を付けない（`2 GBs` とは書かない）。

::example{#upload-limit-2gb}

## 数と単位は、名詞の重なりより前に置く

名詞の重なりに数と単位の説明を足すときは、ふつうは重なりより前（左）に置く。`the 2 GB upload limit` も、14-1 と同じく右から読む：上限 ← アップロードの ← 2 GB の（2 GB のアップロードの上限）。ハイフンでつなぐ単位でも同じで、`a 30-second request timeout` は、タイムアウト ← リクエストの ← 30 秒の。

## 番号の数には、ハイフンも単位も付かない

`a 404 error`・`port 8080`・`HTTP 503 responses` の数は「いくつ」ではなく、ものを区別する番号。量ではないので、ハイフンも単位も付けない。`a 404 error` は「404 個のエラー」ではなく、「ステータスコードが 404 のエラー」。

## a か an かは、数の読み方の音で決まる

2-2 で、a と an は綴りではなく音で決まると読んだ。数字も、読んだときの頭の音で決める。

- `an 8-hour window`（eight は母音の音で始まる）・`an 11-digit number`（eleven）
- `a 1-minute delay`（one は w の音で始まる）・`a 5 MB file`（five）

::example{#maintenance-8-hour}
