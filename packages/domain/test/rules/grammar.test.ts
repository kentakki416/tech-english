import { GRAMMAR_CHAPTER_KEY_PATTERN, GRAMMAR_FIGURE_ROLES, GRAMMAR_SECTION_KEY_PATTERN } from "../../src/const/grammar"
import { buildGrammarTestKey, isGrammarTestKey, splitGrammarSectionKey } from "../../src/rules/grammar"

describe("buildGrammarTestKey", () => {
  describe("正常系", () => {
    it("章のキーの後ろに .test を付ける", () => {
      expect(buildGrammarTestKey("passive-voice")).toBe("passive-voice.test")
    })
  })
})

describe("isGrammarTestKey", () => {
  describe("正常系", () => {
    it("章末テストのキーなら true", () => {
      expect(isGrammarTestKey("passive-voice.test")).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["passive-voice.basics", "test", "passive-voice.tests"])("%s は章末テストのキーではない", (key) => {
      expect(isGrammarTestKey(key)).toBe(false)
    })
  })
})

describe("splitGrammarSectionKey", () => {
  describe("正常系", () => {
    it("節のキーを章のキーと節の名前に分ける", () => {
      expect(splitGrammarSectionKey("passive-voice.tenses-and-modals")).toEqual({
        chapterKey: "passive-voice",
        name: "tenses-and-modals",
      })
    })

    it("章末テストのキーも分けられる", () => {
      expect(splitGrammarSectionKey("passive-voice.test")).toEqual({ chapterKey: "passive-voice", name: "test" })
    })
  })

  describe("異常系", () => {
    it.each([
      [". が無い", "passive-voice"],
      [". が 2 つ", "passive-voice.basics.extra"],
      ["大文字", "Passive-voice.basics"],
      ["空", ""],
      ["名前が空", "passive-voice."],
    ])("%s なら null", (_label, key) => {
      expect(splitGrammarSectionKey(key)).toBeNull()
    })
  })
})

describe("GRAMMAR_SECTION_KEY_PATTERN", () => {
  describe("正常系", () => {
    it.each(["a-b.c-d", "a.b", "chapter-1.section-2"])("%s は節のキーの形", (key) => {
      expect(GRAMMAR_SECTION_KEY_PATTERN.test(key)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["A.b", "a..b", "a.b.c", "a_b.c", "a b.c", ".b", "a"])("%j は節のキーの形ではない", (key) => {
      expect(GRAMMAR_SECTION_KEY_PATTERN.test(key)).toBe(false)
    })
  })
})

describe("GRAMMAR_CHAPTER_KEY_PATTERN", () => {
  describe("正常系", () => {
    it.each(["a-b", "passive-voice", "chapter2"])("%s は章のキーの形", (key) => {
      expect(GRAMMAR_CHAPTER_KEY_PATTERN.test(key)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["A", "a.b", "a_b", ""])("%j は章のキーの形ではない", (key) => {
      expect(GRAMMAR_CHAPTER_KEY_PATTERN.test(key)).toBe(false)
    })
  })
})

describe("GRAMMAR_FIGURE_ROLES", () => {
  describe("正常系", () => {
    it("構文図の役割は重複の無い 18 種類", () => {
      expect(GRAMMAR_FIGURE_ROLES).toHaveLength(18)
      expect(new Set(GRAMMAR_FIGURE_ROLES).size).toBe(GRAMMAR_FIGURE_ROLES.length)
    })
  })
})
