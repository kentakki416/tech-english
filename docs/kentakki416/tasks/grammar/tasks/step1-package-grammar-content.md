# step1: 教材の package・形式・検証（M3-1）

文法の解説書の教材の正本になる新しい package `packages/features/grammar-content`（`@repo/grammar-content`）を作る（D5）。置き場所は、ルートの `CLAUDE.md` の「置き場所の決め方」の 6（名前で呼べるひとまとまりの機能。使う app が api だけでも `packages/features/` に置く。D65）。教材は Markdown（YAML の frontmatter）と YAML で書き、build のときに Zod のスキーマと横断の検査を通して、本文を決まったブロックの JSON にほどいた `dist/catalog.json` を書く。検査に落ちたら build とテストが失敗する（品質ゲートの G1）。下書きの検査スクリプト `validate.py` の決まりはすべてここに移し、下書きが足した項目（`kind`・`minutes`・`mistake_ja`・`goals_ja`、章末テストの `title`・`status`、構文図の役割 18 種類）もスキーマに入れる。あわせて `@repo/domain` に文法の値の集合（`GRAMMAR_*`）を置き、見本の章（第 6 章 受動態、下書き）と教材の書き方の手引き（package の README）を入れる。

仕様は README の [解説書の構造](../README.md#解説書の構造)・[読む節と解く節](../README.md#読む節と解く節)、設計は [教材の package](../README.md#教材の-package)・[本文のブロック](../README.md#本文のブロック)・[下書きの出し分け](../README.md#下書きの出し分け)。形について決めること（4 択の空所なし・並べ替えの句読点・足した項目・ヒント）は README の [未決 7・8](../README.md#未決事項) の推奨で書いてある。

**migration を作らない。** api・web は変えない（api の依存に足すのは M3-9）。

## 目次

- [対象 API・画面・ファイル](#対象-api画面ファイル)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [validate.py の決まりとの対応](#validatepy-の決まりとの対応)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [コマンド](#コマンド)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・画面・ファイル

API と画面は無い。

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/grammar.ts`（新規） | `GRAMMAR_CHAPTER_KEY_PATTERN`・`GRAMMAR_CONTENT_STATUSES`・`GRAMMAR_EXAMPLE_SOURCES`・`GRAMMAR_EXERCISE_TYPES`・`GRAMMAR_FIGURE_KINDS`・`GRAMMAR_FIGURE_ROLES`・`GRAMMAR_KEY_MAX_LENGTH`・`GRAMMAR_LEVELS`・`GRAMMAR_NOTE_TONES`・`GRAMMAR_SECTION_KEY_PATTERN`・`GRAMMAR_SECTION_KINDS`・`GRAMMAR_TEST_SECTION_NAME` |
| `packages/domain/src/types/grammar.ts`（新規） | `GrammarContentStatus`・`GrammarExampleSource`・`GrammarExerciseType`・`GrammarFigureKind`・`GrammarFigureRole`・`GrammarLevel`・`GrammarNoteTone`・`GrammarSectionKind` |
| `packages/domain/src/rules/grammar.ts`（新規） | `buildGrammarTestKey`・`isGrammarTestKey`・`splitGrammarSectionKey` |
| `packages/domain/src/index.ts` | 上の export（ファイル名の順の位置に） |
| `packages/domain/test/rules/grammar.test.ts`（新規） | 規則と正規表現のテスト |
| `packages/features/grammar-content/package.json`・`tsconfig.json`・`tsconfig.build.json`・`vitest.config.ts`・`eslint.config.js`（新規） | package の設定。実行時の dist は JSON を読むだけ |
| `packages/features/grammar-content/README.md`（新規） | 教材の書き方の手引き |
| `packages/features/grammar-content/src/index.ts`・`src/catalog.ts`・`src/types.ts`（新規） | 実行時に使うもの：`loadGrammarCatalog()` とカタログの型 |
| `packages/features/grammar-content/src/schema/`（新規） | `exercise.ts`・`example.ts`・`figure.ts`・`section.ts`・`chapter.ts`（章・章末テスト・部の順） |
| `packages/features/grammar-content/src/markdown/`（新規） | `convert-markdown-to-blocks.ts`・`split-highlighted-text.ts`・`split-section-source.ts` |
| `packages/features/grammar-content/src/builder/`（新規） | `content-issue.ts`（検査の結果の型と文言）・`build-grammar-catalog.ts`（横断の検査とカタログ）・`read-content-files.ts`（ディスクを読む）・`summarize-grammar-catalog.ts`（build の要約）。ディレクトリの名前を `build` にしないのは、ルートの `.gitignore` の `build/` と `.dockerignore` の `**/build/` に当たり、コミットにも api のイメージにも入らないため |
| `packages/features/grammar-content/scripts/build-catalog.ts`（新規） | build と `check` の入口。`dist/catalog.json` を書く |
| `packages/features/grammar-content/content/_book.yaml`・`content/passive-voice/`（新規） | 見本の章（下書きの `docs/kentakki416/relaunch/content/grammar/passive-voice/` の 6 ファイルをそのまま写す） |
| `packages/features/grammar-content/test/`（新規） | `content.test.ts`・`build-grammar-catalog.test.ts`・`convert-markdown-to-blocks.test.ts`・`split-highlighted-text.test.ts`・`helpers/content-files.ts`・`fixtures/sample/`（見本の章の写し。凍結） |
| `pnpm-lock.yaml` | 依存の追加 |
| `packages/typescript-config/README.md` | 「test を持つパッケージは 2 つの tsconfig を持つ」の一覧に `grammar-content` を足す |
| ルートの `CLAUDE.md` | Packages の一覧に `packages/features/grammar-content`（`@repo/grammar-content`）の 1 行を足す（`@repo/content-extractor` を足したときと同じ） |

`pnpm-workspace.yaml`（`packages/features/*` は #187 で入った）と `turbo.json`（`build` の `outputs` に `dist/**`）は変えない。`content/**` は package の中にあるので、turbo の既定の inputs で教材を変えると build とテストのキャッシュが外れる。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M2-3（#177 でマージ済み） | `@repo/domain` の `PLANS`・`Plan`（章の `required_plan`） | 前提 |
| 下書き（`docs/kentakki416/relaunch/content/grammar/`） | `passive-voice/` の 6 ファイル、`validate.py` の決まり、`README.md` の「下書きの決まり」「設計書の形に足した項目」、`review-notes.md` の F1〜F4 | 見本の章として写し、決まりをスキーマとテストに移す |
| M3-9・M3-2・M3-C0 | ― | この package を使う。この step はそれらを待たない |

## 処理フロー

```mermaid
flowchart LR
    files["content/**<br/>_book.yaml・_chapter.yaml・NN-name.md・test.yaml"] --> read["read-content-files<br/>相対パス → 文字列の Map"]
    pub["apps/web/public/grammar/illustrations/**"] --> size["readIllustrationSizes<br/>src → バイト数"]
    read --> build["buildGrammarCatalog"]
    size --> build
    build --> yaml["YAML を読む（yaml）"]
    yaml --> zod["Zod のスキーマ<br/>（domain の GRAMMAR_* から）"]
    build --> md["本文 → ブロック<br/>（remark-parse・remark-gfm・remark-directive）"]
    zod --> cross["横断の検査<br/>キー・順番・参照・形式・status"]
    md --> cross
    cross --> issues{"エラーがあるか"}
    issues -- "ある" --> fail["エラーを出して exit 1<br/>（テストも落ちる）"]
    issues -- "無い" --> json["dist/catalog.json"]
    json --> load["loadGrammarCatalog()<br/>（api が M3-9 で使う）"]
```

### 処理の流れ

1. `scripts/build-catalog.ts` が `content/` の全部のファイルを `Map<相対パス, 文字列>` に読み、`apps/web/public/grammar/illustrations/` の画像の大きさを `Map<src, バイト数>` に読む
2. `buildGrammarCatalog` が `_book.yaml` を読み、部の順・章の順に章のディレクトリを見る。章の通し番号は本の中の順（1 から）
3. 章ごとに `_chapter.yaml` をスキーマで検査し、ディレクトリの `NN-name.md` を名前の順に並べて `sections` の順と照らす
4. 節ごとに `---` で frontmatter と本文を分け、frontmatter をスキーマで検査し、本文を remark でブロックにほどく。`::example{#id}`・`::figure{#id}` は frontmatter の例文・図をブロックの中に入れる。使えない記法・参照の無い ID・使っていない例文と図はエラー
5. `test.yaml` を検査し、章の確認問題と章末テストのそれぞれに 3 形式がそろうか、章の中の `status` がそろうか、挿絵のファイルがあり 150KB 以下か、を見る
6. 検査の結果はエラー（build を落とす）と注意（出すだけ）に分ける。エラーが 1 つでもあればカタログを作らない
7. エラーが無ければ `dist/catalog.json` を書く（`check` のときは書かない）。実行時の `dist/index.js` は `loadGrammarCatalog()` でこの JSON を読むだけ

## 設計方針

- **Markdown の解析と検査は build のときに済ませる。** 実行時（api）に remark を動かさない（`@repo/content-extractor` は重いので api で動的 import している）。`tsconfig.build.json` は実行時のファイル（`src/index.ts`・`src/catalog.ts`・`src/types.ts`）だけを含め、`src/schema`・`src/markdown`・`src/build` は `tsconfig.json`（typecheck とテスト）と `tsx` のスクリプトでだけ使う。そのため remark・unified・yaml・zod は `devDependencies` に置き、api の本番のイメージ（`pnpm deploy --prod`）に入らない
- **`package.json` に `"files": ["dist"]` を書く。** `catalog.json` は `main` から辿れない JSON なので、`pnpm deploy` で確実に写るように明示する（M3-9 で api のイメージに入ったことを確かめる）
- **build の順は `tsc` → カタログ。** `tsc` は `dist/catalog.json` を消さないので、`tsc` の後にカタログを書けば両方が残る。`clean` してから build しても同じ結果
- **検査の入口はファイルの Map を受ける純粋な関数（`buildGrammarCatalog`）にする。** テストは見本の章の写しを Map に読み、1 か所だけ文字列を置き換えて決まったエラーが出ることを確かめる（壊した教材のファイルを何十個も置かない）
- **エラーには決まったコード（`ContentIssueCode`）を付ける。** Zod の `superRefine` で足すエラーも `params.code` でコードを持たせ、テストは文言ではなくコードで比べる。Zod の基本の検査（型・必須・範囲・知らない項目）は `schema_invalid` にまとめ、どの項目かは `where`（`passive-voice/01-basics.md#error-thrown` の形）と Zod の path で示す
- **知らない項目はエラー**（スキーマを `.strict()` にする）。AI が存在しない項目を書いたら落とす（validate.py と同じ）
- **値の集合は `@repo/domain` を正本にする**（README の「値の集合は domain が SSOT」）。`z.enum(GRAMMAR_EXAMPLE_SOURCES)` のように domain の定数から作り、package に値を書き写さない
- **章の中で `status` をそろえる。** 章ごとに公開するため（README の [下書きの出し分け](../README.md#下書きの出し分け)）。カタログは下書きも含めて全部を持ち、出し分けは api（M3-9）が行う
- **章の `number`・節の `number`・節の `name` は build が決める。** `number` は本の中の章の順と章の中の節の順、`name` は節のキーの `.` の後ろ（URL に使う）。ファイルに書かせない
- **見出しの `anchor` は `heading-{順番}`**（節の中の見出しの通し番号）。日本語の見出しから英字のスラッグを作れないため。目次から飛ぶ・ヒントで指すのに使うだけで、外から固定のリンクにはしない
- **例文の `[[...]]` は `enSegments`（`{ highlight, text }` の並び）にほどいてカタログに入れる。** web が `[[` を解かなくて済む。元の `en` もカタログに残す（M3-2 の採点では使わない。検査の文言と見直しのため）
- **4 択の空所なし（F1）と並べ替えの句読点つきのチップ（F2）は認める**（README の未決 7）。空所なしの数は build の要約に出すだけ
- **ヒント（`hint_ja`）は任意の項目にする**（README の未決 8）。下書きには無い
- **挿絵（`kind: illustration`）は `src` が `/grammar/illustrations/{名前}.{svg|webp|png}` で、ファイルがあり 150KB 以下か（G7）を見る。** M3 の教材には挿絵が無いので、検査の仕組みとテストだけを入れる
- **入力のならし（選択肢と `accepted` の重複の判定）は package の中の関数にする。** 採点のならし（`normalizeGrammarAnswerText`）は M3-2 で domain に作るので、そのときに置き換える
- 設問のスキーマは、3 形式を strict な object スキーマに分け、`superRefine` を共通の関数にまとめ、節用（`exerciseSchema`）と章末テスト用（`testExerciseSchema`。3 つから `hint_ja` を外す）を作る。`testSchema` は章末テスト用を使う（下の `exercise.ts`・`chapter.ts` のコード例は、この形に読み替える）
- 図の種類と設問の形式の literal は、型は `Extract<GrammarFigureKind, "sentence_diagram">`・`Extract<GrammarExerciseType, "choice">`、スキーマは `z.literal("choice" satisfies GrammarExerciseType)` の形にし、domain の値とつなぐ（domain から値が消えたら型エラーになる）
- 型・スキーマ・オブジェクトのキーは `id` を先頭にし、残りをアルファベット順にする（ルートの CLAUDE.md の規約。下のコード例は `id` もアルファベットの位置に書いてあるが、実装は `id` を先頭にした）
- 共有の tsconfig の `lib` は ES2020 なので、`String.prototype.replaceAll`・`Array.prototype.at`・`findLast` を使わない
- **`scripts/`・`test/`・`vitest.config.ts` も typecheck と lint の対象に入れる。** 既存の package では `scripts/` と `vitest.config.ts` が対象の外に残り、型の誤りを CI で拾えていない（decisions.md の D49 (11)(12)、#182）。新しい package は最初から入れる。`vitest.config.ts` が型か lint で通らない理由があれば、`@repo/content-extractor` と同じく eslint の `ignores` に入れて PR に理由を書き、D49 (12) の全体の PR に回す
- **挿絵は package の外（`apps/web/public/grammar/illustrations/`）を読むので、turbo のキャッシュの inputs に入らない。** 挿絵のファイルだけを差し替えると、手元の `turbo run build` がキャッシュを返して大きさの検査（G7）を飛ばす。CI の「Build shared packages」は turbo を通さない `pnpm --filter "./packages/**" build` なので毎回検査が走る。M3 の教材には挿絵が無いのでこの step では `turbo.json` を変えず、挿絵を入れる最初の教材の PR で `@repo/grammar-content#test` の `inputs` に `$TURBO_ROOT$/apps/web/public/grammar/illustrations/**` を足す（`@repo/data-warehouse#test` と同じ形）。api の Docker の build（`turbo prune api` の出力に `apps/web` が入らない）で挿絵が読めず `illustration_missing` になる件は、M3-9 で挿絵の検査を build の外（`check` と CI の test）に出して避けた（[step9](./step9-api-grammar-content.md) の設計方針）。build は挿絵を読まない
- **挿絵を探す web の public のパス（`WEB_PUBLIC_DIR`）は `read-content-files.ts` の 1 か所に置き、`scripts/build-catalog.ts` と `content.test.ts` が使う。** `readIllustrationSizes` は挿絵のディレクトリが無いと空の Map を返すので、package を置き直してパスがずれると、挿絵を書いた教材がファイルがあるのに `illustration_missing` で落ちる。`content.test.ts` でそのディレクトリがあることを確かめる

## validate.py の決まりとの対応

レビューのときに、下書きの検査の決まりが漏れなく移ったかをこの表で見る。

| validate.py | package | コード |
| --- | --- | --- |
| frontmatter（`---` で囲む）が無い | `splitSectionSource` | `frontmatter_missing` |
| YAML として読めない | `yaml` の `parseDocument` のエラー | `yaml_invalid` |
| 知らない項目（節・例文・設問・章・章末テスト） | `.strict()` | `schema_invalid` |
| 節のキーの形・100 文字・ファイル名と合う・重複 | `GRAMMAR_SECTION_KEY_PATTERN`・`max`・横断の検査 | `schema_invalid`・`section_key_mismatch`・`duplicate_key` |
| `title`・`summary`・`kind`・`status`・`minutes`（3〜15） | `sectionFrontmatterSchema` | `schema_invalid` |
| 例文 4〜6 個・`source`・`en`・`ja`・id の重複 | `exampleSchema`・`superRefine` | `schema_invalid`・`duplicate_key` |
| 英文の `[[...]]` が無い・数が合わない・入れ子（実装では、中の `[`・`]`、逆向きの `]] … [[`、閉じていない `[[` も止める。`splitHighlightedText` でほどいて、地の文に `[[`・`]]` が残るかで見る） | `exampleSchema` の `superRefine` | `highlight_invalid` |
| `code` に英文がそのまま入っていない（注意） | 横断の検査 | `code_without_sentence`（注意） |
| 図の `kind`・`sentence`・`caption_ja`・`segments` 2 つ以上・`role` | `figureSchema` | `schema_invalid` |
| `segments` をつないだ文が `sentence` と合わない | `figureSchema` の `superRefine` | `figure_segments_mismatch` |
| 確認問題の数（読む節 3 以上・解く節 4 以上）・形式が 2 種類以上 | `sectionFrontmatterSchema` の `superRefine`（G6 の 5 問まで も足す） | `section_exercise_count`・`section_exercise_types` |
| 設問のキーの形・重複・`type`・`source`・`prompt_ja`・`explanation_ja`・`mistake_ja` | `exerciseSchema` | `schema_invalid`・`duplicate_key` |
| 4 択：選択肢 4 つ・重複・`answer` 0〜3 | `exerciseSchema` | `schema_invalid`・`choices_duplicated` |
| 並べ替え：語 3 つ以上・正解が語の並べ替え・正解の重複・最初から正解の並び | `exerciseSchema` の `superRefine` | `schema_invalid`・`reorder_answer_not_permutation`・`reorder_answers_duplicated`・`reorder_tokens_solved` |
| 穴埋め：空所 `____` が 1 つ・`accepted` の重複 | `exerciseSchema` の `superRefine` | `fill_blank_blank_count`・`accepted_duplicated` |
| 本文の記法（見出しは ## / ###・引用・リンク・HTML・斜体・本文の `[[`・使えないディレクティブ。実装では `::example`・`::figure`・`:::note` のラベルと、`id`〈note は `tone`〉以外の属性も止める。remark が見出しやディレクティブと読まない書き損じ〈`##形`・全角空白の `##　形`・`##` だけの行・`{` の前に空白のある `:::note {…}`〉も、validate.py と同じくコードブロックの外の行を 1 行ずつ見て止める。`#` で始まる行は `^#{2,3} \S`、`:` で始まる行は決まった形だけ） | `convertMarkdownToBlocks` | `unsupported_syntax`・`highlight_in_body` |
| `:::note` と `:::` の対応 | `splitSectionSource` の行の数え | `note_unbalanced` |
| 例文・図が frontmatter に無い・本文で使われていない | `convertMarkdownToBlocks` | `reference_not_found`・`reference_unused` |
| 章：知らない項目・`key` がディレクトリ名・`required_plan`・`goals_ja` 3〜6・節 3〜5 | `chapterSchema`・横断の検査 | `schema_invalid`・`chapter_key_mismatch` |
| 章：`sections` の順とファイルの順。章のディレクトリ直下の `NN-名前.md` の形でない `.md`（`5-extra.md`・`extra.md` など）も、validate.py と同じく止める | 横断の検査（`listSectionFiles` が形の違うファイルを返し、`buildChapter` がエラーにする） | `section_order_mismatch` |
| 章：確認問題に 3 形式がそろう | 横断の検査 | `chapter_exercise_types` |
| 章末テスト：`key` が `{章}.test`・`title`・`status`・`minutes`・8〜10 問・3 形式 | `testSchema`・横断の検査 | `schema_invalid`・`test_key_mismatch`・`test_exercise_types` |
| `_book.yaml`：章の重複・章のディレクトリが無い | `bookSchema`・横断の検査 | `duplicate_key`・`chapter_missing` |
| （足した）部の `level` | `bookSchema` | `schema_invalid` |
| （足した）章の中で `status` がそろう | 横断の検査 | `chapter_status_mixed` |
| （足した）節の名前に `test` を使わない | 横断の検査 | `section_name_reserved` |
| （足した）挿絵のファイルがある・150KB 以下 | 横断の検査 | `illustration_missing`・`illustration_too_large` |
| （足した）図の id の重複 | `sectionFrontmatterSchema` の `superRefine` | `duplicate_key` |
| （足した）章末テストの設問に `hint_ja` を書かない（未決 8。章末テストは力を測るので付けない） | `testExerciseSchema`（節の設問の 3 形式から `hint_ja` を外したスキーマ） | `schema_invalid` |

**エラーの場所の行はファイルの行にする**（エディタの行番号と合わせ、教材を直す人が frontmatter の行数を足さずに済むように）。本文の記法のエラー（`unsupported_syntax`・`highlight_in_body`・`reference_not_found`）は `{where}:{ファイルの行}行`、YAML のエラーは `{where}:{ファイルの行}行`。`splitSectionSource` が本文の 1 行目のファイルの行（`bodyFirstLine` = frontmatter の行数 + 3）を返し、`convertMarkdownToBlocks` は `firstLine` を受けて remark の行に足す。validate.py は本文の中の行（`本文{i}行`）を出していたが、ファイルの行の方が探しやすいので変える。`reference_unused` は frontmatter の側の誤りなので、行を付けずファイルだけ

## 対応内容

### `packages/domain/src/const/grammar.ts`（新規）

```ts
export const GRAMMAR_CHAPTER_KEY_PATTERN = /^[a-z0-9-]+$/

export const GRAMMAR_CONTENT_STATUSES = ["draft", "published"] as const

export const GRAMMAR_EXAMPLE_SOURCES = [
  "api_reference",
  "changelog",
  "chat",
  "cli",
  "code_comment",
  "code_review",
  "commit_message",
  "docs",
  "error_message",
  "issue",
  "log",
  "pull_request",
] as const

export const GRAMMAR_EXERCISE_TYPES = ["choice", "fill_blank", "reorder"] as const

export const GRAMMAR_FIGURE_KINDS = ["illustration", "sentence_diagram"] as const

export const GRAMMAR_FIGURE_ROLES = [
  "agent",
  "auxiliary",
  "base_verb",
  "be",
  "complement",
  "connector",
  "determiner",
  "head",
  "modal",
  "modifier",
  "not",
  "object",
  "particle",
  "past_participle",
  "preposition",
  "subject",
  "there",
  "verb",
] as const

export const GRAMMAR_KEY_MAX_LENGTH = 100

export const GRAMMAR_LEVELS = ["basic", "intermediate"] as const

export const GRAMMAR_NOTE_TONES = ["pitfall", "tip"] as const

export const GRAMMAR_SECTION_KEY_PATTERN = /^[a-z0-9-]+\.[a-z0-9-]+$/

export const GRAMMAR_SECTION_KINDS = ["practice", "read"] as const

export const GRAMMAR_TEST_SECTION_NAME = "test"
```

`GRAMMAR_SECTION_KEY_PATTERN` の上の `/** */` に「節のキーは `{章のキー}.{節の名前}`。章末テストは `{章のキー}.test`。一度公開したら変えない（進捗の記録と学習パスのマスがキーで引く）」を書く（コードから読めない約束なので）。

### `packages/domain/src/types/grammar.ts`（新規）

```ts
import type {
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_EXAMPLE_SOURCES,
  GRAMMAR_EXERCISE_TYPES,
  GRAMMAR_FIGURE_KINDS,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_LEVELS,
  GRAMMAR_NOTE_TONES,
  GRAMMAR_SECTION_KINDS,
} from "../const/grammar"

export type GrammarContentStatus = (typeof GRAMMAR_CONTENT_STATUSES)[number]

export type GrammarExampleSource = (typeof GRAMMAR_EXAMPLE_SOURCES)[number]

export type GrammarExerciseType = (typeof GRAMMAR_EXERCISE_TYPES)[number]

export type GrammarFigureKind = (typeof GRAMMAR_FIGURE_KINDS)[number]

export type GrammarFigureRole = (typeof GRAMMAR_FIGURE_ROLES)[number]

export type GrammarLevel = (typeof GRAMMAR_LEVELS)[number]

export type GrammarNoteTone = (typeof GRAMMAR_NOTE_TONES)[number]

export type GrammarSectionKind = (typeof GRAMMAR_SECTION_KINDS)[number]
```

### `packages/domain/src/rules/grammar.ts`（新規）

```ts
import { GRAMMAR_SECTION_KEY_PATTERN, GRAMMAR_TEST_SECTION_NAME } from "../const/grammar"

export const buildGrammarTestKey = (chapterKey: string): string => `${chapterKey}.${GRAMMAR_TEST_SECTION_NAME}`

export const isGrammarTestKey = (key: string): boolean => key.endsWith(`.${GRAMMAR_TEST_SECTION_NAME}`)

export const splitGrammarSectionKey = (key: string): { chapterKey: string; name: string } | null => {
  if (!GRAMMAR_SECTION_KEY_PATTERN.test(key)) return null
  const [chapterKey, name] = key.split(".")
  return { chapterKey, name }
}
```

### `packages/domain/src/index.ts`（足す行）

ファイル名の順の位置（`./const/goal` の後・`./const/id` の前、`./rules/goal` の後・`./rules/learning-path` の前、`./types/goal` の後・`./types/learning-path` の前）に足す。M2-1・M2-2 で `learning-path`・`xp` が入っているので、main の今の `index.ts` を見て位置を決める。

```ts
export {
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_EXAMPLE_SOURCES,
  GRAMMAR_EXERCISE_TYPES,
  GRAMMAR_FIGURE_KINDS,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_LEVELS,
  GRAMMAR_NOTE_TONES,
  GRAMMAR_SECTION_KEY_PATTERN,
  GRAMMAR_SECTION_KINDS,
  GRAMMAR_TEST_SECTION_NAME,
} from "./const/grammar"
export { buildGrammarTestKey, isGrammarTestKey, splitGrammarSectionKey } from "./rules/grammar"
export type {
  GrammarContentStatus,
  GrammarExampleSource,
  GrammarExerciseType,
  GrammarFigureKind,
  GrammarFigureRole,
  GrammarLevel,
  GrammarNoteTone,
  GrammarSectionKind,
} from "./types/grammar"
```

### `packages/features/grammar-content/package.json`（新規）

```json
{
  "name": "@repo/grammar-content",
  "version": "1.0.0",
  "private": true,
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "files": ["dist"],
  "sideEffects": false,
  "scripts": {
    "build": "tsc --project tsconfig.build.json && tsx scripts/build-catalog.ts",
    "check": "tsx scripts/build-catalog.ts --check",
    "clean": "rm -rf dist",
    "dev": "tsc --project tsconfig.build.json && tsx watch --include \"content/**/*\" scripts/build-catalog.ts",
    "lint": "eslint 'src/**/*.ts' 'test/**/*.ts' 'scripts/**/*.ts' vitest.config.ts",
    "lint:fix": "eslint 'src/**/*.ts' 'test/**/*.ts' 'scripts/**/*.ts' vitest.config.ts --fix",
    "test": "vitest run",
    "test:ci": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@repo/domain": "workspace:^"
  },
  "devDependencies": {
    "@repo/eslint-config": "workspace:^",
    "@repo/typescript-config": "workspace:^",
    "@types/mdast": "^4.0.4",
    "@types/node": "^24.10.1",
    "eslint": "^9.39.1",
    "mdast-util-directive": "^3.2.1",
    "remark-directive": "^4.0.0",
    "remark-gfm": "^4.0.1",
    "remark-parse": "^11.0.0",
    "tsx": "^4.21.0",
    "typescript": "^5.9.3",
    "unified": "^11.0.5",
    "vitest": "^4.1.5",
    "yaml": "^2.9.1",
    "zod": "^3.25.76"
  }
}
```

- 版は repo の既存（`@repo/content-extractor`・`@repo/api-schema`）とそろえる。`remark-directive`・`mdast-util-directive` は新しく入れるので、入れたときの最新の安定版を `pnpm add -D` で入れ、出た版を書く
- `@repo/domain` は実行時に使う型（`Plan` など）のためで、型だけの import なので dist には残らない。依存の向きを lint と turbo に知らせるため `dependencies` に置く

### `packages/features/grammar-content/tsconfig.json`・`tsconfig.build.json`・`vitest.config.ts`・`eslint.config.js`（新規）

```json
{
  "extends": "@repo/typescript-config/base.json",
  "compilerOptions": {
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "types": ["node", "vitest/globals"]
  },
  "include": ["${configDir}/src/**/*", "${configDir}/test/**/*", "${configDir}/scripts/**/*", "${configDir}/vitest.config.ts"]
}
```

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "rootDir": "./src"
  },
  "include": ["src/index.ts", "src/catalog.ts", "src/types.ts"],
  "exclude": ["node_modules", "dist", "test", "scripts"]
}
```

```ts
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["test/**/*.test.ts"],
  },
})
```

```js
module.exports = require("@repo/eslint-config")
```

`tsconfig.build.json` の `include` の上に、JSON では `/** */` を書けないので、README の「package の作り」の節に「実行時のファイルだけを dist に入れる（remark などを本番の依存にしないため）」を書く。

### `packages/features/grammar-content/src/types.ts`（新規）

```ts
import type {
  GrammarContentStatus,
  GrammarExampleSource,
  GrammarFigureRole,
  GrammarLevel,
  GrammarNoteTone,
  GrammarSectionKind,
  Plan,
} from "@repo/domain"

export type GrammarCatalogRun = {
  bold: boolean
  code: boolean
  text: string
}

export type GrammarCatalogExample = {
  code: string | null
  contextJa: string | null
  en: string
  enSegments: { highlight: boolean; text: string }[]
  id: string
  ja: string
  source: GrammarExampleSource
}

export type GrammarCatalogSentenceDiagram = {
  captionJa: string
  id: string
  kind: "sentence_diagram"
  segments: { labelJa: string; role: GrammarFigureRole; text: string }[]
  sentence: string
}

export type GrammarCatalogIllustration = {
  alt: string
  captionJa: string | null
  height: number
  id: string
  kind: "illustration"
  src: string
  width: number
}

export type GrammarCatalogFigure = GrammarCatalogIllustration | GrammarCatalogSentenceDiagram

export type GrammarCatalogInlineBlock =
  | { runs: GrammarCatalogRun[]; type: "paragraph" }
  | { items: GrammarCatalogRun[][]; ordered: boolean; type: "list" }

export type GrammarCatalogBlock =
  | GrammarCatalogInlineBlock
  | { anchor: string; level: 2 | 3; text: string; type: "heading" }
  | { header: GrammarCatalogRun[][]; rows: GrammarCatalogRun[][][]; type: "table" }
  | { lang: string | null; text: string; type: "code" }
  | { example: GrammarCatalogExample; type: "example" }
  | { figure: GrammarCatalogFigure; type: "figure" }
  | { blocks: GrammarCatalogInlineBlock[]; tone: GrammarNoteTone; type: "note" }

type GrammarCatalogExerciseBase = {
  contextJa: string | null
  explanationJa: string
  hintJa: string | null
  key: string
  mistakeJa: string
  promptJa: string
  source: GrammarExampleSource
}

export type GrammarCatalogChoiceExercise = GrammarCatalogExerciseBase & {
  answer: number
  choices: string[]
  sentence: string
  type: "choice"
}

export type GrammarCatalogReorderExercise = GrammarCatalogExerciseBase & {
  answers: string[][]
  tokens: string[]
  type: "reorder"
}

export type GrammarCatalogFillBlankExercise = GrammarCatalogExerciseBase & {
  accepted: string[]
  sentence: string
  type: "fill_blank"
}

export type GrammarCatalogExercise = GrammarCatalogChoiceExercise | GrammarCatalogFillBlankExercise | GrammarCatalogReorderExercise

export type GrammarCatalogSection = {
  blocks: GrammarCatalogBlock[]
  chapterKey: string
  examples: GrammarCatalogExample[]
  exercises: GrammarCatalogExercise[]
  figures: GrammarCatalogFigure[]
  key: string
  kind: GrammarSectionKind
  minutes: number
  name: string
  number: number
  status: GrammarContentStatus
  summary: string
  title: string
}

export type GrammarCatalogTest = {
  chapterKey: string
  exercises: GrammarCatalogExercise[]
  key: string
  minutes: number
  status: GrammarContentStatus
  title: string
}

export type GrammarCatalogChapter = {
  description: string
  goalsJa: string[]
  key: string
  number: number
  requiredPlan: Plan
  sections: GrammarCatalogSection[]
  status: GrammarContentStatus
  test: GrammarCatalogTest
  title: string
}

export type GrammarCatalogPart = {
  chapters: GrammarCatalogChapter[]
  key: string
  level: GrammarLevel
  title: string
}

export type GrammarCatalog = {
  parts: GrammarCatalogPart[]
}
```

- `GrammarCatalog` の上の `/** */` に「正解（`answer`・`answers`・`accepted`）と解説を含む。api の中だけで使い、正解を除いてから返す」を書く
- `GrammarCatalogChapter.status` は章の中でそろえた節と章末テストの `status`

### `packages/features/grammar-content/src/catalog.ts`・`src/index.ts`（新規）

```ts
import { readFileSync } from "node:fs"
import path from "node:path"

import type { GrammarCatalog } from "./types"

export const loadGrammarCatalog = (): GrammarCatalog =>
  JSON.parse(readFileSync(path.join(__dirname, "catalog.json"), "utf8")) as GrammarCatalog
```

```ts
export { loadGrammarCatalog } from "./catalog"
export type {
  GrammarCatalog,
  GrammarCatalogBlock,
  GrammarCatalogChapter,
  GrammarCatalogChoiceExercise,
  GrammarCatalogExample,
  GrammarCatalogExercise,
  GrammarCatalogFigure,
  GrammarCatalogFillBlankExercise,
  GrammarCatalogIllustration,
  GrammarCatalogInlineBlock,
  GrammarCatalogPart,
  GrammarCatalogReorderExercise,
  GrammarCatalogRun,
  GrammarCatalogSection,
  GrammarCatalogSentenceDiagram,
  GrammarCatalogTest,
} from "./types"
```

`loadGrammarCatalog` の上の `/** */` に「build（`scripts/build-catalog.ts`）が検査を通した JSON を読むので、ここでは検査しない。呼ぶたびにファイルを読むので、呼ぶ側が起動時に 1 回だけ呼ぶ」を書く。

### `packages/features/grammar-content/src/builder/content-issue.ts`（新規）

```ts
export const CONTENT_ISSUE_CODES = [
  "accepted_duplicated",
  "chapter_exercise_types",
  "chapter_key_mismatch",
  "chapter_missing",
  "chapter_status_mixed",
  "choices_duplicated",
  "code_without_sentence",
  "duplicate_key",
  "figure_segments_mismatch",
  "fill_blank_blank_count",
  "frontmatter_missing",
  "highlight_in_body",
  "highlight_invalid",
  "illustration_missing",
  "illustration_too_large",
  "note_unbalanced",
  "reference_not_found",
  "reference_unused",
  "reorder_answer_not_permutation",
  "reorder_answers_duplicated",
  "reorder_tokens_solved",
  "schema_invalid",
  "section_exercise_count",
  "section_exercise_types",
  "section_key_mismatch",
  "section_name_reserved",
  "section_order_mismatch",
  "test_exercise_types",
  "test_key_mismatch",
  "unsupported_syntax",
  "yaml_invalid",
] as const

export type ContentIssueCode = (typeof CONTENT_ISSUE_CODES)[number]

export type ContentIssue = {
  code: ContentIssueCode
  level: "error" | "warning"
  message: string
  where: string
}

export const createContentError = (code: ContentIssueCode, where: string, message: string): ContentIssue =>
  ({ code, level: "error", message, where })

export const createContentWarning = (code: ContentIssueCode, where: string, message: string): ContentIssue =>
  ({ code, level: "warning", message, where })

export const hasContentError = (issues: readonly ContentIssue[]): boolean =>
  issues.some((issue) => issue.level === "error")

export const formatContentIssue = (issue: ContentIssue): string =>
  `[${issue.level === "error" ? "ERROR" : "WARN"}] ${issue.where}: ${issue.message}（${issue.code}）`
```

### `packages/features/grammar-content/src/schema/`（新規）

Zod の基本の検査のほかに `superRefine` で足すエラーは `ctx.addIssue({ code: z.ZodIssueCode.custom, message, params: { code: "<ContentIssueCode>" }, path })` で `params.code` を持たせる。`build-grammar-catalog.ts` の `convertZodIssues` が、`params.code` があればそのコード、無ければ `schema_invalid` にする。

`exercise.ts`：

```ts
import { GRAMMAR_EXAMPLE_SOURCES } from "@repo/domain"
import { z } from "zod"

import type { ContentIssueCode } from "../builder/content-issue"

export const LOCAL_ID_PATTERN = /^[a-z0-9-]+$/

export const BLANK = "____"

export const requiredText = z.string().trim().min(1)

export const normalizeForComparison = (value: string): string =>
  value.replace(/[’‘]/g, "'").replace(/　/g, " ").trim().toLowerCase().replace(/\s+/g, " ")

export const addContentIssue = (ctx: z.RefinementCtx, code: ContentIssueCode, message: string, path: (number | string)[]): void => {
  ctx.addIssue({ code: z.ZodIssueCode.custom, message, params: { code }, path })
}

const exerciseBaseShape = {
  context_ja: requiredText.optional(),
  explanation_ja: requiredText,
  hint_ja: requiredText.optional(),
  key: z.string().regex(LOCAL_ID_PATTERN),
  mistake_ja: requiredText,
  prompt_ja: requiredText,
  source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
}

const countBlanks = (sentence: string): number => sentence.split(BLANK).length - 1

const isPermutation = (tokens: readonly string[], answer: readonly string[]): boolean =>
  tokens.length === answer.length && [...tokens].sort().join("\n") === [...answer].sort().join("\n")

const hasDuplicates = (values: readonly string[]): boolean => new Set(values).size !== values.length

export const exerciseSchema = z
  .discriminatedUnion("type", [
    z.object({
      ...exerciseBaseShape,
      answer: z.number().int().min(0).max(3),
      choices: z.array(requiredText).length(4),
      sentence: requiredText,
      type: z.literal("choice"),
    }).strict(),
    z.object({
      ...exerciseBaseShape,
      answers: z.array(z.array(z.string().min(1))).min(1),
      tokens: z.array(z.string().min(1)).min(3),
      type: z.literal("reorder"),
    }).strict(),
    z.object({
      ...exerciseBaseShape,
      accepted: z.array(requiredText).min(1),
      sentence: requiredText,
      type: z.literal("fill_blank"),
    }).strict(),
  ])
  .superRefine((exercise, ctx) => {
    switch (exercise.type) {
      case "choice":
        if (hasDuplicates(exercise.choices.map(normalizeForComparison))) {
          addContentIssue(ctx, "choices_duplicated", "choices に重複がある", ["choices"])
        }
        return
      case "reorder":
        exercise.answers.forEach((answer, index) => {
          if (!isPermutation(exercise.tokens, answer)) {
            addContentIssue(ctx, "reorder_answer_not_permutation", `answers[${index}] が tokens の並べ替えになっていない`, ["answers", index])
          }
        })
        if (hasDuplicates(exercise.answers.map((answer) => answer.join(" ")))) {
          addContentIssue(ctx, "reorder_answers_duplicated", "answers に重複がある", ["answers"])
        }
        if (exercise.answers.some((answer) => answer.join(" ") === exercise.tokens.join(" "))) {
          addContentIssue(ctx, "reorder_tokens_solved", "tokens の並びが最初から正解になっている", ["tokens"])
        }
        return
      case "fill_blank":
        if (countBlanks(exercise.sentence) !== 1) {
          addContentIssue(ctx, "fill_blank_blank_count", "sentence の空所 ____ は 1 つ", ["sentence"])
        }
        if (hasDuplicates(exercise.accepted.map(normalizeForComparison))) {
          addContentIssue(ctx, "accepted_duplicated", "accepted がならすと重複する", ["accepted"])
        }
    }
  })

export type ExerciseInput = z.infer<typeof exerciseSchema>
```

- `normalizeForComparison` の上の `/** */` に「選択肢と正解の候補の重複を見るためのならし。採点で同じ答えとみなす候補を重複として止めるため、採点のならしができたらそれに置き換える」を書く（main のコードから、main に無い文書や step の名前を指さない）
- 4 択の `sentence` に空所が無いのはエラーにしない（F1）

`example.ts`：

```ts
import { GRAMMAR_EXAMPLE_SOURCES } from "@repo/domain"
import { z } from "zod"

import { addContentIssue, LOCAL_ID_PATTERN, requiredText } from "./exercise"

const findHighlightProblem = (en: string): string | null => {
  const openCount = en.split("[[").length - 1
  const closeCount = en.split("]]").length - 1
  if (openCount === 0) return "英文に [[...]] が無い"
  if (openCount !== closeCount) return "[[ と ]] の数が合わない"
  if (/\[\[[^\]]*\[\[/.test(en)) return "[[ が入れ子になっている"
  if (/\[\[\s*\]\]/.test(en)) return "[[ ]] の中が空"
  return null
}

export const exampleSchema = z
  .object({
    code: requiredText.optional(),
    context_ja: requiredText.optional(),
    en: requiredText,
    id: z.string().regex(LOCAL_ID_PATTERN),
    ja: requiredText,
    source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
  })
  .strict()
  .superRefine((example, ctx) => {
    const problem = findHighlightProblem(example.en)
    if (problem) addContentIssue(ctx, "highlight_invalid", problem, ["en"])
  })

export type ExampleInput = z.infer<typeof exampleSchema>
```

`figure.ts`：

```ts
import { GRAMMAR_FIGURE_ROLES } from "@repo/domain"
import { z } from "zod"

import { addContentIssue, LOCAL_ID_PATTERN, requiredText } from "./exercise"

const ILLUSTRATION_SRC_PATTERN = /^\/grammar\/illustrations\/[a-z0-9-]+\.(png|svg|webp)$/

const trimFinalPeriod = (sentence: string): string => sentence.replace(/\.$/, "")

export const figureSchema = z
  .discriminatedUnion("kind", [
    z.object({
      caption_ja: requiredText,
      id: z.string().regex(LOCAL_ID_PATTERN),
      kind: z.literal("sentence_diagram"),
      segments: z
        .array(z.object({ label_ja: requiredText, role: z.enum(GRAMMAR_FIGURE_ROLES), text: requiredText }).strict())
        .min(2),
      sentence: requiredText,
    }).strict(),
    z.object({
      alt: requiredText,
      caption_ja: requiredText.optional(),
      height: z.number().int().positive(),
      id: z.string().regex(LOCAL_ID_PATTERN),
      kind: z.literal("illustration"),
      src: z.string().regex(ILLUSTRATION_SRC_PATTERN),
      width: z.number().int().positive(),
    }).strict(),
  ])
  .superRefine((figure, ctx) => {
    if (figure.kind !== "sentence_diagram") return
    const joined = figure.segments.map((segment) => segment.text).join(" ")
    if (trimFinalPeriod(joined) !== trimFinalPeriod(figure.sentence)) {
      addContentIssue(ctx, "figure_segments_mismatch", `segments をつないだ文が sentence と合わない: '${joined}'`, ["segments"])
    }
  })

export type FigureInput = z.infer<typeof figureSchema>
```

`section.ts`：

```ts
import {
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_SECTION_KEY_PATTERN,
  GRAMMAR_SECTION_KINDS,
} from "@repo/domain"
import { z } from "zod"

import { exampleSchema } from "./example"
import { addContentIssue, exerciseSchema, requiredText } from "./exercise"
import { figureSchema } from "./figure"

const SECTION_EXERCISE_RANGE = { max: 5, min: 3 } as const

const PRACTICE_MIN_EXERCISES = 4

const findDuplicates = (values: readonly string[]): string[] =>
  values.filter((value, index) => values.indexOf(value) !== index)

export const sectionFrontmatterSchema = z
  .object({
    examples: z.array(exampleSchema).min(4).max(6),
    exercises: z.array(exerciseSchema),
    figures: z.array(figureSchema).default([]),
    key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_SECTION_KEY_PATTERN),
    kind: z.enum(GRAMMAR_SECTION_KINDS),
    minutes: z.number().int().min(3).max(15),
    status: z.enum(GRAMMAR_CONTENT_STATUSES),
    summary: requiredText,
    title: requiredText,
  })
  .strict()
  .superRefine((section, ctx) => {
    const minExercises = section.kind === "practice" ? PRACTICE_MIN_EXERCISES : SECTION_EXERCISE_RANGE.min
    if (section.exercises.length < minExercises || section.exercises.length > SECTION_EXERCISE_RANGE.max) {
      addContentIssue(ctx, "section_exercise_count", `確認問題は ${minExercises}〜${SECTION_EXERCISE_RANGE.max} 問: ${section.exercises.length}`, ["exercises"])
    }
    if (new Set(section.exercises.map((exercise) => exercise.type)).size < 2) {
      addContentIssue(ctx, "section_exercise_types", "確認問題の形式が 1 種類だけ", ["exercises"])
    }
    const duplicated = [
      ...findDuplicates(section.exercises.map((exercise) => exercise.key)),
      ...findDuplicates(section.examples.map((example) => example.id)),
      ...findDuplicates(section.figures.map((figure) => figure.id)),
    ]
    duplicated.forEach((key) => addContentIssue(ctx, "duplicate_key", `キーか id が重複: ${key}`, []))
  })

export type SectionFrontmatterInput = z.infer<typeof sectionFrontmatterSchema>
```

- `SECTION_EXERCISE_RANGE` と `PRACTICE_MIN_EXERCISES` にはコメントを付けない（名前と値で読める。品質ゲートの番号は main に無い文書を指すので書かない）
- 例文の `code` に英文が入っていない（注意）は、エラーではないので Zod ではなく `build-grammar-catalog.ts` で見る

`chapter.ts`（章・章末テスト・部の順）：

```ts
import {
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_CONTENT_STATUSES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_LEVELS,
  GRAMMAR_SECTION_KEY_PATTERN,
  PLANS,
} from "@repo/domain"
import { z } from "zod"

import { addContentIssue, exerciseSchema, requiredText } from "./exercise"

const chapterKeySchema = z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN)

export const chapterSchema = z
  .object({
    description: requiredText,
    goals_ja: z.array(requiredText).min(3).max(6),
    key: chapterKeySchema,
    required_plan: z.enum(PLANS),
    sections: z.array(z.string().regex(GRAMMAR_SECTION_KEY_PATTERN)).min(3).max(5),
    title: requiredText,
  })
  .strict()

export const testSchema = z
  .object({
    exercises: z.array(exerciseSchema).min(8).max(10),
    key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_SECTION_KEY_PATTERN),
    minutes: z.number().int().min(5).max(20),
    status: z.enum(GRAMMAR_CONTENT_STATUSES),
    title: requiredText,
  })
  .strict()
  .superRefine((test, ctx) => {
    const keys = test.exercises.map((exercise) => exercise.key)
    keys
      .filter((key, index) => keys.indexOf(key) !== index)
      .forEach((key) => addContentIssue(ctx, "duplicate_key", `設問のキーが重複: ${key}`, ["exercises"]))
  })

export const bookSchema = z
  .object({
    parts: z
      .array(
        z.object({
          chapters: z.array(chapterKeySchema).min(1),
          key: chapterKeySchema,
          level: z.enum(GRAMMAR_LEVELS),
          title: requiredText,
        }).strict(),
      )
      .min(1),
  })
  .strict()

export type BookInput = z.infer<typeof bookSchema>
export type ChapterInput = z.infer<typeof chapterSchema>
export type TestInput = z.infer<typeof testSchema>
```

### `packages/features/grammar-content/src/markdown/split-highlighted-text.ts`・`split-section-source.ts`（新規）

```ts
import type { GrammarCatalogExample } from "../types"

export const splitHighlightedText = (en: string): GrammarCatalogExample["enSegments"] =>
  en
    .split(/(\[\[[^\]]+\]\])/)
    .filter((part) => part !== "")
    .map((part) => (part.startsWith("[[") ? { highlight: true, text: part.slice(2, -2) } : { highlight: false, text: part }))
```

```ts
const FRONTMATTER_PATTERN = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/

export const splitSectionSource = (source: string): { body: string; frontmatter: string } | null => {
  const match = FRONTMATTER_PATTERN.exec(source)
  return match ? { body: match[2], frontmatter: match[1] } : null
}

export const countNoteBalance = (body: string): number =>
  body
    .split("\n")
    .map((line) => line.trim())
    .reduce((depth, line) => (line.startsWith(":::note") ? depth + 1 : line === ":::" ? depth - 1 : depth), 0)
```

`countNoteBalance` の上の `/** */` に「remark-directive は閉じていない `:::note` を文書の終わりまでの囲みとして読み、エラーにしない。そのため行で数える（0 でなければ対応が取れていない）」を書く。コードブロックは教材に無いが、` ``` ` の中は数えないようにする（validate.py と同じ。実装では行を順に見て、` ``` ` で切り替える）。

### `packages/features/grammar-content/src/markdown/convert-markdown-to-blocks.ts`（新規）

許す記法だけをブロックにし、それ以外はエラーにする。例文・図は frontmatter から引いてブロックに入れ、使った ID を数えて、使わなかった ID もエラーにする。

```ts
import { GRAMMAR_NOTE_TONES, type GrammarNoteTone } from "@repo/domain"
import type { List, PhrasingContent, RootContent, Table } from "mdast"
import type { ContainerDirective, LeafDirective } from "mdast-util-directive"
import remarkDirective from "remark-directive"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import { unified } from "unified"

import { type ContentIssue, createContentError } from "../builder/content-issue"
import type { GrammarCatalogBlock, GrammarCatalogExample, GrammarCatalogFigure, GrammarCatalogInlineBlock, GrammarCatalogRun } from "../types"

type ConvertContext = {
  examples: ReadonlyMap<string, GrammarCatalogExample>
  figures: ReadonlyMap<string, GrammarCatalogFigure>
  headingCount: number
  issues: ContentIssue[]
  usedExampleIds: Set<string>
  usedFigureIds: Set<string>
  where: string
}

const reportUnsupported = (context: ConvertContext, node: { position?: { start: { line: number } } }, label: string): void => {
  context.issues.push(createContentError("unsupported_syntax", `${context.where}:本文${node.position?.start.line ?? "?"}行`, `使えない記法: ${label}`))
}

const mergeRuns = (runs: GrammarCatalogRun[]): GrammarCatalogRun[] =>
  runs.reduce<GrammarCatalogRun[]>((merged, run) => {
    const last = merged[merged.length - 1]
    if (last && last.bold === run.bold && last.code === run.code) {
      return [...merged.slice(0, -1), { ...last, text: last.text + run.text }]
    }
    return [...merged, run]
  }, [])

const convertPhrasing = (nodes: PhrasingContent[], context: ConvertContext, bold = false): GrammarCatalogRun[] =>
  mergeRuns(
    nodes.flatMap((node): GrammarCatalogRun[] => {
      switch (node.type) {
        case "text":
          if (node.value.includes("[[")) {
            context.issues.push(createContentError("highlight_in_body", context.where, "本文に [[ ]] は使えない（例文の en だけ）"))
          }
          return [{ bold, code: false, text: node.value }]
        case "inlineCode":
          return [{ bold, code: true, text: node.value }]
        case "strong":
          return convertPhrasing(node.children, context, true)
        case "emphasis":
          reportUnsupported(context, node, "斜体")
          return []
        case "link":
        case "linkReference":
          reportUnsupported(context, node, "リンク")
          return []
        default:
          reportUnsupported(context, node, node.type)
          return []
      }
    }),
  )

const convertRunsToText = (runs: GrammarCatalogRun[]): string => runs.map((run) => run.text).join("")

const convertList = (node: List, context: ConvertContext): GrammarCatalogInlineBlock => ({
  items: node.children.map((item) => {
    const [paragraph, ...rest] = item.children
    if (paragraph?.type !== "paragraph" || rest.length > 0) {
      reportUnsupported(context, item, "箇条書きの入れ子か、2 段落以上の項目")
      return []
    }
    return convertPhrasing(paragraph.children, context)
  }),
  ordered: node.ordered === true,
  type: "list",
})

const convertTable = (node: Table, context: ConvertContext): GrammarCatalogBlock => {
  const [headerRow, ...bodyRows] = node.children
  return {
    header: headerRow.children.map((cell) => convertPhrasing(cell.children, context)),
    rows: bodyRows.map((row) => row.children.map((cell) => convertPhrasing(cell.children, context))),
    type: "table",
  }
}

const findDirectiveId = (node: ContainerDirective | LeafDirective): string | null => node.attributes?.id ?? null

const convertReference = (node: LeafDirective, context: ConvertContext): GrammarCatalogBlock[] => {
  const id = findDirectiveId(node)
  if (node.name === "example") {
    const example = id ? context.examples.get(id) : undefined
    if (!example || !id) {
      context.issues.push(createContentError("reference_not_found", context.where, `例文 ${id ?? "(id なし)"} が frontmatter に無い`))
      return []
    }
    context.usedExampleIds.add(id)
    return [{ example, type: "example" }]
  }
  if (node.name === "figure") {
    const figure = id ? context.figures.get(id) : undefined
    if (!figure || !id) {
      context.issues.push(createContentError("reference_not_found", context.where, `図 ${id ?? "(id なし)"} が frontmatter に無い`))
      return []
    }
    context.usedFigureIds.add(id)
    return [{ figure, type: "figure" }]
  }
  reportUnsupported(context, node, `::${node.name}`)
  return []
}

const isNoteTone = (value: string | null | undefined): value is GrammarNoteTone =>
  (GRAMMAR_NOTE_TONES as readonly (string | null | undefined)[]).includes(value)

const convertNote = (node: ContainerDirective, context: ConvertContext): GrammarCatalogBlock[] => {
  const tone = node.attributes?.tone
  if (node.name !== "note" || !isNoteTone(tone)) {
    reportUnsupported(context, node, `:::${node.name}`)
    return []
  }
  const blocks = node.children.flatMap((child): GrammarCatalogInlineBlock[] => {
    if (child.type === "paragraph") return [{ runs: convertPhrasing(child.children, context), type: "paragraph" }]
    if (child.type === "list") return [convertList(child, context)]
    reportUnsupported(context, child, `:::note の中の ${child.type}`)
    return []
  })
  return [{ blocks, tone, type: "note" }]
}

const convertNode = (node: RootContent, context: ConvertContext): GrammarCatalogBlock[] => {
  switch (node.type) {
    case "heading": {
      if (node.depth !== 2 && node.depth !== 3) {
        reportUnsupported(context, node, "見出しは ## と ### だけ")
        return []
      }
      context.headingCount += 1
      return [{ anchor: `heading-${context.headingCount}`, level: node.depth, text: convertRunsToText(convertPhrasing(node.children, context)), type: "heading" }]
    }
    case "paragraph":
      return [{ runs: convertPhrasing(node.children, context), type: "paragraph" }]
    case "list":
      return [convertList(node, context)]
    case "table":
      return [convertTable(node, context)]
    case "code":
      return [{ lang: node.lang ?? null, text: node.value, type: "code" }]
    case "leafDirective":
      return convertReference(node, context)
    case "containerDirective":
      return convertNote(node, context)
    case "blockquote":
      reportUnsupported(context, node, "引用（>）")
      return []
    default:
      reportUnsupported(context, node, node.type)
      return []
  }
}

export const convertMarkdownToBlocks = ({
  body,
  examples,
  figures,
  where,
}: {
  body: string
  examples: ReadonlyMap<string, GrammarCatalogExample>
  figures: ReadonlyMap<string, GrammarCatalogFigure>
  where: string
}): { blocks: GrammarCatalogBlock[]; issues: ContentIssue[] } => {
  const context: ConvertContext = {
    examples,
    figures,
    headingCount: 0,
    issues: [],
    usedExampleIds: new Set(),
    usedFigureIds: new Set(),
    where,
  }
  const root = unified().use(remarkParse).use(remarkGfm).use(remarkDirective).parse(body)
  const blocks = root.children.flatMap((node) => convertNode(node, context))
  ;[...examples.keys()]
    .filter((id) => !context.usedExampleIds.has(id))
    .forEach((id) => context.issues.push(createContentError("reference_unused", where, `例文 ${id} が本文で使われていない`)))
  ;[...figures.keys()]
    .filter((id) => !context.usedFigureIds.has(id))
    .forEach((id) => context.issues.push(createContentError("reference_unused", where, `図 ${id} が本文で使われていない`)))
  return { blocks, issues: context.issues }
}
```

- `remarkParse` の後の `unified().parse` は remark-gfm・remark-directive の構文の拡張（micromark の拡張）を `parse` でも効かせる（`use` した plugin が `data` に拡張を足すため）。`run` は要らない
- `textDirective`（`:name`）・`html`・`image`・`thematicBreak`・`footnoteReference`・`delete`（`~~`）・`break` はどれも `default` でエラーになる
- **remark が見出しやディレクティブと読まない書き損じを、行で止める**（validate.py の「`#` で始まる行」「`:` で始まる行」の検査）。remark は `##形`・全角の空白の `##　形`・全角の `＃＃　形`・`####### x`・`{` の前に空白のある `:::note {tone="tip"}`・`::example {#id}`・`: 説明` を段落の文字にするので、木だけを見ると通ってしまう。木から、見出し・`leafDirective`・`containerDirective` の始まりの行と `code` の行、行の先頭から始まる `textDirective`（`:abc`。`convertPhrasing` が止める）の行を集め、それ以外の本文の行で、先頭の空白を除いて `#`・`＃` で始まる行と、`:::`（note を閉じる行）以外の `:` で始まる行を `unsupported_syntax`（`{where}:{行}行`）にする。remark が見出し・ディレクティブと読んだ行は木の側で検査するので、同じ行を 2 回エラーにしない。正しい形の `## 見出し`・`::example{#id}` はかならず見出し・ディレクティブとして読まれるので、行の側に残る正しい行は `:::` だけ
- **見出しの文字が空か空白で始まる（`##` だけの行・`## 　形`）ものもエラーにする**。remark はこれらを見出しとして読む（`##` は文字の無い見出し、`## 　形` は全角の空白で始まる見出し）。validate.py の `^#{2,3} \S` と同じく止める。`##  形`（半角の空白 2 つ）は remark が「形」の見出しにし、表示も変わらないので通す
- **下線の見出し（`段落\n---`・`段落\n===`）もエラーにする**。remark は空行の無い `段落` の次の `---`（`-` だけの行も）を、段落をまるごと `##` の見出しにする下線の見出しと読むので、区切り線の書き損じで本文の構造が黙って変わる。下線の見出しは 2 行以上、`##` の見出しは 1 行なので、見出しの始まりと終わりの行が違えば `unsupported_syntax` にする
- `ConvertContext` の上の `/** */` に「変換の間に見つけたエラーと、使った例文・図の ID を集める（関数の戻り値に出さないため）」を書く
- セミコロンで始まる行（`;[...]`）は lint の規則に合わせ、`const unusedExampleIds = ...` のように変数に入れて書いてもよい

### `packages/features/grammar-content/src/builder/build-grammar-catalog.ts`（新規）

```ts
import { buildGrammarTestKey, GRAMMAR_EXERCISE_TYPES, GRAMMAR_TEST_SECTION_NAME } from "@repo/domain"
import { parseDocument } from "yaml"
import type { z } from "zod"

import { convertMarkdownToBlocks } from "../markdown/convert-markdown-to-blocks"
import { splitHighlightedText } from "../markdown/split-highlighted-text"
import { countNoteBalance, splitSectionSource } from "../markdown/split-section-source"
import { bookSchema, chapterSchema, testSchema } from "../schema/chapter"
import type { ExampleInput } from "../schema/example"
import type { ExerciseInput } from "../schema/exercise"
import type { FigureInput } from "../schema/figure"
import { sectionFrontmatterSchema } from "../schema/section"
import type {
  GrammarCatalog,
  GrammarCatalogChapter,
  GrammarCatalogSection,
  GrammarCatalogTest,
  GrammarCatalogExample,
  GrammarCatalogExercise,
  GrammarCatalogFigure,
} from "../types"
import { type ContentIssue, type ContentIssueCode, createContentError, createContentWarning, hasContentError } from "./content-issue"

export type ContentFiles = ReadonlyMap<string, string>

export type IllustrationSizes = ReadonlyMap<string, number>

const SECTION_FILE_PATTERN = /^(\d{2})-([a-z0-9-]+)\.md$/

/**
 * 画面の読み込みを重くしないための、挿絵 1 枚の上限
 */
const ILLUSTRATION_MAX_BYTES = 150 * 1024
```

ほかの関数（同じファイル。名前と中身）：

| 関数 | 中身 |
| --- | --- |
| `parseYaml(text, where, issues, firstLine)` | `parseDocument` でエラーがあれば `yaml_invalid` を積んで `null`（場所はファイルの行。節の frontmatter は先頭の `---` の分の 1 を足す。`firstLine` は YAML の 1 行目がファイルの何行目か）、無ければ `{ value: toJS() }`。`parseWithSchema` は `null` を受けたらスキーマを通さずに `null` を返す（YAML が壊れたときに `yaml_invalid` と `schema_invalid` を重ねて出さない） |
| `parseWithSchema(schema, value, where, issues)` | `safeParse`。失敗なら `convertZodIssues` で積んで `null` |
| `convertZodIssues(error, where)` | Zod の issue ごとに、`code === "custom"` で `params.code` があればそのコード、無ければ `schema_invalid`。`where` に path の最初の配列の要素の `key` / `id` があれば `#key` を付ける（`passive-voice/01-basics.md#error-thrown`）。文言は `${path.join(".")}: ${message}` |
| `convertExample(input)` | `ExampleInput` → `GrammarCatalogExample`（`code`・`context_ja` は無ければ null、`enSegments` は `splitHighlightedText`） |
| `convertFigure(input)` | `FigureInput` → `GrammarCatalogFigure`（スネークケース → キャメルケース） |
| `convertExercise(input)` | `ExerciseInput` → `GrammarCatalogExercise`（`context_ja`・`hint_ja` は無ければ null） |
| `listSectionFiles(files, chapterKey)` | `${chapterKey}/` の直下の `.md` を、`SECTION_FILE_PATTERN` に合うもの（名前の順）と合わないもの（`misnamedPaths`。`buildChapter` が `section_order_mismatch` にする）に分ける |
| `buildSection({ chapterKey, file, files, illustrationSizes, issues, number })` | frontmatter の分割（`frontmatter_missing`）・`countNoteBalance`（`note_unbalanced`）・YAML・スキーマ・キーとファイル名（`section_key_mismatch`）・名前が `test`（`section_name_reserved`）・本文の変換・例文の `code` に英文が無い（`code_without_sentence` の注意）・挿絵（`illustration_missing`・`illustration_too_large`） |
| `buildTest({ chapterKey, files, issues })` | `test.yaml` の YAML・スキーマ・キー（`test_key_mismatch`）・3 形式（`test_exercise_types`） |
| `buildChapter({ chapterKey, files, illustrationSizes, issues, number })` | `_chapter.yaml`・キー（`chapter_key_mismatch`）・ディレクトリか `test.yaml` が無い（`chapter_missing`）・`sections` の中の節のキーの重複（`duplicate_key`）・節のファイルの順と `sections`（`section_order_mismatch`）・章の確認問題の 3 形式（`chapter_exercise_types`）・`status` がそろう（`chapter_status_mixed`） |
| `buildGrammarCatalog({ files, illustrationSizes })` | 公開する関数。`_book.yaml` を読み、章の重複（`duplicate_key`）を見て、部の順・章の順に `buildChapter` を呼ぶ。エラーがあれば `catalog: null` |

中心の 2 つの関数：

```ts
const hasAllExerciseTypes = (exercises: readonly GrammarCatalogExercise[]): boolean =>
  GRAMMAR_EXERCISE_TYPES.every((type) => exercises.some((exercise) => exercise.type === type))

const buildChapter = ({
  chapterKey,
  files,
  illustrationSizes,
  issues,
  number,
}: {
  chapterKey: string
  files: ContentFiles
  illustrationSizes: IllustrationSizes
  issues: ContentIssue[]
  number: number
}): GrammarCatalogChapter | null => {
  const where = `${chapterKey}/_chapter.yaml`
  const text = files.get(where)
  if (text === undefined) {
    issues.push(createContentError("chapter_missing", chapterKey, "章のディレクトリか _chapter.yaml が無い"))
    return null
  }
  const chapter = parseWithSchema(chapterSchema, parseYaml(text, where, issues), where, issues)
  if (!chapter) return null
  if (chapter.key !== chapterKey) issues.push(createContentError("chapter_key_mismatch", where, "key がディレクトリ名と合わない"))

  const sectionFiles = listSectionFiles(files, chapterKey)
  const fileKeys = sectionFiles.map((file) => `${chapterKey}.${file.name}`)
  if (fileKeys.join(",") !== chapter.sections.join(",")) {
    issues.push(createContentError("section_order_mismatch", where, `sections の順とファイルの順が合わない: ${chapter.sections.join(", ")} / ${fileKeys.join(", ")}`))
  }
  const sections = sectionFiles
    .map((file, index) => buildSection({ chapterKey, file, files, illustrationSizes, issues, number: index + 1 }))
    .filter((section): section is GrammarCatalogSection => section !== null)
  const test = buildTest({ chapterKey, files, issues })
  if (sections.length !== sectionFiles.length || !test) return null

  if (!hasAllExerciseTypes(sections.flatMap((section) => section.exercises))) {
    issues.push(createContentError("chapter_exercise_types", where, "章の確認問題に 3 形式がそろっていない"))
  }
  const statuses = new Set([...sections.map((section) => section.status), test.status])
  if (statuses.size > 1) {
    issues.push(createContentError("chapter_status_mixed", where, "章の中の節と章末テストの status がそろっていない"))
    return null
  }
  return {
    description: chapter.description,
    goalsJa: chapter.goals_ja,
    key: chapterKey,
    number,
    requiredPlan: chapter.required_plan,
    sections,
    status: test.status,
    test,
    title: chapter.title,
  }
}

export const buildGrammarCatalog = ({
  files,
  illustrationSizes,
}: {
  files: ContentFiles
  illustrationSizes: IllustrationSizes
}): { catalog: GrammarCatalog | null; issues: ContentIssue[] } => {
  const issues: ContentIssue[] = []
  const bookText = files.get("_book.yaml")
  const book = bookText === undefined
    ? (issues.push(createContentError("chapter_missing", "_book.yaml", "_book.yaml が無い")), null)
    : parseWithSchema(bookSchema, parseYaml(bookText, "_book.yaml", issues), "_book.yaml", issues)
  if (!book) return { catalog: null, issues }

  const chapterKeys = book.parts.flatMap((part) => part.chapters)
  chapterKeys
    .filter((key, index) => chapterKeys.indexOf(key) !== index)
    .forEach((key) => issues.push(createContentError("duplicate_key", "_book.yaml", `章の重複: ${key}`)))

  const parts = book.parts.map((part) => ({
    chapters: part.chapters
      .map((chapterKey) => buildChapter({ chapterKey, files, illustrationSizes, issues, number: chapterKeys.indexOf(chapterKey) + 1 }))
      .filter((chapter): chapter is GrammarCatalogChapter => chapter !== null),
    key: part.key,
    level: part.level,
    title: part.title,
  }))
  return { catalog: hasContentError(issues) ? null : { parts }, issues }
}
```

- `buildGrammarCatalog` の上の `/** */` に「教材の全部を検査してカタログを作る。エラーが 1 つでもあれば catalog は null（注意は issues に入るだけ）」を書く
- `buildSection` は `name`（ファイル名の `NN-` の後ろ）と `number`（章の中の順）を入れ、`blocks` は `convertMarkdownToBlocks` の結果、`examples`・`figures` は変換した配列を入れる。キーとファイル名の比較は `section.key !== \`${chapterKey}.${name}\``、予約の名前は `name === GRAMMAR_TEST_SECTION_NAME`
- `buildTest` のキーの比較は `buildGrammarTestKey(chapterKey)`
- `book` の三項演算子の中の `issues.push` は、lint（`no-sequences`）に当たるなら `if` で書く
- 1 つのファイルが長くなるので、`buildSection` と `buildTest` を `build-section.ts` に分けてよい（どちらも `buildGrammarCatalog` からだけ使う）

### `packages/features/grammar-content/src/builder/read-content-files.ts`（新規）

```ts
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"

import type { ContentFiles, IllustrationSizes } from "./build-grammar-catalog"

const listFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(path.join(dir, entry.name)) : [path.join(dir, entry.name)],
  )

const convertToPosixPath = (value: string): string => value.split(path.sep).join("/")

export const WEB_PUBLIC_DIR = path.join(__dirname, "../../../../../apps/web/public")

export const readContentFiles = (contentDir: string): ContentFiles =>
  new Map(listFiles(contentDir).map((file) => [convertToPosixPath(path.relative(contentDir, file)), readFileSync(file, "utf8")]))

export const readIllustrationSizes = (webPublicDir: string): IllustrationSizes => {
  const illustrationDir = path.join(webPublicDir, "grammar/illustrations")
  if (!existsSync(illustrationDir)) return new Map()
  return new Map(
    listFiles(illustrationDir).map((file) => [`/${convertToPosixPath(path.relative(webPublicDir, file))}`, statSync(file).size]),
  )
}
```

### `packages/features/grammar-content/scripts/build-catalog.ts`（新規）

```ts
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { formatContentIssue } from "../src/builder/content-issue"
import { readContentFiles, readIllustrationSizes, WEB_PUBLIC_DIR } from "../src/builder/read-content-files"
import { summarizeGrammarCatalog } from "../src/builder/summarize-grammar-catalog"

const PACKAGE_DIR = path.join(__dirname, "..")

const runBuild = (): void => {
  const isCheckOnly = process.argv.includes("--check")
  const { catalog, issues } = buildGrammarCatalog({
    files: readContentFiles(path.join(PACKAGE_DIR, "content")),
    illustrationSizes: readIllustrationSizes(WEB_PUBLIC_DIR),
  })
  issues.forEach((issue) => (issue.level === "error" ? console.error : console.warn)(formatContentIssue(issue)))
  if (!catalog) {
    process.exitCode = 1
    return
  }
  process.stdout.write(`${summarizeGrammarCatalog(catalog)}\n`)
  if (isCheckOnly) return
  mkdirSync(path.join(PACKAGE_DIR, "dist"), { recursive: true })
  writeFileSync(path.join(PACKAGE_DIR, "dist/catalog.json"), JSON.stringify(catalog))
}

runBuild()
```

- `summarizeGrammarCatalog`（`src/builder/summarize-grammar-catalog.ts`）は validate.py の最後の数（章・節〈読む / 解く〉・例文・図・確認問題〈形式ごと〉・章末テストの問題・4 択の空所なし・章ごとの節の合計の分）を 1 つの文字列にする純粋な関数
- `read-content-files.ts` の `WEB_PUBLIC_DIR` の上の `/** */` に「挿絵は web が配信するので、ファイルの有無と大きさは web の public で見る」を書く

### `packages/features/grammar-content/content/`（見本の章）

`docs/kentakki416/relaunch/content/grammar/passive-voice/` の `_chapter.yaml`・`01-basics.md`・`02-tenses-and-modals.md`・`03-by-and-phrases.md`・`04-practice.md`・`test.yaml` を中身を変えずに写す（`status: draft` のまま）。`_book.yaml` は受動態の章だけにし、部に `level` を足す。

```yaml
parts:
  - chapters:
      - passive-voice
    key: basics
    level: basic
    title: 基礎編：文の骨組みとドキュメントの決まった形
```

下書きの `_book.yaml` の先頭のコメント（「第 2 部以降は、章を書いたら部ごと足す」）は手引きの README に移し、YAML には書かない。写した後に `pnpm --filter @repo/grammar-content check` が通ること、下書きの `validate.py` でも同じ章が errors 0 であることを PR に載せる。

### `packages/features/grammar-content/test/`（新規）

`helpers/content-files.ts`：

```ts
import path from "node:path"

import { readContentFiles } from "../../src/builder/read-content-files"

export const readSampleFiles = (): Map<string, string> =>
  new Map(readContentFiles(path.join(__dirname, "../fixtures/sample")))

export const replaceInFile = (files: Map<string, string>, file: string, from: string, to: string): Map<string, string> => {
  const text = files.get(file)
  if (text === undefined || !text.includes(from)) throw new Error(`fixture に ${from} が無い: ${file}`)
  return new Map(files).set(file, text.replace(from, to))
}
```

`fixtures/sample/` は見本の章（`_book.yaml` と `passive-voice/` の 6 ファイル）の写しで、**教材を直しても変えない**（テストの置き換えの文字列が、教材の直しで消えないようにするため）。`content.test.ts` だけが本物の `content/` を読む。

`build-grammar-catalog.test.ts`（壊した教材。1 つ置き換えて 1 つのコードが出る）：

```ts
import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { readSampleFiles, replaceInFile } from "./helpers/content-files"

const NO_ILLUSTRATIONS = new Map<string, number>()

const findErrorCodes = (files: Map<string, string>): string[] =>
  buildGrammarCatalog({ files, illustrationSizes: NO_ILLUSTRATIONS }).issues
    .filter((issue) => issue.level === "error")
    .map((issue) => issue.code)

describe("buildGrammarCatalog", () => {
  it("見本の章はエラーなしでカタログになる", () => {
    const { catalog, issues } = buildGrammarCatalog({ files: readSampleFiles(), illustrationSizes: NO_ILLUSTRATIONS })
    expect(issues.filter((issue) => issue.level === "error")).toEqual([])
    const chapter = catalog?.parts[0].chapters[0]
    expect(chapter).toMatchObject({ key: "passive-voice", number: 1, status: "draft" })
    expect(chapter?.sections.map((section) => [section.number, section.name])).toEqual([
      [1, "basics"],
      [2, "tenses-and-modals"],
      [3, "by-and-phrases"],
      [4, "practice"],
    ])
    expect(chapter?.test.key).toBe("passive-voice.test")
  })

  it.each([
    ["4 択の正解の番号が範囲外", "passive-voice/01-basics.md", "    answer: 1\n", "    answer: 4\n", "schema_invalid"],
    ["並べ替えの正解が語の並べ替えでない", "passive-voice/01-basics.md", "\"ignored\", \"in\", \"production.\"]", "\"ignored\", \"on\", \"production.\"]", "reorder_answer_not_permutation"],
    ["穴埋めの空所が 2 つ", "passive-voice/01-basics.md", "handler ____ (call)", "____ handler ____ (call)", "fill_blank_blank_count"],
    ["設問のキーの重複", "passive-voice/01-basics.md", "key: handler-called", "key: error-thrown", "duplicate_key"],
    ["節のキーがファイル名と合わない", "passive-voice/01-basics.md", "key: passive-voice.basics", "key: passive-voice.basic", "section_key_mismatch"],
    ["知らない項目", "passive-voice/01-basics.md", "kind: read\n", "kind: read\nlevel: easy\n", "schema_invalid"],
    ["本文のリンク", "passive-voice/01-basics.md", "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\n[参考](https://example.com)", "unsupported_syntax"],
    ["本文の引用", "passive-voice/01-basics.md", "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\n> 引用", "unsupported_syntax"],
    ["本文の斜体", "passive-voice/01-basics.md", "## 形：be 動詞 + 過去分詞", "## 形：be 動詞 + 過去分詞\n\nこれは *斜体* です。", "unsupported_syntax"],
    ["frontmatter に無い例文", "passive-voice/01-basics.md", "::example{#callback-called}", "::example{#callback-called}\n\n::example{#no-such-example}", "reference_not_found"],
    ["本文で使っていない例文", "passive-voice/01-basics.md", "::example{#variable-used}", "", "reference_unused"],
    ["閉じていない :::note", "passive-voice/01-basics.md", "の意味を取り違える。\n:::", "の意味を取り違える。", "note_unbalanced"],
    ["例文に [[...]] が無い", "passive-voice/01-basics.md", "This callback [[is called]] after", "This callback is called after", "highlight_invalid"],
    ["構文図の区切りが文と合わない", "passive-voice/01-basics.md", "{ text: \"was\", role: be", "{ text: \"is\", role: be", "figure_segments_mismatch"],
    ["sections の順とファイルの順", "passive-voice/_chapter.yaml", "  - passive-voice.basics\n  - passive-voice.tenses-and-modals\n", "  - passive-voice.tenses-and-modals\n  - passive-voice.basics\n", "section_order_mismatch"],
    ["章の中で status がそろわない", "passive-voice/test.yaml", "status: draft", "status: published", "chapter_status_mixed"],
    ["章末テストのキー", "passive-voice/test.yaml", "key: passive-voice.test", "key: passive-voice.exam", "test_key_mismatch"],
    ["章のキーがディレクトリ名と合わない", "passive-voice/_chapter.yaml", "key: passive-voice", "key: passive", "chapter_key_mismatch"],
    ["部の level が無い", "_book.yaml", "    level: basic\n", "", "schema_invalid"],
  ])("%s でエラーになる", (_label, file, from, to, code) => {
    expect(findErrorCodes(replaceInFile(readSampleFiles(), file, from, to))).toContain(code)
  })
})
```

ほかに同じファイルで確かめる（置き換えが 1 行で書けないもの）：

| テスト | 作り方 | 期待 |
| --- | --- | --- |
| 章末テストが 7 問 | `test.yaml` の設問を先頭の 7 問だけにする（見本の章は 9 問なので、1 問消すだけでは 8 問で通る） | `schema_invalid` |
| 章の確認問題に穴埋めが無い | 4 節の `fill_blank` の設問を全部 `choice` に置き換えたファイルを Map に入れる | `chapter_exercise_types` |
| 節の名前が `test` | `05-test.md` を足し、`_chapter.yaml` の `sections` に `passive-voice.test` を足す | `section_name_reserved` |
| `_book.yaml` に同じ章が 2 回 | `chapters` に `passive-voice` を 2 回 | `duplicate_key` |
| `_book.yaml` に無いディレクトリの章 | `chapters` に `no-such-chapter` を足す | `chapter_missing` |
| 挿絵のファイルが無い・大きすぎる | `figures` に `kind: illustration` の図を足し、本文で `::figure` を使う。`illustrationSizes` を空 / 150KB ちょうど（通る）と 150KB + 1 バイト（落ちる）にする | `illustration_missing` / `illustration_too_large` |
| 例文の `code` に英文が無い | `tokens-cleared` の `code` の英文を変える | `code_without_sentence` が注意（level `warning`）で、カタログは作られる |
| `hint_ja` を足しても通る | 1 問に `hint_ja` を足す | エラーなし。カタログの `hintJa` に入る |

`content.test.ts`（本物の教材）：

```ts
import { existsSync } from "node:fs"
import path from "node:path"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { readContentFiles, readIllustrationSizes, WEB_PUBLIC_DIR } from "../src/builder/read-content-files"

describe("content/", () => {
  it("挿絵を探す web の public のディレクトリがある", () => {
    expect(existsSync(WEB_PUBLIC_DIR)).toBe(true)
  })

  it("すべての教材が検査を通る", () => {
    const { catalog, issues } = buildGrammarCatalog({
      files: readContentFiles(path.join(__dirname, "../content")),
      illustrationSizes: readIllustrationSizes(WEB_PUBLIC_DIR),
    })
    expect(issues.filter((issue) => issue.level === "error")).toEqual([])
    expect(catalog?.parts.length).toBeGreaterThan(0)
  })
})
```

`convert-markdown-to-blocks.test.ts`：見出し（anchor が順に `heading-1`・`heading-2`、`####` はエラー）、段落の runs（`**強調**`・`` `コード` ``・強調の中のコード・隣り合う同じ印の run がまとまる）、番号付きの箇条書き（`ordered: true`）、入れ子の箇条書きはエラー、表（見出しの行と本文の行）、コードブロック（`lang` が無ければ null）、`::example` と `::figure` がブロックの中に入る、`:::note{tone="tip"}`（中の段落と箇条書き）、`tone` が一覧に無い `:::note` はエラー、`:abc` の text directive はエラー、`---`（区切り線）・HTML・画像はエラー。remark が見出し・ディレクティブと読まない書き損じ（`##形`・`##　形`・`＃＃　形`・`:::note {tone="tip"}`・段落の 2 行目の `##形`・`: 説明`）と、文字の無い見出し（`##`）・全角の空白で始まる見出し（`## 　形`）・下線の見出し（`段落\n---`）はエラーで、場所に本文の行が付く。行の先頭の `:abc` はエラーが 1 つだけ。コードブロックの中の `#`・`:` の行と note を閉じる `:::` はエラーにしない。

`split-highlighted-text.test.ts`：先頭・途中・末尾の `[[...]]`、2 つの `[[...]]`、`[[Is]] this variable [[used]] anywhere else?` が 4 つの区切りになる。

### `packages/domain/test/rules/grammar.test.ts`（新規）

`buildGrammarTestKey("passive-voice")` が `passive-voice.test`、`isGrammarTestKey` の真偽（`passive-voice.test` / `passive-voice.basics` / `test`）、`splitGrammarSectionKey`（正しいキー・`.` が無い・2 つ・大文字・空）、`GRAMMAR_SECTION_KEY_PATTERN` と `GRAMMAR_CHAPTER_KEY_PATTERN` の境界（`a-b.c-d` は通る、`A.b`・`a..b`・`a.b.c` は通らない）、`GRAMMAR_FIGURE_ROLES` が 18 個で重複が無い。

### `packages/features/grammar-content/README.md`（新規。教材の書き方の手引き）

main に置く文書なので、設計書（`docs/kentakki416/...`）へのリンク・パス・名前での参照を書かない（品質ゲートの F9）。書く節：

| 節 | 中身 |
| --- | --- |
| この package | 文法の解説書の教材の正本。api が build の結果（`dist/catalog.json`）を読んで配信し、採点する。web は直接読まない。正解を含むのでブラウザに渡さない |
| ファイルの形 | `_book.yaml`・`{章}/_chapter.yaml`・`{章}/{番号}-{節の名前}.md`・`{章}/test.yaml` の表と、それぞれの項目の表（必須 / 任意・決まり） |
| 節の書き方 | frontmatter の項目（`key`・`title`・`summary`・`kind`・`minutes`・`status`・`examples`・`figures`・`exercises`）、`kind` の読む節 / 解く節の違い、`minutes` は本文と確認問題を合わせた目安 |
| 例文 | `source` の 12 種類と画面のラベル、`context_ja`・`code`、`[[...]]` は学ぶ文法の部分。例文は自作し、実在の製品の文書・エラーメッセージを写さない。製品名・会社名・人名を使わない |
| 構文図 | `segments` をつなぐと `sentence` になる。`role` の 18 種類と使いどころの表（S・V・O・C・M の札が付くもの） |
| 確認問題 | 3 形式（`choice`・`reorder`・`fill_blank`）の書き方と正解の項目（`answer` は 0 から数えた番号、`answers` は語の並びの一覧、`accepted` は正解になる言い方をすべて）、`prompt_ja`・`explanation_ja`（なぜ正解か・なぜほかが違うか）・`mistake_ja`（よくある間違い）・`hint_ja`（任意。答えを明かさず本文のどこを見るか）。4 択の文に空所が無くてもよい。並べ替えの語に句読点を付けて正解を 1 つに絞ってよい |
| 本文の記法 | 使える記法の表（`##`・`###`、段落・`**強調**`・`` `コード` ``、箇条書き、表、コードブロック、`::example{#id}`、`::figure{#id}`、`:::note{tone="tip"}` / `:::note{tone="pitfall"}` … `:::`）。使えないもの（リンク・引用・斜体・画像・HTML・`####`・入れ子の箇条書き・区切り線） |
| 数の決まり | 章は 3〜5 節、`goals_ja` は 3〜6 個、節の例文は 4〜6 個、確認問題は 3〜5 問（解く節は 4 問以上）で 2 形式以上、章の確認問題と章末テストのそれぞれで 3 形式、章末テストは 8〜10 問 |
| キーを変えない | 節・章末テスト・設問のキーは一度公開したら変えない（記録と学習パスがキーで引く）。名前・本文・解説は変えてよい。消した節の記録は消えない |
| 下書きと公開 | `status: draft` は本番に出ない（ローカルでは出る）。章の中の節と章末テストの `status` はそろえる。公開は章ごと |
| 確かめるコマンド | `pnpm --filter @repo/grammar-content check`（検査だけ）・`test`・`build`。エラーと注意の読み方（`[ERROR] passive-voice/01-basics.md#error-thrown: ...（コード）`） |
| package の作り | build は `tsc` の後に `scripts/build-catalog.ts` が `dist/catalog.json` を書く。実行時のファイルだけを dist に入れ、remark などを本番の依存にしない理由。教材を変えたら api を起動し直す |

## 動作確認

### テスト

| ファイル | 確かめること |
| --- | --- |
| `packages/domain/test/rules/grammar.test.ts` | キーの規則と正規表現の境界、役割の数 |
| `packages/features/grammar-content/test/content.test.ts` | 挿絵を探す web の public のディレクトリがある、本物の教材（見本の章）がエラーなし |
| `packages/features/grammar-content/test/build-grammar-catalog.test.ts` | 見本の章のカタログの形、壊した教材 26 通り以上で決まったコード（実装は 59 通り。形の違う節のファイル 4 通り・章末テストの `hint_ja`・`[[...]]` の括弧 3 通り・見出しとディレクティブの書き損じ 3 通りを含む）、注意ではカタログが作られる、`hint_ja` |
| `packages/features/grammar-content/test/convert-markdown-to-blocks.test.ts` | 記法ごとのブロック、使えない記法のエラー（remark が見出し・ディレクティブと読まない書き損じの行を含む） |
| `packages/features/grammar-content/test/split-highlighted-text.test.ts` | `[[...]]` のほどき |

### コマンド

```bash
pnpm install
pnpm --filter @repo/domain build
pnpm --filter @repo/grammar-content check
pnpm --filter @repo/grammar-content build
ls -la packages/features/grammar-content/dist
pnpm --filter @repo/grammar-content test
pnpm --filter @repo/domain test
pnpm lint:fix
pnpm typecheck
pnpm test
uv run --no-project --with pyyaml python docs/kentakki416/relaunch/content/grammar/validate.py docs/kentakki416/relaunch/content/grammar passive-voice
```

最後のコマンドは `kentakki416` の作業ツリーで流し、下書きの検査でも同じ章が errors 0 であることを確かめる（package に写した章と下書きが同じ決まりで通ること）。`validate.py` は PyYAML を使い、手元の `python3` には入っていないので、`uv run --with pyyaml` で流す（2026-12-04 にディレクタが流して `sections: 4`・`section_exercises: 16`・`test_exercises: 9`・`errors: 0, warnings: 0` を確かめた）。

### D3 のシナリオ

| シナリオ | データの作り方 | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常 | 見本の章のまま | `pnpm --filter @repo/grammar-content build` | `dist/index.js`・`dist/index.d.ts`・`dist/catalog.json` ができ、要約に「章 1、節 4（読む 3 / 解く 1）、確認問題 16、章末テスト 9」が出る。`dist/` に `markdown`・`build`・`schema` が無い |
| 壊した教材 | `01-basics.md` の `answer: 1` を `answer: 4` に変える | `pnpm --filter @repo/grammar-content check` | `[ERROR] passive-voice/01-basics.md#error-thrown: exercises.0.answer: ...（schema_invalid）` が出て exit 1。`pnpm --filter @repo/grammar-content test` の `content.test.ts` も落ちる |
| 使えない記法 | 本文に `[参考](https://example.com)` を足す | `check` | `unsupported_syntax`（リンク）で exit 1 |
| 注意だけ | 例文の `code` の英文を 1 語変える | `check` | `[WARN] ...（code_without_sentence）` が出て exit 0 |
| 境界：章の status | `test.yaml` だけ `published` にする | `check` | `chapter_status_mixed` で exit 1 |
| 境界：章の確認問題の形式 | 下書きのまま（章で 3 形式、各節 2 形式以上） | `check` | エラーなし |
| CI | 上の「壊した教材」をブランチに入れて push（確かめた後に戻す） | GitHub Actions の Test | `@repo/grammar-content` のテストが落ちる（品質ゲートの G1 が CI で効く） |

データの戻し方：`git checkout -- packages/features/grammar-content/content` で教材を戻す。DB は使わない。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 見本の節で検証が通る（ロードマップ） | `content.test.ts`・`check` の出力 |
| わざと壊した教材で検証が落ちることをテストで確かめる（ロードマップ） | `build-grammar-catalog.test.ts`（26 通り以上） |
| 教材の書き方の手引き（README）がある（ロードマップ） | `packages/features/grammar-content/README.md` |
| ★ `validate.py` の決まりがすべて package の検査にある | [validate.py の決まりとの対応](#validatepy-の決まりとの対応) の表と、表の各行のテスト |
| ★ 下書きが足した項目（`kind`・`minutes`・`mistake_ja`・`goals_ja`、章末テストの `title`・`status`、構文図の役割 18 種類）と、`level`・`hint_ja`・挿絵がスキーマにある | スキーマの差分とテスト |
| ★ 値の集合は `@repo/domain` の `GRAMMAR_*` から作り、package に書き写していない | 差分を読む（F6） |
| ★ `dist/` は実行時のファイルと `catalog.json` だけで、remark などは `devDependencies` | `ls dist`・`package.json` |
| ★ `validate.py` でも同じ章が errors 0 | コマンドの出力 |
| ★ api・web・mobile を変えていない。`pnpm typecheck`・`pnpm test` が通る（B7・E1） | CI |

## 次の step での利用

- **M3-9**：api の `dependencies` に `@repo/grammar-content` を足し、起動時に `loadGrammarCatalog()` を 1 回呼んで `GrammarContentRepository` に入れる。下書きの出し分け（`status`）、正解・解説を除くマッパー、章のよく出る場面（例文の `source` の多い順）は api で作る。api のイメージ（`pnpm deploy --prod`）に `dist/catalog.json` が入ったことを確かめる。ローカルで教材を変えたときに api を起動し直さずに済ませるか（ファイルの更新を見て読み直す）は M3-9 で決める
- **M3-2**：`packages/domain/src/const/grammar.ts` に `GRAMMAR_ACTIVITY_KINDS` などを足し、`rules/grammar.ts` に採点・節の完了の規則を足す。採点のならし（`normalizeGrammarAnswerText`）を作ったら、この package の `normalizeForComparison` を置き換える（`accepted` の重複の判定と採点を同じならしにする）。カタログの `GrammarCatalogExercise` は `gradeGrammarAnswer` の引数の形に構造で合う
- **M3-4**：カタログの `blocks`（キャメルケース）を api が api-schema のスネークケースに変えたものを描く。見出しの `anchor` で目次から飛ぶ
- **M3-7**：`GRAMMAR_PATH_UNITS` の文法のキーとカタログの節・章末テストのキーの整合を api のテストで確かめる（カタログは `loadGrammarCatalog()` で読める）
- **M3-C0**：残り 7 章を `content/` に写し、`_book.yaml` に足す。`fixtures/sample/` は変えない
