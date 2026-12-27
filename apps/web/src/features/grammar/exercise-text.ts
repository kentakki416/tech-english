import {
  GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN,
  type GrammarAnswerResponse,
  type GrammarAnswerResultResponse,
  grammarAnswerSchema,
  type GrammarPublicExercise,
} from "@repo/api-schema"

import { splitInlineCode } from "@/components/features/passage/passage-text"
import { formatChoiceLetter } from "@/libs/format"

import type { ExerciseFeedback } from "./exercise-flow"

const BLANK_MARK = "____"

const JAPANESE_PATTERN = /[぀-ヿ㐀-鿿]/

const BLANK_ANSWER_TEXT_PATTERN = /^\s*\.?\s*$/

/**
 * East Asian Width が F / W の主な範囲で、全部ではない。穴埋めに打たれるのは全角の英数字・記号・かな・漢字なので足りる
 */
const WIDE_CHARACTER_PATTERN = /[\u1100-\u115F\u2E80-\u303E\u3041-\u33FF\u3400-\u4DBF\u4E00-\u9FFF\uA000-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF01-\uFF60\uFFE0-\uFFE6\u{1F300}-\u{1F64F}\u{1F900}-\u{1F9FF}\u{20000}-\u{3FFFD}]/u

const MIN_FILL_BLANK_INPUT_SIZE = 12

const MAX_LISTED_JAPANESE_CHARACTERS = 3

/**
 * 並べ替えの答えは文なので、「・」でつなぐと前の文の終わりと次の文の始まりが続けて読めてしまう。前後に空白を入れて文の間をはっきり空ける
 */
const OTHER_GRAMMAR_ANSWERS_SEPARATOR = " ／ "

export type SentenceAroundBlank = {
  after: string
  before: string
}

/**
 * 答えの途中の値。形式ごとに使う項目だけを見る（placed は並べ替えで置いた語の、tokens の添字の並び）
 */
export type ExerciseDraft = {
  choiceIndex: number | null
  placed: readonly number[]
  text: string
}

export const EMPTY_EXERCISE_DRAFT: ExerciseDraft = { choiceIndex: null, placed: [], text: "" }

/**
 * 穴埋めの文を、空所（____）の前と後に分ける。空所が無ければ null
 */
export const splitSentenceAtBlank = (sentence: string): SentenceAroundBlank | null => {
  const blankIndex = sentence.indexOf(BLANK_MARK)
  if (blankIndex === -1) return null
  return { after: sentence.slice(blankIndex + BLANK_MARK.length), before: sentence.slice(0, blankIndex) }
}

/**
 * 文を、空所（____）の前後の文字に分けて返す。要素の数は空所の数より 1 つ多く、空所が無ければ文だけの 1 要素
 */
export const splitSentenceAtBlanks = (sentence: string): string[] => sentence.split(BLANK_MARK)

/**
 * 文字列が和文か（ひらがな・カタカナ・漢字を 1 字でも含むか）を返す。`orders` テーブル のように英語が混ざっても和文
 */
export const isJapaneseText = (text: string): boolean => JAPANESE_PATTERN.test(text)

/**
 * 穴埋めの入力欄の size（字数）を、入れた答えが全部見える幅にして返す。全角の文字は 2 字に数えて 2 字の余白を足し、MIN_FILL_BLANK_INPUT_SIZE より小さくしない
 */
export const calculateFillBlankInputSize = (text: string): number => {
  /**
   * 全角の文字は size の約 1.5 字分の幅で描かれるので 2 字に数え、打っている間も採点の後も答えの全体が見えるようにする
   */
  const columnCount = Array.from(text).reduce((sum, character) => sum + (WIDE_CHARACTER_PATTERN.test(character) ? 2 : 1), 0)
  return Math.max(MIN_FILL_BLANK_INPUT_SIZE, columnCount + 2)
}

/**
 * 穴埋めの答えに含まれる日本語の文字（全角を半角にならしても日本語のもの）を、重複を除いて出てきた順に返す
 */
const listJapaneseInputCharacters = (text: string): string[] =>
  [...new Set(Array.from(text).filter(character => GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN.test(character.normalize("NFKC"))))]

/**
 * 穴埋めの答えに、採点できる中身があるかを返す。全角を半角にならし（NFKC）、空白と 1 つのピリオドだけなら false。
 * api はこのならしで前後の空白と末尾の 1 つのピリオドを除き、何も残らない答えを 400 にするので、それと同じ答えを送らない
 */
const hasFillBlankAnswerText = (text: string): boolean => !BLANK_ANSWER_TEXT_PATTERN.test(text.normalize("NFKC"))

/**
 * 並べ替えの語を、空白でつないで 1 文にする
 */
export const joinReorderTokens = (tokens: readonly string[]): string => tokens.join(" ")

/**
 * 並べ替えで、語（tokens の添字）を置いた順の最後に足した新しい並びを返す。もう置いた語なら並びを変えない。
 * 同じ語が 2 つある並べ替えもあるので、語ではなく tokens の添字で置いた順を持つ
 */
export const placeReorderToken = (placed: readonly number[], tokenIndex: number): number[] =>
  placed.includes(tokenIndex) ? [...placed] : [...placed, tokenIndex]

/**
 * 並べ替えで置いた順から、position 番目の語を外した新しい並びを返す
 */
export const removeReorderToken = (placed: readonly number[], position: number): number[] =>
  placed.filter((_, index) => index !== position)

/**
 * 並べ替えでまだ置いていない語の、tokens の添字を順に返す
 */
export const listRemainingReorderTokens = (tokenCount: number, placed: readonly number[]): number[] =>
  Array.from({ length: tokenCount }, (_, index) => index).filter(index => !placed.includes(index))

/**
 * 答えの語の並びから tokens の添字の並びに戻す。同じ語が 2 つあれば、前から順に使っていない添字を当てる。tokens に無い語は落とす
 */
export const restoreReorderPlacement = (tokens: readonly string[], answerTokens: readonly string[]): number[] => {
  const usedTokenIndexes = new Set<number>()
  return answerTokens.flatMap(token => {
    const tokenIndex = tokens.findIndex((candidate, candidateIndex) => candidate === token && !usedTokenIndexes.has(candidateIndex))
    if (tokenIndex === -1) return []
    usedTokenIndexes.add(tokenIndex)
    return [tokenIndex]
  })
}

/**
 * 保存した答えが、今の問題で答えられる形かを返す（形式が同じで、4 択は選択肢の範囲の中、並べ替えは全部の語を使っている）
 */
export const isAnswerForExercise = (exercise: GrammarPublicExercise, answer: GrammarAnswerResponse): boolean => {
  switch (exercise.type) {
  case "choice":
    return answer.type === "choice" && Number.isInteger(answer.choice_index) && answer.choice_index >= 0 && answer.choice_index < exercise.choices.length
  case "fill_blank":
    return answer.type === "fill_blank"
  case "reorder":
    return answer.type === "reorder" && answer.tokens.length === exercise.tokens.length
      && restoreReorderPlacement(exercise.tokens, answer.tokens).length === exercise.tokens.length
  }
}

/**
 * 前に答えた問題に戻ったときの、答えの途中の値を答えから作る。答えが無い・形式の違う答え（教材が直った）なら空にする
 */
export const restoreExerciseDraft = (exercise: GrammarPublicExercise, answer: GrammarAnswerResponse | undefined): ExerciseDraft => {
  if (exercise.type === "choice" && answer?.type === "choice") return { ...EMPTY_EXERCISE_DRAFT, choiceIndex: answer.choice_index }
  if (exercise.type === "reorder" && answer?.type === "reorder") return { ...EMPTY_EXERCISE_DRAFT, placed: restoreReorderPlacement(exercise.tokens, answer.tokens) }
  if (exercise.type === "fill_blank" && answer?.type === "fill_blank") return { ...EMPTY_EXERCISE_DRAFT, text: answer.text }
  return EMPTY_EXERCISE_DRAFT
}

/**
 * 答えの途中の値から、問題の形式に合わせた答えを作る。4 択は選んでいなければ、穴埋めは中身が無いか日本語の文字を含めば、
 * 並べ替えは全部の語を置いていなければ null
 */
const buildAnswerCandidate = (exercise: GrammarPublicExercise, draft: ExerciseDraft): GrammarAnswerResponse | null => {
  switch (exercise.type) {
  case "choice":
    return draft.choiceIndex === null ? null : { choice_index: draft.choiceIndex, type: "choice" }
  case "fill_blank":
    /**
     * 教材の正解は英字だけなので、日本語の文字を含む答えは必ず不正解になる。入力の切り替え忘れで 1 回目を不正解にしないよう送らない
     */
    return hasFillBlankAnswerText(draft.text) && listJapaneseInputCharacters(draft.text).length === 0 ? { text: draft.text, type: "fill_blank" } : null
  case "reorder":
    return draft.placed.length === exercise.tokens.length && exercise.tokens.length > 0
      ? { tokens: draft.placed.map(index => exercise.tokens[index] ?? ""), type: "reorder" }
      : null
  }
}

/**
 * 答えの途中の値から、api に送る答えを作る。答えがそろっていなければ null（並べ替えは全部の語を置くまで、穴埋めは空白とピリオドだけか、日本語の文字を含むなら）。
 * 答えのスキーマ（穴埋めの長さなど）に合わない答えも null にする
 */
export const buildGrammarAnswer = (exercise: GrammarPublicExercise, draft: ExerciseDraft): GrammarAnswerResponse | null => {
  const candidate = buildAnswerCandidate(exercise, draft)
  /**
   * スキーマに合わない答えを送ると、何度送り直しても通らず、答えも直せなくなるため
   */
  return candidate !== null && grammarAnswerSchema.safeParse(candidate).success ? candidate : null
}

/**
 * 答えを送れないときに出す案内の文を返す。4 択は選択肢を選ぶこと、並べ替えは全部の語を並べること、穴埋めは中身が無ければ入力すること、
 * 日本語の文字を含めばその文字（MAX_LISTED_JAPANESE_CHARACTERS 字まで）を挙げて英字で入れること、どれでもなければ長すぎること
 */
export const describeMissingAnswer = (exercise: GrammarPublicExercise, draft: ExerciseDraft): string => {
  switch (exercise.type) {
  case "choice":
    return "選択肢を 1 つ選んでください"
  case "fill_blank": {
    if (!hasFillBlankAnswerText(draft.text)) return "空所に入る語を入力してください"
    const japaneseCharacters = listJapaneseInputCharacters(draft.text)
    if (japaneseCharacters.length === 0) return "答えが長すぎます。空所に入る語だけを入力してください"
    const listedCharacters = japaneseCharacters.slice(0, MAX_LISTED_JAPANESE_CHARACTERS).map(character => `「${character}」`).join("")
    return `${listedCharacters}${japaneseCharacters.length > MAX_LISTED_JAPANESE_CHARACTERS ? "など" : ""}は日本語の文字です。英字で入力してください`
  }
  case "reorder":
    return "すべての語を並べてください"
  }
}

/**
 * 答えを表示の文にする。4 択は表示の位置の記号と選択肢の文（choiceOrder は表示の位置ごとの元の番号）、並べ替えは語を空白でつないだ文、穴埋めは入れた文字のまま
 */
export const describeGrammarAnswer = ({
  answer,
  choiceOrder,
  exercise,
}: {
  answer: GrammarAnswerResponse
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
}): string => {
  switch (answer.type) {
  case "choice": {
    const choiceText = exercise.type === "choice" ? exercise.choices[answer.choice_index] ?? "" : ""
    const displayPosition = choiceOrder.indexOf(answer.choice_index)
    return `${formatChoiceLetter(displayPosition === -1 ? answer.choice_index : displayPosition)} ${choiceText}`
  }
  case "fill_blank":
    return answer.text
  case "reorder":
    return joinReorderTokens(answer.tokens)
  }
}

/**
 * ほかの答え方を、答えごとに表示の文にして返す
 */
const listOtherGrammarAnswerTexts = ({
  choiceOrder,
  exercise,
  otherAnswers,
}: {
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  otherAnswers: readonly GrammarAnswerResponse[]
}): string[] => otherAnswers.map(answer => describeGrammarAnswer({ answer, choiceOrder, exercise }))

/**
 * 画面に出すほかの答え方の文を、答えの間を OTHER_GRAMMAR_ANSWERS_SEPARATOR で区切って返す。ほかの答え方が無ければ null
 */
export const describeOtherGrammarAnswers = (input: Parameters<typeof listOtherGrammarAnswerTexts>[0]): string | null => {
  const otherAnswerTexts = listOtherGrammarAnswerTexts(input)
  return otherAnswerTexts.length === 0 ? null : otherAnswerTexts.join(OTHER_GRAMMAR_ANSWERS_SEPARATOR)
}

/**
 * 教材の文から、インラインコードを囲むバッククォートを外した文字を返す
 */
const removeInlineCodeMarks = (text: string): string => splitInlineCode(text).map(part => part.text).join("")

/**
 * 採点の結果を読み上げる文を返す。「正解。正しい答えは X です」の形で、ほかの答え方があれば「。ほかの答え方は Y・Z です」を続ける。
 * 正しい答えとほかの答え方からは、インラインコードを囲むバッククォートを外す
 */
export const describeAnswerResultAnnouncement = ({
  choiceOrder,
  exercise,
  result,
}: {
  choiceOrder: readonly number[]
  exercise: GrammarPublicExercise
  result: GrammarAnswerResultResponse
}): string => {
  /**
   * 画面では GrammarInlineText がバッククォートをコードの見た目にするが、読み上げの文に残ると記号の名前として読まれうるので外す
   */
  const correctAnswerText = removeInlineCodeMarks(describeGrammarAnswer({ answer: result.correct_answer, choiceOrder, exercise }))
  const resultSentence = `${result.is_correct ? "正解" : "不正解"}。正しい答えは ${correctAnswerText} です`
  const otherAnswerTexts = listOtherGrammarAnswerTexts({ choiceOrder, exercise, otherAnswers: result.other_answers }).map(removeInlineCodeMarks)
  if (otherAnswerTexts.length === 0) return resultSentence
  /**
   * 画面の区切りの「／」は読み上げで記号の名前として読まれうるので、読み上げは「・」でつなぐ
   */
  return `${resultSentence}。ほかの答え方は ${otherAnswerTexts.join("・")} です`
}

export type ChoiceBlankTone = "correct" | "open" | "wrong"

export type ChoiceAnswerView = {
  answeredIndex: number | null
  /**
   * 空所ごとの色を空所の順に並べたもの（要素の数は空所の数）
   */
  blankTones: readonly ChoiceBlankTone[]
  /**
   * 空所に入れる語を空所の順に並べたもの。null なら空所をすべて空のまま出す
   */
  blankWords: readonly string[] | null
  correctIndex: number | null
}

/**
 * 選択肢の文を、空所ごとに入れる語に分けて返す。空所が 1 つなら選択肢の文のまま、2 つ以上なら `/` で区切って前後の空白を除いた語。
 * 区切った数が空所の数と違うか、空の語があれば null
 */
const splitChoiceIntoBlankWords = (choice: string, blankCount: number): string[] | null => {
  if (blankCount === 1) return [choice]
  const words = choice.split("/").map(word => word.trim())
  /**
   * 数が合わない語をずれた空所に入れると誤った文を読ませるので、どの空所にも入れない
   */
  return words.length === blankCount && words.every(word => word !== "") ? words : null
}

/**
 * 採点の後の、空所ごとの色を空所の順に返す（要素の数は blankCount）。答えた選択肢が正解ならどれも correct。不正解なら、答えた選択肢と正解の選択肢を
 * 空所ごとの語に分けて比べ、同じ語の空所を correct、違う語の空所を wrong にする。どちらかを空所ごとに分けられなければ、どれも wrong
 */
const listScoredBlankTones = ({
  answeredIndex,
  blankCount,
  choices,
  correctIndex,
}: {
  answeredIndex: number
  blankCount: number
  choices: readonly string[]
  correctIndex: number | null
}): ChoiceBlankTone[] => {
  if (answeredIndex === correctIndex) return Array.from({ length: blankCount }, (): ChoiceBlankTone => "correct")
  const answeredChoice = choices[answeredIndex]
  const correctChoice = correctIndex === null ? undefined : choices[correctIndex]
  const answeredWords = answeredChoice === undefined ? null : splitChoiceIntoBlankWords(answeredChoice, blankCount)
  const correctWords = correctChoice === undefined ? null : splitChoiceIntoBlankWords(correctChoice, blankCount)
  if (answeredWords === null || correctWords === null) return Array.from({ length: blankCount }, (): ChoiceBlankTone => "wrong")
  return answeredWords.map((word, blankIndex) => (word === correctWords[blankIndex] ? "correct" : "wrong"))
}

/**
 * 4 択の空所（blankCount 個）に入れる語と空所ごとの色、答えた番号・正解の番号を決める（番号はどれも元の番号）。採点の前は選んだ選択肢をどの空所も色なし（open）で入れ、
 * 採点の後は答えた選択肢を入れ、空所ごとに正解の語と同じかで色を付ける
 */
export const buildChoiceAnswerView = ({
  blankCount,
  choices,
  feedback,
  selectedIndex,
}: {
  blankCount: number
  choices: readonly string[]
  feedback: ExerciseFeedback | null
  selectedIndex: number | null
}): ChoiceAnswerView => {
  const answeredIndex = feedback?.answer.type === "choice" ? feedback.answer.choice_index : null
  const correctIndex = feedback?.result.correct_answer.type === "choice" ? feedback.result.correct_answer.choice_index : null
  const shownIndex = answeredIndex ?? selectedIndex
  const shownChoice = shownIndex === null ? undefined : choices[shownIndex]
  return {
    answeredIndex,
    blankTones: answeredIndex === null
      ? Array.from({ length: blankCount }, (): ChoiceBlankTone => "open")
      : listScoredBlankTones({ answeredIndex, blankCount, choices, correctIndex }),
    blankWords: shownChoice === undefined ? null : splitChoiceIntoBlankWords(shownChoice, blankCount),
    correctIndex,
  }
}

/**
 * 文（sentence）を持つ問題（4 択と穴埋め）
 */
export type SentenceExercise = Exclude<GrammarPublicExercise, { type: "reorder" }>

export type CorrectAnswerSentenceParts = {
  /**
   * 空所に入れる正しい答えの語と、その空所の後ろの文字を、空所の順に並べたもの。空なら firstSegment だけで文になる
   */
  blanks: readonly { segmentAfter: string, word: string }[]
  firstSegment: string
}

/**
 * 正しい答えを、空所（blankCount 個）ごとに入れる語に分けて返す。4 択は正しい選択肢を空所ごとの語に分け、穴埋めは正しい答えの文字を 1 つの空所に入れる。
 * 空所が無い・正しい選択肢が無い・空所ごとに分けられない（穴埋めは空所が 1 つでないか、答えが空白だけ）・答えの形式が問題と違うときは null
 */
const listCorrectBlankWords = ({
  blankCount,
  correctAnswer,
  exercise,
}: {
  blankCount: number
  correctAnswer: GrammarAnswerResponse
  exercise: SentenceExercise
}): string[] | null => {
  if (blankCount === 0) return null
  if (exercise.type === "choice" && correctAnswer.type === "choice") {
    const correctChoice = exercise.choices[correctAnswer.choice_index]
    return correctChoice === undefined ? null : splitChoiceIntoBlankWords(correctChoice, blankCount)
  }
  if (exercise.type === "fill_blank" && correctAnswer.type === "fill_blank") {
    return blankCount === 1 && correctAnswer.text.trim() !== "" ? [correctAnswer.text] : null
  }
  return null
}

/**
 * 答えた問題の文を、正しい答えの語を空所に入れる形（firstSegment の後に、blanks の語とその後ろの文字を順に続ける）に分けて返す。
 * 正しい答えを空所ごとに分けられないときは、文をそのまま（空所は ____ のまま）firstSegment に入れ、blanks を空にする
 */
export const fillBlanksWithCorrectAnswer = ({
  correctAnswer,
  exercise,
}: {
  correctAnswer: GrammarAnswerResponse
  exercise: SentenceExercise
}): CorrectAnswerSentenceParts => {
  const [firstSegment = "", ...segmentsAfterBlanks] = splitSentenceAtBlanks(exercise.sentence)
  const correctWords = listCorrectBlankWords({ blankCount: segmentsAfterBlanks.length, correctAnswer, exercise })
  if (correctWords === null) return { blanks: [], firstSegment: exercise.sentence }
  return {
    blanks: segmentsAfterBlanks.map((segmentAfter, blankIndex) => ({ segmentAfter, word: correctWords[blankIndex] ?? "" })),
    firstSegment,
  }
}

export const forTesting = { hasFillBlankAnswerText, listJapaneseInputCharacters }
