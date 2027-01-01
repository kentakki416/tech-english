---
key: progressive-and-future.practice
title: 練習：今の途中か、これからの予定かを読む
summary: 進行形なら、後ろの時の語が動作の起きる時を言うか、決めて行う動作かを見て、今の途中か、決まった予定かを考える。will・be going to・is scheduled to なら、時の語を手がかりにいつ変わるかを読み、それまでは今のままと読む。has been deployed のような has been + 過去分詞（第 20 章）なら、もう済んでいることが多い。リリースノートの予告と障害のお知らせを、文ごとに分けて読む。
kind: practice
minutes: 9
status: published
examples:
  - id: deprecated-still-works-v4
    source: changelog
    context_ja: v4 のリリースノート
    en: "The `v1` endpoints [[are deprecated]] and [[will be removed]] in v5. They [[still work]] in v4, but every call logs a warning."
    ja: "v1 のエンドポイントは非推奨で、v5 で消される。v4 ではまだ動くが、呼ぶたびに警告がログに出る。"
  - id: status-found-deploying
    source: docs
    context_ja: 障害のお知らせの続報
    en: "We [[have found]] the cause, and a fix [[is being deployed]]. We [[will post]] another update in 30 minutes."
    ja: "原因は見つかっていて、修正をデプロイしている途中です。30 分後に、次のお知らせを出します。"
  - id: release-scheduled-still-waiting
    source: chat
    context_ja: リリースの相談
    en: "The release [[is scheduled for]] Thursday, but we [[are still waiting]] on the security review."
    ja: "リリースは木曜に予定されているが、まだセキュリティのレビューを待っている。"
  - id: query-going-to-get-slow
    source: code_review
    context_ja: PR のレビューのコメント
    en: "This query [[is going to]] get slow once the `events` table has millions of rows."
    ja: "events テーブルが何百万行にもなると、このクエリは遅くなる。"
exercises:
  - key: node-support-notice
    type: choice
    source: changelog
    context_ja: v3.2 のリリースノート
    prompt_ja: "このお知らせから分かることとして正しいものはどれですか。"
    sentence: "v3.2 is the last release that supports Node.js 18. Starting with v4.0, the CLI will require Node.js 20 or later. We are going to publish a migration guide next week."
    choices:
      - "v3.2 から、もう Node.js 20 以上が要る。移行の手引きは、来週出る"
      - "v3.2 は Node.js 18 で動き、v4.0 からは 20 以上が要る。移行の手引きは、来週出る"
      - "v3.2 は Node.js 18 で動き、v4.0 からは 20 以上が要る。移行の手引きは、今出している途中だ"
      - "v3.2 は Node.js 18 で動くが、v4.0 で 20 以上が要るかは、まだ決まっていない"
    answer: 1
    hint_ja: "この節の「手順」の 1〜3 を見直す。"
    explanation_ja: "1 つめの文は現在形で、今の v3.2 は Node.js 18 で動く（Node.js 18 で動く最後の版）。2 つめの文の Starting with v4.0 は「v4.0 から」で、will require は v4.0 からの予告。3 つめの文の are going to publish は、これからのことで、next week（来週）に出す。まだ出ていない。「v3.2 から、もう…要る」は、Starting with v4.0 を読み落とし、will require を今のことと読んだもの。「今出している途中」は、are going to publish を、are + -ing の形から今の途中と読んだもの。going to の後ろは動詞の原形で、これからのこと（21-2）。「まだ決まっていない」は、will require を、決まっていない言い方と読んだもの。"
    mistake_ja: "are going to を見ると、are + -ing の形から、今出している途中と読みやすい。going to + 動詞の原形 は、これからのこと。後ろの next week も、まだ先のことを言っている。"
  - key: fix-deployed-monitoring
    type: choice
    source: docs
    context_ja: 障害のお知らせの続報
    prompt_ja: "今の状態として正しいものはどれですか。"
    sentence: "A fix has been deployed to all regions. We are monitoring error rates to make sure the issue is resolved."
    choices:
      - "修正はすべてのリージョンに入っていて、問題はもう解決したと確かめられている"
      - "修正はすべてのリージョンに入れている途中で、エラー率を見ながら進めている"
      - "修正はすべてのリージョンに入っていて、問題が解決したかを、今見ている途中だ"
      - "修正はこれからすべてのリージョンに入れる予定で、その前にエラー率を見ている"
    answer: 2
    hint_ja: "この節の物差しの表を見直す。"
    explanation_ja: "1 つめの文の has been deployed は、デプロイされた（もう済んでいる。20-1）。2 つめの文の are monitoring は進行形で、エラー率を見ている途中。to make sure the issue is resolved（問題が解決したことを確かめるために）は見ている目的で、確かめ終えたとは言っていない。「もう解決したと確かめられている」は、are monitoring を、済んだことと読んだもの。確かめ終えたなら、The issue has been resolved.（20-3）のように書くことが多い。「入れている途中」は、has been deployed を is being deployed（21-1）と読んだもの。「これから入れる予定」は、has been deployed を will be deployed と読んだもの。"
    mistake_ja: "to make sure の後ろの the issue is resolved を見て、問題はもう解決したと読みやすい。これは見ている目的で、今は are monitoring（見ている途中）。解決を確かめ終えたら、has been resolved のように書く。"
  - key: weekly-report-in-progress
    type: choice
    source: docs
    context_ja: チームの週報
    prompt_ja: "この 4 つの文の動詞のうち、今まさに途中のことを言っているものはどれですか。"
    sentence: "We are moving the docs to a new site on June 1. The search team is fixing a bug in the indexer. The old site is going to stay online until July. The v2 guide is scheduled for review next week."
    choices: ["are moving", "is going to stay", "is scheduled for", "is fixing"]
    answer: 3
    hint_ja: "この節の「手順」の 1・2 を見直す。"
    explanation_ja: "is fixing は進行形で、後ろにこれからの時の語が無いので、今、直している途中。「are moving」は進行形だが、後ろの on June 1（6 月 1 日に）は移す時を言い、サイトを移すのはチームが決めることなので、決まった予定と読む（21-3）。今移している途中ではない。「is going to stay」の後ろは動詞の原形の stay で、これからのこと（7 月まで残る。21-2）。「is scheduled for」は、来週のレビューの予定（21-3）。"
    mistake_ja: "are moving も is fixing も be + -ing なので、どちらも今の途中と読みやすい。are moving の後ろの on June 1 は移す時を言い、サイトを移すのはチームが決めることなので予定。時の語が無い is fixing が、今の途中。"
  - key: maintenance-begins-sunday
    type: fill_blank
    source: docs
    context_ja: メンテナンスのお知らせ
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。「メンテナンスは日曜の午前 1 時（UTC）に始まり、1 時間ほどかかります。」"
    sentence: "The maintenance ____ (begin) at 1 a.m. UTC on Sunday and takes about an hour."
    accepted: ["begins"]
    hint_ja: "この節の物差しの表を見直す。"
    explanation_ja: "日曜の 1 回の予定だが、日時の決まった予定は、時刻表のように現在形で書くことがある（21-3）。and の後ろの takes が現在形なので、並ぶ動詞も現在形で、主語が 1 つ（the maintenance）なので -s を付けた begins（3-2）。will begin も同じ意味で使えるが、2 語で、and の後ろの takes とも形がそろわない。began は過去形で、これからのこと（on Sunday）と合わない。"
    mistake_ja: "on Sunday がこれからのことなので、will begin と書きたくなる。日時の決まった予定は、現在形でも書く。ここは 1 語で、and の後ろの takes と形をそろえて begins。"
  - key: fix-still-being-tested
    type: reorder
    source: chat
    context_ja: リリースの相談
    prompt_ja: "「修正はまだテストされている途中なので、今日のリリースには入りません。」という意味になるように並べ替えてください。"
    tokens: ["will", "The", "being", "not", "fix", "in", "still", "tested,", "it", "is", "so", "be", "today's", "release."]
    answers:
      - ["The", "fix", "is", "still", "being", "tested,", "so", "it", "will", "not", "be", "in", "today's", "release."]
    hint_ja: "この節の物差しの表を見直す。"
    explanation_ja: "1 つめのかたまりは、受け身の進行形に still を入れた The fix is still being tested（修正はまだテストされている途中）。still は is と being の間に置く。カンマの後ろの so は結果で、it will not be in today's release（今日のリリースには入らない）と続ける。it は the fix で、not は will の後ろに置く。"
    mistake_ja: "still を being の後ろに置いて、is being still tested と組みやすい。この文では、still は be 動詞の is のすぐ後ろ（is still being tested）に置く。"
---

## いつのことかの物差し

| 書かれている形 | いつのことか |
| --- | --- |
| `is` + -ing（これからの時の語が無い） | 今、途中。まだ終わっていない（21-1） |
| `is being` + 過去分詞 | 今、〜されている途中（21-1） |
| `will` / `is going to` + 動詞の原形 | これから。will は意志・予測・仕様の動きにも（21-2） |
| `won't` | これから〜しない。今、何度やっても〜しない、にも（21-2） |
| `is going to` + 名詞 | go の進行形。時の語が無ければ今、〜へ行っている（21-2） |
| `is about to` + 動詞の原形 | まもなく。まだしていない（21-2） |
| `is` + -ing + 動作の起きる時を言う時の語（決めて行う動作） | 決まった予定のことが多い（21-3） |
| 現在形 + これからの日時 | 日時の決まった予定のことがある（21-3） |
| `is scheduled to` / `for`・`is due to` | 日時の決まった予定（21-3） |
| `is expected to` | 見込み。ずれることもある（21-3） |
| `will be` + -ing | これからのある時に、〜している最中。やわらかく知らせる予定にも（21-3） |
| `has been` + -ing | 前から今まで続いている（20-2） |
| `has been` + 過去分詞 | もう済んで、今そうなっている（20-1） |

## 手順：今の途中か、これからの予定かを読む

1. 文の動詞を見つけ、形を決める（進行形・will・be going to・is scheduled to・現在完了）。is going to は、後ろが動詞の原形か名詞かを見る
2. 進行形は、後ろにこれからの時の語（next week・in v4・on Friday）があるかを見る。その時の語が動作の起きる時を言い、人が決めて行う動作なら、決まった予定と読むことが多い。時の語が無いときと、until 9 a.m. のように今の動作がいつまで続くかを言う時の語のときは、今の途中と読む。現在形にこれからの日時が付いていれば、時刻表のように書いた予定のことがある
3. これからのことなら、時の語（in v4・on June 30・in a future release）を手がかりに、いつ変わるかを読み、それまでは今のまま、と読む。if のかたまりが状態なら、後ろの will は、予告ではなく仕様のことが多い（21-2）
4. 今どうなっているかを取り出す：まだ途中（進行形）・まだ今のまま（これから・予定）・もう済んだ（現在完了）

::example{#deprecated-still-works-v4}

are deprecated は、今の状態（非推奨。6-1）。will be removed in v5 は、v5 からの予告。2 つめの文の still work（まだ動く）が、今の v4 のこと。v5 に上げる前に、v1 のエンドポイントから移る必要がある、と読める。

::example{#status-found-deploying}

have found は、原因はもう見つかっていること（20-1）。is being deployed は、修正を入れている途中。will post ... in 30 minutes は、30 分後（7-1）に次のお知らせを出すこと。修正が入り終わったかは、次のお知らせで確かめる。

::example{#release-scheduled-still-waiting}

is scheduled for Thursday は、木曜の予定。but の後ろの are still waiting は、レビューを待っている途中で、まだ終わっていない。木曜の予定は決まっているが、レビューが終わらなければ、ずれることもある、と読める。

::example{#query-going-to-get-slow}

is going to get slow は、今のクエリの作りを見て、これから起きることを言っている。いつ遅くなるかは、once のかたまり（events テーブルが何百万行にもなると）が言っている。once のかたまり（いったん〜したら）の中は、これからのことでも現在形の has（3-4）。
