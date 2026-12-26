---
key: modal-strength.must-should
title: must と should ── 必須か、推奨か
summary: must は「しなければならない（守らないと動かない・決まりに反する）」、should は「したほうがよい（推奨）」と「〜のはず」。must not は「してはいけない」、do not have to は「しなくてよい」で、意味がまったく違う。
kind: read
minutes: 10
status: published
examples:
  - id: must-be-string
    source: api_reference
    en: "The `name` field [[must be]] a non-empty string."
    ja: "`name` フィールドは、空でない文字列でなければならない。"
  - id: should-use-https
    source: docs
    context_ja: デプロイの手引き
    en: "In production, you [[should use]] HTTPS."
    ja: "本番環境では、HTTPS を使うべきだ。"
  - id: should-pass-now
    source: pull_request
    context_ja: PR のコメント
    en: "I fixed the flaky test, so the CI [[should pass]] now."
    ja: "不安定なテストを直したので、これで CI は通るはずです。"
  - id: must-not-call
    source: api_reference
    en: "You [[must not call]] this method from inside a callback."
    ja: "このメソッドを、コールバックの中から呼んではいけない。"
  - id: do-not-need-to-restart
    source: docs
    en: "You [[do not need to]] restart the server after you edit templates."
    ja: "テンプレートを編集した後に、サーバーを再起動する必要はない。"
  - id: spec-must-should
    source: docs
    context_ja: API の仕様書
    en: "The client [[MUST]] send the `Content-Type` header and [[SHOULD]] send the `Accept` header."
    ja: "クライアントは `Content-Type` ヘッダーを送らなければならず、`Accept` ヘッダーも送るべきである。"
figures:
  - id: must-not-structure
    kind: sentence_diagram
    sentence: "You must not share this token."
    segments:
      - { text: "You", role: subject, label_ja: "主語" }
      - { text: "must", role: modal, label_ja: "助動詞" }
      - { text: "not", role: not, label_ja: "否定（助動詞のすぐ後ろ）" }
      - { text: "share", role: base_verb, label_ja: "動詞の原形" }
      - { text: "this token", role: object, label_ja: "何を" }
    caption_ja: "not は助動詞のすぐ後ろに置く。must not で「してはいけない」。"
exercises:
  - key: password-must-length
    type: choice
    source: docs
    context_ja: アカウントの設定の説明
    prompt_ja: "この文から分かることとして、正しいものはどれですか。"
    sentence: "Passwords must be at least 12 characters long."
    choices:
      - "12 文字以上にすることが勧められているが、短くても使える"
      - "12 文字より短いパスワードは受け付けられない"
      - "パスワードは、ちょうど 12 文字にしなければならない"
      - "12 文字より長いパスワードは使えない"
    answer: 1
    hint_ja: "「強さの違い：must は必須、should は推奨」の表で、`must` の行の読み方を見る。次に `at least 12` が「ちょうど」「以上」「以下」のどれに当たるかを考える。"
    explanation_ja: "must は必須なので、条件を満たさないパスワードは受け付けられない。at least 12 は「12 以上」。「勧められているが、短くても使える」は should のときの読み方。「ちょうど 12 文字」と「12 文字より長いパスワードは使えない」は at least（少なくとも）を読み違えている。"
    mistake_ja: "must と should の差を気にせず「〜したほうがよい」くらいに読むと、「勧められているが、短くても使える」を選んでしまう。must は守らないと通らない決まり。"
  - key: dont-have-to-docker
    type: choice
    source: docs
    context_ja: README のテストの節
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "You don't have to install Docker to run the unit tests."
    choices:
      - "単体テストを動かすときは、Docker を入れてはいけない"
      - "単体テストを動かすには、Docker を入れなければならない"
      - "単体テストを動かすなら、Docker を入れたほうがよい"
      - "単体テストを動かすのに、Docker を入れる必要はない"
    answer: 3
    hint_ja: "`don't` が `have to` を否定していることに目を付け、「must not と do not have to は、まったく違う」の注意書きで、`have to` を否定すると意味がどう変わるかを確かめる。"
    explanation_ja: "don't have to（do not have to）は「〜しなくてよい（必要が無い）」。入れても入れなくても単体テストは動かせる、という意味。「Docker を入れてはいけない」は must not の意味。「Docker を入れなければならない」は have to（しなければならない）の意味で、not を読み落としている。「Docker を入れたほうがよい」は should（推奨）の読み方で、この文は入れることを勧めてもいない。"
    mistake_ja: "don't have to を「してはいけない」と読みやすい。禁止は must not、不要は don't have to / don't need to と分けて覚える。"
  - key: must-not-debug
    type: fill_blank
    source: docs
    context_ja: セキュリティの手引き
    prompt_ja: "must と not を使って、「本番環境では、デバッグモードを有効にしてはいけない。」という意味になるように空所を埋めてください。"
    sentence: "You ____ enable debug mode in production."
    accepted: ["must not", "mustn't"]
    hint_ja: "問いの日本語が「禁止」と「不要」のどちらかを先に決め、「must not と do not have to は、まったく違う」の表で、それに当たる形を探す。not を置く場所は、同じ見出しの図で確かめる。"
    explanation_ja: "「してはいけない」は must not（短くすると mustn't）。not は must のすぐ後ろに置き、その後ろに動詞の原形 enable を続ける。"
    mistake_ja: "must と have to はどちらも「しなければならない」なので、否定も同じだと思って do not have to と書きたくなることがある。do not have to は「しなくてよい」で、禁止にはならない。"
  - key: should-make-faster
    type: reorder
    source: pull_request
    context_ja: PR の説明
    prompt_ja: "「この修正で、ビルドは速くなるはずです。」という意味になるように並べ替えてください。"
    tokens: ["build", "should", "This", "faster", "fix", "the", "make"]
    answers:
      - ["This", "fix", "should", "make", "the", "build", "faster"]
    hint_ja: "「should のもう 1 つの意味：『〜のはず』」の例文のように、主語 → 助動詞 → 動詞の原形 の順に組む。「ビルドを速く」は、「何を」の後ろに「どうなるか」を置く。"
    explanation_ja: "主語 This fix（この修正）→ should（〜のはず）→ 動詞の原形 make → the build faster（ビルドを速く）。should はここでは「〜すべき」ではなく、「そうなると見込んでいる」の意味。"
    mistake_ja: "should を「〜すべき」とだけ覚えていると、「この修正はビルドを速くすべき」と読んでしまう。PR やチャットで、結果を見込んで言うときの should は「〜のはず」。"
---

## 強さの違い：must は必須、should は推奨

| 語 | 強さ | 読み方 |
| --- | --- | --- |
| `must` | 必須 | しなければならない。守らないとエラーになる・決まりに反する |
| `should` | 推奨 | したほうがよい。理由があれば外すこともある |

::example{#must-be-string}

::example{#should-use-https}

`have to` も `must` とほぼ同じ「しなければならない」の意味で使う。

## should のもう 1 つの意味：「〜のはず」

::example{#should-pass-now}

`should` は、「（当然）〜のはず」と結果を見込むときにも使う。PR のコメントやチャットで多い。「CI は通るべきだ」と訳すと不自然になる。

## must not と do not have to は、まったく違う

::figure{#must-not-structure}

| 形 | 意味 | 例 |
| --- | --- | --- |
| `must not` / `mustn't` | してはいけない（禁止） | `You must not share this token.` |
| `do not have to` / `do not need to` | しなくてよい（不要） | `You do not have to restart the server.` |

::example{#must-not-call}

::example{#do-not-need-to-restart}

:::note{tone="pitfall"}
`must` と `have to` はどちらも「しなければならない」なのに、否定にすると意味が分かれる。`must not` は「してはいけない」、`do not have to` は「しなくてもよい」。取り違えると、やってはいけないことをやってしまう。
:::

## 仕様書の大文字の MUST / SHOULD / MAY

インターネットの技術の仕様書（RFC）や、それにならった仕様書では、**大文字** の `MUST` / `MUST NOT` / `SHOULD` / `SHOULD NOT` / `MAY` が決まった強さを表すことがある。この使い方は RFC 2119 という文書で定められ、後に RFC 8174 で「大文字で書いたときだけ、この決まった意味になる」と補足された。決まった意味で読むのは、文書の初めに「これらの語は RFC 2119（と RFC 8174）のとおりに読む」と断ってある仕様書。小文字の must / should は、ふつうの英語の意味で読む。

| 大文字の語 | 意味 |
| --- | --- |
| `MUST` / `MUST NOT`（`SHALL` / `SHALL NOT` も同じ） | 決まり。守らないと仕様に合わない |
| `SHOULD` / `SHOULD NOT` | 強い推奨。外すなら、その影響をよく分かったうえで |
| `MAY` | 任意。してもしなくてもよい |

::example{#spec-must-should}
