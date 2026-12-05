# step7b: 文法の活動でマスを埋める（M3-7b）

M3-7a で、`GET /api/path` は教材のカタログから文法の章のユニットを返すようになったが、どの活動でもマスはまだ埋まらない。この step で、**節の完了（M3-2）と章末テストの採点（M3-10）で、現在地が同じ節・章のマスなら埋める**。埋めたマスは `learning_path_completions` テーブルに入り（`grammar_activity_id` カラムに活動の ID）、ホームに戻るとルミが跳び（M2-6）、節の完了の区画と章末テストの結果に「マスを 1 つ進めました」と「ボードに戻る」が出る（M3-5・M3-6 は `rewards.path.completed_tiles` を見て出し分ける形で作ってある）。

棚（`/grammar`）からは順番に関係なく節を読み、確認問題も解けるので（O16 のオーナーの回答）、現在地より先の節を先に終えている人がいる。そうした節・章末テストのマスは、そのマスが現在地に来た後の文法の活動（節の完了・章末テストの採点）で、同じ時刻に続けて埋める（D70）。**確認問題の答え・読解の提出・単語帳の答えではボードを動かさない**（D69 (4)）。

**migration を作らない**（`grammar_activity_id` カラムと一意の索引は M3-2 の migration で入る）。web は変えない。

## 目次

- [対象 API・ファイル](#対象-apiファイル)
- [依存](#依存)
- [リクエスト / レスポンス](#リクエスト--レスポンス)
  - [節の完了の rewards.path](#節の完了の-rewardspath)
  - [章末テストの採点の rewards](#章末テストの採点の-rewards)
  - [エラー](#エラー)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [マスを埋める規則](#マスを埋める規則)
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
| `POST /api/grammar-progress/sections/:section_key/complete`（M3-2） | 現在地がその節のマスなら埋め、続けて棚で先に終えていたマスも埋める。`rewards.path.completed_tiles` に埋めたマス、ユニットが終われば `rewards.xp.breakdown` に `unit_completed` | 必須 |
| `POST /api/grammar-progress/tests/:chapter_key`（M3-10） | 同上（章末テストのマス。ユニットの最後） | 必須 |
| `GET /api/path` | 埋めたマスが `completed`、演出待ち（`pending_celebration_tile_keys`）に入る（M3-7a の形のまま） | 必須 |
| `GET /api/user/stats` | ユニットを終えると `xp` に 20（M3-7a の数え方のまま） | 必須 |
| `POST /api/grammar-progress/sections/:section_key/answers`（M3-2）・読解の提出・単語帳の答え | 変えない（マスを埋めない。`rewards.path.completed_tiles` は空のまま） | 必須 |

### 変えるファイル

| ファイル | 内容 |
| --- | --- |
| `packages/domain/src/types/learning-path.ts` | `PathActivityFacts`（文法の 2 つ） |
| `packages/domain/src/rules/learning-path.ts` | `shouldCompleteTile`・`shouldAutoCompleteGrammarTile` |
| `packages/domain/src/index.ts` | 上の export |
| `packages/domain/test/rules/learning-path.test.ts` | 2 つの規則のテスト |
| `apps/api/src/repository/drizzle/learning-path-repository.ts` | `insertCompletions` が `grammarActivityId` を書く（読み出しの型は M3-2 で入っている） |
| `apps/api/src/service/learning-activity-service.ts` | `recordGrammarPathActivity`・`getGrammarPathActivityRewards` と、その中で使うマスを埋める処理・埋めたマスを引く処理 |
| `apps/api/src/service/grammar-progress-service.ts`（M3-2）・`grammar-test-service.ts`（M3-10） | 節の完了と章末テストの採点のトランザクションで `recordGrammarPathActivity` を呼ぶ |
| `apps/api/src/controller/grammar-progress/complete.ts`・章末テストの Controller（M3-10） | 報酬を `getGrammarPathActivityRewards` で求める。constructor に `LearningPathRepository` |
| `apps/api/src/index.ts` | 上の DI |
| `apps/api/test/**` | 下の [テスト](#テスト) |

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M3-7a（step7a） | `listLearningPathUnits`・`resolveLearningPathProgress({ completions, units })`、マスの `sectionKey`・`chapterKey` | 前提 |
| M3-2（step2） | `grammar_activities`・`grammar_section_progress` テーブル、`learning_path_completions` テーブルの `grammar_activity_id` カラムと一意の索引、`GrammarProgressRepository`（`findActivityByClientId`・`findProgressList`）、`LearningPathCompletion.grammarActivityId`、`LearningActivity` の `grammar_section_completion`、`findGrammarActivityFacts`（`activityId`・`createdAt`）、`completeGrammarSection` | 前提。**`insertActivity` が `created_at` カラムにアプリの now（`deps.now`）を入れること**（埋めたマスの `completed_at` と同じ時刻で引くため。M3-2 の設計書で決める） |
| M3-10（step10） | `LearningActivity` の `grammar_test_submission`、章末テストの活動（`kind = 'test'`・`section_key` が `{章のキー}.test`）、`grammar_section_progress` テーブルの `{章のキー}.test` の行、採点のサービスと Controller | 前提 |
| M2-2r（learning-path の step2r） | `recordLearningActivity(activity, deps)`（パスを埋めない共通の処理）、`getLearningActivityRewards`（`path.completedTiles` は空）、`findUnitCompletedByTile` | 前提。文法の活動のときだけ、パスの処理を前に付ける |
| M2-9（救済） | `recordLearningActivity` の救済（repo を受ける） | 入っていれば、`recordGrammarPathActivity` がパスの後に呼ぶ |

## リクエスト / レスポンス

リクエストは M3-2・M3-10 のまま。

### 節の完了の rewards.path

現在地が `passive-voice.basics` で、その節を完了した：

```json
{
  "is_first_completion": true,
  "rewards": {
    "path": {
      "completed_tiles": [
        { "is_unit_completed": false, "key": "passive-voice.basics", "title": "受動態の基本 ── 「誰がするか」を書かない文", "unit_title": "受動態" }
      ]
    },
    "streak": { "current": 2, "is_first_of_day": true },
    "xp": {
      "breakdown": [
        { "amount": 5, "count": 1, "kind": "grammar_section_completed" },
        { "amount": 6, "count": 3, "kind": "grammar_section_correct_answers" }
      ],
      "earned": 11
    }
  }
}
```

棚で先に `passive-voice.tenses-and-modals` を終えていた人が、現在地の `passive-voice.basics` を完了した：

```json
{
  "path": {
    "completed_tiles": [
      { "is_unit_completed": false, "key": "passive-voice.basics", "title": "受動態の基本 ── 「誰がするか」を書かない文", "unit_title": "受動態" },
      { "is_unit_completed": false, "key": "passive-voice.tenses-and-modals", "title": "時制と助動詞の付いた受動態", "unit_title": "受動態" }
    ]
  }
}
```

| 状況 | `completed_tiles` |
| --- | --- |
| 現在地がその節のマス | その節のマス（続けて埋めたマスがあれば、その後ろに順に） |
| その節のマスがまだ未到達（棚で先に終えた） | `[]`（マスは埋まらない。そのマスが現在地に来た後の文法の活動で埋まる） |
| 現在地が棚で先に終えていた節のマスで、別の節を完了した | 活動の前に続けて埋めたマス（と、活動の節のマスが続いて現在地になれば、そのマス） |
| 完了済みの節をもう一度完了した（復習） | その節のマスが現在地なら埋まる。もう埋まっていれば `[]` |
| 同じ `client_activity_id` の再送 | 1 回目と同じ（記録から求める） |

### 章末テストの採点の rewards

現在地が `passive-voice.test`（ユニットの最後）で、採点した（正誤は問わない）：

```json
{
  "rewards": {
    "path": {
      "completed_tiles": [
        { "is_unit_completed": true, "key": "passive-voice.test", "title": "章末テスト：受動態", "unit_title": "受動態" }
      ]
    },
    "xp": {
      "breakdown": [
        { "amount": 10, "count": 1, "kind": "grammar_test_completed" },
        { "amount": 14, "count": 7, "kind": "grammar_test_correct_answers" },
        { "amount": 20, "count": 1, "kind": "unit_completed" }
      ],
      "earned": 44
    }
  }
}
```

- `is_unit_completed` は、その活動でユニットの全部のマスが埋まったとき、そのユニットの最後に埋めたマスだけが true（M2-2 の決まり。D34 (3)）
- `unit_completed` は終えたユニットごとに 1 つ、XP の内訳の最後に入る

### エラー

M3-2・M3-10 のまま（400・401・404・409）。マスを埋められなくてもエラーにしない（埋まらないだけ）。

## 処理フロー

```mermaid
sequenceDiagram
    participant C as Client
    participant Ctrl as GrammarSectionCompleteController
    participant S as completeGrammarSection（M3-2）
    participant A as recordGrammarPathActivity
    participant G as GrammarProgressRepository（tx）
    participant P as LearningPathRepository（tx）
    participant D as domain
    participant R as getGrammarPathActivityRewards

    C->>Ctrl: POST .../sections/:key/complete
    Ctrl->>S: completeGrammarSection
    S->>G: BEGIN・lockUser・insertActivity（complete）・markCompleted
    S->>A: recordGrammarPathActivity（tx の中）
    A->>A: listLearningPathUnits（カタログ）
    A->>P: findCompletions（tx）
    A->>G: findProgressList（tx。先に終えた節・章末テスト）・findActivityByClientId（tx）
    loop 現在地が活動のマスか、先に終えたマスのあいだ（マスの数まで）
        A->>D: resolvePathProgress（現在地）
        A->>D: shouldCompleteTile / shouldAutoCompleteGrammarTile
        A->>P: insertCompletions（活動のマスは grammar_activity_id、続けて埋めたマスは NULL）
    end
    A->>A: recordLearningActivity（共通。救済は M2-9）
    S->>G: COMMIT
    Ctrl->>R: getGrammarPathActivityRewards
    R->>R: getLearningActivityRewards（XP・連続日数）
    R->>P: findCompletions（primary）
    R->>D: 活動のマスと同じ時刻に続けて埋めたマス・ユニットの完了
    R-->>Ctrl: rewards（path・unit_completed）
    Ctrl-->>C: 200
```

### 処理の流れ

1. 節の完了（`completeGrammarSection`）と章末テストの採点は、M3-2・M3-10 のまま活動を保存し、同じトランザクションの中で `recordGrammarPathActivity(activity, repo, deps)` を呼ぶ（M3-2・M3-10 の `recordLearningActivity` の呼び出しを置き換える）
2. `recordGrammarPathActivity` は、ユニット（`listLearningPathUnits`）・埋まったマス（`findCompletions`、tx）・先に終えた節と章末テストのキー（`findProgressList` の `completed_at` が NULL でない行、tx）・活動の行（`findActivityByClientId`、tx）を読む
3. 活動の行から、パスの事実を作る（`complete` → `{ kind: "grammar_section_completion", sectionKey }`、`test` → `{ chapterKey, kind: "grammar_test_submission" }`。章のキーは `{章のキー}.test` を `splitGrammarSectionKey` で分ける）
4. 現在地を求め、`shouldCompleteTile` で活動の節・章のマスなら、`grammar_activity_id` に活動の ID を入れて埋める。違えば `shouldAutoCompleteGrammarTile` で先に終えていたマスなら、`grammar_activity_id` を NULL にして埋める。どちらでもなければ止める
5. 4 を、現在地が無くなるか、マスの数に達するまで繰り返す。埋めたマスはどれも `completed_at` = `deps.now`。`insertCompletions` が行を返さなければ（同じマスを別の活動が同時に埋めた）止める
6. 続けて `recordLearningActivity`（共通の処理。M2-9 の救済）を呼び、埋めたマスを `completedTiles` に入れて返す
7. 報酬は `getGrammarPathActivityRewards` が、`getLearningActivityRewards`（XP・連続日数）に、埋めたマスとユニットの完了の XP を足して返す。埋めたマスは、`grammar_activity_id` がその活動のマスと、同じ `completed_at`（活動のマスが無ければ活動の `created_at`）で `grammar_activity_id` が NULL のマスを、ユニットとマスの順に並べる
8. 確認問題の答え（`answerGrammarExercise`）・読解の提出・単語帳の答えは今のまま `recordLearningActivity` だけを呼び、マスを埋めない

## マスを埋める規則

```mermaid
flowchart TD
    start["現在地のマス"] --> none{"現在地がある"}
    none -- いいえ --> stop["止める"]
    none -- はい --> match{"活動の節・章のマスか<br/>（shouldCompleteTile）"}
    match -- はい --> fillA["埋める（grammar_activity_id = 活動の ID）"]
    match -- いいえ --> auto{"先に終えた節・章末テストか<br/>（shouldAutoCompleteGrammarTile）"}
    auto -- はい --> fillB["埋める（grammar_activity_id = NULL）"]
    auto -- いいえ --> stop
    fillA --> next["次の現在地へ（マスの数まで）"]
    fillB --> next
    next --> none
```

| 例（受動態の 5 マス。現在地は `basics`） | 活動 | 埋まるマス |
| --- | --- | --- |
| 何も先に終えていない | `basics` を完了 | `basics`（活動） |
| 何も先に終えていない | `tenses-and-modals` を完了（未到達） | なし |
| 棚で `tenses-and-modals` を先に終えていた | `basics` を完了 | `basics`（活動）・`tenses-and-modals`（続けて） |
| M3-7b の前に `basics` を終えていた（現在地が終えた節） | `tenses-and-modals` を完了 | `basics`（続けて）・`tenses-and-modals`（活動） |
| M3-7b の前に `basics` を終えていた | `by-and-phrases` を完了 | `basics`（続けて）。`tenses-and-modals` で止まり、`by-and-phrases` は埋まらない |
| 現在地が `test`、節は全部埋まっている | 章末テストを採点 | `test`（活動）。ユニットが完了 |
| 全部の節と章末テストを棚で先に終えていた | `basics` を完了 | 5 マス全部（`basics` が活動、残りは続けて）。ユニットが完了 |

## 設計方針

- **文法のマスは現在地のときだけ埋める**（D70）。未到達のうちに埋めると現在地が先へ飛び、間のマスが取り残しになる。棚で先に終えたマスは、そのマスが現在地に来た後の文法の活動で、同じ時刻に続けて埋める（`grammar_activity_id` は NULL。README の「マスを埋める規則」）
- **活動の前にも続けて埋める**。M3-7b を入れる前に節を終えていた人は、現在地が「もう終えた節」のまま止まっている。次の節の完了・章末テストの採点で、まず現在地から続けて埋め、そのあと活動のマスに届けば活動で埋める。`GET /api/path` は書き込まないので（M2-2 のまま）、それまでは現在地のまま見える。節を開けば完了済みなので、「この節を完了する」（復習）で埋まる
- **1 つの活動が条件を満たして埋めるマスは 1 つ**。`grammar_activity_id` の一意の索引（M3-2）が 2 つ目を止める。続けて埋めるマスは活動を持たない。止めるのは、現在地が無くなるか、マスの数（ユニットの全部のマスの合計）に達したとき
- **確認問題の答えではボードを動かさない**（D70・D69 (4)）。答えのたびにマスが埋まると、節を読み終える前にルミが跳び、完了の区画の「マスを進めました」と食い違う。読解と単語も今のまま動かさない
- **文法の活動のときだけパスの処理を通す**。`recordLearningActivity` と `getLearningActivityRewards` は全部の活動の共通の処理のまま（読解・単語・確認問題の答えの配線に `learningPathRepository`・`grammarContentRepository`・`grammarProgressRepository` を渡さない。M2-2r で外した依存を戻さない）。節の完了と章末テストの採点は、パスの処理を前に付けた `recordGrammarPathActivity`・`getGrammarPathActivityRewards` を呼ぶ。repo の型が活動の種類で分かれ、型の上で読解の提出がパスを読むことが無い。learning-path の README の「学習を 1 つ終えたときの処理」の `recordLearningActivity` の「パスのマスを埋める（文法の活動だけ）」は、この 2 つの関数で満たす
- **書く処理は活動と同じトランザクションに入れる**（M2-2 のまま）。パスの完了は活動のときにしか記録しないので、節の完了だけ成功してマスの記録が落ちると、そのマスは次の文法の活動まで埋まらない。失敗は throw してトランザクションごと巻き戻す
- **報酬は保存せず記録から求める**（M2-2 のまま）。同じ `client_activity_id` の再送（M3-2 は 2 回目に記録を書かない）や、完了の画面の開き直しでも同じ報酬になる。続けて埋めたマスは、活動のマスと同じ `completed_at`（活動のマスが無ければ活動の `created_at`）で引くので、M3-2 の `insertActivity` が `created_at` カラムにアプリの now を入れることを前提にする
- **先に終えたかは `grammar_section_progress` テーブルの `completed_at` カラムで決める**（章末テストは `{章のキー}.test` の行。M3-10 が初めての採点で入れる）。活動の行（`grammar_activities` テーブル）を数えない（完了の判定と同じ所を見る）
- **過去の活動でマスを埋めない**（要件の「判断の記録」#14）。この step の前の節の完了は活動としては数えず、先に終えた節として、現在地に来た後の文法の活動で埋まる
- **章末テストは全部に答えて採点すれば埋まる**（正誤は問わない。grammar の README の未決 6）。不合格で止めると Free の人のパスが止まる

## 対応内容

### `packages/domain/src/types/learning-path.ts`（足す）

```ts
export type PathActivityFacts =
  | { kind: "grammar_section_completion"; sectionKey: string }
  | { chapterKey: string; kind: "grammar_test_submission" }
```

### `packages/domain/src/rules/learning-path.ts`（足す）

```ts
import { buildGrammarTestKey } from "./grammar"

export const shouldCompleteTile = ({ activity, tile }: { activity: PathActivityFacts; tile: PathTileDefinition }): boolean => {
  if (activity.kind === "grammar_section_completion") return tile.kind === "grammar_section" && tile.sectionKey === activity.sectionKey
  return tile.kind === "grammar_test" && tile.chapterKey === activity.chapterKey
}

/**
 * completedGrammarKeys は完了した節のキーと、採点した章末テストのキー（{章のキー}.test）
 */
export const shouldAutoCompleteGrammarTile = ({
  completedGrammarKeys,
  tile,
}: {
  completedGrammarKeys: ReadonlySet<string>
  tile: PathTileDefinition
}): boolean =>
  tile.kind === "grammar_section"
    ? completedGrammarKeys.has(tile.sectionKey)
    : completedGrammarKeys.has(buildGrammarTestKey(tile.chapterKey))
```

`index.ts` に `shouldAutoCompleteGrammarTile`・`shouldCompleteTile`・`PathActivityFacts` を名前の順で足す。

### `apps/api/src/repository/drizzle/learning-path-repository.ts`

`convertCompletionRowToDomain` は M3-2 で `grammarActivityId` を読むようになっている。`insertCompletions` は `InsertLearningPathCompletionInput`（`grammarActivityId` を含む）をそのまま `values` に渡すので、コードは変えない。`onConflictDoNothing()` は対象の索引を指定していないので、`(user_id, tile_key)` と `grammar_activity_id` のどちらの一意の索引にぶつかっても入れずに空を返す（テストで確かめる）。

### `apps/api/src/service/learning-activity-service.ts`（足す）

```ts
type GrammarPathActivity = Extract<LearningActivity, { kind: "grammar_section_completion" | "grammar_test_submission" }>

type GrammarPathRecordRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
  learningPathRepository: LearningPathRepository
}

type GrammarPathRewardsRepo = LearningActivityRewardsRepo & {
  grammarContentRepository: GrammarContentRepository
  learningPathRepository: LearningPathRepository
}

const convertGrammarActivityToPathFacts = (activity: GrammarActivity): PathActivityFacts | null => {
  if (activity.kind === "complete") return { kind: "grammar_section_completion", sectionKey: activity.sectionKey }
  if (activity.kind !== "test") return null
  const split = splitGrammarSectionKey(activity.sectionKey)
  return split ? { chapterKey: split.chapterKey, kind: "grammar_test_submission" } : null
}

/**
 * 現在地が活動の節・章のマスなら活動で埋め、棚で先に終えていたマスなら活動なしで埋める、をマスの数まで続ける（活動の前でも後でも）
 */
const recordGrammarPathTiles = async (
  activity: GrammarPathActivity,
  repo: GrammarPathRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<LearningPathCompletion[]> => {
  const [units, completions, progressList, recorded] = await Promise.all([
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(deps.userId, { tx: deps.tx }),
    repo.grammarProgressRepository.findProgressList(deps.userId, { tx: deps.tx }),
    repo.grammarProgressRepository.findActivityByClientId(deps.userId, activity.clientActivityId, deps.tx),
  ])
  const facts = recorded ? convertGrammarActivityToPathFacts(recorded) : null
  if (!recorded || !facts) return []

  const completedGrammarKeys = new Set(progressList.filter((row) => row.completedAt !== null).map((row) => row.sectionKey))
  const tileCount = units.reduce((sum, unit) => sum + unit.tiles.length, 0)
  const filled: LearningPathCompletion[] = []
  for (let count = 0; count < tileCount; count += 1) {
    const tile = resolveLearningPathProgress({ completions: [...completions, ...filled], units }).currentTile
    if (!tile) break
    const isActivityTile = shouldCompleteTile({ activity: facts, tile })
    if (!isActivityTile && !shouldAutoCompleteGrammarTile({ completedGrammarKeys, tile })) break
    const [completed] = await repo.learningPathRepository.insertCompletions(
      [{ completedAt: deps.now, grammarActivityId: isActivityTile ? recorded.id : null, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId }],
      deps.tx,
    )
    /**
     * 同じマスを別の活動が同時に埋めた（一意の索引）。そちらが続きも埋める
     */
    if (!completed) break
    filled.push(completed)
  }
  return filled
}

/**
 * 節の完了・章末テストの採点の保存と同じトランザクション（deps.tx）の中で呼ぶ。パスのマスを埋めてから、全部の活動に共通の処理を通す
 */
export const recordGrammarPathActivity = async (
  activity: GrammarPathActivity,
  repo: GrammarPathRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<RecordedLearningActivity> => {
  const completedTiles = await recordGrammarPathTiles(activity, repo, deps)
  const recorded = await recordLearningActivity(activity, deps)
  return { ...recorded, completedTiles }
}

const isCompletedTogether = (completion: LearningPathCompletion, completedAt: Date): boolean =>
  completion.grammarActivityId === null && completion.completedAt.getTime() === completedAt.getTime()

/**
 * この活動で埋めたマス（活動の ID を持つマスと、同じ completed_at に活動なしで埋めたマス）を、ユニットとマスの順に返す。今のユニットに無いキーのマスは返さない
 */
const findGrammarPathCompletedTiles = async (
  userId: number,
  activity: GrammarPathActivity,
  repo: GrammarPathRewardsRepo,
): Promise<CompletedTileView[]> => {
  const [facts, units, completions] = await Promise.all([
    repo.learningRecordRepository.findGrammarActivityFacts(userId, activity.clientActivityId, PRIMARY_READ),
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(userId, PRIMARY_READ),
  ])
  if (!facts) return []
  const activityCompletion = completions.find((completion) => completion.grammarActivityId === facts.activityId)
  const completedAt = activityCompletion?.completedAt ?? facts.createdAt
  const completedKeys = new Set(
    completions
      .filter((completion) => completion === activityCompletion || isCompletedTogether(completion, completedAt))
      .map((completion) => completion.tileKey),
  )

  const progress = resolveLearningPathProgress({ completions, units })
  return progress.units.flatMap((unitProgress) => {
    const tiles = unitProgress.tiles.filter((tileProgress) => completedKeys.has(tileProgress.tile.key))
    return tiles.map((tileProgress, index): CompletedTileView => ({
      isUnitCompleted: index === tiles.length - 1 && findUnitCompletedByTile({ progress, tileKey: tileProgress.tile.key }) !== null,
      key: tileProgress.tile.key,
      title: tileProgress.tile.title,
      unitTitle: unitProgress.unit.title,
    }))
  })
}

/**
 * getLearningActivityRewards（XP・連続日数）に、この活動で埋めたマスとユニットの完了の XP を足す
 */
export const getGrammarPathActivityRewards = async (
  userId: number,
  activity: GrammarPathActivity,
  repo: GrammarPathRewardsRepo,
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const rewards = await getLearningActivityRewards(userId, activity, repo, deps)
  if (!rewards.ok) return rewards
  const completedTiles = await findGrammarPathCompletedTiles(userId, activity, repo)
  const unitCompletionXps = completedTiles.filter((tile) => tile.isUnitCompleted).map(() => calculateUnitCompletionXp())
  return ok({ ...rewards.value, path: { completedTiles }, xp: mergeXpAwards([rewards.value.xp, ...unitCompletionXps]) })
}
```

- import に `calculateUnitCompletionXp`・`findUnitCompletedByTile`・`mergeXpAwards`・`PathActivityFacts`・`shouldAutoCompleteGrammarTile`・`shouldCompleteTile`・`splitGrammarSectionKey`（domain）、`listLearningPathUnits`・`resolveLearningPathProgress`（lib）、`GrammarActivity`・`GrammarContentRepository`・`GrammarProgressRepository`・`LearningPathRepository`（repository）を足す
- M2-9 が先に入っていれば、`recordLearningActivity(activity, repo, deps)` の形（救済の repo）で呼び、`GrammarPathRecordRepo` に `LearningActivityRecordRepo` を交ぜる
- `recordGrammarPathTiles` の `for` は、マスの数を上限にした繰り返し。`while (true)` にしない（定義やデータが壊れていても止まる）

### `apps/api/src/service/grammar-progress-service.ts`（M3-2）・`grammar-test-service.ts`（M3-10）

`completeGrammarSection` のトランザクションの最後の `recordLearningActivity(...)` を次に替える（M3-10 の採点も同じ形で `kind: "grammar_test_submission"`）。

```ts
    await recordGrammarPathActivity(
      { clientActivityId: input.clientActivityId, kind: "grammar_section_completion" },
      repo,
      { now: deps.now, today, tx, userId },
    )
```

`GrammarProgressRepo`（M3-2 の repo の型）に `learningPathRepository: LearningPathRepository` を足す（`grammarContentRepository`・`grammarProgressRepository` はもうある）。`answerGrammarExercise` は今のまま `recordLearningActivity` を呼ぶ（マスを埋めない）。

### Controller と `apps/api/src/index.ts`

| Controller | 変えること |
| --- | --- |
| `grammar-progress/complete.ts`（M3-2） | 報酬を `getLearningActivityRewards` から `getGrammarPathActivityRewards` に替える。constructor に `LearningPathRepository`（名前の順）。`completeGrammarSection` と報酬の repo に渡す |
| 章末テストの採点の Controller（M3-10） | 同上 |
| `grammar-progress/answer.ts`・読解・単語の Controller | 変えない |

## 動作確認

### テスト

api のテストは `TEST_DB_NAME=tech-english_l_test TEST_REDIS_DB=9 pnpm --filter api test`。

#### `packages/domain/test/rules/learning-path.test.ts`（足す）

| describe | it |
| --- | --- |
| `shouldCompleteTile` 正常系 | 節の完了と同じ節のマス → true ／ 章末テストの採点と同じ章の章末テストのマス → true |
| `shouldCompleteTile` 異常系 | 別の節のマス → false ／ 節の完了と章末テストのマス → false ／ 章末テストの採点と別の章 → false ／ 章末テストの採点と節のマス → false |
| `shouldAutoCompleteGrammarTile` | 完了した節のマス → true ／ 採点した章末テスト（`{章}.test`）のマス → true ／ まだの節・まだの章末テスト → false |

#### `apps/api/test/service/learning-activity-service/recordGrammarPathActivity.test.ts`（新規）

Repository は mock。カタログは `buildGrammarCatalogFixture()` の `alpha`（節 `alpha.one`・`alpha.two`・章末テスト `alpha.test`）を `getCatalog` で返す。`findActivityByClientId` は活動の行（`{ id: 900, kind: "complete", sectionKey }` など）。

```ts
describe("recordGrammarPathActivity", () => {
  describe("正常系", () => {
    it("現在地の節を完了したら、活動の ID でそのマスを埋める", async () => {
      const repo = setup({ activity: { id: 900, kind: "complete", sectionKey: "alpha.one" }, completedKeys: ["alpha.one"] })

      const recorded = await recordGrammarPathActivity(SECTION_COMPLETION, repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledTimes(1)
      expect(repo.learningPathRepository.insertCompletions).toHaveBeenCalledWith(
        [{ completedAt: FIXED_NOW, grammarActivityId: 900, tileKey: "alpha.one", tileKind: "grammar_section", userId: USER.id }],
        TX,
      )
      expect(recorded.completedTiles.map((tile) => tile.tileKey)).toEqual(["alpha.one"])
    })
  })

  describe("異常系", () => {
    it("未到達の節を完了しても埋めない", async () => {
      const repo = setup({ activity: { id: 901, kind: "complete", sectionKey: "alpha.two" }, completedKeys: ["alpha.two"] })

      const recorded = await recordGrammarPathActivity(SECTION_COMPLETION, repo, DEPS)

      expect(repo.learningPathRepository.insertCompletions).not.toHaveBeenCalled()
      expect(recorded.completedTiles).toEqual([])
    })
  })
})
```

ほかに書く it：

| 分類 | ケース | 結果 |
| --- | --- | --- |
| 正常系 | 棚で `alpha.two` を先に終えていて、現在地の `alpha.one` を完了 | `alpha.one`（900）・`alpha.two`（NULL）の 2 マス、同じ `completed_at` |
| 正常系 | 現在地の `alpha.one` を先に終えていて（M3-7b の前）、`alpha.two` を完了 | `alpha.one`（NULL）・`alpha.two`（901）の 2 マス |
| 正常系 | 節が全部埋まり、現在地の章末テストを採点（`kind: "test"`・`sectionKey: "alpha.test"`） | `alpha.test` を活動の ID で埋める |
| 正常系 | 全部の節と章末テストを先に終えていて、`alpha.one` を完了 | 3 マス全部。`insertCompletions` はマスの数（3 回）まで |
| 異常系 | `insertCompletions` が空（同じマスを別の活動が同時に埋めた） | そこで止め、続けて埋めない |
| 異常系 | 活動の行が見つからない・`kind: "answer"` | 何も埋めない |
| 異常系 | カタログの章が見えない（`getCatalog` が空） | 何も埋めない |
| 異常系 | `insertCompletions` が throw | 例外が伝わる（トランザクションを巻き戻す） |

#### `apps/api/test/service/learning-activity-service/getGrammarPathActivityRewards.test.ts`（新規）

| 分類 | ケース | 結果 |
| --- | --- | --- |
| 正常系 | 活動のマスが 1 つ | `completedTiles` にそのマス、`isUnitCompleted: false`、XP は `getLearningActivityRewards` のまま |
| 正常系 | 活動のマスと、同じ `completed_at` に続けて埋めたマス | ユニットとマスの順に 2 つ |
| 正常系 | 活動のマスが無く、活動の `created_at` に続けて埋めたマスがある | そのマス |
| 正常系 | 章末テストのマスでユニットが終わった | 最後のマスだけ `isUnitCompleted: true`、XP の内訳の最後に `unit_completed` の 20 |
| 異常系 | ほかの活動で埋めたマス・ほかの時刻に続けて埋めたマス | 返さない |
| 異常系 | 今のユニットに無いキーのマス | 返さない（ユニットの完了も付けない） |
| 異常系 | `getLearningActivityRewards` が 401・404 | そのまま返す（マスを読まない） |

#### `apps/api/test/controller/grammar-progress/complete.test.ts`（足す。M3-2 のファイル）

実 DB。カタログは `PackageGrammarContentRepository`（fixture）。

| 分類 | ケース |
| --- | --- |
| 正常系 | 現在地の節（`alpha.one`）の確認問題に全部答えて完了 → `rewards.path.completed_tiles` に `alpha.one`、`learning_path_completions` テーブルに `grammar_activity_id` 付きの 1 行、`GET /api/path` の `current_tile_key` が `alpha.two`・`pending_celebration_tile_keys` に `alpha.one` |
| 正常系 | 棚で先に `alpha.two` を完了（マスは埋まらない）→ `alpha.one` を完了 → 2 行が同じ `completed_at`、`completed_tiles` が順に 2 つ |
| 正常系（E4） | 同じ `client_activity_id` で完了を 2 回送る → 同じ body、行は 1 つ、演出待ちも 1 つ |
| 異常系 | 未到達の `alpha.two` を先に完了 → `completed_tiles: []`、行が 0 |
| 異常系 | 確認問題に答えるだけ（`answers`）→ 行が 0 |

#### 章末テストの採点の Controller のテスト（足す。M3-10 のファイル）

| 分類 | ケース |
| --- | --- |
| 正常系 | `alpha.one`・`alpha.two` を埋めた後に現在地の章末テストを採点（正誤は問わない。0 問正解でも）→ `completed_tiles` に `alpha.test`（`is_unit_completed: true`）、`rewards.xp.breakdown` の最後に `unit_completed`、`GET /api/path` の `is_completed: true`、`GET /api/user/stats` の `xp.total` に 20 が足される |
| 異常系 | 現在地が節のうちに章末テストを採点 → 埋まらない。後で節を埋めて現在地が章末テストに来たら、次の文法の活動（節の復習の完了など）で続けて埋まる |

### 壊して確かめること（E8）

| 振る舞い | 壊し方 | 落ちるテスト |
| --- | --- | --- |
| 現在地のときだけ埋める | `recordGrammarPathTiles` の判定を「現在地より後でも、活動の節のマスを探して埋める」にする | `recordGrammarPathActivity.test.ts` の「未到達の節を完了しても埋めない」、`complete.test.ts` の未到達 |
| 先に終えたマスを続けて埋める | `shouldAutoCompleteGrammarTile` を常に false にする | 「棚で `alpha.two` を先に…」「現在地の `alpha.one` を先に…」と controller の 2 マス |
| 活動の前にも続けて埋める | ループを「活動のマスを埋めた後だけ続ける」にする | 「現在地の `alpha.one` を先に終えていて…」 |
| 同じ完了で 2 回埋めない（E4） | `insertCompletions` の `onConflictDoNothing()` を外す | `complete.test.ts` の 2 回送る（2 回目で 500 になり落ちる） |
| ユニットの完了の XP | `getGrammarPathActivityRewards` の `unitCompletionXps` を空にする | 報酬のテストと章末テストの Controller のテストの `unit_completed` |
| 確認問題の答えでは埋めない | `answerGrammarExercise` の呼び出しを `recordGrammarPathActivity` にし、答えを事実にする | `complete.test.ts` の「答えるだけ」 |

結果は PR 本文の「テスト」の「壊して確かめたこと」に書く。

### コマンド

```bash
pnpm --filter @repo/domain test && pnpm --filter @repo/domain build
TEST_DB_NAME=tech-english_l_test TEST_REDIS_DB=9 pnpm --filter api test test/service/learning-activity-service test/controller/grammar-progress test/controller/path test/controller/user
pnpm --filter mobile typecheck
```

### D3 のシナリオ

worktree の dev の DB で api を 8680 に起動し、`curl` で確かめる（画面は M3-5・M3-6・M2-6。web の dev が動くなら画面でも確かめる）。ローカルは下書きが見えるので、受動態が第 1 章（M3-C0 の後は第 1 章が変わる。その章で読み替える）。

| シナリオ | ユーザーとデータ | 手順 | 結果 |
| --- | --- | --- | --- |
| 正常（節でマスを進める） | alice。文法の記録とパスの記録なし | 1 つめの節の確認問題に全部答え、1 回目に間違えた問題に 2 回目を答えて完了 → `GET /api/path` | 完了の `rewards.path.completed_tiles` に 1 つめの節。パスの現在地が 2 つめの節、演出待ちに 1 つめの節 |
| 正常（棚で先に学んだ節） | bob。2 つめの節を先に完了（`completed_tiles: []`） | 1 つめの節を完了 | `completed_tiles` に 1 つめと 2 つめ。現在地は 3 つめ |
| 正常（ユニットの完了） | alice。節を全部埋めた後 | 章末テストを採点 | `completed_tiles` に章末テスト（`is_unit_completed: true`）、XP の内訳に `unit_completed` の 20、`GET /api/path` が `is_completed: true` |
| 境界（2 回送る） | alice | 同じ `client_activity_id` で完了を 2 回送る | 同じ body、`learning_path_completions` テーブルの行が増えない |
| 境界（答えだけ・読解・単語） | alice | 確認問題に答える・読解を提出・単語帳に答える | どれも `completed_tiles: []`、行が増えない |
| エラー | token なし | 完了を送る | 401 |

データの戻し方：`DELETE FROM learning_path_completions WHERE user_id IN (<alice>, <bob>); DELETE FROM grammar_activities WHERE user_id IN (...); DELETE FROM grammar_section_progress WHERE user_id IN (...);`。dev の DB の写しは PR を閉じたら DROP する。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 節の完了で現在地のマスが埋まり、未到達の同じ節のマスは埋まらない | `recordGrammarPathActivity.test.ts`・`complete.test.ts`、D3 の「節でマスを進める」 |
| 棚で先に 1-2 を終えた人が 1-1 を終えると、1-1 と 1-2 が同じ活動で埋まる | `recordGrammarPathActivity.test.ts`・`complete.test.ts`、D3 の「棚で先に学んだ節」 |
| 同じ完了を 2 回送ってもマスと演出待ちが 1 つ（E4） | `complete.test.ts` の 2 回送る |
| 章末テストの採点でユニットが完了し、XP の内訳に `unit_completed` が入る | 章末テストの Controller のテスト・`getGrammarPathActivityRewards.test.ts`、D3 の「ユニットの完了」 |
| 確認問題の答え・読解の提出・単語帳の答えではボードを動かさない | `complete.test.ts` の「答えるだけ」、M2-2r の `submit.test.ts`・`review.test.ts`（変えずに通る） |
| 足したテストを壊して確かめた（E8） | [壊して確かめること](#壊して確かめることe8) の結果を PR 本文に |
| mobile の型チェック・`pnpm test`・`pnpm typecheck`・lint（B7・E1・F1） | PR を出す直前に 1 回（`--concurrency=2`） |

## 次の step での利用

- **M2-6（ジャンプ）**：節の完了・章末テストの採点の後にホームへ戻ると、`pending_celebration_tile_keys` のマスでルミが跳ぶ（2 マス以上なら最後の 1 マスだけ跳ぶ）。この step の前に作るときは、演出待ちのマスを SQL で作って録画してよい（D71 (2)）
- **M2-8（行動イベント）**：`recordGrammarPathActivity` の戻り値の `completedTiles` から `path_tile_completed` を作る。`activity` は `grammarActivityId` があれば `grammar_section_completion` / `grammar_test_submission`、無ければ `auto`（D71 (7)）。送るのはトランザクションの後（節の完了・章末テストの採点のサービス）
- **M3-5・M3-6（完了の画面）**：`rewards.path.completed_tiles` が空でなければ「マスを 1 つ進めました」と「ボードに戻る」（作り済み。この step の後に D3 の「マスが埋まる」を確かめ直す）
- **M5-4（Pro の鍵）**：鍵のユニットのマスは現在地にならないので、続けて埋める処理も鍵のマスで止まる（`resolvePathProgress` の鍵の集合を渡すだけ）
- **この step で作らないもの**：飛び級（章末テストに合格したら章のマスをまとめて埋める。P2）、マスの「途中」「満点」の状態（P1）、文法の間違えた問題を解き直すマス（D68 の公開の後の案）
