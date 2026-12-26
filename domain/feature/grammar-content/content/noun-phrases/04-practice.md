---
key: noun-phrases.practice
title: 練習：冠詞が省かれる場所と、冠詞の読み分け
summary: コミットメッセージ・変更履歴の箇条書き・ログ・ボタンのラベルでは、短くするために冠詞を省くことが多い。ふつうの文との違いを知ったうえで、冠詞と複数形の読み分けを練習する。
kind: practice
minutes: 10
status: published
examples:
  - id: add-retry-commit
    source: commit_message
    en: "Add [[retry option]] to [[upload command]]"
    ja: "アップロードのコマンドに、やり直しのオプションを足す"
  - id: add-retry-pr
    source: pull_request
    context_ja: 上のコミットと同じ変更の PR の説明
    en: "This PR adds [[a retry option]] to [[the upload command]]."
    ja: "この PR は、アップロードのコマンドにやり直しのオプションを足す。"
  - id: config-not-found
    source: log
    en: "WARN [[Config file]] not found, using defaults"
    ja: "警告：設定ファイルが見つからないため、既定値を使う"
  - id: fixed-crash
    source: changelog
    context_ja: 変更履歴の箇条書き
    en: "Fixed [[crash]] when [[config file]] is empty."
    ja: "設定ファイルが空のときに異常終了する不具合を直した。"
  - id: default-settings
    source: docs
    en: "If [[the config file]] is empty, the app uses [[the default settings]]."
    ja: "設定ファイルが空なら、アプリは既定の設定を使う。"
exercises:
  - key: commit-to-sentence
    type: choice
    source: commit_message
    prompt_ja: "このコミットメッセージを、PR の説明のようなふつうの文にしたとき、正しいものはどれですか。"
    sentence: "Remove unused import"
    choices:
      - "This change removes a unused import."
      - "This change removes an unused import."
      - "This change removes unused an import."
      - "This change remove an unused import."
    answer: 1
    hint_ja: "「冠詞を省く場所」の表の「ふつうの文にすると」の列のように、省かれた冠詞を戻す。a か an かは 2-2 の「a と an は、綴りではなく音で決まる」で、動詞の形は主語が 1 つかどうかで確かめる。"
    explanation_ja: "ふつうの文では、数えられる名詞の単数形 import に冠詞を付ける。unused は「アン」と母音の音で始まるので an。冠詞は形容詞（unused）のさらに前に置く。主語 This change は 1 つなので、動詞は removes。「a unused import」は a と an の誤り、「unused an import」は語順の誤り、「This change remove an unused import.」は -s が無い。"
    mistake_ja: "コミットメッセージの短い形のまま文にすると、冠詞を落とした removes unused import になりやすい。PR の説明や Issue のようなふつうの文では、冠詞を省かない。"
  - key: the-token-refers
    type: choice
    source: docs
    context_ja: アクセストークンを作る画面の説明
    prompt_ja: "2 つめの文の the token は、何を指していますか。"
    sentence: "Create a new token and copy it. You cannot see the token again after you close this page."
    choices:
      - "このページにあるすべてのトークン"
      - "どれでもよいトークン 1 つ"
      - "前から使っていた古いトークン"
      - "1 つめの文で作った新しいトークン"
    answer: 3
    hint_ja: "「読み分けのおさらい」の the の行を見直し、2-2 の「文の流れを追う：a で出てきて、the で指す」と同じように、前の文から同じ名詞を探す。"
    explanation_ja: "1 つめの文の a new token で初めて出てきたトークンを、2 つめの文で the token と指している。the は「どれのことか分かる」しるしなので、前の文から同じものを探す。すべてのトークンなら all the tokens、どれでもよい 1 つなら a token になる。古いトークンの話は出てきていない。"
    mistake_ja: "the を読み飛ばすと、「トークンは閉じたら二度と見られない」という一般の話に読んでしまう。the token は、今作ったトークンのこと。"
  - key: work-on-the-branch
    type: reorder
    source: docs
    prompt_ja: "「ブランチを 1 つ作り、そのブランチで作業する。」という意味になるように並べ替えてください。"
    tokens: ["branch", "the", "work", "Create", "and", "a", "on", "branch"]
    answers:
      - ["Create", "a", "branch", "and", "work", "on", "the", "branch"]
    hint_ja: "日本語の「1 つ作り」と「そのブランチ」がそれぞれどの冠詞に当たるかを「読み分けのおさらい」で決めてから、2 つの動詞のかたまりを `and` でつなぐ。"
    explanation_ja: "初めて出てくるブランチは a branch、2 回目は「今作ったそのブランチ」なので the branch。Create a branch（ブランチを作る）と work on the branch（そのブランチで作業する）を and でつなぐ。"
    mistake_ja: "a と the を入れ替えて Create the branch and work on a branch とすると、英語の形としては成り立つが、「決まったブランチを作り、どれか別のブランチで作業する」という食い違った意味になる。"
  - key: click-the-save-button
    type: fill_blank
    source: docs
    context_ja: 設定画面の操作の説明
    prompt_ja: "空所に a / an / the のどれかを入れてください。"
    sentence: "Open the settings page and click ____ Save button."
    accepted: ["the"]
    hint_ja: "2-2 の最初の表の「意味」の行を見直す。設定ページに Save ボタンがいくつあり、読む人がどのボタンのことか分かるかを考えて、表のどちらの列に当たるかを決める。"
    explanation_ja: "設定ページの Save ボタンは、その画面に 1 つだけあるもので、どれのことか読む人にも分かる。場面で 1 つに決まるので the。"
    mistake_ja: "初めて出てくる語だから a、と考えやすい。初めて出てきても、その場面で 1 つに決まるもの（その画面のボタン、このアプリのデータベース）には the を付ける。"
  - key: more-information-needed
    type: choice
    source: issue
    context_ja: Issue への返信
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "We need ____ about the error. Can you share the full log?"
    choices: ["more information", "more informations", "an information", "many information"]
    answer: 0
    hint_ja: "前の節の「数えられる名詞と、数えない名詞」の表と「気をつけること」を見直す。`information` がどちらの名詞かを確かめ、その名詞に付けられない語と形を外していく。"
    explanation_ja: "information は数えない名詞なので、-s も a も付けない。more（もっと多くの）は数えない名詞にもそのまま使えるので「more information」が正しい。「more informations」は -s を、「an information」は an を付けている。many は数えられる名詞の複数形に使う語なので、「many information」も誤り。"
    mistake_ja: "日本語の「情報をいくつか」の感覚で informations と書きやすい。数えたいときは a piece of information や some details のように言い換える。"
---

## 冠詞を省く場所

ふつうの文では、数えられる名詞の単数形に a か the（または this / its など）が付く。ただし、短さが大事な場所では冠詞を省くことが多い。冠詞が無いのを見ても、誤りとは限らない。

| 場所 | 例 | ふつうの文にすると |
| --- | --- | --- |
| コミットメッセージ | `Fix typo in README` | `This fixes a typo in the README.` |
| 変更履歴の箇条書き | `Fixed crash on startup.` | `We fixed a crash on startup.` |
| ボタン・メニューのラベル | `Add item` / `Delete account` | `Add an item.` / `Delete the account.` |
| ログ・エラーメッセージ | `File not found` | `The file was not found.` |

::example{#add-retry-commit}

::example{#add-retry-pr}

同じ変更でも、コミットメッセージは冠詞を省き、PR の説明はふつうの文で書く。

::example{#config-not-found}

::example{#fixed-crash}

::example{#default-settings}

ログと変更履歴では `config file` に冠詞が無いが、ドキュメントの本文では `the config file` と書く。

## 読み分けのおさらい

- **a / an**：初めて出てくる、どれか 1 つ
- **the**：どれのことか分かる（前に出た・後ろの説明で決まる・first や same で決まる・場面で決まる）
- **冠詞の無い複数形・数えない名詞**：種類全体の話、または量の話
- **冠詞の無い単数形**：コミットメッセージ・見出し・ラベル・ログのような短い書き方

:::note{tone="pitfall"}
自分で書くときに、コミットメッセージの短い書き方を PR の説明や Issue に持ち込まない。ふつうの文で冠詞が抜けると、読む人には「どれのことか」が伝わりにくくなる。
:::
