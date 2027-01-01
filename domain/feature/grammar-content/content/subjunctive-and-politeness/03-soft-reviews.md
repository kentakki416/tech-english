---
key: subjunctive-and-politeness.soft-reviews
title: would・could・might ── レビューの柔らかい指摘を読む
summary: "レビューのコメントは、would・could・might で頼みや提案を柔らかくすることが多い。Would you mind + -ing? と It would be great if you could ... は依頼、I'd ... と It would be better to ... と It might be worth + -ing は提案、This would + 動詞は、多くは不具合の指摘。形が柔らかくても、直してほしいことが多い。直すかを任せているかは、nit: のような札と、but up to you のような任せる言葉で読む。"
kind: read
minutes: 10
status: published
examples:
  - id: mind-splitting-pr
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[Would you mind splitting]] this PR into two? The refactoring and the new feature are hard to review together."
    ja: "この PR を 2 つに分けてもらえますか。リファクタリングと新しい機能は、一緒だとレビューしにくいので。"
  - id: great-if-you-could
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[It would be great if you could]] add a comment explaining this timeout value."
    ja: "このタイムアウトの値の理由を説明するコメントを足してもらえると助かります。"
  - id: id-rename-data
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[I'd rename]] `data` to `userProfile`, so readers know what it holds."
    ja: "私なら `data` を `userProfile` という名前にします。何が入っているかが、読む人に分かるので。"
  - id: worth-adding-retry
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[It might be worth adding]] a retry here, since this call goes over the network."
    ja: "この呼び出しはネットワークを通るので、ここにリトライを足すことを考えてもよいかもしれません。"
  - id: would-throw-if-empty
    source: code_review
    context_ja: PR のレビューのコメント
    en: "This [[would throw]] if `items` is empty. [[Could you]] add a check?"
    ja: "`items` が空だと、ここで例外が投げられてしまいます。確かめる処理を足してもらえますか。"
  - id: nit-feel-free
    source: code_review
    context_ja: PR のレビューのコメント
    en: "nit: [[I'd]] use `const` here, but feel free to ignore this."
    ja: "細かい点ですが、私ならここは `const` にします。気にしなくても構いません。"
exercises:
  - key: email-twice-idempotent
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "このコメントで、レビュアーが言っていることとして正しいものはどれですか。"
    sentence: "This would send the email twice if the job is retried. Could we make it idempotent?"
    choices:
      - "ジョブがやり直されるとメールが 2 回送られるのは決まった動きなので、このままでよい"
      - "ジョブがやり直されるとメールが 2 回送られてしまうので、何度流しても同じ結果になるように直してほしい"
      - "今のコードではメールは 2 回送られないが、念のため、何度流しても同じ結果になるようにしてもよい"
      - "メールが 2 回送られるかは分からないので、直すかは書いた人に任せる"
    answer: 1
    hint_ja: "この節の「指摘 ── This would + 動詞」の見出しの段落と、最後の表を見直す。"
    explanation_ja: "This would send the email twice ... は、if の中が現在形の is で、ジョブのやり直しは実際に起きうる。レビュアーは、今のコードではやり直しのたびにメールが 2 回送られてしまう、という不具合を柔らかく指摘している。Could we make it idempotent?（冪等に〈何度流しても同じ結果に〉できますか）は、直し方の依頼。「決まった動きなので、このままでよい」は、would の文を仕様を言う文と読み、後ろの Could we ...? を読み落としたもの。決まった動きを言うなら、would を使わずに The job sends ... のように現在形で書くことが多い。「今のコードでは 2 回送られないが」は、would を 22-1 の事実と違う仮定と読んだもの。if の中が現在形なので、今のコードで起きうること。「分からないので、任せる」は、柔らかい形を弱い頼みと読んだもの。nit: や but up to you のような任せる言葉は無い。"
    mistake_ja: "would を見て、22-1 の事実と違う仮定と読み、今のコードでは起きないと考えやすい。if の中が現在形なら実際に起きうることで、ここの This would + 動詞は不具合の指摘。"
  - key: mind-moving-helper
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「このヘルパーを `utils` フォルダーに移してもらえますか。」という意味になるように、（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Would you mind ____ (move) this helper to the `utils` folder?"
    accepted: ["moving"]
    hint_ja: "この節の「依頼 ── してほしいこと」の見出しの表の、Would you mind の行を見直す。"
    explanation_ja: "Would you mind + -ing? は「〜してもらえますか」という丁寧な依頼。mind（嫌だと思う）の後ろに動詞を続けるときは -ing で、move は e を取って moving。「to move」は、want・need のように to を続ける動詞の形で、mind の後ろには置かない（13-1 で読んだ avoid・consider のように、後ろに -ing を続ける動詞と同じ）。原形の「move」も、mind の後ろには置けない。"
    mistake_ja: "「移してもらえますか」から、to move や原形の move を入れやすい。依頼の Would you mind の後ろに動詞を続けるときは -ing で、e を取って moving と書く。"
  - key: better-read-env-var
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「この値は、環境変数から読むほうがよいと思います。」という意味になるように並べ替えてください。"
    tokens: ["value", "It", "from", "better", "an", "to", "would", "read", "variable.", "be", "this", "environment"]
    answers:
      - ["It", "would", "be", "better", "to", "read", "this", "value", "from", "an", "environment", "variable."]
    hint_ja: "この節の「提案 ── 私ならこうする」の見出しの表から、「〜するほうがよいと思う」に当たる形を探し、大文字で始まる語から組む。"
    explanation_ja: "It would be better to + 原形で「〜するほうがよいと思う」。It is better to ... と言い切らずに、would で提案として柔らかくしている。to の後ろは read this value from an environment variable（この値を環境変数から読む）。environment は母音で始まるので、前は a ではなく an。名詞を入れ替えた read an environment variable from this value も語からは組めるが、「この値から環境変数を読む」になり、和文と合わない。It は、後ろの to のかたまりの代わりに置いた形だけの語（19-1 の「気をつけること」）。"
    mistake_ja: "和文の「この値は」から、this value を主語にして前に置きたくなる。大文字で始まるのは It だけなので、It would be better to から始め、to の後ろに read this value を続ける。"
  - key: optional-not-blocker
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "このコメントで、レビュアーが言っていることとして正しいものはどれですか。"
    sentence: "optional: You might want to extract this into a helper. Not a blocker."
    choices:
      - "ヘルパーに切り出すまで、マージしないでほしい"
      - "ヘルパーに切り出すと不具合が出るので、切り出さないでほしい"
      - "ヘルパーに切り出すかは任せる。切り出さなくてもマージしてよい"
      - "レビュアーが後で、ヘルパーに切り出しておく"
    answer: 2
    hint_ja: "この節の最後の表で、コメントの前と後ろの語がどの行に当たるかを見る。"
    explanation_ja: "前の optional:（任意）で、切り出すかは書いた人に任せている。後ろの Not a blocker.（マージを止めるものではない）で、切り出さなくてもマージしてよい。後ろに後で直してほしいという文も無い。You might want to ...（5-3）は柔らかい提案で、切り出したほうがよいとは思っている。「切り出すまでマージしないでほしい」は、柔らかい形の中身はいつも直してほしいことだと考え、札と任せる言葉を読み落としたもの。「不具合が出るので、切り出さないでほしい」は、提案を逆に読んだもの。不具合を言う語（would break など）は無い。「レビュアーが後で切り出しておく」は、You might want to を、レビュアーがすることと読んだもの。主語は You（書いた人）。"
    mistake_ja: "柔らかい形でも直してほしいことが多い、と覚えて、切り出すまでマージできないと読みやすい。optional: で直すかは任されていて、Not a blocker. でマージは止めていない。"
---

## 過去の形で、一歩引いて言う

5-1 で `Could you ...?`（〜していただけますか）を、5-3 で `You might want to ...`（〜したほうがいいかもしれません）を、丁寧な依頼と柔らかい提案として読んだ。would・could・might は will・can・may の過去の形で、過去の形にすると、今から一歩離れた言い方になる（22-1 の、事実から離れた仮定と同じ考え方）。レビューのコメントは、この過去の形で、頼みや提案を柔らかくすることが多い。

## 依頼 ── してほしいこと

| 書かれている形 | 読み方 |
| --- | --- |
| `Could you` / `Would you` + 原形? | 〜してもらえますか（5-1） |
| `Would you mind` + -ing? | 〜してもらえますか（さらに丁寧）。mind の後ろに動詞を続けるときは -ing |
| `It would be great if you could` + 原形 | 〜してもらえると助かります |

::example{#mind-splitting-pr}

mind は「嫌だと思う」で、直訳は「PR を 2 つに分けるのは嫌ですか」。レビューでは「分けてもらえますか」という依頼として読む。

`Would you mind if I push a fix to your branch?`（あなたのブランチに、私が直しを push してもよいですか）のように、Would you mind if I ...? は、自分が〜してよいかを聞く形で、相手への頼みではない。直すのはレビュアーのほう。

::example{#great-if-you-could}

形は 22-1 と同じ過去形の if と would・could で、仮にそうしてもらえたら助かる、と一歩引いて頼んでいる。ただし、if の中を逆にして「足せないだろう」と読まない。コメントを足してほしい、という依頼として読む。

## 提案 ── 私ならこうする

| 書かれている形 | 読み方 |
| --- | --- |
| `I would` / `I'd` + 原形 | 私なら〜する（あなたも〜してはどうか） |
| `It would be better to` + 原形 / `I'd suggest` + -ing | 〜するほうがよいと思う |
| `Would it make sense to` + 原形? | 〜するのはどうでしょうか |
| `You might want to` + 原形 / `It might be worth` + -ing | 〜したほうがいいかもしれない・〜する価値があるかもしれない（5-3） |
| `I wonder if` / `I'm not sure` + 文 | 〜したほうがよいのでは・〜で大丈夫だろうか、と提案や心配を問いの形で言う。理由が付いていれば、勧めていることが多い |

::example{#id-rename-data}

I'd は I would で、「（私があなたなら）私は〜する」。レビュアーが自分で名前を変える予定ではなく、書いた人に名前を変えることを勧めている。

::example{#worth-adding-retry}

worth の後ろに動詞を続けるときは -ing（`It might be worth a look.` のように、名詞を続けることもある）。「足す価値があるかもしれない」と控えめに言い、since の後ろで理由（ネットワークを通る呼び出しは、失敗することがある）を添えている。

`I wonder if this should live in the shared package, since the admin app needs it too.`（管理画面でも使うので、これは共通のパッケージに置くべきではないでしょうか）のように、I wonder if の後ろに理由が付いていれば、問いの形で勧めている。理由が無く、本当に迷っていることを書いているだけのこともあるので、後ろの文と、任せる言葉があるかで読む。

## 指摘 ── This would + 動詞

::example{#would-throw-if-empty}

This would throw ... は、22-1 の would と同じく「（そうなったら）〜してしまう」と、結果を言い切らずに言う。ただし if の中は現在形の is で、items が空のことは実際に起こりうる。レビュアーは、今のコードの不具合を指摘している。次の Could you ...? で、直し方を頼んでいる。

## 強さは、札と任せる言葉で読む

柔らかい形は、どれも弱い頼みに見える。しかし、レビューの柔らかい言い方は礼儀の形で、中身は「直してほしい」ことが多い。直すかを任せているかは、次の手がかりで読む。

| 手がかり | 読み方 |
| --- | --- |
| 前に付いた札（`nit:`・`optional:`・`minor:`） | 細かい点・任意。直さなくてもマージしてよいことが多い |
| 任せる言葉（`but up to you`・`feel free to ignore`） | 直すかは書いた人に任せる |
| マージを止めない言葉（`not a blocker`） | このままマージしてよい。`Not a blocker, but please fix this in a follow-up.` のように、後で直してほしいこともあるので、後ろの文で読む |
| 不具合を言う語（`would throw`・`would break`・`would leak`） | 直してほしいことが多い |
| マージの条件（`before we merge`・`I'd rather not merge this until ...`） | 条件を満たすまでマージしないでほしい |

::example{#nit-feel-free}

I'd で提案しているが、前の nit:（細かい点）と、後ろの feel free to ignore this（気にしなくてよい）で、直すかは書いた人に任せている。

:::note{tone="tip"}
自分で書くときは、命令の `Rename this.` を、依頼（`Could you rename this?`）か提案（`I'd rename this to ...`・`It would be better to rename this.`）に書き換える。直してほしいなら、柔らかい形のまま、理由（`so readers know ...`）とマージの条件（`before we merge`）を添える。任せるなら、`nit:` や `but up to you` を書く。
:::
