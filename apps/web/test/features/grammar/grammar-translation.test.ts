import { isTranslationHiddenCookie } from "@/features/grammar/grammar-translation"

describe("isTranslationHiddenCookie", () => {
  describe("正常系", () => {
    it("hidden のときだけ和訳を隠す", () => {
      expect(isTranslationHiddenCookie("hidden")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("cookie が無い・空・ほかの値は和訳を出す", () => {
      for (const value of [undefined, "", "shown", "HIDDEN"]) expect(isTranslationHiddenCookie(value)).toBe(false)
    })
  })
})
