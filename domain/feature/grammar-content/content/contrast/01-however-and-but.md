---
key: contrast.however-and-but
title: however と but ── 「ただし」の後ろが本題
summary: but と However, は、前に書いたことを受けて、それと食い違うことや、それを限ることを書く。技術文書では、その後ろが読む人の守ることや本当の動き（本題）になる。文の中ほどの , however, も前の文と比べている。However のすぐ後ろが形容詞や副詞なら「どれほど〜でも」。
kind: read
minutes: 9
status: published
examples:
  - id: endpoint-works-but
    source: changelog
    en: "The old endpoint still works, [[but]] it will be removed in the next major version."
    ja: "古いエンドポイントは今も動くが、次のメジャーバージョンで消される。"
  - id: callback-however-main-thread
    source: api_reference
    context_ja: メソッドの説明
    en: "You can call this method from any thread. [[However]], the callback always runs on the main thread."
    ja: "このメソッドはどのスレッドからでも呼べる。ただし、コールバックはいつもメインスレッドで動く。"
  - id: trash-semicolon-however
    source: docs
    context_ja: ごみ箱の説明
    en: "Deleted items can be restored from the trash; [[however]], items in the trash are permanently deleted after 30 days."
    ja: "消した項目はごみ箱から戻せる。ただし、ごみ箱の項目は 30 日たつと完全に消される。"
  - id: api-keys-however
    source: docs
    context_ja: 別のプロジェクトへの移行の手順
    en: "Most settings are copied automatically. API keys, [[however]], must be created again in the new project."
    ja: "ほとんどの設定は自動で写される。ただし、API キーは新しいプロジェクトで作り直す必要がある。"
  - id: however-large-chunks
    source: api_reference
    context_ja: ファイルの読み込みの説明
    en: "[[However large the file is]], the parser reads it in chunks of 64 KB."
    ja: "ファイルがどれほど大きくても、パーサーは 64 KB ずつ読む。"
figures:
  - id: endpoint-but-structure
    kind: sentence_diagram
    sentence: "The old endpoint still works, but it will be removed in the next major version."
    segments:
      - { text: "The old endpoint", role: subject, label_ja: "主語" }
      - { text: "still works,", role: verb, label_ja: "前に書くこと（今も動く）" }
      - { text: "but", role: connector, label_ja: "ただし・けれども" }
      - { text: "it", role: subject, label_ja: "主語（古いエンドポイント）" }
      - { text: "will be removed", role: verb, label_ja: "本題（消される）" }
      - { text: "in the next major version", role: modifier, label_ja: "いつ（次のメジャーバージョン）" }
    caption_ja: "but の前後は、どちらも主語 + 動詞 のある文。前の「今も動く」を受けて、後ろで「次で消される」と限っている。読む人がすることは、後ろの本題から決まる。"
exercises:
  - key: env-however-restart
    type: choice
    source: docs
    context_ja: 環境変数の設定の説明
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "Environment variables can be changed without a redeploy. However, the new values take effect only after the service restarts."
    choices:
      - "環境変数を変えるには再デプロイが要り、その後サービスを再起動すると新しい値が効く"
      - "環境変数は再デプロイせずに変えられ、新しい値もすぐに効く"
      - "環境変数は再デプロイせずに変えられるが、新しい値はサービスが再起動するまで効かない"
      - "環境変数を変えるとサービスが再起動するので、新しい値はすぐに効く"
    answer: 2
    hint_ja: "「but と However, ── 前を受けて、後ろで限る」で、However の後ろが前の文の何を限っているかを確かめる。only after（〜した後だけ）も手がかり。"
    explanation_ja: "前の文は「環境変数は再デプロイせずに変えられる」。However の後ろの the new values take effect only after the service restarts（新しい値が効くのは、サービスが再起動した後だけ）が、前の文を受けて限っている本題で、変えただけでは効かず、再起動が要る。「新しい値もすぐに効く」は、However の後ろを読み落としたもの。「再デプロイが要り」は、However を前の文を打ち消す語と読んだもの。However は前の文を受けて付け足すだけで、前の文（再デプロイせずに変えられる）はそのまま成り立つ。「変えるとサービスが再起動するので」は、再起動を、変えたことから起きる結果と読んだもの。文には、再起動が自動で起きるとは書いていない。"
    mistake_ja: "前の文の「再デプロイせずに変えられる」だけを読んで、変えたらすぐに効くと思いやすい。However の後ろは、読む人が守ること（再起動する）が書かれた本題。"
  - key: migration-however-many
    type: fill_blank
    source: docs
    context_ja: マイグレーションの説明
    prompt_ja: "「このマイグレーションを何回流しても、結果は同じになる。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "____ many times you run this migration, the result is the same."
    accepted: ["however"]
    hint_ja: "「文の中ほどの , however,」の「気をつけること」で、However のすぐ後ろにカンマが無く、形容詞や副詞が続く形を確かめる。空所の後ろの many times（何回）も手がかり。"
    explanation_ja: "However many times は「何回〜しても」。However のすぐ後ろにカンマが無く、many times（何回）が続くので、前の文との対比ではなく「どれほど〜でも」の however。何回流しても結果が変わらないので、このマイグレーションは 2 回目以降に流しても壊れない。How だけにすると「何回流すか」で止まり、カンマの後ろの the result is the same とつながらない。"
    mistake_ja: "However を見ると「しかし」と読み、前に比べる文を探しやすい。However のすぐ後ろが many・large・often のような語で、カンマが無ければ「どれほど〜でも」。"
  - key: export-however-minutes
    type: choice
    source: api_reference
    context_ja: エンドポイントの説明
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "Most endpoints respond within a second. The export endpoint, however, can take several minutes."
    choices:
      - "ほとんどのエンドポイントは 1 秒以内に応答するが、エクスポートのエンドポイントは数分かかることがある"
      - "エクスポートのエンドポイントは 1 秒以内に応答するが、ほとんどのエンドポイントは数分かかることがある"
      - "エクスポートのエンドポイントだけでなく、ほとんどのエンドポイントも数分かかることがある"
      - "ほとんどのエンドポイントと同じく、エクスポートのエンドポイントも 1 秒以内に応答する"
    answer: 0
    hint_ja: "「文の中ほどの , however,」で、主語の後ろに挟まった however が、何と何を比べているかを確かめる。"
    explanation_ja: "2 つめの文の主語の後ろの , however, は、文の頭の However と同じく、前の文と比べている。前の文の Most endpoints（ほとんどのエンドポイント）と、however の直前の The export endpoint（エクスポートのエンドポイント）を比べ、エクスポートだけは数分かかることがある、と限っている。「エクスポートのエンドポイントは 1 秒以内に…ほとんどのエンドポイントは数分」は、however が比べる 2 つの向きを入れ替えたもの。「エクスポートのエンドポイントだけでなく、ほとんどのエンドポイントも」は、however を also（〜も）のような付け足しと読み、前の文の主語にも数分かかると読んだもの。「同じく…1 秒以内に応答する」は、however を読み落とし、エクスポートも同じ扱いと読んだもの。"
    mistake_ja: "however が文の頭に無いので、対比の語だと気づかずに読み進めやすい。主語の後ろの , however, も「ただし」で、その主語だけが前の文と違う扱いになる。"
  - key: existing-users-however
    type: reorder
    source: docs
    context_ja: 料金の変更のお知らせ
    prompt_ja: "「新しい料金は来月から適用されます。ただし、今の利用者は、次の更新まで今の料金のままです。」の「ただし」からの文になるように並べ替えてください。"
    tokens: ["renewal.", "keep", "however,", "their", "current", "Existing", "next", "until", "price", "users,", "their"]
    answers:
      - ["Existing", "users,", "however,", "keep", "their", "current", "price", "until", "their", "next", "renewal."]
    hint_ja: "「文の中ほどの , however,」のとおり、however を主語の後ろにカンマで挟む。大文字で始まる語と、カンマ・ピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "主語は Existing users（今の利用者）で、その後ろに , however, を挟む。本体は keep their current price（今の料金のままにする）で、until their next renewal（次の更新まで）を後ろに付ける。however は文の頭の However, と同じく、前の文（新しい料金は来月から）と比べて、今の利用者だけは違う扱いだと限っている。"
    mistake_ja: "日本語の「ただし」が文の頭にあるので、however を先頭に置きたくなる。however は小文字で始まり、大文字で始まるのは Existing だけなので、主語の後ろに挟む。"
---

## but と However, ── 前を受けて、後ろで限る

but（けれども・ただし）と however（しかし・ただし）は、前に書いたことを受けて、それと食い違うことや、それを限ることを書く。技術文書では、前に「できること・ふつうの動き」を書き、後ろに「ただし〜」と、読む人が守ることや本当の動きを書くことが多い。読む人がすることは、後ろの **本題** から決まる。

::figure{#endpoint-but-structure}

::example{#endpoint-works-but}

「今も動く」だけを読んで安心すると、次の版で壊れる。but の後ろの「次のメジャーバージョンで消される」が本題で、消える前に新しいエンドポイントへ移ればよい。

::example{#callback-however-main-thread}

前の文は「どのスレッドからでも呼べる」。However の後ろで、コールバックが動くのはメインスレッドだけと限っている。コールバックの中の処理は、メインスレッドで動くつもりで書く。

## but と however の書き方の違い

| 書かれている形 | つなぎ方 |
| --- | --- |
| `A, but B.` | 1 つの文の中で、カンマの後ろに but |
| `A. However, B.` | 文を分け、2 つめの文の頭に However とカンマ |
| `A; however, B.` | セミコロンで区切り、however とカンマ |
| `A. X, however, B.` | 2 つめの文の主語の後ろに , however, |

but は 2 つの文を 1 つにつなぐ語（接続詞）で、however は前の文との関係を示す語（副詞）。そのため、however は `A, however B` のようにカンマだけで 2 つの文をつながず、ピリオドかセミコロンで区切る。

::example{#trash-semicolon-however}

## 文の中ほどの , however,

::example{#api-keys-however}

however が主語の後ろに挟まっていても、意味は文の頭の However と同じで、前の文と比べている。however の直前の語（`API keys`）が、前の文の「ほとんどの設定」と比べられているもので、その API キーだけは作り直す、と読む。くだけた文では、同じ位置に `, though,` を挟むこともあり、意味は however と同じ。

:::note{tone="pitfall"}
`However large the file is,` のように、However のすぐ後ろにカンマが無く、形容詞や副詞（large・many・often）が続いたら「どれほど〜でも」で、前の文との対比ではない。how large（どれほど大きい）に ever が付いた形と読む。`However, large files ...` のようにカンマがあれば、ふつうの「ただし」。
:::

::example{#however-large-chunks}

ファイルの大きさに関係なく、読む単位はいつも 64 KB。次の 17-2 で読む even if（たとえ〜でも）と同じく、本体は変わらない。
