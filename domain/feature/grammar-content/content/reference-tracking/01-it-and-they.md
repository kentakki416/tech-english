---
key: reference-tracking.it-and-they
title: it と they ── 前の文の名詞を 1 つに決める
summary: it（その所有の its）は前に出てきた 1 つの物、they（them・their）は複数の物や人を指す。指す語を見たら前の文に戻り、名詞の候補を挙げて、数（1 つか複数か）と意味（指す語の所に入れて読んで通るか）で 1 つに決める。すぐ前の名詞を指すとは限らない。
kind: read
minutes: 10
status: published
examples:
  - id: token-it-expires
    source: api_reference
    context_ja: SDK の認証の説明
    en: "The client keeps the access token in memory. [[It]] expires after one hour."
    ja: "クライアントは、アクセストークンをメモリに置いておく。アクセストークンは、1 時間で期限が切れる。"
  - id: scheduler-two-workers
    source: docs
    context_ja: ジョブの仕組みの説明
    en: "The scheduler starts two workers at boot. [[They]] share one connection pool."
    ja: "スケジューラーは、起動のときに 2 つのワーカーを立ち上げる。2 つのワーカーは、1 つの接続プールを共有する。"
  - id: web-mobile-they
    source: issue
    context_ja: 不具合の調べ方
    en: "The web app and the mobile app call the same endpoint, but [[they]] send different headers."
    ja: "web アプリとモバイルアプリは同じエンドポイントを呼ぶが、送るヘッダーは 2 つのアプリで違う。"
  - id: gitignore-tracked-file
    source: docs
    context_ja: "`.gitignore` の説明"
    en: "Adding a file to `.gitignore` does not remove [[it]] from the repository if [[it]] is already tracked."
    ja: "ファイルを .gitignore に足しても、そのファイルがすでに追跡されていれば、リポジトリからは消えない。"
figures:
  - id: token-it-structure
    kind: sentence_diagram
    sentence: "It expires after one hour."
    segments:
      - { text: "It", role: subject, label_ja: "主語（= 前の文の the access token）" }
      - { text: "expires", role: verb, label_ja: "期限が切れる" }
      - { text: "after one hour.", role: modifier, label_ja: "いつ（1 時間で）" }
    caption_ja: "It の所に、前の文の the access token を入れて読む。the client や memory を入れると、期限が切れる物にならない。"
exercises:
  - key: sdk-it-waits
    type: choice
    source: api_reference
    context_ja: SDK のやり直しの説明
    prompt_ja: "2 つめの文の It は、何を指していますか。"
    sentence: "The SDK retries a request when the server returns a 503 error. It waits two seconds before each retry."
    choices:
      - "リクエスト"
      - "503 のエラー"
      - "SDK"
      - "サーバー"
    answer: 2
    hint_ja: "「手がかり 2：意味」のとおり、前の文の 1 つの名詞を It の所に 1 つずつ入れ、やり直しの前に 2 秒待つのはどれかを読む。"
    explanation_ja: "前の文の 1 つの名詞は、the SDK・a request・the server・a 503 error。It の所に入れて読むと、やり直すたびに 2 秒待つのは、やり直しをする SDK。「503 のエラー」は、It のすぐ前の名詞を当てはめたもの。エラーは待つことをしない。「サーバー」は、when のかたまりの主語を当てはめたもの。サーバーは 503 を返す側で、やり直しはしない。「リクエスト」は、やり直される側で、待つ側ではない。"
    mistake_ja: "It のすぐ前の a 503 error や、when のかたまりの主語の the server を入れやすい。It の所に入れて、やり直しの前に待つのが誰かを読むと、前の文の主語の SDK に決まる。"
  - key: import-them-loaded
    type: choice
    source: code_comment
    context_ja: 取り込みのスクリプトの説明
    prompt_ja: "この文の them が指しているものはどれですか。"
    sentence: "The import script reads the CSV files in the upload folders and deletes them once they are loaded into the database."
    choices:
      - "CSV ファイル"
      - "アップロードのフォルダー"
      - "CSV ファイルとアップロードのフォルダーの両方"
      - "データベース"
    answer: 0
    hint_ja: "「手がかり 1：数」の表で them が 1 つか複数かを確かめる。数の合う候補が 2 つ以上残ったら、「手がかり 2：意味」のとおり、後ろの they の所にも入れて読む。"
    explanation_ja: "them と、後ろの they は同じものを指す。複数の名詞は the CSV files と the upload folders で、the import script と the database は 1 つなので数が合わない。they の所に入れると、データベースに読み込まれるのは CSV ファイル。in the upload folders は、CSV ファイルの置き場所を言う飾り。「アップロードのフォルダー」は、数だけで決め、them のすぐ前にある複数の名詞を当てはめたもの。フォルダーはデータベースに読み込まれない。「両方」は、in the upload folders を、the CSV files と and で並んだ名詞と読んだもの。in は並べる語ではなく、場所を言う前置詞。「データベース」は 1 つなので、them と数が合わない。"
    mistake_ja: "複数の名詞のうち、them のすぐ前にある the upload folders を選びやすい。数の合う候補が 2 つ残ったら、they の所にも入れて、データベースに読み込まれるものを選ぶ。"
  - key: config-restart-them
    type: reorder
    source: docs
    context_ja: 設定の変え方
    prompt_ja: "前の文「The API and the worker read the same config file.」に続けて、「本番で設定ファイルを変えたときは、そのたびに API とワーカーを再起動してください。」という意味の文になるように並べ替えてください。"
    tokens: ["in", "them", "Restart", "change", "whenever", "it", "you", "production."]
    answers:
      - ["Restart", "them", "whenever", "you", "change", "it", "in", "production."]
    hint_ja: "「手がかり 1：数」の表で、1 つの設定ファイルと、API とワーカーの 2 つを、それぞれどの語で指すかを確かめる。大文字で始まる語から、文の頭を決める。"
    explanation_ja: "本体は命令の Restart them（それらを再起動する）。them は複数のもの（the API and the worker）を指し、whenever の後ろの it は 1 つのもの（the same config file）を指す。whenever you change it in production で「本番でそれを変えるたびに」。Restart it whenever you change them in production. も語からは組めるが、API とワーカーを変えたら設定ファイルを再起動する、になり、和文と合わない。"
    mistake_ja: "日本語の「設定ファイルを変えたときは」が先にあるので、it を前の方に置きたくなる。大文字で始まるのは Restart だけなので、命令の Restart them から始め、いつ再起動するかを whenever の後ろに続ける。"
  - key: index-dummy-it
    type: choice
    source: pull_request
    context_ja: マイグレーションの PR の説明
    prompt_ja: "2 つめの文の It は、何を指していますか。"
    sentence: "The old index is no longer used by any query. It is safe to drop the index after the migration finishes."
    choices:
      - "古いインデックス"
      - "古いインデックスが、どのクエリにも使われていないこと"
      - "クエリ"
      - "後ろの to drop the index after the migration finishes（マイグレーションの後でインデックスを消すこと）"
    answer: 3
    hint_ja: "この節の「気をつけること」を見直し、to の後ろの drop に「何を」がそろっているかを確かめる。"
    explanation_ja: "to の後ろの drop には「何を」の the index がそろっていて、to のかたまりに欠けが無い。It は、後ろの to drop the index after the migration finishes（マイグレーションの後でインデックスを消すこと）の代わりに置いた形だけの語で、前の文を指さない。「古いインデックス」は、It を前の文の主語と読んだもの。入れると「古いインデックスは、インデックスを消してよい」になり、消すものが 2 回出る。「どのクエリにも使われていないこと」は、It を前の文の全体と読んだもの。入れると「使われていないことは、インデックスを消してよい」になり、通らない。「クエリ」は、any query を当てはめたもの。"
    mistake_ja: "It を見ると前の文に戻り、主語の the old index を入れたくなる。to の後ろの drop に「何を」の the index がそろっていれば、It は後ろの to のかたまりの代わりで、前を指さない。"
---

## 指す語を見たら、前の文に戻る

2-2 で、a で出てきた名詞を、次の文から the + 名詞 で指すのを読んだ。it・they は、名詞そのものを書かずに指す語。技術文書は、最初の文で出した物（トークン・ファイル・ワーカー）を、次の文から it・they で書き続けることが多い。指す語を見たら前の文に戻り、**何を指すかを 1 つに決めてから** 読み進める。

::example{#token-it-expires}

::figure{#token-it-structure}

前の文の名詞は the client・the access token・memory の 3 つで、どれも 1 つ。It の所に 1 つずつ入れて読むと、1 時間で期限が切れるのはアクセストークン。すぐ前の memory（メモリ）でも、主語のクライアントでもない。

## 手がかり 1：数（1 つか複数か）

| 指す語 | 指す名詞 |
| --- | --- |
| `it` / `its`（その） | 1 つの物・こと（単数の名詞、数えない名詞） |
| `they` / `them` / `their`（それらの） | 複数の物・人（複数の名詞、`A and B`） |

::example{#scheduler-two-workers}

They は複数なので、1 つの the scheduler ではなく、two workers。they は人だけでなく物も指す。「彼ら」と訳さずに、指す名詞を入れて訳す。

::example{#web-mobile-they}

they は、1 つの the same endpoint ではなく、the web app and the mobile app。A and B は、1 つずつは単数でも、合わせて複数なので they・them で指す。

## 手がかり 2：意味（入れて読んで通るか）

数で 1 つに決まらないときは、候補を 1 つずつ指す語の所に入れて読み、意味が通るものに決める。前の文の主語を指すことが多いが、それで決めずに、入れて読んで確かめる。

::example{#gitignore-tracked-file}

2 つの it は、どちらも a file。`.gitignore` も the repository も 1 つで数は合うが、入れて読むと「.gitignore をリポジトリから消さない」「リポジトリがすでに追跡されている」になり、通らない。すでに追跡しているファイルは、`.gitignore` に足してもリポジトリに残る。

:::note{tone="pitfall"}
前を指さない it もある。`It is recommended to run the migration at night.`・`It is important that ...` の It は、後ろの to・that のかたまり（1 つめの文なら、夜にマイグレーションを流すこと）の代わりに置いた形だけの語で、前の文を指さない（第 23 章で扱う）。

ただし、It is + 形容詞 + to の形でも、前を指す it がある。`The v1 table is no longer written to. It is safe to drop.` は、drop の「何を」が欠けていて、It に前の文の the v1 table を入れると「v1 のテーブルは消してよい」と通る。to の後ろの動詞に「何を」が欠けていたら、前の文の名詞を入れて読めるかを確かめる。
:::
