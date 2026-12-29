import { hasStudiedToday } from "@/components/features/navigation/streak-status"

/**
 * 直近の日ごとに学習したか（studiedFlags）を並べた、連続学習日数の値を作る。日付は 2026-12-01 から 1 日ずつ進め、連続と最長の日数は 0 にする
 */
const buildStreak = (studiedFlags: boolean[]) => ({
  current: 0,
  longest: 0,
  milestones: [],
  recent_days: studiedFlags.map((hasStudied, index) => ({
    date: `2026-12-${String(index + 1).padStart(2, "0")}`,
    has_studied: hasStudied,
    is_rescued: false,
  })),
  rescue_earn_interval_days: 7,
  rescues_available: 0,
  rescues_max: 2,
})

describe("hasStudiedToday", () => {
  describe("正常系", () => {
    it("末尾の日（今日）が学習済みなら true", () => {
      expect(hasStudiedToday(buildStreak([false, true]))).toBe(true)
    })

    it("前の日が学習済みでも、末尾の日（今日）がまだなら false", () => {
      expect(hasStudiedToday(buildStreak([true, false]))).toBe(false)
    })
  })

  describe("異常系", () => {
    it("日が 1 つも無ければ false", () => {
      expect(hasStudiedToday(buildStreak([]))).toBe(false)
    })
  })
})
