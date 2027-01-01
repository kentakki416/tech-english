import {
  countTrailingCorrectStreak,
  describeCorrectStreakAnnouncement,
  findLongestCorrectStreak,
  shouldShowCorrectStreakBadge,
} from "@/features/grammar/correct-streak"

describe("correct-streak", () => {
  describe("countTrailingCorrectStreak", () => {
    it("末尾で続けて正解した数を数え、その前の不正解より前は数えない", () => {
      expect(countTrailingCorrectStreak([true, false, true, true, true])).toBe(3)
    })

    it("最後が不正解なら 0", () => {
      expect(countTrailingCorrectStreak([true, true, true, false])).toBe(0)
    })

    it("全部正解なら答えた数", () => {
      expect(countTrailingCorrectStreak([true, true])).toBe(2)
    })

    it("まだ答えていなければ 0", () => {
      expect(countTrailingCorrectStreak([])).toBe(0)
    })
  })

  describe("findLongestCorrectStreak", () => {
    it("途中の長い方を返す（末尾の短い続きではなく）", () => {
      expect(findLongestCorrectStreak([true, true, true, true, false, true, true])).toBe(4)
    })

    it("末尾がいちばん長ければ末尾の数", () => {
      expect(findLongestCorrectStreak([true, false, true, true, true])).toBe(3)
    })

    it("正解が無い・答えが無ければ 0", () => {
      expect(findLongestCorrectStreak([false, false])).toBe(0)
      expect(findLongestCorrectStreak([])).toBe(0)
    })
  })

  describe("shouldShowCorrectStreakBadge", () => {
    it("3 問から札を出し、2 問では出さない（境界値）", () => {
      expect(shouldShowCorrectStreakBadge(2)).toBe(false)
      expect(shouldShowCorrectStreakBadge(3)).toBe(true)
      expect(shouldShowCorrectStreakBadge(4)).toBe(true)
    })
  })

  describe("describeCorrectStreakAnnouncement", () => {
    it("続けて正解した数を「N 問連続で正解です」にする", () => {
      expect(describeCorrectStreakAnnouncement(3)).toBe("3 問連続で正解です")
    })
  })
})
