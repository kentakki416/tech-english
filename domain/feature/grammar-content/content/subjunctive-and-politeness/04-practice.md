---
key: subjunctive-and-politeness.practice
title: 練習：事実と頼みごとを取り出して読む
summary: would・could・might・should の後ろが have + 過去分詞なら過去のことが多く、原形なら今・これからのことが多い。if があれば中の動詞と本体の形で、そうなりうる条件か、事実と違う仮定か、書き手が分からないことを条件にしているかを決め、事実と違う仮定なら if の中を逆にして事実を取り出す。レビューのコメントは、頼んでいることと、強さの手がかり（札・任せる言葉・マージを止めない言葉・不具合を言う語・マージの条件）を分けて読む。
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
    hint_ja: "物差しの表で、1 つめの文の形がどの行に当たるかを見て、書き手が事実を知っているかを 2 つめの文から確かめる（手順 3・4）。"
    explanation_ja: "1 つめの文は、if の中が過去形の were、本体が could + 原形。2 つめの文でそこへ移してほしいと頼んでいるので、書き手は今の事実を知っていて、事実と違うことを仮に置いている。事実は if の中の逆で、今はこのルートは認証のミドルウェアの後ろに無く、管理者でなくてもログを読める。2 つめの文の Could you ...? は依頼で、before we merge（マージの前に）があるので、移すまではマージしないでほしい。「後ろにあるので、管理者だけが読める」は、仮に置いたことを事実と読んだもの。「以前は後ろにあったが」は、過去形の were を過去の話と読んだもの。「任せるので、マージの後で」は、Could you ...? を任せる言い方と読み、before we merge を読み落としたもの。"
    mistake_ja: "were を見て以前の話と読んだり、仮に置いたことを今の事実と読んだりしやすい。本体が could + 原形で、2 つめの文でそこへ移してほしいと頼んでいるので、事実と違う仮定。事実は if の中の逆（今はミドルウェアの後ろに無い）。"
  - key: slow-queries-after-index
    type: choice
    source: chat
    context_ja: 遅いクエリの調べのやりとり
    prompt_ja: "このやりとりから分かることとして正しいものはどれですか。"
    sentence: "If the slow queries started after we added the new index, dropping it would bring the latency back down. Could you check when they started?"
    choices:
      - "遅いクエリは新しいインデックスを足した後に始まったのではないので、インデックスを消しても遅いままだ"
      - "遅いクエリは新しいインデックスを足した後に始まったので、インデックスを消して、遅さを元に戻した"
      - "遅いクエリがいつ始まったかは分かっているので、新しいインデックスを消してほしい"
      - "遅いクエリがいつ始まったかは、まだ分からない。インデックスを足した後に始まったのなら、消せば元に戻るので、いつ始まったかを確かめてほしい"
    answer: 3
    hint_ja: "物差しの表で、過去形の if と would の 2 つの行を見比べてから、手順 3 で 2 つめの文を読む。"
    explanation_ja: "1 つめの文は、if の中が過去形の started、本体が would + 原形の would bring で、形は事実と違う仮定と同じ。しかし 2 つめの文で、いつ始まったかを確かめてほしいと頼んでいるので、書き手はまだ事実を知らない。インデックスを足した後に始まった場合を考えて、それなら消せば元に戻る、と言っている。「始まったのではないので、消しても遅いまま」は、if の中を逆にして事実と読んだもの。書き手が事実を知らないので、逆にしない。「始まったので、消して元に戻した」は、過去形の started と would を、もう起きたことと読んだもの。「いつ始まったかは分かっているので、消してほしい」は、2 つめの文の Could you check ...? を読み落としたもの。"
    mistake_ja: "過去形の if と would を見て、if の中を逆にしやすい。後ろの文で確かめてほしいと頼んでいれば、書き手は事実を知らずに、そうだった場合を考えている。逆にしない。"
  - key: config-guard-naming-optional
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "このレビューで、マージの前に直してほしいと言っていることはどれですか。"
    sentence: "Looks good overall. This would break if `config` is undefined, so I'd add a guard before we merge. The naming comments are optional."
    choices:
      - "名前の付け方についてのコメントに合わせて、変数や関数の名前を直す"
      - "名前の付け方のコメントと、`config` を確かめる処理の両方を直す"
      - "`config` が undefined のときに壊れないように、確かめる処理を足す"
      - "全体によいので、直してほしいことは無い"
    answer: 2
    hint_ja: "手順 4 で、3 つの文のそれぞれを、頼んでいることと強さの手がかりに分ける。"
    explanation_ja: "2 つめの文の This would break if `config` is undefined は、今のコードで起きうる不具合の指摘（if の中は現在形）。so I'd add a guard before we merge で、確かめる処理（guard）を足すことを勧めていて、マージの条件が付いているので、直してほしい。「名前を直す」は、名前のコメントを直してほしいことと読み、2 つめの文の不具合の指摘を、I'd の柔らかい提案と読んで外したもの。「両方を直す」は、3 つめの文の optional（任意）を読み落としたもの。名前のコメントは任せている。「直してほしいことは無い」は、1 つめの文の Looks good overall だけを読んだもの。全体によくても、1 つの不具合は直してほしいと言っている。"
    mistake_ja: "1 つめの文の Looks good overall や、柔らかい I'd だけを読んで、直さなくてよいと考えやすい。This would break は不具合の指摘で、before we merge はマージの条件。"
  - key: great-if-could-comment
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「このテストが何を確かめているかを、コメントで書いてもらえると助かります。」という意味になるように、前の would に合わせた過去の形の助動詞を、空所に 1 語で入れてください。"
    sentence: "It would be great if you ____ add a comment about what this test checks."
    accepted: ["could", "would"]
    hint_ja: "物差しの表の、依頼の行の形を確かめる。"
    explanation_ja: "It would be great if you could + 原形は、「〜してもらえると助かります」という依頼。形は 22-1 と同じで、仮にそうしてもらえたら、と一歩引いて頼んでいるが、if の中を逆にして「書けない」とは読まない。if you would + 原形も、同じ意味の丁寧な依頼として使う。can も話し言葉では見かけるが、この問は、前の It would be great に合わせた過去の形を聞いている。「should」を入れると「（万一）足すなら」になり、頼みにならない。"
    mistake_ja: "和文の「書いてもらえると」から、can を入れやすい。It would be great if you ... の後ろは、前の would に合わせて過去の形の could（would）にすることが多い。"
  - key: make-sense-own-function
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「この確かめる処理を、専用の関数に切り出すのはどうでしょうか。」という意味になるように並べ替えてください。"
    tokens: ["check", "Would", "its", "sense", "into", "make", "this", "to", "function?", "it", "move", "own"]
    answers:
      - ["Would", "it", "make", "sense", "to", "move", "this", "check", "into", "its", "own", "function?"]
    hint_ja: "物差しの表の、提案の行から「〜するのはどうでしょうか」に当たる形を探し、大文字で始まる語から組む。"
    explanation_ja: "Would it make sense to + 原形? は、直訳は「〜するのは理にかなうでしょうか」で、レビューでは「〜するのはどうでしょうか」という提案。to の後ろは move this check into its own function（この確かめる処理を、それだけの関数に移す＝専用の関数に切り出す）。its は this check を指し、its own + 名詞で「それ専用の〜」。It は、後ろの to のかたまりの代わりに置いた形だけの語。名詞を入れ替えた move its own check into this function も語からは組めるが、「この関数に、それ自身の確かめる処理を移す」になり、和文と合わない。"
    mistake_ja: "和文の「この確かめる処理を」から、this check を前に置きたくなる。大文字で始まるのは Would だけなので、Would it make sense to から始め、to の後ろに move this check を続ける。"
---

## 物差し

| 書かれている形 | 読み方 |
| --- | --- |
| `If` + 現在形, 現在形 / `will` | そうなりうる条件（3-4・15 章） |
| `If` + 現在形, `would` + 原形 | そうなりうる条件の結果を、言い切らずに言う。レビューでは不具合の指摘のことが多い（22-3） |
| `If` + 過去形, `would` / `could` / `might` + 原形 | 今の事実と違う仮定のことが多い。そのときの事実は if の中の逆（22-1） |
| `If you were to` + 原形 | 仮に〜するとしたら。まだしていない（22-1） |
| `If` + 過去形, 現在形 / `should` / 命令 | 本当にあったかもしれない過去の条件のことが多い。逆にしない（22-1） |
| `If` + 過去形, `would` + 原形（書き手が事実を知らない） | 原因や場合を推し量る条件。逆にしない（22-1） |
| `If` + `had` + 過去分詞, `would have` + 過去分詞 | 過去の事実と違う仮定のことが多い。そのときは、その時しなかった・そうならなかった（22-2） |
| `should have` / `could have` + 過去分詞（書き手が事実を知っていて振り返る） | すべきだった・できた。しなかったことが多い（22-2） |
| `might have` / `could have` + 過去分詞（書き手がまだ知らない） | 〜したのかもしれない（22-2） |
| `Could you` / `Would you mind` + -ing / `It would be great if you could` | 依頼。してほしい（22-3） |
| `I'd` / `It would be better to` / `Would it make sense to` / `It might be worth` + -ing | 提案。直すかを任せているかは、札と任せる言葉で読む（22-3） |
| `This would` + 動詞 | レビューでは、今のコードで起きうる不具合の指摘のことが多い（22-3） |

## 手順：事実と頼みごとを取り出す

1. would・could・might・should の後ろを見る。have + 過去分詞なら過去のことが多い（`should have finished by tomorrow morning` のように、これからの時の語があれば、その時までに終わっているはずのこと）。原形なら今・これからのことが多いが、if が無く、back then・yesterday のような過去の時の語があれば、過去の習慣や、過去にできたことを言っていることが多い。said・thought の後ろの would は、過去から見たこれからのこと（22-1）
2. if があれば、if の中の動詞と本体の形を見る。if の中が現在形なら、そうなりうる条件。if の中が過去形（were）か had + 過去分詞で、本体に would・could・might があれば、事実と違う仮定のことが多い。本体が現在形・should・命令なら、本当にあったかもしれない過去の条件のことが多い
3. 事実と違う仮定と読む前に、書き手が事実を知っているかを前後の文で確かめる。知っていて逆を仮に置いているなら、if の中（if が無ければ、主語や前の文で仮に置いたこと）を逆にして、事実を取り出す。知らずに原因や場合を推し量っている（後ろの文で、確かめよう・試そうとしている）なら、逆にしない
4. レビューのコメントなら、頼んでいること（足す・直す・移す）を取り出し、札（`nit:`・`optional:`）・任せる言葉・マージを止めない言葉（`not a blocker`）・不具合を言う語・マージの条件で、直してほしいのか任せているのかを決める

::example{#were-to-remove-flag}

If we were to remove ... は、まだしていないことを仮に置く形（手順 2）。仮に今消したら古いアプリが動かなくなるので、I'd keep it（私なら残す）と提案している。フラグは、まだ消していない。

::example{#disk-alert-threshold}

would have noticed と had been で、過去の事実と違う仮定（手順 1〜3）。事実は、しきい値が 95% で、気づくのが遅れた。振り返りは、この形で、しきい値を 80% に下げる理由を書いている。

::example{#would-fail-no-email}

This would fail は、今のコードで起きうる不具合の指摘。before we merge（マージの前に）があるので、直すまではマージしないでほしい（手順 4）。

::example{#optional-worth-extracting}

It might be worth + -ing で提案しているが、前の optional: と、後ろの but it's fine as is（今のままでも構わない）で、直すかは任せている（手順 4）。
