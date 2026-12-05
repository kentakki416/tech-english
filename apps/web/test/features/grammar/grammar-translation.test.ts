import { findTranslationCookieValue, isTranslationHiddenCookie } from "@/features/grammar/grammar-translation"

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

describe("findTranslationCookieValue", () => {
  describe("正常系", () => {
    it("ほかの cookie と並んでいても、和訳の cookie の値を取り出す", () => {
      expect(findTranslationCookieValue("theme=dark; grammar_translation=hidden; other=1")).toBe("hidden")
      expect(findTranslationCookieValue("grammar_translation=hidden")).toBe("hidden")
    })
  })

  describe("異常系", () => {
    it("和訳の cookie が無い・名前の前半だけが同じ cookie は undefined", () => {
      expect(findTranslationCookieValue("")).toBeUndefined()
      expect(findTranslationCookieValue("x_grammar_translation=hidden; grammar_translation_old=hidden")).toBeUndefined()
    })
  })
})
