---
key: prepositions.by-with-for
title: by / with / for ── 手段・道具・目的
summary: by は「〜によって・〜までに・〜だけ（差）」、with は「〜を使って・〜が付いた・〜という結果で」、for は「〜のために・〜に向けた・〜の間」。by default、sorted by date、run with --verbose、support for ARM のように、決まった形で何度も出てくる。
kind: read
minutes: 10
status: draft
examples:
  - id: sorted-by-date
    source: api_reference
    en: "Results are sorted [[by creation date]], newest first."
    ja: "結果は作成日の順に、新しいものから並ぶ。"
  - id: reduced-by
    source: changelog
    en: "Reduced startup time [[by 40%]]."
    ja: "起動時間を 40% 短くした。"
  - id: with-verbose
    source: docs
    context_ja: トラブルシューティングの節
    en: "Run the command [[with `--verbose`]] to see more details."
    ja: "くわしい情報を見るには、`--verbose` を付けてコマンドを実行する。"
  - id: exited-with-code
    source: log
    en: "Process exited [[with code 1]]."
    ja: "プロセスがコード 1 で終了した。"
  - id: support-for-arm
    source: changelog
    en: "Added support [[for ARM64]]."
    ja: "ARM64 への対応を足した。"
  - id: cached-for-days
    source: docs
    en: "Downloaded packages are cached [[for 7 days]]."
    ja: "ダウンロードしたパッケージは、7 日間キャッシュされる。"
exercises:
  - key: merge-by-friday
    type: choice
    source: code_review
    context_ja: PR のコメント
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Please merge this PR ____ Friday so that it goes into the next release."
    choices: ["until", "by", "since", "with"]
    answer: 1
    hint_ja: "マージが、金曜までずっと続く動作か、1 回で済ませる動作かを先に考える。この節の「気をつけること」で、2 つの「まで」の違いを確かめる。"
    explanation_ja: "マージは 1 回で終わる動作なので、期限の by（〜までに）を使う。until は「〜までずっと続ける」で、1 回で終わる動作とは合わない。since は「〜から（今まで）」、with は「〜を使って」で、どちらも期限を表さない。"
    mistake_ja: "日本語の「金曜までに」の「まで」から until を選びやすい。until は続く状態（金曜までずっと止まっている など）に使い、「〜までに済ませる」は by。"
  - key: fails-with-timeout
    type: choice
    source: issue
    context_ja: Issue の不具合の報告
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "The test fails ____ a timeout error when the network is slow."
    choices: ["by", "for", "of", "with"]
    answer: 3
    hint_ja: "空所の後ろの `a timeout error` が、失敗の手段か、目的か、どんな結果で失敗したかを表すものかを考える。そのうえで、この節の 3 つの表の「意味」の列と見比べる。"
    explanation_ja: "fail with ~ は「〜という結果で失敗する」。どんなエラーで失敗したかを with の後ろに置く。exit with code 1（コード 1 で終了する）も同じ形。原因として書く fails due to a timeout（タイムアウトのせいで失敗する）も多いが、選択肢の中で入るのは with だけ。by は手段やする側、for は目的や期間（理由を表す for security reasons は reasons と組んだ形で、エラーの名前をそのまま続けない）、of は「〜の」を表し、失敗の結果を表す形にならない。"
    mistake_ja: "「タイムアウトのエラーで」の「で」から by を選びやすい。by は「〜によって（手段・する側）」で、失敗の中身を表すときは with。"
  - key: only-for-testing
    type: reorder
    source: docs
    context_ja: README のパッケージの説明
    prompt_ja: "「このパッケージは、テスト専用です。」という意味になるように並べ替えてください。"
    tokens: ["testing", "is", "This", "for", "package", "only"]
    answers:
      - ["This", "package", "is", "only", "for", "testing"]
      - ["This", "package", "is", "for", "testing", "only"]
    hint_ja: "骨組みの「このパッケージは〜だ」を先に組み、「テスト用」に当たる 2 語のかたまりを作る。`only` は、どこに置くと「テストのためだけ」と範囲を絞れるかを考える。"
    explanation_ja: "for testing は「テストのために・テスト用に」。only（〜だけ）は for testing の前にも後ろにも置けて、どちらも「テストのためだけ」という意味になる。"
    mistake_ja: "only を is の前に置いて This package only is ... としやすい。only は、範囲を絞りたいかたまり（for testing）のすぐ前か後ろに置く。"
  - key: increase-by
    type: fill_blank
    source: docs
    prompt_ja: "「テストが不安定なら、タイムアウトを 10 秒延ばしてください（今の値に 10 秒足す）。」という意味になるように、空所に前置詞を 1 語入れてください。"
    sentence: "If the tests are flaky, increase the timeout ____ 10 seconds."
    accepted: ["by"]
    hint_ja: "問いの「今の値に 10 秒足す」から、10 秒が変えた後の値か、変える量（差）かを先に決める。そのうえで、この節の最初の表の「意味」の列で確かめる。"
    explanation_ja: "増やす・減らす量（差）は by で表す。increase by 10 seconds は「10 秒延ばす」。to を使った increase the timeout to 10 seconds は「タイムアウトを 10 秒にする」という別の意味になる。"
    mistake_ja: "by と to を取り違えやすい。by は差（どれだけ変えるか）、to は変えた後の値（いくつにするか）。リリースノートの reduced by 40%（40% 減らした）も差を表す。"
---

## by：手段・する側・期限・差

`by` は、技術文書では「何によって」の意味でいちばんよく出る。ほかに、期限（〜までに）や差（〜だけ）も表す。

| 意味 | 例 | 訳 |
| --- | --- | --- |
| 何によって（手段・する側） | `sorted by date`、`signed by the server` | 日付で並べた、サーバーが署名した |
| 決まり（特に何もしなければ） | `by default` | デフォルトでは |
| 期限（〜までに） | `by Friday` | 金曜までに |
| 差（〜だけ） | `increase by 10%` | 10% 増やす |

::example{#sorted-by-date}

::example{#reduced-by}

:::note{tone="pitfall"}
`by Friday` は「金曜までに（済ませる）」、`until Friday` は「金曜までずっと（続く）」。`Please review this by Friday.` はレビューを金曜までに終わらせること。`The service is down until Friday.` は金曜までずっと止まっていること。
:::

## with：道具・付いているもの・結果

`with` は「〜と一緒に」が基本の意味。技術文書では、道具や付いているものを表すことが多い。

| 意味 | 例 | 訳 |
| --- | --- | --- |
| 何を使って | `run the tests with --verbose` | --verbose を付けてテストを動かす |
| 何が付いている | `a list with three items` | 3 つの要素を持つリスト |
| どんな結果で | `fails with an error`、`exits with code 1` | エラーで失敗する、コード 1 で終わる |

::example{#with-verbose}

::example{#exited-with-code}

## for：目的・対象・期間

`for` は「〜に向かって」が基本の意味。目的・対象・期間を表す。

| 意味 | 例 | 訳 |
| --- | --- | --- |
| 何のために | `for testing`、`for security reasons` | テスト用に、セキュリティの理由で |
| 何に向けた | `support for ARM`、`a fix for #42` | ARM への対応、#42 の修正 |
| どのくらいの間 | `for 30 seconds` | 30 秒間 |

::example{#support-for-arm}

::example{#cached-for-days}
