---
key: time-and-reason.practice
title: 練習：時か理由か目的かを、後ろの形と本体で決める
summary: when / while / because / so that / since / as が 1 つの説明に並んでも、つなぐ語の後ろが名詞か、-ing・過去分詞か、主語 + 動詞かと、本体の時制を見れば、時・理由・目的・結果のどれかが決まる。
kind: practice
minutes: 10
status: published
examples:
  - id: offline-while-as-soon-as
    source: docs
    context_ja: オフラインのときの動きの説明
    en: "The app keeps your changes [[while you are offline]] and sends them [[as soon as]] the connection is back."
    ja: "オフラインの間、アプリは変更をためておき、接続が戻るとすぐに送る。"
  - id: flag-since-so
    source: changelog
    en: "This flag has been on by default [[since]] v5, [[so]] you can remove it from your config."
    ja: "このフラグは v5 から既定で有効になっているので、設定から消してよい。"
  - id: lock-since-while
    source: docs
    context_ja: ワーカーの起動の説明
    en: "[[Since]] the worker holds a lock [[while]] it runs, start only one instance."
    ja: "ワーカーは動いている間ロックを持つので、1 つだけ起動してください。"
  - id: timeout-so-that
    source: code_comment
    context_ja: 設定のファイル
    code: "// Keep the timeout short so that a slow service does not block the queue.\nconst TIMEOUT_MS = 2000"
    en: "Keep the timeout short [[so that]] a slow service does not block the queue."
    ja: "遅いサービスがキューを止めないように、タイムアウトを短くしておく。"
  - id: as-cached-restart
    source: code_review
    context_ja: PR のレビューのコメント
    en: "[[As]] this value is cached, changes will not show up until the next restart."
    ja: "この値はキャッシュされるので、変更は次に再起動するまで反映されない。"
exercises:
  - key: rate-limited-since
    type: choice
    source: api_reference
    context_ja: エンドポイントの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Since this endpoint is rate-limited, add a short delay between requests."
    choices:
      - "このエンドポイントに回数の制限が付いてから、リクエストの間に短い待ち時間を入れるようになった"
      - "このエンドポイントに回数の制限が付くように、リクエストの間に短い待ち時間を入れる"
      - "リクエストの間に短い待ち時間を入れたので、このエンドポイントに回数の制限が付いた"
      - "このエンドポイントには回数の制限があるので、リクエストの間に短い待ち時間を入れる"
    answer: 3
    hint_ja: "「手順：つなぐ語を見たら、後ろと本体を見る」の 3 のとおり、本体の時制を確かめてから since の意味を決める。"
    explanation_ja: "本体は命令の add a short delay between requests（リクエストの間に短い待ち時間を入れて）で、現在完了ではない。since の後ろの this endpoint is rate-limited（回数の制限がある）は今の事実で、待ち時間を入れる理由。「制限が付いてから…入れるようになった」は、since を時と読んだもの（時と読むのは、後ろが時点の名詞か、本体が現在完了で後ろが過去形の文のとき）。「制限が付くように」は、since を so that（目的）と読んだもの。「入れたので、制限が付いた」は、理由と結果を入れ替えたもの。"
    mistake_ja: "since を「〜してから」と覚えていると、制限が付いた時点の話と読みやすい。since の後ろが文で、本体が命令や現在形なら、since は理由。"
  - key: plans-while-contrast
    type: choice
    source: docs
    context_ja: 料金のページ
    prompt_ja: "この文の While の意味として正しいものはどれですか。"
    sentence: "While the free plan keeps logs for 7 days, the paid plan keeps them for a year."
    choices:
      - "無料のプランがログを 7 日残している間に"
      - "無料のプランはログを 7 日残すが、一方で"
      - "無料のプランがログを 7 日残すので"
      - "無料のプランがログを 7 日残すように"
    answer: 1
    hint_ja: "「つなぐ語の物差し」の表の While の行（16-1 の「気をつけること」）で、時でない while の見分け方を確かめる。while の前後で主語が入れ替わり、同じ種類の中身を比べているか。"
    explanation_ja: "While の前後で、主語の the free plan と the paid plan が入れ替わり、同じ keeps で 7 日と 1 年を比べている。時の前後も理由も無いので、while は「〜だが一方で」（対比）。「残している間に」は、while を時と読んだもの。無料のプランが 7 日残している間に、有料のプランが 1 年残す、では意味が通らない。「残すので」は、while を理由と読んだもの。「残すように」は、while を目的と読んだもの。"
    mistake_ja: "while を「〜の間」と覚えていると、時と読みやすい。2 つのものを並べて、同じ動詞で違う中身を比べていたら、対比の while。"
  - key: log-so-that
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「後で原因を調べられるように、失敗したリクエストをログに残してください。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "Please log failed requests ____ that we can investigate them later."
    accepted: ["so", "such"]
    hint_ja: "「つなぐ語の物差し」の表で、「〜になるように」（目的）を書く形を探す。空所の後ろに that と、主語 + 動詞（we can investigate）が続くことも手がかり。"
    explanation_ja: "後で原因を調べられることは、ログに残す目的。目的を that + 主語 + 動詞 で書くのは so that（〜するように）。we can investigate them later（後で調べられる）は、ログに残した後にできるようになること。such that も同じ意味で使える（硬い書き方）。"
    mistake_ja: "「〜するように」を to で書こうとして、空所の後ろの that と合わなくなりやすい。that + 主語 + 動詞 が続くなら、so that。"
  - key: warnings-since-fixed
    type: reorder
    source: issue
    context_ja: 不具合の報告への返事
    prompt_ja: "「設定を直してから、警告は 1 つも出ていない。」という意味になるように並べ替えてください。"
    tokens: ["fixed", "appeared", "since", "No", "the", "have", "we", "warnings", "config."]
    answers:
      - ["No", "warnings", "have", "appeared", "since", "we", "fixed", "the", "config."]
    hint_ja: "「つなぐ語の物差し」の表の since の行で、本体を現在完了にし、始まった時点を since + 過去形の文 で後ろに付ける。大文字で始まる語とピリオドの付いた語も手がかり。"
    explanation_ja: "本体は No warnings have appeared（警告は 1 つも出ていない）で、現在完了。警告が出ない状態が始まった時点を、since we fixed the config（設定を直してから）で後ろに付ける。本体が現在完了で、since の後ろが過去形の文なので、since は時（〜して以来）。"
    mistake_ja: "日本語の「〜してから」が文の頭にあるので、since のかたまりを先に置きたくなる。大文字で始まるのは No だけなので、本体から始め、since のかたまりを後ろに付ける。"
  - key: id-two-as
    type: choice
    source: api_reference
    context_ja: 引数の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Pass the ID as a string, as described in the API reference."
    choices:
      - "ID は文字列なので、API リファレンスで説明したように渡してください"
      - "ID を文字列として渡してください。API リファレンスで説明しているので"
      - "API リファレンスで説明しているように、ID を文字列として渡してください"
      - "ID を文字列として渡すにつれて、API リファレンスの説明も変わる"
    answer: 2
    hint_ja: "「手順：つなぐ語を見たら、後ろと本体を見る」の 1 のとおり、2 つの as の後ろが、それぞれ名詞か、過去分詞か、主語 + 動詞かを見て、「つなぐ語の物差し」の表の as の行に当てはめる。"
    explanation_ja: "as a string の as は、後ろが名詞の a string だけなので「〜として」（ID を文字列として渡す）。as described の as は、後ろが過去分詞の described なので「〜のように」（as it is described の it is を省いた形）。「ID は文字列なので」は、as a string の as を理由と読んだもの。後ろに動詞が無いので、理由にはならない。「説明しているので」は、as described の as を理由と読んだもの。「渡すにつれて」は、as を時と読んだもの。"
    mistake_ja: "as の意味を 1 つに決めて、2 つの as を同じに読みやすい。as の後ろが名詞か、過去分詞か、主語 + 動詞かを、1 つずつ確かめる。"
---

## つなぐ語の物差し

| 書かれている形 | 読み方 |
| --- | --- |
| `A when B` | B の時・B の場合に A |
| `A while B` | B が続いている間に A |
| `While A, B`（2 つを比べる） | A だが、一方で B（対比） |
| `A as soon as B` | B が済んだらすぐに A |
| `A because B` | B なので A（理由） |
| `A so that B` | B になるように A（目的） |
| `A, so B` | A なので B（結果） |
| `since` + 時点の名詞 | 〜から（時） |
| `A since B`（A が現在完了、B が過去形の文） | B して以来 A（時） |
| `A since B`（上の 2 つでない） | B なので A（理由） |
| `A as B`（A と B が一緒に変わっていく） | B につれて A（時） |
| `A as B`（B が A の前提の事実） | B なので A（理由） |
| `as` + 名詞 / `as` + 過去分詞 | 〜として / 〜のように |

## 手順：つなぐ語を見たら、後ろと本体を見る

1. つなぐ語の後ろが、名詞か、-ing・過去分詞か、主語 + 動詞かを見る（`since v5`・`while uploading`・`as described`・`because the tests failed`）
2. 後ろが -ing・過去分詞なら、省かれた主語と be 動詞を補う（16-1・16-3）
3. since と as は、本体の時制と中身で、時か理由かを決める（16-3）
4. so は、後ろに that が付くか、カンマの後ろかで、目的か結果かを決める（16-2）

::example{#offline-while-as-soon-as}

while は「オフラインの間ずっと」ためておくこと、as soon as は「戻ったらすぐ」送ること。

::example{#flag-since-so}

since の後ろは時点の v5 なので、時（v5 から）。カンマの後ろの so は、「既定で有効になっている」ことから言える結果（設定から消してよい）。

::example{#lock-since-while}

本体は命令の `start only one instance` で、現在完了ではないので、since は理由。while は理由の中の時で、ワーカーがロックを持っているのは動いている間。

::example{#timeout-so-that}

so that の後ろの `a slow service does not block the queue` は、タイムアウトを短くする目的。

::example{#as-cached-restart}

as の後ろの `this value is cached` は、本体（次の再起動まで反映されない）の前提になる事実なので、理由。
