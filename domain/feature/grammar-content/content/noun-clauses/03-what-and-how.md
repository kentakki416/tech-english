---
key: noun-clauses.what-and-how
title: what と how ── 「〜するもの」「どう〜か」のかたまり
summary: what + 文 は「〜するもの・こと」「何を〜か」で、what の後ろの文には 1 か所の欠けがある。how + 文 は「どう〜か」、how many / how long + 文 は「どれほど〜か」。which・why・when・where も、同じく 1 つの名詞になる。かたまりの中は疑問文の語順にせず、主語 + 動詞 の順で書く。
kind: read
minutes: 10
status: published
examples:
  - id: what-you-need
    source: docs
    context_ja: 始める前の準備
    en: "[[What you need]] is an API key and a project ID."
    ja: "必要なのは、API キーとプロジェクト ID だ。"
  - id: what-happens-when
    source: docs
    context_ja: ワーカーの説明
    en: "This section describes [[what happens when a worker crashes]]."
    ja: "この節では、ワーカーが落ちたときに何が起きるかを説明する。"
  - id: explains-how-picks
    source: docs
    context_ja: スケジューラーの説明
    en: "This page explains [[how the scheduler picks the next job]]."
    ja: "このページでは、スケジューラーが次のジョブをどう選ぶかを説明する。"
  - id: how-many-left
    source: api_reference
    context_ja: 回数の制限の説明
    en: "Each response includes a header that tells you [[how many requests you have left]]."
    ja: "どのレスポンスにも、あと何回リクエストできるかを知らせるヘッダーが付いている。"
  - id: not-sure-why
    source: chat
    en: "I'm not sure [[why the build passes locally but fails in CI]]."
    ja: "ビルドがなぜローカルでは通るのに CI では落ちるのか、分からない。"
figures:
  - id: what-subject-structure
    kind: sentence_diagram
    sentence: "What you need is an API key and a project ID."
    segments:
      - { text: "What you need", role: subject, label_ja: "主語（必要なもの）" }
      - { text: "is", role: verb, label_ja: "本体の動詞" }
      - { text: "an API key and a project ID", role: complement, label_ja: "主語とイコール" }
    caption_ja: "What から need までが 1 つのかたまりで、文の主語。need の「何を」は書かれておらず、what がその位置に当たる。本体の動詞は、かたまりの後ろの is。"
exercises:
  - key: dry-run-what
    type: choice
    source: cli
    context_ja: コマンドのヘルプ
    prompt_ja: "「`--dry-run` を付けると、コマンドは何をするかを表示し、何も変えない。」という意味になるように、空所に入るものを選んでください。"
    sentence: "With `--dry-run`, the command prints ____ it would do, but changes nothing."
    choices: ["that", "what", "how", "whether"]
    answer: 1
    hint_ja: "この節の最初の表で、前に名詞が無く、後ろの文に欠けがあるときの語を確かめる。空所の後ろの it would do の do に「何を」が書かれているかを見る。"
    explanation_ja: "空所の後ろの it would do（それがする）には、do の「何を」が欠けている。欠けのある文をまとめて「何を〜か」にするのは what。prints の「何を」が、what it would do（するはずのこと・何をするか）。「that」「how」「whether」を選ぶのは、do の「何を」が欠けていることを読み落としたとき。that（〜ということ。18-1）・how（どう〜か）・whether（〜かどうか。18-2）の後ろは、どれも欠けの無い文で、it would do のままでは do の「何を」が無い。"
    mistake_ja: "日本語の「何をするか」の「するか」につられて、how（どう〜するか）や whether（〜するかどうか）を選びやすい。do の「何を」が欠けていたら、その「何を」に当たる what。"
  - key: faq-how-find-out
    type: fill_blank
    source: docs
    context_ja: よくある質問のページ
    prompt_ja: "「どのバージョンが入っているかをどうすれば調べられるかが、FAQ に書いてある。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The FAQ shows ____ you can find out which version is installed."
    accepted: ["how"]
    hint_ja: "空所の後ろの find out（調べる）の「何を」が、もう書かれているかを確かめる。和文の「どうすれば」も手がかり。"
    explanation_ja: "shows の「何を」に当たるかたまりを、空所から始める。空所の後ろの you can find out which version is installed では、find out の「何を」が which version is installed（どのバージョンが入っているか）として書かれていて、欠けが無い。欠けの無い文に付いて「どう〜か」にするのは how。「what」を入れると、find out の「何を」が 2 つになる。「whether」も欠けの無い文に付くが、「調べられるかどうか」になり、和文の「どうすれば調べられるか」と合わない。where（どこで）も文としては入るが、和文の「どうすれば」に当たるのは how。「that」（〜ということ。18-1）も文としては入るが、「調べられるということ」になり、和文の「どうすれば」が抜ける。"
    mistake_ja: "shows を見て 18-1 の show that ...（〜ということを示す）を思い出し、that を入れやすい。that でも文は成り立つが、「調べられるということ」で、和文の「どうすれば」が抜ける。後ろの which version is installed を見落とし、find out の「何を」が欠けていると読んで what を入れることもある。かたまりの中にもう 1 つかたまりがあるときは、内側（which version is installed）を先にくくる。"
  - key: retry-after-how-long
    type: choice
    source: api_reference
    context_ja: 回数の制限の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The `Retry-After` header tells you how long you should wait before you retry."
    choices:
      - "`Retry-After` ヘッダーで、やり直す前の待ち方が分かる"
      - "`Retry-After` ヘッダーで、何回までやり直してよいかが分かる"
      - "`Retry-After` ヘッダーで、やり直す前にどれほど待てばよいかが分かる"
      - "`Retry-After` ヘッダーで、やり直すまでにどれほど待ったかが分かる"
    answer: 2
    hint_ja: "「how + 文 は『どう〜か』」の表で、how の後ろに long が付いたときの読み方を確かめる。you should wait の should も手がかり。"
    explanation_ja: "tells you の「何を」は、how long you should wait（どれほど待つべきか）。how の後ろに long が付いて「どれほど長く〜か」で、やり直す前に待つ時間。「待ち方」は、how long の long を読み落とし、how（どう〜か）と読んだもの。「何回までやり直してよいか」は、how long を how many（何回）と読んだもの。long の後ろの you should wait が、何の長さかを決めている。「どれほど待ったか」は、before you retry（これからやり直す前）を読み落とし、待った実績の話と読んだもの。現在形の tells you が伝えるのは、これから待つ時間。"
    mistake_ja: "how を「どう・どのように」とだけ覚えていると、how long を「待ち方」と読みやすい。how の後ろに long・many・often が付いたら、「どれほど長く・何回・どれほどの間隔で」。"
  - key: check-what-version
    type: reorder
    source: issue
    context_ja: 不具合の報告の手順
    prompt_ja: "「サーバーがどのバージョンを動かしているかを確かめてください。」という意味になるように並べ替えてください。"
    tokens: ["running.", "what", "the", "Check", "server", "is", "version"]
    answers:
      - ["Check", "what", "version", "the", "server", "is", "running."]
    hint_ja: "「かたまりの中は、疑問文の語順にしない」のとおり、what version の後ろを主語 + 動詞 の順にする。"
    explanation_ja: "本体は命令の Check（確かめてください）。Check の「何を」は what version the server is running（サーバーがどのバージョンを動かしているか）。what version（どのバージョン）の後ろは、疑問文の is the server running ではなく、主語の the server + 動詞の is running の順。running の「何を」が欠けていて、what version がそこに当たる。"
    mistake_ja: "問いの What version is the server running? につられて、is を the server の前に置きやすい。文の中のかたまりは、主語 + 動詞 の順。"
---

## what + 文 は「〜するもの」「何を〜か」

what は、前に名詞を置かずに、後ろの文をまとめて 1 つの名詞にする。what の後ろの文には、18-1 の that と違って **1 か所の欠け** があり、what がそこに当たる。

::figure{#what-subject-structure}

::example{#what-you-need}

need の「何を」が欠けていて、what がそこに当たる。「あなたが必要とするもの」で、日本語では「必要なのは」と訳すと自然。かたまりは主語で、本体の動詞は is。

what が、かたまりの中の主語に当たることもある。

::example{#what-happens-when}

happens の主語が欠けていて、what がそこに当たる（何が起きるか）。what のかたまりは、「〜するもの・こと」とも「何を〜か」とも訳せる。この章の例文のように、前の動詞が示す・説明する・確かめるの語なら、どちらで訳しても指すものは同じで、日本語として自然なほうを選べばよい。`Choose what you need.`（必要なものを選ぶ）と `Ask what you need.`（何が必要かをたずねる）のように、前の動詞で訳し方が決まることもある。

| 書かれている形 | 読み方 |
| --- | --- |
| `the value that the function returns` | 名詞の後ろ。the value の説明（10-2） |
| `what the function returns` | 前に名詞が無い。関数が返すもの・関数が何を返すか |

## how + 文 は「どう〜か」

how のかたまりは「どう〜か」「〜のしかた」。11-2 の `the way` + 文（〜のしかた）と同じ意味で、ドキュメントの `Learn how ...`・`This page explains how ...` に多い。

::example{#explains-how-picks}

how の後ろに many・long・often などが付くと、「どれほど〜か」「何回〜か」になる。

::example{#how-many-left}

| 書かれている形 | 読み方 |
| --- | --- |
| `how the scheduler picks the next job` | スケジューラーが次のジョブをどう選ぶか |
| `how many requests you have left` | あと何回リクエストできるか |
| `how long the export takes` | エクスポートにどれほど時間がかかるか |
| `how to configure the proxy` | プロキシの設定のしかた（12-1） |

which・why・when・where も、同じく文の中で 1 つの名詞になる。which は、選ぶ範囲（どのファイル・どのワーカーか）が決まっているときの「どれ」で、what は範囲を決めずに「何」と言う。what と which は、後ろに名詞を付けて「どの〜」とも使う（`what version the server is running`：サーバーがどのバージョンを動かしているか。`which worker processed the job`：どのワーカーがジョブを処理したか）。

## かたまりの中は、疑問文の語順にしない

疑問文は `Why does the build fail?` のように、does や be 動詞が主語の前に来る。文の中のかたまりでは、does を使わず、**主語 + 動詞 の順** のまま書く。

::example{#not-sure-why}

`why the build passes ...` で、主語の the build の後ろに動詞の passes が続く。3-4 の「気をつけること」の `I don't know when the build will finish.` も同じで、`when will the build finish` とは書かない。

:::note{tone="tip"}
ドキュメントの見出しの `How it works`（仕組み）や `What's new in v2`（v2 の新しいこと）も、このかたまりで、問いではない。`How it works` は、問いなら `How does it work?` になる。見出しでは、「〜のしかた・〜するもの」という名詞として読む。
:::
