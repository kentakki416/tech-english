---
key: comparison-and-quantity.comparatives
title: 比較級と as ... as ── 何と何を比べているか
summary: 比較級（faster・larger・more stable）+ than は「〜より」で、than の後ろが比べる相手。than の後ろは、前と同じ語を省いたり、did・one で受けたりして、短く書くことが多い（than it did in v2・than the old one）。than usual（いつもより）のように、1 語で相手を言う形もある。as + 形容詞 + as は「同じくらい」。not as ... as と less ... than は、後ろの相手のほうが上、と読む。
kind: read
minutes: 10
status: published
examples:
  - id: cache-faster-than-db
    source: docs
    context_ja: キャッシュの設定の説明
    en: "Reads from the cache are [[much faster than]] reads from the database."
    ja: "キャッシュからの読み込みは、データベースからの読み込みよりずっと速い。"
  - id: parser-less-memory
    source: changelog
    en: "The new parser uses [[less memory than]] the old one."
    ja: "新しいパーサーは、古いパーサーより使うメモリが少ない。"
  - id: build-longer-than-usual
    source: chat
    context_ja: ビルドが遅いことへの返事
    en: "The build took [[longer than usual]] because the cache was empty."
    ja: "キャッシュが空だったので、ビルドにいつもより時間がかかった。"
  - id: cli-faster-than-it-did
    source: changelog
    context_ja: v3 のリリースノート
    en: "The CLI now starts [[faster than it did in v2]], especially in large projects."
    ja: "CLI は、v2 のときより速く起動するようになった。大きなプロジェクトでは特に速い。"
  - id: staging-not-as-large
    source: docs
    context_ja: テスト環境の説明
    en: "The staging database is [[not as large as]] the production one, so a query that is fast on staging can be slow in production."
    ja: "ステージングのデータベースは本番のものほど大きくないので、ステージングで速いクエリが、本番では遅いことがある。"
figures:
  - id: faster-than-structure
    kind: sentence_diagram
    sentence: "Reads from the cache are much faster than reads from the database."
    segments:
      - { text: "Reads from the cache", role: subject, label_ja: "主語（比べる一方）" }
      - { text: "are", role: be, label_ja: "be 動詞" }
      - { text: "much faster", role: complement, label_ja: "比較級（どちらが上か）。much は差の大きさ" }
      - { text: "than reads from the database", role: modifier, label_ja: "than + 比べる相手" }
    caption_ja: "主語と than の後ろが、比べる 2 つ。比較級の faster が、どちらが上かを言う。than の後ろも、主語と同じ形（reads from ...）にそろえてある。"
exercises:
  - key: search-faster-fewer-fields
    type: choice
    source: changelog
    context_ja: 新しい検索の API のお知らせ
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The new search endpoint returns results faster than the old one, but it returns fewer fields."
    choices:
      - "古い検索のエンドポイントのほうが速く結果を返すが、返す項目は新しいものより少ない"
      - "新しい検索のエンドポイントは古いものと同じ速さで結果を返すが、返す項目は少ない"
      - "新しい検索のエンドポイントは古いものより速く結果を返すが、返す項目は古いものより少ない"
      - "新しい検索のエンドポイントは古いものより速く結果を返し、返す項目も古いものより多い"
    answer: 2
    hint_ja: "この節の最初の図で比べる 2 つを確かめ、「than の後ろは、省かれた語を戻して読む」の見出しを見直す。"
    explanation_ja: "faster than the old one は「古いものより速く」。主語の The new search endpoint と、than の後ろの the old one（古い検索のエンドポイント。one は前の endpoint を受ける語）を比べていて、新しいほうが速い。but の後ろの fewer fields は、than the old one を省いた形で、返す項目は古いものより少ない。「古い…のほうが速く結果を返す」は、主語と than の後ろを入れ替えて読んだもの。「同じ速さで」は、比較級 + than を as ... as（同じくらい）と読んだもの。「返す項目も古いものより多い」は、fewer（より少ない）を more と読んだもの。but は前と逆向きのことを続ける語で、速くなった代わりに項目が少ない、とつながる。"
    mistake_ja: "主語と than の後ろの、どちらが上かを逆に読みやすい。比較級 + than は「than の後ろの相手より〜」で、速いのは主語の新しいエンドポイントのほう。"
  - key: retry-less-often
    type: fill_blank
    source: code_review
    context_ja: 決済のジョブの PR へのレビューのコメント
    prompt_ja: "「やり直すたびに決済の API を呼ぶので、このジョブは今より少ない頻度でやり直したほうがいい。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "Each retry calls the payment API, so this job should retry ____ often than it does now."
    accepted: ["less"]
    hint_ja: "この節の最初の表を見直す。空所の後ろの often が、名詞か、名詞でないかも見る。"
    explanation_ja: "less often than は「〜より少ない頻度で（〜ほど頻繁でなく）」。less は more の逆で、than の後ろの it does now（今やり直している頻度）より少なく、と言う。it does now の does は、前の動詞 retry を受ける語で、戻すと it retries now。more を入れると「今より頻繁に」で、和文の「少ない頻度で」と逆になる。fewer も「より少ない」だが、後ろに名詞の複数（fewer retries）を取る語で、often の前には置かない。"
    mistake_ja: "「少ない」から fewer を入れやすい。fewer は名詞の複数の前に置く語で、often（頻繁に）のような語を「より少なく」と言うのは less。"
  - key: migration-longer-than-expected
    type: reorder
    source: log
    context_ja: マイグレーションの進み具合の知らせ
    prompt_ja: "「マイグレーションは、見込んでいたよりずっと長くかかっている。」という意味になるように並べ替えてください。"
    tokens: ["longer", "The", "much", "is", "expected.", "migration", "taking", "than"]
    answers:
      - ["The", "migration", "is", "taking", "much", "longer", "than", "expected."]
    hint_ja: "この節の最初の表の much の行と、「than の後ろは、省かれた語を戻して読む」の表を見直す。大文字で始まる語とピリオドの付いた語から、文の頭と終わりを決める。"
    explanation_ja: "主語 The migration の後ろに、is taking（今かかっている）を置く。かかる時間を比べる much longer（ずっと長く）を続け、比べる相手の than expected（見込んでいたより）で終える。than expected は、than usual と同じく、かかると見込んでいた時間を expected の 1 語で言う形。much は longer のすぐ前に置いて、差が大きいことを言う。ピリオドの付いた expected. が文の終わり。"
    mistake_ja: "和文の「ずっと」を、is の後ろや文の終わりに置きやすい。much は比較級の longer のすぐ前に置いて、差の大きさを言う。"
  - key: test-env-not-as-many-users
    type: choice
    source: issue
    context_ja: ページの読み込みが遅いという報告への返事
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The test environment does not have as many users as production, so this page loads faster there."
    choices:
      - "テスト環境は本番よりユーザーが少ないので、このページはテスト環境のほうが速く読み込まれる"
      - "テスト環境は本番と同じくらいユーザーがいるが、このページはテスト環境のほうが速く読み込まれる"
      - "本番はテスト環境よりユーザーが少ないので、このページは本番のほうが速く読み込まれる"
      - "テスト環境は本番よりユーザーが少ないので、このページは本番のほうが速く読み込まれる"
    answer: 0
    hint_ja: "「as ... as は『同じくらい』、not as ... as は『〜ほどではない』」の見出しを見直す。"
    explanation_ja: "does not have as many users as production は「本番ほど多くのユーザーがいない」。not as ... as は、as の後ろの相手（本番）のほうが上、と読む。テスト環境のユーザーは本番より少ない。so の後ろの there（そこでは）は、ユーザーが少ないテスト環境のことで、だから速い、とつながる。「同じくらいユーザーがいる」は、does not を読み落として、as many ... as（同じくらい多く）と読んだもの。「本番はテスト環境よりユーザーが少ないので…」は、not as ... as のどちらが上かを逆にし、there も本番と読んだもの。「テスト環境は本番よりユーザーが少ないので、このページは本番のほうが…」は、ユーザーの数は合っているが、there を、すぐ前の production と読んだもの。ユーザーが多い本番のほうが速い、では so のつながりが通らない。"
    mistake_ja: "does not を読み落として、as many ... as（同じくらい）と読みやすい。not の付いた not as ... as は「〜ほど…ない」で、as の後ろの本番のほうがユーザーが多い。"
---

## 比較級 + than は「〜より」

比較級は、短い形容詞・副詞に -er を付けた形（faster・larger・longer）か、前に more を置いた形（more stable・more often）。good・well は better、bad は worse になる。後ろの than が「〜より」で、**than の後ろが比べる相手**。

::figure{#faster-than-structure}

::example{#cache-faster-than-db}

主語の Reads from the cache と、than の後ろの reads from the database を比べている。much は差が大きいこと。far（ずっと）・slightly（少し）も、比較級の前に置いて差の大きさを言う。

| 書かれている形 | 読み方 |
| --- | --- |
| `faster than` / `larger than` | 〜より速い・〜より大きい |
| `more stable than` / `more often than` | 〜より安定している・〜より頻繁に |
| `better than` / `worse than` | 〜よりよい・〜より悪い |
| `less memory than` / `less often than` | 〜より少ないメモリ・〜より少ない頻度で |
| `much` / `slightly` + 比較級 | ずっと〜・少し〜（差の大きさ） |

::example{#parser-less-memory}

less は more の逆で「〜より少ない」。新しいパーサーのほうが、使うメモリが少ない。the old one の one は、前の parser を受ける語で、古いパーサーのこと。

## than の後ろは、省かれた語を戻して読む

than の後ろは、前と同じ語を省いたり、did・one のような語で受けたりして、短く書くことが多い。省いた語や、受けた語が指すものを前の文から戻して読むと、何と比べているかが分かる。

::example{#build-longer-than-usual}

than usual は「いつもより」。前の語を省いた形ではなく、いつものビルドにかかる時間を、usual の 1 語で言っている。than expected（見込みより）・than before（前より）も同じ形。

::example{#cli-faster-than-it-did}

than it did in v2 の did は、前の動詞 starts を受ける語。戻すと than it started in v2 で、同じ CLI の、v2 のときの起動と比べている。

| than の後ろ | 戻して読むと |
| --- | --- |
| `than usual` | いつもの（時間・数）より |
| `than expected` | 見込んでいた（値）より |
| `than before` | 前の（値）より |
| `than the old one` | 古い（同じ種類の物）より |
| `than it did in v2` | v2 で（同じ動作を）したときより |

比べる相手が文の中に無いこともある。`The new plan is cheaper.` は、何より安いかを書いていないので、前の文から（前のプランより、など）相手を探す。

## as ... as は「同じくらい」、not as ... as は「〜ほどではない」

as + 形容詞・副詞 + as は「〜と同じくらい」。`The fallback server is as fast as the main one.` は、予備のサーバーが、主のサーバーと同じくらい速いこと。not を付けた not as ... as は「〜ほど…ない」で、後ろの相手のほうが上。

数の前の as many as は、比べる相手を取らずに、数が多いことを強める。`as many as 2,000 users` は「2,000 人もの利用者」。`You can connect as many as 5 devices.`（5 台までつなげる）のように、上限を言うこともある。量なら as much as（`as much as 40 GB` は 40 GB も）。

::example{#staging-not-as-large}

ステージングのデータベースは、本番のものより小さい。小さいので、ステージングで速くても、本番で遅いことがある、とつながる。

:::note{tone="pitfall"}
not as ... as と less ... than は、どちらも後ろの相手のほうが上。`not as fast as the old one` を「速くない」とだけ読むと、比べる相手が抜ける。古いもののほうが速い、と言っているだけで、それ自体が遅いかどうかは、この文からは分からない。
:::
