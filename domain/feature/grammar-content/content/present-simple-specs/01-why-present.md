---
key: present-simple-specs.why-present
title: ドキュメントはなぜ現在形で書くか
summary: 現在形は「いつもそうなる」ことを表す。だから仕様・決まった動き・事実を書くドキュメントは現在形を使う。今だけ起きていることは、進行形（is + -ing）で書く。
kind: read
minutes: 9
status: published
examples:
  - id: server-listens
    source: docs
    context_ja: README の「起動」の節
    en: "The server [[listens]] on port 8080 by default."
    ja: "サーバーは、既定では 8080 番ポートで待ち受ける。"
  - id: returns-count
    source: api_reference
    en: "[[Returns]] the number of items in the queue."
    ja: "キューの中の要素の数を返す。"
  - id: accepts-options
    source: api_reference
    en: "[[Accepts]] an optional `options` object as the second argument."
    ja: "2 つめの引数として、省略できる `options` オブジェクトを受け取る。"
  - id: job-runs
    source: code_comment
    code: "// This job runs every night and deletes expired sessions.\nscheduleNightly(deleteExpiredSessions);"
    en: "This job [[runs]] every night and [[deletes]] expired sessions."
    ja: "このジョブは毎晩動き、期限切れのセッションを消す。"
  - id: is-running
    source: log
    en: "INFO Server [[is running]] at http://localhost:8080"
    ja: "情報：サーバーは今、http://localhost:8080 で動いている"
figures:
  - id: present-spec
    kind: sentence_diagram
    sentence: "The function returns a string."
    segments:
      - { text: "The function", role: subject, label_ja: "主語" }
      - { text: "returns", role: verb, label_ja: "現在形（いつもそうなる）" }
      - { text: "a string", role: object, label_ja: "何を" }
    caption_ja: "いつ呼んでも文字列を返す、という仕様を現在形で書いている。"
exercises:
  - key: returns-null
    type: choice
    source: api_reference
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The function ____ `null` when the key does not exist."
    choices: ["returns", "is returning", "returned", "return"]
    answer: 0
    hint_ja: "キーが無いときの動きが「1 回だけ」のことか「いつ呼んでも同じ」ことかを、「現在形は『いつもそうなる』」で確かめる。次に、主語の `The function` が 1 つか複数かで動詞の形を決める。"
    explanation_ja: "キーが無いときに null を返すのは、いつ呼んでも同じになる仕様なので現在形。主語 The function は 1 つなので -s を付けて returns。is returning は「今まさに返している途中」、returned は過去の 1 回のこと、return は -s が足りない。"
    mistake_ja: "日本語の「返している」「返した」につられて、進行形や過去形を選びやすい。仕様の説明は現在形で書く。"
  - key: backup-is-running
    type: choice
    source: log
    context_ja: サーバーのログ
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The backup job is running."
    choices:
      - "バックアップのジョブは、決まった時間に毎回動く"
      - "バックアップのジョブが、これから動き始める"
      - "バックアップのジョブが、今まさに動いている"
      - "バックアップのジョブは、もう動き終わった"
    answer: 2
    hint_ja: "この文の動詞が be 動詞 + -ing の形かどうかを先に見て、「進行形は『今だけ』」の表で、その形が表す意味を確かめる。"
    explanation_ja: "is running は be 動詞 + -ing の進行形で、「今まさに〜している」こと。時を表す語の無いログの 1 行なので、今のことと読む。決まった時間に毎回動くなら現在形の The backup job runs ...、これから動き始めるなら will start や is about to start、動き終わったなら finished や has finished になる。"
    mistake_ja: "is running と runs を同じ意味だと思いやすい。runs は「いつもそう動く」という仕様、is running は「今動いている」という状態。"
  - key: returns-file-size
    type: reorder
    source: api_reference
    prompt_ja: "「このメソッドは、ファイルの大きさをバイトで返す。」という意味になるように並べ替えてください。"
    tokens: ["bytes", "the", "This", "size", "returns", "in", "method", "file"]
    answers:
      - ["This", "method", "returns", "the", "file", "size", "in", "bytes"]
    hint_ja: "図の `The function returns a string.` と同じ順に、主語・動詞・「何を」を先に組む。「バイトで」に当たる 2 語をどこに置くかは、その後で考える。"
    explanation_ja: "主語 This method → 現在形の動詞 returns → 何を the file size（ファイルの大きさ）→ どんな単位で in bytes（バイトで）の順。仕様の説明なので現在形。"
    mistake_ja: "in bytes を file size の前に入れて returns in bytes the file size としやすい。「何を」を動詞のすぐ後ろに置き、単位などの飾りはその後ろに回す。"
  - key: cli-reads-config
    type: fill_blank
    source: docs
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "The CLI ____ (read) the config file every time it starts."
    accepted: ["reads"]
    hint_ja: "`every time it starts` が何を表すかを考え、「現在形は『いつもそうなる』」の表のどの行に当たるかを見る。主語の `The CLI` が 1 つか複数かも確かめる。"
    explanation_ja: "every time it starts（起動するたびに）とあるので、くり返し決まって起きること。だから現在形で、主語 The CLI は 1 つなので reads。"
    mistake_ja: "「読み込んでいる」と考えて is reading にしやすいが、くり返し起きる決まった動きは現在形。1 語という指定にも合わない。"
---

## 現在形は「いつもそうなる」

現在形というと「今のこと」と思いやすいが、英語の現在形の中心は **いつもそうなる・決まってそうなる** こと。ドキュメントが書きたいのはまさにそれで、関数が何を返すか、設定が何をするかは、いつ呼んでも同じ。

::figure{#present-spec}

::example{#server-listens}

| 現在形が表すもの | 例 |
| --- | --- |
| 仕様・決まった動き | `The function returns a string.` |
| くり返し起きること | `The job runs every night.` |
| いつも成り立つ事実 | `JSON supports nested objects.` |
| 今の状態（状態を表す動詞） | `The directory contains two files.` |

::example{#job-runs}

## API リファレンスの Returns / Accepts

API リファレンスでは、主語を省いて動詞から書くことが多い。`Returns the number of items.` は、`This method returns the number of items.` の主語 `This method` を省いた形。動詞に -s が付いているのは、省いた主語が 1 つ（this method）だから。この書き方は後の章でくわしく扱う。

::example{#returns-count}

::example{#accepts-options}

:::note{tone="pitfall"}
`Returns ...` を「戻れ」「返せ」という命令（第 4 章）と読まないこと。命令の形は `Return ...` で、-s が付かない。-s の付いた動詞で始まる文は、主語が省かれた説明の文のことが多い（-s で終わる語が、主語の名詞のこともある。後の章で扱う）。
:::

## 進行形は「今だけ」

進行形（be 動詞 + -ing）は、**今まさに起きていて、いずれ終わる** ことを表す。

| | 現在形 | 進行形 |
| --- | --- | --- |
| 例 | `The server runs on port 8080.` | `The server is running.` |
| 意味 | （仕様として）8080 番ポートで動く | 今、動いている |

::example{#is-running}

ログは短くするために冠詞を省くことが多い（第 2 章）。`Server is running` は `The server is running` の `The` を省いた形。

起動したときのログは「今こうなっている」を伝えるので進行形、README の説明は「こう動く」という仕様なので現在形、と使い分けられている。

ただし、`exist`（ある）・`contain`（入っている）・`belong`（属する）のような状態を表す動詞は、今のことでもふつう進行形にせず、現在形で書く。`The file already exists.` は「そのファイルは（今）もうある」。
