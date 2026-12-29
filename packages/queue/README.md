# @repo/queue

ジョブキューの抽象（`JobQueue<T>`・`JobProcessor<T>`）と、その BullMQ の実装を提供する package。api・cron がジョブを積み（producer）、worker が取り出して処理する。積むのは「何をするか」のデータ（payload）だけで、処理の中身は worker が持つ。

## 目次

- [設計思想](#設計思想)
- [分け方](#分け方)
- [使い方](#使い方)

## 設計思想

- **producer とジョブの処理は interface だけを知る。** BullMQ の型は使わない。SQS・Cloud Tasks などに乗り換えるときは、この package に同じ interface の実装を足し、各 app の起動の処理で組み立てを替えるだけで、producer とジョブの処理は変わらない
- **組み立ては各 app に任せる。** producer と worker で作り方が違い、実装ごとに要る client（Redis・SQS など）も違うので、1 つの factory にはまとめない
- **Queue 名・payload の型・jobId の作り方は、ジョブごとにこの package で持つ。** producer と worker が同じ名前と型を使い、食い違わないようにするため。jobId は payload から決まる値にし、同じジョブを 2 回積んでも 1 つになるようにする
- **Redis の障害でプロセスを落とさない。** BullMQ の Queue・Worker は障害時に `error` を出し、受ける処理が無いとプロセスが落ちるので、この package の中で必ず受けてログに出す
- **アラートは、もうリトライされない失敗だけにする。** リトライの余地がある失敗は warn、試行回数を使い切った失敗と、リトライしない失敗（`UnrecoverableError`）だけを error でログに出す
- **BullMQ の OTel の計装は、`@repo/otel` ではなくこの package に置く。** BullMQ の計装は SDK に登録できず、Queue・Worker を作るときに渡すものだから。app は何もしなくてよい（記録するものは [`docs/tech-stack/opentelemetry.md`](../../docs/tech-stack/opentelemetry.md#bullmq-のジョブは積んだリクエストと同じトレースになる)）

## 分け方

- 実装に依らない interface と型
- BullMQ の実装（`bullmq/`）。producer の `BullMQJobQueue` と worker を起動する `startBullMQWorker`、queue の状態ごとのジョブの数を記録する `startJobCountsRecorder`、それらに渡す OTel の計装を、ファイルを分けて置く
- ジョブごとの定義（Queue 名・payload の型・jobId の作り方）

## 使い方

producer（api・cron）は `JobQueue<T>` としてジョブを積む。

```ts
import { BullMQJobQueue, buildCollectSourceJobId, COLLECT_SOURCE_QUEUE_NAME, type CollectSourceJobData, type JobQueue } from "@repo/queue"
import { createRedisClient } from "@repo/redis"

const redis = createRedisClient({ options: { maxRetriesPerRequest: null }, url: env.REDIS_URL })
const queue: JobQueue<CollectSourceJobData> = new BullMQJobQueue(redis, COLLECT_SOURCE_QUEUE_NAME)

await queue.enqueue({ runId: 42 }, { jobId: buildCollectSourceJobId(42) })
```

ジョブを処理する側（ハンドラの書き方・冪等性・新しい Queue の足し方）は [`apps/worker/CLAUDE.md`](../../apps/worker/CLAUDE.md)。
