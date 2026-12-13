import { PASSAGE_DIFFICULTIES } from "../const/passage"
import type { CalendarLevel, ReadingCount, ReadingMastery, ReadingMasterySummary, StreakSummary, WeekRange } from "../types/goal"
import type { AccuracyCount } from "../types/learning-analytics"
import type { PassageDifficulty } from "../types/passage"

/**
 * 学習記録の計算。日付は `YYYY-MM-DD` の文字列で受け渡し、関数の中でタイムゾーンを扱わない
 * （「今日」は呼び出し側が users.timezone で求めて引数で渡す）。
 * 日付の計算は Date.UTC で行い、ブラウザ / React Native でも同じ結果になるようにする
 */

const MILLISECONDS_PER_DAY = 86_400_000

const DAYS_PER_WEEK = 7

/**
 * 色の段階が上がる学習秒数の上限（5 分 / 15 分 / 30 分。上限ちょうどは下の段階）
 */
const LEVEL_UPPER_SECONDS = [300, 900, 1800] as const

/**
 * `YYYY-MM-DD` の日付を、その日の 0 時（UTC）のエポックミリ秒にする
 */
const convertDateToUtcMilliseconds = (date: string): number => {
  const [year, month, day] = date.split("-").map(Number)
  return Date.UTC(year, month - 1, day)
}

/**
 * 日付（`YYYY-MM-DD`）に日数を足した日付を返す（負の数で過去へ）
 */
export const addDaysToDate = (date: string, days: number): string =>
  new Date(convertDateToUtcMilliseconds(date) + days * MILLISECONDS_PER_DAY).toISOString().slice(0, 10)

/**
 * 日付 from から to までの日数を返す（同じ日なら 0、to が前なら負）
 */
export const countDaysBetween = (from: string, to: string): number =>
  Math.round((convertDateToUtcMilliseconds(to) - convertDateToUtcMilliseconds(from)) / MILLISECONDS_PER_DAY)

/**
 * 学習した日の一覧から、現在の連続日数と最長記録を求める。
 * 今日まだ学習していなくても、昨日まで続いていれば途切れていないとみなす。
 * 救済の日（rescuedDates）は連続をつなぐが日数に数えない。学んだ日を含まない救済の日だけの区間は、今の連続日数にしない
 */
export const calculateStreak = (
  studyDates: readonly string[],
  today: string,
  rescuedDates: readonly string[] = [],
): StreakSummary => {
  const studyDateSet = new Set(studyDates)
  const coveredDates = [...new Set([...studyDates, ...rescuedDates])].sort()
  if (coveredDates.length === 0) return { current: 0, longest: 0 }

  let longest = 0
  let runDays = 0
  let hasStudiedInRun = false
  let latestRun: { end: string, runDays: number } | null = null
  for (let index = 0; index < coveredDates.length; index++) {
    const isContinued = index > 0 && countDaysBetween(coveredDates[index - 1], coveredDates[index]) === 1
    const previousRunDays = isContinued ? runDays : 0
    runDays = studyDateSet.has(coveredDates[index]) ? previousRunDays + 1 : previousRunDays
    hasStudiedInRun = studyDateSet.has(coveredDates[index]) || (isContinued && hasStudiedInRun)
    if (hasStudiedInRun) latestRun = { end: coveredDates[index], runDays }
    longest = Math.max(longest, runDays)
  }
  if (latestRun === null) return { current: 0, longest }

  /**
   * 今日より後の日付（タイムゾーンを西に変えた直後に起こりうる）は今日と同じく「続いている」扱い
   */
  const isStreakAlive = latestRun.end >= addDaysToDate(today, -1)
  return { current: isStreakAlive ? latestRun.runDays : 0, longest }
}

/**
 * 1 日の学習秒数を、カレンダーに塗る色の段階（0〜4）にする（0 / 〜5 分 / 〜15 分 / 〜30 分 / 30 分超）
 */
export const convertStudySecondsToLevel = (seconds: number): CalendarLevel => {
  if (seconds <= 0) return 0
  const upperIndex = LEVEL_UPPER_SECONDS.findIndex((upper) => seconds <= upper)
  return (upperIndex === -1 ? 4 : upperIndex + 1) as CalendarLevel
}

/**
 * 今日を含む週（月曜始まり）の、最初の月曜と最後の日曜の日付を返す
 */
export const getWeekRange = (today: string): WeekRange => {
  const mondayOffset = (new Date(convertDateToUtcMilliseconds(today)).getUTCDay() + 6) % 7
  const start = addDaysToDate(today, -mondayOffset)
  return { end: addDaysToDate(start, 6), start }
}

/**
 * today の週（月曜始まり）で終わる、直近 weekCount 週の範囲を古い順に返す
 */
export const listRecentWeeks = (today: string, weekCount: number): WeekRange[] => {
  const thisWeekStart = getWeekRange(today).start
  return Array.from({ length: weekCount }, (_, index) => {
    const start = addDaysToDate(thisWeekStart, -DAYS_PER_WEEK * (weekCount - 1 - index))
    return { end: addDaysToDate(start, DAYS_PER_WEEK - 1), start }
  })
}

/**
 * 正答数と設問数から、正答率（四捨五入した整数 %）を返す。設問が 0 問なら null
 */
export const calculateAccuracyPercent = (count: AccuracyCount): number | null =>
  count.questionCount === 0 ? null : Math.round((count.correctCount / count.questionCount) * 100)

/**
 * 読解の数に、正答率（四捨五入した整数 %。設問が 0 問なら null）を足して返す
 */
const addReadingAccuracy = (count: ReadingCount): ReadingMastery => ({ ...count, accuracyPercent: calculateAccuracyPercent(count) })

/**
 * 難易度ごとの読解の数から、読解の到達度（全部の合計と正答率、難易度ごと〈PASSAGE_DIFFICULTIES の順。挑戦の無い難易度は 0〉の数と正答率）を求める。
 * 難易度の無い問題（difficulty が null）は合計にだけ入れる
 */
export const summarizeReadingMastery = (counts: readonly (ReadingCount & { difficulty: PassageDifficulty | null })[]): ReadingMasterySummary => {
  const total = counts.reduce(
    (sum, count) => ({
      correctCount: sum.correctCount + count.correctCount,
      passageCount: sum.passageCount + count.passageCount,
      questionCount: sum.questionCount + count.questionCount,
    }),
    { correctCount: 0, passageCount: 0, questionCount: 0 },
  )
  return {
    ...addReadingAccuracy(total),
    byDifficulty: PASSAGE_DIFFICULTIES.map((difficulty) => {
      const count = counts.find((candidate) => candidate.difficulty === difficulty)
      return {
        ...addReadingAccuracy({ correctCount: count?.correctCount ?? 0, passageCount: count?.passageCount ?? 0, questionCount: count?.questionCount ?? 0 }),
        difficulty,
      }
    }),
  }
}
