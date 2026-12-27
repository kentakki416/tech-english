---
key: relative-pronouns.practice
title: 練習：説明がかかる名詞と、説明の終わりを決める
summary: 名詞が並んでいるとき、説明がどの名詞にかかるかは、説明の中の動詞の形（-s の有無・is と are）と、who / which の違いと、意味で決める。説明の終わりは、文の本体の動詞の手前。この章のまとめとして、長い文を読む練習をする。
kind: practice
minutes: 10
status: published
examples:
  - id: list-that-is-returned
    source: api_reference
    en: "The list of files [[that is returned]] is sorted by name."
    ja: "返されるファイルの一覧は、名前の順に並んでいる。"
  - id: files-that-were-changed
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Can you check the list of files [[that were changed]] in this PR?"
    ja: "この PR で変更されたファイルの一覧を見てもらえますか。"
  - id: maintainer-who-wrote
    source: chat
    en: "Ask the maintainer of the library [[who wrote this function]]."
    ja: "この関数を書いた、そのライブラリのメンテナーに聞いてください。"
  - id: request-that-includes
    source: api_reference
    en: "Any request [[that includes a token which has expired]] is rejected with a 401 error."
    ja: "期限の切れたトークンを含むリクエストは、どれも 401 エラーで拒否される。"
  - id: force-flag-which-skips
    source: changelog
    context_ja: リリースノートの「非推奨」の項目
    en: "The `--force` flag, [[which skips all checks]], is no longer recommended."
    ja: "`--force` フラグは、すべての確認を飛ばすもので、今は使うことを勧めていない。"
exercises:
  - key: images-that-are-cached
    type: choice
    source: docs
    context_ja: モバイルアプリの設定の説明
    prompt_ja: "この文の that are cached が説明している名詞はどれですか。"
    sentence: "The total size of the images that are cached on the device is limited to 50 MB."
    choices: ["The total size", "the images", "the device", "この文からは分からない"]
    answer: 1
    hint_ja: "説明の中の動詞 `are` が、1 つのものと複数のもののどちらに合う形かを見る。「名詞が並んだら、説明の中の動詞の形で決める」の表で、同じ形の行を確かめる。"
    explanation_ja: "説明の中の動詞が are（複数）なので、かかるのは複数の the images。端末にキャッシュされているのは画像で、その画像の合計の大きさが 50 MB までに制限される。「The total size」は 1 つなので、かかるなら that is cached になる。「the device」は説明の中にある語（on the device：端末に）で、説明される名詞ではない。動詞の形で決まるので「分からない」ではない。"
    mistake_ja: "本体の動詞 is limited の主語と、説明される名詞を同じだと思い、The total size を選びやすい。本体の主語は The total size だが、説明がかかるのは are に合う the images。"
  - key: worker-that-processes
    type: choice
    source: docs
    context_ja: ジョブの仕組みの説明
    prompt_ja: "次の文の動詞（文の本体の、時制を持つ動詞）はどれですか。"
    sentence: "The worker that processes the jobs you submit retries failed tasks."
    choices: ["processes", "submit", "failed", "retries"]
    answer: 3
    hint_ja: "「手順のおさらい」の 1 と 3 のとおり、`that` で始まる説明と、that が省かれた説明の 2 つをくくる。くくりの外に残る動詞を探す。"
    explanation_ja: "that processes the jobs（ジョブを処理する）が The worker を説明し、その中の the jobs に you submit（あなたが投げる。that が省かれている）がかかる。2 つの説明をくくると The worker retries failed tasks（そのワーカーは失敗したタスクを再試行する）が残り、本体の動詞は retries。「processes」と「submit」は説明の中の動詞。「failed」は tasks の前に付いて「失敗した」を表す語。"
    mistake_ja: "最初の動詞 processes を本体の動詞だと思いやすい。また、submit のすぐ後ろに retries があるので、「あなたが再試行を投げる」とつなげてしまうことがある。submit の「何を」は前の the jobs で、retries は The worker の動詞。"
  - key: disable-plugins-that
    type: choice
    source: docs
    context_ja: アップグレードの手順
    prompt_ja: "アップグレードの前にすることとして、正しいものはどれですか。"
    sentence: "Before you upgrade, disable the plugins that are not compatible with v5."
    choices:
      - "v5 に対応していないプラグインだけを無効にする"
      - "すべてのプラグインを無効にする（どれも v5 に対応していない）"
      - "v5 に対応しているプラグインだけを無効にする"
      - "v5 に上げてから、対応していないプラグインを無効にする"
    answer: 0
    hint_ja: "`the plugins` と `that` の間のカンマの有無を確かめ、「手順のおさらい」の 4 で、説明が範囲を絞るかどうかを決める。`Before you upgrade` がいつのことかも見る。"
    explanation_ja: "the plugins の後ろにカンマが無いので、that are not compatible with v5（v5 に対応していない）は範囲を絞る説明。無効にするのは、対応していないプラグインだけ。「すべてのプラグイン」はカンマの有る文（the plugins, which are not ...）の読み方。「対応しているプラグインだけ」は not を落とした読み方。「v5 に上げてから」は Before you upgrade（アップグレードの前に）と順が逆。"
    mistake_ja: "説明を外して disable the plugins だけを読み、全部を無効にしてしまいやすい。カンマの無い説明は、どのプラグインかを決める部分で、外すと範囲が広がる。"
  - key: requests-that-returned
    type: reorder
    source: docs
    context_ja: ログの設定の説明
    prompt_ja: "「エラーを返したリクエストは、ログに記録される。」という意味になるように並べ替えてください。"
    tokens: ["are", "an", "Requests", "logged.", "returned", "that", "error"]
    answers:
      - ["Requests", "that", "returned", "an", "error", "are", "logged."]
    hint_ja: "大文字の語から始め、説明される名詞のすぐ後ろに `that` の説明を置く。説明の中の動詞と「何を」を続けてから、本体の動詞を組む。ピリオドの付いた語が文の最後になる。"
    explanation_ja: "説明される Requests のすぐ後ろに that returned an error（エラーを返した）を置き、本体の are logged（記録される）を続ける。"
    mistake_ja: "日本語の「エラーを返した → リクエスト」の順につられて、that returned an error を Requests の前に置きたくなる。説明は名詞の後ろに置く。"
  - key: members-who-have
    type: fill_blank
    source: docs
    context_ja: 権限の説明
    prompt_ja: "（ ）の動詞を現在形の正しい形にして、空所に入れてください（1 語）。"
    sentence: "Only members who ____ (have) the admin role can change this setting."
    accepted: ["have"]
    hint_ja: "`who` が指す名詞が 1 つか複数かを決め、「名詞が並んだら、説明の中の動詞の形で決める」の表と同じ考え方で、説明の中の動詞の形を合わせる。"
    explanation_ja: "who が指すのは前の members（メンバー。複数）なので、説明の中の動詞は -s の付かない have。who have the admin role（管理者の役割を持っている）が members を説明し、本体の動詞は can change。"
    mistake_ja: "who の後ろだからと has にしやすい。who 自体には数が無く、指す名詞（members）が複数なら have、1 人（a member）なら has。"
---

## 名詞が並んだら、説明の中の動詞の形で決める

`the list of files` のように名詞が 2 つ並ぶと、後ろの説明がどちらの名詞にかかるかを決める必要がある。説明の中の動詞の形（-s の有無、`is` と `are`、`was` と `were`）が手がかりになる。

::example{#list-that-is-returned}

::example{#files-that-were-changed}

| 説明 | 説明の中の動詞 | かかる名詞 |
| --- | --- | --- |
| `the list of files that is returned` | `is`（1 つ） | `the list`（一覧が返される） |
| `the list of files that were changed` | `were`（複数） | `files`（ファイルが変更された） |

## 動詞の形で決まらないときは、who と which と意味で決める

::example{#maintainer-who-wrote}

`who` なので、かかるのは物の `the library` ではなく、人の `the maintainer`。`who` / `which` でも決まらないときは、「その名詞がその動作をするか」で決める。

## 説明の中に、もう 1 つの説明があるとき

::example{#request-that-includes}

`that includes a token` の中の `a token` に、さらに `which has expired` がかかっている。説明は本体の動詞 `is rejected` の手前で終わる。外側の説明をくくると、`Any request is rejected with a 401 error.` が残る。

## 手順のおさらい

1. 名詞の後ろの `which` / `that` / `who`、または「名詞 + 主語 + 動詞」を見つける（後者は間に `that` を補う）
2. 説明がかかる名詞を、説明の中の動詞の形・`who` と `which`・意味で決める
3. 説明を本体の動詞の手前まで（本体の動詞より後ろの名詞の説明なら、多くは文の終わりまで）くくり、本体の動詞を探す
4. カンマを確かめる。カンマが無ければ範囲を絞る説明、有れば付け足す説明

::example{#force-flag-which-skips}

`--force` フラグは 1 つに決まっているので、カンマの有る、付け足す説明。くくると `The --force flag is no longer recommended.` が残る。
