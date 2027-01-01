---
key: time-and-reason.because-and-so-that
title: because と so that ── 「なぜ」と「何のために」
summary: because + 文・because of + 名詞 は理由を書く。This is because ... は前の文の理由、This is why ... は前の文から起きた結果。so that + 文 は「〜するように」（目的）で、カンマの後ろの so（だから）は結果。
kind: read
minutes: 10
status: published
examples:
  - id: skipped-because
    source: log
    context_ja: CI のログ
    en: "INFO Skipped the deploy step [[because the tests failed]]."
    ja: "INFO テストが落ちたので、デプロイの手順を飛ばした。"
  - id: delayed-because-of
    source: changelog
    en: "The release was delayed by a week [[because of a bug in the migration]]."
    ja: "マイグレーションの不具合のせいで、リリースが 1 週間遅れた。"
  - id: this-is-because
    source: docs
    context_ja: よくある質問
    en: "The first build takes longer than the rest. [[This is because]] the dependencies are not cached yet."
    ja: "最初のビルドは、2 回目以降より時間がかかる。これは、依存関係がまだキャッシュされていないためだ。"
  - id: index-so-that
    source: pull_request
    en: "This PR adds an index on `user_id` [[so that]] lookups no longer scan the whole table."
    ja: "この PR は、検索がテーブル全体を読まずに済むように、`user_id` にインデックスを足す。"
  - id: certificate-so
    source: issue
    context_ja: 障害の報告
    en: "The certificate expired, [[so]] the browser showed a security warning."
    ja: "証明書の期限が切れたので、ブラウザーがセキュリティの警告を出した。"
figures:
  - id: index-so-that-structure
    kind: sentence_diagram
    sentence: "This PR adds an index on user_id so that lookups no longer scan the whole table."
    segments:
      - { text: "This PR", role: subject, label_ja: "主語" }
      - { text: "adds", role: verb, label_ja: "本体（足す）" }
      - { text: "an index on user_id", role: object, label_ja: "何を" }
      - { text: "so that", role: connector, label_ja: "〜するように" }
      - { text: "lookups no longer scan the whole table", role: modifier, label_ja: "目的（検索が全体を読まない）" }
    caption_ja: "so that の後ろは、本体をする目的。目的の主語（lookups）が本体の主語（This PR）と違うので、12-2 の to + 動詞 ではなく、so that + 主語 + 動詞 で書く。"
exercises:
  - key: report-this-is-why
    type: choice
    source: issue
    context_ja: 障害の報告
    prompt_ja: "この 2 つの文の関係として正しいものはどれですか。"
    sentence: "The export job failed at midnight. This is why the daily report was not sent."
    choices:
      - "日次のレポートが送られなかったので、エクスポートのジョブが落ちた"
      - "日次のレポートを送らないために、エクスポートのジョブを落とした"
      - "日次のレポートがなぜ送られなかったのかは、まだ分かっていない"
      - "エクスポートのジョブが落ちたので、日次のレポートが送られなかった"
    answer: 3
    hint_ja: "「This is because と This is why」の表で、This is why の文では理由が前と後ろのどちらにあるかを確かめる。"
    explanation_ja: "This is why の後ろは、前の文（ジョブが落ちた）から起きた結果。ジョブが落ちたので、レポートが送られなかった。「レポートが送られなかったので、ジョブが落ちた」は、This is why を This is because と読み、理由と結果を入れ替えたもの。「送らないために」は、結果を目的と読んだもの。「なぜ送られなかったのかは、まだ分かっていない」は、why を問いの「なぜ」と読んだもの。This is why ... は問いではなく、前の文を受けて「だから…」と続ける形。"
    mistake_ja: "why を「なぜ」と訳し、This is why の後ろを理由と読みやすい。This is why ... は「だから…」で、後ろは結果。"
  - key: chunks-so-that
    type: choice
    source: docs
    context_ja: 大きなファイルのアップロードの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Split large files into chunks so that each upload finishes within the time limit."
    choices:
      - "大きなファイルを分けたので、どのアップロードも制限時間内に終わった"
      - "どのアップロードも制限時間内に終わるように、大きなファイルを分けてください"
      - "どのアップロードも制限時間内に終わったら、大きなファイルを分けてください"
      - "どのアップロードも制限時間内に終わるので、大きなファイルを分けてください"
    answer: 1
    hint_ja: "「so that は目的、カンマの後ろの so は結果」の表で、so that と、カンマの後ろの so の読み方を比べる。"
    explanation_ja: "本体は命令の Split large files into chunks（大きなファイルを分けて）。so that の後ろの each upload finishes within the time limit（どのアップロードも制限時間内に終わる）は、分ける目的。「分けたので…終わった」は、so that をカンマの後ろの so（だから）と読み、結果にしたもの。「終わったら」は、so that を if（条件）と読んだもの。「終わるので」は、so that の後ろを理由と読み、向きを逆にしたもの。"
    mistake_ja: "so を見て「だから」と読み、後ろを結果にしやすい。so の後ろに that が付き、本体が命令なら、後ろは目的（〜するように）。"
  - key: build-failed-because-of
    type: fill_blank
    source: log
    context_ja: CI のログ
    prompt_ja: "「環境変数が 1 つ足りないせいで、ビルドが失敗した。」という意味になるように、空所に入る 2 語を入れてください。"
    sentence: "ERROR The build failed ____ a missing environment variable."
    accepted: ["because of", "due to", "owing to"]
    hint_ja: "「because + 文、because of + 名詞」の表で、空所の後ろが主語 + 動詞か、名詞だけかを確かめる。"
    explanation_ja: "空所の後ろの a missing environment variable（足りない環境変数）は名詞だけで、動詞が無い。名詞を続けて理由を書くのは because of（〜のせいで）。due to・owing to も同じ意味で使える。because だけなら、後ろに主語 + 動詞が要る（because an environment variable is missing）。"
    mistake_ja: "理由なので because を入れたくなるが、because の後ろには主語 + 動詞が続く。名詞だけなら of を付けて because of にする。"
  - key: moved-so-that
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「ほかのチームも使えるように、この関数を共通のモジュールに移しました。」という意味になるように並べ替えてください。"
    tokens: ["use", "I", "this", "can", "so", "function", "teams", "moved", "that", "other", "it.", "to", "a", "shared", "module"]
    answers:
      - ["I", "moved", "this", "function", "to", "a", "shared", "module", "so", "that", "other", "teams", "can", "use", "it."]
    hint_ja: "「so that は目的、カンマの後ろの so は結果」の形で、本体（関数を移した）を先に組み、目的（ほかのチームが使える）を so that + 主語 + 動詞 で後ろに付ける。"
    explanation_ja: "本体は I moved this function to a shared module（この関数を共通のモジュールに移した）。目的の「ほかのチームが使える」は、主語が I と違う other teams なので、so that other teams can use it（ほかのチームが使えるように）で後ろに付ける。"
    mistake_ja: "「〜するように」を to で書きたくなるが、語に to は 1 つしかなく、それは to a shared module（共通のモジュールへ）に使う。目的の主語が本体と違うときは、so that + 主語 + 動詞。"
---

## because の後ろは理由

6-1 の `The request was rejected because the access token has expired.` のように、because の後ろの文は、本体がなぜそうなったか（理由）を書く。because のかたまりは本体の後ろに置くことが多く、日本語では「〜なので」と前に回して訳す。

::example{#skipped-because}

## because + 文、because of + 名詞

15-2 の in case と in case of と同じく、後ろに主語 + 動詞が続くか、名詞だけかで形が変わる。意味はどれも理由。

| 書かれている形 | 後ろに続くもの |
| --- | --- |
| `because the tests failed` | 主語 + 動詞 |
| `because of a bug` | 名詞 |
| `due to a bug` | 名詞（because of より硬い。`owing to` も同じ） |

::example{#delayed-because-of}

7-2 の確認問題の解説に出た `fails due to a timeout`（タイムアウトのせいで失敗する）も、名詞を続ける形。

## This is because と This is why

ドキュメントでは、先に起きることを書き、次の文で理由を足すことが多い。`This` は前の文の中身を指す。

::example{#this-is-because}

`This is because` の後ろは、前の文の **理由**。`This is why` の後ろは、前の文から起きた **結果** で、理由と結果の向きが逆になる。

| 書かれている形 | 理由はどちら |
| --- | --- |
| `A. This is because B.` | 後ろの B（B なので A） |
| `A. This is why B.` | 前の A（A なので B） |

## so that は目的、カンマの後ろの so は結果

12-2 で、`Restart the server to apply the changes.` のように、文の後ろの to + 動詞 を目的（〜するために）と読んだ。目的の中に本体と違う主語を書きたいときは、`so that` + 主語 + 動詞 で書き、「〜するように・〜できるように」と読む。後ろには can / will / does not などが多い。

::figure{#index-so-that-structure}

::example{#index-so-that}

カンマの後ろの so は「だから」で、前に書いたことから起きた結果を書く。理由を前、結果を後ろに書くので、because と順が逆になる。

::example{#certificate-so}

| 書かれている形 | 読み方 |
| --- | --- |
| `A so that B` | B になるように A する（目的） |
| `A, so B` | A なので B（結果） |
| `B because A` | A なので B（理由を後ろに） |

:::note{tone="pitfall"}
くだけた文では、so that の that を省くことがある（`Add a comment so reviewers know why.`：レビューする人が理由を分かるように、コメントを足して）。カンマが無く、本体がこれからすること（命令など）なら目的、カンマの後ろで、前に書いたことから起きたことなら「だから」と読む。
:::
