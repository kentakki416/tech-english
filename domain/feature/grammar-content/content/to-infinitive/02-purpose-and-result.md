---
key: to-infinitive.purpose-and-result
title: 文に付く to ──「〜するために」と、結果・程度の to
summary: 文の頭の To ..., と同じく、文の後ろに付く to + 動詞も「〜するために」（目的）を表す。only to は「〜したが、結局…」（結果）、too ... to は「〜すぎて…できない」（程度）。名詞の後ろの to（名詞の説明）との違いも押さえる。
kind: read
minutes: 9
status: published
examples:
  - id: restart-to-apply
    source: docs
    en: "Restart the server [[to apply the changes]]."
    ja: "変更を反映するには、サーバーを再起動する。"
  - id: sleep-to-stay
    source: code_comment
    code: "// Sleep for one second to stay under the rate limit.\nawait sleep(1000)"
    en: "Sleep for one second [[to stay under the rate limit]]."
    ja: "レート制限を超えないように、1 秒待つ。"
  - id: cache-to-reduce
    source: commit_message
    en: "Cache the user list [[to reduce database queries]]"
    ja: "データベースへの問い合わせを減らすために、ユーザーの一覧をキャッシュする"
  - id: only-to-fail
    source: issue
    context_ja: 不具合の報告
    en: "The job restarted automatically, [[only to fail]] again with the same error."
    ja: "ジョブは自動で再起動したが、結局また同じエラーで失敗した。"
  - id: too-large-to-show
    source: error_message
    en: "The diff is [[too large to show]] here. Download the file to see the changes."
    ja: "差分が大きすぎて、ここには表示できない。変更を見るには、ファイルをダウンロードする。"
figures:
  - id: purpose-structure
    kind: sentence_diagram
    sentence: "Restart the server to apply the changes."
    segments:
      - { text: "Restart", role: base_verb, label_ja: "やること（命令形）" }
      - { text: "the server", role: object, label_ja: "何を" }
      - { text: "to apply the changes", role: modifier, label_ja: "何のために（変更を反映するために）" }
    caption_ja: "文は Restart the server で一度できあがっている。後ろの to apply the changes は、何のために再起動するかを添える飾り。"
exercises:
  - key: reopen-to-apply
    type: choice
    source: docs
    context_ja: アプリの設定の説明
    prompt_ja: "この文の to apply the changes は、どんな働きをしていますか。"
    sentence: "Close the app and open it again to apply the changes."
    choices:
      - "開き直した結果を表す：開き直したが、結局変更が反映された"
      - "前の it を説明する：変更を反映するアプリ"
      - "文の動詞として、命令を表す：変更を反映しなさい"
      - "何のために開き直すか（目的）を表す：変更を反映するために"
    answer: 3
    hint_ja: "`to apply the changes` の前で、文が「やること + 何を」として一度できあがっているかを確かめる。この節の図の文 `Restart the server to apply the changes.` と見比べる。"
    explanation_ja: "Close the app and open it again（アプリを閉じて、開き直す）で文が一度できあがり、後ろの to apply the changes が「変更を反映するために」と、何のために開き直すかを添えている。結果の to は多くは only to の形で、期待と違うことが起きたときに使う。to + 動詞の原形は時制を持たないので、文の動詞（命令）にはならない。「変更を反映するアプリ」は it を説明する読み方だが、it はすでに出た the app を指す語で、後ろから説明を付けて「どのアプリか」を絞ることはない。"
    mistake_ja: "to apply を命令の動詞と読んで「変更を反映しなさい」と取りやすい。命令の動詞は Close と open で、to の付いた apply は何のためにそうするかの説明。"
  - key: log-too-large
    type: choice
    source: error_message
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The log file is too large to open in the browser."
    choices:
      - "ログのファイルは大きすぎて、ブラウザでは開けない"
      - "ログのファイルはとても大きいので、ブラウザで開く"
      - "ログのファイルも大きいので、ブラウザで開く"
      - "ブラウザで開くために、ログのファイルを大きくしすぎた"
    answer: 0
    hint_ja: "`too` と後ろの `to open` を組にして読む。「程度の too ... to と enough to」の表と注意書きを見る。"
    explanation_ja: "too + 形容詞 + to + 動詞 は「〜すぎて…できない」。too large to open は「大きすぎて開けない」。not が無くても、意味は否定になる。「とても大きいので、ブラウザで開く」は too を very と同じに読んだもので、意味が逆になる。「ログのファイルも大きい」は too を文の終わりの「〜も」（I use it too.）と読んだもの。「大きくしすぎた」は、大きくしたのが誰かも、開くためにという目的も書かれていない。"
    mistake_ja: "too を「とても」と読み、「大きいので開く」と逆の意味に取りやすい。too ... to は「〜すぎて…できない」で、できないことを表す。"
  - key: cache-to-speed-up
    type: reorder
    source: commit_message
    context_ja: コミットメッセージの 1 行目
    prompt_ja: "「ビルドを速くするために、依存関係をキャッシュする」という意味になるように並べ替えてください。"
    tokens: ["up", "Cache", "to", "speed", "dependencies", "the", "build"]
    answers:
      - ["Cache", "dependencies", "to", "speed", "up", "the", "build"]
      - ["Cache", "dependencies", "to", "speed", "the", "build", "up"]
      - ["Cache", "the", "dependencies", "to", "speed", "up", "build"]
      - ["Cache", "the", "dependencies", "to", "speed", "build", "up"]
    hint_ja: "コミットメッセージなので、やること（命令形）+ 何を で先に文を作る。コミットメッセージの見出しは冠詞を省くことが多く、語の `the` は 1 つしかないので、dependencies と build のどちらか一方にだけ付ける。「ビルドを速くするために」は、「文の後ろの to は目的」のとおり後ろに付ける。「速くする」は句動詞（第 8 章）。"
    explanation_ja: "Cache dependencies（依存関係をキャッシュする）で文を作り、何のためにかを to speed up the build（ビルドを速くするために）で後ろに添える。speed up は句動詞で、第 8 章 8-2 のとおり the build を間に挟んで speed the build up と書いてもよい。見出しなので冠詞を省いてよく、the は dependencies に付けても build に付けてもよい（Cache the dependencies to speed up build も正解）。"
    mistake_ja: "日本語の「ビルドを速くするために → キャッシュする」の順につられて、to のかたまりを先に置きやすい。語の Cache が大文字で始まっているので、文はやること（Cache + 何を）から始め、to のかたまりは後ろに付ける。the はどちらの名詞に付けても正解で、置き場所で迷う必要はない。"
  - key: timeout-to-avoid
    type: fill_blank
    source: error_message
    prompt_ja: "「このエラーを避けるために、timeout の設定を増やす。」という意味になるように、空所に入る語（句）を書いてください。"
    sentence: "Error: Request timed out. Increase the `timeout` option ____ avoid this error."
    accepted: ["to", "in order to", "so as to"]
    hint_ja: "空所の前で「Increase + 何を」の文ができあがっていて、後ろの `avoid this error` が、何のために増やすかに当たる。`avoid` が動詞の原形であることにも目を付ける。"
    explanation_ja: "Increase the timeout option（timeout の設定を増やす）の後ろに、何のためにかを to avoid this error（このエラーを避けるために）で添える。目的だとはっきりさせる in order to と、硬い言い方の so as to も入る。"
    mistake_ja: "「〜するために」を for で書きやすい。for の後ろには名詞か -ing が来て、avoid のような動詞の原形は続かない。"
---

## 文の後ろの to は目的

4-3 では、`To install the dependencies, run npm install.` のように、文の頭の `To ...,` を「〜するには」（目的）と読んだ。同じ to のかたまりは、カンマを付けずに文の後ろにも置ける。

::figure{#purpose-structure}

::example{#restart-to-apply}

文が「やること + 何を」や「主語 + 動詞 + 何を」で一度できあがった後ろに to + 動詞が続いたら、何のためにそうするか（目的）。日本語では「〜するために」「〜するには」と前に回して訳す。

| 書かれている形 | 読み方 |
| --- | --- |
| `to + 動詞` | 〜するために・〜するには |
| `in order to + 動詞` | 〜するために（目的だとはっきりさせる言い方） |
| `so as to + 動詞` | 〜するために（硬い言い方） |
| `in order not to + 動詞` | 〜しないように |

::example{#sleep-to-stay}

::example{#cache-to-reduce}

コミットメッセージは、`Cache ...`（やること）の後ろに `to ...`（なぜ）を続けて、変更の理由まで 1 行で書くことが多い。6-3 の `This key is used to sign tokens.`（このキーはトークンに署名するのに使われる）の to も、この「〜するために」の to。

## 名詞の後ろか、文の後ろか

`Restart the server to apply the changes.` の to は、名詞 `server` のすぐ後ろにある。しかし「変更を反映するためのサーバー」では意味が通らない。文は `Restart the server` で一度できあがっていて、to のかたまりは何のために再起動するかを添えている。

一方、`This PR adds a flag to skip the slow tests.` は、「遅いテストを飛ばすためのフラグを足す」（名詞の説明。12-1）とも、「遅いテストを飛ばすために、フラグを足す」（目的）とも読める。どちらで読んでも意味はほとんど変わらないので、自然な方で訳せばよい。

to のかたまりが主語の中にあり、後ろに文の動詞が続くとき（`A script to clean up old logs is included.`）は、名詞の説明（古いログを片付けるスクリプトが入っている）。

## 結果の only to

::example{#only-to-fail}

`only to` + 動詞 は「〜したが、結局…した」。前のことをした後に起きた、期待と違う結果を表す。多くはカンマの後ろに `only to find`・`only to fail` の形で置くが、カンマが無いこともある。目的と読んで「失敗するために再起動した」とすると、意味が通らない。技術文書ではまれで、不具合や障害の報告で、試したがうまくいかなかったことを書くときに出る。

## 程度の too ... to と enough to

| 書かれている形 | 読み方 |
| --- | --- |
| `too + 形容詞 + to + 動詞` | 〜すぎて…できない（`too large to show`：大きすぎて表示できない） |
| `形容詞 + enough to + 動詞` | …できるほど〜・…するのに足りるほど〜（`fast enough to run on every commit`：コミットのたびに動かせるほど速い） |

::example{#too-large-to-show}

1 つめの文の `too large to show` が程度の to、2 つめの文の `to see the changes` が目的の to。

:::note{tone="pitfall"}
`too large to show` に not は無いが、意味は「表示できない」。too を「とても」と読むと「とても大きいので表示する」と逆の意味になり、文の終わりの too（`I use it too.`：私も使う）と読むと「〜も」になってしまう。形容詞の前の too の後ろに to + 動詞が続いたら、「〜すぎて…できない」。
:::
