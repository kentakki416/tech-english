import { resolveGrammarActivityTime } from "../../src/rules/grammar-activity-time"

const NOW = new Date("2026-10-10T15:30:00.000Z")

describe("resolveGrammarActivityTime", () => {
  describe("正常系", () => {
    it.each([
      ["直前の活動が無い", null, "2026-10-10T15:30:00.000Z"],
      ["直前の活動が now の 1ms 前（境界値）", "2026-10-10T15:29:59.999Z", "2026-10-10T15:30:00.000Z"],
      ["直前の活動が now と同じ時刻（境界値）", "2026-10-10T15:30:00.000Z", "2026-10-10T15:30:00.001Z"],
      ["直前の活動が now より後", "2026-10-10T15:30:00.005Z", "2026-10-10T15:30:00.006Z"],
    ])("%s（%s）なら %s を返す", (_label, latestCreatedAt, expected) => {
      expect(resolveGrammarActivityTime({ latestCreatedAt: latestCreatedAt === null ? null : new Date(latestCreatedAt), now: NOW })).toEqual(new Date(expected))
    })
  })
})
