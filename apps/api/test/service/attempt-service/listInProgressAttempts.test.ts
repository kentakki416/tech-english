import { listInProgressAttempts } from "../../../src/service/attempt-service"
import { createMockReadingAttemptRepository } from "../../fixture/passage-repository-mock"

import { ALIVE_SINCE, FIXED_NOW } from "./fixtures"

const readingAttemptRepository = createMockReadingAttemptRepository()
const repo = { readingAttemptRepository }

describe("listInProgressAttempts", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("正常系", () => {
    it("期限内の挑戦中を Repository の順のまま、設問の数・開始から 24 時間後の期限・server_now の時刻を付けて返す", async () => {
      readingAttemptRepository.findAliveInProgressByUser.mockResolvedValue([
        { id: 41, passageId: 7, passageTitle: "Responding to events", questionCount: 4, startedAt: new Date("2026-10-12T00:00:00.001Z") },
        { id: 43, passageId: 9, passageTitle: "Using React for a part of your existing page", questionCount: 3, startedAt: new Date("2026-10-12T10:00:00.000Z") },
      ])

      const result = await listInProgressAttempts({ now: FIXED_NOW, userId: 5 }, repo)

      expect(result).toEqual({
        ok: true,
        value: {
          attempts: [
            {
              id: 41,
              expiresAt: new Date("2026-10-13T00:00:00.001Z"),
              passage: { id: 7, title: "Responding to events" },
              questionCount: 4,
              startedAt: new Date("2026-10-12T00:00:00.001Z"),
            },
            {
              id: 43,
              expiresAt: new Date("2026-10-13T10:00:00.000Z"),
              passage: { id: 9, title: "Using React for a part of your existing page" },
              questionCount: 3,
              startedAt: new Date("2026-10-12T10:00:00.000Z"),
            },
          ],
          serverNow: FIXED_NOW,
        },
      })
      expect(readingAttemptRepository.findAliveInProgressByUser).toHaveBeenCalledWith(5, ALIVE_SINCE)
    })
  })

  describe("異常系", () => {
    it("期限内の挑戦中が無ければ空の一覧を返す（期限の過ぎた行を書き換えない）", async () => {
      readingAttemptRepository.findAliveInProgressByUser.mockResolvedValue([])

      const result = await listInProgressAttempts({ now: FIXED_NOW, userId: 5 }, repo)

      expect(result).toEqual({ ok: true, value: { attempts: [], serverNow: FIXED_NOW } })
      expect(readingAttemptRepository.expireStale).not.toHaveBeenCalled()
    })
  })
})
