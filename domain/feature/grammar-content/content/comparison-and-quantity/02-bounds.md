---
key: comparison-and-quantity.bounds
title: at least と more than ── その数を含むか
summary: 数の上限と下限は、その数そのものが入るかで読み分ける。at least 3・3 or more（3 以上）、at most 100・no more than 100（100 以下）、Node.js 20 or later（20 以降）は、その数を含む。more than 3（3 より多い）・less than 10 と fewer than 10（10 未満）は、その数を含まない。no・not が付くと向きが逆になり、no fewer than 8 は 8 以上。up to 100 は、ふつう 100 を含むと読むが、端を言い切る語ではない。
kind: read
minutes: 10
status: published
examples:
  - id: at-least-two-approvals
    source: docs
    context_ja: リポジトリの運用の決まり
    en: "Each pull request needs [[at least two]] approvals before it can be merged."
    ja: "どの PR も、マージする前に 2 つ以上の承認が要る。"
  - id: more-than-three-failures
    source: docs
    context_ja: ジョブのキューの説明
    en: "If a job fails [[more than three times]], it is moved to the dead-letter queue."
    ja: "ジョブが 3 回を超えて失敗すると、デッドレターキュー（処理できなかったジョブの置き場）に移される。"
  - id: no-more-than-100-items
    source: api_reference
    context_ja: 一括で登録する API の説明
    en: "Each batch can contain [[no more than 100]] items."
    ja: "1 つのバッチには、100 件までしか入れられない。"
  - id: fewer-than-ten-rows
    source: log
    context_ja: 取り込みのジョブのログ
    en: "Skipping import: the file has [[fewer than 10]] rows."
    ja: "取り込みを飛ばす：ファイルの行が 10 行未満。"
  - id: node-20-or-later
    source: docs
    context_ja: パッケージの README の「必要なもの」
    en: "This package requires Node.js 20 [[or later]]."
    ja: "このパッケージには、Node.js 20 以降が要る。"
  - id: limit-between-inclusive
    source: api_reference
    context_ja: 一覧の API の引数の説明
    en: "`limit` must be an integer [[between 1 and 100, inclusive]]."
    ja: "`limit` は、1 から 100 まで（両端を含む）の整数でなければならない。"
exercises:
  - key: page-size-bounds
    type: choice
    source: error_message
    prompt_ja: "このエラーのとおりに直すとき、使える page_size の値はどれですか。"
    sentence: "Error: page_size must be at least 10 and less than 100."
    choices:
      - "10 から 100 まで"
      - "11 から 99 まで"
      - "11 から 100 まで"
      - "10 から 99 まで"
    answer: 3
    hint_ja: "この節の最初の表で、at least と less than の行を見直す。"
    explanation_ja: "at least 10 は「10 以上」で、10 を含む。less than 100 は「100 未満」で、100 を含まない。合わせて、使えるのは 10 から 99 まで。「10 から 100 まで」は、less than 100 を「100 以下」と読み、100 を入れたもの。「11 から 99 まで」は、at least 10 を「10 より多い」と読み、10 を外したもの。「11 から 100 まで」は、2 つの境の、含む・含まないを、どちらも逆にしたもの。"
    mistake_ja: "less than 100 を「100 以下」と訳して、100 を入れやすい。less than はその数を含まず、「100 未満」。100 は使えない。"
  - key: batch-no-more-than-50
    type: choice
    source: api_reference
    context_ja: ID で一括して取る API の説明
    prompt_ja: "ID が 50 個ちょうどの一覧を送るとき、正しいものはどれですか。"
    sentence: "Each request can include no more than 50 IDs. Split longer lists into several requests."
    choices:
      - "50 個未満しか入れられないので、2 回のリクエストに分ける"
      - "50 個までは入れられるので、1 回のリクエストで送れる"
      - "50 個より多く入れなければならないので、このままでは送れない"
      - "50 個の一覧も長い一覧に入るので、いくつかのリクエストに分ける"
    answer: 1
    hint_ja: "この節の最初の表と、その後ろの「気をつけること」を見直す。2 つめの文の動詞の形も見る。"
    explanation_ja: "no more than 50 は「50 より多くない」、つまり「50 以下」で、50 を含む。50 個ちょうどなら 1 回のリクエストに入れられる。2 つめの文の Split は命令の形（4 章）で、longer lists（than 50 IDs を省いた形。50 個より長い一覧）を送る人が、自分で分けることを言っている。「50 個未満しか入れられない」は、no more than を less than（未満）と読んだもの。「50 個より多く入れなければならない」は、no を読み落として、more than 50 と読んだもの。「50 個の一覧も長い一覧に入る」は、longer lists を「長い一覧」と読み、than の後ろが省かれていること（50 個より長い）を読み落としたもの。"
    mistake_ja: "no と than に挟まれて、no more than 50 を「50 未満」と読みやすい。no more than 50 は「50 を超えない」で、50 ちょうどは入る。"
  - key: password-no-fewer-than
    type: fill_blank
    source: docs
    context_ja: アカウントの設定の説明
    prompt_ja: "「パスワードは、12 文字以上にしてください。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "Passwords must contain no ____ than 12 characters."
    accepted: ["fewer", "less"]
    hint_ja: "この節の最初の表と、そのすぐ後ろの段落で、no が付く形を見直す。"
    explanation_ja: "no fewer than 12 は「12 より少なくない」、つまり「12 以上」で、12 を含む下限。fewer は「より少ない」だが、前に no が付いて向きが逆になる。less を入れた no less than 12 も、文書でよく見る同じ意味の形（characters は数えられる名詞なので、fewer を使うことが多い）。more を入れた no more than 12 は「12 以下」の上限で、12 文字より長いパスワードが使えないことになり、和文と逆になる。"
    mistake_ja: "和文の「以上」から more を入れやすい。no more than は上限（〜以下）。この文のように no ____ than の形で「〜以上」と言うときは、no fewer than（no less than）。"
  - key: fewer-than-two-approvals
    type: reorder
    source: docs
    context_ja: リポジトリの運用の決まり
    prompt_ja: "「承認が 2 つ未満の PR は、マージできません。」という意味になるように並べ替えてください。"
    tokens: ["than", "Pull", "merged.", "requests", "fewer", "two", "approvals", "with", "cannot", "be"]
    answers:
      - ["Pull", "requests", "with", "fewer", "than", "two", "approvals", "cannot", "be", "merged."]
    hint_ja: "「less と fewer」の見出しを見直す。大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "主語は Pull requests with fewer than two approvals（承認が 2 つ未満の PR）。with のかたまりが、後ろから Pull requests を説明する。fewer than two は「2 つ未満」で、2 を含まない（承認が 0 か 1）。approvals は数えられる名詞の複数なので、fewer を使うことが多い。文の動詞は cannot be merged（マージできない）。ピリオドの付いた merged. が文の終わり。承認が 2 つある PR は、この決まりではマージを止められない。"
    mistake_ja: "和文の「2 つ未満」の語順につられて、two を fewer than の前に置きやすい。fewer than は数の前に置き、fewer than two approvals の順にする。"
---

## その数を含むか

5-2 で at least 12 を「12 以上」、7-4 で up to 50 を「最大 50 まで」と読んだ。制限や条件の数を読むときは、**その数そのものが入るか** を決める。日本語の「以上」「以下」はその数を含み、「より多い」「未満」は含まない。

| 書かれている形 | 読み方 |
| --- | --- |
| `at least 3` / `a minimum of 3` / `3 or more` | 3 以上（3 を含む） |
| `at most 100` / `a maximum of 100` / `no more than 100` / `not more than 100` | 100 以下（100 を含む） |
| `no fewer than 8` / `no less than 8` / `not less than 8` | 8 以上（8 を含む） |
| `up to 100` | 最大 100（ふつうは 100 を含むと読む。下の「up to の端」） |
| `more than 3` | 3 より多い（3 を含まない。回数・件数なら 4 から） |
| `less than 10` / `fewer than 10` | 10 未満（10 を含まない。回数・件数なら 9 まで） |
| `over 3` / `above 3`・`under 10` / `below 10` | 3 より上・10 より下（ふつう、その数を含まない） |
| `must not exceed 5 MB` | 5 MB を超えない（5 MB ちょうどは入る） |

上限か下限かは、more・less・fewer の語と、その前の no・not を合わせて決める。no・not が付くと向きが逆になり、no more than 100 は上限（100 以下）、no fewer than 8 は下限（8 以上）になる。

::example{#at-least-two-approvals}

at least は下限で、その数を含む。承認が 2 つちょうどでも、この決まりは満たす。

::example{#more-than-three-failures}

more than three times は「3 回より多く」。3 回目の失敗ではまだ移されず、4 回目の失敗で移される。

::example{#no-more-than-100-items}

no more than 100 は「100 より多くない」で、100 件は入り、101 件は入らない。at most 100 と同じ上限。

:::note{tone="pitfall"}
more than 3 を「3 以上」と訳すと、3 が入ってしまう。more than・less than は、その数を含まない。逆に no more than は、no と than に挟まれて「未満」と読みやすいが、「〜より多くない」で、その数を含む。`It takes no more than a minute.`（たった 1 分で済む）のように、少なさを強めて言うこともある。
:::

## up to の端

up to 100 は「最大 100 まで」（7-4）で、数の上限なら、ふつうは 100 を含むと読む。ただ、at most・no more than と違って、端を言い切る語ではない。日付や版（`up to Friday`・`up to version 3`）では、その日・その版が入るかが、文書によって違う。端まで入ることをはっきり言うときは、`up to and including 2.3`（2.3 を含む）のように書く。端がちょうどの値で問題になる所は、こうした文言か、実際の値で確かめる。

## less と fewer

::example{#fewer-than-ten-rows}

fewer は数えられる名詞の複数（rows・requests・files）に、less は数えない名詞（memory・disk space）と、時間・大きさの量（less than 5 minutes・less than 1 GB）に使うことが多い。画面の短い文や話し言葉では、less than 10 items とも書く。どちらも「より少ない」で、その数を含まない。このログなら、ファイルが 10 行ちょうどのときは飛ばさない。

## 版と日時の境

版と日時でも、その版・その日が入るかを決める。

| 書かれている形 | 読み方 |
| --- | --- |
| `20 or later` / `20 and above` | 20 以降（20 を含み、それより新しい版） |
| `earlier than 3.0` / `before 3.0` / `prior to 3.0` | 3.0 より前の版（3.0 は含まない） |
| `no later than Friday` | 遅くとも金曜までに（金曜も入る。7-2 の `by Friday` と同じ境） |
| `before Friday` | 金曜より前に（ふつう、金曜は入らない） |
| `within 24 hours` | 24 時間以内（`in 24 hours` は、ふつう 24 時間後〈7-1〉。問い合わせの窓口の文面では「以内に」の意味のこともある） |

::example{#node-20-or-later}

or later は「それ以降」で、Node.js 20 そのものも入る。20 で動かしてよく、19 は要る版に足りない。

::example{#limit-between-inclusive}

between 1 and 100 だけでは、両端（1 と 100）を含むかがはっきりしないことがある。API リファレンスには、範囲の後ろにまとめて、inclusive（両端を含む）か exclusive（ふつう両端を含まない）を添えてあることがある。プログラムの範囲では、`from 0 (inclusive) to 60 (exclusive)` のように端ごとに付け、始まりは含み、終わりは含まない形も多いので、exclusive がどの端に付いているかを見る。添えていないときは、端を含むかを、文書のほかの所や実際の値で確かめる。この文は inclusive なので、1 も 100 も使える。
