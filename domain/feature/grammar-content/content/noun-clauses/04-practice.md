---
key: noun-clauses.practice
title: 練習：名詞のかたまりをくくって、骨組みを読む
summary: that / whether / if / what / how のかたまりが文のどこにあっても、直前の語で働き（動詞の「何を」・主語・be 動詞や前置詞の後ろ・名詞の中身）を決め、かたまりの終わりを見つけて（ ）でくくると、残りの骨組みで文が読める。
kind: practice
minutes: 10
status: published
examples:
  - id: report-whether-how-long
    source: cli
    context_ja: テストの結果の出力の説明
    en: "The report shows [[whether each test passed]] and [[how long it took]]."
    ja: "レポートには、それぞれのテストが通ったかどうかと、かかった時間が出る。"
  - id: what-changed-is-that
    source: changelog
    en: "[[What changed in v4]] is [[that the parser now rejects empty input]]."
    ja: "v4 で変わったのは、パーサーが空の入力を受け付けなくなったことだ。"
  - id: check-if-free-stop-if-not
    source: docs
    context_ja: 起動の手順
    en: "Check [[if the port is free]], and stop the other process if it is not."
    ja: "ポートが空いているかどうかを確かめ、空いていなければ、もう 1 つのプロセスを止める。"
  - id: whether-or-not-docker
    source: docs
    context_ja: 手順書の冒頭
    en: "[[Whether or not you use Docker]], the steps below are the same."
    ja: "Docker を使っても使わなくても、下の手順は同じだ。"
  - id: guide-assumes-how-to
    source: docs
    context_ja: 手引きの冒頭
    en: "This guide assumes [[you know how to open a terminal]]."
    ja: "この手引きは、読む人がターミナルの開き方を知っていることを前提にしている。"
exercises:
  - key: linter-what-depends
    type: choice
    source: docs
    context_ja: リンターの設定の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "What the linter reports depends on which rules are enabled."
    choices:
      - "リンターは、どのルールが有効かを報告する"
      - "リンターが報告するかどうかは、どのルールが有効かで決まる"
      - "どのルールを有効にするかは、リンターが何を報告するかで決まる"
      - "リンターが何を報告するかは、どのルールが有効かで決まる"
    answer: 3
    hint_ja: "「手順：かたまりをくくって、骨組みを読む」の 3 のとおり、文の頭のかたまりを本体の動詞の手前でくくる。"
    explanation_ja: "What the linter reports（リンターが何を報告するか）が主語で、本体の動詞は depends on（〜で決まる）。reports の「何を」が欠けていて、what がそこに当たる。depends on の後ろの which rules are enabled（どのルールが有効か）も、1 つの名詞のかたまり。「リンターは、どのルールが有効かを報告する」は、What と depends on を読み落とし、reports を本体の動詞と読んだもの。「報告するかどうかは」は、reports の「何を」が欠けていることを読み落とし、What を whether と読んだもの。「どのルールを有効にするかは、…で決まる」は、depends on の向きを逆にしたもの。決まるのは主語の側（何を報告するか）。"
    mistake_ja: "文の頭の What the linter reports の reports を、文の動詞と読みやすい。文の頭の What・Whether から始まるかたまりは、本体の動詞の手前で終わる。reports の後ろに depends が続き、動詞が 2 つ並ぶので、前の reports がかたまりの中の動詞。"
  - key: check-whether-startup
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「この変更で起動が遅くなるかどうか、確かめてもらえますか。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "Could you check ____ this change makes startup slower?"
    accepted: ["whether", "if"]
    hint_ja: "「名詞のかたまりの物差し」の表で、動詞の後ろに「〜かどうか」を置く形を探す。"
    explanation_ja: "check の「何を」は、「この変更で起動が遅くなるかどうか」。後ろの this change makes startup slower は欠けの無い文で、それを「〜かどうか」にまとめるのは whether。check のような動詞の後ろなので、if も同じ意味で使える（18-2）。that にすると「起動が遅くなるということを確かめる」になり、遅くなると決めてしまう。"
    mistake_ja: "「確かめる」の後ろなので、4-2 の Make sure that や Verify that につられて that を入れやすい。that は「〜ということ」と言い切り、「〜かどうか」は whether か if。"
  - key: logs-which-worker
    type: reorder
    source: issue
    context_ja: 不具合の調べ方
    prompt_ja: "「ログを見れば、どのワーカーがそのジョブを処理したかが分かる。」という意味になるように並べ替えてください。"
    tokens: ["which", "The", "processed", "job.", "worker", "log", "shows", "the"]
    answers:
      - ["The", "log", "shows", "which", "worker", "processed", "the", "job."]
    hint_ja: "「手順：かたまりをくくって、骨組みを読む」の 4 のとおり、骨組み（ログが示す）を先に組み、shows の「何を」を「どの〜が…したか」のかたまりで続ける。"
    explanation_ja: "骨組みは The log shows（ログが示す）。shows の「何を」は which worker processed the job（どのワーカーがそのジョブを処理したか）で、which worker（どのワーカー）がかたまりの中の主語、processed が動詞。主語を問うかたまりなので、which worker のすぐ後ろに動詞が続く。The worker log shows which processed the job. のように、worker と log を並べて which だけをかたまりの頭に置く並びも組めるが、which だけでは「どのワーカー」と言えず、和文の意味に合う並びは 1 つ。"
    mistake_ja: "日本語の「どのワーカーが〜したか」が文の頭にあるので、which worker から始めたくなる。大文字で始まるのは The だけなので、The log shows から始め、分かる中身を後ろに続ける。"
  - key: caching-whether-or-not
    type: choice
    source: docs
    context_ja: 性能の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Whether or not caching is enabled, the first request after a restart may take a few seconds."
    choices:
      - "キャッシュを有効にしていてもいなくても、再起動の後の最初のリクエストには数秒かかることがある"
      - "キャッシュを有効にしているかどうかで、再起動の後の最初のリクエストにかかる時間が決まる"
      - "キャッシュを有効にしていないときだけ、再起動の後の最初のリクエストに数秒かかることがある"
      - "再起動の後の最初のリクエストに数秒かかるかどうかで、キャッシュが有効かどうかが分かる"
    answer: 0
    hint_ja: "18-2 の「気をつけること」で、文の頭の Whether のかたまりの後ろにカンマと文が続くときの読み方を確かめる。"
    explanation_ja: "Whether or not caching is enabled の後ろに、カンマと、主語の the first request after a restart + 動詞の may take がそろった文が続くので、Whether のかたまりは主語ではなく「〜でも〜でなくても」。キャッシュを有効にしていてもいなくても、再起動の後の最初のリクエストには数秒かかることがある。「有効にしているかどうかで…決まる」は、カンマの後ろがそろった文であることを読み落とし、Whether のかたまりを主語と読んだもの。カンマの後ろに、かたまりを受ける動詞（depends など）は無い。「有効にしていないときだけ」は、Whether or not を if not（〜でなければ）と読んだもの。「数秒かかるかどうかで…分かる」は、カンマの前後を入れ替えたもの。"
    mistake_ja: "Whether を見て、「〜かどうかは」と主語に読みやすい。Whether のかたまりの後ろにカンマと、主語 + 動詞 のそろった文があれば、「〜でも〜でなくても」で、本体は変わらない。"
  - key: test-checks-what-returns
    type: fill_blank
    source: code_comment
    context_ja: テストの説明
    prompt_ja: "「このテストは、API が返すものがスキーマと合っていることを確かめる。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "This test checks that ____ the API returns matches the schema."
    accepted: ["what"]
    hint_ja: "「手順：かたまりをくくって、骨組みを読む」の 1〜3 のとおり、that のかたまりの中の動詞 matches の主語を探し、空所の後ろの returns の「何を」が書かれているかを見る。"
    explanation_ja: "骨組みは This test checks（このテストは確かめる）で、checks の「何を」は that から文の終わりまで。that のかたまりの中の動詞は matches で、その主語が「空所 + the API returns」。returns の「何を」が欠けているので、欠けのある文をまとめて「〜するもの」にする what が入る。what the API returns（API が返すもの）が matches の主語で、the schema が matches の「何を」。whether・if・that は欠けの無い文に付くので、returns の「何を」が欠けたまま残る。"
    mistake_ja: "checks that の後ろなので、that のかたまりはもう始まっていて、空所に語は要らないと考えやすい。that のかたまりの中の matches にも主語が要り、その主語が what the API returns。"
---

## 名詞のかたまりの物差し

| 書かれている形 | 読み方 |
| --- | --- |
| 動詞・形容詞 + `that` + 文（that を省くことも多い） | 〜ということを（18-1） |
| be 動詞 + `that` + 文 | （主語は）〜ということだ（18-1） |
| 中身を持つ名詞（fact など）+ `that` + 欠けの無い文 | 〜という（名詞の中身。18-1） |
| 名詞 + `that` + 欠けのある文 | 名詞の説明（10 章） |
| 動詞 + `whether` / `if` + 文 | 〜かどうかを（18-2） |
| `Whether` + 文 + 動詞 ... | 〜かどうかは（18-2） |
| 前置詞 + `whether` + 文 | 〜かどうか（18-2） |
| `Whether or not A, B.` | A でもそうでなくても B（18-2） |
| `what` + 欠けのある文 | 〜するもの・何を〜か（18-3） |
| `how` / `how many` + 文 | どう〜か / どれほど〜か（18-3） |

## 手順：かたまりをくくって、骨組みを読む

1. that・whether・if・what・how（which・why・when・where）を見つけ、直前の語を見る（動詞・be 動詞・前置詞・名詞・文の頭）
2. 直前が名詞の that は、fact のような中身を持つ名詞で後ろに欠けが無ければ中身（18-1）、後ろに欠けがあれば説明（10 章）と決める。if は、直前が「確かめる・分かる・たずねる」の語なら「〜かどうか」、言い切った動作の後ろなら条件（15 章）と決める。let me know の後ろのようにどちらにも読めるときは、if の中の will を見る（will があれば「〜かどうか」のことが多い。頼む文の `if you'll …` は条件のこともあるが、どちらに読んでも知らせる中身はほぼ同じなので、迷ったら「〜かどうか」と読んでよい。18-2）
3. かたまりの終わりを決めて（ ）でくくる。文の頭のかたまりは、本体の動詞の手前まで。動詞のすぐ後ろに主語 + 動詞 が続いたら、that が省かれている（18-1）
4. くくったかたまりを 1 つの名詞に置き換えて、骨組み（1-2 の SV・SVO・SVC）を読む

::example{#report-whether-how-long}

(whether each test passed) と (how long it took) の 2 つのかたまりを and で並べて、shows の「何を」にしている。どちらのかたまりにも、中に主語 + 動詞（each test passed・it took）がある。

::example{#what-changed-is-that}

(What changed in v4) is (that ...) で、骨組みは「X は Y だ」の SVC。what はかたまりの中の主語に当たる（何が変わったか）。

::example{#check-if-free-stop-if-not}

1 つめの if は、確かめる語の Check の後ろで、確かめる中身なので「〜かどうか」（外すと Check の「何を」が欠ける）。2 つめの if は、言い切った動作の stop the other process（もう 1 つのプロセスを止める）の条件（空いていなければ）。if it is not は、if it is not free の free を省いた形。

::example{#whether-or-not-docker}

Whether のかたまりの後ろにカンマと、主語 + 動詞 のそろった文（the steps below are the same）が続くので、主語ではなく「〜でも〜でなくても」。

::example{#guide-assumes-how-to}

assumes のすぐ後ろに主語の you と動詞の know が続くので、that が省かれている。know の「何を」は how to open a terminal（ターミナルの開き方。12-1）。
