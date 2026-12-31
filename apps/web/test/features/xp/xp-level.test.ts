import { calculateLevelProgress, describeLevelUp, describeXpHud } from "@/features/xp/xp-level"

describe("calculateLevelProgress", () => {
  describe("正常系", () => {
    it("今のレベルで貯めた XP を、今のレベルから次のレベルまでの XP で割る", () => {
      expect(calculateLevelProgress({ current: 4, progress_xp: 20, remaining_xp: 40 })).toBe(1 / 3)
    })

    it("レベルに届いたばかり（今のレベルで 0 XP）なら 0", () => {
      expect(calculateLevelProgress({ current: 2, progress_xp: 0, remaining_xp: 30 })).toBe(0)
    })
  })

  describe("異常系", () => {
    it("今のレベルで貯めた XP と次までの XP がどちらも 0 なら NaN", () => {
      expect(calculateLevelProgress({ current: 1, progress_xp: 0, remaining_xp: 0 })).toBeNaN()
    })
  })
})

describe("describeXpHud", () => {
  describe("正常系", () => {
    it("累計・レベル・次のレベルまでの XP を 1 文にする", () => {
      expect(describeXpHud(120, { current: 4, progress_xp: 20, remaining_xp: 40 })).toBe("累計 120 XP、レベル 4、次のレベルまで 40 XP")
    })

    it("4 桁以上の XP は桁を区切る", () => {
      expect(describeXpHud(1234, { current: 13, progress_xp: 234, remaining_xp: 1150 })).toBe("累計 1,234 XP、レベル 13、次のレベルまで 1,150 XP")
    })
  })

  describe("異常系", () => {
    it("レベルが無い（古い api の返事）ときは累計だけ", () => {
      expect(describeXpHud(17, null)).toBe("累計 17 XP")
    })
  })
})

describe("describeLevelUp", () => {
  describe("正常系", () => {
    it("上がった先のレベルを 1 文にする", () => {
      expect(describeLevelUp(5)).toBe("レベル 5 に上がりました")
    })
  })
})
