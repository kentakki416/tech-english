# step7: パスに文法のユニットを足す（M3-7）

> **O16 による変更（2026-12-05）**：この step は M3-7a（学習パスを文法の章から組む。依存 M2-2r・M3-9）と M3-7b（文法の活動でマスを埋める。依存 M3-2・M3-10・M3-7a）に分ける。準備運動のユニットと読解・単語のマスは無く、`GRAMMAR_PATH_UNITS` は作らない（`relaunch/decisions.md` の D70）。M0-6 でエンジニア L が step7a・step7b に書き直すまで D68〜D71 を正とする。

ホームのボードの準備運動のユニットの後ろに、文法の章のユニット（1 ユニット = 文法の 1 章・7 マス）を足す（D4、要件のユニットの構成）。**学習パスの定義は後ろに足すだけ**で、準備運動のユニット（M2-2 の `LEARNING_PATH_UNITS`）は消さず・名前もキーも変えずに残す（D34 (1)・D35）。XP は保存せず定義から毎回数えるので、終えたユニットを消すと XP が下がるため。文法のユニットの並び（マスのキーと種類）は `@repo/domain` の `GRAMMAR_PATH_UNITS` に持ち、マスの名前と所要時間は api が実行時に教材のカタログ（M3-9 の `GrammarContentRepository`）から入れる。ボードに出す文法のユニットは、公開した章（ローカルは下書きも）のうち **本の順で先頭から続く章だけ** にする（途中の章が下書きなら、その章から後ろは出さない。後から公開したときに差し込みにならないため）。

節の完了（M3-2）と章末テストの採点（M3-10）で、現在地の同じ節・章のマスを埋め、`learning_path_completions` テーブルの `grammar_activity_id` カラム（M3-2 の migration で作った）に活動の ID を入れる。現在地に来た文法のマスの節・章末テストがもう完了していれば、どの活動のときにも続けて埋める（単語のマスの「今日の分が 0 枚なら、どの活動のときにも埋める」〈D34 (2)〉と同じ扱い）。`GET /api/path` のユニットに `chapter_key` を足し、web のボードの見出しの帯に「文法ガイド」を足す。仕様は README の [パスの文法のユニット](../README.md#パスの文法のユニット)、設計は [パスに文法のユニットを足す](../README.md#パスに文法のユニットを足す)（D34 (1)・D35 で「準備運動のマスを文法のユニットへ移す」は採らない）。

**migration を作らない。** ほかの migration の PR と並べてよい。web は 2 ファイルの数行（`PathUnitHeader`・全部完了の文言）だけで、A がレビューする。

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

### API・画面

| メソッド / パス・画面 | 内容 | 認証 |
| --- | --- | --- |
| `GET /api/path` | 準備運動のユニットの後ろに、見える章の文法のユニットが並ぶ。`units[].chapter_key` を足す（文法のユニットだけ、準備運動は null）。文法のマスは `target` に `section_key` / `chapter_key` | 必須 |
| `POST /api/grammar-progress/sections/:section_key/complete` | `rewards.path.completed_tiles` に、埋めた節のマス（と続けて埋めたマス）が入る | 必須 |
| `POST /api/grammar-progress/tests/:chapter_key` | 同上（章末テストのマス。M3-10） | 必須 |
| `POST /api/attempt/:id/submit`・`POST /api/vocabulary/review`・文法の答え | 現在地が先に完了した文法のマスなら、どの活動のときにも続けて埋める | 必須 |
| `GET /api/user/stats` | ユニットの完了の XP を、カタログから組んだユニット（準備運動 + 文法）で数える。準備運動の分は変わらない（形も変わらない） | 必須 |
| ホーム `/` のボード | 見出しの帯に「文法ガイド」（`/grammar/{chapter_key}`）。全部完了の文言 | ― |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/const/learning-path.ts` | `GRAMMAR_PATH_UNITS`（8 章）を足す。`LEARNING_PATH_UNITS` は変えない |
| `packages/domain/src/types/learning-path.ts` | `PathUnitDefinition` に `chapterKey`、`GrammarPathTileSlot`・`GrammarPathUnitDefinition`・`PathChapterContent`、`PathActivityFacts` に文法の 2 つ |
| `packages/domain/src/rules/learning-path.ts` | `buildLearningPathUnits`・`shouldAutoCompleteGrammarTile`、`shouldCompleteTile` の文法の分岐 |
| `packages/domain/src/index.ts` | 上の export |
| `packages/domain/test/rules/learning-path.test.ts` | 定義の並びの期待値に 8 章の行を足す、文法の規則、ユニットの組み立て |
| `packages/schema/src/api-schema/learning-path.ts` | `pathUnitSchema` に `chapter_key` |
| `apps/api/src/lib/learning-path.ts` | `listLearningPathUnits(grammarContentRepository)`（async）、`resolveLearningPathProgress({ completions, units })`、`isDefinedPathTileKey(units, tileKey)` |
| `apps/api/src/service/learning-activity-service.ts` | `recordLearningActivity` の文法の事実と続けて埋める処理、報酬の文法の参照、repo に `grammarContentRepository`・`grammarProgressRepository` |
| `apps/api/src/service/learning-path-service.ts` | ユニットをカタログから組む |
| `apps/api/src/service/learning-record-service.ts`・`admin-user-service.ts` | `getUserStats` のユニットの完了の XP を、カタログから組んだユニットで数える（repo に `grammarContentRepository`） |
| `apps/api/src/repository/learning-path-repository.ts`・`drizzle/learning-path-repository.ts` | `insertCompletions` が `grammarActivityId` を書く・`findCompletions` が読む |
| `apps/api/src/controller/path/mapper.ts` | `chapter_key` |
| `apps/api/src/controller/**` | 報酬・パス・stats を使う Controller（読解の提出と結果・単語帳の答え・パス・stats・文法の答えと完了・章末テスト・admin のユーザーの詳細）の constructor に `GrammarContentRepository`（`recordLearningActivity` を呼ぶものは `GrammarProgressRepository` も） |
| `apps/api/src/index.ts` | 上の DI |
| `apps/api/test/lib/learning-path-grammar.test.ts`（新規） | 定義とカタログの整合、見える章は先頭から続く分だけ |
| `apps/api/test/**` | `recordLearningActivity`・`getLearningActivityRewards`・`getLearningPath`・`getUserStats` のテストの fixtures にカタログ |
| `apps/web/src/components/features/path/PathUnitHeader.tsx` | 「文法ガイド」のリンク |
| `apps/web/src/components/features/path/PathBoard.tsx`（または M2-5 で文言を置いた所） | 全部完了の文言 |

## リクエスト / レスポンス

### `GET /api/path`（新しいユーザー）

何も埋めていない。ローカル（下書きも見える）なので、準備運動の後ろに 8 章のユニットが並ぶ。

```json
{
  "current_tile_key": "warmup.reading-1",
  "is_completed": false,
  "pending_celebration_tile_keys": [],
  "units": [
    {
      "chapter_key": null,
      "completed_tile_count": 0,
      "description": "技術文書の英文に慣れる",
      "is_completed": false,
      "key": "warmup",
      "order": 1,
      "tiles": [
        {
          "completed_at": null,
          "key": "warmup.reading-1",
          "kind": "reading",
          "minutes": 10,
          "state": "current",
          "target": { "passage_id": null, "type": "reading" },
          "title": "読解を 1 問"
        }
      ],
      "title": "準備運動"
    },
    {
      "chapter_key": "sentence-core",
      "completed_tile_count": 0,
      "description": "長い文でも先に「主語」と「動詞」を探し、SV / SVO / SVC の型に当てはめて読む",
      "is_completed": false,
      "key": "sentence-core",
      "order": 2,
      "tiles": [
        {
          "completed_at": null,
          "key": "sentence-core.subject-verb",
          "kind": "grammar_section",
          "minutes": 9,
          "state": "upcoming",
          "target": { "section_key": "sentence-core.subject-verb", "type": "grammar_section" },
          "title": "主語と動詞を先に探す"
        },
        {
          "completed_at": null,
          "key": "sentence-core.vocabulary-1",
          "kind": "vocabulary",
          "minutes": 4,
          "state": "upcoming",
          "target": { "type": "vocabulary" },
          "title": "単語帳を 1 回"
        },
        {
          "completed_at": null,
          "key": "sentence-core.test",
          "kind": "grammar_test",
          "minutes": 10,
          "state": "upcoming",
          "target": { "chapter_key": "sentence-core", "type": "grammar_test" },
          "title": "章末テスト：文の骨組みを見つける"
        }
      ],
      "title": "文の骨組みを見つける"
    }
  ]
}
```

（準備運動は 5 マス、文法のユニットは 7 マス、`units` は 1 + 見える章の数。上は抜粋）

| 項目 | 意味 |
| --- | --- |
| `units[].chapter_key` | 文法のユニットの章のキー。準備運動のユニットは null（「文法ガイド」を出さない） |
| `units[].key` | 準備運動は `warmup`、文法のユニットは章のキー |
| `tiles[].title` | 文法の節は節の名前、章末テストは章末テストの名前（カタログから） |
| `tiles[].minutes` | 文法の節は節の `minutes`、章末テストはテストの `minutes`、読解 10・単語 4 |

### ボードの見え方（ユーザーごと）

| ユーザー | 準備運動のユニット | 文法のユニット | 現在地 |
| --- | --- | --- | --- |
| 新しいユーザー | 5 マスともまだ | 準備運動の後ろに未到達で並ぶ | `warmup.reading-1`（準備運動の 1 マス目）。準備運動を終えると文法 1-1 |
| 準備運動の途中（2 マス埋めた） | 2 マス完了・3 マス目が現在地 | 準備運動の後ろに未到達で並ぶ | `warmup.reading-2`（続きから） |
| 準備運動を全部終えた | 完了のまま（ユニットの完了の XP 20 も変わらない） | ユニット 2 の 1 マス目が現在地 | `sentence-core.subject-verb`（文法 1-1） |
| 公開した章が 0（本番の公開の前） | M2 と同じ | 出ない | M2 と同じ |

- **取り残しは出ない**（定義は後ろに足すだけで、現在地より前にマスを差し込まない）
- 準備運動を全部終えていた人が M3-7 の後にホームを開いても、ジャンプの演出は出ない（新しく埋まったマスが無い）。次の文法の節を完了すると 1-1 のマスが黄緑になる

### `rewards.path`（節の完了）

```json
{
  "path": {
    "completed_tiles": [
      {
        "is_unit_completed": false,
        "key": "sentence-core.subject-verb",
        "title": "主語と動詞を先に探す",
        "unit_title": "文の骨組みを見つける"
      }
    ]
  }
}
```

- `completed_tiles` は、その活動で埋まったマスを埋めた順にすべて並べる（D34 (3)。活動の前に続けて埋めたマス・活動のマス・続けて埋めたマス）。何も埋まらなければ空の配列
- 名前と形は #172（M2-2）が D34 (3) で決めたもの。#172 の最終の名前が違えばそれに合わせる

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M2-2（#172） | `LEARNING_PATH_UNITS`・`resolvePathProgress`・`shouldCompleteTile`・`shouldAutoCompleteTile`・`recordLearningActivity`・`learning_path_completions` テーブル・`GET /api/path`、D34 (1) の定義の並びのテスト、D34 (2) の「どの活動のときにも単語の 0 枚のマスを埋める」、D34 (3) の `rewards.path.completed_tiles` | 前提。定義を後ろに足し、規則を文法に広げる |
| M2-9 | `recordLearningActivity` の救済（パスのマスの後に動く） | 前提。変えない |
| M2-5 | `PathUnitHeader`・全部完了の文言・`resolveTileHref`（文法のマスの行き先はもうある） | 前提。「文法ガイド」と文言を足す |
| M3-9 | `GrammarContentRepository.getCatalog()`（下書きの出し分け済み） | 前提 |
| M3-2 | `grammar_activities` テーブル・`grammar_section_progress` テーブル・`learning_path_completions.grammar_activity_id` カラム・`GrammarProgressRepository`・`LearningActivity` の `grammar_answer`・`grammar_section_completion` | 前提 |
| M3-10 | `LearningActivity` の `grammar_test_submission`、章末テストの活動（`kind = 'test'`） | 前提 |
| 教材 | 基礎編の第 1 章から続けて公開（本番のボードに出るのに要る） | ローカルは下書きが見えるので要らない |

## 処理フロー

### ボードを組む

```mermaid
flowchart TB
    cat["GrammarContentRepository.getCatalog()<br/>（公開した章。ローカルは下書きも）"] --> conv["lib：章を PathChapterContent に<br/>（節のキー・名前・分、章末テスト）"]
    conv --> build["domain：buildLearningPathUnits"]
    def["GRAMMAR_PATH_UNITS（本の順）"] --> build
    warm["LEARNING_PATH_UNITS（準備運動）"] --> build
    build --> prefix["GRAMMAR_PATH_UNITS を先頭から見て、<br/>見える章が続く分だけ文法のユニットにする"]
    prefix --> units["[...LEARNING_PATH_UNITS, ...文法のユニット]"]
    units --> resolve["resolvePathProgress（M2-2）<br/>現在地・未到達"]
```

### 文法の活動でマスを埋める

```mermaid
sequenceDiagram
    participant S as completeGrammarSection / submitGrammarTest / 提出 / 答え
    participant L as recordLearningActivity
    participant G as GrammarProgressRepository（tx）
    participant P as LearningPathRepository（tx）
    participant D as domain

    S->>L: recordLearningActivity（活動）
    L->>L: listLearningPathUnits（カタログ）
    L->>P: findCompletions（tx）
    loop 現在地が自動で埋まるマスのあいだ（活動の前）
        L->>D: shouldAutoCompleteGrammarTile（先に完了した節・章末テスト）/ shouldAutoCompleteTile（単語の 0 枚）
        L->>P: insertCompletions（活動の参照なし）
    end
    L->>D: resolvePathProgress（現在地）
    alt 文法の活動
        L->>G: findActivityByClientId（節のキー・活動の ID）
        L->>D: shouldCompleteTile（現在地が同じ節・章のマスか）
    else 読解・単語（M2-2 のまま）
        L->>D: shouldCompleteTile
    end
    L->>P: insertCompletions（grammar_activity_id など活動の参照）
    loop 現在地が自動で埋まるマスのあいだ（活動の後）
        L->>P: insertCompletions（活動の参照なし）
    end
    L->>L: 救済（M2-9）
    L-->>S: completedTiles
```

### 処理の流れ

1. `listLearningPathUnits(grammarContentRepository)`（async）は、カタログの部の章を順に `PathChapterContent`（章のキー・名前・説明・節のキー / 名前 / 分・章末テストのキー / 名前 / 分）にし、`buildLearningPathUnits({ visibleChapters })` に渡す
2. `buildLearningPathUnits` は `GRAMMAR_PATH_UNITS` を本の順に先頭から見て、見える章が続くあいだだけ `PathUnitDefinition` にする（文法のマスは名前と分を章の中身から入れる。読解・単語のマスは定義のまま）。見えない章に当たったら、そこから後ろは見えても出さない。戻り値は `[...LEARNING_PATH_UNITS, ...文法のユニット]`。見える章が 0 なら `LEARNING_PATH_UNITS` だけ（M2 と同じ）
3. `GET /api/path`・`getUserStats`・`getLearningActivityRewards`・`recordLearningActivity` は、どれも 1 のユニットで `resolvePathProgress` を呼ぶ
4. `recordLearningActivity` は、まず現在地が自動で埋まるマスのあいだ、同じ時刻で続けて埋める（活動の参照なし）。自動で埋まるのは、先に完了した節・章末テストのマス（`grammar_section_progress` テーブルの `completed_at` が NULL でない）と、今日の分が 0 枚の単語のマス（D34 (2)。#172 の形のまま）
5. 文法の活動（`grammar_section_completion`・`grammar_test_submission`）は、`client_activity_id` で `grammar_activities` テーブルの行を tx で引き、節のキー（章末テストは `{章}.test` から章のキー）でパスの事実を作る。`grammar_answer` は事実を作らない
6. `shouldCompleteTile` で、現在地が同じ節（章）の文法のマスなら、`grammar_activity_id` に活動の ID を入れて `insertCompletions` する。現在地より後の（未到達の）同じ節のマスは埋めない。読解の提出・単語の答えは M2-2 のまま
7. 活動でマスを埋めたら、4 と同じく現在地が自動で埋まるマスのあいだ続けて埋める。マスの数を上限に止める
8. 報酬の `path.completed_tiles` は、#172 が決めた「その活動で埋まったマス」の引き方（活動の参照で引いたマスと、同じ活動で続けて埋めたマス）に、`grammar_activity_id` の参照を足す。名前とユニットの名前は 1 のユニットから

## 設計方針

- **定義は後ろに足すだけ**（D34 (1)）。準備運動のユニット（`LEARNING_PATH_UNITS`）は消さず・名前もキーも変えない。文法のユニットはその後ろに足す。XP は保存せず定義から毎回数えるので、終えたユニットを消すとユニットの完了の XP（20）が消え、「XP は下がらない」に反する。M2-2 の定義の並びのテスト（ユニットのキーとマスのキーの期待値）に、準備運動の行の後ろへ 8 章の行を足し、既存の行は変えない
- **差し込まないので取り残しは起きない**。README の未決 12（準備運動のマスを文法のユニットへ移す）は採らない（D35）。取り残しの文法のマスを埋める規則も作らない
- **見える章は本の順で先頭から続く分だけ**。第 1・2・4 章が公開で第 3 章が下書きなら、第 1・2 章だけを出す。第 4 章を先に出すと、後で第 3 章を公開したときに第 4 章の前へ差し込みになり、第 4 章を進めていた人に取り残しが出るため。章の公開は第 1 章から順に行う（教材の PR の進め方）
- **文法のユニットの並びはリポジトリの定数で版管理し、PR でレビューする**（要件）。domain は package に依存できないので、`GRAMMAR_PATH_UNITS` はキーと種類だけを持ち、名前と所要時間はカタログから入れる（二重に書かない）
- **読解・単語のマスのキーは全部の章で `{章のキー}.reading-1`・`{章のキー}.vocabulary-1`**。`warmup.*` のキーは準備運動のユニットにだけある（M2-2 の「マスのキーはユニットのキーと `.` で始まる」のテストのまま）
- **整合はテストで止める**。カタログの全部の節・章末テストが `GRAMMAR_PATH_UNITS` にちょうど 1 回ずつ出ること、`GRAMMAR_PATH_UNITS` の文法のキーがカタログにあること、全部のマスのキーが一意なことを api のテストで確かめる（下書きの章も含めたカタログで）。実行時に定義の節がカタログに無ければ throw する（CI を通った build では起きない）
- **文法のマスは現在地のときだけ埋める**。棚から先に学んだ節は、そのマスが現在地に来たときに、どの活動のときにも続けて埋める（未到達のうちに埋めると現在地が先へ飛び、間のマスが取り残しになるため）。先に完了した節は `grammar_section_progress` テーブルの `completed_at` で判定する（章末テストは `{章}.test` の行）
- **自動で埋める規則は単語と文法でそろえる**。現在地が「もう終わっているマス」（今日の分が 0 枚の単語〈D34 (2)〉・先に完了した節と章末テスト）なら、活動の前にも後にも続けて埋める。準備運動を全部終えた人の現在地が、先に棚で完了していた 1-1 なら、次の活動で 1-1 が埋まる
- **続けて埋めるのはマスの数を上限に止める**。全部の文法の節を先に終えた人でも、1 回の活動でまとめて埋め、演出待ちに並ぶ（M2-6 は 2 マス以上なら最後の 1 マスだけ跳ぶ）
- **`GET /api/path` は書き込まない**（M2-2 のまま）。先に完了した節のマスが現在地でも、次の活動（その節をもう一度完了する、ほかの学習）までは現在地のまま見える。節を開くと完了済みなので、「この節を完了する」（復習）で埋まる
- **ユニットの完了の XP もカタログから組んだユニットで数える**（`getUserStats`）。準備運動のユニットは残るので、準備運動を終えた人の XP は M3-7 の前後で変わらない。admin のユーザーの詳細も同じ `getUserStats` を使うので、admin の Controller にも `GrammarContentRepository` を渡す
- `PathUnitDefinition` に `chapterKey`（文法のユニットの章、準備運動は null）を足し、`GET /api/path` の `chapter_key` にする。web は `chapter_key` があれば「文法ガイド」を出す（web はユニットの種類を自分で判定しない）

## 対応内容

### `packages/domain/src/const/learning-path.ts`（足す）

`LEARNING_PATH_UNITS` の準備運動のユニットに `chapterKey: null` を足す（型の `PathUnitDefinition` に合わせる。キー・名前・マスは変えない）。その後ろに次を足す。

```ts
export const GRAMMAR_PATH_UNITS = [
  {
    chapterKey: "sentence-core",
    tiles: [
      { key: "sentence-core.subject-verb", kind: "grammar_section" },
      { key: "sentence-core.three-patterns", kind: "grammar_section" },
      { key: "sentence-core.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "sentence-core.strip-modifiers", kind: "grammar_section" },
      { key: "sentence-core.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "sentence-core.practice", kind: "grammar_section" },
      { key: "sentence-core.test", kind: "grammar_test" },
    ],
  },
  {
    chapterKey: "noun-phrases",
    tiles: [
      { key: "noun-phrases.noun-groups", kind: "grammar_section" },
      { key: "noun-phrases.a-and-the", kind: "grammar_section" },
      { key: "noun-phrases.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "noun-phrases.plural-and-uncountable", kind: "grammar_section" },
      { key: "noun-phrases.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "noun-phrases.practice", kind: "grammar_section" },
      { key: "noun-phrases.test", kind: "grammar_test" },
    ],
  },
  {
    chapterKey: "present-simple-specs",
    tiles: [
      { key: "present-simple-specs.why-present", kind: "grammar_section" },
      { key: "present-simple-specs.third-person-s", kind: "grammar_section" },
      { key: "present-simple-specs.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "present-simple-specs.negation-questions", kind: "grammar_section" },
      { key: "present-simple-specs.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "present-simple-specs.practice", kind: "grammar_section" },
      { key: "present-simple-specs.test", kind: "grammar_test" },
    ],
  },
  {
    chapterKey: "imperatives",
    tiles: [
      { key: "imperatives.basics", kind: "grammar_section" },
      { key: "imperatives.do-not-and-make-sure", kind: "grammar_section" },
      { key: "imperatives.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "imperatives.steps-and-conditions", kind: "grammar_section" },
      { key: "imperatives.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "imperatives.practice", kind: "grammar_section" },
      { key: "imperatives.test", kind: "grammar_test" },
    ],
  },
  {
    chapterKey: "modal-strength",
    tiles: [
      { key: "modal-strength.can-could", kind: "grammar_section" },
      { key: "modal-strength.must-should", kind: "grammar_section" },
      { key: "modal-strength.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "modal-strength.may-might", kind: "grammar_section" },
      { key: "modal-strength.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "modal-strength.practice", kind: "grammar_section" },
      { key: "modal-strength.test", kind: "grammar_test" },
    ],
  },
  {
    chapterKey: "passive-voice",
    tiles: [
      { key: "passive-voice.basics", kind: "grammar_section" },
      { key: "passive-voice.tenses-and-modals", kind: "grammar_section" },
      { key: "passive-voice.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "passive-voice.by-and-phrases", kind: "grammar_section" },
      { key: "passive-voice.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "passive-voice.practice", kind: "grammar_section" },
      { key: "passive-voice.test", kind: "grammar_test" },
    ],
  },
  {
    chapterKey: "prepositions",
    tiles: [
      { key: "prepositions.in-on-at", kind: "grammar_section" },
      { key: "prepositions.by-with-for", kind: "grammar_section" },
      { key: "prepositions.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "prepositions.of-and-collocations", kind: "grammar_section" },
      { key: "prepositions.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "prepositions.practice", kind: "grammar_section" },
      { key: "prepositions.test", kind: "grammar_test" },
    ],
  },
  {
    chapterKey: "phrasal-verbs",
    tiles: [
      { key: "phrasal-verbs.basics", kind: "grammar_section" },
      { key: "phrasal-verbs.object-position", kind: "grammar_section" },
      { key: "phrasal-verbs.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
      { key: "phrasal-verbs.particles", kind: "grammar_section" },
      { key: "phrasal-verbs.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
      { key: "phrasal-verbs.practice", kind: "grammar_section" },
      { key: "phrasal-verbs.test", kind: "grammar_test" },
    ],
  },
] as const
```

- `GRAMMAR_PATH_UNITS` の上の `/** */` に、`LEARNING_PATH_UNITS` と同じ約束（「マスのキーは一度使ったら変えない・消さない」）と、「`LEARNING_PATH_UNITS` の後ろに続くユニット。1 ユニット = 文法の 1 章で、本の順に並べ、後ろに足すだけにする（並べ替え・途中への差し込み・章の削除をしない）。文法のマスの名前と所要時間は持たず、教材のカタログから入れる。読解・単語のマスのキーは `{章のキー}.reading-N`・`{章のキー}.vocabulary-N`（節の名前に reading-N・vocabulary-N・test を使わない）」を書く
- `LEARNING_PATH_UNITS` の上の `/** */` の「並べ替え・ほかのユニットへの移動・名前の変更はよい」を、D34 (1) に合わせて「ユニットは後ろに足すだけで、完了したユニットを消さず、マスを差し込まない（XP を定義から毎回数えるので、消すと XP が下がる）。名前の変更はよい」に直す（#172 が直していればそのまま）
- 第 2 部以降の章を書いたら、ここの後ろに章のユニットを足す（教材の PR で一緒に）。整合のテストが、カタログにあってここに無い章を落とす

### `packages/domain/src/types/learning-path.ts`（足す・変える）

```ts
export type PathUnitDefinition = {
  chapterKey: string | null
  description: string
  key: string
  tiles: readonly PathTileDefinition[]
  title: string
}

export type GrammarPathTileSlot =
  | { key: string; kind: "grammar_section" }
  | { key: string; kind: "grammar_test" }
  | { key: string; kind: "reading" | "vocabulary"; minutes: number; title: string }

export type GrammarPathUnitDefinition = {
  chapterKey: string
  tiles: readonly GrammarPathTileSlot[]
}

export type PathChapterContent = {
  description: string
  key: string
  sections: readonly { key: string; minutes: number; title: string }[]
  test: { key: string; minutes: number; title: string }
  title: string
}

export type PathActivityFacts =
  | { kind: "reading_submission" }
  | { answeredCount: number; kind: "vocabulary_review"; remainingCount: number }
  | { kind: "grammar_section_completion"; sectionKey: string }
  | { chapterKey: string; kind: "grammar_test_submission" }
```

### `packages/domain/src/rules/learning-path.ts`（足す・変える）

```ts
const convertGrammarSlotToTile = (slot: GrammarPathTileSlot, chapter: PathChapterContent): PathTileDefinition => {
  switch (slot.kind) {
  case "grammar_section": {
    const section = chapter.sections.find((candidate) => candidate.key === slot.key)
    if (!section) throw new Error(`Grammar section is not in the catalog: ${slot.key}`)
    return { key: slot.key, kind: "grammar_section", minutes: section.minutes, sectionKey: slot.key, title: section.title }
  }
  case "grammar_test":
    return { chapterKey: chapter.key, key: slot.key, kind: "grammar_test", minutes: chapter.test.minutes, title: chapter.test.title }
  case "reading":
  case "vocabulary":
    return slot
  }
}

const convertGrammarUnit = (definition: GrammarPathUnitDefinition, chapter: PathChapterContent): PathUnitDefinition => ({
  chapterKey: chapter.key,
  description: chapter.description,
  key: chapter.key,
  tiles: definition.tiles.map((slot) => convertGrammarSlotToTile(slot, chapter)),
  title: chapter.title,
})

const takeVisibleGrammarUnits = (
  definitions: readonly GrammarPathUnitDefinition[],
  chapterByKey: ReadonlyMap<string, PathChapterContent>,
): PathUnitDefinition[] => {
  const [first, ...rest] = definitions
  const chapter = first ? chapterByKey.get(first.chapterKey) : undefined
  if (!first || !chapter) return []
  return [convertGrammarUnit(first, chapter), ...takeVisibleGrammarUnits(rest, chapterByKey)]
}

export const buildLearningPathUnits = ({ visibleChapters }: { visibleChapters: readonly PathChapterContent[] }): PathUnitDefinition[] => [
  ...LEARNING_PATH_UNITS,
  ...takeVisibleGrammarUnits(GRAMMAR_PATH_UNITS, new Map(visibleChapters.map((chapter) => [chapter.key, chapter]))),
]

export const shouldCompleteTile = ({ activity, tile }: { activity: PathActivityFacts; tile: PathTileDefinition }): boolean => {
  switch (activity.kind) {
  case "reading_submission":
    return tile.kind === "reading"
  case "vocabulary_review":
    return tile.kind === "vocabulary"
      && (activity.answeredCount >= VOCABULARY_TILE_REVIEW_COUNT || activity.remainingCount === 0)
  case "grammar_section_completion":
    return tile.kind === "grammar_section" && tile.sectionKey === activity.sectionKey
  case "grammar_test_submission":
    return tile.kind === "grammar_test" && tile.chapterKey === activity.chapterKey
  }
}

export const shouldAutoCompleteGrammarTile = ({
  completedGrammarKeys,
  tile,
}: {
  completedGrammarKeys: ReadonlySet<string>
  tile: PathTileDefinition
}): boolean => {
  if (tile.kind === "grammar_section") return completedGrammarKeys.has(tile.sectionKey)
  if (tile.kind === "grammar_test") return completedGrammarKeys.has(buildGrammarTestKey(tile.chapterKey))
  return false
}
```

- `LEARNING_PATH_UNITS`（`as const`）は `PathUnitDefinition` に構造で合う（`chapterKey: null`）。`buildLearningPathUnits` の戻りの配列に入れるために型を合わせる
- 関数の上の `/** */` に書くこと：`buildLearningPathUnits` に「準備運動の後ろに、GRAMMAR_PATH_UNITS を本の順に先頭から見て、見える章が続くあいだだけ文法のユニットを足す（途中の章が見えなければ、そこから後ろは出さない。後から公開したときに差し込みにならないため）。visibleChapters は公開した章（ローカルは下書きも）」、`shouldAutoCompleteGrammarTile` に「completedGrammarKeys は完了した節のキーと {章}.test。現在地に来た文法のマスの節・章末テストを先に終えていれば、活動を待たずに埋める」
- `takeVisibleGrammarUnits` は再帰（8 章なので深さは小さい）。`for` と `break` で書いてもよい（lint の規約に合わせる）
- `resolvePathProgress`・`findPathTile`・`findUnitCompletedByTile`・`listCompletedUnits`・`shouldAutoCompleteTile`（単語）は変えない（`units` を引数で受けている）

### `packages/domain/src/index.ts`

`GRAMMAR_PATH_UNITS`、`buildLearningPathUnits`・`shouldAutoCompleteGrammarTile`、型 `GrammarPathTileSlot`・`GrammarPathUnitDefinition`・`PathChapterContent` を名前の順に足す。`LEARNING_PATH_UNITS` の export はそのまま。

### `packages/schema/src/api-schema/learning-path.ts`

```ts
export const pathUnitSchema = z.object({
  chapter_key: z.string().nullable(),
  completed_tile_count: z.number().int(),
  description: z.string(),
  is_completed: z.boolean(),
  key: z.string(),
  order: z.number().int(),
  tiles: z.array(pathTileSchema),
  title: z.string(),
})
```

`pathUnitSchema` の `/** */` に「chapter_key は文法のユニットの章（「文法ガイド」の行き先）。準備運動のユニットは null」を足す。項目を足すだけ（B7）。

### `apps/api/src/lib/learning-path.ts`

```ts
const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

const convertChapterToPathContent = (chapter: GrammarCatalogChapter): PathChapterContent => ({
  description: chapter.description,
  key: chapter.key,
  sections: chapter.sections.map((section) => ({ key: section.key, minutes: section.minutes, title: section.title })),
  test: { key: chapter.test.key, minutes: chapter.test.minutes, title: chapter.test.title },
  title: chapter.title,
})

export const listLearningPathUnits = async (grammarContentRepository: GrammarContentRepository): Promise<PathUnitDefinition[]> => {
  const catalog = await grammarContentRepository.getCatalog()
  return buildLearningPathUnits({
    visibleChapters: catalog.parts.flatMap((part) => part.chapters.map(convertChapterToPathContent)),
  })
}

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

- `GrammarCatalogChapter` は M3-9 の `GrammarContentRepository` が返すカタログの章の型（`@repo/grammar-content` の章）。`getCatalog()` が同期なら `await` を外す（M3-9 の形に合わせる）
- `NO_LOCKED_UNITS` の `/** */` は M2-2 のまま（M5-4 でプランから作る）
- 今の `DEFINED_TILE_KEYS`（`LEARNING_PATH_UNITS` から作る定数）は、見えるユニットが実行時に決まるので `isDefinedPathTileKey(units, tileKey)` に置き換える

### `apps/api/src/service/learning-activity-service.ts`（変える所）

repo の型に足す：

```ts
type LearningActivityRecordRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
  learningPathRepository: LearningPathRepository
  vocabularyRepository: VocabularyRepository
}
```

（M2-9 の `learningRecordRepository`・`streakRescueRepository` はそのまま並べる。`LearningActivityRewardsRepo` にも `grammarContentRepository` を足す）

文法の活動からパスの事実と参照を作る：

```ts
type GrammarPathActivity = {
  activityId: number
  facts: Extract<PathActivityFacts, { kind: "grammar_section_completion" | "grammar_test_submission" }>
}

const findGrammarPathActivity = async (
  activity: LearningActivity,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<GrammarPathActivity | null> => {
  if (activity.kind !== "grammar_section_completion" && activity.kind !== "grammar_test_submission") return null
  const recorded = await repo.grammarProgressRepository.findActivityByClientId(deps.userId, activity.clientActivityId, deps.tx)
  if (!recorded) return null
  if (recorded.kind === "test") {
    return { activityId: recorded.id, facts: { chapterKey: splitGrammarSectionKey(recorded.sectionKey)?.chapterKey ?? "", kind: "grammar_test_submission" } }
  }
  if (recorded.kind === "complete") {
    return { activityId: recorded.id, facts: { kind: "grammar_section_completion", sectionKey: recorded.sectionKey } }
  }
  return null
}

const buildGrammarCompletion = (
  grammarActivity: GrammarPathActivity,
  tile: PathTileDefinition,
  deps: LearningActivityRecordDeps,
): InsertLearningPathCompletionInput | null => {
  if (!shouldCompleteTile({ activity: grammarActivity.facts, tile })) return null
  return {
    completedAt: deps.now,
    grammarActivityId: grammarActivity.activityId,
    readingAttemptId: null,
    tileKey: tile.key,
    tileKind: tile.kind,
    userId: deps.userId,
    vocabularyReviewId: null,
  }
}
```

続けて埋める（今日の分が 0 枚の単語と、先に完了した節・章末テスト）：

```ts
const shouldAutoCompleteCurrentTile = async (
  tile: PathTileDefinition,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<boolean> => {
  if (tile.kind === "vocabulary") {
    return shouldAutoCompleteTile({ tile, vocabularyRemainingCount: await countVocabularyRemaining(repo, deps) })
  }
  if (tile.kind !== "grammar_section" && tile.kind !== "grammar_test") return false
  const progressList = await repo.grammarProgressRepository.findProgressList(deps.userId, { tx: deps.tx })
  const completedGrammarKeys = new Set(progressList.filter((row) => row.completedAt !== null).map((row) => row.sectionKey))
  return shouldAutoCompleteGrammarTile({ completedGrammarKeys, tile })
}

const completeFollowingTiles = async (
  completions: readonly LearningPathCompletion[],
  units: readonly PathUnitDefinition[],
  remaining: number,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<LearningPathCompletion[]> => {
  const tile = resolveLearningPathProgress({ completions, units }).currentTile
  if (!tile || remaining === 0) return []
  if (!(await shouldAutoCompleteCurrentTile(tile, repo, deps))) return []
  const [completed] = await repo.learningPathRepository.insertCompletions(
    [{ completedAt: deps.now, grammarActivityId: null, readingAttemptId: null, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId, vocabularyReviewId: null }],
    deps.tx,
  )
  if (!completed) return []
  return [completed, ...(await completeFollowingTiles([...completions, completed], units, remaining - 1, repo, deps))]
}
```

`recordLearningActivity` のパスの部分（D34 (2) の #172 の形を、文法のマスと続けて埋める処理に広げる。M2-9 の救済はこの後に動く）：

```ts
const recordPathTiles = async (
  activity: LearningActivity,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<LearningPathCompletion[]> => {
  const units = await listLearningPathUnits(repo.grammarContentRepository)
  const tileCount = units.reduce((sum, unit) => sum + unit.tiles.length, 0)
  const completions = await repo.learningPathRepository.findCompletions(deps.userId, { tx: deps.tx })
  const caughtUp = await completeFollowingTiles(completions, units, tileCount, repo, deps)
  const beforeActivity = [...completions, ...caughtUp]
  const progress = resolveLearningPathProgress({ completions: beforeActivity, units })
  if (!progress.currentTile) return caughtUp

  const grammarActivity = await findGrammarPathActivity(activity, repo, deps)
  const input = grammarActivity
    ? buildGrammarCompletion(grammarActivity, progress.currentTile, deps)
    : await buildActivityCompletion(activity, { startedAt: progress.currentTileStartedAt, tile: progress.currentTile }, repo, deps)
  if (!input) return caughtUp

  const [completed] = await repo.learningPathRepository.insertCompletions([input], deps.tx)
  if (!completed) return caughtUp
  return [...caughtUp, completed, ...(await completeFollowingTiles([...beforeActivity, completed], units, tileCount, repo, deps))]
}
```

- #172 が D34 (2) で入れた「どの活動のときにも単語の 0 枚のマスを埋める」処理（`completeEmptyVocabularyTile` を活動の前後で呼ぶ形など）を、上の `completeFollowingTiles` に置き換える（単語の判定は #172 の `shouldAutoCompleteTile` のまま、文法の判定を足し、1 マスで止めずに続ける）。#172 の最終の関数名・順番が上と違えば、#172 の形に文法の判定を足すだけにする
- `buildActivityCompletion`（M2-2）は読解・単語のまま。`grammar_answer` と文法の活動は null を返す（M3-2 で足した分岐）。`insertCompletions` の入力に `grammarActivityId: null` を足す
- `RecordedLearningActivity.completedTiles` は埋めた順（活動の前に続けて埋めたマス・活動のマス・続けて埋めたマス）。M2-8 のイベント（`path_tile_completed` の `activity`）は、`grammarActivityId` があれば `grammar_section_completion` / `grammar_test_submission`、無ければ M2-2 のまま（読解・単語・`auto`）。M2-8 の `activity` の値に文法の 2 つを足す（M2-8 が入っていれば）
- 章のキーは M3-1 の domain の `splitGrammarSectionKey`（`{章}.test` も `{ chapterKey, name: "test" }` に分ける）で取る。`kind = 'test'` の行の `section_key` カラムは M3-10 が `buildGrammarTestKey` で作るので、分けられないことは無い
- `recordPathTiles` の上の `/** */` に「活動の前後で、現在地がもう終わっているマス（今日の分が 0 枚の単語・先に完了した節と章末テスト）のあいだ続けて埋める。文法のマスは現在地のときだけ活動で埋める（未到達のうちに埋めると現在地が先へ飛ぶ）」を書く。`completeFollowingTiles` の上に「remaining（全部のマスの数）で止める」

報酬の参照：

```ts
type ActivityReference = { grammarActivityId: number } | { readingAttemptId: number } | { vocabularyReviewId: number }

const isCompletedByActivity = (completion: LearningPathCompletion, reference: ActivityReference): boolean => {
  if ("grammarActivityId" in reference) return completion.grammarActivityId === reference.grammarActivityId
  if ("readingAttemptId" in reference) return completion.readingAttemptId === reference.readingAttemptId
  return completion.vocabularyReviewId === reference.vocabularyReviewId
}
```

- 報酬の「その活動で埋まったマス」（#172 が D34 (3) で `completedTiles` の配列にした引き方）は、`LEARNING_PATH_UNITS` の代わりに `listLearningPathUnits(repo.grammarContentRepository)` のユニットで `findPathTile` と `resolveLearningPathProgress` を呼ぶ。文法の活動は `grammar_activity_id` で活動のマスを引く
- M3-2 の `ActivityReference` に `grammarActivityId` を足してあれば、`isCompletedByActivity` の分岐を上の形にそろえるだけ

### `apps/api/src/service/learning-path-service.ts`

```ts
export const getLearningPath = async (
  userId: number,
  repo: { grammarContentRepository: GrammarContentRepository; learningPathRepository: LearningPathRepository },
): Promise<Result<LearningPathView>> => {
  const [units, completions] = await Promise.all([
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(userId, { fromPrimary: true }),
  ])
  return ok({
    passageIdByTileKey: new Map(completions.map((completion) => [completion.tileKey, completion.passageId])),
    pendingCelebrationTileKeys: completions
      .filter((completion) => completion.celebratedAt === null && isDefinedPathTileKey(units, completion.tileKey))
      .map((completion) => completion.tileKey),
    progress: resolveLearningPathProgress({ completions, units }),
  })
}
```

演出待ちは「今見えるユニットにあるキー」だけ。`fromPrimary` の理由の説明（#172 の位置のまま）は動かさない。

### `apps/api/src/service/learning-record-service.ts`・`admin-user-service.ts`

- `getUserStats` の repo に `grammarContentRepository` を足し、`listCompletedUnits({ progress: resolveLearningPathProgress({ completions: pathCompletions, units: await listLearningPathUnits(repo.grammarContentRepository) }) })` で数える（ほかの読み出しと `Promise.all` で並べる）
- `admin-user-service.ts` の `getAdminUser` が `getUserStats` に渡す repo にも `grammarContentRepository` を足す（admin のユーザーの詳細の Controller の constructor と `index.ts` の DI）

### `apps/api/src/repository/drizzle/learning-path-repository.ts`

- `insertCompletions` の `values` に `grammarActivityId` を足す（一意の索引 `learning_path_completions_grammar_activity_id_key` にぶつかった行も、#172 の `onConflictDoNothing()` は対象の索引を指定していないので入れない）
- `findCompletions` の `select` に `grammarActivityId` を足す

### `apps/api/src/controller/path/mapper.ts`

```ts
  units: view.progress.units.map((unitProgress, index) => ({
    chapter_key: unitProgress.unit.chapterKey,
    completed_tile_count: unitProgress.tiles.filter((tile) => tile.completedAt !== null).length,
    description: unitProgress.unit.description,
    is_completed: unitProgress.isCompleted,
    key: unitProgress.unit.key,
    order: index + 1,
    tiles: unitProgress.tiles.map((tileProgress) => convertTileToResponse(tileProgress, view.passageIdByTileKey)),
    title: unitProgress.unit.title,
  })),
```

（`tiles` の変換は #172 のまま。文法のマスの `target` は #172 の `convertTileTargetToResponse` に分岐がある）

### Controller と `apps/api/src/index.ts`

| Controller | 足す Repository |
| --- | --- |
| `path/get.ts` | `GrammarContentRepository` |
| `attempt/submit.ts`・`attempt/detail.ts`・`vocabulary/review.ts` | `GrammarContentRepository`・`GrammarProgressRepository`（`recordLearningActivity` と報酬） |
| `grammar-progress/answer.ts`・`complete.ts`（M3-2）・章末テスト（M3-10） | `GrammarContentRepository`・`GrammarProgressRepository` はもうある。`recordLearningActivity` と報酬の repo に入れるだけ |
| `user/stats.ts`・admin のユーザーの詳細 | `GrammarContentRepository`（`getUserStats`） |

constructor の引数は名前の順。`index.ts` は M3-9 で作った `grammarContentRepository` を渡す。

### web（`apps/web`。A がレビュー）

`PathUnitHeader.tsx`（M2-5）の見出しの帯に、`unit.chapter_key` があるときだけ「文法ガイド」を足す。

```tsx
{unit.chapter_key && (
  <Link className={buildButtonClassName({ size: "sm", variant: "secondary" })} href={`/grammar/${unit.chapter_key}`}>
    文法ガイド
  </Link>
)}
```

- ボタンの見た目は `components/ui/` の部品（M1-3）。`Link` にボタンの見た目を付ける書き方は M1-3 の部品の使い方（`buildButtonClassName` か、リンクを受ける `Button` の形）に合わせる
- 全部完了のときの文言（M2-5 の「次のユニットは文法の章ができたら出ます」）を「次の章が公開されたらユニットが増えます」に変える（準備運動だけのときも、文法のユニットを全部終えたときも同じ文言）
- `resolveTileHref` の文法の分岐（`/grammar/{章}/{節の名前}`・`/grammar/{章}/test`）は M2-5 にある。M3 の URL と同じことをテストで確かめる（M2-5 の `path-labels.test.ts` にもうあれば足さない）

## 動作確認

### テスト

#### `packages/domain/test/rules/learning-path.test.ts`（足す）

**定義の並びのテスト（D34 (1)）**：#172 が入れた「定義の並び（ユニットのキーとマスのキー）の期待値」のテストを、`[...LEARNING_PATH_UNITS, ...GRAMMAR_PATH_UNITS]` の並びの期待値に広げる。手順は、期待値の準備運動の行の **後ろに** 8 章の行を足すだけで、**既存の行（準備運動）は変えない**。期待値の既存の行を変えないと通らない変更（並べ替え・削除・差し込み）は、このテストで落ちる。#172 にまだこのテストが無ければ、#172 の入れる形（下の形）で書く。

```ts
const listPathKeys = (): { key: string; tiles: string[] }[] => [
  ...LEARNING_PATH_UNITS.map((unit) => ({ key: unit.key, tiles: unit.tiles.map((tile) => tile.key) })),
  ...GRAMMAR_PATH_UNITS.map((unit) => ({ key: unit.chapterKey, tiles: unit.tiles.map((tile) => tile.key) })),
]

describe("学習パスの定義", () => {
  describe("正常系", () => {
    it("定義は後ろに足すだけ（並べ替え・削除・差し込みをしない）", () => {
      expect(listPathKeys()).toEqual([
        { key: "warmup", tiles: ["warmup.reading-1", "warmup.vocabulary-1", "warmup.reading-2", "warmup.vocabulary-2", "warmup.reading-3"] },
        {
          key: "sentence-core",
          tiles: [
            "sentence-core.subject-verb",
            "sentence-core.three-patterns",
            "sentence-core.vocabulary-1",
            "sentence-core.strip-modifiers",
            "sentence-core.reading-1",
            "sentence-core.practice",
            "sentence-core.test",
          ],
        },
        { key: "noun-phrases", tiles: ["noun-phrases.noun-groups", "noun-phrases.a-and-the", "noun-phrases.vocabulary-1", "noun-phrases.plural-and-uncountable", "noun-phrases.reading-1", "noun-phrases.practice", "noun-phrases.test"] },
      ])
    })
  })
})
```

（期待値は 8 章ぶん全部を書く。上は 2 章まで）

```ts
const buildChapterContent = (definition: GrammarPathUnitDefinition): PathChapterContent => ({
  description: `${definition.chapterKey} の説明`,
  key: definition.chapterKey,
  sections: definition.tiles
    .filter((slot) => slot.kind === "grammar_section")
    .map((slot) => ({ key: slot.key, minutes: 9, title: slot.key })),
  test: { key: `${definition.chapterKey}.test`, minutes: 10, title: `${definition.chapterKey} のテスト` },
  title: definition.chapterKey,
})

describe("buildLearningPathUnits", () => {
  describe("正常系", () => {
    it("見える章が無ければ準備運動のユニットだけ", () => {
      expect(buildLearningPathUnits({ visibleChapters: [] })).toEqual([...LEARNING_PATH_UNITS])
    })

    it("準備運動の後ろに、見える章のユニットを本の順に足し、文法のマスに名前と分を入れる", () => {
      const units = buildLearningPathUnits({
        visibleChapters: [buildChapterContent(GRAMMAR_PATH_UNITS[1]), buildChapterContent(GRAMMAR_PATH_UNITS[0])],
      })
      expect(units.map((unit) => unit.key)).toEqual(["warmup", "sentence-core", "noun-phrases"])
      expect(units[1].tiles[0]).toEqual({
        key: "sentence-core.subject-verb",
        kind: "grammar_section",
        minutes: 9,
        sectionKey: "sentence-core.subject-verb",
        title: "sentence-core.subject-verb",
      })
      expect(units[1].tiles[6]).toMatchObject({ chapterKey: "sentence-core", kind: "grammar_test", minutes: 10 })
    })

    it("途中の章が見えなければ、そこから後ろは見えても出さない", () => {
      const units = buildLearningPathUnits({
        visibleChapters: [GRAMMAR_PATH_UNITS[0], GRAMMAR_PATH_UNITS[1], GRAMMAR_PATH_UNITS[3]].map(buildChapterContent),
      })
      expect(units.map((unit) => unit.key)).toEqual(["warmup", "sentence-core", "noun-phrases"])
    })

    it("第 1 章が見えなければ文法のユニットは出ない", () => {
      expect(buildLearningPathUnits({ visibleChapters: [buildChapterContent(GRAMMAR_PATH_UNITS[1])] })).toEqual([...LEARNING_PATH_UNITS])
    })
  })

  describe("異常系", () => {
    it("定義の節が章の中身に無ければ throw", () => {
      const chapter = { ...buildChapterContent(GRAMMAR_PATH_UNITS[0]), sections: [] }
      expect(() => buildLearningPathUnits({ visibleChapters: [chapter] })).toThrow()
    })
  })
})
```

ほかに書くテスト：

| 対象 | ケース |
| --- | --- |
| `GRAMMAR_PATH_UNITS` | 全部のマスのキーが一意（準備運動と合わせて）、マスのキーがユニットのキー（章のキー）と `.` で始まる（#172 のテストを広げる）、各ユニットが 7 マスで最後が章末テスト、節の名前に `reading-N`・`vocabulary-N`・`test` を使っていない |
| `shouldCompleteTile` | 節の完了と同じ節のマス（真）・別の節（偽）・章末テストのマス（偽）、章末テストの採点と同じ章（真）・別の章（偽）、読解・単語は #172 のまま |
| `shouldAutoCompleteGrammarTile` | 完了した節・完了した章末テスト（`{章}.test`）で真、まだの節・読解・単語で偽 |
| `resolvePathProgress`（準備運動 + 文法のユニット） | 何も埋まっていない → 現在地 `warmup.reading-1`、文法のユニットは全部 `upcoming`。準備運動を全部埋めた → 現在地 `sentence-core.subject-verb`、準備運動のユニットは `isCompleted`。準備運動の 2 マスを埋めた → 現在地 `warmup.reading-2`。どの場合も `stranded` が 0 |

#### `apps/api/test/lib/learning-path-grammar.test.ts`（新規）

`loadGrammarCatalog()` のカタログ（下書きも含める）と、テスト用に章の `status` を変えたカタログで、`PackageGrammarContentRepository` を作って確かめる。

| ケース | 確かめること |
| --- | --- |
| 定義 → カタログ | `GRAMMAR_PATH_UNITS` の文法のキー（節・章末テスト）がすべてカタログにある |
| カタログ → 定義 | カタログの全部の章が `GRAMMAR_PATH_UNITS` にあり、全部の節と章末テストが文法のマスにちょうど 1 回ずつ出る |
| 一意 | `listLearningPathUnits` が組んだユニットの全部のマスのキーが一意 |
| 見える章：0 章 | 下書きを出さない設定で、全部の章が下書き → 準備運動のユニットだけ |
| 見える章：1 章 | 第 1 章だけ公開 → 準備運動 + 第 1 章 |
| 見える章：第 3 章だけ下書き | 第 1・2・4〜8 章が公開 → 準備運動 + 第 1・2 章 |
| 見える章：全部 | 下書きを出す設定 → 準備運動 + 8 章 |

教材の PR（章の公開・第 2 部の章）でもこのテストが走り、パスの定義の足し忘れを止める。

#### `apps/api/test/service/learning-activity-service/recordLearningActivity.test.ts`（足す）

Repository は mock、カタログはテスト用（M3-9 のテスト用のカタログに `sentence-core` と `noun-phrases` の 2 章）。

| ケース | 結果 |
| --- | --- |
| 準備運動を全部埋め、現在地 `sentence-core.subject-verb` で、その節の完了 | `grammarActivityId` 付きで 1 マス |
| 現在地が準備運動のマスで、`sentence-core.subject-verb` の完了（未到達） | 埋めない |
| 現在地の節の完了の後、次の節が先に完了済み、その次が単語のマスで今日の分 0 枚 | 3 マス（活動の 1 つ + 続けて 2 つ。後の 2 つは `grammarActivityId` が null） |
| 現在地が先に完了した節で、読解の提出（現在地の次は単語のマスで今日の分あり） | 活動の前にその節のマスを埋める。読解は現在地（単語のマス）に合わないので埋めない |
| 現在地が先に完了した節で、文法の答え（`grammar_answer`） | 活動の前にその節のマスを埋める |
| 章末テストの採点（`grammar_test_submission`）で、現在地の章末テストのマス | 1 マス、ユニットの最後 |
| 同じマスを別の活動が同時に埋めた（`insertCompletions` が空） | 続けて埋めない |

#### そのほか

| ファイル | ケース |
| --- | --- |
| `getLearningActivityRewards.test.ts` | 節の完了で埋めたマスが `completed_tiles` に入る、続けて埋めたマスも順に入る、ユニットの最後（章末テスト）で `is_unit_completed` と `unit_completed` の XP |
| `learning-path-service/getLearningPath.test.ts` | 準備運動の後ろに見える章のユニット・`chapter_key`、公開した章が無ければ準備運動だけ、見えないユニットのマスは演出待ちに入れない |
| `learning-record-service/getUserStats.test.ts` | 準備運動を全部終えた人のユニットの完了の XP（20）が、文法のユニットを足しても変わらない |
| `test/controller/path/get.test.ts` | `units[].chapter_key`、新しいユーザーの `current_tile_key` が `warmup.reading-1`、準備運動を全部埋めたユーザーの `current_tile_key` が `sentence-core.subject-verb` |
| `test/controller/grammar-progress/complete.test.ts` | 現在地の節の完了で `rewards.path.completed_tiles` に入る、`GET /api/path` の演出待ちに入る |
| web の `path-labels.test.ts` | 文法のマスの行き先 |

### コマンド

```bash
pnpm --filter @repo/domain test
pnpm --filter @repo/domain build && pnpm --filter @repo/api-schema build
pnpm --filter api test test/lib/learning-path-grammar test/service/learning-activity-service test/service/learning-path-service test/service/learning-record-service test/controller/path test/controller/grammar-progress
pnpm --filter web test
pnpm typecheck
```

### D3 のシナリオ

ローカル（下書きが見える）。alice（Free）・bob（Pro）を使い、データは下の SQL か seed のやり直しで作る。

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 新しいユーザー | `pnpm --filter api db:seed` をやり直した bob（パスの記録なし） | `/` を開く | ユニット 1「準備運動」の 1 マス目（読解）が現在地にルミ。その下にユニット 2「文の骨組みを見つける」〜ユニット 9 が未到達（灰色）で並ぶ。ユニット 2 以降の見出しに「文法ガイド」→ `/grammar/sentence-core` |
| 準備運動の途中 | alice で準備運動の 1・2 マス目（読解 1 問・単語 10 枚）を埋めた状態 | `/` を開く | 準備運動の 2 マスが黄緑、現在地は 3 マス目（`warmup.reading-2`）。文法のユニットは未到達。取り残しは無い |
| 準備運動を全部終えた | alice の `learning_path_completions` に準備運動の 5 つのキーを入れる（SQL）。`GET /api/user/stats` の `xp.total` を控える | `/` を開き、`GET /api/user/stats` | 準備運動のユニットは完了（黄緑・見出しの帯 100%）のまま。現在地はユニット 2 の 1 マス目（文法 1-1）。`xp.total` は控えた値と同じ（ユニットの完了の 20 が残る）。ジャンプの演出は出ない |
| 正常（節でマスを進める） | 上の alice | 1-1 の確認問題を解き、解き直して「この節を完了する」→「ボードに戻る」 | 完了の区画に「マスを 1 つ進めました」。ホームでルミが 1-1 から 1-2 へ跳ぶ |
| 先に学んだ節 | bob で準備運動の途中に、棚から 1-1 を完了しておく（未到達なのでマスは埋まらない）。その後、準備運動の最後のマスを読解で埋める | ホームへ | 準備運動の最後のマスと、先に完了していた 1-1 のマスが続けて黄緑になり、ルミは最後のマス（1-1）だけ跳ぶ（M2-6）。現在地は 1-2 |
| 境界（全部完了） | alice の `learning_path_completions` に準備運動と 8 ユニットの全部のキーを入れる（SQL） | `/` | 全部黄緑。「次の章が公開されたらユニットが増えます」 |
| 本番の見え方（公開した章が 0） | api を `GRAMMAR_SHOW_DRAFTS=false` で起動（全部の章が下書き） | `/` | 準備運動のユニット 5 マスだけ（M2 と同じ）。「文法ガイド」が出ない |
| 本番の見え方（先頭から続く分だけ） | 手元で第 1・2・4 章だけ `status: published` にし、api を `GRAMMAR_SHOW_DRAFTS=false` で起動 | `/` | 準備運動 + 第 1・2 章のユニット。第 4 章は出ない |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id IN (<alice>, <bob>); DELETE FROM grammar_activities WHERE user_id IN (...); DELETE FROM grammar_section_progress WHERE user_id IN (...);`、または `pnpm --filter api db:seed` のやり直し。手元で変えた `status` は戻す（コミットしない）。

## 完了条件

ロードマップの M3-7 の完了条件「既存のユーザーの完了済みのマスが残り、差し込んだマスが『取り残し』として出る」「新しいユーザーは文法 1-1 から始まる」は、D34 (1)・D35（準備運動のユニットを残し、文法のユニットを後ろに足す。差し込まない）で次の ★ に置き換わる。新しいユーザーは準備運動の 1 マス目から始まり、準備運動の後に文法 1-1 へ進む。

| 完了条件 | 確かめ方 |
| --- | --- |
| ★ 準備運動のユニットと完了済みのマス・ユニットの完了の XP が変わらない | `getUserStats.test.ts`・domain の `resolvePathProgress` のテスト・D3 の「準備運動を全部終えた」 |
| ★ 文法のユニットは準備運動の後ろに足される（準備運動を終えた人の現在地が文法 1-1） | domain のテスト・`path/get.test.ts`・D3 の「新しいユーザー」「準備運動を全部終えた」 |
| ★ 定義は後ろに足すだけ（`[...LEARNING_PATH_UNITS, ...GRAMMAR_PATH_UNITS]` の並びの期待値のテストで、既存の行を変えていない） | `packages/domain/test/rules/learning-path.test.ts` の「定義は後ろに足すだけ」 |
| ★ 見える章は本の順で先頭から続く分だけ（0 章・1 章・第 3 章だけ下書き・全部） | `test/lib/learning-path-grammar.test.ts` と D3 の「本番の見え方」 |
| ★ カタログと `GRAMMAR_PATH_UNITS` の整合（全部の節・章末テストがちょうど 1 回、キーが一意） | `test/lib/learning-path-grammar.test.ts` |
| ★ 文法の節の完了・章末テストの採点で現在地のマスが埋まり、未到達は埋まらない。先に完了した節は現在地に来たときに続けて埋まる | `recordLearningActivity.test.ts` |
| ★ 同じ完了で 2 回演出待ちにならない（E4） | `complete.test.ts` の 2 回送るテストと一意の索引 |
| ★ mobile の型チェックが通る（`chapter_key` は足すだけ。B7） | `pnpm typecheck` |
| ★ web の「文法ガイド」と全部完了の文言（D1・D2 の 1280px と 375px のスクリーンショット） | D3 の「新しいユーザー」「境界（全部完了）」 |

## 次の step での利用

- **M3-C1〜C8（章の公開）**：第 1 章から順に公開すると、その章のユニットが本番のボードに出る（先頭から続く分だけなので、順番を飛ばした章は出ない）。整合のテストが章の公開の PR でも走る
- **第 2 部以降の章**：教材の PR で `GRAMMAR_PATH_UNITS` の後ろに章のユニットを足し、並びの期待値のテストの最後に行を足す（キーは `{章のキー}.reading-1`・`{章のキー}.vocabulary-1`）
- **M5-4（Pro の鍵）**：`resolveLearningPathProgress` の `NO_LOCKED_UNITS` を、プランと章の `required_plan` から作る鍵のユニットに替える。鍵のマスは現在地にならないので、Free の人が鍵の章の節を解いても（解く前に 403）埋まらない
- **M4-1**：文法のユニットの読解のマスの `target.passage_id` に、おすすめの問題を入れる（#172 のまま）
- **M6-4**：パスの見通し（残りのマスの所要時間）に、文法のマスの `minutes`（カタログの値）を使う
