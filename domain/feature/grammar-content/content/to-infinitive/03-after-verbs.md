---
key: to-infinitive.after-verbs
title: 動詞の後ろの to ── need to と allow X to
summary: need to / try to / fail to のように動詞のすぐ後ろの to は「〜することを」と動詞の中身になる。allow / require / cause + 名詞 + to は「（名詞）が〜するのを」で、名詞が to の後ろの動作をする。エラーメッセージの Failed to ... / Unable to ... も読む。
kind: read
minutes: 10
status: published
examples:
  - id: tries-to-reconnect
    source: api_reference
    en: "The client [[tries to reconnect]] every 30 seconds until the server responds."
    ja: "クライアントは、サーバーが応答するまで 30 秒ごとにつなぎ直そうとする。"
  - id: plan-to-drop
    source: changelog
    context_ja: リリースノートの予告
    en: "We [[plan to drop]] support for Node.js 18 in the next major release."
    ja: "次のメジャーリリースで、Node.js 18 への対応をやめる予定だ。"
  - id: failed-to-connect
    source: error_message
    en: "Error: [[Failed to connect]] to the database."
    ja: "エラー：データベースにつなげなかった。"
  - id: allows-users
    source: docs
    context_ja: 管理画面の設定の説明
    en: "This option [[allows]] users [[to sign in]] with SSO."
    ja: "このオプションを使うと、ユーザーが SSO でサインインできる。"
  - id: requires-pr
    source: docs
    context_ja: ブランチのルールの説明
    en: "This rule [[requires]] every pull request [[to pass]] the CI checks."
    ja: "このルールでは、どのプルリクエストも CI のチェックを通らなければならない。"
  - id: causes-query
    source: issue
    context_ja: 遅いページの調査
    en: "A missing index [[causes]] the query [[to scan]] the whole table."
    ja: "インデックスが無いせいで、クエリがテーブル全体を読んでしまう。"
figures:
  - id: verb-noun-to-structure
    kind: sentence_diagram
    sentence: "This option allows users to sign in with SSO."
    segments:
      - { text: "This option", role: subject, label_ja: "主語" }
      - { text: "allows", role: verb, label_ja: "文の動詞" }
      - { text: "users", role: object, label_ja: "誰に（to の後ろの動作をする側）" }
      - { text: "to sign in with SSO", role: complement, label_ja: "users が何をするか（SSO でサインインする）" }
    caption_ja: "users は allows の相手で、同時に to sign in の動作をする側。「ユーザーが SSO でサインインするのを許す」＝「ユーザーが SSO でサインインできる」。"
exercises:
  - key: bot-to-post
    type: choice
    source: docs
    context_ja: チャットのツールの設定の説明
    prompt_ja: "この文で、メッセージを投稿するのは誰（何）ですか。"
    sentence: "This setting allows the bot to post messages in any channel."
    choices: ["This setting", "the bot", "読む人（you）", "any channel"]
    answer: 1
    hint_ja: "文の動詞 `allows` の後ろが「名詞 + to + 動詞」の形になっている。「動詞 + 名詞 + to：名詞が〜するのを」の図で、to の後ろの動作をするのがどの語かを確かめる。"
    explanation_ja: "allow + 名詞 + to + 動詞 は「（名詞）が〜するのを許す」。投稿する（post）のは、allows のすぐ後ろの名詞 the bot。文は「この設定で、ボットがどのチャンネルにもメッセージを投稿できる」。「This setting」は投稿を許す側で、投稿はしない。命令形の文ではないので、読む人は投稿する側ではない。「any channel」は in の後ろの、投稿する場所。"
    mistake_ja: "主語の This setting を、to post の動作をする側だと思いやすい。allow / require などの後ろの名詞が、to の後ろの動作をする。"
  - key: failed-to-load
    type: choice
    source: error_message
    prompt_ja: "このエラーメッセージの意味として正しいものはどれですか。"
    sentence: "Failed to load the configuration file."
    choices:
      - "設定ファイルを読み込んだが、その後で失敗した"
      - "失敗したので、設定ファイルを読み込む"
      - "設定ファイルを読み込めなかった"
      - "失敗しないように、設定ファイルを読み込む"
    answer: 2
    hint_ja: "省かれた主語を補ってから、`Failed` と `to load` のつながりを読む。「エラーメッセージの Failed to ... と Unable to ...」を見る。"
    explanation_ja: "The app failed to load the configuration file. の主語を省いた形。fail to + 動詞 は「〜できない・〜しそこなう」で、to load の後ろが、できなかったこと。「読み込んだが、その後で失敗した」は、読み込みが済んだことになり、fail to の意味と合わない。「失敗したので」は Failed と to load を別々の動作に分けて Failed を理由と読み、「失敗しないように」は to load を目的と読んだもので、どちらも to load が fail の中身（何をしそこなったか）になっていない。"
    mistake_ja: "Failed を「失敗した」、to load を「読み込むために」と別々に読みやすい。fail to はひとまとまりで「〜できなかった」。"
  - key: asked-me-to-split
    type: reorder
    source: chat
    context_ja: チャットでのやりとり
    prompt_ja: "「レビュアーに、この PR を分けるよう頼まれた。」という意味になるように並べ替えてください。"
    tokens: ["me", "The", "split", "asked", "to", "PR.", "reviewer", "this"]
    answers:
      - ["The", "reviewer", "asked", "me", "to", "split", "this", "PR."]
    hint_ja: "「レビュアーが私に頼んだ」を主語 + 動詞 + 名詞で先に作る。PR を分けるのは誰かを考えてから、「動詞 + 名詞 + to：名詞が〜するのを」の表の ask の行の形にする。"
    explanation_ja: "The reviewer asked me（レビュアーが私に頼んだ）の後ろに、何をするよう頼んだかを to split this PR（この PR を分けるよう）で続ける。PR を分ける（split）のは、asked のすぐ後ろの me。日本語の「頼まれた」は受け身だが、英語ではレビュアーを主語にして書ける。"
    mistake_ja: "「頼まれた」につられて受動態にしたくなるが、この問の語には be 動詞が無い。ask + 名詞 + to + 動詞 の形で、頼む側の The reviewer を主語にする。"
  - key: proxy-to-forward
    type: fill_blank
    source: docs
    context_ja: 開発用のサーバーの設定の説明
    prompt_ja: "「リクエストを 3000 番ポートに転送するように、プロキシを設定する。」という意味になるように、（ ）の動詞を正しい形にして、空所に入れてください。"
    sentence: "Configure the proxy ____ (forward) requests to port 3000."
    accepted: ["to forward"]
    hint_ja: "リクエストを転送するのは誰（何）かを考える。「動詞 + 名詞 + to：名詞が〜するのを」の表の configure の行を見る。"
    explanation_ja: "configure + 名詞 + to + 動詞 は「（名詞）が〜するように設定する」。リクエストを 3000 番ポートに転送する（forward）のはプロキシなので、the proxy の後ろに to forward を置く。文は「プロキシを、リクエストを 3000 番ポートに転送するように設定する」。"
    mistake_ja: "名詞の後ろだからと -ing の forwarding を入れやすい。the proxy forwarding requests は「リクエストを転送しているプロキシ」で、設定の中身にならない。configure の後ろの名詞がすることは、to + 動詞で続ける。"
---

## 動詞 + to：「〜することを」

第 5 章で `need to` / `have to` を「〜する必要がある」と読んだ。`need` の後ろの to のかたまりは、need の「何を」に当たる（〜することを必要とする）。ほかの動詞でも、すぐ後ろの to のかたまりは「〜することを」と、動詞の中身にして読む。

| 書かれている形 | 読み方 |
| --- | --- |
| `need to + 動詞` | 〜する必要がある（第 5 章） |
| `try to + 動詞` | 〜しようとする |
| `fail to + 動詞` | 〜できない・〜しそこなう |
| `plan to + 動詞` | 〜するつもりだ・〜する予定だ |
| `forget to + 動詞` | 〜し忘れる |

::example{#tries-to-reconnect}

::example{#plan-to-drop}

to の後ろの動作をするのは、文の主語。`The client tries to reconnect` なら、つなぎ直すのは `The client`。

## エラーメッセージの Failed to ... と Unable to ...

::example{#failed-to-connect}

`Failed to connect ...` は、`The app failed to connect ...` の主語を省いた形で、「〜できなかった」。`Unable to connect ...`（〜できない）も、`The app is unable to connect ...` の主語と be 動詞を省いた形。何ができなかったかは、to の後ろに書いてある。

## 動詞 + 名詞 + to：名詞が〜するのを

allow / require / cause などは、後ろに「名詞 + to + 動詞」を続ける。このとき、**名詞が to の後ろの動作をする側** になる。

::figure{#verb-noun-to-structure}

::example{#allows-users}

主語が物（option・setting など）のときは、「このオプションで、ユーザーが〜できる」のように、物を「〜で」「〜を使うと」と訳すと自然。

| 書かれている形 | 読み方 |
| --- | --- |
| `allow X to + 動詞` | X が〜するのを許す・X が〜できるようにする |
| `require X to + 動詞` | X に〜することを求める（X は〜しなければならない） |
| `cause X to + 動詞` | X が〜する原因になる（X が〜してしまう） |
| `configure X to + 動詞` | X が〜するように設定する |
| `ask X to + 動詞` | X に〜するよう頼む |
| `expect X to + 動詞` | X が〜すると見込む・X が〜するはずだと考える |

::example{#requires-pr}

::example{#causes-query}

受動態にすると、この名詞が主語になる。`Users are not allowed to delete this project.`（ユーザーはこのプロジェクトを消せない）。第 5 章の `be required to`（〜しなければならない）も、require + 名詞 + to を受動態にした形。

:::note{tone="pitfall"}
`allows users to sign in` を「サインインするためのユーザーを許す」と、12-1 の名詞の説明に読まない。allow / require / cause などの後ろの名詞は、to の後ろの動作をする側。動詞の後ろに名詞 + to があったら、先にその動詞が上の表の仲間かを確かめる。
:::

:::note{tone="tip"}
avoid・finish・consider のように、to ではなく -ing を後ろに続ける動詞もある（`avoid using ...`：〜を使うのを避ける）。動詞の後ろの -ing は、次の章で読む。
:::
