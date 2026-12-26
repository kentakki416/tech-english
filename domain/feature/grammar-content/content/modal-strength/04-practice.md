---
key: modal-strength.practice
title: 練習：助動詞の強さの物差し
summary: 「しなければならない ↔ してよい」と「確実 ↔ かもしれない」の 2 つの物差しに、will（確実にそうなる）と need to / have to / be required to を加えて、注意書きの重さを読み分ける練習。
kind: practice
minutes: 10
status: published
examples:
  - id: will-delete-tmp
    source: cli
    context_ja: コマンドを実行する前の確認
    en: "This command [[will delete]] all files in the `tmp` folder."
    ja: "このコマンドは、`tmp` フォルダーのファイルをすべて消す。"
  - id: need-to-restart-terminal
    source: docs
    context_ja: README のインストール手順
    en: "You [[need to]] restart the terminal after the installation."
    ja: "インストールの後に、ターミナルを再起動する必要がある。"
  - id: required-to-sign-cla
    source: docs
    context_ja: 貢献の手引き
    en: "Contributors [[are required to]] sign the CLA before their first pull request is merged."
    ja: "貢献者は、最初のプルリクエストがマージされる前に、CLA（貢献についての同意書）に署名しなければならない。"
  - id: should-not-expose-ids
    source: code_review
    context_ja: PR のレビューのコメント
    en: "We [[should not]] expose internal IDs in the public API."
    ja: "公開の API で、内部の ID を外に出すべきではありません。"
  - id: server-may-close
    source: docs
    context_ja: API の仕様書
    en: "The server [[MAY]] close idle connections after 60 seconds."
    ja: "サーバーは、使われていない接続を 60 秒後に閉じてもよい。"
exercises:
  - key: will-overwrite
    type: choice
    source: cli
    prompt_ja: "この警告の意味として正しいものはどれですか。"
    sentence: "Warning: This will overwrite your local changes."
    choices:
      - "このまま進むと、手元の変更が上書きされるかもしれない"
      - "このまま進むと、手元の変更は上書きされる"
      - "手元の変更を上書きしてもよい"
      - "手元の変更を、自分で上書きしなければならない"
    answer: 1
    hint_ja: "「確実 ↔ かもしれない」の表で、`will` がどの段にあり、`may` / `might` とどう違うかを確かめる。上書きをするのが読む人か、このまま進んだ処理かも考える。"
    explanation_ja: "警告の will は「（このまま進めば）確実にそうなる」。手元の変更は上書きされて消える。「上書きされるかもしれない」は may / might の読み方で、will より弱い。「上書きしてもよい」は許可、「自分で上書きしなければならない」は義務で、どちらも will の意味ではない。"
    mistake_ja: "will を「未来の予定」と軽く読んだり、「かもしれない」くらいに読んだりすると、変更が消えることを見落とす。警告の will は、確認の y を押す前に必ず読む。"
  - key: requests-must-include-key
    type: choice
    source: api_reference
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "All requests ____ include a valid API key. Requests without a key are rejected."
    choices: ["might", "may", "could", "must"]
    answer: 3
    hint_ja: "空所の文だけで決めず、2 つめの文 `Requests without a key are rejected.` が何を言っているかを先に読む。そのうえで「しなければならない ↔ してよい」の表で、それに合う強さの語を探す。"
    explanation_ja: "2 つめの文に「キーの無いリクエストは拒否される」とあるので、キーは必須。必須を表す must が入る。might と could は「かもしれない」、may は「してよい」か「かもしれない」で、どれも「無いと拒否される」と合わない。"
    mistake_ja: "空所の文だけを見ると may も入りそうに見える。後ろの文（rejected）まで読んで、必須かどうかを決める。"
  - key: dont-need-node16
    type: choice
    source: pull_request
    context_ja: PR の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "We don't need to support Node.js 20 anymore."
    choices:
      - "もう Node.js 20 に対応する必要はない"
      - "もう Node.js 20 に対応してはいけない"
      - "まだ Node.js 20 に対応しなければならない"
      - "Node.js 20 には、もう対応できない"
    answer: 0
    hint_ja: "「しなければならない ↔ してよい」の表で `do not need to` がある行を探し、`must not` の行とどう違うかを確かめる。次に `not ... anymore` の意味を足して読む。"
    explanation_ja: "don't need to は「〜する必要が無い」。not ... anymore は「もう〜ない」。対応を続けても止めてもよいが、続ける必要は無い、という意味。「対応してはいけない」は must not（禁止）、「まだ Node.js 20 に対応しなければならない」は反対の意味、「もう対応できない」は cannot（できない）の読み方。"
    mistake_ja: "don't need to を「してはいけない」と読みやすい。「必要が無い」と「禁止」は別。"
  - key: value-must-range
    type: fill_blank
    source: api_reference
    prompt_ja: "「この値は、0 から 100 の間でなければならない。」という意味になるように、空所に入る助動詞を 1 語で入れてください。"
    sentence: "The value ____ be between 0 and 100."
    accepted: ["must", "shall"]
    hint_ja: "問いの日本語の「〜でなければならない」が必須か推奨かを先に決め、「しなければならない ↔ してよい」の表で、その強さの行にある 1 語の助動詞を探す。"
    explanation_ja: "「〜でなければならない」は必須なので must。仕様書では同じ意味で shall を使うこともある（RFC 2119 でも SHALL は MUST と同じ意味）。should は「〜であるべき（推奨）」で、必須ではない。"
    mistake_ja: "日本語の「〜べき」に引かれて should を入れやすい。should は外れることもある推奨で、「でなければならない」の強さは must。"
  - key: need-docker-before-script
    type: reorder
    source: docs
    context_ja: README の「必要なもの」
    prompt_ja: "「このスクリプトを実行する前に、Docker をインストールする必要がある。」という意味になるように並べ替えてください。"
    tokens: ["script", "Docker", "need", "you", "install", "before", "to", "run", "You", "this"]
    answers:
      - ["You", "need", "to", "install", "Docker", "before", "you", "run", "this", "script"]
    hint_ja: "「need to / have to / be required to」の例文 `You need to restart the terminal after the installation.` と同じ形で前半を組み、「このスクリプトを実行する前に」に当たるかたまりを後ろに置く。大文字で始まる語と小文字で始まる語のどちらが文の頭かも手がかりになる。"
    explanation_ja: "You need to + 動詞の原形（〜する必要がある）。何を Docker、いつ before you run this script（このスクリプトを実行する前に）。大文字の You が文の頭で、小文字の you は before の後ろの主語。"
    mistake_ja: "install と run を取り違えて You need to run this script before you install Docker としやすい。英語としては成り立つが、順番が逆の意味になる。"
---

## 2 つの物差し

助動詞の強さは、2 つの物差しに分けて考えると読み違えにくい。

### しなければならない ↔ してよい

| 強さ | 語 | 読み方 |
| --- | --- | --- |
| 強い | `must` / `have to` / `need to` / `be required to` | しなければならない（必須） |
| 中 | `should` | したほうがよい（推奨） |
| 弱い | `may` / `can` | してよい（任意・許可） |
| 禁止 | `must not` / `may not`（規則の文） | してはいけない |
| 不要 | `do not have to` / `do not need to` | しなくてよい |

### 確実 ↔ かもしれない

| 強さ | 語 | 読み方 |
| --- | --- | --- |
| 確実 | `will` | （このまま進めば）そうなる |
| ほぼ確実 | `should` | 〜のはず |
| ありうる | `may` | 〜かもしれない |
| 控えめ | `might` / `could` | 〜かもしれない（控えめ） |

可能性の強さの差は感覚的なもので、書き手によって揺れる。特に may と might の差は小さい。

## will：警告の文では「確実にそうなる」

::example{#will-delete-tmp}

`will` の付いた警告は、「このまま進めば、必ずそうなる」という予告。確認の前に読む。

## need to / have to / be required to

::example{#need-to-restart-terminal}

::example{#required-to-sign-cla}

`need to` と `have to` は手順書で多い「必要がある」。`be required to` は、決まりとして求められていることを硬く言う形。

::example{#should-not-expose-ids}

レビューの `We should not ...` は「〜しないほうがよい」という推奨の指摘。`must not` ほどの決まりではないが、受けたら直すか、直さない理由を返す。

## 仕様書の MAY は、相手の自由

::example{#server-may-close}

仕様書の `MAY` は「してもよい」。サーバーが閉じてもよいということは、クライアントの側は、接続がいつ閉じられても動くように作っておく必要がある、ということ。
