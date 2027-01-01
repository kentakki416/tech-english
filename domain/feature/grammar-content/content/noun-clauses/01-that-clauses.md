---
key: noun-clauses.that-clauses
title: that + 文 ── 「〜ということ」のかたまり
summary: 動詞の後ろの that + 主語 + 動詞 は「〜ということ」で、かたまり全体が 1 つの名詞として動詞の「何を」になる。be 動詞の後ろにも来る。that はよく省かれ、動詞のすぐ後ろに主語 + 動詞 が続いたら that を補って読む。fact・assumption のような中身を持つ名詞の後ろの that は、後ろが欠けの無い文なら、その名詞の中身を言う。
kind: read
minutes: 10
status: published
examples:
  - id: assumes-that-sorted
    source: api_reference
    context_ja: 探索の関数の説明
    en: "This function assumes [[that the input array is already sorted]]."
    ja: "この関数は、入力の配列がすでに並べ替えてあることを前提にしている。"
  - id: logs-show-that
    source: issue
    context_ja: 不具合の報告
    en: "The logs show [[that the job stopped before the upload finished]]."
    ja: "ログは、アップロードが終わる前にジョブが止まったことを示している。"
  - id: problem-is-that
    source: code_review
    context_ja: PR のレビューのコメント
    en: "The problem is [[that the cache is never cleared]]."
    ja: "問題は、キャッシュが一度も消されないことだ。"
  - id: docs-say-default
    source: chat
    en: "The docs say [[the default timeout is 30 seconds]]."
    ja: "ドキュメントには、タイムアウトの既定は 30 秒だと書いてある。"
  - id: aware-that-backups
    source: docs
    context_ja: プロジェクトの削除の説明
    en: "Be aware [[that deleting a project also deletes its backups]]."
    ja: "プロジェクトを消すと、そのバックアップも消えることに気をつけてください。"
  - id: rely-on-fact-that
    source: code_review
    context_ja: PR のレビューのコメント
    en: "These tests rely on [[the fact that IDs are assigned in order]]."
    ja: "これらのテストは、ID が順に振られるということを当てにしている。"
figures:
  - id: assumes-structure
    kind: sentence_diagram
    sentence: "This function assumes that the input array is already sorted."
    segments:
      - { text: "This function", role: subject, label_ja: "主語" }
      - { text: "assumes", role: verb, label_ja: "本体の動詞（前提にする）" }
      - { text: "that", role: connector, label_ja: "〜ということ（かたまりの始まり）" }
      - { text: "the input array is already sorted", role: object, label_ja: "何を（that から終わりまで）" }
    caption_ja: "that から文の終わりまでが 1 つのかたまりで、assumes の「何を」に当たる。かたまりの中にも、主語（the input array）と動詞（is sorted）がある。"
exercises:
  - key: guide-assumes-upgraded
    type: choice
    source: docs
    context_ja: 移行の手引きの冒頭
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "This migration guide assumes that you have already upgraded to v3."
    choices:
      - "この手引きのとおりに進めると、v3 に上がる"
      - "この手引きは、読む人がすでに v3 に上げてあることを前提にしている"
      - "この手引きは、読む人が v3 に上げたかどうかを確かめる"
      - "この手引きは、読む人が v3 に上げる前に読むものだ"
    answer: 1
    hint_ja: "「動詞の後ろの that は『〜ということ』」の表で assume の読み方を確かめ、that の後ろの have already upgraded が、済んだことか、これからのことかを見る。"
    explanation_ja: "assumes that ... は「〜ということを前提にする」。that の後ろの you have already upgraded to v3（読む人がすでに v3 に上げてある）が assumes の「何を」に当たるかたまりで、この手引きを読む前に済ませておくこと。「手引きのとおりに進めると、v3 に上がる」は、assumes（前提にする）を読み落とし、that のかたまりを手引きの結果と読んだもの。「上げたかどうかを確かめる」は、assumes を verify（確かめる）と読み、that を whether（〜かどうか。18-2）と読んだもの。「上げる前に読む」は、have already upgraded（すでに上げてある）の already を読み落とし、これからすることと読んだもの。"
    mistake_ja: "assume を「〜と思う」とだけ覚えていると、that の後ろを、この手引きの中ですることと読みやすい。assumes that ... の後ろは、読む人が先に満たしておく前提。"
  - key: retry-problem-is-that
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「問題は、やり直すたびに新しい接続を開いていることです。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The problem is ____ each retry opens a new connection."
    accepted: ["that"]
    hint_ja: "「be 動詞の後ろに来る『〜ということ』」で、The problem is の後ろに問題の中身を続ける形を確かめる。空所の後ろの文に、主語か「何を」が欠けているかも見る。"
    explanation_ja: "問題の中身の each retry opens a new connection（やり直すたびに新しい接続を開く）は、主語の each retry、動詞の opens、「何を」の a new connection がそろった欠けの無い文。これを be 動詞の後ろに 1 つの名詞として置くのが that（〜ということ）。The problem と that のかたまりがイコールになる SVC の文（1-2）。which は、後ろに主語か「何を」が欠けたかたまりを続ける説明の語（10-1）で、欠けの無い文の前には置かない。"
    mistake_ja: "日本語の「〜ことです」に当たる語を探して、what や which を入れやすい。後ろが欠けの無い文なら、「〜ということ」は that。"
  - key: script-fact-that
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「このスクリプトは、ファイルが名前の順に並んでいるということを当てにしている。」という意味になるように、空所に入るものを選んでください。"
    sentence: "The script relies on the fact ____ the files are sorted by name."
    choices: ["which", "what", "that", "if"]
    answer: 2
    hint_ja: "この節の最後の表と「気をつけること」で、空所の前の名詞（fact）が中身を持つ名詞かと、空所の後ろの文に主語か「何を」が欠けているかを確かめる。"
    explanation_ja: "空所の後ろの the files are sorted by name（ファイルが名前の順に並んでいる）は、主語も動詞もそろった欠けの無い文で、the fact（事実）の中身を言っている。名詞の後ろで中身を言うのは that（〜という）。「which」を選ぶのは、後ろの文に欠けが無いことを読み落とし、10 章の名詞の説明と読んだとき。which の後ろには、主語か「何を」が欠けたかたまりが続く。「what」を選ぶのは、空所の前に名詞の the fact があることを読み落としたとき。what は前に名詞を置かない（18-3）。「if」は「〜かどうか」か「〜なら」（18-2）で、「〜かどうかという事実」「〜なら事実」では、和文の「〜ということ」と合わない。"
    mistake_ja: "名詞のすぐ後ろなので、10 章の説明の which と同じと考えて which を選びやすい。fact のような中身を持つ名詞の後ろで、後ろが欠けの無い文なら、名詞の中身を言う that で、which には置き換えられない。"
  - key: docs-say-removed
    type: reorder
    source: chat
    context_ja: チャットでの返事
    prompt_ja: "「ドキュメントには、このオプションは v5 で消されたと書いてあります。」という意味になるように並べ替えてください。"
    tokens: ["option", "say", "in", "The", "was", "this", "docs", "v5.", "removed"]
    answers:
      - ["The", "docs", "say", "this", "option", "was", "removed", "in", "v5."]
    hint_ja: "「that は省かれる」のとおり、say の後ろに that を書かずに、すぐ主語 + 動詞 を続ける。大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "本体は The docs say（ドキュメントには〜と書いてある）。say の「何を」は this option was removed in v5（このオプションは v5 で消された）で、間の that が省かれている。動詞の say のすぐ後ろに、主語の this option と動詞の was removed が続く。"
    mistake_ja: "日本語の「このオプションは〜と書いてある」の順につられて、this option を文の頭に置きたくなる。大文字で始まるのは The だけなので、The docs say から始め、書いてある中身を後ろに続ける。"
---

## 動詞の後ろの that は「〜ということ」

4-2 で、`Make sure (that) ...`・`Note that ...` の後ろに、主語 + 動詞 のある文が続くのを読んだ。この that は、後ろの文をまとめて **「〜ということ」という 1 つの名詞** にする。かたまり全体が、前の動詞の「何を」に当たる（1-2 の SVO）。

::figure{#assumes-structure}

::example{#assumes-that-sorted}

that の後ろは、この関数を呼ぶ側が先に満たしておく前提。並べ替えていない配列を渡したときに正しい結果が返るとは、この文は言っていない。

::example{#logs-show-that}

that のかたまりは、文の終わりまで続くことが多い。この文では、かたまりの中に before のかたまり（アップロードが終わる前に）も入っている。

| 書かれている形 | 読み方 |
| --- | --- |
| `assume that ...` | 〜ということを前提にする |
| `show that ...` / `indicate that ...` | 〜ということを示す |
| `mean that ...` | 〜ということを表す・〜ということになる |
| `verify that ...` / `make sure that ...` | 〜ということを確かめる（4-2） |
| `say that ...` | 〜と言う・〜と書いてある |

be aware・be sure のように、形容詞の後ろにも that のかたまりが来る。

::example{#aware-that-backups}

aware（気づいている・知っている）の中身が、that のかたまり（プロジェクトを消すとバックアップも消えること）。`I'm sure (that) ...`（きっと〜だと思う）も同じ形。主語の位置に it を置いて、that のかたまりを後ろに回す `It is important that ...` の形は、後の章で扱う。

## be 動詞の後ろに来る「〜ということ」

that のかたまりは、be 動詞の後ろにも来る。

::example{#problem-is-that}

The problem（問題）と、that のかたまり（キャッシュが一度も消されないこと）がイコールになる SVC の文（1-2）。`The reason is that ...`（理由は〜ということだ）・`The good news is that ...`（よい知らせは〜ということだ）も同じ形で、that の後ろに中身が来る。

## that は省かれる

動詞の後ろの that は、よく省かれる。say・think・know・find・assume のような動詞の後ろと、チャットやレビューのくだけた文に多い。

::example{#docs-say-default}

**動詞のすぐ後ろに主語 + 動詞 が続いたら**、間に that を補って読む。動詞が 2 つ（say と is）並び、間につなぐ語が無いのは、that が省かれているしるし。tell・show は、間に人を挟んで `tell you (that) ...`・`show you (that) ...`（あなたに〜と伝える・示す）とも書く。人の後ろからがかたまりで、18-3 の `tells you how many ...` も同じ並び。

10-2 では、名詞のすぐ後ろに主語 + 動詞 が続く形（`the token you received`）を読んだ。どちらも that が省かれているが、直前の語で見分ける。

| 書かれている形 | 読み方 |
| --- | --- |
| 動詞 + 主語 + 動詞（`say the default is ...`） | that を補う。「〜ということを」（動詞の「何を」） |
| 名詞 + 主語 + 動詞（`the token you received`） | 名詞の説明（10-2）。説明の中に「何を」が欠けている |

## 名詞の後ろの that：中身を言うか、説明するか

10-1 の「気をつけること」で、名詞の説明の that は、後ろのかたまりに主語か「何を」が欠けている、と読んだ。fact（事実）・assumption（前提）・guarantee（保証）・risk（おそれ）・possibility（見込み）のような **中身を持つ名詞** の後ろの that には、もう 1 つ、**後ろが欠けの無い文で、名詞の中身を言う** 使い方がある。

::example{#rely-on-fact-that}

`IDs are assigned in order` は、主語も動詞もそろった欠けの無い文で、the fact の中身（ID が順に振られるということ）。

| 書かれている形 | 読み方 |
| --- | --- |
| `the fact that IDs are assigned in order` | 後ろに欠けが無い。fact の中身（ID が順に振られるという事実） |
| `the IDs that the database assigns` | assigns の「何を」が欠けている。IDs の説明（10-2） |
| `the reason that the build fails` | 後ろに欠けは無いが、reason の後ろなので説明（11-2。ビルドが落ちる理由） |

:::note{tone="pitfall"}
reason（理由）・time（時）・day（日）・way（しかた）の後ろの that は、後ろが欠けの無い文でも、11 章の「〜する理由・時・しかた」の説明。reason の後ろなら why、time・day の後ろなら when に置き換えられる（`the reason why the build fails`）。中身を言う that は、which にも why・when にも置き換えられない（`the fact which IDs are assigned in order` とは書かない）。
:::
