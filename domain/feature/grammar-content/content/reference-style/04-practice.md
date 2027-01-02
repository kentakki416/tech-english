---
key: reference-style.practice
title: 練習：省いた語を補って読む
summary: 主語を省いた文は、どこに書いてあるか（項目の説明・表・見出し・出力の行・変更履歴・PR・エラー）と、頭の語の形（-s の動詞・原形・過去分詞・-ing・名詞・形容詞）で、補う語が変わる。補った文が通るかと、誰が何をするか・いつのことかが元の文と同じかを確かめる。
kind: practice
minutes: 9
status: published
examples:
  - id: download-entry
    source: api_reference
    context_ja: "`download()` の説明と、引数の表の `retries` の行"
    en: "[[Downloads]] the file to a temporary folder and [[returns]] its path. `retries`: [[The number of times]] to try again after a network error. [[Optional]]."
    ja: "ファイルを一時フォルダに落とし、そのパスを返す。retries：ネットワークのエラーの後に、やり直す回数。指定しなくてよい。"
  - id: changelog-adds-removes
    source: changelog
    context_ja: リリースノートの項目
    en: "[[Adds]] a `--json` flag to `status`. [[Removes]] the `--plain` flag, which was deprecated in v2."
    ja: "この版で、status に --json フラグを足す。v2 で非推奨になった --plain フラグを消す。"
  - id: pr-fixes-retries
    source: pull_request
    context_ja: PR の説明の最初の行
    en: "[[Fixes]] #482. [[Retries]] the upload once before showing an error."
    ja: "この PR は #482 を直す。この PR を入れると、アプリは、エラーを出す前にアップロードを 1 回やり直す。"
  - id: error-failed-free
    source: error_message
    en: "[[Failed to]] write `cache.db`: disk full. [[Free]] some space and try again."
    ja: "cache.db を書けなかった：ディスクがいっぱい。空きを作って、もう一度試す。"
exercises:
  - key: timeout-zero-waits
    type: choice
    source: api_reference
    context_ja: HTTP のクライアントの引数 `timeout` の説明
    prompt_ja: "この説明の意味として正しいものはどれですか。"
    sentence: "The number of seconds to wait for a reply. Defaults to `10`. If `0`, waits without a limit."
    choices:
      - "返事を待つ秒数。10 秒にするのがよく、0 にすると、待たずにすぐ返る"
      - "返事を待った秒数を返す。ふつうは 10 で、0 なら、制限なく待った"
      - "返事を待つ秒数。指定しなければ 10 秒で、0 にすると、いつまでも待つ"
      - "返事を待つ秒数。指定しなければ制限なく待ち、0 にすると 10 秒待つ"
    answer: 2
    hint_ja: "物差しの表の、名詞のかたまり・Defaults to・引数の説明の -s の動詞の行を見直す。"
    explanation_ja: "1 つめの文は、This field is を補う名詞のかたまりで、この引数の値は「返事を待つ秒数」（26-2）。Defaults to 10 は「指定しなければ 10」（26-1）。If 0, waits without a limit. は、If (it is) 0,（15-3）の後ろに、この引数を付けたクライアントがすること（waits）が続く形で、「0 にすると、制限なく待つ」（26-1）。「10 秒にするのがよく、…すぐ返る」は、Defaults to を勧める値と読み、without a limit（制限なく）を「待たない」と逆に読んだもの。「待った秒数を返す」は、名詞のかたまりを、Returns のように返す値と読み、waits も過去のことにしたもの。「指定しなければ制限なく待ち、0 にすると 10 秒待つ」は、Defaults to 10 と If 0 の後ろを入れ替えたもの。"
    mistake_ja: "0 を「待ち時間 0 秒」と考えて、すぐ返ると読みやすい。If 0, の後ろの waits without a limit が、0 のときにすること（制限なく待つ）を言っている。"
  - key: changelog-updates-drops
    type: choice
    source: changelog
    context_ja: リリースノートの項目
    prompt_ja: "この 2 つの文の意味として正しいものはどれですか。"
    sentence: "Updates to `config.yaml` now take effect without a restart. Drops support for Node 18."
    choices:
      - "config.yaml への変更は、再起動しなくても効くようになった。この版で、Node 18 への対応をやめる"
      - "この版で config.yaml を書き換え、再起動しなくても効くようにした。Node 18 への対応をやめる"
      - "config.yaml への変更は、再起動しなくても効くようになった。Node 18 は、この版への対応をやめる"
      - "config.yaml への変更は、再起動しなくても効くようになった。Node 18 への対応をやめるよう、利用者に求める"
    answer: 0
    hint_ja: "物差しの表の、-s の語の後ろに文の動詞がある行と、変更履歴の -s の動詞の行を見直す。"
    explanation_ja: "1 つめの文の Updates は、後ろの to config.yaml が飾りで、文の動詞 take（effect）が続くので、主語の名詞（変更）で、「config.yaml への変更は、…効く」（26-1）。take に -s が無いのも、主語の Updates が複数だから。2 つめの文の Drops は、後ろが support（何を）で、主語の This release を省いた動詞で、「この版で、Node 18 への対応をやめる」。「この版で config.yaml を書き換え」は、Updates を、主語を省いた動詞と読んだもの。そう読むと、後ろの take effect が余る。「Node 18 は、この版への対応をやめる」は、省いた主語を、後ろの Node 18 と読んだもの。Node 18 は、Drops support for の「何の」に当たる。「利用者に求める」は、Drops を読む人への指示と読んだもの。読む人への指示なら、-s の無い原形になる。"
    mistake_ja: "リリースノートの項目は動詞から始まる、と覚えていると、Updates も「更新する」と読みやすい。後ろに文の動詞（take）があれば、Updates は主語の名詞。"
  - key: pr-adds-dry-run
    type: fill_blank
    source: pull_request
    context_ja: PR の説明
    prompt_ja: "「この PR は、migrate に --dry-run フラグを足す。」という意味になるように、（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "____ (add) a `--dry-run` flag to `migrate`."
    accepted: ["Adds"]
    hint_ja: "物差しの表の、変更履歴・PR の -s の動詞の行と、原形の行を見直す。和文の主語が何かを確かめる。"
    explanation_ja: "和文に主語（この PR は）があり、今の決まった中身の説明なので、This PR adds ... の主語を省いた -s の付いた現在形の Adds（26-4）。原形の Add も、PR の題やコミットメッセージではふつうに使う（4-1）が、「この PR を当てると、足す」と読む書き方で、主語を書かない。和文のように「この PR は」と主語を入れて訳す説明の文には、-s の付いた Adds が合う。Added は、変更履歴の We を省いた過去形（6-4）で、「足した」になる。"
    mistake_ja: "4-1 のコミットメッセージの Add ... につられて、原形にしやすい。和文のように主語を「この PR は」と補う説明の文なら、-s の付いた Adds。"
  - key: whether-to-show-failed
    type: reorder
    source: api_reference
    context_ja: ジョブの一覧の画面の設定 `show_failed` の説明
    prompt_ja: "「失敗したジョブを、一覧に出すかどうか。」という意味になるように並べ替えてください。"
    tokens: ["in", "Whether", "failed", "show", "the", "to", "jobs", "list."]
    answers:
      - ["Whether", "to", "show", "failed", "jobs", "in", "the", "list."]
    hint_ja: "物差しの表の Whether to の行を見直し、大文字で始まる語から組む。"
    explanation_ja: "true か false を取る項目の説明は、Whether to + 動詞 で「〜するかどうか」（26-2・18-2）。to の後ろに show（出す）、何を出すかの failed jobs（失敗したジョブ。failed は jobs の前の 1 語の過去分詞。9-1）、どこにの in the list.（一覧に）を続ける。Whether to show jobs failed in the list. も語からは組めるが、「一覧の中で失敗したジョブ」になり、和文の「一覧に出す」と合わない。"
    mistake_ja: "説明の文は動詞から始める、と覚えていると、show を頭に置きたくなる。語の中で大文字で始まるのは Whether だけなので、Whether to から組む。"
  - key: pr-closes-shows
    type: choice
    source: pull_request
    context_ja: PR の説明
    prompt_ja: "2 つめの文の Shows に補う主語として、正しいものはどれですか。"
    sentence: "Closes #215. Shows a warning when an upload is larger than 100 MB."
    choices:
      - "この PR。PR が、100 MB を超えるアップロードがあると、レビューする人に警告を出す"
      - "この PR の変更を入れた後のアプリ。100 MB を超えるアップロードのときに、警告を出す"
      - "100 MB を超えるアップロード。そのアップロードが、自分で警告を出す"
      - "#215 の Issue。Issue が、100 MB を超えるアップロードに警告を出すよう求めている"
    answer: 1
    hint_ja: "物差しの表の、変更履歴・PR の -s の動詞の 2 つの行を見直し、動詞が変更そのもの（足す・消す・直す）か、変更を入れた後の動きかを確かめる。"
    explanation_ja: "1 つめの文の Closes は、This PR closes #215. と補い、この PR をマージすると #215 が閉じる。2 つめの文の Shows は、This PR shows a warning ... と補うと、PR が自分で警告を出すことになる。This PR shows ... と書いてある説明もあるが、そのときも、警告を出すのは、この PR の変更を入れた後のアプリで、「100 MB を超えるアップロードのときに、警告を出す」（26-4）。-s の形が同じでも、2 つの文に同じ主語を補えるとは限らない。「この PR。PR が…警告を出す」は、1 つめの文の主語を、そのまま 2 つめの文にも補い、PR が、レビューする人に警告を出すと読んだもの。警告は、アップロードのときに出るもので、レビューの話ではない。「そのアップロードが、自分で警告を出す」は、when のかたまりの中の an upload を、Shows の主語と読んだもの。an upload は、when のかたまりの中の is の主語。「#215 の Issue が…求めている」は、すぐ前の #215 を主語と読んだもの。#215 は、Closes の「何を」。"
    mistake_ja: "1 つめの文に This PR を補ったので、2 つめの文にも This PR を補いやすい。PR がすること（閉じる・足す・直す）か、変更を入れた後のアプリがすること（警告を出す・やり直す）かで、補う主語を見分ける。"
---

## 物差し：書かれている場所・頭の形と、補う語

| 書かれている場所と、頭の形 | 補う語と読み方 |
| --- | --- |
| 項目の説明の、-s の動詞（`Returns the new user.`） | This method：このメソッドは〜する（3-1・26-1） |
| 引数の説明の、-s の動詞（`If true, overwrites ...`） | その引数を付けたメソッド：付けると、〜する、のことがある。`Accepts ...` のように引数そのものを補うこともある（26-1） |
| `Defaults to` + 値（`Defaults to 30.`） | This option：指定しなければ〜になる（26-1） |
| -s の語の後ろに、文の動詞（`Logs rotate every day.`） | 補わない（-s の語が主語の名詞）：〜は…する。if・when・that などのかたまりの中の動詞と、and・or で -s の語と並べた動詞（`Downloads ... and returns ...`）は、文の動詞に数えない（26-1） |
| 項目の説明の、名詞のかたまり（`The ID of the user.`） | This field is：この項目は〜（26-2） |
| 項目の説明の、形容詞・過去分詞（`Optional.`、`Required when ...`） | This field is：〜だ・〜される（26-2・6-4） |
| `Whether to` + 動詞（`Whether to skip ...`） | This option sets：〜するかどうか。ふつう、true なら〜する（26-2） |
| 項目の説明の頭の `Used to` + 動詞（`Used to sign ...`） | This value is：〜するのに使う。後ろに be が続き、昔と比べるなら、以前は〜だった（26-2・6-3） |
| 見出しの -ing・原形・名詞（`Installing the CLI`） | 補わない（題）：〜する・〜のしかた。-ing + 名詞なら、〜している（名詞）のこともある（26-3） |
| 出力の行の -ing（`Building the app...`） | The tool is：〜している（途中）。時の語（`Retrying in 5 seconds...`）が付くと、これから〜する（26-3・21-3） |
| 出力の行の -ed + 何を（`Removed 4 old builds.`） | The tool：〜した（終わった知らせ）（26-3） |
| 変更履歴・PR の、-s の動詞で、変更そのもの（`Adds a --json flag.`、`Fixes #482.`） | This release・This PR：この版で〜する・この PR は〜する（26-4） |
| 変更履歴・PR の、-s の動詞で、変更を入れた後の動き（`Retries the upload once ...`） | 変更を入れた後のアプリ：入れると、アプリが〜する（26-4） |
| 変更履歴の、-ed + 何を（`Fixed a crash.`） | We：〜した（6-4） |
| エラーの `Failed to`、`Could not`（`Could not connect ...`） | The app：〜できなかった（5-1・12-3） |
| エラーの `Expected` + 何を、`got` + 何を（`Expected a number, got "ten".`） | The command：〜のはずが、…だった。The command expected ... と補って通り、受け身ではない（26-4） |
| `Note:`、`Warning:` | 補わない（後ろの文の題）：注意・気をつけること（26-4） |
| 原形で、手順・エラーの次の一手（`Check the file owner.`、`Run ...`） | 補わない（読む人への指示）：〜する・してください（4-1） |
| 原形で、コマンドのヘルプのフラグ・コミットメッセージ・PR の題（`Suppress progress messages.`、`Fix crash on startup`） | そのフラグ・そのコミット：付けると・当てると、〜する、のことが多い。フラグを補って通らない原形（`Use with care.`）は、読む人への指示（4-1・26-1） |

## 手順：場所と形から補い、補った文を確かめる

1. どこに書いてある文かを見る（項目の説明・表の欄・見出し・出力の行・変更履歴・PR・エラー）
2. 頭の語の形を見る。-s で終わる語は、後ろに文の動詞（if・when・that などのかたまりの中の動詞と、and でつないだ 2 つめの動詞を除く）があれば、主語の名詞のことが多い。原形は、手順やエラーでは読む人への指示、コマンドのヘルプやコミットメッセージでは、そのフラグ・コミットがすることのことが多い
3. 物差しの表の語を補って、文として通るかを確かめる。通らなければ、ほかの読み（名詞か動詞か・受け身か・進行形か・見出しか出力か）を試す
4. 補った文で、誰が何をするか（メソッドか・読む人か・書いた側か・変更を入れた後のアプリか）と、いつのことか（今の決まり・途中・以前）が、元の文と同じかを確かめる

::example{#download-entry}

1 つめの文の Downloads と returns は、どちらも主語の This method を省いた -s の動詞で、メソッドが落とし、パスを返す。`retries` の行は、名詞のかたまり（やり直す回数）と形容詞（Optional）の説明で、This field is を補う。

::example{#changelog-adds-removes}

リリースノートの項目でも、-s の動詞で始まる文は、This release（この版）を主語に補うと読めることが多い。`which was deprecated in v2` は、`--plain` フラグの説明（第 10 章）で、v2 のときに非推奨になった。6-4 の `Fixed a crash.` のように、We を省いた過去形で書くリリースノートもある。どちらで書いても、この版で変わったことを言っている。

::example{#pr-fixes-retries}

1 つめの `Fixes` は、This PR（この PR）を補い、この PR が #482 を直す。2 つめの `Retries` は、This PR を補うと、PR が自分でアップロードをやり直すことになる。`This PR retries ...` と書く説明もあるが、そのときも、やり直すのは、この PR の変更を入れた後のアプリ。-s の形が同じでも、同じ主語を補えるとは限らない。動詞が変更そのもの（足す・消す・直す）か、変更を入れた後の動き（やり直す・出す）かで見分ける。PR の題とコミットメッセージの 1 行目は、4-1 のとおり原形（`Fix ...`）で書くことも多い。

::example{#error-failed-free}

`Failed to write ...` は、12-3 のとおりアプリを主語に補い、「書けなかった」。`disk full` は、`The disk is full.` の主語の冠詞と be を省いた形（6-4 と同じ省き方）。`Free some space` は原形で始まる命令形で、空きを作るのは読む人。
