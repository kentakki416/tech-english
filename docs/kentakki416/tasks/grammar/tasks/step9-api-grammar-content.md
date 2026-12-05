# step9: 中身を読む API（M3-9）

解説書の中身（目次・節の本文と確認問題・章末テストの問題）を、**ログインしなくても**読める API にする。中身の正本は M3-1 の `@repo/grammar-content` で、api は起動時に `loadGrammarCatalog()` でカタログを 1 回読み、`GrammarContentRepository` の裏に持つ。下書き（`status: draft`）の章は、env の `GRAMMAR_SHOW_DRAFTS`（無ければ `NODE_ENV !== "production"`）が真のときだけ返す。**確認問題の正解・解説・よくある間違いは返さない**（答えた後に M3-2 の記録の API が返す）。

仕様は README の [解説書の構造](../README.md#解説書の構造)・[ログインなしで読める範囲](../README.md#ログインなしで読める範囲)、設計は [本文のブロック](../README.md#本文のブロック)・[下書きの出し分け](../README.md#下書きの出し分け)・[中身の API とキャッシュ](../README.md#中身の-api-とキャッシュレート制限と-seo)。web は変えない（節の画面は step4）。

**migration を作らない。** DB に触らないので、ほかの migration の PR と並べて開いてよい。

## 目次

- [対象 API・画面・ファイル](#対象-api画面ファイル)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
- [依存](#依存)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [コマンド](#コマンド)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・画面・ファイル

### API

| メソッド / パス | 内容 | 認証 |
| --- | --- | --- |
| `GET /api/grammar`（新規） | 目次：部 → 章 → 節の要約・章末テストの要約 | 不要（`PUBLIC_PATHS`）。token があれば `req.userId` が入るが使わない |
| `GET /api/grammar/sections/:section_key`（新規） | 節：本文のブロック・設問（正解などを除く） | 不要 |
| `GET /api/grammar/tests/:chapter_key`（新規） | 章末テスト：設問（正解などを除く） | 不要 |

README の表の `:sectionKey`・`:chapterKey` は、Express のパラメータ名では `:section_key`・`:chapter_key` にする（api-schema のパスパラメータのスキーマのキーを snake_case にそろえるため。URL は同じ）。

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/schema/src/api-schema/grammar.ts`（新規）・`index.ts` | ブロック・例文・図・公開の設問・目次・節・章末テストのレスポンスと、パスパラメータのスキーマ |
| `packages/features/grammar-content/src/builder/build-grammar-catalog.ts`・`scripts/build-catalog.ts`・`test/content.test.ts`・`test/build-grammar-catalog.test.ts`・`README.md` | 挿絵の有無と大きさの検査を build から外し、`check` と CI の test（`content.test.ts`）でだけ行う（[設計方針](#設計方針)の「挿絵の検査は build の外」） |
| `.github/workflows/test.yml` | 「Build shared packages」の後に `pnpm --filter @repo/grammar-content check`（対象を絞らずに毎回） |
| `apps/api/package.json` | `dependencies` に `"@repo/grammar-content": "workspace:^"` |
| `apps/api/src/env.ts` | `GRAMMAR_SHOW_DRAFTS`（任意の `"true"` / `"false"`） |
| `apps/api/src/const/index.ts` | `PUBLIC_PATHS` に `/api/grammar` |
| `apps/api/src/lib/grammar-catalog.ts`（新規） | 下書きの出し分け・章の所要時間と設問の数・よく出る場面（純関数。Result を返さないので service に置かない） |
| `apps/api/src/repository/grammar-content-repository.ts`（新規）・`index.ts` | `GrammarContentRepository`（interface） |
| `apps/api/src/repository/content/grammar-content-repository.ts`（新規） | `PackageGrammarContentRepository`（カタログをメモリに持つ実装） |
| `apps/api/src/service/grammar-content-service.ts`（新規）・`index.ts` | `getGrammarCatalog`・`getGrammarSection`・`getGrammarTest` |
| `apps/api/src/controller/grammar/catalog.ts`・`section.ts`・`test.ts`・`mapper.ts`（新規） | Controller と、カタログ → レスポンスの変換（正解を落とす） |
| `apps/api/src/routes/grammar-router.ts`（新規） | `/api/grammar`。JSDoc に「公開（PUBLIC_PATHS に入れる）。GET だけを置く」 |
| `apps/api/src/index.ts` | カタログの読み込み・DI・`app.use("/api/grammar", ...)`（`apiRateLimiter` の後） |
| `apps/api/test/**` | 下の [テスト](#テスト)。`test/fixture/grammar-catalog.ts`（新規）に小さなカタログ |

## リクエスト / レスポンス

### `GET /api/grammar`

ローカル（下書きも出る）で、M3-1 の見本の章（受動態）だけが入っているとき。

```json
{
  "parts": [
    {
      "chapters": [
        {
          "description": "`is called` / `is deprecated` / `was rejected`。する側を書かず、される側を主語にする文",
          "exercise_count": 16,
          "goals_ja": [
            "be 動詞 + 過去分詞の形を見て、「〜される」「〜されている」と読める",
            "was rejected / will be removed / has been deprecated / can be configured のように、時制や助動詞の付いた受動態の意味を読み分けられる"
          ],
          "key": "passive-voice",
          "minutes": 38,
          "number": 6,
          "required_plan": "free",
          "sections": [
            {
              "exercise_count": 3,
              "key": "passive-voice.basics",
              "kind": "read",
              "minutes": 9,
              "name": "basics",
              "number": 1,
              "summary": "be 動詞 + 過去分詞で「〜される」「〜されている」を表す。…",
              "title": "受動態の基本 ── 「誰がするか」を書かない文"
            },
            {
              "exercise_count": 5,
              "key": "passive-voice.practice",
              "kind": "practice",
              "minutes": 10,
              "name": "practice",
              "number": 4,
              "summary": "エラーメッセージや通知では、File not found.（ファイルが見つからなかった）のように…",
              "title": "練習：be 動詞を省いた受動態と、能動・受動の読み替え"
            }
          ],
          "test": { "exercise_count": 9, "key": "passive-voice.test", "minutes": 10, "title": "章末テスト：受動態" },
          "title": "受動態",
          "top_sources": ["docs", "error_message"]
        }
      ],
      "key": "basics",
      "level": "basic",
      "title": "基礎編：文の骨組みとドキュメントの決まった形"
    }
  ]
}
```

（`goals_ja` は 5 つ、`sections` は 4 つ。上は一部）

| 項目 | 意味 |
| --- | --- |
| `chapters[].number` | 全体の通し番号（目次の案の 1〜27）。部をまたいで数える |
| `chapters[].minutes` / `exercise_count` | 節の `minutes` の合計 / 節の確認問題の数の合計（章末テストは `test` に別にある） |
| `chapters[].top_sources` | 章の全部の節の例文の出どころを数え、多い順に 2 つまで。同じ数なら `GRAMMAR_EXAMPLE_SOURCES` の順 |
| `sections[].number` | 章の中の 1 から。画面の「6-1」は `chapters[].number` と `sections[].number` |
| `sections[].name` | 節のキーの `.` の後ろ（URL の `/grammar/{章}/{name}`） |

公開した章が 1 つも無い（本番で全部が下書き）なら `{ "parts": [] }`。

### `GET /api/grammar/sections/:section_key`

```json
{
  "blocks": [
    { "anchor": "ドキュメントはされる側を主語にする", "level": 2, "text": "ドキュメントは「される側」を主語にする", "type": "heading" },
    {
      "runs": [
        { "bold": false, "code": false, "text": "API のリファレンスやエラーメッセージでは、関数・設定・リクエストのような " },
        { "bold": true, "code": false, "text": "動作を受ける側" },
        { "bold": false, "code": false, "text": " を主語にした文がよく出てくる。" }
      ],
      "type": "paragraph"
    },
    {
      "example": {
        "id": "callback-called",
        "code": null,
        "context_ja": "コールバックの説明",
        "en_segments": [
          { "highlight": false, "text": "This callback " },
          { "highlight": true, "text": "is called" },
          { "highlight": false, "text": " after each render." }
        ],
        "ja": "このコールバックは、毎回の描画の後に呼ばれる。",
        "source": "api_reference"
      },
      "type": "example"
    },
    {
      "figure": {
        "id": "passive-structure",
        "caption_ja": "受動態の骨組み。時制は be 動詞が持ち、する側は by で添える。",
        "kind": "sentence_diagram",
        "segments": [
          { "label_ja": "主語（される側）", "role": "subject", "text": "The request" },
          { "label_ja": "be 動詞（時制を持つ）", "role": "be", "text": "was" }
        ],
        "sentence": "The request was rejected by the server."
      },
      "type": "figure"
    },
    {
      "blocks": [{ "runs": [{ "bold": false, "code": false, "text": "受動態は「〜される」という動作だけでなく…" }], "type": "paragraph" }],
      "tone": "pitfall",
      "type": "note"
    }
  ],
  "chapter_key": "passive-voice",
  "exercises": [
    {
      "choices": ["throws", "is thrown", "is throwing", "has thrown"],
      "context_ja": null,
      "hint_ja": null,
      "key": "error-thrown",
      "prompt_ja": "空所に入る最も適切なものを選んでください。",
      "sentence": "If the file cannot be found, an error ____.",
      "source": "docs",
      "type": "choice"
    },
    {
      "context_ja": null,
      "hint_ja": null,
      "key": "setting-ignored",
      "prompt_ja": "「この設定は、本番環境では無視されます。」という意味になるように並べ替えてください。",
      "source": "docs",
      "tokens": ["is", "in", "ignored", "This", "production.", "setting"],
      "type": "reorder"
    },
    {
      "context_ja": null,
      "hint_ja": null,
      "key": "handler-called",
      "prompt_ja": "（ ）の動詞を正しい形にして、空所に入れてください（2 語）。",
      "sentence": "The `onChange` handler ____ (call) every time the input value changes.",
      "source": "api_reference",
      "type": "fill_blank"
    }
  ],
  "key": "passive-voice.basics",
  "kind": "read",
  "minutes": 9,
  "name": "basics",
  "number": 1,
  "summary": "be 動詞 + 過去分詞で「〜される」「〜されている」を表す。…",
  "title": "受動態の基本 ── 「誰がするか」を書かない文"
}
```

（`blocks` は一部。構文図の `segments` は 4 つ）

- 設問に `answer`・`answers`・`accepted`・`explanation_ja`・`mistake_ja` は無い
- `blocks` の `example`・`figure` は、M3-1 の build が frontmatter から引いて中身を入れたもの。web は参照を解かない
- ブロックの形の正本は README の [本文のブロック](../README.md#本文のブロック)

### `GET /api/grammar/tests/:chapter_key`

```json
{
  "chapter_key": "passive-voice",
  "exercises": [
    {
      "choices": ["…", "…", "…", "…"],
      "context_ja": null,
      "hint_ja": null,
      "key": "error-returned-when",
      "prompt_ja": "空所に入る最も適切なものを選んでください。",
      "sentence": "…",
      "source": "api_reference",
      "type": "choice"
    }
  ],
  "key": "passive-voice.test",
  "minutes": 10,
  "title": "章末テスト：受動態"
}
```

（`exercises` は 9 つ。上は形だけ）

### ステータス（3 つの GET 共通）

| 状況 | ステータス |
| --- | --- |
| 正常（token なし・あり） | 200 |
| キーの形が違う（節は `^[a-z0-9-]+\.[a-z0-9-]+$`、章は `^[a-z0-9-]+$`、101 文字以上、大文字） | 400 |
| 形は合うが中身に無い・下書きで隠れている | 404 |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| step1（M3-1） | `@repo/grammar-content` の `loadGrammarCatalog`・カタログの型、`@repo/domain` の `GRAMMAR_*` | 前提（#186 でマージ済み）。挿絵の検査を build の外に出す（この step で変える）。api は package の `dist` を読むので、package を変えたら `pnpm --filter @repo/grammar-content build` |
| M2-3 | `@repo/domain` の `PLANS`（`required_plan` の `z.enum`） | 前提（M3-1 が M2-3 に依存する） |
| step4（M3-4）・step3（M3-3）・step5（M3-5） | ― | web がこの API を token なしで取得し、Next のデータキャッシュに置く |

## 処理フロー

```mermaid
sequenceDiagram
    participant B as 起動（src/index.ts）
    participant K as @repo/grammar-content
    participant R as PackageGrammarContentRepository
    participant W as web のサーバー（token なし）
    participant C as GrammarSectionController
    participant S as grammar-content-service
    participant M as mapper

    B->>K: loadGrammarCatalog()（dist/catalog.json）
    B->>R: new（catalog, includeDrafts）
    R->>R: 下書きの章を落とし、節と章末テストの索引を作る
    W->>C: GET /api/grammar/sections/passive-voice.basics
    C->>C: パスパラメータの検証（400）
    C->>S: getGrammarSection(sectionKey)
    S->>R: findSection
    alt 無い・下書き
        S-->>C: err(404)
    else ある
        S-->>C: ok(section)
        C->>M: convertGrammarSectionToResponse（正解・解説を落とす）
        C-->>W: 200
    end
```

### 処理の流れ

1. 起動時に `loadGrammarCatalog()` でカタログを読み、`PackageGrammarContentRepository` を作る。`includeDrafts` は `env.GRAMMAR_SHOW_DRAFTS` があればその値、無ければ `NODE_ENV !== "production"`。読めなければ（`dist/catalog.json` が無い）起動で落ちる
2. Repository はコンストラクタで、`includeDrafts` が偽なら `status` が `published` でない章を落とし（章が 1 つも残らない部も落とす）、節のキー → 節、章のキー → 章末テストの索引を作る。以後は書き換えない
3. `authMiddleware` は `/api/grammar` を公開パスとして通し、token があれば `req.userId` を入れる（使わない）。`/api/grammar-progress` は公開パスにならず、token が無ければ 401
4. `apiRateLimiter` は token の無い要求を IP で数える（web のサーバーから来る要求は全員で 1 分 300 回を分け合う）。web は Next のデータキャッシュ（1 時間）を挟むので、ページの表示ごとに api を呼ばない
5. Controller がパスパラメータを api-schema で検証し、service が Repository から引く。無ければ 404
6. mapper がカタログ（camelCase・正解つき）をレスポンス（snake_case・正解なし）に変える。章の所要時間・設問の数・よく出る場面は `lib/grammar-catalog.ts` の純関数で求める
7. `parseResponse` がレスポンスのスキーマで検査する（スキーマに無いキーは落ちるので、mapper が正解を落とし忘れても返らない。二重の守り）

## 設計方針

- **中身は起動時に 1 回読み、メモリに持つ**。カタログは基礎編 8 章で数百 KB。要求ごとにファイルを読まない。中身を変えるのは api のデプロイだけ（package と api の版が必ずそろう。D5）
- **Repository の interface は Promise を返す**。今の実装は同期でよいが、将来 DB + admin の編集（技術設計の ③）に移しても service と Controller を変えないため
- **下書きの出し分けは Repository の 1 か所**。service・Controller・M3-2 の記録の API・M3-7a のパスは「見える中身」だけを Repository から受け取る。下書きの章は 404 で、存在しない章と区別しない（本番で下書きの有無を漏らさない）
- **章ごとに出し分ける**。M3-1 の検査が「章の中で `status` がそろう」を保証するので、章の `status` だけを見る
- **正解・解説・よくある間違いを返さない**。mapper は公開の設問の形（`grammarPublicExerciseSchema`）を作るときに `answer`・`answers`・`accepted`・`explanationJa`・`mistakeJa` を写さない。加えて `parseResponse` がスキーマに無いキーを落とす。テストで両方を確かめる。ヒント（`hint_ja`）は答えを明かさないので返す
- **公開パスは `/api/grammar` だけ**。`isPathUnderPrefix` は「完全一致か `/` の区切りの下」で比べ、大文字小文字を区別しない。`/api/grammar-progress` は区切りが違うので公開にならない。**`/api/grammar` の下に書き込みを足さない**（足すと認証なしになる）。この約束は `grammar-router.ts` の JSDoc（ほかの router の「認証必須（PUBLIC_PATHS に入れない）」と同じ置き場所）に書き、`test/routes/grammar-router.test.ts` で登録するルートが GET だけであることを確かめる（router が受ける controller を `Required<…>` で全部渡させるので、新しいキーでルートを足すとテストが型エラーになる）
- **レート制限は今のまま**。token の無い要求は IP で数える（総当たりへの備えを弱めない）。ログインしていない人のページの表示は web のデータキャッシュ（`revalidate: 3600`、ページごと）を通るので、api に届くのはキャッシュが切れたときだけで、IP の枠をほぼ使わない（リスク P1）。中身の GET をレート制限の外に出す・別の上限にするのは、web のキャッシュで足りない（429 が出る）と分かってから
- **`Cache-Control` は付けない**。呼ぶのは web のサーバーだけで、キャッシュの長さは web の `revalidate` が決める。api の前に CDN が無いので `s-maxage` は効かない。mobile が直接読むようになったら、そのときに `public, max-age=300` などを足す
- **章の所要時間・設問の数・よく出る場面は api が求める**。カタログには節ごとの値しか無く、web は `@repo/api-schema` 以外を読めないので、web で数えると目次・章のトップ・節の画面で同じ計算を 3 回書くことになる
- **`top_sources` は例文だけを数える**（設問の出どころは数えない）。章のカードの「よく出る場面」は、その章で読む英文の場面を示すため
- **挿絵の検査は build の外（`check` と CI の test）で行う**（#186 の相互レビュー〈エンジニア P〉の推奨 (a)。統括が M3-9 の依頼で決めた）。M3-1 の package は build のときに挿絵の有無と大きさ（150KB 以下）を `apps/web/public/grammar/illustrations/` から読んでいた。api がこの package に依存すると、api の Docker の build（`turbo prune api --docker` の出力に `apps/web` が入らない）の中の package の build が、挿絵のある教材で `illustration_missing` になって落ちる（今の教材に挿絵は無いので、今は落ちない）
  - build（`buildGrammarCatalog`）は挿絵を読まない。挿絵の検査は、カタログを受ける別の関数 `findGrammarIllustrationIssues({ catalog, illustrationSizes })` にし、`check`（`scripts/build-catalog.ts --check`）と、`apps/web` がある CI の test（`content.test.ts` の「すべての教材が検査を通る」）で必ず呼ぶ。build で黙って飛ばすのではなく、build ではそもそも検査しないことを README に書き、CI の test が教材の PR ごとに大きさを止める
  - 採らない案 (b)「挿絵の目録（パスと大きさ）を package の中に持つ」：web の public のファイルと同じ情報を 2 か所に持ち、合っているかを確かめる仕組みがまた要るため
  - CI の test は `turbo-scope.sh` で変えたファイルの package に絞るので、挿絵だけを変える PR ではこの package の test が流れない（今までは CI が全部の package を build していたので、そこで止まっていた）。そのため test の workflow に `pnpm --filter @repo/grammar-content check` の step を足し、対象を絞らずに毎回流す（#196 のセルフレビュー・CodeRabbit の指摘）
  - 挿絵は package の外にあるので、turbo のキャッシュの inputs に入らない。手元の `turbo run test` のキャッシュのために、挿絵を入れる最初の教材の PR で、`turbo.json` の `@repo/grammar-content#test` の `inputs` に `apps/web/public/grammar/illustrations/**` を足す（build の inputs には要らなくなった）
- **4 択の選択肢は教材の順のまま返す**（D73 (1)・D80）。表示の並べ替えは web（`features/grammar/choice-order.ts`。利用者と設問で決まる順）が行い、答えは元の番号（`choice_index`）で送る。api の中身の API・採点・記録は元の番号のまま
- **節のキーの `.` を含むパラメータ**：Express 5 のパラメータは `/` までを 1 つに取るので、`passive-voice.basics` は 1 つの `section_key` に入る（テストで確かめる）

## 対応内容

### `packages/schema/src/api-schema/grammar.ts`（新規）

ファイルの先頭に `// ===` の区切りで「共通: 文法の解説書の中身」、各エンドポイントの区切り（`GET /api/grammar` ほか）を置き、各スキーマの上に `/** */` で 1 行の説明を書く（`packages/schema/CLAUDE.md` のコメントの形）。

```ts
import { z } from "zod"

import {
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_EXAMPLE_SOURCES,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_LEVELS,
  GRAMMAR_NOTE_TONES,
  GRAMMAR_SECTION_KEY_PATTERN,
  GRAMMAR_SECTION_KINDS,
  PLANS,
} from "@repo/domain"

export const grammarRunSchema = z.object({
  bold: z.boolean(),
  code: z.boolean(),
  text: z.string(),
})

const grammarHeadingBlockSchema = z.object({
  anchor: z.string(),
  level: z.union([z.literal(2), z.literal(3)]),
  text: z.string(),
  type: z.literal("heading"),
})

const grammarParagraphBlockSchema = z.object({
  runs: z.array(grammarRunSchema),
  type: z.literal("paragraph"),
})

const grammarListBlockSchema = z.object({
  items: z.array(z.array(grammarRunSchema)),
  ordered: z.boolean(),
  type: z.literal("list"),
})

const grammarTableBlockSchema = z.object({
  header: z.array(z.array(grammarRunSchema)),
  rows: z.array(z.array(z.array(grammarRunSchema))),
  type: z.literal("table"),
})

const grammarCodeBlockSchema = z.object({
  lang: z.string().nullable(),
  text: z.string(),
  type: z.literal("code"),
})

export const grammarExampleSchema = z.object({
  id: z.string(),
  code: z.string().nullable(),
  context_ja: z.string().nullable(),
  en_segments: z.array(z.object({ highlight: z.boolean(), text: z.string() })),
  ja: z.string(),
  source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
})

export const grammarFigureSchema = z.discriminatedUnion("kind", [
  z.object({
    id: z.string(),
    alt: z.string(),
    caption_ja: z.string().nullable(),
    height: z.number().int().positive(),
    kind: z.literal("illustration"),
    src: z.string(),
    width: z.number().int().positive(),
  }),
  z.object({
    id: z.string(),
    caption_ja: z.string(),
    kind: z.literal("sentence_diagram"),
    segments: z.array(z.object({ label_ja: z.string(), role: z.enum(GRAMMAR_FIGURE_ROLES), text: z.string() })),
    sentence: z.string(),
  }),
])

const grammarExampleBlockSchema = z.object({ example: grammarExampleSchema, type: z.literal("example") })

const grammarFigureBlockSchema = z.object({ figure: grammarFigureSchema, type: z.literal("figure") })

const grammarNoteBlockSchema = z.object({
  blocks: z.array(z.discriminatedUnion("type", [grammarListBlockSchema, grammarParagraphBlockSchema])),
  tone: z.enum(GRAMMAR_NOTE_TONES),
  type: z.literal("note"),
})

export const grammarBlockSchema = z.discriminatedUnion("type", [
  grammarCodeBlockSchema,
  grammarExampleBlockSchema,
  grammarFigureBlockSchema,
  grammarHeadingBlockSchema,
  grammarListBlockSchema,
  grammarNoteBlockSchema,
  grammarParagraphBlockSchema,
  grammarTableBlockSchema,
])

const grammarPublicExerciseBaseSchema = z.object({
  context_ja: z.string().nullable(),
  hint_ja: z.string().nullable(),
  key: z.string(),
  prompt_ja: z.string(),
  source: z.enum(GRAMMAR_EXAMPLE_SOURCES),
})

export const grammarPublicExerciseSchema = z.discriminatedUnion("type", [
  grammarPublicExerciseBaseSchema.extend({
    choices: z.array(z.string()).length(4),
    sentence: z.string(),
    type: z.literal("choice"),
  }),
  grammarPublicExerciseBaseSchema.extend({
    sentence: z.string(),
    type: z.literal("fill_blank"),
  }),
  grammarPublicExerciseBaseSchema.extend({
    tokens: z.array(z.string()),
    type: z.literal("reorder"),
  }),
])

const grammarSectionSummarySchema = z.object({
  exercise_count: z.number().int(),
  key: z.string(),
  kind: z.enum(GRAMMAR_SECTION_KINDS),
  minutes: z.number().int(),
  name: z.string(),
  number: z.number().int().positive(),
  summary: z.string(),
  title: z.string(),
})

const grammarTestSummarySchema = z.object({
  exercise_count: z.number().int(),
  key: z.string(),
  minutes: z.number().int(),
  title: z.string(),
})

const grammarChapterSchema = z.object({
  description: z.string(),
  exercise_count: z.number().int(),
  goals_ja: z.array(z.string()),
  key: z.string(),
  minutes: z.number().int(),
  number: z.number().int().positive(),
  required_plan: z.enum(PLANS),
  sections: z.array(grammarSectionSummarySchema),
  test: grammarTestSummarySchema,
  title: z.string(),
  top_sources: z.array(z.enum(GRAMMAR_EXAMPLE_SOURCES)).max(2),
})

export const getGrammarCatalogResponseSchema = z.object({
  parts: z.array(
    z.object({
      chapters: z.array(grammarChapterSchema),
      key: z.string(),
      level: z.enum(GRAMMAR_LEVELS),
      title: z.string(),
    }),
  ),
})

export const getGrammarSectionPathParamSchema = z.object({
  section_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_SECTION_KEY_PATTERN),
})

export const getGrammarSectionResponseSchema = z.object({
  blocks: z.array(grammarBlockSchema),
  chapter_key: z.string(),
  exercises: z.array(grammarPublicExerciseSchema),
  key: z.string(),
  kind: z.enum(GRAMMAR_SECTION_KINDS),
  minutes: z.number().int(),
  name: z.string(),
  number: z.number().int().positive(),
  summary: z.string(),
  title: z.string(),
})

export const getGrammarTestPathParamSchema = z.object({
  chapter_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN),
})

// web の章のトップ（/grammar/:chapter_key）- api のエンドポイントは無い。
// packages/schema の「共通スキーマは作らない」に合わせ、章末テストのパスパラメータの別名にせず独立に定義する
export const getGrammarChapterPathParamSchema = z.object({
  chapter_key: z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN),
})

export const getGrammarTestResponseSchema = z.object({
  chapter_key: z.string(),
  exercises: z.array(grammarPublicExerciseSchema),
  key: z.string(),
  minutes: z.number().int(),
  title: z.string(),
})

export type GrammarBlock = z.infer<typeof grammarBlockSchema>
export type GetGrammarCatalogResponse = z.infer<typeof getGrammarCatalogResponseSchema>
export type GrammarChapter = z.infer<typeof grammarChapterSchema>
export type GrammarExample = z.infer<typeof grammarExampleSchema>
export type GrammarFigure = z.infer<typeof grammarFigureSchema>
export type GrammarNoteBlock = Extract<GrammarBlock, { type: "note" }>
export type GrammarPublicExercise = z.infer<typeof grammarPublicExerciseSchema>
export type GrammarRun = z.infer<typeof grammarRunSchema>
export type GetGrammarSectionResponse = z.infer<typeof getGrammarSectionResponseSchema>
export type GrammarSectionSummary = z.infer<typeof grammarSectionSummarySchema>
export type GrammarSentenceDiagram = Extract<GrammarFigure, { kind: "sentence_diagram" }>
export type GrammarSentenceDiagramSegment = GrammarSentenceDiagram["segments"][number]
export type GetGrammarTestResponse = z.infer<typeof getGrammarTestResponseSchema>
export type GrammarTestSummary = z.infer<typeof grammarTestSummarySchema>
```

- `GRAMMAR_SECTION_KEY_PATTERN`・`GRAMMAR_CHAPTER_KEY_PATTERN` は M3-1 で `RegExp` として domain に置く（文字列なら `new RegExp(...)` で包む）
- `grammarPublicExerciseSchema` の上の `/** */` に「正解・解説・よくある間違いは持たない（答えた後に記録の API が返す）」を書く
- `index.ts` の barrel に `export * from "./api-schema/grammar"` をファイル名の順に足す
- 3 つのエンドポイントのレスポンスの型は、ほかの api-schema と同じく `Get{X}Response`（`GetGrammarCatalogResponse`・`GetGrammarSectionResponse`・`GetGrammarTestResponse`）にする。部品の型（`GrammarChapter`・`GrammarSectionSummary`・`GrammarTestSummary`・`GrammarBlock` など）は `Response` を付けない。web の step3・step5・step6 の設計書の `GrammarCatalogResponse`・`GrammarSectionResponse`・`GrammarTestResponse` は、それぞれの着手のときにこの名前に読み替える

### `apps/api/src/env.ts`

```ts
GRAMMAR_SHOW_DRAFTS: z
  .enum(["true", "false"])
  .transform((value) => value === "true")
  .optional(),
```

上の `/** */` に「下書き（`status: draft`）の章も返すか。無ければ `NODE_ENV` が production でないときだけ返す（ローカルでオーナーが下書きを画面で確かめるため）」を書く。`.env.local` には足さない（既定で足りる）。

### `apps/api/src/const/index.ts`

```ts
export const PUBLIC_PATHS: readonly string[] = [
  "/api/auth/github",
  "/api/auth/google",
  "/api/auth/refresh",
  "/api/grammar",
  "/api/health",
  "/api/memo",
  ...DEV_ONLY_PUBLIC_PATHS,
]
```

`"/api/grammar"` の行にはコメントを付けない（GET だけを置く約束は `grammar-router.ts` の JSDoc に 1 か所だけ書く）。

### `apps/api/src/lib/grammar-catalog.ts`（新規）

```ts
import { GRAMMAR_EXAMPLE_SOURCES, type GrammarExampleSource } from "@repo/domain"
import type { GrammarCatalog, GrammarCatalogChapter } from "@repo/grammar-content"

const TOP_SOURCE_COUNT = 2

export const filterVisibleGrammarCatalog = (
  catalog: GrammarCatalog,
  options: { includeDrafts: boolean },
): GrammarCatalog => {
  if (options.includeDrafts) return catalog
  return {
    parts: catalog.parts
      .map((part) => ({ ...part, chapters: part.chapters.filter((chapter) => chapter.status === "published") }))
      .filter((part) => part.chapters.length > 0),
  }
}

export const sumGrammarSectionMinutes = (chapter: GrammarCatalogChapter): number =>
  chapter.sections.reduce((sum, section) => sum + section.minutes, 0)

export const countGrammarSectionExercises = (chapter: GrammarCatalogChapter): number =>
  chapter.sections.reduce((sum, section) => sum + section.exercises.length, 0)

export const findTopGrammarExampleSources = (chapter: GrammarCatalogChapter): GrammarExampleSource[] => {
  const counts = new Map<GrammarExampleSource, number>()
  for (const example of chapter.sections.flatMap((section) => section.examples)) {
    counts.set(example.source, (counts.get(example.source) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort(
      ([sourceA, countA], [sourceB, countB]) =>
        countB - countA || GRAMMAR_EXAMPLE_SOURCES.indexOf(sourceA) - GRAMMAR_EXAMPLE_SOURCES.indexOf(sourceB),
    )
    .slice(0, TOP_SOURCE_COUNT)
    .map(([source]) => source)
}
```

`filterVisibleGrammarCatalog` の上の `/** */` に「章の `status` だけを見る（章の中の節と章末テストの `status` がそろうことは package の検査が保証する）。章が残らない部も落とす」を書く。

### `apps/api/src/repository/grammar-content-repository.ts`（新規）

```ts
import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/grammar-content"

export interface GrammarContentRepository {
  findSection(sectionKey: string): Promise<GrammarCatalogSection | null>
  findTest(chapterKey: string): Promise<GrammarCatalogTest | null>
  getCatalog(): Promise<GrammarCatalog>
}
```

interface の上の `/** */` に「下書きの出し分けを済ませた中身だけを返す（見えない章は無いものとして扱う）。設問は正解を含むので、レスポンスに写すときは公開の形に変える」を書く。`repository/index.ts` の barrel にファイル名の順で `export * from "./grammar-content-repository"` を足す。

### `apps/api/src/repository/content/grammar-content-repository.ts`（新規）

```ts
import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/grammar-content"

import { filterVisibleGrammarCatalog } from "../../lib/grammar-catalog"
import type { GrammarContentRepository } from "../grammar-content-repository"

export class PackageGrammarContentRepository implements GrammarContentRepository {
  private _catalog: GrammarCatalog
  private _sectionsByKey: Map<string, GrammarCatalogSection>
  private _testsByChapterKey: Map<string, GrammarCatalogTest>

  constructor(options: { catalog: GrammarCatalog; includeDrafts: boolean }) {
    this._catalog = filterVisibleGrammarCatalog(options.catalog, { includeDrafts: options.includeDrafts })
    const chapters = this._catalog.parts.flatMap((part) => part.chapters)
    this._sectionsByKey = new Map(chapters.flatMap((chapter) => chapter.sections.map((section) => [section.key, section] as const)))
    this._testsByChapterKey = new Map(chapters.map((chapter) => [chapter.key, chapter.test] as const))
  }

  public async findSection(sectionKey: string): Promise<GrammarCatalogSection | null> {
    return this._sectionsByKey.get(sectionKey) ?? null
  }

  public async findTest(chapterKey: string): Promise<GrammarCatalogTest | null> {
    return this._testsByChapterKey.get(chapterKey) ?? null
  }

  public async getCatalog(): Promise<GrammarCatalog> {
    return this._catalog
  }
}
```

### `apps/api/src/service/grammar-content-service.ts`（新規）

```ts
import { err, notFoundError, ok, Result } from "@repo/errors"
import type { GrammarCatalog, GrammarCatalogSection, GrammarCatalogTest } from "@repo/grammar-content"

import type { GrammarContentRepository } from "../repository"

type GrammarContentRepo = { grammarContentRepository: GrammarContentRepository }

export const getGrammarCatalog = async (repo: GrammarContentRepo): Promise<Result<GrammarCatalog>> =>
  ok(await repo.grammarContentRepository.getCatalog())

export const getGrammarSection = async (sectionKey: string, repo: GrammarContentRepo): Promise<Result<GrammarCatalogSection>> => {
  const section = await repo.grammarContentRepository.findSection(sectionKey)
  if (!section) return err(notFoundError("Grammar section not found"))
  return ok(section)
}

export const getGrammarTest = async (chapterKey: string, repo: GrammarContentRepo): Promise<Result<GrammarCatalogTest>> => {
  const test = await repo.grammarContentRepository.findTest(chapterKey)
  if (!test) return err(notFoundError("Grammar test not found"))
  return ok(test)
}
```

`service/index.ts` に `export * as grammarContent from "./grammar-content-service"` をファイル名の順（`goal` の後）に足す。

### `apps/api/src/controller/grammar/mapper.ts`（新規）

```ts
import type {
  GetGrammarCatalogResponse,
  GetGrammarSectionResponse,
  GetGrammarTestResponse,
  GrammarBlock,
  GrammarPublicExercise,
} from "@repo/api-schema"
import type {
  GrammarCatalog,
  GrammarCatalogBlock,
  GrammarCatalogExercise,
  GrammarCatalogSection,
  GrammarCatalogTest,
} from "@repo/grammar-content"

import {
  countGrammarSectionExercises,
  findTopGrammarExampleSources,
  sumGrammarSectionMinutes,
} from "../../lib/grammar-catalog"

const convertExerciseToPublicResponse = (exercise: GrammarCatalogExercise): GrammarPublicExercise => {
  const base = {
    context_ja: exercise.contextJa ?? null,
    hint_ja: exercise.hintJa ?? null,
    key: exercise.key,
    prompt_ja: exercise.promptJa,
    source: exercise.source,
  }
  switch (exercise.type) {
    case "choice":
      return { ...base, choices: [...exercise.choices], sentence: exercise.sentence, type: "choice" }
    case "fill_blank":
      return { ...base, sentence: exercise.sentence, type: "fill_blank" }
    case "reorder":
      return { ...base, tokens: [...exercise.tokens], type: "reorder" }
  }
}

export const convertGrammarBlockToResponse = (block: GrammarCatalogBlock): GrammarBlock => {
  switch (block.type) {
    case "example":
      return {
        example: {
          id: block.example.id,
          code: block.example.code ?? null,
          context_ja: block.example.contextJa ?? null,
          en_segments: block.example.enSegments.map((segment) => ({ highlight: segment.highlight, text: segment.text })),
          ja: block.example.ja,
          source: block.example.source,
        },
        type: "example",
      }
    case "figure":
      return {
        figure: block.figure.kind === "sentence_diagram"
          ? {
            id: block.figure.id,
            caption_ja: block.figure.captionJa,
            kind: "sentence_diagram",
            segments: block.figure.segments.map((segment) => ({ label_ja: segment.labelJa, role: segment.role, text: segment.text })),
            sentence: block.figure.sentence,
          }
          : {
            id: block.figure.id,
            alt: block.figure.alt,
            caption_ja: block.figure.captionJa ?? null,
            height: block.figure.height,
            kind: "illustration",
            src: block.figure.src,
            width: block.figure.width,
          },
        type: "figure",
      }
    case "note":
      return {
        blocks: block.blocks.map((child) =>
          child.type === "list"
            ? { items: child.items, ordered: child.ordered, type: "list" }
            : { runs: child.runs, type: "paragraph" }),
        tone: block.tone,
        type: "note",
      }
    case "code":
      return { lang: block.lang ?? null, text: block.text, type: "code" }
    case "heading":
      return { anchor: block.anchor, level: block.level, text: block.text, type: "heading" }
    case "list":
      return { items: block.items, ordered: block.ordered, type: "list" }
    case "paragraph":
      return { runs: block.runs, type: "paragraph" }
    case "table":
      return { header: block.header, rows: block.rows, type: "table" }
  }
}

export const convertGrammarCatalogToResponse = (catalog: GrammarCatalog): GetGrammarCatalogResponse => ({
  parts: catalog.parts.map((part) => ({
    chapters: part.chapters.map((chapter) => ({
      description: chapter.description,
      exercise_count: countGrammarSectionExercises(chapter),
      goals_ja: [...chapter.goalsJa],
      key: chapter.key,
      minutes: sumGrammarSectionMinutes(chapter),
      number: chapter.number,
      required_plan: chapter.requiredPlan,
      sections: chapter.sections.map((section) => ({
        exercise_count: section.exercises.length,
        key: section.key,
        kind: section.kind,
        minutes: section.minutes,
        name: section.name,
        number: section.number,
        summary: section.summary,
        title: section.title,
      })),
      test: {
        exercise_count: chapter.test.exercises.length,
        key: chapter.test.key,
        minutes: chapter.test.minutes,
        title: chapter.test.title,
      },
      title: chapter.title,
      top_sources: findTopGrammarExampleSources(chapter),
    })),
    key: part.key,
    level: part.level,
    title: part.title,
  })),
})

export const convertGrammarSectionToResponse = (section: GrammarCatalogSection): GetGrammarSectionResponse => ({
  blocks: section.blocks.map(convertGrammarBlockToResponse),
  chapter_key: section.chapterKey,
  exercises: section.exercises.map(convertExerciseToPublicResponse),
  key: section.key,
  kind: section.kind,
  minutes: section.minutes,
  name: section.name,
  number: section.number,
  summary: section.summary,
  title: section.title,
})

export const convertGrammarTestToResponse = (test: GrammarCatalogTest): GetGrammarTestResponse => ({
  chapter_key: test.chapterKey,
  exercises: test.exercises.map(convertExerciseToPublicResponse),
  key: test.key,
  minutes: test.minutes,
  title: test.title,
})

export const forTesting = {
  convertExerciseToPublicResponse,
}
```

- `convertExerciseToPublicResponse` の上の `/** */` に「正解（`answer`・`answers`・`accepted`）・解説・よくある間違いを写さない。ヒントは答えを明かさないので写す」を書く
- package のブロックの型の名前（`GrammarCatalogBlock`・`enSegments`・`captionJa`・`labelJa`）は M3-1 のとおり（package の中身の型は api-schema の型と名前がぶつからないよう、すべて `GrammarCatalog` で始める）。package のブロックは build で例文・図の参照を解いたもの（`example`・`figure` に中身が入っている）を前提にする
- 段落の `runs`・表の `header` と `rows`・箇条書きの `items` は package と api-schema で形が同じ（`bold`・`code`・`text`）なので、そのまま渡す。形が違えば変換を足す

### `apps/api/src/controller/grammar/catalog.ts`・`section.ts`・`test.ts`（新規）

```ts
import { Response } from "express"

import { getGrammarCatalogResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarCatalogToResponse } from "./mapper"

export class GrammarCatalogController {
  constructor(private _grammarContentRepository: GrammarContentRepository) {}

  public async execute(req: AuthRequest, res: Response) {
    const result = await service.grammarContent.getGrammarCatalog({ grammarContentRepository: this._grammarContentRepository })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarCatalogResponseSchema, convertGrammarCatalogToResponse(result.value))
    return res.status(200).json(response)
  }
}
```

```ts
import { Response } from "express"

import { getGrammarSectionPathParamSchema, getGrammarSectionResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarSectionToResponse } from "./mapper"

export class GrammarSectionController {
  constructor(private _grammarContentRepository: GrammarContentRepository) {}

  public async execute(req: AuthRequest, res: Response) {
    const { section_key: sectionKey } = parseRequest(getGrammarSectionPathParamSchema, req.params)

    const result = await service.grammarContent.getGrammarSection(sectionKey, {
      grammarContentRepository: this._grammarContentRepository,
    })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarSectionResponseSchema, convertGrammarSectionToResponse(result.value))
    return res.status(200).json(response)
  }
}
```

`test.ts`（`GrammarTestController`）は `getGrammarTestPathParamSchema`・`service.grammarContent.getGrammarTest`・`convertGrammarTestToResponse`・`getGrammarTestResponseSchema` で同じ形にする。

### `apps/api/src/routes/grammar-router.ts`（新規）

```ts
import { Router } from "express"

import { GrammarCatalogController } from "../controller/grammar/catalog"
import { GrammarSectionController } from "../controller/grammar/section"
import { GrammarTestController } from "../controller/grammar/test"

type GrammarRouterControllers = {
  catalog?: GrammarCatalogController
  section?: GrammarSectionController
  test?: GrammarTestController
}

export const grammarRouter = (controllers: GrammarRouterControllers): Router => {
  const router = Router()

  if (controllers.catalog) {
    const controller = controllers.catalog
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.section) {
    const controller = controllers.section
    router.get("/sections/:section_key", async (req, res) => controller.execute(req, res))
  }

  if (controllers.test) {
    const controller = controllers.test
    router.get("/tests/:chapter_key", async (req, res) => controller.execute(req, res))
  }

  return router
}
```

`grammarRouter` の上の `/** */` に「公開（PUBLIC_PATHS）。GET だけを置く。記録は `/api/grammar-progress`」を書く（ほかの router の「認証必須（PUBLIC_PATHS に入れない）」と対になる 1 行）。

### `apps/api/src/index.ts`

```ts
import { loadGrammarCatalog } from "@repo/grammar-content"

import { GrammarCatalogController } from "./controller/grammar/catalog"
import { GrammarSectionController } from "./controller/grammar/section"
import { GrammarTestController } from "./controller/grammar/test"
import { PackageGrammarContentRepository } from "./repository/content/grammar-content-repository"
import { grammarRouter } from "./routes/grammar-router"
```

```ts
const grammarContentRepository = new PackageGrammarContentRepository({
  catalog: loadGrammarCatalog(),
  includeDrafts: env.GRAMMAR_SHOW_DRAFTS ?? env.NODE_ENV !== "production",
})
```

```ts
const grammarCatalogController = new GrammarCatalogController(grammarContentRepository)
const grammarSectionController = new GrammarSectionController(grammarContentRepository)
const grammarTestController = new GrammarTestController(grammarContentRepository)
```

```ts
app.use(
  "/api/grammar",
  grammarRouter({
    catalog: grammarCatalogController,
    section: grammarSectionController,
    test: grammarTestController,
  })
)
```

- `app.use("/api/grammar", ...)` は `apiRateLimiter` の後に置く（中身の GET もレート制限の対象にする）
- Express の mount は前方一致なので、`/api/grammar` の mount が `/api/grammar-progress` を飲み込まないか（M3-2 で router を足すとき）：Express の mount は `/` の区切りで比べるので `/api/grammar-progress` は `/api/grammar` の mount に入らない。M3-2 のテストで確かめる
- 起動のログに、読み込んだ章の数と `includeDrafts` を `logger.info` で 1 行出す（本番で下書きが出ていないかを起動のログで確かめられるようにする）

### `packages/features/grammar-content`（変える）

`src/builder/build-grammar-catalog.ts`：

- `buildGrammarCatalog({ files })` の引数から `illustrationSizes` を外し、`buildSection`・`buildChapter` から `illustrationSizes` と `findIllustrationIssues(...)` の呼び出しを外す
- 挿絵の検査をカタログを受ける関数にして export する

```ts
/**
 * 挿絵のファイルの有無と大きさを見る。build は挿絵を読まない（api の Docker の build には web の public が無い）ので、
 * check と CI の test が呼ぶ
 */
export const findGrammarIllustrationIssues = ({
  catalog,
  illustrationSizes,
}: {
  catalog: GrammarCatalog
  illustrationSizes: IllustrationSizes
}): ContentIssue[] =>
  catalog.parts
    .flatMap((part) => part.chapters)
    .flatMap((chapter) => chapter.sections)
    .flatMap((section) => findIllustrationIssues(section.figures, illustrationSizes, section.key))
```

`scripts/build-catalog.ts`：`--check` のときだけ `readIllustrationSizes(WEB_PUBLIC_DIR)` を読み、カタログができたら `findGrammarIllustrationIssues` の結果を build の検査の結果に足して出す（エラーがあれば exit 1）。build（`--check` なし）は挿絵を読まない。

`test/content.test.ts` の「すべての教材が検査を通る」は、`buildGrammarCatalog({ files })` の後に `findGrammarIllustrationIssues({ catalog, illustrationSizes: readIllustrationSizes(WEB_PUBLIC_DIR) })` を呼び、どちらにもエラーが無いことを確かめる（「挿絵を探す web の public のディレクトリがある」はそのまま残す）。

`test/build-grammar-catalog.test.ts`：挿絵の 3 つの it（無い・150KB ちょうどは通る・150KB + 1 バイトはエラー）を `findGrammarIllustrationIssues` の describe に移す。`buildGrammarCatalog` の呼び出しから `illustrationSizes` を外し、「挿絵の参照があっても build は挿絵を読まずにカタログを作る」を足す。

`README.md`：挿絵の節と「build の決まり」に、build は挿絵を読まず、`check` と CI の test（`content.test.ts`）が大きさを見ることと、turbo の inputs は `#test` に足すことを書く。

### `apps/api/package.json`

`dependencies` に `"@repo/grammar-content": "workspace:^"` を名前の順で足し、`pnpm install`。Docker の build は `turbo run build --filter=api` が `^build` で package を先に build し、`pnpm deploy --filter api --prod` が package の `dist`（`catalog.json` を含む）を写す。M3-1 の package の `files`（または `.npmignore`）が `dist` を含むことを前提にする。

## 動作確認

### テスト

#### `packages/features/grammar-content/test/build-grammar-catalog.test.ts`（変える）

| describe | it |
| --- | --- |
| `findGrammarIllustrationIssues` | ファイルが無ければ `illustration_missing` ／ 150KB ちょうどは通る（境界値）／ 150KB + 1 バイトは `illustration_too_large` ／ 挿絵の無い章は空 |
| `buildGrammarCatalog` | 挿絵の参照がある教材でも、挿絵を読まずにカタログを作る（エラーにしない） |

#### `apps/api/test/fixture/grammar-catalog.ts`（新規）

`buildGrammarCatalogFixture()` で、実際の教材に依存しない小さなカタログを作る。

| 部・章 | 中身 |
| --- | --- |
| 部 `basics`（`level: basic`） | 章 `alpha`（`number: 1`・`published`）：節 `alpha.one`（read・3 分・例文 3 つ〈`docs` 2・`error_message` 1〉・設問 3 つ〈choice・reorder・fill_blank〉）、`alpha.two`（practice・5 分・例文 2 つ〈`error_message` 1・`log` 1〉・設問 2 つ）、章末テスト `alpha.test`（設問 3 つ） |
| 同じ部 | 章 `beta`（`number: 2`・`draft`）：節 `beta.one`、章末テスト `beta.test` |
| 部 `modifiers`（`level: intermediate`） | 章 `gamma`（`number: 3`・`draft`・`required_plan: pro`） |
| 引数 | `buildGrammarCatalogFixture({ testExerciseCount })`：章 `alpha` の章末テストの設問の数（既定 3）。step10 が 10 問の章末テストで 70% ちょうど（7 / 10）を確かめるのに使う。足す設問は 4 択（正解は 0 番）で、キーは `q-1`・`q-2` … |

#### `apps/api/test/lib/grammar-catalog.test.ts`（新規）

| describe | it |
| --- | --- |
| `filterVisibleGrammarCatalog` 正常系 | 下書きを含めないと `alpha` だけが残り、章の無くなった部 `modifiers` も消える ／ 含めると 3 章とも残る（同じ参照を返す） |
| `findTopGrammarExampleSources` 正常系 | 多い順に 2 つ（`alpha` は `docs`・`error_message`）／ 同じ数なら、例文に出てくる順ではなく `GRAMMAR_EXAMPLE_SOURCES` の順（境界値。出てくる順と定数の順が逆の入力で確かめる）／ 出どころが 1 種類なら 1 つ ／ 例文が無ければ空 |
| `sumGrammarSectionMinutes`・`countGrammarSectionExercises` | 節の合計（章末テストを含めない） |

#### `apps/api/test/repository/content/grammar-content-repository.test.ts`（新規）

DB を使わない（カタログのメモリの実装）。

| describe | it |
| --- | --- |
| `findSection` 正常系 | 公開した章の節を返す ／ `includeDrafts: true` なら下書きの章の節も返す |
| `findSection` 異常系 | 下書きの章の節は `includeDrafts: false` で null ／ 無いキーは null |
| `findTest` | 公開した章の章末テストを返す ／ 下書きの章は null ／ 無い章は null |
| `getCatalog` | 出し分けた後のカタログ（章の順は元のまま） |

#### `apps/api/test/service/grammar-content-service/`（新規）

Repository を `vi.fn()` で作る（DB を使わない）。

| ファイル | it |
| --- | --- |
| `getGrammarSection.test.ts` | 正常系：Repository の節を ok で返す ／ 異常系：null なら `notFound`（`statusCode` 404・`type`） |
| `getGrammarTest.test.ts` | 同上 |
| `getGrammarCatalog.test.ts` | Repository のカタログを ok で返す |

#### `apps/api/test/controller/grammar/mapper.test.ts`（新規）

| it |
| --- |
| 4 択・並べ替え・穴埋めのどれも、公開の設問に `answer`・`answers`・`accepted`・`explanation_ja`・`mistake_ja`（と camelCase の `explanationJa`・`mistakeJa`）のキーが無い（`Object.keys` で確かめる） |
| `contextJa`・`hintJa` が無い設問は `context_ja`・`hint_ja` が null |
| 例文・構文図・挿絵・メモ（中の段落と箇条書き）のブロックが snake_case の形になる |
| 章の `minutes`・`exercise_count`・`top_sources`・節の `number`・`name` |

#### `apps/api/test/controller/grammar/catalog.test.ts`・`section.test.ts`・`test.test.ts`（新規）

`createTestApp()`（本物の `authMiddleware`）に `grammarRouter` を `/api/grammar` で mount し、`PackageGrammarContentRepository` に fixture を渡す（`includeDrafts: false`）。DB は使わないが、`createTestUser` で token を作るテストだけ `cleanupTestData` を使う。

| エンドポイント | 正常系 | 異常系 |
| --- | --- | --- |
| `GET /api/grammar` | token なしで 200、`toEqual` で全体（`alpha` だけ・`top_sources`・`minutes`）／ token ありでも同じ 200 ／ `/API/GRAMMAR`（大文字）でも token なしで 200（公開パスの判定は大文字小文字を区別しない） | ― |
| `GET /api/grammar/sections/:section_key` | `alpha.one` を token なしで 200、`toEqual` で全体。設問の各要素に正解・解説・よくある間違いのキーが無い ／ `.` を含むキーが 1 つのパラメータとして届く | `beta.one`（下書き）は 404 ／ `alpha.nothing` は 404 ／ `Alpha.one`・`alpha`（`.` なし）・`alpha.one.two`・101 文字は 400 |
| `GET /api/grammar/tests/:chapter_key` | `alpha` を 200、設問に正解が無い | `beta`（下書き）・`nothing` は 404 ／ `Alpha`・`alpha.test`・101 文字は 400 ／ 100 文字ちょうどは 404（境界値） |
| 公開パスの境界 | ― | token なしの `GET /api/grammar-progress` は 401（`authMiddleware` が止める。M3-2 の router が無くても確かめられる） |

#### `apps/api/test/controller/grammar/catalog-content.test.ts`（新規）

本物の `loadGrammarCatalog()` を `includeDrafts: true` で読み、`GET /api/grammar` と全部の節・全部の章末テストの GET が 200 になること（package の型と api-schema の形がずれていれば `parseResponse` が 500 にする）。教材を足すたびに自動で対象が増える。

#### `apps/api/test/lib/is-path-under-prefix.test.ts`（足す）

異常系に `isPathUnderPrefix("/api/grammar-progress", "/api/grammar")` が false と `isPathUnderPrefix("/api/grammar-progress/sections/a.b/answers", "/api/grammar")` が false を足す。

#### `apps/api/test/routes/grammar-router.test.ts`（新規）

router が受ける controller を `Required<Parameters<typeof grammarRouter>[0]>` の変数で全部渡し、`router.stack` のルートが GET の 3 本（`/`・`/sections/:section_key`・`/tests/:chapter_key`）だけであること。新しい controller のキーでルートを足すと、渡していないことが型エラーになる。

### コマンド

```bash
pnpm --filter @repo/domain build && pnpm --filter @repo/grammar-content build && pnpm --filter @repo/api-schema build
pnpm --filter api test test/lib/grammar-catalog test/repository/content test/service/grammar-content-service test/controller/grammar test/lib/is-path-under-prefix
pnpm typecheck
pnpm lint:fix
```

手元で（token を付けない）：

```bash
curl -s http://localhost:8080/api/grammar | jq '.parts[].chapters[] | {key, number, minutes, top_sources}'
curl -s http://localhost:8080/api/grammar/sections/passive-voice.basics | jq '.exercises[0]'
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/grammar/sections/passive-voice.nothing
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/api/grammar-progress
GRAMMAR_SHOW_DRAFTS=false pnpm --filter api dev   # 下書きを隠した状態（見本の章は下書きなので parts が空になる）
```

Docker の image で中身が読めること：

```bash
docker build -f apps/api/Dockerfile -t tech-english-api:m3-9 .
docker run --rm --entrypoint node tech-english-api:m3-9 -e "console.log(require('@repo/grammar-content').loadGrammarCatalog().parts.length)"
```

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常（ログインなし） | token なし、ローカル（見本の章が下書き） | `curl /api/grammar`、`/sections/passive-voice.basics`、`/tests/passive-voice` | 200。設問に正解・解説が無い |
| 正常（ログインあり） | alice の token | 同じ GET に `Authorization` を付ける | 同じ 200（token で結果が変わらない） |
| 空（本番の出し分け） | `GRAMMAR_SHOW_DRAFTS=false` で起動 | `curl /api/grammar`、`/sections/passive-voice.basics` | `{ "parts": [] }`、節は 404 |
| エラー | token なし | `/sections/Passive-voice.basics`、`/sections/passive-voice`、`/tests/passive-voice.test` | 400 |
| 境界（公開パスの区切り） | token なし | `curl /api/grammar-progress` | 401 |
| 境界（レート制限） | token なし | 同じ IP から 1 分に 301 回 GET（`test/middleware/rate-limit.test.ts` の作りで確かめる） | 301 回目が 429（中身の GET も制限の対象。web のキャッシュが前提） |

データは変えない（戻し方は不要）。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ ログインせずに目次・節・章末テストの問題を取得できる | `catalog.test.ts`・`section.test.ts`・`test.test.ts`、D3 の正常 |
| ★ 設問の正解・解説・よくある間違いがレスポンスに無い | `mapper.test.ts`・`section.test.ts` |
| ★ 下書きの章は本番（`NODE_ENV=production`・`GRAMMAR_SHOW_DRAFTS` なし）で出ず、ローカルで出る | `grammar-content-repository.test.ts`、D3 の空 |
| ★ `/api/grammar-progress` が公開パスにならない | `catalog.test.ts` の 401、`is-path-under-prefix.test.ts` |
| ★ 全部の実際の教材がレスポンスのスキーマを通る | `catalog-content.test.ts` |
| ★ Docker の image で `dist/catalog.json` が読める | 上の `docker run` の結果を PR に |
| ★ mobile の型チェックが通る（B7。新しいエンドポイントだけ） | `pnpm typecheck` |
| ★ 挿絵の検査は build でせず、`check` と CI の test で止まる（api の Docker の build に web の public が要らない） | `build-grammar-catalog.test.ts`・`content.test.ts`、上の `docker build` が通ること |
| ★ 足したテストを壊して確かめた（E8） | 振る舞いごとに実装を 1 か所壊し（正解を写す・下書きを出す・公開パスを広げる・挿絵の検査を外す など）、落ちたテストを PR 本文の「壊して確かめたこと」に書く |

## 次の step での利用

- **step2（M3-2）**：記録の API が `GrammarContentRepository.findSection` で設問（正解つき）を引いて採点する。下書きの章に答えられるのもローカルだけになる
- **step10（M3-10）**：`findTest` で章末テストの設問を引いて採点する
- **step4（M3-4）・step3（M3-3）・step5（M3-5）・step6（M3-6）**：web が token を付けない取得（`libs/public-api-client.ts`）で `GET /api/grammar`・`/sections/:section_key`・`/tests/:chapter_key` を読み、`revalidate: 3600` でキャッシュする。D78 (2) の推奨（公開の中身を `generateStaticParams` と `dynamicParams = false` で作り、無い章・節を 404 にする）を採るなら、章と節のキーは `GET /api/grammar` の目次から列挙できる（下書きは本番の api が返さないので、本番のビルドの静的なページにも入らない）。4 択の並べ替えは web が行う（D73 (1)）
- **step7a（M3-7a）**：`getCatalog` の見える章から、第 1 章から続く分だけパスのユニットを作り、節の名前・所要時間・種類をカタログから入れる。`buildGrammarCatalogFixture()` を使う
- **step8（M3-8）**：`generateMetadata` とサイトマップが同じ取得（キャッシュ）を使う
- **M5-4**：`required_plan` を使って、Pro の章の答え・採点を 403（`grammar_chapter_locked`）にする（読むのは Free のまま）
