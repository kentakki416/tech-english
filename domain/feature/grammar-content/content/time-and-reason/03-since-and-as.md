---
key: time-and-reason.since-and-as
title: since と as ── 時か理由かを、後ろの形と本体の時制で決める
summary: since は「〜から・〜して以来」（時）と「〜なので」（理由）、as は「〜につれて」（時）と「〜なので」（理由）の 2 つの意味を持つ。後ろが時点の名詞か文か、本体が現在完了か、後ろの文と本体が一緒に変わっていくかで決める。as の後ろが名詞なら「〜として」、過去分詞なら「〜のように」。
kind: read
minutes: 10
status: published
examples:
  - id: slow-since-upgrade
    source: issue
    context_ja: 不具合の報告
    en: "The build has been slow [[since we upgraded the compiler]]."
    ja: "コンパイラーの版を上げてから、ビルドが遅くなっている。"
  - id: since-read-only
    source: api_reference
    context_ja: API キーの説明
    en: "[[Since this key is read-only]], it cannot be used to create or delete resources."
    ja: "このキーは読み取り専用なので、リソースを作ったり消したりするのには使えない。"
  - id: as-deprecated
    source: api_reference
    context_ja: オプションの説明
    en: "[[As this option is deprecated]], it will be removed in the next major version."
    ja: "このオプションは非推奨なので、次のメジャーバージョンで消される。"
  - id: as-table-grows
    source: docs
    context_ja: 性能の説明
    en: "[[As the table grows]], queries without an index become slower."
    ja: "テーブルが大きくなるにつれて、インデックスの無いクエリは遅くなる。"
  - id: as-described-webhook
    source: docs
    context_ja: 連携の手順
    en: "Configure the webhook [[as described in the previous section]]."
    ja: "前の節で説明したように、webhook を設定してください。"
figures:
  - id: slow-since-structure
    kind: sentence_diagram
    sentence: "The build has been slow since we upgraded the compiler."
    segments:
      - { text: "The build", role: subject, label_ja: "主語" }
      - { text: "has been", role: verb, label_ja: "動詞（現在完了）" }
      - { text: "slow", role: complement, label_ja: "今も遅い" }
      - { text: "since", role: connector, label_ja: "〜して以来" }
      - { text: "we upgraded the compiler", role: modifier, label_ja: "始まった時点（過去形）" }
    caption_ja: "本体が現在完了で、since の後ろが過去形の文なら、since は時。過去形の出来事が起きた時点から今まで、本体の状態が続いている。"
exercises:
  - key: which-since-reason
    type: choice
    source: docs
    context_ja: アップロードの説明
    prompt_ja: "この文の since と同じ意味で since を使っている文はどれですか。"
    sentence: "Since the file is large, the upload may take a few minutes."
    choices:
      - "This flag has been available since version 2.1."
      - "Since the API is public, do not put secrets in the response."
      - "The API has returned errors since the database went down."
      - "Since the last deploy, memory usage has kept rising."
    answer: 1
    hint_ja: "「since の 2 つの意味」の表で、まず問いの文の since の意味を決める。次に選択肢ごとに、since の後ろが名詞か文か、本体が現在完了かを確かめる。"
    explanation_ja: "問いの文の本体は may take（助動詞）で現在完了ではなく、since の後ろの the file is large（ファイルが大きい）は、時間がかかる理由。同じ理由の since は「Since the API is public, do not put secrets in the response.」（API は公開されているので、レスポンスに秘密の値を入れない）で、本体は命令。「since version 2.1」と「Since the last deploy」は、後ろが時点の名詞なので時（〜から）。「since the database went down」は、本体が現在完了（has returned）で、後ろが過去形の文なので時（〜して以来）。"
    mistake_ja: "Since で始まる文は、どれも同じ形に見える。後ろが名詞だけなら時。後ろが文なら、本体が現在完了で後ろが過去形の文かどうかで、時か理由かを決める。"
  - key: connections-as-increases
    type: choice
    source: docs
    context_ja: 接続の数の説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "As the number of open connections increases, each request takes longer."
    choices:
      - "開いている接続が増えるにつれて、1 つ 1 つのリクエストに時間がかかるようになる"
      - "1 つ 1 つのリクエストに時間がかかるので、開いている接続が増える"
      - "開いている接続が増えるように、1 つ 1 つのリクエストに時間をかける"
      - "開いている接続の数と同じだけ、1 つ 1 つのリクエストに時間がかかる"
    answer: 0
    hint_ja: "「as の 2 つの意味」の表で、as の後ろの文と本体が、どちらも変わっていくことを書いているかを確かめる。"
    explanation_ja: "as の後ろの the number of open connections increases（開いている接続の数が増える）も、本体の each request takes longer（1 つ 1 つのリクエストに、より長くかかる）も変わっていくことを書いているので、as は「〜につれて」。「時間がかかるので、接続が増える」は、as を理由と読み、さらに理由と結果を入れ替えたもの。「増えるように」は、as を so that（目的）と読んだもの。「同じだけ」は、as を as ... as（〜と同じだけ）と読んだもの。"
    mistake_ja: "as を見て「〜なので」と決めやすい。後ろの文と本体に increases・longer のような変わっていくことを表す語があれば、「〜につれて」と読む。"
  - key: dashboard-since
    type: fill_blank
    source: chat
    context_ja: チャットでの報告
    prompt_ja: "「昨夜マイグレーションを流してから、ダッシュボードがずっと空のままです。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The dashboard has been empty ____ we ran the migration last night."
    accepted: ["since"]
    hint_ja: "「since の 2 つの意味」の表で、本体が現在完了、後ろが過去形の文のときの読み方を確かめる。"
    explanation_ja: "本体の has been empty（空のままになっている）は現在完了で、空の状態が今も続いている。その始まりの時点を、過去形の文 we ran the migration last night（昨夜マイグレーションを流した）で書くのは since（〜して以来）。after は「〜した後で」で、現在完了の本体と組み合わせて「その時から今まで」を表すことはふつうしない。"
    mistake_ja: "日本語の「〜してから」につられて after を入れやすい。現在完了の本体に「いつから」を付けるときは since を使う。"
  - key: as-shown-default
    type: reorder
    source: docs
    context_ja: 設定の説明
    prompt_ja: "「下の表に示すように、既定の値は 30 秒です。」という意味になるように並べ替えてください。"
    tokens: ["the", "shown", "is", "default", "table", "30", "As", "below,", "in", "seconds.", "the"]
    answers:
      - ["As", "shown", "in", "the", "table", "below,", "the", "default", "is", "30", "seconds."]
      - ["As", "shown", "below,", "the", "default", "in", "the", "table", "is", "30", "seconds."]
    hint_ja: "「as の後ろが文でないとき」の表で、as + 過去分詞 の形を確かめる。大文字で始まる語から始め、カンマの付いた語で区切ってから本体を組む。"
    explanation_ja: "As shown in the table below,（下の表に示すように）は As it is shown ... の it is を省いた形で、as + 過去分詞 は「〜のように」。本体は the default is 30 seconds（既定の値は 30 秒）。As shown below, the default in the table is 30 seconds.（下に示すように、表の既定の値は 30 秒）も、as + 過去分詞 の同じ形なので正解にする。"
    mistake_ja: "As を見て「〜なので」と読み、As の後ろに主語と動詞を探しやすい。As のすぐ後ろが過去分詞なら、「〜のように」と読む。"
---

## since の 2 つの意味

since には、「〜から・〜して以来」（時）と「〜なので」（理由）の 2 つの意味がある。since の後ろの形と、本体の時制で見分ける。

| 見る所 | since の読み方 |
| --- | --- |
| 後ろが時点の名詞（`since v4.0`） | 〜から（時） |
| 本体が現在完了、後ろが過去形の文 | 〜して以来（時） |
| 上の 2 つでない（後ろが今の事実、本体が命令など） | 〜なので（理由） |

後ろが時点の名詞なら時で、6-2 の `This method has been deprecated since v4.0.`（v4.0 から非推奨になっている）の形。後ろが文のときは、本体の時制を見る。

::figure{#slow-since-structure}

::example{#slow-since-upgrade}

本体の `has been slow` は現在完了で、遅い状態が今も続いている。since の後ろの `we upgraded` は過去形で、遅くなり始めた時点を書く。時の since を使う文では、本体を現在完了（`has been slow`・`has grown`）にし、`is slow`・`is growing` のような現在形・現在進行形にはしない。

::example{#since-read-only}

本体は `cannot be used`（使えない）で、現在完了ではない。since の後ろの `this key is read-only` は今の事実で、使えない理由。理由の since は、読む人も知っている・当然の理由を、文の頭に置くことが多い。本体が現在完了でも、後ろが今の事実（現在形の文）なら理由で、`Since this is a preview release, we have not published the docs yet.`（プレビュー版なので、文書はまだ公開していない）のように読む。

:::note{tone="pitfall"}
時の since を理由と読むと、原因を決めつけることになる。`Errors have increased since the cache was disabled.` は「キャッシュを無効にしてから、エラーが増えている」で、書かれているのは時の前後だけ。「無効にしたので増えた」とは言っていない。本体が現在完了で、後ろが過去形の文なら、まず時と読む。
:::

## as の 2 つの意味

as の後ろに主語 + 動詞が続くときは、多くは「〜なので」（理由）か、「〜につれて」（時）。理由の as は、since と同じく、知っている理由を文の頭に置くことが多い。ただし、`As you can see`（見てのとおり）・`as we discussed`（話し合ったとおり）のように、見る・言うことを表す動詞が続くときは「〜のように」で、下の「as の後ろが文でないとき」の as + 過去分詞 と同じ読み方になる。

::example{#as-deprecated}

::example{#as-table-grows}

後ろの文と本体の両方が、変わっていくこと（`grows`・`become slower`）を書いていたら「〜につれて」。テーブルが大きくなるのに合わせて、クエリも遅くなっていく。

| 見る所 | as の読み方 |
| --- | --- |
| 後ろの文と本体が、一緒に変わっていく | 〜につれて（時） |
| 後ろの文が、本体の前提になる事実 | 〜なので（理由） |

## as の後ろが文でないとき

| 書かれている形 | 読み方 |
| --- | --- |
| `as` + 名詞（`as a string`） | 〜として |
| `as` + 過去分詞（`as described`） | 〜のように |

3-1 の `Accepts an optional options object as the second argument.`（2 つめの引数として）と、6-3 の `is known as ~`（〜として知られる）は、as + 名詞。as + 過去分詞 は、15-3 の省いた条件と同じく it is を補って読む（`as it is described`：説明されているように）。`as shown below`（下に示すように）・`as expected`（期待どおり）も同じ形。

::example{#as-described-webhook}
