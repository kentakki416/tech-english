---
key: imperatives.do-not-and-make-sure
title: 禁止と確認 ── Do not / Never / Avoid / Make sure
summary: Do not / Don't / Never + 動詞の原形は「〜しない」、Avoid + -ing は「〜するのを避ける」。Make sure / Ensure は「〜であることを確かめる（そうなっているようにする）」。手順書の注意書きを読み落とさないための形。
kind: read
minutes: 10
status: published
examples:
  - id: do-not-commit-env
    source: docs
    context_ja: README の注意書き
    en: "[[Do not commit]] the `.env` file to the repository."
    ja: "`.env` ファイルをリポジトリにコミットしない。"
  - id: never-share-key
    source: docs
    context_ja: API キーの扱いの説明
    en: "[[Never share]] your secret key in a public channel."
    ja: "秘密鍵を、公開のチャンネルで決して共有しない。"
  - id: avoid-calling-in-loop
    source: docs
    context_ja: 性能についての手引き
    en: "[[Avoid calling]] this method inside a loop."
    ja: "このメソッドをループの中で呼ぶのは避ける。"
  - id: make-sure-docker
    source: docs
    context_ja: README の「必要なもの」
    en: "[[Make sure]] Docker is running before you start the containers."
    ja: "コンテナを起動する前に、Docker が動いていることを確かめる。"
  - id: ensure-node-version
    source: docs
    en: "[[Ensure that]] your Node.js version matches the one in `.nvmrc`."
    ja: "Node.js のバージョンが、`.nvmrc` に書かれたものと一致していることを確かめる。"
  - id: note-overwrites
    source: docs
    en: "[[Note that]] this command overwrites existing files."
    ja: "このコマンドは、すでにあるファイルを上書きすることに注意する。"
figures:
  - id: make-sure-structure
    kind: sentence_diagram
    sentence: "Make sure Docker is running."
    segments:
      - { text: "Make sure", role: base_verb, label_ja: "確かめる（命令形）" }
      - { text: "Docker is running", role: object, label_ja: "確かめる中身（主語 + 動詞のある文）" }
    caption_ja: "Make sure の後ろには、確かめる中身が文の形（主語 + 動詞）で来る。間に that を入れることもある。"
exercises:
  - key: avoid-using-root
    type: choice
    source: docs
    context_ja: サーバーの設定の手引き
    prompt_ja: "空所に入る最も適切なものを選んでください。"
    sentence: "____ using the root user for daily work."
    choices: ["Do not", "Avoid", "Never", "Make sure"]
    answer: 1
    hint_ja: "空所のすぐ後ろの `using` の形に目を付ける。この節の表と見出しで、4 つの語のそれぞれの後ろに動詞の原形・-ing・文のどれが来るかを確かめる。"
    explanation_ja: "空所の後ろが -ing の using なので、-ing を後ろに取る Avoid（〜するのを避ける）が入る。Do not と Never の後ろは動詞の原形（Do not use ...）。Make sure の後ろには、主語と動詞のある文が来る。"
    mistake_ja: "意味だけで考えると Do not や Never も入りそうに見える。空所の後ろの形（-ing か、原形か）を見て決める。"
  - key: make-sure-backup
    type: choice
    source: docs
    prompt_ja: "この文の意味として正しいものはどれですか。"
    sentence: "Make sure that the backup has finished before you delete the old volume."
    choices:
      - "古いボリュームを消す前に、バックアップを始めておく"
      - "バックアップが終わったら、古いボリュームは自動で消える"
      - "バックアップが終わる前に、古いボリュームを消しておく"
      - "古いボリュームを消す前に、バックアップが終わっていることを確かめる"
    answer: 3
    hint_ja: "`Make sure that ...` の意味を「確認：Make sure / Ensure / Be sure to」の表で確かめてから、`before` のかたまりが何と何の順番を表しているかを考える。"
    explanation_ja: "Make sure that ...（〜であることを確かめる）の中身は the backup has finished（バックアップが終わっている）。before you delete the old volume は「古いボリュームを消す前に」。「バックアップを始めておく」は has finished（終わっている）を読み落としている。自動で何かが起きるとは書いていないので「古いボリュームは自動で消える」は違う。「バックアップが終わる前に、古いボリュームを消しておく」は順番が逆。"
    mistake_ja: "before の後ろの delete を先にやることだと思うと、「バックアップが終わる前に、古いボリュームを消しておく」のように順番を取り違える。before ... は「〜する前に」で、文の本体（確かめること）が先。"
  - key: do-not-edit-generated
    type: fill_blank
    source: code_comment
    prompt_ja: "（ ）の動詞を正しい形にして、空所に入れてください（1 語）。"
    sentence: "// Do not ____ (edit) this file by hand. It is generated automatically."
    accepted: ["edit"]
    hint_ja: "「禁止：Do not / Don't / Never + 動詞の原形」の表の `Do not commit ...` を見て、`Do not` のすぐ後ろの動詞に何かが付くか（付かないか）を確かめる。"
    explanation_ja: "Do not の後ろは動詞の原形なので edit。ほかのツールが作ったファイルの先頭によくあるコメントで、「手で書き換えない（書き換えても、次に作り直されたときに消える）」という注意。"
    mistake_ja: "edits や editing にしやすい。Do not / Don't / Never の後ろの動詞は、主語や時に関係なく原形のまま。"
  - key: never-run-on-production
    type: reorder
    source: docs
    prompt_ja: "「本番のデータベースでは、このスクリプトを決して実行しない。」という意味になるように並べ替えてください。"
    tokens: ["script", "on", "Never", "production", "this", "the", "run", "database"]
    answers:
      - ["Never", "run", "this", "script", "on", "the", "production", "database"]
    hint_ja: "「禁止：Do not / Don't / Never + 動詞の原形」の例文 `Never share your secret key in a public channel.` と同じ順に組む。「本番のデータベースで」に当たるかたまりをどこに置くかを考える。"
    explanation_ja: "Never（決して〜しない）を文の頭に置き、動詞の原形 run を続ける。何を this script、どこで on the production database（本番のデータベースで）の順。"
    mistake_ja: "日本語の「本番のデータベースでは」を先に置きたくなるが、大文字の Never が文の頭に来る。また、Never は動詞の前に置く（Run never ... は誤り）。"
---

## 禁止：Do not / Don't / Never + 動詞の原形

やってはいけないことは、命令形の前に `Do not` / `Don't` / `Never` を付けて書く。後ろの動詞は原形のまま。

| 形 | 意味 | 強さ |
| --- | --- | --- |
| `Do not commit ...` / `Don't commit ...` | 〜しない（でください） | 手順書のふつうの禁止 |
| `Never share ...` | 決して〜しない | Do not より強い。どんなときも、一度もしない |
| `Avoid calling ...` | 〜するのを避ける | 禁止より弱い。できるだけしない、という強い勧め |

強さの順は `Never` ＞ `Do not` ＞ `Avoid`。`Do not` と `Don't` は同じ意味。注意を目立たせたいときは、大文字で `DO NOT` と書くこともある。

::example{#do-not-commit-env}

::example{#never-share-key}

## Avoid の後ろは -ing

`Avoid` の後ろには、動詞の -ing の形（動詞を名詞として使う形）が来る。`Avoid to call` とは書かない。

::example{#avoid-calling-in-loop}

`Avoid` は「禁止」というより、「しないほうがよい」という強い勧め。どうしても必要な場面でそうすることまでは禁じていないことが多い。

## 確認：Make sure / Ensure / Be sure to

| 形 | 後ろに来るもの | 意味 |
| --- | --- | --- |
| `Make sure (that) ...` | 主語 + 動詞のある文 | 〜であることを確かめる（そうなっているようにする） |
| `Ensure (that) ...` | 主語 + 動詞のある文 | 同じ意味で、少し硬い言い方 |
| `Be sure to ...` | 動詞の原形 | 忘れずに〜する |

::figure{#make-sure-structure}

::example{#make-sure-docker}

::example{#ensure-node-version}

:::note{tone="pitfall"}
手順書の `Make sure` は、「確かめる」だけでなく「そうなっているようにしておく」まで含むことが多い。`Make sure Docker is running.` は、動いていなければ起動しておく、という意味で読む。確かめて終わりにしない。
:::

## Note that：読み流さない合図

::example{#note-overwrites}

`Note that ...`（〜に注意する）の後ろには、手順の落とし穴が来ることが多い。ここは急いでいても読む。
