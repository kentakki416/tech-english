# domain/feature/grammar-content（`@repo/grammar-content`）

文法の解説書の教材の正本と、教材の書き方の手引き。

## 目次

- [この package](#この-package)
- [ファイルの形](#ファイルの形)
- [節の書き方](#節の書き方)
- [例文](#例文)
- [構文図](#構文図)
- [確認問題](#確認問題)
- [本文の記法](#本文の記法)
- [数の決まり](#数の決まり)
- [キーを変えない](#キーを変えない)
- [下書きと公開](#下書きと公開)
- [確かめるコマンド](#確かめるコマンド)
- [package の作り](#package-の作り)

## この package

- `content/` の Markdown と YAML が教材の正本。build のときに検査して、本文を決まったブロックの JSON にほどいた `dist/catalog.json` を作る。検査に落ちたら build とテストが失敗する
- api が `loadGrammarCatalog()` で `dist/catalog.json` を読んで配信し、採点する。web はこの package を直接読まない（api から受け取る）
- **カタログは正解（`answer`・`answers`・`accepted`）と解説を含む。ブラウザにそのまま渡さない**

## ファイルの形

```mermaid
flowchart TD
    book["content/_book.yaml<br/>部と章の順"] --> chapter["content/{章}/_chapter.yaml<br/>章の情報と節の順"]
    chapter --> section["content/{章}/{番号}-{節の名前}.md<br/>節（frontmatter + 本文）"]
    chapter --> test["content/{章}/test.yaml<br/>章末テスト"]
```

| パス | 中身 |
| --- | --- |
| `_book.yaml` | 部（`key`・`title`・`level`）と、部ごとの章の順（`chapters`）。第 2 部以降は、章を書いたら部ごと足す |
| `{章のキー}/_chapter.yaml` | 章の名前・1 行の説明・必要なプラン・この章で身に付くこと・節の順 |
| `{章のキー}/{番号}-{節の名前}.md` | 節。`---` で囲んだ frontmatter に例文・図・確認問題、その後に本文。番号は 2 桁（`01-basics.md`）で、ファイル名の順が節の順になる。章のディレクトリにこの形でない `.md`（`5-extra.md`・`05_extra.md`・`extra.md` など）を置くとエラー |
| `{章のキー}/test.yaml` | 章末テスト |

知らない項目はどのファイルでもエラーになる（書き間違いを見逃さないため）。

`_book.yaml`：

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `parts[].key` | 必須 | 英小文字・数字・`-` |
| `parts[].title` | 必須 | 部の名前 |
| `parts[].level` | 必須 | `basic`（基礎）/ `intermediate`（中級） |
| `parts[].chapters` | 必須 | 章のキーの並び（1 つ以上）。本の中で重複しない。章の通し番号はこの順で決まる |

`_chapter.yaml`：

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `key` | 必須 | ディレクトリ名と同じ。英小文字・数字・`-`、100 文字まで |
| `title` | 必須 | 章の名前 |
| `description` | 必須 | 1 行の説明 |
| `required_plan` | 必須 | `free` / `pro` |
| `goals_ja` | 必須 | この章で身に付くこと（3〜6 個） |
| `sections` | 必須 | 節のキーの並び（3〜5 個）。ディレクトリの節のファイルの順と同じにする |

`test.yaml`：

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `key` | 必須 | `{章のキー}.test` |
| `title` | 必須 | 例「章末テスト：受動態」 |
| `minutes` | 必須 | 目安の分（5〜20） |
| `status` | 必須 | `draft` / `published`（[下書きと公開](#下書きと公開)） |
| `exercises` | 必須 | 確認問題と同じ形（[確認問題](#確認問題)）で 8〜10 問。3 形式がそろう。`hint_ja` は書けない（力を測るため。書くとエラー） |

## 節の書き方

frontmatter の項目：

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `key` | 必須 | `{章のキー}.{節の名前}`。節の名前はファイル名の `NN-` の後ろと同じ（`01-basics.md` なら `passive-voice.basics`）。節の名前に `test` は使えない（章末テストの URL と重なる） |
| `title` | 必須 | 節の名前 |
| `summary` | 必須 | 要約（目次と節の上に出る） |
| `kind` | 必須 | `read`（読む節）/ `practice`（解く節） |
| `minutes` | 必須 | 本文と確認問題を合わせた目安の分（3〜15） |
| `status` | 必須 | `draft` / `published` |
| `examples` | 必須 | 例文（4〜6 個。[例文](#例文)） |
| `figures` | 任意 | 構文図・挿絵（[構文図](#構文図)） |
| `exercises` | 必須 | 確認問題（[確認問題](#確認問題)） |

| `kind` | 中身 | 確認問題 |
| --- | --- | --- |
| `read`（読む節） | 新しい文法の説明・例文・構文図 | 3〜5 問 |
| `practice`（解く節） | 章の内容をまとめて使う練習。短い説明 | 4〜5 問 |

## 例文

```yaml
examples:
  - id: callback-called
    source: api_reference
    context_ja: コールバックの説明
    en: "This callback [[is called]] after each render."
    ja: "このコールバックは、毎回の描画の後に呼ばれる。"
```

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `id` | 必須 | 英小文字・数字・`-`。節の中で重複しない。本文の `::example{#id}` で引く |
| `source` | 必須 | 出どころ（下の表） |
| `context_ja` | 任意 | 場面の説明（「PR のレビューのコメント」など） |
| `en` | 必須 | 英文。その節で学ぶ文法の部分を `[[...]]` で囲む（1 つ以上・入れ子にしない）。`[[...]]` の中に `[`・`]` は書けない |
| `ja` | 必須 | 和訳 |
| `code` | 任意 | コードのコメントの文なら、コードごと書く。`en` の文（`[[` `]]` を除いたもの）がそのまま入っていなければ注意が出る |

`source` は 12 種類。画面では日本語の札（「API リファレンス」「エラーメッセージ」など）で出る。

| `source` | どんな文か |
| --- | --- |
| `api_reference` | API のリファレンス |
| `changelog` | リリースノート・変更履歴 |
| `chat` | チャットでのやりとり |
| `cli` | コマンドの出力・ヘルプ |
| `code_comment` | コードのコメント |
| `code_review` | PR のレビューのコメント |
| `commit_message` | コミットメッセージ |
| `docs` | ドキュメント・手順書 |
| `error_message` | エラーメッセージ |
| `issue` | Issue（不具合の報告・提案） |
| `log` | ログ |
| `pull_request` | PR の説明 |

- **例文は自作する。** 実在の製品の文書・エラーメッセージを写さない。製品名・会社名・人名を使わない

## 構文図

```yaml
figures:
  - id: passive-structure
    kind: sentence_diagram
    sentence: "The request was rejected by the server."
    segments:
      - { text: "The request", role: subject, label_ja: "主語（される側）" }
      - { text: "was", role: be, label_ja: "be 動詞（時制を持つ）" }
      - { text: "rejected", role: past_participle, label_ja: "過去分詞" }
      - { text: "by the server", role: agent, label_ja: "する側（書かないことが多い）" }
    caption_ja: "受動態の骨組み。時制は be 動詞が持ち、する側は by で添える。"
```

- `segments`（2 つ以上）の `text` を空白でつなぐと `sentence` になる（最後のピリオドは無くてよい）
- `id` は節の中で重複しない。本文の `::figure{#id}` で引く

`role` は 18 種類。S・V・O・C・M の札が付くのは次の 5 つ。

| `role` | 札 | 使いどころ |
| --- | --- | --- |
| `subject` | S | 主語 |
| `verb` | V | 動詞 |
| `object` | O | 目的語（何を） |
| `complement` | C | 補語（主語・目的語がどんなものか） |
| `modifier` | M | 飾り（いつ・どこで・何のために など） |
| `agent` | | 受動態の `by ~`（する側） |
| `auxiliary` | | 時制や否定を持つ `do` / `does` / `did` など |
| `base_verb` | | 動詞の原形（命令形・助動詞の後ろ） |
| `be` | | be 動詞 |
| `connector` | | 文や語をつなぐ語（`and` / `if` / `when` など） |
| `determiner` | | 冠詞など名詞の前に付く語（`a` / `the` / `this`） |
| `head` | | 名詞のかたまりの中心の名詞 |
| `modal` | | 助動詞（`can` / `must` / `will` など） |
| `not` | | 否定の `not` |
| `particle` | | 句動詞の小さな語（`back` / `off` / `out`） |
| `past_participle` | | 過去分詞 |
| `preposition` | | 前置詞 |
| `there` | | `There is ~` の `There`（形を整える語） |

挿絵は `kind: illustration` で書く。ファイルは `apps/web/public/grammar/illustrations/` に置き、150KB 以下にする（無い・大きすぎると `check` と `test` がエラーにし、CI で止まる。build は挿絵を見ない。[package の作り](#package-の作り)）。

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `id` | 必須 | 構文図と同じ |
| `src` | 必須 | `/grammar/illustrations/{名前}.{svg / webp / png}` |
| `alt` | 必須 | 代わりの文 |
| `width`・`height` | 必須 | 画像の大きさ（px） |
| `caption_ja` | 任意 | 図の説明 |

## 確認問題

3 形式。共通の項目：

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `key` | 必須 | 英小文字・数字・`-`。節（章末テスト）の中で重複しない |
| `type` | 必須 | `choice` / `reorder` / `fill_blank` |
| `source` | 必須 | 例文と同じ 12 種類 |
| `context_ja` | 任意 | 場面の説明 |
| `prompt_ja` | 必須 | 問い |
| `explanation_ja` | 必須 | 解説。なぜ正解か、なぜほかが違うかの両方を書く |
| `mistake_ja` | 必須 | よくある間違いとその理由（間違えたときに解説と一緒に出る） |
| `hint_ja` | 任意 | 節の確認問題だけ（章末テストに書くとエラー）。答えを明かさず、本文のどこを見るかを書く |

形式ごとの項目：

| `type` | 項目 | 正解の書き方 |
| --- | --- | --- |
| `choice`（4 択） | `sentence`・`choices`（4 つ。ならすと重複しない）・`answer` | `answer` は 0 から数えた選択肢の番号（0〜3） |
| `reorder`（並べ替え） | `tokens`（3 つ以上）・`answers` | `answers` は正解の語の並びの一覧（1 つ以上・重複しない）。どれも `tokens` の並べ替えで、`tokens` の並びがそのまま正解になってはいけない |
| `fill_blank`（穴埋め） | `sentence`（空所 `____` を 1 つ）・`accepted` | `accepted` に正解になる言い方をすべて書く。大文字小文字・全角と半角・`’` と `'`・`−`（U+2212）と `-`・空白・末尾のピリオドをならすと重複するものは書かない。かな・漢字・和文の記号（`ー`・`。` など）は書かない（web がその答えを送らないので、誰も正解できない） |

- 4 択の正解の位置（`answer`）は 0〜3 に散らす。章の 4 択（節と章末テストを合わせて）の正解が 1 つの位置に 40% より多く寄ると注意（`WARN`）が出る（学ぶ人が位置で当てられないようにするため）。直すときは選択肢を並べ替えて `answer` を合わせる。4 択が 2 問以下の章は見ない（どう並べても 50% 以上になるため）
- 4 択の解説（`explanation_ja`）・よくある間違い（`mistake_ja`）・ヒント（`hint_ja`）では、選択肢を位置（「2 つめ」「3 番目」「選択肢 A」「最初の選択肢」など）で指さず、選択肢の文（またはその一部）を「」で引く（「2 つめは過去の意味」と書かず、`「were revoked」は過去の意味` と書く）。web は選択肢を人ごとに並べ替えて出すので、位置で指すと画面の並びと食い違い、誤った理由を読ませるため。空所・文・手順・引数の番号は「1 つめの空所」「2 つめの文」のように、後ろに何の番号かを書く。位置の言葉があると注意（`WARN`）が出る
- 4 択の `sentence` に空所が無くてもよい（「この文の主語はどれ」「この文の意味として正しいもの」）。画面は文をそのまま出し、`prompt_ja` を問いにする
- 4 択の `sentence` に空所が 2 つ以上あるときは、選択肢に空所に入る語を空所の順に ` / ` で区切って書く（`a / The`）。画面は選んだ選択肢を区切って、それぞれの空所に入れる。区切った語の数が空所の数と違うか、空の語があるとエラー（`choice_blank_words_mismatch`）。空所が 1 つの選択肢は区切らない（`and/or` もそのまま 1 つの空所に入る）
- 並べ替えの語に句読点を付けてよい（`default,` / `production.`）。文の切れ目を示して、正解を 1 つに絞れる

## 本文の記法

決まった記法だけを使う。ほかの記法はエラーになる（本文は web の部品で描くため）。

| 記法 | 書き方 |
| --- | --- |
| 見出し | `## 見出し`・`### 見出し`（`#` の後に半角の空白を 1 つ） |
| 段落 | 強調は `**強調**`、コードは `` `コード` `` |
| 箇条書き | `- 項目`・`1. 項目`（入れ子にしない。1 項目 1 段落） |
| 表 | GFM の表 |
| コードブロック | ` ``` ` で囲む（言語は任意） |
| 例文 | `::example{#id}`（frontmatter の例文が入る） |
| 図 | `::figure{#id}`（frontmatter の図が入る） |
| 注意書き | `:::note{tone="tip"}` / `:::note{tone="pitfall"}` で始め、`:::` で閉じる。中は段落と箇条書きだけ |

使えないもの：

- リンク・引用（`>`）・斜体（`*...*`）・画像・HTML・`####` 以下の見出し・入れ子の箇条書き・区切り線（`---`）・打ち消し線
- 地の文の URL・メールアドレス（`https://example.com`・`www.example.com`・`admin@example.com`）。自動でリンクになるので `` ` `` で囲む
- 行末の空白 2 つや `\` による強制の改行（段落を分けるなら空行を入れる）
- 本文の `[[...]]`（例文の `en` だけ）
- `:abc` のような `:` で始まる語（`12:30` のような時刻も読まれるので `` ` `` で囲む）
- `::example`・`::figure`・`:::note` のラベル（`::example[...]{#id}`）と、`#id`（`:::note` は `tone`）以外の属性
- 見出しの書き損じ：`#` の後に半角の空白が無い（`##形`・全角の空白の `##　形`）、全角の `＃`（`＃＃　形`）、文字が無い（`##` だけ）、空白で始まる（`## 　形`）、下線の見出し（段落の次の行に空行を挟まずに `---`・`-`・`===` を書くと、段落が見出しになる）。行の先頭の `#` は見出しにしか使えない（`#123` のような語は `` ` `` で囲む）
- ディレクティブの書き損じ：`{` の前に空白がある（`:::note {tone="tip"}`・`::example {#id}`）。行の先頭の `:` はディレクティブと、`:::note` を閉じる `:::` にしか使えない

- frontmatter の例文と図は、本文ですべて使う（使っていないとエラー）
- 見出しには節の中の順に `heading-1`・`heading-2` … の目印が付く（目次から飛ぶのに使う）

## 数の決まり

| 対象 | 決まり |
| --- | --- |
| 章 | 3〜5 節。`goals_ja` は 3〜6 個 |
| 節 | 例文 4〜6 個。確認問題は 3〜5 問（解く節は 4 問以上）で 2 形式以上。所要時間は 3〜15 分 |
| 章の確認問題（全部の節を合わせて） | 3 形式がそろう |
| 章末テスト | 8〜10 問で 3 形式がそろう |

## キーを変えない

節・章末テスト・設問のキーは、一度公開したら変えない。進捗の記録と学習パスのマスがキーで引くため。名前・本文・解説は変えてよい。節を消しても、その節の記録は消えない。

## 下書きと公開

- `status: draft` の節と章末テストは本番に出ない（ローカルでは出る）。下書きをマージしても本番には出ない
- **章の中の節と章末テストの `status` はそろえる**（そろっていないとエラー）。公開は章ごとに、章の全部を `published` にする

## 確かめるコマンド

```bash
pnpm --filter @repo/grammar-content check   # 検査だけ（dist を書かない）。挿絵のファイルの有無と大きさも見る
pnpm --filter @repo/grammar-content test    # 検査のテストと、content/ の全部の検査（挿絵を含む）
pnpm --filter @repo/grammar-content build   # 検査して dist/catalog.json を書く。挿絵は見ない
pnpm --filter @repo/grammar-content exercises passive-voice            # 章の節の要約・本文と確認問題・章末テストを、正解と解説を除いて Markdown で出す（下書きの章も出す）
pnpm --filter @repo/grammar-content exercises passive-voice --answers  # 「問 N」と設問のキーごとの正解だけを出す
```

エラーと注意は、ファイルと場所つきの日本語の文で出る。`:50行` はファイルの行（エディタの行番号。YAML の項目と節の本文のエラーに付く。欄が無いときは、その欄を書く設問・例文・図の始まりの行）、`#` の前が `passive-voice.practice` の形なら節のキー（章末テストは `passive-voice.test`）、`#` の後ろは設問のキーか例文・図の `id`、文に出る英字の名前（`answer`・`choices` など）は YAML の欄の名前、行の最後の括弧はエラーの種類。

```text
[ERROR] passive-voice/01-basics.md:44行#error-thrown: mistake_ja が無い（必ず書く）（schema_invalid）
[ERROR] passive-voice/01-basics.md:50行#error-thrown: answer は数で書く（文字が書かれている）（schema_invalid）
[ERROR] passive-voice/01-basics.md:49行#error-thrown: choices は 4 個（今は 3 個）（schema_invalid）
[ERROR] passive-voice/01-basics.md:6行: 知らない項目 level（書き間違いか、ここには書けない項目）（schema_invalid）
[ERROR] passive-voice/01-basics.md:80行: 使えない記法: 見出しと読めない # で始まる行（半角の ## か ### の後に半角の空白を入れる）（unsupported_syntax）
[WARN] passive-voice/01-basics.md#tokens-cleared: code の中に英文がそのまま入っていない（code_without_sentence）
[WARN] passive-voice: 4 択の正解が answer: 0 に寄っている（13 問中 8 問、62%）。どの位置も 40% までになるように選択肢を並べ替えて、answer を直す（choice_answer_skewed）
[WARN] passive-voice.practice#request-rejected-full: explanation_ja が選択肢を位置で指している（「2 つめ」「4 つめ」）。画面は選択肢を並べ替えて出すので、選択肢の文（またはその一部）を「」で引いて指す（choice_position_word）
```

- `ERROR` が 1 つでもあれば exit 1（build・テストも落ちる）
- `WARN` は出すだけで、カタログは作られる
- 通ると、章ごとの節の数と分・章末テストの問題数・4 択の正解の位置（`answer` の 0〜3）ごとの問題の数と、全体の数（章・節・確認問題・章末テスト・例文・図、4 択の空所なしの数）が出る

作者以外の人が確認問題と章末テストを解いて確かめるときは、節の md を開かずに（frontmatter に正解と解説が並んでいるため）`exercises` の出力で全問を解き、「問 N」ごとに答えを書き留めてから `--answers` で照らす。設問は節・章末テストごとに 1 から数えた「問 N」で出し、設問のキーは出さない（キーに正解の語が入っていることが多いため）。4 択の番号は出力の選択肢の並びで 1 から数える（YAML の `answer` は 0 から数える）。DB と api は使わない。教材にエラーがあると出せないので、先に `check` を通す。

## package の作り

- build は `tsc` の後に `scripts/build-catalog.ts` が `content/` を検査し、`dist/catalog.json` を書く。`tsc` は `dist/catalog.json` を消さないので、両方が残る
- **dist に入れるのは実行時のファイル（`src/index.ts`・`src/catalog.ts`）だけ**（`tsconfig.build.json`）。Markdown の解析と検査（`src/schema`・`src/markdown`・`src/builder`）は build・`check`・`exercises` のときにだけ動かす。そのため remark・unified・yaml・zod は `devDependencies` にあり、api の本番のイメージに入らない
- 検査のコードのディレクトリを `src/build` にしない。ルートの `.gitignore`（`build/`）と `.dockerignore`（`**/build/`）に当たり、コミットからも api のイメージの build からも外れるため
- `catalog.json` は `main` から辿れないので、`package.json` の `files` に `dist` を書いて `pnpm deploy` で写るようにしている
- api は起動時にカタログを 1 回読む。**教材を変えたら build し直して api を起動し直す**
- 値の集合（設問の形式・出どころ・節の種類・状態・図の役割・レベル・注意書きの種類）は `@repo/domain` の `GRAMMAR_*` から作る。この package に値を書き写さない
- カタログの型（`GrammarCatalog` で始まる型）の正本も `@repo/domain`。この package と api は同じ型を `@repo/domain` から読む
- テストの `test/fixtures/sample/` は見本の章の写しで、教材を直しても変えない（壊し方の置き換えの文字列が教材の直しで消えないようにするため）。`test/content.test.ts` だけが `content/` を読む
- **build は挿絵を読まない**。挿絵のファイルは `apps/web/public/grammar/illustrations/`（package の外）にあり、api の Docker の build（`turbo prune api` の出力）には `apps/web` が入らないため。挿絵の有無と大きさは `check`（`scripts/build-catalog.ts --check`）と `test`（`test/content.test.ts`）が `findGrammarIllustrationIssues` で見る
- CI は `check` を、変えたファイルで対象を絞らずに毎回流す（`.github/workflows/test.yml`）。挿絵だけを変える PR は、`turbo-scope.sh` の対象にこの package が入らず `test` が流れないため
- 挿絵は package の外にあるので、turbo のキャッシュの inputs に入らない。手元で挿絵だけを差し替えて `turbo run test` を流すとキャッシュが返り、大きさの検査が飛ぶ。挿絵を入れるときに `turbo.json` の `@repo/grammar-content#test` の `inputs` に足す
