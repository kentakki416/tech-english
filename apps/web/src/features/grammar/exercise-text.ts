import { type GrammarAnswerResponse, grammarAnswerSchema, type GrammarPublicExercise } from "@repo/api-schema"

import { formatChoiceLetter } from "@/libs/format"

import type { ExerciseFeedback } from "./exercise-flow"

const BLANK_MARK = "____"

const JAPANESE_PATTERN = /[぀-ヿ㐀-鿿]/

/**
 * api は前後の空白と末尾の 1 つのピリオドを除いて採点し、何も残らない答えを 400 にする。それと同じ答えを送らない。
 * 全角のピリオドも含めるのは、全角から半角へのならし（NFKC）を api に足したときに、web が 400 になる答えを送らないため
 */
const BLANK_ANSWER_TEXT_PATTERN = /^\s*[.．]?\s*$/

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

export const splitSentenceAtBlank = (sentence: string): SentenceAroundBlank | null => {
  const index = sentence.indexOf(BLANK_MARK)
  if (index === -1) return null
  return { after: sentence.slice(index + BLANK_MARK.length), before: sentence.slice(0, index) }
}

/**
 * ひらがな・カタカナ・漢字を 1 字でも含むか（`orders` テーブル のように英語が混ざっても和文）
 */
export const isJapaneseText = (text: string): boolean => JAPANESE_PATTERN.test(text)

export const hasFillBlankAnswerText = (text: string): boolean => !BLANK_ANSWER_TEXT_PATTERN.test(text)

export const joinReorderTokens = (tokens: readonly string[]): string => tokens.join(" ")

/**
 * 同じ語が 2 つある並べ替えもあるので、語ではなく tokens の添字で置いた順を持つ
 */
export const placeReorderToken = (placed: readonly number[], tokenIndex: number): number[] =>
  placed.includes(tokenIndex) ? [...placed] : [...placed, tokenIndex]

export const removeReorderToken = (placed: readonly number[], position: number): number[] =>
  placed.filter((_, index) => index !== position)

export const listRemainingReorderTokens = (tokenCount: number, placed: readonly number[]): number[] =>
  Array.from({ length: tokenCount }, (_, index) => index).filter(index => !placed.includes(index))

/**
 * 答えの語の並びから tokens の添字の並びに戻す。同じ語が 2 つあれば、前から順に使っていない添字を当てる。tokens に無い語は落とす
 */
export const restoreReorderPlacement = (tokens: readonly string[], answerTokens: readonly string[]): number[] => {
  const used = new Set<number>()
  return answerTokens.flatMap(token => {
    const index = tokens.findIndex((candidate, candidateIndex) => candidate === token && !used.has(candidateIndex))
    if (index === -1) return []
    used.add(index)
    return [index]
  })
}

/**
 * 答えが今の問題の形で答えられるものか（形式が同じで、4 択は選択肢の範囲の中、並べ替えは全部の語を使っている）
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
 * 前に答えた問題に戻ったときの途中の値。形式の違う答え（教材が直った）は空にする
 */
export const restoreExerciseDraft = (exercise: GrammarPublicExercise, answer: GrammarAnswerResponse | undefined): ExerciseDraft => {
  if (exercise.type === "choice" && answer?.type === "choice") return { ...EMPTY_EXERCISE_DRAFT, choiceIndex: answer.choice_index }
  if (exercise.type === "reorder" && answer?.type === "reorder") return { ...EMPTY_EXERCISE_DRAFT, placed: restoreReorderPlacement(exercise.tokens, answer.tokens) }
  if (exercise.type === "fill_blank" && answer?.type === "fill_blank") return { ...EMPTY_EXERCISE_DRAFT, text: answer.text }
  return EMPTY_EXERCISE_DRAFT
}

const buildAnswerCandidate = (exercise: GrammarPublicExercise, draft: ExerciseDraft): GrammarAnswerResponse | null => {
  switch (exercise.type) {
  case "choice":
    return draft.choiceIndex === null ? null : { choice_index: draft.choiceIndex, type: "choice" }
  case "fill_blank":
    return hasFillBlankAnswerText(draft.text) ? { text: draft.text, type: "fill_blank" } : null
  case "reorder":
    return draft.placed.length === exercise.tokens.length && exercise.tokens.length > 0
      ? { tokens: draft.placed.map(index => exercise.tokens[index] ?? ""), type: "reorder" }
      : null
  }
}

/**
 * 答えがそろっていなければ null（並べ替えは全部の語を置くまで、穴埋めは空白とピリオドだけなら）。
 * 答えのスキーマ（穴埋めの長さなど）に合わない答えも null にする。送ると何度送り直しても通らず、答えも直せなくなるため
 */
export const buildGrammarAnswer = (exercise: GrammarPublicExercise, draft: ExerciseDraft): GrammarAnswerResponse | null => {
  const candidate = buildAnswerCandidate(exercise, draft)
  return candidate !== null && grammarAnswerSchema.safeParse(candidate).success ? candidate : null
}

export const describeMissingAnswer = (exercise: GrammarPublicExercise, draft: ExerciseDraft): string => {
  switch (exercise.type) {
  case "choice":
    return "選択肢を 1 つ選んでください"
  case "fill_blank":
    return hasFillBlankAnswerText(draft.text) ? "答えが長すぎます。空所に入る語だけを入力してください" : "空所に入る語を入力してください"
  case "reorder":
    return "すべての語を並べてください"
  }
}

/**
 * 4 択は表示の位置の記号と選択肢の文（choiceOrder は表示の位置ごとの元の番号）。並べ替えは語を空白でつなぎ、穴埋めは文字のまま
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
    const choice = exercise.type === "choice" ? exercise.choices[answer.choice_index] ?? "" : ""
    const position = choiceOrder.indexOf(answer.choice_index)
    return `${formatChoiceLetter(position === -1 ? answer.choice_index : position)} ${choice}`
  }
  case "fill_blank":
    return answer.text
  case "reorder":
    return joinReorderTokens(answer.tokens)
  }
}

export type ChoiceDisplayState = "correct" | "default" | "muted" | "selected" | "wrong"

/**
 * choiceIndex は元の番号。採点の後は、正解の選択肢を correct、選んだ不正解を wrong、ほかを muted にする
 */
export const resolveChoiceDisplayState = ({
  answeredIndex,
  choiceIndex,
  correctIndex,
  selectedIndex,
}: {
  answeredIndex: number | null
  choiceIndex: number
  correctIndex: number | null
  selectedIndex: number | null
}): ChoiceDisplayState => {
  if (correctIndex === null) return choiceIndex === selectedIndex ? "selected" : "default"
  if (choiceIndex === correctIndex) return "correct"
  if (choiceIndex === answeredIndex) return "wrong"
  return "muted"
}

export type ChoiceBlankTone = "correct" | "open" | "wrong"

export type ChoiceAnswerView = {
  answeredIndex: number | null
  /**
   * 空所に入れる語（未選択なら null）
   */
  blankChoice: string | null
  blankTone: ChoiceBlankTone
  correctIndex: number | null
}

/**
 * 番号はどれも元の番号。採点の前は選んだ選択肢を空所に入れ、採点の後は答えた選択肢を正誤の色で入れる
 */
export const buildChoiceAnswerView = ({
  choices,
  feedback,
  selectedIndex,
}: {
  choices: readonly string[]
  feedback: ExerciseFeedback | null
  selectedIndex: number | null
}): ChoiceAnswerView => {
  const answeredIndex = feedback?.answer.type === "choice" ? feedback.answer.choice_index : null
  const correctIndex = feedback?.result.correct_answer.type === "choice" ? feedback.result.correct_answer.choice_index : null
  const shownIndex = answeredIndex ?? selectedIndex
  return {
    answeredIndex,
    blankChoice: shownIndex === null ? null : choices[shownIndex] ?? null,
    blankTone: answeredIndex === null ? "open" : answeredIndex === correctIndex ? "correct" : "wrong",
    correctIndex,
  }
}
