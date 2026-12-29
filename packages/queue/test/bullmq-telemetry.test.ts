import { context, metrics, propagation, SpanKind, SpanStatusCode, trace } from "@opentelemetry/api"
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks"
import { W3CTraceContextPropagator } from "@opentelemetry/core"
import { DataPointType, MeterProvider, MetricReader } from "@opentelemetry/sdk-metrics"
import { InMemorySpanExporter, SimpleSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace"
import { Queue, UnrecoverableError, Worker } from "bullmq"

import type { Redis } from "@repo/redis"

import { BullMQJobQueue, startBullMQWorker, startJobCountsRecorder } from "../src/bullmq"
import type { JobConsumer } from "../src/types/job-consumer"

import { cleanupQueueKeys, createTestRedis, waitUntil } from "./helper"

type TestJobData = { value: string }

const QUEUE_NAME = "test-bullmq-telemetry"

/**
 * テストから好きなときにメトリクスを読むための MetricReader。送り先を持たない
 */
class TestMetricReader extends MetricReader {
  /**
   * 送り先が無いので何もしない
   */
  protected async onForceFlush(): Promise<void> {
    return Promise.resolve()
  }

  /**
   * 送り先が無いので何もしない
   */
  protected async onShutdown(): Promise<void> {
    return Promise.resolve()
  }
}

const spanExporter = new InMemorySpanExporter()
const tracerProvider = new TracerProvider({ spanProcessors: [new SimpleSpanProcessor({ exporter: spanExporter })] })
const metricReader = new TestMetricReader()
const meterProvider = new MeterProvider({ readers: [metricReader] })

let redis: Redis
let consumer: JobConsumer | undefined

/**
 * NodeSDK が起動時に登録するものをそろえる。propagator が無いと、積んだジョブにトレースの文脈が入らない
 */
beforeAll(() => {
  context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable())
  propagation.setGlobalPropagator(new W3CTraceContextPropagator())
  trace.setGlobalTracerProvider(tracerProvider)
  metrics.setGlobalMeterProvider(meterProvider)
})

afterAll(async () => {
  await tracerProvider.shutdown()
  await meterProvider.shutdown()
  trace.disable()
  metrics.disable()
  propagation.disable()
  context.disable()
})

beforeEach(async () => {
  redis = createTestRedis()
  await cleanupQueueKeys(redis, QUEUE_NAME)
  spanExporter.reset()
})

afterEach(async () => {
  vi.restoreAllMocks()
  await consumer?.close()
  consumer = undefined
  await cleanupQueueKeys(redis, QUEUE_NAME)
  await redis.quit()
})

/**
 * 送り終えた span から、名前が spanName のものを探す
 */
const findFinishedSpan = (spanName: string) =>
  spanExporter.getFinishedSpans().find((span) => span.name === spanName)

/**
 * 今までに記録したメトリクスから、名前が metricName のものを探し、その種類（gauge・histogram など）と、テストの queue の data point を返す
 */
const collectQueueDataPoints = async (metricName: string) => {
  const { resourceMetrics } = await metricReader.collect()
  const metric = resourceMetrics.scopeMetrics
    .flatMap((scopeMetrics) => scopeMetrics.metrics)
    .find((scopeMetric) => scopeMetric.descriptor.name === metricName)
  return {
    dataPointType: metric?.dataPointType,
    dataPoints: (metric?.dataPoints ?? []).filter(
      (dataPoint) => dataPoint.attributes["bullmq.queue.name"] === QUEUE_NAME,
    ),
  }
}

/**
 * 今までに記録した処理時間の histogram のうち、テストの queue で完了したジョブの記録の数を返す
 */
const countCompletedJobDurations = async (): Promise<number> => {
  const { dataPoints } = await collectQueueDataPoints("bullmq.job.duration")
  return dataPoints
    .filter((dataPoint) => dataPoint.attributes["bullmq.job.state"] === "completed")
    .reduce((sum, dataPoint) => sum + (typeof dataPoint.value === "object" ? dataPoint.value.count : 0), 0)
}

/**
 * Redis サーバーにつながっている接続のうち、名前が connectionName のものの数を返す
 */
const countNamedRedisConnections = async (client: Redis, connectionName: string): Promise<number> => {
  const clientList = String(await client.client("LIST"))
  return clientList.split("\n").filter((line) => line.includes(` name=${connectionName} `)).length
}

describe("BullMQ の OTel の計装", () => {
  describe("トレース", () => {
    it("span の中で積んだジョブは、積んだ span と同じトレースで処理され、処理の span の親は積んだ span になる", async () => {
      const processorTraceIds: string[] = []
      consumer = startBullMQWorker<TestJobData>(redis, {
        processor: async () => {
          processorTraceIds.push(trace.getActiveSpan()?.spanContext().traceId ?? "")
        },
        queueName: QUEUE_NAME,
      })
      const queue = new BullMQJobQueue<TestJobData>(redis, QUEUE_NAME)

      const requestTraceId = await trace.getTracer("test").startActiveSpan("POST /api/events", async (span) => {
        await queue.enqueue({ value: "hello" })
        span.end()
        return span.spanContext().traceId
      })
      await queue.close()

      await waitUntil(() => findFinishedSpan(`process ${QUEUE_NAME}`) !== undefined)
      const enqueueSpan = findFinishedSpan(`add ${QUEUE_NAME}.${QUEUE_NAME}`)
      const processSpan = findFinishedSpan(`process ${QUEUE_NAME}`)

      expect(processorTraceIds).toEqual([requestTraceId])
      expect(enqueueSpan?.spanContext().traceId).toBe(requestTraceId)
      expect(enqueueSpan?.kind).toBe(SpanKind.PRODUCER)
      expect(processSpan?.kind).toBe(SpanKind.CONSUMER)
      expect(processSpan?.parentSpanContext?.spanId).toBe(enqueueSpan?.spanContext().spanId)
      expect(processSpan?.status.code).not.toBe(SpanStatusCode.ERROR)
    })

    it("processor が throw したジョブの処理の span は、状態が ERROR になり、例外のイベントを持つ", async () => {
      consumer = startBullMQWorker<TestJobData>(redis, {
        processor: async () => {
          throw new UnrecoverableError("boom")
        },
        queueName: QUEUE_NAME,
      })
      const queue = new BullMQJobQueue<TestJobData>(redis, QUEUE_NAME)
      await queue.enqueue({ value: "fail" })
      await queue.close()

      await waitUntil(() => findFinishedSpan(`process ${QUEUE_NAME}`) !== undefined)
      const processSpan = findFinishedSpan(`process ${QUEUE_NAME}`)

      expect(processSpan?.status.code).toBe(SpanStatusCode.ERROR)
      expect(processSpan?.events.map((event) => event.name)).toContain("exception")
    })
  })

  describe("メトリクス", () => {
    it("ジョブが完了すると、完了数と処理時間を queue の名前を付けて記録する", async () => {
      let processedCount = 0
      consumer = startBullMQWorker<TestJobData>(redis, {
        processor: async () => {
          processedCount += 1
        },
        queueName: QUEUE_NAME,
      })
      const queue = new BullMQJobQueue<TestJobData>(redis, QUEUE_NAME)
      const { dataPoints: completedBefore } = await collectQueueDataPoints("bullmq.jobs.completed")
      const completedCountBefore = completedBefore.reduce((sum, dataPoint) => sum + Number(dataPoint.value), 0)
      const completedDurationCountBefore = await countCompletedJobDurations()

      await queue.enqueue({ value: "hello" })
      await queue.close()
      await waitUntil(() => processedCount === 1)

      await waitUntil(async () => {
        const { dataPoints } = await collectQueueDataPoints("bullmq.jobs.completed")
        return dataPoints.reduce((sum, dataPoint) => sum + Number(dataPoint.value), 0) === completedCountBefore + 1
      })
      const { dataPointType: durationType } = await collectQueueDataPoints("bullmq.job.duration")
      expect(durationType).toBe(DataPointType.HISTOGRAM)
      expect(await countCompletedJobDurations()).toBe(completedDurationCountBefore + 1)
    })

    it("startJobCountsRecorder は、queue のジョブの数を状態ごとに記録する", async () => {
      const queue = new BullMQJobQueue<TestJobData>(redis, QUEUE_NAME)
      await queue.enqueue({ value: "first" })
      await queue.enqueue({ value: "second" })
      await queue.close()

      const recorder = startJobCountsRecorder(redis, { intervalMs: 20, queueNames: [QUEUE_NAME] })
      try {
        await waitUntil(async () => {
          const { dataPoints } = await collectQueueDataPoints("bullmq.queue.jobs")
          return dataPoints.some((dataPoint) =>
            dataPoint.attributes["bullmq.queue.jobs.state"] === "waiting" && dataPoint.value === 2)
        })
        const { dataPointType } = await collectQueueDataPoints("bullmq.queue.jobs")
        expect(dataPointType).toBe(DataPointType.GAUGE)
      } finally {
        await recorder.close()
      }
    })

    it("startJobCountsRecorder は、記録に失敗しても次の回にもう一度記録する", async () => {
      const recordSpy = vi.spyOn(Queue.prototype, "recordJobCountsMetric")
        .mockRejectedValueOnce(new Error("redis is down"))

      const recorder = startJobCountsRecorder(redis, { intervalMs: 20, queueNames: [QUEUE_NAME] })
      try {
        await waitUntil(() => recordSpy.mock.calls.length >= 2)
        expect(recordSpy.mock.calls.length).toBeGreaterThanOrEqual(2)
      } finally {
        await recorder.close()
      }
    })

    it("startJobCountsRecorder を close した後は記録せず、Redis の接続を増やしたまま残さず、渡した接続は閉じない", async () => {
      const recordSpy = vi.spyOn(Queue.prototype, "recordJobCountsMetric")
      /**
       * 並んで動くほかのテストファイルの接続を数えないよう、recorder に渡す接続にだけ名前を付け、その名前で数える
       */
      const connectionName = `test-job-counts-recorder-${process.pid}`
      const recorderRedis = redis.duplicate({ connectionName })
      try {
        await recorderRedis.ping()
        const recorder = startJobCountsRecorder(recorderRedis, { intervalMs: 20, queueNames: [QUEUE_NAME] })
        await waitUntil(() => recordSpy.mock.calls.length >= 1)

        await recorder.close()
        const callCountAtClose = recordSpy.mock.calls.length
        await new Promise((resolve) => setTimeout(resolve, 100))

        expect(recordSpy.mock.calls.length).toBe(callCountAtClose)
        expect(await countNamedRedisConnections(redis, connectionName)).toBe(1)
        expect(await recorderRedis.ping()).toBe("PONG")
      } finally {
        await recorderRedis.quit()
      }
    })
  })

  describe("計装の無い Queue・Worker と混ざったとき", () => {
    it("計装の無い Queue が積んだジョブも処理する", async () => {
      const received: TestJobData[] = []
      consumer = startBullMQWorker<TestJobData>(redis, {
        processor: async (message) => {
          received.push(message.data)
        },
        queueName: QUEUE_NAME,
      })
      const queueWithoutTelemetry = new Queue(QUEUE_NAME, { connection: redis })
      await queueWithoutTelemetry.add(QUEUE_NAME, { value: "from old producer" })
      await queueWithoutTelemetry.close()

      await waitUntil(() => received.length === 1)

      expect(received).toEqual([{ value: "from old producer" }])
    })

    it("計装した Queue が span の中で積んだジョブも、計装の無い Worker が処理する", async () => {
      const received: TestJobData[] = []
      const workerWithoutTelemetry = new Worker<TestJobData>(
        QUEUE_NAME,
        async (job) => {
          received.push(job.data)
        },
        { connection: redis },
      )
      try {
        const queue = new BullMQJobQueue<TestJobData>(redis, QUEUE_NAME)
        await trace.getTracer("test").startActiveSpan("POST /api/events", async (span) => {
          await queue.enqueue({ value: "to old consumer" })
          span.end()
        })
        await queue.close()

        await waitUntil(() => received.length === 1)

        expect(received).toEqual([{ value: "to old consumer" }])
      } finally {
        await workerWithoutTelemetry.close()
      }
    })
  })
})
