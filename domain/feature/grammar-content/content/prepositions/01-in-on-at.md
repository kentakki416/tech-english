---
key: prepositions.in-on-at
title: in / on / at ── 中・面・点
summary: in は「中」、on は「面・土台の上」、at は「点」。in production（本番環境で）、on Windows（Windows の上で）、at runtime（実行時に）のように、技術文書では場所と時の両方に使う。
kind: read
minutes: 9
status: draft
examples:
  - id: retrying-in
    source: log
    en: "Connection lost. Retrying [[in 5 seconds]]..."
    ja: "接続が切れた。5 秒後にやり直す…"
  - id: debug-in-production
    source: docs
    context_ja: デプロイの注意書き
    en: "Do not enable debug mode [[in production]]."
    ja: "本番環境では、デバッグモードを有効にしないこと。"
  - id: tests-on-windows
    source: issue
    context_ja: Issue の不具合の報告
    en: "The tests pass [[on macOS]] but fail [[on Windows]]."
    ja: "テストは macOS では通るが、Windows では失敗する。"
  - id: listens-on-port
    source: docs
    context_ja: README の「開発用サーバー」の節
    en: "By default, the dev server listens [[on port 3000]]."
    ja: "開発用サーバーは、特に設定しなければポート 3000 で待ち受ける。"
  - id: compile-time
    source: docs
    context_ja: 型の仕組みの説明
    en: "Type errors are caught [[at compile time]], not [[at runtime]]."
    ja: "型のエラーは、実行時ではなくコンパイル時に見つかる。"
  - id: header-at-top
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Please put the license header [[at the top of]] each file."
    ja: "各ファイルの先頭に、ライセンスのヘッダーを置いてください。"
exercises:
  - key: read-at-runtime
    type: choice
    source: docs
    context_ja: あるアプリの README の「環境変数」の節
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Environment variables are read ____ runtime, so you don't need to rebuild the app."
    choices: ["at", "in", "on", "by"]
    answer: 0
    hint_ja: "`runtime`（実行時）が、長さのある期間か、時の流れの中の 1 つの時かを先に考える。そのうえで「3 つの絵で覚える」の表の「絵」の列で、どの絵に当たるかを決める。"
    explanation_ja: "runtime（実行時）は、プログラムの流れの中の「1 点」なので at runtime。同じ形に at compile time（コンパイル時に）、at build time（ビルド時に）がある。「実行時に」の意味では at runtime がふつうで、in・on・by を使った形はほとんど見かけない。"
    mistake_ja: "日本語の「実行時に」の「に」から、in を選びやすい。runtime や compile time のような「時の 1 点」には at を使う。"
  - key: start-in-10-seconds
    type: choice
    source: cli
    context_ja: ダウンロードのコマンドの出力
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The download will start in 10 seconds."
    choices:
      - "ダウンロードは 10 秒ごとにくり返し始まる"
      - "ダウンロードは 10 秒間だけ続く"
      - "ダウンロードは 10 秒後に始まる"
      - "ダウンロードは 10 秒前に始まった"
    answer: 2
    hint_ja: "`will start` が、もう起きたことか、これから起きることかを先に決める。「in：箱の中」の「気をつけること」で、その場合の in + 時間の長さの読み方を確かめる。"
    explanation_ja: "will start（これから始まる）のように、これから起きることに in + 時間の長さを付けると「今からその時間がたったら」、つまり「〜後に」。「10 秒ごと」は every 10 seconds、「10 秒間だけ」は for 10 seconds、「10 秒前」は 10 seconds ago の意味。"
    mistake_ja: "in を「〜の中で」とだけ覚えていると、「10 秒間だけ続く」と取り違えやすい。期間の「〜の間」は for を使う。"
  - key: app-runs-on-port
    type: reorder
    source: docs
    prompt_ja: "「本番環境では、アプリはポート 8080 で動く。」という意味になるように並べ替えてください。"
    tokens: ["production", "runs", "8080", "The", "in", "port", "app", "on"]
    answers:
      - ["The", "app", "runs", "on", "port", "8080", "in", "production"]
      - ["The", "app", "runs", "in", "production", "on", "port", "8080"]
    hint_ja: "骨組みの「アプリが動く」を先に組む。残りの語で前置詞のかたまりを 2 つ作り、ポートと本番環境が、それぞれ「3 つの絵で覚える」の表のどの絵に当たるかを考える。"
    explanation_ja: "骨組みは The app runs（アプリが動く）。ポートは土台なので on port 8080、本番環境は環境の中なので in production。2 つの前置詞のかたまりは、どちらを先に置いても意味は同じ。"
    mistake_ja: "日本語の「ポート 8080 で」の「で」から、in port 8080 としやすい。ソフトウェアがポートで待ち受ける・動くときは on がふつう。"
  - key: imports-at-top
    type: fill_blank
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "空所に前置詞を 1 語入れてください。"
    sentence: "Put all import statements ____ the top of the file."
    accepted: ["at"]
    hint_ja: "`the top of the file` が、ファイル全体という箱か、乗る面か、ファイルの中の 1 か所かを考える。「3 つの絵で覚える」の表の「絵」の列で、どの絵に当たるかを決める。"
    explanation_ja: "the top of the file（ファイルの先頭）は、ファイルの中の 1 か所（点）なので at。at the end of the line（行の終わりに）、at the bottom of the page（ページの下に）も同じ。"
    mistake_ja: "「上に」から on を入れやすいが、on the top of は「物の表面の上に乗っている」感じになる。文書やファイルの中の位置は at the top of を使う。"
---

## 3 つの絵で覚える

前置詞は、日本語の「に」「で」と 1 対 1 で対応しない。まず、それぞれの **絵** を覚える。

絵は読み分けの手がかりで、すべての使い方に当てはまる決まりではない。`on failure`（失敗したとき）のように絵から意味を引きにくい言い方は、7-3・7-4 で組のまま覚える。

| 前置詞 | 絵 | 場所の例 | 時の例 |
| --- | --- | --- | --- |
| `in` | 箱の中 | `in the file`、`in the config`、`in production` | `in v2`、`in 2025`、`in 5 seconds` |
| `on` | 面や土台の上 | `on Windows`、`on the server`、`on port 8080`、`on the main branch` | `on Monday`、`on March 1` |
| `at` | 1 つの点 | `at the top of the file`、`at the end of the line` | `at runtime`、`at startup`、`at 3 a.m.` |

## in：箱の中

ファイル・設定・環境・版を、何かが入っている「箱」と考える。

- `in the config file`：設定ファイルの中に
- `in production`：本番環境（という箱の中）で
- `in v3`：v3 という版で（v3 に入って）

::example{#debug-in-production}

:::note{tone="pitfall"}
これから起きることに `in` + 時間の長さを付けると「〜後に」になる。`Retrying in 5 seconds` は「5 秒以内に」ではなく「5 秒たったらやり直す」。「〜の間」は `for 5 seconds`、「〜前に」は `5 seconds ago` を使う。なお、終わったことに付けた `The build finished in 5 minutes.` は「5 分で終わった」で、かかった時間を表す。
:::

::example{#retrying-in}

## on：土台の上で動く

OS・サーバー・ポート・ブランチは、ソフトウェアが「乗って」動く土台と考える。

::example{#tests-on-windows}

::example{#listens-on-port}

## at：1 つの点

時の流れの中の「1 点」や、ファイルの中の「1 か所」に使う。

::example{#compile-time}

::example{#header-at-top}

:::note{tone="tip"}
実際の英文では、2 つの前置詞がどちらも使われる組み合わせもある。エラーの場所の `at line 42` と `on line 42`、起動時の `at startup` と `on startup` は、どちらも同じ意味で読めばよい。迷ったら、上の絵に近い方を選ぶ。
:::
