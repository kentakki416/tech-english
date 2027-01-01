---
key: reference-tracking.former-and-such
title: the former と such ── 2 つのどちらか、どんな種類か
summary: the former（前者）と the latter（後者）は、前に並んだ 2 つのうち、先に書いたものと後に書いたものを指す。動詞の数は、指す名詞に合わせる。such + 名詞（そのような〜）は、前に書いたものそのものだけでなく、同じ種類のもの全般を指す。such as の後ろには例が続き、前を指さない。
kind: read
minutes: 9
status: published
examples:
  - id: tcp-udp-former-latter
    source: docs
    context_ja: 通信の仕組みの説明
    en: "TCP and UDP both send data over IP. [[The former]] guarantees that the data arrives in order, whereas [[the latter]] does not."
    ja: "TCP と UDP は、どちらも IP の上でデータを送る。TCP はデータが順に届くことを保証するが、UDP は保証しない。"
  - id: build-sourcemaps-former
    source: docs
    context_ja: ビルドの出力の説明
    en: "The build produces source maps and a minified bundle. [[The former]] are only needed for debugging."
    ja: "ビルドは、ソースマップと、圧縮した（minify した）バンドルを作る。ソースマップは、デバッグのときにしか要らない。"
  - id: secrets-such-values
    source: docs
    context_ja: 設定の決まり
    en: "Do not put passwords or API keys in files that you commit. Keep [[such values]] in environment variables instead."
    ja: "コミットするファイルに、パスワードや API キーを書かない。そうした値は、代わりに環境変数に置く。"
  - id: renaming-such-a-change
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Renaming a public function breaks every caller. [[Such a change]] must go into a major release."
    ja: "公開している関数の名前を変えると、呼び出し側がすべて壊れる。そのような変更は、メジャーリリースに入れなければならない。"
  - id: fields-such-as
    source: api_reference
    context_ja: レスポンスのフィールドの説明
    en: "Some fields, [[such as]] `id` and `created_at`, are set by the server."
    ja: "`id` や `created_at` のような一部のフィールドは、サーバーが設定する。"
figures:
  - id: tcp-former-structure
    kind: sentence_diagram
    sentence: "The former guarantees that the data arrives in order"
    segments:
      - { text: "The former", role: subject, label_ja: "主語（= 先に書いた TCP）" }
      - { text: "guarantees", role: verb, label_ja: "保証する" }
      - { text: "that the data arrives in order", role: object, label_ja: "何を（データが順に届くこと）" }
    caption_ja: "The former の所に、前の文で先に書いた TCP を入れて読む。後に書いた UDP は the latter。"
exercises:
  - key: flags-latter-review
    type: choice
    source: docs
    context_ja: CLI の設定の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Options can be passed as flags or set in a config file. The latter is easier to review in a pull request."
    choices:
      - "オプションはフラグでも設定ファイルでも渡せるが、設定ファイルの方が、プルリクエストで確かめやすい"
      - "オプションはフラグでも設定ファイルでも渡せるが、フラグの方が、プルリクエストで確かめやすい"
      - "オプションはフラグでも設定ファイルでも渡せるが、後でプルリクエストにまとめると確かめやすい"
      - "オプションはフラグでも設定ファイルでも渡せて、どちらで渡してもプルリクエストで確かめやすい"
    answer: 0
    hint_ja: "この節の最初の見出しを見直し、前の文に並んだ 2 つの渡し方を順に確かめる。"
    explanation_ja: "前の文に並んだ 2 つは、passed as flags（フラグで渡す）と set in a config file（設定ファイルに書く）。the latter（後者）は後に書いた方なので、設定ファイル。「フラグの方が」は、the latter を先に書いた方と取り違えたもの。先に書いた方は the former。「後でプルリクエストにまとめると」は、latter（後者）を、綴りの似た later（後で）と読んだもの。「どちらで渡しても」は、the latter を前の文の全体と読んだもの。the latter は、並んだ 2 つのうちの片方だけを指す。"
    mistake_ja: "latter を later（後で）と読み、「後で確かめやすい」と取りやすい。the が付いた the latter は、前に並んだ 2 つのうち後に書いた方。"
  - key: tool-former-are
    type: fill_blank
    source: docs
    context_ja: ツールの出力の説明
    prompt_ja: "「ツールは、一時ファイルと、まとめのレポートを書き出す。一時ファイルは、ツールが終わるときに消される。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The tool writes temporary files and a summary report. The former ____ deleted when the tool exits."
    accepted: ["are", "get"]
    hint_ja: "この節のソースマップの例文を見直す。"
    explanation_ja: "The former（前者）は、前の文で先に書いた temporary files（一時ファイル。複数）。動詞の数は、the former が指す名詞に合わせるので、are deleted（消される）。get deleted も同じ意味で使える。is を入れると 1 つのものの動詞になり、先に書いた複数の temporary files と数が合わない。後に書いた a summary report（1 つ）を指すなら、The latter is ... と書く。"
    mistake_ja: "The former を 1 つの語と見て、is を入れやすい。the former・the latter の動詞の数は、指す名詞（ここでは複数の temporary files）に合わせる。"
  - key: tests-such-as-such
    type: choice
    source: docs
    context_ja: テストの流し方の決まり
    prompt_ja: "2 つめの文の such tests が指しているものはどれですか。"
    sentence: "Tests that call external services, such as a payment API, are skipped in CI. Run such tests locally before you merge."
    choices:
      - "決済の API"
      - "決済の API を呼ぶテストだけ"
      - "CI で流れるテスト"
      - "外部のサービスを呼ぶテスト（決済の API を呼ぶものに限らない）"
    answer: 3
    hint_ja: "この節の後ろの 2 つの見出しで、such + 名詞 と such as の違いを確かめ、such tests が前の文のどのテストの言い換えかを探す。"
    explanation_ja: "such tests（そうしたテスト）は、前の文の Tests that call external services（外部のサービスを呼ぶテスト）と同じ種類のテスト。such as a payment API（決済の API のような）は、外部のサービスの例を 1 つ挙げただけで、テストを決済の API に限っていない。「決済の API」は、such tests を、such as の後ろの例の名詞を指すと読んだもの。such tests が指すのはテスト。「決済の API を呼ぶテストだけ」は、such as の後ろの例で範囲を絞ったと読んだもの。such as は例を並べるだけで、絞り込まない。「CI で流れるテスト」は、are skipped in CI を読み落としたもの。外部のサービスを呼ぶテストは、CI では飛ばされる。"
    mistake_ja: "前の文の such as a payment API の例につられて、決済の API を呼ぶテストだけと読みやすい。such as は後ろに例を並べるだけで、such tests は、前の文で書いたテストと同じ種類のもの全般。"
  - key: port-such-a-change
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "前の文「Changing the default port breaks existing setups.」に続けて、「そのような変更は、リリースノートに書いてください。」という意味の文になるように並べ替えてください。"
    tokens: ["a", "in", "Describe", "change", "the", "notes.", "such", "release"]
    answers:
      - ["Describe", "such", "a", "change", "in", "the", "release", "notes."]
    hint_ja: "この節の such の段落で、such と a と 1 つの名詞の並びを確かめる。命令の文なので、大文字の語から始める。"
    explanation_ja: "本体は命令の Describe（書いてください）。何を書くかは such a change（そのような変更）で、前の文の既定のポートを変えることと、それと同じく今の設定を壊す変更を指す。1 つの名詞の前では such a + 名詞 の順にする。どこに書くかを in the release notes（リリースノートに）で後ろに付ける。"
    mistake_ja: "「その変更」の感覚で、a such change と並べやすい。such は a の前に置き、such a change の順にする。"
---

## the former と the latter は、書いた順で決まる

2 つのものを並べて書いた後、それぞれを名前で繰り返さずに the former（前者）・the latter（後者）で指す。**前の文で先に書いた方が the former、後に書いた方が the latter**。大事な方や新しい方ではなく、書いた順で決まる。

::example{#tcp-udp-former-latter}

::figure{#tcp-former-structure}

訳すときは「前者」「後者」のままにせず、指す名前を入れて訳すと、読み返さずに済む。the former・the latter は 1 つの語に見えるが、動詞の数は、指す名詞に合わせる。

::example{#build-sourcemaps-former}

The former は、先に書いた source maps（複数）なので、be 動詞は are。後に書いた a minified bundle（1 つ）を指すなら、`The latter is ...` になる。

:::note{tone="pitfall"}
latter（後者）は、later（後で）と綴りが 1 字違う。the が付いた the latter は、前に並んだ 2 つのうち後ろの方を指す。3 つ以上並んだものは、the former・the latter ではなく、the first・the second・the last（最初・2 つめ・最後）や名前で指すことが多い。2 つのときも、the first・the second と書くことはある。
:::

## such + 名詞 は「そのような〜」

such + 名詞 は、前に書いたもの **と同じ種類のもの** を指す。this + 名詞（19-2）が前に書いたそのもの 1 つを指すのに対し、such は、前に書いたものを例にして、同じ種類のもの全般に広げる。

::example{#secrets-such-values}

such values（そうした値）は、前の文の passwords・API keys と、それと同じ種類の値（人に見せない値）。パスワードと API キーの 2 つに限らず、同じ種類の値は環境変数に置く。

::example{#renaming-such-a-change}

1 つの名詞の前では、such a + 名詞 の順にする（`a such change` とは書かない）。Such a change（そのような変更）は、公開している関数の名前を変えることと、それと同じく呼び出し側を壊す変更。

| 書かれている形 | 指すもの |
| --- | --- |
| `this change` | 前の文で書いた、その変更 1 つ（19-2） |
| `such a change` / `such changes` | 前の文で書いた変更と同じ種類の変更（ほかの変更も含む） |
| `in such cases` | 前の文で書いた場合と同じ種類の場合（そうした場合は） |

such の前に no・any・all を置くこともある。エラーの `No such file or directory` は、「そのようなファイルもディレクトリも無い」。母音の前では、`such an error` のように an になる。

## such as は、後ろに例を並べる

such as は前を指さず、**後ろに例を並べる** 形（たとえば〜のような）。such as の前の名詞が、何の例かを言っている。

::example{#fields-such-as}

such as の後ろの `id`・`created_at` は、サーバーが設定するフィールド（Some fields）の例で、ほかにもある。such + 名詞 は前を、such as は後ろを見る。
