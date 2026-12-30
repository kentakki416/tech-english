import type { JobQueue, TrackEventJobData } from "@repo/queue"

import { QueueEventTracker } from "../src/queue-tracker"

type Enqueue = JobQueue<TrackEventJobData>["enqueue"]

/**
 * enqueue だけを差し替えた、イベントのジョブの queue を作る
 */
const buildQueue = (enqueue: Enqueue): JobQueue<TrackEventJobData> => ({
  close: vi.fn(async () => undefined),
  enqueue,
})

/**
 * resolve を外から呼ぶまで終わらない Promise と、その resolve を作る
 */
const createDeferred = (): { promise: Promise<void>; resolve: () => void } => {
  let resolve: () => void = () => undefined
  const promise = new Promise<void>((resolvePromise) => {
    resolve = resolvePromise
  })
  return { promise, resolve }
}

/**
 * いま待っている Promise のコールバック（then・catch・finally）が走り終わるまで、イベントループを 1 周待つ
 */
const waitForPendingCallbacks = async (): Promise<void> => {
  await new Promise((resolve) => setImmediate(resolve))
}

describe("QueueEventTracker", () => {
  describe("正常系", () => {
    it("複数イベントを 1 回の enqueue にまとめる", () => {
      const enqueue = vi.fn<Enqueue>(async () => undefined)
      const tracker = new QueueEventTracker(buildQueue(enqueue))

      tracker.trackAll([
        { name: "plan_page_viewed", properties: { from: "avatar_menu" }, source: "web", userId: 7 },
        { name: "plan_page_viewed", properties: { from: "settings" }, source: "web", userId: 7 },
      ])

      expect(enqueue).toHaveBeenCalledTimes(1)
      expect(enqueue.mock.calls[0]?.[0].events).toHaveLength(2)
    })

    it("eventId をイベントごとに異なる UUID で採番する", () => {
      const enqueue = vi.fn<Enqueue>(async () => undefined)
      const tracker = new QueueEventTracker(buildQueue(enqueue))

      tracker.trackAll([
        { name: "path_tile_completed", source: "api", userId: 1 },
        { name: "path_tile_completed", source: "api", userId: 1 },
      ])

      const events = enqueue.mock.calls[0]?.[0].events ?? []
      const ids = events.map((e) => e.eventId)
      expect(new Set(ids).size).toBe(2)
      expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/)
    })

    it("occurredAt を渡したイベントにはその時刻を、渡さないイベントには送出の時刻を入れる", () => {
      const enqueue = vi.fn<Enqueue>(async () => undefined)
      const tracker = new QueueEventTracker(buildQueue(enqueue))

      const trackStartedAtMs = Date.now()
      tracker.trackAll([
        { name: "plan_page_viewed", occurredAt: new Date("2026-01-01T09:00:00.123Z"), source: "web", userId: 1 },
        { name: "path_tile_completed", source: "api", userId: 1 },
      ])
      const trackEndedAtMs = Date.now()

      const events = enqueue.mock.calls[0]?.[0].events ?? []
      expect(events[0]?.occurredAt).toBe("2026-01-01T09:00:00.123Z")
      const defaultedOccurredAtMs = new Date(events[1]?.occurredAt ?? "").getTime()
      expect(defaultedOccurredAtMs).toBeGreaterThanOrEqual(trackStartedAtMs)
      expect(defaultedOccurredAtMs).toBeLessThanOrEqual(trackEndedAtMs)
    })

    it("properties 未指定のとき空オブジェクトを入れる", () => {
      const enqueue = vi.fn<Enqueue>(async () => undefined)
      const tracker = new QueueEventTracker(buildQueue(enqueue))

      tracker.track({ name: "plan_limit_reached", source: "api", userId: 3 })

      expect(enqueue.mock.calls[0]?.[0].events[0]?.properties).toEqual({})
    })
  })

  describe("異常系", () => {
    it("occurredAt が読めない日付（Invalid Date）でも例外を投げず、送出の時刻を入れて送る", () => {
      const enqueue = vi.fn<Enqueue>(async () => undefined)
      const tracker = new QueueEventTracker(buildQueue(enqueue))

      const trackStartedAtMs = Date.now()
      expect(() => {
        tracker.track({ name: "plan_page_viewed", occurredAt: new Date("not a date"), source: "web", userId: 1 })
      }).not.toThrow()
      const trackEndedAtMs = Date.now()

      const replacedOccurredAtMs = new Date(enqueue.mock.calls[0]?.[0].events[0]?.occurredAt ?? "").getTime()
      expect(replacedOccurredAtMs).toBeGreaterThanOrEqual(trackStartedAtMs)
      expect(replacedOccurredAtMs).toBeLessThanOrEqual(trackEndedAtMs)
    })

    it("空配列のとき enqueue を呼ばない", () => {
      const enqueue = vi.fn<Enqueue>(async () => undefined)
      const tracker = new QueueEventTracker(buildQueue(enqueue))

      tracker.trackAll([])

      expect(enqueue).not.toHaveBeenCalled()
    })

    it("enqueue が reject しても呼び出し元に例外を伝播させない", async () => {
      const enqueue = vi.fn(async () => {
        throw new Error("redis down")
      })
      const tracker = new QueueEventTracker(buildQueue(enqueue))

      expect(() => {
        tracker.track({ name: "plan_page_viewed", source: "web", userId: 1 })
      }).not.toThrow()

      // unhandled rejection にもなっていないことを確かめるため、catch のコールバックが走り終わるまで待つ
      await waitForPendingCallbacks()
      expect(enqueue).toHaveBeenCalledTimes(1)
    })
  })
})

describe("QueueEventTracker#flush", () => {
  describe("正常系", () => {
    it("送出中の enqueue が完了するまで resolve しない", async () => {
      const deferred = createDeferred()
      const enqueue = vi.fn(() => deferred.promise)
      const tracker = new QueueEventTracker(buildQueue(enqueue))
      tracker.track({ name: "path_tile_completed", source: "api", userId: 1 })

      let flushed = false
      const flushing = tracker.flush().then(() => {
        flushed = true
      })
      await waitForPendingCallbacks()
      expect(flushed).toBe(false)

      deferred.resolve()
      await flushing
      expect(flushed).toBe(true)
    })

    it("複数回の送出をすべて待つ", async () => {
      const first = createDeferred()
      const second = createDeferred()
      const enqueue = vi.fn()
        .mockImplementationOnce(() => first.promise)
        .mockImplementationOnce(() => second.promise)
      const tracker = new QueueEventTracker(buildQueue(enqueue))
      tracker.track({ name: "path_tile_completed", source: "api", userId: 1 })
      tracker.track({ name: "path_unit_completed", source: "api", userId: 1 })

      let flushed = false
      const flushing = tracker.flush().then(() => {
        flushed = true
      })
      first.resolve()
      await waitForPendingCallbacks()
      expect(flushed).toBe(false)

      second.resolve()
      await flushing
      expect(flushed).toBe(true)
    })

    it("送出中のものが無いときはすぐ resolve する", async () => {
      const tracker = new QueueEventTracker(buildQueue(vi.fn(async () => undefined)))

      await expect(tracker.flush()).resolves.toBeUndefined()
    })
  })

  describe("異常系", () => {
    it("enqueue が reject しても reject しない", async () => {
      const enqueue = vi.fn(async () => {
        throw new Error("redis down")
      })
      const tracker = new QueueEventTracker(buildQueue(enqueue))
      tracker.track({ name: "plan_page_viewed", source: "web", userId: 1 })

      await expect(tracker.flush()).resolves.toBeUndefined()
    })
  })
})
