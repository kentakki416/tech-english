import { GRAMMAR_CHAPTER_KEY_PATTERN, GRAMMAR_FIGURE_ROLES, GRAMMAR_SECTION_KEY_PATTERN } from "../../src/const/grammar"
import {
  buildGrammarTestKey,
  findGrammarCorrectAnswer,
  gradeGrammarAnswer,
  isGrammarTestKey,
  isGrammarTestPassed,
  normalizeGrammarAnswerText,
  resolveGrammarSectionCompletion,
  splitGrammarSectionKey,
} from "../../src/rules/grammar"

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

describe("normalizeGrammarAnswerText", () => {
  describe("正常系", () => {
    it.each([
      ["前後の空白", "  is called  ", "is called"],
      ["連続の空白", "is   called", "is called"],
      ["全角の空白（U+3000）", "is\u3000called", "is called"],
      ["タブと改行", "is\tcalled\n", "is called"],
      ["’ と ‘ を ' にする", "isn’t ‘ok", "isn't 'ok"],
      ["末尾のピリオドを 1 つ落とす", "is called.", "is called"],
      ["末尾のピリオドは 1 つだけ落とす（境界値）", "is called..", "is called."],
      ["ピリオドの後の空白も落とす", "is called. ", "is called"],
      ["大文字を小文字にする", "Is CALLED", "is called"],
    ])("%s", (_label, text, expected) => {
      expect(normalizeGrammarAnswerText(text)).toBe(expected)
    })
  })

  describe("異常系", () => {
    it("空文字は空文字", () => {
      expect(normalizeGrammarAnswerText("")).toBe("")
    })
  })
})

describe("gradeGrammarAnswer", () => {
  const choice = { answer: 1, choices: ["throws", "is thrown", "is throwing", "has thrown"], type: "choice" } as const
  const reorder = {
    answers: [["This", "setting", "is", "ignored", "in", "production."]],
    tokens: ["is", "in", "ignored", "This", "production.", "setting"],
    type: "reorder",
  } as const
  const fillBlank = { accepted: ["is called", "gets called"], type: "fill_blank" } as const

  describe("正常系", () => {
    it("4 択は番号が一致すれば正解", () => {
      expect(gradeGrammarAnswer(choice, { choiceIndex: 1, type: "choice" })).toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(choice, { choiceIndex: 0, type: "choice" })).toEqual({ isCorrect: false, kind: "graded" })
    })

    it("4 択の番号は 0 と最後（3）も範囲の中（境界値）", () => {
      expect(gradeGrammarAnswer(choice, { choiceIndex: 0, type: "choice" })).toMatchObject({ kind: "graded" })
      expect(gradeGrammarAnswer(choice, { choiceIndex: 3, type: "choice" })).toMatchObject({ kind: "graded" })
    })

    it("並べ替えは語の並びが正解のどれかと一致すれば正解", () => {
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in", "production."], type: "reorder" }))
        .toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "in", "is", "ignored", "production."], type: "reorder" }))
        .toEqual({ isCorrect: false, kind: "graded" })
    })

    it("並べ替えは、同じ語が 2 つある設問で同じ語どうしを入れ替えても正解", () => {
      const repeated = { answers: [["the", "file", "and", "the", "folder"]], tokens: ["the", "folder", "and", "the", "file"], type: "reorder" } as const

      expect(gradeGrammarAnswer(repeated, { tokens: ["the", "file", "and", "the", "folder"], type: "reorder" })).toEqual({ isCorrect: true, kind: "graded" })
    })

    it("並べ替えは、正解の並びが 2 つある設問でどちらも正解", () => {
      const twoAnswers = {
        answers: [["the", "cache", "is", "cleared", "nightly"], ["nightly", "the", "cache", "is", "cleared"]],
        tokens: ["is", "nightly", "the", "cleared", "cache"],
        type: "reorder",
      } as const

      expect(gradeGrammarAnswer(twoAnswers, { tokens: ["the", "cache", "is", "cleared", "nightly"], type: "reorder" })).toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(twoAnswers, { tokens: ["nightly", "the", "cache", "is", "cleared"], type: "reorder" })).toEqual({ isCorrect: true, kind: "graded" })
    })

    it("穴埋めは空白・大文字・アポストロフィ・末尾のピリオドをならして比べ、候補のどれかと一致すれば正解", () => {
      expect(gradeGrammarAnswer(fillBlank, { text: "  Is\u3000Called. ", type: "fill_blank" })).toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(fillBlank, { text: "gets called", type: "fill_blank" })).toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer({ accepted: ["isn't"], type: "fill_blank" }, { text: "isn’t", type: "fill_blank" }))
        .toEqual({ isCorrect: true, kind: "graded" })
      expect(gradeGrammarAnswer(fillBlank, { text: "called", type: "fill_blank" })).toEqual({ isCorrect: false, kind: "graded" })
    })
  })

  describe("異常系", () => {
    it("形式が設問と違えば invalid", () => {
      expect(gradeGrammarAnswer(choice, { text: "is thrown", type: "fill_blank" })).toEqual({ kind: "invalid", reason: "type_mismatch" })
      expect(gradeGrammarAnswer(reorder, { choiceIndex: 0, type: "choice" })).toEqual({ kind: "invalid", reason: "type_mismatch" })
      expect(gradeGrammarAnswer(fillBlank, { tokens: ["is", "called"], type: "reorder" })).toEqual({ kind: "invalid", reason: "type_mismatch" })
    })

    it("穴埋めがならすと空（空白だけ・ピリオドだけ）なら invalid", () => {
      expect(gradeGrammarAnswer(fillBlank, { text: " \u3000 ", type: "fill_blank" })).toEqual({ kind: "invalid", reason: "empty_text" })
      expect(gradeGrammarAnswer(fillBlank, { text: ".", type: "fill_blank" })).toEqual({ kind: "invalid", reason: "empty_text" })
    })

    it("4 択の番号が範囲外・整数でなければ invalid（境界値）", () => {
      expect(gradeGrammarAnswer(choice, { choiceIndex: 4, type: "choice" })).toEqual({ kind: "invalid", reason: "choice_out_of_range" })
      expect(gradeGrammarAnswer(choice, { choiceIndex: -1, type: "choice" })).toEqual({ kind: "invalid", reason: "choice_out_of_range" })
      expect(gradeGrammarAnswer(choice, { choiceIndex: 1.5, type: "choice" })).toEqual({ kind: "invalid", reason: "choice_out_of_range" })
    })

    it("並べ替えの語が設問の語の並べ替えでなければ invalid", () => {
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in", "production"], type: "reorder" }))
        .toEqual({ kind: "invalid", reason: "not_permutation" })
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in"], type: "reorder" }))
        .toEqual({ kind: "invalid", reason: "not_permutation" })
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in", "production.", "is"], type: "reorder" }))
        .toEqual({ kind: "invalid", reason: "not_permutation" })
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in", "production.", "extra"], type: "reorder" }))
        .toEqual({ kind: "invalid", reason: "not_permutation" })
    })
  })
})

describe("findGrammarCorrectAnswer", () => {
  describe("正常系", () => {
    it("4 択は正解の番号、並べ替え・穴埋めは候補の最初", () => {
      expect(findGrammarCorrectAnswer({ answer: 2, choices: ["a", "b", "c", "d"], type: "choice" })).toEqual({ choiceIndex: 2, type: "choice" })
      expect(findGrammarCorrectAnswer({ answers: [["a", "b"], ["b", "a"]], tokens: ["b", "a"], type: "reorder" })).toEqual({ tokens: ["a", "b"], type: "reorder" })
      expect(findGrammarCorrectAnswer({ accepted: ["is called", "gets called"], type: "fill_blank" })).toEqual({ text: "is called", type: "fill_blank" })
    })
  })
})

describe("resolveGrammarSectionCompletion", () => {
  const exerciseKeys = ["q1", "q2", "q3"]
  const record = (exerciseKey: string, isCorrect: boolean) => ({ exerciseKey, isCorrect })

  describe("正常系", () => {
    it("全問 1 回目で正解なら完了でき、1 回目の正解は全部", () => {
      expect(resolveGrammarSectionCompletion({ answers: [record("q1", true), record("q2", true), record("q3", true)], exerciseKeys })).toEqual({
        canComplete: true,
        firstCorrectCount: 3,
        retryExerciseKeys: [],
        unansweredExerciseKeys: [],
      })
    })

    it("1 回目に間違えた設問は、2 回目に間違えても完了でき、2 回目に正解しても 1 回目の正解に入らない", () => {
      const answers = [record("q1", false), record("q2", true), record("q3", false), record("q1", false), record("q3", true)]

      expect(resolveGrammarSectionCompletion({ answers, exerciseKeys })).toEqual({
        canComplete: true,
        firstCorrectCount: 1,
        retryExerciseKeys: [],
        unansweredExerciseKeys: [],
      })
    })

    it("今の中身に無い設問の答えは数えない", () => {
      const answers = [record("q1", true), record("q2", true), record("q3", true), record("removed", false)]

      expect(resolveGrammarSectionCompletion({ answers, exerciseKeys })).toEqual({
        canComplete: true,
        firstCorrectCount: 3,
        retryExerciseKeys: [],
        unansweredExerciseKeys: [],
      })
    })
  })

  describe("異常系", () => {
    it("何も答えていなければ全部が未回答で、完了できない", () => {
      expect(resolveGrammarSectionCompletion({ answers: [], exerciseKeys })).toEqual({
        canComplete: false,
        firstCorrectCount: 0,
        retryExerciseKeys: [],
        unansweredExerciseKeys: ["q1", "q2", "q3"],
      })
    })

    it("1 回目に間違えて 2 回目を答えていなければ解き直しが残り、完了できない（境界値）", () => {
      expect(resolveGrammarSectionCompletion({ answers: [record("q1", false), record("q2", true), record("q3", true)], exerciseKeys })).toEqual({
        canComplete: false,
        firstCorrectCount: 2,
        retryExerciseKeys: ["q1"],
        unansweredExerciseKeys: [],
      })
    })

    it("中身に足された設問は未回答になり、完了できない", () => {
      const answers = [record("q1", true), record("q2", true), record("q3", true)]

      expect(resolveGrammarSectionCompletion({ answers, exerciseKeys: [...exerciseKeys, "q4"] })).toEqual({
        canComplete: false,
        firstCorrectCount: 3,
        retryExerciseKeys: [],
        unansweredExerciseKeys: ["q4"],
      })
    })
  })
})

describe("isGrammarTestPassed", () => {
  describe("正常系", () => {
    it.each([
      [7, 10],
      [7, 9],
      [10, 10],
    ])("%i / %i は合格（7 / 10 はちょうど 70% の境界値）", (correctCount, exerciseCount) => {
      expect(isGrammarTestPassed({ correctCount, exerciseCount })).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each([
      [6, 10],
      [6, 9],
      [0, 0],
    ])("%i / %i は不合格（0 問は不合格）", (correctCount, exerciseCount) => {
      expect(isGrammarTestPassed({ correctCount, exerciseCount })).toBe(false)
    })
  })
})
