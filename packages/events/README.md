# @repo/events

ユーザー行動イベントの **送出抽象** を提供する共通パッケージ。送出の入力の型（`TrackEventInput`）と `EventTracker` interface を定義し（イベント名の集合 `EVENT_NAMES` と型 `EventName` は `@repo/domain`）、`createEventTracker` で実装を作る。`type: "queue"` なら Queue 経由で送出し、`type: "none"` ならイベントを捨てる（worker を動かさない環境用。api の `EVENT_TRACKER_TYPE=none`）。

書き込み先（ClickHouse）は knows しない。それは `@repo/data-warehouse` と `apps/worker` の責務。

## 目次

- [設計の意図](#設計の意図)
- [役割](#役割)
- [重複排除は eventId の採番場所で決まる](#重複排除は-eventid-の採番場所で決まる)
- [イベントを追加する](#イベントを追加する)
- [使い方](#使い方)
- [関連](#関連)

## 設計の意図

**分析のためにユーザーのリクエストを失敗させない。** そのために送出を fire-and-forget にしている。

> 💡 **なぜ `track()` の戻り値が `Promise<void>` ではなく `void` なのか**
> `Promise` を返すと呼び出し側が `await` できてしまい、Redis が落ちているときにメモの保存が遅延したり失敗したりする。**戻り値を `void` にすることで型レベルで await を不可能にしている。** 失敗は実装側が catch して `logger.error` に落とす（欠落は許容し、検知はログで行う）。

```ts
// types/event-tracker.ts ── 戻り値が void なのは意図的
export interface EventTracker {
  flush(): Promise<void>
  track(input: TrackEventInput): void
  trackAll(inputs: TrackEventInput[]): void
}
```

> 💡 **`flush()` は service から呼ばない**
> 送出中のイベントが終わるまで待つメソッドで、reject しない。レスポンスを返した時点で実行環境が凍結される Lambda で、送出が途中で止まらないようにするためのもの。api の middleware（`FLUSH_EVENTS_BEFORE_RESPONSE=true` のときだけ登録）がレスポンスの直前に待つ。service の「await しない」は変わらない。

> 💡 **なぜ interface を挟むのか**
> service 層を transport から切り離すため。現状は Queue 経由だが、「アプリケーションログに吐いてログ基盤で ClickHouse に流す」方式へ切り替えても **service 層は無変更**で済む。

## 役割

- `TrackEventInput` の `name` を `@repo/domain` の `EventName`（文字列リテラルの union）にし、未定義のイベント名をコンパイル時に弾く
- `EventTracker` interface で送出を抽象化し、api / web / worker が transport を knows しないようにする
- `eventId` / `occurredAt` を実装側で埋め、呼び出し元に書かせない
- 実装は `createEventTracker` で作り、app に実装の class を見せない

## 重複排除は eventId の採番場所で決まる

配送は BullMQ 経由で **at-least-once** なので、worker が insert 後にクラッシュすると同じイベントが 2 回届く。ClickHouse 側は `event_id` をキーに畳むが（[`docs/tech-stack/clickhouse/query.md`](../../docs/tech-stack/clickhouse/query.md#events-テーブル)）、**それが効くかは採番場所で決まる**。

| 採番場所 | 再配信時 | 結果 |
| --- | --- | --- |
| **enqueue 時（採用）** | 同じ `eventId` が再送される | ReplacingMergeTree が畳める |
| worker 側 | 再配信ごとに別 `eventId` になる | **畳めず重複が残る** |

そのため `QueueEventTracker` が enqueue のタイミングで `randomUUID()` を振っている。worker 側に採番を移してはいけない。

## イベントを追加する

`domain/core/src/const/event.ts` の `EVENT_NAMES` に足す（業務の値の集合なので、正本は domain に置く）。`EventName` はここから作る union 型なので、足さずに使うと型エラーになる。

web / mobile から `POST /api/events` で送るイベントは、同じファイルの `CLIENT_REPORTABLE_EVENT_NAMES` にも足す。`@repo/api-schema` の `createEventRequestSchema` は、この定数から作る。

## 使い方

tracker は app の起動の処理で `createEventTracker` に `type` を渡して作る（`queue` なら `createJobQueue` で作った queue も渡す）。service 層は `EventTracker` を deps で受け取り、**操作が成功したときだけ**記録する。失敗も記録したい場合は別イベントにする（成功イベントに成否フラグを混ぜると集計時に事故る）。

```ts
export const acknowledgePathCelebrations = async (
  input: { tileKeys: string[]; userId: number },
  repo: { learningPathRepository: LearningPathRepository },
  deps: { eventTracker: EventTracker; now: Date },
): Promise<Result<LearningPathCompletion[]>> => {
  const celebratedCompletions = await repo.learningPathRepository.markCelebrated(input.userId, [...new Set(input.tileKeys)], deps.now)
  // 記録が成功したあとで送出する。await しない
  deps.eventTracker.trackAll(celebratedCompletions.map((completion) => ({
    name: "path_celebration_viewed",
    properties: { tile_key: completion.tileKey },
    source: "api",
    userId: input.userId,
  })))
  return ok(celebratedCompletions)
}
```

テストでは、送出を貯めるだけの fake（`EventTracker` を実装したもの）を DI して検証する。送出を確かめないテストには `createEventTracker({ type: "none" })` を渡す。**service 層のユニットテストに Redis も ClickHouse も要らない**。

## 関連

- [`packages/queue/`](../queue) — 配送の抽象（BullMQ）
- [`packages/data-warehouse/`](../data-warehouse) — 書き込み先の抽象と重複対策の詳細
- [`apps/api/CLAUDE.md`](../../apps/api/CLAUDE.md) — service 層での送出ルール（`userId` の扱い / optional 認証）
- [`apps/worker/CLAUDE.md`](../../apps/worker/CLAUDE.md) — 消費側の実装
