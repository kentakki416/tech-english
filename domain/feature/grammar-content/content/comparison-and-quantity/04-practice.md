---
key: comparison-and-quantity.practice
title: 練習：数の境と、比べる相手を読む
summary: 数の文は、上限か下限か、その数を含むか、何と比べて何が何倍か、の順に読む。at least・at most・no more than・or later はその数を含み、more than・less than・fewer than は含まない。up to も、ふつうはその数を含むと読むが、端が大事な所は文書で確かめる。比べる文は than・as の後ろの相手を、倍の文は元の値を先に決める。
kind: practice
minutes: 10
status: published
examples:
  - id: rate-limit-per-minute
    source: api_reference
    context_ja: レート制限の説明
    en: "Each API key can make [[up to 100]] requests per minute. Requests [[over this limit]] get a `429` response."
    ja: "API キー 1 つにつき、1 分に 100 回までリクエストを送れる。この上限を超えたリクエストには `429` が返る。"
  - id: security-reply-within
    source: docs
    context_ja: セキュリティの報告の受け付けの案内
    en: "We reply to security reports [[within two business days]]."
    ja: "セキュリティの報告には、2 営業日以内に返事をする。"
  - id: migrate-no-later-than
    source: changelog
    context_ja: 古い API の終わりのお知らせ
    en: "Move to the v2 API [[no later than]] March 31. After that date, v1 requests will fail."
    ja: "遅くとも 3 月 31 日までに、v2 の API に移ってください。その日を過ぎると、v1 のリクエストは失敗します。"
  - id: cache-cut-more-than-half
    source: pull_request
    context_ja: キャッシュを足した PR の説明
    en: "The new cache cut database reads [[by more than half]]."
    ja: "新しいキャッシュで、データベースの読み込みが半分を超えて減った。"
exercises:
  - key: sdk-python-or-later
    type: choice
    source: docs
    context_ja: SDK の README の「必要なもの」
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The SDK supports Python 3.9 or later. Versions earlier than 3.9 may work but are not tested."
    choices:
      - "3.9 は確かめられておらず、対応しているのは 3.10 から"
      - "3.9 には対応していて、3.8 は動くこともあるが、確かめられていない"
      - "3.9 には対応していて、3.8 では動かないことが確かめられている"
      - "3.9 には対応していて、3.10 からは動くこともあるが、確かめられていない"
    answer: 1
    hint_ja: "「数の境と、比べる相手の物差し」の表で、版の境の行を見直す。"
    explanation_ja: "3.9 or later は「3.9 以降」で、3.9 を含む。earlier than 3.9 は「3.9 より前の版」で、3.9 を含まない（3.8 など）。may work but are not tested は「動くかもしれないが、確かめていない」で、3.8 は対応の外。「3.10 から」は、or later を「3.9 より後」と読み、3.9 を外したもの。「3.8 では動かないことが確かめられている」は、not tested（確かめていない）を、動かないと確かめた、と読んだもの。may work は「動くかもしれない」（5-3）。「3.10 からは…確かめられていない」は、earlier（より前）を later と読み、向きを逆にしたもの。"
    mistake_ja: "or later を「3.9 より後」と訳して、3.9 を外しやすい。or later は「それ以降」で、3.9 そのものも入る。"
  - key: merge-no-later-than-friday
    type: fill_blank
    source: chat
    context_ja: リリースの準備の知らせ
    prompt_ja: "「変更は、遅くとも金曜までにリリースのブランチにマージしてください。土曜にはブランチを凍結します。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "Merge your changes into the release branch no ____ than Friday. The branch is frozen on Saturday."
    accepted: ["later"]
    hint_ja: "「数の境と、比べる相手の物差し」の表で、期限の行を見直す。"
    explanation_ja: "no later than Friday は「金曜より遅くならずに」、つまり「遅くとも金曜までに」で、金曜も入る。土曜に凍結するので、金曜のうちにマージすれば間に合う。earlier を入れた no earlier than Friday は「早くても金曜から」で、金曜より前にはマージしない、という逆の向きになる。more は no more than（〜を超えない）の形で、数・量の前に置き、Friday のような日の前にはふつう置かない。"
    mistake_ja: "later と earlier の向きを取り違えやすい。no later than は「それより遅くならない」で「遅くとも〜までに」、no earlier than は「それより早くならない」で「早くても〜から」。"
  - key: queue-less-likely-not-as-fast
    type: choice
    source: pull_request
    context_ja: キューを替える PR の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The new queue is less likely to drop messages than the old one, but it is not as fast."
    choices:
      - "新しいキューは古いものよりメッセージを落としやすく、古いものほど速くない"
      - "新しいキューは古いものよりメッセージを落としにくく、古いものと同じくらい速い"
      - "古いキューは新しいものよりメッセージを落としにくいが、新しいものほど速くない"
      - "新しいキューは古いものよりメッセージを落としにくいが、古いものほど速くない"
    answer: 3
    hint_ja: "「手順」の 3 を見直し、but の後ろの not as fast に省かれた語を、前のかたまりから戻す。"
    explanation_ja: "less likely to drop messages than the old one は「古いものより、メッセージを落とす見込みが少ない」、つまり落としにくい。less ... than なので、than の後ろの古いキューのほうが落としやすい。but の後ろの not as fast は、as the old one を省いた形で「古いものほど速くない」。新しいキューは、落としにくい代わりに遅い。「落としやすく」は、less を more と読んだもの。「同じくらい速い」は、not を読み落として、as fast（as the old one）を「同じくらい速い」と読んだもの。「古いキューは…落としにくい」は、主語と than の後ろを入れ替えて、どちらが上かを逆にしたもの。"
    mistake_ja: "less likely を「落としやすい」と読みやすい。less は more の逆で、less likely to drop は「落とす見込みが少ない」、つまり落としにくい。"
  - key: job-no-more-than-15-minutes
    type: reorder
    source: docs
    context_ja: バッチのジョブの制限の説明
    prompt_ja: "「1 つのジョブが動ける時間は、15 分までです。」という意味になるように並べ替えてください。"
    tokens: ["for", "A", "more", "run", "job", "15", "single", "no", "can", "than", "minutes."]
    answers:
      - ["A", "single", "job", "can", "run", "for", "no", "more", "than", "15", "minutes."]
    hint_ja: "「数の境と、比べる相手の物差し」の表で、上限の行を見直す。大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "主語 A single job（1 つのジョブ）の後ろに can run（動ける）を置き、for + 長さ で、どれだけの間かを続ける。長さの no more than 15 minutes は「15 分を超えない」で、15 分を含む上限（24-2）。no more than は 3 語をこの順で数の前に置く。ピリオドの付いた minutes. が文の終わり。15 分までは動けて、15 分を超えて動くことはできない、と読む。"
    mistake_ja: "no more than の 3 語をばらして、more を 15 の後ろに置きやすい。no more than は、3 語をこの順でまとめて、数の前に置く。"
  - key: report-query-up-to-4x
    type: choice
    source: pull_request
    context_ja: インデックスを足した PR の説明
    prompt_ja: "ふだん 8 秒かかるレポートのクエリについて、この文から言えるものはどれですか。"
    sentence: "With the new index, the report query runs up to 4x faster. On small tables, you may not see any difference."
    choices:
      - "いちばん速くなって 2 秒ほどで、小さな表では変わらないこともある"
      - "どの表でも、2 秒ほどで終わるようになる"
      - "いちばん遅くなって 32 秒ほどで、小さな表では変わらないこともある"
      - "8 秒から 4 秒だけ短くなって、4 秒ほどになる"
    answer: 0
    hint_ja: "「手順」の 1 と 4 を見直し、4x の前の語と、2 つめの文も見る。"
    explanation_ja: "4x faster は、ふつう速さが 4 倍（かかる時間が 4 分の 1）と読む。8 秒の 4 分の 1 で 2 秒ほど。up to が付いているので、4 倍は上限（24-2）で、いちばん速くなったときの値。2 つめの文の may not see any difference は「違いが見えないかもしれない」で、小さな表では速くならないこともある。「どの表でも、2 秒ほど」は、up to と 2 つめの文を読み落とし、いつも 4 倍と読んだもの。「32 秒ほど」は、4x faster を、時間が 4 倍（4x as long）と読んだもの。「4 秒だけ短く」は、4x（4 倍）を 4 秒の差と読んだもの。"
    mistake_ja: "up to を読み落として、いつも 4 倍速くなると読みやすい。up to は上限で、4 倍はいちばん速くなったとき。小さな表では、違いが見えないこともある。"
---

## 数の境と、比べる相手の物差し

| 書かれている形 | 読み方 |
| --- | --- |
| 比較級 + `than X` | X より〜（24-1） |
| `not as` ... `as X` / `less` ... `than X` | X のほうが上（24-1） |
| `at least` / `a minimum of` / `or more` | その数以上（その数を含む。24-2） |
| `at most` / `a maximum of` / `no more than` | その数以下（その数を含む。24-2） |
| `no fewer than` / `no less than` | その数以上（その数を含む。no が付いて向きが逆になる。24-2） |
| `up to` | 最大その数まで（ふつうは含むと読む。端は文書で確かめる。24-2） |
| `more than` | その数より多い（その数を含まない。24-2） |
| `less than` / `fewer than` | その数未満（その数を含まない。24-2） |
| `over` / `under` | その数を超える・その数より下（ふつう、その数を含まない。24-2） |
| 版 + `or later` / `earlier than` + 版 | その版以降（含む）・その版より前（含まない。24-2） |
| `no later than` + 日・`within` + 長さ | 遅くともその日までに・その長さ以内（その日・その長さも入る。24-2） |
| 倍数 + `as` ... `as X` / 倍数 + 比較級 + `than X` / 倍数 + `the` + 名詞 + `of X` | X の〜倍（比較級の形は、読み方が揺れることがある。24-3） |
| `30% less` / `20% more` ... `than X` | X より 30% 少ない・20% 多い（24-3） |
| `by 30%` / `to 30%` | 30% だけ変わる・30% になる（7-2） |

## 手順：数の境と、比べる相手を読む

1. 数の前後の語を見て、上限（up to・at most・no more than・less than・fewer than）か、下限（at least・or more・no fewer than・more than・or later）かを決める。no・not が付くと向きが逆になるので、more・fewer の語だけで決めない
2. その数を含むかを決める。at least・at most・no more than・no fewer than・or later は含み、more than・less than・fewer than は含まない。up to は、ふつう含むと読むが、端がちょうどの値で問題になる所は、文書のほかの所や実際の値で確かめる
3. 比べる文なら、than・as の後ろに省かれた語を前から戻して、比べる相手を決め、どちらが上かを決める。not as ... as と less ... than は、後ろの相手のほうが上
4. 倍・割合なら、倍数の後ろの語（fast・long・many・size）で何が何倍かを決め、元の値（as・than・of の後ろ）から計算する。up to が付いていれば、その倍は上限

::example{#rate-limit-per-minute}

up to 100 は上限で、ふつうは 100 を含むと読む（24-2）。この文では、2 つめの文が over this limit（この上限を超えた）リクエストに `429` を返すと言うので、1 分の 100 回目までは通り、101 回目から `429` が返る、と端まで決まる。

::example{#security-reply-within}

within two business days は「2 営業日以内」で、2 営業日目も入る。報告した日から 2 営業日のうちに、返事が来る。

::example{#migrate-no-later-than}

no later than March 31 は、3 月 31 日も入る。その日に移っても間に合い、After that date（その日より後）の 4 月 1 日から、v1 のリクエストが失敗する。

::example{#cache-cut-more-than-half}

by は減った量（差。7-2）を言い、more than half は「半分より多く」で、半分ちょうどは含まない。減った量が半分より多いので、残った読み込みは、前の半分より少ない。
