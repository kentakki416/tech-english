---
key: prepositions.practice
title: 練習：技術文書の決まった前置詞
summary: on failure（失敗したときに）、in case of（〜の場合は）、out of memory（メモリが足りない）、up to date（最新の）、up to（最大〜まで）のように、前置詞を含む決まった言い方をまとめて練習する。
kind: practice
minutes: 10
status: published
examples:
  - id: retried-on-failure
    source: api_reference
    en: "If `retry` is true, the job is retried [[on failure]]."
    ja: "`retry` が true なら、ジョブは失敗したときにやり直される。"
  - id: called-on-success
    source: api_reference
    en: "This callback is called [[on success]] with the parsed response."
    ja: "このコールバックは成功したときに、解析済みのレスポンスを受け取って呼ばれる。"
  - id: ran-out-of-memory
    source: error_message
    en: "Error: The worker ran [[out of memory]] while processing the image."
    ja: "エラー：画像を処理している間に、ワーカーのメモリが足りなくなった。"
  - id: lockfile-up-to-date
    source: docs
    context_ja: 開発に加わる人向けの手順書
    en: "Make sure the lock file is [[up to date]] before you open a pull request."
    ja: "プルリクエストを出す前に、ロックファイルが最新になっていることを確かめてください。"
  - id: returns-up-to
    source: api_reference
    en: "Each page contains [[up to]] 100 items."
    ja: "1 ページには最大 100 件が入る。"
  - id: instead-of-null
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Could we return an empty array [[instead of]] `null` here?"
    ja: "ここでは `null` の代わりに、空の配列を返せませんか。"
exercises:
  - key: up-to-50
    type: choice
    source: api_reference
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The API returns up to 50 results per request."
    choices:
      - "1 回のリクエストで、ちょうど 50 件を返す"
      - "1 回のリクエストで、最大 50 件を返す"
      - "1 回のリクエストで、少なくとも 50 件を返す"
      - "50 回リクエストした後に、結果を返す"
    answer: 1
    hint_ja: "`up to` の後ろが `date` か数かを先に見る。この節の最後の「気をつけること」で、その場合の読み方を確かめる。"
    explanation_ja: "up to + 数は「最大〜まで」。50 件より少ないこともある。「ちょうど 50 件」は exactly 50、「少なくとも 50 件」は at least 50 の意味。per request は「1 回のリクエストごとに」。"
    mistake_ja: "up to を「〜まで達する」と考えて、いつも 50 件返ると読みやすい。up to は上限を表すだけで、それより少ない場合も含む。"
  - key: job-on-failure
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The job is retried automatically ____ failure."
    choices: ["at", "in", "by", "on"]
    answer: 3
    hint_ja: "`failure`（失敗）が、時刻のような 1 点か、起きる出来事かを考える。この節の最初の見出しの表で、出来事を表す名詞の前に付く前置詞を確かめる。"
    explanation_ja: "on + 出来事を表す名詞で「〜のとき（〜が起きたら）」。on failure は「失敗したときに」。onClick・onError のような、イベントの処理の名前と同じ考え方。「失敗したときに」の意味では on failure がふつうで、at・in・by を使った形はほとんど見かけない。"
    mistake_ja: "「失敗のときに」の「とき」を時の 1 点と考えて at を選びやすい。出来事が起きたときの「〜のとき」は on。"
  - key: out-of-date
    type: choice
    source: cli
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Your local copy is ____ date. Run `git pull` to get the latest changes."
    choices: ["out of", "up to", "behind", "over"]
    answer: 0
    hint_ja: "後ろの文の `git pull` で何をしようとしているかから、手元のコピーが最新か古いかを先に決める。「そのほかの決まった言い方」の表で、`date` の前に付く言い方を見比べる。"
    explanation_ja: "後ろの文で「最新の変更を取ってくるために git pull を実行する」と言っているので、手元のコピーは古い。out of date は「古くなった・最新でない」。up to date は反対の「最新の」で、後ろの文と合わない。behind は Your branch is behind 'origin/main'（origin/main より遅れている）のように、何より遅れているかを後ろに置く語で、date とは組まない。over date という言い方も無い。"
    mistake_ja: "date の前の言い方として up to date の方をよく見るので、そちらを選びやすい。前後の文から、最新か古いかを決める。"
  - key: in-case-of-error
    type: reorder
    source: docs
    prompt_ja: "「エラーの場合は、ジョブをやり直してください。」という意味になるように並べ替えてください。"
    tokens: ["retry", "case", "error,", "In", "the", "of", "an", "job"]
    answers:
      - ["In", "case", "of", "an", "error,", "retry", "the", "job"]
    hint_ja: "カンマの付いた語までを「エラーの場合は」のかたまりにし、その後ろに命令の文を続ける。「そのほかの決まった言い方」の表で、「〜の場合は」に当たる 3 語の順を確かめる。"
    explanation_ja: "in case of ~ は「〜の場合は」。In case of an error, で条件を先に言い、カンマの後ろに命令の文 retry the job（ジョブをやり直す）を続ける。"
    mistake_ja: "in case of の of を落としたり、case と of の順を崩したりしやすい。in case of は 3 語で 1 つのかたまり。"
  - key: return-instead-of
    type: fill_blank
    source: code_review
    prompt_ja: "「結果が無いときは、`null` の代わりに空のリストを返す」という意味になるように、空所に 1 語入れてください。"
    sentence: "Return an empty list ____ of `null` when there are no results."
    accepted: ["instead"]
    hint_ja: "空所の後ろに `of` があることに注目する。「そのほかの決まった言い方」の表で、of と組んで「〜の代わりに」になる語を探す。"
    explanation_ja: "instead of ~ は「〜の代わりに」。instead of null は「null の代わりに」。空所の後ろに of があるので、入るのは instead。"
    mistake_ja: "日本語の「代わりに」から rather を入れたくなるが、rather of とは言わない。「〜の代わりに」は instead of で覚える。"
---

## 「〜のとき」の on

`on` + 出来事を表す名詞で「〜のとき（〜が起きたら）」を表す。イベントの処理の名前（`onClick`、`onError`）と同じ考え方。

| 言い方 | 意味 |
| --- | --- |
| `on error` / `on failure` | エラーのとき・失敗したとき |
| `on success` | 成功したとき |
| `on exit` | 終了するとき |

::example{#retried-on-failure}

::example{#called-on-success}

## そのほかの決まった言い方

| 言い方 | 意味 | 例 |
| --- | --- | --- |
| `in case of ~` | 〜の場合は | `in case of an error` |
| `out of ~` | 〜が尽きて | `out of memory`、`out of disk space` |
| `out of date` | 古くなった | `The docs are out of date.` |
| `up to date` | 最新の | `Keep your dependencies up to date.` |
| `up to ~` | 最大〜まで | `up to 100 items` |
| `instead of ~` | 〜の代わりに | `instead of null` |

::example{#ran-out-of-memory}

::example{#lockfile-up-to-date}

::example{#returns-up-to}

::example{#instead-of-null}

:::note{tone="pitfall"}
`up to date`（最新の）と `up to 100`（最大 100 まで）は、同じ `up to` でも意味が違う。後ろが `date` なら「最新」、数なら「上限」と読む。`up to date` が名詞の前に来るときは、`an up-to-date list` のようにハイフンでつなぐことが多い。
:::
