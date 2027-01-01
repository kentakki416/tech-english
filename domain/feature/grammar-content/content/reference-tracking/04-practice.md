---
key: reference-tracking.practice
title: 練習：指す先を決めて、その所に入れて読む
summary: it・they・this・these・which・the former・such のどれも、指す語の数と後ろの語から指す先の種類を決め、前の文から候補を挙げて、指す語の所に入れて読んで 1 つに決める。It is ... to・that ... の形だけの it と such as は、前ではなく後ろを読む。
kind: practice
minutes: 10
status: published
examples:
  - id: grpc-latter-it
    source: docs
    context_ja: API の選び方の説明
    en: "The service offers a REST API and a gRPC API. [[The latter]] uses a binary format, but [[it]] cannot be called directly from a browser."
    ja: "このサービスは、REST の API と gRPC の API を出している。gRPC の API はバイナリの形式を使うが、ブラウザからそのままは呼べない。"
  - id: columns-which-them
    source: pull_request
    context_ja: マイグレーションの PR の説明
    en: "The migration adds two columns, [[which]] stay empty until the backfill job fills [[them]]."
    ja: "マイグレーションは 2 つの列を足す。2 つの列は、値を埋めるジョブが値を入れるまで空のままになる。"
  - id: not-modified-this-case
    source: api_reference
    context_ja: 条件付きのリクエスト（`If-None-Match`）の説明
    en: "If the resource has not changed, the server returns 304 Not Modified. In [[this case]], the response has no body, so the client uses [[its]] cached copy."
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
      - "7 日"
      - "ワーカー"
    answer: 1
    hint_ja: "「手順：指す先を決めて、その所に入れて読む」の 2 と 3 のとおり、which の後ろの keeps の形から 1 つか複数かを決め、カンマの前から候補を挙げる。"
    explanation_ja: "which の後ろの keeps は -s 付きで、1 つのものを受ける。カンマのすぐ前の seven days と jobs は複数なので、数が合わない。名詞を指す which は、その名詞のすぐ後ろに置く（10-3）ので、離れた the worker でもない。カンマの前の部分の全体（ワーカーが 7 日より古いジョブを消すこと）を入れると、「それでキューが小さく保たれる」と通る。「7 日より古いジョブ」と「7 日」は、すぐ前の名詞を当てはめたもの。どちらも複数で、keeps と数が合わない。「ワーカー」は、which を前の文の主語と読んだもの。"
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
    hint_ja: "because の後ろが何の理由かを考え、they が the latter と同じものかを確かめる。the latter が前の文のどちらかは、書いた順で決める。"
    explanation_ja: "because の後ろは、the latter（後者）を勧める理由。they は、勧める the latter と同じもので、前の文で後に書いた OAuth tokens（OAuth トークン）。期限が切れ、使える範囲（スコープ）を絞れるので、OAuth トークンを勧めている。「API キー」は、the latter を先に書いた方と取り違えたもの。「両方」は、they を前の文の複数の名詞をまとめて指すと読んだもの。両方が期限切れになるなら、後者だけを勧める理由にならない。「リクエスト」は、複数で数は合うが、リクエストは期限が切れたり、スコープで絞られたりしない。"
    mistake_ja: "they は複数なので、前の文の API keys と OAuth tokens をまとめて指すと読みやすい。because の後ろは the latter を勧める理由なので、they は the latter と同じ OAuth トークン。"
  - key: tmp-it-safe-to-delete
    type: choice
    source: docs
    context_ja: ビルドの作業ディレクトリの説明
    prompt_ja: "2 つめの文の It は、何を指していますか。"
    sentence: "The `tmp/` directory is only used during the build. It is safe to delete after the build finishes."
    choices:
      - "tmp/ ディレクトリ"
      - "ビルド"
      - "後ろの to delete after the build finishes（ビルドが終わった後に消すこと）"
      - "ビルドが終わること"
    answer: 0
    hint_ja: "「手順」の 1 を見直して It is ... to の文かを確かめ、to の後ろの delete に「何を」がそろっているかを見る。"
    explanation_ja: "It is safe to delete の delete には「何を」が無い。to の後ろの動詞に「何を」が欠けているので、It は後ろの to のかたまりの代わりではなく、前の文の名詞。It に the tmp/ directory を入れると「tmp/ ディレクトリは、ビルドが終わったら消してよい」と通る（19-1 の「気をつけること」）。「後ろの to delete ...」は、It is + 形容詞 + to の形だけを見て、形だけの it と読んだもの。形だけの it なら、It is safe to delete the directory のように、delete の「何を」がそろう。「ビルド」は、the build を入れたもの。ビルドは消すものではない。「ビルドが終わること」は、後ろの after the build finishes を指すと読んだもの。"
    mistake_ja: "It is + 形容詞 + to の形を見て、形だけの it（前を指さない）と決めやすい。to の後ろの delete に「何を」が無ければ、その「何を」に当たる名詞を前の文から探して It に入れる。"
  - key: worker-saves-this-lets
    type: fill_blank
    source: docs
    context_ja: ワーカーの仕組みの説明
    prompt_ja: "「ワーカーは、100 行ごとに進み具合を保存する。こうしておくことで、落ちた後も、最後に保存した行から再開できる。」という意味になるように、空所に入る 1 語を入れてください。"
    sentence: "The worker saves its progress after every 100 rows. ____ lets it resume from the last saved row after a crash."
    accepted: ["this", "that"]
    hint_ja: "「こうしておくこと」が、前の文の名詞 1 つか、前の文で言ったこと全体かを考える。物差しの表で、後ろに名詞を置かずに、前の文の全体を指せる語を探す。"
    explanation_ja: "空所は lets の主語。ワーカーが最後に保存した行から再開できるのは、前の文で言ったこと（100 行ごとに進み具合を保存すること）のおかげ。前の文の全体を受けて主語になるのは、後ろに名詞を置かない This（That も同じ意味で使える）。lets it の it は the worker。It を入れると、It は前の文の名詞 1 つを指す。the worker なら「ワーカーが、ワーカーに再開させる」になり（同じものなら itself と書く）、its progress（進み具合）なら、和文の「こうしておくこと」（100 行ごとに保存すること）と合わない。Which は、前の文をピリオドで終えた後の文の頭には置かず、カンマで前の文につなぐ（19-2）。"
    mistake_ja: "和文の「こうしておくことで」を、前の文の主語のワーカーと考えて、It を入れやすい。前の文で言ったこと全体を受けるときは This（That）。"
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
| `it` / `its` | 前の 1 つの物（数えない名詞も）。すぐ前の名詞とは限らない（19-1） |
| `they` / `them` / `their` | 前の複数の物・人。A and B も複数（19-1） |
| `This` / `That`（後ろに名詞が無い） | 前の文の名詞 1 つか、前の文で言ったこと全体（19-2） |
| `this` / `these` + 名詞 | 名詞に合う、前の文の部分。名詞は言い換えのことが多い（19-2） |
| `, which` | カンマの前の名詞か、カンマの前の部分の全体。which の後ろの動詞の数と意味で決める（19-2・10-3） |
| `the former` / `the latter` | 前に並んだ 2 つのうち、先に書いたもの / 後に書いたもの（19-3） |
| `such` + 名詞 | 前に書いたものと同じ種類のもの（19-3） |
| `It is ... to` / `that ...`・`such as` + 例 | 前を指さない。後ろを読む（19-1・19-3） |

## 手順：指す先を決めて、その所に入れて読む

1. 指す語を見つける。It is + 形容詞 の後ろに to・that のかたまりがそろっていれば形だけの it、such as なら後ろの例で、どちらも前を指さない
2. 指す語の数（1 つか複数か）と、後ろの名詞・動詞から、指す先の種類（物・人・したこと・種類）を決める
3. 前の文（which なら、カンマの前）から候補を挙げ、数と種類で絞る。すぐ前の名詞から決めない
4. 残った候補を指す語の所に入れて読み、意味が通るものに決める。the former・the latter・this + 名詞 は、指す名前を入れて訳す

::example{#grpc-latter-it}

The latter は、後に書いた a gRPC API。後ろの it も同じ gRPC の API を指す。ブラウザからそのまま呼べないのは gRPC の API で、REST の API ではない。

::example{#columns-which-them}

which の後ろの stay は -s が無いので、複数のものを受ける。カンマの前で複数なのは two columns で、which は名詞の two columns を指す（カンマの前の部分の全体を指すなら、動詞は -s 付きになる）。them も同じ 2 つの列。

::example{#not-modified-this-case}

this case（この場合）は、前の文の「リソースが変わっておらず、サーバーが 304 を返す場合」の言い換え。its は the client で、クライアントが自分で持っているキャッシュ。

::example{#httponly-it-them}

It は 1 つの the `HttpOnly` attribute、them は複数の session cookies。同じ文の scripts も複数だが、入れて読むと「スクリプトがスクリプトを読む」になり、通らない。
