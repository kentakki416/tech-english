import { measureMsSinceCompletionShown } from "@/features/learning-reward/completion-elapsed"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("measureMsSinceCompletionShown", () => {
  describe("正常系", () => {
    it("区画を出した時刻から今までに経った ms を返す", () => {
      vi.spyOn(performance, "now").mockReturnValue(2300)

      expect(measureMsSinceCompletionShown(1000)).toBe(1300)
    })
  })

  describe("異常系", () => {
    it("区画を出した時刻をまだ記録していなければ 0 を返す", () => {
      vi.spyOn(performance, "now").mockReturnValue(2300)

      expect(measureMsSinceCompletionShown(null)).toBe(0)
    })
  })
})
