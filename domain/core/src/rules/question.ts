import { CORRECT_CHOICE_LENGTH_MARGIN_PERCENT, QUESTION_TYPES } from "../const/question"
import type { Question, QuestionType } from "../types/question"

/**
 * FNV-1a（32 bit）の初期値と素数
 */
const FNV_OFFSET = 2166136261
const FNV_PRIME = 16777619

/**
 * mulberry32 が 1 回ごとに種へ足す定数
 */
const MULBERRY32_INCREMENT = 0x6d2b79f5

const UINT32_RANGE = 2 ** 32

/**
 * 文字列が設問の種類（QUESTION_TYPES）のどれかかを判定し、QuestionType に絞り込む
 */
export const isQuestionType = (value: string): value is QuestionType =>
  (QUESTION_TYPES as readonly string[]).includes(value)

/**
 * 正解の選択肢の長さと、誤りの選択肢のうちいちばん長いものの長さ（どちらも前後の空白を除いた文字数）を返す。
 * 正解の番号が選択肢を指さないか、比べる誤りの選択肢が無い（選択肢が 1 つ以下）なら null
 */
export const measureCorrectChoiceLength = (
  question: Pick<Question, "choices" | "correctChoiceIndex">,
): { correctLength: number; longestWrongLength: number } | null => {
  const correctChoice: string | undefined = question.choices[question.correctChoiceIndex]
  const wrongLengths = question.choices
    .filter((_, index) => index !== question.correctChoiceIndex)
    .map((choice) => choice.trim().length)
  if (correctChoice === undefined || wrongLengths.length === 0) return null
  return { correctLength: correctChoice.trim().length, longestWrongLength: Math.max(...wrongLengths) }
}

/**
 * 読まずに長さで正解が分かる設問か（正解の選択肢が、`measureCorrectChoiceLength` の長さで、ほかのどの選択肢よりも CORRECT_CHOICE_LENGTH_MARGIN_PERCENT % 以上長いか）を判定する。
 * 語義の設問と、`measureCorrectChoiceLength` が null を返す設問は false
 */
export const isCorrectChoiceConspicuouslyLong = (question: Pick<Question, "choices" | "correctChoiceIndex" | "type">): boolean => {
  /**
   * 語義の設問の選択肢は対象の語句と同じ形の短い語句で、形をそろえる決まりが別にあるので見ない
   */
  if (question.type === "vocabulary") return false
  const lengths = measureCorrectChoiceLength(question)
  if (lengths === null) return false
  /**
   * 割合を小数で掛けると境目で誤差が出る（100 × 1.1 は 110.00000000000001）ので、両辺を 100 倍した整数で比べる
   */
  return lengths.correctLength * 100 >= lengths.longestWrongLength * (100 + CORRECT_CHOICE_LENGTH_MARGIN_PERCENT)
}

/**
 * 文字列を FNV-1a（32 bit）でハッシュし、符号なし 32 bit の整数を返す
 */
const hashText = (text: string): number => {
  let hash = FNV_OFFSET
  for (const char of text) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, FNV_PRIME) >>> 0
  }
  return hash
}

/**
 * 種から [0, 1) の乱数を返す関数を作る（mulberry32）。返す関数は、呼ぶたびに内側の状態を進めて次の値を返す
 */
const createSeededRandom = (seed: number): (() => number) => {
  let state = seed
  return () => {
    state = (state + MULBERRY32_INCREMENT) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE
  }
}

/**
 * 読解の設問の正解の位置を散らすため、選択肢を本文と設問の番号で決まる種で並べ替え（Fisher–Yates）、選択肢の和訳も同じ順に並べ、正解の番号を並べた後の位置にして返す。
 * 同じ本文と設問の番号なら、いつも同じ並びになる
 */
export const shuffleQuestionChoices = (
  question: Pick<Question, "choices" | "choicesJa" | "correctChoiceIndex" | "orderIndex" | "passageId">,
): Pick<Question, "choices" | "choicesJa" | "correctChoiceIndex"> => {
  /**
   * 種は少しだけ違う文字列（「1:0」「1:1」）から作るので、似た種でも並びが似ないよう、出力のたびに全部のビットを混ぜる mulberry32 を使う
   */
  const random = createSeededRandom(hashText(`${question.passageId}:${question.orderIndex}`))
  const order = question.choices.map((_, index) => index)
  for (let position = order.length - 1; position > 0; position--) {
    const swapWith = Math.floor(random() * (position + 1))
    ;[order[position], order[swapWith]] = [order[swapWith], order[position]]
  }
  const { choices, choicesJa } = question
  return {
    choices: order.map((originalIndex) => choices[originalIndex]),
    choicesJa: choicesJa === null ? null : order.map((originalIndex) => choicesJa[originalIndex]),
    correctChoiceIndex: order.indexOf(question.correctChoiceIndex),
  }
}
