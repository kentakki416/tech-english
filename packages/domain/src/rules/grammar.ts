import { GRAMMAR_SECTION_KEY_PATTERN, GRAMMAR_TEST_PASS_RATIO, GRAMMAR_TEST_SECTION_NAME } from "../const/grammar"
import type {
  GradableGrammarExercise,
  GrammarAnswer,
  GrammarAnswerRecord,
  GrammarGradeResult,
  GrammarSectionCompletion,
} from "../types/grammar"

const TYPOGRAPHIC_APOSTROPHES = /[‘’]/g

const WHITESPACES = /\s+/g

const TRAILING_PERIOD = /\.$/

export const buildGrammarTestKey = (chapterKey: string): string => `${chapterKey}.${GRAMMAR_TEST_SECTION_NAME}`

export const isGrammarTestKey = (key: string): boolean => key.endsWith(`.${GRAMMAR_TEST_SECTION_NAME}`)

export const splitGrammarSectionKey = (key: string): { chapterKey: string, name: string } | null => {
  if (!GRAMMAR_SECTION_KEY_PATTERN.test(key)) return null
  const [chapterKey, name] = key.split(".")
  return { chapterKey, name }
}

/**
 * \s は全角の空白（U+3000）を含む。末尾のピリオドは 1 つだけ落とす（空所は文の途中にもあるので、打ってしまったピリオドで不正解にしない）
 */
export const normalizeGrammarAnswerText = (text: string): string =>
  text
    .replace(TYPOGRAPHIC_APOSTROPHES, "'")
    .replace(WHITESPACES, " ")
    .trim()
    .replace(TRAILING_PERIOD, "")
    .trim()
    .toLowerCase()

const countTokens = (tokens: readonly string[]): Map<string, number> =>
  tokens.reduce((counts, token) => counts.set(token, (counts.get(token) ?? 0) + 1), new Map<string, number>())

const isPermutationOf = (tokens: readonly string[], source: readonly string[]): boolean => {
  if (tokens.length !== source.length) return false
  const expected = countTokens(source)
  const actual = countTokens(tokens)
  return [...expected].every(([token, count]) => actual.get(token) === count)
}

const joinTokens = (tokens: readonly string[]): string => tokens.join(" ")

/**
 * 並べ替えは語をつないだ文字列で比べる（同じ語が 2 つあっても順の比較で済む）。
 * 答えの語が設問の語の並べ替えでないとき・穴埋めがならすと空のときは採点しない（web の誤りや押し間違いを不正解として記録しない）
 */
export const gradeGrammarAnswer = (exercise: GradableGrammarExercise, answer: GrammarAnswer): GrammarGradeResult => {
  if (exercise.type === "choice" && answer.type === "choice") {
    if (!Number.isInteger(answer.choiceIndex) || answer.choiceIndex < 0 || answer.choiceIndex >= exercise.choices.length) {
      return { kind: "invalid", reason: "choice_out_of_range" }
    }
    return { isCorrect: answer.choiceIndex === exercise.answer, kind: "graded" }
  }
  if (exercise.type === "reorder" && answer.type === "reorder") {
    if (!isPermutationOf(answer.tokens, exercise.tokens)) return { kind: "invalid", reason: "not_permutation" }
    const answered = joinTokens(answer.tokens)
    return { isCorrect: exercise.answers.some((candidate) => joinTokens(candidate) === answered), kind: "graded" }
  }
  if (exercise.type === "fill_blank" && answer.type === "fill_blank") {
    const answered = normalizeGrammarAnswerText(answer.text)
    if (answered === "") return { kind: "invalid", reason: "empty_text" }
    return {
      isCorrect: exercise.accepted.some((candidate) => normalizeGrammarAnswerText(candidate) === answered),
      kind: "graded",
    }
  }
  return { kind: "invalid", reason: "type_mismatch" }
}

/**
 * 並べ替え・穴埋めは候補の最初を正しい答えとして見せる（教材の書き方の手引きで、最初に一番自然な形を書く決まり）。
 * 候補が 1 つ以上あることを前提にする（教材の検査が求める）
 */
export const findGrammarCorrectAnswer = (exercise: GradableGrammarExercise): GrammarAnswer => {
  switch (exercise.type) {
  case "choice":
    return { choiceIndex: exercise.answer, type: "choice" }
  case "fill_blank":
    return { text: exercise.accepted[0], type: "fill_blank" }
  case "reorder":
    return { tokens: [...exercise.answers[0]], type: "reorder" }
  }
}

/**
 * answers は答えた順。今の中身に無い設問の答えは数えない。1 回目に間違えた設問は、もう 1 回答えれば正誤を問わず解き直し済み
 */
export const resolveGrammarSectionCompletion = ({
  answers,
  exerciseKeys,
}: {
  answers: readonly GrammarAnswerRecord[]
  exerciseKeys: readonly string[]
}): GrammarSectionCompletion => {
  const answersByKey = answers.reduce(
    (grouped, answer) => grouped.set(answer.exerciseKey, [...(grouped.get(answer.exerciseKey) ?? []), answer]),
    new Map<string, GrammarAnswerRecord[]>(),
  )
  const unansweredExerciseKeys = exerciseKeys.filter((key) => !answersByKey.has(key))
  const retryExerciseKeys = exerciseKeys.filter((key) => {
    const records = answersByKey.get(key) ?? []
    return records.length === 1 && !records[0].isCorrect
  })
  const firstCorrectCount = exerciseKeys.filter((key) => answersByKey.get(key)?.[0]?.isCorrect === true).length
  return {
    canComplete: unansweredExerciseKeys.length === 0 && retryExerciseKeys.length === 0,
    firstCorrectCount,
    retryExerciseKeys,
    unansweredExerciseKeys,
  }
}

/**
 * 割り算の結果と 0.7 はどちらも最も近い double なので、ちょうど 70%（7 / 10）は合格になる
 */
export const isGrammarTestPassed = ({ correctCount, exerciseCount }: { correctCount: number; exerciseCount: number }): boolean =>
  exerciseCount > 0 && correctCount / exerciseCount >= GRAMMAR_TEST_PASS_RATIO
