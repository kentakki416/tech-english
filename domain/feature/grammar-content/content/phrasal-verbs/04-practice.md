---
key: phrasal-verbs.practice
title: 練習：リリースノートと PR の句動詞を読む
summary: リリースノート・PR・障害対応のチャットに多い句動詞（roll out / roll back / phase out / opt in / fall back to / set up）を、文の中で読み分ける。
kind: practice
minutes: 10
status: draft
examples:
  - id: phase-out
    source: changelog
    en: "We will [[phase out]] support for Node.js 20 over the next two releases."
    ja: "Node.js 20 への対応は、次の 2 回のリリースで段階的に終える。"
  - id: fallback-url
    source: api_reference
    en: "If the primary server is unavailable, the client uses the [[fallback]] URL."
    ja: "メインのサーバーが使えなければ、クライアントは予備の URL を使う。"
  - id: turn-feature-off
    source: chat
    context_ja: 障害対応のチャット
    en: "Can someone [[turn]] the new search feature [[off]] until we find the cause?"
    ja: "原因が分かるまで、だれか新しい検索機能を止めてもらえますか。"
  - id: set-up-ci
    source: commit_message
    en: "[[Set up]] CI for the documentation site"
    ja: "ドキュメントのサイトに CI を用意する"
  - id: falls-back-to-english
    source: docs
    en: "When no locale is set, the app [[falls back to]] English."
    ja: "ロケールが設定されていなければ、アプリは代わりに英語を使う。"
exercises:
  - key: phase-out-meaning
    type: choice
    source: changelog
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "We will phase out the v1 API by the end of the year."
    choices:
      - "v1 の API は、年末までに段階的に公開される"
      - "v1 の API は、年末までに段階的に廃止される"
      - "v1 の API は、年末までに v2 という名前に変わる"
      - "v1 の API には、年末に新しい機能が足される"
    answer: 1
    hint_ja: "「リリースノートでよく見る句動詞」の表で、`phase out` と、同じ out で終わる句動詞の意味を見比べる。`by the end of the year` が「いつまでに」を表すことも確かめる。"
    explanation_ja: "phase out は「段階的に（phase ＝ 段階）使われなくする・廃止する」。by the end of the year は「年末までに」。「段階的に公開される」は roll out（順に公開する）の意味で、ほかの 2 つは文に書かれていない。"
    mistake_ja: "out を「外に出す → 公開する」と読んで、roll out と取り違えやすい。phase out の out は「外へ追い出す → 無くす」の向き。"
  - key: automatic-rollback
    type: choice
    source: docs
    context_ja: CI / CD の設定の説明
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "If the deploy fails, the pipeline runs an automatic ____."
    choices: ["roll back", "rolled back", "rolls back", "rollback"]
    answer: 3
    hint_ja: "空所の前の `an automatic` から、入る語が名詞か動詞かを先に決める。「読み方のおさらい」の箇条書きのうち名詞・形容詞の形について書いた項目で、その働きのときの書き方を確かめる。"
    explanation_ja: "an automatic の後ろには名詞が来る。句動詞 roll back の名詞の形は 1 語の rollback（元に戻す処理）。roll back は動詞、rolled back と rolls back は動詞が変化した形なので、冠詞 an の後ろには置けない。"
    mistake_ja: "日本語では「ロールバックする」も「ロールバック」も同じ綴りなので、英語でも動詞と名詞を同じ形で書きやすい。名詞なら 1 語、動詞なら 2 語。"
  - key: opt-out-fill
    type: fill_blank
    source: docs
    prompt_ja: "空所に入る小さな語を 1 語入れてください。"
    sentence: "Email notifications are on by default. If you don't want them, you can opt ____ in the settings."
    accepted: ["out"]
    hint_ja: "`on by default` と `If you don't want them` から、既定で有効な通知を始めたいのか、やめたいのかを先に決める。「リリースノートでよく見る句動詞」の表で、その意味になる小さな語を確かめる。"
    explanation_ja: "既定で有効（on by default）なものを要らない（don't want them）ので、「参加をやめる」の opt out。"
    mistake_ja: "settings の前の in につられて opt in と書きやすい。opt in は「自分から参加する」で、この文とは反対の意味になる。"
  - key: turn-feature-off-order
    type: reorder
    source: chat
    context_ja: 障害対応のチャット
    prompt_ja: "「原因が分かるまで、その機能を止めておいてください。」という意味になるように並べ替えてください。"
    tokens: ["cause", "the", "until", "Turn", "find", "feature", "off", "we", "the"]
    answers:
      - ["Turn", "the", "feature", "off", "until", "we", "find", "the", "cause"]
      - ["Turn", "off", "the", "feature", "until", "we", "find", "the", "cause"]
    hint_ja: "大文字の語から始まる命令の文にする。「止める」に当たる句動詞の目的語を置ける場所を「読み方のおさらい」の箇条書きで確かめ、「原因が分かるまで」に当たるかたまりは最後に置く。"
    explanation_ja: "turn off（止める）の目的語 the feature は、間にも後ろにも置ける。until we find the cause（原因が分かるまで）は文の最後。"
    mistake_ja: "off を文の最後に回して Turn the feature until we find the cause off としやすい。小さな語は、目的語のすぐ後ろか、動詞のすぐ後ろに置く。"
  - key: fell-back-to-replica
    type: choice
    source: log
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The primary database was unreachable, so the service fell back to the read replica."
    choices:
      - "メインのデータベースにつながらなかったので、サービスは代わりに読み取り用の複製を使った"
      - "メインのデータベースにつながらなかったので、サービスは読み取り用の複製を元の状態に戻した"
      - "読み取り用の複製につながらなかったので、サービスはメインのデータベースに戻った"
      - "メインのデータベースにつながらなかったので、サービスは読み取り用の複製を止めた"
    answer: 0
    hint_ja: "`fell` が何の過去形かを確かめ、「リリースノートでよく見る句動詞」の表でその句動詞の意味を見る。つながらなかったのはどちらのデータベースで、代わりに使ったのはどちらかを、`to` の後ろに目を付けて読む。"
    explanation_ja: "fall back to は「（うまくいかないときに）代わりに〜を使う」。fell は fall の過去形。つながらなかったのは primary database（メインのデータベース）で、代わりに使ったのが read replica（読み取り用の複製）。「複製を元の状態に戻した」は roll back、「複製を止めた」は shut down の意味で、「メインのデータベースに戻った」は向きが逆。"
    mistake_ja: "back を「元に戻す」とだけ覚えていると、「元の状態に戻した」や「メインのデータベースに戻った」のように読みやすい。fall back to は「予備の手段まで下がる」という感覚で、to の後ろが代わりに使うもの。"
---

## 読み方のおさらい

1. 動詞の後ろの `up` / `out` / `back` / `off` / `down` / `in` は、動詞とまとめて 1 つの意味にならないかを先に考える
2. 目的語が間に挟まっていることがある（`roll it back`、`turn the feature off`）。動詞から少し離れた小さな語も、動詞の仲間として拾う
3. 名詞・形容詞の形（`rollback`、`setup`、`fallback`、`opt-in`）は 1 語かハイフンつき
4. 小さな語の向きで見当をつけ、文の流れと合わなければ辞書を 2 語で引く

## リリースノートでよく見る句動詞

| 句動詞 | 意味 |
| --- | --- |
| `roll out` | 順に公開する |
| `roll back` | 元に戻す |
| `phase out` | 段階的に廃止する |
| `opt in` / `opt out` | 自分から参加する / 参加をやめる |
| `fall back to` | （うまくいかないときに）代わりに〜を使う |
| `turn on` / `turn off` | 有効にする / 止める |

::example{#phase-out}

::example{#fallback-url}

`fallback` は `fall back` の名詞・形容詞の形で、「予備の・代わりの」。

::example{#falls-back-to-english}

::example{#turn-feature-off}

`turn` と `off` の間に `the new search feature` が挟まっている。`off` まで読んで、はじめて「止める」と分かる。

::example{#set-up-ci}

コミットメッセージは命令形（第 4 章）で書くことが多いので、句動詞も原形の `Set up` で始まる。
