/**
 * 「N 連続」の札を出し始める、続けて正解した数
 */
const CORRECT_STREAK_BADGE_MIN_COUNT = 3

/**
 * 答えた順の正誤の並びの末尾で、続けて正解した数を返す。最後が不正解・まだ答えていないときは 0
 */
export const countTrailingCorrectStreak = (isCorrectSequence: readonly boolean[]): number =>
  isCorrectSequence.length - 1 - isCorrectSequence.lastIndexOf(false)

/**
 * 正誤の並びの中で、続けて正解した数のいちばん長いものを返す。正解が無ければ 0
 */
export const findLongestCorrectStreak = (isCorrectSequence: readonly boolean[]): number =>
  isCorrectSequence.reduce(
    ({ current, longest }, isCorrect) => {
      const next = isCorrect ? current + 1 : 0
      return { current: next, longest: Math.max(longest, next) }
    },
    { current: 0, longest: 0 },
  ).longest

/**
 * 続けて正解した数が、「N 連続」の札を出す数に届いているか
 */
export const shouldShowCorrectStreakBadge = (count: number): boolean => count >= CORRECT_STREAK_BADGE_MIN_COUNT

/**
 * 続けて正解した数を、札の読み上げの文（「3 問連続」）にする
 */
export const describeCorrectStreak = (count: number): string => `${count} 問連続`

/**
 * 答えた直後の読み上げに続ける、続けて正解した数の文（「3 問連続で正解です」）を返す
 */
export const describeCorrectStreakAnnouncement = (count: number): string => `${describeCorrectStreak(count)}で正解です`
