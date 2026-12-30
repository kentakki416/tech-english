import type { GrammarPublicExercise } from "@repo/api-schema"

import type { ExerciseFeedback } from "@/features/grammar/exercise-flow"
import {
  buildChoiceAnswerView,
  buildGrammarAnswer,
  calculateFillBlankInputSize,
  describeAnswerResultAnnouncement,
  describeGrammarAnswer,
  describeMissingAnswer,
  describeOtherGrammarAnswers,
  EMPTY_EXERCISE_DRAFT,
  fillBlanksWithCorrectAnswer,
  forTesting,
  isAnswerForExercise,
  isJapaneseText,
  listRemainingReorderTokens,
  placeReorderToken,
  removeReorderToken,
  restoreExerciseDraft,
  restoreReorderPlacement,
  type SentenceExercise,
  splitSentenceAtBlank,
  splitSentenceAtBlanks,
} from "@/features/grammar/exercise-text"

const { hasFillBlankAnswerText, listJapaneseInputCharacters } = forTesting

const BASE = { context_ja: null, hint_ja: null, prompt_ja: "問い", source: "docs" as const }

const CHOICE: GrammarPublicExercise = {
  ...BASE,
  choices: ["throws", "is thrown", "is throwing", "has thrown"],
  key: "error-thrown",
  sentence: "If the file cannot be found, an error ____.",
  type: "choice",
}

const REORDER: GrammarPublicExercise = {
  ...BASE,
  key: "setting-ignored",
  tokens: ["the", "is", "the", "production."],
  type: "reorder",
}

const FILL_BLANK: GrammarPublicExercise = {
  ...BASE,
  key: "handler-called",
  sentence: "The `onChange` handler ____ (call) every time.",
  type: "fill_blank",
}

describe("splitSentenceAtBlank", () => {
  describe("正常系", () => {
    it("空所の前後に分ける（真ん中・先頭・末尾）", () => {
      expect(splitSentenceAtBlank("an error ____.")).toEqual({ after: ".", before: "an error " })
      expect(splitSentenceAtBlank("____ is called")).toEqual({ after: " is called", before: "" })
      expect(splitSentenceAtBlank("It was ____")).toEqual({ after: "", before: "It was " })
    })
  })

  describe("異常系", () => {
    it("空所が無ければ null", () => {
      expect(splitSentenceAtBlank("The old API keys will be revoked on March 1.")).toBeNull()
    })
  })
})

describe("splitSentenceAtBlanks", () => {
  describe("正常系", () => {
    it("空所の前後の文字に分け、要素は空所の数より 1 つ多い", () => {
      expect(splitSentenceAtBlanks("I found ____ bug. ____ bug only happens.")).toEqual(["I found ", " bug. ", " bug only happens."])
      expect(splitSentenceAtBlanks("an error ____.")).toEqual(["an error ", "."])
    })
  })

  describe("境界値", () => {
    it("空所が無ければ文だけの 1 要素", () => {
      expect(splitSentenceAtBlanks("The old API keys will be revoked on March 1.")).toEqual(["The old API keys will be revoked on March 1."])
    })
  })
})

describe("isJapaneseText", () => {
  describe("正常系", () => {
    it("ひらがな・カタカナ・漢字を含めば和文、英語が混ざっても和文", () => {
      expect(isJapaneseText("is thrown")).toBe(false)
      expect(isJapaneseText("古い API キーは無効にされる")).toBe(true)
      expect(isJapaneseText("`orders` テーブル")).toBe(true)
    })
  })
})

describe("並べ替えの欄の操作", () => {
  describe("正常系", () => {
    it("同じ語が 2 つあっても添字で区別して置き、残りを添字で返す", () => {
      const placed = placeReorderToken(placeReorderToken([], 2), 0)
      expect(placed).toEqual([2, 0])
      expect(listRemainingReorderTokens(4, placed)).toEqual([1, 3])
    })

    it("真ん中の語を戻すと、ほかの順は変わらない", () => {
      expect(removeReorderToken([3, 1, 0], 1)).toEqual([3, 0])
    })
  })

  describe("異常系", () => {
    it("置いた添字はもう一度置かない", () => {
      expect(placeReorderToken([1], 1)).toEqual([1])
    })
  })
})

describe("buildGrammarAnswer", () => {
  describe("正常系", () => {
    it("4 択は選んだ元の番号で答える", () => {
      expect(buildGrammarAnswer(CHOICE, { ...EMPTY_EXERCISE_DRAFT, choiceIndex: 1 })).toEqual({ choice_index: 1, type: "choice" })
    })

    it("並べ替えは全部の語を置いたら、置いた順の語（句読点つきのまま）で答える", () => {
      expect(buildGrammarAnswer(REORDER, { ...EMPTY_EXERCISE_DRAFT, placed: [2, 1, 0, 3] })).toEqual({
        tokens: ["the", "is", "the", "production."],
        type: "reorder",
      })
    })

    it("穴埋めは入力のまま送る（ならしは api の採点が行う）", () => {
      expect(buildGrammarAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: " Is  Called. " })).toEqual({ text: " Is  Called. ", type: "fill_blank" })
      expect(buildGrammarAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "ｉｓ　ｃａｌｌｅｄ" })).toEqual({ text: "ｉｓ　ｃａｌｌｅｄ", type: "fill_blank" })
    })
  })

  describe("異常系", () => {
    it("答えのスキーマに合わない穴埋め（201 字以上）は null", () => {
      expect(buildGrammarAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "a".repeat(201) })).toBeNull()
    })

    it("そろっていなければ null（未選択・語が残っている・空白とピリオドだけ）", () => {
      expect(buildGrammarAnswer(CHOICE, EMPTY_EXERCISE_DRAFT)).toBeNull()
      expect(buildGrammarAnswer(REORDER, { ...EMPTY_EXERCISE_DRAFT, placed: [0, 1, 2] })).toBeNull()
      expect(buildGrammarAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: " . " })).toBeNull()
    })

    it("かな・漢字・和文の記号を含む穴埋めは null（英字に切り替え忘れた答えは必ず不正解なので送らない）", () => {
      expect(buildGrammarAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "いｓ　かっぇｄ" })).toBeNull()
      expect(buildGrammarAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "ｉｓ　ｃａｌｌｅｄ。" })).toBeNull()
    })
  })
})

describe("hasFillBlankAnswerText", () => {
  describe("正常系", () => {
    it("語があれば答えにする", () => {
      expect(hasFillBlankAnswerText("is called")).toBe(true)
      expect(hasFillBlankAnswerText(". .")).toBe(true)
    })
  })

  describe("異常系", () => {
    it("空・空白だけ・ピリオドだけは、api が 400 にするので答えにしない", () => {
      expect(hasFillBlankAnswerText("")).toBe(false)
      expect(hasFillBlankAnswerText("   ")).toBe(false)
      expect(hasFillBlankAnswerText(" . ")).toBe(false)
      expect(hasFillBlankAnswerText("．")).toBe(false)
      expect(hasFillBlankAnswerText("\u3000．\u3000")).toBe(false)
      expect(hasFillBlankAnswerText("﹒")).toBe(false)
    })
  })
})

describe("calculateFillBlankInputSize", () => {
  describe("正常系", () => {
    it("半角の答えは字数に 2 を足した幅", () => {
      expect(calculateFillBlankInputSize("has been deleted")).toBe(18)
    })

    it("全角の文字（East Asian Width が F / W）は 2 字に数える", () => {
      expect(calculateFillBlankInputSize("ｉｓ　ｃａｌｌｅｄ．")).toBe(22)
      expect(calculateFillBlankInputSize("ｈａｓ　ｂｅｅｎ　ｄｅｌｅｔｅｄ")).toBe(34)
      expect(calculateFillBlankInputSize("いｓ　かっぇｄ")).toBe(16)
    })
  })

  describe("境界値", () => {
    it("下限は 12 字", () => {
      expect(calculateFillBlankInputSize("")).toBe(12)
      expect(calculateFillBlankInputSize("a".repeat(10))).toBe(12)
      expect(calculateFillBlankInputSize("a".repeat(11))).toBe(13)
      expect(calculateFillBlankInputSize("ｉｓ　ｃａ")).toBe(12)
      expect(calculateFillBlankInputSize("ｉｓ　ｃａｌ")).toBe(14)
    })

    it("半角カナ（East Asian Width が H）は 1 字に数える", () => {
      expect(calculateFillBlankInputSize("ｲ".repeat(11))).toBe(13)
    })
  })
})

describe("listJapaneseInputCharacters", () => {
  describe("正常系", () => {
    it("英字だけ（全角の英字を含む）なら空", () => {
      expect(listJapaneseInputCharacters("is called")).toEqual([])
      expect(listJapaneseInputCharacters("ｉｓ　ｃａｌｌｅｄ．")).toEqual([])
      expect(listJapaneseInputCharacters("ｈａｓ　ｂｅｅｎ　ｄｅｌｅｔｅｄ")).toEqual([])
    })

    it("かな・漢字・和文の記号を、重ねずに出てきた順で返す", () => {
      expect(listJapaneseInputCharacters("いｓ　かっぇｄ")).toEqual(["い", "か", "っ", "ぇ"])
      expect(listJapaneseInputCharacters("ｉｓ　ｃａｌｌｅｄ。")).toEqual(["。"])
      expect(listJapaneseInputCharacters("呼ばれる呼ばれる")).toEqual(["呼", "ば", "れ", "る"])
      expect(listJapaneseInputCharacters("is-calledー、")).toEqual(["ー", "、"])
    })
  })

  describe("境界値", () => {
    it("和文の記号は U+3001〜U+303F。全角の空白（U+3000）は NFKC で空白になるので含めない", () => {
      expect(listJapaneseInputCharacters("is\u3000called")).toEqual([])
      expect(listJapaneseInputCharacters("\u3001\u303F")).toEqual(["\u3001", "\u303F"])
    })

    it("半角カナは NFKC でかなになるので含める", () => {
      expect(listJapaneseInputCharacters("ｲｽ")).toEqual(["ｲ", "ｽ"])
    })
  })
})

describe("describeMissingAnswer", () => {
  describe("正常系", () => {
    it("形式ごとに、答えるために足りないことを伝える", () => {
      expect(describeMissingAnswer(CHOICE, EMPTY_EXERCISE_DRAFT)).toBe("選択肢を 1 つ選んでください")
      expect(describeMissingAnswer(REORDER, EMPTY_EXERCISE_DRAFT)).toBe("すべての語を並べてください")
      expect(describeMissingAnswer(FILL_BLANK, EMPTY_EXERCISE_DRAFT)).toBe("空所に入る語を入力してください")
    })

    it("穴埋めの答えが長すぎて送れないときは、長すぎることを伝える", () => {
      expect(describeMissingAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "a".repeat(201) })).toBe("答えが長すぎます。空所に入る語だけを入力してください")
    })

    it("穴埋めに日本語の文字があるときは、その文字（3 字まで）と英字で入力することを伝える", () => {
      expect(describeMissingAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "ｉｓ　ｃａｌｌｅｄ。" })).toBe("「。」は日本語の文字です。英字で入力してください")
      expect(describeMissingAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "いｓ　かっ" })).toBe("「い」「か」「っ」は日本語の文字です。英字で入力してください")
      expect(describeMissingAnswer(FILL_BLANK, { ...EMPTY_EXERCISE_DRAFT, text: "いｓ　かっぇｄ" })).toBe("「い」「か」「っ」などは日本語の文字です。英字で入力してください")
    })
  })
})

describe("describeGrammarAnswer", () => {
  describe("正常系", () => {
    it("4 択は表示の位置の記号と選択肢の文", () => {
      expect(describeGrammarAnswer({ answer: { choice_index: 1, type: "choice" }, choiceOrder: [2, 0, 3, 1], exercise: CHOICE })).toBe("D is thrown")
    })

    it("並べ替えは句読点つきの語を空白でつなぎ、穴埋めは文字のまま", () => {
      expect(describeGrammarAnswer({ answer: { tokens: ["This", "setting", "is", "ignored", "in", "production."], type: "reorder" }, choiceOrder: [], exercise: REORDER }))
        .toBe("This setting is ignored in production.")
      expect(describeGrammarAnswer({ answer: { text: "is called", type: "fill_blank" }, choiceOrder: [], exercise: FILL_BLANK })).toBe("is called")
    })
  })
})

describe("describeOtherGrammarAnswers", () => {
  describe("正常系", () => {
    it("ほかの答え方を表示の文にして、穴埋めも並べ替えも答えの間を「 ／ 」で区切る", () => {
      expect(describeOtherGrammarAnswers({ choiceOrder: [], exercise: FILL_BLANK, otherAnswers: [{ text: "cannot", type: "fill_blank" }, { text: "can not", type: "fill_blank" }] }))
        .toBe("cannot ／ can not")
      expect(describeOtherGrammarAnswers({
        choiceOrder: [],
        exercise: REORDER,
        otherAnswers: [
          { tokens: ["In", "production,", "this", "setting", "is", "ignored."], type: "reorder" },
          { tokens: ["This", "setting", "is", "ignored", "in", "production."], type: "reorder" },
        ],
      })).toBe("In production, this setting is ignored. ／ This setting is ignored in production.")
    })

    it("ほかの答え方が 1 つなら区切りを入れない", () => {
      expect(describeOtherGrammarAnswers({ choiceOrder: [], exercise: REORDER, otherAnswers: [{ tokens: ["In", "production,", "this", "setting", "is", "ignored."], type: "reorder" }] }))
        .toBe("In production, this setting is ignored.")
    })
  })

  describe("エッジケース", () => {
    it("ほかの答え方が無ければ null", () => {
      expect(describeOtherGrammarAnswers({ choiceOrder: [], exercise: FILL_BLANK, otherAnswers: [] })).toBeNull()
    })
  })
})

describe("describeAnswerResultAnnouncement", () => {
  const result = { correct_answer: { text: "can't", type: "fill_blank" as const }, explanation_ja: "解説", is_correct: true, mistake_ja: "間違い", other_answers: [] }

  describe("正常系", () => {
    it("ほかの答え方があれば、画面の区切りではなく「・」でつないで、正誤と正しい答えの後に続ける", () => {
      expect(describeAnswerResultAnnouncement({
        choiceOrder: [],
        exercise: FILL_BLANK,
        result: { ...result, other_answers: [{ text: "cannot", type: "fill_blank" }, { text: "can not", type: "fill_blank" }] },
      })).toBe("正解。正しい答えは can't です。ほかの答え方は cannot・can not です")
    })

    it("ほかの答え方が無ければ、正誤と正しい答えで終える", () => {
      expect(describeAnswerResultAnnouncement({ choiceOrder: [], exercise: FILL_BLANK, result: { ...result, is_correct: false } })).toBe("不正解。正しい答えは can't です")
    })

    it("選択肢の正しい答えにバッククォートで囲んだコードがあれば、記号を外して中身の文字だけを読む", () => {
      const choiceWithCode: GrammarPublicExercise = {
        choices: ["権限が無いため、`data.csv` を開けなかった", "`data.csv` を開く権限が無い", "権限を変える", "開けた"],
        context_ja: null,
        hint_ja: null,
        key: "could-not-open",
        prompt_ja: "この文の意味として正しいものはどれですか。",
        source: "error_message",
        sentence: "Could not open data.csv: permission denied.",
        type: "choice",
      }

      expect(describeAnswerResultAnnouncement({ choiceOrder: [0, 1, 2, 3], exercise: choiceWithCode, result: { ...result, correct_answer: { choice_index: 0, type: "choice" } } }))
        .toBe("正解。正しい答えは A 権限が無いため、data.csv を開けなかった です")
    })

    it("ほかの答え方のバッククォートも外し、対になっていないバッククォートは残す", () => {
      expect(describeAnswerResultAnnouncement({
        choiceOrder: [],
        exercise: FILL_BLANK,
        result: { ...result, correct_answer: { text: "`npm ci`", type: "fill_blank" }, other_answers: [{ text: "`npm install`", type: "fill_blank" }, { text: "it`s", type: "fill_blank" }] },
      })).toBe("正解。正しい答えは npm ci です。ほかの答え方は npm install・it`s です")
    })
  })
})

describe("buildChoiceAnswerView", () => {
  const choices = ["throws", "is thrown", "is throwing", "has thrown"]
  const pairedChoices = ["the / A", "a / The", "a / A", "the / The"]
  /**
   * 正解が 2 番目の選択肢（choice_index 1）の 4 択に choiceIndex で答えたときの、答えの帯の内容を作る
   */
  const buildFeedback = (choiceIndex: number): ExerciseFeedback => ({
    answer: { choice_index: choiceIndex, type: "choice" },
    exerciseKey: "error-thrown",
    phase: "first_pass",
    result: { correct_answer: { choice_index: 1, type: "choice" }, explanation_ja: "解説", is_correct: choiceIndex === 1, mistake_ja: "間違い", other_answers: [] },
  })

  describe("正常系", () => {
    it("採点の前は選んだ選択肢（元の 0 番目も）を空所に入れる", () => {
      expect(buildChoiceAnswerView({ blankCount: 1, choices, feedback: null, selectedIndex: 0 })).toEqual({ answeredIndex: null, blankTones: ["open"], blankWords: ["throws"], correctIndex: null })
    })

    it("採点の後は答えた選択肢を空所に入れ、正解なら correct、不正解なら wrong", () => {
      expect(buildChoiceAnswerView({ blankCount: 1, choices, feedback: buildFeedback(1), selectedIndex: 1 })).toEqual({ answeredIndex: 1, blankTones: ["correct"], blankWords: ["is thrown"], correctIndex: 1 })
      expect(buildChoiceAnswerView({ blankCount: 1, choices, feedback: buildFeedback(0), selectedIndex: 0 })).toEqual({ answeredIndex: 0, blankTones: ["wrong"], blankWords: ["throws"], correctIndex: 1 })
    })

    it("空所が 2 つなら、選択肢を / で区切った語を空所の順に入れる", () => {
      expect(buildChoiceAnswerView({ blankCount: 2, choices: pairedChoices, feedback: null, selectedIndex: 1 }).blankWords).toEqual(["a", "The"])
      expect(buildChoiceAnswerView({ blankCount: 2, choices: pairedChoices, feedback: buildFeedback(0), selectedIndex: 0 }).blankWords).toEqual(["the", "A"])
    })

    it("空所が 2 つなら、採点の前はどの空所も open", () => {
      expect(buildChoiceAnswerView({ blankCount: 2, choices: pairedChoices, feedback: null, selectedIndex: 2 }).blankTones).toEqual(["open", "open"])
    })

    it("空所が 2 つで答えた後は、空所ごとに正解の選択肢の語と比べて色を付ける", () => {
      expect(buildChoiceAnswerView({ blankCount: 2, choices: pairedChoices, feedback: buildFeedback(1), selectedIndex: 1 }).blankTones).toEqual(["correct", "correct"])
      expect(buildChoiceAnswerView({ blankCount: 2, choices: pairedChoices, feedback: buildFeedback(2), selectedIndex: 2 }).blankTones).toEqual(["correct", "wrong"])
      expect(buildChoiceAnswerView({ blankCount: 2, choices: pairedChoices, feedback: buildFeedback(3), selectedIndex: 3 }).blankTones).toEqual(["wrong", "correct"])
      expect(buildChoiceAnswerView({ blankCount: 2, choices: pairedChoices, feedback: buildFeedback(0), selectedIndex: 0 }).blankTones).toEqual(["wrong", "wrong"])
    })

    it("空所が 1 つなら、/ を含む選択肢も区切らずに入れる", () => {
      expect(buildChoiceAnswerView({ blankCount: 1, choices: ["and/or"], feedback: null, selectedIndex: 0 }).blankWords).toEqual(["and/or"])
    })
  })

  describe("異常系", () => {
    it("未選択なら空所は空", () => {
      expect(buildChoiceAnswerView({ blankCount: 1, choices, feedback: null, selectedIndex: null }).blankWords).toBeNull()
    })

    it("空所が 2 つ以上で、区切った数が空所の数と違うか空の語があれば、どの空所にも入れない", () => {
      const mismatchedChoices = ["a", "a / an / the", "a / ", "the / The"]
      expect(buildChoiceAnswerView({ blankCount: 2, choices: mismatchedChoices, feedback: null, selectedIndex: 0 }).blankWords).toBeNull()
      expect(buildChoiceAnswerView({ blankCount: 2, choices: mismatchedChoices, feedback: null, selectedIndex: 1 }).blankWords).toBeNull()
      expect(buildChoiceAnswerView({ blankCount: 2, choices: mismatchedChoices, feedback: null, selectedIndex: 2 }).blankWords).toBeNull()
    })

    it("空所が 2 つで、答えた選択肢か正解の選択肢を空所ごとに分けられなければ、答えた後はどの空所も wrong", () => {
      expect(buildChoiceAnswerView({ blankCount: 2, choices: ["a", "a / The", "a / A", "the / The"], feedback: buildFeedback(0), selectedIndex: 0 }).blankTones).toEqual(["wrong", "wrong"])
      expect(buildChoiceAnswerView({ blankCount: 2, choices: ["a / A", "a The", "the / A", "the / The"], feedback: buildFeedback(0), selectedIndex: 0 }).blankTones).toEqual(["wrong", "wrong"])
    })

    it("空所が無ければ、選んでも空所に入れる語も色も無い", () => {
      expect(buildChoiceAnswerView({ blankCount: 0, choices, feedback: null, selectedIndex: 0 })).toMatchObject({ blankTones: [], blankWords: null })
    })
  })
})

describe("fillBlanksWithCorrectAnswer", () => {
  const oneBlankChoice: SentenceExercise = { ...BASE, choices: ["throws", "is thrown", "is throwing", "has thrown"], key: "error-thrown", sentence: "If the file cannot be found, an error ____.", type: "choice" }
  const twoBlankChoice: SentenceExercise = {
    ...BASE,
    choices: ["the / A", "a / The", "a / A", "the / The"],
    key: "a-then-the",
    sentence: "I found ____ bug in the parser. ____ bug only happens with empty files.",
    type: "choice",
  }
  const fillBlank: SentenceExercise = { ...BASE, key: "handler-called", sentence: "The `onChange` handler ____ (call) every time.", type: "fill_blank" }

  describe("正常系", () => {
    it("空所が 1 つの 4 択は、正しい選択肢をそのまま空所に入れる", () => {
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { choice_index: 1, type: "choice" }, exercise: oneBlankChoice }))
        .toEqual({ blanks: [{ segmentAfter: ".", word: "is thrown" }], firstSegment: "If the file cannot be found, an error " })
    })

    it("空所が 2 つの 4 択は、正しい選択肢を / で区切った語を空所の順に入れる", () => {
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { choice_index: 1, type: "choice" }, exercise: twoBlankChoice })).toEqual({
        blanks: [{ segmentAfter: " bug in the parser. ", word: "a" }, { segmentAfter: " bug only happens with empty files.", word: "The" }],
        firstSegment: "I found ",
      })
    })

    it("穴埋めは、正しい答えの文字を空所に入れる", () => {
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { text: "is called", type: "fill_blank" }, exercise: fillBlank }))
        .toEqual({ blanks: [{ segmentAfter: " (call) every time.", word: "is called" }], firstSegment: "The `onChange` handler " })
    })
  })

  describe("異常系", () => {
    it("正しい選択肢を空所ごとに分けられなければ、文を ____ のまま出す", () => {
      const mismatched: SentenceExercise = { ...twoBlankChoice, choices: ["the / A", "a", "a / A", "the / The"] }
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { choice_index: 1, type: "choice" }, exercise: mismatched }))
        .toEqual({ blanks: [], firstSegment: "I found ____ bug in the parser. ____ bug only happens with empty files." })
    })

    it("正しい選択肢の番号が選択肢に無い・答えの形式が問題と違う・穴埋めの正しい答えが空白だけなら、文を ____ のまま出す", () => {
      const unfilled = { blanks: [], firstSegment: "If the file cannot be found, an error ____." }
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { choice_index: 4, type: "choice" }, exercise: oneBlankChoice })).toEqual(unfilled)
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { text: "is thrown", type: "fill_blank" }, exercise: oneBlankChoice })).toEqual(unfilled)
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { text: " ", type: "fill_blank" }, exercise: fillBlank }))
        .toEqual({ blanks: [], firstSegment: "The `onChange` handler ____ (call) every time." })
    })

    it("穴埋めの文に空所が 2 つあれば、文を ____ のまま出す", () => {
      const twoBlankFill: SentenceExercise = { ...fillBlank, sentence: "____ handler ____ (call) every time." }
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { text: "is called", type: "fill_blank" }, exercise: twoBlankFill }))
        .toEqual({ blanks: [], firstSegment: "____ handler ____ (call) every time." })
    })
  })

  describe("境界値", () => {
    it("文に空所が無ければ、文をそのまま出す", () => {
      const noBlank: SentenceExercise = { ...oneBlankChoice, sentence: "The old API keys will be revoked on March 1." }
      expect(fillBlanksWithCorrectAnswer({ correctAnswer: { choice_index: 1, type: "choice" }, exercise: noBlank }))
        .toEqual({ blanks: [], firstSegment: "The old API keys will be revoked on March 1." })
    })
  })
})

describe("restoreReorderPlacement", () => {
  describe("正常系", () => {
    it("答えの語の順に tokens の添字を戻し、同じ語が 2 つあれば前から順に当てる", () => {
      expect(restoreReorderPlacement(["the", "is", "the", "production."], ["the", "production.", "is", "the"])).toEqual([0, 3, 1, 2])
    })
  })

  describe("異常系", () => {
    it("tokens に無い語は落とす", () => {
      expect(restoreReorderPlacement(["cache", "The", "cleared"], ["The", "unknown", "cache"])).toEqual([1, 0])
    })
  })
})

describe("restoreExerciseDraft", () => {
  describe("正常系", () => {
    it("形式ごとに答えから途中の値に戻す", () => {
      expect(restoreExerciseDraft(CHOICE, { choice_index: 2, type: "choice" })).toEqual({ ...EMPTY_EXERCISE_DRAFT, choiceIndex: 2 })
      expect(restoreExerciseDraft(REORDER, { tokens: ["the", "is"], type: "reorder" })).toEqual({ ...EMPTY_EXERCISE_DRAFT, placed: [0, 1] })
      expect(restoreExerciseDraft(FILL_BLANK, { text: "is called", type: "fill_blank" })).toEqual({ ...EMPTY_EXERCISE_DRAFT, text: "is called" })
    })
  })

  describe("異常系", () => {
    it("答えが無い・形式の違う答えは空", () => {
      expect(restoreExerciseDraft(CHOICE, undefined)).toEqual(EMPTY_EXERCISE_DRAFT)
      expect(restoreExerciseDraft(CHOICE, { text: "is thrown", type: "fill_blank" })).toEqual(EMPTY_EXERCISE_DRAFT)
    })
  })
})

describe("isAnswerForExercise", () => {
  describe("正常系", () => {
    it("形式が同じで、選択肢の範囲の中・全部の語を使った答えは答えられる", () => {
      expect(isAnswerForExercise(CHOICE, { choice_index: 3, type: "choice" })).toBe(true)
      expect(isAnswerForExercise(REORDER, { tokens: ["the", "production.", "is", "the"], type: "reorder" })).toBe(true)
      expect(isAnswerForExercise(FILL_BLANK, { text: "is called", type: "fill_blank" })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("形式が違う・選択肢の範囲の外・語が足りないか知らない語の答えは答えられない", () => {
      expect(isAnswerForExercise(FILL_BLANK, { choice_index: 0, type: "choice" })).toBe(false)
      expect(isAnswerForExercise(CHOICE, { choice_index: 4, type: "choice" })).toBe(false)
      expect(isAnswerForExercise(REORDER, { tokens: ["the", "is", "the"], type: "reorder" })).toBe(false)
      expect(isAnswerForExercise(REORDER, { tokens: ["the", "is", "the", "staging."], type: "reorder" })).toBe(false)
    })
  })
})
