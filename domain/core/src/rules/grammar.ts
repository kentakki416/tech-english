import { GRAMMAR_SECTION_KEY_PATTERN, GRAMMAR_TEST_PASS_RATIO, GRAMMAR_TEST_SECTION_NAME } from "../const/grammar"
import type {
  GrammarAnswer,
  GrammarAnswerRecord,
  GrammarCorrectAnswers,
  GrammarGradeResult,
  GrammarSectionCompletion,
  GrammarTestSubmissionRecord,
  GrammarTestSubmissionSummary,
} from "../types/grammar"
import type { GradableGrammarExercise } from "../types/grammar-catalog"
import type { GrammarTestCounts } from "../types/xp"

const TYPOGRAPHIC_APOSTROPHES = /[‘’]/g

const MINUS_SIGNS = /\u2212/g

const WHITESPACES = /\s+/g

const TRAILING_PERIOD = /\.$/

/**
 * 章のキーから、章末テストのキー（`{章のキー}.test`）を作る
 */
export const buildGrammarTestKey = (chapterKey: string): string => `${chapterKey}.${GRAMMAR_TEST_SECTION_NAME}`

/**
 * 節のキーが章末テストのキー（`.test` で終わる）かを判定する
 */
export const isGrammarTestKey = (key: string): boolean => key.endsWith(`.${GRAMMAR_TEST_SECTION_NAME}`)

/**
 * 節のキー（`{章のキー}.{節の名前}`）を章のキーと節の名前に分ける。GRAMMAR_SECTION_KEY_PATTERN に合わなければ null
 */
export const splitGrammarSectionKey = (key: string): { chapterKey: string, name: string } | null => {
  if (!GRAMMAR_SECTION_KEY_PATTERN.test(key)) return null
  const [chapterKey, name] = key.split(".")
  return { chapterKey, name }
}

/**
 * 穴埋めの答えを、正解の候補と比べる形にそろえる。NFKC で全角の英数字・記号・空白を半角にし、’ ‘ を '、− (U+2212) を - に、
 * 続いた空白を 1 つにして、前後の空白と末尾のピリオド 1 つを除き、小文字にして返す
 */
export const normalizeGrammarAnswerText = (text: string): string =>
  text
    /**
     * 全角の英数字で打った答えも正解にする。NFKC は合字・上付き・丸数字も普通の文字にするが、答えは英語の語なので区別しなくてよい
     */
    .normalize("NFKC")
    /**
     * ’ と ‘ と、macOS の日本語入力が - の代わりに入れることのある − (U+2212) は、NFKC で変わらないので別に ' と - にする。
     * ひらがなの入力の長音（ー）と句点（。）は - と . にしない（ひらがなの入力のままでは英字もかなになり、英語の答えとして打てないため）
     */
    .replace(TYPOGRAPHIC_APOSTROPHES, "'")
    .replace(MINUS_SIGNS, "-")
    .replace(WHITESPACES, " ")
    .trim()
    /**
     * 空所は文の途中にもあるので、打ってしまった末尾のピリオドで不正解にしない
     */
    .replace(TRAILING_PERIOD, "")
    .trim()
    .toLowerCase()

/**
 * 語の並びを、語ごとの出現数の Map にする
 */
const countTokens = (tokens: readonly string[]): Map<string, number> =>
  tokens.reduce((counts, token) => counts.set(token, (counts.get(token) ?? 0) + 1), new Map<string, number>())

/**
 * tokens が source の語の並べ替え（同じ語を同じ数ずつ含む）かを判定する
 */
const isPermutationOf = (tokens: readonly string[], source: readonly string[]): boolean => {
  if (tokens.length !== source.length) return false
  const sourceTokenCounts = countTokens(source)
  const tokenCounts = countTokens(tokens)
  return [...sourceTokenCounts].every(([token, count]) => tokenCounts.get(token) === count)
}

/**
 * 並べ替えの語の並びを、空白でつないだ 1 つの文字列にする
 */
const joinTokens = (tokens: readonly string[]): string => tokens.join(" ")

/**
 * 合った候補の位置（見つからない -1）を、採点の結果の matchedCandidateIndex（不正解は null）にする
 */
const convertFoundIndexToGradeResult = (foundIndex: number): GrammarGradeResult =>
  foundIndex === -1 ? { isCorrect: false, kind: "graded", matchedCandidateIndex: null } : { isCorrect: true, kind: "graded", matchedCandidateIndex: foundIndex }

/**
 * 文法の設問への答えを採点する。選択・並べ替え・穴埋めの答えが正解（の候補のどれか）と合えば正解にし、合った候補の位置も返す。
 * 選択肢の番号が範囲外・答えの語が設問の語の並べ替えでない・穴埋めがならすと空・設問と答えの種類が違うときは、採点せず invalid と理由を返す
 */
export const gradeGrammarAnswer = (exercise: GradableGrammarExercise, answer: GrammarAnswer): GrammarGradeResult => {
  if (exercise.type === "choice" && answer.type === "choice") {
    if (!Number.isInteger(answer.choiceIndex) || answer.choiceIndex < 0 || answer.choiceIndex >= exercise.choices.length) {
      return { kind: "invalid", reason: "choice_out_of_range" }
    }
    return convertFoundIndexToGradeResult(answer.choiceIndex === exercise.answer ? 0 : -1)
  }
  if (exercise.type === "reorder" && answer.type === "reorder") {
    /**
     * 答えの語が設問の語の並べ替えでないのは web の誤りなので、不正解として記録しない
     */
    if (!isPermutationOf(answer.tokens, exercise.tokens)) return { kind: "invalid", reason: "not_permutation" }
    /**
     * 語をつないだ文字列で比べる（同じ語が 2 つあっても順の比較で済む）
     */
    const answeredSentence = joinTokens(answer.tokens)
    return convertFoundIndexToGradeResult(exercise.answers.findIndex((candidate) => joinTokens(candidate) === answeredSentence))
  }
  if (exercise.type === "fill_blank" && answer.type === "fill_blank") {
    const normalizedAnswerText = normalizeGrammarAnswerText(answer.text)
    /**
     * ならすと空の答えは押し間違いなので、不正解として記録しない
     */
    if (normalizedAnswerText === "") return { kind: "invalid", reason: "empty_text" }
    return convertFoundIndexToGradeResult(exercise.accepted.findIndex((candidate) => normalizeGrammarAnswerText(candidate) === normalizedAnswerText))
  }
  return { kind: "invalid", reason: "type_mismatch" }
}

/**
 * 並べ替え・穴埋めの正解の候補を、教材の順に答えと同じ形（GrammarAnswer）で返す
 */
const listGrammarAnswerCandidates = (exercise: Exclude<GradableGrammarExercise, { type: "choice" }>): GrammarAnswer[] =>
  exercise.type === "reorder"
    ? exercise.answers.map((tokens): GrammarAnswer => ({ tokens: [...tokens], type: "reorder" }))
    : exercise.accepted.map((text): GrammarAnswer => ({ text, type: "fill_blank" }))

/**
 * 答えた設問に見せる「正しい答え」と「ほかの答え方」を返す。正しい答えは、isCorrect（記録した正誤）が正解で答えが今の候補のどれかに合えばその候補、
 * そうでなければ最初の候補。ほかの答え方は残りの候補を教材の順に並べたもの。選択は正解の番号だけで、ほかの答え方は空。
 * 候補が 1 つ以上あることを前提にする（教材の検査が求める）
 */
export const resolveGrammarCorrectAnswers = ({
  answer,
  exercise,
  isCorrect,
}: {
  answer: GrammarAnswer
  exercise: GradableGrammarExercise
  isCorrect: boolean
}): GrammarCorrectAnswers => {
  if (exercise.type === "choice") return { correctAnswer: { choiceIndex: exercise.answer, type: "choice" }, otherAnswers: [] }
  /**
   * 正解した人に別の文を正しい答えと見せると、自分の答えが違うのかと迷わせるので、合った候補を出す。
   * 不正解なら、教材の書き方の手引きで一番自然な形を書く決まりの最初の候補を出す
   */
  const graded = isCorrect ? gradeGrammarAnswer(exercise, answer) : null
  const shownCandidateIndex = graded?.kind === "graded" ? graded.matchedCandidateIndex ?? 0 : 0
  const candidates = listGrammarAnswerCandidates(exercise)
  return {
    correctAnswer: candidates[shownCandidateIndex],
    otherAnswers: candidates.filter((_, candidateIndex) => candidateIndex !== shownCandidateIndex),
  }
}

/**
 * 節の設問への答えから、節を完了できるかを決める。まだ答えていない設問と、1 回目に間違えて解き直していない設問のキー、1 回目で正解した設問の数も返す。
 * answers は答えた順。今の中身（exerciseKeys）に無い設問の答えは数えない。1 回目に間違えた設問は、もう 1 回答えれば正誤を問わず解き直し済み
 */
export const resolveGrammarSectionCompletion = ({
  answers,
  exerciseKeys,
}: {
  answers: readonly GrammarAnswerRecord[]
  exerciseKeys: readonly string[]
}): GrammarSectionCompletion => {
  const answersByExerciseKey = answers.reduce(
    (grouped, answer) => grouped.set(answer.exerciseKey, [...(grouped.get(answer.exerciseKey) ?? []), answer]),
    new Map<string, GrammarAnswerRecord[]>(),
  )
  const unansweredExerciseKeys = exerciseKeys.filter((key) => !answersByExerciseKey.has(key))
  const retryExerciseKeys = exerciseKeys.filter((key) => {
    const answerRecords = answersByExerciseKey.get(key) ?? []
    return answerRecords.length === 1 && !answerRecords[0].isCorrect
  })
  const firstCorrectCount = exerciseKeys.filter((key) => answersByExerciseKey.get(key)?.[0]?.isCorrect === true).length
  return {
    canComplete: unansweredExerciseKeys.length === 0 && retryExerciseKeys.length === 0,
    firstCorrectCount,
    retryExerciseKeys,
    unansweredExerciseKeys,
  }
}

/**
 * 章末テストに合格したかを判定する。設問が 1 つ以上あり、正解の割合が GRAMMAR_TEST_PASS_RATIO 以上なら true
 */
export const isGrammarTestPassed = ({ correctCount, exerciseCount }: { correctCount: number; exerciseCount: number }): boolean =>
  /**
   * 割り算の結果と 0.7 はどちらも最も近い double なので、ちょうど 70%（7 / 10）は合格になる
   */
  exerciseCount > 0 && correctCount / exerciseCount >= GRAMMAR_TEST_PASS_RATIO

/**
 * 章末テストの採点を採点した順（id の順）に並べ、採点ごとに、初めての採点か・同じ章のそれより前の最高点・前の最高点から伸びた正解の数を求める。
 * 正答 0 の初めての採点の次は、前の最高点を 0 として比べる
 */
export const summarizeGrammarTestSubmissions = (
  submissions: readonly GrammarTestSubmissionRecord[],
): GrammarTestSubmissionSummary[] => {
  const bestBySectionKey = new Map<string, number>()
  /**
   * createdAt はロックを取る前の now なので、同時に届いた採点でロックの順と逆になりうる。採点した順の id で並べる
   */
  return [...submissions].sort((a, b) => a.id - b.id).map((submission) => {
    const previousBestCorrectCount = bestBySectionKey.get(submission.sectionKey) ?? null
    /**
     * map の中で外の Map を更新して、章（sectionKey）ごとの最高点を次の採点へ持ち回る
     */
    bestBySectionKey.set(submission.sectionKey, Math.max(previousBestCorrectCount ?? 0, submission.correctCount))
    return {
      id: submission.id,
      correctCount: submission.correctCount,
      gainedCorrectCount: Math.max(submission.correctCount - (previousBestCorrectCount ?? 0), 0),
      isFirstSubmission: previousBestCorrectCount === null,
      previousBestCorrectCount,
      sectionKey: submission.sectionKey,
      studyDate: submission.studyDate,
    }
  })
}

/**
 * XP の元になる章末テストの数を、range（study_date。from と to を含む）の採点で数える。初めての採点の数と、伸びた正解の数の合計を返す。range が無ければ全期間。
 * 初めてか・伸びは全期間で決めた summaries の値を使うので、range の前に初めて採点した章を range の中で受け直した分は、伸びだけを数える
 */
export const countGrammarTestXpSources = (
  summaries: readonly GrammarTestSubmissionSummary[],
  range?: { from: string; to: string },
): GrammarTestCounts => {
  const summariesInRange = range
    ? summaries.filter((summary) => summary.studyDate >= range.from && summary.studyDate <= range.to)
    : summaries
  return {
    completedCount: summariesInRange.filter((summary) => summary.isFirstSubmission).length,
    gainedCorrectCount: summariesInRange.reduce((sum, summary) => sum + summary.gainedCorrectCount, 0),
  }
}
