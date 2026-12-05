import { grammarExampleSchema, grammarFigureSchema } from "@repo/api-schema"

import {
  GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS,
  GRAMMAR_CHAPTER_STATE_LABELS,
  GRAMMAR_LEVEL_DISPLAY,
  GRAMMAR_ROLE_DISPLAY,
  GRAMMAR_SOURCE_LABELS,
  isMonospaceSource,
} from "@/features/grammar/grammar-labels"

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

    it("レベルは基礎が難易度の札の 1 段目、中級が 2 段目", () => {
      expect(GRAMMAR_LEVEL_DISPLAY).toEqual({ basic: { label: "基礎", level: 1 }, intermediate: { label: "中級", level: 2 } })
    })

    it("章の状態の名前と、絞り込みの選択肢（「すべて」が先頭の 4 つ）", () => {
      expect(GRAMMAR_CHAPTER_STATE_LABELS).toEqual({ completed: "完了", in_progress: "途中", not_started: "未着手" })
      expect(GRAMMAR_CHAPTER_STATE_FILTER_OPTIONS.map(option => option.label)).toEqual(["すべて", "未着手", "途中", "完了"])
    })
  })
})
