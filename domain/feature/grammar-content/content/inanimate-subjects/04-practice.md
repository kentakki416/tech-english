---
key: inanimate-subjects.practice
title: 練習：主語を読み替えて、自然な日本語にする
summary: 物・ことが主語の文は、主語を「〜で」「〜すると」にし、動詞の後ろの人・物を日本語の主語にする。形だけの It の文は、後ろのかたまりから読む（前を指す It とは、前の名詞とかたまりを入れて比べて見分ける。19-1）。動詞は、日本語に合う語（できる・しない・分かる・かかる）に言い換える。言い換えた後に、誰が何をするか・どれだけ強いか・どれだけ確かかが、英文と同じかを確かめる。
kind: practice
minutes: 9
status: published
examples:
  - id: feature-flags-let-easy
    source: docs
    context_ja: 機能フラグの説明
    en: "Feature flags [[let us ship]] code before a feature is finished and [[make it easy to]] turn the feature off if something goes wrong."
    ja: "機能フラグを使うと、機能ができあがる前でもコードをリリースでき、問題が起きたときは、その機能を簡単に止められる。"
  - id: error-tells-easy-to-fix
    source: api_reference
    context_ja: 入力の検査のエラーの説明
    en: "The error message [[tells you]] which field is missing, so [[it is easy to]] fix the request."
    ja: "エラーメッセージを見ると、どの項目が足りないかが分かるので、リクエストを直しやすい。"
  - id: detach-keeps-running
    source: cli
    context_ja: コマンドのヘルプ
    en: "The `--detach` flag [[keeps the server running]] after you close the terminal."
    ja: "`--detach` フラグを付けると、ターミナルを閉じた後も、サーバーは動き続ける。"
  - id: took-two-days-turned-out
    source: issue
    context_ja: 障害の振り返り
    en: "[[It took us]] two days [[to]] find the cause. [[It turned out that]] a cron job was deleting the temp files."
    ja: "原因を見つけるのに、2 日かかった。調べてみると、cron のジョブが一時ファイルを消していた。"
exercises:
  - key: json-logs-makes-it-easy
    type: choice
    source: docs
    context_ja: ログの仕組みの説明
    prompt_ja: "2 つめの文の意味として正しいものはどれですか。"
    sentence: "Each service writes its logs in the same JSON format. This makes it easy to search all the logs at once."
    choices:
      - "それぞれのサービスは、すべてのログをまとめて簡単に検索できる"
      - "すべてのログをまとめて検索するには、それぞれのサービスが同じ JSON の形式で書かなければならない"
      - "すべてのログをまとめて検索すると、同じ JSON の形式にそろう"
      - "こうしておくと、すべてのログをまとめて簡単に検索できる"
    answer: 3
    hint_ja: "物差しの表の、This が主語の行と make it の行を見直す。"
    explanation_ja: "This は、前の文の全体（それぞれのサービスが、同じ JSON の形式でログを書くこと）で、「こうしておくと」と読む（23-1）。makes it easy to search ... の it は、後ろの to search all the logs at once（すべてのログをまとめて検索すること）の代わりの形だけの語（23-3）。合わせて「こうしておくと、すべてのログをまとめて簡単に検索できる」。「それぞれのサービスは、…検索できる」は、This を前の文の each service と読み、検索する側をサービスにしたもの。検索するのはログを読む人で、サービスではない。「検索するには、…書かなければならない」は、makes it easy（しやすくする）を、しなければならない決まりと強く読み、どちらが先かも逆にしたもの。文は、形式をそろえた結果、検索しやすくなると言っているだけ。「検索すると、同じ JSON の形式にそろう」は、どちらが先かを逆にしたもの。形式をそろえたから、まとめて検索できる。"
    mistake_ja: "This を、前の文の主語の each service と読みやすい。This は、前の文の名詞 1 つのこともあるが、ここでは前の文で言ったこと全体（同じ形式で書くこと）。検索するのは、サービスではなくログを読む人。"
  - key: setting-keeps-trying
    type: fill_blank
    source: docs
    context_ja: クライアントの設定の説明
    prompt_ja: "「この設定を入れると、接続が切れた後も、クライアントはつなぎ直そうとし続ける。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "This setting keeps the client ____ to reconnect after the connection drops."
    accepted: ["trying", "attempting"]
    hint_ja: "物差しの表で、keep の 2 つの行を見直す。"
    explanation_ja: "keep + X + -ing は「X に〜させ続ける」で、「クライアントは、〜しようとし続ける」。X（the client）の後ろに、「〜しようとする」の try を -ing にした trying を置く（attempting も同じ意味で入る）。from は付けない。from を付けた keeps the client from trying は「クライアントが〜しないようにする」で、和文と逆になる（23-2）。原形の try・to try は、keep + X の後ろに続けにくい。"
    mistake_ja: "23-2 の keep + X + from -ing につられて、「しないようにする」と「し続ける」を取り違えやすい。from が無い keep + X + -ing は、「X に〜させ続ける」。"
  - key: output-shows-not-run
    type: reorder
    source: cli
    context_ja: マイグレーションのコマンドの説明
    prompt_ja: "「このコマンドの出力を見ると、どのマイグレーションがまだ適用されていないかが分かる。」という意味になるように並べ替えてください。"
    tokens: ["shows", "this", "have", "The", "applied", "migrations", "of", "yet.", "command", "not", "output", "which", "been"]
    answers:
      - ["The", "output", "of", "this", "command", "shows", "which", "migrations", "have", "not", "been", "applied", "yet."]
    hint_ja: "物差しの表の show の行を見直す。"
    explanation_ja: "和文の「〜を見ると、〜が分かる」は、見る物を主語にした S shows + which などのかたまり で書く（23-2）。主語は The output of this command（このコマンドの出力）。shows の後ろは、which migrations have not been applied yet（どのマイグレーションがまだ適用されていないか。18-3 の名詞のかたまり）。have not been applied yet は、受け身の現在完了で、今の時点でまだ適用されていない（20-1）。yet. が文の終わり。The output shows which migrations of this command have not been applied yet. も語からは組めるが、「このコマンドのマイグレーション」になり、和文の「このコマンドの出力」と合わない。"
    mistake_ja: "和文の「〜を見ると」につられて、見る人（you）を主語にする形を探しやすい。語に you は無いので、見る物の The output of this command を主語にし、shows の後ろに分かることを続ける。"
  - key: public-require-recommended
    type: choice
    source: docs
    context_ja: 認証の説明
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "Public endpoints require an API key. For internal tools, it is recommended that you use a service account instead."
    choices:
      - "公開のエンドポイントを呼ぶには、API キーが要る。社内のツールでは、代わりにサービスアカウントを使うとよい"
      - "公開のエンドポイントを呼ぶには、API キーが要る。社内のツールでは、代わりにサービスアカウントを使わなければならない"
      - "API キーを使うには、公開のエンドポイントが要る。社内のツールでは、代わりにサービスアカウントを使うとよい"
      - "公開のエンドポイントを呼ぶには、API キーが要る。社内のツールでも、サービスアカウントの代わりに API キーを使うとよい"
    answer: 0
    hint_ja: "物差しの表の require の行と、It is recommended の行を見直す。"
    explanation_ja: "S requires X は「S には（S を使う・呼ぶには）、X が要る」（23-2）。公開のエンドポイントを呼ぶには、API キーが要る。2 つめの文の it は、後ろの that のかたまりの代わりの形だけの語で、It is recommended that ... は「〜するとよい（勧める）」（23-3）。instead は「API キーの代わりに」で、社内のツールでは、サービスアカウントを勧めている。「使わなければならない」は、recommended を must（5-2）の強さで読んだもの。「API キーを使うには、公開のエンドポイントが要る」は、require の向きを逆にしたもの。要るのは、require の後ろの API キー。「社内のツールでも、…API キーを使うとよい」は、instead の向きを逆にしたもの。"
    mistake_ja: "recommended を「推奨」と覚えていても、日本語にするときに「〜しなければならない」と強くしやすい。It is recommended that ... は「〜するとよい」で、守らなくても誤りにはならない。"
  - key: firewall-seems-keeping
    type: choice
    source: chat
    context_ja: 障害の調べの途中のやりとり
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "It seems that the firewall is keeping the worker from reaching the database."
    choices:
      - "ファイアウォールのおかげで、ワーカーはデータベースにつながり続けているようだ"
      - "ワーカーがデータベースにつながらないように、ファイアウォールを設定したらしい"
      - "ファイアウォールのせいで、ワーカーがデータベースにつながらないようだ"
      - "ファイアウォールのせいで、ワーカーがデータベースにつながらないと分かった"
    answer: 2
    hint_ja: "物差しの表の keep の行と、It seems の行を見直す。"
    explanation_ja: "It seems that ... は「〜らしい・〜ようだ」で、書き手の見立て（23-3）。that の後ろは keep + the worker + from reaching ...（ワーカーがデータベースにつながらないようにする）で、ファイアウォールを「〜のせいで」にし、ワーカーを主語にする（23-2）。「つながり続けているようだ」は、from を読み落とし、keep + X + -ing（〜させ続ける）と読んだもの。「つながらないように、…設定したらしい」は、keep ... from を、誰かがわざとした目的と読んだもの。文は、ファイアウォールが今そうしている、と言うだけ。「つながらないと分かった」は、seems を turns out（分かった）のように言い切ったもの。まだ確かめていない見立て。"
    mistake_ja: "keeping を「続けている」と読み、from を読み落としやすい。keep の後ろに X + from があれば、「X が〜しないようにする」。"
---

## 物差し：書かれている形と、日本語にするとき

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `S allows / enables X to` + 動詞、`S lets X` + 原形 | S を使うと（S で）、X は〜できる（23-1） |
| `S makes X` + 形容詞・動詞の原形 | S で（S のせいで）、X が〜になる・〜する（23-1） |
| -ing のかたまり・`This` が主語 | 〜すると。This が前の文の全体なら、こうしておくと・これで（望まない結果なら、このせいで）。名詞 1 つなら、その名詞を入れて読む（19-2）（23-1） |
| `S prevents / stops / keeps X from` + -ing | S があるので、X は〜しない・〜できない（23-2） |
| `S keeps X` + -ing・形容詞（from が無い） | S で、X は〜し続ける・〜のままになる（23-2） |
| `S prevents X`（X が名詞だけで、後ろに from も -ing も無い） | S で、X が防げる（23-2） |
| `S requires X` | S には（S を使う・呼ぶには）、X が要る（23-2） |
| `S shows` / `S tells you` + which などのかたまり | S を見ると〜が分かる（23-2） |
| `S shows` + 名詞（S が画面・表・出力） | S には〜が表示される・出る（23-2） |
| `S means (that)` + 文、`S means` + -ing | S は〜ということだ、S すると〜することになる（23-2） |
| `S walks you through`、`S takes you to` | S では〜を順に説明する、S を押すと〜に移る（23-2） |
| `S takes` + 時間、`S saves` + 時間 | S には〜かかる、S で〜が省ける（23-2） |
| `It is` + 形容詞・過去分詞 + `to` / `that` | 形容詞に合わせる。recommended は勧める、possible はできる（起きてほしくないことなら、することがある）、not necessary はしなくてよい、important は大事だ（23-3） |
| `It takes (人)` + 時間 + `to` | 〜するのに、…かかる（23-3） |
| `It seems that`、`It turns out that` | 〜らしい、〜と分かった・実は〜だった（23-3） |
| `make it` + 形容詞 + `to` | 形容詞に合わせる。easy は〜しやすくなる、possible は〜できるようになる、difficult は〜しにくくなる（23-3） |

## 手順：主語を読み替えて、言い換える

1. 文の主語を見つけ、物・こと（-ing のかたまり・This を含む）か、形だけの It かを決める。It なら、前の文の名詞と、後ろのかたまりの両方を入れて比べ、前の名詞では通らず、かたまりなら通るときを形だけの It とする（19-1）。`It seems`・`It turns out that` は、比べずに決まった形として読む（23-3）
2. 物・ことが主語なら、主語を「〜を使うと」「〜で」「〜すると」にし、動詞の後ろの人・物を日本語の主語にする。形だけの It なら、後ろのかたまりから読む
3. 動詞を、物差しの表で日本語に合う語に言い換える（できる・しない・分かる・かかる・移る）。keep は、後ろに from が有るかを先に見る
4. 言い換えた日本語で、誰が何をするか（誰ができるか・何が起きないか）と、強さ（勧める・しなくてよい）・確かさ（らしい・分かった）が、英文と同じかを確かめる

::example{#feature-flags-let-easy}

1 つの主語（Feature flags）に、let と make の 2 つの動詞が and でつながっている。let us ship は「（私たちが）リリースできる」。us は書いた側のチームで、読む人の you とは違うが、日本語ではどちらも訳さないことが多い。make it easy to turn ... off の it は、後ろの to のかたまりの代わりで、「その機能を簡単に止められる」。

::example{#error-tells-easy-to-fix}

tells you は「〜を見ると分かる」。so の後ろの it is easy to fix the request の it は、後ろの to のかたまり（リクエストを直すこと）の代わりで、前のエラーメッセージを指さない。エラーメッセージを入れると「エラーメッセージは、リクエストを直しやすい」になり、通らない。

::example{#detach-keeps-running}

keep + the server + running で、from が無いので「サーバーを動かし続ける」。23-2 の keep + X + from -ing（X が〜しないようにする）とは、意味が逆になる。

::example{#took-two-days-turned-out}

1 つめの文は It takes + 人 + 時間 + to の過去形で、「原因を見つけるのに、2 日かかった」。2 つめの文の It turned out that は、原因を探した流れの後なので、「調べてみると、〜と分かった」と読む。seems（らしい）より確か。
