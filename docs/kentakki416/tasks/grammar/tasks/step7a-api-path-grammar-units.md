# step7a: 学習パスを文法の章から組む（M3-7a）

O16 でボードは文法の章の 1 本道になった（`relaunch/decisions.md` の D68）。M2-2r（learning-path の step2r）で読解と単語のマスと準備運動のユニットを外したので、`GET /api/path` はユニットが空のまま返っている。この step で、ボード（M2-5）が描く文法の章のユニットを、教材のカタログ（M3-9 の `GrammarContentRepository.getCatalog()`）から組んで返す。

1 ユニット = 文法の 1 章で、マスは本の順に、その章の節（読む節 → 解く節）→ 章末テスト（ユニットの最後）。ボードに出す章は、公開した章（ローカルは下書きも。M3-9 の出し分けのまま）を **本の順で第 1 章から続く分だけ** にする。パスの定義はテーブルにも `@repo/domain` の定数にもせず、カタログの節の並びをそのまま使う（`GRAMMAR_PATH_UNITS` は作らない。D70）。`GET /api/path` のユニットに `chapter_key`、節のマスの `target` に節の種類 `section_type`（`read`・`practice`）を足す。`getUserStats` のユニットの完了の XP も同じユニットで数える。

マスを埋めるのは M3-7b（節の完了・章末テストの採点）。この step の後は、新しいユーザーの現在地が第 1 章の 1 つめの節になるが、どの活動でもマスはまだ埋まらない。**migration を作らない。** web は変えない（ボードは M2-5 がこの API の形で作る）。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [依存](#依存)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
  - [GET /api/path](#get-apipath)
  - [エラー](#エラー)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [ユニットの組み方](#ユニットの組み方)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [壊して確かめること（E8）](#壊して確かめることe8)
  - [コマンド](#コマンド)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・ファイル

### API

| メソッド / パス | この step の後 | 認証 |
| --- | --- | --- |
| `GET /api/path` | 見える章のユニットを本の順に返す。ユニットに `chapter_key`、節のマスの `target` に `section_type` を足す（項目を足すだけ。B7）。見える章が無ければ M2-2r のまま空（`units: []`・`current_tile_key: null`・`is_completed: false`） | 必須 |
| `GET /api/user/stats`・admin のユーザーの詳細（`GET /api/admin/users/:id`） | 形は変えない。ユニットの完了の XP（20）を、カタログから組んだユニットで数える | 必須 |
| `POST /api/path/celebrations` | 変えない | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/types/learning-path.ts` | `PathUnitDefinition` に `chapterKey`、節のマス（`grammar_section`）に `sectionKind` |
| `packages/schema/src/api-schema/learning-path.ts` | `pathUnitSchema` に `chapter_key`、節の `target` に `section_type` |
| `apps/api/src/lib/learning-path.ts` | `buildLearningPathUnits(catalog)`（純関数）・`listLearningPathUnits(grammarContentRepository)`、`resolveLearningPathProgress`・`isDefinedPathTileKey` にユニットを渡す形 |
| `apps/api/src/service/learning-path-service.ts` | ユニットをカタログから組む（repo に `grammarContentRepository`） |
| `apps/api/src/service/learning-record-service.ts`・`admin-user-service.ts` | `getUserStats` のユニットの完了の XP を、カタログから組んだユニットで数える（repo に `grammarContentRepository`） |
| `apps/api/src/controller/path/mapper.ts` | `chapter_key`・`section_type` |
| `apps/api/src/controller/path/get.ts`・`user/stats.ts`・`admin/user/detail.ts` | constructor に `GrammarContentRepository` |
| `apps/api/src/index.ts` | 上の DI（M3-9 で作った `grammarContentRepository` を渡す） |
| `apps/api/test/lib/learning-path.test.ts`（新規） | ユニットの組み方、公開した章のマスのキーの並びの固定 |
| `apps/api/test/**` | `getLearningPath`・`getUserStats`・`GET /api/path`・`GET /api/user/stats`・admin のユーザーの詳細のテストにカタログ |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M2-2r（learning-path の step2r） | 空のユニットの `lib/learning-path.ts`、文法の 2 種類だけの `PathTileDefinition`・`pathTileTargetSchema`、空のパスで `isCompleted: false` | 前提。`PATH_UNITS` をカタログから組む関数に替える |
| M3-9（step9） | `GrammarContentRepository.getCatalog()`（下書きの出し分け済み）、`filterVisibleGrammarCatalog`、`PackageGrammarContentRepository`、テストの `buildGrammarCatalogFixture()` | 前提 |
| M3-1（#186） | カタログの章の `number`（本の通し番号）・`sections[].kind`（`read`・`practice`）・`test`、`@repo/domain` の `GrammarSectionKind`・`GRAMMAR_SECTION_KINDS` | 前提（マージ済み） |
| 教材 | 本番のボードに出すには第 1 章から続けて公開する（stepC） | ローカルは下書きが見えるので要らない |

migration を作らないので、ほかの migration の PR と並べてよい。

## リクエスト / レスポンス

### GET /api/path

リクエストは変えない。新しいユーザー、ローカル（下書きの見本の章「受動態」が第 1 章として見える）：

```json
{
  "current_tile_key": "passive-voice.basics",
  "is_completed": false,
  "pending_celebration_tile_keys": [],
  "units": [
    {
      "chapter_key": "passive-voice",
      "completed_tile_count": 0,
      "description": "`is called` / `is deprecated` / `was rejected`。する側を書かず、される側を主語にする文",
      "is_completed": false,
      "key": "passive-voice",
      "order": 1,
      "tiles": [
        {
          "completed_at": null,
          "key": "passive-voice.basics",
          "kind": "grammar_section",
          "minutes": 9,
          "state": "current",
          "target": { "section_key": "passive-voice.basics", "section_type": "read", "type": "grammar_section" },
          "title": "受動態の基本 ── 「誰がするか」を書かない文"
        },
        {
          "completed_at": null,
          "key": "passive-voice.practice",
          "kind": "grammar_section",
          "minutes": 10,
          "state": "upcoming",
          "target": { "section_key": "passive-voice.practice", "section_type": "practice", "type": "grammar_section" },
          "title": "練習：be 動詞を省いた受動態と、能動・受動の読み替え"
        },
        {
          "completed_at": null,
          "key": "passive-voice.test",
          "kind": "grammar_test",
          "minutes": 10,
          "state": "upcoming",
          "target": { "chapter_key": "passive-voice", "type": "grammar_test" },
          "title": "章末テスト：受動態"
        }
      ],
      "title": "受動態"
    }
  ]
}
```

（上は抜粋。受動態は読む節 3 つ・解く節 1 つ・章末テストの 5 マス。M3-C0 で 8 章を取り込むと、第 1 章は「文の骨組みを見つける」になる）

| 項目 | 意味 |
| --- | --- |
| `units[].chapter_key` | ユニットの章のキー（足す）。「文法ガイド」（`/grammar/{chapter_key}`）の行き先。ユニットはいつも文法の章なので null にならない |
| `units[].key` | 章のキー（`chapter_key` と同じ値。ユニットを指すキーとして M2-2 から返している） |
| `units[].title`・`description` | 章の名前と 1 行の説明（カタログから） |
| `tiles[].key` | 節のマスは節のキー、章末テストのマスは `{章のキー}.test`（M3-1 のキーをそのまま使う） |
| `tiles[].title`・`minutes` | 節・章末テストの名前と所要時間（カタログから） |
| `tiles[].target.section_type` | 節のマスだけ。`read`（読む節）か `practice`（解く節）。ボードのアイコンを分けるため（M2-5。web は節のキーから推測しない） |

本番（`NODE_ENV=production`。公開した章が 0）は M2-2r のまま `units: []`。

### エラー

変えない（401：token が無い・ユーザーが削除済み）。

## 処理フロー

```mermaid
sequenceDiagram
    participant C as Client
    participant Ctrl as PathGetController
    participant Svc as getLearningPath
    participant G as GrammarContentRepository
    participant P as LearningPathRepository
    participant L as lib/learning-path
    participant D as domain

    C->>Ctrl: GET /api/path
    Ctrl->>Svc: getLearningPath
    par
        Svc->>G: getCatalog（公開した章。ローカルは下書きも）
        Svc->>P: findCompletions（primary）
    end
    Svc->>L: buildLearningPathUnits（第 1 章から続く分だけ）
    Svc->>D: resolvePathProgress（現在地・状態）
    Svc-->>Ctrl: progress・演出待ち（今のユニットにあるキーだけ）
    Ctrl-->>C: 200（chapter_key・section_type つき）
```

### 処理の流れ

1. `getLearningPath` は、カタログ（`getCatalog`）と埋まったマス（`findCompletions`、primary）を並べて読む
2. `buildLearningPathUnits(catalog)` が、カタログの部の章を本の順に並べ、`number` が 1 から続くあいだの章をユニットにする（[ユニットの組み方](#ユニットの組み方)）
3. `resolvePathProgress`（M2-2 のまま。鍵の集合は空）で、マスの状態・現在地・全部完了を求める
4. 演出待ちは、`celebrated_at` が NULL で、今のユニットにあるキーの行だけを埋まった順に返す
5. mapper が `chapter_key`（ユニットの `chapterKey`）と `section_type`（節のマスの `sectionKind`）を足して返す
6. `GET /api/user/stats` の `getUserStats` も、同じ `listLearningPathUnits` のユニットで `listCompletedUnits` を数え、ユニットの完了の XP にする

## ユニットの組み方

```mermaid
flowchart TD
    cat["getCatalog()<br/>公開した章（ローカルは下書きも）"] --> flat["部の章を本の順に並べる"]
    flat --> loop{"次の章の number が<br/>（並べた位置 + 1）か"}
    loop -- はい --> unit["ユニットにする<br/>key = chapterKey = 章のキー<br/>マス = 節の順 + 章末テスト"]
    unit --> loop
    loop -- いいえ（途中の章が見えない）/ 章が尽きた --> done["そこで止める"]
```

| 見える章（`number`） | ユニット |
| --- | --- |
| なし | なし（`units: []`） |
| 1 | 第 1 章 |
| 1・2・4（第 3 章が下書き） | 第 1・2 章（第 4 章は出さない） |
| 2・3（第 1 章が下書き） | なし |
| 1〜8 | 第 1〜8 章 |

| マス | `key` | `kind` | `title`・`minutes` | ほか |
| --- | --- | --- | --- | --- |
| 節（章の `sections` の順） | 節のキー | `grammar_section` | 節の `title`・`minutes` | `sectionKey` = 節のキー、`sectionKind` = 節の `kind` |
| 章末テスト（ユニットの最後） | 章末テストのキー（`{章のキー}.test`） | `grammar_test` | 章末テストの `title`・`minutes` | `chapterKey` = 章のキー |

## 設計方針

- **パスの定義はカタログの並びをそのまま使う**（D70）。O16 の前は、文法のユニットに読解・単語のマスを挟むために、マスのキーと種類の並びを `@repo/domain` の `GRAMMAR_PATH_UNITS` に持つ設計だった。挟むマスが無くなったので、節の並びを 2 か所（カタログとパスの定義）に書かない。domain は package に依存できないので、組み立ては api の `lib/learning-path.ts` の純関数にする（Result を返さないので service に置かない）
- **見える章は第 1 章から続く分だけ**。章の `number`（M3-1 が `_book.yaml` の順で振る本の通し番号）が並べた位置 + 1 と合うあいだだけユニットにする。第 1・2・4 章が公開で第 3 章が下書きなら第 1・2 章だけを出す。第 4 章を先に出すと、後で第 3 章を公開したときに第 4 章の前へ差し込みになり、第 4 章を進めていた人に取り残しが出るため。出し分けは M3-9 の `getCatalog()` に任せ、ここでは状態を見ない（ローカルの下書きの扱いを 2 か所に書かない）
- **公開した章の節は足さない・消さない・並べ替えない**（D70。公開の後）。埋まったマスはキーで引き、ユニットの完了の XP はユニットから毎回数えるので、公開した章に節を差し込むと、終えた人のユニットが終わっていないことになり XP が下がる。api のテストで、実際の教材の公開した章のマスのキーの並びを期待値に固定する（章を公開する教材の PR で期待値の後ろに行を足す。既存の行を変える変更はこのテストで落ちる）。名前・説明・所要時間の変更はよい
- **ユニットのキーと `chapter_key` は同じ値**。M2-2 から返している `units[].key` はユニットを指すキー（演出・並び）、`chapter_key` は章のページへの行き先（D70）。web がキーの意味を推測しないように、両方を返す
- **節の種類は api が返す**（`section_type`）。ボードのアイコン（読む節は開いた本、解く節は鉛筆。M2-5）のために web が節のキー（`.practice` で終わるか）から推測しないようにする。domain のマスでは `kind`（マスの種類）とぶつかるので `sectionKind` にし、API は M2-5 の設計書のとおり `section_type` にする
- **カタログは起動時に 1 回読んだものを毎回組み立てる**。8 章・40 マスほどの配列なので、リクエストごとに組んでも軽い。キャッシュを持たない（下書きの出し分けが env で変わるテストで、組み立ての結果を持ち越さない）
- **`getUserStats` も同じユニットで数える**。ユニットの完了の XP（20）は、全部のマスが埋まったユニットの数から毎回求める（D4）。admin のユーザーの詳細も `getUserStats` を使うので、admin の Controller にも `GrammarContentRepository` を渡す
- **マスを埋める処理・報酬のマスの名前は作らない**（M3-7b）。読解の提出と単語帳の答えの報酬は M2-2r のまま `completed_tiles: []` で、カタログを読まない
- 鍵（Pro の章）は M5-4。`resolvePathProgress` の鍵の集合は空のまま渡す

## 対応内容

### `packages/domain/src/types/learning-path.ts`（変える）

```ts
import type { GrammarSectionKind } from "./grammar"

export type PathTileDefinition =
  | { key: string; kind: "grammar_section"; minutes: number; sectionKey: string; sectionKind: GrammarSectionKind; title: string }
  | { chapterKey: string; key: string; kind: "grammar_test"; minutes: number; title: string }

export type PathUnitDefinition = {
  chapterKey: string
  description: string
  key: string
  tiles: readonly PathTileDefinition[]
  title: string
}
```

`resolvePathProgress` などの規則は変えない（ユニットとマスの中身は引数で受けている）。domain のテストの `UNITS` に `chapterKey`・`sectionKind` を足す。

### `packages/schema/src/api-schema/learning-path.ts`（足す）

```ts
import { GRAMMAR_SECTION_KINDS, PATH_TILE_KINDS, PATH_TILE_STATES } from "@repo/domain"

/**
 * マスを押したときの行き先。section_type は節の種類（読む節・解く節）
 */
export const pathTileTargetSchema = z.discriminatedUnion("type", [
  z.object({ section_key: z.string(), section_type: z.enum(GRAMMAR_SECTION_KINDS), type: z.literal("grammar_section") }),
  z.object({ chapter_key: z.string(), type: z.literal("grammar_test") }),
])

/**
 * ユニット（文法の 1 章）。order は 1 から。chapter_key は章のページの行き先（key と同じ値）
 */
export const pathUnitSchema = z.object({
  chapter_key: z.string(),
  completed_tile_count: z.number().int(),
  description: z.string(),
  is_completed: z.boolean(),
  key: z.string(),
  order: z.number().int(),
  tiles: z.array(pathTileSchema),
  title: z.string(),
})
```

### `apps/api/src/lib/learning-path.ts`

```ts
import { type PathCompletion, type PathProgress, type PathTileDefinition, type PathUnitDefinition, resolvePathProgress } from "@repo/domain"
import type { GrammarCatalog, GrammarCatalogChapter } from "@repo/grammar-content"

import type { GrammarContentRepository } from "../repository"

/**
 * 鍵のユニットを作るプランの判定がまだ無いので、誰にも鍵をかけない
 */
const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

const convertChapterToUnit = (chapter: GrammarCatalogChapter): PathUnitDefinition => {
  const sectionTiles = chapter.sections.map((section): PathTileDefinition => ({
    key: section.key,
    kind: "grammar_section",
    minutes: section.minutes,
    sectionKey: section.key,
    sectionKind: section.kind,
    title: section.title,
  }))
  const testTile: PathTileDefinition = {
    chapterKey: chapter.key,
    key: chapter.test.key,
    kind: "grammar_test",
    minutes: chapter.test.minutes,
    title: chapter.test.title,
  }
  return { chapterKey: chapter.key, description: chapter.description, key: chapter.key, tiles: [...sectionTiles, testTile], title: chapter.title }
}

/**
 * 章を本の順に並べ、number が第 1 章から続くあいだだけユニットにする（途中の章が見えなければ、そこから後ろは見えても出さない。
 * 後から公開したときに、進めていた人の現在地より前への差し込みにならないため）
 */
const buildLearningPathUnits = (catalog: GrammarCatalog): PathUnitDefinition[] => {
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  const continuousCount = chapters.findIndex((chapter, index) => chapter.number !== index + 1)
  return chapters.slice(0, continuousCount === -1 ? chapters.length : continuousCount).map(convertChapterToUnit)
}

export const listLearningPathUnits = async (grammarContentRepository: GrammarContentRepository): Promise<PathUnitDefinition[]> =>
  buildLearningPathUnits(await grammarContentRepository.getCatalog())

export const resolveLearningPathProgress = ({
  completions,
  units,
}: {
  completions: readonly PathCompletion[]
  units: readonly PathUnitDefinition[]
}): PathProgress => resolvePathProgress({ completions, lockedUnitKeys: NO_LOCKED_UNITS, units })

export const isDefinedPathTileKey = (units: readonly PathUnitDefinition[], tileKey: string): boolean =>
  units.some((unit) => unit.tiles.some((tile) => tile.key === tileKey))
```

- M2-2r の `PATH_UNITS`・`DEFINED_TILE_KEYS` を消す
- `buildLearningPathUnits` は `export const forTesting = { buildLearningPathUnits }` でテストにだけ出す（src から呼ぶのは同じファイルの `listLearningPathUnits` だけ。M3-7b も `listLearningPathUnits` を使う）

### `apps/api/src/service/learning-path-service.ts`

```ts
export const getLearningPath = async (
  userId: number,
  repo: { grammarContentRepository: GrammarContentRepository; learningPathRepository: LearningPathRepository },
): Promise<Result<LearningPathView>> => {
  /**
   * マスを埋めた活動の直後にホームへ戻ったときに、replica の遅れで埋まったマスと演出待ちが見えないのを避ける
   */
  const [units, completions] = await Promise.all([
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(userId, { fromPrimary: true }),
  ])
  return ok({
    pendingCelebrationTileKeys: completions
      .filter((completion) => completion.celebratedAt === null && isDefinedPathTileKey(units, completion.tileKey))
      .map((completion) => completion.tileKey),
    progress: resolveLearningPathProgress({ completions, units }),
  })
}
```

### `apps/api/src/service/learning-record-service.ts`・`admin-user-service.ts`

- `LearningRecordRepo` に `grammarContentRepository: GrammarContentRepository` を足す（`getUserStats` だけが使う。ほかの関数の repo は今のまま）
- `getUserStats` の `Promise.all` に `listLearningPathUnits(repo.grammarContentRepository)` を足し、`listCompletedUnits({ progress: resolveLearningPathProgress({ completions: pathCompletions, units }) })` で数える
- `admin-user-service.ts` の `getAdminUser` の repo の型に `grammarContentRepository` を足す（`getUserStats` に渡しているので）

### `apps/api/src/controller/path/mapper.ts`

```ts
const convertTileTargetToResponse = (tile: PathTileDefinition): PathTileTarget => {
  switch (tile.kind) {
  case "grammar_section":
    return { section_key: tile.sectionKey, section_type: tile.sectionKind, type: "grammar_section" }
  case "grammar_test":
    return { chapter_key: tile.chapterKey, type: "grammar_test" }
  }
}
```

`convertLearningPathToResponse` のユニットに `chapter_key: unitProgress.unit.chapterKey` を足す（キーの順で `completed_tile_count` の前）。

### Controller と `apps/api/src/index.ts`

| Controller | 足す Repository（constructor は名前の順） |
| --- | --- |
| `path/get.ts` | `GrammarContentRepository`（`getLearningPath` に渡す） |
| `user/stats.ts` | `GrammarContentRepository`（`getUserStats` に渡す） |
| `admin/user/detail.ts` | `GrammarContentRepository`（`getAdminUser` に渡す） |

`index.ts` は M3-9 で作った `grammarContentRepository` を渡す。読解の提出・結果・単語帳の答えの Controller には足さない（報酬の `path` は空のまま）。

## 動作確認

### テスト

api のテストは `TEST_DB_NAME=tech-english_l_test TEST_REDIS_DB=9 pnpm --filter api test`。

#### `apps/api/test/lib/learning-path.test.ts`（新規）

`buildGrammarCatalogFixture()`（M3-9。章 `alpha`〈1・公開〉・`beta`〈2・下書き〉・`gamma`〈3・下書き〉）の章の `status` を書き換えたカタログと、`filterVisibleGrammarCatalog` で確かめる。

```ts
import { loadGrammarCatalog } from "@repo/grammar-content"

import { filterVisibleGrammarCatalog } from "../../src/lib/grammar-catalog"
import { forTesting } from "../../src/lib/learning-path"
import { buildGrammarCatalogFixture } from "../fixture/grammar-catalog"

const { buildLearningPathUnits } = forTesting

/**
 * 公開した章（本番のボードに出る章）のマスのキーの並び。章を公開したら（main にマージしたら）ここに足し、後から書き換えない
 */
const RELEASED_UNIT_TILE_KEYS: { chapterKey: string; tileKeys: string[] }[] = []

const listVisibleUnitKeys = (statuses: Record<string, "draft" | "published">) => {
  const fixture = buildGrammarCatalogFixture()
  const catalog = {
    parts: fixture.parts.map((part) => ({
      ...part,
      chapters: part.chapters.map((chapter) => ({ ...chapter, status: statuses[chapter.key] ?? chapter.status })),
    })),
  }
  return buildLearningPathUnits(filterVisibleGrammarCatalog(catalog, { includeDrafts: false })).map((unit) => unit.key)
}

describe("buildLearningPathUnits", () => {
  describe("正常系", () => {
    it("章を 1 ユニットにし、マスを節の順 + 章末テストにして、名前・所要時間・節の種類をカタログから入れる", () => {
      const [unit] = buildLearningPathUnits(filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: false }))

      expect(unit).toEqual({
        chapterKey: "alpha",
        description: expect.any(String),
        key: "alpha",
        tiles: [
          { key: "alpha.one", kind: "grammar_section", minutes: 3, sectionKey: "alpha.one", sectionKind: "read", title: expect.any(String) },
          { key: "alpha.two", kind: "grammar_section", minutes: 5, sectionKey: "alpha.two", sectionKind: "practice", title: expect.any(String) },
          { chapterKey: "alpha", key: "alpha.test", kind: "grammar_test", minutes: expect.any(Number), title: expect.any(String) },
        ],
        title: expect.any(String),
      })
    })

    it.each([
      ["見える章が無ければユニットは無い", { alpha: "draft" }, []],
      ["第 1 章だけ公開なら第 1 章だけ", {}, ["alpha"]],
      ["第 1・2 章が公開なら 2 つ", { beta: "published" }, ["alpha", "beta"]],
      ["第 2 章が下書きなら、公開した第 3 章は出さない", { gamma: "published" }, ["alpha"]],
      ["第 1 章が下書きなら、ほかが公開でも出さない", { alpha: "draft", beta: "published", gamma: "published" }, []],
    ] as const)("第 1 章から続く分だけ: %s", (_label, statuses, expected) => {
      expect(listVisibleUnitKeys(statuses)).toEqual(expected)
    })

    it("公開した章のマスのキーの並びが変わっていない（章を後ろに足すのだけ許す）", () => {
      const units = buildLearningPathUnits(filterVisibleGrammarCatalog(loadGrammarCatalog(), { includeDrafts: false }))

      expect(units.map((unit) => ({ chapterKey: unit.chapterKey, tileKeys: unit.tiles.map((tile) => tile.key) }))).toEqual(RELEASED_UNIT_TILE_KEYS)
    })

    it("下書きも出すと、実際の教材の全部の章が並び、マスのキーが一意", () => {
      const catalog = loadGrammarCatalog()
      const units = buildLearningPathUnits(catalog)
      const keys = units.flatMap((unit) => unit.tiles.map((tile) => tile.key))

      expect(units).toHaveLength(catalog.parts.flatMap((part) => part.chapters).length)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })
})
```

- `RELEASED_UNIT_TILE_KEYS` は、本番に公開した章が無い今は空。教材の PR（M3-C1〜C8）で章を公開したら、その章の行を後ろに足す（既存の行は変えない）。このテストは公開した章が増えても行を足すまで落ちるので、公開の PR で必ず目に入る
- 実際の教材は、`_book.yaml` の章の順と `number` が合う（M3-1 の build が振る）ので、「下書きも出すと全部の章が並ぶ」が通る。どこかの章で止まるなら、章の並びか `number` の振り方が壊れている

#### そのほか

| ファイル | ケース |
| --- | --- |
| `test/service/learning-path-service/getLearningPath.test.ts` | カタログの mock（`getCatalog` が fixture）で、新しいユーザーの現在地が第 1 章の 1 つめの節、ユニットの `chapterKey`。カタログが空なら M2-2r の空のパス。今のユニットに無いキーの行は演出待ちに入れない |
| `test/controller/path/get.test.ts` | `PackageGrammarContentRepository`（fixture・`includeDrafts: false`）で、新しいユーザーの `current_tile_key` が `alpha.one`、`units[0].chapter_key`、節の `target.section_type`（`read`・`practice`）、章末テストの `target`。`alpha` の全部のマスの行を入れると `is_completed: true`・`current_tile_key: null`。`includeDrafts: false` で `alpha` を下書きにしたカタログなら空のパス |
| `test/service/learning-record-service/getUserStats.test.ts` | カタログの mock のユニットで、全部のマスが埋まったユニットに 20、途中のユニットは 0、今のユニットに無いキーは数えない |
| `test/controller/user/stats.test.ts` | M2-2r で消した「ユニットの最後のマスを埋めた時刻で今週に入るか（週の境目）」を、fixture の `alpha` の 3 マスで戻す（今週の月曜 00:00 Asia/Tokyo に最後のマスで今週にも 20、前の日曜 23:59:59.999 で累計だけ 20） |
| `test/controller/admin/user/detail.test.ts` | Controller の constructor。`xp` が今のまま返る |

### 壊して確かめること（E8）

| 振る舞い | 壊し方 | 落ちるテスト |
| --- | --- | --- |
| 第 1 章から続く分だけ | `buildLearningPathUnits` の `slice` を外す（見える章を全部ユニットにする） | `learning-path.test.ts` の「第 2 章が下書きなら…」「第 1 章が下書きなら…」 |
| 節の種類を返す | mapper の `section_type` を `"read"` に固定する | `path/get.test.ts` の `section_type` |
| マスを節の順 + 章末テストにする | `convertChapterToUnit` の `testTile` を先頭に置く | `learning-path.test.ts` の 1 つめ、`path/get.test.ts` の現在地 |
| 公開した章の並びの固定 | `RELEASED_UNIT_TILE_KEYS` に架空の章の行を 1 つ足す（公開した章とずれる） | `learning-path.test.ts` の「公開した章のマスのキーの並び…」 |
| ユニットの完了の XP をカタログのユニットで数える | `getUserStats` に空のユニットを渡す | `getUserStats.test.ts`・`stats.test.ts` の 20 |

結果は PR 本文の「テスト」の「壊して確かめたこと」に書く。

### コマンド

```bash
pnpm --filter @repo/domain build && pnpm --filter @repo/api-schema build
TEST_DB_NAME=tech-english_l_test TEST_REDIS_DB=9 pnpm --filter api test test/lib/learning-path test/service/learning-path-service test/service/learning-record-service test/controller/path test/controller/user test/controller/admin
pnpm --filter mobile typecheck
pnpm --filter web typecheck
```

### D3 のシナリオ

worktree の dev の DB（main の dev の DB から写したもの）で api を 8680 に起動し、`curl` で確かめる（画面は M2-5）。

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常（新しいユーザー） | bob（パスの記録なし）。api はローカルの既定（下書きが見える） | `GET /api/path` | 第 1 章（今は受動態）のユニット 1 つ・5 マス。現在地は 1 つめの節、`chapter_key`・`section_type`（読む節 3 つが `read`、練習が `practice`） |
| 正常（ユニットの完了の XP） | alice。`learning_path_completions` テーブルに第 1 章の 5 マスの行を入れる（SQL） | `GET /api/path`・`GET /api/user/stats` | 全部 `completed`・`is_completed: true`・`current_tile_key: null`。`xp.total` が入れる前より 20 多い |
| 空（本番の見え方） | bob。api を `GRAMMAR_SHOW_DRAFTS=false` で起動（全部の章が下書き） | `GET /api/path` | `units: []`・`current_tile_key: null`・`is_completed: false` |
| 境界（途中の章が下書き） | 手元で第 1・3 章だけ `status: published` にして package を build し、api を `GRAMMAR_SHOW_DRAFTS=false` で起動（M3-C0 の後。それより前は章が 1 つなのでテストで代える） | `GET /api/path` | 第 1 章のユニットだけ |
| エラー | token なし | `GET /api/path` | 401 |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id = <alice の id>;`。手元で変えた `status` は戻す（コミットしない）。dev の DB の写しは PR を閉じたら DROP する。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 新しいユーザーの現在地が文法の第 1 章の 1 つめの節（文法 1-1） | `getLearningPath.test.ts`・`path/get.test.ts`、D3 の「新しいユーザー」 |
| 途中の章が下書きなら、その章から後ろを出さない（第 1 章から続く分だけ） | `learning-path.test.ts` の `it.each`、D3 の「境界」 |
| 公開した章のマスのキーの並びを固定するテスト（公開の後に節を足す・消す・並べ替えると落ちる） | `learning-path.test.ts` の「公開した章のマスのキーの並び…」と、E8 で期待値をずらして落ちること |
| `GET /api/path` は項目（`units[].chapter_key`・`target.section_type`）を足すだけ（B7） | 差分と `pnpm --filter mobile typecheck` |
| `getUserStats` のユニットの完了の XP をカタログのユニットで数える（週の境目を含む） | `getUserStats.test.ts`・`stats.test.ts`、D3 の「ユニットの完了の XP」 |
| 足したテストを壊して確かめた（E8） | [壊して確かめること](#壊して確かめることe8) の結果を PR 本文に |
| `pnpm test`・`pnpm typecheck`・lint が通る（E1・F1） | PR を出す直前に 1 回（`--concurrency=2`） |

## 次の step での利用

- **M2-5（ボード）**：`GET /api/path` のユニットとマスを描く。節のアイコンは `target.section_type`、ユニットの見出しの「文法ガイド」は `chapter_key`。着手はこの step の後（D71 (1)）
- **M3-7b（文法の活動でマスを埋める）**：`listLearningPathUnits` のユニットで現在地を求めてマスを埋め、報酬のマスとユニットの名前もこのユニットから引く
- **M3-C1〜C8（章の公開）**：章を公開する教材の PR で、`RELEASED_UNIT_TILE_KEYS` の後ろにその章の行を足す。第 1 章から順に公開しないと、ボードには続く分しか出ない
- **M5-4（Pro の鍵）**：`NO_LOCKED_UNITS` を、プランと章の `requiredPlan` から作る鍵のユニットに替える（`buildLearningPathUnits` が章の `requiredPlan` をユニットに写す）
- **M6-4（進捗の見通し）**：残りのマスの所要時間に、マスの `minutes`（カタログの値）を使う
- **この step で作らないもの**：マスを埋める処理と報酬のマス（M3-7b）、ボードの画面と「文法ガイド」（M2-5・M3-3）、鍵（M5-4）
