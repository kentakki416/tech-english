---
key: noun-phrases.plural-and-uncountable
title: 複数形と、数えない名詞
summary: 数えられる名詞は、2 つ以上なら -s を付ける。information や software のような「数えない名詞」は、a も -s も付けない。冠詞の無い複数形や数えない名詞は「〜というもの全般」を表す。
kind: read
minutes: 10
status: published
examples:
  - id: feedback-welcome
    source: pull_request
    context_ja: PR の説明の最後
    en: "Any [[feedback]] on the new API design is welcome."
    ja: "新しい API の設計について、どんな意見でも歓迎します。"
  - id: more-information
    source: cli
    en: "For [[more information]], run the command with --verbose."
    ja: "くわしい情報は、コマンドを --verbose 付きで実行して確かめる。"
  - id: status-codes
    source: api_reference
    en: "This endpoint returns one of [[the following status codes]]."
    ja: "このエンドポイントは、次のステータスコードのどれかを返す。"
  - id: this-code
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[This code]] is hard to test. Could we move the network call into a separate function?"
    ja: "このコードはテストしにくいです。ネットワークの呼び出しを別の関数に移せますか。"
  - id: tests-network
    source: docs
    context_ja: コントリビューションの手引き
    en: "[[Unit tests]] should not depend on [[network access]]."
    ja: "単体テストは、ネットワークにつながることを前提にすべきではない。"
exercises:
  - key: some-feedback
    type: choice
    source: chat
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Please send us ____ about the new dashboard."
    choices: ["some feedback", "a feedback", "feedbacks", "many feedbacks"]
    answer: 0
    hint_ja: "「技術文書でよく出る数えない名詞」で `feedback` がどちらの名詞かを確かめてから、「数えられる名詞と、数えない名詞」の表で、その名詞に付けられる語と形を見る。"
    explanation_ja: "feedback（意見）は数えない名詞なので、a も -s も付けない。量を言うときは some（いくらかの）を前に置いて some feedback にする。a feedback・feedbacks・many feedbacks は、どれも feedback を数えられる名詞として扱っているので誤り。"
    mistake_ja: "日本語の「フィードバックを 2 つもらった」の感覚で feedbacks と書きやすい。1 件ずつ数えたいときは a piece of feedback / two comments のように、数えられる名詞を足す。"
  - key: dependencies-plural
    type: choice
    source: docs
    prompt_ja: "空所に入る正しい形を選んでください。"
    sentence: "This tool checks all ____ in package.json for known security problems."
    choices: ["dependency", "dependencys", "dependencies", "dependencyes"]
    answer: 2
    hint_ja: "空所の前の `all` から単数か複数かを決める。「複数形の作り方」で、y で終わる語のうち、y の前が母音の語と子音の語のどちらに当たるかを見て、作り方を選ぶ。"
    explanation_ja: "all（すべての）の後ろなので複数形。dependency は「子音 + y」で終わる語なので、y を i に変えて -es を付け、dependencies にする。dependency は単数のまま、dependencys と dependencyes は綴りの誤り。"
    mistake_ja: "y で終わる語にそのまま -s を付けて dependencys としやすい。key → keys のように y の前が母音なら -s だけ、query → queries のように子音なら y を i に変えて -es。"
  - key: lot-of-information
    type: reorder
    source: docs
    context_ja: ログの読み方の説明
    prompt_ja: "「そのログには、リクエストについての多くの情報が入っている。」という意味になるように並べ替えてください。"
    tokens: ["information", "contains", "of", "The", "request", "a", "about", "log", "lot", "the"]
    answers:
      - ["The", "log", "contains", "a", "lot", "of", "information", "about", "the", "request"]
    hint_ja: "主語・動詞・「何を」・「何についての」の順に組む。`information` が数えない名詞であることから、`a` をどの語と組むかを「数えられる名詞と、数えない名詞」の表で確かめる。"
    explanation_ja: "主語 The log → 動詞 contains（含む）→ 何を a lot of information（多くの情報）→ 何についての about the request。information は数えない名詞なので -s が付かず、a lot of（たくさんの）と組む。"
    mistake_ja: "a を information の前に置いて a information としやすいが、数えない名詞に a は付かない。ここの a は lot と組んで a lot of（たくさんの）になる。"
  - key: three-libraries
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "（ ）の名詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "We have three ____ (library) for date handling. Let's keep only one."
    accepted: ["libraries"]
    hint_ja: "空所の前の `three` から複数形にする。「複数形の作り方」で、`library` の最後の y の前の文字が母音か子音かを見て、作り方を選ぶ。"
    explanation_ja: "three（3 つの）の後ろなので複数形。library は「子音 r + y」で終わるので、y を i に変えて -es を付け、libraries にする。"
    mistake_ja: "librarys と書きやすい。y の前が子音（r）なので、y を i に変えて -es。"
---

## 数えられる名詞と、数えない名詞

英語の名詞は、1 つ・2 つと数えられるもの（file、request、user）と、数えないもの（information、software、feedback）に分かれる。数えない名詞には、a も -s も付けない。

| | 数えられる名詞 | 数えない名詞 |
| --- | --- | --- |
| 1 つのとき | `a file` / `the file` | `information`（a を付けない） |
| 2 つ以上 | `files` / `two files` | 形は変わらない（-s を付けない） |
| いくつか・少し | `some files` / `a few files` | `some information` / `a little information` |
| たくさん | `many files` | `much information`（主に否定・疑問の文で使う） |
| どちらにも使える | `a lot of files` | `a lot of information` |

## 複数形の作り方

- ふつうは -s：`files`、`requests`、`tokens`
- s / x / ch / sh で終わる語は -es：`processes`、`indexes`、`patches`、`hashes`
- 子音 + y で終わる語は、y を i に変えて -es：`dependencies`、`queries`、`libraries`
- 母音 + y で終わる語は -s だけ：`keys`、`arrays`、`delays`
- 形が変わる語：`child` → `children`（子プロセスの `child processes` では、`child` は説明の語なので単数のまま）、`index` → `indexes` または `indices`（どちらも使う）

::example{#status-codes}

## 技術文書でよく出る数えない名詞

`information`（情報）、`software`、`hardware`、`feedback`（意見）、`documentation`（ドキュメント）、`access`（アクセス）、`storage`（保存の場所）、`traffic`（通信量）。日本語ではつい数えたくなる語が多い。

1 つ・2 つと数えたいときは、数えられる名詞を足す：`a piece of feedback`（1 件の意見）、`a software package`（1 つのソフトウェアのパッケージ）、`two pages of documentation`。

::example{#feedback-welcome}

::example{#more-information}

### code と data

- `code` は「ソースコード」の意味では数えない（`some code`、`This code is ...`）。「番号・記号」の意味では数える（`an error code`、`status codes`）
- `data` は、もとは複数形の語。技術文書では数えない名詞として `The data is ...` と単数で扱うことが多いが、`The data are ...` と複数で扱う書き方もあり、どちらも誤りではない

::example{#this-code}

## 冠詞の無い名詞で「〜というもの全般」

特定のものではなく、種類全体の話をするときは、数えられる名詞なら **冠詞なしの複数形**、数えない名詞なら **冠詞なし** で使う。`Tests should be fast.`（テストというものは速くあるべき）は、どれか特定のテストではなく、テスト全般の話。

::example{#tests-network}

:::note{tone="pitfall"}
`informations`、`softwares`、`feedbacks`、ソースコードの意味の `codes` は、どれも誤りと受け取られやすい。日本語では数えられそうでも、英語で数えない名詞には -s を付けない。
:::
