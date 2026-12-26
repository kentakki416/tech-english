---
key: imperatives.steps-and-conditions
title: 手順の並びと条件 ── To ..., / If ..., / Once ...,
summary: 手順の文は「目的・条件の前置き」と「やること（命令形）」の 2 つでできていることが多い。To ..., は目的、If ..., は条件、Once ..., は「〜したら」。カンマの後ろの動詞が、実際にやること。
kind: read
minutes: 10
status: published
examples:
  - id: to-install-deps
    source: docs
    context_ja: README のインストール手順
    en: "To install the dependencies, [[run]] `npm install`."
    ja: "依存パッケージをインストールするには、`npm install` を実行する。"
  - id: if-windows
    source: docs
    context_ja: README の「セットアップ」
    en: "If you use Windows, [[use]] `setup.bat` instead of `setup.sh`."
    ja: "Windows を使っている場合は、`setup.sh` の代わりに `setup.bat` を使う。"
  - id: once-build-finishes
    source: docs
    en: "Once the build finishes, [[open]] `http://localhost:3000` in your browser."
    ja: "ビルドが終わったら、ブラウザーで `http://localhost:3000` を開く。"
  - id: stop-then-delete
    source: docs
    context_ja: トラブルシューティングの手順
    en: "[[Stop]] the server, [[then delete]] the `cache` folder."
    ja: "サーバーを止めてから、`cache` フォルダーを消す。"
  - id: optionally-log-level
    source: docs
    en: "[[Optionally]], set `LOG_LEVEL` to `debug` to see more details."
    ja: "（任意）より詳しい情報を見たいときは、`LOG_LEVEL` を `debug` に設定する。"
  - id: lets-add-route
    source: docs
    context_ja: チュートリアルの途中の文
    en: "Now [[let's add]] a route for the login page."
    ja: "では、ログインページのルートを足してみよう。"
figures:
  - id: purpose-then-action
    kind: sentence_diagram
    sentence: "To install the dependencies, run npm install."
    segments:
      - { text: "To install the dependencies,", role: modifier, label_ja: "目的（〜するには）" }
      - { text: "run", role: base_verb, label_ja: "やること（命令形）" }
      - { text: "npm install", role: object, label_ja: "何を" }
    caption_ja: "目的を先に書き、カンマの後ろに命令形でやることを書く。実際に手を動かすのは、カンマの後ろ。"
exercises:
  - key: to-reset-role
    type: choice
    source: docs
    context_ja: ヘルプのページ
    prompt_ja: "この文の To reset your password は、どんな働きをしていますか。"
    sentence: "To reset your password, click Forgot password on the sign-in page."
    choices:
      - "目的（パスワードをリセットするには）を表している"
      - "読む人にやることを命じている（パスワードをリセットしなさい）"
      - "過去にしたことを表している（パスワードをリセットした）"
      - "文の主語になっている（パスワードをリセットすることが〜）"
    answer: 0
    hint_ja: "「手順の文は『前置き + やること』」の「気をつけること」を見る。カンマの前と後ろのどちらに、手を動かす動詞があるかを考える。"
    explanation_ja: "To + 動詞の原形で始まり、カンマで区切られた前置きは「〜するには」という目的。やること（命令形）はカンマの後ろの click（押す）。過去を表す形はどこにも無い。To reset your password が主語なら、後ろに is などの文の動詞が続くはずだが、カンマの後ろは命令形の click なので、主語でもない。"
    mistake_ja: "文の頭の動詞を命令形だと思い、「リセットしなさい」と読みやすい。To が付いているか、カンマの後ろにもう 1 つ動詞の原形があるかを見る。"
  - key: once-migration
    type: choice
    source: docs
    context_ja: データベースの移行の手順
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Once the migration completes, drop the old table."
    choices:
      - "マイグレーションを一度だけ実行し、古いテーブルを消す"
      - "古いテーブルを消してから、マイグレーションを実行する"
      - "マイグレーションが終わったら、古いテーブルを消す"
      - "マイグレーションが失敗したら、古いテーブルを消す"
    answer: 2
    hint_ja: "「順番を表す Once と then」で、文の頭の `Once` の意味を確かめる。そのうえで、`completes` と `drop` のどちらが先に起きるかを考える。"
    explanation_ja: "Once ...,（〜したら、〜し終えたら）が前置きで、やることは drop the old table（古いテーブルを消す。SQL の DROP と同じ言葉）。順番はマイグレーションの完了 → テーブルを消す。「一度だけ実行し」は once を「一度」と読んだ誤り、「古いテーブルを消してから」は順番が逆、「失敗したら」は completes（終わる）を失敗と取り違えている。"
    mistake_ja: "once を「一度」とだけ覚えていると、「マイグレーションを一度だけ実行し」のように読む。文の頭の Once の後ろに主語と動詞が続いていたら、「〜したら」。"
  - key: if-needed-timeout
    type: reorder
    source: docs
    prompt_ja: "「必要なら、設定ファイルでタイムアウトを長くする。」という意味になるように並べ替えてください。"
    tokens: ["the", "timeout", "If", "config", "increase", "file", "in", "needed,", "the"]
    answers:
      - ["If", "needed,", "increase", "the", "timeout", "in", "the", "config", "file"]
    hint_ja: "図の `To install the dependencies, run npm install.` と同じく、カンマの付いた語で前置きを区切ってから、やること（動詞 + 何を）を組む。「設定ファイルで」に当たるかたまりの置き場所は、やることを組んでから考える。"
    explanation_ja: "If needed,（必要なら）を前置きにし、カンマの後ろに命令形の increase（増やす、長くする）を置く。何を the timeout、どこで in the config file の順。"
    mistake_ja: "日本語の「設定ファイルで」につられて in the config file を increase の前に置きやすい。英語では、やること（動詞 + 何を）を先に書き、場所は後ろに回す。"
  - key: if-port-in-use
    type: fill_blank
    source: docs
    context_ja: トラブルシューティング
    prompt_ja: "（ ）の動詞を、手順の文として正しい形にして空所に入れてください（1 語）。"
    sentence: "If the port is already in use, ____ (change) `PORT` in your `.env` file."
    accepted: ["change"]
    hint_ja: "カンマの前の `If` のかたまりと、カンマの後ろを分けて読む。カンマの後ろに主語があるかを確かめ、「手順の文は『前置き + やること』」の表の例と同じ形にする。"
    explanation_ja: "If ...,（〜なら）の後ろは、読む人がやること（命令形）なので動詞の原形 change。条件に当てはまる人だけがやる手順。"
    mistake_ja: "前半の is や、主語のある文の感覚につられて changes としやすい。カンマの後ろに主語が無ければ、動詞は原形。"
---

## 手順の文は「前置き + やること」

長い手順の文は、カンマで 2 つに分かれていることが多い。前半は目的や条件（なぜ・いつ・どんなときに）で、後半の命令形が実際にやること。

| 前置き | 意味 | 例 |
| --- | --- | --- |
| `To ...,` | 〜するには（目的） | `To install the dependencies, run ...` |
| `If ...,` | 〜なら（条件） | `If you use Windows, use ...` |
| `Once ...,` / `After ...,` | 〜したら / 〜した後で | `Once the build finishes, open ...` |
| `Before ...,` | 〜する前に | `Before you start, make sure ...` |

::figure{#purpose-then-action}

::example{#to-install-deps}

:::note{tone="pitfall"}
文の頭の `To install ...` は「インストールしなさい」ではない。`To` + 動詞の原形で始まり、カンマで区切られていたら目的（〜するには）。手を動かすのは、カンマの後ろの `run`。
:::

## 条件に当てはまらなければ、その手順は飛ばす

::example{#if-windows}

`If` の条件に当てはまらない人（macOS や Linux を使っている人）は、この手順をしなくてよい。手順書を読むときは、前置きの条件が自分に当てはまるかを先に判断する。

`unless`（〜でない限り）も条件を表し、`if ... not` と同じ意味になる。`Leave this field empty unless you use a proxy.`（プロキシを使わないなら、この欄は空のままにする）のように、やることの後ろに付くことが多い。

## 順番を表す Once と then

::example{#once-build-finishes}

文の頭の `Once` は「一度」ではなく、「〜したら（〜し終えたら）」。前置きのことが済んでから、やることに進む。

::example{#stop-then-delete}

`then` は「それから」。カンマの前の手順を先にやり、`then` の後ろの手順を次にやる。順番を入れ替えると、動いているサーバーが消したキャッシュをすぐ作り直してしまう、といったことが起きうる。

## やってもやらなくてもよい手順

::example{#optionally-log-level}

`Optionally,`（任意で）で始まる手順は、やらなくても先に進める。`If needed,`（必要なら）で始まる手順は、必要なときだけやる。自分に必要かを先に判断し、必要ならやってから進む。

## チュートリアルの Let's

::example{#lets-add-route}

`Let's` + 動詞の原形は「（一緒に）〜しよう」。読む人に命じるのではなく、書き手と一緒に進める書き方で、チュートリアルに多い。やることは命令形の手順と同じ。
