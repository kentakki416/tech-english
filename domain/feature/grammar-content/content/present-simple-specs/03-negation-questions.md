---
key: present-simple-specs.negation-questions
title: 否定と疑問 ── does not と Does ...?
summary: 現在形の否定は do not / does not + 動詞の元の形、疑問は Do / Does を文の頭に出す。-s は does のほうに付くので、後ろの動詞には付けない。
kind: read
minutes: 9
status: published
examples:
  - id: does-not-affect
    source: docs
    context_ja: 設定の説明
    en: "Changing this setting [[does not affect]] existing records."
    ja: "この設定を変えても、既存のレコードには影響しない。"
  - id: doesnt-support-symlinks
    source: error_message
    en: "Error: This file system [[doesn't support]] symbolic links."
    ja: "エラー：このファイルシステムはシンボリックリンクに対応していない。"
  - id: does-it-work
    source: issue
    context_ja: Issue の質問
    en: "[[Does]] this library [[work]] with Node.js 24?"
    ja: "このライブラリは Node.js 24 で動きますか。"
  - id: users-do-not-need
    source: docs
    en: "Most users [[do not need]] to change these values."
    ja: "ほとんどの利用者は、これらの値を変える必要はない。"
  - id: is-check-needed
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[Is]] this check still [[needed]]? The caller already validates the input."
    ja: "このチェックはまだ必要ですか。呼び出し元で、もう入力を検証しています。"
figures:
  - id: negation-structure
    kind: sentence_diagram
    sentence: "This option does not affect existing data."
    segments:
      - { text: "This option", role: subject, label_ja: "主語（1 つ）" }
      - { text: "does", role: auxiliary, label_ja: "時制と -s を持つ" }
      - { text: "not", role: not, label_ja: "否定" }
      - { text: "affect", role: base_verb, label_ja: "動詞の元の形" }
      - { text: "existing data", role: object, label_ja: "何を" }
    caption_ja: "-s は does が引き受けるので、後ろの affect は元の形のまま。"
exercises:
  - key: doesnt-support-browsers
    type: choice
    source: docs
    prompt_ja: "空所に入る正しい形を選んでください。"
    sentence: "This version ____ older browsers."
    choices: ["doesn't support", "doesn't supports", "isn't support", "don't support"]
    answer: 0
    hint_ja: "主語の `This version` が 1 つか複数かを先に決める。そのうえで「要点：-s は does が引き受ける」の表と図で、否定のときに -s をどこに付けるかを確かめる。"
    explanation_ja: "主語 This version は 1 つなので、否定は does not（doesn't）+ 動詞の元の形。doesn't supports は -s を 2 回付けている。isn't support は be 動詞と一般の動詞を混ぜている。don't は主語が複数か I / you のときの形。"
    mistake_ja: "主語が 1 つだから動詞にも -s、と考えて doesn't supports と書きやすい。-s は does がもう持っているので、後ろの動詞は元の形に戻す。"
  - key: does-command-delete
    type: choice
    source: issue
    context_ja: Issue の質問
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "____ this command delete the remote branch too?"
    choices: ["Is", "Do", "Does", "Has"]
    answer: 2
    hint_ja: "文の中ほどの `delete` の形を見て、be 動詞の文か一般の動詞の文かを決める。「be 動詞の文は does を使わない」と「疑問：Do / Does を文の頭に」を見比べ、主語の `this command` が 1 つか複数かで選ぶ。"
    explanation_ja: "後ろに動詞の元の形 delete があるので、一般の動詞の疑問文。主語 this command は 1 つなので Does を文の頭に出す。Is は be 動詞の疑問文、Do は主語が複数のとき、Has は後ろに過去分詞（deleted）が来るときの形。"
    mistake_ja: "日本語の「〜しますか」を be 動詞で作ろうとして Is this command delete ...? と書きやすい。be 動詞の文以外は、Do / Does で疑問文を作る。"
  - key: tests-dont-need-db
    type: fill_blank
    source: docs
    context_ja: テストの書き方の説明
    prompt_ja: "（ ）の語を使って、現在形の否定の形を空所に入れてください（縮約形でもよい）。"
    sentence: "These tests ____ (not / need) a database."
    accepted: ["do not need", "don't need"]
    hint_ja: "主語の `These tests` が 1 つか複数かを先に決める。「要点：-s は does が引き受ける」の表で、その主語の列の否定の行を見る。"
    explanation_ja: "主語 These tests は複数なので、否定は do not（don't）+ 動詞の元の形 need。"
    mistake_ja: "否定には does と覚えていて does not need にしやすい。does は主語が 1 つのときだけで、複数の主語には do を使う。"
  - key: does-function-accept
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「この関数は、空の文字列を受け付けますか。」という意味になるように並べ替えてください。"
    tokens: ["accept", "strings", "function", "Does", "empty", "this"]
    answers:
      - ["Does", "this", "function", "accept", "empty", "strings"]
    hint_ja: "「疑問：Do / Does を文の頭に」の例文と同じ形に組む。文の頭の語を決めたら、その後ろはふつうの文と同じく 主語 → 動詞 → 「何を」 の順になる。"
    explanation_ja: "疑問文なので Does を文の頭に出し、主語 this function、動詞の元の形 accept、何を empty strings（空の文字列）と続ける。-s は Does が持っているので accept には付けない。"
    mistake_ja: "日本語の「空の文字列を受け付けますか」の順につられて、Does this function empty strings accept と動詞を最後に置きやすい。疑問文でも、主語の後ろは 動詞 → 何を の順。"
---

## 要点：-s は does が引き受ける

| | 主語が 1 つ（it / this option） | 主語が複数・I / you / we |
| --- | --- | --- |
| ふつうの文 | `It supports Windows.` | `They support Windows.` |
| 否定 | `It does not (doesn't) support Windows.` | `They do not (don't) support Windows.` |
| 疑問 | `Does it support Windows?` | `Do they support Windows?` |

否定・疑問では does（do + es）に -s が付くので、後ろの動詞は **元の形** に戻る。元の形とは、-s も -ed も付かない、辞書に載っている形のこと。

::figure{#negation-structure}

::example{#does-not-affect}

主語の `Changing this setting`（この設定を変えること）は 1 つのことなので、`does not`。

::example{#doesnt-support-symlinks}

::example{#users-do-not-need}

`Most users` は複数なので `do not`。

## 疑問：Do / Does を文の頭に

::example{#does-it-work}

Issue でよく見る形。答えは `Yes, it does.` / `No, it doesn't.` のように、does で受ける。

## be 動詞の文は does を使わない

`is` / `are` の文は、be 動詞のすぐ後ろに not を付け、疑問は be 動詞を文の頭に出す。

- `The value is not valid.` / `Is the value valid?`
- 誤り：`The value does not valid.`、`Does the value is valid?`

::example{#is-check-needed}

:::note{tone="pitfall"}
よくある誤りは 3 つ。`doesn't supports`（-s を 2 回付けている）、`Is it support ...?`（be 動詞と一般の動詞を混ぜている）、`It not support ...`（does が無い）。読むときも、does / do の後ろの動詞は元の形だと知っていれば、文の切れ目が見つけやすい。
:::
