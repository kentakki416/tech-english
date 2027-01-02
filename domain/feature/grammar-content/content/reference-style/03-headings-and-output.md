---
key: reference-style.headings-and-output
title: 見出しと出力の行 ── Installing the CLI / Installing dependencies...
summary: 見出しは、ふつう文ではなく、節の中身の題を短く書いたもの。-ing の見出し（Installing the CLI）は、原形（Install the CLI）や名詞（Installation）の見出しと同じく「〜する・〜のしかた」と読むことが多い。-ing + 名詞の見出し（Breaking changes）は、「〜している（名詞）」のこともある。コマンドの出力の行の -ing（Installing dependencies...）は、主語と be を省いた進行形で「〜している（途中）」のことが多い。in 5 seconds のような時の語が付くと、これからすることを言う。
kind: read
minutes: 9
status: published
examples:
  - id: heading-migrating
    source: docs
    context_ja: 手引きの目次の見出し
    en: "[[Migrating]] from v2 to v3"
    ja: "v2 から v3 への移り方"
  - id: heading-working-with
    source: docs
    context_ja: 手引きの目次の見出し
    en: "[[Working with]] branches"
    ja: "ブランチの扱い方"
  - id: breaking-changes
    source: changelog
    context_ja: リリースノートの見出しと、その下の最初の項目
    en: "[[Breaking changes]]: the `--output` flag now requires a file path."
    ja: "互換性の無い変更：`--output` フラグには、ファイルのパスが要るようになった。"
  - id: running-containers
    source: docs
    context_ja: 手引きの見出しと、その下の最初の文
    en: "[[Running containers]] — The table below lists each container that is running now and how long it has been up."
    ja: "動いているコンテナ ── 下の表に、今動いているコンテナと、それぞれが動き続けている時間を出す。"
  - id: output-installing
    source: cli
    context_ja: インストールのコマンドの出力
    en: "[[Installing]] dependencies... done. [[Building]] the project..."
    ja: "依存関係を入れている…終わった。プロジェクトをビルドしている…"
exercises:
  - key: output-downloading-verifying
    type: choice
    source: cli
    context_ja: エージェントを更新するコマンドの出力
    prompt_ja: "この出力が出た時点のこととして、正しいものはどれですか。"
    sentence: "Downloading v4.2... done. Verifying the checksum..."
    choices:
      - "v4.2 の落とし方と、チェックサムの確かめ方が、この後に出る"
      - "v4.2 を落とし終え、チェックサムも確かめ終えた"
      - "v4.2 を落としている途中で、チェックサムはもう確かめ終えた"
      - "v4.2 を落とし終え、今はチェックサムを確かめている途中"
    answer: 3
    hint_ja: "この節の「コマンドの出力の行の -ing」の見出しの段落と、例文の done の読み方を見直す。"
    explanation_ja: "コマンドの出力の行の -ing は、主語と be を省いた進行形で、ふつう「〜している（途中）」（26-3）。Downloading v4.2... の後ろに done（終わった）が続いたので、v4.2 は落とし終えた。Verifying the checksum... には done が無いので、今まさに確かめている途中。「落とし方と、…確かめ方が、この後に出る」は、出力の行の -ing を、見出しの -ing（〜のしかた）と読んだもの。「チェックサムも確かめ終えた」は、-ing の行を、終わったことと読んだもの。「落としている途中で、チェックサムはもう確かめ終えた」は、done を、後ろの行のことと読んだもの。done は、前の Downloading v4.2... の行の続き。"
    mistake_ja: "-ing で始まる行を、見出しと同じく「〜のしかた」と読みやすい。コマンドの出力の行は、ツールが今していることの知らせのことが多く、主語と be を補って「〜している」と読むことが多い。"
  - key: heading-running-jobs
    type: choice
    source: docs
    context_ja: ジョブの手引きの見出しと、その下の文
    prompt_ja: "見出しの Running jobs の意味として、下の 2 つの文と合うものはどれですか。"
    sentence: "Running jobs — Each job has a name and a schedule. To run one outside its schedule, pass its name to `run`."
    choices:
      - "今動いているジョブの一覧"
      - "ジョブを動かす方法"
      - "ジョブを動かしている途中の知らせ"
      - "ジョブの名前とスケジュールの決め方"
    answer: 1
    hint_ja: "この節の「-ing + 名詞の見出し」の表で読み方を確かめ、見出しの下の文が、どの読みの話をしているかを見る。"
    explanation_ja: "Running jobs は、「ジョブを動かす」（-ing のかたまり。jobs は run の「何を」）とも、「動いているジョブ」（名詞の説明。jobs が動く側）とも読める見出し（26-3）。1 つめの文は、どちらの読みにも合う、ジョブの説明。2 つめの文が、スケジュールの外でジョブを動かすやり方（名前を run に渡す）を説明しているので、「ジョブを動かす」の読み。「今動いているジョブの一覧」は、もう 1 つの読みで、下の文に一覧が無く、動かすやり方の話と合わない。「動かしている途中の知らせ」は、見出しの -ing を、コマンドの出力の行の -ing（〜している途中）と読んだもの。「名前とスケジュールの決め方」は、1 つめの文を、見出しの中身と読んだもの。1 つめの文は、ジョブに名前とスケジュールがあると言うだけで、決め方は書いていない。"
    mistake_ja: "13-3 の a running container（動いているコンテナ）を思い出して、「動いているジョブ」と読みやすい。どちらにも読める見出しは、その下の中身で見分ける。"
  - key: heading-removing-images
    type: reorder
    source: docs
    context_ja: 運用の手引きの見出し
    prompt_ja: "「動いているサービスを止めずに、使っていないイメージを消す」という意味の見出しになるように並べ替えてください。"
    tokens: ["services", "unused", "Removing", "running", "stopping", "without", "images"]
    answers:
      - ["Removing", "unused", "images", "without", "stopping", "running", "services"]
    hint_ja: "この節の「-ing + 名詞の見出し」の表を見直し、見出しの頭の -ing と、名詞の前の -ing を分けて組む。without の後ろの形は 13-2 で確かめる。"
    explanation_ja: "見出しの頭の Removing は、-ing のかたまり（〜を消す）で、その後ろに、何を消すかの unused images（使っていないイメージ）。without + -ing は「〜せずに」（13-2）で、stopping の後ろに、何を止めないかの running services（動いているサービス）。running は services の前の 1 語の -ing で、サービスが動く側（26-3・13-3）。Removing running images without stopping unused services や Removing unused running images without stopping services も語からは組めるが、どれも「動いているサービスを止めずに、使っていないイメージを消す」にならず、和文と合わない。"
    mistake_ja: "2 つの -ing（stopping・running）のどちらを services の前に置くか迷いやすい。without の後ろは「何をせずに」の -ing（stopping）で、名詞の前の 1 語の -ing（running）は、ここでは、その名詞（services）が動く側。"
  - key: notes-for-existing-users
    type: fill_blank
    source: docs
    context_ja: 移行の手引きの見出し
    prompt_ja: "「すでに使っている人への注意」という見出しになるように、（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "Notes for ____ (exist) users"
    accepted: ["existing"]
    hint_ja: "この節の「-ing + 名詞の見出し」の表で、名詞がその動作をする側のときの形を見直す。"
    explanation_ja: "「すでに使っている人」は、今いる（存在している）ユーザーで、users が exist（いる・ある）の動作をする側。名詞がその動作をする側なので、名詞の前の 1 語の -ing の existing にする（26-3・13-3）。exist は「何を」を取らない動詞なので、受け身の -ed（existed）を名詞の前に置いて「〜された」とは言わない。"
    mistake_ja: "「すでに」につられて、終わったことの -ed（existed）にしやすい。exist は「何を」を取らない動詞で、名詞の前に置くときは、その名詞がいる・あることを言う existing。"
---

## 見出しは、節の中身の題

13-4 で、見出しの `Installing the CLI` を、-ing のかたまりが名詞になったもの（CLI のインストール）と読んだ。見出しは、ふつう文ではなく、節の中身の題を短く書いたもの。同じ中身の節を、手引きによって次のどの形でも書く。

| 見出し | 形と読み方 |
| --- | --- |
| `Installing the CLI` | -ing のかたまり（13-4）：CLI を入れる・CLI のインストール |
| `Install the CLI` | 動詞の原形（4-1 の命令形と同じ形）：CLI を入れる |
| `Installation` | 名詞：インストール |
| `How to install the CLI` | how to（12-1）：CLI の入れ方 |

::example{#heading-migrating}

見出しの -ing には be 動詞が付かないので、進行形の「〜している」とは読まないことが多い。`Migrating from v2 to v3` は「v2 から v3 へ移る（移り方）」で、今移っている途中の知らせではない。

::example{#heading-working-with}

`work with` + 物 は「〜を扱う」で、`Working with branches` は「ブランチの扱い方」。-ing の後ろの語が、何を扱うか・何を入れるかを言う。

## -ing + 名詞の見出し：「〜する」か「〜している（名詞）」か

13-3 で、名詞の前の 1 語の -ing（`failing tests`・`a parsing error`）を読んだ。見出しの頭の -ing のすぐ後ろに名詞があるときは、13-3 の表の「文の頭の -ing（〜すること）」と「名詞の前の 1 語の -ing」の、どちらの形にも見える。名詞と -ing の動詞の関係を目安に、次のように読み分ける。

| 名詞と -ing の動詞の関係（目安） | 読み方 |
| --- | --- |
| 名詞が -ing の動詞の「何を」になる（`Writing tests` の write tests） | -ing のかたまり：名詞を〜する（テストを書く） |
| 名詞がその動作をする（`Breaking changes` の changes break ...） | 名詞の説明：〜している（名詞）（互換性を壊す変更） |
| 名詞はその動作をせず、「何を」にもならない（`Billing settings`。13-3 の a parsing error） | 名詞の用途：〜の・〜するための（名詞）（請求の設定） |

::example{#breaking-changes}

`break changes`（変更を壊す）は通らず、changes（変更）が、今までのコードを壊す側。だから「〜している（名詞）」の読みで、「今までどおりに使うと動かなくなる変更」。リリースノートで、版を上げる前に読んでおく項目の見出し。

名詞がその動作をする側でも、`Monitoring tools`（監視するためのツール）のように、用途の読みになることもある。どちらでも意味は近いので、迷ったら見出しの下の中身で見分ける。

両方の読みが通る見出しもある。`Running containers` は、「コンテナを動かす」とも「動いているコンテナ」とも読める。そのときは、見出しの下の中身で見分ける。

::example{#running-containers}

下の文が、今動いているコンテナの一覧を説明しているので、「動いているコンテナ」。下の文がコンテナを起動する手順なら、「コンテナを動かす（動かし方）」と読む。

## コマンドの出力の行の -ing は、ふつう「〜している（途中）」

コマンドが動いている間に出す行は、`Installing dependencies...` のように -ing で始まることが多い。これは見出しではなく、`(The installer is) installing dependencies.` の主語と be を省いた進行形（21-1）で、「依存関係を入れている（途中）」。13-3 の表では、文の頭の -ing を名詞（〜すること）と読んだが、出力の行は主語と be を省いた文なので、頭の -ing は、省いた be の後ろの進行形。後ろの `...` は、まだ終わっていないことを表すことが多い。

::example{#output-installing}

1 つめの行は、後ろに `done`（終わった）が続いたので、入れ終わった。2 つめの行は、まだビルドしている途中。

終わったことは、`Installed 3 packages in 2s.`・`Removed 4 old builds.` のように、過去形で知らせることが多い。主語はツールで、-ed の後ろに何を（3 packages）が続く。6-4 の変更履歴の `Fixed a crash.`（We を省いた過去形）と形は同じだが、補う主語が違う。

7-1 のログの `Retrying in 5 seconds...` も、主語と be を省いた -ing。in 5 seconds（5 秒後に）が付くので、今の途中ではなく、「5 秒後にやり直す」と、これからすることを言う（21-3 の、時の語と組んだ進行形）。

:::note{tone="pitfall"}
同じ -ing の形でも、どこに書いてあるかで読みが変わる。手引きの見出しの `Installing the CLI` を「CLI を入れている」と読むと、その節を、今インストールが進んでいる知らせと取り違える。コマンドの出力の `Installing the CLI...` は、ツールが今 CLI を入れている途中の知らせ。見出しか、出力の行かを先に確かめる。
:::
