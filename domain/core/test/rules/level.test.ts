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

    it("300 XP と 1,500 XP がレベルの境目（育ちの段階の閾値）", () => {
      expect(LEVEL_START_XP_TABLE).toContain(300)
      expect(LEVEL_START_XP_TABLE).toContain(1500)
    })
  })
})

describe("findLevelStartXp", () => {
  describe("正常系", () => {
    it("表の中は表の値", () => {
      expect(findLevelStartXp(1)).toBe(0)
      expect(findLevelStartXp(2)).toBe(25)
      expect(findLevelStartXp(7)).toBe(300)
      expect(findLevelStartXp(13)).toBe(1500)
    })

    it("表の先は、1 つ上がるのに要る XP を表の最後の 300 から 40 ずつ増やして伸ばす", () => {
      expect(findLevelStartXp(14)).toBe(1500 + 340)
      expect(findLevelStartXp(15)).toBe(1500 + 340 + 380)
      expect(findLevelStartXp(17)).toBe(3100)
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
    it("0 XP は Lv 1 で、貯めた XP 0・次のレベルまで 25", () => {
      expect(calculateLevelProgress(0)).toEqual({ level: 1, progressXp: 0, remainingXp: 25 })
    })

    it("最初の境目の 1 つ前は Lv 1、境目ちょうどは Lv 2（境界値）", () => {
      expect(calculateLevelProgress(24)).toEqual({ level: 1, progressXp: 24, remainingXp: 1 })
      expect(calculateLevelProgress(25)).toEqual({ level: 2, progressXp: 0, remainingXp: 35 })
    })

    it("300 XP と 1,500 XP の前後（境界値）", () => {
      expect(calculateLevelProgress(299)).toEqual({ level: 6, progressXp: 74, remainingXp: 1 })
      expect(calculateLevelProgress(300)).toEqual({ level: 7, progressXp: 0, remainingXp: 100 })
      expect(calculateLevelProgress(1499)).toEqual({ level: 12, progressXp: 299, remainingXp: 1 })
      expect(calculateLevelProgress(1500)).toEqual({ level: 13, progressXp: 0, remainingXp: 340 })
    })

    it("表の先の境目の前後（境界値）", () => {
      expect(calculateLevelProgress(1839)).toEqual({ level: 13, progressXp: 339, remainingXp: 1 })
      expect(calculateLevelProgress(1840)).toEqual({ level: 14, progressXp: 0, remainingXp: 380 })
    })

    it("上限は無く、大きな XP でもレベルが決まる", () => {
      expect(calculateLevelProgress(18250).level).toBe(35)
    })

    it("境目の間の XP は、貯めた XP と次のレベルまでの XP に分ける", () => {
      expect(calculateLevelProgress(120)).toEqual({ level: 4, progressXp: 15, remainingXp: 40 })
    })
  })
})

describe("findLevelUp", () => {
  describe("正常系", () => {
    it("活動で境目をまたいだら、上がった先のレベル", () => {
      expect(findLevelUp({ earnedXp: 10, totalXp: 30 })).toBe(2)
    })

    it("活動の後の累計がちょうど境目なら上がる（境界値）", () => {
      expect(findLevelUp({ earnedXp: 1, totalXp: 300 })).toBe(7)
    })

    it("2 つ以上またいだら、一番上のレベル", () => {
      expect(findLevelUp({ earnedXp: 70, totalXp: 70 })).toBe(3)
    })
  })

  describe("異常系", () => {
    it("境目をまたがなければ null（活動の前の累計がちょうど境目のときも）", () => {
      expect(findLevelUp({ earnedXp: 10, totalXp: 24 })).toBeNull()
      expect(findLevelUp({ earnedXp: 1, totalXp: 301 })).toBeNull()
    })

    it("XP を得なかった活動は null", () => {
      expect(findLevelUp({ earnedXp: 0, totalXp: 300 })).toBeNull()
    })
  })
})
