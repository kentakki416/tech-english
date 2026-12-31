import { logger } from "@repo/logger"

import { trackClientEvents } from "../../../src/service/event-service"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"

const USER_ID = 42

const NOW = new Date("2026-12-30T05:00:00.000Z")

/**
 * reportedOccurredAt に申告されたイベントの時刻を持つ、plan_page_viewed のイベントを作る
 */
const buildClientEvent = (reportedOccurredAt: Date) => ({
  name: "plan_page_viewed" as const,
  properties: { from: "avatar_menu" },
  reportedOccurredAt,
})

/**
 * FakeEventTracker と、受け取った時刻として固定の今の時刻（NOW）を持つ deps を作る
 */
const createDeps = () => ({ eventTracker: new FakeEventTracker(), now: NOW })

describe("trackClientEvents", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe("正常系", () => {
    it("申告された時刻が範囲の中なら、その時刻のまま userId のユーザーの web のイベントにして 1 回の trackAll で渡し、受け付けた件数を返す。warn のログを出さない", async () => {
      const warnSpy = vi.spyOn(logger, "warn")
      const deps = createDeps()
      const trackAllSpy = vi.spyOn(deps.eventTracker, "trackAll")
      const firstOccurredAt = new Date(NOW.getTime() - 30 * 1000)
      const secondOccurredAt = new Date(NOW.getTime() - 10 * 1000)

      const result = await trackClientEvents(
        { events: [buildClientEvent(firstOccurredAt), buildClientEvent(secondOccurredAt)], userId: USER_ID },
        deps,
      )

      expect(result).toEqual({ ok: true, value: 2 })
      expect(trackAllSpy).toHaveBeenCalledTimes(1)
      expect(deps.eventTracker.inputs).toEqual([
        { name: "plan_page_viewed", occurredAt: firstOccurredAt, properties: { from: "avatar_menu" }, source: "web", userId: USER_ID },
        { name: "plan_page_viewed", occurredAt: secondOccurredAt, properties: { from: "avatar_menu" }, source: "web", userId: USER_ID },
      ])
      expect(warnSpy).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("申告された時刻が範囲の外（2 時間前・10 分後・1800 年）なら、受け取った時刻を渡して替えた件数を warn のログに 1 回出す。範囲の中のイベントはそのまま渡す", async () => {
      const warnSpy = vi.spyOn(logger, "warn")
      const deps = createDeps()
      const inRangeOccurredAt = new Date(NOW.getTime() - 30 * 1000)

      const result = await trackClientEvents(
        {
          events: [
            buildClientEvent(new Date(NOW.getTime() - 2 * 60 * 60 * 1000)),
            buildClientEvent(new Date(NOW.getTime() + 10 * 60 * 1000)),
            buildClientEvent(new Date("1800-01-01T00:00:00.000Z")),
            buildClientEvent(inRangeOccurredAt),
          ],
          userId: USER_ID,
        },
        deps,
      )

      expect(result).toEqual({ ok: true, value: 4 })
      expect(deps.eventTracker.inputs.map((input) => input.occurredAt)).toEqual([NOW, NOW, NOW, inRangeOccurredAt])
      expect(warnSpy).toHaveBeenCalledTimes(1)
      expect(warnSpy).toHaveBeenCalledWith(expect.any(String), { count: 3 })
    })

    it("申告された時刻が範囲の外の 1 件だけなら、受け取った時刻に替えて、替えた件数 1 を warn のログに 1 回出す", async () => {
      const warnSpy = vi.spyOn(logger, "warn")
      const deps = createDeps()

      const result = await trackClientEvents(
        { events: [buildClientEvent(new Date(NOW.getTime() - 2 * 60 * 60 * 1000))], userId: USER_ID },
        deps,
      )

      expect(result).toEqual({ ok: true, value: 1 })
      expect(deps.eventTracker.inputs.map((input) => input.occurredAt)).toEqual([NOW])
      expect(warnSpy).toHaveBeenCalledTimes(1)
      expect(warnSpy).toHaveBeenCalledWith(expect.any(String), { count: 1 })
    })

    it("EventTracker が throw したら、例外がそのまま伝わる", async () => {
      const deps = createDeps()
      vi.spyOn(deps.eventTracker, "trackAll").mockImplementation(() => {
        throw new Error("Queue is unavailable")
      })

      await expect(trackClientEvents({ events: [buildClientEvent(NOW)], userId: USER_ID }, deps)).rejects.toThrow()
    })
  })
})
