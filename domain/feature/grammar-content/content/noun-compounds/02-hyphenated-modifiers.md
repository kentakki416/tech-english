---
key: noun-compounds.hyphenated-modifiers
title: ハイフンでつないだ説明 ── 2 語以上で 1 つの形容詞
summary: a long-running job・a read-only file・an up-to-date README のように、ハイフンでつないだ語は名詞の前で 1 つの説明として働く。名詞の前ではつなぎ、be 動詞の後ろでは外すことが多い。
kind: read
minutes: 9
status: published
examples:
  - id: long-running-job
    source: log
    en: "WARN A [[long-running]] job is blocking the queue"
    ja: "警告：長く動いているジョブが、キューを詰まらせている"
  - id: read-only-fs
    source: error_message
    en: "Error: Cannot write to a [[read-only]] file system."
    ja: "エラー：読み取り専用のファイルシステムには書き込めない。"
  - id: up-to-date-readme
    source: code_review
    context_ja: PR のレビューのコメント
    en: "Could you also keep the README [[up to date]]? An [[up-to-date]] README saves everyone time."
    ja: "README も最新に保ってもらえますか。最新の README は、みんなの時間を節約します。"
  - id: third-party-deps
    source: docs
    en: "This package has no [[third-party]] dependencies."
    ja: "このパッケージには、サードパーティの依存が無い。"
  - id: newly-created
    source: changelog
    en: "The [[newly created]] branch is now selected automatically."
    ja: "新しく作ったブランチが、自動で選ばれるようになった。"
figures:
  - id: long-running-structure
    kind: sentence_diagram
    sentence: "A long-running background job is blocking the queue."
    segments:
      - { text: "A", role: determiner, label_ja: "冠詞" }
      - { text: "long-running", role: modifier, label_ja: "どんな（長く動く）" }
      - { text: "background", role: modifier, label_ja: "何の（バックグラウンドの）" }
      - { text: "job", role: head, label_ja: "中心の名詞" }
      - { text: "is blocking", role: verb, label_ja: "文の動詞" }
      - { text: "the queue", role: object, label_ja: "何を" }
    caption_ja: "long-running は 2 語で 1 つの説明。background と一緒に、中心の job を前から説明している。"
exercises:
  - key: machine-readable-format
    type: choice
    source: docs
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "The report command exports results in a machine-readable format."
    choices:
      - "レポートのコマンドは、機械を読み取って、結果の形式を書き出す"
      - "レポートのコマンドは、機械が読み取れる形式で、結果を書き出す"
      - "レポートのコマンドは、読みやすい機械の形式で、結果を書き出す"
      - "レポートのコマンドは、機械が読んだ結果を、形式ごとに書き出す"
    answer: 1
    hint_ja: "`machine-readable` を 1 つの説明としてまとめ、それがどの名詞の前に置かれているかを見る。「よく出る形」の「名詞 + 形容詞」の行と同じ組み立て。"
    explanation_ja: "machine-readable は machine（機械）と readable（読める）をつないだ 1 つの説明で、「機械が読める」。それが format の前に置かれ、a machine-readable format で「機械が読める形式」。「機械を読み取って」は machine を「読む」の目的語と読んだもの。「読みやすい機械の形式」は readable だけを形容詞として machine format にかけたもので、ハイフンのつながりを無視している。「機械が読んだ結果」は、説明される名詞を results と取り違えている。"
    mistake_ja: "ハイフンを見落として machine と readable を別々に読むと、意味がばらける。ハイフンでつないだ語は 1 つの説明で、すぐ後ろの名詞（format）にかかる。"
  - key: user-defined-functions
    type: choice
    source: api_reference
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "Returns a list of all ____ functions in the current project."
    choices: ["user-defining", "users-defined", "user-define", "user-defined"]
    answer: 3
    hint_ja: "関数はユーザーが「定義する」側か「定義される」側かを考える。「よく出る形」の後ろの段落と、14-1 の「重なりの中の名詞は、ふつうは単数」を見直す。"
    explanation_ja: "関数はユーザーに「定義される」側なので過去分詞の defined を使い、user とハイフンでつないで user-defined（ユーザーが定義した）にする。「user-defining」は関数が定義する側になる。「users-defined」は、前に置く説明の名詞に複数の -s を付けている。「user-define」は動詞の原形のままで、名詞を説明する形になっていない。"
    mistake_ja: "「ユーザーが定義する」という日本語から、-ing の user-defining を選びやすい。9-2 と同じく、説明される名詞（functions）が動作を受ける側なら過去分詞。"
  - key: up-to-date-copy
    type: fill_blank
    source: cli
    context_ja: コマンドの出力
    prompt_ja: "（ ）の語句を、名詞の前に置く形にして空所に入れてください（ハイフンを使う）。"
    sentence: "Your local branch is out of date. Pull the latest changes to get an ____ copy. (up to date)"
    accepted: ["up-to-date"]
    hint_ja: "空所は名詞 `copy` の前。「名詞の前ではつなぎ、be 動詞の後ろでは外すことが多い」の表を見直し、1 つめの文の `out of date` の書き方とも比べる。"
    explanation_ja: "名詞 copy の前に置いて「最新のコピー」とするので、up to date をハイフンでつないで up-to-date にする。1 つめの文の out of date（古い）は be 動詞の後ろにあるので、ハイフンが無い。空所の前の an は、up の頭の母音の音に合わせた形。"
    mistake_ja: "be 動詞の後ろと同じ up to date のまま入れやすい。名詞の前に置くときは、3 語をハイフンでつないで 1 つの説明にする。"
  - key: long-running-queue
    type: reorder
    source: docs
    context_ja: 運用の手順
    prompt_ja: "「長く動くジョブは、別のキューに入れる。」という意味になるように並べ替えてください。"
    tokens: ["queue.", "jobs", "Put", "a", "long-running", "in", "separate"]
    answers:
      - ["Put", "long-running", "jobs", "in", "a", "separate", "queue."]
    hint_ja: "命令の文なので、動詞から始める。ハイフンでつないだ語をどの名詞の前に置くかは、日本語の「長く動く」がかかる語で決める。"
    explanation_ja: "命令の Put（入れる）で始め、何を：long-running jobs（長く動くジョブ）、どこに：in a separate queue（別のキューに）と続ける。long-running は 1 つの説明なので、説明する名詞 jobs の前に置く。"
    mistake_ja: "Put jobs in a separate long-running queue. と組むと、長く動くのがキューになり、意味が変わる。ハイフンでつないだ説明は、すぐ後ろの名詞にかかる。"
---

## ハイフンは「ここまでで 1 つの説明」のしるし

::figure{#long-running-structure}

`a long-running job` は、`long`（長く）と `running`（動く）をハイフンでつないで 1 つの説明にし、`job` の前に置いた形。「長く動くジョブ」と読む。14-1 の名詞の重なりの中にあっても、ハイフンでつないだ語は 1 語として扱い、右から読むときも 1 つにまとめる（`a long-running background job` は、ジョブ ← バックグラウンドの ← 長く動く）。

::example{#long-running-job}

9-1 では「1 語なら名詞の前、ほかの語を連れていれば後ろ」と読んだ。ハイフンでつなぐと、語を連れた説明を 1 語のようにまとめて、名詞の前に置ける。

| 前に置く | 後ろから説明する |
| --- | --- |
| `a long-running job` | `a job that runs for a long time`（長く動くジョブ） |
| `a well-tested library` | `a library that is well tested`（よくテストされたライブラリ） |
| `a high-traffic endpoint` | `an endpoint with high traffic`（通信量の多いエンドポイント） |

## よく出る形

- 副詞・形容詞 + -ing / 過去分詞：`long-running`（長く動く）、`well-tested`（よくテストされた）、`well-known`（よく知られた）
- 名詞 + 過去分詞：`cloud-hosted`（クラウドに置かれた）、`community-maintained`（コミュニティが保守する）
- 名詞 + 形容詞：`human-readable`（人が読める）、`CPU-intensive`（CPU を多く使う）
- 形容詞 + 名詞：`third-party`（サードパーティの、外部の）、`real-time`（リアルタイムの）、`high-level`（高水準の、上位の）、`open-source`（オープンソースの）
- 語句をまとめたもの：`up-to-date`（最新の）、`end-to-end`（最初から最後までを通す）、`out-of-memory`（メモリ不足の）
- 動詞 + 副詞から：`built-in`（組み込みの）、`opt-in`（自分で選んで加わる。8-1 の句動詞 opt in から）

-ing か過去分詞かは、9-2 と同じく、説明される名詞が動作をする側か受ける側かで決まる。`a long-running job` はジョブが動く側、`a well-tested library` はライブラリがテストされる側。13-3 の `a parsing error`（解析のエラー）のように、-ing が「〜の・〜するための」を表す形もある。名詞の前で迷ったら、名詞が動作をする側か受ける側かを先に確かめる。

## 名詞の前ではつなぎ、be 動詞の後ろでは外すことが多い

7-4 で、`up to date`（最新の）が名詞の前に来ると `an up-to-date list` になることを見た。ほかの語も同じで、ハイフンでつなぐのは名詞の前に置くとき。be 動詞の後ろや文の終わりでは、ハイフンを外して書くことが多い。

| 名詞の前：つなぐ | それ以外：外す |
| --- | --- |
| `an up-to-date README` | `Keep the README up to date.` |
| `a well-known issue` | `This issue is well known.` |
| `end-to-end tests` | `Test the checkout flow end to end.` |

::example{#up-to-date-readme}

ただし、`read-only`・`built-in` は、be 動詞の後ろでもハイフンのまま書くのがふつう（`This file is read-only.`）。どちらになるかは語ごとに決まっているので、こうした語は 1 語として覚える。

::example{#read-only-fs}

::example{#third-party-deps}

## -ly の副詞は、つながない

`newly created`（新しく作った）・`fully qualified`（完全修飾の）・`publicly available`（公開されている）のように、-ly で終わる副詞と後ろの語は、名詞の前でもハイフンでつながないのがふつう。-ly の形で副詞だと分かるので、つながなくても 1 つの説明として読めるため。

::example{#newly-created}

:::note{tone="pitfall"}
コマンドのオプション（`--dry-run`）・設定のキー（`max-retries`）・ファイル名（`user-settings.json`）のハイフンは、名前の一部。この節の「2 語以上で 1 つの説明」ではないので、そのまま 1 つの名前として読む。
:::
