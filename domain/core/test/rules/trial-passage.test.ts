import { isTrialPassageGradable, pickTrialPassageId } from "../../src/rules/trial-passage"

const CANDIDATE_IDS = [10, 20, 30]

describe("pickTrialPassageId", () => {
  describe("正常系", () => {
    it.each([
      ["1970-01-01 は先頭の候補", "1970-01-01", 10],
      ["次の日は次の候補", "1970-01-02", 20],
      ["候補の最後の日", "1970-01-03", 30],
      ["候補を 1 周したら先頭に戻る（境界値）", "1970-01-04", 10],
      ["月をまたいでも 1 日に 1 つずつ進む（2026-12-13 は 20800 日目）", "2026-12-13", 20],
      ["次の日は次の候補（2026-12-14 は 20801 日目）", "2026-12-14", 30],
    ])("%s", (_label, date, expected) => {
      expect(pickTrialPassageId(CANDIDATE_IDS, date)).toBe(expected)
    })

    it("候補が 1 つならいつもその候補", () => {
      expect(pickTrialPassageId([7], "2026-12-13")).toBe(7)
    })
  })

  describe("異常系", () => {
    it("候補が無ければ null", () => {
      expect(pickTrialPassageId([], "2026-12-13")).toBeNull()
    })
  })
})

describe("isTrialPassageGradable", () => {
  describe("正常系", () => {
    it.each([
      ["今日の問題は採点できる", 20, true],
      ["前日の問題は採点できる（境界値）", 10, true],
      ["2 日前の問題は採点できない（境界値）", 30, false],
      ["候補に無い問題は採点できない", 99, false],
    ])("%s", (_label, passageId, expected) => {
      /**
       * 2026-12-13 は 20 の日、前日は 10、2 日前は 30
       */
      expect(isTrialPassageGradable(CANDIDATE_IDS, passageId, "2026-12-13")).toBe(expected)
    })
  })

  describe("異常系", () => {
    it("候補が無ければ採点できない", () => {
      expect(isTrialPassageGradable([], 10, "2026-12-13")).toBe(false)
    })
  })
})
