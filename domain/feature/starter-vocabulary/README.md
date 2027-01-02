# domain/feature/starter-vocabulary（`@repo/starter-vocabulary`）

単語帳の最初の束（問題を解く前の新しいユーザーにも出す単語）の教材の正本と、その検査。

## 目次

- [この package](#この-package)
- [ファイルの形](#ファイルの形)
- [検査](#検査)
- [新しい単語として出す順](#新しい単語として出す順)
- [下書きと公開](#下書きと公開)
- [確かめるコマンド](#確かめるコマンド)

## この package

- `content/` の YAML が教材の正本。build のときに検査して、語を出す順に並べた `dist/catalog.json` を作る。検査に落ちたら build とテストが失敗する
- cron の `import:starter-vocabulary` が `loadStarterVocabularyCatalog()` で `dist/catalog.json` を読み、`starter_vocabulary_entries` テーブルに取り込む。api はそのテーブルを読む（この package を直接読まない）
- 単語帳の発音を作るときの見出し語の読み方（1 文字ずつ読む略語・品詞で読みが変わる語・句の読み）も、教材の知識としてここで決める（`determineWordPronunciation`）。cron の `generate:word-audio` が、これを音声合成の SSML にする。最初の束に無い語（調べた単語・用語集の語）にも使う
  - 例文の表記（`surface`）が大文字だけの語は、1 文字ずつ読む（LGTM は「L G T M」）。語として読む頭字語（CRUD・JSON・YAML など）を足すときは、1 文字ずつ読まない語の一覧を足して除く（足さないと、全語の読み方のテストが落ちる）
- **例文は自作する。** 実在の製品の文書・エラーメッセージ・ライセンスの文を写さない。会社名・人名・特定のサービスの名前は使わない。言語・OS・データベース・パッケージ管理などの一般の技術名（TypeScript・Node.js・PostgreSQL・Windows・npm など）は使ってよい

```mermaid
flowchart LR
    content["content/*.yaml"] -->|build| catalog["dist/catalog.json"]
    catalog -->|cron の import:starter-vocabulary| table["starter_vocabulary_entries テーブル"]
    table --> api["api の単語帳<br/>（新しい単語の候補）"]
```

## ファイルの形

1 ファイルが 1 分野。ファイル名は `{2 桁の番号}-{分野のキー}.yaml` で、番号の順が分野の順になる。

```yaml
category: shifted-meanings   # 分野のキー（ファイル名と同じ）
title_ja: 技術の文脈で意味がずれる語
description_ja: この分野に何を集めたか
status: draft                # draft / published
entries:
  - lemma: deprecate
    part_of_speech: 動詞
    meaning_ja: "非推奨にする（いずれ消すので使わないでほしい）"
    note_ja: "一般の英語では「強く反対する・非難する」。…"
    difficulty: 2
    surface: deprecated
    sentence: "The `createClient()` function is deprecated; use `Client.connect()` instead."
    sentence_ja: "`createClient()` 関数は非推奨です。代わりに `Client.connect()` を使ってください。"
    source: changelog
    citation: 自作
```

| 項目 | 必須 | 決まり |
| --- | --- | --- |
| `lemma` | 必須 | 見出し語。小文字・前後の空白なし（`vocabulary_cards` テーブルの `lemma` カラムと同じ形）。動詞は原形、名詞は単数形。句動詞は、後ろの前置詞が無いと意味が変わるものだけ前置詞まで含める（`rely on` は含め、`opt out` は含めない） |
| `part_of_speech` | 必須 | 名詞・動詞・形容詞・副詞・前置詞・接続詞・句動詞・熟語（問題の生成の用語集と同じ） |
| `meaning_ja` | 必須 | 例文での意味を 1 つ。カードの裏で大きく出すので 30 文字以内が目安 |
| `note_ja` | 必須（値は `null` 可） | 学校で習う意味とのずれ、よく組む形、取り違えやすい語。`shifted-meanings` の分野では `null` にできない |
| `difficulty` | 必須 | 1〜3（問題の難易度と同じ段階）。1 は中学〜高校の基本語か毎日見る語、2 は高校〜大学の語か意味がずれる標準的な語、3 はそれより難しい語かエンジニアの口語 |
| `surface` | 必須 | 例文の中の見出し語の表記（`deprecated`）。カードで強調する範囲になる |
| `sentence` | 必須 | 例文 1 つ。エンジニアが読む文の形で自作する。識別子はインラインコード（バッククォート）で書く |
| `sentence_ja` | 必須 | 例文の和訳 |
| `source` | 必須 | 例文がどんな文書の文の形か。文法の例文と同じ 12 種類（`docs`・`api_reference`・`code_comment`・`commit_message`・`pull_request`・`code_review`・`issue`・`error_message`・`log`・`cli`・`changelog`・`chat`） |
| `citation` | 必須 | 例文の出典。自作の例文は `自作` |

知らない項目はエラーになる（書き間違いを見逃さないため）。

## 検査

| 対象 | エラー | 注意（カタログは作る） |
| --- | --- | --- |
| ファイル | ファイル名の形、YAML として読めない、項目の過不足、`category` がファイル名と違う、語が 1 つも無い | |
| 語 | 項目の過不足・空・前後の空白、見出し語の形、品詞・出どころ・難しさが一覧に無い、意味・補足・和訳に日本語が無い、例文に日本語がある・文の終わりの記号で終わらない・バッククォートが閉じていない、`shifted-meanings` の語の補足が `null` | 意味が 30 文字を超える、例文が 150 文字を超える |
| 表記 | `surface` が例文に語として無い（大文字小文字を区別し、前後が英数字の出現は飛ばす。`@repo/domain` の `findSurfaceRange`）、最初の出現がインラインコードの中 | |
| 全ファイル | 見出し語の重複、例文の重複（大文字小文字と空白をならす） | 空白・記号を除くと同じ見出し語（`setup` と `set up`） |

## 新しい単語として出す順

カタログの語は、難しさの低い順に並べ、同じ難しさの中は分野を 1 語ずつ順に回す（分野ごとに続けて出すと、同じ種類の語ばかりが 1 回分に並ぶため）。分野の順はファイル名の順、分野の中の順はファイルに書いた順。取り込みのときに、この順を `starter_vocabulary_entries` テーブルの `position` カラムに入れる。

単語帳は、新しい単語を「調べた単語 → 読んだ問題の用語集 → 最初の束」の順に出す。同じ見出し語を問題の本文でも調べた・用語集で読んだときは、そちらの中身（本文の 1 文）でカードを作る。

## 下書きと公開

- ファイルの `status` が `draft` の語は、本番（`NODE_ENV=production`）では取り込まない。ローカルでは取り込む（cron の `STARTER_VOCABULARY_INCLUDE_DRAFTS` で変えられる）
- 分野のファイルの中身（意味・例文・和訳・難しさ）を確かめたら、その `status` を `published` にする
- 語を消すと、次の取り込みでテーブルからも消える。その語のカードを持つユーザーには、その語を問題で調べていない限り、カードが出なくなる

## 確かめるコマンド

```bash
pnpm --filter @repo/starter-vocabulary check   # 検査だけ（dist を書かない）
pnpm --filter @repo/starter-vocabulary test    # 検査のテストと、content/ の全部の検査
pnpm --filter @repo/starter-vocabulary build   # 検査して dist/catalog.json を書く
```

```text
[ERROR] 06-shifted-meanings.yaml#resolve: surface「resolved」が sentence に語として無い（大文字小文字も区別する）（surface_not_found）
[WARN] 02-action-verbs.yaml#invalidate: meaning_ja が 34 文字（30 文字以内が目安）（meaning_too_long）
```

`#` の後ろは見出し語（項目の形が通らないときは、ファイルの中の 0 から数えた番号）。通ると、語の数（公開・下書き）と難しさごとの数が出る。

- **dist に入れるのは実行時のファイル（`src/index.ts`・`src/catalog.ts`・`src/pronunciation.ts`）だけ**（`tsconfig.build.json`）。検査（`src/schema`・`src/builder`）は build のときにだけ動かすので、yaml・zod は `devDependencies` にあり、cron の本番のイメージに入らない
- 値の集合（品詞・出どころ・状態・難しさ）は `@repo/domain` の定数から作る。カタログの型（`StarterVocabularyCatalog`）の正本も `@repo/domain`
