# stepC: 文法の教材の取り込みと章ごとの公開（M3-C0・M3-C1〜C8）

基礎編 8 章の下書き（`docs/kentakki416/relaunch/content/grammar/`）を、M3-1 で作った `@repo/grammar-content` に入れて公開するまでの教材の PR の進め方。O2 のとおり **Claude が下書きし、オーナーが確かめてから載せる**。まず残り 7 章を下書きのまま 1 つの PR で取り込み（M3-C0。本番には出ない）、そのあと 1 章ずつ、オーナーの確認・別のモデルの見直し・ヒントの追加を経て `status: published` にする PR を出す（M3-C1〜C8）。教材の PR は品質ゲートの G の対象。

仕様は README の [教材の作り方と公開の流れ](../README.md#教材の作り方と公開の流れ)、関係する判断は README の [未決 3・7・8・15・16](../README.md#未決事項)（読む節の問題の数と時間・空所なしの 4 択と句読点つきのチップ・ヒント・英語の確かめ方・下書きのディレクトリの扱い）。教材のファイルの形と検査の決まりは [step1](./step1-package-grammar-content.md) と package の README（手引き）が正本。

**migration を作らない。コードを変えない。** 変えるのは `domain/feature/grammar-content/content/**` だけ（スクリーンショットは `docs/screenshots/grammar/`）。

## 目次

- [対象 API・画面・ファイル](#対象-api画面ファイル)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [章ごとの作業](#章ごとの作業)
- [対応内容](#対応内容)
  - [M3-C0 下書きの取り込み](#m3-c0-下書きの取り込み)
  - [M3-C1〜C8 章の公開](#m3-c1c8-章の公開)
  - [PR 本文のテンプレート（章の公開）](#pr-本文のテンプレート章の公開)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [コマンド](#コマンド)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・画面・ファイル

API・画面のコードは変えない。教材が出る画面は M3-3〜M3-6 で作るもの。

| PR | ファイル | 内容 |
| --- | --- | --- |
| M3-C0 | `domain/feature/grammar-content/content/_book.yaml` | 第 1 部の 8 章を順に並べる（`level: basic`） |
| M3-C0 | `domain/feature/grammar-content/content/{sentence-core,noun-phrases,present-simple-specs,imperatives,modal-strength,prepositions,phrasal-verbs}/` | 下書きの 7 章を写す（各 `_chapter.yaml`・`01〜04-*.md`・`test.yaml`。`status: draft` のまま）。4 択の正解の位置をばらし、解説で選択肢を位置で指す言葉を選択肢の引用に替える（D73。下の「正解の位置をばらす」） |
| M3-C1〜C8 | `domain/feature/grammar-content/content/{章}/**` | オーナーの確認で直した所、ヒント（`hint_ja`）、`status: published` |
| M3-C1〜C8 | `docs/screenshots/grammar/{章}/` | G9 の画面のスクリーンショット（節・確認問題の正誤・章末テストの結果、1280px と 375px） |

公開の PR の番号と章の対応（公開の順 = パスの順）：

| PR | 章 | 章のキー | 節 | 確認問題 | 章末テスト | 目安の時間（下書き） |
| --- | --- | --- | --- | ---: | ---: | --- |
| M3-C1 | 第 1 章 文の骨組みを見つける | `sentence-core` | 4（読む 3・解く 1） | 17 | 9 | 37 分 + テスト 10 分 |
| M3-C2 | 第 2 章 名詞のかたまりと冠詞 | `noun-phrases` | 4（3・1） | 17 | 9 | 39 分 + 10 分 |
| M3-C3 | 第 3 章 仕様を書く現在形 | `present-simple-specs` | 4（3・1） | 17 | 9 | 37 分 + 10 分 |
| M3-C4 | 第 4 章 命令形と手順 | `imperatives` | 4（3・1） | 17 | 9 | 39 分 + 10 分 |
| M3-C5 | 第 5 章 助動詞で読む強さ | `modal-strength` | 4（3・1） | 17 | 10 | 39 分 + 10 分 |
| M3-C6 | 第 6 章 受動態 | `passive-voice` | 4（3・1） | 16 | 9 | 38 分 + 10 分 |
| M3-C7 | 第 7 章 前置詞の地図 | `prepositions` | 4（3・1） | 17 | 10 | 39 分 + 10 分 |
| M3-C8 | 第 8 章 句動詞 | `phrasal-verbs` | 4（3・1） | 17 | 9 | 38 分 + 10 分 |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M3-1 | package・検査・手引き。見本の章（`passive-voice`）はもう入っている | M3-C0 の前提 |
| M3-9 | 下書きの出し分け（`GRAMMAR_SHOW_DRAFTS`。ローカルは下書きが出る） | 公開の PR で、本番と同じ出し分けを確かめるのに使う |
| M3-4・M3-5・M3-6 | 節の画面・確認問題・章末テスト | 公開の PR（G9 の画面の確認、G2 を画面で解く）の前提。M3-C0 は待たない |
| M3-7 | 文法のユニット | 公開した章がボードに出る。公開の PR は待たない |
| オーナー | 章ごとの確認（O2）。英語の確かめ方は Q（README の未決 15。統括が decisions.md に起こす） | 公開の PR の中で記録する |

## 処理フロー

```mermaid
sequenceDiagram
    participant C as Claude（作者）
    participant PR as 教材の PR
    participant O as オーナー
    participant M as 別のモデル
    participant D as ディレクタ / 統括

    C->>PR: M3-C0：7 章を draft のまま取り込む（G1・G4）
    D->>PR: 確認してマージ（本番には出ない）
    loop 章ごと（第 1 章から）
        C->>PR: M3-Cn を draft の PR で開く<br/>ヒントを足す・review-notes の判断の表を用意
        C->>M: 章の全文の見直しを頼む
        M-->>C: 指摘
        C->>PR: 指摘の一覧と案を本文に（G3 の材料）
        O->>O: PR のブランチをローカルで開き、画面で読む<br/>確認問題と章末テストを先に解く
        O->>PR: 自分の答え・気になった所・見てほしい箇所への判断・かかった時間をコメント（G2・G3・G8）
        C->>PR: 直す。status を published に。スクリーンショット（G9）
        O->>PR: 直しを確かめた、とコメント
        D->>PR: G1〜G9 を確かめてマージ
    end
```

### 処理の流れ

1. **M3-C0**：下書きの 7 章を `content/` に写し、`_book.yaml` を 8 章にする。4 択の選択肢の並びを変えて正解の位置をばらし（D73）、解説で選択肢を位置で指す言葉を選択肢の引用に替えるほかは、中身を変えない。`check` と `test` が通ることだけを確かめてマージする（下書きは本番に出ないので、中身の確認は公開の PR で行う）
2. 統括が、docs の下書きの章のディレクトリを片付ける（README の未決 16。正本は package）
3. **M3-Cn**（n = 1〜8、パスの順）：Claude が章のブランチを切り、draft の PR を開く。最初のコミットで全部の確認問題に `hint_ja` を足す（章末テストには足さない）
4. Claude が作者と別のモデルに章の全文（解説・例文・和訳・設問・解説）を見直してもらい、指摘と直す案を PR 本文の「別のモデルの見直し」の表に書く（直すかはオーナーが決める）
5. オーナーが PR のブランチをローカルで開き、`alice` でログインして章を画面で読む。**確認問題と章末テストは、正解を見る前に自分で解く**（G2）。気になった所、review-notes の「見てほしい箇所」への判断、別のモデルの指摘への判断、節ごとにかかった時間をコメントに書く
6. Claude がオーナーの判断どおりに直し、章のすべての節と章末テストを `status: published` にし、画面のスクリーンショットを撮る（G9）
7. オーナーが直しを確かめた、とコメントする。ディレクタ（統括）が G1〜G9 の記録を確かめてマージする
8. マージの後、本番（とローカルで下書きを隠した api）で、その章が目次とボードに出ることを確かめる

## 設計方針

- **下書きの取り込みと公開を分ける。** 取り込み（M3-C0）は 4 択の並びと位置を指す解説のほかは中身を変えないので、レビューは「写しが正しいか」「検査が通るか」だけで済む。中身の確認は章ごとの公開の PR で、オーナーの記録と一緒に残す。取り込んだ後は、オーナーは本番と同じ画面（ローカル）で教材を確かめられる（G9）
- **オーナーの確認は公開の PR の中で行う。** 下書きのディレクトリ（docs）を直接直す流れ（content の README の「オーナーの確認の進め方」）は M3-C0 で終わり、以後の直しは package の教材を PR で直す。確かめた記録（G2・G3・G8）が PR に残り、後から「誰がいつ何を確かめたか」が分かる
- **公開は章ごとにそろえる。** 検査が「章の中の節と章末テストの `status` がそろう」ことを求める（step1）。章の一部だけを公開しない
- **公開の順は本の順（第 1 章から）。** M3-7 のボードは、準備運動のユニットの後ろに、公開した章を本の順で先頭から続く分だけ足す（D34 (1)：定義は後ろに足すだけ）。途中の章が欠けると、その後ろの章を公開してもボードに出ない。並行して確認を進めてよいが、マージは章の番号の順にする
- **一度公開した章を下書きに戻さない。** ボードからその章のユニットが消え、終えた人の XP（ユニットの完了の 20）が下がる（D34 (1)）。誤りは公開のまま直す PR で直す
- **ヒントは公開の PR で Claude が書き、オーナーが確かめる**（README の未決 8）。確認問題だけに書き、章末テストには書かない（章末テストは自分の力を測るため。M3-6 の画面もヒントを出さない）
- **読む節の問題の数（3〜4 問）と時間（9〜10 分）は下書きのまま**（README の未決 3）。オーナーが測った時間が `minutes` の ±50% を外れた節だけ `minutes` を直す（G8）。問題を減らすのは公開の後の実測（`grammar_activities` テーブルの秒数）を見てから
- **空所の無い 4 択と、句読点の付いた並べ替えのチップはそのまま**（README の未決 7）。オーナーが「この問いは空所つきの方がよい」と判断したものだけ直す
- **正解の揺れ（review-notes の上位 #1）は、オーナーの判断を 3 つの形のどれかで反映する**：(a) 誤りと言い切る（解説に「書き言葉の決まりでは」と添える）、(b) `accepted` / `answers` に足す、(c) 設問ごと替える。4 択で別の選択肢も成り立つなら (c)
- **キーを変えない。** 公開の PR で節・設問のキーを変えない（記録と学習パスがキーで引く）。設問を替えるときは新しいキーにし、古いキーの設問を消す（まだ公開していないので、消しても記録は無い）。`passive-voice` の見本は M3-1 で入っているが、公開するまではキーを変えてよい
- **写していないことの確かめ（G4）は、言い回しが特徴的な文と、短い定型のメッセージ（review-notes の上位 #5）を検索して確かめる。** 定型すぎて実在のツールの文とほぼ同じになる例文は、言い回しを変えるか、場面の説明で「よくある形」と添えるかをオーナーが決める
- **英語の確かめ方は、作者と別のモデルの見直し + オーナーの判断**（README の未決 15。オーナーの判断なので統括が Q を起こす）。英語を母語とする人の確認は、Q で費用が認められたら公開の後に章ごとの抜き取りで行い、この PR の条件にしない

## 章ごとの作業

review-notes の「特に見てほしい箇所（上位 5 つ）」と章ごとの「オーナーに見てほしい箇所」を章に割り振ったもの。公開の PR の本文の「見てほしい箇所への判断」の表の行になる。

| PR | 章 | オーナーに判断してもらう箇所 |
| --- | --- | --- |
| M3-C1 | `sentence-core` | `There` を「形を整える語」、後ろの名詞を「意味の上の主語」と呼んだ説明（上位 #3、図 `there-are`）。`every` / `each of` を単数と言い切る（`requests-require`・`each-service-writes`）。章末テスト `tool-updates` がまだ習っていない関係代名詞を含む。SV / SVO / SVC の名前を出すか（`02-three-patterns.md` の表）。定型のメッセージ `port-in-use`（上位 #5） |
| M3-C2 | `noun-phrases` | `an HTTP` を正解にした読みの前提（上位 #1、`an-api-key` と本文の表）。`a-then-the` は場面の説明が画面に出ないと別の答えも成り立つ（M3-5 の画面で `context_ja` が出ることを確かめる）。`click-the-save-button` の the。`data` の単複・`storage` を数えない名詞に入れたこと。冠詞を省く慣習の説明。章末テスト `useful-information-page` の別の並び。定型のメッセージ `connect-database`（上位 #5） |
| M3-C3 | `present-simple-specs` | 「現在形の中心は『いつもそうなる』」の単純化（上位 #3）。時・条件のかたまりで will を使わない説明に、if（「〜かどうか」）の例外を足すか（上位 #4、`cache-cleared-when`）。`is-running` の冠詞を省いたログの説明が第 2 章にしか無い。三人称の説明が 1 行だけ |
| M3-C4 | `imperatives` | コミットメッセージを命令形で書く慣習の言い方。Avoid / Never の強さの説明。`nit-rename` の `Nit:` の説明。`do-not-use-force` で未習の unless を使う。`never-run-on-production` の別の並び |
| M3-C5 | `modal-strength` | may / might / may not の読み分けと強さの順位、RFC 2119 / 8174 の言い換えの正確さ（上位 #2）。`can-throw-meaning` の正解。`value-must-range` の正解に shall。章末テスト `need-to-sign-in` の `You are to` / `You ought to`（上位 #1）。定型のメッセージ `could-not-resolve`・`could-not-connect`（上位 #5） |
| M3-C6 | `passive-voice` | used to の見分け方（上位 #3、`used-to-reviewing`・`team-used-to-json`、team を単数で受ける書き方）。occur / happen / exist を受動態にしない説明（`error-occurred`）。`file-was-deleted` の got deleted が次の節の内容より先に出る。「Fixed a crash. は能動態、Crash fixed. は受動態」の見分け方 |
| M3-C7 | `prepositions` | `specific-to`（specific for）・`imports-at-top`（on the top of）（上位 #1）。前置詞の「絵」の説明（上位 #3）。`read-at-runtime` の仕様の書き方。`fails-with-timeout` の別の言い方。章末テスト `in-plain-text` の as。定型のメッセージ `lockfile-up-to-date`（上位 #5） |
| M3-C8 | `phrasal-verbs` | 動詞の login（上位 #1、`login-page`・章末テスト `login-verb`）。小さな語の「向き」と check out の意味の幅（上位 #3）。英英辞典の書き分けの tip。章末テスト `setup-guide-fill` の `setup` / `set-up`。`opt-in-meaning` の `mistake_ja` が実際によくある間違いか |

各章の公開の PR では、ほかに次を必ず確かめる（G5）：コマンド・オプション・API の名前・RFC の番号が実在し、今の版で正しいこと（例：第 4 章の `docker ps`、第 5 章の RFC 2119 / 8174、第 6 章の `onChange`）。公式ドキュメントのリンクを本文に載せる。

## 対応内容

### M3-C0 下書きの取り込み

ブランチ：`content/grammar-import-drafts`。7 章のディレクトリを写す。

```bash
cd "$(git rev-parse --show-toplevel)"
git fetch origin kentakki416
for chapter in sentence-core noun-phrases present-simple-specs imperatives modal-strength prepositions phrasal-verbs; do
  mkdir -p domain/feature/grammar-content/content/$chapter
  for file in $(git ls-tree --name-only origin/kentakki416 docs/kentakki416/relaunch/content/grammar/$chapter/); do
    git show origin/kentakki416:$file > domain/feature/grammar-content/content/$chapter/$(basename $file)
  done
done
```

`_book.yaml` を 8 章にする（M3-1 の `passive-voice` だけの形からの差分）：

```diff
 parts:
   - chapters:
+      - sentence-core
+      - noun-phrases
+      - present-simple-specs
+      - imperatives
+      - modal-strength
       - passive-voice
+      - prepositions
+      - phrasal-verbs
     key: basics
     level: basic
     title: 基礎編：文の骨組みとドキュメントの決まった形
```

- 中身（節・章末テスト・`_chapter.yaml`）は、下の「正解の位置をばらす」ほかは 1 文字も変えない。下書きの後に docs の側で直したものがあれば、それも含めて kentakki416 の最新を写す
- `passive-voice/` は M3-1 で入れたものをそのまま使う（docs の側と違っていたら、docs の最新に合わせる差分を PR に入れ、本文に書く）
- `test/fixtures/sample/` は変えない（step1。壊した教材のテストの土台）
- 章の通し番号は `_book.yaml` の順で決まる（受動態は第 1 章から第 6 章になる）。番号はファイルに書いていないので、ファイルの直しは要らない

#### 正解の位置をばらす（D73）

下書きの 4 択は 114 問のうち 95 問（83%）の正解が 1 番目（`answer: 0`）で、4 番目は 0 問。web は選択肢を利用者と設問で決まる順に並べて出す（M3-5・M3-6）が、ログインしていない人の見本・教材を読む人・後の mobile のために、元のデータも偏らせない。

- 8 章（`passive-voice` を含む）の全部の 4 択（確認問題と章末テスト）で、選択肢の並びを変え、`answer` をその正解の新しい位置にする。章ごとに 4 つの位置がほぼ均等（どの位置も 15〜35%）になるようにし、決まった順で回す（たとえば設問の順に 0・2・1・3 を繰り返し、元の正解をその位置へ移す）。乱数は使わない（もう一度流して同じ結果になるように）
- 選択肢の文は変えない。解説（`explanation_ja`）・よくある間違い（`mistake_ja`）で選択肢を位置で指す言葉（「2 つめは〜」「3 つめのように」など）は、選択肢の文（またはその一部）を「」で引く書き方に替える。web は選択肢を利用者ごとに並べ替えて出す（D73 (1)）ので、データの並びに番号を合わせても画面の番号とは合わないため。引用は選択肢の文の字のまま（`` ` `` も残す）にし、英語の選択肢も「」で囲む。空所・文の番号を指す言葉は「1 つめの空所」「2 つめの文」と書き、選択肢の番号と読めないようにする。ほかの言葉は変えない。直した欄の数を PR 本文に書く
- 並べ替えた後に、解説に位置を指す言葉（「N つめ」「N 番目」「選択肢 A」など）が残っていないことを grep で確かめ、残った「N つめ」が文・空所・手順を指すものだけであることを読んで確かめる
- 並べ替えは小さなスクリプトで行い、PR にはスクリプトを入れず、並べ替えの前と後の正解の位置の分布（章ごと）を本文に載せる。M3-1b で `check` の要約に正解の位置の分布が出るようになったら、その出力で代える
- 並べ替えた後に `check` が通る（正解が選択肢の中にある）

PR 本文（品質ゲートのテンプレートの教材の版）：

```markdown
## step

M3-C0 文法の教材の下書きを取り込む

## 変更の概要

基礎編の下書き 7 章（第 1〜5・7・8 章）を、`status: draft` のまま `domain/feature/grammar-content/content/` に入れ、`_book.yaml` を 8 章にした。中身は下書き（kentakki416 の `docs/.../content/grammar/` の <コミット>）から、4 択の並び・`answer`・位置を指す解説（<N> 欄）のほかは変えていない。下書きは本番の api では返らないので、この PR で利用者に見えるものは無い。中身の確認（G2・G3・G5〜G9）は章ごとの公開の PR（M3-C1〜C8）で行う。

## 完了条件の確認

| 完了条件 | 結果 | 証跡 |
| --- | --- | --- |
| G1 教材の検証が通る | ✅ | `pnpm --filter @repo/grammar-content check` の出力（errors 0、要約：章 8・節 32・確認問題 135・章末テスト 74） |
| G4 写していない | ✅（下書きの段階） | 例文・設問は Claude の自作。短い定型のメッセージ 5 か所（review-notes の上位 #5）は公開の PR でオーナーが判断する |
| 中身を変えていない（4 択の並び・位置を指す解説のほか） | ✅ | 下書きとの差分が `_book.yaml` と 4 択の `choices` の並び・`answer`・位置を指す解説の欄だけ（選択肢の文の集合と正解の文は同じ） |
| 4 択の正解の位置がばらけている（D73） | ✅ | 章ごとの正解の位置の分布（並べ替えの前と後）。どの位置も 15〜35% |
| 下書きは本番に出ない | ✅ | `GRAMMAR_SHOW_DRAFTS=false` の api で `/api/grammar` が空（M3-9 の後）。M3-9 の前なら api はまだ教材を読まない |

## 直さなかったこと

review-notes の「見てほしい箇所」は、章ごとの公開の PR で判断する。
```

A7（差分 800 行）は教材を除くので対象外。D3 は「検査が通る」「下書きと同じ」「下書きが隠れる」の 3 行（下の [D3 のシナリオ](#d3-のシナリオ)）。

### M3-C1〜C8 章の公開

ブランチ：`content/grammar-publish-{章のキー}`。PR は最初に draft で開き、オーナーの確認が済んでから ready にする。

**1. ヒントを足す（Claude）**

確認問題の全部（章末テストを除く）に `hint_ja` を足す。答え（選択肢の語・正解の語）を書かず、本文のどこを見ればよいか（見出しの名前・表・例文）と、考える順を 1〜2 文で書く。

```diff
   - key: error-thrown
     type: choice
     source: docs
     prompt_ja: "空所に入る最も適切なものを選んでください。"
     sentence: "If the file cannot be found, an error ____."
     choices: ["throws", "is thrown", "is throwing", "has thrown"]
     answer: 1
+    hint_ja: "エラーは「投げる」側か「投げられる」側かを考え、「形：be 動詞 + 過去分詞」の表を見直す。"
     explanation_ja: "..."
```

**2. 別のモデルの見直し（Claude）**

章のファイル（`_chapter.yaml`・4 節・`test.yaml`）をそのまま渡し、次の観点で指摘を求める：英文の文法・語法の誤り、技術文書として不自然な英語、和訳と英文の食い違い、正解が 1 つに決まらない設問、解説の誤り・言い過ぎ、実在の文書と同じに見える文。指摘は PR 本文の表に「箇所・指摘・Claude の案（直す / 直さない と理由）」で並べ、どのモデルで見たかを書く。直すかはオーナーが決める。

**3. オーナーの確認（オーナー）**

```bash
git fetch origin
git switch content/grammar-publish-sentence-core
pnpm install
pnpm --filter @repo/grammar-content build
pnpm dev
```

ブラウザで `http://localhost:3000/api/dev/login?as=alice` を開いてログインし、`http://localhost:3000/grammar/sentence-core` から章を読む（ローカルの api は下書きも返す）。

| 順 | すること | 記録（PR のコメント） |
| --- | --- | --- |
| 1 | 章のトップの「この章で身に付くこと」を読む | 気になった所 |
| 2 | 節を 1 から順に読み、確認問題を**正解を見る前に**自分で解く。画面の正誤の帯で正解と解説を見る | 設問ごとの自分の答えと正誤（G2）。正解と食い違った・正解が 2 つあると思った設問 |
| 3 | 章末テストを受ける（ヒントは無い） | 設問ごとの自分の答えと正誤（G2） |
| 4 | 解説・例文・和訳を読む。別のモデルの指摘と、[章ごとの作業](#章ごとの作業) の箇所に判断を付ける | 箇所ごとに「(a) このまま / (b) `accepted` に足す / (c) 設問を替える / 文を直す」（G3） |
| 5 | 節ごとにかかった時間を書く（読んで解き終わるまで） | 節ごとの分（G8）。下のコマンドで記録からも出せる |
| 6 | 気になった所を直接直してもよい（`pnpm --filter @repo/grammar-content check` で検査） | 直したコミット |

節ごとにかかった時間は、ローカルの DB の記録からも出せる（M3-2 の後。alice の分だけ）：

```sql
SELECT section_key, round(sum(active_seconds) / 60.0, 1) AS minutes
FROM grammar_activities
WHERE user_id = :alice_user_id
  AND section_key LIKE 'sentence-core.%'
GROUP BY section_key
ORDER BY section_key;
```

**4. 直して公開する（Claude）**

オーナーの判断どおりに直し、`minutes` が実測の ±50% を外れた節は直し、章のすべての節と章末テストの `status` を `published` にする。

```diff
 key: sentence-core.subject-verb
 title: 主語と動詞を先に探す
 kind: read
 minutes: 9
-status: draft
+status: published
```

判断の (b) の例（オーナーが認めた別の並びを正解に足す。review-notes の `never-run-on-production`）：

```diff
   - key: never-run-on-production
     type: reorder
     ...
     answers:
       - [<今の正解の並び>]
+      - [<オーナーが認めた別の並び>]
```

並べ替えなら `answers`、穴埋めなら `accepted` に足す。4 択で別の選択肢も成り立つなら (c) にする（4 択は正解を 1 つしか持てない）。

判断の (c)（設問を替える）では、新しいキーの設問にし、古いキーの設問を消す。章の確認問題の 3 形式・節の 3〜5 問・章末テストの 8〜10 問の決まりを崩さない（`check` で落ちる）。

**5. スクリーンショット（Claude、G9）**

`verify-web-page` skill の手順で、1280px と 375px を撮って `docs/screenshots/grammar/{章のキー}/` に置く：章のトップ、読む節の 1 つ（本文・例文・構文図）、確認問題の正解と不正解の帯、解く節、章末テストの結果。

### PR 本文のテンプレート（章の公開）

```markdown
## step

M3-C1 第 1 章「文の骨組みを見つける」を公開する

## 変更の概要

第 1 章の 4 節と章末テストを、オーナーの確認と別のモデルの見直しを経て公開する（`status: published`）。確認問題 17 問にヒントを足し、オーナーの判断で <n> か所を直した。

## 完了条件の確認

| # | 項目 | 結果 | 証跡 |
| --- | --- | --- | --- |
| G1 | 検証のスクリプトが通る | ✅ | CI、`check` の出力 |
| G2 | 作者以外の 1 名が全問を解き、答えと正解が一致した（食い違いは直した） | ✅ | オーナーのコメント（<リンク>）、下の「解いた記録」 |
| G3 | 作者以外の 1 名が解説と例文を読み、英文・和訳の誤りが無いことを確かめた | ✅ | 別のモデル（<モデル名>）の見直しと、オーナーの判断（下の表） |
| G4 | 写していない | ✅ | 特徴的な文・定型のメッセージの検索の結果（下の表） |
| G5 | 技術の例が実在し、今の版で正しい | ✅ | 公式ドキュメントのリンク（下の表） |
| G6 | 各問に解説、もっともらしい誤答、1 節 3〜5 問 | ✅ | `check`、オーナーの確認 |
| G7 | イラスト | 該当なし | 挿絵は無い（構文図はデータ） |
| G8 | 実際に読んで解いた時間が目安の ±50% | ✅ | 下の「時間」 |
| G9 | 画面で表示を確かめた | ✅ | スクリーンショット |

## 解いた記録（G2）

| 節 / テスト | 問題の数 | オーナーの正解の数 | 食い違い | 対応 |
| --- | ---: | ---: | --- | --- |
| 1-1 主語と動詞を先に探す | 4 | 4 | なし | ― |
| 章末テスト | 9 | 8 | `tool-updates`：未習の形で迷った | (a) このまま。解説に「第 2 部で扱う」とある |

## 見てほしい箇所への判断（G3）

| 箇所 | 論点 | 判断 | 直した内容 |
| --- | --- | --- | --- |
| `01-subject-verb.md` 図 `there-are` | There を「形を整える語」と呼ぶ | (a) このまま | ― |

## 別のモデルの見直し（G3）

見直したモデル：<名前>

| 箇所 | 指摘 | Claude の案 | オーナーの判断 |
| --- | --- | --- | --- |

## 写していないことの確かめ（G4）

| 文 | 検索した語句 | 結果 | 対応 |
| --- | --- | --- | --- |
| `port-in-use` | "is already in use" | 多くのツールの定型と同じ | （オーナーの判断） |

## 技術の例（G5）

| 例 | 確かめた公式ドキュメント |
| --- | --- |

## 時間（G8）

| 節 | 目安（`minutes`） | オーナー | ±50% | 対応 |
| --- | ---: | ---: | --- | --- |
| 1-1 | 9 | 11 | ✅ | ― |

## 動作確認

確かめた URL：`/grammar/sentence-core`、`/grammar/sentence-core/subject-verb`、…、`/grammar/sentence-core/test`

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 公開した章が出る | ログインなし、api は `GRAMMAR_SHOW_DRAFTS=false` | `/grammar` を開く | 第 1 章だけが出る |
| 確認問題 | alice | 1-1 を解いて完了する | 正誤の帯・ヒント・完了 |
| 章末テスト | alice | 受けて採点 | 結果と解説 |

スクリーンショット：

## 直さなかったこと

（オーナーが「このまま」と判断した箇所と理由）
```

オーナーのコメントは、上の表の「オーナーの正解の数」「判断」「オーナー」の列をそのまま書けばよい形にする（Claude が PR を開いたときに、空の表をコメントのひな形として貼る）。

## 動作確認

### テスト

教材の PR にコードのテストは足さない。`domain/feature/grammar-content/test/content.test.ts`（M3-1）が、本物の教材のすべてが検査を通ることを CI で確かめる（G1）。

### コマンド

```bash
pnpm --filter @repo/grammar-content check
pnpm --filter @repo/grammar-content test
pnpm --filter @repo/grammar-content build
diff <(git show origin/kentakki416:docs/kentakki416/relaunch/content/grammar/sentence-core/01-subject-verb.md) domain/feature/grammar-content/content/sentence-core/01-subject-verb.md
GRAMMAR_SHOW_DRAFTS=false pnpm --filter api dev
curl -s http://localhost:8080/api/grammar | jq '.parts[].chapters[] | {key, number}'
```

- `diff` は M3-C0 で章のファイルごとに流す（全ファイル分はスクリプトにして、差分の行が 4 択の `choices`・`answer` と位置を指す解説の `explanation_ja`・`mistake_ja` だけであることを PR に載せる）
- `GRAMMAR_SHOW_DRAFTS=false` で api を起動すると、本番と同じく公開した章だけが返る（M3-9 の後。dotenvx は既に入っている環境変数を上書きしない）

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常（M3-C0） | なし | `check` | errors 0、要約が下書きの README の数（章 8・節 32・確認問題 135・章末テスト 74）と一致 |
| 写しが正しい（M3-C0） | なし | 下書きと `diff -r` | `_book.yaml`・4 択の並びと `answer`・位置を指す解説のほかは差分なし |
| 下書きが隠れる（M3-C0、M3-9 の後） | ログインなし、`GRAMMAR_SHOW_DRAFTS=false` | `curl /api/grammar` | 章が 0（第 6 章の見本も draft） |
| 正常（M3-Cn） | alice、ローカル（下書きも出る） | 章のトップ → 4 節を解いて完了 → 章末テスト | 全部の画面が崩れず、ヒント・正誤の帯・解説が出る |
| 公開した章だけ（M3-Cn） | ログインなし、`GRAMMAR_SHOW_DRAFTS=false` | `/grammar` と `/grammar/{章}` | 公開した章（第 1〜n 章）だけが出る。まだの章の URL は 404 |
| 境界：章の一部だけ published（M3-Cn） | なし | 1 節だけ `published` にして `check` | `chapter_status_mixed` で落ちる（戻す） |
| 公開の後のボード（M3-7 の後） | alice、`GRAMMAR_SHOW_DRAFTS=false` | `/` を開く | 準備運動のユニットの後ろに第 1〜n 章のユニットが出る。公開した章が 0 なら準備運動のユニットだけ |

データの戻し方：教材は `git checkout -- domain/feature/grammar-content/content`。確認で答えた alice の記録は `pnpm --filter api db:seed` のやり直しで消える（seed のやり直しの手順は `packages/db` の README のとおり）。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 検証のスクリプトが通る（ロードマップ、G1） | CI |
| 品質ゲートの教材の節を満たす（ロードマップ）：M3-C0 は G1・G4、M3-Cn は G1〜G9 | PR 本文の表 |
| ★ M3-C0 は 4 択の並び・`answer`・位置を指す解説のほかは中身を変えていない | 下書きとの `diff` |
| ★ M3-Cn はオーナーの確認の記録（G2 の解いた記録、G3 の判断、G8 の時間）が PR にある | PR のコメント |
| ★ 章の中の節と章末テストがすべて `published`。公開は章の番号の順 | `check`、マージの順 |
| ★ 確認問題のすべてに `hint_ja` があり、答えを書いていない | オーナーの確認 |
| ★ 節・設問のキーを変えていない（設問を替えたときは新しいキーで、古いキーを消した） | 差分を読む |
| ★ review-notes の「見てほしい箇所」のうち、その章の分すべてに判断がある | PR 本文の表 |

## 次の step での利用

- **M3-7**：公開した章のユニットが本番のボードに出る。基礎編の 8 章を公開し終えるまで、本番の公開（利用者を入れる）をしない（README の未決 12）
- **M3-C1〜C8 の後**：公開の後 2 週間の `grammar_activities` テーブルの秒数（節ごとの中央値）を見て、読む節が 12 分を超えるなら 4 問目を章末テストに移す教材の PR を出す（README の未決 3）
- **第 2 部以降**：同じ流れで、`_book.yaml` に部を足し（`level: intermediate`、`required_plan: pro`。値は Q7 で決まる）、章ごとに下書き → 取り込み → 公開の PR を出す
- **統括**：M3-C0 のマージの後に docs の下書きの章のディレクトリを片付け（README の未決 16）、英語の確かめ方の Q を decisions.md に起こす（未決 15）
