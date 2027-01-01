---
key: contrast.practice
title: 練習：どちらが本題かを決める
summary: but / however / although / even if / whereas / instead が 1 つの説明に並んでも、つなぐ語ごとに「認めること」と「本題」か、「比べる 2 つ」に分ければ、読む人が何をすればよいかが決まる。
kind: practice
minutes: 10
status: published
examples:
  - id: editor-although-however
    source: docs
    context_ja: 新しい機能の案内
    en: "[[Although]] the new editor is still in beta, you can turn it on in Settings. [[However]], your drafts are not synced to the old editor."
    ja: "新しいエディターはまだベータ版だが、設定で有効にできる。ただし、下書きは古いエディターには同期されない。"
  - id: post-even-if-instead
    source: api_reference
    context_ja: クライアントの設定の説明
    en: "The client does not retry `POST` requests, [[even if]] they time out. [[Instead]], it returns the error to the caller."
    ja: "クライアントは、`POST` のリクエストがタイムアウトしても、やり直さない。代わりに、エラーを呼び出し側に返す。"
  - id: cache-whereas-restart
    source: docs
    context_ja: キャッシュの説明
    en: "The memory cache is lost when the server restarts, [[whereas]] the disk cache survives a restart."
    ja: "メモリーのキャッシュはサーバーが再起動すると消える。一方で、ディスクのキャッシュは再起動しても残る。"
  - id: index-not-but
    source: code_review
    context_ja: PR のレビューのコメント
    en: "The problem is [[not]] the query itself [[but]] the missing index. [[Instead of]] rewriting the query, add an index on `created_at`."
    ja: "問題はクエリそのものではなく、インデックスが無いこと。クエリを書き直す代わりに、`created_at` にインデックスを足してください。"
  - id: tmp-despite-name
    source: docs
    context_ja: ディレクトリの構成の説明
    en: "[[Despite its name]], the `tmp` directory is not cleaned up automatically."
    ja: "名前に反して、`tmp` ディレクトリは自動では片付けられない。"
exercises:
  - key: export-although-instead
    type: choice
    source: docs
    context_ja: データの書き出しの説明
    prompt_ja: "この説明から分かることとして正しいものはどれですか。"
    sentence: "Although the export is free, it is limited to 10,000 rows. For larger exports, use the API instead."
    choices:
      - "エクスポートは 1 万行までなら無料で、それより多いと料金がかかる"
      - "エクスポートは無料なので、1 万行より多くても API を使わなくてよい"
      - "API の代わりにエクスポートを使えば、1 万行より多くても無料で出せる"
      - "エクスポートは無料だが 1 万行までで、それより多いときは API を使う"
    answer: 3
    hint_ja: "「手順：どちらが本題かを決める」の 2 と 4 のとおり、although の本体と、instead が何の代わりかを確かめる。"
    explanation_ja: "Although の後ろの the export is free（エクスポートは無料だ）は認めていることで、本体の it is limited to 10,000 rows（1 万行までに限られる）が本題。次の文の instead は「エクスポートの代わりに」で、1 万行より多いときは、エクスポートではなく API を使う。「1 万行までなら無料で、…料金がかかる」は、although を条件と読み、無料であることを 1 万行に掛けたもの。文は、無料だと認めたうえで、出せる行の数を限っている。「無料なので、…API を使わなくてよい」は、although を because と読み、本題を読み落としたもの。「API の代わりにエクスポートを使えば」は、instead が受けるものを逆にしたもの。"
    mistake_ja: "「無料」を見て、どれだけ出しても無料で済むと読みやすい。although の後ろは認めることで、本題は本体の「1 万行まで」と、instead の後ろの「API を使う」。"
  - key: cron-whereas-worker
    type: choice
    source: docs
    context_ja: ジョブの動かし方の説明
    prompt_ja: "この文から分かることとして正しいものはどれですか。"
    sentence: "Whereas the scheduled task runs only at fixed times, the queue worker starts as soon as a new message arrives."
    choices:
      - "定期実行のタスクが決まった時刻に動いている間に、キューのワーカーが動き出す"
      - "新しいメッセージが届くと、キューのワーカーはすぐに動き出すが、定期実行のタスクは次の決まった時刻まで動かない"
      - "キューのワーカーと同じく、定期実行のタスクも、新しいメッセージが届くとすぐに動き出す"
      - "定期実行のタスクが決まった時刻にだけ動くので、キューのワーカーは新しいメッセージが届くとすぐに動き出す"
    answer: 1
    hint_ja: "「対比と譲歩の語の物差し」の表の whereas の行で、前後のどちらが本題かを確かめ、比べる 2 つと物差しを 2 行の表に直す。"
    explanation_ja: "Whereas の後ろの the scheduled task runs only at fixed times（定期実行のタスクは決まった時刻にだけ動く）と、本体の the queue worker starts as soon as a new message arrives（キューのワーカーは新しいメッセージが届くとすぐに動き出す）は、どちらも成り立つ事実で、いつ動き出すかという同じ物差しで比べている。そのため、メッセージが届くと、ワーカーはすぐに動き、定期実行のタスクは次の決まった時刻まで動かない。「動いている間に」は、whereas を while の時（〜の間）と読んだもの。「同じく、定期実行のタスクも」は、whereas の前のかたまり（決まった時刻にだけ動く）を読み飛ばし、本体の動きを両方に当てはめたもの。「動くので」は、whereas を理由と読んだもの。文には、なぜそう分けたかは書いていない。"
    mistake_ja: "whereas の前のかたまりを読み飛ばし、本体だけで考えやすい。whereas の前後は同じ重さの事実で、比べた 2 つを合わせて読むと、それぞれがいつ動くかが分かる。"
  - key: cli-even-if-missing
    type: fill_blank
    source: cli
    context_ja: コマンドのヘルプ
    prompt_ja: "「設定ファイルが無くても、CLI は動く。その場合は、既定の値を使う。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The CLI runs ____ if the config file is missing. In that case, it uses the default values."
    accepted: ["even"]
    hint_ja: "「対比と譲歩の語の物差し」の表で、条件に当てはまってもそうでなくても本体が変わらない形を探す。"
    explanation_ja: "設定ファイルが有っても無くても、CLI は動く。本体（動く）が条件に関係なく成り立つことを書くのは even if（たとえ〜でも）で、空所には even が入る。無いときは、2 つめの文のとおり既定の値を使う。only を入れた only if は「無いときだけ動く」になり、設定ファイルがあると動かないことになる。"
    mistake_ja: "「〜ても」を見て although を入れたくなるが、空所の後ろに if がある。if の前に置いて「たとえ〜でも」にする 1 語は even。"
  - key: timeout-although-set
    type: reorder
    source: docs
    context_ja: 設定の説明
    prompt_ja: "「タイムアウトは省略できるが、本番では設定してください。」という意味になるように並べ替えてください。"
    tokens: ["in", "is", "set", "Although", "it", "optional,", "production.", "the", "timeout"]
    answers:
      - ["Although", "the", "timeout", "is", "optional,", "set", "it", "in", "production."]
      - ["Although", "it", "is", "optional,", "set", "the", "timeout", "in", "production."]
    hint_ja: "「対比と譲歩の語の物差し」の表の Although の行のとおり、認めること（省略できる）を Although のかたまりにし、カンマの後ろに本題（本番では設定する）を命令の形で置く。"
    explanation_ja: "Although the timeout is optional,（タイムアウトは省略できるが）のかたまりを先に置き、本題の set it in production（本番では設定する）を命令の形で続ける。it は the timeout を指す。the timeout と it を入れ替えた Although it is optional, set the timeout in production. も同じ意味なので正解にする。"
    mistake_ja: "本題にも主語が要ると考えて、the timeout set in production のように、the timeout を set の前に置きやすい。本題は命令の形で、主語を置かずに set から始め、何を設定するか（it か the timeout）を set の後ろに置く。"
  - key: email-instead-link
    type: choice
    source: changelog
    context_ja: 登録の流れの変更のお知らせ
    prompt_ja: "この説明の意味として正しいものはどれですか。"
    sentence: "We no longer send a confirmation email. Instead, the confirmation link is shown on the screen right after you sign up."
    choices:
      - "確認のメールに加えて、登録した直後の画面にも確認のリンクを出す"
      - "登録した直後の画面の確認のリンクの代わりに、確認のメールを送る"
      - "確認のメールは送らず、その代わりに、登録した直後の画面に確認のリンクを出す"
      - "確認のメールが届かないときだけ、登録した直後の画面に確認のリンクを出す"
    answer: 2
    hint_ja: "「手順：どちらが本題かを決める」の 4 のとおり、Instead が前の文の何の代わりかを補う。"
    explanation_ja: "Instead, は、前の文でやめた「確認のメールを送る」（no longer send：もう送らない）の代わりに、ということ。本題は Instead の後ろの「登録した直後の画面に確認のリンクを出す」。「メールに加えて」は、instead を also（〜も）と読んだもの。no longer send で、メールはもう送らない。「リンクの代わりに、確認のメールを送る」は、instead が受けるものを逆にしたもの。「届かないときだけ」は、instead を条件と読んだもの。"
    mistake_ja: "Instead の前の文を読まずに、後ろだけを足された機能と読みやすい。文の頭の Instead, は、前の文でやめたことの代わりで、前のものはもう無い。"
---

## 対比と譲歩の語の物差し

| 書かれている形 | 本題は |
| --- | --- |
| `A, but B.` / `A. However, B.` | B（A を受けて限る） |
| `Although A, B.` / `Despite A, B.` | B（A は認めること） |
| `A even if B.` | A（B でも B でなくても） |
| `A, whereas B.` / `Whereas A, B.` | A と B の両方（同じ物差しで比べる） |
| `Use B instead.` / `Instead, B.` | B（前の文の A の代わり） |
| `not A but B` | B（A は打ち消される） |
| `However` + 形容詞・副詞 | どれほど〜でも（対比ではない） |

## 手順：どちらが本題かを決める

1. つなぐ語を見つけ、前と後ろに分ける（however は文の中ほどにも入る。17-1）
2. つなぐ語の種類で、前と後ろのどちらが本題かを決める（上の表）
3. whereas なら、比べる 2 つと物差しを 2 行の表に直す（17-3）
4. instead なら、何の代わりかを前の文から補う（17-3）
5. 本題から、読む人がすること・しないことを決める

::example{#editor-although-however}

although の後ろ（まだベータ版）は認めることで、本体の「設定で有効にできる」が 1 つめの本題。次の However の後ろ（下書きは古いエディターに同期されない）が、有効にする前に知っておく本題。

::example{#post-even-if-instead}

even if なので、タイムアウトしてもしなくても、`POST` はやり直さない。Instead の後ろの「エラーを呼び出し側に返す」が本題で、やり直す代わりにすること。

::example{#cache-whereas-restart}

| キャッシュ | サーバーを再起動すると |
| --- | --- |
| メモリー | 消える |
| ディスク | 残る |

::example{#index-not-but}

not の後ろ（クエリそのもの）は打ち消されたほうで、but の後ろ（インデックスが無いこと）が本題。そのため、次の文でも、クエリを書き直すのではなく、インデックスを足すように頼んでいる。

::example{#tmp-despite-name}

despite の後ろは名詞の `its name`（その名前）。名前から思うこと（一時ファイルなので自動で消える）に反して、本体の「自動では片付けられない」が本題。
