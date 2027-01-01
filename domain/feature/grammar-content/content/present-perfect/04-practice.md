---
key: present-perfect.practice
title: 練習：今の状態と、いつからを読む
summary: 文の動詞が現在完了か過去形かで、今の状態を言っているかを決める。現在完了なら、済んだか・まだか・続いているかを取り出し、since・for でいつから・どれだけの間かを読む。過去形なら、時の語でいつのことかを決め、今どうなっているかは現在完了の文で探す。
kind: practice
minutes: 10
status: published
examples:
  - id: we-have-removed-sync
    source: changelog
    context_ja: v3 のリリースノート
    en: "We [[have removed]] the `sync` option. If you [[used]] it in v2, use `mode` instead."
    ja: "`sync` オプションを消した。v2 で使っていたなら、代わりに `mode` を使ってください。"
  - id: cause-identified-started
    source: docs
    context_ja: 障害のお知らせの続報
    en: "We [[have identified]] the cause. The errors [[started]] after a config change at 09:30."
    ja: "原因は特定できている。エラーは、09:30 の設定の変更の後に起き始めた。"
  - id: not-able-to-reproduce-yet
    source: issue
    context_ja: 不具合の報告への返事
    en: "I [[have not been able to]] reproduce this [[yet]]."
    ja: "まだ、これを再現できていない。"
  - id: flaky-for-weeks-skipped
    source: code_review
    context_ja: PR のレビューのコメント
    en: "This test [[has been flaky for weeks]], so I [[skipped]] it in this PR."
    ja: "このテストは何週間も前から不安定なので、この PR では飛ばした。"
  - id: hit-rate-dropped-since
    source: issue
    context_ja: 性能の報告
    en: "The cache hit rate [[has dropped]] to 40% [[since]] the last deploy."
    ja: "前回のデプロイから、キャッシュのヒット率が 40% に下がっている。"
exercises:
  - key: replica-down-then-lagging
    type: choice
    source: issue
    context_ja: データベースの不具合の報告
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "The replica was down for about an hour last night. It has been lagging behind the primary since it came back."
    choices:
      - "レプリカは昨夜 1 時間ほど止まっていて、今もまだ止まったままだ"
      - "レプリカは昨夜 1 時間ほど止まり、戻ってから今までずっとプライマリーより遅れている"
      - "レプリカは昨夜 1 時間ほど止まり、戻った後しばらくプライマリーより遅れていたが、今は追いついている"
      - "レプリカは昨夜 1 時間ほど止まり、戻るまではプライマリーより遅れていた"
    answer: 1
    hint_ja: "「手順：動詞の形から、今といつを読む」の 1・3・4 のとおり、2 つの文の動詞が過去形か現在完了かを決め、for about an hour と since がそれぞれどちらの動詞に付いているかを見る。"
    explanation_ja: "1 つめの文の was down は過去形で、for about an hour last night は、昨夜止まっていた長さ（1 時間ほど）。過去形に付いた for + 長さ は、もう終わったこと（20-3）。2 つめの文の has been lagging は has been + -ing で、since it came back（戻った時）から今まで、ずっと遅れている（20-2）。今もプライマリーより遅れている。「今もまだ止まったまま」は、過去形の was down for about an hour を、現在完了の has been down for（20-2）と読んだもの。2 つめの文の came back（戻った）とも合わない。「しばらく遅れていたが、今は追いついている」は、has been lagging を、過去形の was lagging のように終わったことと読んだもの。「戻るまでは」は、since（〜から）を until（〜まで）と読んだもの。"
    mistake_ja: "for + 長さ を見ると、20-2 の「〜前から今まで」と読みやすい。そう読むのは動詞が現在完了のときで、過去形の was down に付いた for は、昨夜の終わったことの長さ。今も続いているのは、2 つめの文の has been lagging。"
  - key: name-already-taken
    type: fill_blank
    source: error_message
    prompt_ja: "「この名前はもう使われています。別の名前を選んでください。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "This name has ____ been taken. Choose a different one."
    accepted: ["already"]
    hint_ja: "「今の状態と、いつからの物差し」の表で、has been + 過去分詞 に「もう済んだ」を足す語を探す。"
    explanation_ja: "has been taken は「取られた（今はもう誰かが使っている）」。has と been の間に already（もう）を置くと、今の時点で済んでいることがはっきりする。just（たった今）も文としては入るが、和文の「もう」に当たるのは already。yet は、否定の文で「まだ」、疑問の文で「もう」で、この文のような言い切りの文には置かない。"
    mistake_ja: "「もう」から yet を入れやすい。yet が「もう」になるのは、Has ... yet? のような疑問の文。言い切りの文で「もう〜した」は already。"
  - key: page-slow-since-tracing
    type: reorder
    source: issue
    context_ja: 性能の報告
    prompt_ja: "「トレースを有効にしてから、このページはずっと遅いままです。」という意味になるように並べ替えてください。"
    tokens: ["slow", "This", "since", "tracing.", "has", "we", "page", "been", "enabled"]
    answers:
      - ["This", "page", "has", "been", "slow", "since", "we", "enabled", "tracing."]
    hint_ja: "「手順：動詞の形から、今といつを読む」の 2・3 のとおり、has been + 形容詞 で続いている状態を言い、起点を since の後ろに付ける。起点は過去形の文になる。"
    explanation_ja: "主語 This page の後ろに、has been + 形容詞 の has been slow（ずっと遅いままだ）を置き、前から今まで続いている状態を言う（20-2）。起点は、since の後ろの過去形の文 we enabled tracing（トレースを有効にした時）。本体が現在完了で、since の後ろが過去形の文なので、この since は時（16-3）。ピリオドの付いた tracing. が文の終わり。"
    mistake_ja: "has been の後ろに過去分詞の enabled を置き、This page has been enabled（このページが有効にされた）と組みやすい。有効にしたのは we で、enabled は since の後ろの文の動詞。ページについて言っているのは has been slow（遅いまま）。"
  - key: deploy-rolled-back-config-hasnt
    type: choice
    source: chat
    context_ja: 障害の対応中のチャット
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The deploy's been rolled back, but the config change hasn't."
    choices:
      - "デプロイはロールバックしているところで、設定の変更はロールバックしない"
      - "デプロイも設定の変更も、ロールバックされた"
      - "デプロイはロールバックされたが、設定の変更はまだ入っていない"
      - "デプロイはロールバックされたが、設定の変更はまだロールバックされていない"
    answer: 3
    hint_ja: "「今の状態と、いつからの物差し」の表で 's been が何の短い形かを確かめ、「手順」の 2 で、hasn't で終わる文に何を補うかを確かめる。"
    explanation_ja: "The deploy's been rolled back は The deploy has been rolled back の短い形で、デプロイはロールバックされた（今は前の版に戻っている）。but の後ろの the config change hasn't は、前と同じ been rolled back を省いた形（hasn't been rolled back）で、設定の変更はまだロールバックされていない。「ロールバックしているところ」は、's been を is being（6-2）と読んだもの。's の後ろが been なら has。「どちらもロールバックされた」は、hasn't の not を読み落としたもの。「設定の変更はまだ入っていない」は、hasn't の後ろに、前のかたまりに無い been applied（入った）を補ったもの。省いた語は、前と同じ been rolled back。"
    mistake_ja: "hasn't で文が終わっているので、設定の変更の何がまだなのかを、前のかたまりと関係なく補いやすい。but の後ろの hasn't は、前の has been の後ろ（been rolled back）を省いた形で、前と同じことがまだ、と言っている。"
  - key: warning-seen-last-month
    type: fill_blank
    source: issue
    context_ja: 不具合の報告への返事
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。「先月この警告を何回か見たが、アップグレードしてからは一度も出ていない。」"
    sentence: "We ____ (see) this warning a few times last month, but it has not appeared since the upgrade."
    accepted: ["saw"]
    hint_ja: "20-3 の「過去の時を決める語」の表で、空所の文の last month がどちらの形と組むかを確かめる。but の後ろの文の動詞の形とも比べる。"
    explanation_ja: "last month（先月）は終わった期間を決める語なので、動詞は過去形。see の過去形は saw（不規則な変化）。先月のことは過去形の saw で言い、but の後ろの has not appeared since the upgrade（アップグレードから今まで出ていない）は、現在完了で今のことを言う。過去分詞の seen は、have / has が無いと動詞にならない（have seen は 2 語で、last month とも組まない）。原形の see・現在形の sees は、last month と合わない。"
    mistake_ja: "but の後ろの現在完了につられて、過去分詞の seen を入れやすい。seen は have / has と組む形で、last month のような終わった期間のことは、過去形の saw で言う。"
---

## 今の状態と、いつからの物差し

| 書かれている形 | 読み方 |
| --- | --- |
| `has` / `have` + 過去分詞（変化を言う動詞） | 〜した（その結果、今そうなっている。20-1） |
| `has been` + 過去分詞 | 〜された（今もそうなっている。20-1・6-2） |
| `already` / `just` / `not ... yet` + 現在完了 | もう済んだ・たった今・まだ〜ない（20-1） |
| `'s been` / `'ve` | has been / have の短い形（20-1） |
| `has to be` + 過去分詞 | 〜されなければならない（5 章。現在完了ではない） |
| `has been` + -ing・形容詞 + `since` / `for` | 〜から・〜の間、ずっと〜している（20-2） |
| `so far` / `never` / 回数 + 現在完了 | 今までに〜した（20-2） |
| 過去形 + `yesterday` / `ago` / `last week` / `when ...` | その時に〜した。今のことは言わない（20-3） |

## 手順：動詞の形から、今といつを読む

1. 文の動詞を見つけ、現在完了（have / has + 過去分詞。短い形の 's been・'ve も）か、過去形かを決める。has to be は現在完了ではない
2. 現在完了なら、今の状態か今までの回数を取り出す：済んだ（already・just）、まだ（not ... yet）、続いている（has been + -ing・形容詞）、今までの回数（so far・never）。hasn't・haven't で文が終わっていたら、前と同じ has / have の後ろ（been ... や過去分詞）を補って読む（`The API has been updated, but the SDK hasn't.` は「API は更新されたが、SDK はまだ更新されていない」）
3. since の後ろを起点、for の後ろを長さと読む。since の後ろに yesterday などがあっても、起点の中の語で、本体の時は決めない
4. 過去形なら、時の語（yesterday・ago・last week・`at 09:30`・when ...）でいつのことかを決め、今どうなっているかは、ほかの文（現在完了の文）で探す

::example{#we-have-removed-sync}

1 つめの文は現在完了で、この版で消した（今は無い）。2 つめの文の used は過去形で、in v2（v2 の時）のこと。v3 に上げる人が、前の版でしていたことを言っている。

::example{#cause-identified-started}

have identified（特定できている）は今の状態。`started after ... at 09:30` は、エラーがいつ起き始めたかの経過（20-3）。

::example{#not-able-to-reproduce-yet}

have not been able to は、be able to（〜できる）の現在完了の否定で「今まで〜できていない」。yet（まだ）が付き、今も再現できていない。これから再現できるかもしれない。

::example{#flaky-for-weeks-skipped}

has been flaky for weeks は、何週間も前から今まで不安定な状態（20-2）。skipped は過去形で、この PR でしたこと。不安定なのは今も続いていて、飛ばしたのはこの PR の 1 回。

::example{#hit-rate-dropped-since}

has dropped は、下がった結果、今 40% であること（20-1）。since the last deploy がその起点で、前回のデプロイから今まで。
