---
key: passive-voice.basics
title: 受動態の基本 ── 「誰がするか」を書かない文
summary: be 動詞 + 過去分詞で「〜される」「〜されている」を表す。ドキュメントやエラーメッセージで、動作を受ける側（関数・設定・リクエスト）を主語にするときに使う。
kind: read
minutes: 9
status: published
examples:
  - id: callback-called
    source: api_reference
    context_ja: コールバックの説明
    en: "This callback [[is called]] after each render."
    ja: "このコールバックは、毎回の描画の後に呼ばれる。"
  - id: request-rejected
    source: error_message
    en: "Error: The request [[was rejected]] because the access token has expired."
    ja: "エラー：アクセストークンの期限が切れているため、リクエストは拒否された。"
  - id: legacy-deprecated
    source: changelog
    context_ja: リリースノートの「非推奨」の項目
    en: "The `legacy` option [[is deprecated]] and [[will be removed]] in v3."
    ja: "`legacy` オプションは非推奨になっており、v3 で削除される。"
  - id: tokens-cleared
    source: code_comment
    code: "// Cached tokens are cleared when the user signs out.\nclearTokenCache()"
    en: "Cached tokens [[are cleared]] when the user signs out."
    ja: "キャッシュしたトークンは、ユーザーがサインアウトしたときに消される。"
  - id: variable-used
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[Is]] this variable [[used]] anywhere else? If not, we can remove it."
    ja: "この変数はほかのどこかで使われていますか。使われていなければ消せます。"
figures:
  - id: passive-structure
    kind: sentence_diagram
    sentence: "The request was rejected by the server."
    segments:
      - { text: "The request", role: subject, label_ja: "主語（される側）" }
      - { text: "was", role: be, label_ja: "be 動詞（時制を持つ）" }
      - { text: "rejected", role: past_participle, label_ja: "過去分詞" }
      - { text: "by the server", role: agent, label_ja: "する側（書かないことが多い）" }
    caption_ja: "受動態の骨組み。時制は be 動詞が持ち、する側は by で添える。"
exercises:
  - key: error-thrown
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "If the file cannot be found, an error ____."
    choices: ["is thrown", "throws", "is throwing", "has thrown"]
    answer: 0
    hint_ja: "主語の `an error` が「投げる」側か「投げられる」側かを先に決める。そのうえで「形：be 動詞 + 過去分詞」の表で、その側が主語のときの形を確かめる。"
    explanation_ja: "エラーは何かを「投げる」側ではなく、プログラムに「投げられる」側なので、be 動詞 + 過去分詞の is thrown にする（throw の過去分詞は thrown）。throws・is throwing・has thrown はどれも能動態で、「エラーが何かを投げる」という意味になってしまう。前半の cannot be found も、助動詞 + be + 過去分詞の受動態。"
    mistake_ja: "「エラーを投げる」という言い方に慣れていると、エラーを主語にしたまま throws を選びやすい。主語のエラーは投げる側ではなく、投げられる側。has thrown は「（エラーが何かを）投げた」という能動態で、受動態にするなら has been thrown になる。"
  - key: setting-ignored
    type: reorder
    source: docs
    prompt_ja: "「この設定は、本番環境では無視されます。」という意味になるように並べ替えてください。"
    tokens: ["is", "in", "ignored", "This", "production.", "setting"]
    answers:
      - ["This", "setting", "is", "ignored", "in", "production."]
    hint_ja: "無視される側を主語にし、「形：be 動詞 + 過去分詞」の表の順に動詞の部分を組む。「本番環境では」に当たる 2 語の置き場所は、ピリオドの付いた語を手がかりに決める。"
    explanation_ja: "無視される側の This setting を主語にし、be 動詞 is と過去分詞 ignored を続ける。in production（本番環境では）は文の最後に置く。ピリオドの付いた production. が文の最後の語になる。"
    mistake_ja: "日本語の「この設定は → 本番環境では → 無視されます」の順につられて、in production を主語のすぐ後ろに入れやすい。「どこで」を表すかたまりは、be 動詞 + 過去分詞の後ろ（文の最後）に回す。"
  - key: handler-called
    type: fill_blank
    source: api_reference
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（2 語）。"
    sentence: "The `onChange` handler ____ (call) every time the input value changes."
    accepted: ["is called", "gets called"]
    hint_ja: "handler が「呼ぶ」側か「呼ばれる」側かを先に決め、「形：be 動詞 + 過去分詞」の表を見る。`every time` が表す時と、主語が 1 つか複数かで、be 動詞の形を決める。"
    explanation_ja: "handler（処理を書いた関数）は、入力が変わるたびに「呼ばれる」側。主語が単数で、毎回くり返し起きることなので、現在形の is + 過去分詞 called。gets called も同じ意味で使われるが、リファレンスでは is called が普通。"
    mistake_ja: "handler が何かを呼ぶと考えて calls と書きやすい。また、is call のように過去分詞にし忘れることも多い。受動態は be 動詞の後ろを必ず過去分詞（called）にする。"
---

## ドキュメントは「される側」を主語にする

API のリファレンスやエラーメッセージでは、関数・設定・リクエストのような **動作を受ける側** を主語にした文がよく出てくる。

::example{#callback-called}

コールバックを呼んでいるのはフレームワークだが、読む人が知りたいのは「いつ呼ばれるか」で、「誰が呼ぶか」ではない。だから呼ぶ側を書かずに、呼ばれる側を主語にする。この形を **受動態** と呼ぶ。

## 形：be 動詞 + 過去分詞

::figure{#passive-structure}

| | 能動態（する側が主語） | 受動態（される側が主語） |
| --- | --- | --- |
| 形 | 主語 + 動詞 | 主語 + be 動詞 + 過去分詞 |
| 例 | `The framework calls the callback.` | `The callback is called (by the framework).` |
| 意味 | フレームワークがコールバックを呼ぶ | コールバックは（フレームワークに）呼ばれる |

- **時制は be 動詞の側（be 動詞とその前の語）が表す。** `is called`（呼ばれる）、`was called`（呼ばれた）、`will be called`（呼ばれる予定）、`has been called`（もう呼ばれた）。過去分詞の `called` は形が変わらない
- 過去分詞は、規則動詞なら -ed（`called`、`ignored`、`rejected`）。不規則動詞は形を覚える（`thrown`、`written`、`built`、`hidden`）

## 読み方：be 動詞の後ろの過去分詞を見たら「〜される」

1. be 動詞（`is` / `are` / `was` / `were` / `be` / `been`）のすぐ後ろに過去分詞があれば、受動態を疑う
2. `by ~` があれば、それが「する側」
3. `by` が無ければ、する側はシステムやフレームワーク、または書かなくても分かる誰か（誰がするかが大事でないことも多い）

::example{#request-rejected}

::example{#legacy-deprecated}

::example{#tokens-cleared}

疑問文では be 動詞が前に出る。PR のレビューでよく見る形。

::example{#variable-used}

:::note{tone="pitfall"}
受動態は「〜される」という動作だけでなく、「〜されている」という **状態** も表す。`The package is installed.` は多くの場合「（今）インストールされている」と読む。`is deprecated`（非推奨になっている）も状態。手順書の `The package is installed.` を「（これから）インストールされる」と読むと、もう入っているのに、まだ入っていないと取り違える。
:::
