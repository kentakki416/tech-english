---
key: present-perfect.past-or-perfect
title: 過去形と現在完了 ── 変更履歴を読み分ける
summary: 過去形は、過去のある時に起きたことだけを言い、今どうなっているかは言わない。現在完了は、起きたことが今につながっていることを言う。yesterday・ago・in 2024・when + 過去形の文 のように過去の時を 1 つに決める語があれば過去形。変更履歴と障害のお知らせでは、過去形の文から「どの版・いつ」を、現在完了の文から「今どうなっているか」を読む。
kind: read
minutes: 10
status: published
examples:
  - id: backup-did-not-run
    source: chat
    context_ja: 朝の確認の報告
    en: "The nightly backup [[did not run]] last night."
    ja: "夜間のバックアップは、昨夜は動かなかった。"
  - id: backup-has-not-run
    source: issue
    context_ja: 不具合の報告
    en: "The nightly backup [[has not run]] since Friday."
    ja: "夜間のバックアップは、金曜から一度も動いていない。"
  - id: bug-fixed-in-version
    source: issue
    context_ja: 不具合の報告への返事
    en: "This bug [[was fixed]] in v2.3.1. If you still see it, check your version."
    ja: "この不具合は v2.3.1 で直った。まだ起きるなら、使っている版を確かめてください。"
  - id: fixed-on-main
    source: issue
    context_ja: 不具合の報告への返事
    en: "This [[has been fixed]] on the main branch."
    ja: "これは main ブランチでは直っている。"
  - id: sync-deprecated-removed
    source: docs
    context_ja: 移行の手引き
    en: "The `sync` option [[was deprecated]] in v2 and [[removed]] in v3."
    ja: "`sync` オプションは、v2 で非推奨になり、v3 で消された。"
  - id: outage-resolved
    source: docs
    context_ja: 障害のお知らせ
    en: "For about 40 minutes this morning, some requests [[failed]] with a 503 error. The issue [[has been resolved]]."
    ja: "今朝、40 分ほどのあいだ、一部のリクエストが 503 エラーで失敗した。この問題は解決している。"
exercises:
  - key: export-failed-then-ran
    type: choice
    source: issue
    context_ja: 夜間のジョブの調べの報告
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "The nightly export failed on Tuesday. Since then, it has run without errors."
    choices:
      - "夜間のエクスポートは火曜から今まで、ずっと失敗し続けている"
      - "夜間のエクスポートは火曜まではエラーなく動いていたが、火曜に失敗した"
      - "夜間のエクスポートは火曜に失敗したが、それからは今までエラーなく動いている"
      - "夜間のエクスポートは火曜に失敗し、その後 1 回だけエラーなく動いた"
    answer: 2
    hint_ja: "「過去形は『その時』、現在完了は『今』」の表で、1 つめの文と 2 つめの文が、それぞれいつのことを言っているかを確かめる。"
    explanation_ja: "1 つめの文の failed on Tuesday は過去形で、火曜の 1 回のこと。2 つめの文の Since then（それから）は、火曜の失敗を起点にし、has run without errors（エラーなく動いている）は、その時から今までのこと。今はエラーなく動いている。「火曜から今まで、ずっと失敗し続けている」は、過去形の failed を、今まで続いていることと読んだもの。そう言うなら has been failing since Tuesday（20-2）になる。「火曜まではエラーなく動いていた」は、Since then（それから）を「それまで」と読み、時の向きを逆にしたもの。「その後 1 回だけ」は、has run を 1 回の出来事と読んだもの。この文は回数を言っておらず（once のような語は無い）、has run without errors は、火曜からの夜間の実行がエラーなく動いていることを言う。"
    mistake_ja: "1 つめの文の failed だけを読んで、今も失敗していると考えやすい。過去形は火曜のことだけを言い、今どうなっているかは、2 つめの文の現在完了（has run）が言っている。"
  - key: endpoint-deprecated-since
    type: choice
    source: docs
    context_ja: API の移行の手引き
    prompt_ja: "「`/v1/users` のエンドポイントは v2.4 から非推奨なので、新しいコードでは `/v2/users` を使ってください。」という意味になるように、空所に入るものを選んでください。"
    sentence: "The `/v1/users` endpoint ____ deprecated since v2.4, so new code should use `/v2/users`."
    choices: ["was", "has been", "will be", "is being"]
    answer: 1
    hint_ja: "「変更履歴と障害のお知らせ」の deprecated の表で、since + 版 と in + 版 が、それぞれどの形と組むかを確かめる。"
    explanation_ja: "since v2.4（v2.4 から）は起点で、v2.4 から今まで非推奨のままであることを言うので、現在完了の has been deprecated。今も非推奨なので、so の後ろで、新しいコードには `/v2/users` を使うように言っている。「was」は、was deprecated in v2.4（v2.4 で非推奨になった。その版での出来事）のように in + 版 と組む形で、今までの起点を言う since とは組まない。「will be」は「これから非推奨になる」で、和文の「v2.4 から非推奨」と合わない。「is being」は「（今）非推奨にされている途中」（6-2）で、since の起点から今までのことを言わない。"
    mistake_ja: "版の名前を見ると、その版で起きた 1 回のことと考えて was を選びやすい。was deprecated は in v2.4 と組む。since v2.4 なら、v2.4 から今までのことで has been deprecated。"
  - key: login-unavailable-since-update
    type: reorder
    source: issue
    context_ja: 不具合の報告
    prompt_ja: "「昨日の更新から、ログインのページが使えないままです。」という意味になるように並べ替えてください。"
    tokens: ["unavailable", "The", "since", "has", "update.", "page", "login", "been", "yesterday's"]
    answers:
      - ["The", "login", "page", "has", "been", "unavailable", "since", "yesterday's", "update."]
    hint_ja: "この節の「過去の時を決める語」の表の後ろの段落で、since の後ろの yesterday's が、本体の動詞の時を決めるかを確かめる。大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "骨組みは The login page has been unavailable（ログインのページは使えないままだ）で、has been + 形容詞 の、前から今まで続いている状態（20-2）。使えなくなった時点を since yesterday's update（昨日の更新から）で後ろに付ける。yesterday があっても、since の後ろの起点の中の語なので、本体は現在完了のまま。yesterday が本体の時を決める The login page was unavailable yesterday.（昨日は使えなかった）とは違い、今も使えない。"
    mistake_ja: "yesterday を見ると、6-2 の「yesterday と has been は一緒に使わない」を思い出し、並べるのをためらいやすい。yesterday's update は since の後ろの起点で、本体の動詞の時を決めてはいない。"
  - key: watch-flag-default-since
    type: choice
    source: docs
    context_ja: オプションの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The `--watch` flag was added in v1.4 and has been the default since v2.0."
    choices:
      - "`--watch` フラグは v1.4 で足され、v2.0 から今まで既定になっている"
      - "`--watch` フラグは v1.4 で足され、v2.0 で既定になったが、今も既定かは分からない"
      - "`--watch` フラグは v1.4 で足され、v2.0 まで既定だった"
      - "`--watch` フラグは v1.4 から既定になっていて、v2.0 で足された"
    answer: 0
    hint_ja: "「変更履歴と障害のお知らせ」の段落で、過去形の文が版の何を言い、現在完了の文が何を言うかを確かめる。since の後ろが起点であることも見る。"
    explanation_ja: "was added in v1.4 は過去形で、v1.4 の時に足されたこと。has been the default since v2.0 は現在完了で、v2.0 を起点に、今まで既定のままであること。今の版でも既定。「今も既定かは分からない」は、has been the default を、過去形の became the default（v2.0 で既定になった）と同じに読んだもの。現在完了なので、今も既定。「v2.0 まで既定だった」は、since（〜から）を until（〜まで）と読んだもの。「v1.4 から既定になっていて、v2.0 で足された」は、過去形の版と since の後ろの版を入れ替えたもの。"
    mistake_ja: "変更履歴の版の名前を見ると、どちらの文もその版で起きた 1 回のことと読みやすい。has been + since + 版 は、その版から今まで続いていること。"
---

## 過去形は「その時」、現在完了は「今」

過去形は、過去のある時に起きたことだけを言い、**今どうなっているかは言わない**。現在完了は、起きたことが **今につながっている** ことを言う（20-1・20-2）。

::example{#backup-did-not-run}

::example{#backup-has-not-run}

1 つめは、昨夜の 1 回が動かなかったという報告。その後に手で流し直して、今はもう取れているかもしれないし、この文からは分からない。2 つめは、金曜から今まで 1 回も動いておらず、今も止まったまま。すぐに直す必要があるのは 2 つめ。

| 書かれている形 | 言っていること |
| --- | --- |
| 過去形（`did not run`・`was fixed`） | 過去のある時に起きたこと。今どうなっているかは言わない |
| 現在完了（`has not run`・`has been fixed`） | 起きたことが今につながっている（今の状態・今までの回数） |

## 過去の時を決める語

6-2 で、yesterday と has been は一緒に使わない、と読んだ。過去の時を 1 つに決める語があれば、動詞は過去形になる。

| 時を表す語 | 動詞の形 |
| --- | --- |
| `yesterday`・`last night`・`last week`・`last month`・`two days ago`・`in 2024`・`when` + 過去形の文 | 過去形（その時に起きた） |
| `since`・`for`（今までの長さ）・`already`・`yet`・`just`・`so far`・`never` | 現在完了がふつう（今につながる） |

just・already・yet・never は、米国英語やチャットでは過去形とも使う（`I just pushed the fix.`・`Did you update it yet?`）。意味は現在完了のときとほぼ同じで、yesterday・ago のように過去形に決まる語とは違う。

ago は「今から〜前」で、過去の時点を決める。`this week`・`today` のように、まだ終わっていない期間なら現在完了とも組む（`has failed twice this week`）。

since の後ろに yesterday・last week があっても、それは起点の中の語で、本体の時は決めない。`The page has been unavailable since yesterday's update.` は「昨日の更新から今まで使えないまま」で、本体は現在完了。

:::note{tone="pitfall"}
`two hours ago` と `for two hours` を取り違えない。`The job failed two hours ago.` は「2 時間前に（1 回）落ちた」で、今どうかは分からない。`The job has been failing for two hours.` は「2 時間前から今まで落ち続けている」。for は過去形にも付き、`The job ran for two hours.` は「（その時）2 時間動いた」で、もう終わったこと。
:::

## 変更履歴と障害のお知らせ

変更履歴と移行の手引きは、版ごとに起きたことを過去形で書くことが多い。どの版で起きたかを、自分が使っている版と比べて読む。

::example{#bug-fixed-in-version}

直ったのは v2.3.1 の時点。v2.3.1 より前の版を使っていれば、まだ起きることがある。2 つめの文が、その確かめ方を言っている。

::example{#fixed-on-main}

現在完了なので、今の main ブランチでは直っている。ただし、リリースされたかどうかは言っていない（20-1 の `has been merged but has not yet been released`）。

版の名前は、yesterday・ago のように過去形に決まる語ではない。`fixed in v2.3.1` は、過去形（`was fixed`。v2.3.1 で直した、という出来事）でも、現在完了（`has been fixed in v2.3.1`。v2.3.1 で直っている）でも書く。どちらでも、v2.3.1 以降の版なら直っている、と読む。

::example{#sync-deprecated-removed}

v2 で非推奨になり、v3 で消された。版ごとの出来事を過去形で並べている。v2 から v3 に上げるときは、sync を設定から外す。

deprecated（非推奨）は、動詞の形で言っていることが変わる（6-2）。

| 書かれている形 | 読み方 |
| --- | --- |
| `This endpoint is deprecated.` | 今、非推奨である（今の状態の告知） |
| `This endpoint has been deprecated since v2.` | v2 から今まで、非推奨のまま |
| `This endpoint was deprecated in v2.` | v2 で非推奨になった（その版での出来事） |

6-4 の `Fixed ...`・`Added ...` も、その版でしたことを書く過去形（`We fixed ...` の We を省いた形）。その版のリリースノートでは、`We have removed the sync option.` のように、この版でしたことを現在完了で書くこともある。読み方は「この版で消した。今は無い」。

::example{#outage-resolved}

障害のお知らせは、起きたことの経過（いつからいつまで、何が起きたか）を過去形で、今の状態を現在完了で書く。For about 40 minutes は過去形に付いた長さで、もう終わったこと。読む人が知りたい「今はどうか」は、現在完了の has been resolved に書いてある。
