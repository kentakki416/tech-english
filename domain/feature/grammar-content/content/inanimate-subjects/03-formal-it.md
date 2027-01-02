---
key: inanimate-subjects.formal-it
title: It is ... to / that ── 形だけの it は、後ろの中身から訳す
summary: It is recommended that ...・It is possible to ...・It takes ... to ... の It は、後ろの to・that のかたまりの代わりに先に置いた形だけの語のことが多い。前を指す It とは、前の名詞とかたまりを入れて比べて見分ける（19-1）。形だけの It なら、日本語では It を訳さず、後ろのかたまりから「〜することは」「〜するのに」と読み、「〜するとよい」「〜できる」「〜かかる」と言い直す。It seems that ... は「〜らしい」、It turns out that ... は「〜と分かった」。make it easy to ... の it も、後ろの to のかたまりの代わり。
kind: read
minutes: 10
status: published
examples:
  - id: recommended-rotate-keys
    source: docs
    context_ja: デプロイの鍵の扱いの説明
    en: "[[It is recommended that]] you rotate the deploy key when someone leaves the team."
    ja: "チームから人が抜けたら、デプロイの鍵を入れ替えることを勧める。"
  - id: possible-without-database
    source: docs
    context_ja: テストの流し方の説明
    en: "[[It is possible to]] run the unit tests without a database."
    ja: "ユニットテストは、データベースが無くても流せる。"
  - id: takes-to-build-image
    source: docs
    context_ja: 開発の環境の用意の説明
    en: "[[It takes]] about 15 minutes [[to]] build the image for the first time."
    ja: "初めてイメージをビルドするときは、15 分ほどかかる。"
  - id: seems-ran-out-of-memory
    source: issue
    context_ja: 不具合の調べの途中の報告
    en: "[[It seems that]] the worker ran out of memory while processing large files."
    ja: "大きなファイルを処理している間に、ワーカーのメモリが足りなくなったらしい。"
  - id: profile-makes-it-easy
    source: changelog
    context_ja: リリースノートの「新しい機能」の項目
    en: "The new `--profile` option [[makes it easy to]] switch between accounts."
    ja: "新しい `--profile` オプションで、アカウントを簡単に切り替えられる。"
figures:
  - id: recommended-structure
    kind: sentence_diagram
    sentence: "It is recommended that you rotate the deploy key when someone leaves the team."
    segments:
      - { text: "It", role: subject, label_ja: "形だけの主語（中身は後ろ）" }
      - { text: "is recommended", role: verb, label_ja: "勧められる" }
      - { text: "that", role: connector, label_ja: "〜ということ（中身の始まり）" }
      - { text: "you rotate the deploy key when someone leaves the team", role: subject, label_ja: "It の中身（人が抜けたら、デプロイの鍵を入れ替えること）" }
    caption_ja: "It は、後ろの that のかたまりの代わりに先に置いた語。日本語では It を訳さず、中身の「人が抜けたら、デプロイの鍵を入れ替えること」から読み、最後に is recommended を「勧める」と言う。"
exercises:
  - key: not-necessary-restart
    type: choice
    source: docs
    context_ja: 設定の変え方の説明
    prompt_ja: "2 つめの文の意味として正しいものはどれですか。"
    sentence: "The cache is rebuilt automatically when the config changes. It is not necessary to restart the server."
    choices:
      - "サーバーを再起動してはいけない"
      - "キャッシュは、サーバーを再起動するのには要らない"
      - "サーバーを再起動しなくてよい"
      - "サーバーを再起動しないと、設定が入らない"
    answer: 2
    hint_ja: "この節の「It の中身は後ろにある」の手順と表と、19-1 の「気をつけること」を見直す。"
    explanation_ja: "It の所に、前の文の the cache を入れると「キャッシュは、サーバーを再起動するのに必要ではない」となり、前の文とつながらない。後ろの to restart the server（サーバーを再起動すること）を入れると「サーバーを再起動することは、必要ではない」と通るので、It は形だけの語（19-1）。日本語では「サーバーを再起動しなくてよい」と読む。設定が変わるとキャッシュは自動で作り直されるので、再起動は要らない。「再起動してはいけない」は、not necessary（要らない）を must not（してはいけない。5-2）と読み、強さを取り違えたもの。再起動しても困らない。「キャッシュは、…要らない」は、It を前の文の the cache と読んだもの。「再起動しないと、設定が入らない」は、not を読み落とし、再起動が要ると読んだもの。"
    mistake_ja: "It を見ると前の文に戻り、the cache を入れたくなる。前の名詞と、後ろの to のかたまりの両方を入れて比べ、前の名詞では通らず、かたまりなら通るときが、形だけの It。not necessary は「しなくてよい」で、「してはいけない」ほど強くない。"
  - key: common-for-first-request
    type: fill_blank
    source: docs
    context_ja: デプロイの後の動きの説明
    prompt_ja: "「デプロイの後の最初のリクエストが遅いのは、よくあることだ。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "It is common ____ the first request after a deploy to be slow."
    accepted: ["for"]
    hint_ja: "この節の「It の中身は後ろにある」の表を見直す。"
    explanation_ja: "It is + 形容詞 + for X + to ... で「X が〜するのは…だ」。for の後ろの X（the first request after a deploy）が、to の後ろの be slow（遅い）の主語に当たる。It は、後ろの for ... to be slow（最初のリクエストが遅いこと）の代わりの形だけの語。of を入れると、It is common of ... の形になり、common の後ろで「〜が」を言う形にならない（of は careless・kind のように人の性質を言う語と組む）。that を入れると、後ろに主語 + 動詞（the first request is slow）が要り、to be slow と合わない。"
    mistake_ja: "日本語の「〜の」につられて、of を入れやすい。to の前で、to の動作をする側を言うのは for。"
  - key: script-makes-it-possible
    type: reorder
    source: docs
    context_ja: バックアップの手引き
    prompt_ja: "「このスクリプトで、バックアップから 1 つのテーブルだけを戻せる。」という意味になるように並べ替えてください。"
    tokens: ["possible", "This", "a", "restore", "it", "from", "makes", "single", "to", "backup.", "script", "table", "a"]
    answers:
      - ["This", "script", "makes", "it", "possible", "to", "restore", "a", "single", "table", "from", "a", "backup."]
    hint_ja: "この節の「make it + 形容詞 + to」の見出しを見直す。"
    explanation_ja: "主語は This script で、make it possible to ... で「〜できるようにする」。it は、後ろの to restore a single table from a backup（バックアップから 1 つのテーブルを戻すこと）の代わりに make の後ろに置いた形だけの語。make + X + 形容詞（23-1）の X が to のかたまりのときは、長さに関わらず it を先に置き、かたまりを後ろに回す。This script makes it possible to restore a table from a single backup.（1 つのバックアップからテーブルを戻す）も語からは組めるが、和文の「1 つのテーブルだけを戻せる」と合わない。"
    mistake_ja: "和文の「〜を戻せる」につられて、make の後ろに restore を続けたくなる。make の後ろには、先に形だけの it と possible を置き、戻すことは to のかたまりにして後ろに回す。"
  - key: turns-out-never-scheduled
    type: choice
    source: issue
    context_ja: 不具合の報告への返事
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "It turns out that the job was never scheduled in production."
    choices:
      - "本番では、そのジョブは一度もスケジュールされていなかったのかもしれない"
      - "調べてみると、そのジョブは本番で一度もスケジュールされていなかったと分かった"
      - "そのジョブは、この先、本番で一度もスケジュールされないことになる"
      - "本番でそのジョブがスケジュールされないように、設定を変えた"
    answer: 1
    hint_ja: "この節の「It seems that ... / It turns out that ...」の表を見直す。"
    explanation_ja: "It turns out (that) ... は「〜と分かった・実は〜だった」。不具合の報告への返事で、調べた流れがあるので、「調べてみると、〜と分かった」と読むと自然。It は、後ろの that のかたまりの代わりの形だけの語で、that の後ろの was never scheduled（一度もスケジュールされていなかった）が、分かったこと。「かもしれない」は、turns out を seems（〜らしい）のような見立てと読んだもの。turns out は、確かめて分かったことを言う。「この先、…ことになる」は、turn out を「（これから）〜になる」と読み、that の後ろの過去形の was を読み落としたもの。「スケジュールされないように、設定を変えた」は、turn out を turn off（止める）のような操作と読んだもの。"
    mistake_ja: "It seems that ... と同じ形なので、「〜らしい」と弱めて読みやすい。turns out は、確かめて分かったことを言い、見立てより確か。"
  - key: blamed-logs-cleft-backup
    type: choice
    source: issue
    context_ja: 障害の振り返り
    prompt_ja: "2 つめの文の意味として正しいものはどれですか。"
    sentence: "We first blamed the logs. It was the nightly backup job that filled up the disk."
    choices:
      - "ログも夜のバックアップのジョブも、ディスクをいっぱいにしていた"
      - "ログがディスクをいっぱいにしたのは、夜のバックアップのジョブが動いた後だった"
      - "ディスクがいっぱいになったせいで、夜のバックアップのジョブが止まった"
      - "ディスクをいっぱいにしたのは、ログではなく、夜のバックアップのジョブだった"
    answer: 3
    hint_ja: "この節の最後の「気をつけること」を見直す。"
    explanation_ja: "It was と that を外すと The nightly backup job filled up the disk. と、元の文と同じことを言う文が残るので、It was ... that は、間の the nightly backup job（夜のバックアップのジョブ）を強める形。前の文で、初めはログを疑った（blamed the logs）と言っているので、「ディスクをいっぱいにしたのは、ログではなく、夜のバックアップのジョブだった」と読む。「ログも…ジョブも」は、強める形を読み落とし、前の文の疑いもそのまま残したもの。強めているのは、疑いが外れて、本当の原因がバックアップのジョブだったこと。「ジョブが動いた後だった」は、It was ... that を、時を強める形と読んだもの。間にあるのは時を言う語句ではなく、ジョブの名前。「ディスクがいっぱいになったせいで、…止まった」は、filled up の向きを逆にしたもの。ディスクをいっぱいにしたのがジョブ。"
    mistake_ja: "It was を見て、It を前の文の the logs と読み、that を後ろの説明と読みやすい。It was と that を外しても同じことを言う文が残れば、間の語句を強める形のことが多く、「〜したのは、…だった」と読む。"
---

## It の中身は後ろにある

19-1 の「気をつけること」で、`It is recommended to run the migration at night.` の It が、後ろの to のかたまりの代わりに置いた形だけの語で、前の文を指さないことを読んだ。英語は、長い to・that のかたまりを主語の位置に置かずに、It を先に置いて、かたまりを後ろに回すことが多い。日本語では It を訳さず、後ろのかたまりから読む。

1. It の所に、前の文の名詞と、後ろの to・that のかたまり（〜すること）の両方を入れて比べる（19-1）。前の名詞では通らず、かたまりなら通るときが、形だけの It。前の名詞で通るなら、It はその名詞を指す
2. 日本語では、かたまりを「〜することは」「〜するのに」から読み、最後に It is の後ろの語（recommended・possible・important）を言う
3. 「〜することが推奨される」「〜することは可能だ」より、「〜することを勧める（〜するとよい）」「〜できる」と言い直すと、自然なことが多い

::figure{#recommended-structure}

::example{#recommended-rotate-keys}

recommended（勧められる）は「そうするとよい」で、must（しなければならない。5-2）ほど強くない。日本語にするときも「〜しなければならない」にせず、勧める強さを残す。

::example{#possible-without-database}

「ユニットテストをデータベース無しで流すことは、可能だ」でも意味は同じ。to のかたまりの中の「何を」（the unit tests）を「〜は」と前に出して、「ユニットテストは、〜でも流せる」と言うと読みやすい。

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `It is recommended that / to ...` | 〜することを勧める・〜するとよい |
| `It is possible to ...` | 〜できる（起きてほしくないことなら、〜することがある） |
| `It is important that / to ...` | 〜することが大事だ |
| `It is not necessary to ...` | 〜しなくてよい |
| `It is` + 形容詞 + `for X to ...` | X が〜するのは…だ（for の後ろが、to の動作をする側） |

possible の後ろの to の動作が、読む人のしたいこと（できるとうれしいこと）なら「〜できる」。起きてほしくないことなら、for の後ろが物でも（`It is possible for a request to time out.`）、for が無くても（`It is possible to lose data if you stop the migration halfway.`：途中で止めると、データを失うことがある）、「〜することがある（起きうる）」と読むことが多い。

:::note{tone="tip"}
`It is recommended that the key be rotated ...` のように、recommended・required・important の後ろの that のかたまりの動詞が、原形（be・use）のことがある。should を付けた形（`that the key should be rotated`）や、ふつうの現在形（`that the key is rotated`・`that each user rotates the key`。原形の be・rotate と見比べると、is・rotates が現在形）で書くこともあり、意味は変わらない。どの形でも、recommended なら「〜するとよい」、required なら「〜しなければならない」、important なら「〜することが大事だ」と、形容詞の意味で読む。
:::

## It takes + 時間 + to ...

::example{#takes-to-build-image}

It の中身は、to build the image for the first time（初めてイメージをビルドすること）。日本語では「〜するのに（するときは）、15 分かかる」。13-1 の `Running the full test suite takes about ten minutes.` と同じことを、It を先に置いて言う形。ただ、`The first build downloads every dependency. It takes a while to finish.` のように、It が前の名詞（the first build）を指すこともあるので、手順 1 のとおり比べる。`It took the team an hour to roll back.` のように、takes（took）の後ろに人を入れると、「（チームが）ロールバックするのに、1 時間かかった」と、誰が〜するのにかかったかを言う。

## It seems that ... / It turns out that ...

`It seems that` + 文・`It turns out that` + 文（that は省かれることもある）の It も、前の文の何かを指さない形だけの語。ただ、この形は、It の所にかたまりを入れて比べるのではなく、`It seems that` を 1 つの決まった形として覚え、後ろの文を「〜らしい」「〜と分かった」と読む。It の所に前の名詞とかたまりを入れて比べるのは、`It is` + 形容詞・過去分詞 + to・that や `It takes ... to` のように、後ろのかたまりを It の所に入れられる形のとき。

::example{#seems-ran-out-of-memory}

seems は、書き手が確かめきっていない見立て。日本語でも「メモリが足りなくなった」と言い切らず、「らしい」「ようだ」を残す。

| 書かれている形 | 日本語にするとき |
| --- | --- |
| `It seems (that)` / `It appears (that)` + 文 | 〜らしい・〜のようだ（書き手の見立て） |
| `It turns out (that)` + 文 | 〜と分かった・実は〜だった |
| `It looks like` + 文 | 〜のようだ（チャットに多い） |

turns out は、前に調べた流れがあれば、「調べてみると、〜と分かった」と読むと自然（23-4 の例文）。`It seems to be a DNS issue.` のように、seems の後ろが that のかたまりではなく to be + 名詞のときは、It の中身になるかたまりが後ろに無い。It が前に出てきた不具合を指していることがあるので、19-1 のとおり、前の名詞を入れて確かめる。

## make it + 形容詞 + to ...

it は、文の主語の位置だけでなく、make の後ろにも来る。

::example{#profile-makes-it-easy}

`makes it easy to switch` の it は、後ろの to switch between accounts（アカウントを切り替えること）の代わり。23-1 の make + X + 形容詞 で、X が to のかたまりのときに、長さに関わらず it を先に置く形（`make to switch easy` とは言わない）。「新しいオプションは、アカウントを切り替えることを簡単にする」より、オプションを「〜で」にして、「〜で、簡単に切り替えられる」と読む。

:::note{tone="pitfall"}
`It was the retry logic that caused the outage.` のように、It is / was と that を外しても `The retry logic caused the outage.` と、元の文と同じことを言う文が残るときは、間の語句（the retry logic）を強める形のことが多い。「障害の原因は、やり直しの処理だった」と、強めた語句を最後に言うと自然。強めるのは名詞のほか、`It was after the deploy that errors began.`（エラーが出始めたのは、デプロイの後だった）のように、時を言う語句のこともある。`It is this value that you need to change.`（変える必要があるのは、この値だ）のように、強める語句が動詞の「何を」に当たるときは、外しただけでは文が残らず、語句を動詞の後ろに戻すと元の文になる（`You need to change this value.`）。`It is important that clients check the logs.` は、外すと `Important clients check the logs.`（大事な客がログを確かめる）と文の形は残るが、important が clients を説明する別の意味になり、元の「客がログを確かめることが大事だ」と合わない。It is の後ろが important・possible のような形容詞で、that・to のかたまりが続くなら、強める形ではなく、この節の初めの形。前を指すかは、手順 1 のとおり前の名詞とかたまりを入れて比べる（`It is likely to time out.` のように前の名詞で通れば、前を指す。19-1）。
:::
