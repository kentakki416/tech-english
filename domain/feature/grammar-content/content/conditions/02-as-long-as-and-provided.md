---
key: conditions.as-long-as-and-provided
title: as long as / provided that ── 条件を満たす間だけ、満たすときだけ
summary: as long as と provided (that) は、本体が成り立つための条件を書く。条件が崩れたら、本体も成り立たない。名詞の後ろの provided（渡された）と見分ける。in case + 文 は条件ではなく、「〜に備えて、今やっておく」。
kind: read
minutes: 10
status: published
examples:
  - id: node-version-as-long-as
    source: docs
    context_ja: 動かす環境の説明
    en: "You can use any version of Node.js [[as long as it is 20 or later]]."
    ja: "20 以降である限り、Node.js のどの版を使ってもよい。"
  - id: session-as-long-as
    source: docs
    context_ja: サインインの説明
    en: "Your session stays active [[as long as the browser tab is open]]."
    ja: "ブラウザーのタブが開いている間は、セッションは有効なままになる。"
  - id: refund-provided
    source: docs
    context_ja: 料金のページ
    en: "Unused credits are refunded, [[provided that the request is made within 30 days]]."
    ja: "30 日以内に申請するという条件で、使っていないクレジットは返金される。"
  - id: merge-provided
    source: code_review
    context_ja: PR のレビューのコメント
    en: "I'm fine with merging this, [[provided the migration can be rolled back]]."
    ja: "マイグレーションを元に戻せるなら、これをマージしてよいと思います。"
  - id: token-provided-header
    source: api_reference
    context_ja: 認証の説明
    en: "The token [[provided in the header]] is checked before the request body is read."
    ja: "ヘッダーで渡されたトークンは、リクエストの本文を読む前に確かめられる。"
  - id: backup-in-case
    source: docs
    context_ja: アップグレードの手順
    en: "Back up the database before you upgrade, [[in case something goes wrong]]."
    ja: "何か問題が起きたときに備えて、アップグレードの前にデータベースをバックアップしてください。"
figures:
  - id: refund-provided-structure
    kind: sentence_diagram
    sentence: "Unused credits are refunded, provided that the request is made within 30 days."
    segments:
      - { text: "Unused credits", role: subject, label_ja: "主語" }
      - { text: "are refunded,", role: verb, label_ja: "本体（返金される）" }
      - { text: "provided that", role: connector, label_ja: "〜という条件で" }
      - { text: "the request is made within 30 days", role: modifier, label_ja: "条件（30 日以内に申請する）" }
    caption_ja: "本体は「返金される」。provided that の後ろは、本体が成り立つための条件で、30 日を過ぎてから申請しても返金されない。"
exercises:
  - key: token-as-long-as
    type: choice
    source: api_reference
    context_ja: SDK の認証の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The cached token is reused as long as it has not expired."
    choices:
      - "期限が切れるまで待ってから、キャッシュしたトークンを使い回す"
      - "期限が切れたら、キャッシュしたトークンを使い回す"
      - "期限が切れたかどうかに関係なく、キャッシュしたトークンを長く使い回す"
      - "期限が切れていない間は、キャッシュしたトークンを使い回す"
    answer: 3
    hint_ja: "「as long as ── 『〜である限り』『〜している間は』」で、as long as の後ろが本体の条件であることを確かめ、条件が崩れたら本体がどうなるかを考える。"
    explanation_ja: "as long as it has not expired は「期限が切れていない限り・切れていない間は」で、使い回すための条件。期限が切れたら、使い回さない。「切れるまで待ってから」は、as long as を until（〜するまで）のように読んだもの。「切れたら」は、has not expired の not を読み落としたもの。「関係なく長く使い回す」は、as long as を 1 語ずつ「長く」と訳したもの。"
    mistake_ja: "long を「長い」と読んで、「長く使い回す」と取りやすい。as long as は 3 語で 1 つの接続詞で、後ろに主語と動詞が続いたら「〜である限り」。"
  - key: sample-data-provided
    type: choice
    source: docs
    context_ja: SDK の README
    prompt_ja: "この文の provided は、どんな働きをしていますか。"
    sentence: "The sample data provided with the SDK is for testing only."
    choices:
      - "後ろの with the SDK を条件にしていて、「SDK があるという条件で」という意味"
      - "data を後ろから説明していて、「SDK に付けて渡された」という意味"
      - "文の動詞になっていて、「サンプルのデータが SDK を渡した」という意味"
      - "後ろの the SDK を説明していて、「用意された SDK」という意味"
    answer: 1
    hint_ja: "「provided が条件か、名詞の説明か」の表で、provided の直前の語と、後ろに主語と動詞が続くかを確かめる。"
    explanation_ja: "provided の直前は名詞 data で、後ろの with the SDK までが data の説明（SDK に付けて渡された）。主語は The sample data provided with the SDK のかたまりで、文の動詞は is（9-3 と同じ見分け方）。条件の provided なら後ろに主語と動詞が続く（provided you have the SDK）が、ここでは with the SDK という前置詞のかたまりしか無い。文の動詞は is なので、provided は文の動詞ではない。名詞の後ろの provided は前の名詞を説明する形で、後ろの the SDK を説明してはいない。"
    mistake_ja: "この節で provided (that) を読んだばかりなので、provided を見るとすぐ「〜という条件で」と読みやすい。後ろに主語と動詞が続くか、直前が名詞かを先に確かめる。"
  - key: logs-in-case
    type: fill_blank
    source: docs
    context_ja: 障害のときの手順
    prompt_ja: "「接続が切れたときに備えて、ログの写しを取っておいてください。」という意味になるように、空所に入る 2 語を入れてください。"
    sentence: "Keep a copy of the logs ____ the connection drops."
    accepted: ["in case"]
    hint_ja: "「in case は『〜に備えて』」の表で、今やっておくことの理由を書く形を探す。空所の後ろが名詞だけか、主語と動詞か（the connection drops）も確かめる。"
    explanation_ja: "接続が切れるかどうかに関係なく、今ログの写しを取っておく。「〜に備えて」は in case + 主語と動詞。if を入れると「接続が切れたら写しを取る」になり、切れた後では取れないことがある。in case of は後ろに名詞が来る形（7-4。in case of an error）で、the connection drops のような主語と動詞は続かない。"
    mistake_ja: "7-4 で覚えた in case of を思い出して、of まで書きやすい。後ろに主語と動詞が続くときは of を付けない。"
  - key: jobs-as-long-as
    type: reorder
    source: docs
    context_ja: ワーカーの説明
    prompt_ja: "「ワーカーが動いている間は、ジョブがキューから取り出される。」という意味になるように並べ替えてください。"
    tokens: ["as", "Jobs", "the", "are", "long", "pulled", "as", "from", "queue", "the", "worker", "is", "running."]
    answers:
      - ["Jobs", "are", "pulled", "from", "the", "queue", "as", "long", "as", "the", "worker", "is", "running."]
    hint_ja: "大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。本体（ジョブが取り出される）を先に組み、条件（ワーカーが動いている）を as long as で後ろに付ける。"
    explanation_ja: "本体は Jobs are pulled from the queue（ジョブがキューから取り出される）。その条件の as long as the worker is running（ワーカーが動いている間は）を後ろに付ける。ワーカーが止まったら、ジョブは取り出されない。"
    mistake_ja: "日本語の「〜の間は」が文の頭にあるので、as long as のかたまりを先に置きたくなる。語の中で大文字で始まるのは Jobs だけなので、本体から始め、条件を後ろに付ける。"
---

## as long as ── 「〜である限り」「〜している間は」

`as long as` は、本体が成り立つための条件を書く。5-3 の確認問題の `You may use any name for the config file, as long as it ends with .json.`（.json で終わる限り、どんな名前でもよい）のように、「その条件を満たしていれば」と読む。

::example{#node-version-as-long-as}

条件がしばらく続くこと（タブが開いている・ワーカーが動いている）なら、「〜している間は（ずっと）」と読める。

::example{#session-as-long-as}

裏を返すと、**条件が崩れたら、本体も成り立たない**。Node.js 18 は使えず、タブを閉じたらセッションは切れる。

| 場合 | セッションは |
| --- | --- |
| タブが開いている間 | 有効なまま |
| タブを閉じた後 | 切れる |

## provided (that) ── 「〜という条件で」

`provided (that)` / `providing (that)` も、本体が成り立つための条件を書く。if より「その条件を満たすときに限って」という感じが強く、料金・保証・規約の説明や、レビューで条件つきで認めるときに多い。`that` は省かれることが多い。

| 書かれている形 | 読み方 |
| --- | --- |
| `A as long as B` | B である限り A・B の間は A |
| `A provided (that) B` | B という条件で A |
| `A providing (that) B` | provided と同じ |

::figure{#refund-provided-structure}

::example{#refund-provided}

::example{#merge-provided}

どちらも、条件（30 日以内・元に戻せる）を満たさなければ、本体（返金される・マージしてよい）は成り立たない。

## provided が条件か、名詞の説明か

`provided` は provide（渡す・用意する）の過去分詞でもあり、9-1 のように名詞を後ろから説明する（`the data provided by the user`。ユーザーが渡したデータ）。どちらかは、`provided` の後ろに主語 + 動詞が続くかを先に見て決める。

| 見る所 | 読み方 |
| --- | --- |
| 後ろに主語 + 動詞（`provided it exists`） | 条件：〜という条件で |
| 直前が名詞で、後ろに主語 + 動詞が無い（`the key provided by ~`） | 9-1 の説明：渡された（名詞） |

::example{#token-provided-header}

`provided` の直前が名詞 `token` で、後ろの `in the header` までがその説明。その後ろに文の動詞 `is checked` がある。主語は `The token provided in the header` のかたまりで、`provided` は「渡された」（9-3 と同じ見分け方）。

## in case は「〜に備えて」

7-4 の `in case of ~`（〜の場合は）と違い、`in case` の後ろに主語と動詞が続く形は、ふつう「〜するといけないので・〜に備えて」。条件ではなく、**今やっておく** ことの理由を書く。

::example{#backup-in-case}

| 書かれている形 | A をするのは |
| --- | --- |
| `Do A if B.` | B のとき |
| `Do A in case B.` | 今（B に備えて） |
| `In case of B, do A.` | B の場合（7-4） |

:::note{tone="pitfall"}
`in case` を if と読むと、「何か問題が起きたら、バックアップする」になり、問題が起きた後では間に合わない。in case を if に近い意味で使う書き手もいるが、手順の文で命令形の後ろに付いた `in case ...` は、起きるかどうかに関係なく先にやっておくことと読む。
:::
