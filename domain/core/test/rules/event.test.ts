import { resolveEventOccurredAt } from "../../src/rules/event"

const RECEIVED_AT = new Date("2026-06-15T12:00:00.000Z")

describe("resolveEventOccurredAt", () => {
  describe("正常系", () => {
    it.each([
      ["30 秒前", "2026-06-15T11:59:30.000Z"],
      ["ちょうど 1 時間前（境界値）", "2026-06-15T11:00:00.000Z"],
      ["受け取った時刻と同じ", "2026-06-15T12:00:00.000Z"],
      ["ちょうど 5 分後（境界値）", "2026-06-15T12:05:00.000Z"],
    ])("申告した時刻が受け取った時刻の %s なら、申告した時刻を返す", (_label, reported) => {
      const reportedOccurredAt = new Date(reported)

      expect(resolveEventOccurredAt(reportedOccurredAt, RECEIVED_AT)).toEqual(reportedOccurredAt)
    })
  })

  describe("異常系", () => {
    it.each([
      ["1 時間と 1 ミリ秒前（境界値）", "2026-06-15T10:59:59.999Z"],
      ["5 分と 1 ミリ秒後（境界値）", "2026-06-15T12:05:00.001Z"],
      ["1800 年", "1800-01-01T00:00:00.000Z"],
    ])("申告した時刻が %s なら、受け取った時刻を返す", (_label, reported) => {
      expect(resolveEventOccurredAt(new Date(reported), RECEIVED_AT)).toEqual(RECEIVED_AT)
    })

    it("申告した時刻が読めない日付（Invalid Date）なら、受け取った時刻を返す", () => {
      expect(resolveEventOccurredAt(new Date("not a date"), RECEIVED_AT)).toEqual(RECEIVED_AT)
    })
  })
})
