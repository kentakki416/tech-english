---
key: participle-modifiers.present-participle
title: 名詞 + -ing ── 「〜する・〜している」で後ろから説明する
summary: requests containing invalid JSON のように、名詞のすぐ後ろの -ing のかたまりは、前の名詞を「〜する」「〜している」と説明する。名詞が動作をする側なら -ing、受ける側なら過去分詞にする。
kind: read
minutes: 9
status: published
examples:
  - id: requests-containing
    source: api_reference
    en: "Requests [[containing invalid JSON]] are rejected with status 400."
    ja: "不正な JSON を含むリクエストは、ステータス 400 で拒否される。"
  - id: handler-returning
    source: api_reference
    context_ja: オプションの説明
    en: "`handler` must be a function [[returning a promise]]."
    ja: "`handler` は、Promise を返す関数でなければならない。"
  - id: job-running
    source: chat
    context_ja: チームのチャット
    en: "The job [[running in the background]] is still uploading the files."
    ja: "裏で動いているジョブが、まだファイルをアップロードしている。"
  - id: files-ending
    source: docs
    en: "Files [[ending in]] `.tmp` are ignored."
    ja: "`.tmp` で終わるファイルは無視される。"
  - id: users-coming-from
    source: code_comment
    code: "// Skip the onboarding for users coming from the old version.\nif (migratedFromV1) skipOnboarding()"
    en: "Skip the onboarding for users [[coming from the old version]]."
    ja: "古い版から移ってきたユーザーには、最初の案内を出さない。"
figures:
  - id: present-participle-structure
    kind: sentence_diagram
    sentence: "Requests containing invalid JSON are rejected."
    segments:
      - { text: "Requests", role: head, label_ja: "中心の名詞（何が）" }
      - { text: "containing invalid JSON", role: modifier, label_ja: "後ろから説明（不正な JSON を含む）" }
      - { text: "are", role: be, label_ja: "be 動詞（文の動詞）" }
      - { text: "rejected", role: past_participle, label_ja: "過去分詞（拒否される）" }
    caption_ja: "主語は Requests containing invalid JSON のかたまり。中心は Requests で、containing invalid JSON が「不正な JSON を含む」と後ろから説明する。文の動詞は are rejected（受動態）。"
exercises:
  - key: name-rule
    type: choice
    source: docs
    context_ja: プロジェクトの名前の決まり
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Use a name ____ only lowercase letters and hyphens."
    choices: ["contained", "contains", "is containing", "containing"]
    answer: 3
    hint_ja: "空所の前の `a name` が「含む」側か「含まれる」側かを考え、「-ed か -ing かは、名詞が『する側』か『される側』か」の表で形を決める。この文の動詞が `Use` であることも手がかりになる。"
    explanation_ja: "名前（name）は小文字とハイフンを「含む」側なので、-ing の containing を名詞の後ろに置き、a name containing only lowercase letters and hyphens（小文字とハイフンだけを含む名前）にする。「contained」は名前が含まれる側になり、後ろの only lowercase letters ...（何を）と合わない。「contains」と「is containing」は時制を持つ動詞の形で、文の動詞 Use がすでにあるので、名詞の説明には使えない。"
    mistake_ja: "日本語の「〜が含まれる名前」につられて contained を選びやすい。名前が文字を含むので、名詞は「する側」。後ろに「何を」が続く分詞は、-ing のことが多い。"
  - key: slow-requests
    type: fill_blank
    source: docs
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Requests ____ (take) longer than 30 seconds are canceled."
    accepted: ["taking"]
    hint_ja: "文の動詞は後ろの `are canceled`。リクエストが時間を「かける」側か「かけられる」側かを考え、名詞の後ろに置く形を「-ed か -ing かは、名詞が『する側』か『される側』か」の表で決める。"
    explanation_ja: "リクエストは 30 秒より長く「かかる」側なので、-ing の taking にする。Requests taking longer than 30 seconds（30 秒より長くかかるリクエスト）が主語のかたまりで、文の動詞は are canceled（キャンセルされる）。"
    mistake_ja: "take の過去分詞 taken を入れると「（何かに）取られたリクエスト」になり、意味が通らない。take（時間が〜かかる）は、リクエストがする動作。"
  - key: stop-the-process
    type: reorder
    source: cli
    context_ja: サーバーを起動できなかったときの出力
    prompt_ja: "「ポート 8080 を使っているプロセスを止めてください。」という意味になるように並べ替えてください。"
    tokens: ["using", "Stop", "port", "the", "process", "8080."]
    answers:
      - ["Stop", "the", "process", "using", "port", "8080."]
    hint_ja: "命令の文なので動詞から始める。中心の名詞は「プロセス」で、「ポート 8080 を使っている」はその説明。説明を名詞の前と後ろのどちらに置くかは、9-1 の「1 語なら名詞の前、ほかの語を連れていれば後ろ」で決める。"
    explanation_ja: "the process using port 8080 は「ポート 8080 を使っているプロセス」。using port 8080 が process を後ろから説明する。using は port 8080 を連れているので、名詞の後ろに置く。命令形の Stop で始める。"
    mistake_ja: "日本語の「ポート 8080 を使っている → プロセス」の順につられて、using port 8080 を process の前に置きやすい。ほかの語を連れた -ing は、名詞の後ろに回す。"
  - key: new-device
    type: choice
    source: docs
    context_ja: アカウントの安全の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Users signing in from a new device will receive a confirmation email."
    choices:
      - "新しい端末でサインインさせられたユーザーには、確認のメールが届く"
      - "新しい端末からサインインするユーザーには、確認のメールが届く"
      - "新しい端末は、サインインするユーザーに確認のメールを送る"
      - "確認のメールを受け取ったユーザーは、新しい端末からサインインする"
    answer: 1
    hint_ja: "文の動詞（時制を持つ動詞）を先に探し、その前までを主語のかたまりとして読む。`signing in` が、前の名詞がする動作か受ける動作かを確かめる。"
    explanation_ja: "Users signing in from a new device（新しい端末からサインインするユーザー）が主語のかたまりで、文の動詞は will receive（受け取る）。signing in from a new device が Users を後ろから説明していて、ユーザーはサインインを「する」側。「サインインさせられた」は、受ける側を表す過去分詞の読み方。「新しい端末は…送る」は device を主語と読んだもので、device は from の後ろの飾りの中の名詞。「確認のメールを受け取ったユーザーは…サインインする」は、説明と文の動詞を入れ替えている。"
    mistake_ja: "名詞の後ろの -ing を、文の動詞のように「ユーザーは新しい端末からサインインして」と読みやすい。文の動詞は will receive で、signing in from a new device は Users の説明。"
---

## 名詞の後ろの -ing は「〜する・〜している（名詞）」

-ing の形（現在分詞）も、名詞のすぐ後ろに置いて、その名詞を説明できる。過去分詞が「〜された」なのに対して、-ing は「〜する」「〜している」。

::figure{#present-participle-structure}

::example{#requests-containing}

::example{#handler-returning}

`a function returning a promise` は「Promise を返す関数」。読み方は 9-1 と同じで、名詞の後ろの -ing から、文の動詞・カンマ・文の終わりの手前までを説明として、名詞の前に回す。

## -ed か -ing かは、名詞が「する側」か「される側」か

| 名詞と動作 | 形 | 例 | 訳 |
| --- | --- | --- | --- |
| 名詞が動作をする側 | -ing | `the file containing the key` | 鍵を含むファイル |
| 名詞が動作を受ける側 | 過去分詞 | `the key contained in the file` | ファイルに含まれる鍵 |
| 名詞が動作をする側 | -ing | `the job sending emails` | メールを送るジョブ |
| 名詞が動作を受ける側 | 過去分詞 | `the emails sent by the job` | ジョブが送ったメール |

迷ったら、名詞を主語にした文を作ってみる。`The file contains the key.`（ファイルが鍵を含む）のようにそのまま文になれば -ing、`The key is contained in the file.`（鍵がファイルに含まれる）のように受動態になれば過去分詞。

目安として、-ing の後ろには「何を」が続くことが多い（`containing the key`・`sending emails`）。過去分詞の後ろには「何を」が無く、`by ~`・`in ~` などが続くことが多い。ただし、`running` のように「何を」を取らない動詞の -ing には、「何を」が続かない。

::example{#job-running}

## 「今〜している」とは限らない

`The job running in the background` は「今動いている」ジョブだが、`a function returning a promise` は「（いつも）Promise を返す」関数で、今のことに限らない。名詞の後ろの -ing は **その名詞がする動作** を表し、今のことか、いつものことかは文の内容で決める。

::example{#files-ending}

::example{#users-coming-from}

:::note{tone="pitfall"}
`The job is running.` のように be 動詞の後ろの -ing は、3-1 で読んだ進行形で、文の動詞になる。`The job running in the background` には be 動詞が無いので、`running` は `job` の説明で、文の動詞はその後ろにある。-ing のほかの働き（`Using a cache is faster.` の主語になる -ing など）との見分けは、後の章で扱う。
:::
