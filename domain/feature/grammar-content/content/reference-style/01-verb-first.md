---
key: reference-style.verb-first
title: 動詞で始まる説明 ── Returns the value. / Defaults to false.
summary: API リファレンスやコマンドのヘルプの説明は、主語を省いて動詞から書くことが多い。省いた主語は、ふつう説明している項目（メソッド・オプション）で、補うと This method returns ... になる。Defaults to X は「指定しなければ X になる」。引数の説明の動詞は、その引数を付けたときにメソッドがすることのこともある。文の頭の -s で終わる語が、複数形の名詞の主語のこともある。
kind: read
minutes: 10
status: published
examples:
  - id: read-throws
    source: api_reference
    context_ja: ファイルを読むメソッドの説明
    en: "[[Reads]] the whole file into memory. [[Throws]] an error if the path points to a directory."
    ja: "ファイルの全体をメモリに読み込む。パスがディレクトリを指していれば、エラーを投げる。"
  - id: retries-defaults
    source: api_reference
    context_ja: クライアントの設定の表の `retries` の行
    en: "[[Defaults to]] `3`. Set it to `0` to turn off retries."
    ja: "指定しなければ 3。0 にすると、やり直しをしない。"
  - id: port-defaults-to-env
    source: docs
    context_ja: サーバーのオプションの表の `--port` の行
    en: "[[Defaults to]] the value of the `PORT` environment variable, or `8080` if it is not set."
    ja: "指定しなければ、環境変数 PORT の値になる。PORT も無ければ 8080。"
  - id: force-overwrites
    source: api_reference
    context_ja: "`copy()` の引数 `force` の説明"
    en: "If `true`, [[overwrites]] the destination file when it already exists."
    ja: "true にすると、コピー先のファイルが既にあるときは、それを上書きする。"
  - id: quiet-suppresses
    source: docs
    context_ja: 手引きのオプションの表の `--quiet` の行
    en: "[[Suppresses]] progress messages. Errors are still printed."
    ja: "このフラグを付けると、進み具合の知らせを出さない。エラーは、それでも出る。"
  - id: updates-are-applied
    source: docs
    context_ja: 設定のファイルの説明
    en: "[[Updates]] to this file [[are applied]] the next time the server starts."
    ja: "このファイルへの変更は、次にサーバーが起動したときに反映される。"
figures:
  - id: throws-structure
    kind: sentence_diagram
    sentence: "Throws an error if the path points to a directory."
    segments:
      - { text: "Throws", role: verb, label_ja: "動詞（-s が付いている。主語の This method を省いた）" }
      - { text: "an error", role: object, label_ja: "何を" }
      - { text: "if the path points to a directory", role: modifier, label_ja: "どんなときに（条件）" }
    caption_ja: "主語を補うと This method throws an error if ... になる。-s は、省いた主語（メソッド 1 つ）に合わせた形。"
exercises:
  - key: stream-closes-when-done
    type: choice
    source: api_reference
    context_ja: ストリームを読むメソッドの説明
    prompt_ja: "この説明から分かることとして正しいものはどれですか。"
    sentence: "Reads the stream to the end. Closes the stream when done."
    choices:
      - "このメソッドが最後まで読む。読み終えたら、呼ぶ側がストリームを閉じる"
      - "このメソッドが最後まで読み、読み終えたらストリームも閉じる"
      - "最後まで読まれたストリームは、読み終えるとひとりでに閉じる"
      - "呼ぶ側は、このメソッドの前に、ストリームを最後まで読んで閉じておく"
    answer: 1
    hint_ja: "この節の最初の表で、-s の付いた動詞で始まる文に補う主語を見直す。2 つの文に、同じ主語を補えるかも確かめる。"
    explanation_ja: "Reads と Closes は、どちらも -s の付いた動詞で、主語の This method を省いた説明の文（3-1・26-1）。2 つの文とも、同じメソッドを主語に補う。読むのも閉じるのもこのメソッドで、呼ぶ側がストリームを閉じなくてよい。「読み終えたら、呼ぶ側がストリームを閉じる」は、Closes を、読む人への指示と読んだもの。読む人への指示なら、-s の無い Close（命令形。4-1）になる。「ひとりでに閉じる」は、省いた主語を、前の文の the stream と読んだもの。Closes の後ろに the stream（何を）があるので、ストリームは閉じられる側で、閉じるのはメソッド。「呼ぶ側は、…読んで閉じておく」は、2 つの文を、呼ぶ前に読む人がする準備と読んだもの。"
    mistake_ja: "説明の文に動詞が並ぶと、手順書のように、読む人がすることと読みやすい。メソッドの説明で、動詞に -s が付いていれば、省いた主語はメソッドで、メソッドがすることの説明のことが多い。"
  - key: limit-defaults-must-be
    type: choice
    source: api_reference
    context_ja: 一覧を返す API の引数 `limit` の説明
    prompt_ja: "この説明の意味として正しいものはどれですか。"
    sentence: "Defaults to `20`. Must be between `1` and `100`."
    choices:
      - "20 件にするのがよい。1 から 100 までなら、ほかの数も指定できる"
      - "少なくとも 20 件を指定する。多くても 100 件まで指定できる"
      - "多くても 20 件が返る。指定するなら、1 から 100 までの数にする"
      - "指定しなければ 20 件。指定するなら、1 から 100 までの数にする"
    answer: 3
    hint_ja: "この節の「Defaults to」の見出しの段落を見直す。2 つめの文の Must も、同じ主語を補って読む。"
    explanation_ja: "Defaults to 20 は、主語の This parameter を省いた形で、「指定しなければ 20 になる」（26-1）。Must be ... も同じ主語を省いた形で、「1 から 100 までにしなければならない」（5-2 の must）。「20 件にするのがよい」は、指定しないときの値を、勧める値と読んだもの。Defaults to は、何も指定しないときにどうなるかを言うだけで、勧めてはいない。「少なくとも 20 件を指定する」は、指定しないときの値を下限と読んだもの。下限は Must be between の 1。「多くても 20 件が返る」は、指定しないときの値を、上限と読んだもの。上限は Must be between の 100 で、20 は、指定しないときに使う数。"
    mistake_ja: "default を「標準」「推奨」と覚えていて、その値にするのがよい、と読みやすい。Defaults to X は「指定しなければ X になる」で、ほかの値を指定してよい。"
  - key: s-word-is-noun
    type: choice
    source: docs
    context_ja: サーバーの運用の手引き
    prompt_ja: "この文の Logs と同じく、文の頭の -s で終わる語が主語の名詞になっている文はどれですか。"
    sentence: "Logs older than 30 days are deleted."
    choices:
      - "Updates to the cache are written to disk every minute."
      - "Updates the cache whenever the config file changes."
      - "Logs every request that takes longer than one second."
      - "Returns the number of jobs that are still waiting."
    answer: 0
    hint_ja: "この節の「文の頭の -s の語が、主語の名詞のこともある」の表を見直し、-s の語の後ろに、文の動詞があるかを確かめる。"
    explanation_ja: "問いの文は、Logs の後ろの older than 30 days が飾りで、文の動詞は are deleted。Logs は主語の名詞（30 日より古いログは消される）。「Updates to the cache are written ...」も、Updates の後ろの to the cache が、どこへの変更かを言う飾りで、文の動詞は are written。Updates は主語の名詞（変更）で、「キャッシュへの変更は、毎分ディスクに書かれる」（26-1）。「Updates the cache whenever ...」は、Updates の後ろに the cache（何を）があり、主語の This method を省いた動詞。文の終わりの changes は、whenever のかたまりの中の動詞。「Logs every request that takes ...」も、Logs の後ろが every request（何を）で、省いた主語のメソッドが、リクエストをログに残す。takes は that のかたまりの中の動詞。「Returns the number of jobs that are still waiting.」の are は、that のかたまりの中の動詞（待っているジョブ）で、文の動詞ではない。Returns は、主語を省いた動詞。"
    mistake_ja: "後ろに are・takes のような動詞が見えると、-s の語を主語と読みやすい。その動詞が、if・when・that・whenever などのかたまりの中の動詞か、and で並べた動詞なら、文の動詞ではない。-s の語のすぐ後ろが the・every + 名詞（何を）なら、-s の語は主語を省いた動詞のことが多い。"
  - key: if-omitted-defaults-to
    type: reorder
    source: cli
    context_ja: コマンドのヘルプの `--dir` の行
    prompt_ja: "「省いたときは、今の作業ディレクトリになる。」という意味になるように並べ替えてください。"
    tokens: ["the", "defaults", "omitted,", "working", "If", "to", "current", "directory."]
    answers:
      - ["If", "omitted,", "defaults", "to", "the", "current", "working", "directory."]
    hint_ja: "15-3 の主語と be 動詞を省いた条件と、この節の「Defaults to」の見出しの段落を見直す。大文字で始まる語から組む。"
    explanation_ja: "If omitted, は、If (this option is) omitted, の主語と be 動詞を省いた条件で、「省いたときは」（15-3）。カンマの後ろの defaults to は、主語の This option を省いた動詞で、「〜になる」（26-1）。何になるかの the current working directory.（今の作業ディレクトリ）が文の終わり。defaults が小文字なのは、文の頭ではなく、カンマの後ろに続くから。"
    mistake_ja: "defaults を名詞の「既定の値」と読んで、文の頭に置きたくなる。語の中で大文字で始まるのは If だけなので、If omitted, から組み、小文字の defaults を、カンマの後ろの動詞にする。"
---

## 説明の文は、省いた主語を補って読む

3-1 で、`Returns the number of items.` を、`This method returns the number of items.` の主語を省いた形と読んだ。API リファレンスやコマンドのヘルプの説明は、このように **主語を省いて動詞から** 書くことが多い。読むときは、ふつう、説明している項目（メソッド・関数・コマンド・オプション）を主語に補う。

::figure{#throws-structure}

::example{#read-throws}

1 つの項目の説明に、主語を省いた文が続けて並ぶことも多い。2 つめの文の `Throws` も、1 つめの文と同じメソッドを主語に補う。

| 書かれている文 | 補う主語と読み方 |
| --- | --- |
| `Returns the new user.` | This method：作ったユーザーを返す |
| `Throws an error if ...` | This method：〜なら、エラーを投げる |
| `Accepts a string or a number.` | This parameter：文字列か数を受け取る |
| `Defaults to false.` | This option：指定しなければ false になる |

## Defaults to ── 「指定しなければ〜になる」

`default` は、名詞の「既定の値」のほかに、動詞で「（何も指定しなければ）〜になる」とも使う。`Defaults to 3.` は、`This option defaults to 3.` の主語を省いた形で、「指定しなければ 3 になる」。その値を勧めているのでも、いつもその値になるのでもない。`Default: 3` や `The default is 3.` と書いても、同じことを言う。

::example{#retries-defaults}

2 つめの文の `Set` は、-s の無い原形で始まる命令形（4-1）で、0 にするのは読む人。説明の中では、-s の付いた動詞で始まる文は項目がすること、原形で始まる文は読む人への指示のことが多い。ただ、コマンドのヘルプのフラグの説明は、原形で書くことも多い（次の見出しの `--quiet` の段落）。

::example{#port-defaults-to-env}

to の後ろは、値のほかに、別の項目（環境変数・ほかの引数）のこともある。そのときは「指定しなければ、その項目の値を使う」と読む。

## 引数の説明の動詞は、付けたときにメソッドがすることもある

引数やフラグの説明も、動詞から書くことが多い。ただ、省いた主語は、引数そのものではなく、**その引数を付けたときのメソッド・コマンド** のことがある。15-3 の `If true,`（true なら）と組んで書くことが多い。

::example{#force-overwrites}

上書きするのは `copy()` で、`force` は、上書きするかを決める値。「force を true にすると、copy() は、コピー先のファイルを上書きする」と読む。23-1 のように「この引数を付けると、〜する」と読んでもよい。どちらで読んでも、上書きされるのはコピー先のファイル。

::example{#quiet-suppresses}

`--quiet` を付けたコマンドが、進み具合の知らせを出さない。2 つめの文の `Errors are still printed.` は、主語の `Errors` が書いてある、ふつうの受け身の文。

コマンドの `--help` で出るヘルプでは、同じ説明を `--quiet  Suppress progress messages.` と原形で書くことも多い。これも読む人への指示ではなく、フラグを付けたコマンドがすること（4-1 の、コミットメッセージの原形を「このコミットを当てると、〜する」と読むのと同じ）。読む人がすることか、付けたときの動作かは、書かれている場所と、フラグを主語に補って通るかで見分ける。同じヘルプの行でも、`--force  Overwrite existing files. Use with care.` の `Use with care.` は、フラグを補う（This flag uses ... with care）と通らず、読む人への注意（気をつけて使う）。

## 文の頭の -s の語が、主語の名詞のこともある

3-1 で、-s の付いた動詞で始まる文を、主語を省いた説明の文と読んだ。ただ、文の頭の -s で終わる語は、複数形の名詞（主語）のこともある。4-1 の `Build fails on Windows.`（`Build` は単数の名詞）と同じく、後ろに文の動詞があるかを見る。

::example{#updates-are-applied}

`Updates` の後ろの `to this file` は、どのファイルへの変更かを言う飾りで、文の動詞は `are applied`。`Updates` は主語の名詞（変更）で、「このファイルへの変更は、…反映される」。`Updates` を動詞と読むと「このファイルを更新する」になり、`are applied` が余る。

| 文 | -s の語 |
| --- | --- |
| `Updates the cache.` | 後ろが the + 名詞（何を）で、主語を省いた動詞（更新する） |
| `Updates to the cache are logged.` | 後ろに飾りの to the cache と、文の動詞 are があり、主語の名詞（変更） |
| `Logs rotate every day.` | 後ろに文の動詞 rotate があり、主語の名詞（ログ） |

後ろに見える動詞が、if・when・because・unless・that・which・whenever のかたまりの中の動詞なら、文の動詞ではない。この節の最初の例文の `Throws an error if the path points to a directory.` の `points` は、if のかたまりの中の動詞で、`Throws` は主語を省いた動詞。`Returns the jobs that are waiting.` の `are` も、that のかたまり（待っているジョブ）の中の動詞。`Reads the file and returns its contents.` の `returns` のように、and で並べた動詞も、-s の語と同じ省いた主語の動詞で、-s の語を主語の名詞と読む手がかりにはならない。逆に、-s の語のすぐ後ろに the + 名詞 があっても、主語の名詞のことがある。`Logs the server writes are kept for 7 days.` は、10-2 の that を省いた形（the server writes が Logs の説明）で、文の動詞は are kept（サーバーが書くログは、7 日残る）。これは読み直しが要る、まれな形で、ドキュメントでは `Logs written by the server ...`（9-1）と書くことが多い。-s の語を動詞と読んで、後ろに動詞（are kept）が余るなら、-s の語を主語に戻して読み直す。

:::note{tone="pitfall"}
後ろの語が名詞にも動詞にもなるときは、形だけでは決まらない。`Lists group members.` の `group` は、名詞（グループ）にも動詞（まとめる）にもなる。メソッドの説明の頭なら、`Lists` を主語を省いた動詞にして「グループのメンバーを一覧にする」と読む。`Lists` を主語にすると「一覧は、メンバーをまとめる」になり、説明として通らない。補った文が、何の説明として通るかで見分ける。
:::
