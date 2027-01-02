---
key: negation-scope.all-or-some
title: no と not all ── 1 つも無いか、全部ではないか
summary: no・none・never・neither は、当てはまるものが 1 つも無いこと（1 つも・どんなときも・どちらも〜ない）を言う。not all・not every・not always・not both は「全部（いつも・両方）〜というわけではない」で、当てはまるものもある、と読むことが多い。all ... not は両方に読めることがあるので、数や次の文で決める。not の後ろで or が 2 つを並べると、ふつう「どちらも〜ない」。
kind: read
minutes: 10
status: published
examples:
  - id: not-all-endpoints-paginate
    source: api_reference
    context_ja: API リファレンスの「ページ送り」の説明
    en: "[[Not all]] endpoints support pagination. The reference for each endpoint says whether it does."
    ja: "ページ送りに対応しているエンドポイントは、全部ではない。対応しているかは、各エンドポイントのリファレンスに書いてある。"
  - id: none-of-replicas
    source: log
    context_ja: データベースの切り替えのログ
    en: "Failover aborted: [[none of]] the replicas responded within 5 seconds."
    ja: "フェイルオーバーを取りやめた：5 秒以内に応答したレプリカは、1 つも無かった。"
  - id: email-not-always-present
    source: api_reference
    context_ja: ユーザーの情報を返す API の説明
    en: "The `email` field is [[not always]] present. It is left out when the user has chosen to hide it."
    ja: "`email` の項目は、いつもあるわけではない。ユーザーが隠すことを選んだときは省かれる。"
  - id: client-never-retries-post
    source: docs
    context_ja: HTTP のクライアントのライブラリの説明
    en: "The client [[never]] retries a `POST` request on its own."
    ja: "このクライアントは、POST のリクエストを自分からやり直すことは無い（どんな場合も）。"
  - id: force-dry-run-together
    source: cli
    context_ja: コマンドのエラー
    en: "Error: `--force` and `--dry-run` [[cannot be used together]]."
    ja: "エラー：--force と --dry-run は、一緒には使えない。"
  - id: do-not-edit-or-delete
    source: docs
    context_ja: リポジトリの README
    en: "[[Do not edit or delete]] the files in `generated/`. They are rebuilt on every build."
    ja: "generated/ の中のファイルは、書き換えも削除もしないこと。ビルドのたびに作り直される。"
exercises:
  - key: regions-not-all-gpu
    type: choice
    source: docs
    context_ja: クラウドのインスタンスの種類の説明
    prompt_ja: "この説明から言えるものはどれですか。"
    sentence: "Not all regions offer GPU instances. The table below lists the regions that do."
    choices:
      - "GPU のインスタンスを出しているリージョンは無く、表は出す予定のリージョンの一覧"
      - "GPU のインスタンスを出すリージョンは一部で、表はそれを出しているリージョンの一覧"
      - "どのリージョンも GPU のインスタンスを出していて、表はそのうちの主なリージョンの一覧"
      - "GPU のインスタンスを出すリージョンは一部で、表はそれを出していないリージョンの一覧"
    answer: 1
    hint_ja: "この節の最初の表と、その下の「気をつけること」を見直す。"
    explanation_ja: "Not all regions offer GPU instances は「GPU のインスタンスを出しているリージョンは、全部ではない」。2 つめの文の the regions that do の do は、前の文の offer GPU instances を受けていて、「出しているリージョン」。だから、出しているリージョンは一部で、表はそのリージョンの一覧。「出しているリージョンは無く」は、not all を「1 つも〜ない」と読み、do も「出す予定」とこれからのことに読んだもの。「どのリージョンも出していて」は、Not を読み落としたもの。「出していないリージョンの一覧」は、do を、打ち消した側（出していない）と読んだもの。"
    mistake_ja: "Not all を「全部〜ない」と訳して、1 つも出していないと読みやすい。not all は「全部〜というわけではない」で、この文では、出しているリージョンが 2 つめの文の表に並ぶ。"
  - key: specify-both-flags
    type: fill_blank
    source: cli
    context_ja: コマンドのエラー
    prompt_ja: "「--all と --name を両方指定することはできません（どちらか 1 つなら指定できます）。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "Error: You cannot specify ____ `--all` and `--name`."
    accepted: ["both"]
    hint_ja: "「両方か、どちらもか」の見出しの段落を見直す。"
    explanation_ja: "cannot specify both A and B は「A と B を両方は指定できない」で、打ち消しているのは「両方を一緒に」。片方だけなら指定できる、と読める。either を入れた形は、either A or B と or で続けるので、and の前には入らない。cannot specify either --all or --name と書けば「どちらも指定できない」になり、和文と違う。"
    mistake_ja: "和文の「どちらか 1 つなら」から either を入れやすい。この文は and で 2 つを並べていて、「両方は〜できない」と言う 1 語は both。"
  - key: webhook-not-always-order
    type: choice
    source: api_reference
    context_ja: Webhook の説明
    prompt_ja: "この説明から言えるものはどれですか。"
    sentence: "Webhook events are not always delivered in order. Use the `sequence` field to sort them."
    choices:
      - "順に届くことは無いので、受け取った側で sequence を使って並べ直す"
      - "いつも順に届くので、sequence は届いた順を確かめるためだけに使う"
      - "順に届くとは限らないので、送る側に sequence の順で送るように頼む"
      - "順に届くとは限らないので、受け取った側で sequence を使って並べ直す"
    answer: 3
    hint_ja: "「always・never・not always」の見出しの後ろの段落を見直す。"
    explanation_ja: "not always delivered in order は「いつも順に届くわけではない」で、順に届くことも、入れ替わって届くこともある。2 つめの文の Use ... to sort them は、受け取った側への指示で、sequence（イベントの通し番号）を使って並べ直すように言っている。「順に届くことは無い」は、not always を never（どんなときも〜ない）と読んだもの。「いつも順に届く」は、not を読み落としたもの。「送る側に sequence の順で送るように頼む」は、1 つめの文は読めているが、2 つめの文を、送る側への頼みと読んだもの。並べ直すのは受け取る側。"
    mistake_ja: "not always を「いつも〜ない」と訳して、一度も順に届かないと読みやすい。not always は「いつも〜というわけではない」で、この文では、順に届くときも、入れ替わるときもある。"
  - key: every-setting-without-restart
    type: reorder
    source: docs
    context_ja: 設定の説明
    prompt_ja: "「すべての設定が、再起動せずに反映されるわけではありません。」という意味になるように並べ替えてください。"
    tokens: ["takes", "Not", "without", "every", "a", "setting", "effect", "restart."]
    answers:
      - ["Not", "every", "setting", "takes", "effect", "without", "a", "restart."]
    hint_ja: "この節の最初の表で、「全部〜というわけではない」の行を見直す。大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "「すべての〜が…というわけではない」は、Not every + 単数の名詞で文を始める（Not every setting）。動詞は takes effect（反映される）で、every の後ろの名詞は単数なので takes。without a restart は「再起動なしで」。再起動せずに反映される設定もあるが、全部ではない、という文になる。この和文のように一部だと言うなら、Not every を文の頭に置くと、この節の all ... not の文のように 2 つに読まれにくい。"
    mistake_ja: "和文の「〜わけではありません」が文の終わりにあるので、not を動詞の近くに置きたくなる。語に does が無く、Not は大文字で文の頭に来る。この文では、not を every の前に置いて Not every setting とする。"
---

## 1 つも無いか、全部ではないか

not や no は、文の中のどこまでを打ち消すかで、意味が大きく変わる。まず、**当てはまるものが 1 つも無い**（全部を打ち消す）のか、**全部が当てはまるわけではない**（一部を打ち消す）のかを分ける。

| 書かれている形 | 読み方 |
| --- | --- |
| `no X` / `not ... any X` / `none of the X` | X は 1 つも〜ない |
| `never` | どんなときも〜ない・一度も〜ない |
| `neither A nor B` / `not ... either A or B` | A も B も（どちらも）〜ない |
| `not all X` / `not every X` | 全部の X が〜というわけではない（当てはまる X もあることが多い） |
| `not always` | いつも〜というわけではない（そうでないときもある） |
| `not both A and B` / `cannot be used together` | 両方（一緒に）は〜ない（片方だけならよい、と読むことが多い） |

::example{#not-all-endpoints-paginate}

Not all は「全部〜というわけではない」。ページ送りに対応しているエンドポイントもあれば、していないものもある。どれが対応しているかは、2 つめの文のとおり、各エンドポイントの説明で確かめる。

::example{#none-of-replicas}

none of the replicas は「レプリカのどれも〜ない」で、応答したレプリカは 1 つも無い。切り替える先が無いので、フェイルオーバーを取りやめた、と読める。

:::note{tone="pitfall"}
日本語の「全部〜ない」は、「1 つも〜ない」にも「全部〜というわけではない」にも読める。`Not all endpoints support pagination.` を「全部のエンドポイントがページ送りに対応していない」と訳すと、1 つも対応していないように読めてしまう。not all・not every は「全部〜というわけではない」と訳す。
:::

## always・never・not always

::example{#email-not-always-present}

not always は「いつも〜というわけではない」。email がある応答も、無い応答もある。受け取る側は、email が無いときにも動くように書いておく。

::example{#client-never-retries-post}

never は「どんなときも〜ない」で、POST のリクエストは、失敗しても自分からはやり直さない。やり直したいなら、使う側が自分でやり直す、と読める。命令の Never（4-2）と、現在完了の have never（今までに一度も〜ない。20-2）と同じ語。`The proxy never logs request bodies, not even in debug mode.` のように、後ろに not even（〜でさえ〜ない）を続けて、いちばん当てはまりそうな場合まで打ち消すこともある。

過去の 1 回のことを言う文では、never は「最後まで〜しなかった」のこともある。`I sent a test event, but the webhook never fired.` は、その 1 回で、webhook が最後まで呼ばれなかったこと。いつもそうなる、とまでは言っていない。

never と近い形も、ドキュメントによく出る。

| 書かれている形 | 読み方 |
| --- | --- |
| `do not ever` | never と同じく「どんなときも〜ない」。never より強く言うときに使うことが多い |
| `cannot` ... `without X` | X が無いと〜できない（X が要る） |
| `not uncommon` | 珍しくない（打ち消しが 2 つ重なる。ときどき〜それなりによく起きる） |

`Do not ever commit your API key.` は「API キーを、どんなときもコミットしない」。`The CLI cannot run without a config file.` は「設定ファイルが無いと、CLI は動かない」で、設定ファイルが要る、と言っている。`Timeouts are not uncommon on the free plan.` は「無料のプランでは、タイムアウトは珍しくない」で、ときどき〜それなりによく起きる、と読む。

## all ... not は、2 つに読めることがある

`All tests did not pass.` のように、主語に all（every）があって、動詞に not が付く文は、「1 つも通らなかった」とも「全部は通らなかった（一部は落ちた）」とも読める。話し言葉やチャットでは、「全部は〜ない」の意味で書くこともある。書き手が区別して書くときは、一部なら `Not all tests passed.`、全部なら `No tests passed.`・`None of the tests passed.` と書くことが多い。all ... not を見たら、数（`3 of 120 failed`）や次の文で、どちらかを決める。

## 両方か、どちらもか

::example{#force-dry-run-together}

cannot be used together は「一緒には使えない」で、打ち消しているのは「両方を一緒に」。--force だけ、--dry-run だけなら使える、と読むことが多い。`You cannot specify both --all and --name.` の not both も同じ。A も B も使えないと言うときは、`Neither --all nor --name is allowed here.` のように neither ... nor か、`You cannot use either --all or --name.` のように not ... either ... or で書く。

::example{#do-not-edit-or-delete}

not の後ろで or が 2 つの動詞を並べると、ふつう not は両方に掛かり、「A も B もしない」になる。この文では、書き換えることも、削除することもしない。日本語の「〜か〜を」に引かれて、「どちらか 1 つはしない」と読まない。`The name must not be empty or contain spaces.` も、空でもいけないし、空白を含んでもいけない。

ただ、or が並べているのが not の後ろの語どうしではなく、not の付いた動詞のかたまりと、別の動詞のかたまりのときは、not は後ろのかたまりに掛からない。`The build stops if the lock file is not found or has changed.` の or は、is not found（見つからない）と has changed（変わった）を並べていて、has changed には not が付いていない。「ロックファイルが見つからないか、変わっていたら、ビルドは止まる」と読む。or が何と何を並べているかを、形で確かめる（edit と delete は、どちらも Do not の後ろの原形。is not found と has changed は、どちらも主語の the lock file に続く、時制を持つ動詞で、has は not の後ろには来ない形）。or の後ろに、主語と動詞を持つ別の文が続くとき（`... if the key is not set or the file is missing`）も、not はその文には掛からない。
