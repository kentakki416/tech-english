import { XP_RULES } from "../const/xp"
import type { WeekRange } from "../types/goal"
import type { DailyXpActivityCounts, WeeklyXp, XpAward, XpBreakdownItem, XpSourceCounts } from "../types/xp"

/**
 * XP の内訳から、内訳と獲得した XP の合計（earned）をまとめた XpAward を作る
 */
const buildXpAward = (breakdown: XpBreakdownItem[]): XpAward => ({
  breakdown,
  earned: breakdown.reduce((sum, item) => sum + item.amount, 0),
})

/**
 * 内訳の無い、獲得した XP が 0 の XpAward を作る
 */
export const createEmptyXpAward = (): XpAward => buildXpAward([])

/**
 * 英文の問題を提出したときの XP を求める。初めての提出か繰り返しかで、基本の XP と 1 問正解ごとの XP を変える。
 * 正解が 0 問なら正解の内訳を出さない
 */
export const calculateReadingAttemptXp = ({
  correctCount,
  isFirstSubmission,
}: {
  correctCount: number
  isFirstSubmission: boolean
}): XpAward => {
  const rule = isFirstSubmission ? XP_RULES.readingFirstSubmission : XP_RULES.readingRepeatSubmission
  const breakdown: XpBreakdownItem[] = [
    {
      amount: rule.base,
      count: 1,
      kind: isFirstSubmission ? "reading_first_submission" : "reading_repeat_submission",
    },
  ]
  if (correctCount > 0) {
    breakdown.push({ amount: correctCount * rule.perCorrectAnswer, count: correctCount, kind: "reading_correct_answers" })
  }
  return buildXpAward(breakdown)
}

/**
 * 文法の節を完了したときの XP を求める。完了の基本の XP に、1 回目で正解した設問の数の分を足す。
 * 正解が 0 問なら正解の内訳を出さない
 */
export const calculateGrammarSectionXp = ({ firstCorrectCount }: { firstCorrectCount: number }): XpAward => {
  const rule = XP_RULES.grammarSectionCompleted
  const breakdown: XpBreakdownItem[] = [{ amount: rule.base, count: 1, kind: "grammar_section_completed" }]
  if (firstCorrectCount > 0) {
    breakdown.push({ amount: firstCorrectCount * rule.perCorrectAnswer, count: firstCorrectCount, kind: "grammar_section_correct_answers" })
  }
  return buildXpAward(breakdown)
}

/**
 * 章末テストを採点したときの XP を求める。初めての採点なら完了の XP を出す。
 * 正解の内訳は、それより前の最高点を上回った問題の数だけ出す（下回る・同じなら出さない）
 */
export const calculateGrammarTestSubmissionXp = ({
  correctCount,
  isFirstSubmission,
  previousBestCorrectCount,
}: {
  correctCount: number
  isFirstSubmission: boolean
  previousBestCorrectCount: number | null
}): XpAward => {
  const rule = XP_RULES.grammarTestCompleted
  const gainedCorrectCount = Math.max(correctCount - (previousBestCorrectCount ?? 0), 0)
  const breakdown: XpBreakdownItem[] = []
  if (isFirstSubmission) {
    breakdown.push({ amount: rule.base, count: 1, kind: "grammar_test_completed" })
  }
  if (gainedCorrectCount > 0) {
    breakdown.push({ amount: gainedCorrectCount * rule.perCorrectAnswer, count: gainedCorrectCount, kind: "grammar_test_correct_answers" })
  }
  return buildXpAward(breakdown)
}

/**
 * 単語カードを 1 枚復習したときの XP を求める
 */
export const calculateVocabularyReviewXp = (): XpAward =>
  buildXpAward([{ amount: XP_RULES.vocabularyReview, count: 1, kind: "vocabulary_review" }])

/**
 * 学習パスのユニットを終えたときの XP を求める
 */
export const calculateUnitCompletionXp = (): XpAward =>
  buildXpAward([{ amount: XP_RULES.unitCompleted, count: 1, kind: "unit_completed" }])

/**
 * 複数の XpAward を 1 つにまとめる。内訳は渡した順につなぎ、合計を求め直す
 */
export const mergeXpAwards = (awards: readonly XpAward[]): XpAward =>
  buildXpAward(awards.flatMap((award) => award.breakdown))

/**
 * XP の元になる活動の数（XpSourceCounts）から、獲得した XP の合計を求める
 */
export const calculateXpTotal = (counts: XpSourceCounts): number =>
  counts.readingFirstSubmissions.submissionCount * XP_RULES.readingFirstSubmission.base
  + counts.readingFirstSubmissions.correctCount * XP_RULES.readingFirstSubmission.perCorrectAnswer
  + counts.readingRepeatSubmissions.submissionCount * XP_RULES.readingRepeatSubmission.base
  + counts.readingRepeatSubmissions.correctCount * XP_RULES.readingRepeatSubmission.perCorrectAnswer
  + counts.vocabularyReviewCount * XP_RULES.vocabularyReview
  + counts.completedUnitCount * XP_RULES.unitCompleted
  + counts.grammarSections.completedCount * XP_RULES.grammarSectionCompleted.base
  + counts.grammarSections.firstCorrectCount * XP_RULES.grammarSectionCompleted.perCorrectAnswer
  + counts.grammarTests.completedCount * XP_RULES.grammarTestCompleted.base
  + counts.grammarTests.gainedCorrectCount * XP_RULES.grammarTestCompleted.perCorrectAnswer

/**
 * 週（weeks）ごとに、その週に得た XP を weeks の順に求める。activityCounts は日ごとの XP の元になる活動の数、
 * unitCompletionDates はユニットを終えた日（終えたユニット 1 つにつき 1 つ）。どの週にも入らない日は数えない
 */
export const summarizeWeeklyXp = ({
  activityCounts,
  unitCompletionDates,
  weeks,
}: {
  activityCounts: readonly DailyXpActivityCounts[]
  unitCompletionDates: readonly string[]
  weeks: readonly WeekRange[]
}): WeeklyXp[] =>
  weeks.map((week) => {
    const activityXp = activityCounts
      .filter((counts) => counts.date >= week.start && counts.date <= week.end)
      .reduce((sum, counts) => sum + calculateXpTotal({ ...counts, completedUnitCount: 0 }), 0)
    const completedUnitCount = unitCompletionDates.filter((date) => date >= week.start && date <= week.end).length
    return { ...week, xp: activityXp + completedUnitCount * XP_RULES.unitCompleted }
  })
