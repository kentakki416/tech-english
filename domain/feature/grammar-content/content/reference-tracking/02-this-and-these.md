---
key: reference-tracking.this-and-these
title: this・these と which ── 前の文の中身を指す
summary: 後ろに名詞の無い This・That は、前の文の名詞 1 つのこともあれば、前の文で言ったこと全体（したこと・起きたこと）のこともある。this・these + 名詞 の名詞は前の文の言い換えで、その名詞に合う部分を前の文から探す。カンマの後ろの which も、カンマの前の名詞か、前の部分の全体を指す（10-3）。
kind: read
minutes: 10
status: published
examples:
  - id: upload-retry-this
    source: docs
    context_ja: アップロードのジョブの説明
    en: "The job retries a failed upload up to three times. [[This]] means a short network error does not fail the whole job."
    ja: "ジョブは、失敗したアップロードを 3 回までやり直す。そのため、短いネットワークのエラーでは、ジョブ全体は失敗しない。"
  - id: worker-restart-behavior
    source: docs
    context_ja: ワーカーの設定の説明
    en: "The worker restarts itself when its memory use goes over 2 GB. [[This behavior]] can be turned off with the `--no-restart` flag."
    ja: "ワーカーは、メモリの使用量が 2 GB を超えると、自分で再起動する。この動きは、`--no-restart` フラグで止められる。"
  - id: env-these-variables
    source: docs
    context_ja: 起動の手順
    en: "Set `DB_HOST`, `DB_USER`, and `DB_PASSWORD` before you start the app. [[These variables]] are read only once, at startup."
    ja: "アプリを起動する前に、`DB_HOST`・`DB_USER`・`DB_PASSWORD` を設定する。この 3 つの変数は、起動のときに一度だけ読まれる。"
  - id: parallel-which-means
    source: docs
    context_ja: テストの流し方の説明
    en: "The tests run in parallel on four machines, [[which]] means the whole suite finishes in about ten minutes."
    ja: "テストは 4 台のマシンで並べて流れる。そのため、全体が 10 分ほどで終わる。"
figures:
  - id: upload-this-structure
    kind: sentence_diagram
    sentence: "This means a short network error does not fail the whole job."
    segments:
      - { text: "This", role: subject, label_ja: "主語（= 前の文で言ったこと全体）" }
      - { text: "means", role: verb, label_ja: "〜ということになる" }
      - { text: "a short network error does not fail the whole job.", role: object, label_ja: "何を（短いエラーではジョブ全体は失敗しない）" }
    caption_ja: "This の所に、前の文で言ったこと全体（失敗したアップロードを 3 回までやり直すこと）を入れて読む。the job や a failed upload を入れても、「〜ということになる」の主語にならない。"
exercises:
  - key: token-refresh-this-happens
    type: choice
    source: api_reference
    context_ja: SDK の認証の説明
    prompt_ja: "2 つめの文の This は、何を指していますか。"
    sentence: "The SDK refreshes the access token five minutes before it expires. This happens in the background, so your code does not have to wait."
    choices:
      - "SDK"
      - "期限の 5 分前に、SDK がアクセストークンを新しくすること"
      - "アクセストークン"
      - "アクセストークンの期限が切れること"
    answer: 1
    hint_ja: "前の文の名詞を This の所に 1 つずつ入れて、「バックグラウンドで起きる」が通るかを読む。通らなければ、この節の最初の表のとおり、前の文で言ったこと全体を入れる。"
    explanation_ja: "happens（起きる）の主語になるのは、物ではなく出来事。前の文の名詞の the SDK・the access token を This の所に入れても、「SDK がバックグラウンドで起きる」になり、通らない。前の文で言ったこと全体（期限の 5 分前に、SDK がアクセストークンを新しくすること）を入れると、それがバックグラウンドで起きるので、呼び出す側のコードは待たなくてよい、と通る。「SDK」は、This を前の文の主語と読んだもの。「アクセストークン」は、近くの名詞を当てはめたもの。「期限が切れること」は、before の後ろの it expires だけを指すと読んだもの。コードが待たなくてよいのは、新しくする作業がバックグラウンドで済むからで、期限が切れることは待つものではない。"
    mistake_ja: "This を「これは」と訳して、前の文の主語の SDK や、近くの the access token を入れやすい。happens のように出来事を主語に取る動詞なら、前の文で言ったこと全体を入れて読む。"
  - key: save-no-longer-behavior
    type: choice
    source: changelog
    context_ja: v4 の変更点
    prompt_ja: "2 つめの文の this behavior が指しているものはどれですか。"
    sentence: "Starting in v4, `save()` no longer creates missing folders. If your code depends on this behavior, create the folders before you call it."
    choices:
      - "v4 から、save() が足りないフォルダーを作らなくなったこと"
      - "save() を呼ぶこと"
      - "save() が、足りないフォルダーを作ること"
      - "呼ぶ前に、フォルダーを自分で作ること"
    answer: 2
    hint_ja: "this behavior に当たる動きを前の文から探し、If の文に入れて読む。「その動きに頼っているなら、呼ぶ前にフォルダーを作る」と通るのはどちらの動きかを考える。"
    explanation_ja: "this behavior（この動き）は、前の文の creates missing folders（足りないフォルダーを作る）を言い換えたもの。前の文は、v4 からその動きが無くなったと言っている。If の文に入れると「コードが、save() が足りないフォルダーを作ることに頼っているなら、呼ぶ前にフォルダーを自分で作る」と通る。call it の it は save()。「作らなくなったこと」は、no longer を含めた前の文の全体を指すと読んだもの。入れると「作らなくなったことに頼っているなら、フォルダーを作る」になり、前と後ろが合わない。「save() を呼ぶこと」は、this behavior を後ろの call it に合わせて読んだもの。前の文で書いた動きは、呼ぶことではなく、フォルダーを作ること。「呼ぶ前に、フォルダーを自分で作ること」は、this behavior を、後ろに書いた読む人のすることと読んだもの。this + 名詞 は前の文を指す。"
    mistake_ja: "前の文の全体を入れて「作らなくなったこと」と読みやすい。this behavior に当たるのは、no longer で打ち消された creates missing folders の動きで、v3 まではあり、v4 で無くなったもの。"
  - key: job-writes-which-slow
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「ジョブは、次に進む前に結果を 1 件ずつディスクに書く。そのため遅いが、安全だ。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The job writes each result to disk before it moves on, ____ makes it slow but safe."
    accepted: ["which"]
    hint_ja: "空所の前がカンマで、後ろの makes の主語が欠けていることを確かめる。この節の最後の見出しの段落で、カンマの前の部分の全体を受けて主語になる語を探す。"
    explanation_ja: "空所の後ろの makes には主語が無く、-s 付きで 1 つのものを受ける。ジョブを遅く、安全にしているのは、結果を 1 件ずつディスクに書くこと（カンマの前の部分の全体）。カンマで前の文にそのままつなぎ、前の部分の全体を受けるのは which（10-3）。before it moves on の it と makes it の it は、どちらも the job。this・that を入れると、カンマだけで 2 つの文をつなぐことになり、書き言葉では誤り（This で受けるなら、前の文をピリオドで終える）。so を入れると、so の後ろに要る主語が無いままになる。and を入れると makes の主語が the job になり、「ジョブがジョブを遅くする」になる（同じものなら itself と書く）。"
    mistake_ja: "和文の「そのため」につられて、so を入れやすい。so の後ろには主語 + 動詞 が要り、ここは makes の主語が欠けている。カンマの前の全体を主語として受けるのは which。"
  - key: installer-these-files
    type: reorder
    source: docs
    context_ja: インストールの手順
    prompt_ja: "前の文「The installer adds three files to your project.」に続けて、「これらのファイルは、ビルドのたびに作り直されるので、コミットしないでください。」という意味の文になるように並べ替えてください。"
    tokens: ["are", "these", "because", "commit", "Do", "rebuilt", "build.", "not", "they", "files,", "every", "on"]
    answers:
      - ["Do", "not", "commit", "these", "files,", "because", "they", "are", "rebuilt", "on", "every", "build."]
    hint_ja: "この節の表で、名詞の前に置いて複数のものを指す語を確かめる。because の後ろでは、同じファイルを名詞を置かずに主語で指す。"
    explanation_ja: "本体は命令の Do not commit these files（これらのファイルをコミットしない）。these files は、前の文の three files を指す。理由の because の後ろは they are rebuilt on every build（ビルドのたびに作り直される）で、they も同じ 3 つのファイルを指す。these は名詞の前に置いて「これらの〜」、they は名詞を置かずに主語になる。"
    mistake_ja: "日本語の「これらのファイルは」が文の頭にあるので、these files から始めたくなる。大文字で始まるのは Do だけなので、命令の Do not commit から始め、these files を commit の「何を」にする。"
---

## 名詞の無い This は、前の文の全体も指せる

16-2 の `This is because ...`、11-2 の `That's why ...` で、This・That が前の文の中身を指すのを読んだ。後ろに名詞の無い This・That は、前の文の名詞 1 つを指すこともあるが、**前の文で言ったこと全体**（したこと・起きたこと）も指せる。it は前の文の名詞 1 つを指すことが多く、前の文で言ったこと全体を受けるときは、This・That を使うことが多い。

::example{#upload-retry-this}

::figure{#upload-this-structure}

This の所に前の文の名詞を 1 つずつ入れて読み、どれも通らなければ、前の文で言ったこと全体を入れる。`This means ...`（そのため〜ということになる）は技術文書によく出る形で、This は前の文で言ったこと全体のことが多い。

| 書かれている形 | 指すもの |
| --- | --- |
| `It` + 動詞 | 前の文の名詞 1 つ（19-1） |
| `This` / `That` + 動詞 | 前の文の名詞 1 つか、前の文で言ったこと全体。入れて読んで決める |
| `this` / `that` + 名詞 | 名詞に合う、前の文の部分 |
| `these` / `those` + 名詞 | 名詞に合う、前の文の複数のもの |

:::note{tone="pitfall"}
This を「これは」と訳すと、すぐ前の名詞を当てはめやすい。This の後ろの動詞まで読んでから、前の文の名詞と、前の文で言ったこと全体の両方を入れて比べる。
:::

## this + 名詞 は、前の文の言い換え

this・that + 名詞 は、指す先を名詞で言い表す。名詞は前の文と同じ語とは限らず、前の文で言ったことを **言い換えた名詞**（動き・変更・やり方・不具合）のことが多い。名詞から何の話かを決めて、それに当たる部分を前の文から探す。

::example{#worker-restart-behavior}

this behavior（この動き）は、前の文の restarts itself when its memory use goes over 2 GB（メモリの使用量が 2 GB を超えると、自分で再起動すること）。behavior という語は前の文に無いが、「〜すると〜する」という動きを言い換えている。its は the worker。

| 名詞 | 前の文の何に当たるか |
| --- | --- |
| `this change` / `this update` | 前の文で書いた変更（〜を変えた・〜しなくなった） |
| `this behavior` | 前の文で書いた動き（〜すると〜する） |
| `this approach` / `this option` | 前の文で書いたやり方・選べるもの |
| `this error` / `this issue` | 前の文で書いた不具合・エラー |

## these + 複数の名詞 は、並んだものをまとめて指す

::example{#env-these-variables}

These variables（これらの変数）は、前の文に並んだ `DB_HOST`・`DB_USER`・`DB_PASSWORD` の 3 つ。this は 1 つ、these は複数を指すので、名詞の数と、前の文に並んだものの数を合わせて確かめる。

## カンマの後ろの which も、前の部分の全体を指せる

10-3 の「気をつけること」で、カンマの後ろの which が、すぐ前の名詞ではなく、カンマの前の部分の全体を指すことがあると読んだ。`, which means ...`（そのため〜ということになる）は技術文書によく出る形で、`. This means ...` と同じ読み方をする。

::example{#parallel-which-means}

which の後ろの means は -s 付きで、1 つのものを受ける。すぐ前の four machines（複数）とは数が合わない。カンマの前の部分の全体（テストが 4 台のマシンで並べて流れること）を入れると通る。`The tests run in parallel on four machines. This means ...` と 2 つの文に分けても、同じ意味。

which は、カンマで前の文にそのままつなぐ語。This・That で受けるときは、前の文をピリオドで終える（カンマだけで `, this means ...` とつなぐのは、書き言葉では誤り）。
