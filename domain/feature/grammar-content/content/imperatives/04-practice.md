---
key: imperatives.practice
title: 練習：手順書を正確に読む
summary: 命令形・禁止・確認・前置き（To / If / Once / Before）が混ざった手順書を、「やること」「やってはいけないこと」「確かめること」に分けて読む練習。
kind: practice
minutes: 10
status: draft
examples:
  - id: clone-then-copy
    source: docs
    context_ja: README の「はじめに」
    en: "[[Clone]] the repository, then [[copy]] `.env.example` to `.env`."
    ja: "リポジトリをクローンしてから、`.env.example` を `.env` にコピーする。"
  - id: before-migration-backup
    source: docs
    context_ja: アップグレードの手引き
    en: "Before you run the migration, [[make sure]] you have a recent backup."
    ja: "マイグレーションを実行する前に、最近のバックアップがあることを確かめる。"
  - id: do-not-close-window
    source: cli
    context_ja: 更新の途中に出るメッセージ
    en: "Updating... [[Do not close]] this window until the update is complete."
    ja: "更新中です。更新が終わるまで、このウィンドウを閉じないでください。"
  - id: verify-container
    source: docs
    en: "Run `docker ps` and [[verify]] that the container is running."
    ja: "`docker ps` を実行し、コンテナが動いていることを確かめる。"
  - id: nit-rename
    source: code_review
    context_ja: PR のレビューのコメント（Nit は「細かい指摘」の印）
    en: "Nit: [[rename]] this variable to `userCount`."
    ja: "細かい指摘：この変数の名前を `userCount` に変えてください。"
exercises:
  - key: backup-and-do-not-migrate
    type: choice
    source: docs
    context_ja: アップグレードの手引き
    prompt_ja: "この文が求めている手順として正しいものはどれですか。"
    sentence: "Before you upgrade, back up the database and do not run any migrations."
    choices:
      - "アップグレードの前に、データベースのバックアップとマイグレーションを実行する"
      - "アップグレードの前にデータベースをバックアップし、マイグレーションは実行しない"
      - "アップグレードした後で、データベースをバックアップする"
      - "マイグレーションを実行してから、データベースをバックアップする"
    answer: 1
    hint_ja: "「手順書を読むときの 3 つの印」の表を使い、`and` でつながった 2 つの命令形を「やること」と「やってはいけないこと」に分ける。前置きの `Before` が何の前かも確かめる。"
    explanation_ja: "Before you upgrade,（アップグレードの前に）が前置き。やることは back up the database（データベースをバックアップする）、やってはいけないことは do not run any migrations（マイグレーションを 1 つも実行しない）。「バックアップとマイグレーションを実行する」と「マイグレーションを実行してから」は do not を読み落としている。「アップグレードした後で」は before を after と取り違えている。"
    mistake_ja: "and の後ろの do not を読み落とすと、「データベースのバックアップとマイグレーションを実行する」のように「両方やる」と読んでしまう。and でつながった命令形が、やることか禁止かを 1 つずつ確かめる。"
  - key: do-not-use-force
    type: choice
    source: docs
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "____ the `--force` flag unless you know exactly what it does."
    choices: ["Make sure", "Be sure to use", "Avoid to use", "Do not use"]
    answer: 3
    hint_ja: "「禁止と確認」の節の表と見出しで、それぞれの語の後ろに来る形（動詞の原形・-ing・文）を確かめ、形の合わないものを外す。残ったものは、`unless` の意味（「手順の並びと条件」の節の「条件に当てはまらなければ、その手順は飛ばす」）と合うかで決める。"
    explanation_ja: "unless は「〜でない限り」。「何をするかよく分かっていない限り、--force は使わない」という注意なので Do not use が入る。Be sure to use は「必ず使う」で、unless の条件と意味が合わない。Avoid の後ろは -ing（Avoid using）なので Avoid to use は誤り。Make sure の後ろには主語と動詞のある文が来るので、名詞の the --force flag だけでは続かない。"
    mistake_ja: "Avoid to use を選びやすい。意味は合っていても、Avoid の後ろは -ing の形にする。"
  - key: before-start-make-sure
    type: reorder
    source: docs
    context_ja: README の「必要なもの」
    prompt_ja: "「始める前に、Docker が動いていることを確かめる。」という意味になるように並べ替えてください。"
    tokens: ["sure", "running", "you", "Before", "is", "make", "Docker", "start,"]
    answers:
      - ["Before", "you", "start,", "make", "sure", "Docker", "is", "running"]
    hint_ja: "例文 `Before you run the migration, make sure you have a recent backup.` と同じ形に組む。カンマの付いた語で前置きが終わることと、確かめる中身が主語 + 動詞の文になることを手がかりにする。"
    explanation_ja: "Before you start,（始める前に）を前置きにし、カンマの後ろに make sure（確かめる）を置く。確かめる中身は、主語と動詞のある文 Docker is running（Docker が動いている）。"
    mistake_ja: "Docker も大文字で始まるので、文の頭に置きたくなる。Docker は製品の名前なので文の途中でも大文字。カンマの付いた start, から、Before you start, が前置きになると分かる。"
  - key: commit-fix-links
    type: fill_blank
    source: commit_message
    prompt_ja: "「README のリンク切れを直す」というコミットメッセージの 1 行目です。（ ）の動詞を、コミットメッセージを命令形で書く決まりに合わせて入れてください（1 語）。"
    sentence: "____ (fix) broken links in the README"
    accepted: ["fix"]
    hint_ja: "1 節の「コミットメッセージも命令形」を見直し、「このコミットを当てると、〜する」と読める形にする。"
    explanation_ja: "コミットメッセージの 1 行目を命令形で書く決まりなら、動詞の原形 Fix で始める。「このコミットを当てると、リンク切れを直す」と読める。"
    mistake_ja: "日本語の「直しました」につられて Fixed や Fixes にしやすい。過去形で書くチームもあるが、この問題は命令形の決まりに合わせる。"
  - key: do-not-merge-until-green
    type: choice
    source: pull_request
    context_ja: PR の説明の注意書き
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Please don't merge this until CI is green."
    choices:
      - "CI が成功するまで、この PR をマージしないでほしい"
      - "CI が成功したので、この PR をマージしてほしい"
      - "この PR をマージすると、CI が成功する"
      - "CI が失敗しても、この PR をマージしてよい"
    answer: 0
    hint_ja: "`don't merge this` が「やること」と「やってはいけないこと」のどちらかを決めてから、`until` の意味を「通して読む」の `Do not close this window until ...` の説明で確かめる。"
    explanation_ja: "don't merge this（これをマージしない）が禁止で、until CI is green（CI が緑になるまで）がその期間。green は CI の結果の表示の色で、成功を表す。「CI が成功したので、この PR をマージしてほしい」は禁止を読み落としている。「この PR をマージすると、CI が成功する」は書かれていない因果。「CI が失敗しても、この PR をマージしてよい」は反対の意味。"
    mistake_ja: "until を「〜したら」と読むと、「CI が成功したので、この PR をマージしてほしい」のように「成功したらマージして」と読んでしまう。until は「〜するまで（ずっと）」で、それまでは禁止が続く。"
---

## 手順書を読むときの 3 つの印

| 印 | 形 | 読み方 |
| --- | --- | --- |
| やること | 文の頭の動詞の原形（`Run` / `Open` / `Set`） | 書いてある順に手を動かす |
| やってはいけないこと | `Do not` / `Don't` / `Never` / `Avoid` | 見落とすと事故になる。先に探して読む |
| 確かめること | `Make sure` / `Ensure` / `Verify that` / `Check that` | 次に進む前に、状態を確かめる |

前置き（`To` / `If` / `Once` / `Before`）は、やることの前に付く目的や条件。自分に当てはまるかを先に判断する。

## 通して読む

::example{#clone-then-copy}

`then` があるので、クローン → コピーの順。

::example{#before-migration-backup}

前置きは `Before you run the migration,`、確かめることは `you have a recent backup`（最近のバックアップがある）。無ければ、マイグレーションの前にバックアップを取る。

::example{#do-not-close-window}

画面のメッセージでも、禁止は `Do not` で書く。`until ...` は「〜まで」で、更新が終わるまでの間ずっと閉じない。

::example{#verify-container}

`Verify that ...` は `Make sure` と近い意味で、「〜であることを確かめる」。ここでは、`docker ps` の結果を見て確かめる。`and` でつながった 2 つの命令形（`Run` と `verify`）は、書いてある順にやる。

## レビューのコメントも命令形が多い

::example{#nit-rename}

PR のレビューでは、直してほしいことを命令形で短く書くことが多い。命令形でも失礼な言い方ではない。`Nit:` は nitpick（細かいあら探し）を縮めた語で、「小さな指摘。直したほうがよいが、直さなくても大きな影響は無い」という印として使われる。直さずにマージしてよいかの扱いは、チームによって違う。
