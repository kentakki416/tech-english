import {
  GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN,
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_FIGURE_ROLES,
  GRAMMAR_SECTION_KEY_PATTERN,
} from "../../src/const/grammar"
import {
  buildGrammarTestKey,
  countGrammarTestXpSources,
  gradeGrammarAnswer,
  isGrammarTestKey,
  isGrammarTestPassed,
  normalizeGrammarAnswerText,
  resolveGrammarCorrectAnswers,
  resolveGrammarSectionCompletion,
  splitGrammarSectionKey,
  summarizeGrammarTestSubmissions,
} from "../../src/rules/grammar"
import type { GradableGrammarExercise } from "../../src/types/grammar-catalog"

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

describe("GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN", () => {
  describe("正常系", () => {
    it.each([
      ["ひらがな", "い"],
      ["カタカナ", "カ"],
      ["長音符", "ー"],
      ["漢字", "呼"],
      ["和文の句点", "。"],
      ["和文の読点", "、"],
    ])("%s（%s）を含む", (_, character) => {
      expect(GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN.test(`is ${character}called`)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each([
      ["英字・空白・記号", "is called, isn't it?"],
      ["全角の英字", "ｉｓ　ｃａｌｌｅｄ"],
      ["半角カナ（NFKC の前）", "ｲｽ"],
    ])("%s は含まない", (_, text) => {
      expect(GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN.test(text)).toBe(false)
    })
  })

  describe("境界値", () => {
    it.each(["\u3001", "\u30FF", "\u3400", "\u9FFF"])("範囲の端の %j を含む", (character) => {
      expect(GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN.test(character)).toBe(true)
    })

    it.each(["\u3000", "\u3100", "\u33FF", "\uA000"])("範囲のすぐ外の %j は含まない", (character) => {
      expect(GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN.test(character)).toBe(false)
    })

    it("半角カナは NFKC でならすとかなになって含む", () => {
      expect(GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN.test("ｲｽ".normalize("NFKC"))).toBe(true)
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
      ["全角の英字と全角の空白を半角にする", "Ｉｓ\u3000Ｃａｌｌｅｄ", "is called"],
      ["全角の数字とピリオドを半角にする", "Ｎｏｄｅ．ｊｓ　１６", "node.js 16"],
      ["全角のアポストロフィ（＇）とハイフン（－）を半角にする", "ｉｓｎ＇ｔ ｗｅｌｌ－ｋｎｏｗｎ", "isn't well-known"],
      ["全角の末尾のピリオド（．）も 1 つ落とす", "ｉｓ ｃａｌｌｅｄ．", "is called"],
      ["マイナス記号（− U+2212）を - にする", "ｂｕｉｌｔ\u2212ｉｎ", "built-in"],
    ])("%s", (_label, text, expected) => {
      expect(normalizeGrammarAnswerText(text)).toBe(expected)
    })

    it("ひらがなの入力の長音（ー）と句点（。）は - と . にしない", () => {
      expect(normalizeGrammarAnswerText("wellーknown。")).toBe("wellーknown。")
    })
  })

  describe("異常系", () => {
    it("空文字は空文字", () => {
      expect(normalizeGrammarAnswerText("")).toBe("")
    })
  })
})

describe("gradeGrammarAnswer", () => {
  const choice = { answer: 1, choices: ["throws", "is thrown", "is throwing", "has thrown"], type: "choice" } satisfies GradableGrammarExercise
  const reorder = {
    answers: [["This", "setting", "is", "ignored", "in", "production."]],
    tokens: ["is", "in", "ignored", "This", "production.", "setting"],
    type: "reorder",
  } satisfies GradableGrammarExercise
  const fillBlank = { accepted: ["is called", "gets called"], type: "fill_blank" } satisfies GradableGrammarExercise

  describe("正常系", () => {
    it("4 択は番号が一致すれば正解", () => {
      expect(gradeGrammarAnswer(choice, { choiceIndex: 1, type: "choice" })).toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
      expect(gradeGrammarAnswer(choice, { choiceIndex: 0, type: "choice" })).toEqual({ isCorrect: false, kind: "graded", matchedCandidateIndex: null })
    })

    it("4 択の番号は 0 と最後（3）も範囲の中（境界値）", () => {
      expect(gradeGrammarAnswer(choice, { choiceIndex: 0, type: "choice" })).toMatchObject({ kind: "graded" })
      expect(gradeGrammarAnswer(choice, { choiceIndex: 3, type: "choice" })).toMatchObject({ kind: "graded" })
    })

    it("並べ替えは語の並びが正解のどれかと一致すれば正解", () => {
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "is", "ignored", "in", "production."], type: "reorder" }))
        .toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
      expect(gradeGrammarAnswer(reorder, { tokens: ["This", "setting", "in", "is", "ignored", "production."], type: "reorder" }))
        .toEqual({ isCorrect: false, kind: "graded", matchedCandidateIndex: null })
    })

    it("並べ替えは、同じ語が 2 つある設問で同じ語どうしを入れ替えても正解", () => {
      const repeated = { answers: [["the", "file", "and", "the", "folder"]], tokens: ["the", "folder", "and", "the", "file"], type: "reorder" } satisfies GradableGrammarExercise

      expect(gradeGrammarAnswer(repeated, { tokens: ["the", "file", "and", "the", "folder"], type: "reorder" })).toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
    })

    it("並べ替えは、正解の並びが 2 つある設問でどちらも正解で、合った並びの位置を返す", () => {
      const twoAnswers = {
        answers: [["the", "cache", "is", "cleared", "nightly"], ["nightly", "the", "cache", "is", "cleared"]],
        tokens: ["is", "nightly", "the", "cleared", "cache"],
        type: "reorder",
      } satisfies GradableGrammarExercise

      expect(gradeGrammarAnswer(twoAnswers, { tokens: ["the", "cache", "is", "cleared", "nightly"], type: "reorder" })).toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
      expect(gradeGrammarAnswer(twoAnswers, { tokens: ["nightly", "the", "cache", "is", "cleared"], type: "reorder" })).toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 1 })
    })

    it("穴埋めは空白・大文字・アポストロフィ・末尾のピリオドをならして比べ、候補のどれかと一致すれば正解で、合った候補の位置を返す", () => {
      expect(gradeGrammarAnswer(fillBlank, { text: "  Is\u3000Called. ", type: "fill_blank" })).toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
      expect(gradeGrammarAnswer(fillBlank, { text: "gets called", type: "fill_blank" })).toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 1 })
      expect(gradeGrammarAnswer({ accepted: ["isn't"], type: "fill_blank" }, { text: "isn’t", type: "fill_blank" }))
        .toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
      expect(gradeGrammarAnswer(fillBlank, { text: "called", type: "fill_blank" })).toEqual({ isCorrect: false, kind: "graded", matchedCandidateIndex: null })
    })

    it("穴埋めは全角の英数字・全角の空白で打っても候補と一致すれば正解で、違う語は不正解のまま", () => {
      expect(gradeGrammarAnswer(fillBlank, { text: "Ｉｓ\u3000Ｃａｌｌｅｄ．", type: "fill_blank" })).toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
      expect(gradeGrammarAnswer({ accepted: ["isn't"], type: "fill_blank" }, { text: "ｉｓｎ＇ｔ", type: "fill_blank" }))
        .toEqual({ isCorrect: true, kind: "graded", matchedCandidateIndex: 0 })
      expect(gradeGrammarAnswer(fillBlank, { text: "ｗａｓ\u3000ｃａｌｌｅｄ", type: "fill_blank" })).toEqual({ isCorrect: false, kind: "graded", matchedCandidateIndex: null })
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
      expect(gradeGrammarAnswer(fillBlank, { text: "\u3000．", type: "fill_blank" })).toEqual({ kind: "invalid", reason: "empty_text" })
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

describe("resolveGrammarCorrectAnswers", () => {
  const fillBlank = { accepted: ["can't", "cannot", "can not"], type: "fill_blank" } satisfies GradableGrammarExercise
  const reorder = {
    answers: [["the", "cache", "is", "cleared", "nightly"], ["nightly", "the", "cache", "is", "cleared"]],
    tokens: ["is", "nightly", "the", "cleared", "cache"],
    type: "reorder",
  } satisfies GradableGrammarExercise

  describe("正常系", () => {
    it("選択は正解の番号を正しい答えにし、ほかの答え方は空", () => {
      expect(resolveGrammarCorrectAnswers({ answer: { choiceIndex: 0, type: "choice" }, exercise: { answer: 2, choices: ["a", "b", "c", "d"], type: "choice" }, isCorrect: false }))
        .toEqual({ correctAnswer: { choiceIndex: 2, type: "choice" }, otherAnswers: [] })
    })

    it("最初の候補で正解なら、最初の候補を正しい答えにし、残りを教材の順にほかの答え方にする", () => {
      expect(resolveGrammarCorrectAnswers({ answer: { text: "Can't", type: "fill_blank" }, exercise: fillBlank, isCorrect: true })).toEqual({
        correctAnswer: { text: "can't", type: "fill_blank" },
        otherAnswers: [{ text: "cannot", type: "fill_blank" }, { text: "can not", type: "fill_blank" }],
      })
    })

    it("別解で正解なら、学習者が打った文字ではなく合った候補の文字を正しい答えにし、最初の候補をほかの答え方の先頭にする", () => {
      expect(resolveGrammarCorrectAnswers({ answer: { text: " Can  Not. ", type: "fill_blank" }, exercise: fillBlank, isCorrect: true })).toEqual({
        correctAnswer: { text: "can not", type: "fill_blank" },
        otherAnswers: [{ text: "can't", type: "fill_blank" }, { text: "cannot", type: "fill_blank" }],
      })
      expect(resolveGrammarCorrectAnswers({ answer: { tokens: ["nightly", "the", "cache", "is", "cleared"], type: "reorder" }, exercise: reorder, isCorrect: true })).toEqual({
        correctAnswer: { tokens: ["nightly", "the", "cache", "is", "cleared"], type: "reorder" },
        otherAnswers: [{ tokens: ["the", "cache", "is", "cleared", "nightly"], type: "reorder" }],
      })
    })

    it("不正解なら、最初の候補を正しい答えにし、残りをほかの答え方にする", () => {
      expect(resolveGrammarCorrectAnswers({ answer: { text: "can", type: "fill_blank" }, exercise: fillBlank, isCorrect: false })).toEqual({
        correctAnswer: { text: "can't", type: "fill_blank" },
        otherAnswers: [{ text: "cannot", type: "fill_blank" }, { text: "can not", type: "fill_blank" }],
      })
    })

    it("候補が 1 つなら、ほかの答え方は空", () => {
      expect(resolveGrammarCorrectAnswers({ answer: { text: "is called", type: "fill_blank" }, exercise: { accepted: ["is called"], type: "fill_blank" }, isCorrect: true }))
        .toEqual({ correctAnswer: { text: "is called", type: "fill_blank" }, otherAnswers: [] })
    })
  })

  describe("エッジケース", () => {
    it("記録した正誤が不正解なら、答えが今の候補に合っても最初の候補を正しい答えにする（教材が後から候補を足したとき）", () => {
      expect(resolveGrammarCorrectAnswers({ answer: { text: "cannot", type: "fill_blank" }, exercise: fillBlank, isCorrect: false }).correctAnswer)
        .toEqual({ text: "can't", type: "fill_blank" })
    })

    it("記録した正誤が正解でも、答えが今の候補のどれにも合わなければ最初の候補を正しい答えにする（教材が後から候補を外したとき）", () => {
      expect(resolveGrammarCorrectAnswers({ answer: { text: "can no", type: "fill_blank" }, exercise: fillBlank, isCorrect: true }).correctAnswer)
        .toEqual({ text: "can't", type: "fill_blank" })
    })
  })
})

describe("resolveGrammarSectionCompletion", () => {
  const exerciseKeys = ["q1", "q2", "q3"]
  /**
   * 設問のキーと正誤だけを持つ、節の設問への答えの記録を作る
   */
  const buildAnswerRecord = (exerciseKey: string, isCorrect: boolean) => ({ exerciseKey, isCorrect })

  describe("正常系", () => {
    it("全問 1 回目で正解なら完了でき、1 回目の正解は全部", () => {
      expect(resolveGrammarSectionCompletion({ answers: [buildAnswerRecord("q1", true), buildAnswerRecord("q2", true), buildAnswerRecord("q3", true)], exerciseKeys })).toEqual({
        canComplete: true,
        firstCorrectCount: 3,
        retryExerciseKeys: [],
        unansweredExerciseKeys: [],
      })
    })

    it("1 回目に間違えた設問は、2 回目に間違えても完了でき、2 回目に正解しても 1 回目の正解に入らない", () => {
      const answers = [buildAnswerRecord("q1", false), buildAnswerRecord("q2", true), buildAnswerRecord("q3", false), buildAnswerRecord("q1", false), buildAnswerRecord("q3", true)]

      expect(resolveGrammarSectionCompletion({ answers, exerciseKeys })).toEqual({
        canComplete: true,
        firstCorrectCount: 1,
        retryExerciseKeys: [],
        unansweredExerciseKeys: [],
      })
    })

    it("今の中身に無い設問の答えは数えない", () => {
      const answers = [buildAnswerRecord("q1", true), buildAnswerRecord("q2", true), buildAnswerRecord("q3", true), buildAnswerRecord("removed", false)]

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
      expect(resolveGrammarSectionCompletion({ answers: [buildAnswerRecord("q1", false), buildAnswerRecord("q2", true), buildAnswerRecord("q3", true)], exerciseKeys })).toEqual({
        canComplete: false,
        firstCorrectCount: 2,
        retryExerciseKeys: ["q1"],
        unansweredExerciseKeys: [],
      })
    })

    it("中身に足された設問は未回答になり、完了できない", () => {
      const answers = [buildAnswerRecord("q1", true), buildAnswerRecord("q2", true), buildAnswerRecord("q3", true)]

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

/**
 * 章末テストの採点の記録を作る。章は既定で passive-voice の章末テスト、study_date は既定で 2026-12-07
 */
const buildTestRecord = (id: number, correctCount: number, overrides: { createdAt?: Date; sectionKey?: string; studyDate?: string } = {}) => ({
  id,
  correctCount,
  sectionKey: overrides.sectionKey ?? "passive-voice.test",
  studyDate: overrides.studyDate ?? "2026-12-07",
  createdAt: overrides.createdAt ?? new Date(`2026-12-0${id}T00:00:00.000Z`),
})

describe("summarizeGrammarTestSubmissions", () => {
  describe("正常系", () => {
    it("初めての採点は伸びが正答数、上回ると前の最高点との差、下回る・同じなら 0 で、前の最高点を持ち回る", () => {
      const summaries = summarizeGrammarTestSubmissions([buildTestRecord(1, 7), buildTestRecord(2, 8), buildTestRecord(3, 5), buildTestRecord(4, 8)])

      expect(summaries.map(({ gainedCorrectCount, isFirstSubmission, previousBestCorrectCount }) => ({ gainedCorrectCount, isFirstSubmission, previousBestCorrectCount }))).toEqual([
        { gainedCorrectCount: 7, isFirstSubmission: true, previousBestCorrectCount: null },
        { gainedCorrectCount: 1, isFirstSubmission: false, previousBestCorrectCount: 7 },
        { gainedCorrectCount: 0, isFirstSubmission: false, previousBestCorrectCount: 8 },
        { gainedCorrectCount: 0, isFirstSubmission: false, previousBestCorrectCount: 8 },
      ])
      expect(summaries[0]).toEqual({
        id: 1,
        correctCount: 7,
        gainedCorrectCount: 7,
        isFirstSubmission: true,
        previousBestCorrectCount: null,
        sectionKey: "passive-voice.test",
        studyDate: "2026-12-07",
      })
    })

    it("正答 0 の初めての採点の次は、0 と比べて初めてではない（境界値）", () => {
      expect(summarizeGrammarTestSubmissions([buildTestRecord(1, 0), buildTestRecord(2, 3)]).map(({ gainedCorrectCount, isFirstSubmission, previousBestCorrectCount }) => ({ gainedCorrectCount, isFirstSubmission, previousBestCorrectCount })))
        .toEqual([
          { gainedCorrectCount: 0, isFirstSubmission: true, previousBestCorrectCount: null },
          { gainedCorrectCount: 3, isFirstSubmission: false, previousBestCorrectCount: 0 },
        ])
    })

    it("章ごとに別に数える", () => {
      const summaries = summarizeGrammarTestSubmissions([buildTestRecord(1, 7), buildTestRecord(2, 4, { sectionKey: "modal-strength.test" })])

      expect(summaries.map((summary) => summary.isFirstSubmission)).toEqual([true, true])
      expect(summaries.map((summary) => summary.gainedCorrectCount)).toEqual([7, 4])
    })

    it("並んでいない入力を id の順に並べ、createdAt が id と逆でも id の順（境界値）", () => {
      const summaries = summarizeGrammarTestSubmissions([
        buildTestRecord(2, 8, { createdAt: new Date("2026-12-07T00:00:00.000Z") }),
        buildTestRecord(1, 7, { createdAt: new Date("2026-12-07T00:00:01.000Z") }),
      ])

      expect(summaries.map((summary) => [summary.id, summary.isFirstSubmission, summary.gainedCorrectCount])).toEqual([[1, true, 7], [2, false, 1]])
    })
  })
})

describe("countGrammarTestXpSources", () => {
  describe("正常系", () => {
    it("range なしは、採点した章の数と最高点の合計に一致する", () => {
      const summaries = summarizeGrammarTestSubmissions([
        buildTestRecord(1, 7),
        buildTestRecord(2, 8),
        buildTestRecord(3, 5),
        buildTestRecord(4, 6, { sectionKey: "modal-strength.test" }),
      ])

      expect(countGrammarTestXpSources(summaries)).toEqual({ completedCount: 2, gainedCorrectCount: 8 + 6 })
    })

    it("range の前に初めて採点した章を range の中で上回ると、伸びだけを数える", () => {
      const summaries = summarizeGrammarTestSubmissions([buildTestRecord(1, 7, { studyDate: "2026-11-30" }), buildTestRecord(2, 9, { studyDate: "2026-12-01" })])

      expect(countGrammarTestXpSources(summaries, { from: "2026-12-01", to: "2026-12-07" })).toEqual({ completedCount: 0, gainedCorrectCount: 2 })
    })

    it("from・to ちょうどの日を含み、前日・翌日を含まない（境界値）", () => {
      const summaries = summarizeGrammarTestSubmissions([
        buildTestRecord(1, 1, { sectionKey: "a.test", studyDate: "2026-11-30" }),
        buildTestRecord(2, 2, { sectionKey: "b.test", studyDate: "2026-12-01" }),
        buildTestRecord(3, 3, { sectionKey: "c.test", studyDate: "2026-12-07" }),
        buildTestRecord(4, 4, { sectionKey: "d.test", studyDate: "2026-12-08" }),
      ])

      expect(countGrammarTestXpSources(summaries, { from: "2026-12-01", to: "2026-12-07" })).toEqual({ completedCount: 2, gainedCorrectCount: 5 })
    })
  })

  describe("異常系", () => {
    it("採点が無ければ 0", () => {
      expect(countGrammarTestXpSources([])).toEqual({ completedCount: 0, gainedCorrectCount: 0 })
    })
  })
})
