import { formatPassageEstimatedMinutes, resolvePassageListStatus } from "@/features/passage/passage-list-row"

describe("resolvePassageListStatus", () => {
  describe("正常系", () => {
    it("提出した挑戦が無ければ未挑戦", () => {
      expect(resolvePassageListStatus({ attempt_count: 0, best_correct_count: null, in_progress_attempt_id: null })).toEqual({ kind: "unattempted" })
    })

    it("提出した挑戦があれば、最高の正解数を返す", () => {
      expect(resolvePassageListStatus({ attempt_count: 2, best_correct_count: 3, in_progress_attempt_id: null }))
        .toEqual({ bestCorrectCount: 3, kind: "attempted" })
    })

    it("期限内の挑戦中があれば、前に提出していても挑戦中", () => {
      expect(resolvePassageListStatus({ attempt_count: 2, best_correct_count: 3, in_progress_attempt_id: 41 })).toEqual({ kind: "in_progress" })
    })
  })

  describe("異常系", () => {
    it("提出済みなのに最高の正解数が無ければ、0 問正解として出す", () => {
      expect(resolvePassageListStatus({ attempt_count: 1, best_correct_count: null, in_progress_attempt_id: null }))
        .toEqual({ bestCorrectCount: 0, kind: "attempted" })
    })
  })
})

describe("formatPassageEstimatedMinutes", () => {
  describe("正常系", () => {
    it.each([
      [360, "約 6 分"],
      [390, "約 7 分"],
      [30, "約 1 分"],
    ])("%i 秒は「%s」（分の端数は切り上げる）", (seconds, expected) => {
      expect(formatPassageEstimatedMinutes(seconds)).toBe(expected)
    })
  })
})
