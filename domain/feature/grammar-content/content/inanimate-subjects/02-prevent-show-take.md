---
key: inanimate-subjects.prevent-show-take
title: prevent・show・take ── 日本語では動詞ごと言い換える
summary: prevent・stop・keep + X + from -ing は「S があるので、X は〜しない（できない）」、require + 名詞 は「〜には…が要る」。show・tell は、後ろが which などのかたまりなら「S を見ると…と分かる」、画面・表が主語で後ろが名詞なら「S には…が表示される」。mean は「…ということだ」「…することになる」、walk you through は「S では…を順に説明する」、take you to は「S を押すと…に移る」、take + 時間・save は「かかる」「省ける」。物が主語の文は、主語を読み替えるだけでなく、動詞も日本語に合う語に言い換えると読みやすい。
kind: read
minutes: 10
status: published
examples:
  - id: lock-prevents-two-workers
    source: code_comment
    context_ja: ジョブの処理のコメント
    code: "// The lock prevents two workers from processing the same job.\nconst lock = await acquireLock(job.id)"
    en: "The lock [[prevents two workers from processing]] the same job."
    ja: "このロックがあるので、2 つのワーカーが同じジョブを処理することはない。"
  - id: endpoint-requires-token
    source: api_reference
    context_ja: エンドポイントの説明
    en: "This endpoint [[requires]] an admin token."
    ja: "このエンドポイントを呼ぶには、管理者のトークンが要る。"
  - id: stack-trace-shows
    source: issue
    context_ja: 不具合の報告への返事
    en: "The stack trace [[shows]] which function threw the error."
    ja: "スタックトレースを見ると、どの関数がエラーを投げたかが分かる。"
  - id: guide-walks-through
    source: docs
    context_ja: 手引きの冒頭
    en: "This guide [[walks you through]] setting up a local database."
    ja: "このガイドでは、ローカルのデータベースを用意する手順を、順を追って説明する。"
  - id: save-takes-back
    source: docs
    context_ja: 画面の操作の説明
    en: "Clicking Save [[takes you back]] to the list of projects."
    ja: "保存を押すと、プロジェクトの一覧に戻る。"
  - id: batching-saves
    source: pull_request
    context_ja: 書き込みをまとめる PR の説明
    en: "Batching the writes [[saves]] about 200 ms per request."
    ja: "書き込みをまとめると、リクエストごとに 200 ミリ秒ほど短くなる。"
figures:
  - id: prevents-structure
    kind: sentence_diagram
    sentence: "The lock prevents two workers from processing the same job."
    segments:
      - { text: "The lock", role: subject, label_ja: "主語（物）。「〜があるので」と読む" }
      - { text: "prevents", role: verb, label_ja: "〜しないようにする" }
      - { text: "two workers", role: object, label_ja: "誰が（日本語ではここを主語にする）" }
      - { text: "from processing the same job", role: complement, label_ja: "two workers がしないこと（同じジョブを処理する）" }
    caption_ja: "同じジョブを処理しないのは two workers。日本語では、ロックを「〜があるので」にし、2 つのワーカーを主語にして「〜することはない」と言う。"
exercises:
  - key: migration-lock-keeps-from
    type: choice
    source: docs
    context_ja: データの移行のお知らせ
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The migration lock keeps users from editing settings until the migration finishes."
    choices:
      - "移行のロックがあるので、移行が終わるまで、ユーザーは設定を変え続ける"
      - "移行のロックがあるので、移行が終わるまで、ユーザーは設定を変えられない"
      - "移行のロックは、移行が終わるまで、ユーザーをほかの人の設定の変更から守る"
      - "移行が終わるまでにユーザーが設定を変えると、移行のロックがかかる"
    answer: 1
    hint_ja: "この節の「できなくする：prevent・stop・keep + X + from -ing」の表と、「気をつけること」を見直す。"
    explanation_ja: "keep + users + from editing で「ユーザーが変えないようにする」。from の後ろの editing settings（設定を変えること）は、users がしないこと。主語の移行のロックを「〜があるので」にし、ユーザーを主語にすると「ユーザーは設定を変えられない」。「ユーザーは設定を変え続ける」は、from を読み落とし、keep + X + -ing（X に〜させ続ける）と読んだもの。「ほかの人の設定の変更から守る」は、keep ... from を「〜から守る」と直訳し、users を守られる側と読んだもの。設定を変えないのは users 自身。「設定を変えると、移行のロックがかかる」は、どちらが先に起きるかを逆にしたもの。ロックが先にあって、設定を変えることを止めている。"
    mistake_ja: "keep を「保つ・続ける」と覚えていて、from を読み落とし、ユーザーが設定を変え続けると読みやすい。keep + X + from -ing は、X が〜しないようにすること。from が有るかを先に確かめる。"
  - key: config-prevents-from
    type: fill_blank
    source: error_message
    context_ja: サーバーの起動のエラー
    prompt_ja: "「設定ファイルが無いので、サーバーが起動できない。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "A missing config file prevents the server ____ starting."
    accepted: ["from"]
    hint_ja: "この節の「できなくする：prevent・stop・keep + X + from -ing」の表を見直す。"
    explanation_ja: "prevent + X + from + -ing で「X が〜しないようにする（X は〜できない）」。X は the server で、起動できないのはサーバー。from の後ろは -ing の starting（13-2 の前置詞 + -ing）。to を入れると、後ろが原形でない starting なので形が合わない（to start にしても、prevent の後ろの形としては from -ing がふつう）。主語の A missing config file（無い設定ファイル）は、「設定ファイルが無いので」と読む。"
    mistake_ja: "「〜できない」から、to を入れて prevents the server to start の形にしやすい。「X が〜できない」を言う prevent・stop・keep は、ふつう X + from + -ing の形を取り、to + 原形は取らない。"
  - key: guide-walks-region
    type: reorder
    source: docs
    context_ja: 運用の手引きの冒頭
    prompt_ja: "「このガイドでは、本番のデータを別のリージョンに移す手順を、順を追って説明する。」という意味になるように並べ替えてください。"
    tokens: ["you", "This", "moving", "walks", "region.", "through", "production", "to", "another", "data", "guide"]
    answers:
      - ["This", "guide", "walks", "you", "through", "moving", "production", "data", "to", "another", "region."]
    hint_ja: "この節の「分かる・説明する：show・tell・mean・walk you through」の表を見直す。"
    explanation_ja: "和文の「このガイドでは、〜を順を追って説明する」は、ガイドを主語にした This guide walks you through + 名詞・-ing で書く。through の後ろは、説明する手順の moving production data to another region（本番のデータを別のリージョンに移すこと）。前置詞の後ろなので、動詞は -ing の moving（13-2）。region. が文の終わり。you は読む人で、日本語では訳さないことが多い。production を guide・region の前に置いた並び（This production guide walks you through moving data ...、... moving data to another production region.）も語からは組めるが、どちらも「本番のデータ」を移す手順にならず、和文と合わない。"
    mistake_ja: "walk を「歩く」と読み、you をどこに置くかで迷いやすい。walk you through は、「あなたに付いて、〜の中を一緒に歩く」＝「〜の手順を順に説明する」で、walks の後ろに you、その後ろに through を置く。"
  - key: email-link-takes-you
    type: choice
    source: docs
    context_ja: パスワードの再設定の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The link in the email takes you to a page where you can set a new password."
    choices:
      - "メールのリンクを開くと、新しいパスワードを決められるページが、あなたに届く"
      - "新しいパスワードを決めると、メールのリンクのページに移る"
      - "メールのリンクを開いてから、新しいパスワードを決められるようになるまで、時間がかかる"
      - "メールのリンクを開くと、新しいパスワードを決められるページに移る"
    answer: 3
    hint_ja: "この節の「移る・かかる・省ける：take・save」の表を見直す。"
    explanation_ja: "take + you + to + 場所 は「〜に連れていく」で、リンクが主語なら「リンクを開くと、〜に移る」。移る先は a page where you can set a new password（新しいパスワードを決められるページ）。「ページが、あなたに届く」は、take ... to を「〜を…に持っていく」と読み、運ばれるのをページ、行き先を you と取り違えたもの。連れていかれるのは you で、行き先が a page。「新しいパスワードを決めると、メールのリンクのページに移る」は、リンクを開くことと、パスワードを決めることの順を逆にしたもの。「決められるようになるまで、時間がかかる」は、take + 時間（〜かかる）と読んだもの。takes の後ろは時間ではなく you。"
    mistake_ja: "take を「持っていく」や「（時間が）かかる」と覚えていると、ページが届く、時間がかかる、と読みやすい。takes の後ろに you + to + 場所 が続くときは、you がそこへ連れていかれるので、「〜に移る」。"
  - key: conflict-means-changed
    type: choice
    source: api_reference
    context_ja: 更新の API のエラーの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "A 409 response means that another request changed the record first."
    choices:
      - "409 が返ってきたら、別のリクエストが先にそのレコードを変えた、ということだ"
      - "409 が返ってきたら、別のリクエストが、これからそのレコードを変える、ということだ"
      - "409 が返ってきたら、別のリクエストより先に、こちらがそのレコードを変えた、ということだ"
      - "409 が返ってきたら、別のリクエストで、先にそのレコードを変える"
    answer: 0
    hint_ja: "この節の「分かる・説明する：show・tell・mean・walk you through」の表で、mean の行を見直す。"
    explanation_ja: "S means (that) + 文 は「S は〜ということだ」。409 のレスポンス（が返ってきたこと）は、別のリクエストが先にレコードを変えた、ということ。changed は過去形で、409 が返る前に起きたこと。「これからそのレコードを変える」は、過去形の changed を読み落とし、これから起きることと読んだもの。「別のリクエストより先に、こちらが…変えた」は、first を読み違え、先に変えたのをこちらのリクエストと読んだもの。changed の主語は another request で、先に変えたのは別のリクエスト。「別のリクエストで、先にそのレコードを変える」は、することの手順と読んだもの。文は、409 が何を表しているかを言っていて、何をするかは言っていない。"
    mistake_ja: "another request changed the record first の first を、こちらが先に、と読みやすい。changed の主語は another request で、first はその別のリクエストが先だったこと。"
---

## 主語を読み替え、動詞も言い換える

23-1 では、主語の物を「〜で」「〜すると」と読み替え、allow・make を「〜できる」「〜になる」と言い換えた。ほかにも、英語では物が主語になるのに、日本語では人や物を主語にして、別の動詞で言う方が自然な動詞がある。この節では、その動詞を、何を言い換えるかでまとめて読む。

## できなくする：prevent・stop・keep + X + from -ing

::figure{#prevents-structure}

::example{#lock-prevents-two-workers}

prevent + X + from -ing は「X が〜しないようにする」。from の後ろの -ing（13-2 の前置詞 + -ing）が、X がしないこと。「ロックは、2 つのワーカーを同じジョブの処理から防ぐ」と直訳もできるが、X を主語にして「X は〜しない（できない）」と言う方が読みやすい。

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `S prevents X from` + -ing | S があるので（S で）、X は〜しない・〜できない |
| `S stops X from` + -ing | 同じく、X は〜しない・〜できない |
| `S keeps X from` + -ing | 同じく、X は〜しない・〜できない |
| `S prevents X`（X が名詞だけで、後ろに from も -ing も無い） | S で、X が防げる（X が起きない） |

:::note{tone="pitfall"}
keep は、from の有る無しで意味が逆になる。`keeps X from` + -ing は「X が〜しないようにする」、from の無い `keeps X` + -ing・形容詞 は「X に〜させ続ける・X を〜のままにする」（`The client keeps the connection open.`：クライアントは接続を開けたままにする）。keep を見たら、後ろに from が有るかを先に確かめる。prevent・stop は、後ろが名詞だけなら、その名詞（起きること・動いている物）を防ぐ・止める形（`Locking prevents duplicate writes.`：ロックで、重複した書き込みが防げる）。`This stops users editing the file.` のように、from を省いて X + -ing を続けることもある（「X が〜しないようにする」で、keep のように意味は逆にならない）。ただ、`The cleanup job stops containers using more than 2 GB of memory.`（2 GB より多くメモリを使っているコンテナを止める）のように、-ing が X を後ろから説明すること（9-2）もあるので、from が無いときは、「X を止める」で文が閉じるかも確かめる。
:::

## 要る：require + 名詞

::example{#endpoint-requires-token}

「このエンドポイントは、管理者のトークンを求める」より、「このエンドポイントを呼ぶには、〜が要る」と、使う人の側から言う方が自然。12-3 の `require X to` + 動詞（X は〜しなければならない）と違い、ここは require の後ろが名詞だけで、要る物を言う。

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `S requires X`（名詞） | S には（S を使う・呼ぶには）、X が要る |
| `S requires X to` + 動詞 | X は〜しなければならない（12-3） |

## 分かる・説明する：show・tell・mean・walk you through

::example{#stack-trace-shows}

show・tell の主語が、ログ・スタックトレース・エラーメッセージのような読む物で、後ろが which・what などのかたまりなら、「S を見ると、〜が分かる」と読む。後ろの which function threw the error（どの関数がエラーを投げたか）は、18-3 の名詞のかたまり。主語が画面・表・コマンドの出力で、後ろが名詞だけのときは、`The dashboard shows the error rate for the last hour.`（ダッシュボードには、直近 1 時間のエラー率が表示される）のように、「S には〜が表示される・出る」と読むことが多い。

mean は、後ろが that + 文なら「S は、〜ということだ」。後ろが -ing なら、`Skipping the migration means losing the old data.`（マイグレーションを飛ばすと、古いデータを失うことになる）のように、「S すると、〜することになる」と読むことが多い。後ろが名詞のときは、`This means downtime.`（これだと、サービスが止まることになる）と同じように読めることもあれば、`A red icon means an error.`（赤いアイコンはエラーを表す）のように「〜を表す」のこともある。

::example{#guide-walks-through}

walk you through は「あなたに付いて、〜の中を一緒に歩く」で、手順を一つずつ説明すること。主語が手引き・ページなら、「S では、〜を順に説明する」と読むと自然。

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `S shows` / `S tells you` + which などのかたまり | S を見ると、〜が分かる |
| `S shows` + 名詞（S が画面・表・出力） | S には、〜が表示される・出る |
| `S means (that)` + 文 | S は、〜ということだ |
| `S means` + -ing | S すると、〜することになる |
| `S walks you through` + 名詞・-ing | S では、〜の手順を順に説明する |
| `S shows you how to` + 動詞 | S では、〜のやり方を説明する |

## 移る・かかる・省ける：take・save

::example{#save-takes-back}

take + you + to（back to）+ 場所 は「〜に連れていく」。主語がボタン・リンクを押すことなら、「〜を押すと、〜に移る（戻る）」と読むと自然。

::example{#batching-saves}

物・ことが主語の save は、後ろが時間・手間なら「〜が省ける」と読むことが多い。主語の -ing のかたまりを「〜すると」にして、「〜すると、〜短くなる」と読む。

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `S takes you to` + 場所 | S を押す（開く）と、〜に移る |
| `S takes` + 時間 | S には〜かかる（13-1） |
| `S saves (you)` + 時間・手間 | S で（S すると）、〜が省ける・短くなる |
| `S gives you` + 名詞 | S で、〜が得られる |

物・ことが主語の take は、後ろが時間なら「かかる」、you + to + 場所なら「〜に移る」と読むことが多い。`This function takes two arguments.`（この関数は引数を 2 つ取る）のように、後ろが物なら「取る」のこともあるので、take の後ろに何が来ているかを先に見る。
