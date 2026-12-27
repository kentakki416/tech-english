/**
 * 1 つの問題に 2 種類以上を混ぜる
 *
 * - main_idea: 要旨
 * - detail: 詳細
 * - vocabulary: 文脈での語義（対象の語句を用語集と紐づける）
 * - inference: 推論
 * - purpose: 筆者の意図
 */
export const QUESTION_TYPES = ["main_idea", "detail", "vocabulary", "inference", "purpose"] as const

export const QUESTION_CHOICE_COUNT = 4

/**
 * 正解の選択肢がほかのどの選択肢よりこの割合（%）以上長いと、読まずに長さで正解が分かるとみなす
 */
export const CORRECT_CHOICE_LENGTH_MARGIN_PERCENT = 20

export const MIN_QUESTIONS_PER_PASSAGE = 3

export const MAX_QUESTIONS_PER_PASSAGE = 5
