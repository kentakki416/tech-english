---
key: present-perfect.since-and-for
title: since と for ── いつから・どれだけの間
summary: 前から今まで続いている状態や動作は、現在完了に since（起点）か for（長さ）を付けて書く。has been + -ing は動作が、has been + 形容詞などは状態が、今も続いていること。How long ...? と It has been ... since ... は「いつから」を問う・言う形。so far・never・回数の付いた現在完了は、今までに起きたことの数を言う。
kind: read
minutes: 10
status: published
examples:
  - id: test-failing-since-monday
    source: issue
    context_ja: 不具合の報告
    en: "This test [[has been failing since Monday]]."
    ja: "このテストは、月曜から落ち続けている。"
  - id: staging-down-for-hours
    source: chat
    en: "The staging server [[has been down for two hours]]."
    ja: "ステージングのサーバーは、2 時間前から止まったままだ。"
  - id: how-long-returning
    source: chat
    context_ja: 障害の対応中のチャット
    en: "[[How long has]] this endpoint [[been returning]] 500 errors?"
    ja: "このエンドポイントは、いつから 500 エラーを返しているのですか。"
  - id: weeks-since-release
    source: issue
    context_ja: リリースの催促
    en: "[[It has been three weeks since]] the last release."
    ja: "前のリリースから、3 週間たっている。"
  - id: so-far-three-users
    source: issue
    context_ja: 不具合の報告のまとめ
    en: "[[So far]], three users [[have reported]] this crash."
    ja: "今のところ、3 人のユーザーがこのクラッシュを報告している。"
  - id: never-seen-error
    source: chat
    en: "I [[have never seen]] this error [[before]]."
    ja: "このエラーは、これまで一度も見たことがない。"
figures:
  - id: failing-since-structure
    kind: sentence_diagram
    sentence: "This test has been failing since Monday."
    segments:
      - { text: "This test", role: subject, label_ja: "主語" }
      - { text: "has been failing", role: verb, label_ja: "動詞（前から今まで、落ち続けている）" }
      - { text: "since Monday", role: modifier, label_ja: "いつから（起点）" }
    caption_ja: "has been + -ing は、前に始まった動作が今も続いていること。since の後ろが、続き始めた時点。いつまで続くかは書いていない。"
exercises:
  - key: export-queue-paused-for
    type: choice
    source: cli
    context_ja: キューの状態を出すコマンドの出力
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The export queue has been paused for 30 minutes."
    choices:
      - "エクスポートのキューは、30 分後に止められる"
      - "エクスポートのキューは、30 分ごとに止められる"
      - "エクスポートのキューは 30 分間止められ、今はもう動いている"
      - "エクスポートのキューは 30 分前から止められていて、今も止まっている"
    answer: 3
    hint_ja: "「起点と長さ」の表で、for の後ろの 30 minutes が時点か長さかを確かめ、has been paused が今の状態を言っていることも見る。"
    explanation_ja: "has been paused は受け身の現在完了で、止められた状態が今も続いている（20-1）。for 30 minutes は、その状態の長さで、30 分前に止められてから今までずっと止まっている。「30 分後に止められる」は、for を、これからのことに付ける in（7-1 の「〜後に」）と読んだもの。「30 分ごとに」は、for を every と読んだもの。「30 分間止められ、今はもう動いている」は、has been paused を過去形の was paused のように、終わったことと読んだもの。現在完了なので、今も止まっている。"
    mistake_ja: "「30 分間止められた」と訳すと、30 分で終わって、今は動いていると考えやすい。現在完了 + for + 長さ は、その長さだけ前から今まで続いていることを言う。"
  - key: index-out-of-date-for
    type: fill_blank
    source: issue
    context_ja: 不具合の報告
    prompt_ja: "「検索のインデックスが、2 日前から古いままです。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The search index has been out of date ____ two days."
    accepted: ["for"]
    hint_ja: "「起点と長さ」の表で、空所の後ろの two days が時点か長さかを見る。"
    explanation_ja: "has been out of date（古いままだ）は、前から今まで続いている状態。その長さを two days（2 日）で言うので、長さを取る for。since は後ろに時点（since Monday・since v3.0）を取る語で、two days のような長さの前には置かない。ago は時点を決める語で、two days ago のように長さの後ろに置き、過去形と組む（20-3）。in two days は、これからのことに付けると「2 日後に」（7-1）になる。"
    mistake_ja: "和文の「2 日前から」の「から」につられて since を入れやすい。since の後ろは時点、for の後ろは長さ。two days は長さなので for。"
  - key: how-long-deploy-stuck
    type: reorder
    source: chat
    context_ja: 障害の対応中のチャット
    prompt_ja: "「デプロイは、いつから 90% で止まったままなのですか。」という意味になるように並べ替えてください。"
    tokens: ["been", "How", "deploy", "at", "90%?", "has", "long", "stuck", "the"]
    answers:
      - ["How", "long", "has", "the", "deploy", "been", "stuck", "at", "90%?"]
    hint_ja: "「いつからを問う」の最初の例文の並びを手がかりにする。? の付いた語が文の終わり。"
    explanation_ja: "How long has ... been ...? で「どれだけの間〜か」、日本語では「いつから〜か」。疑問文なので、has を主語の the deploy の前に出し、been stuck（止まったままの状態）を主語の後ろに残す。どこで止まっているかの at 90% は、stuck の後ろに付ける。答えは Since 10:00.（起点）か For about 20 minutes.（長さ）になる。has been をまとめて主語の前に出した How long has been the deploy stuck at 90%? は文にならない。How long the deploy has been stuck は 18-3 の名詞のかたまりの並びで、文の中で「何を」などに置く形（I don't know how long the deploy has been stuck.）。1 つの文として問うときは、has を主語の前に出す。"
    mistake_ja: "18-3 のかたまりの並び（how long + 主語 + 動詞）につられて、How long the deploy has been stuck at 90%? と組みやすい。文の頭の How long で問うときは疑問文なので、has を主語の前に出す。"
  - key: weeks-since-anyone-opened
    type: choice
    source: issue
    context_ja: 使われていないダッシュボードの片付けの提案
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "It has been two weeks since anyone opened this dashboard."
    choices:
      - "2 週間前から、誰かがこのダッシュボードを開いたままにしている"
      - "最後に誰かがこのダッシュボードを開いてから、2 週間たっている"
      - "誰かがこのダッシュボードを開くまで、あと 2 週間ある"
      - "2 週間前から、このダッシュボードは毎日誰かが開いている"
    answer: 1
    hint_ja: "「いつからを問う」の It has been ... since ... の例文で、has been の後ろが長さ、since の後ろが起点であることを確かめる。"
    explanation_ja: "It has been + 長さ + since + 起点 は「〜から、これだけの時間がたつ」。起点は anyone opened this dashboard（誰かがこのダッシュボードを開いた時）で、そこから 2 週間たっている。つまり、この 2 週間は誰も開いていないので、片付けの候補になる。「開いたままにしている」は、two weeks を opened の長さと読んだもの。「あと 2 週間ある」は、It has been を、これからの長さと読んだもの。has been は、今までにたった時間。「毎日誰かが開いている」は、since の後ろの opened を、起点ではなく、今まで続いている動作と読んだもの。since の後ろは過去形の文で、1 回の出来事の時点。"
    mistake_ja: "since の後ろの anyone opened this dashboard を、今まで続いていることと読みやすい。It has been + 長さ + since の後ろは起点で、その時から今までに時間がたった、と言っている。"
---

## 起点と長さ

前から今まで続いている状態や動作は、現在完了に **since**（いつから）か **for**（どれだけの間）を付けて書く。

::figure{#failing-since-structure}

::example{#test-failing-since-monday}

月曜に落ち始め、今も落ちている。月曜のテストの実行だけが落ちた、とは言っていない。

::example{#staging-down-for-hours}

for の後ろの two hours は長さ。2 時間前に止まり、今も止まったまま。

| 書かれている形 | 読み方 |
| --- | --- |
| `since Monday` / `since v3.0` | 月曜から・v3.0 から（起点） |
| `since we upgraded the compiler` | コンパイラーを上げてから（起点が過去形の文。16-3） |
| `for two hours` / `for three days` | 2 時間・3 日のあいだ（長さ） |

since の後ろは時点、for の後ろは長さ。日本語ではどちらも「〜前から」「〜から」と訳せることがあるので、後ろの語が時点（Monday・v3.0・10 時）か長さ（two hours・three days）かで決める。since の後ろが文のとき、時か理由かの読み分けは 16-3。

## has been の後ろで読み分ける

| 書かれている形 | 読み方 |
| --- | --- |
| `has been` + -ing（`has been failing`） | 前から今まで、ずっと〜している（動作） |
| `has been` + 形容詞など（`has been down`・`has been slow`） | 前から今まで、ずっと〜だ（状態） |
| `has been` + 過去分詞（`has been revoked`） | 〜された（今もそうなっている。20-1） |

`is failing`（今落ちている）は今のことだけを言い、いつからかは言わない。`has been failing` は、前に始まって今も続いていることを言い、since・for で始まりや長さを付けられる。

## いつからを問う

::example{#how-long-returning}

How long has ... been ...? は、直訳では「どれだけの間〜しているか」。日本語では「いつから〜しているか」と訳すと自然。答えは `Since this morning.`（起点）か `For about an hour.`（長さ）になる。

::example{#weeks-since-release}

It has been + 長さ + since + 起点 で、「〜から、これだけの時間がたつ」。It は時の長さを言うための形の主語で、何かを指してはいない。has been の後ろが長さ、since の後ろが起点。

## 今までに何回

現在完了は、今までの期間に起きたことの数も言う。

::example{#so-far-three-users}

so far は「今のところ」。今までに 3 人が報告していて、これから増えるかもしれない。

::example{#never-seen-error}

never + 現在完了 は「今までに一度も〜ない」。before（前に）は、今より前のことだと言い足している。

| 書かれている形 | 読み方 |
| --- | --- |
| `so far` + 現在完了 | 今のところ・今までに |
| `have never` + 過去分詞 | 一度も〜したことがない |
| `have` + 過去分詞 + `twice` / `three times` | 今までに 2 回・3 回〜した |
| `Have you ever` + 過去分詞 ...? | 今までに〜したことがあるか |

:::note{tone="pitfall"}
`for two hours` を「2 時間後に」と読まない。現在完了に付いた for + 長さ は「2 時間前から今まで」。「2 時間後に」は `in two hours`、「2 時間前に」は `two hours ago`（7-1）。
:::
