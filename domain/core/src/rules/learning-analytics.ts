import type { WeekRange } from "../types/goal"
import type {
  AccuracyCount,
  DetailedAnalytics,
  MissedQuestion,
  ReadingSpeedDay,
  TagAccuracy,
  TagAccuracyCount,
  WeeklyReadingSpeed,
} from "../types/learning-analytics"

import { calculateWordsPerMinute } from "./attempt-result"
import { addDaysToDate, calculateAccuracyPercent } from "./learning-record"

/**
 * 一番低い正答率を決めるのに要る、設問のある項目の数（1 つだけでは他と比べられない）
 */
const MIN_COMPARED_ACCURACY_COUNT = 2

/**
 * 正答率が一番低いタグとして名指すのに要る、タグの設問の数の下限。1〜数問の正答率は 1 問の正誤で大きく動き、苦手とは言えないため
 */
const MIN_WEAKEST_TAG_QUESTION_COUNT = 5

/**
 * 詳しい分析を見られない人に返す見本の、技術タグごとの数（設問の多い順）。本人の記録ではない
 */
const SAMPLE_TAG_ACCURACY_COUNTS: readonly TagAccuracyCount[] = [
  { correctCount: 19, questionCount: 24, tag: { id: 1, name: "React" } },
  { correctCount: 14, questionCount: 18, tag: { id: 2, name: "TypeScript" } },
  { correctCount: 11, questionCount: 15, tag: { id: 3, name: "Docker" } },
  { correctCount: 6, questionCount: 12, tag: { id: 4, name: "Kubernetes" } },
  { correctCount: 8, questionCount: 9, tag: { id: 5, name: "Vue" } },
]

/**
 * 見本の週ごとの読む速さ（WPM）。最後が今週で、null はその週に初めて解いた問題が無い
 */
const SAMPLE_WEEKLY_WORDS_PER_MINUTE: readonly (number | null)[] = [88, 92, null, 95, 101, 98, 106, null, 112, 109, 117, 121]

/**
 * 見本の間違えたままの設問（新しい順）
 */
const SAMPLE_MISSED_QUESTIONS: readonly Omit<MissedQuestion, "attempt" | "isPassagePublished">[] = [
  { passageTitle: "Lifecycle of Reactive Effects", question: { id: 1, prompt: "Why does the author recommend keeping Effects idempotent?", type: "inference" } },
  { passageTitle: "Pod Lifecycle", question: { id: 2, prompt: "What does \"eviction\" most likely mean in this passage?", type: "vocabulary" } },
  { passageTitle: "Multi-stage builds", question: { id: 3, prompt: "What is the main point of the passage?", type: "main_idea" } },
  { passageTitle: "Strictness", question: { id: 4, prompt: "According to the passage, what does strictNullChecks change?", type: "detail" } },
  { passageTitle: "Deployments", question: { id: 5, prompt: "Why does the guide mention rolling updates?", type: "purpose" } },
]

/**
 * 見本の間違えたままの設問の全部の数（一覧に出す数より多い）
 */
const SAMPLE_MISSED_QUESTION_COUNT = 12

/**
 * 正答率が一番低い項目を返す。設問のある項目だけを丸める前の比で比べ、一番低い比の項目が複数あれば items の順で先のもの。
 * 他より低いと言えないときは null（設問のある項目が 2 つ未満・設問のある項目がすべて同率。すべて 100% もここに入る）
 */
export const findLowestAccuracy = <T extends AccuracyCount>(items: readonly T[]): T | null => {
  const answeredItems = items.filter((item) => item.questionCount > 0)
  if (answeredItems.length < MIN_COMPARED_ACCURACY_COUNT) return null
  const ratios = answeredItems.map((item) => item.correctCount / item.questionCount)
  const lowestRatio = Math.min(...ratios)
  if (lowestRatio === Math.max(...ratios)) return null
  return answeredItems[ratios.indexOf(lowestRatio)] ?? null
}

/**
 * 正答率が一番低いと名指すタグを返す。設問が MIN_WEAKEST_TAG_QUESTION_COUNT 問以上のタグだけを findLowestAccuracy で比べ、他より低いと言えなければ null
 */
export const findWeakestTag = <T extends TagAccuracyCount>(items: readonly T[]): T | null =>
  findLowestAccuracy(items.filter((item) => item.questionCount >= MIN_WEAKEST_TAG_QUESTION_COUNT))

/**
 * 技術タグごとの数を、設問の多い順（同じ数ならタグの名前〈大文字・小文字を区別しない〉、さらに id の順）に並べて先頭の limit 個にし、正答率を足して返す
 */
export const listTagAccuracy = (counts: readonly TagAccuracyCount[], limit: number): TagAccuracy[] =>
  [...counts]
    .sort((left, right) =>
      right.questionCount - left.questionCount
      || left.tag.name.toLowerCase().localeCompare(right.tag.name.toLowerCase())
      || left.tag.id - right.tag.id)
    .slice(0, limit)
    .map((count) => ({ ...count, accuracyPercent: calculateAccuracyPercent(count) }))

/**
 * 学習した日ごとの、初めて提出した問題の語数と秒数を週（weeks）ごとに合わせ、週の読む速さ（語数の合計 × 60 ÷ 秒数の合計を四捨五入した WPM）を weeks の順に返す。
 * 週に日が無い・秒数の合計が 0 の週は null。どの週にも入らない日は捨てる
 */
export const summarizeWeeklyReadingSpeed = ({
  days,
  weeks,
}: {
  days: readonly ReadingSpeedDay[]
  weeks: readonly WeekRange[]
}): WeeklyReadingSpeed[] =>
  weeks.map((week) => {
    const weekDays = days.filter((day) => week.start <= day.studyDate && day.studyDate <= week.end)
    const wordCount = weekDays.reduce((sum, day) => sum + day.wordCount, 0)
    const elapsedSeconds = weekDays.reduce((sum, day) => sum + day.elapsedSeconds, 0)
    return { ...week, wordsPerMinute: calculateWordsPerMinute(wordCount, elapsedSeconds) }
  })

/**
 * 詳しい分析を見られない人（Free）に返す見本を作る。本人の記録は使わず、決まった値を weeks（古い順。最後が今週）と today（YYYY-MM-DD）の日付に当てる。
 * 読む速さは決まった値を新しい週から当て、値の無い古い週は null
 */
export const buildDetailedAnalyticsSample = ({ today, weeks }: { today: string; weeks: readonly WeekRange[] }): DetailedAnalytics => {
  const tagAccuracy = listTagAccuracy(SAMPLE_TAG_ACCURACY_COUNTS, SAMPLE_TAG_ACCURACY_COUNTS.length)
  const sampleWeekOffset = SAMPLE_WEEKLY_WORDS_PER_MINUTE.length - weeks.length
  return {
    missedQuestionCount: SAMPLE_MISSED_QUESTION_COUNT,
    missedQuestions: SAMPLE_MISSED_QUESTIONS.map((item, index) => ({
      ...item,
      attempt: { id: index + 1, passageId: index + 1, studyDate: addDaysToDate(today, -2 * index) },
      isPassagePublished: true,
    })),
    readingSpeedWeeks: weeks.map((week, index) => ({ ...week, wordsPerMinute: SAMPLE_WEEKLY_WORDS_PER_MINUTE[sampleWeekOffset + index] ?? null })),
    tagAccuracy,
    weakestTagId: findWeakestTag(tagAccuracy)?.tag.id ?? null,
  }
}
