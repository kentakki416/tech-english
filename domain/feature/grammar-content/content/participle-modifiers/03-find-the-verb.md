---
key: participle-modifiers.find-the-verb
title: 文の動詞と、名詞を説明する過去分詞を見分ける
summary: The files deleted last week are still in the trash. の deleted のように、過去形と過去分詞が同じ形の動詞は、文の動詞と読み違えやすい。後ろにもう 1 つ動詞があるか、後ろに「何を」があるかで見分ける。
kind: read
minutes: 10
status: published
examples:
  - id: files-deleted
    source: docs
    context_ja: ごみ箱の説明
    en: "The files [[deleted last week]] are still in the trash."
    ja: "先週消したファイルは、まだごみ箱にある。"
  - id: job-started
    source: log
    en: "INFO The backup job [[started]] at midnight."
    ja: "情報：バックアップのジョブが夜中の 0 時に始まった。"
  - id: job-started-failed
    source: log
    en: "ERROR The backup job [[started at midnight]] failed."
    ja: "エラー：夜中の 0 時に始めたバックアップのジョブが失敗した。"
  - id: request-sent
    source: log
    en: "ERROR Request [[sent to the auth server]] timed out after 30 seconds"
    ja: "エラー：認証サーバーに送ったリクエストが、30 秒でタイムアウトした"
  - id: config-written
    source: docs
    en: "The config file [[written by the installer]] uses the default values."
    ja: "インストーラーが書き出した設定ファイルは、既定の値を使う。"
  - id: messages-shown
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Error messages [[shown to users]] should not include stack traces."
    ja: "利用者に見せるエラーメッセージには、スタックトレースを含めない方がいい。"
figures:
  - id: find-verb-structure
    kind: sentence_diagram
    sentence: "The files deleted last week are in the trash."
    segments:
      - { text: "The files", role: head, label_ja: "中心の名詞（何が）" }
      - { text: "deleted last week", role: modifier, label_ja: "後ろから説明（先週消された）" }
      - { text: "are", role: verb, label_ja: "文の動詞（時制を持つ）" }
      - { text: "in the trash", role: modifier, label_ja: "どこに（ごみ箱に）" }
    caption_ja: "deleted は過去形と同じ形だが、後ろに文の動詞 are があるので、files を説明する過去分詞。主語は The files deleted last week のかたまり。"
exercises:
  - key: blurry-images
    type: choice
    source: issue
    context_ja: 不具合の報告
    prompt_ja: "次の文の動詞（文の本体の、時制を持つ動詞）はどれですか。"
    sentence: "The images resized by the worker looked blurry on large screens."
    choices: ["resized", "looked", "blurry", "large"]
    answer: 1
    hint_ja: "-ed の語が 2 つある。「見分け方」の表で、それぞれの後ろに「何を」があるか、後ろにもう 1 つ動詞があるかを確かめる。"
    explanation_ja: "The images resized by the worker（ワーカーがサイズを変えた画像）が主語のかたまり。resized の後ろには「何を」が無く、by the worker（する側）が続き、さらに後ろに looked がある。だから resized は images の説明で、文の動詞は looked（〜に見えた）。blurry（ぼやけた）は looked の後ろの「どんなふうに」、large は screens を説明する語で、どちらも動詞ではない。"
    mistake_ja: "最初に出てくる -ed の resized を文の動詞だと思いやすい。名詞の後ろの過去分詞は名詞の説明で、文の動詞はその説明が終わった後ろにある。"
  - key: duplicate-ids
    type: choice
    source: chat
    context_ja: データの移行についてのチャット
    prompt_ja: "この文の主語のかたまりは、どこまでですか。"
    sentence: "The rows imported from the old database contain duplicate IDs."
    choices:
      - "The rows"
      - "The rows imported"
      - "The rows imported from the old database"
      - "The rows imported from the old database contain"
    answer: 2
    hint_ja: "文の動詞（時制を持つ動詞）を先に見つける。9-1 の「読み方：名詞 ← 過去分詞のかたまり」の 2 で、名詞の説明がどこまで続くかを確かめる。"
    explanation_ja: "imported の後ろに「何を」が無く、from the old database が続き、その後ろに contain がある。だから imported from the old database は The rows の説明で、主語のかたまりは The rows imported from the old database（古いデータベースから取り込んだ行）まで。文の動詞は contain（含む）で、-s が無いのは主語の中心が複数の rows だから。「The rows」は主語の中心の名詞で、かたまりはその説明まで含む。「The rows imported」では from the old database が宙に浮く。contain は文の動詞なので主語に入らない。"
    mistake_ja: "imported を「取り込んだ」と文の動詞に読んで、主語を The rows で切りやすい。後ろに contain という動詞があるので、imported から database まではまだ主語の説明の中。"
  - key: old-logs
    type: fill_blank
    source: docs
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "The logs ____ (write) by the old version use a different format."
    accepted: ["written"]
    hint_ja: "この文の動詞（時制を持つ動詞）がどれかを先に探し、空所の語が文の動詞か名詞の説明かを決める。「形が違う動詞は見分けやすい」で、`write` のどちらの形を使うかを確かめる。"
    explanation_ja: "文の動詞は use（使う）。空所の語は by the old version を連れて The logs を説明するので、過去分詞の written（書かれた）。The logs written by the old version（古い版が書いたログ）が主語のかたまり。過去形の wrote を入れると、文の動詞が wrote と use の 2 つになって文にならない。"
    mistake_ja: "「古い版が書いた」の「書いた」から過去形の wrote を入れやすい。後ろに文の動詞 use があるので、空所は名詞の説明で、過去分詞にする。"
  - key: broke-the-build
    type: reorder
    source: issue
    context_ja: ビルドが通らなくなったときの報告
    prompt_ja: "「昨日マージした PR が、ビルドを壊した。」という意味になるように並べ替えてください。"
    tokens: ["broke", "The", "yesterday", "PR", "merged", "the", "build."]
    answers:
      - ["The", "PR", "merged", "yesterday", "broke", "the", "build."]
    hint_ja: "主語のかたまりは「昨日マージした PR」、文の動詞は「壊した」。説明の語の置き場所は、9-1 の「1 語なら名詞の前、ほかの語を連れていれば後ろ」で決める。"
    explanation_ja: "The PR merged yesterday（昨日マージされた PR）が主語のかたまりで、merged は yesterday を連れているので PR の後ろに置く。文の動詞は broke（壊した。break の過去形）で、the build（ビルド）がその「何を」。"
    mistake_ja: "merged と broke のどちらも「〜した」と訳せるので、どちらを文の動詞にするかで迷いやすい。merged の後ろに「何を」が無ければ、PR の説明。"
---

## -ed の語は、文の動詞か名詞の説明か

規則動詞は、過去形と過去分詞が同じ -ed の形になる。そのため、名詞の後ろの過去分詞を、文の動詞（過去形）と読み違えやすい。

::figure{#find-verb-structure}

::example{#files-deleted}

`deleted` を「消した」と文の動詞に読むと、後ろの `are` の居場所が無くなる。`and`・`if`・`that` などでつながない限り、1 つの文に時制を持つ動詞は 1 つ。だから `are` が文の動詞で、`deleted last week` は `files` の説明。

## 見分け方

| 手がかり | どちらになるか |
| --- | --- |
| 後ろに、時制を持つ動詞がもう 1 つあるか | あれば名詞の説明（過去分詞）。無ければ文の動詞（過去形） |
| 後ろに「何を」があるか | 名詞の説明には無い（`deleted last week`・`deleted by the job`）。文の動詞は、「何を」を取る動詞ならある（`deleted the files`） |
| 過去形と過去分詞の形が違う動詞 | 文の動詞は過去形（`wrote`・`showed`・`began`）、名詞の説明は過去分詞（`written`・`shown`・`begun`） |

::example{#job-started}

::example{#job-started-failed}

1 つめのログは `started` の後ろに動詞が無いので、`started` が文の動詞（始まった）。2 つめのログは後ろに `failed` があるので、`started at midnight` は `job` の説明（0 時に始めた）で、文の動詞は `failed`。

::example{#request-sent}

ログなので、文の頭の冠詞 `The` が省かれている。`Request sent to the auth server` までが主語で、文の動詞は `timed out`（タイムアウトした。第 8 章の句動詞）。

## 形が違う動詞は見分けやすい

`write`（`wrote` / `written`）や `show`（`showed` / `shown`）のように、過去形と過去分詞の形が違う動詞なら、形を見れば分かる。名詞の後ろで説明になるのは、過去分詞の形。

::example{#config-written}

::example{#messages-shown}

:::note{tone="pitfall"}
6-4 の `File not found.` や `3 files updated, 1 file deleted.` は、後ろに文の動詞が無いので、be 動詞を省いた **文**（ファイルが見つからなかった・3 つのファイルが更新された）。この節の `The files deleted last week are ...` は、後ろに文の動詞 `are` があるので、`deleted last week` は名詞の **説明**。名詞 + 過去分詞を見たら、後ろに文の動詞があるかを確かめる。
:::
