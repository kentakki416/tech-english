---
key: sentence-core.subject-verb
title: 主語と動詞を先に探す
summary: 英語の文は「主語（何が）」のすぐ後ろに「動詞（どうする）」が来る。長い文でも、まずこの 2 つを見つけてから残りを読む。
kind: read
minutes: 9
status: published
examples:
  - id: installer-checks
    source: docs
    context_ja: README のインストール手順
    en: "[[The installer]] [[checks]] your Node.js version first."
    ja: "インストーラーは、まず Node.js のバージョンを確かめる。"
  - id: build-fails
    source: issue
    context_ja: Issue の不具合の報告
    en: "After the upgrade to v2.1, [[the build]] [[fails]] on Windows."
    ja: "v2.1 に上げた後、Windows ではビルドが失敗する。"
  - id: function-retries
    source: code_comment
    code: "// This function retries the request up to three times.\nasync function fetchWithRetry(url) {"
    en: "[[This function]] [[retries]] the request up to three times."
    ja: "この関数は、リクエストを最大 3 回までやり直す。"
  - id: port-in-use
    source: error_message
    en: "Error: [[Port 3000]] [[is]] already in use."
    ja: "エラー：ポート 3000 はすでに使われている。"
  - id: there-are-two-ways
    source: docs
    context_ja: README の「インストール」の節
    en: "There [[are]] [[two ways]] to install the CLI."
    ja: "CLI をインストールする方法は 2 つある。"
figures:
  - id: subject-verb-core
    kind: sentence_diagram
    sentence: "The installer checks your Node.js version first."
    segments:
      - { text: "The installer", role: subject, label_ja: "主語（何が）" }
      - { text: "checks", role: verb, label_ja: "動詞（どうする）" }
      - { text: "your Node.js version", role: object, label_ja: "何を（次の節で扱う）" }
      - { text: "first", role: modifier, label_ja: "飾り（いつ）" }
    caption_ja: "まず主語と動詞の 2 つを見つける。残りは、この 2 つに付け足された情報。"
  - id: there-are
    kind: sentence_diagram
    sentence: "There are two ways to install the CLI."
    segments:
      - { text: "There", role: there, label_ja: "形を整える語" }
      - { text: "are", role: verb, label_ja: "動詞（ある）" }
      - { text: "two ways", role: subject, label_ja: "意味の上の主語（何があるか）" }
      - { text: "to install the CLI", role: modifier, label_ja: "どんな方法か" }
    caption_ja: "There is / There are の文では、何があるか（意味の上の主語）が動詞の後ろに来る。is と are は、この後ろの名詞に合わせる。"
exercises:
  - key: find-main-verb
    type: choice
    source: docs
    prompt_ja: "次の文の動詞（時制を持つ動詞）はどれですか。"
    sentence: "The configuration file in the project root overrides the default settings."
    choices: ["overrides", "file", "root", "settings"]
    answer: 0
    hint_ja: "「見つけ方の 3 つの手がかり」の 1 と 2 を順に使う。文の頭の名詞のかたまりと、それを説明する `in` で始まる飾りの後ろで、最初に出てくる時制を持つ動詞を探す。"
    explanation_ja: "主語は The configuration file（設定ファイル）で、in the project root（プロジェクトの一番上のフォルダーにある）は「どこの」を足す飾り。その後ろで最初に出てくる時制を持つ動詞が overrides（上書きする）。-s が付いているのは、主語の file が 1 つだから。root と settings は名詞。"
    mistake_ja: "file には「（書類を）提出する」という動詞の意味もあるので、動詞に見えることがある。ここでは The configuration の後ろに続く名詞で、主語のかたまりの一部。"
  - key: find-subject
    type: choice
    source: docs
    prompt_ja: "次の文の主語はどれですか。"
    sentence: "In most cases, the default timeout of 30 seconds is enough."
    choices: ["In most cases", "30 seconds", "the default timeout of 30 seconds", "enough"]
    answer: 2
    hint_ja: "「見つけ方の 3 つの手がかり」の 1 を見る。文の頭の飾りをカンマまで外し、残りで先に動詞を見つけてから、その前の主語のかたまりがどこから始まるかを考える。"
    explanation_ja: "In most cases,（たいていの場合）はカンマまでの飾り。カンマの後ろの the default timeout of 30 seconds（30 秒という既定のタイムアウト）が主語で、is が動詞、enough（足りる）が主語の説明。of 30 seconds は timeout を説明しているので、主語のかたまりに含める。"
    mistake_ja: "is のすぐ前にある 30 seconds だけを主語だと思いやすい。of 30 seconds は「30 秒の」と timeout を説明する部分で、この文が言っているのは「既定のタイムアウトで足りる」こと。"
  - key: script-resets-db
    type: reorder
    source: code_comment
    prompt_ja: "「このスクリプトは、各テストの前にデータベースをリセットする。」という意味になるように並べ替えてください。"
    tokens: ["the", "resets", "before", "script", "This", "test", "database", "each"]
    answers:
      - ["This", "script", "resets", "the", "database", "before", "each", "test"]
    hint_ja: "「日本語と英語は、動詞の場所が違う」の図の `The installer checks your Node.js version first.` と同じ順に組む。主語のすぐ後ろに何を置くか、「いつ」をどこに置くかを考える。"
    explanation_ja: "主語 This script（このスクリプト）→ 動詞 resets（リセットする）→ 何を the database → いつ before each test（各テストの前に）の順。英語は主語のすぐ後ろに動詞を置く。"
    mistake_ja: "日本語の順に「このスクリプトは → 各テストの前に → データベースを → リセットする」と並べると、動詞が最後になってしまう。英語では動詞を主語のすぐ後ろに置き、「いつ」は文の最後に回すことが多い。"
  - key: requests-require
    type: fill_blank
    source: api_reference
    prompt_ja: "（ ）の動詞を現在形の正しい形にして、空所に入れてください（1 語）。"
    sentence: "Every request to the admin endpoints ____ (require) a valid token."
    accepted: ["requires"]
    hint_ja: "「見つけ方の 3 つの手がかり」の 3 を見直す。動詞のすぐ前の名詞ではなく、`to` で始まる飾りの前にある主語が 1 つか複数かで、動詞の形を決める。"
    explanation_ja: "主語は Every request（どのリクエストも）。to the admin endpoints（管理用のエンドポイントへの）は「どこへの」を足す飾り。every + 単数の名詞は 1 つずつを見る言い方なので単数として扱い、現在形の動詞に -s を付けて requires にする。"
    mistake_ja: "動詞のすぐ前の endpoints（複数）につられて require としやすい。動詞の形は、すぐ前の名詞ではなく主語に合わせる。"
---

## 日本語と英語は、動詞の場所が違う

日本語の文は、動詞が最後に来る。「インストーラーは、まず Node.js のバージョンを確かめる」の「確かめる」は文の終わりにある。英語は逆で、**主語（何が）のすぐ後ろに動詞（どうする）が来る**。`now` や `always` のような 1 語の飾りが、間に入ることもある（`The CLI now supports ...`）。

::figure{#subject-verb-core}

だから英語の文は、頭から「何が → どうする → 残り」の順に読める。長い文で迷ったら、まず主語と動詞の 2 つだけを探す。残りは、その 2 つに付け足された情報。

::example{#installer-checks}

## 探す動詞は「時制を持つ動詞」

ここで探す動詞は、**時制を持つ動詞**。時制とは「今の話か、過去の話か」が形に出ることで、`checks`（確かめる）と `checked`（確かめた）のように形が変わる。

| 文の動詞になる | 単独では文の動詞にならない |
| --- | --- |
| `is` / `are` / `was`、`checks`、`failed`、`can run`（助動詞 + 動詞） | `to install`（to + 動詞）、`installing`（-ing の形だけ） |

`installing` は、`is installing` のように be 動詞と組めば文の動詞になる。-ing や to の形を見つけたら、その前に be 動詞や助動詞があるかを確かめる。

## 見つけ方の 3 つの手がかり

1. **文の頭の名詞のかたまりが、主語のことが多い。** `After ...,` や `In ...,` のような飾りで始まる文は、カンマの後ろから探す
2. **主語の後ろで最初に出てくる、時制を持つ動詞が文の動詞。**
3. **動詞の -s は「主語が 1 つ」のしるし。** `checks` / `retries` / `fails` のように -s が付いていたら、主語は単数（1 つのもの）。見つけた主語と動詞の形が合っているかで、主語が正しいかを確かめられる（-s のくわしい決まりは第 3 章）

::example{#build-fails}

`After the upgrade to v2.1,` は「いつ」を表す飾り。カンマの後ろの `the build` が主語で、`fails` が動詞。

::example{#function-retries}

::example{#port-in-use}

エラーメッセージは短いので、主語と動詞がすぐ見つかる。`Port 3000` が主語、`is` が動詞。

## 例外：There is / There are の文

`There is` / `There are` で始まる文は、「何があるか」が動詞の後ろに来る。`There` は文の形を整えるための語で、「そこに」という意味は無い。

::figure{#there-are}

::example{#there-are-two-ways}

:::note{tone="pitfall"}
`There are two ways` の `are` は、後ろの `two ways`（複数）に合わせた形。`There` を主語だと思って見ると、`is` と `are` の使い分けが分からなくなる。`There is a problem.` は単数、`There are two problems.` は複数。
:::
