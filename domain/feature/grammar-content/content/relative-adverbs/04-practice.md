---
key: relative-adverbs.practice
title: 練習：説明の中の欠けで、which / where / 前置詞を決める
summary: 名詞の後ろの説明の中に何が欠けているかで、使う語を選ぶ。主語か「何を」が欠けていれば which / that、何も欠けていなければ where / when か前置詞 + which（後ろの名詞が前の名詞の持ち物なら whose）、前置詞の相手が欠けていれば前置詞が後ろに残る。この章のまとめとして、長い文を読む練習をする。
kind: practice
minutes: 10
status: published
examples:
  - id: region-you-selected
    source: docs
    en: "The region [[you selected]] cannot be changed later."
    ja: "選んだリージョンは、後から変えられない。"
  - id: region-where-data
    source: docs
    en: "The region [[where your data is stored]] cannot be changed later."
    ja: "データを保存するリージョンは、後から変えられない。"
  - id: version-you-are-upgrading-to
    source: docs
    context_ja: アップグレードの手引き
    en: "Read the release notes for the version [[you are upgrading to]]."
    ja: "上げる先のバージョンのリリースノートを読む。"
  - id: keys-issued-before
    source: docs
    context_ja: 鍵の管理の方針
    en: "Keys [[that were issued before the date on which the policy changed]] must be rotated."
    ja: "方針が変わった日より前に発行された鍵は、更新（ローテーション）する必要がある。"
exercises:
  - key: folder-you-created
    type: choice
    source: docs
    context_ja: テストの後片付けの手順
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Delete the folder ____ you created for the test."
    choices: ["where", "in which", "when", "that"]
    answer: 3
    hint_ja: "空所の後ろの説明の中の動詞 `created` が「何を」を取る動詞かと、その「何を」が説明の中に書かれているかを見る。"
    explanation_ja: "you created for the test（テストのために作った）の created には「何を」が書かれていない。「何を」に当たるのは前の the folder なので that（省いてもよい）。the folder that you created for the test で「テストのために作ったフォルダ」。「where」と「in which」は説明の中に何も欠けていないときの語で、入れると created の「何を」が空いたままになる。「when」を入れても、created の「何を」が空いたままで文が成り立たない。"
    mistake_ja: "フォルダは場所なので where を選びやすい。前の名詞が場所だというだけでは where に決まらず、まず説明の中の欠けを見る。created は「何を」が要る動詞で、それが前の the folder。"
  - key: upgrade-version-in-which
    type: choice
    source: issue
    context_ja: Issue への返信
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "If you use this option, do not upgrade to the version ____ which it was removed."
    choices: ["in", "to", "for", "at"]
    answer: 0
    hint_ja: "`which` に前の `the version` を入れ、前置詞ごと `it was removed` の後ろに戻した文を考える。すぐ前の `upgrade to` は、説明の外の語。"
    explanation_ja: "which に前の the version を入れて戻すと、it was removed in the version（このオプションはそのバージョンで消された）。どのバージョンで消された・足されたかは in で表す（in v2.3 のように）。the version in which it was removed で「このオプションが消されたバージョン」。「to」はすぐ前の upgrade to（〜に上げる）につられたもので、was removed to the version とは言わない。「for」「at」も、was removed と the version をつながない。"
    mistake_ja: "すぐ前の upgrade to the version の to につられて、to which にしやすい。前置詞は、which の後ろの説明の中の文で決まる。"
  - key: url-webhook-sends-to
    type: choice
    source: docs
    context_ja: Webhook の設定の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The URL the webhook sends events to must use HTTPS."
    choices:
      - "Webhook は、HTTPS の URL からイベントを受け取らなければならない"
      - "Webhook がイベントを送る先の URL は、HTTPS でなければならない"
      - "URL がイベントを送る先の Webhook は、HTTPS でなければならない"
      - "Webhook は、イベントを送るときに URL を HTTPS に変えなければならない"
    answer: 1
    hint_ja: "名詞の `The URL` の後ろの説明が、どの前置詞で終わるかを見る。「前置詞が残っていたら、その相手を前に探す」のとおり、前の名詞を前置詞の後ろに戻し、くくりの外に残る本体の動詞を探す。"
    explanation_ja: "The URL の後ろに the webhook sends events to（Webhook がイベントを送る）が続き、to の相手は前の The URL（sends events to the URL）。説明は to で終わり、本体は The URL must use HTTPS（その URL は HTTPS を使わなければならない）。「HTTPS の URL から受け取る」は、to（〜へ）を「〜から」と読み、主語も取り違えている。「URL がイベントを送る先の Webhook」は、送る側と送り先を入れ替えている。「URL を HTTPS に変えなければならない」は、must use（使わなければならない）を「変える」と読み、説明と本体を 1 つの動作にしている。"
    mistake_ja: "to のすぐ後ろの must use を to の相手と読み、文の切れ目を見失いやすい。前置詞の後ろに名詞が無ければ、そこで説明が終わり、相手は前の名詞。"
  - key: machines-where-no-access
    type: fill_blank
    source: docs
    context_ja: パッケージのインストールの手引き
    prompt_ja: "「インターネットに接続できないマシンでは、ローカルのパッケージのミラーを使ってください。」という意味になるように、空所に 1 語を入れてください。"
    sentence: "Use a local package mirror on machines ____ there is no internet access."
    accepted: ["where"]
    hint_ja: "空所の後ろの `there is no internet access` に、主語か「何を」が欠けているかを見る。「手順のおさらい」の 2 で、欠けの有無から使う語を決める。"
    explanation_ja: "there is no internet access（インターネットへの接続が無い）は、第 1 章の There is の形で、それだけで文になる。欠けているのは「どこに」で、前の machines（マシン）がそこに入るので where。「インターネットへの接続が無いマシンでは、ローカルのパッケージのミラーを使う」。on which も同じ意味になるが、空所は 1 語。when を入れると「インターネットに接続できないときは」になり、machines（どのマシンか）の説明にならない。"
    mistake_ja: "machines は物なので which / that を入れやすい。there is no internet access は主語も動詞もそろった欠けの無い文で、欠けているのは場所だけなので、which / that ではつながらない。"
  - key: channel-we-send-alerts-to
    type: reorder
    source: docs
    context_ja: 通知の設定の説明
    prompt_ja: "「アラートの送り先のチャンネルは、変えられる。」という意味になるように並べ替えてください。"
    tokens: ["send", "can", "The", "to", "alerts", "changed.", "we", "be", "channel"]
    answers:
      - ["The", "channel", "we", "send", "alerts", "to", "can", "be", "changed."]
    hint_ja: "大文字の語から始め、説明される名詞のすぐ後ろに主語 + 動詞 + 「何を」を置き、前置詞を説明の最後に残す。その後ろに本体の動詞を続ける。"
    explanation_ja: "説明される The channel のすぐ後ろに we send alerts to（私たちがアラートを送る）を置く。to の相手は前の The channel（send alerts to the channel）。説明は to で終わり、本体の can be changed（変えられる）を続ける。The channel to which we send alerts can be changed. とも書ける。"
    mistake_ja: "send のすぐ後ろに to を置き、we send to alerts と組みやすい。alerts は send の「何を」で、to の相手は前の The channel。to は alerts の後ろ、説明の最後に置く。"
---

## 説明の中に何が欠けているかで、使う語が決まる

::example{#region-you-selected}

::example{#region-where-data}

| 説明 | 欠けているもの・使う語 |
| --- | --- |
| `you selected` | 「何を」（リージョンを選んだ）→ `which` / `that`、または省く |
| `where your data is stored` | 無い（データがそこに保存される）→ `where` |

同じ `The region` でも、説明の中の動詞で使う語が変わる。`select` は「何を」が要る動詞なので、前の `The region` が「何を」に入る。`is stored` は「何を」を取らず、欠けているのは「どこに」だけ。

## 前置詞が残っていたら、その相手を前に探す

::example{#version-you-are-upgrading-to}

`upgrade to the version`（そのバージョンに上げる）の `to` が、説明の最後に残っている。

## 説明の中に、もう 1 つの説明があるとき

::example{#keys-issued-before}

`that were issued before the date`（その日より前に発行された）が `Keys` を説明し、その中の `the date` に `on which the policy changed`（方針が変わった）がかかる。`on which` を戻すと `the policy changed on the date`。11-1 の `when` を使った `the date when the policy changed` と同じ意味で、かための文書では `on which` を使うことが多い。外側の説明は本体の動詞 `must be rotated` の手前で終わり、くくると `Keys must be rotated.` が残る。

## 手順のおさらい

1. 名詞の後ろの `where` / `when` / 前置詞 + `which` / `which` / `that`、または「名詞 + 主語 + 動詞」を見つける
2. 説明の中に何が欠けているかを見る。主語か「何を」なら `which` / `that`（第 10 章）、何も欠けていなければ `where` / `when` か前置詞 + `which`（欠けが無く、すぐ後ろの名詞が前の名詞の持ち物なら `whose`。10-2）、前置詞の相手なら前置詞が後ろに残る
3. 前置詞 + `which` と、後ろに残った前置詞は、前の名詞を前置詞の後ろに戻して読む
4. 説明を本体の動詞の手前まで（本体の動詞より後ろの名詞の説明なら、多くは文の終わりまで）くくり、本体の動詞を探す
