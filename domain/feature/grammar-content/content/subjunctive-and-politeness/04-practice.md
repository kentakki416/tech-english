---
key: subjunctive-and-politeness.practice
title: 練習：事実と頼みごとを取り出して読む
summary: would・could・might・should の後ろが原形か have + 過去分詞かで、今・これからの話か、過去の話かを決める。if があれば中の動詞の形で、そうなりうる条件か、事実と違う仮定かを決め、仮定なら if の中を逆にして事実を取り出す。レビューのコメントは、頼んでいることと、強さの手がかり（札・任せる言葉・不具合を言う語・マージの条件）を分けて読む。
kind: practice
minutes: 10
status: draft
examples:
  - id: were-to-remove-flag
    source: pull_request
    context_ja: PR の説明
    en: "[[If we were to remove]] this flag now, the old mobile app [[would stop]] working. [[I'd keep]] it until the new version is released."
    ja: "仮にこのフラグを今消すとしたら、古いモバイルアプリが動かなくなる。新しい版がリリースされるまでは、残しておくのがよいと思う。"
  - id: disk-alert-threshold
    source: docs
    context_ja: 障害の振り返り
    en: "The disk filled up at night. We [[would have noticed]] it hours earlier if the alert threshold [[had been]] 80% instead of 95%."
    ja: "夜にディスクがいっぱいになった。アラートのしきい値が 95% ではなく 80% だったら、何時間も早く気づけていた。"
  - id: would-fail-no-email
    source: code_review
    context_ja: PR のレビューのコメント
    en: "This [[would fail]] for users without an email address. [[Could you]] handle that case before we merge?"
    ja: "メールアドレスの無いユーザーだと、ここは失敗してしまいます。マージの前に、その場合の処理を足してもらえますか。"
  - id: optional-worth-extracting
    source: code_review
    context_ja: PR のレビューのコメント
    en: "optional: [[It might be worth]] extracting this into a shared function, but it's fine as is."
    ja: "任意：これを共通の関数に切り出す価値はあるかもしれませんが、今のままでも構いません。"
exercises:
  - key: auth-middleware-before-merge
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "このコメントから分かることとして正しいものはどれですか。"
    sentence: "If this route were behind the auth middleware, only admins could read these logs. Could you move it there before we merge?"
    choices:
      - "今はこのルートは認証のミドルウェアの後ろにあるので、管理者だけがログを読める"
      - "以前はこのルートは認証のミドルウェアの後ろにあったが、この PR で外れた"
      - "移すかは任せるので、マージの後で、気が向いたら移してよい"
      - "今はこのルートは認証のミドルウェアの後ろに無いので、マージの前にそこへ移してほしい"
    answer: 3
    hint_ja: "物差しの表で、1 つめの文の if の中と本体の形がどの行に当たるかを見る。2 つめの文は、手順 4 で読む。"
    explanation_ja: "1 つめの文は、if の中が過去形の were、本体が could + 原形で、今の事実と違う仮定。事実は if の中の逆で、今はこのルートは認証のミドルウェアの後ろに無く、管理者でなくてもログを読める。2 つめの文の Could you ...? は依頼で、before we merge（マージの前に）があるので、移すまではマージしないでほしい。「後ろにあるので、管理者だけが読める」は、仮に置いたことを事実と読んだもの。「以前は後ろにあったが」は、過去形の were を過去の話と読んだもの。「任せるので、マージの後で」は、Could you ...? を任せる言い方と読み、before we merge を読み落としたもの。"
    mistake_ja: "were を見て以前の話と読んだり、仮に置いたことを今の事実と読んだりしやすい。本体に could + 原形があれば事実と違う仮定で、事実は if の中の逆（今はミドルウェアの後ろに無い）。"
  - key: index-should-have-added
    type: choice
    source: docs
    context_ja: 障害の振り返り
    prompt_ja: "この振り返りから分かる事実はどれですか。"
    sentence: "We should have added an index on `user_id` before the launch. The query would not have timed out."
    choices:
      - "リリースの前に `user_id` にインデックスを足さず、クエリがタイムアウトした"
      - "リリースの前に `user_id` にインデックスを足したので、クエリはタイムアウトしなかった"
      - "次のリリースの前に `user_id` にインデックスを足すので、クエリはタイムアウトしなくなる"
      - "`user_id` にインデックスを足したが、クエリはタイムアウトした"
    answer: 0
    hint_ja: "物差しの表で、should have と would have の行を見る。2 つめの文で仮に置いたことは、前の文にある。"
    explanation_ja: "should have added は「足すべきだった」で、実際には足さなかった。2 つめの文の would not have timed out は if の無い would have で、仮に置いたことは前の文の「インデックスを足していれば」。事実はその逆で、クエリはタイムアウトした。「足したので、タイムアウトしなかった」は、should have と would not have を、したこと・起きなかったことと読んだもの。「次のリリースの前に足すので」は、should have を 5-2 の should（これから〜したほうがよい）と読んだもの。have + 過去分詞なので、過去のこと。「足したが、タイムアウトした」は、should have を「足した」と読んだもの。"
    mistake_ja: "should を見て、これから足す予定と読みやすい。should have + 過去分詞は過去にすべきだったことで、実際にはしなかった。"
  - key: config-guard-naming-optional
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "このレビューで、マージの前に直してほしいと言っていることはどれですか。"
    sentence: "Looks good overall. This would break if `config` is undefined, so I'd add a guard before we merge. The naming comments are optional."
    choices:
      - "名前の付け方についてのコメントに合わせて、変数や関数の名前を直す"
      - "`config` が、いつも undefined になるように直す"
      - "`config` が undefined のときに壊れないように、確かめる処理を足す"
      - "全体によいので、直してほしいことは無い"
    answer: 2
    hint_ja: "手順 4 で、3 つの文のそれぞれを、頼んでいることと強さの手がかりに分ける。"
    explanation_ja: "2 つめの文の This would break if `config` is undefined は、今のコードで起きうる不具合の指摘（if の中は現在形）。so I'd add a guard before we merge で、確かめる処理（guard）を足すことを勧めていて、マージの条件が付いているので、直してほしい。「名前を直す」は、3 つめの文の optional（任意）を読み落としたもの。名前のコメントは任せている。「いつも undefined になるように直す」は、would break if ... を、してほしい動きと読んだもの。「直してほしいことは無い」は、1 つめの文の Looks good overall だけを読んだもの。全体によくても、1 つの不具合は直してほしいと言っている。"
    mistake_ja: "1 つめの文の Looks good overall や、柔らかい I'd だけを読んで、直さなくてよいと考えやすい。This would break は不具合の指摘で、before we merge はマージの条件。"
  - key: great-if-could-comment
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「このテストが何を確かめているかを、コメントで書いてもらえると助かります。」という意味になるように、空所に入る助動詞を 1 語で入れてください。"
    sentence: "It would be great if you ____ add a comment about what this test checks."
    accepted: ["could", "would"]
    hint_ja: "物差しの表の、依頼の行の形を確かめる。"
    explanation_ja: "It would be great if you could + 原形は、「〜してもらえると助かります」という依頼。if と could があるが、事実と違う仮定ではなく、コメントを足してほしいと頼んでいる。if you would + 原形も、同じ意味の丁寧な依頼として使う。can は話し言葉では見かけるが、前の It would be great に合わせて、過去の形の could・would にするのがふつう。「should」を入れると「（万一）足すなら」になり、頼みにならない。"
    mistake_ja: "和文の「書いてもらえると」から、can を入れやすい。It would be great if you ... の後ろは、前の would に合わせて過去の形の could（would）にする。"
  - key: make-sense-middleware
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「この確かめる処理を、ミドルウェアに移すのはどうでしょうか。」という意味になるように並べ替えてください。"
    tokens: ["check", "Would", "the", "sense", "into", "make", "this", "to", "middleware?", "it", "move"]
    answers:
      - ["Would", "it", "make", "sense", "to", "move", "this", "check", "into", "the", "middleware?"]
    hint_ja: "物差しの表の、提案の行から「〜するのはどうでしょうか」に当たる形を探し、大文字で始まる語から組む。"
    explanation_ja: "Would it make sense to + 原形? は、直訳は「〜するのは理にかなうでしょうか」で、レビューでは「〜するのはどうでしょうか」という提案。to の後ろは move this check into the middleware（この確かめる処理をミドルウェアに移す）。It は、後ろの to のかたまりの代わりに置いた形だけの語。"
    mistake_ja: "和文の「この確かめる処理を」から、this check を前に置きたくなる。大文字で始まるのは Would だけなので、Would it make sense to から始め、to の後ろに move this check を続ける。"
---

## 物差し

| 書かれている形 | 読み方 |
| --- | --- |
| `If` + 現在形, 現在形 / `will` | そうなりうる条件（3-4・15 章） |
| `If` + 過去形, `would` / `could` / `might` + 原形 | 今の事実と違う仮定。事実は if の中の逆（22-1） |
| `If you were to` + 原形 | 仮に〜するとしたら。まだしていない（22-1） |
| `If` + 過去形 + 過去の時の語（本体に would が無い） | 本当にあったかもしれない過去の条件（22-1） |
| `If` + `had` + 過去分詞, `would have` + 過去分詞 | 過去の事実と違う仮定。その時しなかった・そうならなかった（22-2） |
| `should have` / `could have` + 過去分詞 | すべきだった・できた。実際にはしなかった（22-2） |
| `might have` / `could have` + 過去分詞（仮定が無い） | 〜したのかもしれない（22-2） |
| `Could you` / `Would you mind` + -ing / `It would be great if you could` | 依頼。してほしい（22-3） |
| `I'd` / `It would be better to` / `Would it make sense to` / `It might be worth` + -ing | 提案。直すかを任せているかは、札と任せる言葉で読む（22-3） |
| `This would` + 動詞 | 今のコードで起きうる不具合の指摘（22-3） |

## 手順：事実と頼みごとを取り出す

1. would・could・might・should の後ろを見る。原形なら今・これからの話、have + 過去分詞なら過去の話
2. if があれば、if の中の動詞を見る。現在形なら、そうなりうる条件。過去形（were）か had + 過去分詞で、本体に would・could・might があれば、事実と違う仮定。過去の時の語があり、本体に would が無ければ、本当の過去の条件
3. 事実と違う仮定なら、if の中（if が無ければ、主語や前の文で仮に置いたこと）を逆にして、事実を取り出す
4. レビューのコメントなら、頼んでいること（足す・直す・移す）を取り出し、札（`nit:`・`optional:`）・任せる言葉・不具合を言う語・マージの条件で、直してほしいのか任せているのかを決める

::example{#were-to-remove-flag}

If we were to remove ... は、まだしていないことを仮に置く形（手順 2）。仮に今消したら古いアプリが動かなくなるので、I'd keep it（私なら残す）と提案している。フラグは、まだ消していない。

::example{#disk-alert-threshold}

would have noticed と had been で、過去の事実と違う仮定（手順 1・2）。事実は、しきい値が 95% で、気づくのが遅れた。振り返りは、この形で、しきい値を 80% に下げる理由を書いている。

::example{#would-fail-no-email}

This would fail は、今のコードで起きうる不具合の指摘。before we merge（マージの前に）があるので、直すまではマージしないでほしい（手順 4）。

::example{#optional-worth-extracting}

It might be worth + -ing で提案しているが、前の optional: と、後ろの but it's fine as is（今のままでも構わない）で、直すかは任せている（手順 4）。
