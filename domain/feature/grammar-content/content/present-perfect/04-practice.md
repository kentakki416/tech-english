---
key: present-perfect.practice
title: 練習：今の状態と、いつからを読む
summary: 文の動詞が現在完了か過去形かで、今の状態を言っているかを決める。現在完了なら、済んだか・まだか・続いているかを取り出し、since・for でいつから・どれだけの間かを読む。過去形なら、時の語でいつのことかを決め、今どうなっているかは現在完了の文で探す。
kind: practice
minutes: 10
status: draft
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
  - key: failover-latency-since-then
    type: choice
    source: docs
    context_ja: 障害のお知らせの続報
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "The database failover completed at 03:12. Since then, write latency has returned to normal."
    choices:
      - "データベースの切り替えは 03:12 から今も続いていて、書き込みの遅延も大きいままだ"
      - "データベースの切り替えは 03:12 に終わり、それからは書き込みの遅延が通常に戻っている"
      - "書き込みの遅延が通常に戻ったので、03:12 にデータベースを切り替えた"
      - "データベースの切り替えは 03:12 に終わり、書き込みの遅延もこれから通常に戻る"
    answer: 1
    hint_ja: "「手順：動詞の形から、今といつを読む」の 1・2・4 のとおり、2 つの文の動詞がそれぞれ過去形か現在完了かを決める。Since then の then が何の時を指すかも見る。"
    explanation_ja: "1 つめの文の completed at 03:12 は過去形で、切り替えが 03:12 に終わったこと。2 つめの文の Since then（それから）は、その 03:12 を起点にし、has returned to normal（通常に戻っている）は、その時から今までの状態。今は書き込みの遅延が通常に戻っている。「03:12 から今も続いていて」は、過去形の completed（終わった）を、今まで続いていることと読んだもの。「遅延が通常に戻ったので…切り替えた」は、Since then を理由の since（16-3）と読み、2 つの文の順を逆にしたもの。then（その時）が起点なので、時の since。「遅延もこれから通常に戻る」は、has returned を、これから起きること（will return）と読んだもの。has + 過去分詞 は、もう戻って今そうなっていること。"
    mistake_ja: "Since を見て「〜なので」と読み、切り替えと遅延の順を逆にしやすい。Since then の then は前の文の時（03:12）で、後ろの現在完了と合わせて「それから今まで」。"
  - key: name-already-taken
    type: fill_blank
    source: error_message
    prompt_ja: "「この名前はもう使われています。別の名前を選んでください。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "This name has ____ been taken. Choose a different one."
    accepted: ["already"]
    hint_ja: "「今の状態と、いつからの物差し」の表で、has been + 過去分詞 に「もう済んだ」を足す語を探す。"
    explanation_ja: "has been taken は「取られた（今はもう誰かが使っている）」。has と been の間に already（もう）を置くと、今の時点で済んでいることがはっきりする。just（たった今）も文としては入るが、和文の「もう」に当たるのは already。yet は、否定の文で「まだ」、疑問の文で「もう」で、この文のような言い切りの文には置かない。"
    mistake_ja: "「もう」から yet を入れやすい。yet が「もう」になるのは、Has ... yet? のような疑問の文。言い切りの文で「もう〜した」は already。"
  - key: bug-happening-since-version
    type: reorder
    source: issue
    context_ja: 不具合の報告
    prompt_ja: "「この不具合は、v2.4 からずっと起きています。」という意味になるように並べ替えてください。"
    tokens: ["since", "bug", "v2.4.", "This", "been", "happening", "has"]
    answers:
      - ["This", "bug", "has", "been", "happening", "since", "v2.4."]
    hint_ja: "「手順：動詞の形から、今といつを読む」の 2・3 のとおり、has been + -ing で続いていることを言い、起点を後ろに付ける。"
    explanation_ja: "主語 This bug の後ろに、has been + -ing の has been happening（ずっと起きている）を置き、v2.4 から今まで続いていることを言う。起点の v2.4 は since で後ろに付ける（ピリオドの付いた v2.4. が文の終わり）。has と been の順は崩せず、been has や has happening been の並びは文にならない。"
    mistake_ja: "「ずっと起きています」の「ています」から、is happening（今起きている）にしたくなる。語に is は無く、前から今まで続いていることは has been + -ing で書く。"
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
  - key: setting-never-changed
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「この設定はこれまで一度も変えられたことがないので、たぶん消せます。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "This setting has ____ been changed, so we can probably remove it."
    accepted: ["never"]
    hint_ja: "20-2 の「今までに何回」の表で、「一度も〜ない」を言う形を確かめる。"
    explanation_ja: "has never been changed で「今までに一度も変えられていない」。never は、今までの期間のどの時にも無かったことを言う。だから、消しても困る人はいないだろう、と続く。not を入れた has not been changed も文になるが、「（今は）変えられていない」で、和文の「これまで一度も」が抜ける。ever は「今までに」で、否定の語が無いと「一度も〜ない」にならない（Has it ever been changed? のように疑問の文で使う）。"
    mistake_ja: "「一度も〜ない」を not + ever と考え、ever を入れやすい。否定の語の無い has ever been changed は「一度も〜ない」にならない。1 語で言うなら never。"
---

## 今の状態と、いつからの物差し

| 書かれている形 | 読み方 |
| --- | --- |
| `has` / `have` + 過去分詞 | 〜した（今そうなっている。20-1） |
| `has been` + 過去分詞 | 〜された（今もそうなっている。20-1・6-2） |
| `already` / `just` / `not ... yet` + 現在完了 | もう済んだ・たった今・まだ〜ない（20-1） |
| `'s been` / `'ve` | has been / have の短い形（20-1） |
| `has to be` + 過去分詞 | 〜されなければならない（5 章。現在完了ではない） |
| `has been` + -ing・形容詞 + `since` / `for` | 〜から・〜の間、ずっと〜している（20-2） |
| `so far` / `never` / 回数 + 現在完了 | 今までに〜した（20-2） |
| 過去形 + `yesterday` / `ago` / `last week` / `when ...` | その時に〜した。今のことは言わない（20-3） |

## 手順：動詞の形から、今といつを読む

1. 文の動詞を見つけ、現在完了（have / has + 過去分詞。短い形の 's been・'ve も）か、過去形かを決める。has to be は現在完了ではない
2. 現在完了なら、今の状態を取り出す：済んだ（already・just）、まだ（not ... yet）、続いている（has been + -ing・形容詞）、今までの回数（so far・never）。hasn't・haven't で文が終わっていたら、前と同じ been ... を補って読む（`The API has been updated, but the SDK hasn't.` は「API は更新されたが、SDK はまだ更新されていない」）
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
