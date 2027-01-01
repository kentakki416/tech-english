---
key: inanimate-subjects.practice
title: 練習：主語を読み替えて、自然な日本語にする
summary: 物・ことが主語の文は、主語を「〜で」「〜すると」にし、動詞の後ろの人・物を日本語の主語にする。形だけの It の文は、後ろのかたまりから読む。動詞は、日本語に合う語（できる・しない・分かる・かかる）に言い換える。言い換えた後に、誰が何をするか・どれだけ強いか・どれだけ確かかが、英文と同じかを確かめる。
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
      - "こうしておくと、JSON の形式が簡単になるので、ログをまとめて検索できる"
      - "すべてのログをまとめて検索すると、同じ JSON の形式にそろう"
      - "こうしておくと、すべてのログをまとめて簡単に検索できる"
    answer: 3
    hint_ja: "物差しの表の、This が主語の行と make it の行を見直す。"
    explanation_ja: "This は、前の文の全体（それぞれのサービスが、同じ JSON の形式でログを書くこと）で、「こうしておくと」と読む（23-1）。makes it easy to search ... の it は、後ろの to search all the logs at once（すべてのログをまとめて検索すること）の代わりの形だけの語（23-3）。合わせて「こうしておくと、すべてのログをまとめて簡単に検索できる」。「それぞれのサービスは、…検索できる」は、This を前の文の each service と読み、検索する側をサービスにしたもの。検索するのはログを読む人で、サービスではない。「JSON の形式が簡単になるので」は、make it easy の it を、前の文の the same JSON format と読んだもの。it の中身は後ろの to のかたまり。「検索すると、同じ JSON の形式にそろう」は、どちらが先かを逆にしたもの。形式をそろえたから、まとめて検索できる。"
    mistake_ja: "make it easy の it を、前の文の名詞（JSON format）と読みやすい。it の後ろに easy + to のかたまりが続いていたら、it の所にかたまりを入れて比べる。"
  - key: setting-keeps-trying
    type: fill_blank
    source: docs
    context_ja: クライアントの設定の説明
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。「この設定を入れると、接続が切れた後も、クライアントはつなぎ直そうとし続ける。」"
    sentence: "This setting keeps the client ____ (try) to reconnect after the connection drops."
    accepted: ["trying"]
    hint_ja: "物差しの表で、keep の 2 つの行を見直す。"
    explanation_ja: "keep + X + -ing は「X に〜させ続ける」で、「クライアントは、〜しようとし続ける」。X（the client）の後ろに -ing の trying を置く。from は付けない。from を付けた keeps the client from trying は「クライアントが〜しないようにする」で、和文と逆になる（23-2）。原形の try・to try は、keep + X の後ろの形にならない。"
    mistake_ja: "23-2 の keep + X + from -ing につられて、「しないようにする」と「し続ける」を取り違えやすい。from が無い keep + X + -ing は、「X に〜させ続ける」。"
  - key: output-shows-not-run
    type: reorder
    source: cli
    context_ja: マイグレーションのコマンドの説明
    prompt_ja: "「このコマンドの出力を見ると、どのマイグレーションがまだ流れていないかが分かる。」という意味になるように並べ替えてください。"
    tokens: ["shows", "this", "have", "The", "run", "migrations", "of", "yet.", "command", "not", "output", "which"]
    answers:
      - ["The", "output", "of", "this", "command", "shows", "which", "migrations", "have", "not", "run", "yet."]
    hint_ja: "物差しの表の show の行を見直す。"
    explanation_ja: "和文の「〜を見ると、〜が分かる」は、見る物を主語にした S shows + 名詞のかたまり で書く（23-2）。主語は The output of this command（このコマンドの出力）。shows の後ろは、which migrations have not run yet（どのマイグレーションがまだ流れていないか。18-3 の名詞のかたまり）。have not run yet は、今の時点でまだ流れていない（20-1）。yet. が文の終わり。The output shows which migrations of this command have not run yet. も語からは組めるが、「このコマンドのマイグレーション」になり、和文の「このコマンドの出力」と合わない。"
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
    explanation_ja: "S requires X は「S を使う（呼ぶ）には、X が要る」（23-2）。公開のエンドポイントを呼ぶには、API キーが要る。2 つめの文の it は、後ろの that のかたまりの代わりの形だけの語で、It is recommended that ... は「〜するとよい（勧める）」（23-3）。instead は「API キーの代わりに」で、社内のツールでは、サービスアカウントを勧めている。「使わなければならない」は、recommended を must（5-2）の強さで読んだもの。「API キーを使うには、公開のエンドポイントが要る」は、require の向きを逆にしたもの。要るのは、require の後ろの API キー。「社内のツールでも、…API キーを使うとよい」は、instead の向きを逆にしたもの。"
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
| -ing のかたまり・`This` が主語 | 〜すると・こうしておくと（23-1） |
| `S prevents / stops / keeps X from` + -ing | S があるので、X は〜しない・〜できない（23-2） |
| `S keeps X` + -ing・形容詞（from が無い） | S で、X は〜し続ける・〜のままになる（23-2） |
| `S requires X` | S を使う（呼ぶ）には、X が要る（23-2） |
| `S shows` / `S tells you`、`S means (that)` | S を見ると〜が分かる、S は〜ということだ（23-2） |
| `S walks you through`、`S takes you to` | S では〜を順に説明する、S を押すと〜に移る（23-2） |
| `S takes` + 時間、`S saves` + 時間 | S には〜かかる、S で〜が省ける（23-2） |
| `It is` + 形容詞・過去分詞 + `to` / `that` | 〜することを勧める・〜できる・〜しなくてよい（23-3） |
| `It takes (人)` + 時間 + `to` | 〜するのに、…かかる（23-3） |
| `It seems that`、`It turns out that` | 〜らしい、（調べてみると）〜と分かった（23-3） |
| `make it` + 形容詞 + `to` | 〜しやすくなる・〜できるようになる（23-3） |

## 手順：主語を読み替えて、言い換える

1. 文の主語を見つけ、物・こと（-ing のかたまり・This を含む）か、形だけの It かを決める。It なら、前の文の名詞と、後ろのかたまりを入れて比べる（19-1）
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

1 つめの文は It takes + 人 + 時間 + to の過去形で、「原因を見つけるのに、2 日かかった」。2 つめの文の It turned out that は、調べて分かったことで、seems（らしい）より確か。
