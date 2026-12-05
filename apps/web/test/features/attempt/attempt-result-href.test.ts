import { buildJustSubmittedResultHref, isJustSubmittedResult } from "@/features/attempt/attempt-result-href"

describe("buildJustSubmittedResultHref", () => {
  describe("正常系", () => {
    it("結果の画面の URL に提出の直後の印を付ける", () => {
      expect(buildJustSubmittedResultHref(42)).toBe("/attempts/42/result?from=submit")
    })
  })
})

describe("isJustSubmittedResult", () => {
  describe("正常系", () => {
    it("印が submit なら提出の直後", () => {
      expect(isJustSubmittedResult("submit")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("印が無い・違う値・2 つ以上なら提出の直後ではない（学習履歴から開いた・URL を書き換えた）", () => {
      expect(isJustSubmittedResult(undefined)).toBe(false)
      expect(isJustSubmittedResult("history")).toBe(false)
      expect(isJustSubmittedResult(["submit", "submit"])).toBe(false)
    })
  })
})
