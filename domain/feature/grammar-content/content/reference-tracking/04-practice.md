---
key: reference-tracking.practice
title: 練習：指す先を決めて、その所に入れて読む
summary: it・they・this・these・which・the former・such のどれも、指す語の数と後ろの語から指す先の種類を決め、前の文から候補を挙げて、指す語の所に入れて読んで 1 つに決める。It is ... to・that ... の it は、前の名詞と後ろのかたまりを入れて比べ、形だけの it なら後ろのかたまりを読む。such as は、後ろの例を読む。
kind: practice
minutes: 10
status: published
examples:
  - id: grpc-latter-it
    source: docs
    context_ja: API の選び方の説明
    en: "The service offers a REST API and a gRPC API. [[The latter]] uses a binary format, but [[it]] cannot be called directly from a browser."
    ja: "このサービスは、REST の API と gRPC の API を出している。gRPC の API はバイナリの形式を使うが、ブラウザーからそのままは呼べない。"
  - id: columns-which-them
    source: pull_request
    context_ja: マイグレーションの PR の説明
    en: "The migration adds two columns, [[which]] stay empty until the backfill job fills [[them]]."
    ja: "マイグレーションは 2 つの列を足す。2 つの列は、値を埋めるジョブが値を入れるまで空のままになる。"
  - id: not-modified-this-case
    source: api_reference
    context_ja: 条件付きのリクエスト（`If-None-Match`）の説明
    en: "If the resource has not changed, the server returns 304 Not Modified. In [[this case]], the response has no body, so the client uses [[its]] own cached copy."
    ja: "リソースが変わっていなければ、サーバーは 304 Not Modified を返す。この場合、レスポンスに本文は無く、クライアントは自分のキャッシュを使う。"
  - id: httponly-it-them
    source: docs
    context_ja: セッションの cookie の設定
    en: "Set the `HttpOnly` attribute on session cookies. [[It]] stops scripts in the page from reading [[them]]."
    ja: "セッションの cookie に `HttpOnly` の属性を付ける。この属性があると、ページの中のスクリプトから cookie を読めなくなる。"
exercises:
  - key: worker-deletes-which-keeps
    type: choice
    source: docs
    context_ja: キューの掃除の説明
    prompt_ja: "この文の which が指しているものはどれですか。"
    sentence: "The worker deletes jobs that are older than seven days, which keeps the queue small."
    choices:
      - "7 日より古いジョブ"
      - "7 日より古いジョブを、ワーカーが消すこと"
      - "ワーカーが 7 日ごとにジョブを消すこと"
      - "ワーカー"
    answer: 1
    hint_ja: "物差しの表の , which の行を見直す。"
    explanation_ja: "which の後ろの keeps は -s 付きで、1 つのものを受ける。カンマのすぐ前の seven days と jobs は複数なので、数が合わない。名詞を指す which は、その名詞のすぐ後ろに置く（10-3）ので、離れた the worker でもない。カンマの前の部分の全体（ワーカーが 7 日より古いジョブを消すこと）を入れると、「それでキューが小さく保たれる」と通る。「7 日より古いジョブ」は、すぐ前の名詞を当てはめたもの。複数で、keeps と数が合わない。「7 日ごとに消すこと」は、older than seven days（7 日より古い）を、消す間隔と読んだもの。「ワーカー」は、which を文の主語と読んだもの。"
    mistake_ja: "すぐ前の jobs や seven days を指すと読みやすい。which の後ろの動詞の -s で数を確かめ、合う名詞が無ければ、カンマの前の部分の全体を入れて読む。"
  - key: api-keys-latter-they
    type: choice
    source: docs
    context_ja: 認証の方法の説明
    prompt_ja: "2 つめの文の they が指しているものはどれですか。"
    sentence: "You can sign requests with API keys or OAuth tokens. We recommend the latter, because they expire and can be limited to specific scopes."
    choices:
      - "API キー"
      - "API キーと OAuth トークンの両方"
      - "OAuth トークン"
      - "リクエスト"
    answer: 2
    hint_ja: "物差しの表の the former / the latter の行を見直し、because の後ろが何の理由かを考える。"
    explanation_ja: "because の後ろは、the latter（後者）を勧める理由。they は、勧める the latter と同じもので、前の文で後に書いた OAuth tokens（OAuth トークン）。期限が切れ、使える範囲（スコープ）を絞れるので、OAuth トークンを勧めている。「API キー」は、the latter を先に書いた方と取り違えたもの。「両方」は、they を前の文の複数の名詞をまとめて指すと読んだもの。両方が期限切れになるなら、後者だけを勧める理由にならない。「リクエスト」は、複数で数は合うが、リクエストは期限が切れたり、スコープで絞られたりしない。"
    mistake_ja: "they は複数なので、前の文の API keys と OAuth tokens をまとめて指すと読みやすい。because の後ろは the latter を勧める理由なので、they は the latter と同じ OAuth トークン。"
  - key: coverage-report-it
    type: choice
    source: docs
    context_ja: テストの結果の見方
    prompt_ja: "3 つめの文の it は、何を指していますか。"
    sentence: "The test job writes a coverage report to the `coverage/` folder. The report is named after the commit hash. Attach it to the pull request, because the folder is cleared after every run."
    choices:
      - "カバレッジのレポート"
      - "coverage/ フォルダー"
      - "コミットのハッシュ"
      - "テストのジョブ"
    answer: 0
    hint_ja: "物差しの表の it の行を見直し、すぐ前の文だけでなく、その前の文からも候補を挙げる。"
    explanation_ja: "it は 1 つの物。候補は、すぐ前の文の the report・the commit hash と、2 文前の the test job・a coverage report・the coverage/ folder。プルリクエストに付けるのは、テストのジョブが書いたカバレッジのレポート（2 つめの文の The report と同じもの）。because の後ろの「実行のたびにフォルダーが空にされる」も、フォルダーの中のレポートを残しておく理由になる。「coverage/ フォルダー」は、because の文の the folder につられたもの。フォルダーは空にされる側で、付けるものではない。「コミットのハッシュ」は、it のすぐ前の名詞を当てはめたもの。ハッシュはレポートの名前に使うもので、フォルダーを空にしても無くならないので、because の後ろと合わない。「テストのジョブ」は、1 つめの文の主語を当てはめたもの。ジョブはプルリクエストに付けられない。"
    mistake_ja: "it のすぐ前の the commit hash を入れやすい。すぐ前の名詞から決めずに、前の文の主語の The report と、その前の文の名詞も候補に挙げて、プルリクエストに付けるものとして通る名詞を探す。"
  - key: worker-saves-this-lets
    type: fill_blank
    source: docs
    context_ja: ワーカーの仕組みの説明
    prompt_ja: "「ワーカーは、100 行ごとに進み具合を保存する。こうしておくことで、落ちた後も、最後に保存した行から再開できる。」という意味になるように、空所に、前の文で言ったこと全体を指す 1 語（t で始まる）を入れてください。"
    sentence: "The worker saves its progress after every 100 rows. ____ lets it resume from the last saved row after a crash."
    accepted: ["this", "that"]
    hint_ja: "物差しの表で、後ろに名詞を置かずに、前の文の全体を指せる語を探す。"
    explanation_ja: "空所は lets の主語。ワーカーが最後に保存した行から再開できるのは、前の文で言ったこと（100 行ごとに進み具合を保存すること）のおかげ。前の文の全体を受けて主語になるのは、後ろに名詞を置かない This（That も同じ意味で使える）。lets it の it は the worker。It も通らなくはないが、後ろの it（the worker）と並んで、どちらが何を指すかを読み分けにくい。前の文の全体を受けるときは、This・That を使うことが多い。The を入れると後ろに名詞が要り、Then・Thus（こうして）を入れると後ろに主語が要るので、どれも lets の主語が欠けたままになる。"
    mistake_ja: "和文の「こうしておくことで」につられて、t で始まる Thus（こうして）や Then を入れやすい。どちらも後ろに主語が要り、ここは lets の主語が欠けている。前の文で言ったこと全体を、名詞を置かずに主語で受けるのは This（That）。"
  - key: import-such-rows-them
    type: reorder
    source: docs
    context_ja: 取り込みのスクリプトの説明
    prompt_ja: "前の文「The import script skips rows that have an empty ID.」に続けて、「そうした行は skipped.csv に書き出されるので、後で直せる。」という意味の文になるように並べ替えてください。"
    tokens: ["are", "you", "Such", "skipped.csv,", "can", "rows", "them", "written", "fix", "to", "so", "later."]
    answers:
      - ["Such", "rows", "are", "written", "to", "skipped.csv,", "so", "you", "can", "fix", "them", "later."]
    hint_ja: "物差しの表で such + 名詞 を確かめ、「そうした行」を主語にして始める。後ろの「直せる」で、同じ行をもう一度指す語も探す。"
    explanation_ja: "主語は Such rows（そうした行）で、前の文の rows that have an empty ID（ID が空の行）と同じ種類の行を指す。本体は are written to skipped.csv（skipped.csv に書き出される）。カンマの後ろの so は結果で、you can fix them later（後で直せる）と続ける。them は複数の行（such rows）を指す。"
    mistake_ja: "和文の「直せる」を先に組んで、you can fix から始めたくなる。大文字で始まるのは Such だけなので、Such rows を主語にして始め、カンマの付いた skipped.csv, の後ろに、so と結果の文を続ける。"
---

## 指す先の物差し

| 指す語 | 指す先 |
| --- | --- |
| `it` / `its` | 前の 1 つの物（数えない名詞も）のことが多い。すぐ前の名詞とは限らない（19-1）。前の文で言ったこと全体を受けることもある（19-2） |
| `they` / `them` / `their` | 前の複数の物・人。A and B も複数。人なら 1 人のこともある（19-1） |
| `This` / `That`（後ろに名詞が無い） | 前の文の名詞 1 つか、前の文で言ったこと全体（19-2） |
| `this` / `these` + 名詞 | 名詞に合う、前の文の部分。名詞は言い換えのことが多い（19-2） |
| `, which` | カンマの前の名詞か、カンマの前の部分の全体。which の後ろの動詞の数と意味で決める（19-2・10-3） |
| `the former` / `the latter` | 前に並んだ 2 つのうち、先に書いたもの / 後に書いたもの（19-3） |
| `such` + 名詞 | 前に書いたものと同じ種類のもの（19-3） |
| `It is` + 形容詞 + `to` / `that` のかたまり | 前の名詞を入れて通らず、後ろのかたまりを入れて通れば、前を指さない（19-1） |
| `such as` + 例 | 前を指さない。後ろに例を並べる（19-3） |

## 手順：指す先を決めて、その所に入れて読む

1. 指す語を見つける。such as は後ろに例を並べる形で、前を指さない。It is + 形容詞 の後ろに to・that のかたまりがあれば、そのかたまりも候補に入れ、4 で前の名詞と比べる
2. 指す語の数（1 つか複数か）と、後ろの名詞・動詞から、指す先の種類（物・人・したこと・種類）を決める
3. 前の文（which なら、カンマの前）から候補を挙げ、数と種類で絞る。すぐ前の名詞から決めない
4. 残った候補を指す語の所に入れて読み、意味が通るものに決める。the former・the latter・this + 名詞 は、指す名前を入れて訳す

::example{#grpc-latter-it}

The latter は、後に書いた a gRPC API。後ろの it も同じ gRPC の API を指す。ブラウザーからそのまま呼べないのは gRPC の API で、REST の API ではない。

::example{#columns-which-them}

which の後ろの stay は -s が無いので、複数のものを受ける。カンマの前で複数なのは two columns で、which は名詞の two columns を指す（カンマの前の部分の全体を指すなら、動詞は -s 付きになる）。them も同じ 2 つの列。

::example{#not-modified-this-case}

this case（この場合）は、前の文の「リソースが変わっておらず、サーバーが 304 を返す場合」の言い換え。its は the client で、クライアントが自分で持っているキャッシュ（own は「自分の」）。

::example{#httponly-it-them}

It は 1 つの the `HttpOnly` attribute、them は複数の session cookies。同じ文の scripts も複数だが、入れて読むと「スクリプトがスクリプトを読む」になり、通らない。
