---
key: phrasal-verbs.particles
title: 小さな語の感覚 ── up / out / back / off / down
summary: 句動詞は丸暗記だけに頼らなくてよい。up は「すっかり・用意ができる」、out は「外へ・最後まで」、back は「元へ」、off は「離れる・切れる」、down は「止まる・減る」の感覚で、初めて見る句動詞の見当がつくことが多い。
kind: read
minutes: 10
status: published
examples:
  - id: back-up-first
    source: docs
    context_ja: マイグレーションの手順
    en: "[[Back up]] your database before you run the migration."
    ja: "マイグレーションを実行する前に、データベースのバックアップを取ってください。"
  - id: rolling-out
    source: changelog
    en: "We are [[rolling out]] the new editor gradually over the next two weeks."
    ja: "新しいエディターは、これから 2 週間かけて少しずつ公開していきます。"
  - id: request-timed-out
    source: error_message
    en: "Error: The request [[timed out]] after 30 seconds."
    ja: "エラー：リクエストが 30 秒で時間切れになった。"
  - id: figured-out
    source: issue
    context_ja: 不具合の報告への追記
    en: "I [[figured out]] the cause. The cache key did not include the locale."
    ja: "原因が分かりました。キャッシュのキーにロケールが入っていませんでした。"
  - id: scales-down
    source: docs
    context_ja: 自動で台数を変える設定の説明
    en: "At night, the cluster [[scales down]] to two nodes."
    ja: "夜間は、クラスターは 2 台のノードまで小さくなる。"
  - id: opt-out
    source: docs
    context_ja: 利用状況のデータの説明
    en: "Usage data is collected by default, but you can [[opt out]] at any time."
    ja: "利用状況のデータは既定で集められるが、いつでも集めないように選べる。"
figures:
  - id: timed-out-structure
    kind: sentence_diagram
    sentence: "The request timed out after 30 seconds."
    segments:
      - { text: "The request", role: subject, label_ja: "主語" }
      - { text: "timed", role: verb, label_ja: "動詞（時制を持つ）" }
      - { text: "out", role: particle, label_ja: "小さな語（最後まで行って切れる）" }
      - { text: "after 30 seconds", role: modifier, label_ja: "飾り（いつ）" }
    caption_ja: "timed out で「時間切れになった」。名詞は timeout（1 語）。"
exercises:
  - key: rolled-out
    type: choice
    source: changelog
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "We ____ the new dashboard last week, and it is now available to everyone."
    choices: ["rolled out", "rolled back", "timed out", "shut down"]
    answer: 0
    hint_ja: "後半の `it is now available to everyone` から、先週ダッシュボードに何をしたのかを先に考える。「小さな語には向きがある」の表で、小さな語の向きがその結果と合うものを探す。"
    explanation_ja: "今は全員が使える（available to everyone）ので、先週「公開した」の rolled out。rolled back（元に戻した）と shut down（止めた）は、今使えることと合わない。timed out（時間切れになった）は「何を」を後ろに取らない。"
    mistake_ja: "roll out と roll back は形が似ていて取り違えやすい。out は「外へ出す → 世の中に出す」、back は「元へ戻す」と、小さな語の向きで覚える。"
  - key: opt-in-meaning
    type: choice
    source: docs
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Beta features are off by default. To try them, opt in on the settings page."
    choices:
      - "ベータ機能は既定で有効で、要らない人は設定画面で無効にする"
      - "ベータ機能は、設定画面では有効にも無効にも切り替えられない"
      - "ベータ機能は既定では無効で、使いたい人が設定画面で有効にする"
      - "ベータ機能は、設定画面にログインした人だけが試しに使える"
    answer: 2
    hint_ja: "`off by default` が既定の状態をどう言っているかを先に読む。「対になる句動詞」の表で `opt` の後ろの小さな語が表す向きを確かめ、選択肢の前半と後半の両方を文と照らす。"
    explanation_ja: "off by default は「既定では無効」。opt in は「自分で選んで参加する（有効にする）」。「既定で有効で、要らない人は設定画面で無効にする」は opt out（参加をやめる）の場面。「有効にも無効にも」切り替えられないとするものは opt in on the settings page（設定画面で参加できる）に反し、「ログインした人だけ」は文に書かれていない。"
    mistake_ja: "off by default を読み飛ばすと、よく見る「既定で有効で、要らない人は設定画面で無効にする」設定だと思い込みやすい。opt in は、既定では参加していない（無効の）状態から、自分で選んで参加する（有効にする）。"
  - key: session-timed-out
    type: fill_blank
    source: error_message
    prompt_ja: "（ ）の動詞を過去形にし、「時間切れになった」という意味になる小さな語を足して、空所に入れてください（2 語）。"
    sentence: "Your session ____ (time) because you were inactive for 30 minutes."
    accepted: ["timed out"]
    hint_ja: "30 分何もしなかったセッションに何が起きたのかを考え、「小さな語には向きがある」の表から、その意味になる小さな語を探す。過去のことなので動詞の形を変え、名詞の 1 語の形と取り違えないようにする。"
    explanation_ja: "time out は「時間切れになる」。過去のことなので timed out。out は「最後まで行って切れる」感覚。"
    mistake_ja: "名詞の timeout（1 語）を動詞の場所に書きやすい。動詞は time out（2 語）、名詞は timeout（1 語）。"
  - key: scale-down-servers
    type: reorder
    source: docs
    prompt_ja: "「負荷が下がったら、サーバーの台数を減らしてください。」という意味になるように並べ替えてください。"
    tokens: ["load", "the", "when", "servers", "Scale", "drops", "down", "the"]
    answers:
      - ["Scale", "down", "the", "servers", "when", "the", "load", "drops"]
      - ["Scale", "the", "servers", "down", "when", "the", "load", "drops"]
    hint_ja: "大文字の語から始まる命令の文にする。「台数を減らす」に当たる小さな語を「対になる句動詞」の表で確かめ、目的語を置ける場所は 8-2 の「目的語の 2 つの置き場所」で見直す。「負荷が下がったら」に当たるかたまりは最後に置く。"
    explanation_ja: "scale down（規模を小さくする）の目的語 the servers は、後ろにも間にも置ける。when the load drops（負荷が下がったら）は文の最後に置く。"
    mistake_ja: "down を文の最後に回して Scale the servers when the load drops down としやすい。目的語を間に挟むときも、小さな語はその目的語のすぐ後ろに置く。"
---

## 小さな語には向きがある

句動詞の意味は、小さな語の「向き」から見当がつくことが多い。

| 小さな語 | 向き → 広がった意味 | 技術文書の句動詞 |
| --- | --- | --- |
| `up` | 上へ → 準備ができる・すっかり〜する | `set up`（用意する）、`back up`（控えを取る）、`clean up`（片付ける）、`spin up`（サーバーなどを立ち上げる） |
| `out` | 外へ → 外に出す・最後まで行く | `roll out`（順に公開する）、`time out`（時間切れになる）、`figure out`（考えて分かる）、`opt out`（参加をやめる） |
| `back` | 後ろへ → 元へ | `roll back`（元に戻す）、`fall back to`（代わりに〜を使う）、`get back to`（あとで返事をする） |
| `off` | 離れる → 切れる・止まる | `turn off`（止める）、`cut off`（接続などを切る） |
| `down` | 下へ → 止まる・減る | `shut down`（停止する）、`scale down`（規模を小さくする）、`narrow down`（絞り込む） |
| `in` / `on` | 中へ・くっつく → 入る・つながる | `opt in`（参加する）、`log in`（ログインする）、`turn on`（入れる） |

::example{#back-up-first}

::figure{#timed-out-structure}

::example{#request-timed-out}

::example{#rolling-out}

::example{#figured-out}

`figure out` の `out` は「考えて答えを外に出す → 分かる」。

## 対になる句動詞

小さな語を反対の向きに替えると、反対の意味になる組が多い。

| 組 | 意味 |
| --- | --- |
| `scale up` / `scale down` | 規模を大きくする / 小さくする |
| `opt in` / `opt out` | 自分から参加する / 参加をやめる |
| `log in` / `log out` | ログインする / ログアウトする |
| `turn on` / `turn off` | 入れる / 止める |

::example{#scales-down}

::example{#opt-out}

:::note{tone="pitfall"}
向きの感覚は手がかりで、どの句動詞にも当てはまるわけではない。たとえば `check out` は「（図書などを）借り出す」「（ブランチに）切り替える」「確かめる」と場面で意味が変わる。見当をつけたら、文の流れと合うかを確かめ、合わなければ辞書を引く。
:::
