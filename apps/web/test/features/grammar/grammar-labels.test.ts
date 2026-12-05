import { grammarExampleSchema, grammarFigureSchema } from "@repo/api-schema"

import { GRAMMAR_ROLE_DISPLAY, GRAMMAR_SOURCE_LABELS, isMonospaceSource } from "@/features/grammar/grammar-labels"

const SOURCES = grammarExampleSchema.shape.source.options

const ROLES = grammarFigureSchema.options[1].shape.segments.element.shape.role.options

describe("grammar-labels", () => {
  describe("正常系", () => {
    it("全部の出どころと役割に、空でない日本語の名前がある", () => {
      expect(Object.keys(GRAMMAR_SOURCE_LABELS).sort()).toEqual([...SOURCES].sort())
      expect(Object.keys(GRAMMAR_ROLE_DISPLAY).sort()).toEqual([...ROLES].sort())
      for (const role of ROLES) expect(GRAMMAR_ROLE_DISPLAY[role].name).not.toBe("")
    })

    it("札の文字は文の要素の S・V・O・C・M だけに付く", () => {
      const lettered = ROLES.filter(role => GRAMMAR_ROLE_DISPLAY[role].letter !== null).map(role => GRAMMAR_ROLE_DISPLAY[role].letter)
      expect(lettered.sort()).toEqual(["C", "M", "O", "S", "V"])
    })

    it("コマンド・エラーメッセージ・ログは等幅の書体で出す", () => {
      expect(SOURCES.filter(isMonospaceSource).sort()).toEqual(["cli", "error_message", "log"])
    })
  })
})
