import { describeTimeLimitNote, formatCompletionStatValue, shouldCountUpStat } from "@/features/learning-reward/completion-stats"

describe("formatCompletionStatValue", () => {
  describe("正常系", () => {
    it("数はそのまま、時間は m:ss、XP は + と 3 桁ごとのカンマ", () => {
      expect(formatCompletionStatValue("count", 8)).toBe("8")
      expect(formatCompletionStatValue("duration", 372)).toBe("6:12")
      expect(formatCompletionStatValue("xp", 1240)).toBe("+1,240")
    })
  })

  describe("異常系", () => {
    it("得た XP が 0 なら + を付けない", () => {
      expect(formatCompletionStatValue("xp", 0)).toBe("0")
    })
  })
})

describe("describeTimeLimitNote", () => {
  describe("正常系", () => {
    it("制限の中なら制限の時間", () => {
      expect(describeTimeLimitNote({ elapsedSeconds: 372, isOvertime: false, timeLimitSeconds: 600 })).toBe("制限 10:00")
    })

    it("超えたら超えた長さ", () => {
      expect(describeTimeLimitNote({ elapsedSeconds: 665, isOvertime: true, timeLimitSeconds: 600 })).toBe("1:05 超過")
    })
  })

  describe("異常系", () => {
    it("超えたかは api の値で決める（ちょうど制限の時間で超過でないとき）", () => {
      expect(describeTimeLimitNote({ elapsedSeconds: 600, isOvertime: false, timeLimitSeconds: 600 })).toBe("制限 10:00")
    })
  })
})

describe("shouldCountUpStat", () => {
  describe("正常系", () => {
    it("数と XP は 0 から数える", () => {
      expect(shouldCountUpStat("count")).toBe(true)
      expect(shouldCountUpStat("xp")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("時間は数えない（0:00 から進むとタイマーに見えるため）", () => {
      expect(shouldCountUpStat("duration")).toBe(false)
    })
  })
})
