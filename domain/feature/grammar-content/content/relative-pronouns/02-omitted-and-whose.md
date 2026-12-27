---
key: relative-pronouns.omitted-and-whose
title: that が省かれた説明と whose ── 名詞の後ろに主語と動詞が続く形
summary: the file you uploaded（アップロードしたファイル）のように、説明の中で「何を」に当たる that / which は省かれることが多い。名詞の後ろに主語 + 動詞が続いたら、間に that を補って読む。whose + 名詞は「その〜が」を表す。
kind: read
minutes: 9
status: draft
examples:
  - id: file-that-you-uploaded
    source: error_message
    en: "Error: The file [[that you uploaded]] is not a valid CSV file."
    ja: "エラー：アップロードしたファイルは、正しい CSV のファイルではありません。"
  - id: token-you-received
    source: docs
    en: "The token [[you received]] expires in one hour."
    ja: "受け取ったトークンは、1 時間で期限が切れる。"
  - id: changes-you-made
    source: issue
    context_ja: Issue の不具合の報告
    en: "The changes [[you made]] in #456 broke the import command."
    ja: "#456 で入れた変更のせいで、import コマンドが動かなくなった。"
  - id: branch-you-want
    source: cli
    context_ja: デプロイのコマンドの問いかけ
    en: "Select the branch [[you want to deploy]]:"
    ja: "デプロイしたいブランチを選んでください："
  - id: users-whose-accounts
    source: docs
    en: "Users [[whose accounts are locked]] cannot sign in until an admin unlocks them."
    ja: "アカウントがロックされているユーザーは、管理者がロックを外すまでサインインできない。"
  - id: files-whose-names
    source: code_comment
    code: "// Skip files whose names start with a dot.\nconst visibleFiles = files.filter((file) => !file.name.startsWith(\".\"))"
    en: "Skip files [[whose names start with a dot]]."
    ja: "名前がドットで始まるファイルは飛ばす。"
figures:
  - id: omitted-structure
    kind: sentence_diagram
    sentence: "The token you received expires in one hour."
    segments:
      - { text: "The token", role: subject, label_ja: "主語（説明される名詞）" }
      - { text: "you received", role: modifier, label_ja: "説明（前に that が省かれている）" }
      - { text: "expires", role: verb, label_ja: "文の本体の動詞" }
      - { text: "in one hour", role: modifier, label_ja: "飾り（いつ）" }
    caption_ja: "名詞のすぐ後ろに主語 + 動詞（you received）が続いたら、間に that を補う。received の「何を」は前の The token。"
exercises:
  - key: command-you-ran
    type: choice
    source: chat
    context_ja: チャットでの障害の調べ
    prompt_ja: "次の文の動詞（文の本体の、時制を持つ動詞）はどれですか。"
    sentence: "The command you ran earlier cleared the cache."
    choices: ["command", "ran", "cache", "cleared"]
    answer: 3
    hint_ja: "名詞の `The command` のすぐ後ろに主語 + 動詞が続いているかを見る。続いていれば「『何を』の that は、よく省かれる」のとおり that を補ってくくり、くくりの外に残る動詞を探す。"
    explanation_ja: "The command の後ろに you ran（主語 + 動詞）が続くので、間に that が省かれている。The command (that) you ran earlier（あなたが前に実行したコマンド）をくくると、The command cleared the cache（そのコマンドがキャッシュを消した）が残る。本体の動詞は cleared。「ran」は説明の中の動詞。「command」と「cache」は動詞にもなる語だが、この文では The command・the cache の名詞。"
    mistake_ja: "最初に出てくる動詞 ran を本体の動詞だと思いやすい。名詞の後ろに主語 + 動詞が続いたら that を補い、その動詞は説明の中の動詞として読む。"
  - key: package-you-removed
    type: choice
    source: issue
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The package you removed is still listed in the lock file."
    choices:
      - "削除したパッケージが、まだロックファイルに載っている"
      - "まだロックファイルに載っているので、パッケージを削除できない"
      - "パッケージを削除したので、ロックファイルからも消えた"
      - "あなたはパッケージを削除し、ロックファイルにも載せた"
    answer: 0
    hint_ja: "名詞の `The package` の後ろに that を補えるかを見て、説明をくくる。くくりの外に残った `is still listed` が、何について言っているかを考える。"
    explanation_ja: "The package の後ろに you removed（主語 + 動詞）が続くので、that が省かれている。The package (that) you removed（あなたが削除したパッケージ）が主語で、本体は is still listed in the lock file（まだロックファイルに載っている）。「削除できない」は文に書かれていない。「ロックファイルからも消えた」は still（まだ）と逆。「ロックファイルにも載せた」は is listed を「あなた」がしたもう 1 つの動作と読んだもの。"
    mistake_ja: "you removed を文の本体（あなたが削除した）と読むと、後ろの is still listed をどうつなぐか分からなくなり、「載せた」のように 2 つの動作として読みがち。is の主語は The package。"
  - key: branches-whose-pull-requests
    type: fill_blank
    source: docs
    context_ja: ブランチの片付けの手順
    prompt_ja: "「プルリクエストがマージ済みのブランチを消してください。」という意味になるように、空所に 1 語を入れてください。"
    sentence: "Delete the branches ____ pull requests have been merged."
    accepted: ["whose"]
    hint_ja: "空所のすぐ後ろに名詞（`pull requests`）が来ている。`that` や `which` を入れたとき、後ろに主語か「何を」が欠けているかを確かめる。欠けていなければ、`pull requests` が前の `the branches` の何に当たるかを考える。"
    explanation_ja: "空所の後ろに名詞 pull requests があり、「（そのブランチの）プルリクエストが」と、前の the branches の持ち物を表すので whose。whose pull requests have been merged（そのプルリクエストがマージ済みの）が the branches を説明する。which や that を入れると、後ろの pull requests have been merged が主語も「何を」も欠けていない文になり、説明としてつながらない。"
    mistake_ja: "日本語の「〜の」から of を入れたくなるが、of pull requests have been merged は形にならない。後ろに「名詞 + 動詞」が続き、その名詞が前の名詞の持ち物なら whose。"
  - key: tests-you-wrote
    type: reorder
    source: code_review
    context_ja: PR のレビューのコメント
    prompt_ja: "「あなたが書いたテストが、CI で落ちています。」という意味になるように並べ替えてください。"
    tokens: ["wrote", "are", "The", "in", "you", "failing", "tests", "CI."]
    answers:
      - ["The", "tests", "you", "wrote", "are", "failing", "in", "CI."]
    hint_ja: "大文字の語から始め、図の `The token you received expires ...` と同じく、名詞のすぐ後ろに主語 + 動詞を置く。本体の動詞はその後ろに続ける。"
    explanation_ja: "説明される The tests のすぐ後ろに you wrote（あなたが書いた。that が省かれている）を置き、本体の are failing（落ちている）と in CI（CI で）を続ける。The tests that you wrote are failing in CI. と同じ意味。"
    mistake_ja: "日本語の「あなたが書いた → テスト」の順につられて、you wrote を The tests の前に置きたくなる。説明は名詞の後ろに置く。"
---

## 説明の中で、that が「何を」になる形

10-1 の例の多くは、`that time out` のように `that` が説明の中の主語だった。`that` が説明の中の **「何を」** に当たることもある。

::example{#file-that-you-uploaded}

`that you uploaded` の中には、主語の `you` と動詞の `uploaded` がある。`uploaded` の「何を」は書かれていないが、それは前の `The file`。「あなたが（そのファイルを）アップロードした」と、前の名詞を「何を」の位置に戻して読む。

| that の働き | 形 | 例 |
| --- | --- | --- |
| 説明の中の主語 | 名詞 + that + 動詞 | `requests that time out`（タイムアウトするリクエスト） |
| 説明の中の「何を」 | 名詞 + that + 主語 + 動詞 | `the file that you uploaded`（あなたがアップロードしたファイル） |

第 1 章の章末テストの `The tool that you installed earlier` も、この「何を」の形。

## 「何を」の that は、よく省かれる

説明の中で「何を」に当たる `that` / `which` は、書かないことが多い。`the file you uploaded` は `the file that you uploaded` と同じ意味。

::figure{#omitted-structure}

::example{#token-you-received}

::example{#changes-you-made}

**名詞のすぐ後ろに主語 + 動詞が続いたら**、間に `that` を補って読む。補った後の読み方は 10-1 と同じで、説明を（ ）でくくり、くくりの外で本体の動詞を探す。

::example{#branch-you-want}

`you want to deploy` の後ろには「何を」が無い。デプロイしたいのは、前の `the branch`。

説明の中の主語の `that` は省けない。`Requests that time out are retried once.` から `that` を取ると、`Requests time out` が文の本体のように読めてしまうため。

:::note{tone="pitfall"}
`that` が省かれると、名詞の後ろの最初の動詞が、文の本体の動詞に見える。`The token you received expires in one hour.` で `received` を本体の動詞と読むと、後ろの `expires` の行き場が無くなる。動詞が 2 つあり、間に `and` などのつなぐ語が無ければ、前の動詞は説明の中の動詞だと疑う。
:::

## whose：「その〜が」

`whose` の後ろには名詞が来る。`whose` + 名詞で「その（前の名詞の）〜が」を表す。人にも物にも使う。

::example{#users-whose-accounts}

`whose accounts are locked` は「その（ユーザーの）アカウントがロックされている」。ロックされているのはユーザーではなく、ユーザーのアカウント。

::example{#files-whose-names}

| 形 | 読み方 |
| --- | --- |
| `users whose accounts are locked` | アカウントがロックされているユーザー |
| `files whose names start with a dot` | 名前がドットで始まるファイル |
