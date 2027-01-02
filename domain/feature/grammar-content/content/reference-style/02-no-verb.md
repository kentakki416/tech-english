---
key: reference-style.no-verb
title: 動詞の無い説明 ── The ID of the user. / Optional. / Whether to ...
summary: 引数や項目の表の説明は、動詞を書かずに、名詞のかたまり（The ID of the user.）や形容詞・過去分詞（Optional.・Required when ...）だけで書くことが多い。This field is を補い、値が何か・どんな値かの説明として読む。Whether to ... は「〜するかどうか」を決める値。項目の説明の頭の Used to ... は、主語と be を省いた「〜するのに使う」のことが多い。
kind: read
minutes: 10
status: published
examples:
  - id: created-by-id
    source: api_reference
    context_ja: レスポンスの項目の表の `created_by` の行
    en: "[[The ID of the user]] who created the project."
    ja: "プロジェクトを作ったユーザーの ID。"
  - id: timeout-seconds
    source: api_reference
    context_ja: クライアントの設定の表の `timeout` の行
    en: "[[The number of seconds]] to wait for a response before giving up."
    ja: "あきらめるまでに、応答を待つ秒数。"
  - id: region-required-when
    source: docs
    context_ja: 設定のファイルの項目の表の `region` の行
    en: "[[Required]] when `storage` is `s3`. [[Ignored]] otherwise."
    ja: "storage が s3 のときは、必ず指定する。それ以外のときは、使われない。"
  - id: whether-to-include
    source: api_reference
    context_ja: プロジェクトの一覧を返す API の引数 `include_archived` の説明
    en: "[[Whether to include]] archived projects in the results. Defaults to `false`."
    ja: "アーカイブしたプロジェクトを、結果に含めるかどうか。指定しなければ false で、含めない。"
  - id: secret-used-to-sign
    source: docs
    context_ja: 環境変数の表の `SESSION_SECRET` の行
    en: "[[Used to sign]] session cookies. Must be at least 32 characters long."
    ja: "セッションの cookie の署名に使う。32 文字以上でなければならない。"
figures:
  - id: id-structure
    kind: sentence_diagram
    sentence: "The ID of the user who created the project."
    segments:
      - { text: "The ID", role: head, label_ja: "中心の名詞（この項目の値）" }
      - { text: "of the user", role: modifier, label_ja: "誰の" }
      - { text: "who created the project", role: modifier, label_ja: "どのユーザーか（第 10 章）" }
    caption_ja: "動詞が無く、全体で 1 つの名詞のかたまり。前に This field is を補うと文になる。"
exercises:
  - key: whether-to-skip-default
    type: choice
    source: api_reference
    context_ja: デプロイの関数 `deploy()` の引数 `skipConfirm` の説明
    prompt_ja: "この引数を指定せずに deploy() を呼ぶと、どうなりますか。"
    sentence: "Whether to skip the confirmation prompt. Defaults to `false`."
    choices:
      - "確認の問いかけは出ない"
      - "飛ばすかを、呼ぶ人に問う"
      - "確認の問いかけが出る"
      - "false が返り、問いかけは出ない"
    answer: 2
    hint_ja: "この節の「Whether to」の見出しの段落で、true と false がそれぞれ何をするかを確かめ、26-1 の Defaults to と合わせて読む。"
    explanation_ja: "Whether to skip ... は、This option sets を前に補うと「確認の問いかけを飛ばすかどうか（を決める）」（26-2）。true なら飛ばし、false なら飛ばさない。Defaults to false は「指定しなければ false」（26-1）なので、指定しないと飛ばさず、問いかけが出る。「問いかけは出ない」は、false を、問いかけを出すかどうかの値と読んだもの。false が打ち消すのは、to の後ろの skip（飛ばす）。「飛ばすかを、呼ぶ人に問う」は、Whether to ... を、読む人への問いと読んだもの。Whether to ... は、この引数（skipConfirm）の値が何を決めるかの説明で、問いかけではない。「false が返り」は、Defaults to を、Returns のように、返す値と読んだもの。"
    mistake_ja: "false を見て、問いかけを出さない、と読みやすい。Whether to skip の false は、skip（飛ばす）をしない、ということで、問いかけは出る。"
  - key: secret-used-to-verify
    type: choice
    source: docs
    context_ja: 環境変数の表の `WEBHOOK_SECRET` の行
    prompt_ja: "この説明の意味として正しいものはどれですか。"
    sentence: "Used to verify the signature of incoming webhooks. Rotate it if it leaks."
    choices:
      - "届いた Webhook の署名を確かめるのに使う。漏れたら、この値を入れ替える"
      - "以前は、届いた Webhook の署名を確かめるのに使っていた。漏れたら、この値を入れ替える"
      - "届いた Webhook の署名を確かめるのに使う。漏れたら、届いた Webhook を入れ替える"
      - "届いた Webhook の署名を確かめるのに使う。漏れると、この値がひとりでに入れ替わる"
    answer: 0
    hint_ja: "この節の「項目の説明の頭の Used to」の見出しの段落と、26-1 の、原形で始まる文の段落を見直す。it が 1 つの物か、複数の物かも確かめる。"
    explanation_ja: "Used to verify ... は、This value is used to verify ... の主語と be を省いた形で、「〜を確かめるのに使う」（26-2・6-3 の is used to + 動詞）。Rotate it if it leaks. は、環境変数の表の中の、-s の無い原形で始まる文で、入れ替えるのは読む人（4-1）。it は、1 つの物のこの値（WEBHOOK_SECRET）。「以前は、…使っていた」は、be の無い used to を、以前のことと読んだもの。This value is を補うと通り、昔の版と比べる話も無いので、今の使い道の説明。「届いた Webhook を入れ替える」は、it を webhooks と読んだもの。webhooks は複数で、ふつう it ではなく they・them で指す（19-1）。「ひとりでに入れ替わる」は、Rotate を、この値がすることと読んだもの。This value rotates it とすると、it（この値）をこの値が入れ替えることになり、通らない。入れ替えるのは読む人。"
    mistake_ja: "be 動詞が見えないので、used to を「以前は〜していた」と読みやすい。項目の説明の頭の Used to は、This value is を補って「〜するのに使う」と読めるかを先に試す。"
  - key: seat-count-required-when
    type: fill_blank
    source: api_reference
    context_ja: 契約の API の引数 `seat_count` の説明
    prompt_ja: "「plan が team のときは、必ず指定する。」という意味になるように、（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "____ (require) when `plan` is `team`."
    accepted: ["Required"]
    hint_ja: "この節の「形容詞・過去分詞だけの説明」の見出しの段落と表で、補う語と、過去分詞になる理由を見直す。"
    explanation_ja: "和文の「必ず指定する」は、この引数が求められる側のことなので、This parameter is required の主語と be を省いた過去分詞の Required（26-2）。-s の付いた Requires は「この引数が、〜を求める」で、後ろに何を求めるかの名詞が要る。原形の Require は、引数の説明では、読む人への命令と読まれやすい。"
    mistake_ja: "26-1 の、-s の付いた動詞で始まる説明につられて、Requires にしやすい。この引数が求められる側なら、be を省いた受け身の Required。"
  - key: max-retries-noun
    type: reorder
    source: api_reference
    context_ja: クライアントの設定の表の `max_retries` の行
    prompt_ja: "「失敗したリクエストをやり直す、最大の回数。」という意味になるように並べ替えてください。"
    tokens: ["times", "The", "retry", "maximum", "a", "of", "number", "to", "failed", "request."]
    answers:
      - ["The", "maximum", "number", "of", "times", "to", "retry", "a", "failed", "request."]
    hint_ja: "この節の「名詞のかたまりだけの説明」の図を見直し、中心の名詞から組む。"
    explanation_ja: "動詞の無い、名詞のかたまりだけの説明（26-2）。中心は The maximum number（最大の数）で、of times（回の）で何の数かを言い、to retry a failed request（失敗したリクエストをやり直す）が、その回数の説明（12-1 の名詞の後ろの to）。failed は、request の前の 1 語の過去分詞（9-1）。"
    mistake_ja: "説明の文は動詞から始める、と覚えていると、retry を文の頭に置きたくなる。語の中で大文字で始まるのは The だけなので、名詞のかたまりから組む。"
---

## 名詞のかたまりだけの説明：値が何か

レスポンスの項目や設定の表では、説明を動詞で始めず、名詞のかたまりだけで書くことが多い。前に `This field is` を補うと文になる。かたまりの中心は、後ろの飾り（of ...・to ...・who ...）を外した残りの名詞で、その項目の値が何かを言っている。

::figure{#id-structure}

::example{#created-by-id}

::example{#timeout-seconds}

`to wait` は、12-1 の名詞の後ろの to（〜する・〜するための）で、秒数の説明。この項目の値は秒数で、待つのは、この設定を使うクライアント。

動詞で始まる説明（26-1）と比べると、何を言っているかの違いが分かる。

| 説明 | 補う語と、言っていること |
| --- | --- |
| `The ID of the user.` | This field is：この項目の値は、ユーザーの ID |
| `Returns the ID of the user.` | This method：このメソッドを呼ぶと、ユーザーの ID が返る |
| `Sets the ID of the user.` | This method：このメソッドを呼ぶと、ユーザーの ID が決まる（書き換わる） |

## 形容詞・過去分詞だけの説明：どんな値か

`Optional.`・`Required.` のように、形容詞か過去分詞だけの説明もある。どれも前に `This field is` を補う（`This field is optional.`）。過去分詞なら、6-4 の be 動詞を省いた受動態のことが多い。

| 説明 | 読み方 |
| --- | --- |
| `Optional.` | 指定しなくてよい |
| `Required.` | 必ず指定する |
| `Read-only.` | 読めるが、書き換えられない |
| `Deprecated.` | 非推奨（今は使えるが、この先なくなることがある） |
| `Deprecated since 1.8.` | 1.8 から非推奨。補うと This field has been deprecated since 1.8.（20-2 の since） |

::example{#region-required-when}

`Required when ...` は、その条件のときは必ず指定する。`Ignored otherwise.` は、`It is ignored otherwise.` の主語と be を省いた形で、otherwise は「そうでなければ」（15-3）。storage が s3 でなければ、指定しても使われない。

:::note{tone="pitfall"}
`Required when ...` の文だけでは、条件の外のときにどうなるか（省いてよいのか、指定すると誤りになるのか）が分からないことが多い。続く文（`Ignored otherwise.`・`Optional otherwise.`）か、表のほかの欄で確かめる。
:::

## Whether to ── 「〜するかどうか」を決める値

true か false を取る項目は、`Whether to` + 動詞 で説明することが多い。18-2 で読んだ「〜するかどうか」で、前に `This option sets` を補うと文になる（この設定が、〜するかどうかを決める）。ふつう、true なら to の後ろの動作をし、false ならしない。

::example{#whether-to-include}

true ならアーカイブしたプロジェクトを含め、false なら含めない。指定しなければ false なので、含めない。`Whether to skip ...`・`Whether to disable ...` のように、to の後ろが「飛ばす」「無効にする」のときは、true にすると飛ばし、無効にする。true と false がどちらの動きになるかは、to の後ろの動詞で確かめる。

## 項目の説明の頭の Used to

6-3 で、be の無い `used to` + 原形 を「以前は〜していた」と読んだ。ただ、項目の説明の頭の `Used to` + 動詞 は、`This value is used to ...` の主語と be を省いた形のことが多く、「〜するのに使う」と読む。

::example{#secret-used-to-sign}

`This value is used to sign session cookies.` を補うと通る。2 つめの文の `Must be ...` も、同じ主語（この値）を省いた形。

:::note{tone="pitfall"}
項目の説明の頭でも、`Used to be required before v3.` のように、後ろに be が続き、昔の版（before v3・in v1）と比べる話なら、「v3 より前は必須だった」と、以前のことを言う used to。`This value is` を補って `This value is used to be required.` とすると、「必須になるのに使う」になり、説明として通らない。`This value is` を補って通るか、昔と今を比べる話かで見分ける。
:::
