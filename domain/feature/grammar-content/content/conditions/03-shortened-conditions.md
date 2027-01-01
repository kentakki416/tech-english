---
key: conditions.shortened-conditions
title: 短く書いた条件 ── If enabled, / Once created, / if so / otherwise
summary: API リファレンスは、条件の主語と be 動詞を省いて If enabled, / When set to true, / Once created, と書く。if any / if so / if not / otherwise は、前に書いた条件を受けて、どちらの場合かを短く書く。
kind: read
minutes: 9
status: published
examples:
  - id: if-enabled
    source: api_reference
    context_ja: "`retry` オプションの説明"
    en: "[[If enabled]], failed requests are retried up to three times."
    ja: "有効にすると、失敗したリクエストを最大 3 回までやり直す。"
  - id: once-created
    source: docs
    context_ja: アクセスキーの説明
    en: "[[Once created]], an access key cannot be viewed again."
    ja: "アクセスキーは、一度作ると二度と見られない。"
  - id: errors-if-any
    source: api_reference
    context_ja: レスポンスの説明
    en: "The response includes the validation errors, [[if any]]."
    ja: "レスポンスには、検証のエラーがあれば、それも含まれる。"
  - id: if-so-if-not
    source: docs
    context_ja: 開発環境の手順
    en: "Check whether port 8080 is free. [[If so]], start the server. [[If not]], stop the process that is using it."
    ja: "ポート 8080 が空いているかを確かめる。空いていれば、サーバーを起動する。空いていなければ、そのポートを使っているプロセスを止める。"
  - id: otherwise-null
    source: api_reference
    context_ja: "`findUser` の説明"
    en: "Returns the user if one is found; [[otherwise]], returns `null`."
    ja: "ユーザーが見つかればそのユーザーを返し、見つからなければ `null` を返す。"
  - id: otherwise-node-env
    source: docs
    context_ja: ビルドの手順
    en: "Set `NODE_ENV` to `production` before you build. [[Otherwise]], the bundle includes development-only code."
    ja: "ビルドの前に `NODE_ENV` を `production` にする。そうしないと、バンドルに開発用のコードが入る。"
figures:
  - id: once-created-structure
    kind: sentence_diagram
    sentence: "Once created, an access key cannot be viewed again."
    segments:
      - { text: "Once", role: connector, label_ja: "いったん〜したら" }
      - { text: "created,", role: past_participle, label_ja: "it is を省いた過去分詞（作られる）" }
      - { text: "an access key", role: subject, label_ja: "主語（省かれた主語と同じ）" }
      - { text: "cannot be viewed", role: verb, label_ja: "本体（見られない）" }
      - { text: "again", role: modifier, label_ja: "二度と" }
    caption_ja: "Once の後ろの it is が省かれている。省かれた主語はカンマの後ろの an access key で、作った後はずっと見られない。"
exercises:
  - key: decode-if-disabled
    type: choice
    source: api_reference
    context_ja: "`decode` オプションの説明"
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "If disabled, the function returns raw bytes instead of a string."
    choices:
      - "関数を無効にすると、文字列の代わりに生のバイト列が返る"
      - "decode オプションを無効にすると、関数は生のバイト列ではなく文字列を返す"
      - "decode オプションを無効にすると、関数は文字列ではなく生のバイト列を返す"
      - "生のバイト列が無効なら、関数は文字列を返す"
    answer: 2
    hint_ja: "「主語と be 動詞を省いた条件」の表のように、省かれた it is を補う。何が無効になるのかは、場面の説明（何の説明か）から決める。"
    explanation_ja: "If disabled は If it is disabled（無効なら）の主語と be 動詞を省いた形。無効にするのは、この文が説明している decode オプション。本体は the function returns raw bytes instead of a string（文字列の代わりに生のバイト列を返す）。「関数を無効にすると」は、省かれた主語をカンマの後ろの the function と取り違えたもの。「バイト列ではなく文字列を返す」は、instead of（〜の代わりに）の向きを逆に読んだもの。「生のバイト列が無効なら」は、disabled を raw bytes に付けて読んだもの。"
    mistake_ja: "省かれた主語を、いつもカンマの後ろの主語だと決めると、「関数を無効にする」と読みやすい。API リファレンスでは、説明している項目そのもののことが多い。"
  - key: cache-otherwise
    type: fill_blank
    source: docs
    context_ja: キャッシュの説明
    prompt_ja: "「1 時間より新しければキャッシュの値を使い、そうでなければ取り直す。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "Use the cached value if it is less than an hour old. ____, fetch it again."
    accepted: ["otherwise"]
    hint_ja: "「otherwise ── 『そうでなければ』『そうしないと』」の表で、前の文の if ... を受けて、その条件に当てはまらない場合を書く 1 語を探す。"
    explanation_ja: "前の文の if it is less than an hour old（1 時間より新しければ）を受けて、当てはまらない場合（1 時間以上たった）を書くのは otherwise（そうでなければ）。If not も同じ意味だが 2 語になる。"
    mistake_ja: "プログラムの if ... else の感覚で else と書きやすい。ドキュメントの文では、前の文の条件を受ける「そうでなければ」は otherwise か if not で書き、else を 1 語で文の頭に置かない。"
  - key: verify-when-set
    type: reorder
    source: api_reference
    context_ja: "`verify` オプションの説明"
    prompt_ja: "「false にすると、クライアントは証明書を確かめない。」という意味になるように並べ替えてください。"
    tokens: ["the", "When", "client", "to", "not", "set", "does", "false,", "verify", "certificates."]
    answers:
      - ["When", "set", "to", "false,", "the", "client", "does", "not", "verify", "certificates."]
    hint_ja: "「主語と be 動詞を省いた条件」の表の When set to true, と同じ形で条件を作り、カンマの付いた語で区切ってから本体を組む。"
    explanation_ja: "条件は When set to false,（false にしたら）で、When it is set to false の it is を省いた形。カンマの後ろが本体の the client does not verify certificates（クライアントは証明書を確かめない）。false にするのは、説明している verify オプション。"
    mistake_ja: "When の後ろに主語が要ると考えて、When the client set to false のように組みやすい。set to false の前の it is が省かれているので、When のすぐ後ろに set が来る。"
  - key: lock-file-if-not
    type: choice
    source: docs
    context_ja: セットアップの手順
    prompt_ja: "`npm install` を実行するのはどんなときですか。"
    sentence: "Check whether a lock file exists. If not, run `npm install` to create one."
    choices:
      - "ロックファイルがあるとき"
      - "ロックファイルが無いとき"
      - "ロックファイルがあるかどうかを確かめる前"
      - "ロックファイルがあってもなくても、いつも"
    answer: 1
    hint_ja: "「if any / if so / if not ── 前の条件を受けて短く」の表で、If not が前の文の何を受けているかを確かめる。"
    explanation_ja: "If not は、前の文の whether a lock file exists（ロックファイルがあるか）を受けて「無ければ」。無いときだけ npm install で作る（create one の one は a lock file）。「あるとき」は If so（そうなら）の読み方。「確かめる前」は、手順の順を逆にしたもの。「いつも」は、If not の条件を読み落としたもの。"
    mistake_ja: "If not の後ろに何も書かれていないので、何が not なのかを見落としやすい。if so / if not は、前の文の「〜かどうか」を受けている。"
---

## 主語と be 動詞を省いた条件

API リファレンスの引数や設定の説明では、`if` / `when` / `unless` / `once` の後ろの主語と be 動詞を省き、過去分詞や形容詞だけを置くことが多い。読むときは `it is` を補う。

| 書かれている形 | 意味（it is を補う） |
| --- | --- |
| `If enabled,` | 有効なら |
| `When set to true,` | true にしたら |
| `Unless specified,` | 指定しなければ |
| `If omitted,` | 省いたら |
| `Once created,` | 一度作ったら |
| `If left empty,` | 空のままなら |

残るのは be 動詞の後ろの形なので、動詞は過去分詞になる。`left`（leave）・`set`（set）・`built`（build）のように、-ed で終わらない過去分詞もある。

::example{#if-enabled}

省かれた主語は、カンマの後ろの文の主語のことも、説明している項目（その引数・設定）のこともある。`If enabled,` で有効にするのは、説明している `retry` オプションで、失敗したリクエストではない。意味が通る方を選ぶ。

## Once + 過去分詞 ── 「一度〜したら、その後は」

3-4 と 4-3 で、`Once ...,` を「〜したら」と読んだ。主語を省いた `Once created,` / `Once set,` は、後ろに「変えられない」「見られない」と続くことが多く、「一度〜したら、その後はずっと」を表す。

::figure{#once-created-structure}

::example{#once-created}

作った後は二度と見られないので、作ったときに写しておく必要がある。`Once set, the region cannot be changed.`（一度設定したら、リージョンは変えられない）も同じ形。

## if any / if so / if not ── 前の条件を受けて短く

| 書かれている形 | 読み方 |
| --- | --- |
| `if any` | あれば（無いこともある） |
| `if so` | そうなら |
| `if not` | そうでなければ |
| `if possible` | できれば |
| `if necessary` | 必要なら（4-3 の if needed） |

::example{#errors-if-any}

::example{#if-so-if-not}

`If so` と `If not` は、前の文の「ポート 8080 が空いているか」を受けて、空いている場合と空いていない場合を分けている。

## otherwise ── 「そうでなければ」「そうしないと」

`otherwise` は、前に書いた条件が成り立たない場合を書く。どの条件を受けているかを、前の文やセミコロンの前に戻って確かめる。

| 前にあるもの | otherwise の読み方 |
| --- | --- |
| 条件（`if ...`） | その条件に当てはまらなければ |
| 命令（`Set ...`） | そうしないと |

::example{#otherwise-null}

::example{#otherwise-node-env}

:::note{tone="pitfall"}
`otherwise` を「ほかに」と読むと、`Otherwise, the bundle includes development-only code.` が「ほかに、開発用のコードも入る」になり、設定を忘れたときの結果だと分からない。文の頭やセミコロンの後ろの otherwise は、前の条件や命令を受けて「そうでなければ・そうしないと」。
:::
