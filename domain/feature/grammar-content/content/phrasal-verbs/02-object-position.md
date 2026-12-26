---
key: phrasal-verbs.object-position
title: 目的語はどこに置くか ── set up the server と set it up
summary: 多くの句動詞は、目的語を後ろにも間にも置ける（roll back the release / roll the release back）。目的語が it / them なら、動詞と小さな語の間に挟む（roll it back）。look into のように前置詞と組む句動詞は、目的語を間に入れない。
kind: read
minutes: 9
status: published
examples:
  - id: roll-back-release
    source: docs
    context_ja: 障害対応の手順書
    en: "To [[roll back the release]], run the deploy command with the previous tag."
    ja: "リリースを元に戻すには、1 つ前のタグを指定して deploy コマンドを実行する。"
  - id: cleans-up-imports
    source: pull_request
    context_ja: PR の説明
    en: "This PR [[cleans up]] the unused imports and the old feature flags."
    ja: "この PR は、使われていない import と古い機能フラグを片付ける。"
  - id: turn-them-off
    source: docs
    context_ja: 設定の説明
    en: "If you do not need email notifications, [[turn them off]] in your settings."
    ja: "メールの通知が要らなければ、設定で止めてください。"
  - id: clean-them-up
    source: code_comment
    code: "// The test creates temp files, so clean them up here.\nafterEach(() => removeTempFiles());"
    en: "The test creates temp files, so [[clean them up]] here."
    ja: "このテストは一時ファイルを作るので、ここで片付ける。"
  - id: deal-with
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Can we [[deal with]] this error in the caller instead?"
    ja: "このエラーは、代わりに呼び出し側で処理できませんか。"
  - id: falls-back-to
    source: api_reference
    en: "If the variable is not set, the client [[falls back to]] the default region."
    ja: "その変数が設定されていなければ、クライアントは代わりに既定のリージョンを使う。"
figures:
  - id: pronoun-in-middle
    kind: sentence_diagram
    sentence: "Turn it off."
    segments:
      - { text: "Turn", role: verb, label_ja: "動詞" }
      - { text: "it", role: object, label_ja: "目的語（代名詞）" }
      - { text: "off", role: particle, label_ja: "小さな語" }
    caption_ja: "目的語が it / them のような代名詞のときは、動詞と小さな語の間に挟む。"
exercises:
  - key: clean-them-up-order
    type: choice
    source: chat
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "We don't need the old logs anymore. Can you ____?"
    choices: ["clean up them", "clean them up", "cleaning them up", "clean up of them"]
    answer: 1
    hint_ja: "空所の目的語が `the old logs` を指す代名詞になっていることに目を付ける。「代名詞（it / them）は間に挟む」の図で代名詞の置き場所を確かめ、`Can you` の後ろに来る動詞の形も考える。"
    explanation_ja: "clean up（片付ける）の目的語が代名詞の them（the old logs を指す）なので、clean と up の間に挟んで clean them up にする。clean up them は代名詞の位置が誤り、cleaning は Can you の後ろに置けない形、of は不要。"
    mistake_ja: "clean up the old logs のように名詞なら後ろに置けるので、代名詞でも clean up them としやすい。it / them のときだけは、必ず間に挟む。"
  - key: them-up
    type: fill_blank
    source: pull_request
    prompt_ja: "空所に、the old feature flags を指す代名詞と、小さな語の 2 語を入れてください（clean up：片付ける）。"
    sentence: "The old feature flags are not used anymore, so let's clean ____."
    accepted: ["them up"]
    hint_ja: "`the old feature flags` が 1 つか複数かで代名詞を決める。「代名詞（it / them）は間に挟む」で、代名詞と小さな語をどの順に並べるかを確かめる。"
    explanation_ja: "the old feature flags は複数なので代名詞は them。代名詞は clean と up の間に挟むので、clean them up になる。"
    mistake_ja: "flags を it で受けたり、up them の順にしたりしやすい。複数のものは them、代名詞は動詞と小さな語の間。"
  - key: roll-it-back
    type: reorder
    source: chat
    context_ja: 障害対応のチャット
    prompt_ja: "「それを元に戻して、ログを確かめてください。」という意味になるように並べ替えてください。"
    tokens: ["check", "back", "logs", "Roll", "and", "the", "it"]
    answers:
      - ["Roll", "it", "back", "and", "check", "the", "logs"]
    hint_ja: "「それ」に当たる代名詞と、`Roll`・`back` の並べ方を「代名詞（it / them）は間に挟む」で確かめる。ログを確かめる手順は、`and` でつないだ後ろに組む。"
    explanation_ja: "roll back（元に戻す）の目的語が it なので、Roll it back の順。and の後ろに 2 つめの手順 check the logs（ログを確かめる）が続く。"
    mistake_ja: "Roll back it としやすい。目的語が名詞なら Roll back the release も言えるが、it / them のときは間に挟む。"
  - key: look-into-it
    type: choice
    source: issue
    context_ja: 不具合の報告への返事（その不具合は明日調べます）
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Thanks for the details. I'll ____ tomorrow."
    choices: ["look it into", "look into", "looking into it", "look into it"]
    answer: 3
    hint_ja: "`into` が `up` や `off` のような小さな語か、前置詞かを先に考える。「間に入れない句動詞」の最初の段落で、前置詞と組む句動詞の目的語の置き場所を確かめ、`I'll` の後ろに来る動詞の形も見る。"
    explanation_ja: "look into（調べる）は動詞 + 前置詞の句動詞で、目的語は前置詞の後ろに置く。目的語が代名詞の it でも look into it。look into だけでは何を調べるかが無く、look it into は語順が誤り。I'll の後ろは動詞の原形なので、looking into it も置けない（今調べているところなら I'm looking into it）。"
    mistake_ja: "turn it off と同じだと思って look it into としやすい。into / on / with / for / to のような前置詞と組む句動詞は、目的語を間に入れない。"
---

## 目的語の 2 つの置き場所

`roll back`（元に戻す）のように「何を」が要る句動詞の多くは、目的語を **後ろ** にも **間** にも置ける。意味は同じ。

| 置き方 | 例 |
| --- | --- |
| 後ろに置く | `Roll back the release.` |
| 間に置く | `Roll the release back.` |
| 代名詞は間だけ | `Roll it back.`（`Roll back it.` とは言わない） |

::example{#roll-back-release}

目的語が長いときは、後ろに置くのが普通。間に挟むと、動詞と小さな語が離れすぎて読みにくくなるから。

::example{#cleans-up-imports}

## 代名詞（it / them）は間に挟む

::figure{#pronoun-in-middle}

::example{#turn-them-off}

::example{#clean-them-up}

読むときは、動詞から少し離れた位置の `off` や `up` も、動詞の仲間として拾う。`turn them off` は `turn off`（止める）、`clean them up` は `clean up`（片付ける）。

## 間に入れない句動詞

**動詞 + 前置詞**（into / on / with / for / to など）で 1 つの意味になる句動詞は、目的語を前置詞の後ろに置く。代名詞でも同じ。`fall back to` のように、小さな語の後ろに前置詞が続く句動詞も同じ。

| 句動詞 | 例 | 誤り |
| --- | --- | --- |
| `look into`（調べる） | `I'll look into it.` | `look it into` |
| `depend on`（〜しだいである） | `It depends on the config.` | `depend the config on` |
| `deal with`（処理する・対応する） | `Let's deal with it later.` | `deal it with` |
| `fall back to`（代わりに〜を使う） | `It falls back to the default.` | `fall the default back to` |

::example{#deal-with}

::example{#falls-back-to}

:::note{tone="tip"}
どちらの型か迷ったら、学習者向けの英英辞典の書き方を見る。多くの辞書は、間に挟める句動詞を `set something up` のように、挟めないものを `look into something` のように書き分けている。印は辞書によって違い、`set something ↔ up` のように ↔ を付けて、目的語を後ろにも置けることを示す辞書もある。
:::
