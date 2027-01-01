---
key: time-and-reason.when-and-while
title: when と while ── 「その時に」と「その間ずっと」
summary: when は本体が起きる時や場合、while は後ろの動作や状態が続いている間を書く。主語と be 動詞を省いた When using ... / while uploading ... は、-ing をするのが誰かを補って読む。as soon as は「〜したらすぐに」。
kind: read
minutes: 9
status: published
examples:
  - id: reload-when-changes
    source: docs
    context_ja: 設定の読み込みの説明
    en: "The server reloads its settings [[when the config file changes]]."
    ja: "設定ファイルが変わったとき、サーバーは設定を読み込み直す。"
  - id: do-not-close-while
    source: cli
    context_ja: インストーラーの表示
    en: "Do not close this window [[while the installer is running]]."
    ja: "インストーラーが動いている間は、このウィンドウを閉じないでください。"
  - id: convert-as-soon-as
    source: docs
    context_ja: 動画の変換の説明
    en: "The conversion starts [[as soon as the upload is complete]]."
    ja: "アップロードが済むとすぐに、変換が始まる。"
  - id: when-using-proxy
    source: docs
    context_ja: ネットワークの設定の説明
    en: "[[When using a proxy]], set the `HTTPS_PROXY` environment variable."
    ja: "プロキシを使うときは、環境変数の `HTTPS_PROXY` を設定してください。"
  - id: lost-while-uploading
    source: error_message
    en: "Error: The connection was lost [[while uploading the file]]."
    ja: "エラー：ファイルをアップロードしている間に、接続が切れた。"
figures:
  - id: do-not-close-structure
    kind: sentence_diagram
    sentence: "Do not close this window while the installer is running."
    segments:
      - { text: "Do not close", role: base_verb, label_ja: "本体（閉じない。命令形）" }
      - { text: "this window", role: object, label_ja: "何を" }
      - { text: "while", role: connector, label_ja: "〜している間" }
      - { text: "the installer is running", role: modifier, label_ja: "続いている動作（動いている）" }
    caption_ja: "while の後ろは、始まってから終わるまで続く動作。インストーラーが動いている間ずっと、閉じてはいけない。終わった後なら閉じてよい。"
exercises:
  - key: unplug-while-updated
    type: choice
    source: docs
    context_ja: ファームウェアの更新の手順
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Do not unplug the device while the firmware is being updated."
    choices:
      - "ファームウェアの更新が始まる瞬間には、デバイスを抜かない"
      - "ファームウェアの更新が済んだら、デバイスを抜かない"
      - "ファームウェアを更新している間は、デバイスを抜かない"
      - "デバイスを抜かずにいる間に、ファームウェアが更新される"
    answer: 2
    hint_ja: "「when は『その時』、while は『その間ずっと』」の表で、while の後ろが時点か、続いている間かを確かめる。is being updated（6-2）が何を表すかも手がかり。"
    explanation_ja: "while the firmware is being updated は「ファームウェアが更新されている間」。is being updated（更新されている途中。6-2）が始まってから終わるまでずっと、デバイスを抜いてはいけない。「始まる瞬間には」は、while を when（その時）と読んだもの。「済んだら」は、is being updated（更新されている途中）を、済んだこと（has been updated）と読んだもの。「抜かずにいる間に、更新される」は、本体と while の後ろを入れ替え、命令を説明の文と読んだもの。"
    mistake_ja: "while を「〜するとき」と訳すと、更新が始まる瞬間だけ気をつければよいように読める。while の後ろが進行形なら、その動作が続いている間ずっと。"
  - key: crashed-while-parsing
    type: fill_blank
    source: log
    context_ja: ワーカーのログ
    prompt_ja: "「設定ファイルを読み取っている間に、ワーカーが落ちた。」という意味になるように、（ ）の動詞を主語と be 動詞を省いた形にして、空所に入れてください（1 語）。"
    sentence: "ERROR The worker crashed while ____ (parse) the config file."
    accepted: ["parsing"]
    hint_ja: "「when / while + -ing ── 主語と be 動詞を省いた形」で、while の後ろに残る形を確かめる。ワーカーは設定ファイルを読み取る側か、読み取られる側か。"
    explanation_ja: "while it was parsing the config file（設定ファイルを読み取っている間に）の it was を省くと、-ing の parsing が残る。読み取っていたのは主語のワーカー。parsed にすると「読み取られて」の意味になり、ワーカーが読み取られる側になってしまう。"
    mistake_ja: "crashed が過去形なので、while の後ろも過去形の parsed にしやすい。主語と be 動詞を省いた while の後ろには、be 動詞の後ろの形（ここでは進行形の -ing）が残る。"
  - key: when-using-script
    type: choice
    source: cli
    context_ja: コマンドのヘルプ
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "When using the CLI in a script, pass `--yes` to skip the prompts."
    choices:
      - "スクリプトの中で CLI を使うときは、`--yes` を付けて確認を飛ばす"
      - "`--yes` を付けると、CLI がスクリプトの中で使われるようになる"
      - "CLI がスクリプトを使っている間は、`--yes` が確認を飛ばす"
      - "スクリプトの中で CLI を使うときは、`--yes` はパスして（付けずに）確認を飛ばす"
    answer: 0
    hint_ja: "「when / while + -ing ── 主語と be 動詞を省いた形」の表で、命令の文の -ing をするのが誰かを確かめる。"
    explanation_ja: "When using the CLI in a script は When you are using ... の you are を省いた形で、CLI を使うのは読む人。本体は pass --yes to skip the prompts（--yes を付けて、確認を飛ばす。to は目的。12-2）。「--yes を付けると、…使われるようになる」は、when のかたまりと本体の向きを入れ替えたもの。「CLI がスクリプトを使っている間は」は、using をするのを CLI と取り違えたもの。「`--yes` はパスして」は、pass を日本語の「パスする」（見送る）と読んだもの。pass は、ここでは引数を「渡す」（付ける）。"
    mistake_ja: "When のすぐ後ろが -ing なので、using を文の動詞や「〜すること」と読みやすい。When + -ing, は「〜するときは」で、-ing をするのは、命令の文なら読む人。"
  - key: button-disabled-while-loading
    type: reorder
    source: docs
    context_ja: フォームの説明
    prompt_ja: "「ページを読み込んでいる間は、ボタンが押せない。」という意味になるように並べ替えてください。"
    tokens: ["page", "is", "the", "disabled", "The", "while", "loading.", "button", "is"]
    answers:
      - ["The", "button", "is", "disabled", "while", "the", "page", "is", "loading."]
    hint_ja: "大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。本体（ボタンが押せない）を先に組み、続いている間（ページを読み込んでいる）を while で後ろに付ける。"
    explanation_ja: "本体は The button is disabled（ボタンは無効になっている。押せない）。その間を while the page is loading（ページを読み込んでいる間）で後ろに付ける。読み込みが終われば、ボタンは押せるようになる。"
    mistake_ja: "日本語の「〜の間は」が文の頭にあるので、while のかたまりを先に置きたくなる。大文字で始まるのは The だけなので、本体から始め、while のかたまりを後ろに付ける。"
---

## when は「その時」、while は「その間ずっと」

3-4 で、`When the user clicks Cancel, the dialog closes.` のように、when のかたまりを「〜したとき」と読み、中は現在形で書くことを読んだ。when は、本体が起きる **時や場合** を指す。

::example{#reload-when-changes}

設定ファイルが変わるたびに、その時に読み込み直しが起きる。

while（〜している間）は、後ろの動作や状態が **始まってから終わるまでの間** を指す。本体は、その間に起きることか、その間ずっと続けること・しないこと。while の後ろは、進行形（`is running`）や、続く状態（`is open`）が多い。

::figure{#do-not-close-structure}

::example{#do-not-close-while}

::example{#convert-as-soon-as}

`as soon as` は、when より「待たずにすぐ」が強い。アップロードが済んだ直後に、変換が始まる。

| 書かれている形 | 読み方 |
| --- | --- |
| `A when B` | B の時・B の場合に A |
| `A while B` | B が続いている間に A・B の間ずっと A |
| `A as soon as B` | B が済んだらすぐに A |

15-2 の `as long as` も「〜している間は」と読めた。as long as は条件で、崩れたら本体も成り立たない（タブを閉じたらセッションは切れる）。while は時で、その間に何が起きるか・何をしないかを書く。

## when / while + -ing ── 主語と be 動詞を省いた形

15-3 では、`If enabled,` / `When set to true,` のように、条件の後ろの主語と be 動詞を省いた形を読んだ。時の when / while も、主語と be 動詞を省いて -ing を残すことが多い（`when using` は `when you are using`）。

::example{#when-using-proxy}

-ing をするのは、13-2 の `before running` と同じく、ふつうは文の主語で、命令の文なら読む人。プロキシを使うのは、この手順を読んでいる人。

::example{#lost-while-uploading}

エラーメッセージやログでは、-ing をするのが、文に書かれていないプログラムのことがある。7-4 の `The worker ran out of memory while processing the image.` で画像を処理していたのは主語のワーカーだが、上の文でアップロードしていたのは接続ではなく、このエラーを出したプログラム。こうした省き方は、読むときに補えればよい。自分で書くときは、-ing をするのが文の主語と違うなら、`The connection was lost while the file was being uploaded.` のように主語を書く。

| 書かれている形 | -ing をするのは |
| --- | --- |
| `When using a proxy, set ...` | 読む人（命令の文） |
| `The worker ... while processing` | 文の主語（ワーカー） |
| `Error: ... while uploading` | 書かれていないプログラム |

:::note{tone="pitfall"}
`While reads are fast, writes are slow.`（読み込みは速いが、書き込みは遅い）のように、2 つのものを並べて比べる while は「〜だが一方で」（対比）で、時ではない。while の前後で主語が入れ替わり、同じ種類の中身（速い・遅い）を比べていたら、対比と読む。
:::
