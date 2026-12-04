# step5a: 挑戦中の挑戦を返す API と、問題の一覧を壊れた 1 行で落とさない直し（M2-5a）

ホーム（M1-7）は、挑戦中の挑戦を返す API が無いので、問題の一覧（`GET /api/passage?limit=50`）の先頭 50 件の `my_status.in_progress_attempt_id` から挑戦中を探している（D17）。この step で、自分の期限内の挑戦中を先に期限が切れる順に返す `GET /api/attempt/in-progress` を足し、ホームの「挑戦を続ける」をこの API から作る（D53 (2)）。一覧から探す形の限界（51 件目より後の問題・非公開に戻された問題の挑戦を見失う）が無くなり、期限まで含めて 1 回で取れる。

あわせて、問題の一覧の API が、`published_at` カラムなどが NULL のまま状態だけが公開中の行が 1 つあるだけで全体を 500（`Invalid published passage`）にし、ホームが黙って挑戦中を見失っていた件を直す（D55 (2)）。そうした行は一覧・件数・タグ・詳細・ランダムのどれでも公開中として扱わず、除いた行の id をログに出す。

ホームから非公開に戻された問題の挑戦に戻れるようになるので、その挑戦を提出した後の結果の画面で「もう一度解く」が開始確認（404）に誘わないよう、挑戦の API の `passage` に `is_published` を足し、公開中でない問題では「もう一度解く」を出さない（D56 の後の統括の指示）。

次の M2-5（ホームのボード）は、ここで作った挑戦中の取得をそのまま使う。

## 目次

- [対象 API・対象画面](#対象-api対象画面)
- [参考モック](#参考モック)
- [依存](#依存)
- [リクエスト](#リクエスト)
- [レスポンス](#レスポンス)
  - [200 OK](#200-ok)
  - [エラー](#エラー)
- [処理フロー](#処理フロー)
  - [処理の流れ](#処理の流れ)
- [問題の一覧の壊れた行の扱い](#問題の一覧の壊れた行の扱い)
- [設計方針](#設計方針)
- [対応内容](#対応内容)
- [動作確認](#動作確認)
  - [テスト](#テスト)
  - [D3 のシナリオ](#d3-のシナリオ)
- [完了条件](#完了条件)
- [次の step での利用](#次の-step-での利用)

## 対象 API・対象画面

| 項目 | 値 |
| --- | --- |
| メソッド / パス | `GET /api/attempt/in-progress` |
| 認証 | 必須（Bearer JWT。`PUBLIC_PATHS` に入れない） |
| 副作用 | なし（読むだけ。期限の過ぎた行を `expired` に書き換えない） |
| 冪等性 | 冪等（読み取りのみ） |
| 呼び出し元 | web のホーム（`app/(with-nav)/(home)/page.tsx`）の主要ボタン「挑戦を続ける」 |
| 連携 step | M2-5（ホームのボード）が主要ボタンでそのまま使う |

| 変える API | 内容 |
| --- | --- |
| `GET /api/passage`（一覧）・`GET /api/passage/:id`（開始確認）・`GET /api/passage/random` | 公開中なのに公開日時・難易度・制限時間のどれかが NULL の行を、公開中として扱わない（500 にしない）。一覧は除いた行の id を warn に出す |
| `POST /api/passage/:id/attempt`・`GET /api/attempt/:id`・`POST /api/attempt/:id/submit` | `passage` に `is_published`（一覧・開始確認と同じ条件で公開中か）を足す。項目を足すだけ |
| `POST /api/passage/:id/attempt`（挑戦の開始） | 新しく始めるときの条件を `status` だけから一覧・開始確認と同じ「公開中」（`is_published`）にそろえ、公開中なのに公開日時・難易度・制限時間のどれかが NULL の行では挑戦を作らずに 404 を返す（今は挑戦の行を作ってから 500 になる・公開日時だけが NULL なら 201 で作る）。期限内の挑戦中の再開は今のまま受け付ける |

| 画面 | 変わること |
| --- | --- |
| `/attempts/{id}/result`（結果） | `passage.is_published` が false なら「もう一度解く」（1024px 以上の上部バーと、1024px 未満の下端の区画）を出さない |
| `/`（ホーム） | 挑戦中の挑戦をこの API から取る。主要ボタン「挑戦を続ける」の下の文に、期限までの残りを足す（「「題」の続きに戻ります。あと N 時間で期限切れになります。」。D52 (2) で「期限は API を作るときに足す」とした分） |

## 参考モック

モックなし（理由: ホームの構成は M1-7 のまま。主要ボタンの下の文に期限までの残りを足すだけで、文は開始確認の `ResumeNotice` と同じ言い回しを使う）。

## 依存

| 依存先 | 何を使うか | 本 step での扱い |
| --- | --- | --- |
| M1-7（#179） | ホームの `findResumableAttempt`・`resolveHomePrimaryAction`・`TodayPanel` | 前提（マージ済み）。`findResumableAttempt` の入力を一覧から新しい API の応答に替える |
| 挑戦の期限（`ATTEMPT_EXPIRY_SECONDS`・`calculateAliveSince`・`calculateExpiresAt`） | 期限内の判定と期限の時刻 | 前提（既存） |

## リクエスト

パラメータ・Body は無い。ユーザーはアクセストークンから決める。

## レスポンス

### 200 OK

```json
{
  "attempts": [
    {
      "id": 159,
      "expires_at": "2026-12-05T01:42:00.810Z",
      "passage": { "id": 119, "title": "Responding to events" },
      "started_at": "2026-12-04T01:42:00.810Z"
    }
  ],
  "server_now": "2026-12-04T03:00:00.000Z"
}
```

| フィールド | 型 | 説明 |
| --- | --- | --- |
| `attempts` | 配列 | 自分の期限内の挑戦中。先に期限が切れる順（`started_at` → `id` の昇順）。無ければ空配列 |
| `attempts[].id` | number | 挑戦の id（`/attempts/{id}` に戻る） |
| `attempts[].expires_at` | string（ISO 8601） | 期限（開始から 24 時間） |
| `attempts[].passage` | object | 問題の id と題。問題の状態は問わない（非公開に戻された問題の挑戦中も返す） |
| `attempts[].started_at` | string（ISO 8601） | 開始の時刻 |
| `server_now` | string（ISO 8601） | サーバーの現在時刻（残りの時間を端末の時計に頼らずに測るため） |

ロードマップの「回答数」は返さない。提出前の回答はサーバーに無く（web の localStorage の `attempt-progress:{attemptId}` にだけある）、返すには途中の回答を保存する仕組みが要るため（「設計方針」）。

### エラー

| Status | type | 条件 | クライアント挙動 |
| --- | --- | --- | --- |
| 401 | UNAUTHORIZED | アクセストークンが無い・無効 | web の proxy が更新してから呼ぶ。ホームは失敗を握り、挑戦への案内を出さないだけにする |

## 処理フロー

```mermaid
sequenceDiagram
    participant W as web のホーム（Server Component）
    participant Ctrl as AttemptInProgressListController
    participant Svc as listInProgressAttempts
    participant Repo as ReadingAttemptRepository
    participant DB as Postgres

    W->>Ctrl: GET /api/attempt/in-progress（Bearer）
    Ctrl->>Svc: now, userId
    Svc->>Repo: findAliveInProgressByUser(userId, now − 24 時間)
    Repo->>DB: reading_attempts JOIN passages（status = in_progress かつ started_at > aliveSince）ORDER BY started_at, id
    DB-->>Repo: 挑戦と問題の題
    Repo-->>Svc: AliveInProgressAttempt[]
    Svc-->>Ctrl: ok(attempts + expiresAt, serverNow)
    Ctrl-->>W: 200
    W->>W: findResumableAttempt（先頭と server_now からの残り）→ resolveHomePrimaryAction
```

### 処理の流れ

1. アクセストークンから `userId` を取る（無い・無効なら 401。authMiddleware）
2. `calculateAliveSince(now)` で期限内の境目（今から 24 時間前）を求める
3. `ReadingAttemptRepository.findAliveInProgressByUser` で、`reading_attempts` テーブルの `status = 'in_progress'` かつ `started_at > aliveSince` の自分の行を、`passages` テーブルと結合して題と一緒に `started_at` → `id` の昇順で読む（問題の状態は見ない。`difficulty` カラムが NULL の問題の挑戦は除く）
4. 各行に `calculateExpiresAt(startedAt)` で期限を付ける
5. `getInProgressAttemptsResponseSchema` で応答を検証して 200 を返す
6. web のホームは `findResumableAttempt` で先頭の挑戦と、`server_now` から測った期限までの残りを取り、`resolveHomePrimaryAction` で「挑戦を続ける」と下の文を作る（取得に失敗したら挑戦への案内を出さない）

## 問題の一覧の壊れた行の扱い

| 読む所 | 今 | この step の後 |
| --- | --- | --- |
| 一覧（`findPublishedPage`） | 変換で throw して 500 | その行を除く（SQL の条件）。ページの区切りと `next_cursor` は除いた後の行で決まる |
| 件数（`countPublished`） | 数える | 数えない（一覧と件数がそろう） |
| タグ（`findPublishedTags`） | 数える | その行だけのタグは出さない |
| 詳細（`findPublishedById`） | 変換で throw して 500 | 公開中でない扱い（null） |
| ランダム（`findRandomPublishedId`） | 選ぶ（開始確認で 500） | 選ばない |
| ログ | 無し | 一覧を読むたびに `findIncompletePublishedIds(10)` で id を集め、1 件以上なら warn（id だけ。個人情報は無い） |

## 設計方針

- **パスは `GET /api/attempt/in-progress` にする**。挑戦の API は単数の `/api/attempt` に置いているので、同じ router に足す（D53 の例の `/api/attempts/in-progress` は「など」とされている）。`/:id` より前に登録する（後だと `/:id` に一致して id の検証で 400 になる。`/api/passage/random` と同じ）
- **期限内の判定は既存の `buildAliveInProgressCondition`（`status = 'in_progress'` かつ `started_at > aliveSince`）を使い、読むだけにする**。挑戦の取得（`GET /api/attempt/:id`）は先に `expireStale` で書き換えるが、ホームは開くたびに呼ぶので、GET で書き込みを増やさない。期限の過ぎた行は条件で外れるので、`expired` への書き換えが遅れても結果は同じ
- **先に期限が切れる順は `started_at` → `id` の昇順**。期限は開始から 24 時間で一定なので、開始の早い順と同じ。同じ時刻の行は id で並びを決める（D52 (1)）
- **問題の状態を問わず、題だけを結合する**。挑戦の取得（`GET /api/attempt/:id`）と提出（`POST /api/attempt/:id/submit`）は問題の状態を見ないので、非公開に戻された問題の挑戦中も「挑戦を続ける」から続きを解いて提出まで進める（開始確認と挑戦の開始も再開を受け付ける。Controller のテストと D3 で確かめる）。題は NOT NULL の列なので、ほかの列が壊れた問題（公開日時が NULL など）に引きずられて落ちない（D55 (2)）
- **難易度の無い問題の挑戦は返さない**。挑戦の取得は難易度の無い問題で throw する（解答の画面が 500 になる）ので、ホームから壊れた画面へ誘わない。返さなければ、ホームは次に期限が切れる挑戦か、状態ごとの主要ボタンを出す
- **回答数は返さない**。提出前の回答はサーバーに無く、端末の localStorage にだけある（開始確認の `ResumeNotice` も端末から読む）。返すには途中の回答を保存する API とテーブルが要り、この step（小さな api の step）の範囲を超える。ホームの主要ボタンにも要らない
- **問題の一覧の壊れた行は、SQL の条件で公開中から外す**（`buildPublishedPassageCondition`）。変換の段で 1 行ずつ捨てる案は、`limit + 1` 件で次のページを決める今の作りでは、壊れた行が並ぶとページの区切りと件数がずれ、続きの行を見失うので採らない。一覧・件数・タグ・詳細・ランダムの 5 か所で同じ条件を使い、結果をそろえる
- **ログは一覧の service で出す**（Repository はログを持たない決まり）。除いた行は SQL で見えなくなるので、別の小さなクエリ（`findIncompletePublishedIds`）で id を 10 件まで集めて warn に出す。直す人が当たりを付けられれば足りる
- **DB の CHECK 制約（公開中なら公開日時などが NOT NULL）は足さない**。migration を伴い、壊れた行が残っている環境では適用に失敗する。並行の migration の順番の決まりにも当たるので、この step では読む側で守る
- **挑戦の開始は、一覧・開始確認と同じ条件の問題でだけ新しく作る**（`content.isPublished`。D56 (3) の「公開中なのに必須の列が NULL の行は公開中として扱わない」を開始にもそろえる。#183 の統括の判断）。今は `status` だけを見るので、難易度が NULL の公開中の行に API を直接呼ぶと挑戦の行を作った後に 500 になり、開けない挑戦中が残る。画面からは開始確認が 404・ランダムが選ばないので通らないが、条件を 1 か所（`buildPublishedPassageCondition`）にそろえる。再開の判定（期限内の挑戦中があればそれを返す）は状態を見る前のまま
- **結果の画面の「もう一度解く」は、挑戦の API の `passage.is_published` で出し分ける**。開始確認は公開中の問題しか開けないので、公開中でない問題で出すと 404 に誘う。判定は `findAttemptContentById` の SELECT で一覧と同じ `buildPublishedPassageCondition` を式として読み、条件を 2 か所に書かない。web で開始確認の API を呼んで確かめる案は、結果の画面の取得が 1 往復増えるので採らない
- **ホームの期限の文は、開始確認の `ResumeNotice` と同じ文を共有の純関数 `describeAttemptExpiry` に出して使う**（`features/attempt/attempt-expiry.ts`。開始確認の区画の 1 行が使う `summarizeExpiry` も同じファイルに置き、期限の時間の数え方を 1 か所にする。D60）。残りは端末の時計ではなく API の `server_now` から測る（Server Component で描くので、サーバーの時刻とそろえる）

## 対応内容

### `packages/schema/src/api-schema/attempt.ts`（足す）

`GET /api/attempt/:id` の節の前に足す。

```typescript
// ========================================================
// GET /api/attempt/in-progress - 自分の期限内の挑戦中の一覧
// ========================================================

export const inProgressAttemptListItemSchema = z.object({
  id: z.number().int(),
  expires_at: z.string(),
  passage: z.object({
    id: z.number().int(),
    title: z.string(),
  }),
  started_at: z.string(),
})

export const getInProgressAttemptsResponseSchema = z.object({
  attempts: z.array(inProgressAttemptListItemSchema),
  server_now: z.string(),
})

export type InProgressAttemptListItem = z.infer<typeof inProgressAttemptListItemSchema>
export type GetInProgressAttemptsResponse = z.infer<typeof getInProgressAttemptsResponseSchema>
```

### `apps/api/src/repository/reading-attempt-repository.ts`（足す）

```typescript
export type AliveInProgressAttempt = Pick<ReadingAttempt, "id" | "passageId" | "startedAt"> & { passageTitle: string }

  findAliveInProgressByUser(userId: number, aliveSince: Date): Promise<AliveInProgressAttempt[]>
```

### `apps/api/src/repository/drizzle/reading-attempt-repository.ts`（足す）

`@repo/db` の import に `isNotNull`・`passages` を、型の import に `AliveInProgressAttempt` を足す。

```typescript
  public async findAliveInProgressByUser(userId: number, aliveSince: Date): Promise<AliveInProgressAttempt[]> {
    return this._db
      .select({
        id: readingAttempts.id,
        passageId: readingAttempts.passageId,
        passageTitle: passages.title,
        startedAt: readingAttempts.startedAt,
      })
      .from(readingAttempts)
      .innerJoin(passages, eq(passages.id, readingAttempts.passageId))
      .where(
        and(
          eq(readingAttempts.userId, userId),
          buildAliveInProgressCondition(aliveSince),
          isNotNull(passages.difficulty),
        ),
      )
      .orderBy(asc(readingAttempts.startedAt), asc(readingAttempts.id))
  }
```

### `apps/api/src/repository/drizzle/passage-repository.ts`（変える）

`@repo/db` の import に `isNotNull`・`isNull` を足す。公開中の条件を 1 つの関数にし、`_buildPublishedCondition` の `eq(passages.status, "published")`、`findPublishedById` と `findPublishedTags` の同じ条件をこれに替える。公開中なら必ずある列は、公開中の条件と `findIncompletePublishedIds` で同じ一覧（`PUBLISHED_REQUIRED_COLUMNS`）を使い、2 か所に書かない。

```typescript
const PUBLISHED_REQUIRED_COLUMNS = [passages.publishedAt, passages.difficulty, passages.timeLimitSeconds] as const

const buildPublishedPassageCondition = () => and(
  eq(passages.status, "published"),
  ...PUBLISHED_REQUIRED_COLUMNS.map((column) => isNotNull(column)),
)
```

```typescript
  public async findIncompletePublishedIds(limit: number): Promise<number[]> {
    const rows = await this._db
      .select({ id: passages.id })
      .from(passages)
      .where(
        and(
          eq(passages.status, "published"),
          or(...PUBLISHED_REQUIRED_COLUMNS.map((column) => isNull(column))),
        ),
      )
      .orderBy(asc(passages.id))
      .limit(limit)
    return rows.map((row) => row.id)
  }
```

`apps/api/src/repository/passage-repository.ts` の interface に足す。

```typescript
  findIncompletePublishedIds(limit: number): Promise<number[]>
```

### `apps/api/src/service/passage-service.ts`（変える）

```typescript
const INCOMPLETE_PUBLISHED_LOG_LIMIT = 10

  const [rows, totalCount, tags, incompleteIds] = await Promise.all([
    repo.passageRepository.findPublishedPage(filter, { cursor, limit: input.limit + 1 }),
    repo.passageRepository.countPublished(filter),
    repo.passageRepository.findPublishedTags(),
    repo.passageRepository.findIncompletePublishedIds(INCOMPLETE_PUBLISHED_LOG_LIMIT),
  ])
  if (incompleteIds.length > 0) {
    logger.warn("PassageService: Published passages missing required columns are excluded from the list", { passageIds: incompleteIds })
  }
```

### `apps/api/src/service/attempt-service.ts`（足す）

```typescript
export type InProgressAttemptListView = {
  attempts: { id: number; expiresAt: Date; passage: { id: number; title: string }; startedAt: Date }[]
  serverNow: Date
}

export const listInProgressAttempts = async (
  input: { now: Date; userId: number },
  repo: { readingAttemptRepository: ReadingAttemptRepository },
): Promise<Result<InProgressAttemptListView>> => {
  const attempts = await repo.readingAttemptRepository.findAliveInProgressByUser(input.userId, calculateAliveSince(input.now))
  return ok({
    attempts: attempts.map((attempt) => ({
      id: attempt.id,
      expiresAt: calculateExpiresAt(attempt.startedAt),
      passage: { id: attempt.passageId, title: attempt.passageTitle },
      startedAt: attempt.startedAt,
    })),
    serverNow: input.now,
  })
}
```

### `apps/api/src/controller/attempt/in-progress.ts`（新規）

```typescript
import { Response } from "express"

import { getInProgressAttemptsResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { ReadingAttemptRepository } from "../../repository"
import * as service from "../../service"

import { convertInProgressAttemptListToResponse } from "./mapper"

export class AttemptInProgressListController {
  constructor(private _readingAttemptRepository: ReadingAttemptRepository) {}

  public async execute(req: AuthRequest, res: Response) {
    const result = await service.attempt.listInProgressAttempts(
      { now: new Date(), userId: req.userId! },
      { readingAttemptRepository: this._readingAttemptRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getInProgressAttemptsResponseSchema, convertInProgressAttemptListToResponse(result.value))
    return res.status(200).json(response)
  }
}
```

### `apps/api/src/controller/attempt/mapper.ts`（足す）

```typescript
export const convertInProgressAttemptListToResponse = (view: InProgressAttemptListView): GetInProgressAttemptsResponse => ({
  attempts: view.attempts.map((attempt) => ({
    id: attempt.id,
    expires_at: attempt.expiresAt.toISOString(),
    passage: { id: attempt.passage.id, title: attempt.passage.title },
    started_at: attempt.startedAt.toISOString(),
  })),
  server_now: view.serverNow.toISOString(),
})
```

### `apps/api/src/routes/attempt-router.ts`（変える）

`AttemptRouterControllers` に `inProgress?: AttemptInProgressListController` を足し、`/:id` より前に登録する。

```typescript
  if (controllers.inProgress) {
    const controller = controllers.inProgress
    router.get("/in-progress", async (req, res) => controller.execute(req, res))
  }
```

### `apps/api/src/index.ts`（変える）

```typescript
const attemptInProgressListController = new AttemptInProgressListController(readingAttemptRepository)

app.use(
  "/api/attempt",
  attemptRouter({
    audio: attemptAudioController,
    detail: attemptDetailController,
    inProgress: attemptInProgressListController,
    submit: attemptSubmitController,
  })
)
```

### `apps/api/test/fixture/passage-repository-mock.ts`（足す）

既定の戻り値は付けない（ほかの mock と同じ形）。`findIncompletePublishedIds` を呼ぶ `getPassageList.test.ts` は `beforeEach` で `mockResolvedValue([])` を決める。

```typescript
  findIncompletePublishedIds: vi.fn<PassageRepository["findIncompletePublishedIds"]>(),
  findAliveInProgressByUser: vi.fn<ReadingAttemptRepository["findAliveInProgressByUser"]>(),
```

### 結果の画面の「もう一度解く」（D56 の後に足した分）

`packages/schema/src/api-schema/attempt.ts` の `attemptPassageSchema` に足す（`id` の次、キーの順）。

```typescript
  is_published: z.boolean(),
```

`apps/api/src/repository/passage-repository.ts` の `AttemptContent` に `isPublished: boolean` を足し、`apps/api/src/repository/drizzle/passage-repository.ts` の `findAttemptContentById` で読む。

```typescript
      .select({ isPublished: sql<boolean>`${buildPublishedPassageCondition()}`, passage: passages, source: PASSAGE_SOURCE_COLUMNS })
```

`apps/api/src/service/attempt-service.ts` の `AttemptPassageView` に `isPublished: boolean` を足し、`buildPassageView` は `AttemptContent` を受けて `isPublished` を写す。`startAttempt` の新しく作る前の確認も、`status` ではなく `isPublished` で見る（挑戦中の再開の後）。

```typescript
  if (!content.isPublished) {
    logger.debug("AttemptService: Passage is not published", { passageId: input.passageId, status: content.passage.status })
    return err(notFoundError("Passage not found"))
  }
```

`apps/api/src/controller/attempt/mapper.ts` は `is_published: passage.isPublished` を足す。

`apps/web/src/features/attempt/attempt-retry.ts`（新規）。

```typescript
import type { AttemptPassage } from "@repo/api-schema"

export const buildRetryHref = (passage: Pick<AttemptPassage, "id" | "is_published">): string | null =>
  passage.is_published ? `/passages/${passage.id}` : null
```

`apps/web/src/components/features/attempt/ResultScreen.tsx` は `retryHref` をこれで作り、`null` なら「もう一度解く」の `ButtonLink`（上部バーと下端の区画の 2 か所）を出さない。

### `apps/web/src/features/attempt/attempt-expiry.ts`（新規）

#181（M1-12a）が `components/features/passage/resume-text.ts` に置いた期限の関数（`summarizeExpiry`・`buildExpiryText`）をここに移し、`buildExpiryText` は `describeAttemptExpiry` と 1 つにする（D60。#181 が先にマージされたので、この PR の main の merge でまとめた）。`ResumeNotice`（文）・`ResumeSummary`（区画の 1 行の時間と期限が近いか）・ホームの `home-state.ts` は、ここから import する。残り時間の `describeRemaining`・`buildRemainingText` は `resume-text.ts` に残す。`summarizeExpiry` のテストは `resume-text.test.ts` から `attempt-expiry.test.ts` に移す。

```typescript
const HOUR_MS = 60 * 60 * 1000

export type ExpirySummary = { hours: number, isSoon: false } | { isSoon: true }

/**
 * 時間は切り上げる。1 時間未満は時間を出さず、期限が近いことにする
 */
export const summarizeExpiry = (remainingMs: number): ExpirySummary =>
  remainingMs < HOUR_MS ? { isSoon: true } : { hours: Math.ceil(remainingMs / HOUR_MS), isSoon: false }

export const describeAttemptExpiry = (remainingMs: number): string => {
  const expiry = summarizeExpiry(remainingMs)
  return expiry.isSoon ? "あと 1 時間以内に期限切れになります。" : `あと ${expiry.hours} 時間で期限切れになります。`
}
```

### `apps/web/src/features/attempt/attempt.api.ts`（足す）

```typescript
  getInProgressList: async (): Promise<GetInProgressAttemptsResponse> => {
    const raw = await apiClient.get<unknown>("/api/attempt/in-progress")
    return getInProgressAttemptsResponseSchema.parse(raw)
  },
```

### `apps/web/src/features/home/home-state.ts`（変える）

`ResumableAttempt` に `remainingMs` を足し、`RESUMABLE_SCAN_LIMIT` を消す。

```typescript
export type ResumableAttempt = {
  attemptId: number
  remainingMs: number
  title: string
}

export const resolveHomePrimaryAction = ({ resumable, state }: { resumable: ResumableAttempt | null, state: HomeState }): HomePrimaryAction => {
  if (resumable === null) return HOME_PRIMARY_ACTIONS[state]
  return {
    caption: `「${resumable.title}」の続きに戻ります。${describeAttemptExpiry(resumable.remainingMs)}`,
    heading: "挑戦中の問題を仕上げましょう",
    href: `/attempts/${resumable.attemptId}`,
    label: "挑戦を続ける",
  }
}

export const findResumableAttempt = (response: GetInProgressAttemptsResponse): ResumableAttempt | null => {
  const [first] = response.attempts
  if (!first) return null
  return {
    attemptId: first.id,
    remainingMs: Date.parse(first.expires_at) - Date.parse(response.server_now),
    title: first.passage.title,
  }
}
```

### `apps/web/src/app/(with-nav)/(home)/page.tsx`（変える）

問題の一覧の代わりに挑戦中の一覧を取る（`EMPTY_PASSAGE_FILTER`・`passageApi`・`RESUMABLE_SCAN_LIMIT` の import を外す）。

```tsx
export default async function HomePage() {
  const [stats, vocabularySummary, inProgress] = await Promise.all([
    getUserStats(),
    vocabularyApi.getSummary().catch(() => null),
    attemptApi.getInProgressList().catch(() => null),
  ]).catch(redirectIfSessionRejected)

  const isTodayStudied = hasStudiedToday(stats.streak)
  const vocabularyDueCount = vocabularySummary?.due_count ?? null
  const state = determineHomeState({ attemptCount: stats.totals.attempt_count, hasStudiedToday: isTodayStudied, vocabularyDueCount })
```

## 動作確認

### テスト

| 区分 | ファイル | 確かめること |
| --- | --- | --- |
| Repository | `apps/api/test/repository/reading-attempt-repository.test.ts` | 問題の状態を問わず期限内の挑戦中を順に返す。ちょうど aliveSince・提出済み・期限切れの状態・他人・難易度の無い問題は返さない |
| Repository | `apps/api/test/repository/passage-repository.test.ts` | `findIncompletePublishedIds` の id と順と件数。壊れた行が一覧・件数・タグ・詳細・ランダムのどれでも公開中にならず、throw しない |
| Service | `apps/api/test/service/attempt-service/listInProgressAttempts.test.ts` | 期限と server_now を付ける。期限の過ぎた行を書き換えない |
| Service | `apps/api/test/service/passage-service/getPassageList.test.ts` | 壊れた行があっても一覧を返し、id を warn に出す |
| Controller | `apps/api/test/controller/attempt/in-progress.test.ts` | 200 の形と順（非公開・公開日時の無い問題の挑戦も返す）。非公開に戻された問題の挑戦中を返し、挑戦の取得と提出まで進める。期限切れ（開始から 24 時間と 1 秒）・提出済み・他人は返さない、401。`/:id` と同じ router でも 400 にならない（登録の順を入れ替えると落ちる） |
| Controller | `apps/api/test/controller/passage/list.test.ts` | 壊れた行があっても 200 で、ページの区切りと件数がそろう |
| Repository | `apps/api/test/repository/passage-repository.test.ts` の `findAttemptContentById` | 下書きは `isPublished: false`。公開中なら必ずある列が NULL の公開中の行も false、そろった公開中の行は true |
| Controller | `apps/api/test/controller/attempt/start.test.ts`・`detail.test.ts`・`submit.test.ts`・`in-progress.test.ts` | 公開中の問題の `passage` に `is_published: true`。非公開に戻された問題の挑戦の取得と提出は `is_published: false` |
| Controller・Service | `apps/api/test/controller/attempt/start.test.ts`・`apps/api/test/service/attempt-service/startAttempt.test.ts` | 公開中なのに公開日時・難易度・制限時間のどれかが NULL の問題では、挑戦を作らずに 404（`reading_attempts` テーブルに行が増えない）。直す前は 201 か 500 で落ちる（E7） |
| web | `apps/web/test/features/attempt/attempt-retry.test.ts` | 公開中なら開始確認、公開中でなければ null |
| web | `apps/web/test/features/home/home-state.test.ts`・`apps/web/test/features/attempt/attempt-expiry.test.ts`・`apps/web/test/components/features/home/TodayPanel.test.tsx` | 先頭の挑戦と残り、下の文の期限、時間の切り上げと 1 時間未満 |

Controller のテスト（抜粋）。

```typescript
describe("GET /api/attempt/in-progress", () => {
  describe("正常系", () => {
    it("自分の期限内の挑戦中を、問題の状態やほかの問題の壊れたデータに引きずられず、先に期限が切れる順に返す", async () => {
      const { incomplete, published, unpublished } = await insertPassages()
      const { token, user } = await createTestUser()
      const now = Date.now()
      const later = await insertReadingAttempt(published.id, { startedAt: new Date(now - 60 * 1000), userId: user.id })
      const earlier = await insertReadingAttempt(unpublished.id, { startedAt: new Date(now - DAY_MS + 60 * 1000), userId: user.id })
      const middle = await insertReadingAttempt(incomplete.id, { startedAt: new Date(now - 2 * 60 * 60 * 1000), userId: user.id })

      const res = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        attempts: [
          {
            id: earlier.id,
            expires_at: new Date(earlier.startedAt.getTime() + DAY_MS).toISOString(),
            passage: { id: unpublished.id, title: "Unpublished passage" },
            started_at: earlier.startedAt.toISOString(),
          },
          {
            id: middle.id,
            expires_at: new Date(middle.startedAt.getTime() + DAY_MS).toISOString(),
            passage: { id: incomplete.id, title: "Incomplete passage" },
            started_at: middle.startedAt.toISOString(),
          },
          {
            id: later.id,
            expires_at: new Date(later.startedAt.getTime() + DAY_MS).toISOString(),
            passage: { id: published.id, title: "Published passage" },
            started_at: later.startedAt.toISOString(),
          },
        ],
        server_now: expect.any(String),
      })
    })

    it("非公開に戻された問題の挑戦中も返し、そこから挑戦の取得と提出まで進める（提出後は返さない）", async () => {
      const { passage } = await insertGeneratedPassage({ publishedAt: new Date("2026-10-12T03:00:00.000Z"), status: "published" })
      const { token } = await createTestUser()
      const started = await request(app).post(`/api/passage/${passage.id}/attempt`).set("Authorization", `Bearer ${token}`)
      await testDb.update(passages).set({ status: "draft" }).where(eq(passages.id, passage.id))

      const listed = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)
      const detail = await request(app).get(`/api/attempt/${started.body.id}`).set("Authorization", `Bearer ${token}`)
      const submitted = await request(app)
        .post(`/api/attempt/${started.body.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 60, answers: [], translated_block_count: 0, word_lookups: [] })
      const afterSubmit = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      const expectedPassage = { id: passage.id, difficulty: passage.difficulty, title: passage.title, word_count: passage.wordCount }
      expect(started.status).toBe(201)
      expect(started.body.passage).toEqual({ ...expectedPassage, is_published: true })
      expect(listed.body).toEqual({
        attempts: [
          {
            id: started.body.id,
            expires_at: started.body.expires_at,
            passage: { id: passage.id, title: passage.title },
            started_at: started.body.started_at,
          },
        ],
        server_now: expect.any(String),
      })
      expect(detail.status).toBe(200)
      expect(detail.body).toMatchObject({ id: started.body.id, status: "in_progress" })
      expect(detail.body.passage).toEqual({ ...expectedPassage, is_published: false })
      expect(submitted.status).toBe(200)
      expect(submitted.body).toMatchObject({ id: started.body.id, status: "submitted" })
      expect(submitted.body.passage).toEqual({ ...expectedPassage, is_published: false })
      expect(afterSubmit.body).toEqual({ attempts: [], server_now: expect.any(String) })
    })

    it("/:id と同じ router でも in-progress を挑戦の id として読まない（400 にしない）", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ attempts: [], server_now: expect.any(String) })
    })

    it("期限の過ぎた挑戦中・提出済み・期限切れ・他人の挑戦中は返さない（境界値: 開始から 24 時間と 1 秒）", async () => {
      const { incomplete, published, unpublished } = await insertPassages()
      const { token, user } = await createTestUser()
      const { user: otherUser } = await createTestUser()
      await insertReadingAttempt(published.id, { startedAt: new Date(Date.now() - DAY_MS - 1000), userId: user.id })
      await insertSubmittedAttempt(unpublished.id, user.id, 3)
      await insertReadingAttempt(incomplete.id, { status: "expired", userId: user.id })
      await insertReadingAttempt(incomplete.id, { userId: otherUser.id })

      const res = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ attempts: [], server_now: expect.any(String) })
    })
  })

  describe("異常系", () => {
    it("トークンが無ければ 401", async () => {
      const res = await request(app).get("/api/attempt/in-progress")

      expect(res.status).toBe(401)
    })
  })
})
```

Repository のテスト（抜粋）。

```typescript
  describe("findAliveInProgressByUser", () => {
    describe("正常系", () => {
      it("そのユーザーの期限内の挑戦中を、問題の状態を問わず started_at → id の昇順（先に期限が切れる順）に、問題の題と一緒に返す", async () => {
        const source = await insertPassageSource()
        const document = await insertPassageDocument(source.id)
        const published = await insertPublishedPassage(document.id, { title: "Published passage" })
        const unpublished = await insertPassage(document.id, { status: "draft", title: "Unpublished passage" })
        const incomplete = await insertPassage(document.id, { publishedAt: null, status: "published", title: "Incomplete passage" })
        const user = await insertAttemptUser()
        const later = await insertReadingAttempt(published.id, { startedAt: at("2026-10-12T10:00:00.000Z"), userId: user.id })
        const earlier = await insertReadingAttempt(unpublished.id, { startedAt: at("2026-10-12T00:00:00.001Z"), userId: user.id })
        const sameStart = await insertReadingAttempt(incomplete.id, { startedAt: at("2026-10-12T10:00:00.000Z"), userId: user.id })

        const found = await readingAttemptRepository.findAliveInProgressByUser(user.id, ALIVE_SINCE)

        expect(found).toEqual([
          { id: earlier.id, passageId: unpublished.id, passageTitle: "Unpublished passage", startedAt: at("2026-10-12T00:00:00.001Z") },
          { id: later.id, passageId: published.id, passageTitle: "Published passage", startedAt: at("2026-10-12T10:00:00.000Z") },
          { id: sameStart.id, passageId: incomplete.id, passageTitle: "Incomplete passage", startedAt: at("2026-10-12T10:00:00.000Z") },
        ])
      })
    })

    describe("異常系", () => {
      it("ちょうど aliveSince に開始した挑戦中・提出済み・期限切れの状態・他人の挑戦中・難易度の無い問題の挑戦中は返さない（境界値）", async () => {
        const [passage, otherPassage, thirdPassage, fourthPassage] = await insertPublishedPassages(4)
        const noDifficulty = await insertPassage(passage.sourceDocumentId, { difficulty: null, status: "published" })
        const user = await insertAttemptUser()
        await insertReadingAttempt(passage.id, { startedAt: ALIVE_SINCE, userId: user.id })
        await insertSubmittedAttempt(otherPassage.id, user.id, 3, { startedAt: at("2026-10-12T10:00:00.000Z") })
        await insertReadingAttempt(thirdPassage.id, { startedAt: at("2026-10-12T10:00:00.000Z"), status: "expired", userId: user.id })
        await insertReadingAttempt(fourthPassage.id, { startedAt: at("2026-10-12T10:00:00.000Z") })
        await insertReadingAttempt(noDifficulty.id, { startedAt: at("2026-10-12T10:00:00.000Z"), userId: user.id })

        expect(await readingAttemptRepository.findAliveInProgressByUser(user.id, ALIVE_SINCE)).toEqual([])
      })
    })
  })
```

一覧の壊れた行のテスト（抜粋。直す前は 500 で落ちる）。

```typescript
    it("公開中なのに公開日時・難易度・制限時間が NULL の行があっても 500 にせず、その行を除いてページと件数を返す", async () => {
      const { go, react, rust } = await insertPublishedSet()
      const document = await insertPassageDocument((await insertPassageSource({ tags: ["incomplete-only"] })).id)
      await insertPassage(document.id, { publishedAt: null, status: "published" })
      await insertPublishedPassage(document.id, { difficulty: null, publishedAt: at("2026-10-11T12:00:00.000Z") })
      await insertPublishedPassage(document.id, { publishedAt: at("2026-10-10T12:00:00.000Z"), timeLimitSeconds: null })
      const { token } = await createTestUser()

      const page1 = await request(app).get("/api/passage?limit=2").set("Authorization", `Bearer ${token}`)
      const page2 = await request(app)
        .get("/api/passage")
        .query({ cursor: page1.body.next_cursor, limit: 2 })
        .set("Authorization", `Bearer ${token}`)

      expect(page1.status).toBe(200)
      expect(page1.body).toEqual({
        next_cursor: expect.any(String),
        passages: [expect.objectContaining({ id: go.id }), expect.objectContaining({ id: rust.id })],
        tags: ["frontend", "go", "react", "rust"],
        total_count: 3,
      })
      expect(page2.status).toBe(200)
      expect(page2.body).toEqual({
        next_cursor: null,
        passages: [expect.objectContaining({ id: react.id })],
        tags: ["frontend", "go", "react", "rust"],
        total_count: 3,
      })
    })
```

api のテストは worktree ごとのテストの DB で流す（`TEST_DB_NAME=tech-english_a_test TEST_REDIS_DB=2 pnpm --filter api test`）。

### D3 のシナリオ

| シナリオ | ユーザーとデータ | 手順 | 期待する結果 |
| --- | --- | --- | --- |
| 正常（挑戦中 1 つ） | alice。問題を開始して解答の画面を閉じる | `/` を開き、主要ボタンを押す | 「挑戦を続ける」、下の文「「題」の続きに戻ります。あと N 時間で期限切れになります。」。押すと解答の画面 |
| 正常（挑戦中 2 つ） | alice。問題 A を開始し、続けて別の問題 B を開始する（公開中が 1 件なら別の問題を一時的に公開する） | `/` | 先に始めた A に戻る |
| 正常（非公開に戻された問題） | alice。問題 A を開始してから、A を下書きに戻す | `/` → 「挑戦を続ける」→ 回答して提出 | A の「挑戦を続ける」が出て（一覧から探していた M1-7 では出なかった）、解答の画面で続きを解き、提出して結果の画面まで進む |
| 境界（期限切れ） | alice。挑戦の `started_at` を 25 時間前にずらす | `/` | 挑戦への案内が消え、状態ごとの主要ボタン |
| 正常（非公開の問題の結果の画面） | alice。上の「非公開に戻された問題」で提出した挑戦と、公開中の問題 119 で提出した挑戦 | 2 つの結果の画面を 375・1280 で開く | 非公開の問題では「もう一度解く」が無く（375 の下端は「次の問題を解く」だけ）、公開中の問題では `/passages/119` への「もう一度解く」がある |
| エラー（壊れた行） | alice。別の問題を `status` だけ `published` にする（`published_at` カラムは NULL のまま） | `/passages` と `/` | 一覧は 500 にならず、その行を除いて出る。api のログに warn。ホームの挑戦中も見失わない |
| エラー（401） | なし | `curl` でトークン無しに `GET /api/attempt/in-progress` | 401 |

スクリーンショットは M1-7 の 04・09・10 に当たる挑戦中の画面を `docs/screenshots/web-in-progress-attempts/` に撮り直す（375・1280）。

## 完了条件

| 完了条件 | 確かめ方 |
| --- | --- |
| 期限切れ・提出済み・他人の挑戦を返さない | Repository と Controller のテスト |
| 先に期限が切れる順 | Repository と Controller のテスト |
| ほかの問題のデータが壊れていても失敗しない。問題の一覧の API も壊れた 1 行で 500 にならない | Repository・Controller のテスト（直す前に落ちることを確かめる）と D3 のエラー |
| 401 | Controller のテスト |
| レスポンスのスキーマ（`@repo/api-schema`） | `getInProgressAttemptsResponseSchema`。Controller が `parseResponse` で検証する |
| ホームの挑戦中の画面を撮り直す | スクリーンショット |
| 公開中でない問題の結果の画面で「もう一度解く」を出さない | `attempt-retry.test.ts` と D3 の「非公開の問題の結果の画面」 |
| 公開中なのに必須の列が NULL の問題で、挑戦の開始が挑戦を作らずに 404 を返す | Controller と Service のテスト（直す前に落ちることを確かめる） |

## 次の step での利用

- **M2-5（ホームのボード）**: 主要ボタンは挑戦中があればこの API の先頭に戻し、無ければ現在地のマスへ（`resolveHomePrimaryAction` の分岐はそのまま）
- **回答数**: 途中の回答をサーバーに保存する仕組みを作るとき（別の端末で続きを開くなど）に、この API に足す
- **DB の CHECK 制約**: 公開中なら公開日時・難易度・制限時間が NOT NULL、を migration で足すときに、`buildPublishedPassageCondition` と `findIncompletePublishedIds` の warn を見直す
