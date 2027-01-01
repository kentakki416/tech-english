---
key: progressive-and-future.in-progress
title: be + -ing ── 今、途中で、まだ終わっていない
summary: be 動詞 + -ing（進行形）は、今進んでいる途中で、まだ終わっていないことを言う。障害のお知らせの We are investigating は「調べている途中」で、調べ終わってはいない。is being + 過去分詞 は「〜されている途中」。still（まだ）は、まだ終わっていないことを強める。いつもの動き（現在形）と並ぶ進行形は、今だけのことを言うことが多い。is increasing は、変わっている途中。
kind: read
minutes: 10
status: published
examples:
  - id: investigating-login-errors
    source: docs
    context_ja: 障害のお知らせ
    en: "We [[are investigating]] reports of failed logins on the mobile app."
    ja: "モバイルアプリでログインに失敗するという報告を、調べています。"
  - id: fix-being-deployed
    source: docs
    context_ja: 障害のお知らせの続報
    en: "A fix [[is being deployed]]. Some users may still see errors for a few minutes."
    ja: "修正をデプロイしている途中です。数分のあいだ、まだエラーが出る人がいるかもしれません。"
  - id: migration-still-running
    source: cli
    context_ja: マイグレーションのコマンドの出力
    en: "Migration 0043 [[is still running]]. Do not stop the server until it finishes."
    ja: "マイグレーション 0043 は、まだ実行中です。終わるまでサーバーを止めないでください。"
  - id: builds-taking-longer
    source: docs
    context_ja: CI のお知らせ
    en: "Builds [[are taking]] longer than usual while we move the CI runners to a new region."
    ja: "CI のランナーを新しいリージョンへ移している間は、ビルドにいつもより時間がかかっています。"
  - id: memory-increasing
    source: issue
    context_ja: 不具合の報告
    en: "Memory usage [[is increasing]] by about 100 MB every hour, even when there is no traffic."
    ja: "トラフィックが無いときも、メモリの使用量が 1 時間に 100 MB ほどずつ増えている。"
figures:
  - id: investigating-structure
    kind: sentence_diagram
    sentence: "We are investigating reports of failed logins."
    segments:
      - { text: "We", role: subject, label_ja: "主語" }
      - { text: "are", role: be, label_ja: "be 動詞（現在形。今のこと）" }
      - { text: "investigating", role: verb, label_ja: "-ing（している途中の動作）" }
      - { text: "reports of failed logins", role: object, label_ja: "何を" }
    caption_ja: "are は現在形で、今のこと。-ing の investigating が、している途中の動作。合わせて「今、調べている途中」で、調べ終わってはいない。"
exercises:
  - key: payments-rolling-back
    type: choice
    source: docs
    context_ja: 障害のお知らせ
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "We are rolling back the latest deploy of the payments API."
    choices:
      - "決済の API の最新のデプロイは、もう元に戻し終えている"
      - "決済の API の最新のデプロイを、次のリリースで元に戻す予定だ"
      - "決済の API の最新のデプロイを、今元に戻している途中だ"
      - "決済の API は、デプロイのたびに、前の版に戻すようにしている"
    answer: 2
    hint_ja: "この節の最初の図と表を見直す。"
    explanation_ja: "are rolling back は進行形で、後ろにこれからの時の語が無いので、今元に戻している途中と読む。まだ終わっていない。戻し終えたことを言うなら、We have rolled back the deploy. のように、済んだことを言う現在完了（20-1）で書くことが多い。「もう元に戻し終えている」は、進行形を、済んだことを言う現在完了（have rolled back）と読んだもの。「次のリリースで元に戻す予定」は、進行形を、決まった予定と読んだもの。進行形を予定と読む手がかりは、後ろの next week・in v4 のようなこれからの時の語（21-3）で、この文には無い。「デプロイのたびに、前の版に戻す」は、進行形を、いつもそうすることを言う現在形（We roll back ...。3-1）と読んだもの。"
    mistake_ja: "お知らせの「戻しています」を、戻し終えた報告と読みやすい。この文の are rolling back は途中で、まだ終わっていない。戻し終えたなら、現在完了の have rolled back のように書くことが多い。"
  - key: db-being-migrated
    type: choice
    source: docs
    context_ja: 管理画面のお知らせ
    prompt_ja: "「データベースを新しいサーバーへ移している途中なので、今は書き込みが遅くなることがあります。」という意味になるように、空所に入るものを選んでください。"
    sentence: "The database ____ migrated to a new server, so writes may be slow right now."
    choices: ["is being", "has been", "will be", "was"]
    answer: 0
    hint_ja: "この節の「is being + 過去分詞」の見出しの段落を見直す。"
    explanation_ja: "和文の「移している途中」は、データベースが移される側で、その動きがまだ終わっていないこと。受け身の進行形の is being migrated（移されている途中）が入る。「has been」でも文は成り立つが、has been migrated は「移された（もう済んでいる）」（20-1）という別の意味で、和文の「途中」と合わない。「will be」は「これから移される」（6-2）で、まだ始まっていない。「was」も文は成り立つが、「（その時）移された」という済んだ出来事で、和文の「途中」と合わない。"
    mistake_ja: "「移している」から、済んだことを言う has been を選びやすい。has been migrated は、移し終えた後の今。まだ途中なら is being migrated。"
  - key: nightly-job-this-week
    type: choice
    source: issue
    context_ja: 不具合の報告
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The nightly job usually takes ten minutes, but this week it is taking almost an hour."
    choices:
      - "夜間のジョブは、今週から毎回 1 時間近くかかるように変わった"
      - "夜間のジョブは、今週のうちに 1 時間近くかかるようになる見込みだ"
      - "夜間のジョブは、いつもは 1 時間近くかかるが、今週は 10 分で終わっている"
      - "夜間のジョブは、いつもは 10 分で終わるが、今週は 1 時間近くかかっている"
    answer: 3
    hint_ja: "この節の「一時的なことと、変わっている途中」の見出しの例文と段落を見直す。"
    explanation_ja: "usually takes は現在形で、いつものこと（10 分）。this week it is taking は進行形で、今週は、いつもと違って 1 時間近くかかっている（今だけのこと）。「今週から毎回…変わった」は、進行形を、これからも続く新しいいつもの動きと読んだもの。いつもの動きが変わったと言うなら、現在形で it now takes almost an hour のように書くことが多い。「今週のうちに…なる見込み」は、進行形を、これからのことと読んだもの。this week は、1 時間近くかかっている今の期間。「いつもは 1 時間近く…今週は 10 分」は、usually の付いた動詞と、this week の付いた動詞を入れ替えて読んだもの。"
    mistake_ja: "is taking を見ると、今週から新しくそうなった、と読みやすい。この文の is taking は今週だけのことで、いつもの動き（usually takes）とは別。いつもの動きが変わったなら、現在形で書くことが多い。"
  - key: old-workers-still-processing
    type: reorder
    source: chat
    context_ja: デプロイの作業中のチャット
    prompt_ja: "「デプロイの前に積まれたジョブを、古いワーカーがまだ処理している途中です。」という意味になるように並べ替えてください。"
    tokens: ["still", "The", "jobs", "processing", "the", "workers", "are", "old", "queued", "before", "the", "deploy."]
    answers:
      - ["The", "old", "workers", "are", "still", "processing", "the", "jobs", "queued", "before", "the", "deploy."]
    hint_ja: "この節の「still」の見出しの段落を見直す。"
    explanation_ja: "主語は The old workers（古いワーカー）、動詞は進行形の are processing（処理している途中）。still（まだ）は、be 動詞の are と -ing の processing の間に置く。何を処理しているかは the jobs queued before the deploy（デプロイの前に積まれたジョブ）で、queued は jobs を後ろから説明する過去分詞（第 9 章）。old を jobs の前に置いた The workers are still processing the old jobs queued before the deploy. も語からは組めるが、「古いジョブ」になり、和文の「古いワーカー」と合わない。"
    mistake_ja: "和文の「まだ」を、文の終わりに置きたくなる。この文では、still は be 動詞と -ing の間（are still processing）に置く。"
---

## 進行形は「途中で、まだ終わっていない」

3-1 で、`The server is running.` を「今、動いている」と読み、仕様の現在形（`The server runs on port 8080.`）と分けた。進行形（be 動詞 + -ing）でもう 1 つ大事なのは、その動作が **途中で、まだ終わっていない** こと。障害のお知らせ・コマンドの出力・リリースノートは、進行形で「まだ済んでいない」ことを伝える。

::figure{#investigating-structure}

::example{#investigating-login-errors}

調べている途中で、調べ終わってはいない。原因が分かると、お知らせは `We have found the cause.` のように、済んだことを言う現在完了（20-1）で書くことが多い。

| 書かれている形 | 読み方 |
| --- | --- |
| `are investigating` | 調べている途中（調べ終わってはいない） |
| `is being deployed` | デプロイされている途中（まだ済んでいない） |
| `is still running` | まだ動いている途中（終わっていない） |
| `is rolling out`（8-3） | 順に公開している途中（まだ全員には届いていない） |
| `has been deployed`（20-1） | デプロイされた（もう済んでいる） |

## is being + 過去分詞 ──「〜されている途中」

6-2 で `is being processed`（処理されている途中）を読んだ。受け身の進行形は、障害の対応と、時間のかかる処理の知らせに多い。

::example{#fix-being-deployed}

デプロイは途中で、まだ済んでいない。だから 2 つめの文が、しばらくはエラーが出る人がいるかもしれない、と言っている。修正がまだ届いていない所がある、と読める。`has been deployed`（20-1）なら、もう済んでいる。

## still ──「まだ」途中

::example{#migration-still-running}

still は「まだ」で、まだ終わっていないことを強める。肯定の進行形では、ふつう be 動詞と -ing の間に置く（`is still running`）。途中で止めると、作業が半端なところで止まることがある。だから 2 つめの文が、終わるまで止めないように言っている。

## 一時的なことと、変わっている途中

3-1 で、進行形は「今だけ」と読んだ。いつもの動き（現在形）と並べると、今だけいつもと違うことを言う。

::example{#builds-taking-longer}

are taking は、ランナーを移している間だけのこと。いつもかかる時間を言うなら、現在形で `Builds take about five minutes.` のように書くことが多い。than usual（いつもより）も、今だけ違うことを言っている。

::example{#memory-increasing}

is increasing は、増える動きが今も続いていること。増えるのが止まってはいない。by about 100 MB は、1 時間ごとに増える量（7-2 の差の by）。`is getting slower`（だんだん遅くなっている）・`is growing`（大きくなっている）も、変わっている途中を言う。

:::note{tone="pitfall"}
be 動詞の後ろの -ing が、いつも「今、途中」とは限らない。`The first step is installing the CLI.` のように、主語がその動作をしないときは「〜すること」（13-3）。また、後ろに next week・in v4 のようなこれからの時の語がある進行形は、今の途中ではなく、決まった予定を言うことがある（21-3）。
:::
