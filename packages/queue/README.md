# @repo/queue

ジョブキューの抽象（`JobQueue<T>`・`JobProcessor<T>`）と、その BullMQ の実装を提供する package。api がジョブを積み（producer）、worker が取り出して処理する。積むのは「何をするか」のデータ（payload）だけで、処理の中身は worker が持つ。

## 目次

- [設計思想](#設計思想)
- [分け方](#分け方)
- [使い方](#使い方)

## 設計思想

- **producer とジョブの処理は interface だけを知る。** BullMQ の型は使わない。SQS・Cloud Tasks などに乗り換えるときは、この package に同じ interface の実装を足して factory の `type` を増やし、各 app の起動の処理の `QueueConnection` を替えるだけで、producer とジョブの処理は変わらない
- **どの実装を使うかは、各 app の起動の処理で 1 回だけ決める。** 実装の `type` と、その実装に要る client（BullMQ なら Redis）を `QueueConnection` にまとめ、起動の処理で 1 つ作ってすべての factory に渡す。積む側（api）と処理する側（worker）は同じ実装にする。違うと、積んだジョブを誰も取り出さない。`type` は app ごとに書くので、実装を替えるときは、積む側と処理する側の app の `QueueConnection` を同じ PR で替える
- **積む側・処理する側・ジョブの数の記録で factory を分ける。** 積む側と処理する側は作り方も使う app も違うので、1 つの factory にはまとめない。ジョブの数の記録は運用の観測のための部品で、ジョブの処理と役割が違うので、処理する側に含めない。BullMQ の実装は export せず、app は factory だけを使う
- **Queue 名・payload の型・jobId の作り方は、ジョブごとにこの package で持つ。** producer と worker が同じ名前と型を使い、食い違わないようにするため。jobId は payload から決まる値にし、同じジョブを 2 回積んでも 1 つになるようにする
- **Redis の障害は、この package の中で受けてロガーに出す。** BullMQ の Queue・Worker は Redis の瞬断などで `error` を出す。BullMQ 6 は、`error` にリスナが無いと例外を投げずに `console.error` に出すだけで、プロセスは落ちないが、ロガー（`@repo/logger`）を通らないので、値を伏せる処理も OTLP での送信も通らない
- **アラートは、もうリトライされない失敗だけにする。** リトライの余地がある失敗は warn、試行回数を使い切った失敗と、リトライしない失敗（`UnrecoverableError`）だけを error でログに出す
- **BullMQ の OTel の計装は、`@repo/otel` ではなくこの package に置く。** BullMQ の計装は SDK に登録できず、Queue・Worker を作るときに渡すものだから。app は何もしなくてよい（記録するものは [`docs/tech-stack/opentelemetry.md`](../../docs/tech-stack/opentelemetry.md#bullmq-のジョブは積んだリクエストと同じトレースになる)）

## 分け方

- 型（`types/`）。実装に依らない interface と型と、どの実装を使うかとその実装の client（`QueueConnection`）。積む側・処理する側・ジョブの数の記録・`QueueConnection` で、ファイルを分けて置く
- factory。設定の `type` に合わせて実装を作る
- BullMQ の実装（`bullmq/`）。積む側・処理する側・ジョブの数の記録と、それらに渡す OTel の計装を、ファイルを分けて置く。package の外には export しない
- ジョブごとの定義（Queue 名・payload の型・jobId の作り方）

## 使い方

producer（api）は `JobQueue<T>` としてジョブを積む。

```ts
import { buildCollectSourceJobId, COLLECT_SOURCE_QUEUE_NAME, type CollectSourceJobData, createJobQueue, type QueueConnection } from "@repo/queue"
import { createRedisClient } from "@repo/redis"

const redis = createRedisClient({ options: { maxRetriesPerRequest: null }, url: env.REDIS_URL })
const queueConnection: QueueConnection = { redis, type: "bullmq" }
const queue = createJobQueue<CollectSourceJobData>({ ...queueConnection, queueName: COLLECT_SOURCE_QUEUE_NAME })

await queue.enqueue({ runId: 42 }, { jobId: buildCollectSourceJobId(42) })
```

ジョブを処理する側（ハンドラの書き方・冪等性・新しい Queue の足し方）は [`apps/worker/CLAUDE.md`](../../apps/worker/CLAUDE.md)。
