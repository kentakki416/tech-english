---
key: relative-adverbs.preposition-at-end
title: 後ろに残る前置詞 ── the server you connect to
summary: the server you connect to（接続するサーバー）のように、前置詞が説明の最後に残ることがある。to の相手は前の名詞（connect to the server）。説明は前置詞で終わり、その後ろに本体の動詞が来ることもある。
kind: read
minutes: 9
status: published
examples:
  - id: server-you-connect-to
    source: docs
    en: "The server [[you connect to]] must support TLS 1.2 or later."
    ja: "接続するサーバーは、TLS 1.2 以降に対応している必要がある。"
  - id: branch-you-are-working-on
    source: cli
    en: "The branch [[you are working on]] has uncommitted changes."
    ja: "作業中のブランチに、コミットしていない変更がある。"
  - id: bug-you-told-me-about
    source: chat
    en: "I fixed the bug [[you told me about]]."
    ja: "教えてもらったバグを直しました。"
  - id: server-to-which
    source: docs
    context_ja: かための仕様書
    en: "The server [[to which you connect]] must support TLS 1.2 or later."
    ja: "接続するサーバーは、TLS 1.2 以降に対応している必要がある。"
  - id: default-client-falls-back-to
    source: api_reference
    en: "If the variable is not set, the default value [[the client falls back to]] is `localhost`."
    ja: "変数が設定されていないとき、クライアントが代わりに使う既定の値は `localhost`。"
  - id: environment-you-want-to-deploy-to
    source: cli
    context_ja: デプロイのコマンドの問いかけ
    en: "Choose the environment [[you want to deploy to]]:"
    ja: "デプロイ先の環境を選んでください："
figures:
  - id: at-end-structure
    kind: sentence_diagram
    sentence: "The server you connect to must support TLS 1.2."
    segments:
      - { text: "The server", role: subject, label_ja: "主語（説明される名詞）" }
      - { text: "you connect to", role: modifier, label_ja: "説明（to の相手は The server）" }
      - { text: "must support", role: verb, label_ja: "文の本体の動詞" }
      - { text: "TLS 1.2", role: object, label_ja: "何を" }
    caption_ja: "you connect to の to の後ろには名詞が無い。to の相手は前の The server（connect to the server）。説明は to で終わり、すぐ後ろの must support が本体の動詞。"
exercises:
  - key: service-you-depend-on
    type: choice
    source: issue
    context_ja: Issue の不具合の報告
    prompt_ja: "次の文の動詞（文の本体の、時制を持つ動詞）はどれですか。"
    sentence: "The service you depend on returns errors during the update."
    choices: ["depend", "returns", "update", "service"]
    answer: 1
    hint_ja: "名詞の `The service` のすぐ後ろに主語 + 動詞が続いているかを見る。続いていれば、「前置詞で、説明が終わる」の注意書きのとおり、前置詞のところで説明をくくり、くくりの外に残る動詞を探す。"
    explanation_ja: "The service の後ろに you depend on（あなたが頼っている）が続く。on の後ろに名詞が無く、on の相手は前の The service（depend on the service）。説明は on で終わり、くくると The service returns errors during the update（そのサービスは更新の間エラーを返す）が残る。本体の動詞は returns。「depend」は説明の中の動詞。「service」と「update」は動詞にもなる語だが、この文では The service・the update の名詞。"
    mistake_ja: "on のすぐ後ろの returns を on の相手だと思い、「returns に頼る」とつなげやすい。前置詞の後ろに動詞が来たら、前置詞の相手は前の名詞で、説明はそこで終わっている。"
  - key: url-you-are-sending-to
    type: choice
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Check the URL you are sending the request to."
    choices:
      - "URL を送るリクエストを確かめてください"
      - "URL から届いたリクエストを確かめてください"
      - "リクエストの送り先の URL を確かめてください"
      - "リクエストの中に書いた URL を確かめてください"
    answer: 2
    hint_ja: "`the URL` の後ろの説明の最後にある `to` の相手を、前の名詞から探す。「説明の最後に前置詞が残る形」の読み方で、前の名詞を `to` の後ろに戻す。"
    explanation_ja: "the URL の後ろの you are sending the request to（あなたがリクエストを送っている）の to の相手は、前の the URL。戻すと you are sending the request to the URL（リクエストをその URL へ送っている）で、「リクエストの送り先の URL」。「URL を送るリクエスト」は、the URL を sending の「何を」と読んだもの（「何を」は the request）。「URL から届いた」は、to（〜へ）を「〜から」と読み違えている。「リクエストの中に書いた URL」は、to の相手を読んでいない。"
    mistake_ja: "to の後ろに何も無いので、to を読み飛ばしやすい。前置詞が説明の最後に残っていたら、その相手は前の名詞。to なら「その名詞へ」。"
  - key: packages-depends-on
    type: fill_blank
    source: docs
    prompt_ja: "「このプロジェクトが依存しているパッケージを、一覧にしてください。」という意味になるように、空所に 1 語を入れてください。"
    sentence: "List the packages this project depends ____."
    accepted: ["on", "upon"]
    hint_ja: "前の `the packages` を、説明の中の `depends` の後ろに戻した文を考える。「説明の最後に前置詞が残る形」と同じく、戻したときに名詞の前に要る語が、説明の最後に残る。"
    explanation_ja: "空所の後ろに前の the packages を戻すと、this project depends on the packages（このプロジェクトはそのパッケージに依存している）。depend は on と組む（7-3）。名詞を前に出したので、on が説明の最後に残る。upon も同じ意味で使えるが、技術文書では on が多い。"
    mistake_ja: "日本語の「〜に依存している」の「に」から to や in を入れやすい。depend は on と組む。前置詞は名詞を前に出しても消えず、説明の最後に残る。"
  - key: branch-you-are-merging-into
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「マージ先のブランチを確かめてください。」という意味になるように並べ替えてください。"
    tokens: ["are", "Check", "branch", "into.", "the", "you", "merging"]
    answers:
      - ["Check", "the", "branch", "you", "are", "merging", "into."]
    hint_ja: "大文字の語から始め、図の `The server you connect to ...` と同じく、名詞のすぐ後ろに主語 + 動詞を置き、前置詞を説明の最後に残す。"
    explanation_ja: "Check the branch（ブランチを確かめる）の the branch のすぐ後ろに you are merging into（あなたがマージしている）を置く。into の相手は前の the branch（merging into the branch：そのブランチへマージする）で、「マージ先のブランチ」になる。"
    mistake_ja: "前置詞を名詞の前に置いて Check into the branch ... と組みたくなる。名詞を前に出したときは、前置詞は説明の最後に残る。"
---

## 説明の最後に前置詞が残る形

::example{#server-you-connect-to}

`you connect to` の `to` の後ろには、名詞が無い。`to` の相手は前の `The server` で、`connect to the server`（そのサーバーに接続する）を名詞につなぐと、「接続するサーバー」になる。`The server` と `you` の間には `that` が省かれている（`The server that you connect to`）。名詞のすぐ後ろに主語 + 動詞が続いたら、まず説明の中の欠けを確かめる。「何を」が欠けていれば 10-2 のとおり `that` を補う。前置詞の相手が欠けているときも、同じく `that` を補う。何も欠けていなければ `when` / `why` などが省かれていると読む（`the reason this check is needed`。11-2）。

::figure{#at-end-structure}

::example{#branch-you-are-working-on}

`work on the branch`（そのブランチで作業する）の `on` が、説明の最後に残っている。

::example{#bug-you-told-me-about}

`tell me about the bug`（そのバグについて教える）の `about` が残っている。

## 前置詞を前に出すと、11-2 の形になる

::example{#server-to-which}

`to` を `which` の前に出すと、11-2 の「前置詞 + `which`」の形になる。意味は同じ。

| 書き方 | 多く使われる場面 |
| --- | --- |
| `the server (that) you connect to` | ふだんの文書・チャット・レビュー |
| `the server to which you connect` | かための文書・仕様書 |

`the server which you connect to` のように、`which` を書いて前置詞を後ろに残す形もある。どの形でも、`to` の相手は前の `the server`。

## 句動詞の小さな語も、後ろに残る

8-2 で読んだ `fall back to`（代わりに〜を使う）のような句動詞の小さな語も、説明の最後に残る。

::example{#default-client-falls-back-to}

`the client falls back to the default value` の `the default value` が前に出て、`to` が残っている。

## 前置詞の相手が「どこへ」のとき

::example{#environment-you-want-to-deploy-to}

10-2 の `Select the branch you want to deploy:` では、デプロイする「何を」が前の `the branch` だった。この文では `deploy to the environment`（その環境へデプロイする）の `to` が残り、前の `the environment` は「どこへ」に当たる。

## 前置詞で、説明が終わる

前置詞が説明の最後にあるかは、後ろに名詞があるかで見分ける。

:::note{tone="pitfall"}
説明の最後の前置詞の後ろに、すぐ動詞が来ることがある。図の `The server you connect to must support TLS 1.2.` の `must support` は、`to` の相手ではなく、文の本体の動詞。前置詞の後ろに名詞が無ければ、そこで説明が終わったと読み、前置詞の相手を前の名詞に探す。
:::
