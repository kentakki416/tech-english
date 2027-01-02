---
key: relative-adverbs.where-and-when
title: 名詞の後ろの where / when ── 場所・場合と時を説明する
summary: the directory where the logs are stored（ログを保存するディレクトリ）のように、名詞の後ろの where は「〜する場所・場合」、when は「〜する時」の説明を始める。where / when の後ろには、主語も「何を」も欠けていない文が続く。
kind: read
minutes: 9
status: published
examples:
  - id: directory-where-logs
    source: docs
    en: "The directory [[where the logs are stored]] is created on the first run."
    ja: "ログを保存するディレクトリは、最初の実行のときに作られる。"
  - id: environments-where
    source: docs
    context_ja: プロキシの設定の説明
    en: "In environments [[where outbound traffic is blocked]], configure a proxy first."
    ja: "外向きの通信が止められている環境では、先にプロキシを設定する。"
  - id: cases-where-key
    source: api_reference
    en: "Returns `null` in cases [[where the key does not exist]]."
    ja: "キーが存在しない場合は `null` を返す。"
  - id: time-when-traffic
    source: docs
    context_ja: バックアップの設定の手引き
    en: "Schedule the backup for a time [[when traffic is low]]."
    ja: "バックアップは、通信量の少ない時間帯に予定する。"
  - id: callback-runs-when
    source: api_reference
    en: "The callback runs [[when]] the page loads."
    ja: "コールバックは、ページが読み込まれたときに動く。"
figures:
  - id: where-structure
    kind: sentence_diagram
    sentence: "The directory where the logs are stored is created on the first run."
    segments:
      - { text: "The directory", role: subject, label_ja: "主語（説明される名詞）" }
      - { text: "where the logs are stored", role: modifier, label_ja: "説明（どんな場所か）" }
      - { text: "is created", role: verb, label_ja: "文の本体の動詞" }
      - { text: "on the first run", role: modifier, label_ja: "飾り（いつ）" }
    caption_ja: "where から本体の動詞の手前までが、The directory の説明。where の後ろの the logs are stored は、それだけで文になっている。"
exercises:
  - key: folder-where-saved
    type: choice
    source: docs
    context_ja: データの書き出しの手順
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Open the folder ____ the exported files are saved."
    choices: ["that", "which", "where", "what"]
    answer: 2
    hint_ja: "空所の後ろの `the exported files are saved` に、主語か「何を」（または前置詞の後ろの語）が欠けているかを確かめる。「which / that か、where / when か：説明の中の欠けで決める」の表のどの行に当たるかを見る。"
    explanation_ja: "空所の後ろの the exported files are saved（書き出したファイルが保存される）は、主語も動詞もそろった文で、欠けているのは「どこに」だけ。前の the folder が「どこに」に入るので where。the folder where the exported files are saved で「書き出したファイルを保存するフォルダ」。「that」と「which」は、説明の中に主語・「何を」・前置詞の後ろの語のどれかが欠けているときに使う語で、この文にはどれも入る場所が無い（the folder which the exported files are saved では、in が無いので「どこに」がつながらない。which を使うなら、前置詞を前に出した in which〈11-2〉か、後ろに in を残した the folder which the exported files are saved in〈11-3〉）。「what」は前に名詞を置かずに使う語で、名詞の後ろで説明を始めない。"
    mistake_ja: "第 10 章のとおり、物の名詞の後ろだからと that を選びやすい。that / which を使うのは、説明の中に主語・「何を」・前置詞の後ろの語のどれかが欠けているとき。the exported files are saved は欠けの無い文なので、場所を表す where でつなぐ。"
  - key: cases-where-timeout
    type: choice
    source: docs
    context_ja: HTTP クライアントの説明
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "In cases where the request times out, the client returns the cached data."
    choices:
      - "リクエストがタイムアウトした場合は、クライアントはキャッシュしたデータを返す"
      - "キャッシュしたデータを返すと、リクエストがタイムアウトする場合がある"
      - "タイムアウトしたリクエストの件数を、クライアントがキャッシュに返す"
      - "クライアントは、リクエストがタイムアウトする前に、キャッシュしたデータを返す"
    answer: 0
    hint_ja: "`cases` の後ろの `where` から、カンマの手前までをくくる。「where：『〜する場所・場合』」の `in cases where ...` の読み方を当てはめる。"
    explanation_ja: "where the request times out（リクエストがタイムアウトする）が cases を説明し、In cases where ... で「リクエストがタイムアウトした場合は」。カンマの後ろの the client returns the cached data（クライアントはキャッシュしたデータを返す）が文の本体。「キャッシュしたデータを返すと、…タイムアウトする場合がある」は、条件と結果を入れ替えている。「件数を…キャッシュに返す」は cases を「件数」と読み、returns の「何を」も取り違えている。「タイムアウトする前に」は、文に無い「前に」を足している。"
    mistake_ja: "cases を「ケース（件）」という名詞のまま読み、where 以下とのつながりを見落としやすい。名詞の後ろの where は説明の始まりで、in cases where ... は「〜する場合は」とまとめて読む。"
  - key: directory-where-written
    type: fill_blank
    source: docs
    context_ja: ログの設定の説明
    prompt_ja: "「ログのファイルを書き込むディレクトリを LOG_DIR に設定してください。」という意味になるように、空所に 1 語を入れてください。"
    sentence: "Set `LOG_DIR` to the directory ____ the log files should be written."
    accepted: ["where"]
    hint_ja: "空所の後ろの `the log files should be written` に、主語か「何を」が欠けているかを見る。欠けていなければ、前の `the directory` が説明の中の何に当たるかを考える。"
    explanation_ja: "空所の後ろの the log files should be written（ログのファイルが書き込まれる）は、主語も動詞もそろった文。欠けているのは「どこに」で、前の the directory がそこに入るので where。「ログのファイルを書き込むディレクトリを LOG_DIR に設定する」。"
    mistake_ja: "ディレクトリは物なので which / that を入れやすい。which / that は説明の中に主語か「何を」が欠けているときの語で、should be written（書き込まれる）は「何を」を取らない。欠けているのが場所なら where。"
  - key: folder-where-we-keep
    type: reorder
    source: docs
    context_ja: サーバーの運用の手順書
    prompt_ja: "「ログを置いているフォルダは、毎晩中身が消される。」という意味になるように並べ替えてください。"
    tokens: ["keep", "is", "The", "where", "every", "logs", "cleared", "folder", "the", "we", "night."]
    answers:
      - ["The", "folder", "where", "we", "keep", "the", "logs", "is", "cleared", "every", "night."]
    hint_ja: "大文字の語から始め、図の `The directory where the logs are stored ...` と同じく、説明される名詞のすぐ後ろに `where` の説明を置く。本体の動詞は説明の後ろに続ける。"
    explanation_ja: "説明される The folder のすぐ後ろに where we keep the logs（私たちがログを置いている）を置き、本体の is cleared（中身が消される）と every night（毎晩）を続ける。we keep the logs は主語も「何を」もそろった文で、欠けているのは「どこに」なので where でつなぐ。"
    mistake_ja: "日本語の「ログを置いている → フォルダ」の順につられて、where we keep the logs を The folder の前に置きたくなる。説明は名詞の後ろに置く。"
---

## 第 10 章のおさらいと、この章で読むこと

第 10 章では、名詞の後ろの `which` / `that` / `who` が、前の名詞を説明するかたまりを始めることを読んだ。`the file that you uploaded` のように、説明の中には主語か「何を」が 1 つ欠けていて、そこに前の名詞が入る。`whose` だけは後ろに名詞が来て、「その〜が」と前の名詞の持ち物を表す（`the branches whose pull requests have been merged`）。「何を」の `that` は省かれることがあり、カンマの無い説明は範囲を絞り、カンマの有る説明は情報を付け足す。この章では、説明の中に **何も欠けていない** 形（`where` / `when`、前置詞 + `which`）と、説明の最後に前置詞が残る形を読む。

## where：「〜する場所・場合」

::example{#directory-where-logs}

`where the logs are stored`（ログが保存される）が、前の `The directory` を説明している。説明の中の `the logs are stored` は、主語の `the logs` も動詞の `are stored` もそろっていて、それだけで文になる。欠けているのは「どこに」で、それが前の `The directory`（そのディレクトリに保存される）。

::figure{#where-structure}

読み方は第 10 章と同じ。`where` から説明が始まり、主語を説明しているときは、本体の動詞の手前で終わる。`(where the logs are stored)` とくくると、`The directory is created on the first run.` が残る。

`where` の前の名詞は、ディレクトリやサーバーのような目に見える場所だけではない。環境・場合・状況のように「〜するところ」と言えるものにも使う。

::example{#environments-where}

::example{#cases-where-key}

`in cases where ...` は「〜する場合は」。API リファレンスで「〜のときは」を書くのに多い形。

## when：「〜する時」

::example{#time-when-traffic}

`when traffic is low`（通信量が少ない）が、前の `a time` を説明している。`when` の前には、時・日・期間を表す名詞（`time`・`day`・`period`）が来る。後ろの `traffic is low` も、欠けの無い文。`when` は省かれることもある（`the day the server crashed`：サーバーが落ちた日）。

::example{#callback-runs-when}

:::note{tone="pitfall"}
3-4 で読んだ `when the page loads`（ページが読み込まれたとき）は、前に名詞が無く、上の文の `runs` のような動詞の後ろや、文の始めに来る。名詞の説明ではなく、文の本体の動詞に「いつ」を添えるかたまり。`when` のすぐ前に時を表す名詞があり、`when` 以下をその名詞につないで、**「〜する時（時間帯・日）」と意味が通れば** 名詞の説明と読む。`The build takes ten minutes when the cache is empty.`（キャッシュが空のときは、ビルドに 10 分かかる）のように、つなぐと意味が通らなければ（「キャッシュが空の 10 分」ではない）3-4 のかたまり。
:::

## which / that か、where / when か：説明の中の欠けで決める

| 文 | 説明の中で欠けているもの |
| --- | --- |
| `the directory that contains the logs` | 主語（ディレクトリがログを含む）→ `that` / `which` |
| `the directory you created` | 「何を」（ディレクトリを作った）→ `that` / `which`（省ける） |
| `the directory where the logs are stored` | 無い（ログがそこに保存される）→ `where` |

前の名詞が場所でも、説明の中で主語か「何を」に当たれば、`where` ではなく `which` / `that` を使う。`the directory you created` を `the directory where you created` にすると、`created` の「何を」が無くなる。**使う語は、まず説明の中の欠けで決まる。** 欠けで決まるのは `which` / `that` か、`where` / `when`（前置詞 + `which`）かまでで、`where` か `when` かは前の名詞（場所・場合か、時か）で決まる。前の名詞が場所だというだけで `where` を選ばない。

前置詞の相手が欠けている形（`the directory the logs are stored in`）は、11-3 で読む。
