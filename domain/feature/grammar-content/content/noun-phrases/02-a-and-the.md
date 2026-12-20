---
key: noun-phrases.a-and-the
title: a と the ── 「初めて出てきた 1 つ」と「どれか分かるもの」
summary: a / an は、初めて話に出てくる、どれか 1 つのもの。the は、読む人にも「どれのことか」が分かるもの。the を見たら、どれを指しているかを探すと文の流れを追える。
kind: read
minutes: 10
status: draft
examples:
  - id: branch-flow
    source: docs
    context_ja: コントリビューションの手順
    en: "Create [[a new branch]] for your change, then push [[the branch]] to the remote repository."
    ja: "変更のために新しいブランチを作り、そのブランチをリモートのリポジトリに push する。"
  - id: error-on-mobile
    source: issue
    context_ja: Issue の不具合の報告
    en: "I get [[an error]] when I open the settings page. [[The error]] only appears on mobile."
    ja: "設定ページを開くとエラーが出ます。そのエラーはスマートフォンでだけ出ます。"
  - id: first-item
    source: api_reference
    en: "Returns [[the first item]] that matches the condition."
    ja: "条件に合う最初の要素を返す。"
  - id: connect-database
    source: error_message
    en: "Error: Could not connect to [[the database]]."
    ja: "エラー：データベースに接続できなかった。"
  - id: api-key-and-url
    source: docs
    context_ja: README の「はじめに」の節
    en: "Each client needs [[an API key]] and [[a URL]] for callbacks."
    ja: "クライアントごとに、API キーと、コールバックを受ける URL が要る。"
exercises:
  - key: a-then-the
    type: choice
    source: issue
    context_ja: Issue の最初の書き込み
    prompt_ja: "Issue の最初の書き込みです。空所に入る組み合わせとして最も適切なものを選んでください。"
    sentence: "I found ____ bug in the parser. ____ bug only happens with empty files."
    choices: ["the / A", "a / The", "a / A", "the / The"]
    answer: 1
    hint_ja: "「要点：the は「どれのことか分かる」のしるし」の表を見直す。Issue の最初の書き込みで、読む人がこのバグをもう知っているかを先に考え、次に 2 つめの文のバグが何を指すかを決める。"
    explanation_ja: "最初の書き込みなので、バグは読む人にとって初めて出てくるもの。だから 1 つめの空所は a。2 つめの空所は「今言ったそのバグ」なので The。2 つめの空所を A にすると別のバグの話に聞こえ、1 つめの空所を the にすると、読む人がもう知っているバグのように聞こえる。"
    mistake_ja: "日本語には a と the の区別が無いので、どちらも a にしがち。2 回目に出てきたものは、どれのことか分かっているので the にする。"
  - key: an-api-key
    type: choice
    source: docs
    prompt_ja: "空所に入る組み合わせとして正しいものを選んでください。"
    sentence: "To call this endpoint, you need ____ API key and ____ user ID."
    choices: ["a / an", "a / a", "an / an", "an / a"]
    answer: 3
    hint_ja: "「a と an は、綴りではなく音で決まる」の表を見直す。空所の後ろの `API` と `user` を声に出して読み、それぞれの最初の音が母音かどうかを確かめる。"
    explanation_ja: "a と an は、次の語の最初の音で決まる。API は「エイ・ピー・アイ」と母音の音で始まるので an。user は「ユーザー」と、y に近い子音の音で始まるので a。"
    mistake_ja: "綴りの最初の文字で決めると、u で始まる user に an を付けてしまう。綴りではなく、読んだときの最初の音で決める。"
  - key: first-matching-item
    type: reorder
    source: api_reference
    prompt_ja: "「この関数は、条件に一致した最初の要素を返す。」という意味になるように並べ替えてください。"
    tokens: ["first", "returns", "item", "This", "the", "matching", "function"]
    answers:
      - ["This", "function", "returns", "the", "first", "matching", "item"]
    hint_ja: "動詞の後ろに「何を返すか」のかたまりを置く。「最初の」がどの冠詞と組むかは「the が付く 4 つの理由」で、語を積む順は前の節の「名詞の前には、説明の語が積み重なる」の表で確かめる。"
    explanation_ja: "「最初の」は 1 つに決まるので the first。名詞のかたまりは the → first → matching（一致した）→ item（要素）の順に積む。"
    mistake_ja: "日本語の「最初の」には冠詞が無いので、a を付けたり冠詞を落としたりしやすい。「条件に合う最初の 1 つ」のように 1 つに決まるときは、the first / the last / the same / the only の形にする。"
  - key: an-environment-variable
    type: fill_blank
    source: docs
    context_ja: トラブルシューティングの節
    prompt_ja: "空所に a か an を入れてください。"
    sentence: "This error usually means that ____ environment variable is missing."
    accepted: ["an"]
    hint_ja: "「a と an は、綴りではなく音で決まる」を見直す。空所のすぐ後ろの語を声に出して読み、最初の音で決める。"
    explanation_ja: "environment は「エンヴァイロメント」と母音の音で始まるので an。「どれか 1 つの環境変数が足りない」という意味で、どの変数かはまだ決まっていない。"
    mistake_ja: "variable（ヴァリアブル）の音に引っ張られて a にしやすい。a / an は、すぐ後ろの語（ここでは environment）の音で決める。"
---

## 要点：the は「どれのことか分かる」のしるし

| | a / an | the |
| --- | --- | --- |
| 意味 | 初めて出てくる・どれでもよい 1 つ | どれのことか、読む人にも分かる |
| 例 | `Create a new branch.` | `Push the branch to the remote.` |
| 訳し方 | 「ある 1 つの」「1 つ」（訳さないことも多い） | 「その」「あの」（訳さないことも多い） |

日本語には a と the の区別が無いので、全部を訳す必要は無い。大事なのは、**the があれば「どれのことかもう決まっている」** と気づくこと。

## 文の流れを追う：a で出てきて、the で指す

::example{#branch-flow}

最初の `a new branch` で初めて出てきて、次の `the branch` は「さっき作ったそのブランチ」を指している。the を見たら、前の文から同じものを探す。

::example{#error-on-mobile}

## the が付く 4 つの理由

1. **前に出てきた**：上の 2 つの例
2. **後ろの説明で 1 つに決まる**：`the file that you uploaded`（あなたがアップロードしたファイル）
3. **順番や「同じ」で 1 つに決まる**：`the first`、`the last`、`the same`、`the only`
4. **場面で 1 つに決まる**：そのシステムのデータベース、今使っている人、その画面の Save ボタン

::example{#first-item}

::example{#connect-database}

エラーメッセージの `the database` は、前に出てきていないが、「このアプリがつないでいるデータベース」と場面で 1 つに決まる。

## a と an は、綴りではなく音で決まる

次の語が **母音の音**（ア・イ・ウ・エ・オに近い音）で始まるなら an、それ以外は a。

| an | a |
| --- | --- |
| `an error`、`an API`（エイ）、`an HTTP request`（エイチ） | `a URL`（ユー）、`a user`（ユー）、`a unique ID`（ユー） |

::example{#api-key-and-url}

:::note{tone="tip"}
略語は読み方で決まるので、読み方が人によって違う語（SQL を「エス・キュー・エル」と読むか「シークェル」と読むか）は、a と an の両方が使われる。どちらで書いても誤りではない。
:::
