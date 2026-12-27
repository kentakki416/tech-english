import { LEVEL_START_XP_TABLE } from "../../src/const/level"
import { calculateLevelProgress, findLevelStartXp, findLevelUp } from "../../src/rules/level"

/**
 * Lv 1 から maxLevel までの、1 つ前のレベルから上がるのに要る XP を Lv 2 から順に返す
 */
const listStepXps = (maxLevel: number): number[] =>
  Array.from({ length: maxLevel - 1 }, (_, index) => findLevelStartXp(index + 2) - findLevelStartXp(index + 1))

describe("LEVEL_START_XP_TABLE", () => {
  describe("正常系", () => {
    it("Lv 1 は 0 XP で、最初の境目（Lv 2）は 1 日の見込み 50 XP 以下", () => {
      expect(LEVEL_START_XP_TABLE[0]).toBe(0)
      expect(LEVEL_START_XP_TABLE[1]).toBeLessThanOrEqual(50)
    })

    it("100 XP と 1,000 XP がレベルの境目（育ちの段階の閾値）", () => {
      expect(LEVEL_START_XP_TABLE).toContain(100)
      expect(LEVEL_START_XP_TABLE).toContain(1000)
    })
  })
})

describe("findLevelStartXp", () => {
  describe("正常系", () => {
    it("表の中は表の値", () => {
      expect(findLevelStartXp(1)).toBe(0)
      expect(findLevelStartXp(2)).toBe(20)
      expect(findLevelStartXp(4)).toBe(100)
      expect(findLevelStartXp(13)).toBe(1000)
    })

    it("表の先は、1 つ上がるのに要る XP を表の最後の 140 から 10 ずつ増やして伸ばす", () => {
      expect(findLevelStartXp(14)).toBe(1000 + 150)
      expect(findLevelStartXp(15)).toBe(1000 + 150 + 160)
      expect(findLevelStartXp(17)).toBe(1660)
    })

    it("1 つ上がるのに要る XP は、表の中も表の先も増え続ける", () => {
      const stepXps = listStepXps(60)

      stepXps.slice(1).forEach((stepXp, index) => {
        expect(stepXp).toBeGreaterThan(stepXps[index])
      })
    })
  })
})

describe("calculateLevelProgress", () => {
  describe("正常系", () => {
    it("0 XP は Lv 1 で、貯めた XP 0・次のレベルまで 20", () => {
      expect(calculateLevelProgress(0)).toEqual({ level: 1, progressXp: 0, remainingXp: 20 })
    })

    it("最初の境目の 1 つ前は Lv 1、境目ちょうどは Lv 2（境界値）", () => {
      expect(calculateLevelProgress(19)).toEqual({ level: 1, progressXp: 19, remainingXp: 1 })
      expect(calculateLevelProgress(20)).toEqual({ level: 2, progressXp: 0, remainingXp: 30 })
    })

    it("100 XP と 1,000 XP の前後（境界値）", () => {
      expect(calculateLevelProgress(99)).toEqual({ level: 3, progressXp: 49, remainingXp: 1 })
      expect(calculateLevelProgress(100)).toEqual({ level: 4, progressXp: 0, remainingXp: 60 })
      expect(calculateLevelProgress(999)).toEqual({ level: 12, progressXp: 139, remainingXp: 1 })
      expect(calculateLevelProgress(1000)).toEqual({ level: 13, progressXp: 0, remainingXp: 150 })
    })

    it("表の先の境目の前後（境界値）", () => {
      expect(calculateLevelProgress(1149)).toEqual({ level: 13, progressXp: 149, remainingXp: 1 })
      expect(calculateLevelProgress(1150)).toEqual({ level: 14, progressXp: 0, remainingXp: 160 })
    })

    it("上限は無く、大きな XP でもレベルが決まる", () => {
      expect(calculateLevelProgress(18250).level).toBe(59)
    })

    it("境目の間の XP は、貯めた XP と次のレベルまでの XP に分ける", () => {
      expect(calculateLevelProgress(120)).toEqual({ level: 4, progressXp: 20, remainingXp: 40 })
    })
  })
})

describe("findLevelUp", () => {
  describe("正常系", () => {
    it("活動で境目をまたいだら、上がった先のレベル", () => {
      expect(findLevelUp({ earnedXp: 15, totalXp: 30 })).toBe(2)
    })

    it("活動の後の累計がちょうど境目なら上がる（境界値）", () => {
      expect(findLevelUp({ earnedXp: 1, totalXp: 100 })).toBe(4)
    })

    it("2 つ以上またいだら、一番上のレベル", () => {
      expect(findLevelUp({ earnedXp: 60, totalXp: 60 })).toBe(3)
    })
  })

  describe("異常系", () => {
    it("境目をまたがなければ null（活動の前の累計がちょうど境目のときも）", () => {
      expect(findLevelUp({ earnedXp: 10, totalXp: 19 })).toBeNull()
      expect(findLevelUp({ earnedXp: 1, totalXp: 101 })).toBeNull()
    })

    it("XP を得なかった活動は null", () => {
      expect(findLevelUp({ earnedXp: 0, totalXp: 100 })).toBeNull()
    })
  })
})
