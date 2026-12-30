import {
  PASSAGE_DIFFICULTIES,
  PASSAGE_STATUSES,
  READING_WPM_BY_DIFFICULTY,
  SECONDS_PER_QUESTION,
  TIME_LIMIT_ROUNDING_SECONDS,
} from "../const/passage"
import type { PassageDifficulty, PassageStatus } from "../types/passage"

/**
 * 本文候補の見出しを、同じ見出しかを比べる形にそろえる。小文字にした見出しを返す
 */
export const normalizePassageTitle = (title: string): string =>
  // 抽出の規則で見出しの大文字・小文字だけが変わっても、同じ節の問題を二重に作らないため、大文字・小文字を区別しない
  title.toLowerCase()

/**
 * 文字列が問題の状態（PASSAGE_STATUSES）のどれかかを判定し、PassageStatus に絞り込む
 */
export const isPassageStatus = (value: string): value is PassageStatus =>
  (PASSAGE_STATUSES as readonly string[]).includes(value)

/**
 * 数値が問題の難易度（PASSAGE_DIFFICULTIES）のどれかかを判定し、PassageDifficulty に絞り込む
 */
export const isPassageDifficulty = (value: number): value is PassageDifficulty =>
  (PASSAGE_DIFFICULTIES as readonly number[]).includes(value)

/**
 * 問題の設問数を、本文の英単語数から決める（〜300 語: 3 問 / 301〜450 語: 4 問 / 451 語〜: 5 問）
 */
export const calculateQuestionCount = (wordCount: number): number => {
  if (wordCount <= 300) return 3
  if (wordCount <= 450) return 4
  return 5
}

/**
 * 問題の制限時間（秒）を求める。英単語数 ÷ 難易度ごとの想定 WPM × 60 ＋ 設問数 × SECONDS_PER_QUESTION を TIME_LIMIT_ROUNDING_SECONDS 秒単位に切り上げる
 */
export const calculateTimeLimitSeconds = (
  wordCount: number,
  difficulty: PassageDifficulty,
  questionCount: number,
): number => {
  const wpm = READING_WPM_BY_DIFFICULTY[difficulty]
  // 浮動小数の誤差で TIME_LIMIT_ROUNDING_SECONDS 秒ずれないよう、整数だけで計算する
  // （ceil((wordCount * 60 / wpm + questionCount * SECONDS_PER_QUESTION) / TIME_LIMIT_ROUNDING_SECONDS) * TIME_LIMIT_ROUNDING_SECONDS の分母を払った形）
  const numerator = wordCount * 60 + questionCount * SECONDS_PER_QUESTION * wpm
  return Math.ceil(numerator / (wpm * TIME_LIMIT_ROUNDING_SECONDS)) * TIME_LIMIT_ROUNDING_SECONDS
}
