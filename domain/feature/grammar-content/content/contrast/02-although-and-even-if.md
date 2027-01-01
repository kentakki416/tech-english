---
key: contrast.although-and-even-if
title: although と even if ── 認めても、本体は変わらない
summary: although / even though + 文 は「〜だけれども」で、後ろの事実を認めたうえで、本体（本題）を言う。名詞を続けるなら despite / in spite of。even if + 文 は「たとえ〜でも」で、その場合になってもならなくても本体は変わらない。if（〜なら）と違い、条件で本体が変わらない。
kind: read
minutes: 10
status: published
examples:
  - id: although-optional
    source: api_reference
    context_ja: 引数の説明
    en: "[[Although this parameter is optional]], we recommend setting it in production."
    ja: "この引数は省略できるが、本番では設定することを勧める。"
  - id: even-though-breaks
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[Even though the tests pass]], this change breaks the public API."
    ja: "テストは通っているのに、この変更は公開の API を壊している。"
  - id: build-despite-warnings
    source: log
    context_ja: ビルドのログ
    en: "INFO The build succeeded [[despite 3 warnings]]."
    ja: "INFO 警告が 3 つ出たが、ビルドは成功した。"
  - id: cleanup-even-if-failed
    source: docs
    context_ja: 定期実行のジョブの説明
    en: "The cleanup job runs every night, [[even if the previous run failed]]."
    ja: "前の回が失敗していても、片付けのジョブは毎晩動く。"
  - id: audit-even-if-deleted
    source: docs
    context_ja: 監査ログの説明
    en: "Audit logs are kept for 90 days, [[even if you delete the project]]."
    ja: "プロジェクトを消しても、監査ログは 90 日残る。"
figures:
  - id: although-structure
    kind: sentence_diagram
    sentence: "Although this parameter is optional, we recommend setting it in production."
    segments:
      - { text: "Although", role: connector, label_ja: "〜だけれども" }
      - { text: "this parameter is optional,", role: modifier, label_ja: "認めること（省略できる）" }
      - { text: "we", role: subject, label_ja: "主語" }
      - { text: "recommend", role: verb, label_ja: "本題（勧める）" }
      - { text: "setting it in production", role: object, label_ja: "何を（本番で設定すること）" }
    caption_ja: "although のかたまりは、書き手が認めている事実。本体の「本番では設定を勧める」が本題で、省略できても、本番では設定する。"
exercises:
  - key: v2-client-although
    type: choice
    source: docs
    context_ja: クライアントのライブラリの案内
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Although the v2 client is still in beta, we recommend it for all new projects."
    choices:
      - "v2 のクライアントはまだベータ版なので、新しいプロジェクトでは使わないことを勧める"
      - "v2 のクライアントがベータ版を抜けたら、新しいプロジェクトのすべてにそれを勧める"
      - "v2 のクライアントがベータ版の間は、新しいプロジェクトでだけ使うことを勧める"
      - "v2 のクライアントはまだベータ版だが、新しいプロジェクトのすべてにそれを勧める"
    answer: 3
    hint_ja: "「although ── 前で認めて、本体で言う」で、although のかたまりと本体のどちらが本題かを確かめる。"
    explanation_ja: "Although の後ろの the v2 client is still in beta（v2 のクライアントはまだベータ版だ）は、書き手が認めている事実。本体の we recommend it for all new projects（新しいプロジェクトのすべてにそれを勧める）が本題で、ベータ版であることを認めたうえで、それでも勧めている。「ベータ版なので、…使わないことを勧める」は、although を because（理由）と読み、本体を逆にしたもの。「ベータ版を抜けたら」は、although を、ベータ版でなくなった後の条件と読んだもの。「ベータ版の間は、…でだけ使う」は、although を while（〜の間）と読み、all（すべて）を「だけ」と読んだもの。"
    mistake_ja: "「まだベータ版」を読むと、使わないほうがよいと考えやすい。although の後ろは認めていることで、本題は本体の「勧める」。"
  - key: deploy-despite-errors
    type: fill_blank
    source: log
    context_ja: デプロイのログ
    prompt_ja: "「ネットワークのエラーがいくつか出たが、デプロイは最後まで成功した。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "____ a few network errors, the deploy finished successfully."
    accepted: ["despite", "notwithstanding"]
    hint_ja: "「〜だけれども・〜にもかかわらず」の語を、後ろが文か名詞かで分けた表で、後ろが名詞のときの語を確かめる。空所の後ろに動詞が無いことも手がかり。"
    explanation_ja: "空所の後ろの a few network errors（いくつかのネットワークのエラー）は名詞だけで、動詞が無い。名詞の前に置いて「〜にもかかわらず」を表す 1 語は despite（文の頭なので Despite）。notwithstanding も同じ意味だが、契約書のような硬い書き方。although は後ろに主語 + 動詞 が要るので、Although there were a few network errors, のようにしないと置けない。in spite of も同じ意味だが 3 語になる。"
    mistake_ja: "日本語の「〜が」「〜けれども」から although を入れやすい。although の後ろは文で、名詞だけが続くなら despite。"
  - key: alerts-even-if-off
    type: choice
    source: docs
    context_ja: 通知の設定の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Security alerts are sent even if you have turned off email notifications."
    choices:
      - "メールの通知を切っているときだけ、セキュリティの警告が送られる"
      - "メールの通知を切っていても、セキュリティの警告は送られる"
      - "メールの通知を切ったのに、セキュリティの警告が送られてきた"
      - "メールの通知を切ったので、セキュリティの警告が送られるようになった"
    answer: 1
    hint_ja: "「even if ── 『たとえ〜でも』、本体は変わらない」の表で、A if B と A even if B の違いを確かめる。"
    explanation_ja: "even if you have turned off email notifications は「メールの通知を切っていても」。通知を切っていてもいなくても、本体の Security alerts are sent（セキュリティの警告は送られる）は変わらない。「切っているときだけ」は、even を読み落とし、if（〜なら。15-4）の条件のときだけ送られると読んだもの。「切ったのに、…送られてきた」は、even if を even though と読み、通知を切ったことを、起きた事実として読んだもの。この文は、切った場合の決まりを書いている。「切ったので」は、even if を理由と読んだもの。"
    mistake_ja: "even を読み落とすと、if の条件のときだけ本体が成り立つと読んでしまう。even if の本体は、条件に当てはまってもそうでなくても成り立つ。"
  - key: upload-even-if-retried
    type: reorder
    source: docs
    context_ja: ジョブの設定の説明
    prompt_ja: "「アップロードが失敗しても、ジョブはやり直されない。」という意味になるように並べ替えてください。"
    tokens: ["fails,", "if", "Even", "retried.", "the", "is", "job", "upload", "the", "not"]
    answers:
      - ["Even", "if", "the", "upload", "fails,", "the", "job", "is", "not", "retried."]
    hint_ja: "「even if ── 『たとえ〜でも』、本体は変わらない」の形で、Even if のかたまりを先に組み、カンマの付いた語で区切ってから本体を組む。"
    explanation_ja: "Even if the upload fails,（アップロードが失敗しても）のかたまりを先に置き、本体の the job is not retried（ジョブはやり直されない）を続ける。アップロードが失敗してもしなくても、ジョブはやり直されない。"
    mistake_ja: "even を if の後ろや本体の中に置きやすい。even は if のすぐ前に置き、Even if で 1 つのつなぐ語にする。"
---

## although ── 前で認めて、本体で言う

although（〜だけれども）の後ろの文は、書き手が事実として認めていること。言いたいこと（**本題**）は本体にある。although のかたまりが文の頭にあっても後ろにあっても、本体が本題。

::figure{#although-structure}

::example{#although-optional}

「省略できる」だけを読むと、設定しなくてよいと思いやすい。本体の「本番では設定を勧める」が本題。

::example{#even-though-breaks}

even though は although より強く、「〜なのに」。テストが通ることは事実で、それでも公開の API を壊している、と言い切っている。though も although と同じ意味で、くだけた書き方に多い。

## although + 文 と despite + 名詞

16-2 の because（+ 文）と because of（+ 名詞）と同じく、後ろが文か名詞かで語が替わる。

| 後ろの形 | 〜だけれども・〜にもかかわらず |
| --- | --- |
| 主語 + 動詞（文） | `although` / `even though` / `though` |
| 名詞・-ing | `despite` / `in spite of` |

::example{#build-despite-warnings}

despite の後ろは名詞の `3 warnings` だけ。文を続けるなら、`although there were 3 warnings` のように although にする。`despite of` とは言わない（of が付くのは `in spite of`）。契約書のような硬い文では、despite と同じ意味で `notwithstanding` も使う。

## even if ── 「たとえ〜でも」、本体は変わらない

15-4 では、if や unless の条件に当てはまるかどうかで、本体が動くか動かないかが変わることを読んだ。even if（たとえ〜でも）は反対に、その場合になってもならなくても、本体は変わらないことを書く。

::example{#cleanup-even-if-failed}

::example{#audit-even-if-deleted}

| 書かれている形 | 本体の A は |
| --- | --- |
| `A if B` | B のときに成り立つ（15-4） |
| `A even if B` | B でも B でなくても成り立つ |
| `A even though B` | B は事実で、それでも成り立つ |

even though の後ろは、本当にそうなっている事実。even if の後ろは、そうなるかどうか分からない場合。`even if the previous run failed` は「前の回が失敗したかどうかに関係なく」で、前の回が失敗したとは言っていない。

:::note{tone="pitfall"}
even を読み落として `The cleanup job runs every night if the previous run failed.` と読むと、「前の回が失敗した夜に動く」と本体が条件しだいになり、失敗しなかった夜にも動くことを読み落とす。even if の本体は、条件に関係なく成り立つ。
:::
